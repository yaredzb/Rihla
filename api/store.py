import json
import os
import sqlite3
import time
from contextlib import contextmanager
from uuid import uuid4

from .catalog import DATA, suppliers
from .solver import plan

DB = os.getenv("RIHLA_DB", str(DATA / "demo.sqlite"))


def seed():
    return dict(
        vendors=[
            dict(
                id=k,
                name=n,
                town=t,
                kind=c,
                capacity=cap,
                prices={item: p * 100 for item, p in goods.items()},
                stock={item: cap for item in goods},
            )
            for k, n, t, c, cap, goods in suppliers
        ],
        orders=[],
        holds={},
        schedules=[],
        unmet={},
    )


def upgrade(state):
    """Add catalogue suppliers and offers introduced after a database was created.

    Existing stock, prices and names are kept as the businesses left them.
    """
    known = {v["id"]: v for v in state["vendors"]}
    for fresh in seed()["vendors"]:
        v = known.get(fresh["id"])
        if not v:
            state["vendors"].append(fresh)
            continue
        for item, price in fresh["prices"].items():
            if item not in v["prices"]:
                v["prices"][item] = price
                v["stock"][item] = fresh["stock"][item]


@contextmanager
def transaction():
    # A single aggregate and an immediate write lock keep the local demo atomic.
    db = sqlite3.connect(DB, timeout=15)
    try:
        db.execute(
            "create table if not exists demo (id integer primary key, snapshot text)"
        )
        db.execute("begin immediate")
        row = db.execute("select snapshot from demo where id=1").fetchone()
        state = json.loads(row[0]) if row else seed()
        upgrade(state)
        for key, h in list(state["holds"].items()):
            if h["expires"] <= time.time():
                release(state, state["holds"].pop(key))
        yield state
        snapshot = json.dumps(state)
        if not row or row[0] != snapshot:
            db.execute("insert or replace into demo values(1,?)", (snapshot,))
        db.commit()
    finally:
        db.close()


def reserve(state, t, accepted):
    if not t.lines and not t.stops:
        raise ValueError("Choose items or experiences first.")
    p = plan(t, state["vendors"])
    if "error" in p or any(
        p[k] != accepted.get(k)
        for k in ("items", "total", "hub", "direct", "route", "spend")
    ):
        raise ValueError(
            "Availability or prices changed. Review the recalculated plan."
        )
    key = uuid4().hex
    for x in p["items"]:
        v = vendor(state, x["vendor"])
        v["capacity"] -= x["qty"]
        v["stock"][x["item"]] -= x["qty"]
    hold = dict(id=key, trip=t.model_dump(), plan=p, expires=int(time.time()) + 600)
    state["holds"][key] = hold
    return hold


def vendor(state, key):
    return next(x for x in state["vendors"] if x["id"] == key)


def release(state, h):
    for x in h["plan"]["items"]:
        v = vendor(state, x["vendor"])
        v["stock"][x["item"]] += x["qty"]
        v["capacity"] += x["qty"]


def finish(state, key, confirm=True):
    existing = next((o for o in state["orders"] if o["id"] == key), None)
    if existing:
        return existing
    h = state["holds"].pop(key, None)
    if not h:
        raise ValueError("Reservation expired. Review your draft and reserve again.")
    if not confirm:
        release(state, h)
        return {}
    statuses = {x["vendor"]: "Received" for x in h["plan"]["items"]}
    if h["trip"]["stops"]:
        statuses["host"] = "Booked"
    h.update(status=statuses, created=int(time.time()))
    state["orders"].insert(0, h)
    return h
