import * as Y from "./monogram-yollar.mjs";
const { CL2_VIEWBOX, TAM2_VIEWBOX, CL2_C, CL2_L, AD2_YOLU, ZAMBAK2_YOLU, BANT2_YOLU, CIZGI_SOL2_YOLU, CIZGI_SAG2_YOLU } = Y;

// Logo sürümü (28 Aralık 2026, sahibin son seçimi logo-yeni/emir-secimi-2.png): "emir2" ince C, dik L, mat şampanya altını;
// altında CASE DE LUEVRA ve iki ince çizginin ortasında zambak (kuruluş yılı ve PARIS yok). "eski": 22 Aralık'tan beri
// kullanılan Cormorant CL ve PARIS. Geri dönmek için yalnızca bu sabit değişir. Yatık L'li ara sürüm ("emir") kaldırıldı;
// kodu components/_eski/monogram-emir.mjs, görselleri assets/img/_eski/logo-emir/.
export const LOGO_SURUM = "emir2";

// Logonun altındaki yazı satırı: yeni logoda yok (yerinde çizgi-zambak-çizgi görseli), eskisinde PARIS.
export const LOGO_ALT_YAZI = { emir2: "", eski: "PARIS" };
export const logoAltYazi = (surum = LOGO_SURUM) => LOGO_ALT_YAZI[surum];

// ---- Eski logo (silinmez; LOGO_SURUM = "eski" ile birebir geri gelir) ----
// "CL" monogramı: Cormorant Garamond (SIL OFL) C ve L harflerinin dış hatlarından
// tek seferlik dönüştürüldü; referans logodaki yerleşime göre ölçeklendi.
export const MONO_VIEWBOX = "0 0 285 280";
export const MONO_C = "M159.7 7.2Q175.2 7.2 188.5 8.6Q201.8 10.1 213.4 13.3Q225 16.6 235.6 21.9Q238.9 23.1 239.5 24.6Q240.1 26 240.5 30.9L245.8 82.3Q245.8 83.1 243.6 83.7Q241.3 84.3 240.9 82.7Q230.7 48.8 209.9 31.5Q189.1 14.1 156.9 14.1Q124.2 14.1 99.8 29.2Q75.3 44.3 61.4 71.9Q47.5 99.4 47.5 137Q47.5 164.7 56.1 188Q64.7 211.2 80 228.6Q95.3 245.9 115.5 255.3Q135.7 264.7 158.9 264.7Q191.6 264.7 211.7 248.3Q231.9 232 244.2 198.6Q245 197.3 247 197.7Q249.1 198.2 249.1 199.4L244.6 245.9Q244.2 250.8 243.2 252Q242.1 253.2 239.3 254.9Q218.5 264.3 199.5 268.1Q180.5 272 158.9 272Q115.7 272 82 255.1Q48.3 238.1 29.2 208.2Q10 178.2 10 138.6Q10 109.2 21.2 85.1Q32.4 61.1 52.8 43.5Q73.2 26 100.4 16.6Q127.5 7.2 159.7 7.2Z";
export const MONO_L = "M130.2 89.6V243.4Q130.2 252.2 132.4 256.7Q134.6 261.2 140.8 262.8Q147 264.3 159.4 264.3H193.4Q219.4 264.3 235.8 251.5Q252.2 238.7 257.4 217.6Q257.4 216.6 259.6 216.7Q261.8 216.9 261.8 217.9Q260.6 227.6 259.4 241.4Q258.2 255.2 258.2 267Q258.2 272 252.2 272H65.8Q65 272 65 270Q65 268 65.8 268Q79.8 268 86.8 266.3Q93.8 264.6 96.2 259.6Q98.6 254.5 98.6 244.8V89.2Q98.6 79.5 96.2 74.6Q93.8 69.7 86.8 67.9Q79.8 66 65.8 66Q65 66 65 64Q65 62 65.8 62Q75.4 62 88 62.5Q100.6 63 114.2 63Q128.6 63 140.8 62.5Q153 62 162.6 62Q163.4 62 163.4 64Q163.4 66 162.6 66Q148.6 66 141.8 67.9Q135 69.7 132.6 74.8Q130.2 79.8 130.2 89.6Z";

