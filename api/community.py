"""Community directory, visitor feedback, business inbox and local accounts."""

import hashlib
import os
import secrets
import time
from typing import Literal

from fastapi import APIRouter, HTTPException, Request, Response
from pydantic import BaseModel, Field

from . import store
from .catalog import places, products, roads, towns
from .routing import leg

router = APIRouter(prefix="/api/community")
COOKIE = "rihla_session"
SESSION_AGE = 7 * 86400
IMAGES = {"palm": "forts", "kitchen": "harbour", "bees": "honey", "weave": "sadu"}


def data(s):
    return s.setdefault("community", {k: {} for k in (
        "accounts", "sessions", "listings", "reviews", "threads", "pairings"
    )})


def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()


def password(value, salt):
    return hashlib.scrypt(value.encode(), salt=bytes.fromhex(salt), n=16384, r=8, p=1).hex()


def person(s, request, required=True):
    c = data(s)
    session = c["sessions"].get(digest(request.cookies.get(COOKIE, "")))
    account = c["accounts"].get(session["account"]) if session and session["until"] > time.time() else None
    if required and not account:
        raise HTTPException(401, "Sign in to continue.")
    return account


def public_account(account):
    return {k: account[k] for k in ("id", "name", "role", "business")} if account else None


def business_directory(s):
    c = data(s)
    rows = {}
    for v in s["vendors"]:
        if v["kind"] == "Chain":
            continue
        item = next((k for k, n in v["stock"].items() if n > 0 and v["capacity"]), None)
        rows[v["id"]] = dict(id=v["id"], name=v["name"], town=v["town"], kind=v["kind"],
                             pic=IMAGES.get(v["id"], -2), offer="Try a Liwa honey tasting with a local maker." if v["id"] == "bees" else "", item=item, price=v["prices"].get(item))
    for key, listing in c["listings"].items():
        rows[key] = {**rows.get(key, dict(id=key, kind="Business", pic=-2, item=None)), **listing}
    claimed = {a["business"] for a in c["accounts"].values() if a["business"]}
    return {k: dict(v, canMessage=k in claimed) for k, v in rows.items()}


def catalogue(s):
    reviews = list(data(s)["reviews"].values())
    return dict(
        businesses=list(business_directory(s).values()),
        reviews=sorted(reviews, key=lambda r: r["created"], reverse=True),
        pairings=[p for p in data(s)["pairings"].values() if p["accepted"]],
    )


def recommend(s, stops, anchor=None, omit=(), town=3, accessible=False, limit=10):
    """Rank places and businesses by the road matrix from the most recent stop."""
    businesses = business_directory(s)
    previous = businesses.get(anchor) or places.get(anchor) or (places.get(stops[-1]) if stops else None)
    origin = previous["town"] if previous else town
    preferred = set()
    for p in data(s)["pairings"].values():
        if p["accepted"] and anchor in (p["source"], p["target"]):
            preferred.update((p["source"], p["target"]))
    candidates = []
    for kind, collection in (("place", places), ("business", businesses)):
        for key, entry in collection.items():
            target = f"{kind}:{key}"
            if target in omit or (kind == "place" and key in stops) or (kind == "business" and key == anchor):
                continue
            if accessible and kind == "place" and not entry["accessible"]:
                continue
            route = leg(origin, entry["town"])
            if route is None:
                continue
            minutes = route[0]
            paired = kind == "business" and key in preferred
            reason = ("Paired by the local businesses" if paired else
                      "In the same area" if minutes == 0 else f"About {minutes} minutes from {towns[origin]}")
            candidates.append((not paired, minutes, kind != "place", target,
                               dict(entry, target=target, type=kind, reason=reason, minutesAway=minutes)))
    return [r[-1] for r in sorted(candidates)[:limit]]


