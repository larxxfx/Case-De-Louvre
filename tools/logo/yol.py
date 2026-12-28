# Maskeden SVG yoluna: marching squares (alt piksel), köşe algılama, Schneider kübik Bezier uydurma.
import json, sys
import numpy as np
from scipy import ndimage as ndi

meta = json.load(open("izle_meta.json")); OX, OY, U = meta["OX"], meta["OY"], meta["U"]


def kontur(field, t=.5 + 1e-6):
    # marching squares; çıktı: kapalı halkalar (büyütülmüş ızgara koordinatı x,y)
    H, W = field.shape
    a = field[:-1, :-1] > t; b = field[:-1, 1:] > t; c = field[1:, 1:] > t; d = field[1:, :-1] > t
    case = a * 1 + b * 2 + c * 4 + d * 8
    jj, ii = np.nonzero((case > 0) & (case < 15))
    segs = []
    def lerp(p, q, vp, vq):
        s = (t - vp) / (vq - vp)
        return (p[0] + s * (q[0] - p[0]), p[1] + s * (q[1] - p[1]))
    for j, i in zip(jj, ii):
        va, vb, vc, vd = field[j, i], field[j, i + 1], field[j + 1, i + 1], field[j + 1, i]
        A, B, C, D = (i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)
        top = lambda: lerp(A, B, va, vb); right = lambda: lerp(B, C, vb, vc)
        bot = lambda: lerp(D, C, vd, vc); left = lambda: lerp(A, D, va, vd)
        k = case[j, i]
        # yön: içerisi solda kalacak biçimde (saat yönünün tersi dış kontur, görüntü koordinatında)
        tab = {1: [(left, top)], 2: [(top, right)], 3: [(left, right)], 4: [(right, bot)], 6: [(top, bot)],
               7: [(left, bot)], 8: [(bot, left)], 9: [(bot, top)], 11: [(bot, right)], 12: [(right, left)],
               13: [(right, top)], 14: [(top, left)]}
        if k in (5, 10):
            m = (va + vb + vc + vd) / 4 > t
            if k == 5: pairs = [(left, bot), (right, top)] if m else [(left, top), (right, bot)]
            else: pairs = [(top, left), (bot, right)] if m else [(top, right), (bot, left)]
        else: pairs = tab[k]
        for p, q in pairs: segs.append((p(), q()))
    key = lambda p: (float(p[0]), float(p[1]))  # aynı kenar noktası iki hücrede birebir aynı hesaplanır
    nxt = {}
    for p, q in segs: nxt[key(p)] = (p, q)
    used = set(); loops = []
    for k0 in list(nxt):
        if k0 in used: continue
        loop = []; k = k0
        while k in nxt and k not in used:
            used.add(k); p, q = nxt[k]; loop.append(p); k = key(q)
        if len(loop) > 20: loops.append(np.array(loop))
    return loops


def yeniden_ornekle(P, ds):
    P = np.vstack([P, P[:1]])
    L = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]
    n = max(8, int(L[-1] / ds))
    s = np.linspace(0, L[-1], n, endpoint=False)
    return np.c_[np.interp(s, L, P[:, 0]), np.interp(s, L, P[:, 1])]


def koseler(P, k, esik):
    n = len(P)
    v1 = P - np.roll(P, k, 0); v2 = np.roll(P, -k, 0) - P
    ang = np.degrees(np.arccos(np.clip((v1 * v2).sum(1) / (np.hypot(*v1.T) * np.hypot(*v2.T) + 1e-9), -1, 1)))
    idx = [i for i in range(n) if ang[i] > esik and ang[i] == max(ang[(i + j) % n] for j in range(-k, k + 1))]
    # yakın tekrarları ayıkla
    out = []
    for i in idx:
        if not out or i - out[-1] > k: out.append(i)
    if len(out) > 1 and out[0] + n - out[-1] <= k: out.pop()
    return out, ang


# ---- Schneider (Graphics Gems I, "An Algorithm for Automatically Fitting Digitized Curves") ----
def bez(c, t):
    t = np.asarray(t)[:, None]
    return (1 - t) ** 3 * c[0] + 3 * (1 - t) ** 2 * t * c[1] + 3 * (1 - t) * t ** 2 * c[2] + t ** 3 * c[3]
def bez1(c, t):
    t = np.asarray(t)[:, None]
    return 3 * (1 - t) ** 2 * (c[1] - c[0]) + 6 * (1 - t) * t * (c[2] - c[1]) + 3 * t ** 2 * (c[3] - c[2])
def bez2(c, t):
    t = np.asarray(t)[:, None]
    return 6 * (1 - t) * (c[2] - 2 * c[1] + c[0]) + 6 * t * (c[3] - 2 * c[2] + c[1])
def chord(P):
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]
    return d / d[-1]
def gen(P, u, t1, t2):
    A1 = t1[None] * (3 * (1 - u) ** 2 * u)[:, None]; A2 = t2[None] * (3 * (1 - u) * u ** 2)[:, None]
    C = np.array([[(A1 * A1).sum(), (A1 * A2).sum()], [(A1 * A2).sum(), (A2 * A2).sum()]])
    tmp = P - bez(np.array([P[0], P[0], P[-1], P[-1]]), u)
    X = np.array([(A1 * tmp).sum(), (A2 * tmp).sum()])
    det = C[0, 0] * C[1, 1] - C[0, 1] * C[1, 0]
    seg = np.hypot(*(P[-1] - P[0]))
    if abs(det) > 1e-12:
        a1 = (X[0] * C[1, 1] - C[0, 1] * X[1]) / det; a2 = (C[0, 0] * X[1] - C[1, 0] * X[0]) / det
    else: a1 = a2 = seg / 3
    if a1 < 1e-6 * seg or a2 < 1e-6 * seg: a1 = a2 = seg / 3
    return np.array([P[0], P[0] + t1 * a1, P[-1] + t2 * a2, P[-1]])