function eskiSymbol() {
  return `<linearGradient id="cl-gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#f6e2b8"/><stop offset=".35" stop-color="#c9a066"/>
      <stop offset=".55" stop-color="#f1d39c"/><stop offset=".8" stop-color="#a87a43"/>
      <stop offset="1" stop-color="#e2bf86"/>
    </linearGradient>
    <symbol id="cl-mono" viewBox="${MONO_VIEWBOX}">
      <g fill="url(#cl-gold)"><path d="${MONO_C}"/><path d="${MONO_L}"/></g>
    </symbol>`;
}

// ---- Yeni logo (emir2) ----
// Logonun her görünümü saydam Blender render'ıdır (tools/metal, tools/logo2): <picture> içinde AVIF, WebP, PNG yedeği.
// Neden SVG değil: 28 Aralık'taki sürüm işareti dış dosyadan (<use href="assets/logo-cl.svg#cl-mono">) çağırıyordu ve sembolün
// içindeki dolgular aynı dosyadaki degradelere (fill="url(#..)"), kırpma ve filtrelere bağlıydı. WebKit (iPad/iPhone Safari)
// dış dosyadan gelen <use> içindeki bu başvuruları çözmüyor: dolgular boş kaldı, yalnızca düz renkli ince dış hat çizildi
// (sahibin ekran notu). Görsel her tarayıcıda aynı görünür; genişlikler 1x-3x yoğunluğu karşılar.
const IMG = "assets/img";
export const CL_RESIM = { ad: "cl-isaret", genislikler: [96, 160, 240, 320, 480], png: 240, boyut: [480, 509] };
export const LOGO_TAM_RESIM = { ad: "logo-tam", genislikler: [600, 1200, 1800], png: 1200, boyut: [1800, 1063] };
export const LOGO_ALT_RESIM = { ad: "logo-alt", genislikler: [300, 600, 900], png: 600, boyut: [900, 112] };
const resim = ({ ad, genislikler, png, boyut }, cls, { sizes, alt, lazy }) => {
  const set = (e) => genislikler.map((w) => `${IMG}/${ad}-${w}.${e} ${w}w`).join(", ");
  return `<picture class="${cls}" style="aspect-ratio:${boyut[0]}/${boyut[1]}"><source type="image/avif" srcset="${set("avif")}" sizes="${sizes}"><source type="image/webp" srcset="${set("webp")}" sizes="${sizes}"><img src="${IMG}/${ad}-${png}.png" width="${boyut[0]}" height="${boyut[1]}" alt="${alt}"${lazy ? ' loading="lazy"' : ""} decoding="async"></picture>`;
};

// CL işareti. alt boşsa (süs, aria-hidden alan) ekran okuyucu atlar. "eski" sürümde eski SVG'ye döner.
export function monogramResim(cls = "", { sizes = "94px", alt = "CASE DE LUEVRA", lazy = false, surum = LOGO_SURUM } = {}) {
  if (surum === "eski") return monogram(cls, surum);
  return resim(CL_RESIM, `mono mono--${surum} mono--resim ${cls}`.trim(), { sizes, alt, lazy });
}
// Küçük süs yerleri (alt bilgi, "fotoğraf yakında" yer tutucuları): aynı render, dekoratif.
export function monogram(cls = "", surum = LOGO_SURUM, sizes = "96px") {
  if (surum === "eski")
    return `<svg class="mono mono--eski ${cls}" viewBox="${MONO_VIEWBOX}" style="aspect-ratio:285/280" aria-hidden="true" focusable="false"><use href="#cl-mono"/></svg>`;
  // Süs yerleri (alt bilgi, "fotoğraf yakında" yer tutucuları): aynı render, CSS arka planı olarak (.mono--zemin,
  // ritim.css). Bir ürün sayfasında birkaç tane var; <picture> her birinde ~700 bayt tutuyordu, bu ~120 bayt.
  return `<span class="mono mono--${surum} mono--zemin ${cls}" style="aspect-ratio:${CL_RESIM.boyut[0]}/${CL_RESIM.boyut[1]}" aria-hidden="true"></span>`;
}
// Tam logo (CL + CASE DE LUEVRA + çizgi-zambak-çizgi): giriş sayfası ve afişler.
export function logoTam(cls = "", { sizes = "600px", alt = "CASE DE LUEVRA", lazy = false } = {}) {
  return resim(LOGO_TAM_RESIM, `logo-tam ${cls}`.trim(), { sizes, alt, lazy });
}
export const logoTamResim = logoTam;
// Tam logonun alt satırı (çizgi-zambak-çizgi): üst menüde HTML marka yazısının altında, dekoratif.
export function logoAltResim(cls = "", { sizes = "170px", lazy = false } = {}) {
  return resim(LOGO_ALT_RESIM, `logo-alt ${cls}`.trim(), { sizes, alt: "", lazy });
}

