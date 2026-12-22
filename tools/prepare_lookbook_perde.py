"""Lookbook görseli ve sahne perdesi dokusu (22 Aralık 2026).

Lookbook dergisi: üç ürünün stüdyo çekiminden 3:4 sayfa görselleri.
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


# Lookbook dergisi (sahibin isteği: "ürün olsun", sayfaları çevrilen katalog): her sayfa bir ürünün kendi stüdyo
# çekiminden 3:4 kesim; kesim burada yapılır, CSS'te kırpılmaz.
def sayfa(yol, fx):
    im = Image.open(KOK / yol).convert("RGB")
    W, H = im.size
    th, tw = H, round(H * 3 / 4)
    if tw > W:
        tw, th = W, round(W * 4 / 3)
    x, y = round((W - tw) * fx), (H - th) // 2
    return im.crop((x, y, x + tw, y + th))


SAYFALAR = [
    ("src/assets/products/iluma-canta-d-19/photos/01-1402.jpg", 0.42),
    ("src/assets/products/iluma-i-one-deri-kilif-c-60/photos/01-1402.jpg", 0.55),
    ("src/assets/products/iluma-i-one-kilif-c-20/photos/01-1122.jpg", 0.5),
]
for n, (yol, fx) in enumerate(SAYFALAR, 1):
    im = sayfa(yol, fx)
    for w in (420, 840):
        kaydet(im.resize((w, round(w * 4 / 3)), Image.LANCZOS), f"lookbook-sayfa-{n}-{w}")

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
