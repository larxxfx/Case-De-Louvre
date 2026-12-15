#!/usr/bin/env node
// Giriş ekranı (/) ve mağaza yönlendirmesi: Koleksiyonu Keşfet → /magaza/, geri tuşu, derin bağlantılar, giriş menüsü,
// cihaza göre ayrı sahne kadrajı (yatay/dikey), telefon/tablet/masaüstünde öğeler ilk ekranda, üst üste binmiyor,
// taşma yok. Önce: node tools/build.mjs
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
(async () => {
  await new Promise((r) => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/`;
  const b = await chromium.launch();
  const errors = [];
  for (const [name, opts] of [["iphone-se", devices["iPhone SE"]], ["iphone-15", devices["iPhone 15"]], ["ipad-dikey", devices["iPad (gen 7)"]], ["ipad-yatay", devices["iPad (gen 7) landscape"]], ["masaustu", { viewport: { width: 1440, height: 900 } }], ["android-telefon", devices["Pixel 7"]], ["android-tablet", devices["Galaxy Tab S4"]], ["iphone-yatay", devices["iPhone 15 landscape"]], ["laptop", { viewport: { width: 1280, height: 800 } }], ["masaustu-1920", { viewport: { width: 1920, height: 1080 } }]]) {
    console.log(name);
    const p = await b.newPage(opts);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("response", (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
    await p.goto(base, { waitUntil: "networkidle" });
    const k = await p.evaluate(async () => {
      await document.fonts.ready;
      const g = (s) => document.querySelector(s).getBoundingClientRect();
      const h1 = document.querySelector(".giris__marka"), ad = document.createRange();
      ad.setStart(h1.firstChild, 0); ad.setEnd(h1.firstChild, h1.firstChild.textContent.trimEnd().length);
      const els = { ust: g(".giris__ust"), zambak: g(".giris__fleur"), marka: ad.getBoundingClientRect(), sehir: g(".giris__sehir"), slogan: g(".giris__slogan"), dugme: g(".giris__btn") };
      const names = Object.keys(els), cak = [];
      for (let i = 0; i < names.length - 1; i++) { const a = els[names[i]], b = els[names[i + 1]]; if (a.bottom > b.top + 1) cak.push(`${names[i]}/${names[i + 1]}`); }
      const img = document.querySelector(".giris__foto img"), ir = img.getBoundingClientRect();
      return {
        img: img.complete && img.naturalWidth > 0, kadraj: /giris-(yatay|dikey)-/.exec(img.currentSrc)?.[1], yatayEkran: innerWidth >= innerHeight,
        dolu: ir.left <= 0 && ir.top <= 0 && ir.right >= innerWidth && ir.bottom >= innerHeight && getComputedStyle(img).objectFit === "cover",
        ekranda: Object.values(els).every((r) => r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight),
        cak, dugme: [els.dugme.width, els.dugme.height], ad: h1.textContent.replace(/\s+/g, " ").trim(), overflow: document.documentElement.scrollWidth > innerWidth,
        ikonlar: [...document.querySelectorAll(".giris__ikon")].map((e) => e.getBoundingClientRect()).every((r) => r.width >= 44 && r.height >= 44),
      };
    });
    ok(k.img, "sahne görseli yüklendi");
    ok(k.kadraj === (k.yatayEkran ? "yatay" : "dikey"), `ekrana uygun kadraj (${k.kadraj})`);
    ok(k.dolu, "sahne ekranı oranı bozulmadan dolduruyor (cover, boşluk yok)");
    ok(k.ad === "CASE DE LUEVRA İSTANBUL", `marka adı: ${k.ad}`);
    ok(k.ekranda, "menü, marka, slogan ve düğme ilk ekranda tamamen görünür");
    ok(!k.cak.length, `öğeler üst üste binmiyor${k.cak.length ? ": " + k.cak.join(", ") : ""}`);
    ok(!k.overflow, "yatay taşma yok");
    ok(k.dugme[0] >= 44 && k.dugme[1] >= 44 && k.ikonlar, `düğme ve simgeler dokunmaya uygun (${Math.round(k.dugme[0])}×${Math.round(k.dugme[1])})`);
    if (name === "ipad-dikey") {
      await p.click(".giris__menu-btn");
      ok(await p.locator(".giris__menu a").first().isVisible(), "menü açılıyor");
      ok(await p.evaluate(() => document.activeElement.closest(".giris__menu") !== null), "odak menüye geçiyor");
      await p.keyboard.press("Escape"); await p.waitForTimeout(400);
      ok(!(await p.locator(".giris__menu a").first().isVisible()) && await p.evaluate(() => document.activeElement.matches(".giris__menu-btn")), "Escape menüyü kapatır, odak düğmeye döner");
    }
    if (name === "iphone-15") {
      await p.click(".giris__btn");
      await p.waitForURL(/\/magaza\/$/);
      ok(await p.locator("#home-products-title").count() === 1, "Koleksiyonu Keşfet → /magaza/ (ürünler bölümü var)");
      await p.goBack(); await p.waitForURL(base);
      ok(await p.locator(".giris__btn").count() === 1, "geri tuşu giriş ekranına döner");
    }
    await p.close();
  }
  console.log("baglantilar");
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(base + "urunler/cognac-brown-leather-pouch/");
  ok(await p.locator(".pdp, main h1").count() > 0, "ürün derin bağlantısı doğrudan açılıyor (girişe dönmüyor)");
  const hrefs = await p.$$eval(".site-nav a, .brand", (a) => a.map((x) => new URL(x.getAttribute("href"), location.href).pathname));
  ok(hrefs.every((h) => h === "/magaza/" || h === "/urunler/"), `menü ve logo mağazaya gidiyor (${[...new Set(hrefs)].join(", ")})`);
  await p.goto(base + "magaza/");
  const links = await p.$$eval("main a[href]", (a) => a.map((x) => x.href).filter((h) => h.startsWith(location.origin)));
  const bad = [];
  for (const u of [...new Set(links)].map((h) => h.split("#")[0])) { const r = await p.request.get(u); if (r.status() >= 400) bad.push(u); }
  ok(bad.length === 0, `mağaza ana sayfasındaki iç bağlantılar çalışıyor ${bad.join(" ")}`);
  ok(errors.length === 0, `sayfa hatası ve 4xx/5xx yok ${errors.slice(0, 3).join(" | ")}`);
  await b.close(); server.close();
  console.log(fails ? `${fails} test başarısız.` : "Tüm testler geçti.");
  process.exit(fails ? 1 : 0);
})();
