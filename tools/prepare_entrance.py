#!/usr/bin/env python3
"""Mağaza giriş ekranı (/) görselleri: marka sahibinin verdiği referans tasarım (14 Aralık 2026,
kadife perdeli kemer, kırmızı halı, içeride butik).
Görsele işlenmiş logo, marka adı, PARIS, zambak, slogan ve düğme OpenCV ile temizlenir; sitede bunlar gerçek HTML
olarak tam aynı konumda yer alır (src/pages/entrance.mjs, src/styles/entrance.css). Sahnenin geri kalanı değişmez.
Paylaşım görseli (og) için referansın kendisi (yazılarıyla) kadife zeminin ortasına konur.
Kaynak (git dışında): incoming/giris/kapi-perde-dikey.png (1086×1448)
Çıktı: src/assets/img/giris-kapi-<genişlik>.{avif,webp,jpg}, giris-og-1200.jpg
Gerekenler: Pillow, numpy, opencv-python-headless
Kullanım: python3 tools/prepare_entrance.py
"""
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "incoming" / "giris" / "kapi-perde-dikey.png"
OUT = ROOT / "src" / "assets" / "img"

# Yazı bölgeleri (kaynak piksel): logo, marka, PARIS + çizgiler, zambak, slogan. Düğme dikdörtgeni tümüyle temizlenir.
TEXT_BOXES = [(480, 268, 600, 370), (278, 380, 808, 442), (322, 452, 762, 485), (512, 502, 572, 560), (398, 560, 692, 650)]
BUTTON = (340, 680, 747, 777)


def temiz():
    im = cv2.imread(str(SRC))
    v = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)[..., 2]
    bg = cv2.medianBlur(v, 51).astype(np.int32)  # yerel zemin parlaklığı
    v = v.astype(np.int32)
    mask = np.zeros(im.shape[:2], np.uint8)
    for x0, y0, x1, y1 in TEXT_BOXES:
        mask[y0:y1, x0:x1] |= ((v[y0:y1, x0:x1] - bg[y0:y1, x0:x1]) > 10).astype(np.uint8) * 255
    x0, y0, x1, y1 = BUTTON
    mask[y0:y1, x0:x1] = 255
    mask = cv2.dilate(mask, np.ones((3, 3), np.uint8), iterations=5)
    out = cv2.inpaint(im, mask, 15, cv2.INPAINT_TELEA)
    return Image.fromarray(cv2.cvtColor(out, cv2.COLOR_BGR2RGB))


def og():
    zemin = Image.open(OUT / "art-katalog-1672.jpg").convert("RGB")
    zemin = zemin.resize((1200, round(zemin.height * 1200 / zemin.width)), Image.LANCZOS)
    top = (zemin.height - 630) // 2
    zemin = zemin.crop((0, top, 1200, top + 630))
    ref = Image.open(SRC).convert("RGB")
    ref = ref.resize((round(ref.width * 630 / ref.height), 630), Image.LANCZOS)
    zemin.paste(ref, ((1200 - ref.width) // 2, 0))
    return zemin


def kaydet(im, name, widths):
    for w in widths:
        out = im if w >= im.width else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        base = OUT / f"{name}-{out.width}"
        out.save(f"{base}.jpg", "JPEG", quality=84, optimize=True, progressive=True)
        out.save(f"{base}.webp", "WEBP", quality=82, method=6)
        out.save(f"{base}.avif", "AVIF", quality=60)
        print(base.name, out.size)


def main():
    for old in OUT.glob("giris-*"):
        old.unlink()
    kaydet(temiz(), "giris-kapi", (1086, 800, 560))
    og().save(OUT / "giris-og-1200.jpg", "JPEG", quality=84, optimize=True, progressive=True)
    print("giris-og-1200.jpg (1200, 630)")


if __name__ == "__main__":
    main()
