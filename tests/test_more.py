from types import SimpleNamespace
from api import intelligence, store
from api.catalog import Trip, Line
from api.solver import plan


def test_receipt_units():
    item = SimpleNamespace(quantity=2000, unit="g")
    assert intelligence.packs(item, "dates") == 2
    assert intelligence.packs(item, "water") is None
    item.quantity = 1250
    assert intelligence.packs(item, "dates") is None


def test_exclusions_and_substitution():
    vs = store.seed()["vendors"]
    t = Trip(lines=[Line(item="dates", qty=2)])
    for v in vs:
        if "dates" in v["stock"]:
            v["stock"]["dates"] = 0
    p = plan(t, vs)
    assert p["short"] == ["dates"]
    assert p["replacements"][0]["new"] == "rutab"
    assert t.lines[0].item == "dates"
    assert plan(Trip(stops=["dunes"], accessible=True), vs)["error"]


def test_stock_and_price():
    vs = store.seed()["vendors"]
    t = Trip(lines=[Line(item="dates", qty=2)], weights=[0, 0, 100])
    a = plan(t, vs)
    v = next(v for v in vs if v["id"] == a["items"][0]["vendor"])
    v["prices"]["dates"] += 100
    assert plan(t, vs)["score"] >= a["score"]
    v["stock"]["dates"] = 0
    assert all(i["vendor"] != v["id"] for i in plan(t, vs)["items"])


def test_offline_fallback(monkeypatch):
    monkeypatch.setenv("OPENAI_API_KEY", "test")

    def fail(req):
        raise ConnectionError()

    monkeypatch.setattr(intelligence, "hosted", fail)
    parsed = intelligence.extract(intelligence.Request(text="2 kg dates"))
    assert not parsed["online"]
    assert parsed["suggestions"][0][0]["packs"] == 2
