import { sepetSeridi } from "./sepet.mjs";
import { site, nav } from "../data/site.mjs";
import { esc, ext } from "./util.mjs";
import { icon } from "./icons.mjs";
import { monogramResim, logoAltResim, logoAltYazi, LOGO_SURUM } from "./monogram.mjs";
import { fabricBg } from "./fabric.mjs";

// Üst bölüm: solda menü, ortada CL logo + marka, sağda Shopier bağlantısı.
export function header({ root = "", current = "" } = {}) {
  const links = nav
    .map((l) => `<li><a href="${root}${l.href}"${l.id && l.id === current ? ' aria-current="page"' : ""}>${esc(l.label)}</a></li>`)
    .join("");
  // 21 Aralık 2026 (sahibin isteği): menü yüzeyi hareketli kumaş; aynı saat ve ritim (kumas-video.js "ust").
  // 28 Aralık 2026 (sahibin son logosu, emir2): işaret ve alt satır (çizgi-zambak-çizgi) Blender render'ı, <picture> ile
  // (Safari dış SVG sembolündeki degradeleri çizmiyordu; monogram.mjs). Marka adı HTML metin: keskin ve ölçeklenir.
  // "eski" sürümde PARIS satırı ve zambak ikonu.
  const alt = logoAltYazi();
  const yeni = LOGO_SURUM !== "eski";
  const altSatir = yeni
    ? logoAltResim("brand__alt", { sizes: "(max-width: 600px) 96px, (max-width: 900px) 114px, (max-width: 1100px) 140px, 166px" })
    : `<span class="brand__est"><span>${esc(alt)}</span></span>
      ${icon("fleur", "brand__fleur")}`;
  return `<header class="site-header" id="anasayfa">
  ${fabricBg("ust", { eager: true })}
  <div class="site-header__inner">
    <button class="site-header__menu-btn" type="button" aria-expanded="false" aria-controls="site-nav">
      <span class="i-open">${icon("menu")}</span><span class="i-close">${icon("close")}</span>
      <span class="sr-only">Menü</span>
    </button>
    <nav class="site-nav" id="site-nav" aria-label="Ana menü"><ul>${links}</ul></nav>
    <a class="brand${yeni ? ` brand--${LOGO_SURUM}` : ""}" href="${root}magaza/" aria-label="${esc(site.brand)}, mağaza ana sayfası">
      ${monogramResim("brand__mono", { sizes: "(max-width: 600px) 46px, (max-width: 900px) 56px, (max-width: 1100px) 70px, 82px" })}
      <span class="brand__name">${esc(site.brand)}</span>
      ${altSatir}
    </a>
    <a class="btn btn--outline site-header__shop" ${ext(site.shopier.url)}>
      <span class="site-header__shop-text">Shopier’de İncele</span>${icon("arrowUpRight")}
      <span class="sr-only"> (yeni sekmede açılır)</span>
    </a>
  </div>
  ${sepetSeridi()}
  <div class="cam" data-cam inert>
    <button class="cam__menu" type="button" aria-expanded="false" aria-controls="site-nav">
      <span class="i-open">${icon("menu")}</span><span class="i-close">${icon("close")}</span>
      <span class="sr-only">Menü</span>
    </button>
    <nav class="cam__nav" aria-label="Kısa menü"><ul>${links}</ul></nav>
    <a class="cam__marka${yeni ? " cam__marka--yeni" : ""}" href="${root}magaza/">${esc(site.brand)}</a>
    <a class="cam__shop" ${ext(site.shopier.url)}><span class="cam__shop-text">Shopier’de İncele</span>${icon("arrowUpRight")}<span class="sr-only"> (yeni sekmede açılır)</span></a>
  </div>
</header>`;
}
