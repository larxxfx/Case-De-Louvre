# Logonun alt satırı: iki ince yatay çizgi ve ortada küçük zambak (özgün görselden izlenir).
# Zambak 8 kat büyütülmüş altın alanından konturlanır (orta yaprak, iki kıvrık yan yaprak, altta üç uç); bağ bandı
# ayrı yol olarak ölçüden çizilir, render'da gövdenin üstünde durur. Çizgiler sivrilen şerit: dış uç ~2 px,
# zambağa bakan uç ~4,5 px; üst/alt kenarlar sütun sütun ölçülüp doğruya oturtulur. Kullanım: zambak.py <zambak.json>
import json, os, sys
import numpy as np
from scipy import ndimage as ndi
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ortak import altin_alani, yol_modulu

yol = yol_modulu()
F, _ = altin_alani()
U = 8
X0, Y0, X1, Y1 = 590, 815, 662, 890
FU = ndi.zoom(ndi.gaussian_filter(F[Y0:Y1, X0:X1], .4), U, order=3)
m = FU > .6   # gölge halesi konturu dışa itmesin
jj, ii = np.mgrid[0:m.shape[0], 0:m.shape[1]]
XX, YY = X0 + (ii + .5) / U - .5, Y0 + (jj + .5) / U - .5
# bandın altındaki üç uç bant gölgesinde ince bir yarıkla kopuk görünür: bant boyu bir köprüyle tek parça olur
m |= (XX >= 617) & (XX <= 635) & (YY >= 860) & (YY <= 864.6)
m = ndi.binary_fill_holes(m)
lab, n = ndi.label(m)
sz = ndi.sum(m, lab, range(1, n + 1)); m = lab == (1 + int(np.argmax(sz)))
f = ndi.gaussian_filter(m.astype(np.float32), .5 * U)
loops = []
for Lp in yol.kontur(f):
    P = np.c_[X0 + (Lp[:, 0] + .5) / U - .5, Y0 + (Lp[:, 1] + .5) / U - .5]
    P = yol.yeniden_ornekle(P, .1)
    ks, _ = yol.koseler(P, k=8, esik=50)
    ks = sorted(ks) or [0]; nP = len(P); segs = []
    for a_i, a in enumerate(ks):
        b = ks[(a_i + 1) % len(ks)]
        idx = np.arange(a, b + 1) if b > a else np.r_[np.arange(a, nP), np.arange(0, b + 1)]
        Q = P[idx].copy()
        if len(Q) > 10:
            s = min(9.0, len(Q) / 6); Qs = ndi.gaussian_filter1d(Q, s, axis=0, mode="nearest")
            t = np.arange(len(Q)); w = np.clip(np.minimum(t, t[::-1]) / (2.5 * s), 0, 1)[:, None]; Q = Q * (1 - w) + Qs * w
        segs += yol.fit(Q, yol.teget(Q, True, 4), yol.teget(Q, False, 4), .12 ** 2)
    loops.append(segs)
GOVDE = yol.d_str(loops, 0, 0, 2)
print("zambak halka", len(loops), "segment", sum(len(s) for s in loops), file=sys.stderr)
# bağ bandı: y 859,6-863,3, x 615,6-636,2 (özgün görselin 8 kat büyütülmüş kesitinden); uçları hafif yuvarlak
BANT = "M616.6 859.7C622 859.4 630 859.4 635.3 859.7C636.4 859.8 636.6 862.9 635.4 863.2C630 863.6 622 863.6 616.5 863.2C615.3 862.9 615.5 859.8 616.6 859.7Z"


def cizgi(xa, xb):
    xs = np.arange(min(xa, xb) + 3, max(xa, xb) - 3, 1.0)
    ust, alt = [], []
    for x in xs:
        c = F[840:862, int(x)]; i = np.nonzero(c > .5)[0]
        # alt piksel kenar: eşiği geçen ilk/son piksel ile komşusu arasında doğrusal ara değer
        a, b = i[0], i[-1]
        ust.append(840 + a - .5 + (.5 - c[a - 1]) / (c[a] - c[a - 1] + 1e-6) - .0)
        alt.append(840 + b + .5 - (.5 - c[b + 1]) / (c[b] - c[b + 1] + 1e-6))
    pu, pa = np.polyfit(xs, ust, 1), np.polyfit(xs, alt, 1)
    yu = lambda x: np.polyval(pu, x); ya = lambda x: np.polyval(pa, x)
    ym = lambda x: (yu(x) + ya(x)) / 2
    k = 1 if xb > xa else -1          # xa dış (sivri) uç, xb zambağa bakan (küt) uç
    r = (ya(xb) - yu(xb)) / 2
    f2 = lambda v: f"{v:.2f}".rstrip("0").rstrip(".")
    return (f"M{f2(xa)} {f2(ym(xa))}C{f2(xa + k * 20)} {f2(yu(xa + k * 20))} {f2(xb - k * 40)} {f2(yu(xb - k * 40))} {f2(xb - k * r)} {f2(yu(xb))}"
            f"C{f2(xb + k * r * .55)} {f2(yu(xb))} {f2(xb + k * r * .55)} {f2(ya(xb))} {f2(xb - k * r)} {f2(ya(xb))}"
            f"C{f2(xb - k * 40)} {f2(ya(xb - k * 40))} {f2(xa + k * 20)} {f2(ya(xa + k * 20))} {f2(xa)} {f2(ym(xa))}Z"), (pu.tolist(), pa.tolist())


# çizgi uçları: altın alanın 0,5 eşiğini geçtiği ilk/son sütun (sol 368-568, sağ 684-891)
def uclar(lo, hi):
    c = np.nonzero(F[846:856, lo:hi].max(0) > .5)[0]; return lo + c[0] - .3, lo + c[-1] + 1.3
sa, sb = uclar(355, 585); ra, rb = uclar(665, 905)
SOL, ks = cizgi(sa, sb - .8); SAG, kg = cizgi(rb, ra + .8)
print("çizgi sol", round(sa, 1), round(sb, 1), "sağ", round(ra, 1), round(rb, 1), ks, kg, file=sys.stderr)
json.dump({"GOVDE": GOVDE, "BANT": BANT, "CIZGI_SOL": SOL, "CIZGI_SAG": SAG}, open(sys.argv[1], "w"))
