#!/usr/bin/env python3
"""Photographs every site in karya.json. Usage: foto_web.py <out-dir>"""
import json, pathlib, sys
from playwright.sync_api import sync_playwright

HERE, OUT = pathlib.Path(__file__).parent, pathlib.Path(sys.argv[1])
OUT.mkdir(parents=True, exist_ok=True)
failed = []
with sync_playwright() as p:
    browser = p.chromium.launch()
    for site in json.loads((HERE / "karya.json").read_text())["web"]:
        page = browser.new_page(viewport={"width": 1280, "height": 800}, device_scale_factor=1.25, locale="id-ID",
                                timezone_id="Asia/Jakarta", color_scheme="light", reduced_motion="reduce")
        try:
            page.goto(site["url"], wait_until="networkidle", timeout=60000)
            page.wait_for_timeout(6000)  # opening animations
            height = min(page.evaluate("document.documentElement.scrollHeight"), 3200)
            page.screenshot(path=str(OUT / f"{site['slug']}.png"), full_page=True, clip={"x": 0, "y": 0, "width": 1280, "height": height})
        except Exception as error:
            failed.append(site["slug"]); print("GAGAL", site["slug"], str(error)[:300])
        page.close()
    browser.close()
print("gagal:", failed or "tidak ada")
