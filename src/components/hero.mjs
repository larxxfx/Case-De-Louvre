import { hero } from "../data/site.mjs";
import { site } from "../data/site.mjs";
import { esc, ext, picture } from "./util.mjs";
import { icon } from "./icons.mjs";

// Hero: sol metin, sağda kadife üzerindeki ürün fotoğrafı (sahnenin arka planı).
export function heroSection() {
  const img = picture({
    name: "hero",
    widths: [2360, 1600, 1200],
    size: [2360, 1010],
    sizes: "100vw",
    alt: hero.image.alt,
    cls: "stage__photo",
    eager: true,
    media: [
      { media: "(max-width: 900px)", name: "hero-mobile", widths: [1180, 800, 560], size: [1180, 950], sizes: "100vw" },
    ],
  });
  return `${img}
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
