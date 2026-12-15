# CASE DE LUEVRA — Aşama 2 tasarım ve teknik plan

Kaynaklar: Design DNA JSON, Scroll Craft BRIEF, Taste bulguları, frontend-design kararları, webapp-testing sonuçları, IQASE analizi.

## 1. Tasarım token'ları
Değişmez; `design/dna/case-de-luevra.design-dna.json` ve `src/styles/tokens.css` tek kaynak. Yeni bileşen yeni renk/yazı tipi getirmez. Eklenecek tek token: bölüm başlığı ölçeği (Taste heading-scale bulgusu).

## 2. Bölüm bölüm deneyim (Stride mimarisi uyarlaması)
| Bölüm | Plan | Bağımlılık |
|---|---|---|
| A Hero | Mevcut kış hero'su korunur; kaide/ürün/ön plan kadife üç katman, kaydırmada farklı hız (transform) | yok |
| B Vitrin | Mevcut c3d vitrin korunur; yan kart ad kırpılması giderilir; model sekmeleri aynen | yok |
| C Ürün hikâyesi | Pin'li kısa bölüm: ürünün **gerçek fotoğrafla gösterilebilen** detayları (doku, kapanış). Ön/arka/kenar dönüşü yalnızca çok açılı çekim gelince | **çok açılı fotoğraf** |
| D Detay fırtınası | Yalnızca gerçek ürün makrolarından kırpılmış 3–5 detay karesi; parçacık yok | **makro çekim** |
| E Koleksiyon | İmza hareketi: hero'daki aynı `<img>` FLIP ile vitrin kartına "teslim edilir", kartın Shopier bağlantısı belirir | yok |

## 3. 3B kararı
- Tek fotoğrafla 3B model yapılmaz (kural). Prototip **2B ve dürüst**: aynı DOM öğesi bölümler arasında taşınır (Stride'daki nesne sürekliliği, sahte dönüş olmadan).
- Gerçek 3B ancak: ön/arka/yan/alt fotoğrafları + mm ölçüler → three.js ile basit gövde + gerçek doku; ya da 36/72 kare 360° (mevcut görüntüleyici hazır).
- GSAP/ScrollTrigger: imza hareketi CSS `animation-timeline` desteklenmeyen Safari sürümleri için gerekirse yalnızca bu sayfada (~45 KB); önce IntersectionObserver + rAF ile denenir. three.js eklenmez (gerçek model yok).

## 4. /urunler/ cihaz-önce akışı (frontend-design)
- Üstte üç büyük cihaz seçici (mevcut sekme bileşeni genişletilir), seçim URL'ye yazılır (`?cihaz=iluma-i-one`), sayfa yenilense de korunur.
- Izgara yalnızca seçilen cihazla **doğrulanmış** ürünleri gösterir; "doğrulama bekliyor" ürünleri müşteriye gösterilmez.
- Ürün detayında varyant örnekleri (swatch) yalnızca tekil varyant fotoğrafı olan ürünlerde; fotoğraf yoksa örnek gösterilmez.
- Telefon: seçici yatay kaydırmasız üç eşit düğme, ızgara 2 sütun; iPad 3 sütun; masaüstü 4 sütun.

## 5. Zaman çizelgesi (hareket)
mikro 0.2–0.35 s · bölüm 0.7–0.9 s · imza FLIP 1.0–1.4 s (kaydırma bağlı) · easing cubic-bezier(.2,.7,.2,1) · azaltılmış harekette taşıma yok.

## 6. Mobil / masaüstü
Masaüstü: pin'li hikâye ≤1,5 ekran. Telefon: pin yok, kısa geçiş ≤1 ekran. iPad: masaüstü kompozisyonu, `svh` ile adres çubuğu payı.

## 7. İlk prototip için ürün seçimi
**Önerilen: Cognac Brown Leather Pouch** — ayırt edici silüet (kapaklı deri kese, çıtçıt), doğrulanmış Shopier bağlantısı, katalogda güçlü aday (D-16, 1 ana + varyant görseli). **Yeterli değil**: ön, arka, yan, alt, açık kapak fotoğrafları ve ölçüler gerekli. Bunlar gelene kadar prototip 2B imza hareketiyle (Bölüm E) sınırlı.

## 8. Aşamalar
1. Sahip kararları (IQASE §Sonraki adım, PARIS satırı).
2. Prototip: hero → kart teslimi (2B FLIP), izole route (`/deneyim/`) veya bayrakla, canlı ana sayfaya dokunmadan.
3. Katalog veri modeli + /urunler/ cihaz-önce akışı (yalnızca doğrulanan ürünler).
4. Test: npm run check, npm test, e2e, kalite kapısı, webapp-testing, Taste consistency (marka kurallarıyla), Design DNA verify, gerçek cihaz.
