import { hero } from "../data/site.mjs";
import { season } from "../data/season.mjs";
import { site } from "../data/site.mjs";
import { esc, ext, picture, urunLink, urunLinkNot } from "./util.mjs";
import { readFileSync } from "node:fs";

const HAVADA = JSON.parse(readFileSync(new URL("../data/havada.json", import.meta.url), "utf8"));
import { icon } from "./icons.mjs";
import { fabricBg } from "./fabric.mjs";
import { productImage } from "./catalog.mjs";

// Hero: sol metin; sağda bordo kumaş önünde boş mermer kaide (arka plan katmanı) ve üstünde,
// ayrı katman olarak, kaideden hafifçe yukarıda duran GERÇEK ürün (showcase).
// Ürün katmanı yalnızca gerçek fotoğraflardan oluşur:
//   - 36/72 karelik gerçek çekim varsa 360° görüntüleyici,
//   - yoksa elde çekilmiş gerçek açılar (ör. ön + yan) arasında geçiş; ara açı üretilmez.
// Konum, kaide görselindeki noktaya göre (showcase.js) hesaplanır: kaynak 1920×819 / telefon 1016×819.
const ANCHOR_NORMAL = { desktop: { w: 1920, h: 819, x: 1260, y: 562 }, mobile: { w: 1016, h: 819, x: 510, y: 562 }, height: 430 };
// Kış sahnesi (tools/prepare_hero_kis.py): kaynak 1536×1024; masaüstünde tamamı, telefon/tablet kırpımı (230,120)-(1330,1024).
const ANCHOR_KIS = { desktop: { w: 1536, h: 1024, x: 780, y: 697 }, mobile: { w: 1100, h: 904, x: 550, y: 577 }, height: 520 };
export const SHOWCASE_ANCHOR = season.aktif ? ANCHOR_KIS : ANCHOR_NORMAL;
// Pencere camları (her kırpımın kendi piksel koordinatlarında): kar yalnızca burada, ürünün arkasında yağar.
const PANES_KIS = { desktop: { w: 1536, h: 1024, panes: [[492, 0, 1086, 592], [1190, 0, 1300, 592]] }, mobile: { w: 1100, h: 904, panes: [[262, 0, 856, 472], [960, 0, 1070, 472]] } };

// Vitrin: kaidenin üstünde sabit duran gerçek ürün fotoğrafı (döndürme, sürükleme ya da 360° yok; 12 Aralık 2026 talimatı).
// Fotoğraf ürünün gerçek ön açısıdır (prepare_showcase.py, 900×1300, saydam zemin); konumu showcase.js kaide noktasına göre verir.
function showcase(media) {
  const sc = hero.showcase;
  const set = media?.angles || media?.spin;
  if (!sc || !set) return "";
  const base = `assets/products/${sc.slug}/${media.angles ? "aci" : "360"}/`;
  const small = set.small ? `${base}sm/frame-001.webp ${set.smallSize?.[0] || 450}w, ` : "";
  return `<div class="showcase" data-showcase data-anchor='${JSON.stringify(SHOWCASE_ANCHOR)}' data-ratio="${set.size[0] / set.size[1]}">
  <span class="showcase__shadow" aria-hidden="true"></span>
  <img class="showcase__urun" src="${base}frame-001.webp" srcset="${small}${base}frame-001.webp ${set.size[0]}w" sizes="(max-width: 900px) 34vw, 22vw" width="${set.size[0]}" height="${set.size[1]}" alt="${esc(sc.name)}, mermer kaide üzerinde" fetchpriority="high" decoding="async">
</div>`;
}

// Sezon (kış) metni: başlık, alt metin, koleksiyon düğmesi. season.aktif false iken hiç kullanılmaz.
function seasonCopy() {
  return `${season.eyebrow ? `    <p class="eyebrow hero__eyebrow">${esc(season.eyebrow)}</p>` : ""}
    <h1 class="hero__title" id="hero-title">${season.titleLines.map((l) => `<span>${esc(l)}</span>`).join(" ")}</h1>
    <p class="hero__slogan">${esc(season.sub)}</p>
    <a class="btn btn--cream hero__cta" href="${season.cta.href}" data-perde-gecis><span>${esc(season.cta.label)}</span>${icon("arrowRight")}</a>`;
}

