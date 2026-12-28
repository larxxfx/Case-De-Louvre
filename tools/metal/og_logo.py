# Paylaşım görsellerinde yalnızca logo bölgesini değiştirir (28 Aralık 2026). Görselin geri kalanı yeniden üretilmez,
# yapay zekâ kullanılmaz: eski altın logo/yazı renkle maskelenir (kadife ve bordo tente kırmızı, altında yeşil kanal
# kırmızının çok altında; altında ~%60'ı), maskenin içi çevredeki piksellerden piramit dolgusuyla (push-pull) doldurulur,
# dokusu yakındaki maskesiz bölgeden aktarılır; sonra Blender render'ı (tools/metal) hafif gölgeyle aynı yere konur.
#   python3 -I tools/metal/og_logo.py <son-isaret.png> <son-tam.png>
# Eskiler src/assets/img/_eski/ altına yedeklenir (build onu dist'e kopyalamaz).
import os, shutil, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
IMG = os.path.join(KOK, "src", "assets", "img"); ESKI = os.path.join(IMG, "_eski")
ISARET = Image.open(sys.argv[1]).convert("RGBA"); TAM = Image.open(sys.argv[2]).convert("RGBA")
S_TAM = TAM.width / 935           # tam logo render'ı: px / birim (viewBox 160 250 935 680)
# EST. 2026 satırı (iki yandaki çizgilerle): birim x 322..933, y 767..806
EST = TAM.crop((round((322 - 160) * S_TAM), round((767 - 250) * S_TAM), round((933 - 160) * S_TAM), round((806 - 250) * S_TAM)))


def altin_maske(a, kutu, oran=.42, parlak=.12, genis=3):
    R, G = a[..., 0], a[..., 1]
    m = (G / (R + 1e-3) > oran) & (R > parlak)
    k = np.zeros_like(m); x0, y0, x1, y1 = kutu; k[y0:y1, x0:x1] = True
    m &= k
    lab, n = ndi.label(m)
    if n:
        boy = ndi.sum(m, lab, range(1, n + 1)); m = np.isin(lab, 1 + np.nonzero(boy >= 5)[0])
    # harflerin altın parıltısı ve koyu kabartma gölgesi de silinsin
    return ndi.distance_transform_edt(~m) <= genis


