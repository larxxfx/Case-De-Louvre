#!/usr/bin/env python3
"""UYARI (14 Aralık 2026): Sitedeki görseller CASE DE LUEVRA için elle güncellendi (eski marka yazıları ve Louvre çizimi
kaldırıldı). Bu betik incoming/ kaynağından yeniden çalıştırılırsa eski marka geri gelir; önce kaynağı güncelleyin.
Ana sayfa "Her Sipariş, Özel Bir Sunum" bölümü: marka sahibinin verdiği referans tasarım
(incoming/sunum/referans.png, 1774×887, 12 Aralık 2026). Görseldeki ambalaj fotoğrafı (kutular, sertifika,
kadife yuva) değiştirilmez. Üst menü şeridi kırpılır; sağdaki başlık, metin ve ikonlar görselden temizlenir
(sitede gerçek HTML ve SVG olarak tam o alanda yer alır), kadife kıvrımları arkada sürer.
Çıktı: src/assets/img/sunum-genis-<g>.{avif,webp,jpg} (masaüstü/tablet yatay) ve sunum-kutu-<g> (telefon/dikey: yalnızca ambalaj)
Gerekenler: Pillow, numpy, opencv-python-headless
Kullanım: python3 tools/prepare_sunum.py
"""
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "incoming" / "sunum" / "referans.png"
OUT = ROOT / "src" / "assets" / "img"
PANEL = (0, 130, 1774, 853)        # menü şeridinin altı, alt altın çizginin üstü
YAZI = (1130, 200, 1774, 730)      # sağdaki başlık, metin ve ikonlar (panel öncesi koordinatlar)
KUTU = (0, 130, 1135, 853)         # yalnızca ambalaj fotoğrafı


def main():
    im = cv2.imread(str(SRC))
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
    x0, y0, x1, y1 = YAZI
    mask = np.zeros(im.shape[:2], np.uint8)
    mask[y0:y1, x0:x1] = (hsv[y0:y1, x0:x1, 2] > 55).astype(np.uint8) * 255
    mask = cv2.dilate(mask, np.ones((5, 5), np.uint8), iterations=2)
    temiz = cv2.inpaint(im, mask, 9, cv2.INPAINT_TELEA)
    rgb = Image.fromarray(cv2.cvtColor(temiz, cv2.COLOR_BGR2RGB))
    for old in OUT.glob("sunum-*"):
        old.unlink()
    for name, box, widths in (("sunum-genis", PANEL, (1774, 1400, 1000)), ("sunum-kutu", KUTU, (1135, 800, 560))):
        src = rgb.crop(box)
        for w in widths:
            out = src if w >= src.width else src.resize((w, round(src.height * w / src.width)), Image.LANCZOS)
            base = OUT / f"{name}-{out.width}"
            out.save(f"{base}.jpg", "JPEG", quality=84, optimize=True, progressive=True)
            out.save(f"{base}.webp", "WEBP", quality=82, method=6)
            out.save(f"{base}.avif", "AVIF", quality=60)
            print(base.name, out.size)


if __name__ == "__main__":
    main()
