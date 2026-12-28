# tools/logo2 ortak işlevleri (28 Aralık 2026, "emir2" logosu: logo-yeni/emir-secimi-2.png).
# Bütün koordinatlar özgün görselin pikselidir (1254 x 1254). Altın, bordo kadifeden renk oranıyla ayrılır:
# kadifede yeşil kanal neredeyse sıfır (g/r ~ 0,02-0,1), altında g/r ~ 0,6-0,8. Yalnızca parlaklık yetmez:
# kadifenin kıvrım vurguları da g ~ 0,15'e çıkar.
import os, sys, json
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.environ.get("LOGO2_SRC", "/mnt/project-files/case-de-luevra/logo-yeni/emir-secimi-2.png")
sys.path.insert(0, os.path.join(KOK, "tools", "logo"))
sys.path.insert(0, os.path.join(KOK, "tools", "metal"))


def altin_alani():
    rgb = np.asarray(Image.open(SRC).convert("RGB")).astype(np.float32) / 255
    r, g = rgb[..., 0], rgb[..., 1]
    oran = ndi.gaussian_filter(g, .5) / (ndi.gaussian_filter(r, .5) + .02)
    # kenar pikseli altınla kadifenin karışımı: oran ve yeşil birlikte yumuşak eşikten geçer (0..1 kaplama)
    F = np.clip((oran - .22) / .3, 0, 1) * np.clip((ndi.gaussian_filter(g, .5) - .02) / .07, 0, 1)
    return F, rgb


def yol_modulu():
    # tools/logo/yol.py izle_meta.json'u okur; birim ölçek ve sıfır ofsetle yüklenir
    os.makedirs("/tmp/_logo2_meta", exist_ok=True)
    json.dump({"OX": 0, "OY": 0, "U": 1}, open("/tmp/_logo2_meta/izle_meta.json", "w"))
    cwd = os.getcwd(); os.chdir("/tmp/_logo2_meta")
    import yol
    os.chdir(cwd)
    return yol
