#!/usr/bin/env python3
"""Tedarikçi (IQASE) ürün fotoğraflarını stüdyo kumaşı üzerinde sunar.

Kural: ürünün kendisi DEĞİŞMEZ. Ürün pikselleri kaynak fotoğraftan birebir alınır;
yalnızca zemini ayrılır (rembg, isnet-general-use) ve çevresi değişir:
  * zemin: sahibin onayladığı şampanya-bej saten fotoğrafı (design/kumas/sampanya-saten-1536.png);
    her ürün kumaşın farklı bir bölgesinden ve yönünden kesilir (kartlar birbirinin kopyası değil);
  * tedarikçi fotoğrafında aynı ürün birden çok açıdan durduğunda yalnızca tek ana görünüm kullanılır;
  * ürünün altında yumuşak stüdyo gölgesi.
Yapay zekâ ile görsel üretilmez; ürün yeniden çizilmez.

Girdi : incoming/products/<slug>/01.png  (tedarikçi ana fotoğrafı)
Çıktı : incoming/studio/<slug>/01.png    (1200×1200) → sonra tools/prepare_products.py --src incoming/studio
Kullanım: python3 tools/prepare_studio.py [slug ...]
Gerekli: pip install rembg onnxruntime pillow numpy (model ilk çalıştırmada GitHub'dan iner)
"""
import hashlib
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "incoming" / "products"
OUT = ROOT / "incoming" / "studio"
FABRIC = ROOT / "design" / "kumas" / "sampanya-saten-1536.png"  # sahibin onayladığı saten (15 Aralık 2026)
SIZE = 1200



# Kaynak fotoğrafta ürün dışı öğeler (tutan el, beyaz zeminli detay kutuları, teknik çizim yazıları, yansıma)
# varsa: zemini ayırmadan önce yalnızca ürünün bulunduğu bölge alınır (oran: sol, üst, sağ, alt). Ürün kesilmez.
PRECROP = {
    "c-62": (0, 0, 0.40, 1), "c-63": (0, 0, 0.40, 1),
    "a-11": (0, 0, 0.60, 1), "a-13": (0, 0, 0.60, 1), "a-21": (0, 0, 0.60, 1),
    "b-21": (0, 0, 0.64, 1), "b-24": (0, 0, 0.50, 1),
    "c-18": (0, 0, 1, 0.84),
}


def code_of(slug):
    parts = slug.split("-")
    return f"{parts[-2]}-{parts[-1]}" if len(parts) > 1 and len(parts[-2]) == 1 else parts[-1]


def seed(slug):
    return int(hashlib.sha256(slug.encode()).hexdigest()[:8], 16)


# Tek ana görünüm: tedarikçi fotoğrafında aynı ürün birden çok açıdan (ön/yan/arka) yan yana durur.
# Katalogda yalnızca en temsil edici tek görünüm kullanılır (varsayılan: en büyük parça; aşağıdakiler
# gözle incelenip seçildi). Set ürünlerinde parçaların hepsi ürünün kendisidir, hepsi korunur.
VIEW = {"c-32": 3, "c-65": 3}  # 1'den başlayan, soldan sağa parça sırası
KEEP_ALL = {"b-20"}


def fabric_tile(slug):
    """Sahibin onayladığı şampanya-bej saten fotoğrafından ürün başına farklı bölge ve yön (tekrar hissi yok)."""
    src = Image.open(FABRIC).convert("RGB")
    r = seed(slug)
    side = int(src.height * (0.62 + (r % 34) / 100))  # 0.62–0.95 × yükseklik
    x = (r >> 6) % max(1, src.width - side)
    y = (r >> 14) % max(1, src.height - side)
    tile = src.crop((x, y, x + side, y + side))
    if (r >> 3) & 1:
        tile = ImageOps.mirror(tile)
    if (r >> 4) & 1:
        tile = ImageOps.flip(tile)
    return tile.resize((SIZE, SIZE), Image.LANCZOS)


