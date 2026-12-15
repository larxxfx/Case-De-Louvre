import { fabricBg } from "./fabric.mjs";
import { about } from "../data/site.mjs";
import { esc } from "./util.mjs";
import { season } from "../data/season.mjs";
import { kupDeko } from "./season-deco.mjs";

// Hakkımızda: kısa, sade marka metni.
export function aboutSection() {
  return `<section class="about${season.aktif ? " kup-alan kup-alan--about" : ""}" id="hakkimizda" aria-labelledby="about-title">
${kupDeko({ alt: false, fener: false })}  ${fabricBg("hakkimizda")}
  <div class="container">
    <h2 class="section-rule" id="about-title"><span>${esc(about.title)}</span></h2>
    <p class="about__text">${esc(about.text)}</p>
  </div>
</section>`;
}
