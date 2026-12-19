"""Visitor agent: a chat model with bounded calls into the RIHLA planner.

Uses Google Gemini when GEMINI_API_KEY is set (as on Render), otherwise a local
Ollama model. RIHLA_AGENT_PROVIDER=gemini|ollama forces one. Both see the same
tools and the same rule: proposals wait for the visitor to apply them."""

from datetime import datetime, timezone, timedelta
import json
import os
import re
from typing import Literal
from urllib.error import HTTPError, URLError
from urllib.request import ProxyHandler, Request, build_opener

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field, ValidationError

from . import community, gemini, store
from .catalog import Trip, places, products, towns
from .solver import plan

router = APIRouter(prefix="/api/assistant")
DUBAI = timezone(timedelta(hours=4))
transport = build_opener(ProxyHandler({}))


class Turn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=2400)


class Conversation(BaseModel):
    messages: list[Turn] = Field(min_length=1, max_length=10)
    trip: Trip


class BasketChange(BaseModel):
    item: str = Field(description="Catalogue product ID")
    quantity: int = Field(ge=1, le=500)


class TripChanges(BaseModel):
    add_stops: list[str] = Field(default_factory=list, max_length=6, description="Place IDs, for example farm or fort")
    remove_stops: list[str] = Field(default_factory=list, max_length=6)
    update_basket: list[BasketChange] = Field(default_factory=list, max_length=11)
    remove_items: list[str] = Field(default_factory=list, max_length=11)
    budget_aed: int | None = Field(default=None, ge=0, le=1000000)
    travellers: int | None = Field(default=None, ge=1, le=60)
    days: int | None = Field(default=None, ge=1, le=14)
    priority: Literal["balanced", "value", "convenience", "community"] | None = None


class Reminder(BaseModel):
    title: str = Field(min_length=1, max_length=100)
    time_dubai: str = Field(description="Future local date and time in Dubai, YYYY-MM-DDTHH:MM")


class Find(BaseModel):
    interest: str = Field(default="", max_length=100)


def specification(name, description, model):
    return dict(type="function", function=dict(name=name, description=description, parameters=model.model_json_schema()))


TOOLS = [
    specification("find_stops", "Find published places and local businesses. Use the returned IDs for a plan.", Find),
    specification("preview_trip", "Calculate a trip proposal with the actual RIHLA solver. Leave changes uncommitted.", TripChanges),
    specification("draft_reminder", "Draft a future Dubai-time calendar reminder for visitor approval.", Reminder),
]


def provider():
    forced = os.getenv("RIHLA_AGENT_PROVIDER", "").casefold()
    if forced in ("gemini", "ollama"):
        return forced
    return "gemini" if gemini.configured() else "ollama"


def model_name():
    if provider() == "gemini":
        return gemini.models()[0]
    return os.getenv("RIHLA_LOCAL_MODEL", "granite4:3b")


def request_model(model, messages, tools):
    """One model turn in Ollama's message shape: {content, tool_calls}."""
    if provider() == "gemini":
        return request_gemini(messages, tools)
    return request_ollama(model, messages, tools)


def inline(schema, defs=None):
    """Gemini function declarations take plain JSON schema: resolve $ref and drop titles."""
    defs = schema.get("$defs", {}) if defs is None else defs
    if isinstance(schema, dict):
        if "$ref" in schema:
            return inline(defs[schema["$ref"].split("/")[-1]], defs)
        return {k: inline(v, defs) for k, v in schema.items() if k not in ("$defs", "title")}
    if isinstance(schema, list):
        return [inline(v, defs) for v in schema]
    return schema


def gemini_contents(messages):
    contents = []
    for m in messages:
        if m["role"] == "system":
            continue
        if m["role"] == "tool":
            part = {"functionResponse": {"name": m["tool_name"], "response": {"result": json.loads(m["content"])}}}
            if contents and contents[-1]["role"] == "user" and "functionResponse" in contents[-1]["parts"][0]:
                contents[-1]["parts"].append(part)
            else:
                contents.append({"role": "user", "parts": [part]})
        elif m["role"] == "assistant":
            # Replay Gemini's own parts so its thought signatures survive between turns.
            parts = m.get("gemini_parts") or [{"text": m.get("content") or " "}]
            contents.append({"role": "model", "parts": parts})
        else:
            contents.append({"role": "user", "parts": [{"text": m["content"]}]})
    return contents


