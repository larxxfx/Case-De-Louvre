#!/usr/bin/env python3
"""Ürün sayfası "360° Yakında" kutusunun kaidesi: ana sayfadaki kaideyle aynı tasarım (marka sahibinin referans
kaidesi: CL monogramı, defne dalları, fleur-de-lis, altın taban). Kaide referanstan olduğu gibi kesilir
(tools/prepare_hero_kis.py: kaide()) ve bordo kadife görselindeki düz kaidenin (src/assets/img/art-kaide-1920.jpg)
yerine aynı merkezde, temas gölgesiyle yerleştirilir; eski kaidenin kalan kenarları kadifeyle doldurulur.
Çıktı: src/assets/img/art-kaide-sus-{1920,1200,760}.{avif,webp,jpg}
Kullanım: python3 tools/prepare_kaide_urun.py
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from prepare_hero_kis import kaide  # noqa: E402

SRC = ROOT / "src" / "assets" / "img" / "art-kaide-1920.jpg"
OUT = ROOT / "src" / "assets" / "img"
KAIDE_W, KAIDE_CX, KAIDE_ALT = 800, 1260, 778  # düz kaide: x 874–1647, alt kenar ≈ 762


def eski(scene):
    r, g = scene[..., 0], scene[..., 1]
    m = (((g / (r + 1)) > 0.55) & (g > 70)).astype(np.uint8) * 255
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    m = (lab == 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))).astype(np.uint8) * 255
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    out = np.zeros_like(m)
    cv2.drawContours(out, [cv2.convexHull(max(cs, key=cv2.contourArea))], -1, 255, cv2.FILLED)
    return out


def main():
    scene = np.array(Image.open(SRC).convert("RGB")).astype(np.float32)
    rgb, a = kaide()
    s = KAIDE_W / rgb.shape[1]
    w, h = KAIDE_W, round(rgb.shape[0] * s)
    rgb = cv2.resize(rgb, (w, h), interpolation=cv2.INTER_AREA) * 0.92
    a = cv2.resize(a, (w, h), interpolation=cv2.INTER_AREA)
    x0, y0 = KAIDE_CX - w // 2, KAIDE_ALT - h
    yeni = np.zeros(scene.shape[:2], np.float32)
    yeni[y0:y0 + h, x0:x0 + w] = a
    artik = cv2.dilate(((eski(scene) > 0) & (yeni < 0.6)).astype(np.uint8) * 255, np.ones((9, 9), np.uint8))
    scene = cv2.inpaint(np.clip(scene, 0, 255).astype(np.uint8), artik, 9, cv2.INPAINT_TELEA).astype(np.float32)
    g = np.zeros(scene.shape[:2], np.float32)
    cv2.ellipse(g, (KAIDE_CX, KAIDE_ALT - 5), (w // 2 + 8, 24), 0, 0, 360, 1.0, -1)
    scene *= (1 - 0.55 * cv2.GaussianBlur(g, (0, 0), 14))[..., None]
    reg = scene[y0:y0 + h, x0:x0 + w]
    scene[y0:y0 + h, x0:x0 + w] = rgb * a[..., None] + reg * (1 - a[..., None])
    im = Image.fromarray(np.clip(scene, 0, 255).astype(np.uint8))
    print(f"kaide: {w}×{h}, sol üst ({x0}, {y0})")
    for wd in (1920, 1200, 760):
        out = im if wd >= im.width else im.resize((wd, round(im.height * wd / im.width)), Image.LANCZOS)
        base = OUT / f"art-kaide-sus-{out.width}"
        out.save(f"{base}.jpg", "JPEG", quality=86, optimize=True, progressive=True)
        out.save(f"{base}.webp", "WEBP", quality=84, method=6)
        out.save(f"{base}.avif", "AVIF", quality=62)
        print(base.name, out.size)


if __name__ == "__main__":
    main()
