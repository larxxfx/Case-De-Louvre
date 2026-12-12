// "CL" monogramı: Cormorant Garamond (SIL OFL) C ve L harflerinin dış hatlarından
// tek seferlik dönüştürüldü; referans logodaki yerleşime göre ölçeklendi.
export const MONO_VIEWBOX = "0 0 285 280";
export const MONO_C = "M159.7 7.2Q175.2 7.2 188.5 8.6Q201.8 10.1 213.4 13.3Q225 16.6 235.6 21.9Q238.9 23.1 239.5 24.6Q240.1 26 240.5 30.9L245.8 82.3Q245.8 83.1 243.6 83.7Q241.3 84.3 240.9 82.7Q230.7 48.8 209.9 31.5Q189.1 14.1 156.9 14.1Q124.2 14.1 99.8 29.2Q75.3 44.3 61.4 71.9Q47.5 99.4 47.5 137Q47.5 164.7 56.1 188Q64.7 211.2 80 228.6Q95.3 245.9 115.5 255.3Q135.7 264.7 158.9 264.7Q191.6 264.7 211.7 248.3Q231.9 232 244.2 198.6Q245 197.3 247 197.7Q249.1 198.2 249.1 199.4L244.6 245.9Q244.2 250.8 243.2 252Q242.1 253.2 239.3 254.9Q218.5 264.3 199.5 268.1Q180.5 272 158.9 272Q115.7 272 82 255.1Q48.3 238.1 29.2 208.2Q10 178.2 10 138.6Q10 109.2 21.2 85.1Q32.4 61.1 52.8 43.5Q73.2 26 100.4 16.6Q127.5 7.2 159.7 7.2Z";
export const MONO_L = "M130.2 89.6V243.4Q130.2 252.2 132.4 256.7Q134.6 261.2 140.8 262.8Q147 264.3 159.4 264.3H193.4Q219.4 264.3 235.8 251.5Q252.2 238.7 257.4 217.6Q257.4 216.6 259.6 216.7Q261.8 216.9 261.8 217.9Q260.6 227.6 259.4 241.4Q258.2 255.2 258.2 267Q258.2 272 252.2 272H65.8Q65 272 65 270Q65 268 65.8 268Q79.8 268 86.8 266.3Q93.8 264.6 96.2 259.6Q98.6 254.5 98.6 244.8V89.2Q98.6 79.5 96.2 74.6Q93.8 69.7 86.8 67.9Q79.8 66 65.8 66Q65 66 65 64Q65 62 65.8 62Q75.4 62 88 62.5Q100.6 63 114.2 63Q128.6 63 140.8 62.5Q153 62 162.6 62Q163.4 62 163.4 64Q163.4 66 162.6 66Q148.6 66 141.8 67.9Q135 69.7 132.6 74.8Q130.2 79.8 130.2 89.6Z";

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
      <g fill="url(#cl-gold)"><path d="${MONO_C}"/><path d="${MONO_L}"/></g>
    </symbol>
  </defs>
</svg>`;
}

export function monogram(cls = "") {
  return `<svg class="mono ${cls}" viewBox="${MONO_VIEWBOX}" aria-hidden="true" focusable="false"><use href="#cl-mono"/></svg>`;
}

// Favicon için bağımsız SVG (degrade dosyanın içinde).
export function monogramFavicon() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-30 -30 345 340"><rect x="-30" y="-30" width="345" height="340" rx="60" fill="#190307"/><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6e2b8"/><stop offset=".5" stop-color="#c9a066"/><stop offset="1" stop-color="#e2bf86"/></linearGradient></defs><g fill="url(#g)"><path d="${MONO_C}"/><path d="${MONO_L}"/></g></svg>`;
}
