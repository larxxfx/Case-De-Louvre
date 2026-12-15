# luevra-kumas — Hareketli kumaş deneyimi (ana sayfa ilk ekranı)

Self-authored under explicit creative delegation: sahibin 15 Aralık 2026 talimatı ("CASE DE LUEVRA — IMMERSIVE ANIMATED FABRIC EXPERIENCE") sekiz konunun çoğunu yanıtlıyor; eksik kararlar aşağıda "karar" olarak işaretli.

1. **Vibe:** premium moda kampanyası, sinematik, sakin, gerçek kumaş ve ışık. (talimat)
2. **Yolculuk (talimat):** Animated Fabric Hero → Brand Story → Collection Introduction → Product Collection → Editorial → Footer.
3. **Enerji:** açılış sakin ve yavaş; kaydırmada kıvrımlar derinleşir (artan); koleksiyonda sakinleşir; editoryalde ölçülü.
4. **Duygu ve tepe an:** merak → çekilme → (tepe) bordo kadifenin saten kıvrımlarından yükselişi → güven → karar.
5. **Kimsenin yapmadığı şey (karar):** bordo kadife, düz bir silme ya da renk geçişiyle değil, satenin kendi kıvrım çukurlarından doğar; ışık kıvrımların eğimini izler.
6. **Estetik aralık:** premium-minimal / editoryal (talimat: gradient, glow, gereksiz blur, şablon hissi yok).
7. **Tek dünya mı, sahneler mi:** ayrı sahneler; yalnızca hero kendi içinde sürekli. (karar: sürekli kamera uçuşu yok)
8. **Varlıklar:** sahibin onayladığı şampanya saten fotoğrafı (design/kumas/sampanya-saten-1536.png), sitedeki bordo kadife fotoğrafı (art-detay). Ürün fotoğrafları hero'da kullanılmaz. Yeni görsel üretilmez (ücretli üretim yok).

## Duygu eğrisi
| Bölüm | Duygu | Ekranda neden |
|---|---|---|
| Kumaş hero (açılış) | merak, sakinlik | saten yavaşça dalgalanır, ışık kıvrımlarda yürür, marka yazısı belirir |
| Kumaş hero (kaydırma) | çekilme → tepe | kıvrımlar derinleşir, kamera yaklaşır, bordo kadife çukurlardan yükselir |
| Marka hikâyesi | sakin güven | bordo kadife üzerinde serif metin, hareket yok |
| Koleksiyon girişi | beklenti | kısa başlık, krem zemin |
| Ürün koleksiyonu | keşif | mevcut model vitrini (gerçek fotoğraflar) |
| Editoryal | gurur | mevcut ambalaj fotoğrafı ve anlatı |
| Kapanış | karar | Shopier yönlendirmesi ve alt bilgi |

**Tepe:** "Kaydırınca saten kendi kıvrımlarından bordo kadifeye dönüşüyor." (Kumaş hero, kaydırma; sayfanın en uzun bölümü: 170vh.)
**Tell-someone:** "It's the site where the fabric itself turns from champagne silk into burgundy velvet as you scroll."

## Teknik kararlar
- WebGL (bağımlılıksız, tek gölgelendirici): akış bozulması (dalgalanma), parlaklık eğiminden türetilen normal ile hareketli ışık, kaydırmada yakınlaşma + kontrast, çukurlardan bordo maskesi.
- Three.js reddedildi: tek düz yüzey ve tek gölgelendirici için ~600 KB gereksiz. GSAP reddedildi: tek kaydırma ilerlemesi sayısı, timeline gerekmiyor; site bağımlılıksız kalır.
- Video dokusu reddedildi: gerçek kumaş çekimi yok; üretim ücretli ve yapay görünür.
- Yedek: reduced motion, WebGL yok, Save-Data veya ≤4 çekirdek + küçük ekran → aynı satenin durağan fotoğrafı (picture, AVIF/WebP/JPEG); metin her durumda görünür.
- Scroll hijacking yok; sticky sahne yalnızca hero içinde (170vh).
