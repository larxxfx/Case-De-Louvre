"""Lookbook görseli ve sahne perdesi dokusu (22 Aralık 2026).

Lookbook: sitedeki mağaza koridoru fotoğrafı (magaza-koridor-1536) tek büyük kare olarak; telefonda ortadan 4:5 kesilmiş
ayrı dosya (koridor simetrik, kesim CSS'te yapılmaz).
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


kor = Image.open(IMG / "magaza-koridor-1536.jpg").convert("RGB")
for w in (700, 1100, 1536):
    kaydet(kor.resize((w, round(w * kor.height / kor.width)), Image.LANCZOS), f"lookbook-koridor-{w}")
ch = kor.height
cw = round(ch * 4 / 5)
x0 = (kor.width - cw) // 2
dik = kor.crop((x0, 0, x0 + cw, ch))
for w in (560, 819):
    kaydet(dik.resize((w, round(w * 5 / 4)), Image.LANCZOS), f"lookbook-koridor-dikey-{w}")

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
