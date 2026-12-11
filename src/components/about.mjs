import { about } from "../data/site.mjs";
import { esc } from "./util.mjs";

// Hakkımızda: kısa, sade marka metni.
export function aboutSection() {
  return `<section class="about" id="hakkimizda" aria-labelledby="about-title">
  <div class="container">
    <h2 class="section-rule" id="about-title"><span>${esc(about.title)}</span></h2>
    <p class="about__text">${esc(about.text)}</p>
  </div>
</section>`;
}
