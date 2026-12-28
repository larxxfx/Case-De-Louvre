import { createHash } from "node:crypto";
import * as Y from "./monogram-yollar-emir.mjs";  // arşiv: yatık L sürümü (28 Aralık 2026)
const { CL_VIEWBOX, CL_ORAN, CL_C, CL_L, AD_YOLU, EST_YOLU, CL_TON_RENK, ZAMBAK_GOVDE, ZAMBAK_BANT } = Y;

// Logo sürümü (28 Aralık 2026, sahibin seçimi logo-yeni/emir-secimi.jpeg): "emir" yeni CL (pahlı altın, C L'nin önünde,
// altında EST. 2026). "eski": 22 Aralık'tan beri kullanılan Cormorant CL ve PARIS. Geri dönmek için yalnızca bu sabit değişir.
export const LOGO_SURUM = "emir";

// Logonun altındaki satır: yeni logoda kuruluş yılı, eskisinde PARIS.
export const LOGO_ALT_YAZI = { emir: "EST. 2026", eski: "PARIS" };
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

// ---- Yeni logo ----
// Büyük boyutlarda (üst menü, Shopier afişi, showroom diski) Blender render'ı kullanılır: monogramResim() (aşağıda).
// Bu SVG küçük boyutlar içindir (favicon, alt bilgi, yer tutucular). Her harf: render'daki orta tonla dolu, üstünde
// render'dan çıkarılmış dört ton katmanı (açık, koyu, en açık, en koyu). Ton katmanları bulanıklaştırılır ve harfin içine
// kırpılır: tonlar birbirine yumuşak geçer, düz renk lekesi ve sert kenar kalmaz. Kenarda harfin kendi içine kırpılmış
// ince koyu çizgi (render'daki pah dudağı); L'ninki C'nin altında kalır. Kesişimde ayrım çizgisi yok; C'nin L
// üstüne düşen yumuşak gölgesi hangi harfin önde olduğunu söyler.
const [, , VW, VH] = CL_VIEWBOX.split(" ").map(Number);
const TONLAR = ["acik", "koyu", "acik2", "koyu2"];
const harfKatman = (h, on) => {
  const r = CL_TON_RENK[h];
  return `<g clip-path="url(#${on}k${h})"><path d="${Y[`CL_${h}`]}" fill="${r.taban}"/><g filter="url(#${on}yum)">${TONLAR.map(
    (t) => `<path d="${Y[`CL_${h}_${t.toUpperCase()}`]}" fill="${r[t]}"/>`,
  ).join("")}</g><path d="${Y[`CL_${h}`]}" fill="none" stroke="#3a230c" stroke-opacity=".7" stroke-width="3.2"/></g>`;
};
const filtre = (id, sd) =>
  `<filter id="${id}" filterUnits="userSpaceOnUse" x="-20" y="-20" width="${VW + 40}" height="${VH + 40}" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="${sd}"/></filter>`;
const ortakDefs = (on) =>
  `<clipPath id="${on}kC"><path d="${CL_C}"/></clipPath><clipPath id="${on}kL"><path d="${CL_L}"/></clipPath>${filtre(on + "yum", 2.6)}${filtre(on + "gol", 2.6)}`;
// L önce, C sonra; aradaki gölge yalnızca L'nin içine düşer
const harfler = (on) =>
  `${harfKatman("L", on)}<g clip-path="url(#${on}kL)"><path d="${CL_C}" fill="#1e0d04" fill-opacity=".5" transform="translate(1.6 2.6)" filter="url(#${on}gol)"/></g>${harfKatman("C", on)}`;

function yeniDefs() {
  return `${ortakDefs("cl2-")}
    <symbol id="cl-mono" viewBox="${CL_VIEWBOX}">${harfler("cl2-")}</symbol>`;
}

