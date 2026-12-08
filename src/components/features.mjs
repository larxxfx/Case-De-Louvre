import { features } from "../data/site.mjs";
import { esc } from "./util.mjs";
import { icon } from "./icons.mjs";

// Dört özellik: ikon + başlık + kısa açıklama, aralarında ince ayraç.
export function featuresSection() {
  const items = features
    .map(
      (f) => `<li class="feature">${icon(f.icon, "feature__icon")}<div><h3 class="feature__title">${esc(f.title)}</h3><p class="feature__text">${esc(f.text)}</p></div></li>`,
    )
    .join("");
  return `<section class="features" id="hakkimizda" aria-label="Neden Case De Louvre">
  <ul class="features__list">${items}</ul>
</section>`;
}
