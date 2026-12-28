import { icon } from "./icons.mjs";
import { esc } from "./util.mjs";
import { collections } from "../data/catalog.mjs";
import { tl, PRODUCTS } from "./catalog.mjs";

// Lookbook dergisi (22 Aralık 2026, sahibin isteği: "lookbook'a tüm ürünleri ekle", "sayfa geçişleri kaliteli animasyon";
// 28 Aralık 2026: "Dergi tarzı yap tasarımı"). Açık duran bir moda dergisi: ilk yayında solda içindekiler, sağda kapak;
// sonra her yayında bir ürün, bir sayfada kendi fotoğrafı kenara kadar, karşı sayfada adı, modeli, fiyatı ve bağlantısı. Ürün listesi sayfaya gömülmez; ayrı dosyadan (assets/lookbook-urunler.json) gelir ve yalnızca görünen
// yayın ile çevrilen yaprak çizilir (assets/lookbook-dergi.js). Koleksiyon düğmeleri o koleksiyonun ilk sayfasına
// götürür. Metinler ürün hakkında doğrulanmamış bir iddia içermez; ad ve fiyat Shopier kataloğundandır.
const IMG = "../assets/img";
const SIRA = ["iluma-i-prime", "iluma-i-one", "iluma-i", "aksesuar"];

/** Dergideki ürünler, sayfa sırasıyla: koleksiyonlara göre gruplu, fotoğrafı olanlar. */
export function lookbookUrunler(products, media) {
  const foto = (p) => media?.[p.slug]?.photos?.[0] || p.gorsel;
  const sira = (c) => (SIRA.includes(c) ? SIRA.indexOf(c) : SIRA.length);
  return products
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => foto(p))
    .sort((a, b) => sira(a.p.collection) - sira(b.p.collection) || a.i - b.i)
    .map(({ p }) => p);
}

/** assets/lookbook-urunler.json: [ad, koleksiyon, fiyat, bağlantı, görsel]. Görsel tam adres ya da site köküne göre yol. */
export function lookbookVeri(products, media) {
  return lookbookUrunler(products, media).map((p) => {
    const c = collections.find((x) => x.id === p.collection);
    const ph = media?.[p.slug]?.photos?.[0];
    const gorsel = ph && !ph.remote ? `${PRODUCTS}/${p.slug}/photos/${ph.name}-${ph.widths[ph.widths.length - 1]}.jpg` : p.gorsel || ph?.remote;
    const link = p.source === "shopier" && p.shopierUrl ? p.shopierUrl : `urunler/${p.slug}/`;
    return [p.name, c ? c.label : "", p.price ? tl(p.price) : "", link, gorsel];
  });
}

