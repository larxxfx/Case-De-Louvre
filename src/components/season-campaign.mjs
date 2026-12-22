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
  // Bant: Emir'in pencere, kar, fener ve mermer kaide sahnesi (tools/prepare_yilbasi.py). Görsel CSS zemini olarak
  // kullanılır (ürün görseli değildir, ekranın oranına göre kırpılabilir); başlık ve düğme sahnenin ortasında.
  return `<section class="kis-kampanya" id="kis-koleksiyonu" aria-labelledby="kis-title">
  ${fabricBg("yilbasi")}
  <div class="yb-bant">
    <div class="yb-bant__sahne" aria-hidden="true"></div>
    <div class="kis-kampanya__copy yb-bant__metin">
      <span class="yb-bant__fleur" aria-hidden="true">${icon("fleur")}</span>
      <p class="eyebrow kis-kampanya__eyebrow">${esc(k.eyebrow)}</p>
      <h2 class="kis-kampanya__title" id="kis-title">${esc(k.title)}</h2>
      <p class="kis-kampanya__text">${esc(k.text)}</p>
      <a class="btn btn--outline kis-kampanya__cta" href="${k.cta.href}" data-perde-gecis><span>${esc(k.cta.label)}</span>${icon("arrowRight")}</a>
    </div>
  </div>
  <div class="container">
    <div class="kis-vitrin" role="group" tabindex="0" aria-label="Kış koleksiyonu görselleri">
    ${panels}
    </div>
  </div>
</section>`;
}
