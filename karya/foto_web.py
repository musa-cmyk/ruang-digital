#!/usr/bin/env python3
"""Photographs every site in karya.json as a laptop and as a phone. Usage: foto_web.py <out-dir>"""
import json, pathlib, sys
from playwright.sync_api import sync_playwright

HERE, OUT = pathlib.Path(__file__).parent, pathlib.Path(sys.argv[1])
OUT.mkdir(parents=True, exist_ok=True)
SCREENS = [("", dict(viewport={"width": 1280, "height": 800}, device_scale_factor=1.25), 3200),
           ("-hp", dict(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True), 3400)]
failed = []
with sync_playwright() as p:
    browser = p.chromium.launch()
    for site in json.loads((HERE / "karya.json").read_text())["web"]:
        for suffix, screen, tallest in SCREENS:
            page = browser.new_page(**screen, locale="id-ID", timezone_id="Asia/Jakarta", color_scheme="light", reduced_motion="reduce")
            try:
                page.goto(site["url"], wait_until="networkidle", timeout=60000)
                page.wait_for_timeout(6000)  # opening animations
                height = min(page.evaluate("document.documentElement.scrollHeight"), tallest)
                for y in range(0, height, 600): page.evaluate(f"scrollTo(0,{y})"); page.wait_for_timeout(150)  # pictures that load late
                # A bar fixed to the bottom would land in the middle of a full-page picture.
                page.evaluate("""() => document.querySelectorAll('body *').forEach(e => { const b = e.getBoundingClientRect(); if (getComputedStyle(e).position === 'fixed' && b.top > innerHeight / 2) e.style.setProperty('display', 'none', 'important') })""")
                page.evaluate("scrollTo(0,0)"); page.wait_for_timeout(800)
                page.screenshot(path=str(OUT / f"{site['slug']}{suffix}.png"), full_page=True, clip={"x": 0, "y": 0, "width": screen["viewport"]["width"], "height": height})
            except Exception as error:
                failed.append(site["slug"] + suffix); print("GAGAL", site["slug"] + suffix, str(error)[:300])
            page.close()
    browser.close()
print("gagal:", failed or "tidak ada")
