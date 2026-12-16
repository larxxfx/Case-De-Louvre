#!/usr/bin/env node
// Giriş ekranı (/, mağaza cephesi) ve mağaza yönlendirmesi: MAĞAZAYA GİR → /magaza/, geri tuşu, derin bağlantılar;
// telefon/tablet/masaüstünde görsel tam yükseklikte, kapı ve yazılar kesilmiyor, düğme görseldeki yerinde ve tıklanabilir. Önce: node tools/build.mjs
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
      const img = document.querySelector(".cephe__foto img"), ir = img.getBoundingClientRect(), br = document.querySelector(".cephe__btn").getBoundingClientRect();
      const ust = document.elementFromPoint(br.left + br.width / 2, br.top + br.height / 2);
      // görseldeki düğme (1086x1448 içinde x 350–735, y 982–1049) bağlantının içinde mi
      const sx = ir.width / 1086, sy = ir.height / 1448, gx = ir.left + 542 * sx, gy = ir.top + 1015 * sy;
      return {
        img: img.complete && img.naturalWidth > 0, metin: document.body.innerText.replace(/\s+/g, " "),
        dikeyDolu: ir.top <= 0.5 && ir.bottom >= innerHeight - 0.5, ortada: Math.abs(ir.left + ir.width / 2 - innerWidth / 2) < 2,
        kapi: ir.left + 300 * sx >= -1 && ir.left + 790 * sx <= innerWidth + 1, // tente yazısı ve kapı yatayda ekranda
        dugmeEkranda: br.top >= 0 && br.bottom <= innerHeight && br.left >= 0 && br.right <= innerWidth,
        dugmeUstunde: gx >= br.left && gx <= br.right && gy >= br.top && gy <= br.bottom, tiklanir: ust === document.querySelector(".cephe__btn"),
        dugme: [br.width, br.height], overflow: document.documentElement.scrollWidth > innerWidth, menu: !!document.querySelector("nav, header, .site-header"),
      };
    });
    ok(k.img, "cephe görseli yüklendi");
    ok(k.dikeyDolu && k.ortada, "görsel ekran yüksekliğinde ve ortada (boş/bozuk alan yok)");
    ok(k.kapi, "kapı, tente ve yazılar yatayda kesilmiyor");
    ok(["CASE DE LUEVRA", "PARIS", "Lüks Aksesuarların Yeni Adresi", "MAĞAZAYA GİR"].every((t) => k.metin.includes(t)), "metinler erişilebilir HTML'de var");
    ok(k.dugmeEkranda && k.dugmeUstunde && k.tiklanir, "MAĞAZAYA GİR bağlantısı görseldeki düğmenin üstünde, ekranda ve tıklanabilir");
    ok(k.dugme[1] >= 24, `düğme dokunmaya uygun (${Math.round(k.dugme[0])}×${Math.round(k.dugme[1])})`);
    ok(!k.overflow, "yatay taşma yok");
    ok(!k.menu, "menü, arama, sepet gibi ek kontrol yok");
    if (name === "iphone-15") {
      await p.click(".cephe__btn");
      await p.waitForURL(/\/magaza\/$/);
      ok(await p.locator("#home-products-title").count() === 1, "MAĞAZAYA GİR → /magaza/ (ürünler bölümü var)");
      await p.goBack(); await p.waitForURL(base);
      ok(await p.locator(".cephe__btn").count() === 1, "geri tuşu giriş ekranına döner");
    }
    await p.close();
  }
  console.log("baglantilar");
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(base + "urunler/iluma-one-kilif-c-52/");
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