def cutout(slug, session):
    """Zemini ayrılmış ürün (RGBA). Ürün pikselleri kaynaktan birebir; yalnızca alfa modelden gelir. Önbellek: incoming/cut/."""
    cache = ROOT / "incoming" / "cut" / f"{slug}.png"
    if cache.exists():
        return Image.open(cache).convert("RGBA")
    from rembg import remove

    src = Image.open(SRC / slug / "01.png").convert("RGB")
    c = PRECROP.get(code_of(slug))
    if c:
        w, h = src.size
        src = src.crop((int(c[0] * w), int(c[1] * h), int(c[2] * w), int(c[3] * h)))
    alpha = np.asarray(remove(src, session=session))[..., 3]
    out = Image.fromarray(np.dstack([np.asarray(src), alpha]), "RGBA")
    cache.parent.mkdir(parents=True, exist_ok=True)
    out.save(cache)
    return out


def main_view(slug, cut):
    """Ayrı parçaları bulur; tek ana görünümü döndürür (set ürünlerinde hepsi)."""
    from scipy import ndimage

    code = code_of(slug)
    rgba = np.asarray(cut)
    a = rgba[..., 3] > 128
    if code in KEEP_ALL:
        return cut, "tümü (set)"
    k = max(3, int(min(a.shape) * 0.012))
    lab, n = ndimage.label(ndimage.binary_dilation(a, iterations=k))
    parts = []
    for i in range(1, n + 1):
        m = (lab == i) & a
        if m.sum() >= a.sum() * 0.02:
            parts.append((np.nonzero(m)[1].min(), int(m.sum()), i))
    if len(parts) <= 1:
        return cut, "tek parça"
    parts.sort()
    pick = VIEW.get(code)
    chosen = parts[pick - 1] if pick else max(parts, key=lambda p: p[1])
    keep = ndimage.binary_dilation(lab == chosen[2], iterations=2)
    out = rgba.copy()
    out[..., 3] = np.where(keep, rgba[..., 3], 0)
    idx = parts.index(chosen) + 1
    return Image.fromarray(out, "RGBA"), f"{len(parts)} görünümden {idx}. ({'elle' if pick else 'en büyük'})"


def compose(slug, session):
    cut, note = main_view(slug, cutout(slug, session))
    cut = cut.crop(cut.getbbox())
    bg = fabric_tile(slug)
    # Ürün oranı korunur; kenar boşluğu ≥ %13, hafif yukarıda (gölgeye yer)
    k = min(SIZE * 0.74 / cut.width, SIZE * 0.74 / cut.height)
    cut = cut.resize((max(1, round(cut.width * k)), max(1, round(cut.height * k))), Image.LANCZOS)
    x = (SIZE - cut.width) // 2
    y = (SIZE - cut.height) // 2 - int(SIZE * 0.015)
    a = cut.split()[-1]
    shadow_col = Image.new("RGB", (SIZE, SIZE), (64, 40, 22))
    # Yumuşak stüdyo gölgesi (ışık sol üstten) + dar temas gölgesi: ürün kumaşın üstünde durur, havada asılı değil
    for (dx, dy, op, blur) in ((0.014, 0.024, 0.46, 0.020), (0.003, 0.006, 0.38, 0.0045)):
        sh = Image.new("L", (SIZE, SIZE), 0)
        sh.paste(a.point(lambda v, op=op: int(v * op)), (x + int(SIZE * dx), y + int(SIZE * dy)))
        bg = Image.composite(shadow_col, bg, sh.filter(ImageFilter.GaussianBlur(SIZE * blur)))
    bg.paste(cut, (x, y), cut)
    d = OUT / slug
    d.mkdir(parents=True, exist_ok=True)
    bg.save(d / "01.png", optimize=True)
    return note


def main():
    from rembg import new_session

    session = new_session("isnet-general-use")
    slugs = sys.argv[1:] or sorted(p.name for p in SRC.iterdir() if (p / "01.png").exists())
    for s in slugs:
        print(f"{s}: {compose(s, session)}")


if __name__ == "__main__":
    main()
