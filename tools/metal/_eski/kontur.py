# C ile L'nin izlenmiş konturlarını yumuşatır ve yeniden Bezier'e oturtur (28 Aralık 2026, metal logo turu).
# Neden: özgün JPEG'den izlenen kenarda soluk vurgu bantlarının bıraktığı uzun dalgalar var (en çok C'nin üst kenarı).
# Köşeler (serif uçları) sabit kalır; aradaki her parça kendi uzunluğuna göre güçlü yumuşatılır, sonra az sayıda
# kübik Bezier'le uydurulur. Az kontrol noktası = akıcı eğri. Çıktı: kontur.json (aynı viewBox, 0 0 413 368).
import json, os, sys
import numpy as np
from scipy import ndimage as ndi
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ortak import yollar_oku, bez_ornek

os.makedirs("/tmp/_metal_meta", exist_ok=True)
json.dump({"OX": 0, "OY": 0, "U": 1}, open("/tmp/_metal_meta/izle_meta.json", "w"))
_cwd = os.getcwd(); os.chdir("/tmp/_metal_meta")
import yol  # noqa: E402  (tools/logo/yol.py: Schneider uydurma, köşe bulma)
os.chdir(_cwd)

Y = yollar_oku()
DS = .25   # örnek aralığı (viewBox birimi = özgün piksel)

# Bölgeye göre yumuşatma (birim cinsinden sigma). C'nin dış üst kenarı uzun dalgalı: çok güçlü; diğer yerler orta.
def sigma_at(harf, p):
    x, y = p
    if harf == "C" and y < 70 and 30 < x < 292: return 16.0
    if harf == "C": return 5.0
    if harf == "L" and y > 315 and 150 < x < 395: return 16.0   # ayağın üst kenarı: hafif tümsekler
    return 3.5

def isle(harf, d, kose_esik=40, err=.35):
    out = []
    for P in bez_ornek(d, 24):
        P = yol.yeniden_ornekle(P, DS)
        ks, ang = yol.koseler(P, k=int(2.5 / DS), esik=kose_esik)
        ks = sorted(ks) or [0]
        n = len(P); segs = []
        for ai, a in enumerate(ks):
            b = ks[(ai + 1) % len(ks)]
            idx = np.arange(a, b + 1) if b > a else np.r_[np.arange(a, n), np.arange(0, b + 1)]
            Q = P[idx].copy()
            if len(Q) > 12:
                # noktadan noktaya değişen sigma (bölgeye göre), kendisi de yumuşatılır: geçişte kırık olmasın
                sg = np.array([sigma_at(harf, q) for q in Q]) / DS
                sg = ndi.gaussian_filter1d(sg, 30 / DS, mode="nearest")
                t = np.arange(len(Q))
                Qs = np.empty_like(Q)
                for i in range(len(Q)):
                    s = min(sg[i], len(Q) / 6)
                    r = int(3 * s) + 1
                    j = np.arange(i - r, i + r + 1)
                    jm = np.where(j < 0, -j, np.where(j >= len(Q), 2 * (len(Q) - 1) - j, j))  # ayna
                    w = np.exp(-.5 * ((j - i) / s) ** 2)
                    # ayna yansıma ucu bükmesin: uca yakın noktada uç noktanın karşısına simetrik yansıt
                    Pj = Q[np.clip(jm, 0, len(Q) - 1)].copy()
                    lo, hi = j < 0, j >= len(Q)
                    Pj[lo] = 2 * Q[0] - Pj[lo]; Pj[hi] = 2 * Q[-1] - Pj[hi]
                    Qs[i] = (w[:, None] * Pj).sum(0) / w.sum()
                # uç noktalar (köşeler) ve teğetleri korunur: uca yakın noktalar özgüne doğru karışır
                ww = np.clip(np.minimum(t, t[::-1]) / np.maximum(np.minimum(sg, len(Q) / 6) * 1.2, 1), 0, 1)[:, None] ** 1.5
                Q = Q * (1 - ww) + Qs * ww
            segs += yol.fit(Q, yol.teget(Q, True, 8), yol.teget(Q, False, 8), err ** 2)
        out.append(segs)
        print(harf, "köşe", [tuple(np.round(P[k], 1)) for k in ks], file=sys.stderr)
    return yol.d_str(out, 0, 0, 2), sum(len(s) for s in out)

res = {}
for h in ("C", "L"):
    res[h], ns = isle(h, Y["CL_" + h])
    print(h, "segment", ns, "uzunluk", len(res[h]), file=sys.stderr)
json.dump(res, open(sys.argv[1] if len(sys.argv) > 1 else "kontur.json", "w"))
