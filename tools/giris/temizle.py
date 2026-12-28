#!/usr/bin/env python3
"""Giriş görselleri (/) için yazı temizliği, 28 Aralık 2026. Yapay zekâyla görsel üretilmez: her piksel fotoğrafın
kendisinden gelir (çevreden örnekleyerek doldurma, klonlama), yeni yazı ise depodaki Cormorant Garamond ile çizilir.

Neden: sahip yeni logoyu seçti; son hâli (emir2, logo-yeni/emir-secimi-2.png) CASE DE LUEVRA ve altında iki ince çizginin
ortasında zambak (PARIS ve EST. 2026 yok). Tentedeki PARIS satırı aynı düzene çevrilir; kapının önündeki
büyük marka adı, slogan ve gömülü düğme görselden silinir, onların yerini HTML'deki logo, slogan ve gerçek düğme alır.

Yöntem
- Maske: yazı açık krem, zemin koyu. Kutunun içinde yerel ortanca zeminden belirgin açık pikseller, birkaç piksel genişletilir.
- Doldurma: maskenin içi Poisson denklemiyle çözülür (sınırda fotoğrafın kendisi). Yönlü ağırlık dokuyu korur: basamaklarda
  yatay, kapı kasasında ve ıslak taşta dikey süreklilik. İnce çizgilerde bu yeterli; geniş düğme bölgesinde ise rehber
  alan (gradyan) aynı sıradaki basamaklardan ya da hemen üstteki taştan klonlanır, Poisson ışığı sınırla eşler (dikiş yok).
- Tanecik: düz doldurma pürüzsüz kalır; çevredeki halkadan ölçülen tanecik genliğinde ince gürültü eklenir.
- Çizgi-zambak-çizgi: zambak logonun kendi geometrisinden (tools/logo2/geometri.json) taranır, PARIS harflerinin rengi
  (üstte açık, altta koyu altın) ve alttaki ince gölgesiyle çizilir; boyu ve çizgilerin iç uçları tentedeki yazı genişliğine
  logodaki oranla (zambak genişliği %6,4, iç uç merkezden %6,3). İki yandaki çizgiler fotoğraftaki çizginin kendisidir:
  dış uç sabit, içe doğru uzatılır. (28 Aralık'taki ara sürümde burada EST. 2026 vardı: paris_to_est() geri dönüş için duruyor.)

Girdi (değişmez yedek): design/reference/referans-13-giris-son-dikey.png, referans-14-giris-son-yatay.png
Çıktı: design/giris/temiz-dikey.png, temiz-yatay.png (sayfa), temiz-yatay-est.png (paylaşım görseli: alt yazı kalır,
PARIS'ler çizgi-zambak-çizgi olur; dosya adı tarihsel). Boyutlandırma: tools/prepare_giris_gorsel.py
Kullanım: python3 tools/giris/temizle.py
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy import ndimage as ndi
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import splu

ROOT = Path(__file__).resolve().parents[2]
REF = ROOT / "design" / "reference"
OUT = ROOT / "design" / "giris"
FONT = ROOT / "src" / "assets" / "fonts" / "cormorant-garamond-latin-normal.woff2"


def lum(a):
    return a[..., 0] * 0.299 + a[..., 1] * 0.587 + a[..., 2] * 0.114


def yazi_maskesi(a, kutu, esik=28, genis=3, boy=25):
    """Kutudaki açık yazı pikselleri (tam görsel boyunda bool)."""
    x0, y0, x1, y1 = kutu
    L = lum(a[y0:y1, x0:x1])
    m = (L - ndi.median_filter(L, size=boy)) > esik
    m = ndi.binary_dilation(m, iterations=genis)
    M = np.zeros(a.shape[:2], bool); M[y0:y1, x0:x1] = m
    return M


def poisson(a, M, rehber=None, wx=1.0, wy=1.0, olcek=1.0):
    """M içindeki pikselleri çöz: Δf = olcek·Δ(rehber) (rehber yoksa 0), sınırda a. wx/wy yön ağırlıkları.
    olcek < 1: klonlanan doku sönükleşir (bulanık zemine keskin doku taşınmasın)."""
    H, W = M.shape
    ys, xs = np.nonzero(M)
    idx = -np.ones((H, W), np.int64); idx[ys, xs] = np.arange(len(ys))
    rows, cols, vals = [], [], []
    b = np.zeros((len(ys), 3))
    diag = np.zeros(len(ys))
    for dy, dx, w in ((0, 1, wx), (0, -1, wx), (1, 0, wy), (-1, 0, wy)):
        qy, qx = ys + dy, xs + dx
        ok = (qy >= 0) & (qy < H) & (qx >= 0) & (qx < W)
        p = np.nonzero(ok)[0]; qy, qx = qy[ok], qx[ok]
        diag[p] += w
        ic = M[qy, qx]
        rows += [p[ic]]; cols += [idx[qy[ic], qx[ic]]]; vals += [np.full(ic.sum(), -w)]
        b[p[~ic]] += w * a[qy[~ic], qx[~ic]]
        if rehber is not None:
            g, gv = rehber
            v = gv[ys[p], xs[p]] & gv[qy, qx]
            b[p[v]] += w * olcek * (g[ys[p[v]], xs[p[v]]] - g[qy[v], qx[v]])
    rows.append(np.arange(len(ys))); cols.append(np.arange(len(ys))); vals.append(diag)
    A = coo_matrix((np.concatenate(vals), (np.concatenate(rows), np.concatenate(cols))), shape=(len(ys),) * 2).tocsc()
    lu = splu(A)
    out = a.copy()
    for c in range(3):
        out[ys, xs, c] = lu.solve(b[:, c])
    return out


def kaydir(a, dx, dy):
    """a'nın (dx, dy) kadar kaydırılmış kopyası: çıktı[y, x] = a[y + dy, x + dx]."""
    H, W = a.shape[:2]
    out = np.zeros_like(a); gecerli = np.zeros((H, W), bool)
    ys0, ys1 = max(0, -dy), min(H, H - dy); xs0, xs1 = max(0, -dx), min(W, W - dx)
    out[ys0:ys1, xs0:xs1] = a[ys0 + dy:ys1 + dy, xs0 + dx:xs1 + dx]
    gecerli[ys0:ys1, xs0:xs1] = True
    return out, gecerli


