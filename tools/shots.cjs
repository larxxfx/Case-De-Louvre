#!/usr/bin/env node
// Görsel kontrol: dist/ klasörünü yerel sunucuda açıp masaüstü, iPad ve iPhone
// boyutlarında tam sayfa ekran görüntüsü alır. Playwright (Chromium) gerekir.
// Not: Bu Chromium emülasyonudur; gerçek iPhone/iPad Safari testi değildir.
// Kullanım: node tools/shots.cjs [çıktı-klasörü]
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { chromium, devices } = require("playwright");

const DIST = path.join(__dirname, "..", "dist");
const OUT = path.resolve(process.argv[2] || path.join(__dirname, "..", "shots"));
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".avif": "image/avif", ".woff2": "font/woff2", ".txt": "text/plain" };

const VIEWS = [
  { name: "masaustu-1440", viewport: { width: 1440, height: 900 } },
  { name: "masaustu-1920", viewport: { width: 1920, height: 1080 } },
  { name: "laptop-1280", viewport: { width: 1280, height: 800 } },
  { name: "ipad-yatay", ...devices["iPad (gen 7) landscape"] },
  { name: "ipad-dikey", ...devices["iPad (gen 7)"] },
  { name: "iphone-15", ...devices["iPhone 15"] },
  { name: "iphone-se", ...devices["iPhone SE"] },
];

// Sayfalar: ana sayfa, katalog ve örnek bir ürün detayı.
const PAGES = [
  { name: "giris", url: "" },
  { name: "anasayfa", url: "magaza/" },
  { name: "katalog", url: "urunler/" },
  ...(fs.existsSync(path.join(__dirname, "..", "dist", "butik", "index.html")) ? [{ name: "butik", url: "butik/" }] : []),
  { name: "urun", url: "urunler/iluma-prime-renkli-desenli-kilif-a-5/" },
];

const server = http.createServer((req, res) => {
  let url = decodeURIComponent(req.url.split("?")[0]);
  if (url.endsWith("/")) url += "index.html";
  let file = path.join(DIST, url);
  if (!file.startsWith(DIST) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});

server.listen(0, async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const errors = [];
  try {
    for (const v of VIEWS) {
      const { name: view, ...opts } = v;
      const ctx = await browser.newContext({ ...opts, deviceScaleFactor: 1 });
      for (const pg of PAGES) {
        const name = `${pg.name}-${view}`;
        const page = await ctx.newPage();
        page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
        page.on("requestfailed", (r) => errors.push(`${name}: istek başarısız ${r.url()}`));
        page.on("response", (r) => { if (r.status() >= 400) errors.push(`${name}: ${r.status()} ${r.url()}`); });
        await page.goto(base + pg.url, { waitUntil: "networkidle" });
        await page.evaluate(async () => {
          await document.fonts.ready;
          for (const img of document.querySelectorAll("img")) { img.loading = "eager"; }
          window.scrollTo(0, document.body.scrollHeight);
          await new Promise((r) => setTimeout(r, 400));
          window.scrollTo(0, 0);
        });
        await page.waitForLoadState("networkidle");
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        if (overflow > 0) errors.push(`${name}: yatay taşma ${overflow}px`);
        await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: true });
        if (pg.name === "anasayfa" && view.startsWith("iphone")) {
          await page.click(".site-header__menu-btn");
          await page.waitForTimeout(400);
          await page.screenshot({ path: path.join(OUT, `${name}-menu.png`) });
        }
        await page.close();
        console.log(`✓ ${name}`);
      }
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
});
