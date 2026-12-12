#!/usr/bin/env python3
"""Hero kış sahnesi: marka sahibinin verdiği pencere-kaide görseli (incoming/giris/pencere-kaide.png, 12 Aralık 2026).
Kaidenin ön yüzüne CASE DE LOUVRE yazısı, silindir perspektifine uygun (yay boyunca, kenarlara doğru daralan)
altın harfler olarak işlenir. Ürün fotoğrafı bu görselde yoktur; ürün ayrı katman olarak (showcase) kaidenin üstünde durur.
Kar yağışı görsele eklenmez; pencere camında ayrı bir animasyon katmanı (season-snow.js) olarak çalışır.
Çıktı: src/assets/img/art-kaide-kis-*.{avif,webp,jpg} (masaüstü) ve art-kaide-kis-mobil-* (telefon/tablet)
Gerekenler: Pillow, numpy, fonttools, brotli
Kullanım: python3 tools/prepare_hero_kis.py
"""
import io
import math
from pathlib import Path

import numpy as np
from fontTools.ttLib import TTFont
from PIL import Image, ImageChops, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "incoming" / "giris" / "pencere-kaide.png"
FONT = ROOT / "src" / "assets" / "fonts" / "eb-garamond-latin-500-normal.woff2"
OUT = ROOT / "src" / "assets" / "img"

# Kaide geometrisi (kaynak 1536×1024 px): üst elipsin merkezi ve yarı genişliği; yazının taban çizgisi elipsi.
CX, R = 780, 472          # silindir ekseni ve yarıçapı (yatay)
BASE_Y, BASE_B = 832, 40  # taban çizgisi: y = BASE_Y + BASE_B·cos θ
TEXT, SPAN, TRACK = "CASE DE LOUVRE", 0.74, 0.14  # yazının kapladığı açı (radyan, yarım) ve harf aralığı (em)
# Kırpımlar: masaüstü (görselin tamamı; hero'nun sağında durur) ve telefon/tablet. SHOWCASE_ANCHOR (hero.mjs) bu kutulara göredir.
CROPS = {"kaide-kis": ((0, 0, 1536, 1024), (1536, 1200, 800)), "kaide-kis-mobil": ((230, 120, 1330, 1024), (1100, 800, 560))}


def font(size):
    f = TTFont(str(FONT))
    f.flavor = None
    buf = io.BytesIO()
    f.save(buf)
    buf.seek(0)
    return ImageFont.truetype(buf, size)


def engrave(im):
    size = 70
    fnt = font(size)
    adv = [fnt.getlength(c) + (TRACK * size if i < len(TEXT) - 1 else 0) for i, c in enumerate(TEXT)]
    total = sum(adv)
    k = (2 * SPAN * R) / total  # yay uzunluğuna sığacak ölçek
    fnt = font(round(size * k))
    adv = [a * k for a in adv]
    total = sum(adv)
    gold = Image.new("RGBA", im.size)
    shadow = Image.new("L", im.size)
    s = -total / 2
    for c, a in zip(TEXT, adv):
        if c != " ":
            w = fnt.getlength(c)
            th = (s + w / 2) / R
            g = Image.new("L", (int(w) + 20, fnt.size + 20))
            from PIL import ImageDraw
            ImageDraw.Draw(g).text((10, 10), c, font=fnt, fill=255)
            bb = g.getbbox()
            g = g.crop(bb)
            sx = max(0.05, math.cos(th))
            g = g.resize((max(1, round(g.width * sx)), g.height), Image.LANCZOS)
            ang = math.degrees(math.atan2(-BASE_B * math.sin(th), R * math.cos(th)))
            g = g.rotate(-ang, resample=Image.BICUBIC, expand=True)
            x = CX + R * math.sin(th) - g.width / 2
            y = BASE_Y + BASE_B * math.cos(th) - g.height + 2
            # altın: üstte açık, altta koyu; kenarlara doğru (ışıktan uzaklaştıkça) hafif koyulaşır
            grad = np.linspace(0, 1, g.height)[:, None]
            top, mid, bot = np.array([246, 222, 170]), np.array([201, 158, 98]), np.array([128, 88, 44])
            col = np.where(grad < 0.5, top + (mid - top) * (grad / 0.5), mid + (bot - mid) * ((grad - 0.5) / 0.5))
            col = col * (0.78 + 0.22 * math.cos(th))
            rgb = np.repeat(col[:, None, :], g.width, axis=1)[:, :, 0, :] if col.ndim == 3 else np.broadcast_to(col[:, None, :], (g.height, g.width, 3))
            glyph = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).convert("RGBA")
            glyph.putalpha(g)
            gold.alpha_composite(glyph, (round(x), round(y)))
            shadow.paste(ImageChops.lighter(shadow.crop((round(x) + 2, round(y) + 3, round(x) + 2 + g.width, round(y) + 3 + g.height)), g), (round(x) + 2, round(y) + 3))
        s += a
    base = im.convert("RGBA")
    sh = shadow.filter(ImageFilter.GaussianBlur(2.2)).point(lambda v: int(v * 0.55))
    base.alpha_composite(Image.merge("RGBA", (Image.new("L", im.size, 40), Image.new("L", im.size, 24), Image.new("L", im.size, 12), sh)))
    # ince üst ışık (harf kenarı)
    hi = gold.getchannel("A").filter(ImageFilter.GaussianBlur(0.6))
    base.alpha_composite(gold)
    lift = Image.merge("RGBA", (Image.new("L", im.size, 255), Image.new("L", im.size, 244), Image.new("L", im.size, 214), ImageChops.subtract(hi, ImageChops.offset(hi, 0, 1)).point(lambda v: int(v * 0.45))))
    base.alpha_composite(lift)
    return base.convert("RGB")


def main():
    im = engrave(Image.open(SRC).convert("RGB"))
    for old in OUT.glob("art-kaide-kis-*"):
        old.unlink()
    for name, (box, widths) in CROPS.items():
        src = im.crop(box)
        for w in widths:
            out = src if w >= src.width else src.resize((w, round(src.height * w / src.width)), Image.LANCZOS)
            base = OUT / f"art-{name}-{out.width}"
            out.save(f"{base}.jpg", "JPEG", quality=86, optimize=True, progressive=True)
            out.save(f"{base}.webp", "WEBP", quality=84, method=6)
            out.save(f"{base}.avif", "AVIF", quality=62)
            print(base.name, out.size)


if __name__ == "__main__":
    main()