def coklu_rehber(a, yasak, M, adaylar):
    """Her piksel için ilk uygun kaydırmadan doku (gradyan) al: kaynak yasak bölgede (herhangi bir yazıda) olamaz.
    Islak taşta dikey kaydırma yansıma çizgilerini, basamakta yatay kaydırma basamak bantlarını hizalı tutar."""
    hedef = ndi.binary_dilation(M, iterations=1)
    g = np.zeros_like(a); gv = np.zeros(a.shape[:2], bool)
    for dx, dy in adaylar:
        s, v = kaydir(a, dx, dy)
        sy, _ = kaydir(yasak.astype(np.uint8)[..., None], dx, dy)
        al = hedef & ~gv & v & (sy[..., 0] == 0)
        g[al] = s[al]; gv |= al
    return g, gv


def doku_ekle(a, M, yasak, adaylar, oran=0.5, sigma=2.5):
    """Düz doldurmanın üstüne yalnızca kaynağın yüksek frekans dokusu (kenar, kar, taş): ton ve ışık doldurmadan gelir,
    iki kaynağın birleştiği yerde ton farkı oluşmaz."""
    hp = a - ndi.gaussian_filter(a, (sigma, sigma, 0))
    g, gv = coklu_rehber(hp, yasak | M, M, adaylar)
    out = a.copy(); al = M & gv
    out[al] += g[al] * oran
    return out


def tanecik(a, M, rng, halka=6, oran=1.0):
    """Doldurulan yere çevre halkasının yüksek frekans genliğinde ince gürültü (düz doldurma plastik durmasın)."""
    hp = a - ndi.gaussian_filter(a, (1.2, 1.2, 0))
    ring = ndi.binary_dilation(M, iterations=halka) & ~M
    sd = hp[ring].std(0) * oran
    n = rng.normal(0, 1, a.shape[:2])  # tek kanal: renkli benek olmasın, tanecik ışık gibi dursun
    n = ndi.gaussian_filter(n, 0.6); n /= n.std()
    out = a.copy(); out[M] += n[M][:, None] * sd[None, :]
    return out


def temizle(a, M, rng, **k):
    tane = k.pop("tane", 1.0)
    out = poisson(a, M, **k)
    return tanecik(out, M, rng, oran=tane) if tane else out


