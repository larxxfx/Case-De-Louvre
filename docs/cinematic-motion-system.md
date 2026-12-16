# Case De Louvre — Cinematic Motion & Product Experience System

Bu belge, Case De Louvre'un güncel marka kimliğini koruyarak referans videolardaki ürün sunumu, kumaş hareketi, ışık ve editoryal sayfa akışını uygulamak için kalıcı tasarım ve mühendislik standardıdır.

## 1. Kaynak ve referansların yorumu

Referans videolar birbirinin yerine geçmez; her birinden farklı bir tasarım ilkesi alınır:

1. **Restoran sitesi örneği:** Büyük, gerçek fotoğraflı hero alanı; görsel ve metnin net hiyerarşisi; bölümün tek bir güçlü görsel etrafında kurulması. Case De Louvre'a yalnızca sinematik hero kompozisyonu ve net CTA hiyerarşisi olarak uyarlanır; restoran estetiği veya renkleri alınmaz.
2. **Ürün yörüngesi / ürün vitrini videosu:** Seçili ürünün merkezde büyümesi; çevresindeki ürünlerin perspektif ve derinlik içinde sıralanması; ürün değişince sahnenin ışık/renk atmosferinin de kontrollü değişmesi. Bu, ürün galerisi için ana referanstır.
3. **Lüks moda e-ticaret videosu:** Büyük editoryal tipografi, tam genişlikli kampanya görselleri, ürünün bir moda çekimi nesnesi gibi sunulması ve kumaş/ışık katmanları. Koleksiyon ve marka hikâyesi bölümlerine uyarlanır.
4. **Wake the Beans editoryal sitesi:** Tipografi ile görselin dengeli kullanımı, bölüm bazlı hikâye anlatımı, ürün/nesne fotoğraflarının geniş ve temiz kompozisyonları. Sayfa akışında içerik ritmi ve scroll reveal için referanstır.
5. **Akışkan ışık şeridi / site oluşturma videosu:** Koyu sahnede kıvrılarak ilerleyen, içerik çevresinde ışık izi bırakan organik ışık şeridi. Case De Louvre'da yeşil yerine champagne gold, warm amber ve düşük yoğunluklu bordo yansıma kullanılır. Işık şeridi kumaş animasyonunun yerine geçmez; kumaş sahnesini tamamlayan ayrı bir katmandır.

Referanslar doğrudan kopyalanmaz. Hareket karakteri, kompozisyon ve görsel hiyerarşi markaya özgü biçimde yeniden tasarlanır.

## 2. Mevcut proje mimarisine saygı

Geliştirmeye başlamadan önce güncel `main` dalını ve çalışma ağacını incele. Eski feature branch'leri otomatik olarak temel alma.

Güncel mimaride:
- Site statik HTML/CSS/JS olarak derlenir; `tools/build.mjs` giriş noktasıdır.
- Mağaza ana sayfası `/magaza/`, kök `/` ise giriş ekranıdır.
- Mağaza ana sayfasının sırası: hero → ürün vitrini → sezon kampanyası → koleksiyonlar → hakkımızda → sunum → sipariş adımları → Shopier.
- 22 ürünün doğrulanmış katalog verisi `src/data/catalog.mjs` içindedir.
- Hero sahnesi `src/components/hero.mjs`, ürün carousel'i `src/components/carousel.mjs`, hareket kodları `src/scripts/`, tasarım kuralları `src/styles/` içindedir.
- Mevcut carousel zaten CSS 3D perspektif, drag, klavye ve lazy image decode kullanır. Yeni çözüm bu altyapıyı incelemeden ikinci, çakışan bir carousel yaratmamalıdır.
- Hero şu anda gerçek ürün fotoğrafını sahne görselinden ayrı katmanda gösterir. Ürün bütünlüğü ve mevcut yerleşim korunmalıdır.
- 360° görüntüleyici yalnızca gerçek ve eksiksiz 36/72 kare setiyle çalışır.
- Ödeme ve sipariş Shopier'de kalır; sitede sepet/ödeme oluşturulmaz.

## 3. Görsel sanat yönetimi

Ana palet:
- Deep burgundy / wine
- Dark oxblood
- Champagne gold
- Warm amber
- Ivory / warm cream
- Natural marble

Malzeme dili:
- Bordo kadife ve saten
- Doğal mermer
- İnce metalik altın detaylar
- Gerçek ürün fotoğrafı
- Gerçekçi gölge ve yansıma

Kaçınılacaklar:
- Neon yeşil/mavi/mor
- Plastik veya sıvı gibi görünen kumaş
- Aşırı glow ve bloom
- Her alana gradient doldurmak
- Sürekli hareket eden dekoratif parçacıklar
- Gereksiz 3D ikonlar
- Ürünün gerçek rengini/desenini değiştiren filtreler
- Yapay zekâ ile yeniden üretilmiş veya uydurulmuş ürün fotoğrafları
- Scroll'u kullanıcıdan alan, sayfayı zorla kaydıran efektler

