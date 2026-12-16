#!/usr/bin/env python3
"""Hakkımızda + ambalaj sunumu görseli (marka sahibinin verdiği tek görsel, 16 Aralık 2026). Kırpılmaz, yeniden
çizilmez; yalnızca boyutlandırılır ve sıkıştırılır. Kaynak: design/reference/referans-8-ambalaj-hakkimizda.png (2172x724).
Kullanım: python3 tools/prepare_ambalaj.py"""
from pathlib import Path
from PIL import Image
ROOT = Path(__file__).resolve().parent.parent
IMG = ROOT / "src" / "assets" / "img"
im = Image.open(ROOT / "design" / "reference" / "referans-8-ambalaj-hakkimizda.png").convert("RGB")
for w in (2172, 1600, 1100, 760):
    r = im if w == im.width else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    r.save(IMG / f"ambalaj-sunum-{w}.jpg", quality=88, optimize=True, progressive=True)
    r.save(IMG / f"ambalaj-sunum-{w}.webp", quality=86, method=6)
    r.save(IMG / f"ambalaj-sunum-{w}.avif", quality=64)
print("ambalaj-sunum:", im.size)