# ---- EST. 2026 ----
def yazi_katmani(metin, boy_px, aralik_em, agirlik, ss=4):
    """Harf aralıklı yazının saydamlık katmanı (ss kat çözünürlükte çizilip küçültülür). Döner: alfa (float), taban çizgisinden üst."""
    # boy_px: büyük harf yüksekliği (E). Yazı boyunu ona göre bul.
    f = ImageFont.truetype(str(FONT), 200); f.set_variation_by_axes([agirlik])
    e = f.getbbox("E"); oran = (e[3] - e[1]) / 200
    size = boy_px / oran * ss
    f = ImageFont.truetype(str(FONT), round(size)); f.set_variation_by_axes([agirlik])
    ls = aralik_em * size
    ws = [f.getlength(c, features=["lnum"]) for c in metin]  # düz rakam: logodaki 2026 gibi
    toplam = sum(ws) + ls * (len(metin) - 1)
    Wc, Hc = int(toplam + 8 * ss), int(size * 1.4)
    im = Image.new("L", (Wc, Hc), 0); d = ImageDraw.Draw(im)
    x = 4 * ss
    for c, w in zip(metin, ws):
        d.text((x, 0), c, font=f, fill=255, features=["lnum"]); x += w + ls
    bb = im.getbbox(); im = im.crop(bb)
    im = im.resize((max(1, round(im.width / ss)), max(1, round(im.height / ss))), Image.LANCZOS)
    return np.asarray(im).astype(float) / 255


def altin_yaz(a, alfa, cx, ust, renk_ust, renk_alt, golge=0.55):
    """Altın yazıyı (alfa) cx ortasına, ust satırına bindir: dikey renk geçişi + 1 px alt gölge (fotoğraftaki baskı gibi)."""
    h, w = alfa.shape
    x0 = int(round(cx - w / 2)); y0 = int(round(ust))
    t = np.linspace(0, 1, h)[:, None, None]
    renk = np.array(renk_ust) * (1 - t) + np.array(renk_alt) * t
    out = a.copy()
    # gölge: bir piksel aşağı, hafif yumuşak, koyu bordo
    g = ndi.gaussian_filter(np.pad(alfa, 2), 0.8)[1:-3, 2:-2] * golge  # 1 px aşağı kayık
    bolge = out[y0:y0 + h, x0:x0 + w]
    bolge[:] = bolge * (1 - g[..., None]) + np.array([30, 6, 8]) * g[..., None]
    bolge[:] = bolge * (1 - alfa[..., None]) + renk * alfa[..., None]
    return out


def cizgi_kisalt(orj, temiz, kutu, dis_uc, yeni_boy):
    """Fotoğraftaki çizginin kendisi (orj - temiz farkı) dış ucu sabit kalarak yeni boya sıkıştırılır ve temize eklenir."""
    x0, y0, x1, y1 = kutu
    fark = orj[y0:y1, x0:x1] - temiz[y0:y1, x0:x1]
    n = x1 - x0
    xs = np.arange(yeni_boy)
    # dış uç solda ise: yeni [x0, x0+yeni_boy) ↔ eski [x0, x1); sağda ise yeni (x1-yeni_boy, x1] ↔ eski
    kaynak = xs * (n - 1) / (yeni_boy - 1)
    out = temiz.copy()
    i0 = np.floor(kaynak).astype(int); i1 = np.minimum(i0 + 1, n - 1); t = (kaynak - i0)[None, :, None]
    yeni = fark[:, i0] * (1 - t) + fark[:, i1] * t
    if dis_uc == "sol":
        out[y0:y1, x0:x0 + yeni_boy] += yeni
    else:
        out[y0:y1, x1 - yeni_boy:x1] += yeni
    return out


def paris_to_est(  # 28 Aralık ara sürümü (EST. 2026); kullanılmıyor, geri dönüş için duruyor
        a, rng, harf_kutu, sol, sag, boy_px, renk_ust, renk_alt, agirlik, aralik, kisalt, tane=1.0, esik=28):
    """PARIS ve iki yandaki çizgiyi sil; EST. 2026 yaz; çizgileri içe doğru kısaltıp geri koy.
    harf_kutu: PARIS (x0,y0,x1,y1); sol/sag: çizgi kutuları (x0,y0,x1,y1)."""
    orj = a.copy()
    px0, py0, px1, py1 = harf_kutu
    kap = (min(sol[0], px0) - 6, min(sol[1], py0) - 6, max(sag[2], px1) + 6, max(sag[3], py1) + 6)
    M = yazi_maskesi(a, kap, esik=esik, genis=3)
    t = temizle(a, M, rng, wx=1.0, wy=0.6, tane=tane)
    # çizgiler: dış uç sabit, içe doğru kısalt
    pay = 4
    sk = (sol[0] - pay, sol[1] - pay, sol[2] + pay, sol[3] + pay); gk = (sag[0] - pay, sag[1] - pay, sag[2] + pay, sag[3] + pay)
    t = cizgi_kisalt(orj, t, sk, "sol", sk[2] - sk[0] - kisalt)
    t = cizgi_kisalt(orj, t, gk, "sag", gk[2] - gk[0] - kisalt)
    alfa = yazi_katmani("EST. 2026", boy_px, aralik, agirlik)
    cx = (sol[0] + sag[2]) / 2
    # büyük harfin üstü PARIS'in üstüyle aynı satırda
    t = altin_yaz(t, alfa, cx, py0, renk_ust, renk_alt)
    return t, alfa.shape


