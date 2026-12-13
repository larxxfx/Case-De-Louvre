#!/usr/bin/env python3
"""Hero vitrin ürünü: marka sahibinin verdiği referans görseldeki (incoming/koleksiyon/referans.png)
ekose kılıfın tamamı (yuvarlak üst kapak, yan pencere, alt taban) kaideden ayrı, saydam katman olarak kesilir.

Yapılan tek işlem: ürünün silueti dışında kalan pencere/kaide saydam yapılır, ürün tuvale ölçeklenir.
Ürünün deseni, rengi ve şekli değiştirilmez.
Çıktı: src/assets/products/teshir-ekose/aci/frame-001.webp (900×1300) ve sm/frame-001.webp (450×650).
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "incoming" / "koleksiyon" / "referans.png"
OUT = ROOT / "src" / "assets" / "products" / "teshir-ekose" / "aci"

L, R, TOP, CAP, BOT, RAD = 1110.0, 1201.5, 228.5, 8.0, 691.0, 6.0  # kaynak pikseli
H, CW, CH, BOTTOM = 1200, 900, 1300, 40
S = 8  # yumuşak kenar için süper örnekleme


def main():
    im = Image.open(SRC).convert("RGB")
    x0, y0, x1, y1 = int(L) - 3, int(TOP) - 3, int(R) + 4, int(BOT) + 4
    crop = im.crop((x0, y0, x1, y1))
    w, h = crop.size
    m = Image.new("L", (w * S, h * S), 0)
    d = ImageDraw.Draw(m)
    l, r, t, b = (L - x0) * S, (R - x0) * S, (TOP - y0) * S, (BOT - y0) * S
    d.ellipse((l, t, r, t + 2 * CAP * S), fill=255)            # yuvarlak üst kapak
    d.rounded_rectangle((l, t + CAP * S, r, b), radius=RAD * S, fill=255)
    m = m.resize((w, h), Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.35))
    rgba = crop.convert("RGBA")
    rgba.putalpha(m)
    sc = H / (BOT - TOP)
    rgba = rgba.resize((round(w * sc), round(h * sc)), Image.LANCZOS)
    rgba = rgba.filter(ImageFilter.UnsharpMask(radius=1.6, percent=60, threshold=2))
    can = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    can.alpha_composite(rgba, ((CW - rgba.width) // 2, CH - BOTTOM - round((BOT - y0) * sc)))
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "sm").mkdir(exist_ok=True)
    can.save(OUT / "frame-001.webp", quality=90, method=6)
    can.resize((CW // 2, CH // 2), Image.LANCZOS).save(OUT / "sm" / "frame-001.webp", quality=88, method=6)
    print("ok", can.getbbox())


if __name__ == "__main__":
    main()
