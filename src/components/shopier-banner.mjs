import { banner } from "../data/site.mjs";
import { esc, ext, picture } from "./util.mjs";
import { icon } from "./icons.mjs";
import { monogram } from "./monogram.mjs";

// Büyük Shopier afişi: solda ürün fotoğrafı, sağda logo, başlık ve mağaza düğmesi.
// 21 Aralık 2026 (sahibin isteği): afişte sahibin stüdyo çekimi — bordo kadife fon önünde, taş kaide üstünde bordo
// kapitone kılıf (design/reference/referans-12-shopier-afis-studyo.png). Görsel kırpılmaz; ürün kadrajın ortasında kalır.
export function shopierBannerSection() {
  const gorsel = picture({
    name: "promo-studyo",
    widths: [1448, 1000, 700],
    size: [1448, 1086],
    sizes: "(max-width: 900px) 100vw, 56vw",
    alt: banner.alt,
    cls: "promo__media promo__media--foto promo__media--studyo",
  });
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
