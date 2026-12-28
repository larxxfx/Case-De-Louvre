# Emir'in seçtiği logodan CL işaretini SVG yollarına çevirir.
# Altın pikseller doygunlukla ayrılır (kareli zemin gri/beyaz, doygunluğu ~0), alan 4 kat büyütülüp
# marching squares ile alt piksel hassasiyetinde konturlanır, köşeler korunarak kübik Bezier'e oturtulur.
import json, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

SRC = "/mnt/project-files/case-de-luevra/logo-yeni/emir-secimi.jpeg"
OX, OY, OX1, OY1 = 425, 255, 855, 635   # monogram kesiti (özgün piksel)
U = 4                                   # büyütme

rgb = np.asarray(Image.open(SRC).convert("RGB")).astype(float) / 255
mx, mn = rgb.max(2), rgb.min(2)
sat = (mx - mn) / (mx + 1e-6)
lum = rgb @ np.array([.2126, .7152, .0722])


def alan(a):
    a = a[OY:OY1, OX:OX1]
    return ndi.zoom(a, U, order=3)


F = np.clip((ndi.gaussian_filter(sat, .6) - .06) / .12, 0, 1)
FG = np.clip((ndi.gaussian_filter(sat, .8) - .02) / .04, 0, 1)
FU = alan(F)
LU = alan(ndi.gaussian_filter(lum, .7))
H, W = FU.shape
# büyütülmüş ızgarada özgün koordinat: x = OX + (i + .5)/U - .5
def ox(i): return OX + (i + .5) / U - .5
def oy(j): return OY + (j + .5) / U - .5
def ix(x): return (x - OX + .5) * U - .5
def iy(y): return (y - OY + .5) * U - .5

gold = FU > .5
gevsek = alan(FG) > .5

# ---- C ile L'yi ayırma ----
# Kesişim bandı: L gövdesinin C kolunun altında kaldığı yer (özgün y 532..578). L gövdesinin kenarları bandın hemen
# üstündeki ve altındaki satırlardan doğrusal uzatılır; C kolunun üst/alt kenarı bandın sağ/solundaki sütunlardan
# ikinci derece eğriyle uzatılır.
BY0, BY1 = 532, 578


def kosu(row, lo, hi):
    # satırda [lo,hi] (özgün x) aralığındaki en uzun altın koşusu -> (sol, sag) özgün x
    a, b = int(ix(lo)), int(ix(hi))
    r = gold[row, a:b]
    best = None; i = 0
    while i < len(r):
        if r[i]:
            j = i
            while j < len(r) and r[j]: j += 1
            if best is None or j - i > best[1] - best[0]: best = (i, j)
            i = j
        else: i += 1
    return (ox(a + best[0]), ox(a + best[1] - 1)) if best else None


# gövde kenarları: bandın üstünde y 505..528, altında 582..592 (alt serif başlamadan)
ust = [(y, kosu(int(iy(y)), 545, 640)) for y in np.arange(505, 529, 1.0)]
alt = [(y, kosu(int(iy(y)), 530, 625)) for y in np.arange(582, 593, 1.0)]
ys = np.array([y for y, k in ust + alt]); sol = np.array([k[0] for y, k in ust + alt]); sag = np.array([k[1] for y, k in ust + alt])
ps, pg = np.polyfit(ys, sol, 1), np.polyfit(ys, sag, 1)
print("gövde sol", ps, "sağ", pg, file=sys.stderr)

Lmask = np.zeros_like(gold); Cmask = np.zeros_like(gold)
jj, ii = np.mgrid[0:H, 0:W]
X, Y = ox(ii), oy(jj)
gl, gr = np.polyval(ps, Y), np.polyval(pg, Y)
govde = (X >= gl - .2) & (X <= gr + .2)
band = (Y >= BY0) & (Y <= BY1) & govde

# C kolu kenarları: bandın solunda ve sağında sütunlar
def sutun(col, lo, hi):
    a, b = int(iy(lo)), int(iy(hi))
    c = gold[a:b, col]
    idx = np.nonzero(c)[0]
    if not len(idx): return None
    # en uzun koşu
    runs = np.split(idx, np.nonzero(np.diff(idx) > 1)[0] + 1)
    r = max(runs, key=len)
    return oy(a + r[0]), oy(a + r[-1])

kx, kt, kb = [], [], []
for x in list(np.arange(520, 552, 1.0)) + list(np.arange(606, 640, 1.0)):
    yl = np.polyval(ps, 555); yr = np.polyval(pg, 555)
    s = sutun(int(ix(x)), 530, 580)
    if s and s[1] - s[0] < 16: kx.append(x); kt.append(s[0]); kb.append(s[1])
kx, kt, kb = map(np.array, (kx, kt, kb))
pt, pb = np.polyfit(kx, kt, 2), np.polyfit(kx, kb, 2)
print("kol üst", pt, "alt", pb, "n", len(kx), file=sys.stderr)
kol = (Y >= np.polyval(pt, X) - .15) & (Y <= np.polyval(pb, X) + .15) & govde & (Y > BY0 - 8) & (Y < BY1 + 8)

# altın maske, gövde bandı çıkarılınca parçalara ayrılır; parçalar konumlarına göre C ya da L
kesik = gold & ~(govde & (Y >= BY0) & (Y <= BY1))
lab, n = ndi.label(kesik)
kucuk = []
for k in range(1, n + 1):
    m = lab == k
    if m.sum() < 30 * U * U:
        if m.sum() >= 2 * U * U: kucuk.append(m)
        continue
    jl, il = np.nonzero(m)
    cxo, cyo = ox(il.mean()), oy(jl.mean())
    # L parçaları: gövdenin içinden geçen parçalar (üst gövde+serif, alt gövde+ayak)
    ici = govde[jl, il].mean()
    hedef = "L" if ici > .35 or cyo > 585 else "C"
    print(k, m.sum(), round(cxo), round(cyo), round(ici, 2), hedef, file=sys.stderr)
    (Lmask if hedef == "L" else Cmask)[m] = True
