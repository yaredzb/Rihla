from fastapi.testclient import TestClient

from api import agent, community, store
from api.main import app


def register(client, name, **details):
    return client.post("/api/community/register", json=dict(
        email=f"{name.lower()}@example.test", password="test-visitor-password", name=name, **details
    ))


def test_signed_in_visitors_can_review_and_only_participants_can_read_chat(tmp_path, monkeypatch):
    monkeypatch.setattr(store, "DB", str(tmp_path / "community.sqlite"))
    monkeypatch.setenv("RIHLA_BUSINESS_INVITE", "test-invitation")
    visitor, stranger, host = (TestClient(app) for _ in range(3))
    assert register(visitor, "Visitor").status_code == 200
    assert register(stranger, "Stranger").status_code == 200
    assert register(host, "Host", role="business", claim="palm", invite="wrong").status_code == 403
    assert register(host, "Host", role="business", claim="palm", invite="test-invitation").status_code == 200

    review = dict(target="place:farm", stars=5, comment="The grower explained how dates are harvested.")
    assert visitor.post("/api/community/reviews", json=review).status_code == 200
    assert visitor.post("/api/community/reviews", json={**review, "stars": 4}).status_code == 200
    assert visitor.post("/api/community/reviews", json={**review, "target": "business:palm"}).status_code == 200
    assert host.post("/api/community/reviews", json=review).status_code == 403
    assert [x["stars"] for x in stranger.get("/api/community").json()["reviews"] if x["target"] == "place:farm"] == [4]

    response = visitor.post("/api/community/messages", json=dict(business="palm", text="Can we visit?", stop="farm"))
    assert response.status_code == 200
    thread = response.json()["id"]
    assert stranger.get("/api/community/inbox").json()["threads"] == []
    assert stranger.post("/api/community/messages", json=dict(thread=thread, text="Private")).status_code == 404
    assert host.post("/api/community/messages", json=dict(thread=thread, text="Yes, contact us for a time.")).status_code == 200
    assert len(visitor.get("/api/community/inbox").json()["threads"][0]["messages"]) == 2
    assert "community" not in stranger.get("/api/state").json()
    assert "email" not in visitor.get("/api/community").json()["account"]


def test_agent_executes_planner_tool_and_returns_reviewable_proposal(tmp_path, monkeypatch):
    monkeypatch.setattr(store, "DB", str(tmp_path / "agent.sqlite"))
    def model(_, messages, tools):
        assert any(tool["function"]["name"] == "preview_trip" for tool in tools)
        return dict(role="assistant", content="", tool_calls=[
            {"function": {"name": "preview_trip", "arguments": {"add_stops": ["farm", "fort"], "travellers": 5, "budget_aed": 800}}}
        ])
    monkeypatch.setattr(agent, "request_model", model)
    client = TestClient(app)
    response = client.post("/api/assistant", json=dict(trip={}, messages=[dict(role="user", content="Plan Liwa for five")]))
    assert response.status_code == 200
    value = response.json()
    assert value["proposal"]["stops"] == ["farm", "fort"]
    assert value["tools"] == [{"name": "preview_trip", "ok": True}]
    assert client.get("/api/state").json()["orders"] == []


def test_open_business_signup_inventory_and_customer_bookings(tmp_path, monkeypatch):
    monkeypatch.setattr(store, "DB", str(tmp_path / "bookings.sqlite"))
    monkeypatch.delenv("RIHLA_BUSINESS_INVITE", raising=False)
    visitor, shop, other = (TestClient(app) for _ in range(3))
    assert register(shop, "Owner", role="business", business_name="Liwa Honey House", kind="Farm",
                    phone="+971 50 123 4567", lat=23.12, lng=53.77).status_code == 200
    me = shop.get("/api/community").json()
    listing = next(b for b in me["businesses"] if b["id"] == me["account"]["business"])
    assert listing["name"] == "Liwa Honey House" and listing["phone"] == "+971 50 123 4567"
    assert register(other, "Nobody", role="business", business_name="X").status_code == 422
    assert shop.post("/api/community/inventory", json=dict(item="dates", price=2500, stock=20)).status_code == 200
    assert visitor.post("/api/community/inventory", json=dict(item="dates", price=1, stock=1)).status_code == 401

    assert register(visitor, "Guest").status_code == 200
    trip = dict(stops=["farm"], lines=[dict(item="dates", qty=2, vendor=listing["id"])])
    plan = visitor.post("/api/plan", json=trip).json()
    assert plan["items"][0]["vendor"] == listing["id"]
    hold = visitor.post("/api/hold", json=dict(trip=trip, accepted=plan)).json()
    assert visitor.post("/api/finish", json=dict(id=hold["id"], confirm=True)).status_code == 200
    booked = visitor.get("/api/community/bookings").json()
    assert [b["id"] for b in booked] == [hold["id"]] and booked[0]["customer"] == "Guest"
    assert other.get("/api/community/bookings").status_code == 401

    work = shop.get("/api/community/workspace").json()
    assert work["orders"][0]["customer"] == "Guest" and work["customers"][0]["orders"] == 1
    assert shop.post("/api/community/orders/advance", json=dict(id=hold["id"])).json()["status"] == "Preparing"
    assert visitor.post("/api/community/bookings/cancel", json=dict(id=hold["id"])).status_code == 409


