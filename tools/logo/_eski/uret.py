# İzlenen CL yollarını ve yola çevrilmiş yazıyı tek JSON'da toplar (monogram.mjs bundan yazılır).
import json, re, subprocess
import numpy as np
from PIL import Image
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

Y = json.load(open("yollar.json")); P = json.load(open("pah.json"))


def kaydir(d, dx, dy):
    # yol koordinatlarını kaydır (yalnızca M/C komutları var)
    out = []; tok = re.findall(r"[MCZ]|-?\d+\.?\d*", d); i = 0; xy = 0
    for t in tok:
        if t in "MCZ": out.append(t); xy = 0; continue
        v = float(t) + (dx if xy % 2 == 0 else dy); xy += 1
        s = f"{v:.1f}".rstrip("0").rstrip(".")
        out.append(("" if out and out[-1] in "MCZ" else " ") + s)
    return "".join(out)


# CL sınır kutusu (rasterle)
svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 375"><path d="{Y["C"]}"/><path d="{Y["L"]}"/></svg>'
open("_b.svg", "w").write(svg)
subprocess.run(["python3", "-I", "svg2png.py", "_b.svg", "_b.png", "1680", "1500"], check=True)
a = np.asarray(Image.open("_b.png"))[..., 3] > 10
ys, xs = np.nonzero(a)
x0, x1, y0, y1 = xs.min() / 4, xs.max() / 4, ys.min() / 4, ys.max() / 4
PAD = 3
dx, dy = -(x0 - PAD), -(y0 - PAD)
W, H = round(x1 - x0 + 2 * PAD), round(y1 - y0 + 2 * PAD)
print("CL kutu (özgün px)", x0 + 430, y0 + 258, x1 + 430, y1 + 258, "viewBox", W, H)
cl = {k: kaydir(v, dx, dy) for k, v in {**Y, **P}.items()}
cl["vb"] = [0, 0, W, H]
cl["ozgun_ofset"] = [430 - dx, 258 - dy]   # CL ızgarasının özgün görseldeki sol üstü


# ---- yazı: Cormorant Garamond 700, düz rakamlar (.lf) ----
import os
KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
f = TTFont(os.path.join(KOK, "src/assets/fonts/cormorant-garamond-latin-normal.woff2"))
f = instantiateVariableFont(f, {"wght": 700})
gs = f.getGlyphSet(); cmap = f.getBestCmap(); upm = f["head"].unitsPerEm
cap = f["OS/2"].sCapHeight


def satir(text, cap_px, ls_em, lnum=True):
    s = cap_px / cap; x = 0; d = ""; ilk = True
    for ch in text:
        if ch == " ":
            x += gs[cmap[32]].width * s + ls_em * cap_px / (cap / upm); continue
        g = cmap[ord(ch)]
        if lnum and g + ".lf" in gs: g += ".lf"
        pen = SVGPathPen(gs)
        gs[g].draw(TransformPen(pen, (s, 0, 0, -s, x, 0)))
        d += pen.getCommands()
        x += gs[g].width * s + ls_em * cap_px / (cap / upm)
    son = ls_em * cap_px / (cap / upm)
    return d, x - son   # sondaki harf aralığı dahil değil


def yuvarla(d):
    return re.sub(r"-?\d+\.\d+", lambda m: f"{float(m.group()):.1f}".rstrip("0").rstrip("."), d)


# özgün görselde: CASE DE LUEVRA büyük harf yüksekliği ~55 px, genişlik ~893 px; EST. 2026 ~30 px, ~280 px
def hedef_aralik(text, cap_px, genislik):
    lo, hi = 0, .6
    for _ in range(40):
        m = (lo + hi) / 2
        if satir(text, cap_px, m)[1] < genislik: lo = m
        else: hi = m
    return lo


ls1 = hedef_aralik("CASE DE LUEVRA", 55, 893)
ls2 = hedef_aralik("EST. 2026", 30, 282)
d1, w1 = satir("CASE DE LUEVRA", 55, ls1); d2, w2 = satir("EST. 2026", 30, ls2)
print("harf aralığı em", round(ls1, 3), round(ls2, 3), "genişlik", w1, w2, "font px", 55 * upm / cap, 30 * upm / cap)
cl["ad"] = {"d": yuvarla(d1), "w": round(w1, 1), "cap": 55}
cl["est"] = {"d": yuvarla(d2), "w": round(w2, 1), "cap": 30}
cl["ls_em"] = [round(ls1, 3), round(ls2, 3)]
json.dump(cl, open("cl.json", "w"))
print({k: len(v) for k, v in cl.items() if isinstance(v, str)})
