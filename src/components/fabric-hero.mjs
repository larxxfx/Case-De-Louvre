// Hareketli kumaş sahnesi: tam genişlik, ürün fotoğrafı yok; ortada marka. Kumaş, sahibin onayladığı şampanya
// saten fotoğrafıdır (design/kumas/), bordo kadife sitedeki art-detay fotoğrafıdır. Canlandırma scripts/kumas.js
// (WebGL); JS/WebGL yoksa ya da azaltılmış harekette durağan fotoğraf görünür, metin her durumda okunur.
// Plan: design/scrollcraft/builds/luevra-kumas/BRIEF.md
import { site } from "../data/site.mjs";
import { esc } from "./util.mjs";

const IMG = "assets/img";

export function fabricHero({ root = "", headingLevel = 1 } = {}) {
  const h = `h${headingLevel}`;
  return `<section class="kumas" data-kumas aria-labelledby="kumas-ad">
  <div class="kumas__sahne">
    <picture class="kumas__foto"><source media="(max-width: 899px)" type="image/avif" srcset="${root}${IMG}/saten-960.avif"><source media="(max-width: 899px)" type="image/webp" srcset="${root}${IMG}/saten-960.webp"><source type="image/avif" srcset="${root}${IMG}/saten-1536.avif"><source type="image/webp" srcset="${root}${IMG}/saten-1536.webp"><img src="${root}${IMG}/saten-1536.jpg" width="1536" height="1024" alt="" fetchpriority="high" decoding="async"></picture>
    <picture class="kumas__kadife" aria-hidden="true"><source type="image/avif" srcset="${root}${IMG}/art-detay-1200.avif"><source type="image/webp" srcset="${root}${IMG}/art-detay-1200.webp"><img src="${root}${IMG}/art-detay-1200.jpg" width="1200" height="550" alt="" loading="lazy" decoding="async"></picture>
    <canvas class="kumas__tuval" aria-hidden="true" data-saten="${root}${IMG}/saten-1536.webp" data-saten-k="${root}${IMG}/saten-960.webp" data-kadife="${root}${IMG}/art-detay-1853.webp" data-kadife-k="${root}${IMG}/art-detay-1200.webp"></canvas>
    <div class="kumas__marka">
      <${h} class="kumas__ad" id="kumas-ad">${esc(site.brand)}</${h}>
      <p class="kumas__alt">${esc(site.established)}</p>
      <p class="kumas__slogan" lang="en">${esc(site.slogan)}</p>
    </div>
  </div>
</section>`;
}
