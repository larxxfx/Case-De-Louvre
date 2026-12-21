#!/usr/bin/env python3
"""CASE DE LUEVRA logosu: Kemer Arması (21 Aralık 2026, Emir seçti; "L biraz daha aşağı kaysın").
Girişteki kemer gibi çift çizgili çerçeve, içinde Cormorant C ve L, üstte zambak, altta iki defne dalı.
Harfler sitenin kendi yazı tipinden (Cormorant Garamond, SIL OFL) yol olarak çıkarılır; çerçeve, zambak ve defne burada çizilir.
Çıktı: src/data/logo.json (monogram.mjs okur) ve design/logo/kemer-armasi.svg.
Kullanım: python3 tools/logo_kemer.py"""
import json, math
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.varLib.instancer import instantiateVariableFont

KOK = Path(__file__).resolve().parent.parent
F = KOK / "src" / "assets" / "fonts"
OUT = KOK / "design" / "logo"; OUT.mkdir(parents=True, exist_ok=True)

def font(ad, wght=None):
    t = TTFont(F / ad)
    if wght and "fvar" in t: t = instantiateVariableFont(t, {"wght": wght})
    return t

def glif(t, ch):
    return t.getBestCmap()[ord(ch)]

def yol(t, ch, x, y, s, skew=0.0):
    """Harfi (x,y) taban noktasına, s ölçeğiyle yerleştirir (y aşağı)."""
    gs = t.getGlyphSet(); g = gs[glif(t, ch)]
    pen = SVGPathPen(gs)
    g.draw(TransformPen(pen, (s, 0, -s * skew, -s, x, y)))
    return pen.getCommands()

def kutu(t, ch):
    gs = t.getGlyphSet(); b = BoundsPen(gs); gs[glif(t, ch)].draw(b); return b.bounds  # xmin ymin xmax ymax (font birimi)

GRAD = '''<defs><linearGradient id="{id}" x1="0" y1="0" x2="1" y2="1">
<stop offset="0" stop-color="#f8e7c1"/><stop offset=".3" stop-color="#d4ab6b"/><stop offset=".52" stop-color="#f6dca6"/>
<stop offset=".75" stop-color="#a9783f"/><stop offset="1" stop-color="#e6c48a"/></linearGradient></defs>'''

def zambak(cx, cy, s):
    # Zambak (fleur-de-lis): orta yaprak, iki yan yaprak, bağ ve alt uç; yalnızca C ve L komutları
    p = lambda a, b: f"{cx + a * s:.2f} {cy + b * s:.2f}"
    orta = f"M{p(0,-11)}C{p(3.2,-6.5)} {p(4,-2)} {p(1.3,2.6)}L{p(0,4)}L{p(-1.3,2.6)}C{p(-4,-2)} {p(-3.2,-6.5)} {p(0,-11)}Z"
    def yan(k):
        q = lambda a, b: p(k * a, b)
        return (f"M{q(1.4,2.2)}C{q(3.4,-3.6)} {q(9.4,-3.6)} {q(9,1.2)}C{q(8.7,4.2)} {q(5.6,4.8)} {q(4.4,3)}"
                f"C{q(6,2.8)} {q(6.6,0.9)} {q(5.5,0.1)}C{q(4.2,-0.8)} {q(2.6,0.9)} {q(1.9,3.2)}Z")
    bag = f"M{p(-5,3.4)}L{p(5,3.4)}L{p(5,5.2)}L{p(-5,5.2)}Z"
    uc = f"M{p(0,5.2)}C{p(-1.6,7.2)} {p(-1.9,9.4)} {p(0,11.4)}C{p(1.9,9.4)} {p(1.6,7.2)} {p(0,5.2)}Z"
    return orta + yan(1) + yan(-1) + bag + uc

