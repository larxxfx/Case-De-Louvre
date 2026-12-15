#!/usr/bin/env node
// Kış teması: kampanya vitrini (3 gerçek görsel), kar ürün görsellerinin üstüne düşmüyor,
// menü açıkken kar çizilmiyor, "hareketi azalt" tercihinde kar hiç yok, telefonda yatay taşma yok.
// Önce: node tools/build.mjs
const http = require("node:http"), fs = require("node:fs"), path = require("node:path");
const { chromium, devices } = require("playwright");
const DIST = path.join(__dirname, "..", "dist");
const T = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".webp": "image/webp", ".avif": "image/avif", ".woff2": "font/woff2", ".png": "image/png" };
const server = http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split("?")[0]); if (u.endsWith("/")) u += "index.html";
  const f = path.join(DIST, u);
  if (!f.startsWith(DIST) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});
let fails = 0;
const ok = (c, m) => { console.log(`  ${c ? "✓" : "✗"} ${m}`); if (!c) fails++; };
// Canvas'ta verilen dikdörtgen içindeki boyalı piksel sayısı.
const painted = (page, sel) => page.evaluate((sel) => {
  const cv = document.querySelector(".season-snow-canvas"); const el = document.querySelector(sel);
  if (!cv || !el) return -1;
  const r = el.getBoundingClientRect(), k = cv.width / innerWidth;
  const x = Math.max(0, r.left) + 2, y = Math.max(0, r.top) + 2, w = Math.min(innerWidth, r.right) - x - 2, h = Math.min(innerHeight, r.bottom) - y - 2; // kenarda yuvarlama payı
  if (w <= 0 || h <= 0) return -2;
  const d = cv.getContext("2d").getImageData(Math.round(x * k), Math.round(y * k), Math.round(w * k), Math.round(h * k)).data;
  let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n;
}, sel);
(async () => {
  await new Promise((r) => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/`;
  const b = await chromium.launch();
  const errors = [];
  for (const [name, opts] of [["masaustu", { viewport: { width: 1440, height: 900 } }], ["iphone", devices["iPhone 15"]]]) {
    console.log(name);
    const page = await b.newPage(opts);
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(base + "magaza/");
    const imgs = page.locator(".kis-vitrin img");
    ok((await imgs.count()) === 3, "kış vitrininde 3 görsel");
    await page.locator(".kis-vitrin").scrollIntoViewIfNeeded();
    await page.waitForFunction(() => [...document.querySelectorAll(".kis-vitrin img")].slice(0, 2).every((i) => i.complete && i.naturalWidth > 0));
    ok(true, "vitrin görselleri yüklendi");
    ok(await page.locator(".kis-kampanya__title").innerText() === "Yılbaşı’na Özel", "kampanya başlığı");
    // Hediye seçkisi bandı: sahibin 3 ürünü, kendi orijinal fotoğraflarıyla; bağlantılar ürün sayfalarına
    await page.locator("#hediye-seckisi").scrollIntoViewIfNeeded();
    await page.waitForFunction(() => [...document.querySelectorAll("#hediye-seckisi img")].every((i) => i.complete && i.naturalWidth > 0));
    ok((await page.locator(".hediye__urun").count()) === 3, "hediye seçkisinde 3 ürün");
    ok(await page.evaluate(() => [...document.querySelectorAll(".hediye__urun img")].every((i) => /\/photos\/01-458\.(avif|webp|jpg)$/.test(i.currentSrc.split("?")[0]))), "ürünlerin orijinal katalog fotoğrafları kullanılıyor");
    ok(await page.evaluate(() => [...document.querySelectorAll(".hediye__link")].every((a) => /\/urunler\/[a-z0-9-]+\/$/.test(new URL(a.href).pathname))), "hediye ürünleri kendi sayfalarına bağlı");
    ok(await page.evaluate(() => { const b = document.querySelector(".hediye__bant").getBoundingClientRect(); return [...document.querySelectorAll(".hediye__metin, .hediye__urunler")].every((e) => { const r = e.getBoundingClientRect(); return r.left >= b.left - 1 && r.right <= b.right + 1; }); }), "hediye bandında taşma yok (telefonda ürünler bant içinde yatay kayar)");
    ok((await painted(page, ".hediye__bant")) === 0 || (await page.waitForTimeout(1500), (await painted(page, ".hediye__bant")) === 0), "kar hediye bandının üstüne çizilmiyor");
    ok(!(await page.locator("body").innerText()).match(/sınırlı üretim/i), "doğrulanmamış 'sınırlı üretim' iddiası yok");
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "yatay taşma yok");
    await page.locator(".kis-vitrin").scrollIntoViewIfNeeded(); // hediye kontrolleri sayfayı kaydırdı
    await page.waitForTimeout(1500);
    ok((await painted(page, ".kis-vitrin")) === 0, "kar vitrin görsellerinin üstüne çizilmiyor");
    await page.goto(base + "urunler/");
    await page.locator(".pcard").first().scrollIntoViewIfNeeded();
    await page.waitForTimeout(1500);
    ok((await painted(page, ".pcard__media")) === 0, "kar ürün kartı görselinin üstüne çizilmiyor");
    if (name === "iphone") {
      await page.click(".site-header__menu-btn"); await page.waitForTimeout(400);
      ok((await painted(page, "body")) === 0, "menü açıkken kar çizilmiyor");
    }
    await page.close();
  }
  console.log("azaltilmis-hareket");
  const rm = await b.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  await rm.goto(base + "magaza/");
  ok((await rm.locator(".season-snow-canvas").count()) === 0, "reduced-motion: kar yok");
  await rm.close();
  ok(errors.length === 0, `sayfa hatası yok ${errors.join(" | ")}`);
  await b.close(); server.close();
  console.log(fails ? `${fails} test başarısız.` : "Tüm testler geçti.");
  process.exit(fails ? 1 : 0);
})();
