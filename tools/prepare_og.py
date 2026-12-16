#!/usr/bin/env python3
"""Paylaşım görseli (og:image, 1200×630): sahibin bordo kadife fotoğrafı üzerinde giriş vitrinindeki gerçek ürün çekimi
(A-13), ince şampanya çerçeveyle. Ürün fotoğrafı yalnızca küçültülür; kırpılmaz, yeniden çizilmez.
Kullanım: python3 tools/prepare_og.py"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance
ROOT = Path(__file__).resolve().parent.parent
A = ROOT / "src" / "assets"
W, H = 1200, 630
k = Image.open(A / "kumas" / "kadife-1774.jpg").convert("RGB")
s = max(W / k.width, H / k.height)
k = k.resize((round(k.width * s), round(k.height * s)), Image.LANCZOS)
k = k.crop(((k.width - W) // 2, (k.height - H) // 2, (k.width - W) // 2 + W, (k.height - H) // 2 + H))
k = ImageEnhance.Brightness(k).enhance(0.62)
u = Image.open(A / "products" / "iluma-prime-kilif-a-13" / "photos" / "01-1024.jpg").convert("RGB")
h = 540
u = u.resize((round(u.width * h / u.height), h), Image.LANCZOS)
x, y = (W - u.width) // 2, (H - h) // 2
d = ImageDraw.Draw(k)
d.rectangle([x - 11, y - 11, x + u.width + 10, y + h + 10], outline=(210, 174, 121), width=1)
k.paste(u, (x, y))
k.save(A / "img" / "og-vitrin-1200.jpg", quality=86, optimize=True, progressive=True)
print("og-vitrin-1200.jpg", k.size)