class Credentials(BaseModel):
    email: str = Field(min_length=5, max_length=150, pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
    password: str = Field(min_length=8, max_length=128)


class Registration(Credentials):
    name: str = Field(min_length=1, max_length=48)
    role: Literal["visitor", "business"] = "visitor"
    claim: str = Field(default="", max_length=60)
    invite: str = Field(default="", max_length=150)
    # Business profile, used when a business registers a new listing.
    business_name: str = Field(default="", max_length=60)
    kind: str = Field(default="", max_length=30)
    phone: str = Field(default="", max_length=30, pattern=r"^[0-9+()\-\s]*$")
    description: str = Field(default="", max_length=800)
    lat: float | None = Field(default=None, ge=22, le=25.5)
    lng: float | None = Field(default=None, ge=51, le=56.5)


KINDS = ("Farm", "Family", "Grocer", "Equipment", "Crafts", "Experience")


def nearest_town(lat, lng):
    """Closest regional town (1-6) to a point picked on the map."""
    coords = roads["sources"]
    return min(range(1, 7), key=lambda i: (coords[i]["location"][0] - lng) ** 2 + (coords[i]["location"][1] - lat) ** 2)


def sign_in(c, account, response):
    token = secrets.token_urlsafe(32)
    now = int(time.time())
    c["sessions"] = {k: v for k, v in c["sessions"].items() if v["until"] > now}
    c["sessions"][digest(token)] = dict(account=account["id"], until=now + SESSION_AGE)
    response.set_cookie(COOKIE, token, max_age=SESSION_AGE, httponly=True, samesite="strict",
                        secure=os.getenv("RIHLA_SECURE_COOKIE") == "1")
    return public_account(account)


@router.get("")
def directory(request: Request):
    with store.transaction() as s:
        return dict(catalogue(s), account=public_account(person(s, request, False)))


@router.post("/register")
def register(req: Registration, response: Response):
    name = req.name.strip()
    if not name:
        raise HTTPException(422, "Enter a display name.")
    # The pilot invitation is optional: when RIHLA_BUSINESS_INVITE is set,
    # business registration requires it; otherwise registration is open.
    gate = os.getenv("RIHLA_BUSINESS_INVITE", "")
    if req.role == "business" and gate and not secrets.compare_digest(digest(req.invite), digest(gate)):
        raise HTTPException(403, "Enter the invitation code provided by the pilot operator.")
    if req.role == "business" and not req.claim:
        if len(req.business_name.strip()) < 2:
            raise HTTPException(422, "Enter your business name.")
        if req.lat is None or req.lng is None:
            raise HTTPException(422, "Pick your location on the map.")
        if len(req.phone.strip()) < 7:
            raise HTTPException(422, "Enter a contact phone number.")
    salt = secrets.token_hex(16)
    hashed = password(req.password, salt)
    with store.transaction() as s:
        c = data(s)
        email = req.email.casefold()
        if any(a["email"] == email for a in c["accounts"].values()):
            raise HTTPException(409, "Use sign in for this email.")
        key = secrets.token_hex(16)
        shop = None
        if req.role == "business":
            shop = req.claim or key
            if req.claim and (shop not in business_directory(s) or
                              any(a["business"] == shop for a in c["accounts"].values())):
                raise HTTPException(409, "This listing cannot be claimed.")
        if req.role == "business":
            profile = dict(phone=req.phone.strip(), lat=req.lat, lng=req.lng)
            if not req.claim:
                town = nearest_town(req.lat, req.lng)
                kind = req.kind if req.kind in KINDS else "Family"
                c["listings"][shop] = dict(name=req.business_name.strip(), town=town, kind=kind,
                                           description=req.description.strip(), offer="", **profile)
                s["vendors"].append(dict(id=shop, name=req.business_name.strip(), town=town, kind=kind,
                                         capacity=50, prices={}, stock={}))
            else:
                listing = c["listings"].setdefault(shop, {})
                listing.update({k: v for k, v in profile.items() if v not in (None, "")})
        a = dict(id=key, email=email, name=name, role=req.role, business=shop, salt=salt, password=hashed)
        c["accounts"][key] = a
        return sign_in(c, a, response)


# Demo accounts so anyone trying the pilot can see both sides without signing up.
# Set RIHLA_SAMPLE_ACCOUNTS=0 to leave them out (for example on a real deployment).
SAMPLES = (
    dict(email="visitor@rihla.example", password="rihla-visitor", name="Sample visitor", role="visitor", business=None),
    dict(email="business@rihla.example", password="rihla-business", name="Sample owner",
         role="business", business="bees"),
)


def seed_samples():
    if os.getenv("RIHLA_SAMPLE_ACCOUNTS", "1") == "0":
        return
    with store.transaction() as s:
        c = data(s)
        for sample in SAMPLES:
            if any(a["email"] == sample["email"] for a in c["accounts"].values()):
                continue
            if sample["business"] and any(a["business"] == sample["business"] for a in c["accounts"].values()):
                continue  # someone already claimed this listing
            salt = secrets.token_hex(16)
            key = secrets.token_hex(16)
            c["accounts"][key] = dict(id=key, email=sample["email"], name=sample["name"], role=sample["role"],
                                      business=sample["business"], salt=salt,
                                      password=password(sample["password"], salt))


@router.post("/login")
def login(req: Credentials, response: Response):
    with store.transaction() as s:
        c = data(s)
        a = next((a for a in c["accounts"].values() if a["email"] == req.email.casefold()), None)
        computed = password(req.password, a["salt"] if a else "00" * 16)
        if not a or not secrets.compare_digest(computed, a["password"]):
            raise HTTPException(401, "Email or password is incorrect.")
        return sign_in(c, a, response)


@router.post("/logout")
def logout(request: Request, response: Response):
    with store.transaction() as s:
        data(s)["sessions"].pop(digest(request.cookies.get(COOKIE, "")), None)
    response.delete_cookie(COOKIE)
    return {"ok": True}


class FeedRequest(BaseModel):
    stops: list[str] = Field(default_factory=list, max_length=14)
    anchor: str | None = Field(default=None, max_length=60)
    omit: list[str] = Field(default_factory=list, max_length=80)
    town: int = Field(default=3, ge=1, le=len(towns) - 1)
    accessible: bool = False


@router.post("/recommendations")
def feed(req: FeedRequest):
    with store.transaction() as s:
        return recommend(s, req.stops, req.anchor, req.omit, req.town, req.accessible)


class Review(BaseModel):
    target: str = Field(max_length=70)
    stars: int = Field(ge=1, le=5)
    comment: str = Field(min_length=3, max_length=600)


@router.post("/reviews")
def review(req: Review, request: Request):
    with store.transaction() as s:
        account = person(s, request)
        kind, _, target = req.target.partition(":")
        valid = target in places if kind == "place" else kind == "business" and target in business_directory(s)
        if not valid or len(req.comment.strip()) < 3:
            raise HTTPException(422, "Choose a listing and describe your experience.")
        if account["role"] != "visitor":
            raise HTTPException(403, "Use a visitor account to review a place or business.")
        entry = dict(target=req.target, stars=req.stars, comment=req.comment.strip(),
                     author=account["name"], created=int(time.time()))
        data(s)["reviews"][f"{account['id']}:{req.target}"] = entry
        return entry


class Listing(BaseModel):
    name: str = Field(min_length=2, max_length=60)
    town: int = Field(ge=1, le=len(towns) - 1)
    description: str = Field(min_length=3, max_length=800)
    offer: str = Field(default="", max_length=160)
    phone: str = Field(default="", max_length=30, pattern=r"^[0-9+()\-\s]*$")
    lat: float | None = Field(default=None, ge=22, le=25.5)
    lng: float | None = Field(default=None, ge=51, le=56.5)


def owner(s, request):
    account = person(s, request)
    if not account["business"]:
        raise HTTPException(403, "Use a business account.")
    return account["business"]


@router.post("/listing")
def listing(req: Listing, request: Request):
    with store.transaction() as s:
        key = owner(s, request)
        listing = data(s)["listings"].setdefault(key, {})
        listing.update(req.model_dump())
        if req.lat is not None and req.lng is not None:
            listing["town"] = nearest_town(req.lat, req.lng)
        v = next((v for v in s["vendors"] if v["id"] == key), None)
        if v:
            v["name"], v["town"] = listing["name"], listing["town"]
        return business_directory(s)[key]


class Message(BaseModel):
    business: str = Field(default="", max_length=60)
    thread: str = Field(default="", max_length=60)
    text: str = Field(min_length=1, max_length=1000)
    stop: str = Field(default="", max_length=60)


def allowed(thread, account):
    return thread["visitor"] == account["id"] or thread["business"] == account["business"]


@router.get("/inbox")
def inbox(request: Request):
    with store.transaction() as s:
        account = person(s, request)
        c = data(s)
        threads = [t for t in c["threads"].values() if allowed(t, account)]
        pairs = [p for p in c["pairings"].values() if account["business"] in (p["source"], p["target"])]
        return dict(threads=threads, pairings=pairs)


@router.post("/messages")
def message(req: Message, request: Request):
    if not req.text.strip():
        raise HTTPException(422, "Write a message first.")
    with store.transaction() as s:
        account = person(s, request)
        c = data(s)
        if req.thread:
            thread = c["threads"].get(req.thread)
            if not thread or not allowed(thread, account):
                raise HTTPException(404, "Conversation unavailable.")
        else:
            shop = business_directory(s).get(req.business)
            if account["role"] != "visitor" or not shop or not shop["canMessage"]:
                raise HTTPException(422, "This business is unavailable for messaging.")
            thread = next((t for t in c["threads"].values() if
                           t["visitor"] == account["id"] and t["business"] == req.business), None)
            if not thread:
                key = secrets.token_hex(16)
                thread = dict(id=key, visitor=account["id"], visitorName=account["name"], business=req.business,
                              stop=places.get(req.stop, {}).get("name"), messages=[])
                c["threads"][key] = thread
        thread["messages"].append(dict(author=account["name"], role=account["role"],
                                       text=req.text.strip(), created=int(time.time())))
        return thread


class PairRequest(BaseModel):
    business: str = Field(max_length=60)


@router.post("/pairings")
def propose(req: PairRequest, request: Request):
    with store.transaction() as s:
        shop = owner(s, request)
        shops = business_directory(s)
        other = shops.get(req.business)
        if shop not in shops or not other or not other["canMessage"] or shop == req.business:
            raise HTTPException(422, "Choose a different participating business.")
        key = ":".join(sorted((shop, req.business)))
        return data(s)["pairings"].setdefault(key, dict(id=key, source=shop, target=req.business, accepted=False))


@router.post("/pairings/accept")
def accept(req: PairRequest, request: Request):
    with store.transaction() as s:
        shop = owner(s, request)
        pair = data(s)["pairings"].get(req.business)
        if not pair or pair["target"] != shop:
            raise HTTPException(404, "Invitation unavailable.")
        pair["accepted"] = True
        return pair


# ---------------------------------------------------------------------------
# Customer bookings and business operations (owner-scoped)
# ---------------------------------------------------------------------------

STEPS = ["Received", "Preparing", "Ready", "Completed"]


def booking_view(order):
    return {k: order.get(k) for k in ("id", "status", "plan", "trip", "created", "customer", "cancelled")}


@router.get("/bookings")
def bookings(request: Request):
    """Orders the signed-in visitor confirmed, newest first."""
    with store.transaction() as s:
        account = person(s, request)
        return [booking_view(o) for o in s["orders"] if o.get("account") == account["id"]]


class OrderRef(BaseModel):
    id: str = Field(max_length=60)


@router.post("/bookings/cancel")
def cancel(req: OrderRef, request: Request):
    with store.transaction() as s:
        account = person(s, request)
        order = next((o for o in s["orders"] if o["id"] == req.id and o.get("account") == account["id"]), None)
        if not order:
            raise HTTPException(404, "Booking unavailable.")
        if any(v not in ("Received", "Booked") for v in order["status"].values()):
            raise HTTPException(409, "Suppliers have started preparing this booking. Message them to change it.")
        if not order.get("cancelled"):
            store.release(s, order)
            order["cancelled"] = True
            order["status"] = {k: "Cancelled" for k in order["status"]}
        return booking_view(order)


def own_vendor(s, request):
    shop = owner(s, request)
    v = next((v for v in s["vendors"] if v["id"] == shop), None)
    if not v:
        listing = business_directory(s).get(shop, {})
        v = dict(id=shop, name=listing.get("name", "My business"), town=listing.get("town", 3),
                 kind=listing.get("kind", "Family"), capacity=50, prices={}, stock={})
        s["vendors"].append(v)
    return v


@router.get("/workspace")
def workspace(request: Request):
    with store.transaction() as s:
        v = own_vendor(s, request)
        orders, customers = [], {}
        for o in s["orders"]:
            if v["id"] not in o["status"]:
                continue
            lines = [x for x in o["plan"]["items"] if x["vendor"] == v["id"]]
            total = sum(x["qty"] * x["price"] for x in lines)
            name = o.get("customer") or "Guest visitor"
            orders.append(dict(id=o["id"], status=o["status"][v["id"]], lines=lines, total=total,
                               customer=name, created=o.get("created"), people=o["trip"].get("people"),
                               pickup=lines[0]["pickup"] if lines else v["town"]))
            row = customers.setdefault(o.get("account") or name, dict(name=name, orders=0, spent=0, last=0))
            row["orders"] += 1
            row["spent"] += total if o["status"][v["id"]] != "Cancelled" else 0
            row["last"] = max(row["last"], o.get("created") or 0)
        return dict(vendor=v, orders=orders, customers=sorted(customers.values(), key=lambda r: -r["last"]))


class Stock(BaseModel):
    item: str = Field(max_length=30)
    price: int = Field(default=0, ge=0, le=10000000)
    stock: int = Field(default=0, ge=0, le=999)
    remove: bool = False


@router.post("/inventory")
def inventory(req: Stock, request: Request):
    with store.transaction() as s:
        v = own_vendor(s, request)
        if req.item not in products:
            raise HTTPException(422, "Choose a catalogue product.")
        if req.remove:
            v["prices"].pop(req.item, None)
            v["stock"].pop(req.item, None)
        else:
            if req.price < 1:
                raise HTTPException(422, "Set a price above zero.")
            v["prices"][req.item] = req.price
            v["stock"][req.item] = req.stock
        return v


class Capacity(BaseModel):
    capacity: int = Field(ge=0, le=999)


@router.post("/capacity")
def capacity(req: Capacity, request: Request):
    with store.transaction() as s:
        v = own_vendor(s, request)
        v["capacity"] = req.capacity
        return v


@router.post("/orders/advance")
def advance(req: OrderRef, request: Request):
    with store.transaction() as s:
        v = own_vendor(s, request)
        order = next((o for o in s["orders"] if o["id"] == req.id and v["id"] in o["status"]), None)
        if not order or order["status"][v["id"]] not in STEPS:
            raise HTTPException(404, "Order unavailable.")
        i = STEPS.index(order["status"][v["id"]])
        if i < len(STEPS) - 1:
            order["status"][v["id"]] = STEPS[i + 1]
            if STEPS[i + 1] == "Completed":
                v["capacity"] += sum(x["qty"] for x in order["plan"]["items"] if x["vendor"] == v["id"])
        return dict(id=order["id"], status=order["status"][v["id"]])
