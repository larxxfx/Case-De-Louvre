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

## 2026-12-12 · Giriş ekranı, /magaza, hero kaide yazısı, responsive
**Tamamlanan**
- `/` artık mağaza giriş ekranı (`src/pages/entrance.mjs`, `src/styles/entrance.css`, `tools/prepare_entrance.py`). Dikey ekranlarda dikey cephe + altta yazılar; yatay ekranlarda geniş cephe. "MAĞAZAYA GİR" → `/magaza/`.
- Mevcut ana sayfa `/magaza/` altına taşındı; menü, logo ve alt bilgi bağlantıları `/magaza/`'ya gider. `/urunler/` ve ürün adresleri değişmedi.
- Hero: yeni pencere–perde–fener sahnesi, kaideye silindir perspektifinde altın CASE DE LOUVRE yazısı (`tools/prepare_hero_kis.py`). Masaüstünde sahne sağda tam yükseklikte; telefon/tablette ayrı kırpım; telefonda logo küçüldü, ipucu yazısı gizlendi.
- Ürün fotoğraflarının üstündeki çam dalı ve buz sarkıtları kaldırıldı; katalog kartında fotoğraf dışında ince buz kristali.
- Kar: yazılar, düğmeler ve başlık alanında çizilmiyor.
- `tests/entrance.e2e.cjs` eklendi (CI'de).

**Testler**: `npm run check`, `npm test`, showcase, carousel, season, entrance, viewer360 perf, boutique (BUTIK=1) geçti; `npm run shots` güncellendi.

**Canlı (47252fa, PR #6)**: www.casedelouvre.com 5 cihazda doğrulandı. www'siz alan adı DNS'te yanıt vermiyor; canonical/sitemap www adresine çevrildi.

**Sonraki adım**: www'siz alan adının Cloudflare'de www'ye yönlendirilmesi (kullanıcı); fiyat/stok verisi, yüksek çözünürlüklü ürün fotoğrafları, 360° kareler.

## 2026-12-12 · Ürün kartlarında kar detayı
- `tools/prepare_kar_svg.py`: kart üst kenarındaki kar yeniden çizildi (düz ve hafif dalgalı yüzey, köşelerde kalınlaşan ve sarkan birikinti, ön kenarda düzensiz dudak, ince buz sarkıtları, kristal doku, parıltılar, alt gölge); alt köşelerde ince işçilikli buz kristali ve hafif buz pusu.
- Testler: check, carousel, season, entrance, showcase geçti.

## 2026-12-12 · Kış dekoru tüm sayfalarda
- `src/components/season-deco.mjs` (ortak): köşelerde karlı çam dalları, fener, kadife; /magaza/ ÜRÜNLER, /urunler/ ve ürün sayfalarında.
- /urunler/: başlık alanında dallar + fener, döner vitrinde ana sayfadaki kış kartları, ızgara kartlarında üst kenarda kar ve altın çerçeve.
- Ürün sayfası: dallar ve kadife (fener yok, galeriyle çakışmasın), galeri çerçevesinde kar; sayfa yolu "Ana Sayfa" → /magaza/.
- Kış stilleri `assets/kis.css?v=<özet>` tek dosyada (önbellekli); sayfa boyutları sınırın altında.
- Testler: check, npm test, carousel, season, entrance, showcase geçti.

## 2026-12-12 · Yeni kış görselleri, kart köşe dekoru
- Giriş ekranı: yatayda kadife perdeli/çam ağaçlı cephe (yazılar kapının önünde ortada, görsele işlenmiş yazı temizlendi), dikeyde kırmızı halılı cephe; kar daha yoğun (`tools/prepare_entrance.py`).
- /urunler/ ve ürün sayfası kartları: üstteki kar kaldırıldı (son talimat); kart gövdesinin sağ alt köşesinde gerçek fotoğraf dokusunda karlı çam ve kırmızı meyve (fotoğrafın dışında). Galeri çerçevesinde ince altın köşe detayları.
- Hakkımızda bölümünde köşe dalları. Ana sayfa ÜRÜNLER vitrini (onaylı referans) değişmedi.
- Testler: check, npm test, carousel, season, entrance, showcase, viewer360 perf, boutique geçti. Gizli bilgi taraması temiz.

## 2026-12-12 · Hero kaide: CL monogram kakma
- Kaidenin ön yüzündeki "CASE DE LOUVRE" yazısı kaldırıldı; yerine ortada CL monogramı (sitenin logosu), iki yanda ince altın çizgiler, altta küçük fleur-de-lis — şampanya altını kakma, silindir perspektifine sarılmış (`tools/prepare_hero_kis.py`, maskeler `tools/render_ornaments.mjs`).
- Alt kenar şeridi denendi, kaidenin sol altı kadifenin arkasında kaldığı için asimetrik durduğundan kullanılmadı.
- Testler: check, showcase, season, entrance geçti. PR açıldı, birleştirilmedi (kullanıcı talimatı).

## 2026-12-12 · Kaide defne dalları, hero çakışması, sıralama, ince kar, IQOS/ILUMA metinleri
- Kaide: CL monogramı + iki yanda defne dalları + fleur-de-lis + alt kenara yakın bronz-altın şerit (silindir perspektifinde kakma; `tools/prepare_hero_kis.py`).
- Hero: masaüstü/tablette sahne üst bölümün altından başlıyor; ürün kılıfı 1024–1920 px'te logoyla çakışmıyor (ölçüldü). "Sürükleyerek inceleyin" ipucu ürünün solunda.
- Ana sayfa sırası: hero → ürünler → Yılbaşı'na Özel → koleksiyonlar → Hakkımızda → nasıl sipariş → Shopier → alt bilgi.
- Kart karı: beyaz dalgalı şerit yerine kenarda ince, kesintili kar tozu (`tools/prepare_kar_svg.py`).
- Metinler: sayfa başlığı "Premium IQOS Kılıfları"; kartlarda cihaz modeli tekrarı kaldırıldı (uyumluluk sekmelerde/filtrelerde ve ürün detayında); alt bilgi yasal metni yeniden yazıldı ve okunurluğu artırıldı.
- Testler: check, catalog, carousel, showcase, season, entrance geçti. PR açıldı, birleştirilmedi.

## 2026-12-12 · Hero kaide: referans kaide birebir
- Önceki çizim yöntemiyle yapılan kaide (defne dalları SVG/kabartma) bırakıldı. Kullanıcının referans kaidesi (CL monogramı, defne dalları, fleur-de-lis, altın taban) referans görselden olduğu gibi kesilip (GrabCut + dışbükey zarf) sahnedeki eski kaidenin yerine yerleştirildi; üstündeki referans ürün temizlendi (sitedeki gerçek ürün katmanı orada durur), eski kaidenin kalan kenarları kadifeyle dolduruldu, temas gölgesi eklendi (`tools/prepare_hero_kis.py`).
- Ürün katmanı yeni kaidenin üst yüzeyine göre konumlandı; logo ile çakışma 1024–1920 px ve telefon/dikey iPad'de ölçüldü, yok. Altın taban hero'nun alt koyulaştırmasında kaybolmuyor.
- Test sunucularına `.css` içerik türü eklendi (harici kış stil dosyası testlerde de yüklenir; showcase testi bunu yakaladı).
- Testler: check, npm test, showcase, season, entrance, carousel, boutique geçti. PR #12.ye eklendi, birleştirilmedi.

## 2026-12-12 · "Her Sipariş, Özel Bir Sunum" bölümü
- Ana sayfaya Hakkımızda ile "Nasıl sipariş verilir?" arasına eklendi (`src/components/presentation.mjs`, `src/styles/presentation.css`).
- Sol: referanstaki gerçek ambalaj fotoğrafı olduğu gibi (`tools/prepare_sunum.py`: menü şeridi kırpıldı, sağdaki yazılar temizlendi, telefon/dikey için yalnızca ambalaj kırpımı). Sağ: gerçek HTML başlık/metin, aynı ölçü ve 1.4 çizgi kalınlığında üç SVG altın ikon, dikey altın ayırıcılar; daire/rozet yok.
- Ekranlar: 1774 (referansla yan yana), 1440, iPad yatay/dikey, iPhone 15, iPhone SE; taşma yok.
- Testler: check, npm test, showcase, season, entrance, carousel geçti. PR açıldı, birleştirilmedi.

## 2026-12-12 · Ürün sayfası "360° Yakında" kaidesi
- Ana sayfadaki referans kaide (CL monogramı, defne dalları, fleur-de-lis, altın taban) ürün sayfalarındaki "Yakında" kutusunun düz kaidesinin yerine kondu (`tools/prepare_kaide_urun.py` → `art-kaide-sus-*`). Tablette metin kaideyle çakışmasın diye sütun daraltıldı.
- Testler: check, npm test geçti. PR açıldı, birleştirilmedi.
## 2026-12-12 · Hero sabit ürün, IQOS etiketi, Prime kartı
- Hero: 360°/açı görüntüleyici, sürükleme ve "sürükleyerek inceleyin" ipucu kaldırıldı; ürün gerçek fotoğrafıyla kaidenin üstünde sabit, daha büyük (anchor height 520). Logo ile çakışma ölçüldü, yok. Ana sayfadan viewer360.js çıkarıldı (ürün sayfalarında gerçek 360 için kalıyor).
- Kaidenin altındaki etiket "IQOS" (telefonda iki yanda altın çizgi); vitrin ürün adı "Ekose desenli IQOS kılıfı".
- Koleksiyonlar: Prime kartı başlığı "IQOS Prime"; görsel aynı gerçek Midnight Black kılıf, ışık/netlik artırıldı.
- Shopier alanı: daha yüksek çözünürlüklü gerçek kaynak yok (mevcut 1113×198 kaynağın tamamı); gerçek fotoğraf gerekli.
- tests/showcase.e2e.cjs sabit ürün için yeniden yazıldı. Testler: check, npm test, showcase, season, entrance, carousel, viewer360 perf geçti.

## 2026-12-12 · Referans: IQOS Prime kartı, Shopier görseli, önbellek
- Koleksiyonlar "IQOS Prime" kartı ve Shopier alanı görseli kullanıcının referans tasarımından olduğu gibi (`tools/prepare_koleksiyon.py`; kart görselindeki yazılar temizlendi). Shopier görseli masaüstünde solda, tablet/telefonda üstte.
- Görsel adreslerine içerik özeti eklendi (`?v=...`, tools/build.mjs): aynı adla güncellenen görseller telefonda eski hâliyle kalmıyor (önceki sorun buydu). check.mjs sürüm parametresini yok sayar.
- Testler: check, npm test, showcase, season, entrance, carousel geçti. PR açıldı; kullanıcı onayı olmadan yayınlanmayacak.

## Hero ürünü tam görsel; footer'dan ILUMA kaldırıldı (13 Aralık 2026)
- Hero vitrin ürünü artık referans görseldeki (incoming/koleksiyon/referans.png) ekose kılıfın tamamı: yuvarlak üst kapak, yan pencere, alt taban. `tools/prepare_teshir_urun.py` yalnızca silueti keser ve ölçekler; desen ve şekil değişmez. Eski kırpık ön kare ve kullanılmayan ikinci kare kaldırıldı; `src/lib/media.mjs` vitrin için tek kareyi kabul eder.
- Footer yasal metni: "IQOS, Philip Morris Products S.A.’nın tescilli markasıdır" (ILUMA kaldırıldı).

## Prime kartı, küçük kaide, eski ürün, kart taşmaları (13 Aralık 2026)
- Koleksiyonlar: "İluma i Prime" kartı gerçek ürün fotoğrafıyla (Tan Leather Case, İluma i Prime); `prepare_koleksiyon.py` yalnızca kırpar. Referanstaki IQOS cihaz görseli kaldırıldı.
- Hero: kaidenin altındaki "IQOS" yazısı kaldırıldı. Kaide 1040 → 800 px (`prepare_hero_kis.py`); sahnedeki eski büyük kaide kaldırılıp yanları sahnenin kendi kadifesi aynalanarak dolduruldu. Ürün eski düz (minimal) görsele döndü; ANCHOR y 697/577.
- Ürünler döner vitrini: karttaki kar birikintisi ve buz kristalleri kaldırıldı; ad 2 satıra sarılır, küçük punto; arkadaki kartların adı (öndeki kartın altında yarım kalmasın diye) solar (`--uzak`).
- Prime kartı zemini: gri kumaş bordoya boyandı (kıvrımlar korunur); ürün GrabCut maskesiyle ayrılıp hiç değiştirilmedi (`prepare_koleksiyon.py`).

## 14 Aralık 2026 · Giriş ekranı: CASE DE LUEVRA referans tasarımı
- `/` giriş ekranı kullanıcının referans görseline göre yeniden yapıldı: kadife perdeli kemer, kırmızı halı; ortada CL logosu, CASE DE LUEVRA, PARIS, zambak, "Zamansız tasarım, seçkin dokunuş.", köşeleri kesik altın çerçeveli "MAĞAZAYA GİT" (→ /magaza/).
- `tools/prepare_entrance.py`: referanstaki yazılar OpenCV ile temizlenir, sahnenin geri kalanı değişmez; yazılar gerçek HTML, sahne genişliğine bağlı ölçülerle referanstaki konumlarında (ölçülen sapma <%0,5).
- Dikey/kare ekranlar: sahne ekranı doldurur. Yatay ekranlar: sahne tam yükseklikte ortada, yanlarda bordo kadife. Telefon yatayda sahne en az 520 px; düğme ilk ekranda.
- Testler: check, npm test, entrance (10 cihaz: iPhone SE/15/yatay, Pixel 7, Galaxy Tab S4, iPad dikey/yatay, laptop, 1440, 1920), showcase, carousel, season, viewer360 perf, boutique, kalite kapısı geçti. Gerçek cihazda Safari testi yapılmadı.
- Açık konu: "PARIS" referansta olduğu için kondu; creative-system belgesi PARIS eklenmemesini söylüyor. Sitenin diğer sayfaları hâlâ "Case De Louvre".

## 14 Aralık 2026 · Marka adı: CASE DE LUEVRA
- Sitedeki tüm "Case De Louvre / CASE DE LOUVRE" metinleri CASE DE LUEVRA oldu: başlık logosu (alt satır taslağa göre PARIS), mobil menü, alt bilgi ve yasal metin, sayfa başlıkları, meta açıklamaları, og:site_name, JSON-LD (Organization, Brand, ItemList), ürün açıklama şablonu, Hakkımızda, sunum metni ve alt metni, katalog üst etiketi, 404.
- Görseller: ambalaj görselinde (sunum-genis, sunum-kutu) kutu kapağı, iç kapak ve sertifikadaki yazılar CASE DE LUEVRA; iç kapaktaki ve sertifikanın altındaki Louvre piramidi/saray çizimi kaldırıldı. Kış kampanyası "elde" görselindeki filigran CASE DE LUEVRA. Ürün fotoğraflarına dokunulmadı. CL monogramı (favicon, kaide, mühür) aynı kaldı.
- Yeni logo: `design/brand/` (altın, bordo zeminli, koyu; SVG yazı yol olarak, PNG 2x).
- `tools/check.mjs` artık derlenmiş sayfalarda eski marka adını arar (gerçek dış adresler hariç).
- Değişmeyenler (sahibin kararı gerekir): casedelouvre.com alan adı, Shopier mağaza adresi, Cloudflare Worker adı.
- Testler: check, npm test, entrance, showcase, carousel, season, viewer360 perf, boutique, kalite kapısı geçti.

## 21 Aralık 2026 · Mağaza yenileme: giriş görselleri, üçlü vitrin, kumaş uyumu, kargo çubuğu
- Giriş (`/`): marka sahibinin iki yeni görseli (`design/reference/referans-10/11`, `tools/prepare_giris_gorsel.py`). Dikey ekranda dikey, yatay ekranda yatay görsel. Ölçek formülü (`entrance.css`) görseli esnetmeden ekranı doldurur, yalnızca kenarlardan kırpar; tente, marka adı, slogan ve "KOLEKSİYONU KEŞFET" düğmesi her ekranda bütünüyle görünür. Çok geniş/uzun ekranda kenarlar görselin bulanık hâliyle dolar. Düğmenin üstünde gerçek bağlantı → /magaza/.
- /magaza/ hero: tek teşhir görseli yerine üç gerçek ürün kartı (B-4, A-13, C-51), her biri ürün sayfasına gider; kartlar yalnızca transform ile çok yavaş süzülür.
- Yaşayan kumaş (`kumas-gl.js`): bütün sahneler aynı döngü süresi, aynı yön ve duvar saatiyle çalışır (sayfa değişince kumaş aynı ritimle sürer; üst bantlar aynı dalga ayarında). Dokunma/sürükleme sırasında kumaşın durması kaldırıldı (takılma). 60 fps; cihaz yetişemezse eşit aralıklı 30 fps.
- Shopier afişi: leopar desenli görsel yerine A-19 (kırmızı kapitone) ve B-15 (taba dikişli deri) çekimleri (`tools/prepare_promo_urun.py`).
- Koleksiyonlar: Aksesuarlar kartı eklendi (kart toplamı = ürün sayısı, 91). Yılbaşı bölümünün üst etiketi ve düğmesi hero ile tekrar etmesin diye değişti. Sipariş adım numaraları ekran okuyucuda tekrar okunmuyor; "yeni sekmede açılır" notlarından önce boşluk.
- Ücretsiz kargo: ürün sayfasında fiyata göre not ("Bu ürüne X TL daha eklerseniz…"), fiyatı doğrulanmış ürünlerde "Seçimlerime ekle" ve alt kısımda eşiğe kalan tutarı gösteren çubuk (`kargo-bar.mjs`, `kargo.js`; localStorage). Fiyatlar henüz yok, bu yüzden şu an yalnızca genel not görünür. Kargo ücretinin gerçekten sıfırlanması Shopier ayarıdır.
- Açık: shopier.com/casedelouvre "Dükkan sayfası aktif değil" (21 Aralık 2026) — Shopier bağlantıları bu sayfaya gidiyor. Fiyat, teslimat süresi, iade ve ödeme bilgisi sahipten bekleniyor.

- 26 Aralık 2026: sitedeki iletişim e-postası sahibin isteğiyle casedeluevra@gmail.com oldu (altbilgi ve şartlar sayfaları).
