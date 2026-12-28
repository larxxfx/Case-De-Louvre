# Blender çıktılarından sitenin kullandığı görselleri yazar (sistem python3 + Pillow; WebP ve AVIF Pillow'da hazır).
#   python3 -I tools/metal/donustur.py <son-isaret.png> <son-tam.png>
# Küçültme önceden çarpılmış alfayla (RGBa) yapılır: saydam kenarda koyu/renkli saçak kalmaz.
import os, sys
from PIL import Image
KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
IMG = os.path.join(KOK, "src", "assets", "img")
ISLER = [  # (kaynak sırası, ad, genişlikler, PNG genişliği)
    (0, "cl-isaret", [160, 240, 320, 480], 480),
    (1, "logo-tam", [600, 1200, 1800], 1200),
]


def kucult(im, w):
    h = round(im.height * w / im.width)
    return im.convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA")


kaynak = [Image.open(p).convert("RGBA") for p in sys.argv[1:3]]
for i, ad, gen, png in ISLER:
    for w in gen:
        k = kucult(kaynak[i], w)
        k.save(os.path.join(IMG, f"{ad}-{w}.webp"), "WEBP", quality=90, alpha_quality=95, method=6)
        k.save(os.path.join(IMG, f"{ad}-{w}.avif"), "AVIF", quality=72, speed=4)
        if w == png:
            k.save(os.path.join(IMG, f"{ad}-{w}.png"), optimize=True)
        boy = {e: os.path.getsize(os.path.join(IMG, f"{ad}-{w}.{e}")) / 1024 for e in ("webp", "avif")}
        print(f"{ad}-{w}  {k.size}  webp {boy['webp']:.1f} KB  avif {boy['avif']:.1f} KB")
    print(f"{ad}-{png}.png", round(os.path.getsize(os.path.join(IMG, f"{ad}-{png}.png")) / 1024, 1), "KB")
