import { fabricBg } from "./fabric.mjs";
import { site } from "../data/site.mjs";
import { esc, ext } from "./util.mjs";
import { icon } from "./icons.mjs";
import { monogram, LOGO_SURUM } from "./monogram.mjs";
import { YASAL } from "../data/yasal.mjs";

// Sade alt bilgi: logo, slogan etiketi, Instagram, iletişim e-postası ve Shopier.
export function footer({ root = "" } = {}) {
  return `<footer class="site-footer" id="iletisim">
  ${fabricBg("iletisim")}
  <div class="container site-footer__inner">
    <a class="site-footer__brand${LOGO_SURUM !== "eski" ? " site-footer__brand--yeni" : ""}" href="${root}magaza/#anasayfa" aria-label="${esc(site.brand)} başa dön">
      ${monogram("site-footer__mono", LOGO_SURUM, "36px")}<span>${esc(site.brand)}</span>
    </a>
    <p class="eyebrow site-footer__tag">${esc(site.tagline)}</p>
    <ul class="site-footer__links">
      ${site.instagram ? `<li><a ${ext(site.instagram.url)}>${icon("instagram")}<span>${esc(site.instagram.handle)}</span><span class="sr-only">Instagram (yeni sekmede açılır)</span></a></li>` : ""}
      ${site.email ? `<li><a href="mailto:${esc(site.email)}">${icon("mail")}<span>${esc(site.email)}</span><span class="sr-only"> (e-posta ile iletişim)</span></a></li>` : ""}
      <li><a ${ext(site.shopier.url)}>${icon("bag")}<span>${esc(site.shopier.label)}</span><span class="sr-only"> (yeni sekmede açılır)</span></a></li>
    </ul>
    <ul class="site-footer__yasal" aria-label="Şartlar ve koşullar">
      ${YASAL.map((y) => `<li><a href="${root}bilgi/${y.slug}/">${esc(y.baslik)}</a></li>`).join("")}
    </ul>
  </div>
  <p class="site-footer__legal container"><span>© 2026 CASE DE LUEVRA. Tüm hakları saklıdır.</span> <span>CASE DE LUEVRA bağımsız bir aksesuar markasıdır. IQOS, Philip Morris Products S.A.’nın tescilli markasıdır; sitede yalnızca ürünlerin uyumlu olduğu cihazları belirtmek için anılır.</span></p>
</footer>`;
}
