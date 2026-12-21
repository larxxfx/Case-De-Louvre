import { banner } from "../data/site.mjs";
import { esc, ext, picture, urunLink, urunLinkNot } from "./util.mjs";
import { icon } from "./icons.mjs";
import { monogram } from "./monogram.mjs";

// Büyük Shopier afişi: solda ürün fotoğrafı, sağda logo, başlık ve mağaza düğmesi.
// 21 Aralık 2026: Shopier kataloğunda afişte iki gerçek Shopier ürünü yan yana (sahibin kendi fotoğrafları).
const AFIS_URUNLERI = ["i-prime-siyah-kapitone-deri-kilif", "i-one-taba-kroko-deri-kilif"];

export function shopierBannerSection({ products = [], media = {} } = {}) {
  // Ürün fotoğrafı (21 Aralık 2026, tools/prepare_promo_urun.py): iki gerçek ürün çekimi yan yana (leopar desenli kılıf
  // görseli yerine). Masaüstünde solda kendi sütununda, tablet ve telefonda üstte.
  const img = picture({
    name: "promo-ikili",
    widths: [1633, 1100, 664],
    size: [1633, 600],
    sizes: "(max-width: 900px) 100vw, 56vw",
    alt: banner.alt,
    cls: "promo__media promo__media--foto",
  });
  const ikili = AFIS_URUNLERI.map((s) => products.find((p) => p.slug === s)).filter((p) => p && media[p.slug]?.photos[0]?.remote);
  const gorsel = ikili.length === 2
    ? `<div class="promo__media promo__media--foto promo__media--ikili">${ikili.map((p) => `<a ${urunLink(p, "urunler/")} tabindex="-1"><img src="${esc(media[p.slug].photos[0].remote)}" width="1000" height="1000" alt="${esc(p.fullName)}" loading="lazy" decoding="async" referrerpolicy="no-referrer"></a>`).join("")}</div>`
    : img;
  return `<section class="promo-wrap" id="magaza" aria-labelledby="promo-title">
  <div class="container">
    <div class="promo">
      ${gorsel}
      <div class="promo__content">
        ${monogram("promo__mono")}
        <h2 class="promo__title" id="promo-title">${esc(banner.title)}</h2>
        <p class="promo__text">${esc(banner.text)}</p>
        <a class="btn btn--gold promo__cta" ${ext(banner.cta.href)}><span>${esc(banner.cta.label)}</span>${icon("arrowUpRight")}<span class="sr-only"> (yeni sekmede açılır)</span></a>
      </div>
    </div>
  </div>
</section>`;
}
