#!/usr/bin/env python3
"""Referans tasarımlardan site görsellerini üretir.

Kaynak: design/reference/*.png (sahibin verdiği tasarım görselleri).
Çıktı: src/assets/img/<ad>-<genişlik>.{avif,webp,jpg}

Adımlar: kırp -> tasarımın üstüne basılmış yazıları/ikonları temizle (inpaint)
-> duyarlı boyutlarda AVIF/WebP/JPEG olarak kaydet.

Gerekenler: Python 3, Pillow (AVIF destekli), numpy, opencv-python-headless.
Kullanım: python3 tools/prepare_assets.py
"""
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
REF_MAIN = ROOT / "design/reference/referans-1-ana-tasarim.png"  # 2360x1640
REF_FULL = ROOT / "design/reference/referans-2-tam-sayfa.png"    # 2360x1640
OUT = ROOT / "src/assets/img"


def clean(im, rects, thr=14, gthr=60, dark=12, dil=5, rad=9, seed=1):
    """Belirtilen dikdörtgenlerde açık renkli yazı/ikon piksellerini bulup
    çevredeki kumaştan doldurur; doldurulan yere hafif kumaş grenini geri ekler."""
    h, w = im.shape[:2]
    lum = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.int16)
    bg = cv2.medianBlur(lum.astype(np.uint8), 41).astype(np.int16)
    g = im[:, :, 1].astype(np.int16)
    cand = ((lum - bg) > thr) | (g > gthr) | ((bg - lum) > dark)
    mask = np.zeros((h, w), np.uint8)
    for (x0, y0, x1, y1) in rects:
        mask[y0:y1, x0:x1] = cand[y0:y1, x0:x1].astype(np.uint8) * 255
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    mask = cv2.dilate(mask, np.ones((dil * 2 + 1, dil * 2 + 1), np.uint8))
    res = cv2.inpaint(im, mask, rad, cv2.INPAINT_TELEA)
    m = cv2.GaussianBlur(mask, (0, 0), 4).astype(np.float32)[..., None] / 255
    blur = cv2.GaussianBlur(res, (0, 0), 4).astype(np.float32)
    noise = np.random.default_rng(seed).normal(0, 2.6, (h, w)).astype(np.float32)[..., None]
    return (res * (1 - m) + (blur + noise) * m).clip(0, 255).astype(np.uint8)


def to_pil(bgr):
    return Image.fromarray(cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB))


def export(img, name, widths, q=(52, 76, 80)):
    qa, qw, qj = q
    for w in widths:
        w = min(w, img.width)
        h = round(img.height * w / img.width)
        r = img.resize((w, h), Image.LANCZOS) if w != img.width else img
        base = OUT / f"{name}-{w}"
        r.save(f"{base}.avif", quality=qa)
        r.save(f"{base}.webp", quality=qw, method=6)
        r.save(f"{base}.jpg", quality=qj, optimize=True, progressive=True)
        print(f"{name}-{w}  {w}x{h}")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    main_ref = cv2.imread(str(REF_MAIN))
    full_ref = cv2.imread(str(REF_FULL))

    # 1) Hero sahnesi: ana tasarımın üst bölümü (y 30..1040), yazılar temizlenmiş.
    hero = main_ref[30:1040, :].copy()
    R = lambda x0, y0, x1, y1: (x0, y0 - 30, x1, y1 - 30)
    hero = clean(hero, [
        R(100, 80, 920, 160),     # sol menü
        R(940, 40, 1420, 330),    # orta logo bloğu
        R(1900, 70, 2280, 170),   # sağ Shopier düğmesi
        R(150, 280, 1010, 860),   # hero metinleri + CTA
        R(150, 900, 2250, 1035),  # özellik satırı
    ])
    hero_img = to_pil(hero)
    export(hero_img, "hero", [2360, 1600, 1200])

    # 2) Mobil hero: ürünlere odaklı dikey kesit.
    export(hero_img.crop((1060, 60, 2240, 1010)), "hero-mobile", [1180, 800, 560])

    # 3) Kumaş dokusu varyasyonları (ürünsüz sol bölümden).
    velvet = hero_img.crop((0, 0, 1150, 1010))
    export(velvet.transpose(Image.FLIP_LEFT_RIGHT), "velvet-a", [1150, 700], q=(40, 66, 72))
    export(velvet.transpose(Image.FLIP_TOP_BOTTOM), "velvet-b", [1150, 700], q=(40, 66, 72))

    # 4) Koleksiyon kartları: ana tasarımdaki kart fotoğrafları, yazısız.
    for slug, x0 in (("iluma-i-prime", 152), ("iluma-i-one", 852), ("iluma-i", 1550)):
        card = main_ref[1172:1548, x0 + 6:x0 + 652].copy()
        card = clean(card, [(39, 213, 334, 328), (559, 288, 624, 338)], dil=4)
        export(to_pil(card), f"card-{slug}", [646, 420])

    # 5) Shopier afişi: tam sayfa tasarımdaki afiş, sağdaki yazılar temizlenmiş.
    banner = full_ref[1356:1554, 624:1737].copy()
    banner = clean(banner, [(610, 5, 980, 195)])
    b = to_pil(banner)
    export(b, "banner", [1113, 760])
    export(b.crop((0, 0, 400, b.height)), "banner-mobile", [400])


if __name__ == "__main__":
    main()