# ---- çizgi - zambak - çizgi (emir2) ----
GEO = ROOT / "tools" / "logo2" / "geometri.json"


def zambak_katmani(gen_px, ss=4):
    """Logonun zambağı (gövde + bağ bandı) gen_px genişlikte saydamlık katmanı olarak (librsvg ile ss kat çözünürlükte)."""
    import json, sys
    sys.path.insert(0, str(ROOT / "tools" / "logo")); import svg2png
    g = json.load(open(GEO))
    vb = (594.5, 819.5, 64, 65)   # zambağın özgün görseldeki kutusu (küçük kenar payıyla)
    W = round(gen_px * ss); H = round(W * vb[3] / vb[2])
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{" ".join(map(str, vb))}" width="{W}" height="{H}">'
           f'<path d="{g["ZAMBAK"]}"/><path d="{g["BANT"]}"/></svg>')
    svg2png.render(svg.encode(), "/tmp/_tente_zambak.png", W, H)
    im = Image.open("/tmp/_tente_zambak.png").getchannel("A")
    im = im.crop(im.getbbox())
    im = im.resize((max(1, round(im.width / ss)), max(1, round(im.height / ss))), Image.LANCZOS)
    return np.asarray(im).astype(float) / 255


def ic_uc_y(orj, temiz, kutu, uc):
    """Çizginin iç ucundaki satır (çizgi pikseli farkıyla ağırlıklı): tentenin kavisinde çizgiler hafif eğik."""
    x0, y0, x1, y1 = kutu
    f = np.clip(lum(orj[y0:y1, x0:x1]) - lum(temiz[y0:y1, x0:x1]), 0, None)
    f = f[:, -10:] if uc == "sag" else f[:, :10]
    ys = np.arange(y0, y1)[:, None]
    return float((f * ys).sum() / (f.sum() + 1e-6))


def paris_to_zambak(a, rng, harf_kutu, sol, sag, yazi_gen, renk_ust, renk_alt, tane=1.0, esik=28):
    """PARIS ve iki yandaki çizgiyi sil; ortaya zambak çiz; çizgileri dış uçları sabit, logodaki oranla içe uzatıp geri koy.
    harf_kutu: PARIS (x0,y0,x1,y1); sol/sag: çizgi kutuları; yazi_gen: üstteki CASE DE LUEVRA'nın genişliği (px)."""
    orj = a.copy()
    px0, py0, px1, py1 = harf_kutu
    kap = (min(sol[0], px0) - 6, min(sol[1], py0) - 6, max(sag[2], px1) + 6, max(sag[3], py1) + 6)
    M = yazi_maskesi(a, kap, esik=esik, genis=3)
    t = temizle(a, M, rng, wx=1.0, wy=0.6, tane=tane)
    cx = (sol[0] + sag[2]) / 2
    zgen = .064 * yazi_gen                       # logoda zambak 59 px, yazı 918 px
    ic = .0626 * yazi_gen                         # logoda çizginin iç ucu merkezden 57,5 px
    pay = 4
    sk = (sol[0] - pay, sol[1] - pay, sol[2] + pay, sol[3] + pay); gk = (sag[0] - pay, sag[1] - pay, sag[2] + pay, sag[3] + pay)
    ys = (ic_uc_y(orj, t, sk, "sag"), ic_uc_y(orj, t, gk, "sol"))
    t = cizgi_kisalt(orj, t, sk, "sol", round(cx - ic - sk[0]))
    t = cizgi_kisalt(orj, t, gk, "sag", round(gk[2] - (cx + ic)))
    alfa = zambak_katmani(zgen)
    ym = sum(ys) / 2                              # logoda zambak çizgi eksenine ortalı
    t = altin_yaz(t, alfa, cx, ym - alfa.shape[0] / 2, renk_ust, renk_alt)
    print("zambak", alfa.shape, "merkez", round(cx, 1), round(ym, 1), "çizgi iç uçları", round(cx - ic), round(cx + ic))
    return t, alfa.shape


