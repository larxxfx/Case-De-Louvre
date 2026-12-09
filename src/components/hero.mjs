import { hero } from "../data/site.mjs";
import { site } from "../data/site.mjs";
import { esc, ext, picture } from "./util.mjs";
import { icon } from "./icons.mjs";

// Hero: sol metin, sağda bordo kumaş önünde mermer kaide üzerinde ürün vitrini (sahnenin arka planı).
// 360° rozeti pasiftir: ürünün gerçek 36/72 kare çekimi gelene kadar yalnızca "yakında" bilgisidir.
export function heroSection() {
  const img = picture({
    name: "art-vitrin",
    widths: [1920, 1600, 1200],
    size: [1920, 819],
    sizes: "100vw",
    alt: hero.image.alt,
    cls: "stage__photo",
    eager: true,
    media: [
      { media: "(max-width: 900px)", name: "art-vitrin-mobil", widths: [1016, 800, 560], size: [1016, 819], sizes: "100vw" },
    ],
  });
  return `${img}
<p class="stage__spin" aria-label="360 derece görünüm yakında"><span class="stage__spin-deg" aria-hidden="true">360°</span><span class="stage__spin-txt" aria-hidden="true">Yakında</span></p>
<section class="hero" aria-labelledby="hero-title">
  <div class="hero__content">
    <p class="eyebrow hero__eyebrow">${esc(hero.eyebrow)}</p>
    <h1 class="hero__title" id="hero-title">${hero.titleLines.map((l) => `<span>${esc(l)}</span>`).join(" ")}</h1>
    <p class="hero__slogan">“${esc(site.slogan)}”</p>
    <a class="btn btn--cream hero__cta" ${ext(hero.cta.href)}>${icon("bag", "hero__cta-bag")}<span>${esc(hero.cta.label)}</span>${icon("arrowUpRight")}<span class="sr-only">(yeni sekmede açılır)</span></a>
    <p class="hero__note">${esc(hero.note)}</p>
  </div>
</section>`;
}
