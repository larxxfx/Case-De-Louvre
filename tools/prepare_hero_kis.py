#!/usr/bin/env python3
"""Hero kış sahnesi: pencere-perde-fener sahnesi (incoming/giris/pencere-kaide.png) ve marka sahibinin verdiği
kaide tasarımı (incoming/giris/kaide-referans.png, 12 Aralık 2026: CL monogramı, defne dalları, fleur-de-lis, altın taban).

Kaide referans görselden olduğu gibi kesilir (yeniden çizilmez): GrabCut ile ayrılır, dışbükey zarfla düzeltilir.
Referanstaki ürünün kaide üstünde kaldığı küçük bölüm temizlenir; orası sitede gerçek ürün katmanının (showcase)
altında kalır. Kaide sahnedeki eski kaidenin yerine, aynı merkezde, sahnenin ışığına uyacak şekilde ve temas
gölgesiyle yerleştirilir. Ürün fotoğrafı bu görselde yoktur.
Çıktı: src/assets/img/art-kaide-kis-*.{avif,webp,jpg} (masaüstü) ve art-kaide-kis-mobil-* (telefon/tablet)
SHOWCASE_ANCHOR (src/components/hero.mjs) KAIDE_* değerlerine göredir (betiğin yazdığı üst yüzey merkezi).
Gerekenler: Pillow, numpy, opencv-python-headless
Kullanım: python3 tools/prepare_hero_kis.py
"""
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SAHNE = ROOT / "incoming" / "giris" / "pencere-kaide.png"
REF = ROOT / "incoming" / "giris" / "kaide-referans.png"
OUT = ROOT / "src" / "assets" / "img"

REF_RECT = (55, 235, 1430, 585)      # referansta kaideyi içine alan kutu (x, y, g, y)
REF_URUN = (640, 236, 955, 320)      # referanstaki ürünün kaide üstüne düşen kısmı (temizlenir)
KAIDE_W = 800                         # sahnedeki genişlik (13 Aralık: ürüne göre küçültüldü; eski 944 px kaide kaldırılır)
KAIDE_CX, KAIDE_ALT = 780, 966        # sahnede kaidenin merkezi ve tabanının alt kenarı
ISIK = 0.9                            # sahnenin daha loş ışığına uyum
CROPS = {"kaide-kis": ((0, 0, 1536, 1024), (1536, 1200, 800)), "kaide-kis-mobil": ((230, 120, 1330, 1024), (1100, 800, 560))}


def kaide():
    im = cv2.imread(str(REF))
    mask = np.zeros(im.shape[:2], np.uint8)
    bgd, fgd = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
    cv2.grabCut(im, mask, REF_RECT, bgd, fgd, 6, cv2.GC_INIT_WITH_RECT)
    m = np.where((mask == 1) | (mask == 3), 255, 0).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    m = (lab == 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))).astype(np.uint8) * 255
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    m = np.zeros_like(m)
    cv2.drawContours(m, [cv2.convexHull(max(cs, key=cv2.contourArea))], -1, 255, cv2.FILLED)  # kaide dışbükey bir silindir
    m = cv2.erode(m, np.ones((3, 3), np.uint8))
    # GrabCut referans ürünün gövdesini de alır: o sütunlarda maskenin üst kenarı, yanlardaki kaide kenarından
    # (elipsin arka kenarı) aradeğerlenir; üstündeki her şey çıkarılır.
    tops = np.array([np.argmax(m[:, x] > 0) if m[:, x].any() else 0 for x in range(m.shape[1])], np.float32)
    ux0, ux1 = REF_URUN[0] - 10, REF_URUN[2] + 10
    xs_ok = [x for x in range(ux0 - 120, ux1 + 120) if (x < ux0 or x > ux1) and tops[x] > 0]
    fit = np.polyfit(xs_ok, tops[xs_ok], 2)
    for x in range(ux0, ux1 + 1):
        m[: int(round(np.polyval(fit, x))), x] = 0
    # referans ürünün kaide üstündeki kısmı: koyu ve doygun pikseller temizlenir (orada sitedeki ürün durur)
    x0, y0, x1, y1 = REF_URUN
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
    pr = np.zeros_like(m)
    roi = hsv[y0:y1, x0:x1]
    pr[y0:y1, x0:x1] = ((roi[..., 2] < 150) | (roi[..., 1] > 90)).astype(np.uint8) * 255
    pr[y0:y0 + 40, x0 + 12:x1 - 12] = 255
    pr[y0:y1, x0:x1] = 255  # ürünün kapladığı bütün kutu
    pr = cv2.dilate(pr, np.ones((7, 7), np.uint8)) & m
    # üst yüzeyin solundan ve sağından aynı genişlikte iki parçanın ortalamasıyla doldurulur (parlak mermer dokusu
    # ve yansımalar korunur); dolgu kaidenin arka kenarının hemen altından başlar (arkadaki koyu zemin karışmaz)
    pad = 32  # geçiş kutunun dışına taşar: kenarlarda sınır görünmez
    X0, X1 = x0 - pad, x1 + pad
    dx = X1 - X0 + 10
    f32 = im.astype(np.float32)
    top_edge = int(round(np.polyval(fit, (x0 + x1) / 2))) - 2
    ya = max(y0, top_edge)
    fill = 0.5 * (f32[ya:y1, X0 - dx:X1 - dx] + f32[ya:y1, X0 + dx:X1 + dx])
    f = np.zeros(m.shape, np.float32)
    f[ya:y1, x0:x1] = 1
    f = np.clip(cv2.GaussianBlur(f, (0, 0), 14) * 1.5, 0, 1)[ya:y1, X0:X1][..., None]
    f32[ya:y1, X0:X1] = fill * f + f32[ya:y1, X0:X1] * (1 - f)
    im = np.clip(f32, 0, 255).astype(np.uint8)
    ys, xs = np.nonzero(m)
    box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    rgb = cv2.cvtColor(im, cv2.COLOR_BGR2RGB)[box[1]:box[3], box[0]:box[2]].astype(np.float32)
    a = cv2.GaussianBlur(m, (0, 0), 1.2)[box[1]:box[3], box[0]:box[2]].astype(np.float32) / 255
    return rgb, a