def kaydet(a, yol):
    Image.fromarray(np.clip(a + 0.5, 0, 255).astype(np.uint8)).save(yol)


def yatay():
    rng = np.random.default_rng(14)
    a = np.asarray(Image.open(REF / "referans-14-giris-son-yatay.png").convert("RGB")).astype(float)
    # Tente: PARIS (704–805 × 243–260), çizgiler 601–673 ve 837–912 (y 250–257)
    # (tente yazısı CASE DE LUEVRA x 511-999)
    a, _ = paris_to_zambak(a, rng, (704, 243, 806, 261), (601, 250, 674, 258), (837, 250, 913, 258), 488,
                           (246, 218, 166), (176, 128, 78))
    tente = a.copy()
    # Paylaşım görseli için: alttaki PARIS de çizgi-zambak-çizgi (krem, alt yazının rengi)
    hk, sl, sg, _, ru, ra, _, _, _ = alt_paris_yatay(a)
    est = paris_to_zambak(a.copy(), rng, hk, sl, sg, alt_yazi_gen(a), ru, ra, tane=0.6)[0]
    # Sayfa için: harflerin çevresinde koyu bir gölge halkası var; maske onu da kapsasın (6 px)
    bant = yazi_maskesi(a, (430, 655, 1080, 778), esik=22, genis=6)
    slogan = yazi_maskesi(a, (495, 785, 1005, 840), esik=22, genis=5)
    # kapının alt kanadı (koyu bant): kasa çizgileri dikey, dikey süreklilik ağır basar
    a = temizle(a, bant, rng, wx=0.35, wy=1.0, tane=0.7)
    # slogan basamakların üstünde ve özgünde zaten karartılıp yumuşatılmış: satır boyunca düz doldurma yeterli
    a = temizle(a, slogan, rng, wx=1.0, wy=0.3, tane=0)
    saksi = np.zeros_like(bant); saksi[500:880, 150:345] = True; saksi[500:880, 1165:1360] = True  # saksılar kaynak olmasın
    a = doku_ekle(a, slogan, bant | saksi, [(d, 0) for d in (-300, 300, -360, 360, -440, 440)], oran=0.45)
    a = tanecik(a, slogan, rng, oran=0.4)
    # düğme: her satır kendi basamağının iki ucundan (bantlar yatay sürer); kenar ve kar dokusu aynı basamağın
    # yandaki kısmından, sönükleştirilerek (çevresi özgünde karartılmış ve yumuşak)
    D = dugme_maskesi(a, (535, 842, 970, 950))
    a = temizle(a, D, rng, wx=1.0, wy=0.03, tane=0)
    a = doku_ekle(a, D, bant | slogan, [(-240, 0), (240, 0)], oran=0.55)
    a = tanecik(a, D, rng, oran=0.4)
    return a, est, tente


