"""Open an existing local instance or serve the production export."""

import sys
import threading
import time
import webbrowser
from pathlib import Path
from urllib.request import urlopen

import uvicorn

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
URL = "http://127.0.0.1:8010"


def running():
    try:
        with urlopen(URL + "/api/state", timeout=1) as r:
            return b'"towns"' in r.read()
    except OSError:
        return False


def open_when_ready():
    for _ in range(30):
        if running():
            webbrowser.open(URL)
            return
        time.sleep(0.5)


if __name__ == "__main__":
    if running():
        webbrowser.open(URL)
    else:
        print("Keep this window open for RIHLA. Press Ctrl+C to stop.")
        threading.Thread(target=open_when_ready, daemon=True).start()
        uvicorn.run("api.main:app", host="127.0.0.1", port=8010)
