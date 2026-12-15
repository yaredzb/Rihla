from datetime import datetime, timedelta, timezone
from uuid import uuid4

from pydantic import BaseModel, Field

from .catalog import Trip
from .solver import plan
from .store import finish, reserve


def today():
    return datetime.now(timezone(timedelta(hours=4))).date()


class Schedule(BaseModel):
    trip: Trip
    start: str
    interval: int = Field(ge=1, le=365)
    window: str = Field(min_length=1, max_length=60)
    auto: bool


def create(s, d):
    if not d.trip.delivery or not d.trip.lines or d.trip.stops:
        raise ValueError("Add supplies and a delivery location.")
    if d.auto and not d.trip.budget:
        raise ValueError("Set a spending limit to enable automatic ordering.")
    if datetime.strptime(d.start, "%Y-%m-%d").date() < today():
        raise ValueError("Select today or later.")
    row = dict(
        **d.model_dump(), id=uuid4().hex, next=d.start, paused=False, review=None
    )
    s["schedules"].append(row)
    return row


def cycle(s, row, action="due", expected=None):
    if expected and row["next"] != expected:
        return
    if action == "toggle":
        row["paused"] = not row["paused"]
        return
    if row["paused"] or row["next"] > today().isoformat():
        return
    if action == "due" and row["next"] < today().isoformat():
        row["review"] = {"error": "Missed delivery date. Skip this cycle to resume."}
        return
    t = Trip(**row["trip"])
    if action != "skip":
        if row["review"] and action == "due":
            return
        p = plan(t, s["vendors"])
        if action == "approve" and (
            not row["review"]
            or any(
                p.get(key) != row["review"].get(key)
                for key in ("items", "total", "error")
            )
        ):
            row["review"] = p
            return
        if "error" in p or (not row["auto"] and action != "approve"):
            row["review"] = p
            return
        h = reserve(s, t, row["review"] if action == "approve" else p)
        o = finish(s, h["id"])
        o.update(schedule=row["id"], due=row["next"], window=row["window"])
    row["review"] = None
    row["next"] = (
        (datetime.fromisoformat(row["next"]) + timedelta(days=row["interval"]))
        .date()
        .isoformat()
    )
