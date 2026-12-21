import { layout } from "../layout.mjs";
import { fabricBg } from "../components/fabric.mjs";
import { esc } from "../components/util.mjs";
import { YASAL, SATICI_EKSIK } from "../data/yasal.mjs";

// Şartlar ve koşullar: /bilgi/ dizini ve her metin için /bilgi/<slug>/.
// Satıcı bilgileri tamamlanana kadar sayfalar arama motorlarına kapalı (noindex).
const nav = (aktif, root) => `<nav class="yasal__nav" aria-label="Şartlar ve koşullar"><ul>
${YASAL.map((y) => `<li><a href="${root}bilgi/${y.slug}/"${y.slug === aktif ? ' aria-current="page"' : ""}>${esc(y.baslik)}</a></li>`).join("\n")}
</ul></nav>`;

const hero = (baslik, alt) => `<section class="page-hero page-hero--yasal" aria-labelledby="page-title">
  ${fabricBg("katalog")}
  <p class="eyebrow page-hero__eyebrow">ŞARTLAR VE KOŞULLAR</p>
  <h1 class="page-hero__title yasal__baslik" id="page-title">${esc(baslik)}</h1>
  ${alt ? `<p class="page-hero__sub">${esc(alt)}</p>` : ""}
</section>`;

export function yasalDizinPage({ css, js }) {
  return layout({
    root: "../", path: "bilgi/", current: "", css, js, noindex: SATICI_EKSIK.length > 0,
    title: "Şartlar ve Koşullar | CASE DE LUEVRA",
    description: "Ödeme, teslimat, iade ve cayma hakkı, mesafeli satış sözleşmesi, gizlilik ve çerez politikası.",
    main: `${hero("Şartlar ve Koşullar", "Alışverişten önce bilmeniz gerekenler")}
<div class="container yasal">
<ul class="yasal__dizin">
${YASAL.map((y) => `<li><a href="${y.slug}/"><span class="yasal__dizin-ad">${esc(y.baslik)}</span><span class="yasal__dizin-ozet">${esc(y.ozet)}</span></a></li>`).join("\n")}
</ul>
</div>`,
  });
}

export function yasalPage({ css, js, sayfa }) {
  return layout({
    root: "../../", path: `bilgi/${sayfa.slug}/`, current: "", css, js, noindex: SATICI_EKSIK.length > 0,
    title: `${sayfa.baslik} | CASE DE LUEVRA`,
    description: sayfa.ozet,
    main: `${hero(sayfa.baslik, "")}
<div class="container yasal">
<article class="yasal__metin">
${sayfa.govde}
<p class="yasal__tarih">Son güncelleme: 21 Aralık 2026</p>
</article>
${nav(sayfa.slug, "../../")}
</div>`,
  });
}
