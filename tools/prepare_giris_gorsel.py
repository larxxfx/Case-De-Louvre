#!/usr/bin/env python3
"""Giriş ekranı (/) görselleri — marka sahibinin verdiği iki görsel (21 Aralık 2026):
design/reference/referans-10-giris-dikey.png (1086x1448, telefon ve dikey tablet) ve
design/reference/referans-11-giris-yatay.png (1448x1086, yatay tablet ve masaüstü).
Görseller yeniden çizilmez, yazıları silinmez; yalnızca boyutlandırılır ve sıkıştırılır.
Kullanım: python3 tools/prepare_giris_gorsel.py"""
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


dikey = Image.open(REF / "referans-10-giris-dikey.png").convert("RGB")
yatay = Image.open(REF / "referans-11-giris-yatay.png").convert("RGB")
assert dikey.size == (1086, 1448) and yatay.size == (1448, 1086), (dikey.size, yatay.size)
kaydet(dikey, "giris-kapi-dikey", [1086, 820, 600])
kaydet(yatay, "giris-kapi-yatay", [1448, 1100, 800])
# Kenar zemini: görselin kendisi, küçük ve bulanık (yalnızca görsel ekranı tam doldurmadığında, kenarlarda görünür)
for ad, im in (("giris-kapi-dikey", dikey), ("giris-kapi-yatay", yatay)):
    k = im.resize((im.width // 8, im.height // 8), Image.LANCZOS)
    k.save(IMG / f"{ad}-zemin.jpg", quality=70, optimize=True)
# Paylaşım görseli (1200x630): yatay görselden tente, marka adı, slogan ve düğme
og = yatay.crop((0, 70, 1448, 830)).resize((1200, 630), Image.LANCZOS)
og.save(IMG / "giris-kapi-og-1200.jpg", quality=86, optimize=True, progressive=True)
print("tamam")
