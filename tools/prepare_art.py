#!/usr/bin/env python3
"""ChatGPT'nin hazırladığı arka plan görsellerini siteye hazırlar.

Görselin içeriği değiştirilmez: yalnızca kırpma, küçültme ve sıkıştırma yapılır.
Kaynak (git dışında): incoming/art/{saten-genis,saten-cerceve,mermer,vitrin-ekose,kaide-bos}.png
Çıktı: src/assets/img/art-<ad>-<genişlik>.{avif,webp,jpg}
Kullanım: python3 tools/prepare_art.py
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "incoming" / "art"
OUT = ROOT / "src" / "assets" / "img"

# ad: (kaynak, kırpma kutusu (sol, üst, sağ, alt) ya da None, genişlikler)
JOBS = {
    "katalog": ("saten-genis.png", None, (1672, 1000)),               # /urunler başlığı, masaüstü
    "katalog-dikey": ("saten-genis.png", (980, 0, 1620, 941), (640,)),  # aynı görselin dikey kesiti (telefon)
    "galeri": ("saten-genis.png", (731, 0, 1672, 941), (900, 600)),    # galeri çevresindeki kumaş
    "detay": ("saten-cerceve.png", None, (1853, 1200)),               # ürün detay arka planı
    "serit": ("saten-cerceve.png", (0, 620, 1853, 840), (1853, 1000)), # koleksiyonlar arası şerit
    "vitrin": ("vitrin-ekose.png", None, (1920, 1600, 1200)),         # ana sayfa hero sağı: kaide üstünde ekose ürün
    "vitrin-mobil": ("vitrin-ekose.png", (760, 0, 1776, 819), (1016, 800, 560)),  # aynı görselin ürüne odaklı kesiti
    "kaide": ("kaide-bos.png", None, (1920, 1600, 1200, 760)),              # ürün sayfası 360° alanı: boş kaide
    "kaide-mobil": ("kaide-bos.png", (750, 0, 1766, 819), (1016, 800, 560)),  # ana sayfa vitrini, telefon
    "mermer": ("mermer.png", (0, 40, 2360, 1600), (1200, 760)),       # 360° "Yakında" kutusu (kenardaki siyah bantlar kesildi)
}


def main():
    for name, (src, box, widths) in JOBS.items():
        im = Image.open(SRC / src).convert("RGB")
        if box:
            im = im.crop(box)
        for w in widths:
            out = im if w >= im.width else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
            w = out.width
            base = OUT / f"art-{name}-{w}"
            out.save(f"{base}.jpg", "JPEG", quality=84, optimize=True, progressive=True)
            out.save(f"{base}.webp", "WEBP", quality=82, method=6)
            out.save(f"{base}.avif", "AVIF", quality=60)
            print(base.name, out.size)


if __name__ == "__main__":
    main()
