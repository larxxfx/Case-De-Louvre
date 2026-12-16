#!/usr/bin/env node
// Model vitrini (3D dönen ürün kartları) testi, /urunler/ sayfasında.
// Denetlenenler: her model yalnızca kendi ürünlerini gösteriyor, ürün sayıları katalogla aynı,
// kart doğru ürün sayfasına gidiyor ve o sayfa ürünün kendi Shopier bağlantısını veriyor;
// yavaş / hızlı sürükleme, yön değiştirme, klavye, yan karta dokunma, reduced-motion,
// dikey kaydırmanın engellenmemesi, yalnızca yakın kart görsellerinin yüklenmesi, uzun görev yok.
// Gerçek site derlemesi (dist/) kullanılır. Chromium emülasyonudur; gerçek Safari testi değildir.
// Kullanım: node tools/build.mjs && node tests/carousel.e2e.cjs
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
const status = (p) => p.textContent("[data-c3d-panel]:not([hidden]) [data-c3d-status]");
const idx = async (p) => +(await status(p)).split(" / ")[0];
const settle = (p) => p.waitForTimeout(900);

async function drag(p, box, from, to, steps, dy = 0) {
  const y = box.y + box.height * 0.4;
  await p.mouse.move(box.x + box.width * from, y);
  await p.mouse.down();
  for (let i = 1; i <= steps; i++) {
    await p.mouse.move(box.x + box.width * (from + ((to - from) * i) / steps), y + (dy * i) / steps);
    await p.evaluate(() => new Promise(requestAnimationFrame));
  }
  await p.mouse.up();
}