// Sayfada bir kez yer alır: yalnızca eski logonun sembolü (aynı belgede, küçük). Yeni logo görsel, burada bir şey yok.
export function monogramSymbol(surum = LOGO_SURUM) {
  if (surum !== "eski") return "";
  return `<svg width="0" height="0" class="sr-only" aria-hidden="true" focusable="false">
  <defs>
    ${eskiSymbol()}
  </defs>
</svg>`;
}

// Favicon: bağımsız SVG dosyası (degrade kendi içinde, dış başvuru yok): koyu bordo kare, ortada CL. Safari sekme
// simgesinde SVG kullanmaz; onun için apple-touch-icon ve PNG favicon (build) var.
export function monogramFavicon(surum = LOGO_SURUM) {
  if (surum === "eski")
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-30 -30 345 340"><rect x="-30" y="-30" width="345" height="340" rx="60" fill="#190307"/><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6e2b8"/><stop offset=".5" stop-color="#c9a066"/><stop offset="1" stop-color="#e2bf86"/></linearGradient></defs><g fill="url(#g)"><path d="${MONO_C}"/><path d="${MONO_L}"/></g></svg>`;
  const [x, y, w, h] = CL2_VIEWBOX.split(" ").map(Number);
  const s = Math.round(Math.max(w, h) * 1.16), x0 = Math.round(x + w / 2 - s / 2), y0 = Math.round(y + h / 2 - s / 2);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${y0} ${s} ${s}"><rect x="${x0}" y="${y0}" width="${s}" height="${s}" rx="${Math.round(s * 0.17)}" fill="#190307"/><defs><linearGradient id="g" x1="0" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#f3dfb6"/><stop offset=".5" stop-color="#cfae7c"/><stop offset="1" stop-color="#9c7a4c"/></linearGradient></defs><g fill="url(#g)"><path d="${CL2_L}"/><path d="${CL2_C}"/></g></svg>`;
}

// Tek renk SVG (dış başvuru, degrade, kırpma yok): forced-colors (yüksek karşıtlık) yedeği ve kontrol görselleri.
export function logoTamSvg({ renk = "currentColor" } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${TAM2_VIEWBOX}" fill="${renk}"><path d="${CL2_L}"/><path d="${CL2_C}"/><path d="${AD2_YOLU}"/><path d="${ZAMBAK2_YOLU}"/><path d="${BANT2_YOLU}"/><path d="${CIZGI_SOL2_YOLU}"/><path d="${CIZGI_SAG2_YOLU}"/></svg>`;
}

// ZAMBAK_YOLU: sitedeki sade çizgi ikonun eski kopyası; yalnızca geriye dönük uyum için durur.
export const ZAMBAK_YOLU = '<path d="M12 2.5c-2.6 2.6-3.1 6.6 0 10.3 3.1-3.7 2.6-7.7 0-10.3z"/><path d="M11 13.2c-1-2.4-3.6-4.4-5.9-3.2-1.9 1-1.5 3.8.6 4 1.2.1 1.7-1 1.2-1.7"/><path d="M13 13.2c1-2.4 3.6-4.4 5.9-3.2 1.9 1 1.5 3.8-.6 4-1.2.1-1.7-1-1.2-1.7"/><path d="M7.6 14.4h8.8"/><path d="M12 14.4v4c-.6 1.3-1.8 2-3.2 2M12 18.4c.6 1.3 1.8 2 3.2 2"/>';