def eski_kaide(scene):
    """Sahnedeki eski (yazısız) mermer kaidenin maskesi: mermer rengi, dışbükey zarf."""
    r, g = scene[..., 0], scene[..., 1]
    m = (((g / (r + 1)) > 0.55) & (g > 70)).astype(np.uint8) * 255
    m[:640] = 0
    m[980:] = 0
    m[:, :280] = 0
    m[:, 1290:] = 0
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    m = (lab == 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))).astype(np.uint8) * 255
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    out = np.zeros_like(m)
    cv2.drawContours(out, [cv2.convexHull(max(cs, key=cv2.contourArea))], -1, 255, cv2.FILLED)
    return out


def main():
    scene = np.array(Image.open(SAHNE).convert("RGB")).astype(np.float32)
    rgb, a = kaide()
    s = KAIDE_W / rgb.shape[1]
    w, h = KAIDE_W, round(rgb.shape[0] * s)
    rgb = cv2.resize(rgb, (w, h), interpolation=cv2.INTER_AREA) * ISIK
    a = cv2.resize(a, (w, h), interpolation=cv2.INTER_AREA)
    x0, y0 = KAIDE_CX - w // 2, KAIDE_ALT - h
    # sahnedeki eski (yazısız) kaide kaldırılır: önce yumuşak dolgu, yeni kaidenin dışında kalan yan
    # şeritlere komşu kadife aynalanarak kopyalanır (yeni doku üretilmez, sahnenin kendi kadifesi)
    eski = cv2.dilate(eski_kaide(scene), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (41, 41)))
    f = 4
    small = cv2.resize(np.clip(scene, 0, 255).astype(np.uint8), (scene.shape[1] // f, scene.shape[0] // f), interpolation=cv2.INTER_AREA)
    sm = (cv2.resize(eski, (small.shape[1], small.shape[0])) > 0).astype(np.uint8) * 255
    up = cv2.resize(cv2.inpaint(small, sm, 12, cv2.INPAINT_TELEA), (scene.shape[1], scene.shape[0]), interpolation=cv2.INTER_CUBIC).astype(np.float32)
    k = cv2.GaussianBlur(eski.astype(np.float32) / 255, (0, 0), 6)[..., None]
    scene = scene * (1 - k) + up * k
    yeni = np.zeros(scene.shape[:2], np.uint8)
    yeni[y0:y0 + h, x0:x0 + w] = (a > 0.02) * 255
    serit = ((eski > 0) & (cv2.dilate(yeni, np.ones((9, 9), np.uint8)) == 0)).astype(np.float32)
    ayna = scene.copy()
    for y in range(eski.shape[0]):
        xs = np.where(eski[y] > 0)[0]
        if len(xs) == 0:
            continue
        sol, sag = xs.min(), xs.max()
        for x in xs:
            sx = 2 * sol - x if x < (sol + sag) // 2 else 2 * sag - x
            if 0 <= sx < eski.shape[1]:
                ayna[y, x] = scene[y, sx]
    k = cv2.GaussianBlur(serit, (0, 0), 4)[..., None]
    scene = scene * (1 - k) + ayna * k
    # temas gölgesi: tabanın altında ve çevresinde kadifeye düşen yumuşak koyuluk
    g = np.zeros(scene.shape[:2], np.float32)
    cv2.ellipse(g, (KAIDE_CX, KAIDE_ALT - 6), (w // 2 + 10, 30), 0, 0, 360, 1.0, -1)
    g = cv2.GaussianBlur(g, (0, 0), 16)
    scene *= (1 - 0.55 * g)[..., None]
    reg = scene[y0:y0 + h, x0:x0 + w]
    scene[y0:y0 + h, x0:x0 + w] = rgb * a[..., None] + reg * (1 - a[..., None])
    im = Image.fromarray(np.clip(scene, 0, 255).astype(np.uint8))
    print(f"kaide: {w}×{h}, sol üst ({x0}, {y0}); ölçek {s:.3f}; üst yüzey merkezi ≈ ({KAIDE_CX}, {y0 + round(62 * s)})")
    for old in OUT.glob("art-kaide-kis-*"):
        old.unlink()
    for name, (crop, widths) in CROPS.items():
        src = im.crop(crop)
        for wd in widths:
            out = src if wd >= src.width else src.resize((wd, round(src.height * wd / src.width)), Image.LANCZOS)
            base = OUT / f"art-{name}-{out.width}"
            out.save(f"{base}.jpg", "JPEG", quality=86, optimize=True, progressive=True)
            out.save(f"{base}.webp", "WEBP", quality=84, method=6)
            out.save(f"{base}.avif", "AVIF", quality=62)
            print(base.name, out.size)


if __name__ == "__main__":
    main()
