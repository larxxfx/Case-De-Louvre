import { hero } from "../data/site.mjs";
import { site } from "../data/site.mjs";
import { esc, ext, picture } from "./util.mjs";
import { icon } from "./icons.mjs";

// Hero: sol metin, sağda bordo kumaş önünde mermer kaide üzerinde ürün vitrini (sahnenin arka planı).
// 360° düğmesi: teşhir ürününün GERÇEK açı fotoğraflarını (şimdilik ön + yan) açar.
// Tam 360° dönüş değildir; ara açı üretilmez. 36/72 karelik çekim gelince gerçek 360°'a geçilir.
const ANGLES = [
  { name: "teshir-on", label: "Ön", alt: "Ekose desenli IQOS ILUMA kılıfı, önden; elde çekilmiş gerçek fotoğraf" },
  { name: "teshir-yan", label: "Yan", alt: "Ekose desenli IQOS ILUMA kılıfı, yandan düğme tarafı; elde çekilmiş gerçek fotoğraf" },
];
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
<button type="button" class="stage__spin" data-angles-open aria-haspopup="dialog"><span class="stage__spin-deg" aria-hidden="true">360°</span><span class="stage__spin-txt">Açıları gör</span></button>
<dialog class="angles" aria-labelledby="angles-title">
  <div class="angles__box">
    <p class="eyebrow angles__title" id="angles-title">TEŞHİR ÜRÜNÜ · GERÇEK AÇILAR</p>
    <div class="angles__stage" tabindex="0" aria-roledescription="açı görüntüleyici" aria-label="Sürükleyin ya da ok tuşlarıyla açı değiştirin">
      ${ANGLES.map((a, i) => picture({ name: a.name, widths: [900, 600], size: [900, 1350], sizes: "(max-width: 600px) 80vw, 420px", alt: a.alt, cls: `angles__img${i ? "" : " is-on"}` })).join("")}
    </div>
    <div class="angles__nav">
      <button type="button" data-angle="-1" aria-label="Önceki açı">${icon("rotateLeft")}</button>
      <p class="angles__label" aria-live="polite">${ANGLES.map((a, i) => `<span${i ? "" : ' class="is-on"'}>${a.label}</span>`).join(" · ")}</p>
      <button type="button" data-angle="1" aria-label="Sonraki açı">${icon("rotateRight")}</button>
    </div>
    <p class="angles__note">${ANGLES.length} gerçek açı. Tam 360° çekim hazırlanıyor.</p>
    <button type="button" class="angles__close" data-angles-close aria-label="Kapat">×</button>
  </div>
</dialog>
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
