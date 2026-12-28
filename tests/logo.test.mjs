// Logo sürümleri (28 Aralık 2026, sahibin son seçimi logo-yeni/emir-secimi-2.png): her yerde saydam render görseli (<picture>),
// dış SVG dosyasından <use> yok (Safari dış sembolün içindeki degrade/kırpma/filtreyi çizmiyordu), EST. 2026 yok.
// Eski logo (PARIS) tek sabitle geri gelir.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import * as m from "../src/components/monogram.mjs";
import * as Y from "../src/components/monogram-yollar.mjs";
import { header } from "../src/components/header.mjs";
import { footer } from "../src/components/footer.mjs";
import { entrancePage } from "../src/pages/entrance.mjs";

const disUse = /<use\b[^>]*href="[^"#]+\.svg[^"]*#/;
const varMi = (p) => existsSync(new URL(`../src/${p}`, import.meta.url));

test("varsayılan sürüm emir2; yazılı alt satır yok", () => {
  assert.equal(m.LOGO_SURUM, "emir2");
  assert.equal(m.logoAltYazi(), "");
  assert.equal(m.monogramSymbol(), "", "yeni logoda sayfaya gömülü sembol yok");
});

test("CL işareti: <picture> (AVIF, WebP, PNG yedeği), 1x-3x genişlikler, boyut ve alt metin", () => {
  const p = m.monogramResim("brand__mono", { sizes: "82px" });
  assert.match(p, /^<picture class="mono mono--emir2 mono--resim brand__mono" style="aspect-ratio:480\/509">/);
  assert.match(p, /<source type="image\/avif" srcset="assets\/img\/cl-isaret-96\.avif 96w, [^"]*cl-isaret-480\.avif 480w" sizes="82px">/);
  assert.match(p, /<source type="image\/webp" srcset="[^"]*cl-isaret-320\.webp 320w[^"]*" sizes="82px">/);
  assert.match(p, /<img src="assets\/img\/cl-isaret-240\.png" width="480" height="509" alt="CASE DE LUEVRA" decoding="async">/);
  assert.ok(!p.includes("<svg") && !p.includes("<use"));
  for (const w of m.CL_RESIM.genislikler) for (const e of ["avif", "webp"]) assert.ok(varMi(`assets/img/cl-isaret-${w}.${e}`), `${w}.${e}`);
  for (const r of [m.CL_RESIM, m.LOGO_TAM_RESIM, m.LOGO_ALT_RESIM]) assert.ok(varMi(`assets/img/${r.ad}-${r.png}.png`), r.ad);
  // küçük süs yerleri de görsel, dekoratif
  assert.match(m.monogram("ph__mono"), /^<picture class="mono mono--emir2 mono--resim ph__mono"[\s\S]*alt="" loading="lazy"/);
});

test("Safari güvenliği: üst menü, alt bilgi ve girişte logo <picture>/<img>, dış SVG <use> ve EST. 2026 yok", () => {
  const h = header({ root: "" });
  assert.match(h, /<a class="brand brand--emir2" href="magaza\/" aria-label="CASE DE LUEVRA, mağaza ana sayfası">/);
  assert.match(h, /<picture class="mono mono--emir2 mono--resim brand__mono"[\s\S]*?<img [^>]*alt="CASE DE LUEVRA"/);
  assert.match(h, /<span class="brand__name">CASE DE LUEVRA<\/span>\s*<picture class="logo-alt brand__alt"[\s\S]*?<img src="assets\/img\/logo-alt-600\.png"[^>]*alt=""/);
  const f = footer({ root: "" });
  assert.match(f, /<picture class="mono mono--emir2 mono--resim site-footer__mono"/);
  const g = entrancePage({ css: "", js: "" });
  assert.match(g, /<h1 id="cephe-title" class="cephe__logo"><picture class="logo-tam cephe__logo-cizim"[\s\S]*?<img src="assets\/img\/logo-tam-1200\.png" width="1800" height="1063" alt="CASE DE LUEVRA"/);
  for (const [ad, html] of [["üst menü", h], ["alt bilgi", f], ["giriş", g]]) {
    assert.ok(!disUse.test(html), `${ad}: dış SVG <use>`);
    assert.ok(!/EST\.?\s*2026/.test(html), `${ad}: EST. 2026`);
    assert.ok(!/PARIS/.test(html), `${ad}: PARIS`);
  }
});

test("favicon bağımsız SVG: degrade kendi içinde, dış başvuru yok", () => {
  const f = m.monogramFavicon();
  assert.ok(f.startsWith('<svg xmlns="http://www.w3.org/2000/svg"') && f.includes("#190307"));
  assert.ok(f.includes(Y.CL2_C) && f.includes(Y.CL2_L));
  assert.ok(!/href=/.test(f));
  assert.ok(varMi("assets/favicon-32.png") && varMi("assets/apple-touch-icon.png"));
});

test("tek renk SVG yedeği: düz dolgu, degrade/kırpma/filtre/dış başvuru yok", () => {
  const s = m.logoTamSvg();
  assert.ok(s.includes(`viewBox="${Y.TAM2_VIEWBOX}"`));
  assert.ok(!/Gradient|clipPath|mask|filter|href=/.test(s));
});

test("eski logo geri alınabilir (PARIS, aynı belgedeki sembol)", () => {
  assert.equal(m.logoAltYazi("eski"), "PARIS");
  assert.ok(m.monogramSymbol("eski").includes(m.MONO_C));
  assert.match(m.monogram("", "eski"), /viewBox="0 0 285 280".*href="#cl-mono"/);
  assert.match(m.monogramResim("x", { surum: "eski" }), /^<svg class="mono mono--eski x"/);
  assert.ok(m.monogramFavicon("eski").includes(m.MONO_L));
});
