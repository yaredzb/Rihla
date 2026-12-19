"""Google Gemini client for trip extraction and plan explanations.

Uses the Generative Language REST API directly, so no extra package is
needed. The key is read from GEMINI_API_KEY, which may be set in the
environment or in a local, uncommitted .env file at the project root.
"""

import base64
import json
import os
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
API = "https://generativelanguage.googleapis.com/v1beta/models/{}:generateContent"
FALLBACK = "gemini-3.1-flash-lite"  # used when the main model is busy


def load_env(path=ROOT / ".env"):
    """Read KEY=value lines into os.environ without overriding real env vars."""
    if not path.exists():
        return
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


load_env()


def configured():
    return bool(os.getenv("GEMINI_API_KEY"))


def models():
    first = os.getenv("RIHLA_GEMINI_MODEL", "gemini-2.5-flash")
    return [first] + ([FALLBACK] if first != FALLBACK else [])


def image_part(url):
    """Turn a data: URL from the browser into an inline image part."""
    head, _, data = url.partition(",")
    if not head.startswith("data:") or ";base64" not in head:
        raise ValueError("Unsupported image")
    base64.b64decode(data[:64] + "=" * (-len(data[:64]) % 4))  # sanity check
    return {"inlineData": {"mimeType": head[5:].split(";")[0], "data": data}}


def call(system, contents, tools=None, config=None, timeout=35):
    """One generateContent call with a full conversation; returns the reply's parts.

    Falls back to the lighter model when the main one is busy."""
    body = {"systemInstruction": {"parts": [{"text": system}]}, "contents": contents,
            "generationConfig": config or {"temperature": 0}}
    if tools:
        body["tools"] = tools
    data = json.dumps(body).encode()
    error = None
    for model in models():
        request = urllib.request.Request(API.format(model), data=data, headers={
            "x-goog-api-key": os.environ["GEMINI_API_KEY"], "content-type": "application/json"})
        try:
            with urllib.request.urlopen(request, timeout=timeout) as r:
                reply = json.load(r)
        except urllib.error.HTTPError as e:
            error = e
            if e.code in (429, 500, 503):
                continue
            raise
        return reply["candidates"][0]["content"].get("parts", [])
    raise error


def generate(system, parts, schema=None, timeout=35):
    """Return the model's text (JSON text when a schema is given)."""
    config = {"temperature": 0}
    if schema:
        config |= {"responseMimeType": "application/json", "responseJsonSchema": schema}
    body = json.dumps(
        {
            "systemInstruction": {"parts": [{"text": system}]},
            "contents": [{"role": "user", "parts": parts}],
            "generationConfig": config,
        }
    ).encode()
    error = None
    for model in models():
        request = urllib.request.Request(
            API.format(model),
            data=body,
            headers={
                "x-goog-api-key": os.environ["GEMINI_API_KEY"],
                "content-type": "application/json",
            },
        )
        try:
            with urllib.request.urlopen(request, timeout=timeout) as r:
                data = json.load(r)
        except urllib.error.HTTPError as e:
            error = e
            if e.code in (429, 500, 503):  # busy: try the lighter model
                continue
            raise
        parts = data["candidates"][0]["content"]["parts"]
        return "".join(p.get("text", "") for p in parts if not p.get("thought"))
    raise error
