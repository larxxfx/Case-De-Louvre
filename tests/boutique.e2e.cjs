#!/usr/bin/env node
// Dijital butik (/butik/) testi: tek, sürekli WebGL mekânında kamera.
// Denetlenenler: 22 ürünün tamamı kendi salonunda, kendi ürün sayfası ve Shopier bağlantısıyla;
// "Mağazaya Gir" kamerayı kapıdan koridora götürüyor; parmak yukarı = ileri, aşağı = geri,
// sağa = sağa dönüş, sola = sola; bölüm düğmeleri doğru salona yürütüyor; ürüne dokununca kamera
// yaklaşıyor ve panel doğru ürünü gösteriyor; panel fotoğrafı yakınlaşıyor; klavye; reduced-motion;
// açılışta ürün fotoğrafları yüklenmiyor (yaklaşınca yükleniyor); sayfa hatası yok.
// Chromium + yazılım WebGL (SwiftShader) emülasyonudur: gerçek iPhone/iPad Safari, Android ve FPS ölçümü değildir.
// Kullanım: node tools/build.mjs && node tests/boutique.e2e.cjs
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { chromium, devices } = require("playwright");

const DIST = path.join(__dirname, "..", "dist");
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".webp": "image/webp", ".avif": "image/avif", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const srv = http
  .createServer((q, r) => {
    let p = path.join(DIST, decodeURIComponent(q.url.split("?")[0]));
    if (fs.statSync(p, { throwIfNoEntry: false })?.isDirectory()) p = path.join(p, "index.html");
    if (!fs.existsSync(p)) return (r.statusCode = 404), r.end();
    r.setHeader("content-type", TYPES[path.extname(p)] || "application/octet-stream");
    r.end(fs.readFileSync(p));
  })
  .listen(0);

let fail = 0;
const ok = (c, m) => (console.log(`  ${c ? "✓" : "✗"} ${m}`), c || fail++);
const cam = (p) => p.evaluate(() => { const b = document.querySelector("[data-bq]")._bq; return { x: b.cam.x, z: b.cam.z, yaw: b.cam.yaw, tyaw: b.tgt.yaw, tz: b.tgt.z, region: b.region() }; });
const idle = (p) => p.waitForFunction(() => !document.querySelector("[data-bq]")._bq.busy(), null, { timeout: 90000 });
async function drag(p, dx, dy, steps = 10) {
  const v = p.viewportSize(), x = v.width / 2, y = v.height * 0.55;
  await p.mouse.move(x, y);
  await p.mouse.down();
  for (let i = 1; i <= steps; i++) { await p.mouse.move(x + (dx * i) / steps, y + (dy * i) / steps); await p.waitForTimeout(16); }
  await p.waitForTimeout(120); // bırakmadan önce dur: momentum testi etkilemesin
  await p.mouse.up();
}

