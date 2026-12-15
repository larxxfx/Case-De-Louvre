// Showroom (/showroom/): canlı sitede yayında, site haritasında.
// Sahibin gönderdiği gerçek görsellerle: bordo saten arka plan, mevcut mermer kaide fotoğrafı (arka planı ayrılmış),
// tedarikçi kataloğundaki gerçek ürün fotoğrafları. Ürünler yan yana yay şeklinde dizilir; seçilen ürün merkeze gelir,
// mermer kaide sahneye girer ve ürün kaidenin üstüne oturur. Detayda katalogdaki gerçek açı fotoğrafları arasında geçilir;
// açılar arasında kare üretilmez: gerçek 3D model yoktur, 360° çekim değildir (sayfada yazar). Otomatik açı turu yoktur:
// açı yalnızca kullanıcı sürükleyince, düğmeyle ya da ok tuşuyla değişir (çok açılı görüntüleyici).
// Fiyat ve stok verisi doğrulanmadığı için gösterilmez. Bileşen bağımsızdır: ana sayfaya bölüm olarak eklenebilir.
import fs from "node:fs";
import { site } from "../data/site.mjs";
import { collectionOf } from "../data/catalog.mjs";
import { layout } from "../layout.mjs";
import { esc } from "../components/util.mjs";

const nb = (t) => t.replace(/([A-Z])-(\d+)$/, "$1\u2011$2"); // model kodu (C-52) satır sonunda bölünmez
const ORDER = ["iluma-one-kilif-c-52", "iluma-i-one-deri-kilif-c-60", "iluma-one-yilan-desenli-kilif-c-31", "iluma-one-kilif-c-53", "iluma-one-modelli-kilif-c-32", "iluma-i-one-renkli-deri-kilif-c-61", "iluma-one-kilif-c-55"];

export function showroomPage({ css, js, products }) {
  const manifest = JSON.parse(fs.readFileSync(new URL("../assets/showroom/manifest.json", import.meta.url)));
  const items = ORDER.map((slug) => {
    const p = products.find((x) => x.slug === slug);
    if (!p || !manifest[slug]) throw new Error(`showroom: ${slug} katalogda ya da görsellerde yok`);
    const views = manifest[slug].map((v) => ({ src: `../assets/showroom/${slug}/aci-${v.n}`, aspect: +(v.w / v.h).toFixed(4), label: v.label }));
    const main = views.findIndex((v) => /geniş yüz/i.test(v.label)); // ana görsel: geniş yüz
    return { slug, name: p.name, code: p.code, device: collectionOf(p).device, href: `../urunler/${slug}/`, views, main: main < 0 ? views.length - 1 : main };
  });
  const start = items.findIndex((p) => p.slug === "iluma-one-kilif-c-53");
  const first = items[start];
  const product = (p, i) => {
    const v = p.views[p.main];
    return `<li class="sx-item" data-sx-item="${i}" style="--a:${v.aspect}">
      <button type="button" class="sx-item__btn" aria-label="${esc(p.name)} — incele">
        <span class="sx-item__shadow" aria-hidden="true"></span>
        <img class="sx-item__img" src="${v.src}-560.webp" srcset="${v.src}-560.webp 152w, ${v.src}-960.webp 260w" sizes="(min-width: 900px) 160px, 110px" alt="" width="${Math.round(560 * v.aspect)}" height="560" draggable="false"${i === start ? "" : ' loading="lazy"'}>
      </button>
    </li>`;
  };

  return layout({
    root: "../",
    path: "showroom/",
    title: `Showroom | ${site.brand}`,
    description: "CASE DE LUEVRA IQOS ILUMA kılıflarını mermer kaide üzerinde yakından inceleyin.",
    css,
    js,
    bare: true,
    preloadItalic: true,
    main: `<div class="sx" data-sx data-start="${start}">
  <script type="application/json" data-sx-data>${JSON.stringify(items).replace(/</g, "\\u003c")}</script>
  <header class="sx-top">
    <a href="../magaza/">‹ Mağaza</a>
    <p class="sx-top__brand">${esc(site.brand)}<span>PARIS</span></p>
    <a href="../urunler/">Tüm ürünler</a>
  </header>

  <section class="sx-stage" aria-label="Showroom: IQOS ILUMA ONE kılıfları">
    <picture class="sx-bg" aria-hidden="true">
      <source type="image/webp" srcset="../assets/showroom/sahne/bordo-saten-900.webp 900w, ../assets/showroom/sahne/bordo-saten-1600.webp 1600w" sizes="100vw">
      <img src="../assets/showroom/sahne/bordo-saten-1600.jpg" alt="" width="1600" height="900">
    </picture>

    <div class="sx-head" data-sx-head>
      <p class="sx-head__kicker">ILUMA ONE KOLEKSİYONU</p>
      <p class="sx-head__title">Zamansız tasarım, <span>seçkin dokunuş.</span></p>
    </div>

    <div class="sx-world" data-sx-world>
      <ul class="sx-row" data-sx-row aria-label="Ürünler">
        <li class="sx-plinth" data-sx-plinth aria-hidden="true"><img src="../assets/showroom/sahne/kaide-800.webp" srcset="../assets/showroom/sahne/kaide-800.webp 800w, ../assets/showroom/sahne/kaide-1400.webp 1400w" sizes="(min-width: 900px) 86vh, 88vw" alt="" width="800" height="322" draggable="false"></li>
        ${items.map(product).join("")}</ul>
    </div>

    <div class="sx-rail" data-sx-rail>
      <button type="button" class="sx-arrow" data-sx-prev aria-label="Önceki ürün">‹</button>
      <div class="sx-name" aria-live="polite">
        <p class="sx-name__device" data-sx-device>${esc(first.device)}</p>
        <p class="sx-name__title" data-sx-name>${esc(nb(first.name))}</p>
        <button type="button" class="sx-btn" data-sx-open>Kaidede incele</button>
      </div>
      <button type="button" class="sx-arrow" data-sx-next aria-label="Sonraki ürün">›</button>
    </div>

    <aside class="sx-panel" data-sx-panel hidden aria-labelledby="sx-p-name">
      <p class="sx-panel__device" data-sx-p-device></p>
      <h1 class="sx-panel__name" id="sx-p-name" data-sx-p-name tabindex="-1"></h1>
      <p class="sx-panel__price">Shopier’e yakında</p>
      <p class="sx-panel__view"><span data-sx-p-view></span> · <span data-sx-p-count></span></p>
      <p class="sx-panel__note"><strong>Çok açılı görüntüleyici:</strong> katalogdaki gerçek açı fotoğrafları. Yatay sürükleyerek ya da düğmelerle açı değiştirin; iki parmakla, tekerlekle veya + / − ile yakınlaştırın. Açılar arasında kare üretilmez: gerçek 3D model ve 360° çekim henüz yok.</p>
      <div class="sx-panel__actions">
        <a class="sx-btn sx-btn--solid" data-sx-p-page href="#">Ürün sayfası</a>
        <a class="sx-btn" href="${esc(site.instagram.url)}" target="_blank" rel="noopener">Instagram’dan Bilgi Al<span class="sr-only"> (yeni sekmede açılır)</span></a>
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
