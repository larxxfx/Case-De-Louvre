#!/usr/bin/env python3
"""Koleksiyonlar "IQOS Prime" kartı ve Shopier alanı görselleri: marka sahibinin verdiği referans tasarım
(incoming/koleksiyon/referans.png, 1536×1024, 12 Aralık 2026). Görseller referanstan olduğu gibi kesilir;
kart görselindeki başlık, alt başlık ve ok temizlenir (sitede gerçek metin olarak yer alır).
Çıktı: src/assets/img/card-iqos-prime-{646,420} ve promo-urun-{664,500}.{avif,webp,jpg}
Gerekenler: Pillow, numpy, opencv-python-headless
Kullanım: python3 tools/prepare_koleksiyon.py
"""
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "incoming" / "koleksiyon" / "referans.png"
OUT = ROOT / "src" / "assets" / "img"
KART = (125, 76, 658, 386)            # kart içi, 646:376 oranında, ürün ortada
KART_YAZI = [(44, 255, 330, 358), (640, 318, 696, 362)]  # "IQOS Prime", "Premium Seri", ok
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
    im = cv2.imread(str(SRC))
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
    mask = np.zeros(im.shape[:2], np.uint8)
    for x0, y0, x1, y1 in KART_YAZI:
        mask[y0:y1, x0:x1] = (hsv[y0:y1, x0:x1, 2] > 95).astype(np.uint8) * 255
    mask = cv2.dilate(mask, np.ones((5, 5), np.uint8), iterations=2)
    temiz = Image.fromarray(cv2.cvtColor(cv2.inpaint(im, mask, 9, cv2.INPAINT_TELEA), cv2.COLOR_BGR2RGB))
    kart = temiz.crop(KART).resize((646, 376), Image.LANCZOS)
    kaydet(kart, "card-iqos-prime", (646, 420))
    kaydet(Image.open(SRC).convert("RGB").crop(PROMO), "promo-urun", (664, 500))


if __name__ == "__main__":
    main()
