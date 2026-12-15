#!/usr/bin/env python3
"""UYARI (14 Aralık 2026): Sitedeki görseller CASE DE LUEVRA için elle güncellendi (eski marka yazıları ve Louvre çizimi
kaldırıldı). Bu betik incoming/ kaynağından yeniden çalıştırılırsa eski marka geri gelir; önce kaynağı güncelleyin.
Kış kampanyası vitrini (üçlü görsel) için marka sahibinin verdiği görselleri siteye hazırlar.

Görselin içeriği değiştirilmez: yalnızca kırpma, küçültme ve sıkıştırma. Büyütme yapılmaz.
Kaynak (git dışında): incoming/kis/{kar-tas,kolaj-palto,kadife-fener}.png  (11 Aralık 2026, marka sahibi)
Çıktı: src/assets/img/kis-<ad>-<genişlik>.{avif,webp,jpg}
Kullanım: python3 tools/prepare_season.py
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "incoming" / "kis"
OUT = ROOT / "src" / "assets" / "img"

# ad: (kaynak, kırpma kutusu (sol, üst, sağ, alt) ya da None, genişlikler). Hepsi 4:5.
JOBS = {
    "doku": ("kar-tas.png", (150, 120, 990, 1170), (840, 560)),       # sol: desen ve doku, yakın
    "elde": ("kolaj-palto.png", (290, 0, 736, 557), (446,)),          # orta: elde, gerçek kullanım (kolajın sol karesi)
    "sahne": ("kadife-fener.png", None, (1122, 800, 560)),            # sağ: kadife üzerinde tek başına
}


def main():
    for name, (src, box, widths) in JOBS.items():
        im = Image.open(SRC / src).convert("RGB")
        if box:
            im = im.crop(box)
        for w in widths:
            out = im if w >= im.width else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
            base = OUT / f"kis-{name}-{out.width}"
            out.save(f"{base}.jpg", "JPEG", quality=84, optimize=True, progressive=True)
            out.save(f"{base}.webp", "WEBP", quality=82, method=6)
            out.save(f"{base}.avif", "AVIF", quality=60)
            print(base.name, out.size)


if __name__ == "__main__":
    main()
