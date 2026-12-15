# CASE DE LUEVRA — Aşama 1 denetimi (14 Aralık 2026)

Salt okunur denetim; üretim dosyası değişmedi. Dal: `claude/blissful-brahmagupta-pzatvd` (PR #21). Canlı site bu ortamdan yalnızca www.casedelouvre.com üzerinden açılabiliyor; denetim kaynak kod ve yerel derleme (`dist/`) üzerinden yapıldı. Sahibin ekran kaydı bu oturuma ulaşmadı; sayfa düzeni kaynak koddan çıkarıldı.

## 1. Mimari
- Statik, bağımlılıksız: `tools/build.mjs` → `dist/`, Cloudflare Workers statik varlık (`wrangler.jsonc`).
- Sayfalar: `/` giriş (`src/pages/entrance.mjs`), `/magaza/` ana sayfa (`home.mjs`), `/urunler/` katalog (`catalog.mjs`), 22 ürün sayfası (`product.mjs`), 404. `/butik/` (three.js) yalnızca `BUTIK=1`.
- Veri: `src/data/catalog.mjs` (22 ürün, 3 grup, 22 doğrulanmış Shopier bağlantısı, fiyat/stok doğrulanmamış), `site.mjs`, `season.mjs`.
- Bileşenler (`src/components/`) ↔ ana sayfa bölümleri: header → hero (`hero.mjs`, `showcase.js`) → ürün vitrini (`carousel.mjs`, `carousel.js`: CSS 3D, sürükleme, klavye, model sekmeleri) → kış kampanyası (`season-campaign.mjs`) → koleksiyonlar (`collections.mjs`) → hakkımızda (`about.mjs`) → sunum/ambalaj (`presentation.mjs`) → sipariş adımları (`order-steps.mjs`) → Shopier bandı (`shopier-banner.mjs`) → footer.
- Hareket: CSS geçişleri, IntersectionObserver, kar canvas'ı (`season-snow.js`); **GSAP/ScrollTrigger yok**; three.js yalnızca kapalı butik prototipinde (690 KB).
- Yazı tipleri: Cormorant Garamond, EB Garamond, Jost (yerel woff2).

## 2. Uzmanların katkısı (bu oturumda gerçekten çalıştırıldı)
| Uzman | Ne yaptı | Çıktı |
|---|---|---|
| Design DNA | Ekran görüntülerinde renk ölçümü (k=8), DNA JSON, doğrulama | `design/dna/case-de-luevra.design-dna.json`; katalog sayfası verify FAIL (maxΔE 43.6: gri ürün zemini) |
| Taste Skill | consistency.mjs ana sayfa ve katalog, copy-lint | ana sayfa 171 FAIL/43 WARN, katalog 125 FAIL/26 WARN (çoğu marka kararıyla çelişen ev kuralları: carousel, tilt, palet); gerçek bulgular aşağıda |
| Scroll Craft | doctor.mjs, BRIEF ve parmak izi | `design/scrollcraft/builds/luevra-urun-yolculugu/BRIEF.md` |
| webapp-testing | with_server.py + Python Playwright | 37 PASS / 0 FAIL (sekmeler, 22 Shopier bağlantısı, taşma, konsol) |
| frontend-design | /urunler/ cihaz-önce akışı tasarım kararları | Uygulama planı §4 |
| skill-creator | proje becerisi + quick_validate | `.claude/skills/case-de-luevra/SKILL.md` (geçerli) |
| Design Intelligence | birleşik denetim, şemaya uygun rapor | `.design-intelligence/reports/2026-12-14-luevra/` (yerel, Git dışı), genel 82/100 |

**Çapraz kontrol:** Taste'in "carousel/tilt yasak", "palet dağıt", "stok foto" kuralları Design DNA'daki onaylı kimlik ve proje profiliyle çeliştiği için uygulanmadı; Taste'in tipografi ve kırpılma bulguları DNA token'larıyla doğrulandı. Scroll Craft'ın tam 3B dönüş isteği, Design DNA/katalog analizi ürün başına tek fotoğraf gösterdiği için "eksik varlık" olarak plana aktarıldı.

## 3. Korunacak iyi çalışanlar
Bordo kadife kimlik, CL monogramı, 3D CSS vitrin (sürükleme/klavye/azaltılmış hareket), dürüst "Fiyat Shopier'de / 360° Yakında" durumları, Shopier yönlendirmeleri, SEO/JSON-LD/güvenlik başlıkları, kalite kapısı testi, giriş ekranı referans tasarımı.

## 4. Sorunlar ve teknik borç
- Yüksek: ürün başına tek 458 px fotoğraf; gri kumaş zemin paletten sapıyor (DNA verify).
- Yüksek: IQASE kataloğunda marka/telif riskli ürünler (`docs/katalog/IQASE_ANALIZ.md` §E).
- Orta: vitrin yan kartlarında ad kırpılması; iki farklı h2 ölçeği (Taste).
- Düşük: kampanya etiket kontrastı; sezon dekorunun düz kesik kenarı.
- Cloudflare dal derlemeleri main dışında başarısız (panel ayarı; sahibin kontrolünde).
- Ölçülmedi: Lighthouse/axe, gerçek iPhone/iPad Safari.

## 5. Ürün/görsel eşlemesi
22 site ürünü ↔ IQASE: yalnızca aday eşleşmeler (`docs/katalog/IQASE_ANALIZ.md` §C).