def request_gemini(messages, tools):
    system = next((m["content"] for m in messages if m["role"] == "system"), "")
    declarations = [dict(name=t["function"]["name"], description=t["function"]["description"],
                         parametersJsonSchema=inline(t["function"]["parameters"])) for t in tools]
    try:
        parts = gemini.call(system, gemini_contents(messages), tools=[{"functionDeclarations": declarations}],
                            config={"temperature": 0.1, "maxOutputTokens": 800}, timeout=60)
    except HTTPError as exc:
        if exc.code in (401, 403):
            raise HTTPException(503, "The Gemini API key was refused. Check GEMINI_API_KEY.") from exc
        raise HTTPException(502, "Gemini could not finish this request. Try again.") from exc
    except (OSError, URLError, ValueError, KeyError, IndexError) as exc:
        raise HTTPException(503, "The assistant cannot reach Gemini right now. Try again.") from exc
    calls = [dict(function=dict(name=p["functionCall"]["name"], arguments=p["functionCall"].get("args", {})))
             for p in parts if "functionCall" in p]
    text = "".join(p.get("text", "") for p in parts if not p.get("thought"))
    return dict(role="assistant", content=text, tool_calls=calls, gemini_parts=parts)


def request_ollama(model, messages, tools):
    port = int(os.getenv("RIHLA_OLLAMA_PORT", "11435"))
    payload = dict(model=model, messages=messages, tools=tools, stream=False, think=False,
                   options=dict(temperature=0.1, num_ctx=4096, num_predict=500))
    req = Request(f"http://127.0.0.1:{port}/api/chat", json.dumps(payload).encode(),
                  {"Content-Type": "application/json"})
    try:
        with transport.open(req, timeout=100) as response:
            message = json.load(response)["message"]
    except HTTPError as exc:
        if exc.code == 404:
            raise HTTPException(503, f"Local model missing. In Ollama, pull {model}.") from exc
        raise HTTPException(502, "Ollama could not finish this request. Try again.") from exc
    except (OSError, URLError, ValueError, KeyError) as exc:
        raise HTTPException(503, "The local assistant cannot reach Ollama. Start Ollama and try again.") from exc
    return message


def preview(args, trip, vendors):
    priorities = dict(balanced=[40, 30, 30], value=[100, 0, 0], convenience=[0, 100, 0], community=[0, 0, 100])
    requested = [k for k in args.add_stops if k not in trip.stops]
    if any(k not in places for k in requested):
        return dict(error="Use a place ID returned by find_stops."), None
    changes = dict(stops=list(dict.fromkeys([k for k in trip.stops if k not in args.remove_stops] + requested)))
    if args.priority is not None:
        changes["weights"] = priorities[args.priority]
    if args.update_basket or args.remove_items:
        lines = {row.item: row.model_dump() for row in trip.lines if row.item not in args.remove_items}
        for row in args.update_basket:
            if row.item not in products:
                return dict(error="Use a catalogue product ID."), None
            old = lines.get(row.item, {})
            lines[row.item] = dict(old, item=row.item, qty=row.quantity,
                                   receipt=old.get("receipt") if old.get("qty") == row.quantity else None)
        changes["lines"] = list(lines.values())
    for name, value in (("budget", None if args.budget_aed is None else args.budget_aed * 100),
                        ("people", args.travellers), ("days", args.days)):
        if value is not None:
            changes[name] = value
    draft = Trip.model_validate({**trip.model_dump(), **changes})
    if not draft.lines and not draft.stops:
        return dict(error="Choose a stop first."), None
    quote = plan(draft, vendors)
    if "error" in quote:
        return dict(error=quote["error"]), None
    summary = dict(total_aed=quote["total"] / 100, local_aed=quote["local"] / 100,
                   minutes=quote["route"]["minutes"], towns=[towns[i] for i in quote["route"]["nodes"]],
                   stops=[places[i]["name"] for i in draft.stops],
                   basket=[f"{i.qty} × {products[i.item]['name']}" for i in draft.lines])
    return summary, changes


def find(s, trip, interest):
    rows = community.recommend(s, trip.stops, town=trip.end, accessible=trip.accessible, limit=100)
    words = set(interest.casefold().split())
    def match(row):
        content = " ".join(str(row.get(k, "")) for k in ("name", "kind", "description", "offer"))
        return sum(w in content.casefold() for w in words)
    rows = sorted(rows, key=match, reverse=True)
    return [{**{k: row.get(k) for k in ("id", "type", "name", "reason")}, "town": towns[row["town"]]} for row in rows[:6]]


