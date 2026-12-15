import { season } from "../data/season.mjs";
import { icon } from "./icons.mjs";

// Kış teması dekorları (referans-3-urunler-kis.jpg): köşelerde karlı çam dalları, fener, kadife — ayrı katmanlar
// (tools/prepare_urunler_kis.py). Ürün içermez; ekran okuyuculardan gizli. Ana sayfa ÜRÜNLER bölümünde,
// /urunler/ ve ürün sayfalarında kullanılır. alt: false → alt kadife yok; fener: false → fener yok.
// ilk: true → sayfanın ilk ekranında (katalog, ürün sayfası); geç yüklenip sonradan belirmesin
const deko = (name, w, h, ilk) => `<img class="kup__deko kup__deko--${name}" src="assets/img/kis-deko-${name}.webp" width="${w}" height="${h}" alt=""${ilk ? "" : ' loading="lazy"'} decoding="async">`;
export function kupDeko({ alt = true, fener = true, ilk = false } = {}) {
  if (!season.aktif) return "";
  return `  <div class="kup__deko-katman" aria-hidden="true">${deko("cam-sol", 380, 235, ilk)}${deko("cam-sag", 255, 180, ilk)}${alt ? deko("kadife-sol", 330, 244) + deko("kadife-sag", 355, 209) : ""}${fener ? `<span class="kup__fener">${deko("fener", 150, 265, ilk)}<span class="kup__isik"></span></span>` : ""}</div>
`;
}
// Vitrin sekmelerine ve sayaç altına küçük kar tanesi
export function kupCarousel(html) {
  if (!season.aktif) return html;
  return html
    .replace(/(<button type="button" class="c3d__tab"[^>]*>)/g, `$1<span class="kup__tab-kar" aria-hidden="true">${icon("snowflake")}</span>`)
    .replace(/(<p class="c3d__status"[^>]*><\/p>)/g, `<span class="kup__sayac">$1<span class="kup__sayac-kar" aria-hidden="true">${icon("snowflake")}</span></span>`);
}
