#!/usr/bin/env node
// Kaide süsleri için yüksek çözünürlüklü maskeler (beyaz şekil, saydam zemin): CL monogramı ve fleur-de-lis.
// tools/prepare_hero_kis.py çağırır. Playwright (Chromium) gerekir. Kullanım: node tools/render_ornaments.mjs <klasör>
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright"); // testlerdeki gibi (genel kurulum)
import { MONO_C, MONO_L, MONO_VIEWBOX } from "../src/components/monogram.mjs";
import { icon } from "../src/components/icons.mjs";

const out = process.argv[2] || ".";
const fleur = icon("fleur").replace(/class="[^"]*"/, "").replace('stroke="currentColor"', 'stroke="#fff"').replace('stroke-width="1.15"', 'stroke-width="1.7"');
const pages = {
  monogram: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${MONO_VIEWBOX}" width="1140" height="1120"><g fill="#fff"><path d="${MONO_C}"/><path d="${MONO_L}"/></g></svg>`,
  fleur: fleur.replace("<svg ", '<svg width="480" height="480" '),
};
const b = await chromium.launch();
const p = await b.newPage();
for (const [name, svg] of Object.entries(pages)) {
  await p.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
  await (await p.$("svg")).screenshot({ path: `${out}/${name}.png`, omitBackground: true });
}
await b.close();
console.log(`${out}/monogram.png, ${out}/fleur.png`);
