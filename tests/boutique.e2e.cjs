#!/usr/bin/env node
// Dijital butik (/butik/) testi: tek sürekli 3D mekânda kamera hareketi.
// Denetlenenler: 22 ürünün tamamı doğru salonda ve doğru ürün sayfasına / kendi Shopier bağlantısına gidiyor;
// parmak yukarı = ileri, sağa sürükleme = sağa bakış, bırakınca süzülüp duruyor; ürüne dokununca
// kamera yaklaşıp bilgi paneli açılıyor, ikinci dokunuş ürün sayfasını açıyor; bölüm düğmeleri,
// klavye, reduced-motion; açılışta yalnızca yakın görseller yükleniyor; sürüklerken uzun görev yok.
// Gerçek site derlemesi (dist/). Chromium emülasyonudur; gerçek Safari/Android testi değildir.
// Kullanım: node tools/build.mjs && node tests/boutique.e2e.cjs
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
    r.setHeader("content-type", { ".html": "text/html", ".webp": "image/webp", ".avif": "image/avif", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2" }[path.extname(p)] || "application/octet-stream");
    r.end(fs.readFileSync(p));
  })
  .listen(0);

let fail = 0;
const ok = (c, m) => (console.log(`  ${c ? "✓" : "✗"} ${m}`), c || fail++);
const cam = (p) => p.evaluate(() => { const r = document.querySelector("[data-bq]")._bq; return { z: r.cam.z, yaw: r.cam.yaw, tz: r.tgt.z, tyaw: r.tgt.yaw }; });
const settle = (p) => p.waitForFunction(() => { const r = document.querySelector("[data-bq]")._bq; return Math.abs(r.cam.z - r.tgt.z) < 0.5 && Math.abs(r.cam.yaw - r.tgt.yaw) < 0.05; }, null, { timeout: 5000 });

async function drag(p, box, dx, dy, steps) {
  const x = box.x + box.width / 2, y = box.y + box.height * 0.6;
  await p.mouse.move(x, y);
  await p.mouse.down();
  for (let i = 1; i <= steps; i++) {
    await p.mouse.move(x + (dx * i) / steps, y + (dy * i) / steps);
    await p.evaluate(() => new Promise(requestAnimationFrame));
  }
  await p.mouse.up();
}

