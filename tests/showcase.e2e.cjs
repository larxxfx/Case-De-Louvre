#!/usr/bin/env node
// Ana sayfa giriş vitrini testi (16 Aralık 2026): bordo kadife zemin önünde gerçek ürün çekimi (A-13). Fotoğraf kırpılmıyor,
// logo/menü/metinlerle çakışmıyor, yatay taşma yok; vitrinde teşhir kaidesi görseli (16 Aralık 2026).
// Gerçek site derlemesi (dist/) kullanılır. Chromium emülasyonudur; gerçek Safari testi değildir.
// Kullanım: node tools/build.mjs && node tests/showcase.e2e.cjs
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { chromium, devices } = require("playwright");

const DIST = path.join(__dirname, "..", "dist");
const srv = http
  .createServer((q, r) => {
    let p = path.join(DIST, decodeURIComponent(q.url.split("?")[0]));
    if (fs.statSync(p, { throwIfNoEntry: false })?.isDirectory()) p = path.join(p, "index.html");
    if (!fs.existsSync(p)) return (r.statusCode = 404), r.end();
    r.setHeader("content-type", { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".webp": "image/webp", ".avif": "image/avif", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2" }[path.extname(p)] || "application/octet-stream");
    r.end(fs.readFileSync(p));
  })
  .listen(0);

let fail = 0;
const ok = (c, m) => (console.log(`  ${c ? "✓" : "✗"} ${m}`), c || fail++);
const ov = (a, b) => !(a.right <= b.left + 1 || a.left >= b.right - 1 || a.bottom <= b.top + 1 || a.top >= b.bottom - 1);

(async () => {
  const url = `http://localhost:${srv.address().port}/magaza/`;
  const b = await chromium.launch();
  for (const [name, opts] of [["masaustu", { viewport: { width: 1440, height: 900 } }], ["laptop", { viewport: { width: 1280, height: 720 } }], ["ipad-dikey", devices["iPad (gen 7)"]], ["ipad-yatay", devices["iPad (gen 7) landscape"]], ["iphone-15", devices["iPhone 15"]], ["iphone-se", devices["iPhone SE"]]]) {
    console.log(name);
    const c = await b.newContext(opts);
    const p = await c.newPage();
    const errs = [];
    p.on("pageerror", (e) => errs.push(e.message));
    p.on("response", (r) => r.status() >= 400 && errs.push(`${r.status()} ${r.url()}`));
    await p.goto(url, { waitUntil: "networkidle" });
    await p.waitForFunction(() => { const i = document.querySelector(".hv__kaide img"); return i && i.complete && i.naturalWidth > 0; });
    await p.evaluate(() => document.fonts.ready);
    const g = await p.evaluate(() => {
      const r = (e) => e.getBoundingClientRect().toJSON();
      const img = document.querySelector(".hv__kaide img");
      const ir = r(img);
      return {
        src: img.currentSrc,
        oran: Math.abs(ir.width / ir.height - img.naturalWidth / img.naturalHeight),
        fit: getComputedStyle(img).objectFit,
        foto: ir, cerceve: r(document.querySelector(".hv__kaide")),
        metin: [...document.querySelectorAll(".hv__metin > *")].map(r),
        brand: r(document.querySelector(".brand")),
        nav: [...document.querySelectorAll(".site-header a, .site-header button")].filter((e) => e.offsetParent && getComputedStyle(e).visibility === "visible").map(r),
        ow: document.documentElement.scrollWidth - innerWidth,
        vw: innerWidth,
      };
    });
    ok(/\/assets\/img\/vitrin-kaide-/.test(g.src), "teşhir kaidesi görseli (marka sahibinin vitrin görseli) kullanılıyor");
    ok(g.oran < 0.01 && g.fit !== "cover", `fotoğraf kırpılmıyor, oranı korunuyor (fark ${g.oran.toFixed(4)})`);
    ok(g.cerceve.left >= 0 && g.cerceve.right <= g.vw, "teşhir görseli ekranın içinde");
    ok(!g.metin.some((m) => ov(m, g.cerceve)), "metinler ve düğme fotoğrafın üstüne binmiyor");
    ok(!ov(g.brand, g.cerceve) && !g.nav.some((n) => ov(n, g.cerceve)), "logo ve menü fotoğrafla çakışmıyor");
    ok(g.ow <= 0, "yatay taşma yok");
    ok(errs.length === 0, `sayfa hatası yok ${errs.join(" | ")}`);
    await c.close();
  }
  await b.close();
  srv.close();
  console.log(fail ? `${fail} kontrol başarısız.` : "Tüm testler geçti.");
  process.exit(fail ? 1 : 0);
})();
