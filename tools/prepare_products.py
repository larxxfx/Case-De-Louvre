#!/usr/bin/env python3
"""Ürün fotoğraflarını ve 360° karelerini siteye hazırlar.

Girdi (depoya girmez, .gitignore'da):
  incoming/products/<slug>/*.jpg|jpeg|png|webp    ürün fotoğrafları (ad sırasıyla)
  incoming/products/<slug>/360/*                  36 veya 72 kare, ad sırasıyla dönüş yönünde

Çıktı:
  src/assets/products/<slug>/photos/NN-{1600,1000,600}.{avif,webp,jpg} + manifest.json
  src/assets/products/<slug>/360/frame-001.webp ... (uzun kenar 1200 px)
  src/assets/products/<slug>/360/sm/frame-001.webp ... (uzun kenar 640 px, telefon için)

Kullanım:
  python3 tools/prepare_products.py                 # incoming/products altındaki tüm ürünler
  python3 tools/prepare_products.py <slug> ...      # yalnızca seçilenler
  python3 tools/prepare_products.py --src D --out O # farklı klasörler (testler için)
  python3 tools/prepare_products.py --widths 1000,600 # farklı genişlikler (ör. tedarikçi katalog görselleri)

Görseller yalnızca yeniden boyutlandırılır ve sıkıştırılır; içerik değiştirilmez.
Gerekli: Pillow (AVIF desteğiyle: Pillow 11.3+ ya da pillow-avif-plugin).
"""
import argparse
import json
import shutil
import sys
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
PHOTO_WIDTHS = (1600, 1000, 600)
SPIN_SIZES = {"": 1200, "sm": 640}
SPIN_COUNTS = (36, 72)
IMG_EXT = {".jpg", ".jpeg", ".png", ".webp", ".avif", ".tif", ".tiff"}

try:
    Image.new("RGB", (8, 8)).save(__import__("io").BytesIO(), "AVIF")
    HAS_AVIF = True
except Exception:  # noqa: BLE001
    HAS_AVIF = False


def load(path):
    im = ImageOps.exif_transpose(Image.open(path))
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        bg = Image.new("RGB", im.size, (16, 13, 13))  # site arka planına yakın koyu ton
        bg.paste(im, mask=im.split()[-1])
        return bg
    return im.convert("RGB")


def fit(im, long_edge):
    w, h = im.size
    scale = min(1.0, long_edge / max(w, h))
    if scale == 1.0:
        return im
    return im.resize((round(w * scale), round(h * scale)), Image.LANCZOS)


def photos(src, out, slug, widths_opt=PHOTO_WIDTHS):
    files = sorted(p for p in src.iterdir() if p.is_file() and p.suffix.lower() in IMG_EXT)
    if not files:
        return 0
    dest = out / "photos"
    shutil.rmtree(dest, ignore_errors=True)
    dest.mkdir(parents=True)
    manifest = []
    for i, f in enumerate(files, 1):
        im = load(f)
        name = f"{i:02d}"
        # Küçük fotoğraf büyütülmez: genişlik fotoğrafın kendisini aşamaz.
        widths = sorted({min(w, im.width) for w in widths_opt})
        for w in widths:
            r = im if w == im.width else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
            r.save(dest / f"{name}-{w}.webp", "WEBP", quality=82, method=6)
            r.save(dest / f"{name}-{w}.jpg", "JPEG", quality=84, optimize=True, progressive=True)
            if HAS_AVIF:
                r.save(dest / f"{name}-{w}.avif", "AVIF", quality=60)
        size = [widths[-1], round(im.height * widths[-1] / im.width)]
        manifest.append({"name": name, "widths": widths, "size": size})
    if not HAS_AVIF:
        print(f"  UYARI: Pillow AVIF yazamıyor; {slug} için yalnızca WebP/JPEG üretildi.", file=sys.stderr)
        for m in manifest:
            m["noAvif"] = True
    (dest / "manifest.json").write_text(json.dumps(manifest, indent=1) + "\n")
    return len(files)


def spin(src, out, slug):
    if not src.is_dir():
        return 0
    files = sorted(p for p in src.iterdir() if p.is_file() and p.suffix.lower() in IMG_EXT)
    if not files:
        return 0
    if len(files) not in SPIN_COUNTS:
        raise SystemExit(f"{slug}: 360° için {len(files)} kare var; 36 veya 72 olmalı.")
    dest = out / "360"
    shutil.rmtree(dest, ignore_errors=True)
    size0 = None
    for i, f in enumerate(files, 1):
        im = load(f)
        size0 = size0 or im.size
        if im.size != size0:
            raise SystemExit(f"{slug}: 360° karelerinin boyutu farklı ({f.name}). Tüm kareler aynı çekimden olmalı.")
        for sub, edge in SPIN_SIZES.items():
            d = dest / sub if sub else dest
            d.mkdir(parents=True, exist_ok=True)
            fit(im, edge).save(d / f"frame-{i:03d}.webp", "WEBP", quality=80, method=6)
    return len(files)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("slugs", nargs="*")
    ap.add_argument("--src", default=str(ROOT / "incoming" / "products"))
    ap.add_argument("--out", default=str(ROOT / "src" / "assets" / "products"))
    ap.add_argument("--widths", default=",".join(map(str, PHOTO_WIDTHS)), help="fotoğraf genişlikleri, ör. 1000,600")
    a = ap.parse_args()
    src_root, out_root = Path(a.src), Path(a.out)
    if not src_root.is_dir():
        raise SystemExit(f"Girdi klasörü yok: {src_root}")
    slugs = a.slugs or sorted(p.name for p in src_root.iterdir() if p.is_dir())
    for slug in slugs:
        src = src_root / slug
        if not src.is_dir():
            raise SystemExit(f"Ürün klasörü yok: {src}")
        out = out_root / slug
        n_ph = photos(src, out, slug, tuple(int(w) for w in a.widths.split(",")))
        n_sp = spin(src / "360", out, slug)
        print(f"{slug}: {n_ph} fotoğraf, {n_sp or 'yok'} 360° kare")


if __name__ == "__main__":
    main()
