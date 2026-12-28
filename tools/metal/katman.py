# Logo öğelerinden Blender için katman verisi üretir: her katmanın saydamlığı (alfa) ve kesme pah normal haritası.
# Kesme taş/pah profili: kenarda 0, harfin orta ekseninde (sırt) en yüksek. Yükseklik h = e * R * g(d/R):
#   d = en yakın kenara uzaklık, R = o noktadaki yarı kalınlık (sırttaki d), g biraz bombeli doğru (yüzler düz değil,
#   ışık yüz boyunca yumuşak geçer), kenarda dar dik bir dudak (özgündeki ince parlak/koyu kenar).
# Kullanım: katman.py <duzen: isaret|tam> <cikti.npz> [olcek px/birim]
import json, os, sys
import numpy as np
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
import re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ortak import raster, yollar_oku, bez_ornek, CL_X, CL_Y
import zambak

DUZEN = sys.argv[1]; OUT = sys.argv[2]
S = float(sys.argv[3]) if len(sys.argv) > 3 else 4.0
KON = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "kontur.json")))
Y = yollar_oku()
EGIM, BOMBE, DUDAK = (float(os.environ.get(k, v)) for k, v in (("EGIM", .62), ("BOMBE", .55), ("DUDAK", .9)))   # yüz eğimi (tan), yüz bombesi, kenar dudağı genişliği (birim)

if DUZEN == "isaret":
    VB = (0, 0, 413, 368); cl = None
else:
    VB = (160, 250, 935, 680); cl = f"translate({CL_X} {CL_Y})"
W, H = round(VB[2] * S), round(VB[3] * S)
SS = int(os.environ.get("SS", 2))   # yükseklik alanı iki kat çözünürlükte hesaplanır, sonra küçültülür (kenar basamağı normale geçmesin)


def yerel_yaricap(D, n_iter):
    # R: her noktadan kenardan uzaklaşan yönde (D'nin eğimi) ilerleyip ulaşılan en büyük D; sırt değerinin yayılması
    gy, gx = np.gradient(ndi.gaussian_filter(D, 1.0))
    nrm = np.hypot(gx, gy) + 1e-9; ux, uy = gx / nrm, gy / nrm
    jj, ii = np.mgrid[0:D.shape[0], 0:D.shape[1]].astype(np.float32)
    R = D.copy(); m = D > 0
    for _ in range(n_iter):
        Rn = ndi.map_coordinates(R, [jj + uy, ii + ux], order=1, mode="nearest")
        R = np.where(m, np.maximum(R, Rn), 0)
    return ndi.gaussian_filter(R, 2.0) * m + 1e-6


def donustur(P, t):
    # yalnızca "translate(a b)" ve ardından isteğe bağlı "scale(s)" (bu betikte kullanılanlar)
    if not t: return P
    m = re.match(r"translate\(([-\d.]+) ([-\d.]+)\)(?: scale\(([-\d.]+)\))?", t)
    a, b, k = float(m.group(1)), float(m.group(2)), float(m.group(3) or 1)
    return P * k + np.array([a, b])


def kontur_noktalari(paths, ara=.05):
    pts = []
    for d, t in paths:
        for P in bez_ornek(d, 240):   # sık örnek: kirişler düz, seyrek olursa normal bloklanır
            P = donustur(np.vstack([P, P[:1]]), t)
            L = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]
            s = np.arange(0, L[-1], ara)
            pts.append(np.c_[np.interp(s, L, P[:, 0]), np.interp(s, L, P[:, 1])])
    return np.vstack(pts)


