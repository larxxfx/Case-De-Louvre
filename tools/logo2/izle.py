# Yeni logonun CL işaretini izler: C ve L ayrı maskeler -> yumuşatılmış kübik Bezier yollar (cl.json).
# Kesişimde C'nin kılcal alt kolu L gövdesinin önünden geçer: L maskesi gövdeyi bant boyunca kesintisiz sürdürür
# (gövde kenarları dik, üst/alt satırlardan doğru uydurulur), C maskesi kolu gövdenin üstünden geçirir (kol kenarları
# iki yandaki sütunlardan ikinci derece eğriyle uzatılır). Kullanım: izle.py <cikti cl.json> [onizleme.png]
import json, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ortak import altin_alani, yol_modulu

yol = yol_modulu()
U = 4
X0, Y0, X1, Y1 = 450, 328, 790, 686          # CL kesiti (özgün px)
F, rgb = altin_alani()
FU = ndi.zoom(ndi.gaussian_filter(F[Y0:Y1, X0:X1], .35), U, order=3)
H, W = FU.shape
jj, ii = np.mgrid[0:H, 0:W]
X = X0 + (ii + .5) / U - .5; Y = Y0 + (jj + .5) / U - .5
gold = FU > .5
ix = lambda x: int(round((x - X0 + .5) * U - .5)); iy = lambda y: int(round((y - Y0 + .5) * U - .5))


def kosu(m, row, lo, hi):
    r = m[row, ix(lo):ix(hi)]; idx = np.nonzero(r)[0]
    if not len(idx): return None
    runs = np.split(idx, np.nonzero(np.diff(idx) > 1)[0] + 1); k = max(runs, key=len)
    return X0 + (ix(lo) + k[0] + .5) / U - .5, X0 + (ix(lo) + k[-1] + .5) / U - .5


def sutun(m, col, lo, hi):
    c = m[iy(lo):iy(hi), col]; idx = np.nonzero(c)[0]
    if not len(idx): return None
    runs = np.split(idx, np.nonzero(np.diff(idx) > 1)[0] + 1); k = max(runs, key=len)
    return Y0 + (iy(lo) + k[0] + .5) / U - .5, Y0 + (iy(lo) + k[-1] + .5) / U - .5, len(k) / U


# ---- L gövdesi: kesişim bandının (y 592-610) üstü ve altı ----
BY0, BY1 = 591, 611
sat = [(y, kosu(gold, iy(y), 580, 635)) for y in list(np.arange(560, 589, .5)) + list(np.arange(614, 640, .5))]
ys = np.array([y for y, k in sat if k]); sl = np.array([k[0] for y, k in sat if k]); sr = np.array([k[1] for y, k in sat if k])
ps, pg = np.polyfit(ys, sl, 1), np.polyfit(ys, sr, 1)
print("gövde sol", ps.round(4), "sağ", pg.round(4), file=sys.stderr)
gl, gr = np.polyval(ps, Y), np.polyval(pg, Y)
govde = (X >= gl) & (X <= gr)

# ---- C kolu: gövdenin iki yanındaki sütunlardan ----
kx, kt, kb = [], [], []
for x in list(np.arange(560, 590, .5)) + list(np.arange(625, 655, .5)):
    s = sutun(gold, ix(x), 585, 620)
    if s and s[2] < 9: kx.append(x); kt.append(s[0]); kb.append(s[1])
kx, kt, kb = map(np.array, (kx, kt, kb))
pt, pb = np.polyfit(kx, kt, 2), np.polyfit(kx, kb, 2)
print("kol üst", pt.round(5), "alt", pb.round(5), "n", len(kx), file=sys.stderr)
kol = (Y >= np.polyval(pt, X)) & (Y <= np.polyval(pb, X)) & (X >= gl - 2) & (X <= gr + 2)

