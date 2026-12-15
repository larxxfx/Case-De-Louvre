# CASE DE LUEVRA

Depo adı tarihsel olarak `Case-De-Louvre`; marka adı CASE DE LUEVRA. Yeni logo dosyaları: `design/brand/` (SVG ve PNG).


Case De Louvre premium IQOS İluma kılıfları için tanıtım sitesi. Satış ve ödeme sitede yoktur; her ürün ve düğme Shopier'e (<https://www.shopier.com/casedelouvre>) gider.

Tasarım kaynağı: `design/reference/` içindeki iki referans görsel. Site bu tasarımların birebir koda dökülmüş hâlidir.

## Yapı

```
src/
  data/site.mjs          Ana sayfa metinleri ve Shopier bağlantıları
  data/catalog.mjs       22 ürün, koleksiyonlar, doğrulanmış fiyat/stok/bağlantı (verified)
  pages/                 entrance (/ giriş ekranı), home (/magaza/), catalog (/urunler/), product (/urunler/<adres>/)
  layout.mjs             Ortak sayfa iskeleti, SEO meta, JSON-LD
  lib/media.mjs          Ürün fotoğraflarını ve 360° karelerini klasörden okur
  components/            header, hero, features, collections, order-steps,
                         shopier-banner, footer, catalog (+ icons, monogram, util)
  styles/                Bileşen başına bir CSS dosyası, tokens.css = renk/yazı
  assets/fonts/          Newsreader + Cormorant Garamond (SIL OFL, yerel)
  assets/img/            AVIF / WebP / JPEG, birden çok genişlikte
  assets/products/<adres>/photos/  Ürün fotoğrafları (prepare_products.py üretir)
  assets/products/<adres>/360/     360° kareler: frame-001.webp … (36 veya 72)
  scripts/               menu.js, catalog.js (filtre/arama/sıralama),
                         gallery.js (galeri + büyütme), viewer360.js (360° görüntüleyici)
  static/                robots.txt, _headers (Cloudflare güvenlik/önbellek başlıkları)
tools/
  build.mjs              src -> dist (bağımlılık yok, Node 20+)
  check.mjs              Metin, dosya, alt metin, bağlantı, SEO ve "ödeme yok" denetimi
  shots.cjs              Masaüstü / iPad / iPhone ekran görüntüleri (Playwright)
  prepare_assets.py      Referans görsellerden ana sayfa görsellerini kırpar, yazıları temizler
  prepare_products.py    Ürün fotoğrafları ve 360° kareleri -> AVIF/WebP/JPEG
tests/
  catalog.e2e.cjs        Katalog, filtre, detay, galeri, 360° tarayıcı testi
  make_fixtures.py       Yalnızca test için sentetik görseller (siteye girmez)
```

## Komutlar