export function heroSection({ showcase: media } = {}) {
  // Kış teması: aynı boyut ve kırpımda pencereli kış sahnesi (tools/prepare_hero_kis.py); kaide ve ürün konumu aynı.
  const k = season.aktif ? "art-kaide-kis" : "art-kaide";
  const img = picture({
    name: k,
    widths: season.aktif ? [1536, 1200, 800] : [1920, 1600, 1200],
    size: season.aktif ? [1536, 1024] : [1920, 819],
    // Kış masaüstünde sahne tam genişlik değil, yüksekliğe bağlı (ölçüm: 1024–3440 px'de genişliğin %48–70'i)
    sizes: season.aktif ? "(min-width: 901px) 72vw, 100vw" : "100vw",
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
    <a class="btn btn--cream hero__cta" ${ext(hero.cta.href)}>${icon("bag", "hero__cta-bag")}<span>${esc(hero.cta.label)}</span>${icon("arrowUpRight")}<span class="sr-only"> (yeni sekmede açılır)</span></a>`}
    <p class="hero__note">${esc(hero.note)}</p>
  </div>
</section>`;
}

// Vitrin hero (21 Aralık 2026): zemin sahibin bordo kadife fotoğrafı üzerinde yaşayan kumaş (fabric.mjs, kumas-gl.js; bütün
// sayfalarda aynı saat ve aynı ritim). Sağda (telefon ve dikey tablette metnin altında) tek ürün yerine üç gerçek ürün çekimi:
// ortadaki önde ve büyük, yandakiler hafif arkada. Her kart ürünün kendi sayfasına gider. Fotoğraflar kırpılmaz, yeniden
// çizilmez; ince şampanya altını çerçevede, 4:5 kadrajda ürün ortada durur. Kartlar çok yavaş, birbirinden bağımsız süzülür
// (yalnızca transform; azaltılmış harekette durur). Metinler ve logo kartların üstüne binmez.
export function heroVitrin({ urunler = [], media = {} }) {
  const copy = season.aktif ? seasonCopy() : `    <p class="eyebrow hero__eyebrow">${esc(hero.eyebrow)}</p>
    <h1 class="hero__title" id="hero-title">${hero.titleLines.map((l) => `<span>${esc(l)}</span>`).join(" ")}</h1>
    <p class="hero__slogan">“${esc(site.slogan)}”</p>
    <a class="btn btn--cream hero__cta" ${ext(hero.cta.href)}>${icon("bag", "hero__cta-bag")}<span>${esc(hero.cta.label)}</span>${icon("arrowUpRight")}<span class="sr-only"> (yeni sekmede açılır)</span></a>`;
  // Havada süzülen ürünler (21 Aralık 2026, sahibin isteği): ürünün Shopier fotoğrafından kumaş zemini kesilmiş şeffaf
  // görsel (tools/prepare_havada.py). Çerçeve yok; ürün havada asılı durur, yavaşça süzülür ve iki yana döner.
  // Tek fotoğraftan yapıldığı için 360° çevrilmez (arka yüz uydurulmaz); dönüş ±16° ile sınırlı.
  const havadaMi = urunler.length > 0 && urunler.every((p) => HAVADA[p.slug]);
  const havadaKart = (p, i) => {
    const yer = ["sol", "orta", "sag"][i] || "sag";
    const [w, h] = HAVADA[p.slug];
    const b = `assets/img/havada-${p.slug}`;
    const sizes = yer === "orta" ? "(max-width: 900px) 40vw, 260px" : "(max-width: 900px) 32vw, 210px";
    return `<li class="hv__kart hv__kart--${yer}">
        <a class="hv__kart-link" ${urunLink(p, "urunler/")}>
          <span class="hv__havada"><span class="hv__dondur"><picture><source type="image/webp" srcset="${b}-420.webp 420w, ${b}-640.webp 640w" sizes="${sizes}"><img src="${b}-420.png" width="${w}" height="${h}" alt="${esc(p.fullName || p.name)}" fetchpriority="high" decoding="async"></picture></span><span class="hv__golge" aria-hidden="true"></span></span>
          <span class="hv__kart-ad">${esc(p.name)}</span>${urunLinkNot(p)}
        </a>
      </li>`;
  };
  const kartlar = urunler
    .map((p, i) => {
      if (havadaMi) return havadaKart(p, i);
      const ph = media[p.slug]?.photos?.[0];
      if (!ph) return "";
      const yer = ["sol", "orta", "sag"][i] || "sag";
      return `<li class="hv__kart hv__kart--${yer}">
        <a class="hv__kart-link" ${urunLink(p, "urunler/")}>
          <span class="hv__kart-foto">${productImage(p, ph, { sizes: yer === "orta" ? "(max-width: 900px) 40vw, 260px" : "(max-width: 900px) 32vw, 210px", eager: true })}</span>
          <span class="hv__kart-ad">${esc(p.name)}</span>${urunLinkNot(p)}
        </a>
      </li>`;
    })
    .join("\n      ");
  return `<section class="hv" aria-labelledby="hero-title">
  ${fabricBg("anagiris", { eager: true })}
  <div class="hv__icerik">
    <div class="hv__metin hero__content">
${copy}
      <p class="hero__note">${esc(hero.note)}</p>
    </div>
    <div class="hv__vitrin">
      <h2 class="sr-only">Öne çıkan ürünler</h2>
      <ul class="hv__kartlar${havadaMi ? " hv__kartlar--havada" : ""}">
      ${kartlar}
      </ul>
    </div>
  </div>
</section>`;
}