# küçük parçalar (kopuk ince kontur çizgileri): en yakın harfe
dC = ndi.distance_transform_edt(~Cmask); dL = ndi.distance_transform_edt(~Lmask)
for m in kucuk:
    (Cmask if dC[m].min() <= dL[m].min() else Lmask)[m] = True
Lmask |= band | (gold & govde & (Y >= BY0) & (Y <= BY1))
Cmask |= kol
# parlak vurgular soluk olduğu için maskede delik kalabilir: her harf kendi içinde kapatılır ve doldurulur
st = ndi.generate_binary_structure(2, 1)
def temizle(m):
    # gevşek eşik yalnızca sıkı maskenin 3 piksellik kapanışı içinde sayılır: kenarlar şişmez, soluk vurgular dolar
    kap = ndi.binary_closing(m, st, iterations=3 * U)
    m = m | (gevsek & kap)
    m = ndi.binary_closing(m, st, iterations=U // 2)
    m = ndi.binary_fill_holes(m)
    # soluk kenar vurgularının bıraktığı sığ çentikler: 5 piksel yarıçaplı disk kapanışı (ince köşe ayraçları korunur)
    r = 5 * U
    dil = ndi.distance_transform_edt(~m) <= r
    m = ndi.distance_transform_edt(dil) > r
    lab, n = ndi.label(m)
    if n > 1:
        sz = ndi.sum(m, lab, range(1, n + 1)); m = lab == (1 + int(np.argmax(sz)))
    return ndi.binary_opening(m, st, iterations=2)
Cmask = temizle(Cmask); Lmask = temizle(Lmask)

# Yerel onarımlar (özgün piksel kutuları): soluk vurgu bandının açık bıraktığı dış kenar çentikleri kapanışla,
# kenar gölgesinden gelen 1-2 piksellik tümsekler açınımla düzeltilir. Kutular görsel incelemeyle seçildi.
def yerel(m, kutu, islem, r):
    x0, y0, x1, y1 = kutu
    a, b, c, d = int(iy(y0)), int(iy(y1)), int(ix(x0)), int(ix(x1))
    pad = 2 * r * U
    A, B, Cc, D = max(a - pad, 0), min(b + pad, H), max(c - pad, 0), min(d + pad, W)
    sub = m[A:B, Cc:D]
    if islem == "kapa":
        dil = ndi.distance_transform_edt(~sub) <= r * U; yeni = ndi.distance_transform_edt(dil) > r * U
    else:
        ero = ndi.distance_transform_edt(sub) > r * U; yeni = ndi.distance_transform_edt(~ero) <= r * U
    out = m.copy(); blk = out[a:b, c:d]
    blk[:] = yeni[a - A:b - A, c - Cc:d - Cc]
    return out
for kutu, islem, r in [((450, 292, 520, 352), "kapa", 12), ((698, 266, 742, 300), "kapa", 10),
                       ((640, 260, 690, 278), "kapa", 8), ((610, 550, 670, 570), "kapa", 8)]:
    Cmask = yerel(Cmask, kutu, islem, r)
# C kolunun üst kenarı x 600-665 arasında soluk: kol kenarı eğrisi (pt/pb) bu aralıkta da geçerli, eksik şerit eklenir
Cmask |= (Y >= np.polyval(pt, X)) & (Y <= np.polyval(pb, X)) & (X >= gr) & (X <= 665)
# Kolun üst kenarı x 600-680 arasında hâlâ 2 piksel çukur: iki yandaki gerçek kenardan uydurulan eğriye kadar doldur
# kenar noktaları özgün görselin 6 kat büyütülmüş kesitinden okundu (ince koyu kontur çizgisi)
pu = np.polyfit([597, 618, 640, 663, 685], [553.8, 554.8, 555.0, 553.3, 549.2], 2)
Cmask |= (X >= 600) & (X <= 682) & (Y >= np.polyval(pu, X)) & (Y <= np.polyval(pb, X))
# L ayağının üst kenarında 1 piksellik tümsek: x 650 ve 690'daki kenar yüksekliğini birleştiren doğrunun üstü kırpılır
def ust_kenar(x):
    col = Lmask[int(iy(600)):int(iy(632)), int(ix(x))]; return oy(int(iy(600)) + int(np.argmax(col)))
ya, yb = ust_kenar(650), ust_kenar(690)
Lmask &= ~((X > 652) & (X < 688) & (Y < ya + (yb - ya) * (X - 650) / 40) & (Y > 600))
for kutu, islem, r in [((655, 610, 685, 628), "ac", 2), ((705, 610, 735, 628), "ac", 2)]:
    Lmask = yerel(Lmask, kutu, islem, r)
# bant içindeki C kolu L'nin önünde: L maskesinden çıkarılmaz (arkada kalır), C üstte çizilir.

np.save("Cmask.npy", Cmask); np.save("Lmask.npy", Lmask); np.save("LU.npy", LU); np.save("FU.npy", FU)
json.dump({"OX": OX, "OY": OY, "U": U}, open("izle_meta.json", "w"))
vis = np.zeros((H, W, 3), np.uint8)
vis[Lmask] = (200, 160, 90); vis[Cmask] = (120, 60, 160); vis[Cmask & Lmask] = (255, 80, 80)
Image.fromarray(vis).resize((W // 2, H // 2)).save("ayrim.png")
