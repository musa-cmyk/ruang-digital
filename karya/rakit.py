#!/usr/bin/env python3
"""Turns raw captures into website pictures: phone screens side by side, everything as WebP. Usage: rakit.py <raw-dir> <out-dir>"""
import json, pathlib, sys
from PIL import Image, ImageDraw

HERE, RAW, OUT = pathlib.Path(__file__).parent, pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
config = json.loads((HERE / "karya.json").read_text())

for site in config["web"]:
    for suffix, width in (("", 1600), ("-hp", 640)):
        source = RAW / f"{site['slug']}{suffix}.png"
        if not source.exists(): continue
        shot = Image.open(source).convert("RGB")
        if shot.width > width: shot = shot.resize((width, round(shot.height * width / shot.width)), Image.LANCZOS)
        shot.save(OUT / f"{site['slug']}{suffix}.webp", quality=82, method=6)

for app in config["android"]:
    shots, seen = [], set()
    for shot in sorted(RAW.glob(f"{app['slug']}-[0-9].png")):  # a step that changed nothing gives the same picture twice
        if shot.read_bytes() not in seen: seen.add(shot.read_bytes()); shots.append(shot)
    shots = shots[:3]
    if not shots: continue
    canvas, height, gap = Image.new("RGB", (1600, 1000), app["latar"]), 900, 70
    screens = [Image.open(s).convert("RGB") for s in shots]
    screens = [s.resize((round(s.width * height / s.height), height), Image.LANCZOS) for s in screens]
    x = (1600 - sum(s.width for s in screens) - gap * (len(screens) - 1)) // 2
    for s in screens:
        mask = Image.new("L", (s.width * 4, height * 4)); ImageDraw.Draw(mask).rounded_rectangle((0, 0, s.width * 4 - 1, height * 4 - 1), 34 * 4, fill=255)
        frame = Image.new("L", ((s.width + 16) * 4, (height + 16) * 4)); ImageDraw.Draw(frame).rounded_rectangle((0, 0, frame.width - 1, frame.height - 1), 42 * 4, fill=255)
        canvas.paste("#0b1220", (x - 8, 42), frame.resize((s.width + 16, height + 16), Image.LANCZOS))
        canvas.paste(s, (x, 50), mask.resize(s.size, Image.LANCZOS))
        x += s.width + gap
    canvas.save(OUT / f"{app['slug']}.webp", quality=84, method=6)
print(sorted(p.name for p in OUT.iterdir()))