## 4. Kumaş hareket sistemi

Öncelik, gerçekçi kumaş hareketidir; basit bir background-position animasyonu tek başına yeterli sayılmaz.

Tercih sırası:
1. Marka paletinde üretilmiş, kesintisiz döngüye sahip gerçekçi kadife/saten kumaş hareket videosu (WebM + MP4 fallback), uygun poster görseli ve mobil boyut.
2. Video kullanılmıyorsa gerçek kumaş dokusu üzerine kontrollü displacement / shader veya SVG mask katmanı.
3. CSS yalnızca hafif ışık, gölge, parallax ve maske geçişlerinde yardımcı katman olarak kullanılır; kumaş fiziği varmış gibi gösterilmez.

Kumaş animasyonu:
- Ağır, yumuşak ve doğal kıvrımlara sahip olmalı.
- Işık kumaşın kıvrımlarını takip etmeli.
- Hareketin genliği düşük/orta olmalı; içerik okunabilir kalmalı.
- Dikiş, ürün ve logo gibi sabit nesneler bozulmamalı.
- Tekrarlı loop birleşim noktası fark edilmemeli.
- Hero'da ürünün arkasında kalmalı; ürünün siluetini örtmemeli.

## 5. Işık şeridi sistemi

Referans videosundaki organik, kıvrımlı ışık izi yeniden yorumlanır:
- Ana renk champagne gold / amber.
- İkincil yansıma düşük opaklıkta burgundy.
- Işık şeridi sahnenin bir kenarından girip kontrollü bir yay çizerek ilerler.
- Birden fazla çizgi gerekiyorsa tek bir kompozisyon gibi hareket eder; rastgele lazer çizgileri oluşmaz.
- Ürünün etrafında sürekli dönerek dikkat dağıtmaz.
- SVG path + stroke animation / mask / sınırlı blur veya uygun bir canvas shader değerlendirilebilir.
- Ekran görüntüsünde de güzel görünen statik poster/fallback bulunur.

## 6. Ürün sunumu: merkez + yörünge

Ürün galerisi, referans ürün videosundaki sunum mantığına yaklaşmalıdır:
- Seçili ürün merkezde ve en büyük odak noktasıdır.
- Yakın ürünler sağ/sol yörüngede, daha küçük ölçek ve farklı z-depth ile görünür.
- Uzak ürünler daha düşük kontrast ve daha küçük ölçekte kalır.
- Seçili ürün değişiminde komşu kartlar yörünge boyunca merkeze taşınır.
- Hareket yalnızca transform/opacity gibi compositor dostu özelliklere dayanır.
- Drag, swipe, ok düğmeleri ve klavye erişimi korunur.
- Ürün seçimi, ürün adı, koleksiyon ve sıra bilgisi tutarlı güncellenir.
- 22 ürünün tamamı kendi model koleksiyonunda kalır; yanlış cihaz uyumu gösterilmez.
- Otomatik sürekli dönme varsayılan değildir; kullanıcı kontrolü esastır.
- Ürün görseli transparan değilse kesip yeniden üretme. Mevcut gerçek fotoğrafın kompozisyonunu koru.
- 3D model veya gerçek 360° fotoğraf yoksa gerçek 3D geometri varmış gibi davranma. CSS perspektifi bir sunum efekti olarak kullan.

## 7. Ürün kartı kalitesi

Kartlar:
- Fotoğrafı merkeze alır; kırpma ürünün kritik desen/detaylarını kesmez.
- İnce champagne border, kontrollü gölge ve kumaşla uyumlu yüzey kullanır.
- Seçili kartın hiyerarşisi net olur.
- Hover/focus/touch durumları aynı kaliteyi verir.
- Kart metni az ve okunaklıdır: ürün adı, cihaz modeli ve gerekliyse doğrulanmış bilgi.
- Kartın çevresinde gereksiz rozet, ikon veya parlama kullanılmaz.

## 8. Bölümler arası geçiş ve scroll anlatımı

Bölümler birbirinden kopuk kutular gibi değil, tek bir editoryal deneyim gibi hissettirmeli.

Kullanılabilecek hareketler:
- Kumaş perdesiyle reveal
- Mask / clip-path ile görsel açılması
- Yavaş parallax
- Işık şeridinin bölüm geçişini bağlaması
- Büyük görselin yumuşak scale/position değişimi
- Metin ve görsellerin stagger reveal'i

Kurallar:
- Scroll hijack yok.
- Kullanıcı doğal kaydırma kontrolünü kaybetmez.
- Her bölümde aynı animasyon tekrar edilmez; görsel ritim kurulur.
- İlk ekranda ana içerik hızlı görünür; uzun intro veya bekleme yok.
- Hareket içerik hiyerarşisini destekler, içeriğin önüne geçmez.

## 9. Motion timing

Başlangıç aralıkları; prototipte görsel testle ayarlanır:
- Kart/sekme micro interaction: 180–280 ms
- Ürün seçimi / carousel geçişi: 550–850 ms
- Kumaş sahne geçişi: 900–1600 ms
- Scroll reveal: 600–1000 ms
- Işık şeridi loop: 8–16 saniye
- Kumaş loop: 10–20 saniye

