# İzlenen parçaları tek geometri dosyasında toplar ve sitenin okuduğu src/components/monogram-yollar.mjs'i yazar.
# Koordinatlar özgün görselin pikseli; viewBox'lar sınır kutusundan (librsvg ile raster) hesaplanır.
# Kullanım: topla.py <cl.json> <yazi.json> <zambak.json>
import json, os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ortak import KOK
sys.path.insert(0, os.path.join(KOK, "tools", "logo"))
import svg2png

cl, yz, zb = (json.load(open(p)) for p in sys.argv[1:4])


def kutu(ds, S=4):
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1254 1254" width="{1254*S}" height="{1254*S}">' + "".join(f'<path d="{d}"/>' for d in ds) + "</svg>"
    svg2png.render(svg.encode(), "/tmp/_logo2_kutu.png", 1254 * S, 1254 * S)
    a = np.asarray(Image.open("/tmp/_logo2_kutu.png"))[..., 3] > 8
    ys, xs = np.nonzero(a)
    return xs.min() / S, ys.min() / S, (xs.max() + 1) / S, (ys.max() + 1) / S


k_cl = kutu([cl["C"], cl["L"]])
k_hep = kutu([cl["C"], cl["L"], yz["AD"], zb["GOVDE"], zb["CIZGI_SOL"], zb["CIZGI_SAG"]])
PAD = 4
r = lambda v: round(v * 2) / 2
vb_cl = [r(k_cl[0] - PAD), r(k_cl[1] - PAD), r(k_cl[2] - k_cl[0] + 2 * PAD), r(k_cl[3] - k_cl[1] + 2 * PAD)]
# tam logo yatayda yazının ortasına (x 625) simetrik
cx = 625.0; yar = max(cx - k_hep[0], k_hep[2] - cx) + PAD + 2
vb_tam = [r(cx - yar), r(k_hep[1] - PAD), r(2 * yar), r(k_hep[3] - k_hep[1] + 2 * PAD)]
# alt satır (çizgi - zambak - çizgi) kendi kutusu: üst menüdeki ayrı render kesiti için
k_alt = kutu([zb["GOVDE"], zb["CIZGI_SOL"], zb["CIZGI_SAG"]])
yar_a = max(cx - k_alt[0], k_alt[2] - cx) + 3
vb_alt = [r(cx - yar_a), r(k_alt[1] - 3), r(2 * yar_a), r(k_alt[3] - k_alt[1] + 6)]
geo = {"kaynak": "logo-yeni/emir-secimi-2.png (1254 x 1254)", "CL_VIEWBOX": vb_cl, "TAM_VIEWBOX": vb_tam, "ALT_VIEWBOX": vb_alt,
       "C": cl["C"], "L": cl["L"], "AD": yz["AD"], "ZAMBAK": zb["GOVDE"], "BANT": zb["BANT"],
       "CIZGI_SOL": zb["CIZGI_SOL"], "CIZGI_SAG": zb["CIZGI_SAG"], "harfler": yz["harfler"]}
json.dump(geo, open(os.path.join(KOK, "tools", "logo2", "geometri.json"), "w"), indent=0)
print("CL", vb_cl, "tam", vb_tam, "alt", vb_alt, file=sys.stderr)

js = ['// Üretildi: tools/logo2/topla.py (elle düzenleme). Yeni logo "emir2" (logo-yeni/emir-secimi-2.png): koordinatlar özgün',
      '// görselin pikseli, viewBox\'lar özgündeki yerinden başlar. Düz tek renk; sitede yalnızca forced-colors yedeği ve kaide kakması için.',
      f'export const CL2_VIEWBOX = "{" ".join(f"{v:g}" for v in vb_cl)}";',
      f'export const TAM2_VIEWBOX = "{" ".join(f"{v:g}" for v in vb_tam)}";',
      f'export const ALT2_VIEWBOX = "{" ".join(f"{v:g}" for v in vb_alt)}";']
for k in ("C", "L", "AD", "ZAMBAK", "BANT", "CIZGI_SOL", "CIZGI_SAG"):
    js.append(f'export const CL2_{k} = "{geo[k]}";' if k in ("C", "L") else f'export const {k}2_YOLU = "{geo[k]}";')
open(os.path.join(KOK, "src", "components", "monogram-yollar.mjs"), "w").write("\n".join(js) + "\n")
