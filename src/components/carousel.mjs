// Model vitrini: cihaz modeline göre 3D dönen ürün kartları (ILUMA i PRIME / ONE / i).
// Her model yalnızca kendi koleksiyonundaki ürünleri gösterir (src/data/catalog.mjs).
// Bu, ürünler arasında gezinmek içindir; tek ürünün 360° incelemesi ürün sayfasında ayrıdır.
// JS yoksa gizli kalır; altındaki katalog listesi tüm ürünleri gösterir.
import { collections } from "../data/catalog.mjs";
import { productImage } from "./catalog.mjs";
import { esc } from "./util.mjs";
import { icon } from "./icons.mjs";

// Görsel adresleri data-* içinde: kart vitrinde öne yaklaşınca carousel.js yükler (üst üste duran
// gizli kartların hepsi açılışta indirilmesin).
const lazy = (html) => html.replace(/ (src|srcset)="/g, " data-$1=\"").replace(/ loading="lazy"/, "");

function card(p, photo, c, base) {
  return `<li class="c3d__card" data-c3d-card>
  <a class="c3d__link" href="${base}${p.slug}/" tabindex="-1" draggable="false">
    <span class="c3d__media">${lazy(productImage(p, photo, { sizes: "(max-width: 600px) 62vw, 340px" }))}</span>
    <span class="c3d__text">
      <span class="c3d__name">${esc(p.name)}</span>
    </span>
  </a>
</li>`;
}

/** first: başta açık model (ör. "iluma-i-one"). base: ürün bağlantılarının öneki. */
export function modelCarousel(products, media, { first = "iluma-i-one", base = "", boutiqueHref = "" } = {}) {
  const order = [first, ...collections.map((c) => c.id).filter((id) => id !== first)];
  // yalnızca ürünü olan modeller (vitrin sahibin seçkisini gösterir; boş sekme olmaz)
  const cols = order.map((id) => collections.find((c) => c.id === id)).filter((c) => products.some((p) => p.collection === c.id));
  const tabs = cols
    .map((c) => {
      const n = products.filter((p) => p.collection === c.id).length;
      return `<button type="button" class="c3d__tab" role="tab" id="c3d-tab-${c.id}" aria-controls="c3d-${c.id}" aria-selected="${c.id === first}" tabindex="${c.id === first ? 0 : -1}" data-c3d-tab="${c.id}"><span lang="en">${esc(c.label)}</span><span class="c3d__count">${n} ürün</span></button>`;
    })
    .join("");
  const panels = cols
    .map((c) => {
      const items = products.filter((p) => p.collection === c.id);
      return `<div class="c3d__panel" role="tabpanel" id="c3d-${c.id}" aria-labelledby="c3d-tab-${c.id}"${c.id === first ? "" : " hidden"} data-c3d-panel>
  <div class="c3d__stage" data-c3d tabindex="0" role="group" aria-roledescription="döner vitrin" aria-label="${esc(c.label)} uyumlu kılıflar, ${items.length} ürün. Sağ ve sol ok tuşlarıyla gezin, Enter ile ürünü açın.">
    <ul class="c3d__ring">${items.map((p) => card(p, media[p.slug]?.photos[0], c, base)).join("")}</ul>
  </div>
  <div class="c3d__nav">
    <button type="button" class="c3d__btn" data-c3d-prev aria-label="Önceki ürün">${icon("arrowRight")}</button>
    <p class="c3d__status" aria-live="polite" data-c3d-status></p>
    <button type="button" class="c3d__btn" data-c3d-next aria-label="Sonraki ürün">${icon("arrowRight")}</button>
  </div>
</div>`;
    })
    .join("\n");
  return `<section class="c3d" aria-labelledby="c3d-title" data-c3d-root hidden>
  <h2 class="section-rule c3d__title" id="c3d-title"><span>Modeline Göre Keşfet</span></h2>
  <div class="c3d__tabs" role="tablist" aria-label="Cihaz modeli">${tabs}</div>
  ${panels}
  ${boutiqueHref ? `<p class="c3d__boutique"><a class="btn btn--gold" href="${boutiqueHref}">Dijital butiği gez ${icon("arrowRight")}</a></p>` : ""}
</section>`;
}
