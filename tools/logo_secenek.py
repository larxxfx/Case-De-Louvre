#!/usr/bin/env python3
"""CL logo seçenekleri (21 Aralık 2026, sahibin isteği: "tasarımı değişsin"). Harfler sitenin kendi yazı tiplerinden
(Cormorant, EB Garamond; SIL OFL) yol olarak çıkarılır; çerçeve, zambak ve defne dalları burada çizilir.
Çıktı: design/logo/secenek-{1,2,3}.svg ve src/data/logo-secenekleri.json (önizleme sayfası okur).
Kullanım: python3 tools/logo_secenek.py"""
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
    # Basit zambak (fleur-de-lis): üç yaprak ve bağ; yuvarlak hatlarla çizilir
    p = lambda a, b: f"{cx + a * s:.1f} {cy + b * s:.1f}"
    return (f"M{p(0,-10)}C{p(3,-6)} {p(4,-2)} {p(1.4,2)}L{p(0,4)}L{p(-1.4,2)}C{p(-4,-2)} {p(-3,-6)} {p(0,-10)}Z"
            f"M{p(1.6,1.2)}C{p(4,-3.5)} {p(9,-3)} {p(8.6,1)}C{p(8.3,3.6)} {p(5.6,4.2)} {p(4.4,2.6)}C{p(5.8,2.4)} {p(6.4,0.8)} {p(5.4,0)}C{p(4.2,-1)} {p(2.6,0.6)} {p(1.6,2.6)}Z"
            f"M{p(-1.6,1.2)}C{p(-4,-3.5)} {p(-9,-3)} {p(-8.6,1)}C{p(-8.3,3.6)} {p(-5.6,4.2)} {p(-4.4,2.6)}C{p(-5.8,2.4)} {p(-6.4,0.8)} {p(-5.4,0)}C{p(-4.2,-1)} {p(-2.6,0.6)} {p(-1.6,2.6)}Z"
            f"M{p(-4.6,3.6)}H{p(4.6,3.6)}V{p(5.2,5)}H{p(-4.6,5)}Z"
            f"M{p(0,5)}C{p(-1.5,7)} {p(-1.8,9)} {p(0,11)}C{p(1.8,9)} {p(1.5,7)} {p(0,5)}Z")

