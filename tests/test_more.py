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


def test_gemini_extraction_and_explanation(monkeypatch):
    from api import gemini

    monkeypatch.setenv("GEMINI_API_KEY", "test")
    calls = []

    def fake(system, parts, schema=None, timeout=35):
        calls.append((system, parts, schema))
        if schema:
            return (
                '{"origin": "Abu Dhabi", "destination": "Liwa", "people": 5, "days": 3,'
                ' "budget_aed": 1500, "stops": ["forts"], "items": [{"name": "dates",'
                ' "quantity": 2, "unit": "kg", "receipt_total_aed": null, "evidence": "2 kg dates"}],'
                ' "clarify": [], "preferences": [], "interests": ["Heritage"], "step_free": null}'
            )
        return "A short explanation."

    monkeypatch.setattr(gemini, "generate", fake)
    assert intelligence.provider() == "Gemini"
    image = "data:image/png;base64,iVBORw0KGgo="
    parsed = intelligence.extract(intelligence.Request(text="list", image=image))
    assert parsed["online"] and parsed["stops"] == ["forts"]
    assert calls[0][1][1] == {"inlineData": {"mimeType": "image/png", "data": "iVBORw0KGgo="}}
    vs = store.seed()["vendors"]
    t = Trip(stops=["farm"], lines=[Line(item="dates", qty=2)], weights=[0, 0, 100])
    result = dict(plan=plan(t, vs), priorities=t.weights)
    assert intelligence.explain(result) == "A short explanation."
    sent = calls[-1][1][0]["text"]
    assert "main priority: community" in sent and "'route'" not in sent
