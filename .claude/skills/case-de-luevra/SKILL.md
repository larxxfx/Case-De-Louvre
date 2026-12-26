---
name: case-de-luevra
description: "Project rules for the CASE DE LUEVRA website (repo Case-De-Louvre) — brand identity, product truth, IQOS model catalog, IQASE supplier catalog, Shopier checkout, 360° rules, testing and release gates, and which specialist skill to use for which job. Use this whenever you touch this repository: any page, style, image, product data, catalog import, animation, scroll story, 3D prototype, audit or release, even if the request only says \"the site\", \"the shop\", \"/urunler/\", \"ürün kartı\" or \"kılıf\"."
---

# CASE DE LUEVRA — proje kuralları

Bu site gerçek ürün satan bir markanın yüzü; bir hata müşteriyi yanlış ürüne ya da yanlış fiyata götürür, bu yüzden "doğru" her zaman "etkileyici"den önce gelir.

## Kimlik (değişmez)
- Ad: **CASE DE LUEVRA**. Depo adı `Case-De-Louvre` tarihsel; sitede eski ad görünmez (`tools/check.mjs` denetler). Alan adı ve Shopier mağaza adresi sahip değiştirene kadar `casedelouvre` kalır. Instagram `casedeluevra` (21 Aralık 2026), iletişim e-postası `casedeluevra@gmail.com` (26 Aralık 2026, sahibin isteği).
- Görsel dil: derin bordo kadife, mermer, ölçülü şampanya altını, editoryal serif başlık, okunaklı sans gövde. Token'lar: `design/dna/case-de-luevra.design-dna.json`, `src/styles/tokens.css`.
- Yok: yeni gradient/glow/blur süsü, çizgi film, gereksiz 3D ikon, QR kod, Louvre/müze göndermesi, başka markanın deseni.

## Ürün gerçeği
- Ürünler **IQOS ILUMA aksesuarlarıdır** (telefon kılıfı değil). Ürün fotoğrafının şekli, rengi, deseni, dikişi değişmez; AI ile yeniden üretilmez.
- Fiyat/stok/malzeme yalnızca Shopier'de doğrulanınca `src/data/catalog.mjs → verified` alanına yazılır. IQASE PDF'indeki USD fiyatlar **tedarikçi fiyatıdır**, sitede gösterilmez.
- Sitedeki cihaz grupları: ILUMA i PRIME, ILUMA i ONE, ILUMA i. **IQASE A/B/C/D serileri cihaz değildir.** Uyumluluk yalnızca kanıtla (katalog adında açıkça "i Prime / i One / i ILUMA" ya da sahibin onayı). 1. nesil adlar ("ILUMA Prime", "ILUMA One") i modellerine kendiliğinden eşlenmez.
- Tescilli marka desenleri ve telifli karakter baskıları (LV, Goyard, Burberry, Gucci, Etro, Snoopy, Mona Lisa vb.) sahibin açık kararı olmadan yayınlanmaz.
- 360°: yalnızca eksiksiz 36/72 gerçek kare ile; tek fotoğraf döndürülmez, düzleme yapıştırılıp 3D gibi sunulmaz.
- Ödeme Shopier'de; sepet/ödeme eklenmez.

## Uzman yönlendirme
| İş | Beceri | Not |
|---|---|---|
| Token/DNA çıkarma, renk doğrulama | design-dna | `scripts/measure-colors.mjs`, `verify.mjs` |
| Görsel kalite incelemesi | design-taste-frontend | yalnızca inceleme; palet/stok foto/render dağıtma kuralları bu markada geçersiz |
| Kaydırma hikâyesi | scroll-craft | önce BRIEF (`design/scrollcraft/`), ücretli kie.ai yok |
| Arayüz uygulama | frontend-design | mevcut bileşen ve token'larla |
| Tarayıcı doğrulama | webapp-testing | + projenin kendi testleri; `with_server.py --server "exec python3 -m http.server …"` (exec olmadan sunucu sahipsiz kalır, sonraki çalıştırma boş yanıt alır) |
| Animasyon / 3D | gsap-*, threejs-* | yalnızca gerekçeli, dist ağırlığı ölçülerek |
| Denetim raporu | design-intelligence | salt okunur |
| Güvensiz varsayılan taraması | insecure-defaults | Trail of Bits, CC BY-SA 4.0; `references/*.md` ölçütleriyle, bulguyu kullanıldığı yere kadar izle |

Bir beceri çalışmazsa bunu söyle; çalışmış gibi raporlama.

## Teslim kapısı
`npm run check`, `npm test`, `node tests/entrance.e2e.cjs` ve diğer e2e'ler (README), `node tests/quality.audit.cjs`; masaüstü/iPad/iPhone ekran görüntüsü. Gerçek Safari testi yapılmadıysa söyle. Ayrı dal + PR; birleştirme, yayın, DNS/Cloudflare ve ücretli servis yalnızca sahibin onayıyla.
