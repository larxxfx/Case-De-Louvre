#!/usr/bin/env python3
"""Giriş ekranının (/) yerel önizlemesi: tarayıcı yokken sayfanın görünümünü PIL ile kurar. entrance.css'in geometrisini
(--s, --fy, --alt, logo/slogan/düğme ölçüleri, ışık ve toz katmanları, kar, kenar karartması) aynen uygular.
Bu bir yaklaşıktır: yazı yerleşimi tarayıcıdan bir iki piksel sapabilir; gerçek tarayıcı görüntüsünün yerini tutmaz.

Kullanım: python3 tools/giris/onizle.py <genişlik> <yükseklik> <çıktı.png> [--once] [--dpr 2] [--toz kare.png]
  --once: 28 Aralık öncesi (özgün görsel, yazılar görselde) görünümü
"""
import subprocess, sys, tempfile
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
IMG = ROOT / "src" / "assets" / "img"
FONTS = ROOT / "src" / "assets" / "fonts"

# entrance.css ile aynı sayılar
GEO = {"dikey": dict(W=1024, H=1536, fy=.81, alt=.965, ust=1010, logo=460, yazi=34, dg=330, dy=62),
       "yatay": dict(W=1505, H=1045, fy=.64, alt=.905, ust=516, logo=390, yazi=27, dg=276, dy=60)}
ISIK = {"yatay": {"kapi": (30.233, 27.751, 39.535, 36.555, .45), "fener-sol": (11.96, 25.837, 17.276, 35.407, .55),
                  "fener-sag": (70.764, 25.837, 17.276, 35.407, .55), "tas": (0, 88.517, 100, 11.483, .45)},
        "dikey": {"kapi": (20.996, 31.25, 58.105, 36.198, .45), "fener-sol": (0, 32.552, 24.414, 23.438, .55),
                  "fener-sag": (75.586, 32.552, 24.414, 23.438, .55), "tas": (0, 74.089, 100, 25.911, .45)}}
TOZ = {"yatay": (28.04, 31.58, 43.85, 63.16), "dikey": (20.7, 36.46, 58.6, 39.06)}


def font(ad, px, w):
    f = ImageFont.truetype(str(FONTS / ad), max(1, round(px)))
    try: f.set_variation_by_axes([w])
    except Exception: pass
    return f


def screen(a, b, o=1.0):
    return 255 - (255 - a) * (255 - b * o) / 255


def logo_png(w):
    sys.path.insert(0, str(ROOT / "tools" / "logo"))
    import svg2png
    svg = subprocess.run(["node", "-e", "import('" + str(ROOT / "src/components/monogram.mjs") + "').then(m=>process.stdout.write(m.logoTam()))"],
                         capture_output=True, text=True, check=True).stdout.encode()
    h = round(w * 680 / 935)
    with tempfile.NamedTemporaryFile(suffix=".png") as t:
        svg2png.render(svg, t.name, w, h); return Image.open(t.name).convert("RGBA")


def harfli(d, x, y, metin, f, ls, renk):
    for c in metin:
        d.text((x, y), c, font=f, fill=renk); x += f.getlength(c) + ls


