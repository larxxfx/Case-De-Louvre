# Görsel onarım işlevleri (og_logo.py ve tools/kaide/kakma.py ortak): renkle altın maskesi, push-pull dolgu ve
# doku aktarımı, saydam render'ı hafif gölgeyle yerleştirme. Yapay zekâ yok; görselin kendi pikselleri kullanılır.
import numpy as np
from PIL import Image
from scipy import ndimage as ndi


def altin_maske(a, kutu, oran=.42, parlak=.12, genis=3):
    R, G = a[..., 0], a[..., 1]
    m = (G / (R + 1e-3) > oran) & (R > parlak)
    k = np.zeros_like(m); x0, y0, x1, y1 = kutu; k[y0:y1, x0:x1] = True
    m &= k
    lab, n = ndi.label(m)
    if n:
        boy = ndi.sum(m, lab, range(1, n + 1)); m = np.isin(lab, 1 + np.nonzero(boy >= 5)[0])
    # harflerin altın parıltısı ve koyu kabartma gölgesi de silinsin
    return ndi.distance_transform_edt(~m) <= genis


def doldur(a, m, yasak=None, hp_sinir=None):
    # yasak: doku kaynağı olamayacak pikseller (ör. yakındaki altın süsler; kopyalanırsa dolguda hayalet kenar kalır)
    # push-pull: maskesiz pikselleri ağırlıklı ortalamayla küçült, delik kalmayana dek; sonra büyütüp yalnızca delikleri doldur
    img = a * (~m)[..., None]; w = (~m).astype(float)
    katlar = []
    while True:
        katlar.append((img, w))
        if w.min() > 0 or min(w.shape) < 4: break
        h, ww = w.shape[0] // 2 * 2, w.shape[1] // 2 * 2
        i2 = img[:h, :ww].reshape(h // 2, 2, ww // 2, 2, 3).sum((1, 3)); w2 = w[:h, :ww].reshape(h // 2, 2, ww // 2, 2).sum((1, 3))
        img, w = i2, w2
    dolu = katlar[-1][0] / np.maximum(katlar[-1][1], 1e-6)[..., None]
    for img, w in reversed(katlar[:-1]):
        up = ndi.zoom(dolu, (img.shape[0] / dolu.shape[0], img.shape[1] / dolu.shape[1], 1), order=1)
        ag = np.clip(w, 0, 1)[..., None]
        dolu = np.where(ag > 0, img / np.maximum(w, 1e-6)[..., None], up)
    dolu = ndi.gaussian_filter(dolu, (1.2, 1.2, 0))
    out = a.copy(); out[m] = dolu[m]
    # doku: yakın maskesiz bölgeden ince ayrıntı (yüksek geçiren) aktarılır
    hp = a - ndi.gaussian_filter(a, (2, 2, 0))
    kalan = m.copy()
    for dy, dx in ((0, 24), (0, -24), (24, 0), (-24, 0), (0, 48), (0, -48), (48, 0), (-48, 0), (30, 30), (-30, -30)):
        kaynak = ~m if yasak is None else ~(m | yasak)
        kay = np.roll(np.roll(kaynak, dy, 0), dx, 1); hpk = np.roll(np.roll(hp, dy, 0), dx, 1)
        if hp_sinir is not None: hpk = np.clip(hpk, -hp_sinir, hp_sinir)
        sec = kalan & kay; out[sec] += hpk[sec] * .9; kalan &= ~sec
    return np.clip(out, 0, 1)


def koy(a, logo, merkez=None, genislik=None, ust=None, alt=None, golge=.5, parlak=1.0):
    w = round(genislik); h = round(logo.height * w / logo.width)
    k = np.asarray(logo.convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA")).astype(float) / 255
    cx = merkez[0]
    y0 = round(ust if ust is not None else (alt - h if alt is not None else merkez[1] - h / 2)); x0 = round(cx - w / 2)
    H, W = a.shape[:2]
    # görüntü dışına taşan kısım kesilir (özgündeki gibi)
    ky0, kx0 = max(0, -y0), max(0, -x0); ky1, kx1 = min(h, H - y0), min(w, W - x0)
    k = k[ky0:ky1, kx0:kx1]; y0 += ky0; x0 += kx0
    al = k[..., 3:4]
    k[..., :3] = np.clip(k[..., :3] * parlak, 0, 1)   # özgün yazı açık kremse satır ona yaklaşsın
    if golge:
        s = max(1.0, w / 160)
        g = ndi.gaussian_filter(al[..., 0], s * 1.6); g = np.roll(np.roll(g, round(s * 1.2), 0), round(s * .5), 1)
        bolge = a[y0:y0 + k.shape[0], x0:x0 + k.shape[1]]
        bolge *= 1 - golge * g[..., None]
    bolge = a[y0:y0 + k.shape[0], x0:x0 + k.shape[1]]
    bolge[:] = bolge * (1 - al) + k[..., :3] * al
    return a


