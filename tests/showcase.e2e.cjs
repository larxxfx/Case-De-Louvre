#!/usr/bin/env node
// Ana sayfa vitrini testi: gerçek ürün katmanı kaidenin üstünde mi, sürükleme/klavye ile
// yalnızca gerçek açılar arasında mı geçiyor, 360° gibi tanıtılmıyor mu.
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
    await p.waitForFunction(() => document.querySelector(".spin--hero.is-ready"));
    const g = await p.evaluate(() => {
      const r = (s) => document.querySelector(s).getBoundingClientRect();
      const box = r(".showcase"), photo = r(".stage__photo img");
      const s = document.querySelector(".spin--hero");
      return { box, photo, mode: s.dataset.mode, frames: +s.dataset.frames, hint: document.querySelector(".showcase__hint").textContent, posterHidden: getComputedStyle(s.querySelector(".spin__poster")).display === "none" };
    });
    ok(!g.box.width || (g.box.left >= g.photo.left - 1 && g.box.right <= g.photo.right + 1 && g.box.top >= g.photo.top - 1), "ürün katmanı kaide görselinin içinde");
    ok(g.mode === "angles" ? g.frames >= 2 && /gerçek açı/.test(g.hint) && /360° çekim yakında/.test(g.hint) : g.frames === 36 || g.frames === 72, `kip: ${g.mode}, ${g.frames} gerçek kare; 360° gibi tanıtılmıyor`);
    ok(g.posterHidden, "çizim sonrası ilk kare (poster) gizli, katmanlar üst üste binmiyor");
    const vis = await p.$eval(".spin--hero", (e) => {
      const cv = e.querySelector("canvas"), d = cv.getContext("2d").getImageData(0, 0, cv.width, cv.height).data;
      let px = 0; for (let i = 3; i < d.length; i += 40) if (d[i] > 0) px++;
      return { h: e.querySelector(".spin__stage").clientHeight, px };
    });
    ok(vis.h > 50 && vis.px > 500, `ürün gerçekten çizildi (yükseklik ${vis.h}px, ${vis.px} dolu nokta)`);
    // Ürün sayfasının .spin kuralları aynı sayfaya gelirse (önizleme) vitrin çökmemeli
    await p.addStyleTag({ content: ".spin{position:relative;max-width:760px;margin:22px auto 0;overflow:hidden}" });
    ok((await p.$eval(".spin--hero .spin__stage", (e) => e.clientHeight)) > 50, "ürün sayfası stilleriyle de vitrin yüksekliği korunuyor");
    const st = await p.$(".spin--hero .spin__stage");
    await st.focus();
    await p.keyboard.press("ArrowRight");
    ok((await p.$eval(".spin--hero", (e) => e.dataset.frame)) === "2", "klavye ile sonraki gerçek açı");
    await p.keyboard.press("ArrowLeft");
    const bb = await st.boundingBox();
    await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2);
    await p.mouse.down();
    await p.mouse.move(bb.x + bb.width / 2 - bb.width * 0.6, bb.y + bb.height / 2, { steps: 8 });
    await p.mouse.up();
    ok((await p.$eval(".spin--hero", (e) => e.dataset.frame)) === "2", "sürükleyerek açı değişiyor");
    await p.keyboard.press("+");
    ok((await p.$eval(".spin--hero", (e) => +e.dataset.zoom)) > 1, "yakınlaştırma");
    await p.keyboard.press("0");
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
