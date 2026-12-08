# Case De Louvre

Case De Louvre premium IQOS İluma kılıfları için tanıtım sitesi. Satış ve ödeme sitede yoktur; her ürün ve düğme Shopier'e (<https://www.shopier.com/casedelouvre>) gider.

Tasarım kaynağı: `design/reference/` içindeki iki referans görsel. Site bu tasarımların birebir koda dökülmüş hâlidir.

## Yapı

```
src/
  data/site.mjs          Tüm metinler, ürünler ve Shopier bağlantıları (tek yer)
  components/            header, hero, features, collections, order-steps,
                         shopier-banner, footer (+ icons, monogram, util)
  styles/                Bileşen başına bir CSS dosyası, tokens.css = renk/yazı
  assets/fonts/          Newsreader + Cormorant Garamond (SIL OFL, yerel)
  assets/img/            AVIF / WebP / JPEG, birden çok genişlikte
  page.mjs               Sayfa iskeleti, SEO meta, JSON-LD
  menu.js                Mobil menü (küçük, bağımsız)
  static/                robots.txt, _headers (Cloudflare güvenlik/önbellek başlıkları)
tools/
  build.mjs              src -> dist (bağımlılık yok, Node 20+)
  check.mjs              Metin, dosya, alt metin, bağlantı, SEO ve "ödeme yok" denetimi
  shots.cjs              Masaüstü / iPad / iPhone ekran görüntüleri (Playwright)
  prepare_assets.py      Referans görsellerden ürün fotoğraflarını kırpar, yazıları temizler
```

## Komutlar

```sh
node tools/build.mjs          # dist/ üretir
node tools/check.mjs          # derlenmiş siteyi denetler
node tools/shots.cjs shots    # ekran görüntüleri (Chromium emülasyonu)
python3 tools/prepare_assets.py   # görselleri yeniden üretir (Pillow, numpy, opencv)
SITE_URL=https://alan-adi/ node tools/build.mjs   # canonical ve og:url ile
```

## Ürün eklemek / Shopier bağlantısı

`src/data/site.mjs` içindeki `products` listesine ürün ekleyin; `shopierUrl` alanına o ürünün Shopier sayfa adresini yazın. Şu an ürün sayfası adresleri bilinmediği için üç ürün de mağaza ana sayfasına gidiyor; `tools/check.mjs` bunu uyarı olarak gösterir.

## Yayın

`dist/` klasörü düz statik sitedir. Cloudflare Pages için: derleme komutu `node tools/build.mjs`, çıktı klasörü `dist`.
