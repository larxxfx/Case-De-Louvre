// Logo sürümleri (28 Aralık 2026): yeni CL dış sembol dosyasından çağrılır, eski logo tek sabitle birebir geri gelir.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as m from "../src/components/monogram.mjs";
import * as Y from "../src/components/monogram-yollar.mjs";
import { existsSync } from "node:fs";
const { CL_VIEWBOX, CL_ORAN } = Y;
import { header } from "../src/components/header.mjs";

test("varsayılan sürüm Emir'in logosu", () => {
  assert.equal(m.LOGO_SURUM, "emir");
  assert.equal(m.logoAltYazi(), "EST. 2026");
});

test("yeni CL: sayfaya gömülmez, sürümlü dış dosyadan <use>", () => {
  assert.equal(m.monogramSymbol(), "");
  const svg = m.monogram("x");
  assert.match(svg, /<use href="assets\/logo-cl\.svg\?v=[0-9a-f]{10}#cl-mono"\/>/);
  assert.ok(svg.includes(`viewBox="${CL_VIEWBOX}"`) && svg.includes(`aspect-ratio:${CL_ORAN}`));
  assert.ok(svg.includes("mono--emir"));
});

test("sembol dosyası: C, L'nin önünde (L önce çizilir), tonlar bulanık ve harfin içinde, kesişimde ek çizgisi yok", () => {
  const s = m.logoSprite();
  assert.ok(s.startsWith('<svg xmlns="http://www.w3.org/2000/svg">'));
  assert.ok(s.includes('<symbol id="cl-mono"'));
  const sym = s.slice(s.indexOf("<symbol"));
  const iL = sym.indexOf('clip-path="url(#cl2-kL)"'), iC = sym.indexOf('clip-path="url(#cl2-kC)"');
  assert.ok(iL > 0 && iC > iL, "L önce, C sonra");
  assert.ok(s.includes("feGaussianBlur") && sym.includes('filter="url(#cl2-yum)"'), "ton katmanları yumuşatılmış");
  // C'nin konturu L'nin üstüne çizgi olarak çizilmez (eski sürümdeki ince ek çizgisi); yalnızca bulanık gölge
  assert.ok(!/<path d="[^"]*" fill="none"[^>]*clip-path="url\(#cl2-kL\)"/.test(sym));
  for (const t of ["acik", "koyu", "acik2", "koyu2"]) assert.ok(Y[`CL_C_${t.toUpperCase()}`].startsWith("M"), t);
});

test("büyük boyut: Blender render'ı <picture> ile, srcset/sizes, boyut ve alt metin", () => {
  const p = m.monogramResim("brand__mono", { sizes: "94px" });
  assert.match(p, /^<picture class="mono mono--emir mono--resim brand__mono"/);
  assert.match(p, /<source type="image\/avif" srcset="assets\/img\/cl-isaret-160\.avif 160w, [^"]*480w" sizes="94px">/);
  assert.match(p, /<img src="assets\/img\/cl-isaret-240\.webp" srcset="[^"]*cl-isaret-480\.webp 480w" sizes="94px" width="480" height="428" alt="CASE DE LUEVRA"/);
  assert.ok(!p.includes('loading="lazy"'), "üst menüde lazy değil");
  for (const w of m.CL_RESIM.genislikler) for (const e of ["avif", "webp"])
    assert.ok(existsSync(new URL(`../src/assets/img/cl-isaret-${w}.${e}`, import.meta.url)), `${w}.${e}`);
  assert.match(m.monogramResim("x", { surum: "eski" }), /^<svg class="mono mono--eski x"/, "eski sürümde SVG");
});
test("eski logo geri alınabilir", () => {
  assert.equal(m.logoAltYazi("eski"), "PARIS");
  assert.ok(m.monogramSymbol("eski").includes(m.MONO_C));
  assert.match(m.monogram("", "eski"), /viewBox="0 0 285 280".*href="#cl-mono"/);
  assert.ok(m.monogramFavicon("eski").includes(m.MONO_L));
});

test("üst menü yeni logoda EST. 2026 gösterir, PARIS göstermez", () => {
  const h = header({ root: "" });
  assert.ok(h.includes('class="brand brand--emir"'));
  assert.match(h, /<picture class="mono mono--emir mono--resim brand__mono"/);
  assert.ok(h.includes("<span>EST. 2026</span>"));
  assert.ok(!/PARIS/.test(h));
});

test("tam logo bağımsız SVG ve favicon", () => {
  const t = m.logoTam({ zemin: "#2a0509" });
  assert.ok(t.includes('<use href="#cl-mono"') && t.includes('id="cl2-yazilar"'));
  assert.ok(m.monogramFavicon().startsWith("<svg") && m.monogramFavicon().includes("#190307"));
});
