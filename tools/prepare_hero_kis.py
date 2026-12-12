#!/usr/bin/env python3
"""Hero kış sahnesi: marka sahibinin verdiği pencere-kaide görseli (incoming/giris/pencere-kaide.png, 12 Aralık 2026).
Kaidenin ön yüzüne şampanya altını kakma süsler işlenir: ortada CL monogramı (sitenin logosundaki monogram),
iki yanında mermere gömülü ince çizgiler, altta küçük fleur-de-lis.
Süsler önce düz bir yüzeye çizilir, sonra silindir perspektifine sarılır (kenarlara doğru daralır, kavise uyar);
metal görünümü kabartma (yükseklik haritası + ışık) ve mermere gömülü ince gölgeyle verilir.
Ürün fotoğrafı bu görselde yoktur; ürün ayrı katman olarak (showcase) kaidenin üstünde durur.
Çıktı: src/assets/img/art-kaide-kis-*.{avif,webp,jpg} (masaüstü) ve art-kaide-kis-mobil-* (telefon/tablet)
Gerekenler: Pillow, numpy, opencv-python-headless; maskeler için Node + Playwright (tools/render_ornaments.mjs)
Kullanım: python3 tools/prepare_hero_kis.py
"""
import math
import subprocess
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "incoming" / "giris" / "pencere-kaide.png"
SUS = ROOT / "incoming" / "giris" / "sus"
OUT = ROOT / "src" / "assets" / "img"

# Kaide geometrisi (kaynak 1536×1024 px): silindir ekseni, yarıçapı ve ön yüz eğrisinin dikey yarı ekseni.
CX, R, B = 780, 472, 38
TOP = 758      # ön yüzün üst kenarı (ortada)
BOTTOM = 933   # ön yüzün alt kenarı (ortada)
# Kırpımlar: masaüstü (görselin tamamı; hero'nun sağında durur) ve telefon/tablet. SHOWCASE_ANCHOR (hero.mjs) bu kutulara göredir.
CROPS = {"kaide-kis": ((0, 0, 1536, 1024), (1536, 1200, 800)), "kaide-kis-mobil": ((230, 120, 1330, 1024), (1100, 800, 560))}


def mask(name, height):
    m = np.array(Image.open(SUS / f"{name}.png").getchannel("A"))
    y, x = np.nonzero(m > 8)
    m = m[y.min():y.max() + 1, x.min():x.max() + 1]
    w = round(m.shape[1] * height / m.shape[0])
    return cv2.resize(m, (w, height), interpolation=cv2.INTER_AREA).astype(np.float32) / 255


