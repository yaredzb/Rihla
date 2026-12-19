import asyncio
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from . import agent, community, intelligence, store, supply
from .catalog import DATA, Trip, categories, events, places, products, roads, towns
from .solver import plan


def run_due():
    with store.transaction() as s:
        for r in s["schedules"]:
            supply.cycle(s, r)


async def background():
    while True:
        try:
            await asyncio.to_thread(run_due)
        except (TimeoutError, ValueError):
            import logging

            logging.exception("Schedule check failed. Retrying next minute.")
        await asyncio.sleep(60)


def warm():
    """Load the matching model and solver once, so the first visitor after a
    restart does not wait for them."""
    import logging

    try:
        intelligence.matches("dates")
        with store.transaction() as s:
            vendors = s["vendors"]
        plan(Trip(lines=[{"item": "dates", "qty": 1}], stops=["farm"]), vendors)
    except Exception:
        logging.exception("Warm-up failed; first requests may be slower.")


@asynccontextmanager
async def lifespan(app):
    community.seed_samples()
    worker = asyncio.create_task(background())
    warming = asyncio.create_task(asyncio.to_thread(warm))
    yield
    warming.cancel()
    worker.cancel()


app = FastAPI(lifespan=lifespan)
app.include_router(community.router)
app.include_router(agent.router)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health():
    """Cheap endpoint for uptime pings and Render's health check."""
    return {"ok": True}


@app.exception_handler(ValueError)
@app.exception_handler(TimeoutError)
def invalid(request: Request, exc):
    return JSONResponse(status_code=409, content=dict(detail=str(exc)[:250]))


@app.get("/api/state")
def state():
    with store.transaction() as s:
        return dict(
            towns=towns,
            places=places,
            products=products,
            events=events,
            categories=categories,
            coords=[n["location"] for n in roads["sources"]],
            online=bool(intelligence.provider()),
            ai=intelligence.provider(),
            today=supply.today().isoformat(),
            **{k: v for k, v in s.items() if k not in ("holds", "community")},
        )


@app.post("/api/extract")
def extract(req: intelligence.Request):
    try:
        return intelligence.extract(req)
    except ValueError:
        raise
    except Exception:
        raise ValueError(
            "Model unavailable. Switch to manual entry or check model configuration."
        )


@app.post("/api/search")
def search(req: intelligence.Request):
    return intelligence.matches(req.text)


@app.post("/api/plan")
def quote(trip: Trip):
    with store.transaction() as s:
        vendors = s["vendors"]
    return plan(trip, vendors)


@app.post("/api/explain")
def reason(trip: Trip):
    p = quote(trip)
    try:
        return dict(text=intelligence.explain(dict(plan=p, priorities=trip.weights)))
    except Exception:
        raise ValueError("Explanation unavailable. See the calculated breakdown.")


@app.post("/api/hold")
def hold(trip: Trip, accepted: dict, request: Request):
    with store.transaction() as s:
        h = store.reserve(s, trip, accepted)
        # Link the booking to the signed-in visitor so they can follow it.
        account = community.person(s, request, False)
        if account:
            h.update(account=account["id"], customer=account["name"])
        return h


@app.post("/api/finish")
def finish(d: dict):
    with store.transaction() as s:
        return store.finish(s, d["id"], d.get("confirm") is True)


@app.post("/api/vendor")
def update(d: dict):
    with store.transaction() as s:
        v = store.vendor(s, d["id"])
        if d.get("name", "").strip():
            v["name"] = d["name"].strip()[:50]
        if "capacity" in d:
            v["capacity"] = max(0, min(999, int(d["capacity"])))
        if d.get("item") in v["prices"]:
            k = d["item"]
            v["stock"][k] = max(0, min(999, int(d["stock"])))
            v["prices"][k] = max(1, min(10000000, int(d["price"])))


@app.post("/api/advance")
def advance(d: dict):
    with store.transaction() as s:
        order = next(x for x in s["orders"] if x["id"] == d["id"])
        status = order["status"]
        steps = (
            ["Booked", "Completed"]
            if d["vendor"] == "host"
            else ["Received", "Preparing", "Ready", "Completed"]
        )
        i = steps.index(status[d["vendor"]])
        status[d["vendor"]] = steps[min(i + 1, len(steps) - 1)]
        if (
            status[d["vendor"]] == "Completed"
            and i < len(steps) - 1
            and d["vendor"] != "host"
        ):
            store.vendor(s, d["vendor"])["capacity"] += sum(
                x["qty"] for x in order["plan"]["items"] if x["vendor"] == d["vendor"]
            )


@app.post("/api/unmet")
def unmet(t: Trip):
    with store.transaction() as s:
        for k in plan(t, s["vendors"]).get("short", []):
            s["unmet"][k] = s["unmet"].get(k, 0) + 1


@app.post("/api/schedule")
def schedule(req: supply.Schedule):
    with store.transaction() as s:
        row = supply.create(s, req)
        supply.cycle(s, row)
        return row


@app.post("/api/cycle")
def cycle(d: dict):
    with store.transaction() as s:
        row = next(x for x in s["schedules"] if x["id"] == d["id"])
        supply.cycle(s, row, d["action"], d["next"])


out = DATA.parent / "web" / "out"
if out.exists():
    app.mount("/", StaticFiles(directory=out, html=True))
