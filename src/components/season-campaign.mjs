import { fabricBg } from "./fabric.mjs";
import { season } from "../data/season.mjs";
import { esc, picture } from "./util.mjs";
import { icon } from "./icons.mjs";

// Kış kampanyası: üç parçalı yatay vitrin (doku · elde · sahne) ve kısa metin. Yalnızca season.aktif iken.
export function seasonCampaignSection() {
  const k = season.aktif && season.kampanya;
  if (!k) return "";
  const panels = k.panels
    .map(
      (p, i) => `<figure class="kis-vitrin__panel kis-vitrin__panel--${i + 1}">
      ${picture({ name: p.name, widths: p.widths, size: p.size, alt: p.alt, sizes: "(max-width: 700px) 82vw, (max-width: 1100px) 33vw, 400px", cls: "kis-vitrin__img" })}
      <figcaption class="kis-vitrin__cap">${esc(p.caption)}</figcaption>
    </figure>`,
    )
    .join("\n    ");
  return `<section class="kis-kampanya" id="kis-koleksiyonu" aria-labelledby="kis-title">
  ${fabricBg("yilbasi")}
  <div class="container">
    <div class="kis-vitrin" role="group" tabindex="0" aria-label="Kış koleksiyonu görselleri">
    ${panels}
    </div>
    <div class="kis-kampanya__copy">
      <p class="eyebrow kis-kampanya__eyebrow">${esc(k.eyebrow)}</p>
      <h2 class="kis-kampanya__title" id="kis-title">${esc(k.title)}</h2>
      <p class="kis-kampanya__text">${esc(k.text)}</p>
      <a class="btn btn--outline kis-kampanya__cta" href="${k.cta.href}"><span>${esc(k.cta.label)}</span>${icon("arrowRight")}</a>
    </div>
  </div>
</section>`;
}
