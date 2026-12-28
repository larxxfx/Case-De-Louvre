# Kesme taş pahı: harf konturu (SVG yolu) yüksek çözünürlükte rasterlenir; her iç noktanın en yakın kenara olan yönü
# o noktadaki yüzün normalidir (V kesik). Normalin ışık yönüyle çarpımı üç tona ayrılır: ışık alan yüz, orta yüz, gölge yüz.
# Ton bölgeleri yeniden konturlanıp Bezier'e oturtulur. Sırtlar harfin orta ekseninden, serif köşelerinde çapraz geçer.
import json, subprocess, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
sys.path.insert(0, ".")
import yol

VW, VH = 420, 375          # izleme ızgarası (özgün piksel, 430,258 ofsetli)
K = 8                      # rasterleme yoğunluğu (birim başına piksel)
ISIK = np.array([-.62, -.78])   # ışık sol üstten (görüntü koordinatı, y aşağı)
ESIK = float(sys.argv[1]) if len(sys.argv) > 1 else .2
ESIK2 = float(sys.argv[2]) if len(sys.argv) > 2 else .6
KAMA = float(sys.argv[3]) if len(sys.argv) > 3 else .8


def raster(d):
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {VW} {VH}"><path d="{d}" fill="#000"/></svg>'
    open("_r.svg", "w").write(svg)
    subprocess.run(["python3", "-I", "svg2png.py", "_r.svg", "_r.png", str(VW * K), str(VH * K)], check=True)
    return np.asarray(Image.open("_r.png"))[..., 3] > 127


def tonlar(d):
    m = raster(d)
    dist, (iy, ix) = ndi.distance_transform_edt(m, return_indices=True)
    jj, ii = np.mgrid[0:m.shape[0], 0:m.shape[1]]
    vx, vy = ix - ii, iy - jj                      # en yakın kenara doğru
    n = np.hypot(vx, vy) + 1e-9
    dot = (vx * ISIK[0] + vy * ISIK[1]) / n
    dot[~m] = 0
    # sırt çizgisi pürüzsüz olsun: maske içinde normalize edilmiş yumuşatma
    w = ndi.gaussian_filter(m.astype(float), K * 1.3)
    dot = ndi.gaussian_filter(dot * m, K * 1.3) / (w + 1e-9)
    # derinlik: kenarda 0, sırtta 1 (sırt = yakın çevredeki en büyük kenar uzaklığı)
    R = ndi.gaussian_filter(ndi.maximum_filter(dist, size=int(K * 10)), K * 4)
    t = np.clip(dist / (R + 1e-9), 0, 1)
    # kenara yakın kısım daha güçlü eğim ister: yüz dik bir çizgiyle değil, sırta doğru incelen kamayla biter
    dot = dot / (1 + KAMA * (1 - t))
    return m, dot


def kontur_yol(mask, err=.45):
    # yol.yola büyütülmüş ızgara bekler (U); burada K yoğunluk, ofset 0: geçici olarak yol modülünün sabitlerini ayarla
    # yol.yola koordinatı OX + (i+.5)/U - .5 verir; piksel merkezi (i+.5)/K olsun diye OX = .5
    yol.OX, yol.OY, yol.U = .5, .5, K
    loops = yol.yola(mask, err_px=err, kose_esik=50, yumusat=.5)
    yol.OX, yol.OY, yol.U = 425, 255, 4
    return loops


if __name__ == "__main__":
    Y = json.load(open("yollar.json"))
    res = {}
    for ad in ("C", "L"):
        m, dot = tonlar(Y[ad])
        acik = m & (dot > ESIK)
        koyu = m & (dot < -ESIK)
        acik2 = m & (dot > ESIK2)
        koyu2 = m & (dot < -ESIK2)
        # birkaç piksellik kırıntıları at
        def ayikla(x, en_az=K * K * 30):
            # 0,8 birimden ince şeritler (eşiğe yakın kırıntılar) açınımla gider, sonra küçük parçalar atılır
            r = int(K * .8)
            ero = ndi.distance_transform_edt(x) > r
            x = (ndi.distance_transform_edt(~ero) <= r) & x
            lab, n = ndi.label(x)
            if not n: return x
            sz = ndi.sum(x, lab, range(1, n + 1))
            return np.isin(lab, 1 + np.nonzero(sz >= en_az)[0])
        for ad2, x in (("_acik", acik), ("_koyu", koyu), ("_acik2", acik2), ("_koyu2", koyu2)):
            res[ad + ad2] = yol.d_str(kontur_yol(ayikla(x)), 0, 0)
        print(ad, len(res[ad + "_acik"]), len(res[ad + "_koyu"]), file=sys.stderr)
    json.dump(res, open("pah.json", "w"))
