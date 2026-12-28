import fs from "node:fs";
import { fabricBg } from "../components/fabric.mjs";
import { site } from "../data/site.mjs";
import { collections, collectionOf } from "../data/catalog.mjs";
import { layout } from "../layout.mjs";
import { esc } from "../components/util.mjs";
import { monogramResim } from "../components/monogram.mjs";
import { priceHtml, stockBadge } from "../components/catalog.mjs";

// Showroom (/showroom/ ve /showroom/<koleksiyon>/): bütün katalog, elle liste yok. Katalogdaki her ürün kendi koleksiyon
// sayfasına ve "Tümü"ne kendiliğinden girer. Ürünler yay şeklinde dizilir; seçilen ürün merkeze gelir, diğerleri kenara
// çekilir, mermer kaide sahneye girer ve ürün kaidenin üstüne oturur. Görsel kaynağı ürüne göre:
//   kesim  tedarikçi fotoğrafından çıkarılmış gerçek açılar (tools/prepare_showroom.py, src/assets/showroom/manifest.json);
//          birden çok açı varsa sürükleyerek gerçek açılar arasında geçilir (kare üretilmez, 360° değildir)
//   foto   ürün klasöründeki gerçek fotoğraflar (src/assets/products/<slug>/photos), çerçeveli kadrajda; kesilmez
//   yok    fotoğrafı olmayan ürün: yer tutucu; derlemede raporlanır
// 360° yalnızca ürünün doğrulanmış 36/72 karelik çekimi varsa ürün sayfasında açılır (burada döndürme üretilmez).
// Fiyat, stok ve Shopier bağlantısı yalnızca doğrulanmış katalog verisinden; eksik veri tahmin edilmez.
const KOK = "showroom";

function gorunumler(p, manifest, media) {
  const kesim = manifest[p.slug];
  if (kesim && kesim.length) {
    const views = kesim.map((v) => ({ s560: `assets/showroom/${p.slug}/aci-${v.n}-560.webp`, s960: `assets/showroom/${p.slug}/aci-${v.n}-960.webp`, aspect: +(v.w / v.h).toFixed(4), label: v.label }));
    let main = views.findIndex((v) => /geniş yüz/i.test(v.label));
    if (main < 0) main = views.reduce((b, v, i) => (v.aspect > views[b].aspect ? i : b), 0); // ana görünüm: en geniş yüz
    return { kind: "kesim", views, main };
  }
  const photos = media[p.slug]?.photos || [];
  if (photos.length) {
    const views = photos.map((ph, i) => {
      if (ph.remote) return { s560: ph.remote, s960: ph.remote, aspect: +(ph.size[0] / ph.size[1]).toFixed(4), label: photos.length > 1 ? `Fotoğraf ${i + 1}` : "Ürün fotoğrafı" };
      const ws = [...ph.widths].sort((a, b) => a - b), kucuk = ws.find((w) => w >= 500) || ws.at(-1);
      const yol = (w) => `assets/products/${p.slug}/photos/${ph.name}-${w}.webp`;
      return { s560: yol(kucuk), s960: yol(ws.at(-1)), aspect: +(ph.size[0] / ph.size[1]).toFixed(4), label: photos.length > 1 ? `Fotoğraf ${i + 1}` : "Ürün fotoğrafı" };
    });
    return { kind: "foto", views, main: 0 };
  }
  return { kind: "yok", views: [], main: 0 };
}

/** Bütün katalog için showroom verisi ve eksik görsel raporu. Yeni ürün katalogda olduğu anda buradadır. */
export function showroomData(products, media) {
  const manifest = JSON.parse(fs.readFileSync(new URL("../assets/showroom/manifest.json", import.meta.url)));
  const items = products.map((p) => {
    const c = collectionOf(p), g = gorunumler(p, manifest, media);
    return {
      slug: p.slug, name: p.name, collection: c.id, device: p.device || c.device, href: `urunler/${p.slug}/`,
      kind: g.kind, views: g.views, main: g.main,
      price: priceHtml(p, "sx-panel__price"), stock: stockBadge(p), shopier: p.shopierUrl || null,
    };
  });
  const rapor = { kesim: items.filter((i) => i.kind === "kesim").length, foto: items.filter((i) => i.kind === "foto").length, yok: items.filter((i) => i.kind === "yok").map((i) => i.slug), cokAci: items.filter((i) => i.views.length > 1).length };
  return { items, rapor };
}

/** Koleksiyon sayfaları: "Tümü" (/showroom/) ve ürünü olan her koleksiyon (/showroom/<id>/). */
export function showroomPages(items) {
  const say = (id) => items.filter((i) => i.collection === id).length;
  return [{ id: "tumu", path: `${KOK}/`, label: "Tümü", items }, ...collections.filter((c) => say(c.id)).map((c) => ({ id: c.id, path: `${KOK}/${c.id}/`, label: c.label, items: items.filter((i) => i.collection === c.id) }))];
}