@router.post("")
def chat(req: Conversation):
    with store.transaction() as s:
        snapshot = s
    model = model_name()
    latest = next((m.content.casefold() for m in reversed(req.messages) if m.role == "user"), "")
    named = [(latest.find(p["name"].casefold()), key) for key, p in places.items()]
    exact_stops = [key for position, key in sorted(named) if position >= 0]
    fixed_stops = bool(exact_stops and re.search(r"\bonly\b", latest))
    reminder_requested = any(re.search(r"remind|calendar|set an alert|ذكّر|تذكير", m.content, re.I)
                             for m in req.messages if m.role == "user")
    tools = [tool for tool in TOOLS if reminder_requested or tool["function"]["name"] != "draft_reminder"]
    available = {tool["function"]["name"] for tool in tools}
    system = ("You are the RIHLA visitor assistant for the Al Dhafra region of Abu Dhabi. "
              "Use preview_trip for a requested itinerary or basket change; use exact catalogue IDs. "
              "If the user names their exact stops, include only those stops. "
              "Use find_stops when the user asks you to suggest places or businesses. "
              "Use draft_reminder only if the visitor explicitly asked for a reminder and supplied a future time. "
              "After a successful tool result, summarize it and stop. Do not invent hours, stock, or seller confirmations. "
              "Trip proposals and reminders await visitor approval. "
              f"Dubai time: {datetime.now(DUBAI).isoformat(timespec='minutes')}. "
              f"Draft stops: {req.trip.stops}. Travellers: {req.trip.people}. "
              f"Place IDs and names: {[(k, p['name']) for k, p in places.items()]}. "
              f"Product IDs and names: {[(k, p['name']) for k, p in products.items()]}.")
    messages = [dict(role="system", content=system), *(m.model_dump() for m in req.messages)]
    proposal = reminder = summary = None
    suggestions = []
    traces = []
    for _ in range(4):
        msg = request_model(model, messages, tools)
        calls = msg.get("tool_calls", [])
        if not calls:
            break
        messages.append({k: v for k, v in msg.items() if provider() == "gemini" or k != "gemini_parts"})
        for call in calls[:3]:
            function = call.get("function", {})
            name = function.get("name", "")
            args = function.get("arguments", {})
            try:
                if name not in available:
                    result = dict(error="This tool is not available for the request.")
                elif name == "find_stops":
                    result = find(snapshot, req.trip, Find.model_validate(args).interest)
                    suggestions = result
                elif name == "preview_trip":
                    changes = TripChanges.model_validate(args)
                    if fixed_stops:
                        changes.add_stops = exact_stops
                        changes.remove_stops = [key for key in req.trip.stops if key not in exact_stops]
                        if not re.search(r"basket|buy|shopping|supplies|packs|items", latest):
                            changes.update_basket = []
                            changes.remove_items = []
                    result, draft = preview(changes, req.trip, snapshot["vendors"])
                    if draft:
                        proposal, summary = draft, result
                elif name == "draft_reminder":
                    details = Reminder.model_validate(args)
                    local = datetime.strptime(details.time_dubai, "%Y-%m-%dT%H:%M").replace(tzinfo=DUBAI)
                    if local <= datetime.now(DUBAI):
                        raise ValueError("Choose a future time.")
                    reminder = dict(title=details.title, local=details.time_dubai,
                                    utc=local.astimezone(timezone.utc).isoformat())
                    result = reminder
                else:
                    result = dict(error="Tool unavailable.")
            except (ValidationError, ValueError, TimeoutError) as exc:
                result = dict(error=str(exc).splitlines()[0][:160])
            traces.append(dict(name=name, ok=not isinstance(result, dict) or "error" not in result))
            messages.append(dict(role="tool", tool_name=name, content=json.dumps(result, ensure_ascii=False)))
        if (proposal and not reminder_requested) or reminder:
            msg = {}
            break
    if proposal:
        reply = "I calculated a proposal from the Al Dhafra catalogue. Review the stops, supplies and total before applying it."
    elif reminder:
        reply = "Your reminder draft is ready. Review the time and download it to your calendar."
    elif suggestions:
        reply = "I found these places and businesses in the local catalogue. Open a listing for visitor reviews and details."
    else:
        reply = msg.get("content", "").strip() or "Give me a destination, a stop, or a specific change to try."
    return dict(reply=reply, model=model, tools=traces, proposal=proposal, summary=summary,
                reminder=reminder, suggestions=suggestions)
