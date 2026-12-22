import { icon } from "./icons.mjs";
import { esc } from "./util.mjs";
import { collections } from "../data/catalog.mjs";
import { tl, PRODUCTS } from "./catalog.mjs";

// Lookbook dergisi (22 Aralık 2026, sahibin isteği: "lookbook'a tüm ürünleri ekle", "sayfa geçişleri kaliteli animasyon").
// Masada açık duran bir katalog: kapaktan sonra her yayında solda ürünün kendi fotoğrafı, sağda adı, fiyatı ve Shopier
// bağlantısı. Ürün listesi sayfaya gömülmez; ayrı dosyadan (assets/lookbook-urunler.json) gelir ve yalnızca görünen
// yayın ile çevrilen yaprak çizilir (assets/lookbook-dergi.js). Koleksiyon düğmeleri o koleksiyonun ilk sayfasına
// götürür. Metinler ürün hakkında doğrulanmamış bir iddia içermez; ad ve fiyat Shopier kataloğundandır.
const IMG = "../assets/img";
const SIRA = ["iluma-i-prime", "iluma-i-one", "iluma-i", "aksesuar"];

/** Dergideki ürünler, sayfa sırasıyla: koleksiyonlara göre gruplu, fotoğrafı olanlar. */
export function lookbookUrunler(products, media) {
  const foto = (p) => p.gorsel || media?.[p.slug]?.photos?.[0];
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
    const gorsel = p.gorsel || ph?.remote || `${PRODUCTS}/${p.slug}/photos/${ph.name}-${ph.widths[ph.widths.length - 1]}.jpg`;
    const link = p.source === "shopier" && p.shopierUrl ? p.shopierUrl : `urunler/${p.slug}/`;
    return [p.name, c ? c.label : "", p.price ? tl(p.price) : "", link, gorsel];
  });
}

export function lookbookSection(products = [], media = {}) {
  const liste = lookbookUrunler(products, media);
  const n = liste.length;
  const kapakFoto = `<picture class="dergi__foto"><source type="image/avif" srcset="${IMG}/lookbook-sayfa-1-420.avif 420w, ${IMG}/lookbook-sayfa-1-840.avif 840w" sizes="(min-width:1200px) 540px, 46vw"><source type="image/webp" srcset="${IMG}/lookbook-sayfa-1-420.webp 420w, ${IMG}/lookbook-sayfa-1-840.webp 840w" sizes="(min-width:1200px) 540px, 46vw"><img src="${IMG}/lookbook-sayfa-1-840.jpg" width="840" height="1120" alt="Traverten taş üzerinde siyah deri çanta; arkada kurumuş kırmızı yapraklar ve bordo kadife" loading="lazy" decoding="async" draggable="false"></picture>`;
  const kapakYazi = `<div class="dergi__yazi"><p class="dergi__no">N° 01 · KIŞ</p><span class="dergi__fleur" aria-hidden="true">${icon("fleur")}</span>` +
    `<h2 class="dergi__baslik" id="lookbook-title">Sessiz Bir Zarafet</h2><p class="dergi__metin">Kadifenin sıcaklığı, altının yumuşak ışığı ve iyi bir dikişin sakinliği.</p>` +
    (n ? `<p class="dergi__ipucu">Sayfayı çevirin: koleksiyonun ${n} parçası bu katalogda.</p>` : "") +
    `<a class="dergi__cta" href="../urunler/"><span>Koleksiyonu Keşfet</span>${icon("arrowRight")}</a><p class="dergi__marka">CASE DE LUEVRA</p></div>`;
  // Koleksiyon düğmeleri: o koleksiyonun ilk ürün sayfasına (yayın numarası = ürün sırası + 1)
  const gruplar = SIRA.map((id) => ({ c: collections.find((x) => x.id === id), ilk: liste.findIndex((p) => p.collection === id), adet: liste.filter((p) => p.collection === id).length }))
    .filter((g) => g.c && g.ilk >= 0);
  const secici = gruplar.length > 1
    ? `<div class="dergi__bolumler" role="group" aria-label="Koleksiyona git">${gruplar.map((g) => `<button type="button" class="dergi__bolum" data-dergi-git="${g.ilk + 1}">${esc(g.c.label)}<span class="dergi__adet">${g.adet}</span></button>`).join("")}</div>`
    : "";
  return `<section class="lookbook dergi" id="lookbook" aria-labelledby="lookbook-title">
  <div class="container lookbook__ic">
    <p class="lookbook__ust"><span>LOOKBOOK</span><span class="lookbook__sayi">N° 01 · KIŞ</span></p>
    ${secici}
    <div class="dergi__sahne" data-dergi data-dergi-veri="{{LOOKBOOK_VERI}}" data-dergi-adet="${n}" tabindex="0" role="group" aria-roledescription="katalog" aria-label="Lookbook kataloğu. Sayfaları çevirmek için sürükleyin ya da sağ ve sol ok tuşlarını kullanın.">
      <div class="dergi__kitap">
        <div class="dergi__sayfa dergi__sayfa--sol" data-dergi-sol>${kapakFoto}</div>
        <div class="dergi__sayfa dergi__sayfa--sag" data-dergi-sag>${kapakYazi}</div>
        <div class="dergi__yaprak" data-yaprak hidden><div class="dergi__yuz dergi__yuz--on"></div><div class="dergi__yuz dergi__yuz--arka"></div></div>
      </div>
      <template data-dergi-ikon><span class="dergi__fleur" aria-hidden="true">${icon("fleur")}</span>${icon("arrowRight")}</template>
    </div>
    <div class="dergi__kontrol">
      <button type="button" class="dergi__ok" data-dergi-geri aria-label="Önceki sayfa" disabled>${icon("arrowLeft")}</button>
      <span class="dergi__sayac" data-dergi-sayac aria-live="polite">Kapak</span>
      <button type="button" class="dergi__ok" data-dergi-ileri aria-label="Sonraki sayfa"${n ? "" : " disabled"}>${icon("arrowRight")}</button>
    </div>
  </div>
</section>`;
}