def defne(cx, cy, yon, uzun=58, yuksek=46, n=7, s=1.0):
    # Defne dalı: (cx,cy)'den yukarı ve yana kıvrılan sap; sap boyunca karşılıklı, uca doğru küçülen yapraklar
    x0, y0 = cx, cy; x1, y1 = cx + yon * uzun * 0.9 * s, cy - 4 * s; x2, y2 = cx + yon * uzun * s, cy - yuksek * s
    nok = lambda t: ((1-t)**2*x0 + 2*(1-t)*t*x1 + t*t*x2, (1-t)**2*y0 + 2*(1-t)*t*y1 + t*t*y2)
    teg = lambda t: (2*(1-t)*(x1-x0) + 2*t*(x2-x1), 2*(1-t)*(y1-y0) + 2*t*(y2-y1))
    yap = []
    for i in range(n):
        t = 0.12 + 0.82 * i / (n - 1)
        x, y = nok(t); tx, ty = teg(t); aci = math.degrees(math.atan2(ty, tx))
        b = (1 - 0.35 * t) * s
        for taraf in (-1, 1):
            a2 = aci + 38 * taraf
            ox, oy = math.cos(math.radians(a2)) * 6 * b, math.sin(math.radians(a2)) * 6 * b
            yap.append(f'<ellipse cx="{x+ox:.1f}" cy="{y+oy:.1f}" rx="{7*b:.1f}" ry="{2.5*b:.1f}" transform="rotate({a2:.1f} {x+ox:.1f} {y+oy:.1f})"/>')
    xu, yu = nok(1.0); tx, ty = teg(1.0); aci = math.degrees(math.atan2(ty, tx))
    yap.append(f'<ellipse cx="{xu + math.cos(math.radians(aci))*5*s:.1f}" cy="{yu + math.sin(math.radians(aci))*5*s:.1f}" rx="{6*s:.1f}" ry="{2.2*s:.1f}" transform="rotate({aci:.1f} {xu + math.cos(math.radians(aci))*5*s:.1f} {yu + math.sin(math.radians(aci))*5*s:.1f})"/>')
    return "".join(yap), f"M{x0:.1f} {y0:.1f}Q{x1:.1f} {y1:.1f} {x2:.1f} {y2:.1f}"

secenekler = []

# Kemer arması. L, C'nin içinde biraz daha aşağıda durur (Emir'in isteği): taban çizgisi C'ninkinin altında.
cor6 = font("cormorant-latin.woff2", 600)
c = yol(cor6, "C", 88, 200, 0.2); l = yol(cor6, "L", 126, 206, 0.17)
z = zambak(150, 30, 1.3)
yap_sol, sap_sol = defne(146, 250, -1, 52, 40, 7, 0.95); yap_sag, sap_sag = defne(154, 250, 1, 52, 40, 7, 0.95)
kemer = "M62 262V130C62 85 95 52 138 47M162 47C205 52 238 85 238 130V262"
kemer_ic = "M71 262V131C71 85 106 55 150 55C194 55 229 85 229 131V262"
VB = "59 14 182 251"  # içerik sınırları (çizgi kalınlığı dahil)
govde = (f'<g fill="none" stroke="url(#GRAD)" stroke-linecap="round"><path d="{kemer}" stroke-width="2.4"/><path d="{kemer_ic}" stroke-width=".9"/>'
         f'<path d="{sap_sol}" stroke-width="1.6"/><path d="{sap_sag}" stroke-width="1.6"/></g>'
         f'<g fill="url(#GRAD)"><path d="{c}"/><path d="{l}"/><path d="{z}"/>{yap_sol}{yap_sag}</g>')
# Sayılar bir ondalığa yuvarlanır: logo her sayfada satır içi durduğundan sayfa ağırlığı küçük kalsın
import re
def kisalt(m):
    v = round(float(m.group(0)), 1)
    t = ("%.1f" % v).rstrip("0").rstrip(".")
    return "0" if t in ("-0", "") else t
govde = re.sub(r'(?<=[dM ,LCQHVZ-])-?\d+\.\d+', kisalt, govde) if False else re.sub(r'-?\d+\.\d{2,}', kisalt, govde)
(KOK / "src/data/logo.json").write_text(json.dumps({"viewBox": VB, "govde": govde}, ensure_ascii=False))
svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{VB}">{GRAD.format(id="g")}{govde.replace("url(#GRAD)", "url(#g)")}</svg>'
(OUT / "kemer-armasi.svg").write_text(svg)
print("tamam", len(govde))