// Büyük boyutlar: Blender render'ı (tools/metal, yumuşak geçişli kesme altın). Genişlikler 1x-3x yoğunluğu karşılar.
// Görsel CSS'teki genişliği alır; yükseklik en-boy oranından gelir (width/height öznitelikleri kaymayı önler).
export const CL_RESIM = { ad: "cl-isaret", genislikler: [160, 240, 320, 480], boyut: [480, 428] };
export const LOGO_TAM_RESIM = { ad: "logo-tam", genislikler: [600, 1200, 1800], boyut: [1800, 1309] };
const resim = ({ ad, genislikler, boyut }, cls, { sizes, alt, lazy, oran }) => {
  const set = (e) => genislikler.map((w) => `assets/img/${ad}-${w}.${e} ${w}w`).join(", ");
  const yedek = genislikler.find((w) => w >= 240) || genislikler[genislikler.length - 1];
  return `<picture class="${cls}" style="aspect-ratio:${oran}"><source type="image/avif" srcset="${set("avif")}" sizes="${sizes}"><img src="assets/img/${ad}-${yedek}.webp" srcset="${set("webp")}" sizes="${sizes}" width="${boyut[0]}" height="${boyut[1]}" alt="${alt}"${lazy ? ' loading="lazy"' : ""} decoding="async"></picture>`;
};
// CL işareti: "eski" sürümde eski SVG'ye döner. alt boşsa (süs, aria-hidden alan) ekran okuyucu atlar.
export function monogramResim(cls = "", { sizes = "94px", alt = "CASE DE LUEVRA", lazy = false, surum = LOGO_SURUM } = {}) {
  if (surum === "eski") return monogram(cls, surum);
  return resim(CL_RESIM, `mono mono--emir mono--resim ${cls}`, { sizes, alt, lazy, oran: CL_ORAN });
}
// Tam logo (CL + yazı + çizgiler + zambak) render'ı; afiş ve paylaşım işleri için.
export function logoTamResim(cls = "", { sizes = "600px", alt = "CASE DE LUEVRA", lazy = true } = {}) {
  return resim(LOGO_TAM_RESIM, `logo-tam ${cls}`, { sizes, alt, lazy, oran: "935/680" });
}

const VIEWBOX = { emir: CL_VIEWBOX, eski: MONO_VIEWBOX };
const ORAN = { emir: CL_ORAN, eski: "285/280" };

// Yeni logonun sembolü (degradeler, kırpma, beş tonlu yollar ~18 KB) sayfalara gömülmez: ayrı, önbelleğe alınan
// assets/logo-cl.svg dosyasında durur ve her yerde <use href="assets/logo-cl.svg?v=<özet>#cl-mono"> ile çağrılır.
// Gömülü olsaydı her ürün sayfası 130 KB sınırını aşıyordu. Adres içerik özetiyle sürümlenir (logo değişince önbellek yenilenir).
export function logoSprite() {
  return `<svg xmlns="http://www.w3.org/2000/svg"><defs>${yeniDefs()}</defs></svg>`;
}
export const LOGO_SPRITE_DOSYA = "logo-cl.svg";
const SPRITE_SRC = `assets/${LOGO_SPRITE_DOSYA}?v=${createHash("sha1").update(logoSprite()).digest("hex").slice(0, 10)}`;

// Sayfada bir kez yer alır. Eski logo küçük olduğu için sayfaya gömülü; yeni logo dış dosyada (yukarıda), burada bir şey yok.
export function monogramSymbol(surum = LOGO_SURUM) {
  if (surum !== "eski") return "";
  return `<svg width="0" height="0" class="sr-only" aria-hidden="true" focusable="false">
  <defs>
    ${eskiSymbol()}
  </defs>
</svg>`;
}

// En-boy oranı satır içi: CSS kuralları yalnızca genişliği verir, iki sürümün oranı farklı.
export function monogram(cls = "", surum = LOGO_SURUM) {
  const href = surum === "eski" ? "#cl-mono" : `${SPRITE_SRC}#cl-mono`;
  return `<svg class="mono mono--${surum} ${cls}" viewBox="${VIEWBOX[surum]}" style="aspect-ratio:${ORAN[surum]}" aria-hidden="true" focusable="false"><use href="${href}"/></svg>`;
}

// Favicon için bağımsız SVG (degrade dosyanın içinde): koyu bordo kare zemin, ortada CL.
export function monogramFavicon(surum = LOGO_SURUM) {
  if (surum === "eski")
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-30 -30 345 340"><rect x="-30" y="-30" width="345" height="340" rx="60" fill="#190307"/><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6e2b8"/><stop offset=".5" stop-color="#c9a066"/><stop offset="1" stop-color="#e2bf86"/></linearGradient></defs><g fill="url(#g)"><path d="${MONO_C}"/><path d="${MONO_L}"/></g></svg>`;
  const s = Math.round(Math.max(VW, VH) * 1.2);
  const x0 = Math.round((VW - s) / 2), y0 = Math.round((VH - s) / 2);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${y0} ${s} ${s}"><rect x="${x0}" y="${y0}" width="${s}" height="${s}" rx="${Math.round(s * 0.17)}" fill="#190307"/><defs>${ortakDefs("f")}</defs>${harfler("f")}</svg>`;
}

