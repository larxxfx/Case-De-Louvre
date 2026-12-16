#!/usr/bin/env python3
"""Kutu bölümü görseli: gerçek ambalaj fotoğrafından (design/reference/sunum-ambalaj-kaynak-1774.jpg) kapalı kutu,
açık kutu ve ÜRÜN SERTİFİKASI kartının birlikte göründüğü kesit (16 Aralık 2026: sertifika yeniden gösterilir).
Kutu ve sertifika yeniden çizilmez, değiştirilmez; yalnızca kırpılır ve sıkıştırılır.
Kullanım: python3 tools/prepare_sunum_set.py"""
from pathlib import Path
from PIL import Image
ROOT = Path(__file__).resolve().parent.parent
IMG = ROOT / "src" / "assets" / "img"
im = Image.open(ROOT / "design" / "reference" / "sunum-ambalaj-kaynak-1774.jpg").convert("RGB")
kes = im.crop((84, 22, 1094, 723))  # kapalı kutu + sertifika + açık kutu (sağdaki boş kadife dışarıda)
for w in (1010, 720, 460):
    r = kes if w == kes.width else kes.resize((w, round(kes.height * w / kes.width)), Image.LANCZOS)
    r.save(IMG / f"sunum-set-{w}.jpg", quality=86, optimize=True, progressive=True)
    r.save(IMG / f"sunum-set-{w}.webp", quality=84, method=6)
    r.save(IMG / f"sunum-set-{w}.avif", quality=62)
print("sunum-set:", kes.size)
