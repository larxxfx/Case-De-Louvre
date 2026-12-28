// Bütün sayfaların ortak iskeleti: head (SEO, yazı tipleri, CSS), header, footer, betikler.
import { sepetPaneli } from "./components/sepet.mjs";
import { site } from "./data/site.mjs";
import { esc } from "./components/util.mjs";
import { monogramSymbol } from "./components/monogram.mjs";
import { header } from "./components/header.mjs";
import { footer } from "./components/footer.mjs";

// Alt sayfalarda "assets/..." yollarına kök öneki ekler ("../", "../../").
export const withRoot = (html, root) => (root ? html.replace(/(["(,]\s*)assets\//g, `$1${root}assets/`) : html);

export function layout({ root = "", path = "", current = "", title, description, css, js = "", main, jsonLd, ogImage = "assets/img/kapak-og-1200.jpg", ogSize = [1200, 630], preloadItalic = true, noindex = false, bare = false }) {
  const abs = (p) => (site.url ? new URL(p, site.url).href : `${root}${p}`);
  const canonical = site.url && path != null ? new URL(path, site.url).href : "";
  const html = `<!DOCTYPE html>
<html lang="${site.lang}">
<head>
<meta charset="utf-8">
<script>/* Sayfalar arası geçiş: karşı sayfa geçişe katılmıyorsa tarayıcının iptali sayfa hatası sayılmasın */function vtS(e){var v=e.viewTransition;v&&[v.ready,v.finished,v.updateCallbackDone].forEach(function(p){p&&p.catch&&p.catch(function(){})})}addEventListener("pagereveal",vtS);addEventListener("pageswap",vtS)</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex">\n' : ""}<meta name="theme-color" content="${site.themeColor}">
<meta name="color-scheme" content="dark">
${canonical ? `<link rel="canonical" href="${esc(canonical)}">\n<meta property="og:url" content="${esc(canonical)}">` : ""}
<meta property="og:type" content="website">
<meta property="og:locale" content="tr_TR">
<meta property="og:site_name" content="CASE DE LUEVRA">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${esc(abs(ogImage))}">
<meta property="og:image:width" content="${ogSize[0]}">
<meta property="og:image:height" content="${ogSize[1]}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
<link rel="icon" href="assets/favicon-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="assets/apple-touch-icon.png">
<link rel="manifest" href="${root}site.webmanifest">
<meta name="apple-mobile-web-app-title" content="CASE DE LUEVRA">
${preloadItalic ? '<link rel="preload" href="assets/fonts/cormorant-garamond-latin-italic.woff2" as="font" type="font/woff2" crossorigin>' : ""}
<link rel="preload" href="assets/fonts/jost-latin-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/cormorant-garamond-latin-normal.woff2" as="font" type="font/woff2" crossorigin>
<style>${css}</style>
${!bare && process.env.CDL_KIS_CSS ? `<link rel="stylesheet" href="${process.env.CDL_KIS_CSS}">` : ""}
${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>` : ""}
</head>
<body>
${monogramSymbol()}
<a class="skip-link" href="#main">İçeriğe geç</a>
${bare ? "" : header({ root, current })}
<main id="main">
${main}
</main>
${bare ? "" : footer({ root })}
${bare ? "" : sepetPaneli({ root })}
<script>${js}</script>
</body>
</html>
`;
  return withRoot(html, root);
}
