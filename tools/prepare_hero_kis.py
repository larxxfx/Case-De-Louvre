#!/usr/bin/env python3
"""Hero kış sahnesi: marka sahibinin verdiği pencere görselinden (incoming/kis/pencere.png, 11 Aralık 2026)
görsele işlenmiş yazılar temizlenir (OpenCV inpaint) ve mevcut boş mermer kaide (src/assets/img/art-kaide-1920.jpg)
aynı konuma yerleştirilir. Ürün fotoğrafı bu görselde yoktur; ürün ayrı katman olarak (showcase) kaidenin üstünde durur.
Kar yağışı görsele eklenmez; pencerenin camında ayrı bir animasyon katmanı (season-snow.js) olarak çalışır.
Çıktı: src/assets/img/art-kaide-kis-*.{avif,webp,jpg} ve art-kaide-kis-mobil-* (art-kaide ile aynı boyut ve kırpımlar)
Gerekenler: Pillow, numpy, opencv-python-headless
Kullanım: python3 tools/prepare_hero_kis.py
"""
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "incoming" / "kis" / "pencere.png"
KAIDE = ROOT / "src" / "assets" / "img" / "art-kaide-1920.jpg"
OUT = ROOT / "src" / "assets" / "img"
W, H = 1920, 819  # art-kaide ile aynı (SHOWCASE_ANCHOR buna göre)

# pencere görselindeki yazı kutuları (kaynak px): orta başlık + düğme, logo, menü, simgeler
TEXT_BOXES = [(725, 115, 1350, 540), (140, 22, 410, 82), (735, 28, 1335, 70), (1715, 20, 1925, 75)]


def clean(img):
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    mask = np.zeros(img.shape[:2], np.uint8)
    for x0, y0, x1, y1 in TEXT_BOXES:
        roi = hsv[y0:y1, x0:x1]
        m = ((roi[..., 2] > 120) & (roi[..., 1] < 120)).astype(np.uint8) * 255
        mask[y0:y1, x0:x1] = np.maximum(mask[y0:y1, x0:x1], m)
    mask = cv2.dilate(mask, np.ones((5, 5), np.uint8), iterations=2)
    return cv2.inpaint(img, mask, 9, cv2.INPAINT_TELEA)


def pedestal_mask(k):
    """Boş kaide görselinde mermeri bordo kadifeden renkle ayırır (yumuşak kenarlı alfa)."""
    f = k.astype(np.float32)
    b, g, r = f[..., 0], f[..., 1], f[..., 2]
    marble = ((g / (r + 1)) > 0.5) & (g > 55)
    m = marble.astype(np.uint8) * 255
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    # en büyük parça (kaide)
    n, lab, stats, _ = cv2.connectedComponentsWithStats(m)
    i = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    m = (lab == i).astype(np.uint8) * 255
    # mermerdeki koyu damarlar delik bırakmasın: dışbükey zarfla doldurulur
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    m = np.zeros_like(m)
    cv2.drawContours(m, [cv2.convexHull(max(cs, key=cv2.contourArea))], -1, 255, cv2.FILLED)  # kaide dışbükey bir silindir
    return cv2.erode(m, np.ones((3, 3), np.uint8))


def main():
    scene = clean(cv2.imread(str(SRC)))
    sh, sw = scene.shape[:2]
    s = H / sh
    scene = cv2.resize(scene, (round(sw * s), H), interpolation=cv2.INTER_LANCZOS4)
    x0 = (scene.shape[1] - W) // 2
    scene = scene[:, x0:x0 + W]
    k = cv2.imread(str(KAIDE))
    m = pedestal_mask(k)
    # kaidenin altındaki gölge: maskenin alt kenarından aşağı yumuşak koyuluk
    shadow = cv2.GaussianBlur(cv2.dilate(m, np.ones((1, 61), np.uint8)), (0, 0), 18).astype(np.float32) / 255
    scene = (scene.astype(np.float32) * (1 - 0.45 * shadow[..., None])).astype(np.uint8)
    a = cv2.GaussianBlur(m, (0, 0), 1.6).astype(np.float32)[..., None] / 255
    comp = (k.astype(np.float32) * a + scene.astype(np.float32) * (1 - a)).astype(np.uint8)
    im = Image.fromarray(cv2.cvtColor(comp, cv2.COLOR_BGR2RGB))
    jobs = {"kaide-kis": (None, (1920, 1600, 1200)), "kaide-kis-mobil": ((750, 0, 1766, 819), (1016, 800, 560))}
    for name, (box, widths) in jobs.items():
        src = im.crop(box) if box else im
        for w in widths:
            out = src if w >= src.width else src.resize((w, round(src.height * w / src.width)), Image.LANCZOS)
            base = OUT / f"art-{name}-{out.width}"
            out.save(f"{base}.jpg", "JPEG", quality=84, optimize=True, progressive=True)
            out.save(f"{base}.webp", "WEBP", quality=82, method=6)
            out.save(f"{base}.avif", "AVIF", quality=60)
            print(base.name, out.size)


if __name__ == "__main__":
    main()
