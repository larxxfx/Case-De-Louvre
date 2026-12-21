#!/usr/bin/env node
// Ana sayfa giriş testi (21 Aralık 2026): Koleksiyon Showroom'u. Yaşayan kadife zemin önünde mermer kaide, üstünde dönen
// gerçek ürün halkası; ürünler farklı, her biri kendi Shopier sayfasına gidiyor; ad yazmıyor; model seçici ürünleri değiştiriyor;
// logo/menü/metinlerle çakışma ve yatay taşma yok.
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
    // Shopier kataloğunda giriş "Koleksiyon Showroom'u" (21 Aralık 2026): kaide üstünde dönen gerçek ürün halkası ve model seçici.
    await p.waitForFunction(() => { const i = [...document.querySelectorAll(".sr__halka:not([hidden]) .sr__urun img")]; return i.length >= 3 && i.every((x) => x.complete && x.naturalWidth > 0); });
    await p.evaluate(() => document.fonts.ready);
    const olc = () => p.evaluate(() => {
      const r = (e) => e.getBoundingClientRect().toJSON();
      const urunler = [...document.querySelectorAll(".sr__halka:not([hidden]) .sr__urun")];
      return {
        href: urunler.map((k) => k.querySelector("a").getAttribute("href")),
        ad: urunler.map((k) => k.querySelector("a").getAttribute("title")),
        yazi: urunler.map((k) => k.innerText.trim()).join(""),
        tf: urunler.map((k) => k.style.transform),
        foto: urunler.filter((k) => +k.style.zIndex > 60).map((k) => r(k.querySelector("img"))),
        sahne: r(document.querySelector(".sr__dunya")),
        metin: [...document.querySelectorAll(".sr__metin > *")].map(r),
        modeller: r(document.querySelector(".sr__modeller")),
        brand: r(document.querySelector(".brand")),
        nav: [...document.querySelectorAll(".site-header a, .site-header button")].filter((e) => e.offsetParent && getComputedStyle(e).visibility === "visible").map(r),
        ow: document.documentElement.scrollWidth - innerWidth,
        vw: innerWidth,
      };
    });
    const g = await olc();
    ok(g.href.length >= 3 && new Set(g.href).size === g.href.length, `kaidede ${g.href.length} farklı ürün (${g.ad.join(" · ")})`);
    ok(g.href.every((h) => /^https:\/\/www\.shopier\.com\/casedeluevra\/\d+$/.test(h)), "ürünler kendi Shopier sayfasına gidiyor");
    ok(g.yazi === "", "ürünlerin altında ad yazmıyor");
    ok(g.foto.length >= 1 && g.foto.every((f) => f.left >= -12 && f.right <= g.vw + 12 && f.width > 60), "öndeki ürünler ekranın içinde ve görünür boyutta");
    ok(!g.metin.some((m) => ov(m, g.sahne)), "metinler ve düğme sahnenin üstüne binmiyor");
    ok(!ov(g.modeller, g.sahne), "model seçici sahneyle çakışmıyor");
    ok(!ov(g.brand, g.sahne) && !g.nav.some((n) => ov(n, g.sahne)), "logo ve menü sahneyle çakışmıyor");
    ok(g.ow <= 0, "yatay taşma yok");
    // Halka yalnızca ekrandayken döner (küçük telefonda sahne ilk ekranın altında kalabilir): önce sahneye kaydırılır
    await p.locator(".sr__dunya").scrollIntoViewIfNeeded();
    await p.waitForTimeout(250);
    const g1 = await olc();
    await p.waitForTimeout(700);
    const g2 = await olc();
    ok(g2.tf.join() !== g1.tf.join(), "ekrandayken halka kendiliğinden dönüyor");
    // Model değiştirme: başka modelin ürünleri gelir, düğme bağlantısı o modele gider
    const ilkHref = g.href.join();
    await p.click('[data-sr-model="iluma-i-one"]');
    await p.waitForTimeout(500);
    const g3 = await olc();
    ok(g3.href.join() !== ilkHref && g3.href.length >= 3, "model seçince kaidedeki ürünler değişiyor");
    ok(/#iluma-i-one$/.test(await p.getAttribute("[data-sr-cta]", "href")), "Showroom’a Gir seçilen modele gidiyor");
    ok(errs.length === 0, `sayfa hatası yok ${errs.join(" | ")}`);
    await c.close();
  }
  await b.close();
  srv.close();
  console.log(fail ? `${fail} kontrol başarısız.` : "Tüm testler geçti.");
  process.exit(fail ? 1 : 0);
})();
