#!/usr/bin/env python3
"""Mağaza giriş ekranı (/) görselleri: marka sahibinin verdiği kış cephe görselleri (12 Aralık 2026).
Görsele işlenmiş marka yazısı, slogan ve düğme çıkarılır (sitede gerçek HTML olarak tam bu alanda yer alır):
yatay görselde kapının önündeki yazılar OpenCV ile temizlenir, dikey görselde alttaki yazılar kırpılır.
Kaynak (git dışında): incoming/giris/{cephe-yatay-kis,cephe-dikey-kis}.png
Çıktı: src/assets/img/giris-{yatay,dikey}-<genişlik>.{avif,webp,jpg}
Gerekenler: Pillow, numpy, opencv-python-headless
Kullanım: python3 tools/prepare_entrance.py
"""
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "incoming" / "giris"
OUT = ROOT / "src" / "assets" / "img"


def yatay():
    im = cv2.imread(str(SRC / "cephe-yatay-kis.png"))
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
    mask = np.zeros(im.shape[:2], np.uint8)
    x0, y0, x1, y1 = 505, 435, 1170, 722  # yazı bloğu
    roi = hsv[y0:y1, x0:x1]
    mask[y0:y1, x0:x1] = ((roi[..., 2] > 150) & (roi[..., 1] < 120)).astype(np.uint8) * 255
    mask[645:720, 660:1010] = 255   # düğme
    mask[530:541, 645:760] = 255    # "PARIS" yanındaki çizgiler
    mask[530:541, 925:1015] = 255
    mask = cv2.dilate(mask, np.ones((5, 5), np.uint8), iterations=2)
    out = cv2.inpaint(im, mask, 11, cv2.INPAINT_TELEA)
    return Image.fromarray(cv2.cvtColor(out, cv2.COLOR_BGR2RGB))


def main():
    for old in OUT.glob("giris-*"):
        old.unlink()
    jobs = {
        "giris-yatay": (yatay(), (1672, 1200, 800)),
        "giris-dikey": (Image.open(SRC / "cephe-dikey-kis.png").convert("RGB").crop((0, 0, 1024, 1020)), (1024, 768, 560)),
    }
    for name, (im, widths) in jobs.items():
        for w in widths:
            out = im if w >= im.width else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
            base = OUT / f"{name}-{out.width}"
            out.save(f"{base}.jpg", "JPEG", quality=84, optimize=True, progressive=True)
            out.save(f"{base}.webp", "WEBP", quality=82, method=6)
            out.save(f"{base}.avif", "AVIF", quality=60)
            print(base.name, out.size)


if __name__ == "__main__":
    main()