(async () => {
  // Butik yalnızca sahibin seçkisini (curated) sunar; tedarikçi ürünleri kataloğa aittir.
  const { curated: products, collections } = await import(path.join(__dirname, "..", "src", "data", "catalog.mjs"));
  if (!products.length) {
    // Sahibin seçkisi fotoğraf bekliyor: butik üretilmemeli ve hiçbir sayfa butiğe bağlanmamalı
    const D = path.join(__dirname, "..", "dist");
    ok(!fs.existsSync(path.join(D, "butik")), "seçki fotoğraf beklerken butik sayfası üretilmiyor");
    ok(!["magaza", "urunler"].some((pg) => fs.readFileSync(path.join(D, pg, "index.html"), "utf8").includes('butik/"')), "ana sayfa ve katalogda butiğe bağlantı yok");
    srv.close(); console.log(fail ? `${fail} kontrol başarısız.` : "Tüm testler geçti."); process.exit(fail ? 1 : 0);
  }
  const base = `http://localhost:${srv.address().port}/butik/`;
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });

  for (const [name, opts] of [["masaustu", { viewport: { width: 1280, height: 800 } }], ["iphone-15", devices["iPhone 15"]], ["ipad", devices["iPad Pro 11"]]]) {
    console.log(name);
    const c = await b.newContext({ ...opts, deviceScaleFactor: 1 });
    const p = await c.newPage();
    const errs = []; p.on("pageerror", (e) => errs.push(e.message));
    await p.goto(base);
    await p.waitForFunction(() => document.querySelector("[data-bq]").classList.contains("is-ready") || !document.querySelector("[data-bq-fail]").hidden, null, { timeout: 90000 });
    ok(await p.$eval("[data-bq]", (e) => e.classList.contains("is-ready")), "3D butik açıldı (WebGL)");
    await idle(p);

    if (name === "masaustu") {
      const list = await p.evaluate(() => document.querySelector("[data-bq]")._bq.products.map((i) => ({ slug: i.p.slug, col: i.p.collection, shop: i.p.shopier, href: i.p.href, x: i.pos.x, photo: i.p.photo })));
      ok(list.length === products.length, `${list.length}/${products.length} ürün mekânda`);
      const right = products.filter((pr) => list.some((l) => l.slug === pr.slug && l.col === pr.collection && l.shop === pr.shopierUrl && l.href === `../urunler/${pr.slug}/`)).length;
      ok(right === products.length, `her ürün kendi salonunda, kendi ürün sayfası ve Shopier bağlantısıyla (${right}/${products.length})`);
      const SX = { "iluma-i": -7, "iluma-i-one": 0, "iluma-i-prime": 7 };
      ok(list.every((l) => Math.abs(l.x - SX[l.col]) < 3), "ürünler kendi koleksiyon salonunun içinde (karışma yok)");
      for (const col of collections) ok(list.filter((l) => l.col === col.id).length === products.filter((x) => x.collection === col.id).length, `${col.label}: ${list.filter((l) => l.col === col.id).length} ürün`);
      ok(list.every((l) => l.photo && l.photo.endsWith(".jpg")), "her ürünün gerçek fotoğrafı bağlı");
      ok(!(+(await p.getAttribute("[data-bq]", "data-photos")) > 0), "açılışta ürün fotoğrafı indirilmedi (dış cephedeyken)");
    }

    // Giriş: "Mağazaya Gir" → kapıdan içeri, koridor
    const c0 = await cam(p);
    ok(c0.z > 5 && c0.region === "giris", "dış cephede başlıyor");
    await p.click("[data-bq-go]");
    await idle(p);
    const c1 = await cam(p);
    ok(c1.z < -2 && c1.region === "koridor", `Mağazaya Gir: kapıdan koridora (z ${c1.z.toFixed(1)})`);
    ok(await p.$eval("[data-bq-nav]", (e) => !e.hidden), "konum düğmeleri göründü");

    // Parmak hareketleri
    await drag(p, 0, -p.viewportSize().height * 0.3);
    await idle(p);
    const c2 = await cam(p);
    ok(c2.z < c1.z - 1, `yukarı kaydırma ileri götürdü (${c1.z.toFixed(1)} → ${c2.z.toFixed(1)})`);
    await drag(p, 0, p.viewportSize().height * 0.15);
    await idle(p);
    const c3 = await cam(p);
    ok(c3.z > c2.z + 0.3, "aşağı kaydırma geri götürdü");
    await drag(p, p.viewportSize().width * 0.25, 0);
    await idle(p);
    const c4 = await cam(p);
    ok(c4.yaw < c3.yaw - 0.2, `sağa kaydırma sağa döndürdü (${(c3.yaw * 57.3).toFixed(0)}° → ${(c4.yaw * 57.3).toFixed(0)}°)`);
    await drag(p, -p.viewportSize().width * 0.5, 0);
    await idle(p);
    ok((await cam(p)).yaw > c4.yaw + 0.3, "sola kaydırma sola döndürdü");
    ok(Math.abs((await cam(p)).x) <= 2.01, "koridor duvarlarından geçilmiyor");

    // Bölüm düğmesi: ILUMA i ONE salonuna yürü
    await p.click('[data-bq-stop="iluma-i-one"]');
    await idle(p);
    const c5 = await cam(p);
    ok(c5.region === "iluma-i-one", `bölüm düğmesi ILUMA i ONE salonuna yürüttü (${c5.region})`);
    ok((await p.getAttribute('[data-bq-stop="iluma-i-one"]', "aria-current")) === "true", "konum göstergesi güncellendi");
    await p.waitForFunction(() => +document.querySelector("[data-bq]").dataset.photos > 0, null, { timeout: 30000 }).catch(() => {});
    ok(+(await p.getAttribute("[data-bq]", "data-photos")) > 0, `salona gelince yakın ürün fotoğrafları yüklendi (${await p.getAttribute("[data-bq]", "data-photos")})`);

    // Ürüne dokun: kamera yaklaşır, panel doğru ürün
    // ekranda görünen ilk ILUMA i ONE ürünü
    const vp = p.viewportSize();
    let target = null, pt = null;
    for (const x of products.filter((x) => x.collection === "iluma-i-one")) {
      const q = await p.evaluate((s) => document.querySelector("[data-bq]")._bq.screenOf(s), x.slug);
      if (q.behind || q.x < 30 || q.x > vp.width - 30 || q.y < 90 || q.y > vp.height - 120) continue;
      if ((await p.evaluate((a) => document.querySelector("[data-bq]")._bq.pickAt(a.x, a.y), q)) === x.slug) { target = x; pt = q; break; }
    }
    ok(!!target, `salonda dokunulabilir ürün görünüyor (${target && target.name})`);
    await p.mouse.click(pt.x, pt.y);
    await idle(p);
    const pn = await p.evaluate(() => ({ hidden: document.querySelector("[data-bq-panel]").hidden, name: document.querySelector("[data-bq-name]").textContent, buy: document.querySelector("[data-bq-buy]").getAttribute("href"), open: document.querySelector("[data-bq-open]").getAttribute("href"), focus: document.querySelector("[data-bq]").dataset.focus }));
    ok(!pn.hidden && pn.focus === target.slug && pn.name === target.name, `ürüne dokununca panel açıldı: ${pn.name}`);
    ok(pn.buy === target.shopierUrl && pn.open === `../urunler/${target.slug}/`, "panel: ürünün kendi Shopier bağlantısı ve ürün sayfası");
    const c6 = await cam(p);
    const it = await p.evaluate((s) => { const i = document.querySelector("[data-bq]")._bq.products.find((x) => x.p.slug === s); return { x: i.pos.x, z: i.pos.z }; }, target.slug);
    ok(Math.hypot(c6.x - it.x, c6.z - it.z) < 2.2, `kamera ürüne yaklaştı (${Math.hypot(c6.x - it.x, c6.z - it.z).toFixed(2)} m)`);
    // panel fotoğrafı yakınlaştırma (tekerlek; dokunmatikte iki parmak aynı işlevi kullanır)
    const zb = await p.locator("[data-bq-zoom]").boundingBox();
    await p.mouse.move(zb.x + zb.width / 2, zb.y + zb.height / 2);
    await p.mouse.wheel(0, -300);
    ok(+(await p.getAttribute("[data-bq-zoom]", "data-scale")) > 1, "ürün fotoğrafı yakınlaştı");
    await p.click("[data-bq-back]");
    ok(await p.$eval("[data-bq-panel]", (e) => e.hidden), "“Mağazaya dön” paneli kapattı");

    // Klavye
    await p.focus("[data-bq-canvas]");
    const k0 = (await cam(p)).tz;
    await p.keyboard.press("ArrowDown");
    ok((await cam(p)).tz > k0, "↓ geri");
    ok(errs.length === 0, `sayfa hatası yok ${errs.join(" | ")}`);
    await c.close();
  }

  console.log("azaltilmis-hareket");
  const c = await b.newContext({ viewport: { width: 1000, height: 700 }, reducedMotion: "reduce", deviceScaleFactor: 1 });
  const p = await c.newPage();
  await p.goto(base);
  await p.waitForFunction(() => document.querySelector("[data-bq]").classList.contains("is-ready"), null, { timeout: 90000 });
  await p.click('[data-bq-go]');
  await p.click('[data-bq-stop="iluma-i-prime"]');
  await idle(p);
  ok((await cam(p)).region === "iluma-i-prime", "reduced-motion: düğme salona anında götürdü");
  await c.close();

  await b.close();
  srv.close();
  console.log(fail ? `${fail} test başarısız.` : "Tüm testler geçti.");
  process.exit(fail ? 1 : 0);
})();
