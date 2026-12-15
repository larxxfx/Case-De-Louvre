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
HEIGHTS = [960, 560]
# Bütün tedarikçi ürünleri: kesimi (incoming/cut/<slug>.png) olan her ürün showroom'a girer (elle liste yok).
IQASE = {}
for q in json.loads((ROOT / "src" / "data" / "iqase.json").read_text()):
    s = q["name"]
    for a, b in (("ç", "c"), ("ğ", "g"), ("ı", "i"), ("ö", "o"), ("ş", "s"), ("ü", "u"), ("İ", "i")):
        s = s.replace(a, b)
    import re as _re
    IQASE[_re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")] = q
# Sahibin onayladığı yeni ürün fotoğrafı olan ürünler showroom'da da o fotoğrafla görünür; eski kesim üretilmez
# (src/data/gorsel-kaynaklari.json, eski ve yeni görsel karışmasın diye).
YENI = set(json.loads((ROOT / "src" / "data" / "gorsel-kaynaklari.json").read_text()))
SLUGS = sorted(p.stem for p in CUT.glob("*.png") if p.stem not in YENI)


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


def bolunur(slug, boxes):
    """Parçalar aynı ürünün açıları mı? Yalnızca kılıf türü, 2–4 parça, boyları denk ve hepsi dik (kılıf gövdesi).
    Aksesuar ve setlerde fotoğraftaki ayrı parçalar farklı ürünler olabilir: bölünmez, tek görünüm."""
    q = IQASE.get(slug, {})
    if "kılıf" not in (q.get("type") or "") or not 2 <= len(boxes) <= 4:
        return False
    # 1. nesil ILUMA kılıfları iki parçalı settir (tutucu kılıfı + şarj kutusu kılıfı): parçalar açı değildir
    if q.get("collection") == "iluma":
        return False
    hs = [b[3] - b[1] for b in boxes]
    if min(hs) / max(hs) < 0.85:
        return False
    return all((b[3] - b[1]) / (b[2] - b[0]) >= 1.6 for b in boxes)


def isle(slug):
    im = Image.open(CUT / f"{slug}.png").convert("RGBA")
    boxes = views(im)
    if not boxes:
        return slug, None
    if slug not in LABELS and not bolunur(slug, boxes):  # tek görünüm: bütün parçalar birlikte, tek kare
        boxes = [(min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))]
    d = OUT / slug
    d.mkdir(parents=True, exist_ok=True)
    out = []
    for n, (x0, y0, x1, y1) in enumerate(boxes, 1):
        part = im.crop((x0, y0, x1, y1))
        for h in HEIGHTS:
            w = round(part.width * h / part.height)
            part.resize((w, h), Image.LANCZOS).save(d / f"aci-{n}-{h}.webp", quality=78, method=6)
        etiket = LABELS[slug][n - 1] if slug in LABELS else (f"Açı {n}" if len(boxes) > 1 else "Ürün")
        out.append({"n": n, "w": int(x1 - x0), "h": int(y1 - y0), "label": etiket})
    return slug, out


from multiprocessing import Pool
with Pool() as pool:
    sonuc = dict(pool.map(isle, SLUGS))
manifest = {}
for slug in SLUGS:
    if sonuc[slug] is None:
        print("UYARI: kesimde ürün bulunamadı:", slug)
    else:
        manifest[slug] = sonuc[slug]
rapor = {"aci": [s for s, v in manifest.items() if len(v) > 1], "tek": [s for s, v in manifest.items() if len(v) == 1]}
(OUT / "manifest.json").write_text(json.dumps(manifest, indent=1, ensure_ascii=False))
print(f"{len(manifest)} ürün: {len(rapor['aci'])} çok açılı, {len(rapor['tek'])} tek görünüm")
