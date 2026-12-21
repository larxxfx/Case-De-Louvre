#!/usr/bin/env python3
"""Giriş ekranı (/) görselleri — marka sahibinin son kararı (21 Aralık 2026):
design/reference/referans-13-giris-son-dikey.png (1024x1536, telefon ve dikey tablet) ve
design/reference/referans-14-giris-son-yatay.png (1505x1045, yatay tablet ve masaüstü).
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


dikey = Image.open(REF / "referans-13-giris-son-dikey.png").convert("RGB")
yatay = Image.open(REF / "referans-14-giris-son-yatay.png").convert("RGB")
assert dikey.size == (1024, 1536) and yatay.size == (1505, 1045), (dikey.size, yatay.size)
kaydet(dikey, "giris-son-dikey", [1024, 768, 560])
kaydet(yatay, "giris-son-yatay", [1505, 1100, 800])
# Kenar zemini: görselin kendisi, küçük ve bulanık (yükleme sırasında arkada görünür)
for ad, im in (("giris-son-dikey", dikey), ("giris-son-yatay", yatay)):
    k = im.resize((im.width // 8, im.height // 8), Image.LANCZOS)
    k.save(IMG / f"{ad}-zemin.jpg", quality=70, optimize=True)
# Paylaşım görseli (1200x630): yatay görselden tente, marka adı, slogan ve düğme
og = yatay.crop((0, 145, 1505, 935)).resize((1200, 630), Image.LANCZOS)
og.save(IMG / "giris-son-og-1200.jpg", quality=86, optimize=True, progressive=True)
print("tamam")