export function lookbookSection(products = [], media = {}) {
  const liste = lookbookUrunler(products, media);
  const n = liste.length;
  // Kapak (sağ sayfa; telefonda tek sayfa): üstte marka başlığı ve künye, tam sayfa fotoğraf, üstüne binen başlık
  const kapakFoto = `<picture class="dergi__kapak-foto"><source type="image/avif" srcset="${IMG}/lookbook-sayfa-1-420.avif 420w, ${IMG}/lookbook-sayfa-1-840.avif 840w" sizes="(max-width:600px) 92vw, (min-width:1200px) 480px, 46vw"><source type="image/webp" srcset="${IMG}/lookbook-sayfa-1-420.webp 420w, ${IMG}/lookbook-sayfa-1-840.webp 840w" sizes="(max-width:600px) 92vw, (min-width:1200px) 480px, 46vw"><img src="${IMG}/lookbook-sayfa-1-840.jpg" width="840" height="1120" alt="Traverten taş üzerinde siyah deri çanta; arkada kurumuş kırmızı yapraklar ve bordo kadife" loading="lazy" decoding="async" draggable="false"></picture>`;
  const kunye = ["KIŞ KOLEKSİYONU", "LOOKBOOK", n ? `${n} PARÇA` : ""].filter(Boolean).join(`<span aria-hidden="true"> · </span>`);
  const kapak = `<div class="dergi__kapak">${kapakFoto}` +
    `<header class="dergi__mast"><p class="dergi__masthead" aria-hidden="true">CASE DE LUEVRA</p><p class="dergi__kunye">${kunye}</p></header>` +
    `<div class="dergi__kapak-alt"><h2 class="dergi__kapak-baslik" id="lookbook-title">Sessiz Bir Zarafet</h2>` +
    `<p class="dergi__kapak-metin">Kadifenin sıcaklığı, altının yumuşak ışığı ve iyi bir dikişin sakinliği.</p>` +
    `<a class="dergi__bag dergi__bag--kapak" href="../urunler/"><span>Koleksiyonu Keşfet</span>${icon("arrowRight")}</a></div></div>`;
  // Koleksiyonlar: o koleksiyonun ilk ürün sayfasına (yayın numarası = ürün sırası + 1)
  const gruplar = SIRA.map((id) => ({ c: collections.find((x) => x.id === id), ilk: liste.findIndex((p) => p.collection === id), adet: liste.filter((p) => p.collection === id).length }))
    .filter((g) => g.c && g.ilk >= 0);
  // İçindekiler (sol sayfa; telefonda yok, sekmeler aynı işi görür): koleksiyonlar ve başladıkları sayfa
  const icindekiler = `<div class="dergi__icerik"><p class="dergi__etiket">İÇİNDEKİLER</p>` +
    (n ? `<p class="dergi__giris">Koleksiyonun ${n} parçası, ${gruplar.length} bölümde. Sayfayı çevirin.</p>` : "") +
    (gruplar.length ? `<ol class="dergi__liste">${gruplar.map((g) => `<li><button type="button" class="dergi__satir" data-dergi-git="${g.ilk + 1}"><span class="dergi__satir-ad">${esc(g.c.label)}</span><span class="dergi__satir-adet">${g.adet} parça</span><span class="dergi__satir-no">${g.ilk + 1}</span></button></li>`).join("")}</ol>` : "") +
    `<a class="dergi__bag" href="../urunler/"><span>Koleksiyonu Keşfet</span>${icon("arrowRight")}</a>` +
    `<footer class="dergi__alt"><span></span><span>CASE DE LUEVRA</span></footer></div>`;
  const secici = gruplar.length > 1
    ? `<div class="dergi__bolumler" role="group" aria-label="Koleksiyona git">${gruplar.map((g) => `<button type="button" class="dergi__bolum" data-dergi-git="${g.ilk + 1}">${esc(g.c.label)}<span class="dergi__adet">${g.adet}</span></button>`).join("")}</div>`
    : "";
  return `<section class="lookbook dergi" id="lookbook" aria-labelledby="lookbook-title">
  <div class="container lookbook__ic">
    <p class="lookbook__ust"><span>Kış lookbook’u</span></p>
    ${secici}
    <div class="dergi__sahne" data-dergi data-dergi-veri="{{LOOKBOOK_VERI}}" data-dergi-adet="${n}" tabindex="0" role="group" aria-roledescription="katalog" aria-label="Lookbook kataloğu. Sayfaları çevirmek için sürükleyin ya da sağ ve sol ok tuşlarını kullanın.">
      <div class="dergi__kitap">
        <div class="dergi__sayfa dergi__sayfa--sol" data-dergi-sol>${icindekiler}</div>
        <div class="dergi__sayfa dergi__sayfa--sag" data-dergi-sag>${kapak}</div>
        <div class="dergi__yaprak" data-yaprak hidden><div class="dergi__yuz dergi__yuz--on"></div><div class="dergi__yuz dergi__yuz--arka"></div></div>
      </div>
      <template data-dergi-ikon>${icon("arrowRight")}</template>
    </div>
    <div class="dergi__kontrol">
      <button type="button" class="dergi__ok" data-dergi-geri aria-label="Önceki sayfa" disabled>${icon("arrowLeft")}</button>
      <span class="dergi__sayac" data-dergi-sayac aria-live="polite">Kapak</span>
      <button type="button" class="dergi__ok" data-dergi-ileri aria-label="Sonraki sayfa"${n ? "" : " disabled"}>${icon("arrowRight")}</button>
    </div>
  </div>
</section>`;
}
