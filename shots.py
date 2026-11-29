#!/usr/bin/env python3
"""Serve app/ locally, render it in headless Chromium, and take the four entry screenshots.
Screenshots are saved as JPEG (quality 82) to stay well under the kit's 256 KiB-per-shot cap."""
import pathlib
import subprocess
import sys
import time
import urllib.request

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent
DEST = ROOT / "screenshots"
DEST.mkdir(exist_ok=True)
PORT = 8124
BASE = f"http://localhost:{PORT}"

server = subprocess.Popen(
    ["node", "serve.ts", "--port", str(PORT)],
    cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
)
try:
    for _ in range(50):
        try:
            urllib.request.urlopen(BASE + "/", timeout=1)
            break
        except Exception:
            time.sleep(0.2)

    shots = [
        ("1-overview", "#/", {"width": 1280, "height": 800}),
        ("2-budget", "#/budget", {"width": 1280, "height": 800}),
        ("3-insights", "#/insights", {"width": 1280, "height": 800}),
        ("4-overview-phone", "#/", {"width": 390, "height": 844}),
    ]
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=["--no-sandbox"])
        for name, route, viewport in shots:
            page = browser.new_page(viewport=viewport)
            page.goto(BASE + "/" + route)
            page.wait_for_function("window.__shotReady === true")
            page.wait_for_timeout(350)
            png = DEST / (name + ".png")
            page.screenshot(path=str(png))
            page.close()
            jpg = DEST / (name + ".jpg")
            Image.open(png).convert("RGB").save(jpg, quality=82)
            png.unlink()
            print(jpg.name, jpg.stat().st_size)
        browser.close()
finally:
    server.terminate()
