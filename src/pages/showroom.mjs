// Mermer showroom prototipi (/showroom/): yalnızca SHOWROOM=1 ile derlenir; yayına ve site haritasına girmez (noindex).
// Bordo kadife duvar, krem mermer zemin, farklı yükseklikte mermer kaideler; ürünler kaidelerin üstünde durur.
// Ürünler gerçek katalog fotoğraflarıdır (tools/prepare_showroom.py): her açı ayrı bir fotoğraf katmanı. Açılar arasında
// kare üretilmez; bu bir 2.5D sunumdur, 360° çekim değildir. Fiyat ve stok verisi doğrulanmadığı için gösterilmez.
// Mermer dokusu kodla üretilmiştir (tools/make_marble.py); gerçek mermer fotoğrafı gelince değiştirilecek.
import fs from "node:fs";
import { site } from "../data/site.mjs";
import { collectionOf } from "../data/catalog.mjs";
import { layout } from "../layout.mjs";
import { esc } from "../components/util.mjs";

const nb = (t) => t.replace(/([A-Z])-(\d+)$/, "$1\u2011$2"); // model kodu (C-52) satır sonunda bölünmez

export function showroomPage({ css, js, products }) {
  const manifest = JSON.parse(fs.readFileSync(new URL("../assets/showroom/manifest.json", import.meta.url)));
  const items = Object.keys(manifest).map((slug) => {
    const p = products.find((x) => x.slug === slug);
    if (!p) throw new Error(`showroom: ${slug} katalogda yok`);
    const views = manifest[slug].map((v) => ({ src: `showroom/${slug}/aci-${v.n}`, aspect: v.w / v.h, label: v.label }));
    const main = views.findIndex((v) => /geniş yüz/i.test(v.label));
    return { slug, name: p.name, device: collectionOf(p).device, href: `../urunler/${slug}/`, views, main: main < 0 ? views.length - 1 : main };
  });
  const data = { three: "vendor/three.module.min.js", products: items, marble: "showroom/mermer/mermer", velvet: "img/velvet-a-1150.jpg" };
  const first = items[Math.floor(items.length / 2)];

  return layout({
    root: "../",
    path: "showroom/",
    title: `Showroom | ${site.brand}`,
    description: "CASE DE LUEVRA IQOS ILUMA kılıflarını mermer kaideler üzerinde inceleyin.",
    css,
    js,
    bare: true,
    noindex: true,
    preloadItalic: true,
    main: `<div class="sr" data-sr data-src="assets/">
  <script type="application/json" data-sr-data>${JSON.stringify(data).replace(/</g, "\\u003c")}</script>
  <header class="sr-top">
    <a class="sr-top__back" href="../magaza/">‹ Mağaza</a>
    <p class="sr-top__brand">${esc(site.brand)}<span>PARIS</span></p>
    <a class="sr-top__all" href="../urunler/">Tüm ürünler</a>
  </header>

  <section class="sr-stage" data-sr-stage aria-label="Mermer showroom">
    <div class="sr-sticky">
      <div class="sr-canvas" data-sr-canvas></div>
      <div class="sr-intro" data-sr-intro>
        <p class="sr-intro__title"><span>Zamansız tasarım,</span> <span>seçkin dokunuş.</span></p>
        <p class="sr-intro__kicker">IQOS ILUMA KILIF KOLEKSİYONU</p>
        <a class="sr-intro__link" href="#modeller">Koleksiyonu keşfet <span aria-hidden="true">→</span></a>
      </div>
      <div class="sr-loading" data-sr-loading><span>Showroom hazırlanıyor…</span></div>

      <div class="sr-rail" data-sr-rail>
        <button type="button" class="sr-arrow" data-sr-prev aria-label="Önceki ürün">‹</button>
        <div class="sr-current" aria-live="polite">
          <p class="sr-current__device" data-sr-device>${esc(first.device)}</p>
          <h1 class="sr-current__name" data-sr-name>${esc(nb(first.name))}</h1>
          <button type="button" class="sr-btn" data-sr-open>Yakından incele</button>
        </div>
        <button type="button" class="sr-arrow" data-sr-next aria-label="Sonraki ürün">›</button>
      </div>

      <aside class="sr-detail" data-sr-detail hidden aria-labelledby="sr-d-name">
        <p class="sr-detail__device" data-sr-d-device></p>
        <h2 class="sr-detail__name" id="sr-d-name" data-sr-d-name tabindex="-1"></h2>
        <p class="sr-detail__price">Shopier’e yakında</p>
        <div class="sr-views" role="group" aria-label="Gerçek açı fotoğrafları" data-sr-views></div>
        <p class="sr-detail__note">Katalogdaki gerçek açı fotoğrafları: sürükleyerek açı değiştirin, iki parmakla ya da tekerlekle yakınlaştırın. Açılar arasında kare üretilmez; 360° çekim henüz yok.</p>
        <div class="sr-detail__actions">
          <a class="sr-btn sr-btn--solid" data-sr-d-page href="#">Ürün sayfası</a>
          <a class="sr-btn" href="${esc(site.instagram.url)}" target="_blank" rel="noopener">Instagram’dan Bilgi Al<span class="sr-only"> (yeni sekmede açılır)</span></a>
        </div>
        <button type="button" class="sr-detail__back" data-sr-back>‹ Koleksiyona dön</button>
      </aside>
      <div class="sr-zoom" data-sr-zoombar hidden role="group" aria-label="Yakınlaştırma">
        <button type="button" data-sr-zoom="-1" aria-label="Uzaklaştır">−</button>
        <button type="button" data-sr-zoom="1" aria-label="Yakınlaştır">+</button>
      </div>
    </div>
  </section>

  <section class="sr-models" id="modeller" aria-labelledby="sr-models-title">
    <div class="sr-models__head">
      <h2 id="sr-models-title">Öne Çıkan Modeller</h2>
      <a href="../urunler/">Tüm koleksiyonu gör <span aria-hidden="true">→</span></a>
    </div>
    <ul class="sr-cards">${items
      .map(
        (p, i) => `<li class="sr-card">
        <div class="sr-card__media"><img src="../assets/${p.views[p.main].src}-560.webp" alt="${esc(p.name)}, ${esc(p.views[p.main].label.toLowerCase())}" width="${Math.round(560 * p.views[p.main].aspect)}" height="560" loading="lazy"></div>
        <p class="sr-card__device">${esc(p.device)}</p>
        <h3 class="sr-card__name">${esc(nb(p.name))}</h3>
        <p class="sr-card__price">Shopier’e yakında</p>
        <button type="button" class="sr-btn" data-sr-show="${i}">Kaidede incele</button>
      </li>`,
      )
      .join("")}</ul>
    <p class="sr-models__note">Fotoğraflar tedarikçi kataloğundaki gerçek ürün fotoğraflarıdır; arka planları ayrılmış, ürünün kendisine dokunulmamıştır.</p>
  </section>

  <div class="sr-fail" data-sr-fail hidden><p>Bu cihazda 3D showroom açılamadı; ürünleri aşağıdaki listeden inceleyebilirsiniz.</p></div>
  <noscript><div class="sr-fail"><p>3D showroom için JavaScript gerekir; ürünler aşağıda listelenmiştir.</p></div></noscript>
</div>`,
  });
}
