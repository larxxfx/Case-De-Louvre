#!/usr/bin/env python3
"""YALNIZCA TEST: sentetik ürün fotoğrafı ve 360° kareleri üretir.
Bunlar gerçek ürün görseli değildir ve siteye konmaz; geçici klasöre yazılır.
Kullanım: python3 tests/make_fixtures.py <çıktı-klasörü>
"""
import math
import sys
from pathlib import Path

from PIL import Image, ImageDraw

out = Path(sys.argv[1])


def frame(i, n, size=900):
    im = Image.new("RGB", (size, size), (30, 10, 14))
    d = ImageDraw.Draw(im)
    a = 2 * math.pi * i / n
    cx, cy, r = size / 2, size / 2, size * 0.32
    d.ellipse([cx - r, cy - r * 0.35, cx + r, cy + r * 0.35], outline=(198, 163, 107), width=6)
    x, y = cx + r * math.cos(a), cy + r * 0.35 * math.sin(a)
    d.ellipse([x - 28, y - 28, x + 28, y + 28], fill=(242, 232, 216))
    d.text((24, 24), f"TEST {i + 1}/{n}", fill=(242, 232, 216))
    return im


def photo(k, w=1400, h=1750):
    im = Image.new("RGB", (w, h), (60 + 40 * k, 20, 30))
    d = ImageDraw.Draw(im)
    d.rectangle([w * 0.25, h * 0.2, w * 0.75, h * 0.8], outline=(198, 163, 107), width=10)
    d.text((40, 40), f"TEST FOTO {k}", fill=(242, 232, 216))
    return im


def make(slug, photos=0, frames=0):
    base = out / slug
    base.mkdir(parents=True, exist_ok=True)
    for k in range(1, photos + 1):
        photo(k).save(base / f"{k:02d}.png")
    if frames:
        (base / "360").mkdir(exist_ok=True)
        for i in range(frames):
            frame(i, frames).save(base / "360" / f"{i + 1:03d}.png")


make("cognac-brown-leather-pouch", photos=3, frames=36)
make("wild-zebra-case", frames=72)
make("soft-purple-case", photos=1)
print("ok")