(async () => {
  // Vitrin ürünü olan her model için bir kart gösterir; tek ürünlü modeller ayrı durmaz (16 Aralık 2026 kararı)
  const { products, collections: allCollections } = await import(path.join(__dirname, "..", "src", "data", "catalog.mjs"));
  const collections = allCollections.filter((c) => products.some((x) => x.collection === c.id));
  const url = `http://localhost:${srv.address().port}/urunler/`;
  const b = await chromium.launch();

  for (const [name, opts] of [["masaustu", { viewport: { width: 1440, height: 900 } }], ["ipad", devices["iPad Pro 11"]], ["iphone-15", devices["iPhone 15"]]]) {
    console.log(name);
    const c = await b.newContext(opts);
    const p = await c.newPage();
    const errs = []; p.on("pageerror", (e) => errs.push(e.message));
    await p.goto(url);
    await p.locator(".c3d").scrollIntoViewIfNeeded();
    await p.waitForTimeout(600);

    if (name === "masaustu") {
      // Model ayrımı: her sekmede yalnızca o koleksiyonun ürünleri, sayı seçkiyle aynı; ürünü olmayan model sekmesi yok
      const tabIds = await p.$$eval("[data-c3d-tab]", (ts) => ts.map((t) => t.dataset.c3dTab).sort());
      ok(tabIds.length === collections.length && JSON.stringify(tabIds) === JSON.stringify(collections.map((c) => c.id).sort()), `${collections.length} model kartı, ürünü olan bütün modeller (${tabIds.join(", ")})`);
      const tekli = collections.filter((c) => products.filter((x) => x.collection === c.id).length < 2).map((c) => c.id);
      ok(!tekli.length, `tek ürünlü ayrı model kartı yok (${tekli.join(", ") || "yok"})`);
      for (const col of collections) {
        await p.click(`[data-c3d-tab="${col.id}"]`);
        await p.waitForTimeout(300);
        const hrefs = await p.$$eval(`#c3d-${col.id} .c3d__link`, (as) => as.map((a) => a.getAttribute("href")));
        const want = products.filter((x) => x.collection === col.id).map((x) => `${x.slug}/`);
        ok(JSON.stringify(hrefs) === JSON.stringify(want), `${col.label}: ${hrefs.length} ürün, yalnızca kendi modeli (katalog: ${want.length})`);
      }
      // Her ürün sayfası kendi Shopier bağlantısını veriyor
      const bad = products.filter((x) => x.shopierUrl && !fs.readFileSync(path.join(DIST, "urunler", x.slug, "index.html"), "utf8").includes(`href="${x.shopierUrl}"`));
      ok(!bad.length, `vitrindeki her kartın ürün sayfası kendi Shopier bağlantısını içeriyor${bad.length ? ": " + bad.map((x) => x.slug).join(", ") : ""}`);
      await p.click('[data-c3d-tab="iluma-i-one"]');
      await p.waitForTimeout(300);
    }

    // Model şeridi: tek satır, seçili model ortada, komşuların bir kısmı görünür, sayılar katalogla aynı
    const strip = await p.evaluate(() => {
      const s = document.querySelector("[data-c3d-tabs]"), r = s.getBoundingClientRect(), ts = [...s.querySelectorAll("[data-c3d-tab]")];
      const sel = ts.find((t) => t.getAttribute("aria-selected") === "true").getBoundingClientRect();
      const tops = new Set(ts.map((t) => t.offsetTop));
      const part = ts.filter((t) => { const b = t.getBoundingClientRect(); return b.right > r.left && b.left < r.right && (b.left < r.left || b.right > r.right); }).length;
      return { rows: tops.size, off: Math.abs(sel.left + sel.width / 2 - (r.left + r.width / 2)), part, counts: ts.map((t) => [t.dataset.c3dTab, parseInt(t.querySelector(".c3d__count").textContent)]) };
    });
    ok(strip.rows === 1, "modeller tek satırda (alt alta dizilmiyor)");
    ok(strip.off < 4, `seçili model kartı şeridin ortasında (fark ${strip.off.toFixed(1)} px)`);
    ok(strip.part >= 1, "kenardaki model kartları kısmen görünüyor (kaydırılabilir olduğu belli)");
    ok(strip.counts.every(([id, n]) => n === products.filter((x) => x.collection === id).length), "model kartlarındaki ürün sayıları katalogla aynı");
    if (name === "masaustu") {
      await p.click("[data-c3d-mnext]"); await p.waitForTimeout(700);
      const sel = await p.$eval("[data-c3d-tab][aria-selected=true]", (t) => t.dataset.c3dTab);
      const sira = await p.$$eval("[data-c3d-tab]", (ts) => ts.map((t) => t.dataset.c3dTab));
      ok(sel === sira[1], `sonraki model oku bir sonraki modeli seçiyor (${sel})`);
      await p.click("[data-c3d-mprev]"); await p.waitForTimeout(700);
    } else {
      // dokunmatik: şeridi kaydırınca ortaya gelen model seçilir
      await p.$eval("[data-c3d-tabs]", (s) => { const t = s.querySelector('[data-c3d-tab="iluma"]'); s.scrollTo({ left: t.offsetLeft - (s.clientWidth - t.offsetWidth) / 2, behavior: "instant" }); });
      await p.waitForTimeout(1100);
      const sel = await p.$eval("[data-c3d-tab][aria-selected=true]", (t) => t.dataset.c3dTab);
      ok(sel === "iluma", `şerit kaydırılınca ortadaki model seçiliyor (${sel})`);
      ok((await p.$$eval("#c3d-iluma .c3d__link", (a) => a.length)) === products.filter((x) => x.collection === "iluma").length, "seçilen modelin yalnızca kendi ürünleri gösteriliyor");
      await p.click('[data-c3d-tab="iluma-i-one"]'); await p.waitForTimeout(900);
    }
    const first = products.filter((x) => x.collection === "iluma-i-one").map((x) => x.slug);
    const N1 = first.length;
    const warm = await p.$$eval("[data-c3d-panel]:not([hidden]) .c3d__card img[src]", (a) => a.length);
    ok(warm >= 3 && warm <= 7, `açılışta yalnızca öndeki ve yakın kartların görseli yüklendi (${warm}/${N1} kart)`);
    ok((await status(p)).startsWith(`1 / ${N1}`), `ILUMA i ONE açık, ${N1} ürün, ilk kart önde`);

    const stage = p.locator("[data-c3d-panel]:not([hidden]) [data-c3d]");
    // tek ürünlü model seçilince katalog ızgarası kısalır ve sayfa yukarı kayar: sürüklemeden önce vitrin görünür olsun
    await stage.scrollIntoViewIfNeeded(); await p.waitForTimeout(200);
    const box = await stage.boundingBox();
    const ow = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    ok(ow <= 0, "yatay taşma yok");

    // Uzun görev ve kare boşluğu gözlemi
    await p.evaluate(() => {
      window.__long = 0; window.__gaps = 0; window.__run = true;
      try { new PerformanceObserver((l) => (window.__long += l.getEntries().length)).observe({ type: "longtask" }); } catch {}
      let last = performance.now();
      (function t(n) { if (n - last > 50) window.__gaps++; last = n; if (window.__run) requestAnimationFrame(t); })(last);
    });
    const cw = (await p.locator("[data-c3d-panel]:not([hidden]) .c3d__card.is-active").boundingBox()).width / box.width;
    await drag(p, box, 0.5 + cw * 0.3, 0.5 - cw * 0.4, 40); await p.waitForTimeout(120); await settle(p); // yavaş: bir kart ileri
    const a = await idx(p);
    ok(a === 2, `yavaş sürükleme bir sonraki ürüne geçiyor (${a})`);
    await drag(p, box, 0.75, 0.25, 5); await settle(p);           // hızlı: momentum
    const bIdx = await idx(p);
    ok(bIdx > a, `hızlı sürükleme ileri gidiyor (${a} → ${bIdx})`);
    await drag(p, box, 0.3, 0.6, 20); await settle(p);            // yön değiştirme
    const cIdx = await idx(p);
    ok(cIdx < bIdx, `ters yöne sürükleme geri getiriyor (${bIdx} → ${cIdx})`);
    const perf = await p.evaluate(() => { window.__run = false; return { long: window.__long, gaps: window.__gaps }; });
    console.log(`    sürüklerken uzun görev ${perf.long} · >50 ms kare boşluğu ${perf.gaps}`);
    ok(perf.long === 0, "sürüklerken uzun görev yok");

    // Dikey hareket sayfayı kaydırmalı, vitrini döndürmemeli
    ok((await stage.evaluate((e) => getComputedStyle(e).touchAction)) === "pan-y", "dokunmatikte dikey kaydırma sayfaya bırakılıyor (touch-action: pan-y)");
    const before = await idx(p);
    await drag(p, box, 0.5, 0.52, 10, 160); await settle(p);
    ok((await idx(p)) === before, "dikey sürükleme kartı değiştirmiyor");

    // Klavye
    await stage.focus();
    await p.keyboard.press("ArrowRight"); await settle(p);
    ok((await idx(p)) === before + 1, "→ tuşu sonraki ürün");
    await p.keyboard.press("ArrowLeft"); await settle(p);
    ok((await idx(p)) === before, "← tuşu önceki ürün");

    // Ekran kenarından taşan yan kartların adı yarım görünmemeli: dar ekranda yalnızca öndeki kartın adı görünür
    await p.waitForTimeout(400);
    const names = await p.evaluate(() => {
      const W = innerWidth, out = [];
      for (const c of document.querySelectorAll("[data-c3d-panel]:not([hidden]) .c3d__card")) {
        const n = c.querySelector(".c3d__name"); if (!n || getComputedStyle(c).visibility === "hidden") continue;
        const r = n.getBoundingClientRect(); if (!r.width) continue;
        const visible = +getComputedStyle(n).opacity > 0.05, cut = r.left < 0 || r.right > W;
        if (visible && cut) out.push(n.textContent.trim());
      }
      return out;
    });
    ok(!names.length, `ekran kenarında yarım ürün adı yok${names.length ? ": " + names.join(", ") : ""}`);

    // Yan karta dokununca öne gelir, sayfa değişmez
    const k = (await idx(p)) - 1;
    const side = p.locator("[data-c3d-panel]:not([hidden]) .c3d__card").nth((k + 1) % N1);
    const sb = await side.boundingBox();
    await p.mouse.click(Math.min(sb.x + sb.width * 0.8, box.x + box.width - 4), sb.y + sb.height * 0.5);
    await settle(p);
    // sekme seçimi adrese #cihaz yazar (cihaz-önce akışı); sayfa değişmemeli
    ok(p.url().split("#")[0] === url && (await idx(p)) === k + 2, "yan karta dokununca o ürün öne geliyor (sayfa değişmiyor)");

    // Öndeki karta dokununca doğru ürün sayfası
    const want = first[(await idx(p)) - 1];
    const front = p.locator("[data-c3d-panel]:not([hidden]) .c3d__card.is-active");
    const fb = await front.boundingBox();
    await Promise.all([p.waitForURL(/\/urunler\/[^/]+\/$/), p.mouse.click(fb.x + fb.width / 2, fb.y + fb.height * 0.4)]);
    ok(p.url().endsWith(`/urunler/${want}/`), `öndeki karta dokununca doğru ürün sayfası açılıyor (${want})`);
    ok(!errs.length, "sayfa hatası yok" + (errs.length ? `: ${errs.join("; ")}` : ""));
    await c.close();
  }

  // Azaltılmış hareket: geçiş animasyonsuz, hemen
  console.log("azaltilmis-hareket");
  {
    const c = await b.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
    const p = await c.newPage();
    await p.goto(url);
    await p.click("[data-c3d-next]");
    await p.waitForTimeout(50);
    const tf = await p.$eval("#c3d-iluma-i-one .c3d__card:nth-child(2)", (e) => e.style.transform);
    ok(/translate3d\(0(\.0)?px, ?0(px)?, ?-?0(\.0)?px\)/.test(tf) || /translate3d\(0\.0px,0,-0\.0px\)/.test(tf) || tf.includes("translate3d(0.0px"), `düğmeyle geçiş anında (${tf.slice(0, 40)}…)`);
    await c.close();
  }

  await b.close();
  srv.close();
  console.log(fail ? `${fail} kontrol başarısız.` : "Tüm testler geçti.");
  process.exit(fail ? 1 : 0);
})();
