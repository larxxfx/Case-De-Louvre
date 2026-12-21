"""Havada süzülen ürün görselleri (21 Aralık 2026).

Kaynak: design/kesim/<slug>.png — ürünün Shopier'deki fotoğrafı (916x916), arka planı rembg (isnet-general-use) ile
kaldırılmış, şeffaf PNG. Ürün yeniden çizilmez; yalnızca kumaş zemini kesilir.
Çıktı: src/assets/img/havada-<slug>-{640,420}.webp (şeffaf) ve -420.png (yedek). Boyutlar sözlükte, hero.mjs okur.
Çalıştırma: python3 tools/prepare_havada.py
"""
import json
from pathlib import Path
from PIL import Image

KOK = Path(__file__).resolve().parent.parent
KAYNAK = KOK / "design" / "kesim"
HEDEF = KOK / "src" / "assets" / "img"
olcu = {}
for f in sorted(KAYNAK.glob("*.png")):
    im = Image.open(f).convert("RGBA")
    slug = f.stem
    for w in (640, 420):
        h = round(im.height * w / im.width)
        r = im.resize((w, h), Image.LANCZOS)
        r.save(HEDEF / f"havada-{slug}-{w}.webp", "WEBP", quality=86, method=6)
        if w == 420:
            r.save(HEDEF / f"havada-{slug}-{w}.png", optimize=True)
    olcu[slug] = [640, round(im.height * 640 / im.width)]
(KOK / "src" / "data" / "havada.json").write_text(json.dumps(olcu, ensure_ascii=False, indent=2) + "\n")
print(olcu)
