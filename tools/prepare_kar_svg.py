#!/usr/bin/env python3
"""Ana sayfa ÜRÜNLER kartlarının kar ve buz detayları (vektör): kup-kar.svg (üst kenarda ince, doğal kar tozu)
ve kup-kristal.svg (alt köşelerde buz kristali). Tekrar üretilebilir (sabit tohum). Kullanım: python3 tools/prepare_kar_svg.py
"""
import math
import random
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "src" / "assets" / "img"
W, H, EDGE = 400, 48, 22  # EDGE: kartın üst kenar çizgisi (y)


def snow():
    """İnce, doğal kar: kenar boyunca 2–4 px'lik düzensiz kar tozu, köşelerde hafif birikinti, serpilmiş taneler.
    Dalgalı şerit ya da kalın kütle yok; alt kenarda yumuşak gölge."""
    rnd = random.Random(31)
    ph = [rnd.uniform(0, 6.3) for _ in range(4)]

    def top(x):
        d = min(x, W - x)
        drift = 4.2 * math.exp(-d / 18)  # köşelerde hafif birikinti
        n = 0.55 * math.sin(x / 7.3 + ph[0]) + 0.35 * math.sin(x / 2.9 + ph[1]) + 0.25 * math.sin(x / 17 + ph[2])
        return EDGE - 2.2 - drift - n

    # kalınlık: gürültüyle değişir; ince yerlerde kar yok (kesintili öbekler, sürekli çizgi değil)
    def thick(x):
        d = min(x, W - x)
        n = math.sin(x / 11 + ph[0]) + 0.6 * math.sin(x / 4.7 + ph[1]) + 0.5 * math.sin(x / 23 + ph[2])
        return 1.4 * n + 0.9 + 4.5 * math.exp(-d / 16)

    paths, seg = [], []
    for x in [i * 1.5 for i in range(int(W / 1.5) + 1)]:
        t = thick(x)
        if t > 0.7:
            seg.append((x, t))
        elif len(seg) > 2:
            paths.append(seg); seg = []
        else:
            seg = []
    if len(seg) > 2:
        paths.append(seg)
    d = ""
    for sg in paths:
        d += f"M{sg[0][0]:.1f} {EDGE + 0.6:.2f}" + "".join(f"L{x:.1f} {EDGE + 0.6 - t:.2f}" for x, t in sg)
        d += "".join(f"L{x:.1f} {EDGE + 0.6 + 0.35 * min(t, 2):.2f}" for x, t in reversed(sg)) + "Z"
    top = lambda x: EDGE + 0.6 - max(thick(x), 0)
    grains = ""
    for _ in range(300):
        x0 = rnd.uniform(1, W - 1)
        y0 = top(x0) + rnd.uniform(-1.2, 1.8) if thick(x0) > 0.2 else EDGE + rnd.uniform(-1, 0.6)
        grains += f"<circle cx='{x0:.1f}' cy='{y0:.2f}' r='{rnd.uniform(.35, 1.05):.2f}' opacity='{rnd.uniform(.5, 1):.2f}'/>"
    loose = ""
    for _ in range(40):  # kenarın biraz üstünde, tek tük taneler
        x0 = rnd.uniform(4, W - 4)
        loose += f"<circle cx='{x0:.1f}' cy='{top(x0) - rnd.uniform(1.5, 5):.2f}' r='{rnd.uniform(.3, .7):.2f}' opacity='{rnd.uniform(.35, .8):.2f}'/>"
    return f"""<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 {W} {H}' preserveAspectRatio='none'>
<defs>
<linearGradient id='g' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#ffffff'/><stop offset='.6' stop-color='#eef2f6'/><stop offset='1' stop-color='#b9c6d3'/></linearGradient>
<filter id='golge' x='-5%' y='-80%' width='110%' height='260%'><feGaussianBlur stdDeviation='1.2'/></filter>
</defs>
<path d='{d}' fill='#12060a' opacity='.45' filter='url(#golge)' transform='translate(0 1.6)'/>
<path d='{d}' fill='url(#g)' opacity='.94'/>
<g fill='#ffffff'>{grains}</g>
<g fill='#f4f8fb'>{loose}</g>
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
