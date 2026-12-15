from itertools import product

import pytest

from api import store, supply
from api.catalog import Line, Trip
from api.intelligence import matches, simple
from api.routing import leg
from api.solver import plan


def basket(**kw):
    return Trip(lines=[Line(item="dates", qty=2), Line(item="tent", qty=1)], **kw)


def test_optimum_matches_enumeration():
    vendors = store.seed()["vendors"]
    t = basket(weights=[100, 0, 0])
    p = plan(t, vendors)
    costs = []
    for hub, a, b, c in product([1, 2, 3, 4], vendors, vendors, vendors):
        offers = [a, b, c]
        if not all(
            k in v["prices"] for k, v in zip(["dates", "dates", "tent"], offers)
        ):
            continue
        unique = {v["id"]: v for v in offers}
        if any(leg(v["town"], hub)[0] > 125 for v in offers):
            continue
        fees = 700 + sum(200 + leg(v["town"], hub)[0] * 6 for v in unique.values())
        costs.append(
            a["prices"]["dates"] + b["prices"]["dates"] + c["prices"]["tent"] + fees
        )
    assert p["total"] == min(costs)


def test_weights_stop_and_caps():
    vs = store.seed()["vendors"]
    a = plan(basket(weights=[100, 0, 0]), vs)
    b = plan(basket(weights=[0, 0, 100], stops=["farm"]), vs)
    assert b["local"] > a["local"] and 6 in b["route"]["nodes"]
    assert b["other"] and not a["other"]
    assert plan(basket(caps={"Equipment": 20000}), vs)["alternative"]
    assert plan(basket(budget=100), vs)["error"]
    for p in (a, b):
        assert p["total"] == sum(p["spend"].values())
        assert (
            p["total"]
            == sum(x["price"] * x["qty"] for x in p["items"])
            + p["spend"]["Fulfilment"]
            + p["spend"]["Experiences"]
        )


def test_hold_and_race(tmp_path, monkeypatch):
    monkeypatch.setattr(store, "DB", str(tmp_path / "demo.sqlite"))
    t = Trip(lines=[Line(item="tent", qty=1, vendor="dune")])
    with store.transaction() as s:
        store.vendor(s, "dune")["stock"]["tent"] = 1
        p = plan(t, s["vendors"])
        h = store.reserve(s, t, p)
        with pytest.raises(ValueError):
            store.reserve(s, t, p)
        h["expires"] = 0
    with store.transaction() as s:
        assert not s["holds"]
        store.finish(s, store.reserve(s, t, p)["id"], False)
        key = store.reserve(s, t, p)["id"]
        store.finish(s, key)
        store.finish(s, key)
        assert len(s["orders"]) == 1


@pytest.mark.parametrize(
    "auto,delta,expected", [(True, 0, 1), (True, 100, 0), (False, 0, 0)]
)
def test_schedule(auto, delta, expected):
    s = store.seed()
    t = Trip(
        lines=[Line(item="tent", qty=1, vendor="dune")],
        end=3,
        budget=80000,
        delivery=True,
    )
    store.vendor(s, "dune")["prices"]["tent"] = 77500 + delta
    day = supply.today().isoformat()
    r = supply.create(
        s, supply.Schedule(trip=t, start=day, interval=7, window="08:00", auto=auto)
    )
    supply.cycle(s, r)
    supply.cycle(s, r)
    assert len(s["orders"]) == expected
    if not auto:
        supply.cycle(s, r, "approve", day)
        supply.cycle(s, r, "approve", day)
        assert len(s["orders"]) == 1


def test_matching():
    assert matches("bottled mineral water")[0]["item"] == "water"
    assert simple("Family of five visiting Liwa for three days").people == 5


PRESETS = {
    "best value": [100, 0, 0],
    "most convenient": [0, 100, 0],
    "balanced": [40, 30, 30],
    "community first": [0, 0, 100],
}


def family(**kw):
    lines = [("dates", 2), ("tent", 1), ("water", 3), ("meal", 5)]
    return Trip(
        days=3,
        people=5,
        stops=["farm", "fort"],
        lines=[Line(item=i, qty=q) for i, q in lines],
        **kw,
    )


def signature(p):
    return p["hub"], sorted((i["item"], i["vendor"], i["qty"]) for i in p["items"])


def test_presets_give_distinct_plans():
    vs = store.seed()["vendors"]
    plans = {k: plan(family(weights=w), vs) for k, w in PRESETS.items()}
    assert len({repr(signature(p)) for p in plans.values()}) == 4
    total = {k: p["total"] for k, p in plans.items()}
    local = {k: p["local"] for k, p in plans.items()}
    minutes = {k: p["route"]["minutes"] for k, p in plans.items()}
    # Each preset wins on what it names, and Balanced sits between the extremes.
    assert total["best value"] == min(total.values())
    assert local["community first"] == max(local.values())
    assert minutes["most convenient"] == min(minutes.values())
    assert local["best value"] < local["balanced"] < local["community first"]
    assert total["best value"] < total["balanced"] < total["community first"]


def test_more_community_weight_never_lowers_local_spend():
    vs = store.seed()["vendors"]
    spend = [plan(family(weights=[100 - c, 0, c]), vs)["local"] for c in range(0, 101, 20)]
    assert spend == sorted(spend) and spend[0] < spend[-1]


def test_no_token_splits():
    vs = store.seed()["vendors"]
    lines = [Line(item="water", qty=40), Line(item="meal", qty=5)]
    for w in PRESETS.values():
        p = plan(Trip(lines=lines, weights=w), vs)
        for x in lines:
            for i in p["items"]:
                if i["item"] == x.item:
                    stock = next(v for v in vs if v["id"] == i["vendor"])["stock"][x.item]
                    assert i["qty"] >= min(stock, -(-x.qty // 4))
