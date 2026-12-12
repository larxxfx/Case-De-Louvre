#!/usr/bin/env python3
"""Hero kış sahnesi: marka sahibinin verdiği pencere-kaide görseli (incoming/giris/pencere-kaide.png, 12 Aralık 2026).
Kaidenin ön yüzüne şampanya altını kakma süsler işlenir: ortada CL monogramı (sitenin logosundaki monogram),
iki yanında defne dalları, altta küçük fleur-de-lis, alt kenara yakın ince bronz-altın şerit.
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


def laurel_mask(w, h, k=4):
    """Defne dalı (sağa doğru açılan): kavisli sap ve sapa açılı, uçlara doğru küçülen sivri yapraklar. 4× çizip küçültür."""
    from PIL import ImageDraw
    W, H = w * k, h * k
    im = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(im)
    # sap: alt-içten (monogramın yanından) üst-dışa doğru hafif kavis
    P = lambda t: ((0.04 + 0.86 * t) * W, (0.94 - 0.78 * t + 0.18 * math.sin(math.pi * t) * (t - 0.2)) * H)
    pts = [P(t) for t in np.linspace(0, 1, 120)]
    d.line(pts, fill=255, width=int(2.4 * k))
    def leaf(cx, cy, ang, L, Wd):
        ca, sa = math.cos(ang), math.sin(ang)
        poly = []
        for i in range(41):
            u = i / 40
            x = (u - 0.5) * L
            y = Wd * 0.5 * math.sin(math.pi * u) ** 0.85
            poly.append((cx + x * ca - y * sa, cy + x * sa + y * ca))
        for i in range(40, -1, -1):
            u = i / 40
            x = (u - 0.5) * L
            y = -Wd * 0.5 * math.sin(math.pi * u) ** 0.85
            poly.append((cx + x * ca - y * sa, cy + x * sa + y * ca))
        d.polygon(poly, fill=255)
        # orta damar: ince oluk (kabartmada derinlik)
        d.line([(cx - 0.38 * L * ca, cy - 0.38 * L * sa), (cx + 0.40 * L * ca, cy + 0.40 * L * sa)], fill=70, width=max(1, int(0.8 * k)))
    n = 5
    for i in range(n):
        t = 0.12 + 0.8 * i / (n - 1)
        x0, y0 = P(t)
        x1, y1 = P(min(1, t + 0.01))
        tang = math.atan2(y1 - y0, x1 - x0)
        L = (44 - 16 * t) * k
        Wd = (15 - 5 * t) * k
        for sg in (-1, 1):
            a = tang + sg * 0.55
            cx, cy = x0 + math.cos(a) * L * 0.5, y0 + math.sin(a) * L * 0.5
            leaf(cx, cy, a, L, Wd)
    xe, ye = P(1.0)
    leaf(xe + 0.4 * 22 * k * math.cos(-0.9), ye + 0.4 * 22 * k * math.sin(-0.9), -0.9, 22 * k, 8 * k)
    im = im.resize((w, h), Image.LANCZOS)
    return np.array(im).astype(np.float32) / 255


def flat_layers():
    """Düz (açılmış) yüzey: x = yay uzunluğu (merkez 0), y = ön yüz üst kenarından aşağı piksel."""
    sw, sh = 1400, BOTTOM - TOP + 12
    ox = sw // 2
    gold = np.zeros((sh, sw), np.float32)
    mono = mask("monogram", 100)
    my = 26
    gold[my:my + mono.shape[0], ox - mono.shape[1] // 2: ox - mono.shape[1] // 2 + mono.shape[1]] = mono
    # monogramın iki yanında simetrik defne dalları (sap + sivri yapraklar, yaprak ortasında ince oluk)
    laurel = laurel_mask(230, 120)
    lw, lh = laurel.shape[1], laurel.shape[0]
    ly = my + 4
    gold[ly:ly + lh, ox + 58: ox + 58 + lw] = np.maximum(gold[ly:ly + lh, ox + 58: ox + 58 + lw], laurel)
    gold[ly:ly + lh, ox - 58 - lw: ox - 58] = np.maximum(gold[ly:ly + lh, ox - 58 - lw: ox - 58], laurel[:, ::-1])
    fl = mask("fleur", 24)
    fy = my + 100 - 1
    gold[fy:fy + fl.shape[0], ox - fl.shape[1] // 2: ox - fl.shape[1] // 2 + fl.shape[1]] = np.maximum(gold[fy:fy + fl.shape[0], ox - fl.shape[1] // 2: ox - fl.shape[1] // 2 + fl.shape[1]], fl)
    # alt kenara yakın ince bronz-altın metal şerit (kadife kıvrımlarının örtmediği yükseklikte)
    band = np.zeros_like(gold)
    band[BOTTOM - TOP - 26: BOTTOM - TOP - 19, :] = 1.0
    return cv2.GaussianBlur(gold, (0, 0), 0.6), cv2.GaussianBlur(band, (0, 0), 0.6), ox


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
    gold, band, ox = flat_layers()
    clip = pedestal(base)
    g, cos_th = wrap(gold, ox, base.shape[:2])
    b, _ = wrap(band, ox, base.shape[:2])
    g = g * clip  # şerit kaidenin geometrisiyle sınırlı (wrap), renk maskesiyle kırpılmaz
    out = metal(base, b, cos_th, (204, 156, 96), (118, 78, 38))   # bronz-altın şerit
    out = metal(out, g, cos_th, (246, 226, 182), (176, 132, 74))  # şampanya altını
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
