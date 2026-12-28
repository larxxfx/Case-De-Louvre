// Model vitrini: cihaz modeline göre 3D dönen ürün kartları (ILUMA i PRIME / ONE / i).
// Her model yalnızca kendi koleksiyonundaki ürünleri gösterir (src/data/catalog.mjs).
// Bu, ürünler arasında gezinmek içindir; tek ürünün 360° incelemesi ürün sayfasında ayrıdır.
// JS yoksa gizli kalır; altındaki katalog listesi tüm ürünleri gösterir.
import { sepetVerisi } from "./sepet.mjs";
import { collections } from "../data/catalog.mjs";
import { productImage, PRODUCTS, tl } from "./catalog.mjs";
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

// Fiyat yalnızca katalogda (Shopier'de doğrulanmış) varsa yazılır; yoksa satır hiç çıkmaz, tahmin edilmez.
function fiyat(p) {
  if (p.price == null) return "";
  const eski = p.oldPrice != null ? `<s class="c3d__eski"><span class="sr-only">Eski fiyat: </span>${tl(p.oldPrice)}</s> ` : "";
  return `<span class="c3d__fiyat">${eski}${tl(p.price)}</span>`;
}

function card(p, photo, c, base) {
  return `<li class="c3d__card" data-c3d-card${sepetVerisi(p)}>
  <a class="c3d__link" ${urunLink(p, base)} tabindex="-1" draggable="false">
    <span class="c3d__media">${cardImage(p, photo)}</span>
    <span class="c3d__text">
      <span class="c3d__name">${esc(p.name)}</span>${fiyat(p)}${urunLinkNot(p)}
    </span><span class="isik" aria-hidden="true"></span>
  </a>
</li>`;
}

// Model kartları bu sırayla tek yatay şeritte (16 Aralık 2026 kararı)
const MODEL_ORDER = ["iluma-i-one", "iluma-i-prime", "iluma-i", "iluma-prime", "iluma-one", "iluma", "aksesuar"];

