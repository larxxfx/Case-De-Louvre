import { products } from "../data/site.mjs";
import { esc, ext, picture } from "./util.mjs";
import { icon } from "./icons.mjs";

// Üç koleksiyon kartı; her kart kendi Shopier ürün sayfasına gider.
export function collectionsSection() {
  const cards = products
    .map(
      (p) => `<li class="card">
      <a class="card__link" ${ext(p.shopierUrl)} aria-label="${esc(p.name)}, ${esc(p.series)}: Shopier’de incele (yeni sekmede açılır)">
        ${picture({ name: p.image, widths: [646, 420], size: [646, 376], sizes: "(max-width: 700px) calc(100vw - 40px), 33vw", alt: p.alt, cls: "card__media" })}
        <span class="card__body">
          <span class="card__title">${esc(p.name)}</span>
          <span class="card__series">${esc(p.series)}</span>
        </span>
        ${icon("arrowRight", "card__arrow")}
      </a>
    </li>`,
    )
    .join("\n    ");
  return `<section class="collections" id="koleksiyonlar" aria-labelledby="collections-title">
  <div class="container">
    <h2 class="section-rule" id="collections-title"><span>KOLEKSİYONLAR</span></h2>
    <ul class="collections__grid" id="urunler">
    ${cards}
    </ul>
  </div>
</section>`;
}
