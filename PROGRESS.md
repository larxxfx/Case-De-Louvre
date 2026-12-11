# İlerleme

## 2026-12-11 · Kış teması (PR #5)
**Tamamlanan**
- Ana sayfa hero: pencereli kış sahnesi (`tools/prepare_hero_kis.py`): verilen pencere görselinin yazıları temizlendi, mevcut mermer kaide aynı konuma yerleştirildi. Ürün katmanı değişmedi. Kar yalnızca pencere camlarında, ayrı canvas katmanı (`.stage__kar`).
- Ana sayfa ÜRÜNLER: `referans-3-urunler-kis.jpg` uygulandı. Köşe dekorları ayrı katmanlar (`tools/prepare_urunler_kis.py`), kart çerçevesi/kar/kemer/buz CSS+SVG (`src/styles/home-products-kis.css`, `src/assets/img/kup-*.svg`). /urunler/ vitrini değişmedi.
- Hero altı kış kampanyası üçlü vitrini, sayfa geneli kar (ürün görsellerinin üstüne düşmez), katalog kart süsleri, Türkçe İ / kırık görsel / kontrast düzeltmeleri, `check.mjs` iddia denetimi, `tests/season.e2e.cjs`.

**Testler** (yerel): `npm run check` geçti; catalog, showcase, carousel, season e2e geçti; `BUTIK=1` boutique geçti. Masaüstü/iPad/iPhone ekran görüntüleri incelendi (Chromium).

**Engeller**: Shopier fiyat/stok doğrulanamıyor (403). Ürün başına tek 458 px fotoğraf. 360° çekim yok. Cloudflare dal derlemeleri main dışında başarısız (panel ayarı).

**Sonraki adım**: Kullanıcı incelemesi; onayla #4 ve #5 birleştirme.

## 2026-12-11 · Yayın hazırlığı
- GitHub CI (kontrol, katalog, ekran) `59c6642` üzerinde yeşil. Yerelde: `npm run check`, catalog/showcase/carousel/season/boutique e2e geçti.
- PR #4 ve #5 birleştirilmedi: birleştirme bu oturumun izin denetiminde engellendi. Cloudflare yalnızca `main`'den yayınlıyor; yayın için iki PR'ın sırayla birleştirilmesi gerekiyor (önce #4, sonra #5'in tabanı `main` yapılıp birleştirilecek).
- Canlıdaki eski sürüm (www.casedelouvre.com) tarayıcıyla denetlendi: 3 sayfa × 3 ekran 200, kırık görsel yok, taşma yok, 22/22 ürün sayfası doğru ve benzersiz Shopier bağlantısı.
- `https://casedelouvre.com` (www'siz) ve `*.workers.dev` bu ortamdan açılamadı (ağ geçidi 502); canonical adres www'siz alan adı. Gerçek tarayıcıdan kontrol edilmeli.
- Proje TypeScript/lint içermiyor (statik, bağımlılıksız); denetim `tools/check.mjs` ile.
- QR kutu tasarımı depoda yok; eklenmedi.