def profil(alpha_ss, paths, kalin=0):
    m = alpha_ss > .5
    # Kenar uzaklığı doğrudan vektör konturdan (raster EDT eğik kenarda merdiven bırakır, normalde şerit olur)
    agac = cKDTree(kontur_noktalari(paths))
    jj, ii = np.nonzero(m)
    q = np.c_[VB[0] + (ii + .5) / (S * SS), VB[1] + (jj + .5) / (S * SS)]
    d, _ = agac.query(q, workers=-1)
    D = np.zeros(m.shape, np.float32); D[jj, ii] = d + kalin / 2
    # R'yi düşük çözünürlükte hesapla (yavaş), sonra büyüt
    k = 4
    Dk = ndi.zoom(D, 1 / k, order=1)
    Rk = yerel_yaricap(Dk * S * SS / k, int(Dk.max() * S * SS / k) + 4) / (S * SS / k)
    R = ndi.zoom(ndi.gaussian_filter(Rk, 6), (D.shape[0] / Rk.shape[0], D.shape[1] / Rk.shape[1]), order=3)
    R = np.maximum(R, D) + 1e-6
    t = np.clip(D / R, 0, 1)
    g = t + BOMBE * t * (1 - t) * .5
    h = EGIM * R * g
    # kenar dudağı: kenardan DUDAK birim içeri kadar daha dik (yüzün bittiği ince pah)
    h += EGIM * .8 * DUDAK * (1 - np.exp(-D / (DUDAK * .5)))
    return h * m, t * m


def katman(paths, kalin=0, ek=None):
    a2 = raster(paths, VB, W * SS, H * SS, kalin=kalin)
    h, t = profil(a2, paths, kalin)
    if ek is not None:  # üstte duran ek parça (bant): yüksekliği gövdeninkinin üstünde
        b2 = raster(ek, VB, W * SS, H * SS)
        hb = profil(b2, ek)[0] + .6
        h = np.where(b2 > .5, np.maximum(h, hb), h); a2 = np.maximum(a2, b2)
    h = ndi.gaussian_filter(h, .5 * SS)
    # küçült: yükseklik ve alfa alan ortalamasıyla
    h1 = h.reshape(H, SS, W, SS).mean((1, 3)); a1 = a2.reshape(H, SS, W, SS).mean((1, 3))
    global SON_T; SON_T = t.reshape(H, SS, W, SS).mean((1, 3)).astype(np.float32)
    gy, gx = np.gradient(h1 * S)   # h birim, adım 1/S birim -> eğim (birim yükseklik / birim)
    n = np.dstack([-gx, gy, np.ones_like(gx)])      # görüntü y aşağı, dünya y yukarı
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    return a1.astype(np.float32), n.astype(np.float32), h1.astype(np.float32)


katmanlar = {}
TS = {}
katmanlar["L"] = katman([(KON["L"], cl)]); TS["L"] = SON_T
katmanlar["C"] = katman([(KON["C"], cl)]); TS["C"] = SON_T
if DUZEN == "tam":
    CX = 627.5
    ad = (Y["AD_YOLU"]["d"], f"translate({CX - Y['AD_YOLU']['w'] / 2} 732.5)")
    est = (Y["EST_YOLU"]["d"], f"translate({CX - Y['EST_YOLU']['w'] / 2} 800.5)")
    cizgi = lambda x1, x2: (f"M{x1} 784.6Q{(x1 + x2) / 2} 778.2 {x2} 784.6Q{(x1 + x2) / 2} 791.0 {x1} 784.6Z", None)
    # Cormorant'ın en kalın ağırlığı özgündeki yazıdan ince: 1,6 birim kalınlaştırılır (monogram.mjs logoTam ile aynı)
    a_y, n_y, h_y = katman([ad, est], kalin=1.6)
    a_c, n_c, h_c = katman([cizgi(325, 452), cizgi(803, 930)])
    a_z, n_z, h_z = katman([(zambak.GOVDE, zambak.OZGUN)], ek=[(zambak.BANT, zambak.OZGUN)])
    # üçü üst üste binmez: tek katmanda birleşir
    a = np.maximum.reduce([a_y, a_c, a_z])
    sel = np.argmax(np.stack([a_y, a_c, a_z]), 0)[..., None]
    n = np.where(sel == 0, n_y, np.where(sel == 1, n_c, n_z))
    katmanlar["Y"] = (a, n, np.maximum.reduce([h_y, h_c, h_z]))
np.savez_compressed(OUT, vb=np.array(VB, float), S=S, **{f"{k}_a": v[0] for k, v in katmanlar.items()},
                    **{f"{k}_n": v[1] for k, v in katmanlar.items()}, **{f"{k}_h": v[2] for k, v in katmanlar.items()}, **{f"{k}_t": v for k, v in TS.items()})
print(OUT, W, H, list(katmanlar))
