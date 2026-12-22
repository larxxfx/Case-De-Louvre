"""Lookbook görseli ve sahne perdesi dokusu (22 Aralık 2026).

Lookbook: iki ürünün stüdyo çekimi yan yana; telefonda sağ kare ayrı dosya.
Perde: sitenin kendi kadife fotoğrafı (src/assets/kumas/kadife-1774.jpg) çapraz açıyla döndürülür; kıvrımlar perdenin
üst dış köşesine doğru toplanır gibi akar. Sağ kanat CSS'te aynalanır, tek dosya yeter.
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

KOK = Path(__file__).resolve().parent.parent
IMG = KOK / "src/assets/img"


def kaydet(im, ad):
    im.save(IMG / f"{ad}.jpg", quality=84, optimize=True, progressive=True)
    im.save(IMG / f"{ad}.webp", quality=80, method=6)
    im.save(IMG / f"{ad}.avif", quality=58)


# Lookbook (sahibin isteği: "ürün olsun"): iki ürünün kendi stüdyo çekimi yan yana (siyah deri çanta ve kırmızı deri kılıf).
# Telefonda yalnızca sağ kare ayrı dosyadır; kesim CSS'te yapılmaz.
def yarim(yol, w=816, h=600):
    im = Image.open(KOK / yol).convert("RGB")
    im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    t = (im.height - h) // 2
    return im.crop((0, t, w, t + h))


sol = yarim("src/assets/products/iluma-canta-d-19/photos/01-1402.jpg")
sag = yarim("src/assets/products/iluma-i-one-deri-kilif-c-60/photos/01-1402.jpg")
ikili = Image.new("RGB", (1633, 600), (30, 5, 10))
ikili.paste(sol, (0, 0))
ikili.paste(sag, (817, 0))
for w in (664, 1100, 1633):
    kaydet(ikili.resize((w, round(w * 600 / 1633)), Image.LANCZOS), f"lookbook-urun-{w}")
for w in (560, 815):
    kaydet(sag.resize((w, round(w * 600 / 816)), Image.LANCZOS), f"lookbook-urun-sag-{w}")

kad = Image.open(KOK / "src/assets/kumas/kadife-1774.jpg").convert("RGB")
ACI = -58
r = kad.rotate(ACI, resample=Image.BICUBIC, expand=True)
maske = np.array(Image.new("L", kad.size, 255).rotate(ACI, expand=True)) > 250
H, W = maske.shape
bulunan = None
for h in range(1400, 300, -10):
    w = int(h * 0.8)
    for cy in range(h // 2, H - h // 2, 10):
        for cx in range(w // 2, W - w // 2, 10):
            x, y = cx - w // 2, cy - h // 2
            if maske[y, x] and maske[y, x + w - 1] and maske[y + h - 1, x] and maske[y + h - 1, x + w - 1]:
                bulunan = (x, y, w, h)
                break
        if bulunan:
            break
    if bulunan:
        break
x, y, w, h = bulunan
p = r.crop((x, y, x + w, y + h)).resize((960, 1200), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=1.2, percent=60, threshold=2))
p.save(IMG / "perde-kadife.jpg", quality=82, optimize=True, progressive=True)
p.save(IMG / "perde-kadife.webp", quality=78, method=6)
print("kesim", bulunan)