```sh
node tools/build.mjs          # dist/ üretir
node tools/check.mjs          # derlenmiş siteyi denetler
node tools/shots.cjs shots    # ekran görüntüleri (Chromium emülasyonu)
node tests/catalog.e2e.cjs    # katalog + 360° testi (Playwright, Pillow)
node tests/showcase.e2e.cjs   # ana sayfa vitrini (önce node tools/build.mjs)
node tests/viewer360.perf.cjs  # 360° motoru: 36/72 kare akıcılık, yavaş ağ, bozuk kare (sentetik test kareleri)
node tests/entrance.e2e.cjs     # giriş ekranı → /magaza/ akışı, geri tuşu, derin bağlantılar (önce node tools/build.mjs)
node tests/season.e2e.cjs       # kış teması: kampanya vitrini, kar ürün görsellerinin üstüne düşmüyor (önce node tools/build.mjs)
node tests/carousel.e2e.cjs     # /urunler/ model vitrini: model ayrımı, sürükleme, klavye, Shopier bağlantıları (önce node tools/build.mjs)
node tests/boutique.e2e.cjs     # /butik/ dijital butik: kamera hareketi, salonlar, ürüne yaklaşma, Shopier bağlantıları (önce node tools/build.mjs)
node tests/quality.audit.cjs    # kalite kapısı: tüm sayfalar × 5 cihaz; taşma, kırık/bozuk görsel, konsol/ağ hatası, CLS, başlık–dekor çakışması, azaltılmış hareket (önce node tools/build.mjs)
node tests/deneyim.e2e.cjs      # /deneyim/ kart teslimi prototipi: aynı ürün görseli hero'dan kendi kartına, metin çakışması yok, azaltılmış hareket (önce DENEYIM=1 node tools/build.mjs; yayına girmez)
node tests/a11y.e2e.cjs          # erişilebilirlik: axe-core WCAG 2.2 AA, tüm sayfalar × iPhone 15 ve masaüstü (önce npm install --no-save playwright@1 axe-core@4.14.1 ve node tools/build.mjs)
python3 tools/prepare_assets.py   # görselleri yeniden üretir (Pillow, numpy, opencv)
python3 tools/prepare_kumas_gl.py  # yaşayan kumaş: design/kumas/bordo-kadife-kaynak.png → src/assets/kumas/kadife-*, giriş perde maskeleri giris-{yatay,dikey}-perde.png
python3 tools/prepare_giris_sahne.py  # giriş ekranı (/): design/reference/referans-5-giris-cihazlar.png (maket) → yazıları temizlenmiş yatay/dikey sahne src/assets/img/giris-{yatay,dikey}-*, paylaşım görseli giris-og-1200.jpg (geçici, düşük çözünürlüklü kaynak)
python3 tools/prepare_hero_kis.py  # hero kış sahnesi + kaideye CASE DE LOUVRE yazısı: incoming/giris/pencere-kaide.png → art-kaide-kis-*
python3 tools/prepare_urunler_kis.py  # ana sayfa ÜRÜNLER köşe dekorları
python3 tools/prepare_season.py   # kış kampanyası üçlü vitrini: incoming/kis/ → src/assets/img/kis-* (yalnızca kırpma/sıkıştırma)
python3 tools/prepare_art.py      # ChatGPT arka plan görselleri: incoming/art/ → src/assets/img/art-* (yalnızca kırpma/sıkıştırma)
node tools/build.mjs                       # canonical/og:url: https://casedelouvre.com/ (SITE_URL ile değişir, SITE_URL="" kapatır)
```

## Ürün bilgisi (fiyat, stok, Shopier bağlantısı)

Ürün adları ve koleksiyonları `src/data/catalog.mjs` içinde. Fiyat, stok, açıklama, malzeme ve ürünün Shopier adresi **yalnızca Shopier'de doğrulandıktan sonra** `verified` nesnesine ürün adresine göre yazılır:

```js
export const verified = {
  "cognac-brown-leather-pouch": { price: 1450, stock: "in", shopierUrl: "https://www.shopier.com/...", description: "..." },
  "soft-purple-case": { stock: "out" },
};
```

Bilinmeyen alan boş kalır ve sitede dürüstçe gösterilir: "Fiyat Shopier’de", "Güncel stok Shopier’de", sipariş düğmesi mağaza ana sayfasına gider. `stock: "out"` olan ürün katalogda görünür, sipariş düğmesi devre dışıdır. Sitede sepet veya ödeme yoktur. `tools/check.mjs` eksik bilgileri uyarı olarak listeler.

## Ürün fotoğrafları ve 360°

1. Fotoğrafları `incoming/products/<adres>/` içine koyun (ad sırasıyla gösterilir; ilk fotoğraf kapaktır).
2. 360° çekim varsa kareleri `incoming/products/<adres>/360/` içine koyun: **36 veya 72 kare**, aynı boyutta, dönüş yönünde ad sırasıyla.
3. `python3 tools/prepare_products.py` (veya yalnızca bir ürün: `python3 tools/prepare_products.py <adres>`), ardından `node tools/build.mjs`.

Fotoğraflar 1600/1000/600 px AVIF, WebP ve JPEG olarak; 360° kareleri 1200 px ve telefon için 640 px WebP olarak üretilir. Görseller yalnızca küçültülür ve sıkıştırılır. 360° alanı kareler eksiksizse kendiliğinden açılır; gerçek çekim yoksa "Yakında" gösterilir, tek fotoğraf döndürülerek 360° gibi gösterilmez. `incoming/` depoya girmez.