Easing: yumuşak ease-in-out veya kontrollü cubic-bezier. Sert bounce, overshoot ve oyun hissi veren spring kullanılmaz.

## 10. Teknik ve performans

Önce mevcut bağımlılıkları ve testleri incele. GSAP/ScrollTrigger, Lenis, Three.js, WebGL veya başka kütüphaneleri otomatik ekleme. Her bağımlılık için kullanım gerekçesi, bundle etkisi ve mobil davranışı açıkla.

Performans:
- Animasyonlarda mümkün olduğunca transform/opacity kullan.
- Layout thrashing ve sürekli DOM ölçümü yapma.
- IntersectionObserver ile görünürlük yönetimi.
- Sayfa arka plandayken animasyonları durdur.
- Video sadece gerekli sahnede yüklenmeli/oynatılmalı; poster ilk görünümü sağlamalı.
- Mobilde daha düşük çözünürlüklü video/texture ve daha az katman kullan.
- iPhone/iPad Safari bellek tüketimi izlenmeli.
- `prefers-reduced-motion` durumunda hareket kapatılmalı veya anlamlı statik karşılık gösterilmeli.
- Video autoplay için muted, playsinline ve görünürlük kontrolü gerekir; sesli otomatik oynatma yok.
- Ağ yavaşsa poster ve statik CSS fallback görünmeli.

## 11. Aşamalı uygulama ve kabul kriterleri

### A — Referans analizi
Her video için zaman kodlu storyboard çıkar: sahne, hareket, süre, easing, katman ve Case De Louvre uyarlaması. Belirsiz kareleri varsayım olarak etiketle.

### B — Üç ürünlü prototip
Gerçek katalogdan üç farklı ürün seç. Ürün yörüngesi, merkez seçimi, drag/swipe ve geçişleri uygula. Önce masaüstü, sonra iPad ve telefon test et.

Kabul:
- Ürün fotoğrafları orijinal kalır.
- Merkez/yan ürün hiyerarşisi net görünür.
- Geçişler kesintisizdir.
- Klavye ve dokunmatik çalışır.
- Reduced motion çalışır.

### C — Kumaş + ışık prototipi
Hero ve tek bir bölüm geçişinde kumaş hareketini ve amber ışık şeridini birlikte uygula.

Kabul:
- Loop birleşimi fark edilmez.
- Ürün ve metin okunaklı kalır.
- Mobil fallback mevcut.
- Hareket göz yormaz ve marka paletine uyar.

### D — Editoryal sayfa akışı
Koleksiyon, sezon kampanyası ve sunum bölümlerinde kontrollü scroll reveal / fabric reveal uygula. Mevcut sayfa sırası ve içerik korunur.

### E — Katalog geneline yayma
Üç ürünlü prototip onaylanmadan 22 ürüne yayma. Her ürün kendi doğru model grubunda kalır.

### F — Test ve rapor
- `npm run check`
- `npm test`
- `node tests/showcase.e2e.cjs`
- `node tests/carousel.e2e.cjs`
- `node tests/season.e2e.cjs`
- İlgili mobil Safari / iPad kontrolleri
- Masaüstü, tablet ve telefon ekran görüntüleri
- Performans ve reduced-motion doğrulaması

Testler çalıştırılmadıysa başarılı gibi raporlama. Önce/sonra ekran görüntüsü ve gerçek test çıktısı olmadan iş tamamlandı sayılmaz.

## 12. Değiştirilemez proje kuralları

- Onaylı marka kimliğini ve logoyu koru.
- Mevcut ürün görsellerini değiştirme veya yapay olarak yeniden üretme.
- Fiyat, stok, malzeme, açıklama veya Shopier URL uydurma.
- Gerçek 36/72 kare yoksa 360° varmış gibi gösterme.
- Ürün kataloğunu ana sayfa hero alanına taşımak gibi kullanıcı kararlarını değiştirme.
- Shopier checkout akışını koru; siteye sepet/ödeme ekleme.
- SEO, canonical, JSON-LD, güvenlik başlıkları ve erişilebilirliği koru.
- Üretim deploy'u, DNS, Cloudflare production ayarı veya PR merge işlemi için ayrıca onay al.

## Nihai kalite hedefi

Case De Louvre, bordo kadife ve champagne gold kimliğine sahip; gerçek ürünleri bir lüks moda kampanyası gibi sunan, yörüngeli ürün vitrini, doğal kumaş hareketi, akışkan ışık ve editoryal scroll anlatımıyla bütünleşen bir dijital butik olmalıdır.

Basit statik kartlar veya rastgele efektler yeterli değildir. Aynı şekilde ağır, gösterişli ama yavaş bir site de kabul edilmez. Öncelik sırası: marka bütünlüğü → ürünün gerçekliği → hareket kalitesi → mobil performans → görsel detay.
