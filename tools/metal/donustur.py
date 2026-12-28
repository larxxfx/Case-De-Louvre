# Blender çıktılarından sitenin kullandığı görselleri yazar (sistem python3 + Pillow; WebP ve AVIF Pillow'da hazır).
#   python3 -I tools/metal/donustur.py <son-isaret.png> <son-tam.png>
# Üç görsel: CL işareti, tam logo (CL + yazı + çizgi-zambak-çizgi) ve tam logonun alt satırı (çizgi-zambak-çizgi; üst menüde
# HTML yazının altında). Alt satır tam logo render'ından kesilir (tools/logo2/geometri.json ALT_VIEWBOX).
# Küçültme önceden çarpılmış alfayla (RGBa) yapılır: saydam kenarda koyu/renkli saçak kalmaz. Genişlikler 1x-3x yoğunluğu
# karşılar; PNG, AVIF/WebP desteklemeyen eski tarayıcılar için <img src> yedeğidir.
import json, os, sys
from PIL import Image
KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
IMG = os.path.join(KOK, "src", "assets", "img")
GEO = json.load(open(os.path.join(KOK, "tools", "logo2", "geometri.json")))
ISLER = [  # (kaynak sırası, ad, genişlikler, PNG genişliği)
    (0, "cl-isaret", [96, 160, 240, 320, 480], 240),
    (1, "logo-tam", [600, 1200, 1800], 1200),
    (2, "logo-alt", [300, 600, 900], 600),
]


def kucult(im, w):
    h = round(im.height * w / im.width)
    return im.convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA")


isaret, tam = (Image.open(p).convert("RGBA") for p in sys.argv[1:3])
tv, av = GEO["TAM_VIEWBOX"], GEO["ALT_VIEWBOX"]
s = tam.width / tv[2]
alt = tam.crop((round((av[0] - tv[0]) * s), round((av[1] - tv[1]) * s), round((av[0] + av[2] - tv[0]) * s), round((av[1] + av[3] - tv[1]) * s)))
kaynak = [isaret, tam, alt]
for i, ad, gen, png in ISLER:
    print(ad, "kaynak", kaynak[i].size)
    for w in gen:
        k = kucult(kaynak[i], w)
        k.save(os.path.join(IMG, f"{ad}-{w}.webp"), "WEBP", quality=90, alpha_quality=95, method=6)
        k.save(os.path.join(IMG, f"{ad}-{w}.avif"), "AVIF", quality=72, speed=4)
        if w == png:
            k.save(os.path.join(IMG, f"{ad}-{w}.png"), optimize=True)
        boy = {e: os.path.getsize(os.path.join(IMG, f"{ad}-{w}.{e}")) / 1024 for e in ("webp", "avif")}
        print(f"  {ad}-{w}  {k.size}  webp {boy['webp']:.1f} KB  avif {boy['avif']:.1f} KB")
    print(f"  {ad}-{png}.png", round(os.path.getsize(os.path.join(IMG, f"{ad}-{png}.png")) / 1024, 1), "KB")
