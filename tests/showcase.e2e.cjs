#!/usr/bin/env node
// Ana sayfa giriş vitrini testi (21 Aralık 2026): yaşayan kadife zemin önünde üç gerçek ürün çekimi (tek ürün değil).
// Kartlar ekranda, birbirinden farklı ürünler, her biri kendi ürün sayfasına gidiyor; logo/menü/metinlerle çakışmıyor,
// yatay taşma yok.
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
    await p.waitForFunction(() => { const i = [...document.querySelectorAll(".hv__kart img")]; return i.length === 3 && i.every((x) => x.complete && x.naturalWidth > 0); });
    await p.evaluate(() => document.fonts.ready);
    const g = await p.evaluate(() => {
      const r = (e) => e.getBoundingClientRect().toJSON();
      const kartlar = [...document.querySelectorAll(".hv__kart")];
      return {
        n: kartlar.length,
        href: kartlar.map((k) => k.querySelector("a").getAttribute("href")),
        ad: kartlar.map((k) => k.querySelector(".hv__kart-ad").textContent.trim()),
        foto: kartlar.map((k) => r(k.querySelector(".hv__kart-foto, .hv__havada"))),
        vitrin: r(document.querySelector(".hv__kartlar")),
        metin: [...document.querySelectorAll(".hv__metin > *")].map(r),
        brand: r(document.querySelector(".brand")),
        nav: [...document.querySelectorAll(".site-header a, .site-header button")].filter((e) => e.offsetParent && getComputedStyle(e).visibility === "visible").map(r),
        ow: document.documentElement.scrollWidth - innerWidth,
        vw: innerWidth,
      };
    });
    ok(g.n === 3 && new Set(g.href).size === 3, `girişte üç farklı ürün (${g.ad.join(" · ")})`);
    // Shopier kataloğunda kart doğrudan ürünün Shopier sayfasını açar; eski katalogda site içi ürün sayfası
    const shopierKart = g.href.every((h) => /^https:\/\/www\.shopier\.com\/casedeluevra\/\d+$/.test(h));
    ok(shopierKart || g.href.every((h) => /^\/?urunler\/[a-z0-9-]+\/$/.test(new URL(h, url).pathname.replace(/^\//, "/"))), `kartlar ürüne gidiyor (${g.href.join(", ")})`);
    if (!shopierKart) for (const h of g.href) { const res = await p.request.get(new URL(h, url).href); ok(res.status() === 200, `${h} açılıyor`); }
    ok(g.foto.every((f) => f.left >= -12 && f.right <= g.vw + 12 && f.width > 60), "kartlar ekranın içinde ve görünür boyutta");
    ok(!g.metin.some((m) => ov(m, g.vitrin)), "metinler ve düğme ürünlerin üstüne binmiyor");
    ok(!ov(g.brand, g.vitrin) && !g.nav.some((n) => ov(n, g.vitrin)), "logo ve menü ürünlerle çakışmıyor");
    ok(g.ow <= 0, "yatay taşma yok");
    ok(errs.length === 0, `sayfa hatası yok ${errs.join(" | ")}`);
    await c.close();
  }
  await b.close();
  srv.close();
  console.log(fail ? `${fail} kontrol başarısız.` : "Tüm testler geçti.");
  process.exit(fail ? 1 : 0);
})();
