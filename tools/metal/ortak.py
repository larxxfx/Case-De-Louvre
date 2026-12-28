# tools/metal ortak işlevleri: SVG yolunu maskeye çevirme (librsvg), Bezier örnekleme.
import os, re, subprocess, sys, json
import numpy as np
from PIL import Image

KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
LOGO = os.path.join(KOK, "tools", "logo")
sys.path.insert(0, LOGO)
import svg2png  # noqa: E402  (librsvg + cairo, ctypes)

def raster(paths, vb, W, H, extra="", kalin=0):
    """paths: [(d, transform|None)] -> 0..1 kaplama (alfa) dizisi, W x H piksel; vb = (x, y, w, h).
    kalin > 0: yol aynı renkle o kadar (kullanıcı birimi) kalınlaştırılır (dışa kalin/2)."""
    st = f' stroke="#000" stroke-width="{kalin}" stroke-linejoin="round"' if kalin else ""
    g = "".join(f'<path d="{d}"' + (f' transform="{t}"' if t else "") + st + "/>" for d, t in paths)
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{" ".join(map(str, vb))}" width="{W}" height="{H}">'
           f'<g fill="#000">{g}</g>{extra}</svg>')
    tmp = f"/tmp/_metal_r{os.getpid()}"
    svg2png.render(svg.encode(), tmp + ".png", W, H)
    a = np.asarray(Image.open(tmp + ".png"))[..., 3].astype(np.float32) / 255
    os.remove(tmp + ".png")
    return a


def bez_ornek(d, n=12):
    """Yalnızca M/C/L/Z/Q/H/V içeren yolu nokta halkalarına çevirir (mutlak komutlar)."""
    tok = re.findall(r"[MCLZQHV]|-?\d*\.?\d+(?:e-?\d+)?", d)
    loops, cur, i, cmd, p = [], [], 0, None, np.zeros(2)
    def sayi(k):
        nonlocal i
        v = [float(x) for x in tok[i:i + k]]; i += k; return v
    while i < len(tok):
        t = tok[i]
        if t in "MCLZQHV": cmd = t; i += 1
        if cmd == "M":
            if cur: loops.append(np.array(cur))
            p = np.array(sayi(2)); cur = [p]; cmd = "L"
        elif cmd == "L": p = np.array(sayi(2)); cur.append(p)
        elif cmd == "H": p = np.array([sayi(1)[0], p[1]]); cur.append(p)
        elif cmd == "V": p = np.array([p[0], sayi(1)[0]]); cur.append(p)
        elif cmd == "C":
            a, b, c = np.array(sayi(6)).reshape(3, 2); tt = np.linspace(0, 1, n + 1)[1:, None]
            cur += list((1 - tt) ** 3 * p + 3 * (1 - tt) ** 2 * tt * a + 3 * (1 - tt) * tt ** 2 * b + tt ** 3 * c); p = c
        elif cmd == "Q":
            a, c = np.array(sayi(4)).reshape(2, 2); tt = np.linspace(0, 1, n + 1)[1:, None]
            cur += list((1 - tt) ** 2 * p + 2 * (1 - tt) * tt * a + tt ** 2 * c); p = c
        elif cmd == "Z":
            if cur: loops.append(np.array(cur)); cur = []
            cmd = None
    if cur: loops.append(np.array(cur))
    return loops