(async () => {
  const { products, collections } = await import(path.join(__dirname, "..", "src", "data", "catalog.mjs"));
  const base = `http://localhost:${srv.address().port}`;
  const b = await chromium.launch();

  for (const [name, opts] of [["masaustu", { viewport: { width: 1440, height: 900 } }], ["ipad", devices["iPad Pro 11"]], ["iphone-15", devices["iPhone 15"]]]) {
    console.log(name);
    const c = await b.newContext(opts);
    const p = await c.newPage();
    const errs = []; p.on("pageerror", (e) => errs.push(e.message));
    await p.goto(`${base}/butik/`);
    await p.waitForFunction(() => document.querySelector("[data-bq]").classList.contains("is-ready"));
    await p.waitForTimeout(300);

    if (name === "masaustu") {
      const cards = await p.$$eval("[data-bq-card]", (a) => a.map((e) => ({ href: e.getAttribute("href"), salon: e.dataset.salon, shop: e.dataset.shopier })));
      ok(cards.length === products.length, `${cards.length}/${products.length} ürün butikte`);
      let right = 0;
      for (const pr of products) {
        const cd = cards.find((x) => x.href === `../urunler/${pr.slug}/`);
        if (cd && cd.salon === pr.collection && cd.shop === pr.shopierUrl) right++;
      }
      ok(right === products.length, `her ürün kendi salonunda ve kendi Shopier bağlantısıyla (${right}/${products.length})`);
      for (const col of collections) {
        const n = cards.filter((x) => x.salon === col.id).length;
        ok(n === products.filter((x) => x.collection === col.id).length, `${col.label}: ${n} ürün`);
      }
      const warm = await p.$$eval("[data-bq-card] img", (a) => a.filter((i) => i.getAttribute("src")).length);
      ok(warm > 0 && warm < products.length, `açılışta yalnızca yakın görseller yüklendi (${warm}/${products.length})`);
    }

    const box = await p.locator("[data-bq-view]").boundingBox();
    const ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    ok(ov <= 0, `yatay taşma yok (${ov})`);

    // Parmak yukarı = ileri; uzun görev ölçümü
    await p.evaluate(() => { window.__lt = 0; new PerformanceObserver((l) => (window.__lt += l.getEntries().length)).observe({ type: "longtask" }); });
    const a = await cam(p);
    await drag(p, box, 0, -box.height * 0.35, 14);
    await settle(p);
    const bz = await cam(p);
    ok(bz.z > a.z + 300, `yukarı sürükleme ileri götürdü (${Math.round(a.z)} → ${Math.round(bz.z)})`);
    await drag(p, box, 0, box.height * 0.15, 10);
    await settle(p);
    ok((await cam(p)).z < bz.z, "aşağı sürükleme geri götürdü");
    await drag(p, box, box.width * 0.3, 0, 10);
    await settle(p);
    const yr = (await cam(p)).yaw;
    ok(yr > 10, `sağa sürükleme sağa döndürdü (${yr.toFixed(0)}°)`);
    await drag(p, box, -box.width * 0.6, 0, 10);
    await settle(p);
    ok((await cam(p)).yaw < yr, "sola sürükleme sola döndürdü");
    ok((await p.evaluate(() => window.__lt)) === 0, "sürüklerken uzun görev yok");
    ok(await p.$eval("[data-bq-hint]", (e) => e.classList.contains("is-done")), "ipucu ilk hareketten sonra kayboldu");

    // Bölüm düğmesi: ILUMA i PRIME salonuna gider
    await p.click('[data-bq-stop][data-id="iluma-i-prime"]');
    await settle(p);
    const stopZ = +(await p.getAttribute('[data-bq-stop][data-id="iluma-i-prime"]', "data-z"));
    ok(Math.abs((await cam(p)).z - stopZ) < 1 && (await p.getAttribute('[data-bq-stop][data-id="iluma-i-prime"]', "aria-current")) === "true", "bölüm düğmesi salona götürdü, konum göstergesi güncellendi");

    // Ürüne dokunma: kamera yaklaşır, panel doğru ürünü ve Shopier bağlantısını gösterir
    const target = await p.$eval('[data-bq-card][data-salon="iluma-i-prime"]', (e) => ({ href: e.getAttribute("href"), name: e.dataset.name, shop: e.dataset.shopier, side: +e.dataset.side }));
    await p.evaluate((h) => document.querySelector(`[data-bq-card][href="${h}"]`).click(), target.href);
    await settle(p);
    const f = await cam(p);
    ok(Math.abs(Math.abs(f.yaw) - 90) < 0.5 && Math.sign(f.yaw) === target.side, `ürüne yaklaşıp döndü (${f.yaw.toFixed(0)}°)`);
    const pn = await p.evaluate(() => ({ hidden: document.querySelector("[data-bq-panel]").hidden, name: document.querySelector("[data-bq-name]").textContent, open: document.querySelector("[data-bq-open]").getAttribute("href"), buy: document.querySelector("[data-bq-buy]").getAttribute("href") }));
    ok(!pn.hidden && pn.name === target.name && pn.open === target.href && pn.buy === target.shop, `panel: ${pn.name}, doğru ürün ve Shopier bağlantısı`);
    const hit = await p.evaluate((h) => { const r = document.querySelector(`[data-bq-card][href="${h}"] .bq-card__frame`).getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!(e && e.closest(`[data-bq-card][href="${h}"]`)); }, target.href);
    ok(hit, "yaklaşılan ürün ekranda ve dokunulabilir");
    await p.click("[data-bq-back]");
    await settle(p);
    ok(Math.abs((await cam(p)).yaw) < 0.1 && (await p.$eval("[data-bq-panel]", (e) => e.hidden)), "“Mağazaya dön” paneli kapatıp koridora döndürdü");

    // Klavye: ↑ ileri, → sağa, Enter en yakın ürün, ikinci Enter ürün sayfası
    await p.focus("[data-bq-view]");
    const k0 = (await cam(p)).tz;
    await p.keyboard.press("ArrowUp");
    ok((await cam(p)).tz > k0, "↑ ileri");
    await p.keyboard.press("ArrowRight");
    ok((await cam(p)).tyaw > 0, "→ sağa bakış");
    await p.keyboard.press("Enter");
    await settle(p);
    ok(!(await p.$eval("[data-bq-panel]", (e) => e.hidden)), "Enter en yakın ürüne yaklaştı");
    const open = await p.getAttribute("[data-bq-open]", "href");
    await Promise.all([p.waitForURL((u) => u.pathname.endsWith(open.replace("..", ""))), p.keyboard.press("Enter")]);
    ok(true, `ikinci Enter ürün sayfasını açtı (${open})`);
    ok(errs.length === 0, `sayfa hatası yok ${errs.join(" ")}`);
    await c.close();
  }

  console.log("azaltilmis-hareket");
  const c = await b.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
  const p = await c.newPage();
  await p.goto(`${base}/butik/`);
  await p.waitForFunction(() => document.querySelector("[data-bq]").classList.contains("is-ready"));
  await p.click('[data-bq-stop][data-id="iluma-i"]');
  await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const r = await cam(p);
  ok(Math.abs(r.z - r.tz) < 0.01, "geçiş anında (animasyon yok)");
  await c.close();

  await b.close();
  srv.close();
  console.log(fail ? `${fail} test başarısız.` : "Tüm testler geçti.");
  process.exit(fail ? 1 : 0);
})();