def reparam(c, P, u):
    d = bez(c, u) - P; q1 = bez1(c, u); q2 = bez2(c, u)
    num = (d * q1).sum(1); den = (q1 * q1 + d * q2).sum(1)
    with np.errstate(divide="ignore", invalid="ignore"):
        un = np.where(np.abs(den) > 1e-12, u - num / den, u)
    return np.clip(un, 0, 1)
def maxerr(c, P, u):
    d = ((bez(c, u) - P) ** 2).sum(1); i = int(np.argmax(d)); return d[i], i
def sisme(c, P):
    # eğrinin kendisi noktalara yakın mı (noktalarda hatasız ama arada şişen eğriyi yakalar)
    S = bez(c, np.linspace(0, 1, 24))
    d = ((S[:, None, :] - P[None]) ** 2).sum(2).min(1)
    return d.max()


def fit(P, t1, t2, err):
    c = _fit(P, t1, t2, err)
    out = []
    for k in c:
        out.append(k)
    return out


def _fit(P, t1, t2, err):
    if len(P) == 2:
        dist = np.hypot(*(P[1] - P[0])) / 3
        return [np.array([P[0], P[0] + t1 * dist, P[1] + t2 * dist, P[1]])]
    u = chord(P); c = gen(P, u, t1, t2); e, si = maxerr(c, P, u)
    if e < err and sisme(c, P) < err * 4: return [c]
    if e < err * 9:
        for _ in range(20):
            u = reparam(c, P, u); c = gen(P, u, t1, t2); e, si = maxerr(c, P, u)
            if e < err and sisme(c, P) < err * 4: return [c]
    if len(P) <= 3:
        return [np.array([P[0], P[0] + (P[-1] - P[0]) / 3, P[-1] - (P[-1] - P[0]) / 3, P[-1]])]
    if e < err: si = len(P) // 2   # noktalar tutuyor ama eğri şişiyor: ortadan böl
    si = min(max(si, 1), len(P) - 2)
    tc = P[si - 1] - P[si + 1]; tc /= np.hypot(*tc) + 1e-12
    return _fit(P[:si + 1], t1, tc, err) + _fit(P[si:], -tc, t2, err)


def teget(P, ileri, k=6):
    v = (P[min(k, len(P) - 1)] - P[0]) if ileri else (P[-1 - min(k, len(P) - 1)] - P[-1])
    return v / (np.hypot(*v) + 1e-12)


def yola(mask, err_px=.6, kose_esik=38, yumusat=1.6, ds=.5, ozel_kose=(), cizgi_sigma=2.0):
    f = ndi.gaussian_filter(mask.astype(float), yumusat * U / 4 * 2)
    loops = kontur(f)
    out = []
    for L in loops:
        P = L / U  # özgün piksel ölçeğine (büyütülmüş ızgara -> özgün): x = OX + (i+.5)/U - .5
        P = np.c_[OX + (L[:, 0] + .5) / U - .5, OY + (L[:, 1] + .5) / U - .5]
        P = yeniden_ornekle(P, ds)
        # konturu hafifçe yumuşat (JPEG pürüzü), köşelerde değil: önce köşe bul
        ks, ang = koseler(P, k=int(3 / ds), esik=kose_esik)
        for (x, y) in ozel_kose:
            j = int(np.argmin(np.hypot(P[:, 0] - x, P[:, 1] - y)))
            if all(abs(j - k) > 4 for k in ks): ks.append(j)
        ks = sorted(ks)
        if not ks: ks = [0]
        n = len(P); segs = []
        for a_i, a in enumerate(ks):
            b = ks[(a_i + 1) % len(ks)]
            idx = np.arange(a, b + 1) if b > a else np.r_[np.arange(a, n), np.arange(0, b + 1)]
            Q = P[idx]
            # köşe dışındaki iç noktalarda hafif yumuşatma (uçlar sabit)
            if len(Q) > 9:
                Qs = Q.copy(); Qs[1:-1] = ndi.gaussian_filter1d(Q, cizgi_sigma, axis=0, mode="nearest")[1:-1]; Q = Qs
            segs += fit(Q, teget(Q, True), teget(Q, False), err_px ** 2)
        out.append(segs)
    return out


def d_str(loops, dx, dy, nd=1):
    f = lambda v: (f"{v:.{nd}f}").rstrip("0").rstrip(".") if "." in f"{v:.{nd}f}" else f"{v:.{nd}f}"
    parts = []
    for segs in loops:
        c0 = segs[0][0]
        s = f"M{f(c0[0]-dx)} {f(c0[1]-dy)}"
        for c in segs:
            s += "C" + " ".join(f"{f(p[0]-dx)} {f(p[1]-dy)}" for p in c[1:])
        parts.append(s + "Z")
    return "".join(parts)


if __name__ == "__main__":
    C = np.load("Cmask.npy"); L = np.load("Lmask.npy")
    DX, DY = 430, 258
    res = {}
    for ad, m in (("C", C), ("L", L)):
        loops = yola(m, err_px=.7, cizgi_sigma=9.0)
        res[ad] = d_str(loops, DX, DY)
        print(ad, "halka", len(loops), "segment", sum(len(s) for s in loops), "uzunluk", len(res[ad]), file=sys.stderr)
    json.dump(res, open("yollar.json", "w"))
