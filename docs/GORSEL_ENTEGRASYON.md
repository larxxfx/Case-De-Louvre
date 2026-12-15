# Ürün görseli entegrasyonu

Marka sahibi bütün katalog ürünlerinin yeni görsellerini hazırlıyor. Bu belge, görseller geldiğinde siteyi baştan kurmadan
nasıl alınacaklarını anlatır. Ürün adı, fiyat, stok, koleksiyon ve ürün kimliği (slug) bu süreçte **değişmez**; yalnızca
görsel dosyaları ve onlara ait `manifest.json` değişir.

## Katalog veri yapısı

| Ne | Nerede |
|---|---|
| Ürün listesi (sahibin 22 ürünü) | `src/data/catalog.mjs` → `list` (koleksiyona göre adlar) |
| Tedarikçi ürünleri (91) | `src/data/iqase.json` (kod, ad, koleksiyon, tür) |
| Doğrulanmış fiyat / stok / Shopier | `src/data/catalog.mjs` → `verified` (bilinmeyen `null`, tahmin yazılmaz) |
| Ürün kimliği | `slug`: addan türetilir (`Pink Crystal Case` → `pink-crystal-case`); aynı ad iki koleksiyondaysa koleksiyon eklenir |
| Görseller | `src/assets/products/<slug>/photos/NN-<genişlik>.{avif,webp,jpg}` + `manifest.json` |
| 360° kareler | `src/assets/products/<slug>/360/` (yalnızca gerçek 36/72 karelik çekim; şu an hiçbir üründe yok) |
| Showroom kesimleri | `src/assets/showroom/` (`tools/prepare_showroom.py`, tedarikçi görsellerinden) |

Güncel envanter: [`docs/katalog-envanter.csv`](katalog-envanter.csv). Yeniden üretmek için:
`node tools/katalog_envanter.mjs --csv > docs/katalog-envanter.csv`
(113 ürün: 22 sahip, 91 tedarikçi; sahip görselleri 458 px, tedarikçi görselleri 720 px kare).

## Görseller sitede nasıl gösterilir

- Ürün kartı, döner vitrin, Hediye Seçkisi: kare kutu. Kare görsel kutuyu doldurur; **kare olmayan görsel otomatik olarak
  kırpılmadan sığdırılır** (`sigdir` sınıfı, `object-fit: contain`).
- Ürün sayfası galerisi ve büyütme: her zaman bütün görsel (`contain`).
- Her görsel AVIF, WebP ve JPEG olarak, `srcset`/`sizes` ile ekrana uygun genişlikte gelir; ilk ekrandakiler hariç
  tembel yüklenir. Küçük görsel büyütülmez (genişlik, kaynağın kendisini aşmaz).

## Görseller geldiğinde

1. **Rapor (dosyalara dokunmaz):**
   ```
   python3 tools/import_gorseller.py <gelen-klasör> --rapor rapor.md --karsilastirma karsilastirma.jpg
   ```
   Dosya ya da klasör adı ürünün slug'ı, tedarikçi kodu (`C-52`, `c52_arka`) ya da ürün adı olabilir; bir klasör bir
   ürünle eşleşiyorsa içindeki bütün dosyalar o ürüne aittir. Rapor şunları listeler: eşleşmeyen dosyalar, birden çok
   ürüne uyan adlar, yinelenen / neredeyse aynı görseller (farklı ürünlere eşleşmişse HATA), düşük çözünürlük
   (< 800 px HATA, < 1200 px uyarı), aşırı oran, bulanıklık şüphesi, yeni görseli olmayan ürünler.
   `karsilastirma.jpg` her ürünün sitedeki mevcut görselini ve yeni görsellerini yan yana gösterir: **eşleşme gözle onaylanır.**
2. **Hatalı eşleşmeler düzeltilir** (dosya adı düzeltilir ya da dosya çıkarılır), rapor yeniden alınır.
3. **Hazırlık:** `python3 tools/import_gorseller.py <gelen-klasör> --uygula`
   Hatasız görseller **değiştirilmeden** `incoming/yeni/<slug>/` altına kopyalanır; özgün ad, boyut ve SHA-256
   `docs/gorsel-kaynaklari.json` dosyasına yazılır. Dolu bir hazırlık klasörünün üzerine yazılmaz.
   Sahibin ilk 22 ürünü onaylı görselleriyle korunur; yeni görselleri yalnızca `--sahip` ile ayrıca alınır.
4. **Siteye hazırlama:** `python3 tools/prepare_products.py --src incoming/yeni <slug> ...`
   (1600/1000/600 px AVIF/WebP/JPEG; küçük görsel büyütülmez). Showroom kesimleri gerekiyorsa `tools/prepare_showroom.py`.
5. **Denetim:** `node tools/build.mjs && node tools/check.mjs && node tests/gorsel.e2e.cjs && node tests/quality.audit.cjs`
   `gorsel.e2e.cjs` telefon / iPad / masaüstünde her ürün görselinin yüklendiğini, kendi ürününe bağlı olduğunu,
   kırpılmadığını ve büyütülüp bulanıklaşmadığını denetler (CI'de de çalışır).
6. **Yayın:** ayrı dal, PR, önizleme (Cloudflare) ve sahibin onayı. Onaysız görsel yayına alınmaz.

Orijinal dosyalar: `incoming/` git'e girmez (boyut). Kalıcı kopya sahibin kendi arşivindedir; depoda kaynağı
`docs/gorsel-kaynaklari.json` (ad + SHA-256) kanıtlar. Eski görseller git geçmişinde kalır.
