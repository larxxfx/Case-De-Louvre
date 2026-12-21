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
  const kose = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M2 38V14C2 7.4 7.4 2 14 2h24" /><path d="M8 38V17c0-5 4-9 9-9h21" opacity=".55"/><circle cx="14" cy="14" r="2.2"/></svg>`;
  return `<section class="promo-wrap promo-wrap--lux" id="magaza" aria-labelledby="promo-title">
  <div class="container">
    <div class="promo promo--lux">
      <span class="promo__cerceve" aria-hidden="true"></span>
      ${["ust-sol", "ust-sag", "alt-sol", "alt-sag"].map((k) => `<span class="promo__kose promo__kose--${k}">${kose}</span>`).join("")}
      <div class="promo__vitrin">${gorsel}<span class="promo__isik" aria-hidden="true"></span></div>
      <div class="promo__content">
        ${monogram("promo__mono")}
        <p class="promo__ust">CASE DE LUEVRA · SHOPIER</p>
        <h2 class="promo__title" id="promo-title"><span>${esc(banner.title)}</span></h2>
        <p class="promo__ayrac" aria-hidden="true"><i></i>${icon("fleur")}<i></i></p>
        <p class="promo__text">${esc(banner.text)}</p>
        <a class="btn btn--gold promo__cta" ${ext(banner.cta.href)}><span>${esc(banner.cta.label)}</span>${icon("arrowUpRight")}<span class="sr-only"> (yeni sekmede açılır)</span></a>
      </div>
    </div>
  </div>
</section>`;
}
