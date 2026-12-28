// Logo sürümleri (28 Aralık 2026): yeni CL dış sembol dosyasından çağrılır, eski logo tek sabitle birebir geri gelir.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as m from "../src/components/monogram.mjs";
import { CL_VIEWBOX, CL_ORAN } from "../src/components/monogram-yollar.mjs";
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

test("sembol dosyası: C, L'nin önünde (L önce çizilir) ve beş ton", () => {
  const s = m.logoSprite();
  assert.ok(s.startsWith('<svg xmlns="http://www.w3.org/2000/svg">'));
  assert.ok(s.includes('<symbol id="cl-mono"'));
  for (const t of ["taban", "acik", "koyu", "acik2", "koyu2"]) assert.ok(s.includes(`url(#cl2-${t})`), t);
  const sym = s.slice(s.indexOf("<symbol"));
  assert.ok(sym.indexOf("clip-path=\"url(#cl2-l-kirp)\"") > 0, "C'nin L üstündeki ayırma gölgesi");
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
  assert.ok(h.includes("<span>EST. 2026</span>"));
  assert.ok(!/PARIS/.test(h));
});

test("tam logo bağımsız SVG ve favicon", () => {
  const t = m.logoTam({ zemin: "#2a0509" });
  assert.ok(t.includes('<use href="#cl-mono"') && t.includes('id="cl2-yazilar"'));
  assert.ok(m.monogramFavicon().startsWith("<svg") && m.monogramFavicon().includes("#190307"));
});
