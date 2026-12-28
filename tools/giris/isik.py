#!/usr/bin/env python3
"""Giriş ekranının canlı ışık katmanları (28 Aralık 2026): fotoğrafın kendi ışığı, yeni glow süsü değil.

Her katman temizlenmiş giriş görselinin bir kırpıntısıdır; yalnızca ışık alan pikseller (fenerin camı ve duvara vuran
ışığı, kapı camının ardındaki avizeler, ıslak taştaki yansımalar) sıcak bir kazançla parlatılır, geri kalan pikseller
fotoğrafla birebir aynıdır ve kırpıntının kenarı yumuşakça kazanç 1'e iner. Sayfada katman fotoğrafın tam üstüne oturur
ve yalnızca opaklığı titreşir: opaklık 0 → fotoğraf, 1 → biraz daha fazla ışık. Karışım modu (mix-blend) gerekmez,
Safari'de de aynı görünür; yalnızca opacity canlanır.

Kazanç = 1 + k · ağırlık · [1, 0,88, 0,7] (sıcak: kırmızı en çok, mavi en az). Ağırlık = parlaklık eşiği × ışık
kaynağından uzaklık düşüşü (fener) ya da bölge maskesi (kapı camı) ya da yerel parlaklık fazlası (ıslak taştaki yansıma).

Girdi: design/giris/temiz-{yatay,dikey}.png (tools/giris/temizle.py)
Çıktı: src/assets/img/giris-isik-{yatay,dikey}-{kapi,fener-sol,fener-sag,tas}.webp ve konumlar (entrance.css'e yazılır)
Kullanım: python3 tools/giris/isik.py
"""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "design" / "giris"
IMG = ROOT / "src" / "assets" / "img"
SICAK = np.array([1.0, 0.88, 0.7])


def lum(a):
    return a[..., 0] * 0.299 + a[..., 1] * 0.587 + a[..., 2] * 0.114


def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def kenar(h, w, pay):
    """Kırpıntının kenarında 0, içeride 1: katmanın dikdörtgeni sayfada hiç görünmesin."""
    y = np.minimum(np.arange(h), np.arange(h)[::-1])[:, None]
    x = np.minimum(np.arange(w), np.arange(w)[::-1])[None, :]
    return smooth(np.minimum(x, y).astype(float), 0, pay)


def katman(a, kutu, agirlik, k, pay=24):
    x0, y0, x1, y1 = kutu
    p = a[y0:y1, x0:x1]
    W = agirlik * kenar(y1 - y0, x1 - x0, pay)
    out = np.clip(p * (1 + k * W[..., None] * SICAK), 0, 255)
    return out


def fener(a, cx, cy, kutu, sigma, k):
    x0, y0, x1, y1 = kutu
    yy, xx = np.mgrid[y0:y1, x0:x1]
    d = np.exp(-((xx - cx) ** 2 + ((yy - cy) / 1.25) ** 2) / (2 * sigma ** 2))
    L = lum(a[y0:y1, x0:x1]) / 255
    return katman(a, kutu, d * (0.35 + 0.65 * smooth(L, 0.2, 0.8)), k)


def kapi(a, kutu, cam, k):
    """Kapı camının ardındaki ışık: cam bölgesinde (yumuşak kenarlı) ve yalnızca parlak piksellerde."""
    x0, y0, x1, y1 = kutu
    m = np.zeros((y1 - y0, x1 - x0))
    for cx0, cy0, cx1, cy1 in cam:
        m[cy0 - y0:cy1 - y0, cx0 - x0:cx1 - x0] = 1
    m = ndi.gaussian_filter(m, 6)
    L = lum(a[y0:y1, x0:x1]) / 255
    return katman(a, kutu, m * smooth(L, 0.3, 0.85), k)


def tas(a, kutu, k):
    """Islak taştaki yansımalar: yerel ortalamadan parlak kalan çizgiler (fenerin ve kapının taştaki ışığı)."""
    x0, y0, x1, y1 = kutu
    L = lum(a[y0:y1, x0:x1]) / 255
    fazla = np.clip(L - ndi.gaussian_filter(L, 14), 0, None)
    p = a[y0:y1, x0:x1]
    sicak = smooth((p[..., 0] - p[..., 2]) / np.maximum(p[..., 0], 1), 0.22, 0.45)  # kar beyaz, yansıma sıcak: kar titremesin
    W = smooth(fazla, 0.0, 0.08) * smooth(L, 0.25, 0.7) * sicak
    return katman(a, kutu, ndi.gaussian_filter(W, 1.0), k, pay=30)


def yaz(p, ad):
    im = Image.fromarray((p + 0.5).astype(np.uint8))
    im.save(IMG / f"{ad}.webp", quality=84, method=6)
    return (IMG / f"{ad}.webp").stat().st_size // 1024


# Kutu (x0, y0, x1, y1) görsel pikselinde; CSS konumu yüzde olarak bunlardan hesaplanır
YATAY = dict(boy=(1505, 1045), kapi=((455, 290, 1050, 672), [(474, 306, 556, 662), (575, 306, 736, 662), (762, 306, 924, 662), (944, 306, 1032, 662)], 0.42),
             fener_sol=(305, 400, (180, 270, 440, 640), 70, 0.55), fener_sag=(1202, 400, (1065, 270, 1325, 640), 70, 0.55),
             tas=((0, 925, 1505, 1045), 0.9))
DIKEY = dict(boy=(1024, 1536), kapi=((215, 480, 810, 1036), [(232, 492, 330, 1022), (352, 506, 500, 1022), (520, 506, 672, 1022), (690, 492, 790, 1022)], 0.42),
             fener_sol=(105, 640, (0, 500, 250, 860), 62, 0.55), fener_sag=(915, 640, (774, 500, 1024, 860), 62, 0.55),
             tas=((0, 1138, 1024, 1536), 0.9))


def main():
    css = []
    for yon, D in (("yatay", YATAY), ("dikey", DIKEY)):
        a = np.asarray(Image.open(SRC / f"temiz-{yon}.png").convert("RGB")).astype(float)
        W, H = D["boy"]; assert a.shape[:2] == (H, W)
        kutu, cam, k = D["kapi"]; parcalar = {"kapi": (kapi(a, kutu, cam, k), kutu)}
        for ad in ("fener_sol", "fener_sag"):
            cx, cy, kt, sg, k = D[ad]; parcalar[ad] = (fener(a, cx, cy, kt, sg, k), kt)
        kt, k = D["tas"]; parcalar["tas"] = (tas(a, kt, k), kt)
        for ad, (p, (x0, y0, x1, y1)) in parcalar.items():
            dosya = f"giris-isik-{yon}-{ad.replace('_', '-')}"
            kb = yaz(p, dosya)
            css.append(f"{yon} {ad}: left:{x0 / W * 100:.3f}%;top:{y0 / H * 100:.3f}%;width:{(x1 - x0) / W * 100:.3f}%;height:{(y1 - y0) / H * 100:.3f}%  ({x1 - x0}×{y1 - y0}, {kb} KB webp)")
    print("\n".join(css))


if __name__ == "__main__":
    main()
