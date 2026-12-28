# Paylaşım görsellerinde yalnızca logo bölgesini değiştirir (28 Aralık 2026). Görselin geri kalanı yeniden üretilmez,
# yapay zekâ kullanılmaz: eski altın logo/yazı renkle maskelenir (kadife ve bordo tente kırmızı, altında yeşil kanal
# kırmızının çok altında; altında ~%60'ı), maskenin içi çevredeki piksellerden piramit dolgusuyla (push-pull) doldurulur,
# dokusu yakındaki maskesiz bölgeden aktarılır; sonra Blender render'ı (tools/metal) hafif gölgeyle aynı yere konur.
#   python3 -I tools/metal/og_logo.py <son-isaret.png> <son-tam.png>
# Eskiler src/assets/img/_eski/ altına yedeklenir (build onu dist'e kopyalamaz).
import json, os, shutil, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
IMG = os.path.join(KOK, "src", "assets", "img"); ESKI = os.path.join(IMG, "_eski")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
ISARET = Image.open(sys.argv[1]).convert("RGBA"); TAM = Image.open(sys.argv[2]).convert("RGBA")
# 28 Aralık 2026 (emir2): logonun alt satırı (çizgi-zambak-çizgi) tam logo render'ından kesilir (tools/logo2/geometri.json)
GEO = json.load(open(os.path.join(KOK, "tools", "logo2", "geometri.json")))
tv, av = GEO["TAM_VIEWBOX"], GEO["ALT_VIEWBOX"]; S_TAM = TAM.width / tv[2]
ALT = TAM.crop((round((av[0] - tv[0]) * S_TAM), round((av[1] - tv[1]) * S_TAM), round((av[0] + av[2] - tv[0]) * S_TAM), round((av[1] + av[3] - tv[1]) * S_TAM)))


from dolgu import altin_maske, doldur, koy  # noqa: E402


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
# yeni tam logo: eski logonun ortasında; og kırpımına (659 satır) kenar payıyla sığar (oran 1,69: 780 px genişlik, 461 px boy)
kap = koy(kap, TAM, merkez=(627, 629.5), genislik=780, golge=.55)
for ad in ("kapak-og-1200.jpg", "kapak-1200.jpg"): yedekle(ad)
im = Image.fromarray((np.clip(kap, 0, 1) * 255 + .5).astype(np.uint8))
im.resize((1200, 1200), Image.LANCZOS).save(os.path.join(IMG, "kapak-1200.jpg"), quality=86, optimize=True, progressive=True)
im.crop((0, 300, 1254, 959)).resize((1200, 630), Image.LANCZOS).save(os.path.join(IMG, "kapak-og-1200.jpg"), quality=86, optimize=True, progressive=True)

# 2) Giriş sahnesi paylaşım görseli (giris-son-og-1200) artık burada değil: tools/giris/temizle.py + tools/prepare_giris_gorsel.py
#    tentedeki ve kapı önündeki PARIS satırını çizgi-zambak-çizgi yapar (fotoğrafın kendi çizgileriyle).

# 3) Giriş cephesi paylaşım görseli: üç eski CL (tente tepesi, iki flama) ve iki "PARIS" satırı -> çizgi-zambak-çizgi
ad = "giris-cephe-og-1200.jpg"; yedekle(ad)
c = yukle(os.path.join(ESKI, ad.replace(".jpg", "-eski-logo.jpg")))
for kutu, cx, gen, alt in (((530, 0, 672, 92), 600, 96, 86), ((52, 112, 128, 188), 90, 62, 179), ((1070, 112, 1148, 188), 1109, 62, 179)):
    c = doldur(c, altin_maske(c, kutu, oran=.5, parlak=.3, genis=3), hp_sinir=.04)
    c = koy(c, ISARET, merkez=(cx, 0), genislik=gen, alt=alt, golge=.3)
# alt satır, üstteki CASE DE LUEVRA'ya logodaki oranla (548/918 yazı genişliği): tente yazısı ~470 px, kapı önü ~440 px
for kutu, cx, gen, orta in (((395, 186, 812, 219), 603, 280, 202.5), ((440, 608, 760, 630), 602, 262, 619)):
    # harflerin altındaki koyu baskı gölgesi de silinsin (genis 5), dolguya yakındaki yazı dokusu taşınmasın (hp sınırı)
    c = doldur(c, altin_maske(c, kutu, oran=.5, parlak=.3, genis=5), hp_sinir=.03)
    c = koy(c, ALT, merkez=(cx, orta), genislik=gen, golge=.35, parlak=1.1)
kaydet(c, os.path.join(IMG, ad))
for ad in ("kapak-og-1200.jpg", "kapak-1200.jpg", "giris-cephe-og-1200.jpg"):
    print(ad, round(os.path.getsize(os.path.join(IMG, ad)) / 1024, 1), "KB")
