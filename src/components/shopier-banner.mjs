import { banner } from "../data/site.mjs";
import { esc, ext, picture } from "./util.mjs";
import { icon } from "./icons.mjs";
import { monogram } from "./monogram.mjs";

// Büyük Shopier afişi: solda ürün fotoğrafı, sağda logo, başlık ve mağaza düğmesi.
export function shopierBannerSection() {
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
  return `<section class="promo-wrap" id="magaza" aria-labelledby="promo-title">
  <div class="container">
    <div class="promo">
      ${img}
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
