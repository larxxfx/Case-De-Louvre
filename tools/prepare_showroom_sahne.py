"""Showroom sahne görselleri, sahibin gönderdiği gerçek fotoğraflardan (design/showroom/):

- kaide-kaynak.png: mevcut mermer kaide fotoğrafı. Arka plan rembg (isnet-general-use) ile yalnızca alfa maskesi olarak
  ayrılır; renkler fotoğraftan birebir alınır. Kaidenin üstündeki eski teşhir ürünü maskeden çıkarılır; ürünün oturduğu
  küçük yüzey bölgesi, aynı fotoğrafta hemen yanındaki gerçek mermer yüzeyin aynalanmış kopyasıyla doldurulur
  (üretilmiş doku yok). Bu bölge sahnede yeni ürünün altında kalır.
- bordo-saten.png: arka plan kumaşı; yalnızca boyutlandırılır.
Çıktı: src/assets/showroom/sahne/
"""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "design" / "showroom"
OUT = ROOT / "src" / "assets" / "showroom" / "sahne"
OUT.mkdir(parents=True, exist_ok=True)


def plinth():
    from rembg import new_session, remove

    im = Image.open(SRC / "kaide-kaynak.png").convert("RGB")
    m = np.asarray(remove(im, session=new_session("isnet-general-use"), only_mask=True)).copy()
    rgb = np.asarray(im).astype(np.float32)
    H, W = m.shape
    top = m[:200] > 128  # eski teşhir ürünü: kaidenin üst kenarının üstünde kalan tek nesne
    cols = np.where(top.any(0))[0]
    x0, x1 = int(cols.min()), int(cols.max())
    edge = np.array([np.argmax(m[:, x] > 128) if (m[:, x] > 128).any() else H for x in range(W)])
    L, R = edge[x0 - 40:x0 - 10].mean(), edge[x1 + 10:x1 + 40].mean()
    y0, y1, X0, X1 = 252, 334, x0 - 10, x1 + 10
    w = X1 - X0
    patch = rgb[y0:y1, X0 - w - 4:X0 - 4][:, ::-1] * 0.5 + rgb[y0:y1, X1 + 4:X1 + 4 + w][:, ::-1] * 0.5
    fx = np.ones(w); fx[:24] = np.linspace(0, 1, 24); fx[-24:] = np.linspace(1, 0, 24)
    fy = np.ones(y1 - y0); fy[-14:] = np.linspace(1, 0, 14)
    k = (fy[:, None] * fx[None, :])[..., None]
    rgb[y0:y1, X0:X1] = rgb[y0:y1, X0:X1] * (1 - k) + patch * k
    for x in range(X0, X1):
        e = int(round(np.interp(x, [X0, X1], [L, R])))
        m[:e, x] = 0
        m[e:e + 3, x] = np.maximum(m[e:e + 3, x], [90, 170, 230])
        m[e + 3:y1, x] = 255
    lab, n = ndimage.label(m > 40)
    sz = ndimage.sum(np.ones_like(m), lab, range(1, n + 1))
    m[lab != 1 + int(np.argmax(sz))] = 0
    img = Image.fromarray(np.dstack([np.clip(rgb, 0, 255).astype(np.uint8), m]), "RGBA")
    img = img.crop(img.getbbox())
    for w in (1400, 800):
        img.resize((w, round(img.height * w / img.width)), Image.LANCZOS).save(OUT / f"kaide-{w}.webp", quality=88, method=6)
    # ürünün oturduğu nokta (kesilmiş görselde, oran olarak): sahne yerleşimi bunu kullanır
    bb = Image.fromarray(m).getbbox()
    print("kaide", img.size, "ürün merkezi x:", round(((x0 + x1) / 2 - bb[0]) / img.width, 3), "taban y:", round((318 - bb[1]) / img.height, 3))


def velvet():
    im = Image.open(SRC / "bordo-saten.png").convert("RGB")
    for w in (1600, 900):
        r = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        r.save(OUT / f"bordo-saten-{w}.webp", quality=84, method=6)
        r.save(OUT / f"bordo-saten-{w}.jpg", quality=84, optimize=True, progressive=True)


if __name__ == "__main__":
    plinth()
    velvet()
