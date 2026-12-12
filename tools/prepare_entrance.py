#!/usr/bin/env python3
"""Mağaza giriş ekranı (/) görselleri: marka sahibinin verdiği cephe görselleri (12 Aralık 2026).
Görsele işlenmiş alt yazı ve düğme kırpılarak çıkarılır (sitede gerçek HTML olarak yer alır); içerik değiştirilmez.
Kaynak (git dışında): incoming/giris/{cephe-yatay,cephe-dikey}.png
Çıktı: src/assets/img/giris-{yatay,dikey}-<genişlik>.{avif,webp,jpg}
Kullanım: python3 tools/prepare_entrance.py
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "incoming" / "giris"
OUT = ROOT / "src" / "assets" / "img"

JOBS = {
    "giris-yatay": ("cephe-yatay.png", (0, 0, 1536, 805), (1536, 1200, 800)),  # alttaki slogan ve düğmenin üstü
    "giris-dikey": ("cephe-dikey.png", (0, 0, 1024, 1128), (1024, 768, 560)),  # alttaki marka yazısı, slogan ve düğmenin üstü
}


def main():
    for name, (src, box, widths) in JOBS.items():
        im = Image.open(SRC / src).convert("RGB").crop(box)
        for w in widths:
            out = im if w >= im.width else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
            base = OUT / f"{name}-{out.width}"
            out.save(f"{base}.jpg", "JPEG", quality=84, optimize=True, progressive=True)
            out.save(f"{base}.webp", "WEBP", quality=82, method=6)
            out.save(f"{base}.avif", "AVIF", quality=60)
            print(base.name, out.size)


if __name__ == "__main__":
    main()
