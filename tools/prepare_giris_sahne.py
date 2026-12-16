#!/usr/bin/env python3
"""Mağaza giriş ekranı (/) sahne plakaları, GEÇİCİ: marka sahibinin cihaz maketindeki (15 Aralık 2026) dizüstü ve iPad
ekranlarındaki sahne (traverten kemer, püsküllü bordo kadife perdeler, içeride traverten masa ve raflar).
Maket bir sunum görseli olduğu için sahneler düşük çözünürlüklüdür (yatay 772×566, dikey 608×760); yüksek çözünürlüklü
asıl sahneler gelince yalnızca bu betiğin kaynağı değişir, sayfa kodu aynı kalır.
- Maketteki yazılar, simgeler, düğme ve kaydırma simgesi doku korumalı dolguyla (opencv-contrib xphoto FSR) silinir; sitede bunlar gerçek HTML.dir.
- Telefonun örttüğü kenar şerit (yatayda sol 89px, dikeyde sağ 37px) karşı kenarın aynasıyla, yumuşak ek yeriyle doldurulur.
- Lanczos ile 2× büyütülür, hafif keskinleştirilir; AVIF/WebP/JPEG olarak yazılır.
Kaynak: design/reference/referans-5-giris-cihazlar.png
Çıktı: src/assets/img/giris-yatay-<g>.{avif,webp,jpg}, giris-dikey-<g>.{avif,webp,jpg}
Kullanım: python3 tools/prepare_giris_sahne.py
"""
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "design" / "reference" / "referans-5-giris-cihazlar.png"
OUT = ROOT / "src" / "assets" / "img"
M = np.asarray(Image.open(SRC).convert("RGB")).copy()
G = cv2.cvtColor(M, cv2.COLOR_RGB2GRAY).astype(np.int32)
BG = cv2.medianBlur(G.astype(np.uint8), 15).astype(np.int32)
mask = np.zeros(G.shape, np.uint8)
TEXT = [(1010, 245, 1060, 270), (1495, 245, 1580, 275), (1195, 262, 1240, 303), (1080, 310, 1352, 342),
        (1120, 350, 1310, 366), (1100, 598, 1330, 614), (1115, 630, 1320, 652),
        (88, 88, 120, 112), (600, 85, 680, 115), (365, 115, 412, 166), (235, 172, 545, 210), (285, 220, 492, 240),
        (270, 568, 520, 584), (265, 608, 515, 634), (60, 600, 110, 720)]
for a, b, c, d in TEXT:
    mask[b:d, a:c][(G[b:d, a:c] - BG[b:d, a:c]) > 14] = 255
mask = cv2.dilate(mask, np.ones((3, 3), np.uint8), iterations=2)
for a, b, c, d in [(1122, 664, 1314, 716), (1196, 734, 1236, 798), (264, 648, 514, 719), (368, 756, 410, 836)]:
    mask[b:d, a:c] = 255   # düğme ve kaydırma simgesi: tümüyle
# Doku korumalı dolgu (frekans seçici yeniden kurma, opencv-contrib xphoto): silinen alanlar çevredeki zemin, perde ve
# taşın dokusuyla dolar; Telea'nın bıraktığı bulanık leke oluşmaz (16 Aralık 2026). xphoto'da maske: 0 = doldurulacak.
_dolu = np.zeros_like(M)
cv2.xphoto.inpaint(cv2.cvtColor(M, cv2.COLOR_RGB2BGR), (255 - mask).astype(np.uint8), _dolu, cv2.xphoto.INPAINT_FSR_BEST)
M = cv2.cvtColor(_dolu, cv2.COLOR_BGR2RGB)

