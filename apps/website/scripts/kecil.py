"""Small copies of the pictures used on cards and shelves, in public/kecil. Run again after adding a picture:
   python3 apps/website/scripts/kecil.py            (needs Pillow)"""
import glob, os, sys
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public')
GROUPS = [('karya/*.webp', 480, .625), ('contoh/model-*.webp', 480, None), ('contoh/undangan/*.webp', 440, None), ('produk/*-sampul.webp', 440, None)]
for pattern, width, ratio in GROUPS:
    for path in sorted(glob.glob(os.path.join(ROOT, pattern))):
        name = os.path.relpath(path, ROOT)
        if pattern.startswith('karya') and name.endswith('-hp.webp'): continue
        image = Image.open(path).convert('RGB')
        if 'undangan' in pattern and image.size != (540, 960): continue   # only the cards, not the parts of the designs
        if ratio: image = image.crop((0, 0, image.width, min(image.height, round(image.width * ratio))))
        target = os.path.join(ROOT, 'kecil', name)
        os.makedirs(os.path.dirname(target), exist_ok=True)
        image.resize((width, round(image.height * width / image.width)), Image.LANCZOS).save(target, quality=74, method=6)
