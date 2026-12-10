import { banner } from "../data/site.mjs";
import { esc, ext, picture } from "./util.mjs";
import { icon } from "./icons.mjs";
import { monogram } from "./monogram.mjs";

// Büyük Shopier afişi: solda ürün fotoğrafı, sağda logo, başlık ve mağaza düğmesi.
export function shopierBannerSection() {
  const img = picture({
    name: "banner",
    widths: [1113, 760],
    size: [1113, 198],
    sizes: "(max-width: 1300px) 100vw, 1256px",
    alt: banner.alt,
    cls: "promo__media",
    media: [{ media: "(max-width: 700px)", name: "banner-mobile", widths: [400], size: [400, 198], sizes: "100vw" }],
  });
  return `<section class="promo-wrap" id="magaza" aria-labelledby="promo-title">
  <div class="container">
    <div class="promo">
      ${img}
      <div class="promo__content">
        ${monogram("promo__mono")}
        <h2 class="promo__title" id="promo-title">${esc(banner.title)}</h2>
        <p class="promo__text">${esc(banner.text)}</p>
        <a class="btn btn--gold promo__cta" ${ext(banner.cta.href)}><span>${esc(banner.cta.label)}</span>${icon("arrowUpRight")}<span class="sr-only">(yeni sekmede açılır)</span></a>
      </div>
    </div>
  </div>
</section>`;
}
