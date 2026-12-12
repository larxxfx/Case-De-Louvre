#!/usr/bin/env python3
"""ÜRÜNLER bölümü kış dekorları: referans tasarımdan (design/reference/referans-3-urunler-kis.jpg)
köşe dekorlarını ayrı katmanlar olarak keser. Ürün içermez. İç kenarlar saydamlığa yumuşar (alfa),
böylece her parça ayrı bir öğe olarak bölüm arka planına oturur.
Çıktı: src/assets/img/kis-deko-<ad>.webp
Kullanım: python3 tools/prepare_urunler_kis.py
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "design" / "reference" / "referans-3-urunler-kis.jpg"
OUT = ROOT / "src" / "assets" / "img"

# ad: (kutu, yumuşatılacak kenarlar: l/t/r/b, yumuşatma payı px)
JOBS = {
    "cam-sol": ((0, 0, 380, 235), "rb", 70),
    "fener": ((0, 140, 150, 405), "trb", 28),
    "cam-sag": ((1250, 0, 1505, 180), "lb", 70),
    "kadife-sol": ((0, 735, 330, 979), "tr", 60),
    "kadife-sag": ((1150, 770, 1505, 979), "tl", 60),
    "kart": ((60, 0, 320, 140), "lrtb", 46),  # ürün kartı köşesi: karlı çam ve kırmızı meyveler (fotoğrafın dışında)
}


def feather(size, edges, pad):
    w, h = size
    m = Image.new("L", size, 255)
    d = ImageDraw.Draw(m)
    for i in range(pad):
        v = round(255 * (i / pad) ** 1.6)
        if "l" in edges: d.line([(i, 0), (i, h)], fill=v)
        if "r" in edges: d.line([(w - 1 - i, 0), (w - 1 - i, h)], fill=v)
        if "t" in edges: d.line([(0, i), (w, i)], fill=v)
        if "b" in edges: d.line([(0, h - 1 - i), (w, h - 1 - i)], fill=v)
    # köşelerde iki kenarın en küçüğü
    return m


def mask(size, edges, pad):
    w, h = size
    out = Image.new("L", size, 255)
    for e in edges:
        out = Image.fromarray(__import__("numpy").minimum(__import__("numpy").array(out), __import__("numpy").array(feather(size, e, pad))))
    return out.filter(ImageFilter.GaussianBlur(1))


def main():
    im = Image.open(SRC).convert("RGB")
    for name, (box, edges, pad) in JOBS.items():
        c = im.crop(box).convert("RGBA")
        c.putalpha(mask(c.size, edges, pad))
        base = OUT / f"kis-deko-{name}"
        c.save(f"{base}.webp", "WEBP", quality=86, method=6)
        print(base.name, c.size)


if __name__ == "__main__":
    main()
