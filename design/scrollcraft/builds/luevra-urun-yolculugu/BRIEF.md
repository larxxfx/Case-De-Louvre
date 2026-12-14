# BRIEF — CASE DE LUEVRA ürün yolculuğu (Scroll Craft, yalnızca plan)

**Self-authored under explicit creative delegation.** Sahibin "Master Implementation Brief" ve "Luxury Digital Boutique" talimatlarından türetildi; görüşme yapılmadı. Varlık üretimi yok, kie.ai kullanılmadı (ücretli), mevcut gerçek fotoğraflarla planlandı.

## Sekiz konu
1. **Hava:** gece butiği, kadife sessizliği, mermer kaide, altın ışık. Referanslar: kapalı bir mücevherci vitrini, kış akşamı, editoryal moda kampanyası.
2. **Yolculuk (sahibin sırası):** kış hero'su → ürünün hikâyesi → koleksiyon kartına yerleşme → model vitrini → koleksiyonlar → hakkımızda → ambalaj → sipariş → Shopier.
3. **Enerji:** sakin açılış, ürün hikâyesinde yükselen, koleksiyonda dinginleşen, Shopier'de net ve sakin kapanış.
4. **His ve tek an:** aşağıda his eğrisi. Tek an: kaidedeki kılıfın kaydırdıkça vitrine yürüyüp kendi kartına oturması.
5. **Başka hiçbir sitenin yapmadığı şey:** ürün kendi kartına "teslim edilir"; kartın Shopier bağlantısı o anda belirir.
6. **Estetik aralık:** premium-minimal ile editoryal arası; markalı lüks, kalabalık değil.
7. **Tek dünya mı, ayrı sahneler mi:** ayrı sahneler; ürün nesnesi sahneler arasında taşınan tek öğedir (Stride mimarisi). Kesintisiz dünya (worldflight) değil.
8. **Var olan varlıklar:** ürün başına 1 gerçek fotoğraf (458 px, gri kumaş zemin, cihazla birlikte); IQASE kataloğunda ürün başına 1 stüdyo fotoğrafı (en çok 1240 px) + 1 toplu varyant görseli; 360° kare yok; mermer kaide ve kadife sahne görselleri var.

## His eğrisi
| Perde | His | Ekranda neden |
|---|---|---|
| 1 Hero | merak | kaide üzerinde tek kılıf, kadife ve pencere |
| 2 Yaklaşma | yakınlık | kılıf büyür, doku ve dikiş (yalnızca fotoğrafta görünen) |
| 3 Tepe | sahiplenme | kılıf vitrin şeridine yürür ve kendi kartına oturur |
| 4 Seçim | rahatlık | model sekmeleri, sakin kartlar |
| 5 Güven | güven | ambalaj ve sertifika |
| 6 Kapanış | netlik | tek eylem: Shopier'de incele |

**Tepe:** "Kaydırınca kaidedeki kılıf yürüyüp kendi ürün kartına yerleşiyor." Perde 3, en uzun kaydırma payı (≈1,5 ekran masaüstü, 1 ekran telefon).

**Söylenecek cümle:** "Kılıfın kaideden kendi kartına yürüdüğü site."

## Dilbilgisi (grammar)
**Gallery / catalog** tabanı + bir taşıyıcı nesne. Gerekçe: ana sayfa onaylı ve bölümlü (CLAUDE.md); kesintisiz dünya bölüm sınırı yasaklar ve mevcut bölümleri silmeyi gerektirir; filmic one-shot ve worldflight ağır video ister (video varlığı yok); split stage karşılaştırma ister; typographic poster ürünü geri plana iter; chaptered editorial video/pin yasaklar ama ürün tepe anı pin ister; rhythmic cutlist marka ritmine fazla sert; live surface için gerçek veri yok.

## İmza hareketi
**Kart teslimi:** hero'daki aynı `<img>` öğesi (yeniden oluşturulmaz) kaydırma ilerlemesine (`--sc-p`) bağlı FLIP dönüşümüyle kaidenin konumundan vitrin kartındaki konumuna taşınır; vardığında kartın adı ve "Shopier'de incele" bağlantısı belirir. Yalnızca transform/opacity. Fotoğraf döndürülmez (sahte 3B yok).

## Skor (Perde → cihaz)
| Perde | Cihaz | Neden |
|---|---|---|
| Hero | parallax (kaide/ürün/ön plan kadife ayrı katman) | derinlik, mevcut hero korunarak |
| Yaklaşma | pin + kinetic (kısa) | doku yakın planı, metin satır satır |
| Tepe | bespoke FLIP (imza) | tek an |
| Seçim | flow | mevcut vitrin, değişmez |
| Güven | reveal | ambalaj görseli açılır |
| Kapanış | in | sakin, bağlantı |

## Masaüstü / telefon
- Masaüstü: ürün sağda kaidede, metin solda; tepe anında ürün vitrin merkez kartına süzülür.
- Telefon (≤600px): pin yok; kısa çapraz geçiş (ürün kartı kaydırma görünür olunca yerine oturur), toplam ek kaydırma ≤1 ekran.
- Azaltılmış hareket: hiçbir taşıma yok; hero ve kart sabit, içerik gizli değil.

## Eksik varlıklar (dürüst 3B/dönüş için gerekli)
1. Seçilen ürün için ön, arka, iki yan, alt, kapak açık/kapalı fotoğrafları (aynı ışık, düz zemin, ≥2000 px).
2. Tercihen 36 veya 72 karelik 360° çekim (README'deki rehbere uygun).
3. Doku/dikiş/manyetik kapak makro çekimleri.
4. Gerçek ölçüler (en, boy, kalınlık mm) — 3B model için zorunlu.
Bunlar olmadan 3B model yapılmaz; tek fotoğrafı bir düzleme yapıştırıp 3B gibi sunmak yasak.

## Doğrulama (yapılmadı — plan aşaması)
Prototip yapıldığında: shoot.mjs ile masaüstü/390/azaltılmış hareket şeritleri, gerçek iPhone/iPad Safari kontrolü.
