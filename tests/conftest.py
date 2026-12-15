import pytest


@pytest.fixture(autouse=True)
def no_hosted_ai(monkeypatch):
    """Tests never call a hosted model, even when .env holds a real key."""
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
