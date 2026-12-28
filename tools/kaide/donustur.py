"""Blender çıktısından sayfanın kullandığı üç kaide dosyasını üretir (sistem python3 + Pillow).

    python3 tools/kaide/donustur.py /tmp/kaide/son.png

Yazar: src/assets/img/sr-kaide-1400.webp, sr-kaide-800.webp, sr-kaide-800.png (aynı adlar, sayfa değişmez).
Gölge yakalayıcının gölgesi kadrajın altına ve yanlarına dek uzanır; kenarda kesik çizgi kalmasın diye
yalnızca gölge pikselleri (koyu, yarı saydam) kenara yaklaştıkça yumuşakça silinir. Kaidenin kendisine dokunulmaz.
"""
import os
import sys

import numpy as np
from PIL import Image

KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
IMG = os.path.join(KOK, "src/assets/img")


def yumusak(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def kenar_sonumu(im):
    a = np.asarray(im, dtype=np.float32) / 255
    h, w = a.shape[:2]
    lum = a[..., :3] @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    # gölge payı: koyu ve yarı saydam piksel; kaidenin kenar yumuşatma pikselleri açık renkli olduğu için etkilenmez
    golge = np.clip((0.16 - lum) / 0.1, 0, 1) * (a[..., 3] < 0.985)
    y = np.arange(h, dtype=np.float32)[:, None] / h
    x = np.arange(w, dtype=np.float32)[None, :] / w
    alt = yumusak((0.995 - y) / 0.075)
    yan = yumusak(np.minimum(x, 1 - x) / 0.012)
    carpan = 1 - golge * (1 - alt * yan)
    a[..., 3] *= carpan
    return Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8), "RGBA")


def main(kaynak):
    im = Image.open(kaynak).convert("RGBA")
    if im.size != (1400, 564):
        im = im.resize((1400, 564), Image.LANCZOS)
    im = kenar_sonumu(im)
    im.save(os.path.join(IMG, "sr-kaide-1400.webp"), "WEBP", quality=88, method=6, alpha_quality=90)
    kucuk = im.resize((800, 322), Image.LANCZOS)
    kucuk.save(os.path.join(IMG, "sr-kaide-800.webp"), "WEBP", quality=88, method=6, alpha_quality=90)
    # PNG yedeği (webp desteklemeyen tarayıcı): 256 renkli paletle küçültülür, saydamlık korunur
    kucuk.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG).save(
        os.path.join(IMG, "sr-kaide-800.png"), optimize=True)
    for ad in ("sr-kaide-1400.webp", "sr-kaide-800.webp", "sr-kaide-800.png"):
        print(ad, os.path.getsize(os.path.join(IMG, ad)) // 1024, "KB")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "/tmp/kaide/son.png")
