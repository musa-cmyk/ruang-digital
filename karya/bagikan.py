#!/usr/bin/env python3
"""Makes the 1200×630 JPG that chat apps show for each work page. Usage: bagikan.py  (run from anywhere, after changing a picture)"""
import pathlib
from PIL import Image, ImageDraw

DIR = pathlib.Path(__file__).parent.parent / "apps/website/public/karya"
TOUR = {"permintaan", "penawaran", "proyek", "invoice", "dashboard"}
OUT = DIR / "bagikan"; OUT.mkdir(exist_ok=True)

def rounded(image, radius):
    mask = Image.new("L", (image.width * 3, image.height * 3)); ImageDraw.Draw(mask).rounded_rectangle((0, 0, mask.width - 1, mask.height - 1), radius * 3, fill=255)
    return mask.resize(image.size, Image.LANCZOS)
def fit(path, width, height):
    image = Image.open(path).convert("RGB"); scale = max(width / image.width, height / image.height)
    image = image.resize((round(image.width * scale), round(image.height * scale)), Image.LANCZOS)
    left = (image.width - width) // 2
    return image.crop((left, 0, left + width, height))

for source in sorted(DIR.glob("*.webp")):
    slug = source.stem
    if slug.endswith("-hp") or slug in TOUR: continue
    phone = DIR / f"{slug}-hp.webp"
    if phone.exists():
        card = Image.new("RGB", (1200, 630), "#A3FF3F")
        screen = fit(source, 960, 570); card.paste(screen, (60, 60), rounded(screen, 22))
        frame = Image.new("RGB", (256, 530), "#0B1220"); card.paste(frame, (890, 75), rounded(frame, 36))
        small = fit(phone, 236, 510); card.paste(small, (900, 85), rounded(small, 27))
    else: card = fit(source, 1200, 630) if Image.open(source).height > Image.open(source).width * .7 else fit(source, 1200, 750).crop((0, 60, 1200, 690))
    card.save(OUT / f"{slug}.jpg", quality=84)
    print(slug)
