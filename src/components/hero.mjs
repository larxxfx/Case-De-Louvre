import { hero } from "../data/site.mjs";
import { season } from "../data/season.mjs";
import { site } from "../data/site.mjs";
import { esc, ext, picture } from "./util.mjs";
import { icon } from "./icons.mjs";

// Hero: sol metin; sağda bordo kumaş önünde boş mermer kaide (arka plan katmanı) ve üstünde,
// ayrı katman olarak, kaideden hafifçe yukarıda duran GERÇEK ürün (showcase).
// Ürün katmanı yalnızca gerçek fotoğraflardan oluşur:
//   - 36/72 karelik gerçek çekim varsa 360° görüntüleyici,
//   - yoksa elde çekilmiş gerçek açılar (ör. ön + yan) arasında geçiş; ara açı üretilmez.
// Konum, kaide görselindeki noktaya göre (showcase.js) hesaplanır: kaynak 1920×819 / telefon 1016×819.
const ANCHOR_NORMAL = { desktop: { w: 1920, h: 819, x: 1260, y: 562 }, mobile: { w: 1016, h: 819, x: 510, y: 562 }, height: 430 };
// Kış sahnesi (tools/prepare_hero_kis.py): kaynak 1536×1024; masaüstünde tamamı, telefon/tablet kırpımı (230,120)-(1330,1024).
const ANCHOR_KIS = { desktop: { w: 1536, h: 1024, x: 780, y: 727 }, mobile: { w: 1100, h: 904, x: 550, y: 607 }, height: 524 };
export const SHOWCASE_ANCHOR = season.aktif ? ANCHOR_KIS : ANCHOR_NORMAL;
// Pencere camları (her kırpımın kendi piksel koordinatlarında): kar yalnızca burada, ürünün arkasında yağar.
const PANES_KIS = { desktop: { w: 1536, h: 1024, panes: [[492, 0, 1086, 592], [1190, 0, 1300, 592]] }, mobile: { w: 1100, h: 904, panes: [[262, 0, 856, 472], [960, 0, 1070, 472]] } };

function showcase(media) {
  const sc = hero.showcase;
  if (!sc || !media) return "";
  const spin = media.spin;
  const set = spin || media.angles;
  if (!set) return "";
  const mode = spin ? "360" : "angles";
  const base = `assets/products/${sc.slug}/${spin ? "360" : "aci"}/`;
  const smallW = spin ? (spin.small ? 640 : 0) : media.angles.small ? media.angles.smallSize?.[0] || 0 : 0;
  const label = spin
    ? `${sc.name}, 360 derece. Döndürmek için sürükleyin ya da ok tuşlarını kullanın.`
    : `${sc.name}, ${set.frames} gerçek açı: ${sc.angleLabels.slice(0, set.frames).join(", ")}. Açı değiştirmek için sürükleyin ya da ok tuşlarını kullanın.`;
  const hint = spin
    ? `<span class="showcase__hint-main">360° · Sürükleyerek inceleyin</span>`
    : `<span class="showcase__hint-main">${icon("drag")} Sürükleyerek inceleyin</span><span class="showcase__hint-sub">${set.frames} gerçek açı · 360° çekim yakında</span>`;
  return `<div class="showcase" data-showcase data-anchor='${JSON.stringify(SHOWCASE_ANCHOR)}' data-ratio="${set.size[0] / set.size[1]}">
  <span class="showcase__shadow" aria-hidden="true"></span>
  <div class="spin spin--hero" data-spin data-mode="${mode}" data-base="${base}" data-frames="${set.frames}" data-w="${set.size[0]}" data-h="${set.size[1]}"${set.small ? ` data-small="sm/" data-small-w="${smallW}"` : ""}${spin ? "" : ` data-labels="${esc(sc.angleLabels.join("|"))}"`}>
    <div class="spin__stage" tabindex="0" role="img" aria-roledescription="${spin ? "360 derece görüntüleyici" : "açı görüntüleyici"}" aria-label="${esc(label)}">
      <img class="spin__poster" src="${base}${set.small ? "sm/" : ""}frame-001.webp" width="${set.size[0]}" height="${set.size[1]}" alt="" decoding="async">
      <canvas class="spin__canvas" aria-hidden="true"></canvas>
    </div>
    <div class="spin__progress" aria-hidden="true"><span></span></div>
    <p class="sr-only" aria-live="polite" data-spin-status></p>
  </div>
  <p class="showcase__hint" aria-hidden="true">${hint}</p>
</div>`;
}

// Sezon (kış) metni: başlık, alt metin, koleksiyon düğmesi. season.aktif false iken hiç kullanılmaz.
function seasonCopy() {
  return `    <p class="eyebrow hero__eyebrow">${esc(season.eyebrow)}</p>
    <h1 class="hero__title" id="hero-title">${season.titleLines.map((l) => `<span>${esc(l)}</span>`).join(" ")}</h1>
    <p class="hero__slogan">${esc(season.sub)}</p>
    <a class="btn btn--cream hero__cta" href="${season.cta.href}"><span>${esc(season.cta.label)}</span>${icon("arrowRight")}</a>`;
}

export function heroSection({ showcase: media } = {}) {
  // Kış teması: aynı boyut ve kırpımda pencereli kış sahnesi (tools/prepare_hero_kis.py); kaide ve ürün konumu aynı.
  const k = season.aktif ? "art-kaide-kis" : "art-kaide";
  const img = picture({
    name: k,
    widths: season.aktif ? [1536, 1200, 800] : [1920, 1600, 1200],
    size: season.aktif ? [1536, 1024] : [1920, 819],
    sizes: "100vw",
    alt: season.aktif ? "Karlı pencere önünde, fener ve hediye kutuları arasında boş krem mermer kaide" : hero.image.alt,
    cls: "stage__photo",
    eager: true,
    media: [
      { media: "(max-width: 900px)", name: `${k}-mobil`, widths: season.aktif ? [1100, 800, 560] : [1016, 800, 560], size: season.aktif ? [1100, 904] : [1016, 819], sizes: "100vw" },
    ],
  });
  // Pencere camları (kaynak 1920×819 px): kar yalnızca bu alanlarda, ürünün arkasında yağar (season-snow.js).
  const panes = season.aktif ? `<canvas class="stage__kar" aria-hidden="true" data-panes='${JSON.stringify(PANES_KIS)}'></canvas>` : "";
  return `${img}
${panes}
${showcase(media)}
<section class="hero" aria-labelledby="hero-title">
  <div class="hero__content">
${season.aktif ? seasonCopy() : `    <p class="eyebrow hero__eyebrow">${esc(hero.eyebrow)}</p>
    <h1 class="hero__title" id="hero-title">${hero.titleLines.map((l) => `<span>${esc(l)}</span>`).join(" ")}</h1>
    <p class="hero__slogan">“${esc(site.slogan)}”</p>
    <a class="btn btn--cream hero__cta" ${ext(hero.cta.href)}>${icon("bag", "hero__cta-bag")}<span>${esc(hero.cta.label)}</span>${icon("arrowUpRight")}<span class="sr-only">(yeni sekmede açılır)</span></a>`}
    <p class="hero__note">${esc(hero.note)}</p>
  </div>
</section>`;
}
