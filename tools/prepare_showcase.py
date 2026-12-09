#!/usr/bin/env python3
"""Vitrin ürünü için gerçek açı karelerini hazırlar (geçici; gerçek 360° değildir).

Kaynak (git dışında): incoming/angles/{on,yan}.jpg — kullanıcının elde çektiği gerçek fotoğraflar.
Çıktı: src/assets/products/teshir-ekose/aci/frame-00N.webp (900×1300) ve sm/ (450×650).

Yapılan tek işlem: ürünün kenarları (fotoğraf üzerinde elle ölçülen dörtgen, köşeleri yuvarlatılmış)
dışında kalan arka plan ve el saydam yapılır, ürün aynı yükseklikte olacak şekilde ölçeklenir.
Ürünün pikselleri, rengi, deseni, düğmeleri değiştirilmez; ayna çevirme ve ara açı üretimi yoktur.
"""
import cv2
import numpy as np
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "incoming" / "angles"
OUT = ROOT / "src" / "assets" / "products" / "teshir-ekose" / "aci"

# (dosya, köşeler: sol-üst, sağ-üst, sağ-alt, sol-alt (kaynak pikseli), köşe yarıçapı)
ANGLES = [
    ("on.jpg", [(540, 850), (814, 850), (806, 1848), (531, 1848)], 22),   # ön (geniş desenli yüz)
    ("yan.jpg", [(622, 940), (780, 940), (780, 1867), (620, 1867)], 38),  # yan (düğmeli yüz)
]
H, CW, CH, BOTTOM = 1200, 900, 1300, 40


def cut(path, pts, rad):
    im = cv2.cvtColor(cv2.imread(str(path)), cv2.COLOR_BGR2RGB)
    s = 4  # yumuşak kenar için 4× çözünürlükte maske
    m = np.zeros((im.shape[0] * s, im.shape[1] * s), np.uint8)
    cv2.fillPoly(m, [np.array(pts, np.int32) * s], 255)
    ker = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * rad * s + 1, 2 * rad * s + 1))
    m = cv2.dilate(cv2.erode(m, ker), ker)
    m = cv2.resize(m, (im.shape[1], im.shape[0]), interpolation=cv2.INTER_AREA)
    x0, x1 = min(p[0] for p in pts) - 4, max(p[0] for p in pts) + 4
    y0, y1 = pts[0][1] - 4, pts[2][1] + 4
    rgba = Image.fromarray(np.dstack([im, m])[y0:y1, x0:x1], "RGBA")
    sc = H / (pts[2][1] - pts[0][1])
    rgba = rgba.resize((round(rgba.width * sc), round(rgba.height * sc)), Image.LANCZOS)
    can = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    can.alpha_composite(rgba, ((CW - rgba.width) // 2, CH - BOTTOM - rgba.height))
    return can


def main():
    (OUT / "sm").mkdir(parents=True, exist_ok=True)
    for i, (name, pts, rad) in enumerate(ANGLES, 1):
        frame = cut(SRC / name, pts, rad)
        frame.save(OUT / f"frame-{i:03d}.webp", quality=88, method=6)
        frame.resize((CW // 2, CH // 2), Image.LANCZOS).save(OUT / "sm" / f"frame-{i:03d}.webp", quality=86, method=6)
        print(f"frame-{i:03d}.webp  <- {name}")


if __name__ == "__main__":
    main()
