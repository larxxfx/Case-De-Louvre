// Model vitrini: cihaz modeline göre 3D dönen ürün kartları (ILUMA i PRIME / ONE / i).
// Her model yalnızca kendi koleksiyonundaki ürünleri gösterir (src/data/catalog.mjs).
// Bu, ürünler arasında gezinmek içindir; tek ürünün 360° incelemesi ürün sayfasında ayrıdır.
// JS yoksa gizli kalır; altındaki katalog listesi tüm ürünleri gösterir.
import { collections } from "../data/catalog.mjs";
import { productImage, PRODUCTS } from "./catalog.mjs";
import { esc, urunLink, urunLinkNot } from "./util.mjs";
import { icon } from "./icons.mjs";

// Vitrin kartı görseli sade tutulur (113 ürün tek sayfada): tek <img>, WebP srcset + JPEG yedek, data-* ile tembel
function cardImage(p, photo) {
  if (!photo) return productImage(p, photo);
  if (photo.remote) return `<img data-src="${esc(photo.remote)}" data-srcset="${esc(photo.remote)} 1000w" sizes="(max-width: 600px) 62vw, 340px" width="${photo.size[0]}" height="${photo.size[1]}" alt="${esc(p.name)}" decoding="async" referrerpolicy="no-referrer">`;
  const b = `${PRODUCTS}/${p.slug}/photos/${photo.name}`;
  const ws = photo.widths.filter((w) => w <= 960);
  const kare = Math.abs(photo.size[0] / photo.size[1] - 1) <= 0.02;
  return `<img${kare ? "" : ' class="sigdir"'} data-src="${b}-${ws.at(-1)}.jpg" data-srcset="${ws.map((w) => `${b}-${w}.webp ${w}w`).join(", ")}" sizes="(max-width: 600px) 62vw, 340px" width="${photo.size[0]}" height="${photo.size[1]}" alt="${esc(p.name)}" decoding="async">`;
}

function card(p, photo, c, base) {
  return `<li class="c3d__card" data-c3d-card>
  <a class="c3d__link" ${urunLink(p, base)} tabindex="-1" draggable="false">
    <span class="c3d__media">${cardImage(p, photo)}</span>
    <span class="c3d__text">
      <span class="c3d__name">${esc(p.name)}</span>${urunLinkNot(p)}
    </span>
  </a>
</li>`;
}

// Model kartları bu sırayla tek yatay şeritte (16 Aralık 2026 kararı)
const MODEL_ORDER = ["iluma-i-one", "iluma-i-prime", "iluma-i", "iluma-prime", "iluma-one", "iluma", "aksesuar"];

/** first: başta açık model (ör. "iluma-i-one"). base: ürün bağlantılarının öneki. */
export function modelCarousel(products, media, { first = "iluma-i-one", base = "", boutiqueHref = "" } = {}) {
  const order = [...MODEL_ORDER, ...collections.map((c) => c.id).filter((id) => !MODEL_ORDER.includes(id))];
  // yalnızca ürünü olan modeller (vitrin sahibin seçkisini gösterir; boş sekme olmaz)
  const cols = order.map((id) => collections.find((c) => c.id === id)).filter((c) => products.some((p) => p.collection === c.id));
  const tabs = cols
    .map((c) => {
      const items = products.filter((p) => p.collection === c.id), n = items.length;
      // Kartın görseli: o modelin ilk ürününün gerçek fotoğrafı (başka modelin görseli kullanılmaz)
      const lead = items.find((p) => media[p.slug]?.photos[0]);
      const thumb = lead ? productImage({ ...lead, name: "" }, { ...media[lead.slug].photos[0], alt: "" }, { sizes: "96px" }) : "";
      return `<button type="button" class="c3d__tab" role="tab" id="c3d-tab-${c.id}" aria-controls="c3d-${c.id}" aria-selected="${c.id === first}" tabindex="${c.id === first ? 0 : -1}" data-c3d-tab="${c.id}"><span class="c3d__thumb" aria-hidden="true">${thumb}</span><span class="c3d__model"><span lang="en">${esc(c.label)}</span><span class="c3d__count">${n} ürün</span></span></button>`;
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
  <div class="c3d__models">
    <button type="button" class="c3d__btn c3d__mbtn" data-c3d-mprev aria-label="Önceki model">${icon("arrowRight")}</button>
    <div class="c3d__tabs" role="tablist" aria-label="Cihaz modeli" data-c3d-tabs>${tabs}</div>
    <button type="button" class="c3d__btn c3d__mbtn" data-c3d-mnext aria-label="Sonraki model">${icon("arrowRight")}</button>
  </div>
  ${panels}
  ${boutiqueHref ? `<p class="c3d__boutique"><a class="btn btn--gold" href="${boutiqueHref}">Dijital butiği gez ${icon("arrowRight")}</a></p>` : ""}
</section>`;
}
