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
from ortak import raster, bez_ornek

DUZEN = sys.argv[1]; OUT = sys.argv[2]
S = float(sys.argv[3]) if len(sys.argv) > 3 else 4.0
# 28 Aralık 2026 (emir2): geometri tools/logo2/geometri.json'dan (özgün görselin pikseli, mutlak koordinat)
GEO = json.load(open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "logo2", "geometri.json")))
# yüz eğimi (tan), yüz bombesi, kenar dudağı genişliği (birim), sırtın yumuşaklığı (0: keskin kesme, 1: tümüyle yuvarlak)
# KENAR: kenar pahının dibindeki eğim. Özgünde geniş gövdeler neredeyse düz mat yüz, pah yalnızca kenarda dar bir şerit;
# ince kollarda iki pah buluşur ve kol kesme gibi görünür.
EGIM, BOMBE, DUDAK, SIRT, KENAR = (float(os.environ.get(k, v)) for k, v in (("EGIM", .55), ("BOMBE", .05), ("DUDAK", .7), ("SIRT", .12), ("KENAR", .45)))

VB = tuple(GEO["CL_VIEWBOX"] if DUZEN == "isaret" else GEO["TAM_VIEWBOX"]); cl = None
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
    pts = kontur_noktalari(paths)
    # üst üste binen konturlar (yazı tipinde E'nin orta kolu gövdeye ayrı yol olarak biner): birleşik şeklin içinde kalan
    # kontur parçası kenar sayılmasın, yoksa bağlantı yerinde düğüm oluşur. Yalnızca birleşik maskenin kenarındaki noktalar kalır.
    ic = ndi.binary_erosion(m, iterations=3)
    pi = np.clip(((pts[:, 0] - VB[0]) * S * SS).astype(int), 0, m.shape[1] - 1); pj = np.clip(((pts[:, 1] - VB[1]) * S * SS).astype(int), 0, m.shape[0] - 1)
    pts = pts[~ic[pj, pi]]
    agac = cKDTree(pts)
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
    # yumuşak pah: iki yüzün buluştuğu sırt yuvarlanır (eğim sırtta sıfıra iner); özgündeki mat metalde sırt çizgi değil geçiş
    w = max(SIRT, 1e-3); g = g - np.maximum(0, t - (1 - w)) ** 2 / (2 * w)
    # geniş gövdede sırt daha yatık (özgündeki L gövdesi neredeyse tek ton), ince kol ve kama seriflerde dik: kesme yüzler okunur
    RREF = float(os.environ.get("RREF", 5.0))
    egim = EGIM * np.clip((RREF / R) ** .6, .45, 1)
    h = egim * R * g
    # kenar pahı: kenardan ~DUDAK birim içeri kadar dik, sonra düz yüze yumuşak geçer
    h += KENAR * DUDAK * (1 - np.exp(-D / DUDAK))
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
katmanlar["L"] = katman([(GEO["L"], cl)]); TS["L"] = SON_T
katmanlar["C"] = katman([(GEO["C"], cl)]); TS["C"] = SON_T
if DUZEN == "tam":
    # Cormorant 700 özgündeki yazıdan biraz ince (alan oranı ~1,05): 1,2 birim kalınlaştırılır (dışa 0,6)
    a_y, n_y, h_y = katman([(GEO["AD"], None)], kalin=float(os.environ.get("YAZI_KALIN", 1.2)))
    a_c, n_c, h_c = katman([(GEO["CIZGI_SOL"], None), (GEO["CIZGI_SAG"], None)])
    a_z, n_z, h_z = katman([(GEO["ZAMBAK"], None)], ek=[(GEO["BANT"], None)])
    # üçü üst üste binmez: tek katmanda birleşir
    a = np.maximum.reduce([a_y, a_c, a_z])
    sel = np.argmax(np.stack([a_y, a_c, a_z]), 0)[..., None]
    n = np.where(sel == 0, n_y, np.where(sel == 1, n_c, n_z))
    katmanlar["Y"] = (a, n, np.maximum.reduce([h_y, h_c, h_z]))
np.savez_compressed(OUT, vb=np.array(VB, float), S=S, **{f"{k}_a": v[0] for k, v in katmanlar.items()},
                    **{f"{k}_n": v[1] for k, v in katmanlar.items()}, **{f"{k}_h": v[2] for k, v in katmanlar.items()}, **{f"{k}_t": v for k, v in TS.items()})
print(OUT, W, H, list(katmanlar))