def main():
    a = sys.argv[1:]
    VW, VH, out = int(a[0]), int(a[1]), a[2]
    once = "--once" in a
    dpr = float(a[a.index("--dpr") + 1]) if "--dpr" in a else 2.0
    toz_kare = a[a.index("--toz") + 1] if "--toz" in a else None
    yon = "yatay" if VW / VH >= 0.8 else "dikey"
    G = GEO[yon]
    s = max(VW / G["W"], VH / G["H"])
    left = (VW - s * G["W"]) / 2
    top = min((VH - s * G["H"]) * G["fy"], VH - s * G["H"] * G["alt"])
    if once:
        kaynak = Image.open(ROOT / "design" / "reference" / ("referans-14-giris-son-yatay.png" if yon == "yatay" else "referans-13-giris-son-dikey.png")).convert("RGB")
    else:
        kaynak = Image.open(ROOT / "design" / "giris" / f"temiz-{yon}.png").convert("RGB")
    sahne = np.asarray(kaynak).astype(float)
    if not once:
        for ad, (l, t, w, h, o) in ISIK[yon].items():
            k = np.asarray(Image.open(IMG / f"giris-isik-{yon}-{ad}.webp").convert("RGB")).astype(float)
            x0, y0 = round(l / 100 * G["W"]), round(t / 100 * G["H"])
            bolge = sahne[y0:y0 + k.shape[0], x0:x0 + k.shape[1]]
            bolge[:] = bolge * (1 - o) + k[:bolge.shape[0], :bolge.shape[1]] * o
        if toz_kare:
            l, t, w, h = TOZ[yon]
            x0, y0, x1, y1 = [round(v) for v in (l / 100 * G["W"], t / 100 * G["H"], (l + w) / 100 * G["W"], (t + h) / 100 * G["H"])]
            tz = np.asarray(Image.open(toz_kare).convert("RGB").resize((x1 - x0, y1 - y0), Image.BILINEAR)).astype(float)
            sahne[y0:y1, x0:x1] = screen(sahne[y0:y1, x0:x1], tz, 0.9)
    sc = Image.fromarray(np.clip(sahne, 0, 255).astype(np.uint8))
    P = lambda v: v * dpr
    can = Image.new("RGB", (round(VW * dpr), round(VH * dpr)), (26, 5, 7))
    sw, sh = round(P(s * G["W"])), round(P(s * G["H"]))
    can.paste(sc.resize((sw, sh), Image.LANCZOS), (round(P(left)), round(P(top))))
    if not once:
        # logo + gölge (CSS drop-shadow yaklaşığı)
        lw = round(P(s * G["logo"])); lg = logo_png(lw)
        lx, ly = round(P(left + (s * G["W"] - s * G["logo"]) / 2)), round(P(top + s * G["ust"]))
        al = lg.split()[3]
        golge = Image.new("RGBA", lg.size, (12, 2, 3, 0)); golge.putalpha(al.filter(ImageFilter.GaussianBlur(P(s * 2))).point(lambda v: v * .78))
        isik = Image.new("RGBA", lg.size, (255, 214, 152, 0)); isik.putalpha(al.filter(ImageFilter.GaussianBlur(max(.5, P(s * .6)))).point(lambda v: v * .34))
        can = can.convert("RGBA")
        can.alpha_composite(golge, (lx, ly + round(P(s * 3)))); can.alpha_composite(isik, (lx, ly)); can.alpha_composite(lg, (lx, ly))
        # slogan
        fs = max(15, s * G["yazi"]); f = font("cormorant-garamond-latin-italic.woff2", P(fs), 500)
        y = top + s * G["ust"] + s * G["logo"] * 680 / 935 + s * 6
        kat = Image.new("RGBA", can.size, (0, 0, 0, 0)); d = ImageDraw.Draw(kat)
        metin = "Lüks Aksesuarların Yeni Adresi"; ls = .015 * P(fs)
        tw = sum(f.getlength(c) + ls for c in metin) - ls
        cx = P(VW / 2)
        ust_y = P(y) + (P(fs * 1.2) - P(fs)) / 2
        g = Image.new("RGBA", can.size, (0, 0, 0, 0)); harfli(ImageDraw.Draw(g), cx - tw / 2, ust_y + P(1), metin, f, ls, (12, 2, 3, 215))
        can.alpha_composite(g.filter(ImageFilter.GaussianBlur(P(1.2))))
        harfli(d, cx - tw / 2, ust_y, metin, f, ls, (238, 220, 184, 255)); can.alpha_composite(kat)
        # düğme
        by = y + fs * 1.2 + s * 18
        bw, bh = max(176, s * G["dg"]), max(44, s * G["dy"])
        bx = VW / 2 - bw / 2
        g = Image.new("RGBA", can.size, (0, 0, 0, 0)); gd = ImageDraw.Draw(g)
        gd.rounded_rectangle([P(bx), P(by + s * 6), P(bx + bw), P(by + bh + s * 6)], radius=P(bh / 2), fill=(10, 2, 3, 128))
        can.alpha_composite(g.filter(ImageFilter.GaussianBlur(P(s * 8))))
        kat = Image.new("RGBA", can.size, (0, 0, 0, 0)); d = ImageDraw.Draw(kat)
        d.rounded_rectangle([P(bx), P(by), P(bx + bw), P(by + bh)], radius=P(bh / 2), fill=(24, 5, 7, 117), outline=(214, 177, 112, 224), width=max(1, round(P(1))))
        bf = max(12, s * 17); f = font("jost-latin-ext-var.woff2", P(bf), 500); f2 = font("jost-latin-var.woff2", P(bf), 500)
        metin = "MAĞAZAYA GİR"; ls = .22 * P(bf)
        ws = [(f if c in "Ğİ" else f2).getlength(c) for c in metin]
        ok_w = max(18, s * 24); gap = s * 14
        tw = sum(ws) + ls * len(metin) + P(gap) + P(ok_w)
        x = P(VW / 2) - tw / 2 + ls / 2; ty = P(by + bh / 2) - P(bf) * .62
        for c, w in zip(metin, ws):
            d.text((x, ty), c, font=(f if c in "Ğİ" else f2), fill=(245, 231, 201, 255)); x += w + ls
        x += P(gap); oy = P(by + bh / 2); ow = P(ok_w)
        d.line([(x, oy), (x + ow * 24 / 26, oy)], fill=(245, 231, 201, 255), width=max(1, round(P(1.3) * ow / P(26))))
        d.line([(x + ow * 19 / 26, oy - ow * 5 / 26), (x + ow * 24 / 26, oy), (x + ow * 19 / 26, oy + ow * 5 / 26)], fill=(245, 231, 201, 255), width=max(1, round(P(1.3) * ow / P(26))), joint="curve")
        can.alpha_composite(kat)
        can = can.convert("RGB")
    # kar videosunun bir karesi (screen, ekranın tamamına cover)
    kar = ROOT / "src" / "assets" / "kumas" / f"giris-kar-{'1600' if yon == 'yatay' else '900'}.mp4"
    with tempfile.NamedTemporaryFile(suffix=".png") as t:
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", "4", "-i", str(kar), "-frames:v", "1", t.name], check=True)
        k = Image.open(t.name).convert("RGB")
        r = max(can.width / k.width, can.height / k.height)
        k = k.resize((round(k.width * r), round(k.height * r)), Image.BILINEAR)
        k = k.crop(((k.width - can.width) // 2, (k.height - can.height) // 2, (k.width - can.width) // 2 + can.width, (k.height - can.height) // 2 + can.height))
        can = Image.fromarray(np.clip(screen(np.asarray(can).astype(float), np.asarray(k).astype(float)), 0, 255).astype(np.uint8))
    # .cephe::after kenar karartması
    yy = np.linspace(0, 1, can.height)[:, None]
    def stop(t):
        return np.interp(t, [0, .06, .13, .95, 1], [.46, .16, 0, 0, .3])
    a_ = stop(yy)[..., None]
    c = np.asarray(can).astype(float); c = c * (1 - a_) + np.array([12, 3, 4]) * a_
    Image.fromarray(np.clip(c, 0, 255).astype(np.uint8)).save(out)
    print(out, yon, f"s={s:.3f}")


if __name__ == "__main__":
    main()
