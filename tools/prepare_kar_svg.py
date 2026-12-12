#!/usr/bin/env python3
"""Ana sayfa ÜRÜNLER kartlarının kar ve buz detayları (vektör): kup-kar.svg (üst kenarda kar birikintisi)
ve kup-kristal.svg (alt köşelerde buz kristali). Tekrar üretilebilir (sabit tohum). Kullanım: python3 tools/prepare_kar_svg.py
"""
import math
import random
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "src" / "assets" / "img"
W, H, EDGE = 400, 48, 22  # EDGE: kartın üst kenar çizgisi (y)


def snow():
    rnd = random.Random(23)
    ph = [rnd.uniform(0, 6.3) for _ in range(4)]

    def top(x):  # üst yüzey: hafif dalgalı, köşelerde kalın birikinti
        d = min(x, W - x)
        drift = 8 * math.exp(-d / 30)
        wave = 1.4 * math.sin(x / 23 + ph[0]) + 0.9 * math.sin(x / 9.5 + ph[1]) + 0.5 * math.sin(x / 4.3 + ph[2])
        return EDGE - 7.5 - drift - wave

    def smooth(points):  # noktalardan yumuşak eğri (orta noktalı ikinci derece)
        out = ""
        for i in range(1, len(points) - 1):
            (x0, y0), (x1, y1) = points[i], points[i + 1]
            out += f"Q{x0:.1f} {y0:.1f} {(x0 + x1) / 2:.1f} {(y0 + y1) / 2:.1f}"
        return out

    xs = [3 + i * 4 for i in range(int((W - 6) / 4) + 1)]
    tp = [(x, top(x)) for x in xs]
    d = f"M0 {EDGE + 21}C0 {EDGE + 2} 1 {tp[0][1] + 2:.1f} {tp[0][0]:.1f} {tp[0][1]:.1f}" + smooth(tp)
    d += f"L{tp[-1][0]:.1f} {tp[-1][1]:.1f}C{W - 1} {tp[-1][1] + 2:.1f} {W} {EDGE + 2} {W} {EDGE + 21}"
    # ön kenar (sağdan sola): kenarın biraz altına taşan düzensiz dudak ve kısa yuvarlak sarkmalar
    bp = []
    x = W - 3
    while x > 3:
        dd = min(x, W - x)
        lip = EDGE + 2.2 + 1.2 * math.sin(x / 13 + ph[3]) + (3.5 * math.exp(-dd / 20))
        if rnd.random() < 0.18:
            lip += rnd.uniform(1.5, 3.5)
        bp.append((x, lip))
        x -= rnd.uniform(5, 9)
    bp.append((3, EDGE + 6))
    d += f"L{bp[0][0]:.1f} {bp[0][1]:.1f}" + smooth(bp) + f"L3 {EDGE + 6}C1.5 {EDGE + 9} 0 {EDGE + 16} 0 {EDGE + 21}Z"
    # kısa, yarı saydam buz sarkıntıları (seyrek)
    ice = ""
    for x0 in (22, 31, 118, 236, 305, 371, 380):
        l = rnd.uniform(6, 15)
        w = rnd.uniform(1.6, 2.8)
        y0 = EDGE + 4
        ice += f"<path d='M{x0 - w:.1f} {y0}Q{x0:.1f} {y0 + l * 1.15:.1f} {x0 + w:.1f} {y0}Z'/>"
    # parıltılar: küçük kristal noktalar ve birkaç yıldız ışıltı
    sp = ""
    for _ in range(46):
        x0 = rnd.uniform(8, W - 8)
        y0 = rnd.uniform(EDGE - 8, EDGE + 2)
        sp += f"<circle cx='{x0:.1f}' cy='{y0:.1f}' r='{rnd.uniform(.35, .9):.2f}' opacity='{rnd.uniform(.45, 1):.2f}'/>"
    stars = ""
    for x0 in (74, 196, 289, 372):
        y0 = rnd.uniform(EDGE - 8, EDGE - 3)
        s = rnd.uniform(2.2, 3.4)
        stars += f"<path d='M{x0} {y0 - s}L{x0 + .45} {y0 - .45}L{x0 + s} {y0}L{x0 + .45} {y0 + .45}L{x0} {y0 + s}L{x0 - .45} {y0 + .45}L{x0 - s} {y0}L{x0 - .45} {y0 - .45}Z'/>"
    return f"""<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 {W} {H}' preserveAspectRatio='none'>
<defs>
<linearGradient id='g' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#ffffff'/><stop offset='.42' stop-color='#f6f8fb'/><stop offset='.72' stop-color='#dfe7ef'/><stop offset='1' stop-color='#a9b8c7'/></linearGradient>
<linearGradient id='i' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#f4f9fc' stop-opacity='.95'/><stop offset='.6' stop-color='#dcebf4' stop-opacity='.55'/><stop offset='1' stop-color='#cfe3ef' stop-opacity='.08'/></linearGradient>
<filter id='doku' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='.9 1.6' numOctaves='2' seed='4'/><feColorMatrix values='0 0 0 0 .62  0 0 0 0 .7  0 0 0 0 .8  0 0 0 -1.6 1.05'/><feComposite in2='SourceGraphic' operator='in'/></filter>
<filter id='golge' x='-5%' y='-50%' width='110%' height='200%'><feGaussianBlur stdDeviation='1.6'/></filter>
<clipPath id='k'><path d='{d}'/></clipPath>
</defs>
<path d='{d}' fill='#1a0b0e' opacity='.5' filter='url(#golge)' transform='translate(0 2.2)'/>
<g fill='url(#i)'>{ice}</g>
<path d='{d}' fill='url(#g)'/>
<g clip-path='url(#k)'><rect width='{W}' height='{H}' filter='url(#doku)' opacity='.55'/><rect y='{EDGE + 1}' width='{W}' height='8' fill='#8fa2b6' opacity='.22'/></g>
<path d='{d}' fill='none' stroke='#ffffff' stroke-width='.8' opacity='.85' clip-path='url(#k)' transform='translate(0 .9)'/>
<g fill='#ffffff'>{sp}</g>
<g fill='#ffffff' opacity='.95'>{stars}</g>
</svg>"""


