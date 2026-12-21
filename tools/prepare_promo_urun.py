#!/usr/bin/env python3
"""Shopier afişi görseli (21 Aralık 2026): önceki leopar desenli kılıf görseli yerine iki gerçek ürün çekimi yan yana —
solda ILUMA PRIME Dikişli Kılıf (A-19, kırmızı kapitone, mermer kaide ve bordo kadife), sağda ILUMA Dikişli Deri Kılıf
(B-15, taba deri set). Fotoğraflar yeniden çizilmez; yalnızca kırpılır (ürünler bütünüyle kadrajda), boyutlandırılır ve
aralarına ince şampanya altını çizgi konur. Oran afişin oranıdır (664:244).
Kullanım: python3 tools/prepare_promo_urun.py"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
P = ROOT / "src" / "assets" / "products"
IMG = ROOT / "src" / "assets" / "img"
H = 600
W = round(H * 664 / 244)  # 1633
yarim = W // 2


def parca(slug, dosya, kutu):
    im = Image.open(P / slug / "photos" / dosya).convert("RGB").crop(kutu)
    return im.resize((yarim, H), Image.LANCZOS)


# Kırpımlar ürünlerin tamamını içerir (A-19 ürün y≈243–775 / 1254; B-15 ürünler y≈270–1080 / 1402)
sol = parca("iluma-prime-dikisli-kilif-a-19", "01-1254.jpg", (0, 110, 1254, 110 + round(1254 * H / yarim)))
sag = parca("iluma-dikisli-deri-kilif-b-15", "01-1122.jpg", (0, 255, 1122, 255 + round(1122 * H / yarim)))
im = Image.new("RGB", (W, H))
im.paste(sol, (0, 0))
im.paste(sag, (W - yarim, 0))
d = ImageDraw.Draw(im)
x = W // 2
d.line([(x - 2, 0), (x - 2, H)], fill=(24, 4, 8), width=3)
d.line([(x, 0), (x, H)], fill=(205, 170, 118), width=2)
for w in (W, 1100, 664):
    r = im if w == W else im.resize((w, round(H * w / W)), Image.LANCZOS)
    r.save(IMG / f"promo-ikili-{w}.jpg", quality=86, optimize=True, progressive=True)
    r.save(IMG / f"promo-ikili-{w}.webp", quality=84, method=6)
    r.save(IMG / f"promo-ikili-{w}.avif", quality=62)
print(W, H)
