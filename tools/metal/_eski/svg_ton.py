# Küçük boy SVG için ton katmanları: harfin kendi render'ından (sahne.py yalniz=C / yalniz=L, %50, 2 px/birim)
# parlaklık kademelere ayrılır, her kademe konturlanıp Bezier'e oturtulur. SVG'de bu katmanlar bulanıklaştırılıp harfin
# içine kırpılır: düz renk lekesi ve sert kenar kalmaz, tonlar büyük render'la aynı yerde durur.
# Kullanım: svg_ton.py <tek-C.png> <tek-L.png> <cikti.json>
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
os.makedirs("/tmp/_metal_meta", exist_ok=True)
json.dump({"OX": 0, "OY": 0, "U": 1}, open("/tmp/_metal_meta/izle_meta.json", "w"))
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "logo"))
_c = os.getcwd(); os.chdir("/tmp/_metal_meta"); import yol; os.chdir(_c)   # noqa: E402

KADEME = {"koyu2": .10, "koyu": .30, "acik": .68, "acik2": .90}   # parlaklık yüzdelikleri (harf içinde)
out = {}
for harf, yolu in (("C", sys.argv[1]), ("L", sys.argv[2])):
    im = np.asarray(Image.open(yolu).convert("RGBA")).astype(np.float32) / 255
    a = im[..., 3]; m = a > .5
    U = im.shape[1] / 413                      # piksel / birim
    yol.U = U
    lum = im[..., :3] @ np.array([.2126, .7152, .0722], np.float32)
    w = ndi.gaussian_filter(m.astype(np.float32), 1.2 * U)
    lum = ndi.gaussian_filter(lum * m, 1.2 * U) / (w + 1e-6)
    q = {k: np.percentile(lum[m], v * 100) for k, v in KADEME.items()}
    renk = {}
    def ort(sel): return "#%02x%02x%02x" % tuple((im[..., :3][sel & m].mean(0) * 255).round().astype(int))
    renk["taban"] = ort((lum > q["koyu"]) & (lum < q["acik"]))
    for k in KADEME:
        sel = lum < q[k] if k.startswith("koyu") else lum > q[k]
        sel = sel & m
        renk[k] = ort(sel)
        # yol.yola görüntü ızgarasını özgün birime (x = OX + (i+.5)/U - .5) çevirir; render ızgarasında piksel merkezi
        # (i+.5)/U: OX = .5 verilir
        yol.OX = yol.OY = .5
        dongu = yol.yola(sel, err_px=.8, kose_esik=50, yumusat=1.0, ds=.6, cizgi_sigma=3.0)
        dongu = [d for d in dongu if len(d) > 1]
        out[f"{harf}_{k}"] = yol.d_str(dongu, 0, 0, 1)
    out[f"{harf}_renk"] = renk
    print(harf, renk, {k: len(out[f"{harf}_{k}"]) for k in KADEME}, file=sys.stderr)
json.dump(out, open(sys.argv[3], "w"))
