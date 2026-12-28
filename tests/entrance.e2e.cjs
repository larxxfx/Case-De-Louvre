#!/usr/bin/env node
// Giriş ekranı (/, iki giriş görseli, yağan kar) ve mağaza yönlendirmesi: MAĞAZAYA GİR → /magaza/, geri tuşu, derin bağlantılar;
// telefon/tablet/masaüstünde görsel ekranı tam kapak dolduruyor, tente ve kapının önü kesilmiyor. 28 Aralık 2026: logo, slogan ve
// düğme HTML'de (görselde değil): logo (logoTam) kapının önünde, slogan ve gerçek düğme altında, hepsi ekranda ve sırayla;
// düğme basınca anında tepki veriyor; ışık katmanları ve Blender tozu geliyor. Önce: node tools/build.mjs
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
      const img = document.querySelector(".cephe__foto img"), ir = img.getBoundingClientRect(), btn = document.querySelector(".cephe__btn"), br = btn.getBoundingClientRect();
      const lr = document.querySelector(".cephe__logo img").getBoundingClientRect(), sr = document.querySelector(".cephe__slogan").getBoundingClientRect();
      const ust = document.elementFromPoint(br.left + br.width / 2, br.top + br.height / 2);
      const yatay = img.naturalWidth > img.naturalHeight, G = yatay ? [1505, 1045] : [1024, 1536];
      const sx = ir.width / G[0], sy = ir.height / G[1];
      // tentedeki marka adı ve çizgi-zambak-çizgi satırı (dikey x 235–790, y 235–440 · yatay x 468–1037, y 185–270) ekranda;
      // 2:1'den geniş ekranda (yatay telefon, 21:9) hepsi sığmaz: o zaman kapının önü (logo, slogan, düğme) korunur
      const cokGenis = innerWidth / innerHeight > 1.98;
      const g = yatay ? [468, 185, 1037, 270] : [235, 235, 790, 440];
      const icinde = (r) => r.top >= -1 && r.bottom <= innerHeight + 1 && r.left >= -1 && r.right <= innerWidth + 1;
      const kar = [...document.querySelectorAll(".cephe__kar")].map((e) => getComputedStyle(e));
      const bc = getComputedStyle(btn);
      return {
        img: img.complete && img.naturalWidth > 0, metin: (document.body.innerText + " " + [...document.images].map((i) => i.alt).join(" ")).replace(/\s+/g, " "), // logo artık görsel: adı alt metninde,
        yatay, oran: Math.abs(ir.width / ir.height - G[0] / G[1]) < 0.01, // esneme yok
        dolu: (ir.top <= 0.5 && ir.bottom >= innerHeight - 0.5) || (ir.left <= 0.5 && ir.right >= innerWidth - 0.5), // en az bir yönde tam
        tam: ir.left <= 0.5 && ir.top <= 0.5 && ir.right >= innerWidth - 0.5 && ir.bottom >= innerHeight - 0.5, // tam kapak: kenarda boşluk yok
        tente: cokGenis || (ir.left + g[0] * sx >= -1 && ir.left + g[2] * sx <= innerWidth + 1 && ir.top + g[1] * sy >= -1 && ir.top + g[3] * sy <= innerHeight + 1),
        on: icinde(lr) && icinde(sr) && icinde(br), sira: lr.bottom <= sr.top + 2 && sr.bottom <= br.top + 2,
        ortada: [lr, sr, br].every((r) => Math.abs(r.left + r.width / 2 - (ir.left + ir.width / 2)) < 2), // kapının ortasında
        logo: [lr.width, lr.height], tiklanir: ust === btn || btn.contains(ust),
        gercek: bc.borderTopStyle === "solid" && parseFloat(bc.borderTopWidth) >= 1 && btn.textContent.includes("MAĞAZAYA GİR") && bc.color !== bc.backgroundColor,
        dugme: [br.width, br.height], overflow: document.documentElement.scrollWidth > innerWidth, menu: !!document.querySelector("nav, header, .site-header"),
        kar: kar.length === 3 && kar.every((c) => c.animationName === "kar-dus" && c.pointerEvents === "none"),
      };
    });
    ok(k.img, `giriş görseli yüklendi (${k.yatay ? "yatay" : "dikey"})`);
    ok(k.yatay === (await p.evaluate(() => innerWidth / innerHeight >= 0.8)), "ekran yönüne uygun görsel seçildi");
    ok(k.oran && k.dolu, "görsel esnemeden ekranı dolduruyor");
    ok(k.tam, "görsel ekranı kenardan kenara dolduruyor: kenarda boşluk yok");
    ok(k.tente, "tentedeki marka adı ve çizgi-zambak-çizgi ekranda");
    ok(k.on && k.sira && k.ortada, "logo, slogan ve düğme kapının önünde, ortada, sırayla ve bütünüyle ekranda");
    ok(k.logo[0] >= 150, `logo okunacak boyutta (${Math.round(k.logo[0])}×${Math.round(k.logo[1])})`);
    ok(["CASE DE LUEVRA", "Lüks Aksesuarların Yeni Adresi", "MAĞAZAYA GİR"].every((t) => k.metin.includes(t)), "metinler HTML'de var");
    ok(k.gercek && k.tiklanir, "MAĞAZAYA GİR gerçek bir düğme: çerçeveli, yazılı, ekranda ve tıklanabilir");
    ok(k.dugme[0] >= 44 && k.dugme[1] >= 44, `düğme dokunmaya uygun (${Math.round(k.dugme[0])}×${Math.round(k.dugme[1])})`);
    ok(!k.overflow, "yatay taşma yok");
    ok(!k.menu, "menü, arama, sepet gibi ek kontrol yok");
    ok(k.kar, "yağan kar üç katmanda canlanıyor ve tıklamayı engellemiyor");
    const isik = await p.evaluate(() => [...document.querySelectorAll(".cephe__isik")].map((e) => { const c = getComputedStyle(e); return c.backgroundImage !== "none" && c.animationName.startsWith("isik-") && c.pointerEvents === "none"; }));
    ok(isik.length === 4 && isik.every(Boolean), "sahnenin ışık katmanları (kapı, iki fener, ıslak taş) geldi ve canlanıyor");
    if (name === "masaustu" || name === "iphone-15") {
      // Blender karı: video oynar, fotoğrafın üstüne screen ile biner, tıklamayı engellemez; CSS karı yedek olarak gizlenir
      await p.waitForFunction(() => document.querySelector(".cephe.kar-video"), null, { timeout: 8000 }).catch(() => {});
      const kv = await p.evaluate(() => {
        const v = document.querySelector(".cephe__kar-video"), c = v && getComputedStyle(v);
        return v && { oynuyor: !v.paused && v.readyState >= 2, karisim: c.mixBlendMode === "screen" ? "screen" : getComputedStyle(v.parentNode).mixBlendMode, olay: c.pointerEvents, gizli: v.getAttribute("aria-hidden"),
          boy: /giris-kar-(\d+)/.exec(v.currentSrc || "")?.[1], sinif: document.querySelector(".cephe").classList.contains("kar-video"),
          yedek: getComputedStyle(document.querySelector(".cephe__kar")).visibility };
      });
      ok(kv && kv.oynuyor && kv.sinif, `kar videosu oynuyor (${kv && kv.boy})`);
      ok(kv && kv.karisim === "screen" && kv.olay === "none" && kv.gizli === "true", "kar videosu screen ile biniyor, tıklamayı engellemiyor, ekran okuyucudan gizli");
      ok(kv && kv.boy === (name === "masaustu" ? "1600" : "900"), "ekran yönüne uygun kar videosu seçildi");
      await p.waitForTimeout(1400);
      ok(await p.evaluate(() => getComputedStyle(document.querySelector(".cephe__kar")).visibility === "hidden"), "video gelince CSS karı gizlendi");
      await p.waitForFunction(() => document.querySelector(".cephe__toz.oynuyor"), null, { timeout: 8000 }).catch(() => {});
      const tz = await p.evaluate(() => { const v = document.querySelector(".cephe__toz video"), c = v && getComputedStyle(v);
        return v && { oynuyor: !v.paused && v.readyState >= 2, karisim: c.mixBlendMode === "screen" ? "screen" : getComputedStyle(v.parentNode).mixBlendMode, olay: getComputedStyle(v.parentNode).pointerEvents,
          arkada: +getComputedStyle(v.parentNode).zIndex < +getComputedStyle(document.querySelector(".cephe__metin")).zIndex }; });
      ok(tz && tz.oynuyor && tz.karisim === "screen" && tz.olay === "none" && tz.arkada, "Blender tozu oynuyor, screen ile biniyor, logonun arkasında, tıklamayı engellemiyor");
      // Basınca anında tepki (pointer-down, bırakmadan): geçiş yok, düğme küçülür
      const br = await p.locator(".cephe__btn").boundingBox();
      await p.mouse.move(br.x + br.width / 2, br.y + br.height / 2); await p.mouse.down();
      const bas = await p.evaluate(() => { const c = getComputedStyle(document.querySelector(".cephe__btn")); return { t: c.transform, d: c.transitionDuration }; });
      await p.mouse.move(2, 2); await p.mouse.up(); // düğmenin dışında bırak: tıklama sayılmasın, sayfa yerinde kalsın
      ok(bas.t !== "none" && /^0s/.test(bas.d), `düğme basınca anında tepki veriyor (${bas.t})`);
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
    const istek = []; p.on("request", (r) => /giris-(kar|toz|isik)-/.test(r.url()) && istek.push(r.url()));
    await p.goto(base, { waitUntil: "networkidle" }); await p.waitForTimeout(500);
    ok(istek.length === 0 && await p.locator(".cephe__kar-video, .cephe__toz video").count() === 0, "hareket azaltılınca kar, toz videosu ve ışık katmanları hiç indirilmiyor");
    const dur = await p.evaluate(() => ({ btn: getComputedStyle(document.querySelector(".cephe__btn")).display !== "none", logo: document.querySelector(".cephe__logo img").getBoundingClientRect().width > 150 }));
    ok(dur.btn && dur.logo, "hareket azaltılınca sahne durağan: logo ve düğme yerinde");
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
