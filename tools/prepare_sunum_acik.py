#!/usr/bin/env python3
"""Kutu bölümü görseli: mevcut ambalaj fotoğrafından (sunum-genis-1774.jpg) yalnızca açık kutunun kesiti.
Sertifika kartı ve kapalı kutu kadraj dışında kalır (16 Aralık 2026 kararı: sertifika gösterilmez).
Görsel yeniden çizilmez; yalnızca kırpılır ve sıkıştırılır.
Kullanım: python3 tools/prepare_sunum_acik.py"""
from pathlib import Path
from PIL import Image
ROOT = Path(__file__).resolve().parent.parent
IMG = ROOT / "src" / "assets" / "img"
im = Image.open(IMG / "sunum-genis-1774.jpg").convert("RGB")
kes = im.crop((515, 34, 1110, 704))  # açık kutu: kapak, iç kapak ve kadife yuva (sol kenar CSS ile zemine karışır)
for w in (595, 400):
    r = kes if w == kes.width else kes.resize((w, round(kes.height * w / kes.width)), Image.LANCZOS)
    r.save(IMG / f"sunum-acik-{w}.jpg", quality=88, optimize=True, progressive=True)
    r.save(IMG / f"sunum-acik-{w}.webp", quality=86, method=6)
    r.save(IMG / f"sunum-acik-{w}.avif", quality=64)
print("sunum-acik:", kes.size)
