"""Showroom (/showroom/) görselleri: tedarikçi katalog fotoğrafındaki gerçek açıları ayrı katmanlar olarak çıkarır.

Kaynak: incoming/cut/<slug>.png (rembg yalnızca alfa maskesi üretti; renkler orijinal fotoğraftan birebir).
Her ürün için soldan sağa açı parçaları bulunur, kırpılır ve ölçeklenir; piksel rengi değiştirilmez.
Çıktı: src/assets/showroom/<slug>/aci-<n>-<h>.webp (alfa kanallı). Ürün deseni, kamera kesikleri ve kenarlar
fotoğrafta nasılsa öyle kalır; açılar arasında kare üretilmez (360° değildir).
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
CUT = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "incoming" / "cut"
OUT = ROOT / "src" / "assets" / "showroom"
# Açılar fotoğrafta görünenle adlandırılır (ön/arka tanımı tedarikçiden doğrulanmadı); soldan sağa sırayla.
LABELS = {
    "iluma-one-kilif-c-52": ["Ek yeri olan yüz", "Pencere tarafı", "Geniş yüz"],
    "iluma-i-one-deri-kilif-c-60": ["Ek yeri olan yüz", "Pencere tarafı", "Geniş yüz"],
    "iluma-one-yilan-desenli-kilif-c-31": ["Ek yeri olan yüz", "Pencere tarafı", "Desenli geniş yüz"],
    "iluma-one-kilif-c-53": ["Ek yeri olan yüz", "Pencere tarafı", "Baskılı geniş yüz"],
    "iluma-one-modelli-kilif-c-32": ["Ek yeri olan yüz", "Pencere tarafı", "Baskılı geniş yüz"],
    "iluma-i-one-renkli-deri-kilif-c-61": ["Ek yeri olan yüz", "Pencere tarafı", "Geniş yüz"],
    "iluma-one-kilif-c-55": ["Dar yan (delikler)", "Geniş yüz", "Dar yan (yuva)"],
}
SLUGS = list(LABELS)
HEIGHTS = [960, 560]


def views(im):
    a = np.asarray(im)[..., 3] > 128
    k = max(3, int(min(a.shape) * 0.012))
    lab, n = ndimage.label(ndimage.binary_dilation(a, iterations=k))
    parts = []
    for i in range(1, n + 1):
        m = (lab == i) & a
        if m.sum() < a.sum() * 0.12:
            continue
        ys, xs = np.nonzero(m)
        parts.append((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    return sorted(parts)


manifest = {}
for slug in SLUGS:
    im = Image.open(CUT / f"{slug}.png").convert("RGBA")
    boxes = views(im)
    d = OUT / slug
    d.mkdir(parents=True, exist_ok=True)
    out = []
    for n, (x0, y0, x1, y1) in enumerate(boxes, 1):
        part = im.crop((x0, y0, x1, y1))
        for h in HEIGHTS:
            w = round(part.width * h / part.height)
            part.resize((w, h), Image.LANCZOS).save(d / f"aci-{n}-{h}.webp", quality=88, method=6)
        out.append({"n": n, "w": int(x1 - x0), "h": int(y1 - y0), "label": LABELS[slug][n - 1]})
    manifest[slug] = out
    print(slug, [(b[2] - b[0], b[3] - b[1]) for b in boxes])
(OUT / "manifest.json").write_text(json.dumps(manifest, indent=1))
