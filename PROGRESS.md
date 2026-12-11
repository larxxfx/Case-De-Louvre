# İlerleme

## 2026-12-11 · Kış teması (PR #5)
**Tamamlanan**
- Ana sayfa hero: pencereli kış sahnesi (`tools/prepare_hero_kis.py`): verilen pencere görselinin yazıları temizlendi, mevcut mermer kaide aynı konuma yerleştirildi. Ürün katmanı değişmedi. Kar yalnızca pencere camlarında, ayrı canvas katmanı (`.stage__kar`).
- Ana sayfa ÜRÜNLER: `referans-3-urunler-kis.jpg` uygulandı. Köşe dekorları ayrı katmanlar (`tools/prepare_urunler_kis.py`), kart çerçevesi/kar/kemer/buz CSS+SVG (`src/styles/home-products-kis.css`, `src/assets/img/kup-*.svg`). /urunler/ vitrini değişmedi.
- Hero altı kış kampanyası üçlü vitrini, sayfa geneli kar (ürün görsellerinin üstüne düşmez), katalog kart süsleri, Türkçe İ / kırık görsel / kontrast düzeltmeleri, `check.mjs` iddia denetimi, `tests/season.e2e.cjs`.

**Testler** (yerel): `npm run check` geçti; catalog, showcase, carousel, season e2e geçti; `BUTIK=1` boutique geçti. Masaüstü/iPad/iPhone ekran görüntüleri incelendi (Chromium).

**Engeller**: Shopier fiyat/stok doğrulanamıyor (403). Ürün başına tek 458 px fotoğraf. 360° çekim yok. Cloudflare dal derlemeleri main dışında başarısız (panel ayarı).

**Sonraki adım**: Kullanıcı incelemesi; onayla #4 ve #5 birleştirme.
