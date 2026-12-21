// CASE DE LUEVRA logosu: Kemer Arması (21 Aralık 2026, Emir seçti). Kemer çerçeve, içinde C ve L, üstte zambak,
// altta defne dalları. Yollar tools/logo_kemer.py ile üretilir (src/data/logo.json).
// Eski "CL" monogramı (MONO_C, MONO_L) mermer kaidenin görselinde kalır; sitedeki logo artık budur.
import { readFileSync } from "node:fs";
const LOGO = JSON.parse(readFileSync(new URL("../data/logo.json", import.meta.url), "utf8"));
export const MONO_VIEWBOX = LOGO.viewBox;
const govde = (id) => LOGO.govde.replaceAll("url(#GRAD)", `url(#${id})`);

// Sayfada bir kez yer alır; logo her yerde <use> ile çağrılır.
export function monogramSymbol() {
  return `<svg width="0" height="0" class="sr-only" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="cl-gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#f6e2b8"/><stop offset=".35" stop-color="#c9a066"/>
      <stop offset=".55" stop-color="#f1d39c"/><stop offset=".8" stop-color="#a87a43"/>
      <stop offset="1" stop-color="#e2bf86"/>
    </linearGradient>
    <symbol id="cl-mono" viewBox="${MONO_VIEWBOX}">
      ${govde("cl-gold")}
    </symbol>
  </defs>
</svg>`;
}

export function monogram(cls = "") {
  return `<svg class="mono ${cls}" viewBox="${MONO_VIEWBOX}" aria-hidden="true" focusable="false"><use href="#cl-mono"/></svg>`;
}

// Favicon için bağımsız SVG (degrade dosyanın içinde).
export function monogramFavicon() {
  const [x, y, w, h] = MONO_VIEWBOX.split(" ").map(Number), p = 26, S = h + 2 * p, X = x + w / 2 - S / 2, Y = y - p;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${X} ${Y} ${S} ${S}"><rect x="${X}" y="${Y}" width="${S}" height="${S}" rx="${S * 0.18}" fill="#190307"/><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6e2b8"/><stop offset=".5" stop-color="#c9a066"/><stop offset="1" stop-color="#e2bf86"/></linearGradient></defs>${govde("g")}</svg>`;
}