### 360° çekim rehberi

- Ürün dönen tablanın (ya da açı işaretli düz zeminin) ortasında; **kamera sabit** (tripod veya sabitlenmiş telefon). Açı, uzaklık, odak ve yakınlaştırma çekim boyunca değişmez.
- Tam tur: her karede aynı yöne **10° → 36 kare** ya da **5° → 72 kare**. Kareler çekiliş sırasıyla adlandırılır.
- Işık ve arka plan sabit, flaş yok. Mat yüzeyler daha temiz döner; simli/parlak modellerde yansıma oynar.
- Kareler `incoming/products/<adres>/360/` içine konur; eksik ya da fazla karede derleme uyarı verir ve 360° açılmaz. Ara açı üretilmez.

### Ana sayfa vitrini

Vitrin iki katmandır: arka planda boş mermer kaide (`art-kaide*`), üstünde kaideden hafifçe yukarıda duran gerçek ürün (`src/components/hero.mjs`, `src/scripts/showcase.js`). Ürün `site.mjs` → `hero.showcase.slug` ile seçilir; kareleri `src/assets/products/<slug>/` altındadır:

- `360/frame-001…036|072.webp` varsa vitrin gerçek 360° görüntüleyicidir.
- Yoksa `aci/frame-00N.webp` (elde çekilmiş gerçek açılar; şu an ön + yan) arasında sürükleyerek geçilir. Arayüz bunu "2 gerçek açı · 360° çekim yakında" diye açıkça yazar.
- `python3 tools/prepare_showcase.py`: `incoming/angles/` fotoğraflarından ürünü ölçülen kenarlarından ayırır (arka plan saydam); ürünün pikselleri değişmez.
- Vitrin için 360° kareleri düz, tek renk bir zeminde çekilmeli; ürün kaideye ayrı katman olarak oturtulacağı için zeminin ayrılabilmesi gerekir.

## Yayın

`dist/` klasörü düz statik sitedir; sunucu kodu, sepet, ödeme ve gizli anahtar yoktur.

Cloudflare Pages (Workers & Pages → Create → Pages → GitHub deposunu bağla):

| Ayar | Değer |
|---|---|
| Üretim dalı | `main` |
| Derleme komutu | `node tools/build.mjs` |
| Çıktı klasörü | `dist` |
| Ortam değişkeni `NODE_VERSION` | `22` |
| Ortam değişkeni `SITE_URL` | gerekmez (varsayılan `https://casedelouvre.com/`); başka adreste yayınlanacaksa o adres |

- Derleme `dist/404.html`, `robots.txt` (Sitemap satırıyla), `sitemap.xml` ve `_headers` (CSP, X-Frame-Options, nosniff, varlık önbelleği) üretir. 404.html sayesinde bilinmeyen adresler ana sayfayı değil 404 kodunu döndürür.
- Önizleme dalları da aynı ayarla derlenir; canonical adresleri yine casedelouvre.com'u gösterir, bu yüzden arama motorları önizlemeyi kopya saymaz.
- Alan adı (`casedelouvre.com`) Pages projesinin Custom domains bölümünden bağlanır; bu DNS değişikliğidir ve marka sahibinin onayıyla yapılır.

## Sezon teması (kış)

Kış teması geçici bir katmandır: `src/data/season.mjs` içinde `aktif: false` yapılırsa (ya da derleme `SEZON=kapali node tools/build.mjs` ile çalıştırılırsa) hero metni, düğmesi ve görünümü normal tasarıma döner; sezon CSS'i (`src/styles/season-kis.css`) sayfaya hiç eklenmez.

## Instagram görselleri

`pazarlama/instagram/`: ChatGPT görsellerinden kesilen 4:5 gönderiler (`-kaynak.png` kesitin kendisi, `-1080x1350.jpg` Instagram boyutu). Siteye dahil değildir.