/** first: başta açık model (ör. "iluma-i-one"). base: ürün bağlantılarının öneki. */
export function modelCarousel(products, media, { first = "iluma-i-one", base = "", boutiqueHref = "", aksesuarMagaza = "" } = {}) {
  const order = [...MODEL_ORDER, ...collections.map((c) => c.id).filter((id) => !MODEL_ORDER.includes(id))];
  // yalnızca ürünü olan modeller (vitrin sahibin seçkisini gösterir; boş sekme olmaz)
  const cols = order.map((id) => collections.find((c) => c.id === id)).filter((c) => products.some((p) => p.collection === c.id));
  const tabs = cols
    .map((c) => {
      const items = products.filter((p) => p.collection === c.id), n = items.length;
      // Kartın görseli: o modelin ilk ürününün gerçek fotoğrafı (başka modelin görseli kullanılmaz)
      const lead = items.find((p) => media[p.slug]?.photos[0]);
      const thumb = lead ? productImage({ ...lead, name: "" }, { ...media[lead.slug].photos[0], alt: "" }, { sizes: "96px" }) : "";
      // Pencere fotoğrafın kendi oranına yakın (3:4 ile 4:3 arası): fotoğraf kartı doldurur ama ürün kesilmez
      const ph = lead ? media[lead.slug].photos[0] : null;
      const oran = ph?.size ? Math.min(4 / 3, Math.max(3 / 4, ph.size[0] / ph.size[1])) : 1;
      const oranStil = ` style="aspect-ratio:${oran.toFixed(3)}"`;
      return `<button type="button" class="c3d__tab" role="tab" id="c3d-tab-${c.id}" aria-controls="c3d-${c.id}" aria-selected="${c.id === first}" tabindex="${c.id === first ? 0 : -1}" data-c3d-tab="${c.id}"><span class="c3d__thumb" aria-hidden="true"${oranStil}>${thumb}</span><span class="c3d__model"><span lang="en">${esc(c.label)}</span><span class="c3d__count">${n} ürün</span></span><span class="isik" aria-hidden="true"></span></button>`;
    })
    .join("");
  // Aksesuar kutusu (21 Aralık 2026, sahibin isteği): mağazada aksesuar ürünü yokken de model şeridinde durur; paneli
  // ürün uydurmaz, aksesuarların Shopier'e eklendiğinde burada görüneceğini söyler ve mağazaya bağlanır.
  const aksesuarBos = aksesuarMagaza && !cols.some((c) => c.id === "aksesuar");
  const aksTab = aksesuarBos ? `<button type="button" class="c3d__tab c3d__tab--bos" role="tab" id="c3d-tab-aksesuar" aria-controls="c3d-aksesuar" aria-selected="false" tabindex="-1" data-c3d-tab="aksesuar"><span class="c3d__thumb c3d__thumb--ikon" aria-hidden="true">${icon("fleur")}</span><span class="c3d__model"><span>AKSESUAR</span><span class="c3d__count">Shopier’de</span></span></button>` : "";
  const aksPanel = aksesuarBos ? `<div class="c3d__panel c3d__panel--bos" role="tabpanel" id="c3d-aksesuar" aria-labelledby="c3d-tab-aksesuar" hidden data-c3d-panel>
  <p class="c3d__bos-metin">Terea kutuları çok yakında burada yer alacak.</p>
  <p class="c3d__bos-cta"><a class="btn btn--outline" href="${esc(aksesuarMagaza)}" target="_blank" rel="noopener noreferrer">Shopier mağazamıza git ${icon("arrowUpRight")}<span class="sr-only"> (yeni sekmede açılır)</span></a></p>
</div>` : "";
  const panels = cols
    .map((c) => {
      const items = products.filter((p) => p.collection === c.id);
      return `<div class="c3d__panel" role="tabpanel" id="c3d-${c.id}" aria-labelledby="c3d-tab-${c.id}"${c.id === first ? "" : " hidden"} data-c3d-panel>
  <div class="c3d__stage" data-c3d tabindex="0" role="group" aria-roledescription="döner vitrin" aria-label="${esc(c.label)}${c.id === "aksesuar" ? "" : " uyumlu kılıflar"}, ${items.length} ürün. Sağ ve sol ok tuşlarıyla gezin, Enter ile ürünü açın.">
    <ul class="c3d__ring">${items.map((p) => card(p, media[p.slug]?.photos[0], c, base)).join("")}</ul>
  </div>
  <div class="c3d__nav">
    <button type="button" class="c3d__btn" data-c3d-prev aria-label="Önceki ürün">${icon("arrowRight")}</button>
    <p class="c3d__status" aria-live="polite" data-c3d-status></p>
    <button type="button" class="c3d__btn" data-c3d-next aria-label="Sonraki ürün">${icon("arrowRight")}</button>
  </div>${items.some((p) => sepetVerisi(p)) ? `
  <p class="c3d__sepet"><button type="button" class="sepete-ekle" data-sepet-ekle>${icon("bag")}<span data-sepet-etiket>Sepete Ekle</span><span class="sr-only"> (ortadaki ürün)</span></button></p>` : ""}
</div>`;
    })
    .join("\n");
  return `<section class="c3d" aria-labelledby="c3d-title" data-c3d-root hidden>
  <h2 class="section-rule c3d__title" id="c3d-title"><span>Modeline Göre Keşfet</span></h2>
  <div class="c3d__models${cols.length + (aksesuarBos ? 1 : 0) <= 4 ? " c3d__models--az" : ""}">
    <button type="button" class="c3d__btn c3d__mbtn" data-c3d-mprev aria-label="Önceki model">${icon("arrowRight")}</button>
    <div class="c3d__tabs" role="tablist" aria-label="Cihaz modeli" data-c3d-tabs>${tabs}${aksTab}</div>
    <button type="button" class="c3d__btn c3d__mbtn" data-c3d-mnext aria-label="Sonraki model">${icon("arrowRight")}</button>
  </div>
  ${panels}
  ${aksPanel}
  ${boutiqueHref ? `<p class="c3d__boutique"><a class="btn btn--gold" href="${boutiqueHref}">Dijital butiği gez ${icon("arrowRight")}</a></p>` : ""}
</section>`;
}