// Tam logo (CL + CASE DE LUEVRA + çizgili EST. 2026 + zambak), bağımsız SVG. Yazılar yola çevrilmiş Cormorant Garamond
// 700; yerleşim özgün görseldeki ölçülerle (özgün piksel birimi). Sitede üst bölüm aynı düzeni HTML metinle kurar;
// bu çıktı afiş ve kontrol görselleri içindir (yüksek kaliteli hâli: logoTamResim, Blender render'ı). Zambak özgün
// logodaki biçimdir (üç yaprak, bağ bandı, alt uçlar; monogram-yollar.mjs). Cormorant'ın en kalın ağırlığı özgünden
// incedir: yazı aynı altınla 0,8 birim dışa kalınlaştırılır, altında ince koyu kenar.
// ZAMBAK_YOLU: sitedeki sade çizgi ikonun eski kopyası; yalnızca geriye dönük uyum için durur.
export const ZAMBAK_YOLU = '<path d="M12 2.5c-2.6 2.6-3.1 6.6 0 10.3 3.1-3.7 2.6-7.7 0-10.3z"/><path d="M11 13.2c-1-2.4-3.6-4.4-5.9-3.2-1.9 1-1.5 3.8.6 4 1.2.1 1.7-1 1.2-1.7"/><path d="M13 13.2c1-2.4 3.6-4.4 5.9-3.2 1.9 1 1.5 3.8-.6 4-1.2.1-1.7-1-1.2-1.7"/><path d="M7.6 14.4h8.8"/><path d="M12 14.4v4c-.6 1.3-1.8 2-3.2 2M12 18.4c.6 1.3 1.8 2 3.2 2"/>';
export function logoTam({ zemin = "" } = {}) {
  const CX = 627.5;                   // özgünde yazının ortası
  const CL_X = 429.75, CL_Y = 263.25; // CL ızgarasının özgündeki sol üstü
  const vb = [160, 250, 935, 680];
  const yaziAltin = `<linearGradient id="cl2-yazi" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6dfa6"/><stop offset=".45" stop-color="#d3a55a"/><stop offset="1" stop-color="#8f6127"/></linearGradient>`;
  const cizgi = (x1, x2) => `<path d="M${x1} 784.6Q${(x1 + x2) / 2} 778.2 ${x2} 784.6Q${(x1 + x2) / 2} 791 ${x1} 784.6Z"/>`;
  const defs = yeniDefs();
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.join(" ")}">${zemin ? `<rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" fill="${zemin}"/>` : ""}
<defs>${defs}${yaziAltin}
<g id="cl2-yazilar">
<path transform="translate(${CX - AD_YOLU.w / 2} 732.5)" d="${AD_YOLU.d}"/>
<path transform="translate(${CX - EST_YOLU.w / 2} 800.5)" d="${EST_YOLU.d}"/>
</g></defs>
<use href="#cl-mono" x="${CL_X}" y="${CL_Y}" width="${VW}" height="${VH}"/>
<use href="#cl2-yazilar" fill="#3f230a" fill-opacity=".75" stroke="#3f230a" stroke-opacity=".75" stroke-width="2.6" stroke-linejoin="round"/>
<use href="#cl2-yazilar" fill="url(#cl2-yazi)" stroke="url(#cl2-yazi)" stroke-width="1.6" stroke-linejoin="round"/>
<g fill="#c49a5c" stroke="#3f230a" stroke-opacity=".5" stroke-width=".5">${cizgi(325, 452)}${cizgi(803, 930)}</g>
<g transform="translate(590 830) scale(.125)" fill="url(#cl2-yazi)" stroke="#3f230a" stroke-opacity=".6" stroke-width="6"><path d="${ZAMBAK_GOVDE}"/><path d="${ZAMBAK_BANT}"/></g>
</svg>`;
}
