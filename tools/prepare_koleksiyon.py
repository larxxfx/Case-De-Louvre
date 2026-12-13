#!/usr/bin/env python3
"""Koleksiyonlar "İluma i Prime" kartı ve Shopier alanı görselleri.
- Kart: gerçek ürün fotoğrafı (Tan Leather Case, İluma i Prime; Shopier'deki ürünün fotoğrafı), yalnızca kırpılır.
- Shopier alanı: marka sahibinin verdiği referans tasarımdan (incoming/koleksiyon/referans.png) olduğu gibi kesilir.
Çıktı: src/assets/img/card-iluma-i-prime-{646,420} ve promo-urun-{664,500}.{avif,webp,jpg}
Gerekenler: Pillow
Kullanım: python3 tools/prepare_koleksiyon.py
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "incoming" / "koleksiyon" / "referans.png"
OUT = ROOT / "src" / "assets" / "img"
KART_FOTO = ROOT / "src" / "assets" / "products" / "tan-leather-case-iluma-i-prime" / "photos" / "01-458.jpg"
KART = (0, 98, 458, 365)            # 458×267 ≈ 646:376, ürün ortada
PROMO = (34, 428, 698, 672)           # Shopier kartının fotoğraf bölümü (logo ve yazılardan önce)


def kaydet(im, name, widths):
    for w in widths:
        out = im if w >= im.width else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        base = OUT / f"{name}-{out.width}"
        out.save(f"{base}.jpg", "JPEG", quality=88, optimize=True, progressive=True)
        out.save(f"{base}.webp", "WEBP", quality=86, method=6)
        out.save(f"{base}.avif", "AVIF", quality=66)
        print(base.name, out.size)


def main():
    kart = Image.open(KART_FOTO).convert("RGB").crop(KART).resize((646, 376), Image.LANCZOS)
    kaydet(kart, "card-iluma-i-prime", (646, 420))
    kaydet(Image.open(SRC).convert("RGB").crop(PROMO), "promo-urun", (664, 500))


if __name__ == "__main__":
    main()
