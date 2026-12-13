#!/usr/bin/env python3
"""Koleksiyonlar "İluma i Prime" kartı ve Shopier alanı görselleri.
- Kart: gerçek ürün fotoğrafı (Tan Leather Case, İluma i Prime; Shopier'deki ürünün fotoğrafı). Diğer kartlarla
  uyum için yalnızca arka plandaki gri kumaş bordoya boyanır (kıvrımları ve gölgeleri korunur); ürünün
  pikselleri (GrabCut ile ayrılır) hiç değiştirilmez.
- Shopier alanı: marka sahibinin verdiği referans tasarımdan (incoming/koleksiyon/referans.png) olduğu gibi kesilir.
Çıktı: src/assets/img/card-iluma-i-prime-{646,420} ve promo-urun-{664,500}.{avif,webp,jpg}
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


def urun_maskesi(im):
    """Ürün (taba deri kılıf + lacivert cihaz) maskesi: renk tohumlu GrabCut."""
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
    b, r = im[..., 0].astype(int), im[..., 2].astype(int)
    alan = np.zeros(im.shape[:2], bool)
    alan[130:410, 95:410] = True
    kesin = ((hsv[..., 1] > 70) & (hsv[..., 2] > 60)) | ((b - r > 12) & (hsv[..., 2] < 120))
    kesin = cv2.morphologyEx(kesin.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)) > 0
    mask = np.full(im.shape[:2], cv2.GC_BGD, np.uint8)
    mask[alan] = cv2.GC_PR_BGD
    mask[alan & kesin] = cv2.GC_FGD
    cv2.grabCut(im, mask, None, np.zeros((1, 65)), np.zeros((1, 65)), 8, cv2.GC_INIT_WITH_MASK)
    m = np.where((mask == 1) | (mask == 3), 255, 0).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    m = np.isin(lab, [i for i in range(1, n) if st[i, cv2.CC_STAT_AREA] > 500]).astype(np.uint8) * 255
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    # maskeye karışan gri kumaş (düşük doygunluk, orta parlaklık, mavi tonu yok) zemine bırakılır
    gri = (hsv[..., 1] < 45) & (hsv[..., 2] > 30) & (b - r < 8)
    m[gri] = 0
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    return cv2.erode(m, np.ones((3, 3), np.uint8))


def bordo_zemin(path):
    im = cv2.imread(str(path))
    a = cv2.GaussianBlur(urun_maskesi(im).astype(np.float32) / 255, (0, 0), 1.1)[..., None]
    lum = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
    lum = np.clip((lum - 0.12) / 0.55, 0, 1) ** 1.25
    koyu, acik = np.array([8, 4, 20], np.float32), np.array([44, 26, 112], np.float32)  # BGR: koyu ve parlak bordo
    zemin = koyu + (acik - koyu) * lum[..., None]
    out = im.astype(np.float32) * a + zemin * (1 - a)
    return Image.fromarray(cv2.cvtColor(np.clip(out, 0, 255).astype(np.uint8), cv2.COLOR_BGR2RGB))


def main():
    kart = bordo_zemin(KART_FOTO).crop(KART).resize((646, 376), Image.LANCZOS)
    kaydet(kart, "card-iluma-i-prime", (646, 420))
    kaydet(Image.open(SRC).convert("RGB").crop(PROMO), "promo-urun", (664, 500))


if __name__ == "__main__":
    main()