def defne(cx, cy, yon, n=6, s=1.0):
    # Defne dalı: kavisli sap boyunca karşılıklı yapraklar (yon: -1 sol, 1 sağ)
    parcalar = []
    for i in range(n):
        t = i / (n - 1)
        a = math.radians(-12 - 58 * t)
        x = cx + yon * (math.cos(a) * 52 * t + 4) * s
        y = cy + (-math.sin(a) * 40 * t) * s - 6 * t * s
        for taraf in (-1, 1):
            ang = math.degrees(a) * -1 * yon + (40 * taraf) * yon - (90 if yon < 0 else 0) * 0
            parcalar.append(f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{7.2*s*(1-0.25*t):.1f}" ry="{2.6*s*(1-0.25*t):.1f}" transform="rotate({(-30 - 50*t + 38*taraf) * yon:.1f} {x:.1f} {y:.1f})"/>')
    # sap
    d = f"M{cx:.1f} {cy:.1f} Q{cx + yon*30*s:.1f} {cy-4*s:.1f} {cx + yon*52*s:.1f} {cy-44*s:.1f}"
    return "".join(parcalar), d

secenekler = []

# 1) Mühür: ince Cormorant C ve L iç içe, çift altın halka, üstte zambak
cor = font("cormorant-latin.woff2", 400)
s = 0.205
c = yol(cor, "C", 92, 205, s); l = yol(cor, "L", 128, 196, s * 0.86)
z = zambak(150, 36, 1.6)
svg1 = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300">{GRAD.format(id="g1")}
<g fill="none" stroke="url(#g1)"><circle cx="150" cy="150" r="128" stroke-width="2.4"/><circle cx="150" cy="150" r="119" stroke-width=".9"/></g>
<g fill="url(#g1)"><path d="{c}"/><path d="{l}"/><path d="{z}"/>
<circle cx="150" cy="268" r="3"/><circle cx="135" cy="266" r="1.6"/><circle cx="165" cy="266" r="1.6"/></g></svg>'''
secenekler.append({"id": 1, "ad": "Mühür", "svg": svg1})

# 2) İtalik monogram: EB Garamond italik büyük C, içinde L; altta ince altın çizgi ve nokta
ita = font("eb-garamond-latin-500-italic.woff2")
c2 = yol(ita, "C", 52, 228, 0.29); l2 = yol(ita, "L", 118, 214, 0.215)
svg2 = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300">{GRAD.format(id="g2")}
<g fill="url(#g2)"><path d="{c2}"/><path d="{l2}"/><rect x="70" y="252" width="160" height="1.6"/><circle cx="150" cy="252.8" r="4.2"/>
<rect x="88" y="260" width="124" height=".9" opacity=".7"/></g></svg>'''
secenekler.append({"id": 2, "ad": "İtalik Monogram", "svg": svg2})

# 3) Kemer arması: girişteki kemer gibi çerçeve, içinde Cormorant C ve L, üstte zambak, altta defne dalları
cor6 = font("cormorant-latin.woff2", 600)
c3 = yol(cor6, "C", 96, 196, 0.18); l3 = yol(cor6, "L", 130, 188, 0.15)
z3 = zambak(150, 34, 1.35)
yap_sol, sap_sol = defne(146, 262, -1, 6, 1.0); yap_sag, sap_sag = defne(154, 262, 1, 6, 1.0)
kemer = "M62 262V130C62 78 101 46 150 46C199 46 238 78 238 130V262"
kemer_ic = "M71 262V131C71 85 106 55 150 55C194 55 229 85 229 131V262"
svg3 = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300">{GRAD.format(id="g3")}
<g fill="none" stroke="url(#g3)" stroke-linecap="round"><path d="{kemer}" stroke-width="2.4"/><path d="{kemer_ic}" stroke-width=".9"/>
<path d="{sap_sol}" stroke-width="1.6"/><path d="{sap_sag}" stroke-width="1.6"/></g>
<g fill="url(#g3)"><path d="{c3}"/><path d="{l3}"/><path d="{z3}"/>{yap_sol}{yap_sag}</g></svg>'''
secenekler.append({"id": 3, "ad": "Kemer Arması", "svg": svg3})

for s_ in secenekler:
    (OUT / f"secenek-{s_['id']}.svg").write_text(s_["svg"])
print("tamam", [ (s_['id'], len(s_['svg'])) for s_ in secenekler])

# Önizleme sayfası (yalnızca seçim için; seçilen logo siteye işlendiğinde kaldırılır)
import re
mevcut = (KOK / "src/components/monogram.mjs").read_text()
MC = re.search(r'MONO_C = "([^"]+)"', mevcut).group(1); ML = re.search(r'MONO_L = "([^"]+)"', mevcut).group(1)
svg0 = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 285 280">{GRAD.format(id="g0")}<g fill="url(#g0)"><path d="{MC}"/><path d="{ML}"/></g></svg>'
def kart(no, ad, svg, not_=""):
    return f'''<section class="k"><p class="no">{no}</p>
  <div class="ust"><div class="logo">{svg}</div><p class="marka">CASE DE LUEVRA</p><p class="paris"><span></span>PARIS<span></span></p></div>
  <div class="buyuk">{svg}</div><h2>{ad}</h2>{f'<p class="not">{not_}</p>' if not_ else ''}</section>'''
sayfa = f'''<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>CASE DE LUEVRA · Logo seçenekleri</title><style>
@font-face{{font-family:"Cormorant Garamond";font-weight:500 600;src:url(../assets/fonts/cormorant-latin.woff2) format("woff2")}}
@font-face{{font-family:"EB Garamond";font-style:italic;font-weight:400;src:url(../assets/fonts/eb-garamond-latin-400-italic.woff2) format("woff2")}}
*{{box-sizing:border-box;margin:0}}body{{min-height:100vh;background:#1a0408 url(../assets/kumas/kadife-1200.jpg) center/cover fixed;color:#f1e1c3;font-family:"Cormorant Garamond",serif;padding:28px 18px 60px}}
body::before{{content:"";position:fixed;inset:0;background:rgba(20,3,7,.55);z-index:-1}}
h1{{text-align:center;font-weight:500;font-size:clamp(20px,3vw,30px);letter-spacing:.32em;color:#e6c38a}}
.alt{{text-align:center;margin:10px auto 30px;max-width:40em;font-family:"EB Garamond",serif;font-style:italic;font-size:18px;color:#ead9bd}}
.izgara{{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:22px;max-width:1240px;margin:0 auto}}
.k{{position:relative;padding:26px 18px 24px;border:1px solid rgba(224,187,132,.55);border-radius:18px;background:linear-gradient(180deg,rgba(58,10,19,.86),rgba(22,4,8,.9));box-shadow:inset 0 0 0 4px #1d0409,inset 0 0 0 5px rgba(224,187,132,.25),0 26px 50px -24px #000;text-align:center}}
.no{{position:absolute;top:12px;left:16px;font-size:30px;font-style:italic;color:#d9b57a}}
.ust{{padding:18px 0 22px;border-bottom:1px solid rgba(224,187,132,.25)}}
.logo svg{{width:86px;height:86px}}
.marka{{margin-top:8px;font-size:21px;letter-spacing:.3em;margin-right:-.3em;color:#e9d7b8;font-weight:500}}
.paris{{display:flex;align-items:center;justify-content:center;gap:10px;margin-top:8px;font-size:11px;letter-spacing:.32em;color:#d9b57a;font-weight:600}}
.paris span{{width:26px;height:1px;background:#a8834e}}
.buyuk svg{{width:min(220px,70%);height:auto;margin-top:22px;filter:drop-shadow(0 10px 18px rgba(0,0,0,.5))}}
h2{{margin-top:12px;font-weight:500;font-size:22px;letter-spacing:.18em;color:#f3e2c2}}.not{{margin-top:6px;font-family:"EB Garamond",serif;font-style:italic;color:#cdb593}}
</style></head><body><h1>LOGO SEÇENEKLERİ</h1>
<p class="alt">Her kartın üstünde logo sitenin üst kısmındaki boyutunda, altında büyük hâliyle.</p>
<div class="izgara">
{kart("0", "Mevcut", svg0, "Şu an sitede")}
{kart("1", secenekler[0]["ad"], svg1, "Çift halka içinde ince C ve L, üstte zambak")}
{kart("2", secenekler[1]["ad"], svg2, "İtalik C'nin içinde L, altta altın çizgi")}
{kart("3", secenekler[2]["ad"], svg3, "Girişteki kemer, zambak ve defne dalları")}
</div></body></html>'''
hedef = KOK / "src/static/logo-secenekleri"; hedef.mkdir(parents=True, exist_ok=True)
(hedef / "index.html").write_text(sayfa)
print("önizleme yazıldı")
