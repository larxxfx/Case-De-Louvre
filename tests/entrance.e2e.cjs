#!/usr/bin/env node
// Giriş ekranı (/, iki giriş görseli, yağan kar) ve mağaza yönlendirmesi: MAĞAZAYA GİR → /magaza/, geri tuşu, derin bağlantılar;
// telefon/tablet/masaüstünde görsel ekranı tam kapak dolduruyor, kapı ve yazılar kesilmiyor, düğme görseldeki yerinde ve tıklanabilir. Önce: node tools/build.mjs
const http = require("node:http"), fs = require("node:fs"), path = require("node:path");
const { chromium, devices } = require("playwright");
const DIST = path.join(__dirname, "..", "dist");
const T = { ".mp4": "video/mp4", ".webm": "video/webm", ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".webp": "image/webp", ".avif": "image/avif", ".woff2": "font/woff2", ".png": "image/png" };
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
  for (const [name, opts] of [["iphone-se", devices["iPhone SE"]], ["iphone-15", devices["iPhone 15"]], ["ipad-dikey", devices["iPad (gen 7)"]], ["ipad-yatay", devices["iPad (gen 7) landscape"]], ["genis", { viewport: { width: 1920, height: 1080 } }], ["masaustu", { viewport: { width: 1440, height: 900 } }], ["android-telefon", devices["Pixel 7"]], ["android-tablet", devices["Galaxy Tab S4"]], ["iphone-yatay", devices["iPhone 15 landscape"]], ["laptop", { viewport: { width: 1280, height: 800 } }], ["masaustu-1920", { viewport: { width: 1920, height: 1080 } }], ["telefon-360", { viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true }], ["ipad-air-dikey", { viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true }], ["ipad-pro-yatay", { viewport: { width: 1366, height: 1024 }, isMobile: true, hasTouch: true }], ["genis-2560", { viewport: { width: 2560, height: 1080 } }], ["kare-900", { viewport: { width: 900, height: 900 } }]]) {
    console.log(name);
    const p = await b.newPage(opts);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("response", (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
    await p.goto(base, { waitUntil: "networkidle" });
    await p.waitForTimeout(1800); // açılış belirmesi bitsin
    const k = await p.evaluate(async () => {
      const img = document.querySelector(".cephe__foto img"), ir = img.getBoundingClientRect(), br = document.querySelector(".cephe__btn").getBoundingClientRect();
      const ust = document.elementFromPoint(br.left + br.width / 2, br.top + br.height / 2);
      // görseldeki düğmenin ortası (dikey 1024x1536: 510,1432 · yatay 1505x1045: 751,892) bağlantının içinde mi
      const yatay = img.naturalWidth > img.naturalHeight, G = yatay ? [1505, 1045] : [1024, 1536];
      const sx = ir.width / G[0], sy = ir.height / G[1], gx = ir.left + (yatay ? 751 : 510) * sx, gy = ir.top + (yatay ? 892 : 1432) * sy;
      // güvenli alan: tentedeki marka adı, alttaki marka adı, slogan ve düğme (dikey x 235–790, y 235–1478 · yatay x 468–1037, y 185–935).
      // 2:1'den geniş ekranda (yatay telefon, 21:9) hepsi sığmaz: alttaki marka adı, slogan ve düğme (yatay y 660–935) korunur.
      const cokGenis = innerWidth / innerHeight > 1.98;
      const g = yatay ? [468, cokGenis ? 660 : 185, 1037, 935] : [235, 235, 790, 1478];
      const kar = [...document.querySelectorAll(".cephe__kar")].map((e) => getComputedStyle(e));
      return {
        img: img.complete && img.naturalWidth > 0, metin: document.body.innerText.replace(/\s+/g, " "),
        yatay, oran: Math.abs(ir.width / ir.height - G[0] / G[1]) < 0.01, // esneme yok
        dolu: (ir.top <= 0.5 && ir.bottom >= innerHeight - 0.5) || (ir.left <= 0.5 && ir.right >= innerWidth - 0.5), // en az bir yönde tam
        tam: ir.left <= 0.5 && ir.top <= 0.5 && ir.right >= innerWidth - 0.5 && ir.bottom >= innerHeight - 0.5, // tam kapak: kenarda boşluk yok
        kapi: ir.left + g[0] * sx >= -1 && ir.left + g[2] * sx <= innerWidth + 1 && ir.top + g[1] * sy >= -1 && ir.top + g[3] * sy <= innerHeight + 1,
        dugmeEkranda: br.top >= 0 && br.bottom <= innerHeight && br.left >= 0 && br.right <= innerWidth,
        dugmeUstunde: gx >= br.left && gx <= br.right && gy >= br.top && gy <= br.bottom, tiklanir: ust === document.querySelector(".cephe__btn"),
        dugme: [br.width, br.height], overflow: document.documentElement.scrollWidth > innerWidth, menu: !!document.querySelector("nav, header, .site-header"),
        kar: kar.length === 3 && kar.every((c) => c.animationName === "kar-dus" && c.pointerEvents === "none"),
      };
    });
    ok(k.img, `giriş görseli yüklendi (${k.yatay ? "yatay" : "dikey"})`);
    ok(k.yatay === (await p.evaluate(() => innerWidth / innerHeight >= 0.8)), "ekran yönüne uygun görsel seçildi");
    ok(k.oran && k.dolu, "görsel esnemeden ekranı dolduruyor");
    ok(k.tam, "görsel ekranı kenardan kenara dolduruyor: kenarda boşluk yok");
    ok(k.kapi, "marka adı, slogan ve düğme bütünüyle ekranda");
    ok(["CASE DE LUEVRA", "Lüks Aksesuarların Yeni Adresi", "MAĞAZAYA GİR"].every((t) => k.metin.includes(t)), "metinler erişilebilir HTML'de var");
    ok(k.dugmeEkranda && k.dugmeUstunde && k.tiklanir, "MAĞAZAYA GİR bağlantısı görseldeki düğmenin üstünde, ekranda ve tıklanabilir");
    ok(k.dugme[1] >= 24, `düğme dokunmaya uygun (${Math.round(k.dugme[0])}×${Math.round(k.dugme[1])})`);
    ok(!k.overflow, "yatay taşma yok");
    ok(!k.menu, "menü, arama, sepet gibi ek kontrol yok");
    ok(k.kar, "yağan kar üç katmanda canlanıyor ve tıklamayı engellemiyor");
    if (name === "masaustu" || name === "iphone-15") {
      // Blender karı: video oynar, fotoğrafın üstüne screen ile biner, tıklamayı engellemez; CSS karı yedek olarak gizlenir
      await p.waitForFunction(() => document.querySelector(".cephe.kar-video"), null, { timeout: 8000 }).catch(() => {});
      const kv = await p.evaluate(() => {
        const v = document.querySelector(".cephe__kar-video"), c = v && getComputedStyle(v);
        return v && { oynuyor: !v.paused && v.readyState >= 2, karisim: c.mixBlendMode, olay: c.pointerEvents, gizli: v.getAttribute("aria-hidden"),
          boy: /giris-kar-(\d+)/.exec(v.currentSrc || "")?.[1], sinif: document.querySelector(".cephe").classList.contains("kar-video"),
          yedek: getComputedStyle(document.querySelector(".cephe__kar")).visibility };
      });
      ok(kv && kv.oynuyor && kv.sinif, `kar videosu oynuyor (${kv && kv.boy})`);
      ok(kv && kv.karisim === "screen" && kv.olay === "none" && kv.gizli === "true", "kar videosu screen ile biniyor, tıklamayı engellemiyor, ekran okuyucudan gizli");
      ok(kv && kv.boy === (name === "masaustu" ? "1600" : "900"), "ekran yönüne uygun kar videosu seçildi");
      await p.waitForTimeout(1400);
      ok(await p.evaluate(() => getComputedStyle(document.querySelector(".cephe__kar")).visibility === "hidden"), "video gelince CSS karı gizlendi");
    }
    if (name === "iphone-15") {
      await p.click(".cephe__btn");
      await p.waitForURL(/\/magaza\/$/);
      ok(await p.locator("#home-products-title").count() === 1, "MAĞAZAYA GİR → /magaza/ (ürünler bölümü var)");
      await p.goBack(); await p.waitForURL(base);
      ok(await p.locator(".cephe__btn").count() === 1, "geri tuşu giriş ekranına döner");
    }
    await p.close();
  }
  console.log("hareketi-azalt");
  {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
    const istek = []; p.on("request", (r) => /giris-kar-/.test(r.url()) && istek.push(r.url()));
    await p.goto(base, { waitUntil: "networkidle" }); await p.waitForTimeout(500);
    ok(istek.length === 0 && await p.locator(".cephe__kar-video").count() === 0, "hareket azaltılınca kar videosu hiç indirilmiyor");
    await p.close();
  }
  {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    await p.route(/giris-kar-/, (r) => r.abort());
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(base, { waitUntil: "load" }); await p.waitForTimeout(1500);
    const d = await p.evaluate(() => ({ video: !!document.querySelector(".cephe__kar-video"), yedek: getComputedStyle(document.querySelector(".cephe__kar")).visibility, sinif: document.querySelector(".cephe").classList.contains("kar-video") }));
    ok(!d.video && !d.sinif && d.yedek === "visible", "video yüklenemezse sayfa bozulmuyor, CSS karı kalıyor");
    await p.close();
  }
  console.log("baglantilar");
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(base + "urunler/i-one-bej-ekose-desenli-kilif/");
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