def doldur(a, m):
    # push-pull: maskesiz pikselleri ağırlıklı ortalamayla küçült, delik kalmayana dek; sonra büyütüp yalnızca delikleri doldur
    img = a * (~m)[..., None]; w = (~m).astype(float)
    katlar = []
    while True:
        katlar.append((img, w))
        if w.min() > 0 or min(w.shape) < 4: break
        h, ww = w.shape[0] // 2 * 2, w.shape[1] // 2 * 2
        i2 = img[:h, :ww].reshape(h // 2, 2, ww // 2, 2, 3).sum((1, 3)); w2 = w[:h, :ww].reshape(h // 2, 2, ww // 2, 2).sum((1, 3))
        img, w = i2, w2
    dolu = katlar[-1][0] / np.maximum(katlar[-1][1], 1e-6)[..., None]
    for img, w in reversed(katlar[:-1]):
        up = ndi.zoom(dolu, (img.shape[0] / dolu.shape[0], img.shape[1] / dolu.shape[1], 1), order=1)
        ag = np.clip(w, 0, 1)[..., None]
        dolu = np.where(ag > 0, img / np.maximum(w, 1e-6)[..., None], up)
    dolu = ndi.gaussian_filter(dolu, (1.2, 1.2, 0))
    out = a.copy(); out[m] = dolu[m]
    # doku: yakın maskesiz bölgeden ince ayrıntı (yüksek geçiren) aktarılır
    hp = a - ndi.gaussian_filter(a, (2, 2, 0))
    kalan = m.copy()
    for dy, dx in ((0, 24), (0, -24), (24, 0), (-24, 0), (0, 48), (0, -48), (48, 0), (-48, 0), (30, 30), (-30, -30)):
        kay = np.roll(np.roll(~m, dy, 0), dx, 1); hpk = np.roll(np.roll(hp, dy, 0), dx, 1)
        sec = kalan & kay; out[sec] += hpk[sec] * .9; kalan &= ~sec
    return np.clip(out, 0, 1)


def koy(a, logo, merkez=None, genislik=None, ust=None, alt=None, golge=.5, parlak=1.0):
    w = round(genislik); h = round(logo.height * w / logo.width)
    k = np.asarray(logo.convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA")).astype(float) / 255
    cx = merkez[0]
    y0 = round(ust if ust is not None else (alt - h if alt is not None else merkez[1] - h / 2)); x0 = round(cx - w / 2)
    H, W = a.shape[:2]
    # görüntü dışına taşan kısım kesilir (özgündeki gibi)
    ky0, kx0 = max(0, -y0), max(0, -x0); ky1, kx1 = min(h, H - y0), min(w, W - x0)
    k = k[ky0:ky1, kx0:kx1]; y0 += ky0; x0 += kx0
    al = k[..., 3:4]
    k[..., :3] = np.clip(k[..., :3] * parlak, 0, 1)   # özgün yazı açık kremse satır ona yaklaşsın
    if golge:
        s = max(1.0, w / 160)
        g = ndi.gaussian_filter(al[..., 0], s * 1.6); g = np.roll(np.roll(g, round(s * 1.2), 0), round(s * .5), 1)
        bolge = a[y0:y0 + k.shape[0], x0:x0 + k.shape[1]]
        bolge *= 1 - golge * g[..., None]
    bolge = a[y0:y0 + k.shape[0], x0:x0 + k.shape[1]]
    bolge[:] = bolge * (1 - al) + k[..., :3] * al
    return a


def yukle(p): return np.asarray(Image.open(p).convert("RGB")).astype(float) / 255
def kaydet(a, p, q=86):
    Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(p, "JPEG", quality=q, optimize=True, progressive=True)


def yedekle(ad):
    hedef = os.path.join(ESKI, ad.replace(".jpg", "-eski-logo.jpg"))
    if not os.path.exists(hedef): shutil.copy(os.path.join(IMG, ad), hedef)


os.makedirs(ESKI, exist_ok=True)

# 1) Kapak (her sayfanın og:image'ı) ve kare kapak: kaynak design/reference/referans-18-kapak-logo.png (kayıpsız, 1254 px).
#    tools/prepare_yilbasi.py ile aynı kırpımlar: kare 1200, og satır 300..959 -> 1200 x 630.
kap = yukle(os.path.join(KOK, "design", "reference", "referans-18-kapak-logo.png"))
kap = doldur(kap, altin_maske(kap, (150, 320, 1110, 905), genis=7))
# yeni tam logo: eski logonun ortasında; og kırpımına (659 satır) kenar payıyla sığar
kap = koy(kap, TAM, merkez=(627, 629.5), genislik=748, golge=.55)
for ad in ("kapak-og-1200.jpg", "kapak-1200.jpg"): yedekle(ad)
im = Image.fromarray((np.clip(kap, 0, 1) * 255 + .5).astype(np.uint8))
im.resize((1200, 1200), Image.LANCZOS).save(os.path.join(IMG, "kapak-1200.jpg"), quality=86, optimize=True, progressive=True)
im.crop((0, 300, 1254, 959)).resize((1200, 630), Image.LANCZOS).save(os.path.join(IMG, "kapak-og-1200.jpg"), quality=86, optimize=True, progressive=True)

# 2) Giriş sahnesi paylaşım görseli: tentede ve kapıdaki yazıda "PARIS" -> "EST. 2026" (yeni logonun alt satırı)
ad = "giris-son-og-1200.jpg"; yedekle(ad)
g = yukle(os.path.join(ESKI, ad.replace(".jpg", "-eski-logo.jpg")))
for kutu, cx, gen, ust, pk in (((468, 72, 738, 97), 602, 250, 75.5, 1.15), ((452, 470, 750, 497), 601, 284, 473, 1.4)):
    g = doldur(g, altin_maske(g, kutu, oran=.5, parlak=.3, genis=2))
    g = koy(g, EST, merkez=(cx, 0), genislik=gen, ust=ust, golge=.35, parlak=pk)
kaydet(g, os.path.join(IMG, ad))

# 3) Giriş cephesi paylaşım görseli: üç eski CL (tente tepesi, iki flama) ve iki "PARIS" satırı
ad = "giris-cephe-og-1200.jpg"; yedekle(ad)
c = yukle(os.path.join(ESKI, ad.replace(".jpg", "-eski-logo.jpg")))
for kutu, cx, gen, alt in (((530, 0, 672, 92), 600, 96, 86), ((52, 112, 128, 188), 90, 62, 179), ((1070, 112, 1148, 188), 1109, 62, 179)):
    c = doldur(c, altin_maske(c, kutu, oran=.5, parlak=.3, genis=2))
    c = koy(c, ISARET, merkez=(cx, 0), genislik=gen, alt=alt, golge=.45)
for kutu, cx, gen, ust in (((395, 186, 812, 219), 603, 410, 188.5), ((440, 608, 760, 630), 602, 384, 614)):
    c = doldur(c, altin_maske(c, kutu, oran=.5, parlak=.3, genis=2))
    c = koy(c, EST, merkez=(cx, 0), genislik=gen, ust=ust, golge=.35, parlak=1.15)
kaydet(c, os.path.join(IMG, ad))
for ad in ("kapak-og-1200.jpg", "kapak-1200.jpg", "giris-son-og-1200.jpg", "giris-cephe-og-1200.jpg"):
    print(ad, round(os.path.getsize(os.path.join(IMG, ad)) / 1024, 1), "KB")