export function showroomPage({ css, js, page, pages }) {
  const root = "../".repeat(page.path.split("/").filter(Boolean).length);
  const items = page.items.map((i) => ({ ...i, href: root + i.href }));
  const start = Math.floor((items.length - 1) / 2);
  const first = items[start];
  const baslik = page.id === "tumu" ? "TÜM KOLEKSİYONLAR" : page.id === "aksesuar" ? "AKSESUARLAR" : `${page.label} KOLEKSİYONU`;
  const product = (p, i) => {
    const v = p.views[p.main];
    const lazy = Math.abs(i - start) > 3 ? ' loading="lazy"' : "";
    const img = v
      ? `<img class="sx-item__img" src="${v.s560}" srcset="${v.s560} ${Math.round(560 * v.aspect)}w, ${v.s960} ${Math.round(960 * v.aspect)}w" sizes="(min-width: 900px) 200px, 140px" alt="" width="${Math.round(560 * v.aspect)}" height="560" draggable="false"${lazy}>`
      : `<span class="sx-item__ph" aria-hidden="true">CASE DE LUEVRA<small>Fotoğraf yakında</small></span>`;
    return `<li class="sx-item sx-item--${p.kind}" data-sx-item="${i}" style="--a:${v ? v.aspect : 0.62}">
      <button type="button" class="sx-item__btn" aria-label="${esc(p.name)} — incele">
        <span class="sx-item__shadow" aria-hidden="true"></span>
        ${img}
      </button>
    </li>`;
  };
  const filtre = pages
    .map((pg) => `<li><a href="${root}${pg.path}"${pg.id === page.id ? ' aria-current="page"' : ""}>${esc(pg.label)} <span>${pg.items.length}</span></a></li>`)
    .join("");

  return layout({
    root,
    path: page.path,
    title: page.id === "tumu" ? `Showroom | ${site.brand}` : `${page.label} · Showroom | ${site.brand}`,
    description: page.id === "tumu" ? "CASE DE LUEVRA IQOS ILUMA kılıf ve aksesuarlarını mermer kaide üzerinde yakından inceleyin." : `CASE DE LUEVRA ${page.label} koleksiyonunu mermer kaide üzerinde yakından inceleyin.`,
    css,
    js,
    bare: true,
    preloadItalic: true,
    main: `<div class="sx" data-sx data-start="${start}">
  <script type="application/json" data-sx-data>${JSON.stringify(items).replace(/</g, "\\u003c")}</script>
  <header class="sx-top">
    <a href="${root}magaza/">‹ Mağaza</a>
    <p class="sx-top__brand">${esc(site.brand)}<span>PARIS</span></p>
    <a href="${root}urunler/">Tüm ürünler</a>
  </header>
  <nav class="sx-filtre" aria-label="Koleksiyon"><ul>${filtre}</ul></nav>

  <section class="sx-stage" aria-label="Showroom: ${esc(page.id === "tumu" ? "tüm koleksiyonlar" : page.label)}">
    ${fabricBg("showroom", { eager: true, cls: "sx-bg" })}

    <div class="sx-head" data-sx-head>
      <p class="sx-head__kicker">${esc(baslik)}</p>
      <p class="sx-head__title">Zamansız tasarım, <span>seçkin dokunuş.</span></p>
    </div>

    <div class="sx-world" data-sx-world>
      <div class="sx-pod" aria-hidden="true">
        <div class="sx-pod__side"><span>360° · Koleksiyonu döndürerek inceleyin</span></div>
        <div class="sx-pod__top"><div class="sx-pod__disk">${monogramResim("sx-pod__mono", { sizes: "88px", alt: "", lazy: true })}<span class="sx-pod__ad">CASE DE LUEVRA</span></div></div>
      </div>
      <ul class="sx-row" data-sx-row aria-label="Ürünler">
        <li class="sx-plinth" data-sx-plinth aria-hidden="true"><img src="assets/showroom/sahne/kaide-800.webp" srcset="assets/showroom/sahne/kaide-800.webp 800w, assets/showroom/sahne/kaide-1400.webp 1400w" sizes="(min-width: 900px) 86vh, 88vw" alt="" width="800" height="322" draggable="false"></li>
        ${items.map(product).join("")}</ul>
    </div>

    <div class="sx-rail" data-sx-rail>
      <button type="button" class="sx-arrow" data-sx-prev aria-label="Önceki ürün">‹</button>
      <div class="sx-name" aria-live="polite">
        <p class="sx-name__device" data-sx-device>${esc(first.device)}</p>
        <p class="sx-name__title" data-sx-name>${esc(first.name)}</p>
        <button type="button" class="sx-btn" data-sx-open>Kaidede incele</button>
      </div>
      <button type="button" class="sx-arrow" data-sx-next aria-label="Sonraki ürün">›</button>
    </div>

    <aside class="sx-panel" data-sx-panel hidden aria-labelledby="sx-p-name">
      <p class="sx-panel__device" data-sx-p-device></p>
      <h1 class="sx-panel__name" id="sx-p-name" data-sx-p-name tabindex="-1"></h1>
      <div class="sx-panel__fiyat" data-sx-p-price></div>
      <p class="sx-panel__view" data-sx-p-viewrow><span data-sx-p-view></span> · <span data-sx-p-count></span></p>
      <p class="sx-panel__note" data-sx-p-note></p>
      <div class="sx-panel__actions">
        <a class="sx-btn sx-btn--solid" data-sx-p-page href="#">Ürün sayfası</a>
        <a class="sx-btn" data-sx-p-shop href="${esc(site.instagram.url)}" target="_blank" rel="noopener"><span data-sx-p-shop-text>Instagram’dan Bilgi Al</span><span class="sr-only"> (yeni sekmede açılır)</span></a>
      </div>
      <button type="button" class="sx-back" data-sx-back>‹ Koleksiyona dön</button>
    </aside>

    <div class="sx-tools" data-sx-tools hidden>
      <div class="sx-views" role="group" aria-label="Çok açılı görüntüleyici: gerçek açı fotoğrafları" data-sx-views></div>
      <div class="sx-zoom" role="group" aria-label="Yakınlaştırma">
        <button type="button" data-sx-zoom="-1" aria-label="Uzaklaştır">−</button>
        <button type="button" data-sx-zoom="1" aria-label="Yakınlaştır">+</button>
      </div>
    </div>
  </section>
</div>
<div class="sx-iz" data-sx-iz aria-hidden="true">${items.map(() => "<span></span>").join("")}</div>`,
  });
}