def flat_layers():
    """Düz (açılmış) yüzey: x = yay uzunluğu (merkez 0), y = ön yüz üst kenarından aşağı piksel."""
    sw, sh = 1400, BOTTOM - TOP + 12
    ox = sw // 2
    gold = np.zeros((sh, sw), np.float32)
    band = np.zeros((sh, sw), np.float32)
    mono = mask("monogram", 100)
    my = 26
    gold[my:my + mono.shape[0], ox - mono.shape[1] // 2: ox - mono.shape[1] // 2 + mono.shape[1]] = mono
    # monogramın iki yanında ince, uçlara doğru incelen çizgiler
    ly = my + 55
    for sgn in (-1, 1):
        for t in np.linspace(0, 1, 600):
            x = ox + sgn * (70 + t * 250)
            th = 1.6 * (1 - t ** 3) + 0.3
            cv2.line(gold, (int(round(x)), ly), (int(round(x)), ly), 1.0, thickness=max(1, int(round(th))))
    fl = mask("fleur", 26)
    fy = my + 100 + 10
    gold[fy:fy + fl.shape[0], ox - fl.shape[1] // 2: ox - fl.shape[1] // 2 + fl.shape[1]] = np.maximum(gold[fy:fy + fl.shape[0], ox - fl.shape[1] // 2: ox - fl.shape[1] // 2 + fl.shape[1]], fl)
    # alt kenarda ince metal şerit (yüzün tamamı boyunca)
    band[BOTTOM - TOP - 14: BOTTOM - TOP - 7, :] = 1.0
    return cv2.GaussianBlur(gold, (0, 0), 0.6), cv2.GaussianBlur(band, (0, 0), 0.5), ox


def wrap(flat, ox, shape):
    """Düz katmanı silindir ön yüzüne sarar: x → CX + R·sin(s/R), y → TOP + y + B·(cos θ − 1)."""
    h, w = shape
    xs = np.arange(w, dtype=np.float32)
    u = np.clip((xs - CX) / R, -0.999, 0.999)
    th = np.arcsin(u)
    src_x = ox + R * th
    ys = np.arange(h, dtype=np.float32)[:, None]
    map_y = ys - TOP - B * (np.cos(th)[None, :] - 1)
    map_x = np.broadcast_to(src_x[None, :], (h, w)).astype(np.float32)
    out = cv2.remap(flat, map_x, map_y.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    vis = (np.abs(xs - CX) < R * 0.985).astype(np.float32)[None, :]
    return out * vis, np.cos(th)[None, :]


def metal(base, a, cos_th, top, bot):
    """Kabartmalı metal: yükseklik haritasından ışık (sol üstten), üstte açık şampanya, altta koyu altın."""
    hgt = cv2.GaussianBlur(a, (0, 0), 1.1)
    gy, gx = np.gradient(hgt)
    shade = np.clip(-(gx * -0.6 + gy * -0.8) * 6.0, -1, 1)
    rows = np.zeros_like(a)
    ys, xs = np.nonzero(a > 0.02)
    if len(ys):
        y0, y1 = ys.min(), ys.max()
        rows = np.clip((np.arange(a.shape[0])[:, None] - y0) / max(1, y1 - y0), 0, 1) * np.ones_like(a)
    top, bot = np.array(top, np.float32), np.array(bot, np.float32)
    col = top[None, None, :] * (1 - rows[..., None]) + bot[None, None, :] * rows[..., None]
    light = (0.80 + 0.20 * cos_th)[..., None]
    col = col * light * (0.92 + 0.38 * shade[..., None])
    spec = np.clip(shade, 0, 1) ** 2 * 70
    col = np.clip(col + spec[..., None], 0, 255)
    # mermere gömülü: altta/sağda ince koyu gölge, üstte/solda ince açık kenar
    sh = np.clip(cv2.GaussianBlur(np.roll(np.roll(a, 2, 0), 1, 1), (0, 0), 1.4) - a, 0, 1) * 0.42
    lip = np.clip(cv2.GaussianBlur(np.roll(np.roll(a, -1, 0), -1, 1), (0, 0), 0.8) - a, 0, 1) * 0.22
    out = base * (1 - sh[..., None]) + 255 * lip[..., None] * (1 - sh[..., None])
    return out * (1 - a[..., None]) + col * a[..., None]


def pedestal(base):
    """Kaidenin sınırı (mermer rengi, dışbükey zarf, biraz içeri): süsler bunun dışına taşmaz."""
    b, g, r = base[..., 2], base[..., 1], base[..., 0]
    m = (((g / (r + 1)) > 0.55) & (g > 80)).astype(np.uint8) * 255
    m[:TOP - 80] = 0
    m[BOTTOM + 20:] = 0
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    m = (lab == 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))).astype(np.uint8) * 255
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    m = np.zeros_like(m)
    cv2.drawContours(m, [cv2.convexHull(max(cs, key=cv2.contourArea))], -1, 255, cv2.FILLED)
    m = cv2.erode(m, np.ones((9, 9), np.uint8))
    return cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 1.5)


def inlay(im):
    base = np.array(im).astype(np.float32)
    gold, _, ox = flat_layers()
    clip = pedestal(base)
    g, cos_th = wrap(gold, ox, base.shape[:2])
    g = g * clip
    # Alt kenar şeridi kullanılmıyor: kaidenin sol alt kenarı kadife kıvrımlarının arkasında kaldığından şerit yalnızca sağda görünüp asimetrik duruyordu.
    out = metal(base, g, cos_th, (246, 226, 182), (176, 132, 74))  # şampanya altını
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))


def main():
    subprocess.run(["node", str(ROOT / "tools" / "render_ornaments.mjs"), str(SUS)], check=True)
    im = inlay(Image.open(SRC).convert("RGB"))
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
