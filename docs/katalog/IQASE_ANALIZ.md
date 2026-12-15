# IQASE Bayi Kataloğu — analiz (14 Aralık 2026)

Kaynak: sahibin yüklediği 3 ZIP, 6 PDF, 80 sayfa. Çıkarım PyMuPDF ile (metin + gömülü görsel konumu), tüm veri: `iqase-urunler.json`. **Bu belge analiz içindir; site verisine henüz hiçbir ürün eklenmedi.**

## A. Katalog sayımı
| Seri | Ürün | Varyant | Sayfa |
|---|---|---|---|
| A | 26 | 125 | 03–16 |
| B | 31 | 156 | 17–33 |
| C | 64 | 382 | 34–66 |
| D | 20 | 120 | 67–77 |
| Sayısal | 9 | 0 | 78–80 |
| **Toplam** | **150** | **783** | |

Katalogla birebir: 150 ürünün 150'si okundu, varyant toplamı 783.

**Doğrulama bekleyen 7 kayıt:** sayısal kodlar 30, 36, 59, 70, 75, 76, 82 ("Doğrulama bekliyor"; varyant sayısı yok). 29 ve 68 "0 varyant".

**Varyant bilgisi sınırlı:** katalogda her ürün için yalnızca *tek bir toplu varyant görseli* var; varyant adı, renk adı ve varyant kodu yazılı değil. 783 varyantın her biri için ayrı kod ve ayrı fotoğraf bu katalogdan çıkarılamaz. B-32 ve sayısal kodlarda varyant görseli yok.

## B. Cihaz uyumluluğu (yalnızca kanıtla)
Sitedeki gruplar 2. nesil i modelleridir. Ürün adında açıkça yazan dışında eşleme yapılmadı.

- **ILUMA i PRIME (adında "i Prime"):** A4, A-7, A-8 — üçü de adında "Prime ve i Prime" der (1. nesil Prime ile birlikte).
- **ILUMA i ONE (adında "i One"):** C-11, C-15, C-17, C-18, C-20, C-35, C-36, C-37, C-38, C-41, C-48, C-50, C-54, C-57, C-59, C-60, C-61, C-62, C-63, C-64, C-65, C-66, D-16, D-18
- **ILUMA i (adında "i ILUMA"):** B-14, B-19 — ikisi de "ILUMA ve i ILUMA" der.
- **Birden fazla i modeli:** yok (A4, A-7, A-8, B-14, B-19 bir 1. nesil + bir i modeli).
- **Doğrulama gerekli (102):** adı yalnızca 1. nesli anıyor (ILUMA Prime 29, ILUMA One 45, ILUMA 31 — kesişmeyenler) ya da cihaz yazmıyor. 1. nesil ILUMA ile ILUMA i arasında ölçü uyumu katalogda belirtilmemiş; tedarikçiden veya ürünle fiziksel denemeyle teyit gerekir.
- **Ayrı aksesuar kategorisi (19):** C-24, D-1, D-2, D-3, D-4, D-5, D-6, D-7, D-8, D-9, D-10, D-11, D-12, D-13, D-14, D-15, D-19, D-20, B-13 (TEREA kutuları, çantalar, setler).

## C. Mevcut 22 ürünle eşleştirme
Otomatik görsel eşleştirme (ORB + renk histogramı) güvenilir sonuç vermedi: sitedeki fotoğraflar cihazla birlikte gri kumaş üzerinde, katalogdakiler stüdyo çekimi. Gözle karşılaştırmadan **aday** eşleşmeler (onay gerekli):
- Cognac Brown Leather Pouch → D-16 (kahverengi deri, çıtçıtlı kılıf; adı "ILUMA i One kılıf")
- Wild Elegance Case (leopar) → C-36 ("IQOS ILUMA i One leopar")
- Pink Python Print / Black & White Python → C-31 ("snake") varyantları
- Silver/Diamond Glitter, Pink Crystal → A-17 ailesi (simli Prime gövde) — Prime adı 1. nesil
- Orange Tiger → A-26 / B-25 (çizgili desen) — emin değil
- Diğer 15 ürün için güvenilir aday bulunamadı.
Kesin eşleme için en hızlı yol: Shopier ürün sayfalarındaki tedarikçi kodu ya da sahibin listesi. Aynı ürünün iki kez eklenmemesi bu eşlemeye bağlıdır.

## D. Görseller
- Ana fotoğraflar 1–2 adet/ürün, en büyük kenar çoğunlukla 850–1240 px (sitedeki 458 px'ten iyi). 800 px altı: 37 ürün (C-4, C-11, C-26, C-33, C-34, C-40, C-49, D-4, D-7, D-9, D-14, D-16, 29, 30, 36, 59, 68, 70, 75, 76, 82, A4, A-5, A-6, A-12, A-14, A-17, A-18, A-19, A-20, A-24, A-25, B-2, B-5, B-8, B-13, B-20).
- Varyant görselleri toplu kolaj; tek varyanta ait fotoğraf yok → "renk seçince doğru fotoğraf" ancak yeni fotoğraf ya da kolajın sahip onayıyla kırpılmasıyla mümkün.
- Katalog görsellerinde başka tedarikçi/marka filigranları ve Çince etiketli kolajlar var (ör. A-2, A-9, A-21); siteye konmadan önce tek tek incelenmeli.

## E. Ciddi risk — tescilli marka ve telif
Adında marka geçen 15 ürün: C-5 (gucci), C-13 (Etro), C-15 (LV/Gucci), C-17 (Burberry), C-54 (Goyard), D-6 (LV), D-12 (Etro), D-13 (Goyard), D-18 (Etro), A-9 (LV), A-14 (Goyard), A-20 (Etro), A-23 (Goyard), B-8 (Goyard), B-13 (Goyard).
Görsel olarak da LV monogram/Damier (A-1, A-2, A-9, C-14, C-15, C-19, D-6, D-20), Goyard, Burberry ekosesi (C-17), Gucci, Etro paisley, Snoopy (C-4), Mona Lisa (B-12, C-57), Bearbrick tarzı karakterler var. Bunları CASE DE LUEVRA adıyla satmak/yayınlamak sahte ürün ve telif riski taşır. **Öneri: bu ürünler sahibin yazılı kararı olmadan siteye eklenmez.**

## F. Fiyat
Katalogdaki USD fiyatlar 11 Aralık 2026 tedarikçi liste fiyatıdır; sitede gösterilmez. Sitede fiyat yalnızca Shopier'de doğrulanınca yazılır (mevcut kural).

## Sonraki adım (sahip kararı gerekiyor)
1. 22 ürünün katalog kodlarını onaylayın (C bölümü).
2. 1. nesil adlı 102 ürünün i modellerine uyumunu tedarikçiden teyit edin ya da yalnızca adla doğrulanan 29 ürünle başlayalım.
3. Marka/telif riskli ürünleri dışarıda bırakma kararı.
4. Varyant başına fotoğraf kaynağı (tedarikçiden tekil varyant fotoğrafları).
Bu kararlar gelince veri modeli (ürün → seri, uyumluluk, varyant, doğrulama durumu) `src/data/catalog.mjs`'e eklenir ve /urunler/ cihaz-önce akışı uygulanır.
