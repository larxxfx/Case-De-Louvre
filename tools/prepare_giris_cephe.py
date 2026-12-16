#!/usr/bin/env python3
"""Giriş ekranı (mağaza cephesi) ve ana sayfa vitrin kaidesi görselleri — marka sahibinin verdiği görsellerden
(design/reference/referans-6-giris-cephe.png, referans-7-vitrin-kaide.png). Görseller yeniden çizilmez; yalnızca
kırpılır, boyutlandırılır ve sıkıştırılır (16 Aralık 2026).
Kullanım: python3 tools/prepare_giris_cephe.py"""
from pathlib import Path
from PIL import Image
ROOT = Path(__file__).resolve().parent.parent
REF = ROOT / "design" / "reference"
IMG = ROOT / "src" / "assets" / "img"


def kaydet(im, ad, genislikler, q=84):
    for w in genislikler:
        r = im if w == im.width else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        r.save(IMG / f"{ad}-{w}.jpg", quality=q + 2, optimize=True, progressive=True)
        r.save(IMG / f"{ad}-{w}.webp", quality=q, method=6)
        r.save(IMG / f"{ad}-{w}.avif", quality=q - 22)


cephe = Image.open(REF / "referans-6-giris-cephe.png").convert("RGB")  # 1086x1448
kaydet(cephe, "giris-cephe", [1086, 820, 600])
og = cephe.crop((0, 300, 1086, 870)).resize((1200, 630), Image.LANCZOS)  # paylaşım görseli: tente, marka, slogan
og.save(IMG / "giris-cephe-og-1200.jpg", quality=86, optimize=True, progressive=True)
kaide = Image.open(REF / "referans-7-vitrin-kaide.png").convert("RGB")  # 1505x1045
kaide = kaide.crop((640, 205, 1460, 1000))  # yalnızca mermer kaide, cam kemer ve üstündeki ürün (gömülü yazı yok)
kaydet(kaide, "vitrin-kaide", [820, 600])
print("giris-cephe:", cephe.size, "vitrin-kaide:", kaide.size)