def alt_paris_yatay(a):
    """Alttaki (kapının önündeki) PARIS ve çizgileri: bileşenlerden ölçülür."""
    x0, y0, x1, y1 = 540, 732, 970, 770
    L = lum(a[y0:y1, x0:x1]); m = (L - ndi.median_filter(L, size=25)) > 28
    lab, n = ndi.label(m)
    harf, cizgi = [], []
    for i, sl in enumerate(ndi.find_objects(lab)):
        if (lab[sl] == i + 1).sum() < 15: continue
        k = (x0 + sl[1].start, y0 + sl[0].start, x0 + sl[1].stop, y0 + sl[0].stop)
        (cizgi if k[2] - k[0] > 40 else harf).append(k)
    harf_k = (min(k[0] for k in harf), min(k[1] for k in harf), max(k[2] for k in harf), max(k[3] for k in harf))
    cizgi.sort()
    sol, sag = cizgi[0], cizgi[-1]
    v = a[harf_k[1]:harf_k[3], harf_k[0]:harf_k[2]]
    Lv = lum(v); s = Lv > np.percentile(Lv, 80)
    ust = v[: v.shape[0] // 2][s[: v.shape[0] // 2]].mean(0); alt = v[v.shape[0] // 2:][s[v.shape[0] // 2:]].mean(0)
    print("alt PARIS", harf_k, "çizgiler", sol, sag, "renk", ust.round(), alt.round())
    return harf_k, sol, sag, harf_k[3] - harf_k[1], tuple(ust), tuple(alt), 420, 0.2, 12


def alt_yazi_gen(a):
    """Kapının önündeki büyük CASE DE LUEVRA'nın genişliği (paylaşım görselinde alt satırın oranı için)."""
    x0, y0, x1, y1 = 430, 672, 1080, 720   # yalnızca yazı satırı (saksı ve fener ışığı dışarıda)
    L = lum(a[y0:y1, x0:x1]); m = (L - ndi.median_filter(L, size=31)) > 28
    xs = np.nonzero(m.sum(0) > 2)[0]
    print("alt yazı genişliği", x0 + xs.min(), x0 + xs.max())
    return float(xs.max() - xs.min())


def dugme_maskesi(a, kutu, genis=7):
    """Gömülü düğme: açık hap + içindeki koyu yazı + çevresindeki gölge. Delikler doldurulup genişletilir."""
    x0, y0, x1, y1 = kutu
    m = lum(a[y0:y1, x0:x1]) > 150
    m = ndi.binary_closing(m, iterations=4); m = ndi.binary_fill_holes(m)
    lab, n = ndi.label(m); en = np.argmax(ndi.sum(m, lab, range(1, n + 1))) + 1; m = lab == en
    m = ndi.binary_dilation(m, iterations=genis)
    M = np.zeros(a.shape[:2], bool); M[y0:y1, x0:x1] = m
    ys, xs = np.nonzero(M); print("düğme maskesi", xs.min(), ys.min(), xs.max(), ys.max())
    return M


def dugme_sil(a, rng, kutu, rehber_adaylari=None, yasak=None, **k):
    M = dugme_maskesi(a, kutu)
    reh = coklu_rehber(a, M | (yasak if yasak is not None else False), M, rehber_adaylari) if rehber_adaylari else None
    return temizle(a, M, rng, rehber=reh, **k)


def dikey():
    rng = np.random.default_rng(13)
    a = np.asarray(Image.open(REF / "referans-13-giris-son-dikey.png").convert("RGB")).astype(float)
    # Tente: PARIS (452–571 × 410–430), çizgiler 335–433 ve 589–689 (y 419–429)
    # (tente yazısı CASE DE LUEVRA x 278-748)
    a, _ = paris_to_zambak(a, rng, (452, 410, 572, 431), (335, 419, 434, 430), (589, 419, 690, 430), 470,
                           (250, 226, 172), (182, 132, 80))
    tente = a.copy()
    # Islak taş: yansımalar dikey çizgiler. Doku aynı sütundan, yazısız bir satırdan alınır (dikey kaydırma).
    U = np.zeros(a.shape[:2], bool)
    for kutu in ((410, 1128, 620, 1195), (212, 1186, 812, 1298), (212, 1302, 812, 1370)):
        U |= yazi_maskesi(a, kutu, esik=22, genis=5)
    D = dugme_maskesi(a, (250, 1378, 775, 1494))
    basamak = np.zeros_like(U); basamak[:1172] = True  # basamak ve kar kenarı taşa kaynak olmasın
    adaylar = [(0, d) for d in (-48, 48, -96, 96, -144, 144, -192, 192, -240)] + [(x, d) for x in (-36, 36) for d in (-48, 48, -96, 96)]
    reh = coklu_rehber(a, U | D | basamak, U, adaylar)
    a = temizle(a, U, rng, rehber=reh, wx=0.5, wy=1.0, tane=0.35)
    # düğme: yazılar temizlendikten sonra üstteki taştan (aynı sütunlar), olmazsa yanlardan
    reh = coklu_rehber(a, D, D, [(0, -100), (0, -150), (0, -200), (-260, 0), (260, 0)])
    a = temizle(a, D, rng, rehber=reh, wx=0.6, wy=1.0, tane=0.3)
    return a, tente


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    y, yest, _ = yatay()
    kaydet(y, OUT / "temiz-yatay.png"); kaydet(yest, OUT / "temiz-yatay-est.png")
    d, _ = dikey()
    kaydet(d, OUT / "temiz-dikey.png")
    print("tamam:", OUT)


if __name__ == "__main__":
    main()
