#!/usr/bin/env node
// Ana sayfa vitrini testi: gerçek ürün fotoğrafı kaidenin üstünde sabit mi (360°, sürükleme ya da döndürme yok),
// logoyla çakışıyor mu, yatay taşma var mı.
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
    r.setHeader("content-type", { ".html": "text/html", ".css": "text/css", ".webp": "image/webp", ".avif": "image/avif", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2" }[path.extname(p)] || "application/octet-stream");
    r.end(fs.readFileSync(p));
  })
  .listen(0);

let fail = 0;
const ok = (c, m) => (console.log(`  ${c ? "✓" : "✗"} ${m}`), c || fail++);

(async () => {
  const url = `http://localhost:${srv.address().port}/magaza/`;
  const b = await chromium.launch();
  for (const [name, opts] of [["masaustu", { viewport: { width: 1440, height: 900 } }], ["ipad", devices["iPad Pro 11"]], ["iphone-15", devices["iPhone 15"]]]) {
    console.log(name);
    const c = await b.newContext(opts);
    const p = await c.newPage();
    const errs = [];
    p.on("pageerror", (e) => errs.push(e.message));
    await p.goto(url);
    await p.waitForFunction(() => { const i = document.querySelector(".showcase__urun"); return i && i.complete && i.naturalWidth > 0; });
    await p.waitForTimeout(300);
    const g = await p.evaluate(() => {
      const r = (s) => document.querySelector(s).getBoundingClientRect();
      const box = r(".showcase"), photo = r(".stage__photo img"), brand = r(".brand");
      return { box, photo, brand, viewer: !!document.querySelector("[data-spin], .spin, canvas.spin__canvas"), hint: !!document.querySelector(".showcase__hint"), drag: /360|sürük/i.test(document.querySelector(".showcase").textContent) };
    });
    // görünen ürün (görselin üst/alt saydam payı hariç) sahne görselinin içinde; üst kenar sahnenin yumuşak geçişinde birkaç px taşabilir
    ok(g.box.width > 0 && g.box.left >= g.photo.left - 1 && g.box.right <= g.photo.right + 1 && g.box.top + g.box.height * 52 / 1300 >= g.photo.top - 6, "ürün sahne görselinin içinde");
    ok(!g.viewer && !g.hint && !g.drag, "360°, sürükleme ya da döndürme yok; ürün sabit");
    ok(g.box.top + g.box.height * 52 / 1300 > g.brand.bottom, "ürün logoyla çakışmıyor");
    // sürüklemek ürünü değiştirmez
    const before = await p.$eval(".showcase__urun", (i) => i.currentSrc);
    const bb = await p.$eval(".showcase", (e) => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    await p.mouse.move(bb.x, bb.y); await p.mouse.down(); await p.mouse.move(bb.x + 120, bb.y, { steps: 6 }); await p.mouse.up();
    ok((await p.$eval(".showcase__urun", (i) => i.currentSrc)) === before, "sürükleyince ürün görseli değişmiyor");
    const ow = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    ok(ow <= 0, "yatay taşma yok");
    ok(!errs.length, "sayfa hatası yok" + (errs.length ? `: ${errs.join("; ")}` : ""));
    await c.close();
  }
  await b.close();
  srv.close();
  console.log(fail ? `${fail} test başarısız` : "Tüm testler geçti.");
  process.exit(fail ? 1 : 0);
})();