# ---- ayırma: bant içindeki gövde çıkarılınca parçalar C ve L'ye dağılır ----
bant = (X >= gl - 1.5) & (X <= gr + 1.5) & (Y >= BY0) & (Y <= BY1)   # kenar piksel sütunu kolu L'ye bağlamasın
lab, n = ndi.label(gold & ~bant)
Cm = np.zeros_like(gold); Lm = np.zeros_like(gold); kucuk = []
for k in range(1, n + 1):
    m = lab == k; s = m.sum()
    if s < 40 * U * U:
        if s >= 1: kucuk.append(m)
        continue
    jl, il = np.nonzero(m)
    ici = govde[jl, il].mean(); cy = Y[jl, il].mean()
    hedef = "L" if ici > .3 or cy > 615 else "C"
    print("parça", k, s // (U * U), round(X[jl, il].mean()), round(cy), round(ici, 2), hedef, file=sys.stderr)
    (Lm if hedef == "L" else Cm)[m] = True
# kopuk küçük parçalar (kolun soluk ucu): en yakın harfe
dC = ndi.distance_transform_edt(~Cm); dL = ndi.distance_transform_edt(~Lm)
for m in kucuk:
    if min(dC[m].min(), dL[m].min()) > 6 * U: continue   # kadife lekesi
    (Cm if dC[m].min() <= dL[m].min() else Lm)[m] = True
Lm |= govde & (Y >= BY0 - 2) & (Y <= BY1 + 2)
Cm |= kol


def temizle(m, kap=1.5, ac=.5):
    st = ndi.generate_binary_structure(2, 1)
    # disk kapanışı: vurgu/gölge bandının açtığı sığ çentikler ve kolun soluk kopuklukları kapanır
    r = kap * U
    m = ndi.distance_transform_edt(ndi.distance_transform_edt(~m) <= r) > r
    m = ndi.binary_fill_holes(m)
    lab, n = ndi.label(m)
    if n > 1:
        sz = ndi.sum(m, lab, range(1, n + 1)); m = lab == (1 + int(np.argmax(sz)))
    r = ac * U
    m = ndi.distance_transform_edt(~(ndi.distance_transform_edt(m) > r)) <= r
    return m


Cm = temizle(Cm, 2.0); Lm = temizle(Lm, 1.2)
np.save("/tmp/_logo2_meta/Cm.npy", Cm); np.save("/tmp/_logo2_meta/Lm.npy", Lm)


# ---- maskeden yola: alt piksel kontur, köşeler sabit, aradaki parçalar yumuşatılıp Bezier'e oturtulur ----
def yola(m, sigma, err=.3, kose=42, ds=.25):
    f = ndi.gaussian_filter(m.astype(np.float32), .9 * U)
    out = []
    for Lp in yol.kontur(f):
        P = np.c_[X0 + (Lp[:, 0] + .5) / U - .5, Y0 + (Lp[:, 1] + .5) / U - .5]
        P = yol.yeniden_ornekle(P, ds)
        ks, _ = yol.koseler(P, k=int(2.0 / ds), esik=kose)
        ks = sorted(ks) or [0]; n = len(P); segs = []
        for a_i, a in enumerate(ks):
            b = ks[(a_i + 1) % len(ks)]
            idx = np.arange(a, b + 1) if b > a else np.r_[np.arange(a, n), np.arange(0, b + 1)]
            Q = P[idx].copy()
            s = min(sigma / ds, len(Q) / 5)
            if len(Q) > 10 and s > .5:
                Qs = ndi.gaussian_filter1d(Q, s, axis=0, mode="nearest")
                t = np.arange(len(Q)); w = np.clip(np.minimum(t, t[::-1]) / (2.5 * s), 0, 1)[:, None]
                Q = Q * (1 - w) + Qs * w        # uçlara (köşelere) yakın noktalar özgüne bağlı kalır
            segs += yol.fit(Q, yol.teget(Q, True, 6), yol.teget(Q, False, 6), err ** 2)
        out.append(segs)
        print("halka", len(P), "köşe", [tuple(np.round(P[k], 1)) for k in ks], file=sys.stderr)
    return out


res = {}
for ad, m, sg in (("C", Cm, 5.0), ("L", Lm, 3.0)):
    loops = yola(m, sg)
    res[ad] = yol.d_str(loops, 0, 0, 2)
    print(ad, "segment", sum(len(s) for s in loops), "uzunluk", len(res[ad]), file=sys.stderr)
res["govde"] = {"sol": ps.tolist(), "sag": pg.tolist()}
json.dump(res, open(sys.argv[1], "w"))
if len(sys.argv) > 2:
    vis = np.zeros((H, W, 3), np.uint8); vis[Lm] = (200, 160, 90); vis[Cm] = (120, 60, 160); vis[Cm & Lm] = (255, 80, 80)
    Image.fromarray(vis).resize((W // 2, H // 2)).save(sys.argv[2])
