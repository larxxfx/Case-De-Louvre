# Uygulama simgeleri ve PNG favicon: kadife zeminli eski simgeden eski CL renkle silinir (kadife kırmızı, altında yeşil
# kanal kırmızının çok altında; altında ~%60'ı), zemin çevresinden doldurulur, yeni CL render'ı (tools/metal) ortaya konur.
#   python3 -I tools/metal/simge.py <son-isaret.png>
# Eskiler src/assets/img/_eski/*-eski-logo.png; betik her zaman yedekten başlar.
import os, shutil, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dolgu import altin_maske, doldur, koy

KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
IMG = os.path.join(KOK, "src", "assets", "img"); ESKI = os.path.join(IMG, "_eski"); ASSETS = os.path.join(KOK, "src", "assets")
ISARET = Image.open(sys.argv[1]).convert("RGBA")
os.makedirs(ESKI, exist_ok=True)
for yol in (os.path.join(ASSETS, "apple-touch-icon.png"), os.path.join(IMG, "uygulama-simge-192.png"), os.path.join(IMG, "uygulama-simge-512.png")):
    ad = os.path.basename(yol); yedek = os.path.join(ESKI, ad.replace(".png", "-eski-logo.png"))
    if not os.path.exists(yedek): shutil.copy(yol, yedek)
    a = np.asarray(Image.open(yedek).convert("RGB")).astype(float) / 255
    n = a.shape[0]
    a = doldur(a, altin_maske(a, (0, 0, n, n), genis=max(2, round(n / 90))))
    # işaret simgenin ~%58'i yüksekliğinde, ortada (maskeli simge kırpmasında güvenli alanın içinde)
    h = .58 * n; w = h * ISARET.width / ISARET.height
    a = koy(a, ISARET, merkez=(n / 2, n / 2), genislik=w, golge=.45)
    Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(yol, optimize=True)
    print(ad, n, round(os.path.getsize(yol) / 1024, 1), "KB")
# sekme simgesi (Safari SVG favicon kullanmaz): 192'lik simgeden
Image.open(os.path.join(IMG, "uygulama-simge-192.png")).convert("RGB").resize((32, 32), Image.LANCZOS).save(os.path.join(ASSETS, "favicon-32.png"), optimize=True)
print("favicon-32.png", round(os.path.getsize(os.path.join(ASSETS, "favicon-32.png")) / 1024, 1), "KB")
