# Showroom kaidesindeki (canlıdaki mermer kaide, sahibin "eskisi olsun" notu) kakma CL'yi yeni logoyla değiştirir.
# Yalnızca CL bölgesi değişir: mermer dokusu, defne dalları, zambak, ışık ve kadraj aynı kalır. Eski kakma doygunlukla
# maskelenir (altın ~0,70, mermer ~0,40-0,45), mermer çevresinden doldurulur ve dokusu yakın bölgeden aktarılır; yeni CL
# render'ı (tools/metal, saydam) eski kakmanın renk dağılımına uyarlanır (kanal başına ortalama/sapma), çevresine ince
# oyuk gölgesi düşer. Her dosya kendi çözünürlüğünde işlenir (yeniden ölçeklenmez).
#   python3 -I tools/kaide/kakma.py <son-isaret.png>
# Eskiler src/assets/img/_eski/sr-kaide-*-eski-cl.* olarak yedeklenir; betik her zaman yedekten başlar.
import os, shutil, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(KOK, "tools", "metal"))
from dolgu import doldur

IMG = os.path.join(KOK, "src", "assets", "img"); ESKI = os.path.join(IMG, "_eski")
ISARET = Image.open(sys.argv[1]).convert("RGBA")
KUTU = (580, 150, 826, 386)        # 1400 genişlikte eski CL'nin çevresi (defne ve zambak dışarıda)
MERKEZ, BOY = (702.0, 267.5), 211   # eski CL'nin ortası ve yüksekliği (1400 px)


def isle(ad, kayit):
    yedek = os.path.join(ESKI, ad.replace("sr-kaide-", "sr-kaide-").rsplit(".", 1)[0] + "-eski-cl." + ad.rsplit(".", 1)[1])
    if not os.path.exists(yedek): shutil.copy(os.path.join(IMG, ad), yedek)
    im = Image.open(yedek).convert("RGBA"); a = np.asarray(im).astype(float) / 255
    k = im.width / 1400
    rgb, al = a[..., :3].copy(), a[..., 3]
    mx, mn = rgb.max(2), rgb.min(2); sat = (mx - mn) / (mx + 1e-6)
    x0, y0, x1, y1 = (round(v * k) for v in KUTU)
    m = np.zeros(sat.shape, bool); m[y0:y1, x0:x1] = sat[y0:y1, x0:x1] > .56
    lab, n = ndi.label(m)
    if n:
        boy = ndi.sum(m, lab, range(1, n + 1)); m = np.isin(lab, 1 + np.nonzero(boy >= 12 * k * k)[0])
    cekirdek = m.copy()
    # kakmanın parlak vurguları neredeyse beyaz (doygunluğu düşük) ve oyuğu koyu: çekirdeğe yakın parlak/koyu pikseller de gider
    lum = rgb @ np.array([.2126, .7152, .0722])
    yakin = ndi.distance_transform_edt(~m) <= 9 * k
    mer = np.median(lum[y0:y1, x0:x1][~yakin[y0:y1, x0:x1]])
    m |= yakin & ((lum > mer + .1) | (lum < mer - .16))
    m = ndi.distance_transform_edt(~m) <= 8 * k              # eski kakmanın mermere düşen yumuşak gölgesi de
    # eski kakmanın ton dağılımı (yalnızca altın çekirdeği)
    ort, sap = rgb[cekirdek].mean(0), rgb[cekirdek].std(0)
    yasak = ndi.distance_transform_edt(~(sat > .5)) <= 3 * k          # defne ve zambak doku kaynağı olmasın
    rgb = doldur(rgb, m, yasak=yasak, hp_sinir=.05)
    # yeni CL
    h = round(BOY * k); w = round(ISARET.width * h / ISARET.height)
    yeni = np.asarray(ISARET.convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA")).astype(float) / 255
    c, ya = yeni[..., :3], yeni[..., 3:4]
    ic = ya[..., 0] > .6
    c = np.clip((c - c[ic].mean(0)) / (c[ic].std(0) + 1e-6) * sap + ort, 0, 1)
    gx, gy = round(MERKEZ[0] * k - w / 2), round(MERKEZ[1] * k - h / 2)
    bol = rgb[gy:gy + h, gx:gx + w]
    # oyuk: harfin hemen çevresi koyulaşır (kesik kenar), sağ alta hafif kayık (ışık sol üstten)
    oy = ndi.gaussian_filter(ya[..., 0], .9 * k + .4)
    oy = np.roll(np.roll(oy, max(1, round(.8 * k)), 0), max(1, round(.6 * k)), 1)
    bol *= 1 - .42 * np.clip(oy - ya[..., 0], 0, 1)[..., None]
    bol[:] = bol * (1 - ya) + c * ya
    out = np.dstack([rgb, al])
    Image.fromarray((np.clip(out, 0, 1) * 255 + .5).astype(np.uint8), "RGBA").save(os.path.join(IMG, ad), **kayit)
    print(ad, im.size, "CL", (w, h), round(os.path.getsize(os.path.join(IMG, ad)) / 1024, 1), "KB")


os.makedirs(ESKI, exist_ok=True)
isle("sr-kaide-1400.webp", dict(format="WEBP", quality=88, alpha_quality=95, method=6))
isle("sr-kaide-800.webp", dict(format="WEBP", quality=88, alpha_quality=95, method=6))
isle("sr-kaide-800.png", dict(format="PNG", optimize=True))
