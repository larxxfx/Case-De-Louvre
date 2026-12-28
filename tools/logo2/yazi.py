# "CASE DE LUEVRA" yazısını yola çevirir: Cormorant Garamond 700 (depodaki woff2, SIL OFL), her harf görseldeki kendi
# mürekkep kutusuna oturtulur. Harf aralığı ve kerning böylece birebir görselden gelir. Görseldeki harfler
# Cormorant'tan ~%6 geniş ve biraz dolgun: yükseklik büyük harf boyuna (55,5 px) eşitlenir, genişlik harfin
# kendi kutusuna göre en çok %10 açılır; dolgunluk render'da kalınlaştırmayla (katman.py) verilir.
# Kullanım: yazi.py <yazi.json>
import json, os, re, sys
import numpy as np
from scipy import ndimage as ndi
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ortak import altin_alani, KOK
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

METIN = "CASE DE LUEVRA"
F, _ = altin_alani()
Y0, Y1, X0, X1 = 720, 792, 150, 1100
lab, n = ndi.label(F[Y0:Y1, X0:X1] > .5)
kutular = sorted((s[1].start + X0, s[1].stop + X0, s[0].start + Y0, s[0].stop + Y0)
                 for k, s in enumerate(ndi.find_objects(lab)) if (lab[s] == k + 1).sum() >= 200)
harfler = METIN.replace(" ", "")
assert len(kutular) == len(harfler), (len(kutular), kutular)

f = instantiateVariableFont(TTFont(os.path.join(KOK, "src/assets/fonts/cormorant-garamond-latin-normal.woff2")), {"wght": 700})
gs = f.getGlyphSet(); cm = f.getBestCmap()
TABAN = 784.3; CAP = 55.6     # görselde yazının taban çizgisi ve büyük harf yüksekliği (C, S, U gibi taşan harfler hariç ölçüldü)
capf = f["OS/2"].sCapHeight
d = ""; yer = []
for (x0, x1, y0, y1), ch in zip(kutular, harfler):
    g = gs[cm[ord(ch)]]; bp = BoundsPen(gs); g.draw(bp); bx0, by0, bx1, by1 = bp.bounds
    s = CAP / capf
    sx = float(np.clip((x1 - x0) / ((bx1 - bx0) * s), 1.0, 1.10)) * s
    cx = (x0 + x1) / 2 - .5                      # piksel kutusunun ortası (piksel merkezleri)
    tx = cx - (bx0 + bx1) / 2 * sx
    pen = SVGPathPen(gs); g.draw(TransformPen(pen, (sx, 0, 0, -s, tx, TABAN)))
    d += pen.getCommands(); yer.append([ch, round(cx, 1), round(sx / s, 3)])
d = re.sub(r"-?\d+\.\d+", lambda m: f"{float(m.group()):.2f}".rstrip("0").rstrip("."), d)
json.dump({"AD": d, "harfler": yer, "kutu": [min(k[0] for k in kutular), TABAN - CAP, max(k[1] for k in kutular), TABAN]},
          open(sys.argv[1], "w"))
print(yer, file=sys.stderr)