# Geniş boşluklar (düğme ve kaydırma simgesi zeminin ortasındaydı): fotoğrafın kendi zemini, aynı ekranın komşu
# bölgesinden alınıp Poisson karıştırmayla yerleştirilir (ışık uyumlu, keskin doku; yeni doku üretilmez).
# Sıra önemli: önce kaydırma simgesi (yan zeminden), sonra düğme (hemen altındaki, artık temiz zeminden).
def klon(a, b, c, d, dx, dy, pad=6):
    global M
    a, b, c, d = a - pad, b - pad, c + pad, d + pad
    kaynak = cv2.cvtColor(np.ascontiguousarray(M[b + dy:d + dy, a + dx:c + dx]), cv2.COLOR_RGB2BGR)
    maske = np.full(kaynak.shape[:2], 255, np.uint8)
    hedef = cv2.cvtColor(M, cv2.COLOR_RGB2BGR)
    M = cv2.cvtColor(cv2.seamlessClone(kaynak, hedef, maske, ((a + c) // 2, (b + d) // 2), cv2.NORMAL_CLONE), cv2.COLOR_BGR2RGB)

klon(1196, 734, 1236, 798, -60, 0)    # dizüstü: kaydırma simgesi
klon(1122, 664, 1314, 716, 0, 62)     # dizüstü: düğme
klon(368, 756, 410, 836, -60, 0)      # iPad: kaydırma simgesi
klon(264, 648, 514, 719, 0, 80)       # iPad: düğme
# Slogan yazısı ve üstündeki ince çizgi: hemen altındaki (artık temiz) zeminden, alttan üste sırayla
klon(1115, 630, 1320, 652, 0, 26, pad=4)   # dizüstü: ZAMANSIZ AKSESUARLAR
klon(1100, 598, 1330, 614, 0, 20, pad=3)   # dizüstü: çizgi
klon(265, 608, 515, 634, 0, 30, pad=4)     # iPad: ZAMANSIZ AKSESUARLAR
klon(270, 568, 520, 584, 0, 20, pad=3)     # iPad: çizgi

def build(x0, x1, y0, y1, vis0, vis1, feather=10):
    c = (x0 + x1 - 1) / 2
    real = M[y0:y1, x0:x1].astype(float)
    mir = np.stack([M[y0:y1, int(round(2 * c - x))] for x in range(x0, x1)], 1).astype(float)
    xs = np.arange(x0, x1)
    w = np.clip((xs - vis0) / feather, 0, 1) if vis0 > x0 else np.clip((vis1 - 1 - xs) / feather, 0, 1)
    return np.clip(real * w[None, :, None] + mir * (1 - w[None, :, None]), 0, 255).astype(np.uint8)

L = build(829, 1601, 224, 790, 918, 1601)
P = build(85, 693, 70, 830, 85, 656)


def yaz(arr, ad, genislikler):
    im = Image.fromarray(arr)
    im = im.resize((im.width * 2, im.height * 2), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=1.6, percent=55, threshold=2))
    for g in genislikler:
        r = im if g == im.width else im.resize((g, round(im.height * g / im.width)), Image.LANCZOS)
        r.save(OUT / f"{ad}-{g}.avif", quality=62)
        r.save(OUT / f"{ad}-{g}.webp", quality=80, method=6)
        r.save(OUT / f"{ad}-{g}.jpg", quality=84, optimize=True, progressive=True)
        print(ad, g, r.size)


yaz(L, "giris-yatay", [1544, 1100, 772])
yaz(P, "giris-dikey", [1216, 860, 608])

# Paylaşım görseli (og, 1200×630): maketin kendisi (üç cihazda giriş ekranı, kadife zeminde), 1.905 orana ortadan kırpılır.
ref = Image.open(SRC).convert("RGB")
h = round(ref.width / (1200 / 630)); y = (ref.height - h) // 2
ref.crop((0, y, ref.width, y + h)).resize((1200, 630), Image.LANCZOS).save(OUT / "giris-og-1200.jpg", "JPEG", quality=84, optimize=True, progressive=True)
print("giris-og-1200.jpg (1200, 630)")
