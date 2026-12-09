// Dijital butik: tek, sürekli bir CSS 3D mekân. Kamera parmak/fare/tekerlek/klavye ile hareket eder.
// Mekân yüzeyleri ChatGPT'nin hazırladığı kumaş ve mermer görselleridir; ürünler gerçek fotoğraflardır.
// Fiyat/stok gösterilmez (doğrulanmadı); satın alma her ürünün kendi Shopier sayfasına gider.
import { boutique } from "../data/site.mjs";
import { collections, collectionOf } from "../data/catalog.mjs";
import { layout } from "../layout.mjs";
import { productImage } from "../components/catalog.mjs";
import { esc } from "../components/util.mjs";

const lazy = (html) => html.replace(/ (src|srcset)="/g, " data-$1=\"").replace(/ loading="lazy"/, "");

// Ölçüler (CSS pikseli, 3D birim): koridor genişliği 2·HALF, kartlar duvarlarda STEP aralıkla.
const HALF = 560;
const STEP = 380;
const ENTRY = 900; // girişten ilk salona
const GAP = 520; // salon arası geçit

export function boutiquePage({ css, js, products, media }) {
  let z = ENTRY;
  const salons = [];
  const cards = [];
  // Önce ILUMA i ONE (en geniş koleksiyon), sonra PRIME ve i.
  const order = ["iluma-i-one", "iluma-i-prime", "iluma-i"].map((id) => collections.find((c) => c.id === id));
  for (const c of order) {
    const items = products.filter((p) => p.collection === c.id);
    const start = z;
    items.forEach((p, i) => {
      const side = i % 2 ? 1 : -1;
      const cz = start + 260 + Math.floor(i / 2) * STEP;
      cards.push({ p, side, z: cz, salon: c.id });
    });
    const len = 260 + Math.ceil(items.length / 2) * STEP + 120;
    salons.push({ c, start, end: start + len, n: items.length });
    z = start + len + GAP;
  }
  const total = z;

  // Duvarlar 400'lük parçalar: göz arkasında kalan parçalar gizlenebilsin (bellek ve Safari çizimi).
  const wall = (side, from, to, img) => {
    const out = [];
    for (let a = from; a < to; a += 400) {
      const len = Math.min(400, to - a);
      out.push(`<div class="bq-wall bq-wall--${side < 0 ? "l" : "r"} bq-${img}" style="--z:${a};--len:${len};--off:${a % 1200}" data-bq-z="${a}" data-bq-len="${len}"></div>`);
    }
    return out.join("");
  };
  const surfaces = [];
  // Giriş koridoru + salonlar + geçitler: kesintisiz duvar, zemin ve tavan.
  let prev = 0;
  for (const s of salons) {
    surfaces.push(wall(-1, prev, s.start, "velvet-b"), wall(1, prev, s.start, "velvet-b"));
    surfaces.push(wall(-1, s.start, s.end, "velvet-a"), wall(1, s.start, s.end, "velvet-a"));
    surfaces.push(`<div class="bq-arch" style="--z:${s.start}" data-bq-z="${s.start}" data-bq-len="1" aria-hidden="true"><span class="bq-arch__name">${esc(s.c.label)}</span></div>`);
    prev = s.end;
  }
  surfaces.push(wall(-1, prev, total, "velvet-b"), wall(1, prev, total, "velvet-b"));
  for (let a = -800; a < total + 400; a += 800) {
    surfaces.push(`<div class="bq-floor" style="--z:${a}" data-bq-z="${a}" data-bq-len="800"></div><div class="bq-ceil" style="--z:${a}" data-bq-z="${a}" data-bq-len="800"></div>`);
  }
  surfaces.push(`<div class="bq-end" style="--z:${total}" data-bq-z="${total}" data-bq-len="1"><span>${esc(boutique.brandName)}</span></div>`);

  const cardHtml = cards
    .map(({ p, side, z: cz, salon }) => {
      const c = collectionOf(p);
      return `<a class="bq-card bq-card--${side < 0 ? "l" : "r"}" style="--z:${cz}" href="../urunler/${p.slug}/" data-bq-card data-bq-z="${cz}" data-bq-len="300" data-side="${side}" data-salon="${salon}" data-name="${esc(p.name)}" data-device="${esc(c.device)}" data-shopier="${esc(p.shopierUrl)}" draggable="false">
  <span class="bq-card__frame">${lazy(productImage(p, media[p.slug].photos[0], { sizes: "300px" }))}</span>
  <span class="bq-card__ledge" aria-hidden="true"></span>
  <span class="bq-card__name">${esc(p.name)}</span>
</a>`;
    })
    .join("\n");

  const stops = [{ id: "giris", label: boutique.entranceLabel, z: 0 }, ...salons.map((s) => ({ id: s.c.id, label: s.c.label, z: s.start + 120, n: s.n }))];
  const nav = stops
    .map((s) => `<button type="button" class="bq-stop" data-bq-stop data-z="${s.z}" data-id="${s.id}">${esc(s.label)}${s.n ? `<span>${s.n}</span>` : ""}</button>`)
    .join("");

  return layout({
    root: "../",
    path: "butik/",
    current: "",
    title: `Dijital Butik | ${boutique.brandName}`,
    description: "IQOS ILUMA kılıf koleksiyonlarını dijital butikte gezin: ILUMA i ONE, ILUMA i PRIME ve ILUMA i salonları.",
    css,
    js,
    preloadItalic: false,
    main: `<section class="bq" data-bq data-total="${total}" data-half="${HALF}" aria-label="Dijital butik. Yukarı-aşağı kaydırarak ilerleyin, sağa-sola sürükleyerek bakın.">
  <div class="bq-view" data-bq-view tabindex="0" role="application" aria-roledescription="3D butik" aria-label="Dijital butik. Yukarı ve aşağı ok tuşlarıyla ilerleyin, sağ ve sol ok tuşlarıyla bakın, Enter ile en yakın ürüne yaklaşın.">
    <div class="bq-world" data-bq-world>
      <div class="bq-intro" style="--z:250" data-bq-z="250" data-bq-len="1" data-bq-intro><p class="bq-intro__brand">${esc(boutique.brandName)}</p><p class="bq-intro__title">${esc(boutique.headline)}</p></div>
      ${surfaces.join("\n      ")}
      ${cardHtml}
    </div>
  </div>
  <p class="bq-hint" data-bq-hint>${esc(boutique.intro)}</p>
  <nav class="bq-nav" aria-label="Butik bölümleri">${nav}</nav>
  <div class="bq-panel" data-bq-panel hidden role="dialog" aria-modal="false" aria-labelledby="bq-panel-name">
    <p class="bq-panel__device" data-bq-device></p>
    <h1 class="bq-panel__name" id="bq-panel-name" data-bq-name></h1>
    <div class="bq-panel__actions">
      <a class="btn btn--gold" data-bq-open href="#">Ürünü incele</a>
      <a class="btn btn--outline" data-bq-buy href="#" target="_blank" rel="noopener">Shopier’de satın al<span class="sr-only"> (yeni sekmede açılır)</span></a>
    </div>
    <button type="button" class="bq-panel__back" data-bq-back>Mağazaya dön</button>
  </div>
  <noscript><p class="bq-noscript">Butik için JavaScript gerekir. <a href="../urunler/">Tüm ürünler</a></p></noscript>
</section>`,
  });
}