def test_sample_accounts_sign_in_on_both_sides(tmp_path, monkeypatch):
    monkeypatch.setattr(store, "DB", str(tmp_path / "samples.sqlite"))
    community.seed_samples()
    community.seed_samples()  # idempotent
    client = TestClient(app)
    for sample in community.SAMPLES:
        r = client.post("/api/community/login", json={"email": sample["email"], "password": sample["password"]})
        assert r.status_code == 200, r.text
        assert r.json()["role"] == sample["role"]
    assert client.get("/api/community/workspace").status_code == 200


def test_sample_accounts_can_be_turned_off(tmp_path, monkeypatch):
    monkeypatch.setattr(store, "DB", str(tmp_path / "none.sqlite"))
    monkeypatch.setenv("RIHLA_SAMPLE_ACCOUNTS", "0")
    community.seed_samples()
    r = TestClient(app).post("/api/community/login", json={"email": "visitor@rihla.example", "password": "rihla-visitor"})
    assert r.status_code == 401


def test_agent_uses_gemini_function_calling_when_a_key_is_set(tmp_path, monkeypatch):
    monkeypatch.setattr(store, "DB", str(tmp_path / "gemini-agent.sqlite"))
    monkeypatch.setenv("GEMINI_API_KEY", "test")
    from api import gemini
    seen = []

    def fake(system, contents, tools=None, config=None, timeout=35):
        seen.append(contents)
        names = {d["name"] for d in tools[0]["functionDeclarations"]}
        assert "preview_trip" in names
        schema = next(d for d in tools[0]["functionDeclarations"] if d["name"] == "preview_trip")["parametersJsonSchema"]
        assert "$ref" not in str(schema) and "$defs" not in schema
        return [{"functionCall": {"name": "preview_trip", "args": {"add_stops": ["farm"], "travellers": 4}},
                 "thoughtSignature": "sig"}]

    monkeypatch.setattr(gemini, "call", fake)
    response = TestClient(app).post("/api/assistant", json=dict(trip={}, messages=[dict(role="user", content="Liwa farm for four")]))
    assert response.status_code == 200, response.text
    value = response.json()
    assert value["proposal"]["stops"] == ["farm"]
    assert value["model"].startswith("gemini")
    assert seen[0] == [{"role": "user", "parts": [{"text": "Liwa farm for four"}]}]
    assert agent.provider() == "gemini"
    monkeypatch.setenv("RIHLA_AGENT_PROVIDER", "ollama")
    assert agent.provider() == "ollama"


def test_gemini_conversation_replays_function_calls_and_results():
    contents = agent.gemini_contents([
        dict(role="system", content="rules"),
        dict(role="user", content="hi"),
        dict(role="assistant", content="", gemini_parts=[{"functionCall": {"name": "find_stops", "args": {}}, "thoughtSignature": "s"}]),
        dict(role="tool", tool_name="find_stops", content="[1]"),
        dict(role="tool", tool_name="preview_trip", content='{"ok": true}'),
    ])
    assert [c["role"] for c in contents] == ["user", "model", "user"]
    assert contents[1]["parts"][0]["thoughtSignature"] == "s"
    assert len(contents[2]["parts"]) == 2