def crystal():
    # altı kollu dendrit; kollarda iki boy dal, merkezde altıgen
    p = []
    for k in range(6):
        a = math.radians(k * 60 - 90)
        c, s = math.cos(a), math.sin(a)
        P = lambda r, o=0: (40 + r * c - o * s, 40 + r * s + o * c)
        x1, y1 = P(34)
        p.append(f"M{P(5)[0]:.2f} {P(5)[1]:.2f}L{x1:.2f} {y1:.2f}")
        for r, l in ((12, 8), (19, 9.5), (26, 6.5), (31, 3.5)):
            for sg in (1, -1):
                a0, b0 = P(r)
                a1, b1 = P(r + l * 0.62, sg * l)
                p.append(f"M{a0:.2f} {b0:.2f}L{a1:.2f} {b1:.2f}")
                if l > 7:
                    m0, n0 = P(r + l * 0.31, sg * l * .5)
                    m1, n1 = P(r + l * 0.31 + 2.6, sg * (l * .5 + 2.2))
                    p.append(f"M{m0:.2f} {n0:.2f}L{m1:.2f} {n1:.2f}")
    hexa = " ".join(f"{40 + 5 * math.cos(math.radians(k * 60 - 90)):.2f},{40 + 5 * math.sin(math.radians(k * 60 - 90)):.2f}" for k in range(6))
    return f"""<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80'>
<defs><radialGradient id='p'><stop offset='0' stop-color='#f3e6cc' stop-opacity='.38'/><stop offset='1' stop-color='#f3e6cc' stop-opacity='0'/></radialGradient></defs>
<circle cx='40' cy='40' r='40' fill='url(#p)'/>
<g fill='none' stroke='#f2e2c2' stroke-linecap='round' stroke-linejoin='round'><path d='{"".join(p)}' stroke-width='.9'/><polygon points='{hexa}' stroke-width='.8'/></g>
</svg>"""


def main():
    (OUT / "kup-kar.svg").write_text(snow())
    (OUT / "kup-kristal.svg").write_text(crystal())
    print("kup-kar.svg, kup-kristal.svg")


if __name__ == "__main__":
    main()
