#!/usr/bin/env node
// Showroom prototipi (/showroom/): 7 gerçek ürün yan yana; ok, yatay sürükleme ve dokunma ile ürün değişir
// (dikey sürükleme ürünü değiştirmez); ortadaki ürüne dokununca diğerleri kenara çekilir, mermer kaide girer, ürün kaidenin
// üstüne oturur; detayda gerçek açılar arasında dönüş geçişi (düğme, sürükleme, ok tuşu), yakınlaştırma; Esc/geri ile dönüş.
// Ayrıca: ürünün tabanı kaidenin üst yüzeyinde; bilgi paneli ürünü kapatmıyor; konsol/ağ hatası ve taşma yok;
// azaltılmış harekette geçişler anında ve açı turu kapalı. Önce: node tools/build.mjs
const http = require("node:http"), fs = require("node:fs"), path = require("node:path");
const { chromium, devices } = require("playwright");
const DIST = path.join(__dirname, "..", "dist");
const SHOTS = process.env.SHOWROOM_SHOTS;
const T = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2", ".png": "image/png", ".json": "application/json" };
const server = http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split("?")[0]); if (u.endsWith("/")) u += "index.html";
  const f = path.join(DIST, u);
  if (!f.startsWith(DIST) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});
let fails = 0;
const ok = (c, m) => { console.log(`  ${c ? "✓" : "✗"} ${m}`); if (!c) fails++; };
(async () => {
  if (!fs.existsSync(path.join(DIST, "showroom", "index.html"))) { console.error("dist/showroom yok: node tools/build.mjs"); process.exit(1); }
  await new Promise((r) => server.listen(0, r));
  // Bir koleksiyon sayfası (dinamik showroom); ürün ve açı sayıları sayfanın kendi verisinden okunur
  const base = `http://localhost:${server.address().port}/showroom/iluma-one/`;
  const b = await chromium.launch();
  const st = (p) => p.evaluate(() => { const x = document.querySelector("[data-sx]")._sx; const it = x.items[x.center()]; return { cur: x.S.cur, target: x.S.target, d: x.S.d, dT: x.S.dT, zoomT: x.S.zoomT, view: it.view, main: it.p.main, center: x.center(), n: x.items.length }; });
  const settle = (p) => p.waitForFunction(() => { const S = document.querySelector("[data-sx]")._sx.S; return Math.abs(S.cur - S.target) < 0.01 && Math.abs(S.d - S.dT) < 0.001 && !S.turning; }, null, { timeout: 15000 }).catch(() => {});
  for (const [name, opts] of [["iphone-15", devices["iPhone 15"]], ["iphone-se", devices["iPhone SE"]], ["ipad-dikey", devices["iPad (gen 7)"]], ["ipad-yatay", devices["iPad (gen 7) landscape"]], ["masaustu", { viewport: { width: 1440, height: 900 } }]].filter(([n]) => !process.env.SHOWROOM_ONLY || process.env.SHOWROOM_ONLY.split(",").includes(n))) {
    console.log(name);
    const ctx = await b.newContext(opts); const p = await ctx.newPage(); const errs = [];
    p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
    p.on("response", (r) => r.status() >= 400 && errs.push(`${r.status()} ${r.url()}`));
    await p.goto(base, { waitUntil: "networkidle" }); await p.evaluate(() => document.fonts.ready); await settle(p);
    let s = await st(p);
    const start = await p.evaluate(() => +document.querySelector("[data-sx]").dataset.start);
    // incelenecek ürün: başlangıca en yakın, 3 gerçek açısı olan ürün; yoksa (yeni fotoğraflar tek açı) başlangıç ürünü
    const M3 = await p.evaluate((start) => { const P = document.querySelector("[data-sx]")._sx.items.map((x) => x.p.views.length); let best = -1; P.forEach((n, i) => { if (n === 3 && (best < 0 || Math.abs(i - start) < Math.abs(best - start))) best = i; }); return best; }, start);
    const COK = M3 >= 0, M = COK ? M3 : start;
    ok(s.n > 7 && s.center === start, `koleksiyonun ${s.n} ürünü, ortada başlangıç ürünü (${s.center}); ${COK ? `3 açılı ürün #${M}` : "çok açılı gerçek fotoğraf yok: tek açı davranışı sınanıyor"}`);
    ok(await p.evaluate(() => { const x = document.querySelector("[data-sx]")._sx, c = x.center(); return x.items.filter((it, i) => Math.abs(i - c) <= 3).every((it) => { const im = it.imgs[it.view]; return im && im.complete && im.naturalWidth > 0; }); }), "görünen ürün fotoğrafları yüklendi");
    ok(await p.evaluate(() => getComputedStyle(document.querySelector("[data-sx-plinth]")).opacity === "0"), "koleksiyonda kaide görünmüyor");
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "yatay taşma yok");
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/${name}-1-dizi.png` });
    await p.click("[data-sx-next]"); await settle(p); s = await st(p);
    ok(s.center === start + 1 && (await p.textContent("[data-sx-name]")) === (await p.evaluate((i) => document.querySelector("[data-sx]")._sx.items[i].p.name, start + 1)), "› sonraki ürünü ortaya getirdi, ad güncellendi");
    const box = await p.locator(".sx-stage").boundingBox(); const cx = box.x + box.width / 2, cy = box.y + box.height * 0.45;
    await p.mouse.move(cx - 40, cy); await p.mouse.down(); await p.mouse.move(cx + 200, cy, { steps: 10 }); await p.mouse.up(); await settle(p);
    s = await st(p); ok(s.center < start + 1 && Number.isInteger(s.target), `sağa sürükleme önceki ürünlere geçti ve bir ürüne oturdu (${s.target})`);
    const before = s.center;
    await p.mouse.move(cx, cy - 80); await p.mouse.down(); await p.mouse.move(cx + 10, cy + 140, { steps: 10 }); await p.mouse.up(); await settle(p);
    s = await st(p); ok(s.center === before, "dikey sürükleme ürünü değiştirmedi");
    await p.evaluate((M) => document.querySelector("[data-sx]")._sx.go(M, true), M); await settle(p);
    await p.waitForTimeout(200); // sürüklemenin hemen ardından gelen tıklama bilerek yok sayılır (80 ms)
    // ortadaki ürüne dokun → detay
    const r = await p.evaluate((M) => { const e = document.querySelector(`[data-sx-item='${M}']`).getBoundingClientRect(); return { x: e.left + e.width / 2, y: e.top + e.height / 2 }; }, M);
    await p.mouse.click(r.x, r.y); await p.waitForTimeout(450);
    const mid = await p.evaluate(() => ({ d: document.querySelector("[data-sx]")._sx.S.d, pl: +getComputedStyle(document.querySelector("[data-sx-plinth]")).opacity }));
    ok(mid.d > 0.1 && mid.d < 0.9, `geçiş zamana yayılıyor (orta karede ilerleme ${mid.d.toFixed(2)})`);
    await settle(p); await p.waitForTimeout(100); s = await st(p);
    ok(s.dT === 1 && s.d === 1, "ortadaki ürüne dokunmak detayı açtı");
    ok(await p.evaluate(() => getComputedStyle(document.querySelector("[data-sx-plinth]")).opacity === "1"), "mermer kaide sahnede");
    const geo = await p.evaluate((M) => {
      const it = document.querySelector(`[data-sx-item='${M}']`).getBoundingClientRect(), pl = document.querySelector("[data-sx-plinth] img").getBoundingClientRect();
      const top = pl.top + pl.height * 0.125, panel = document.querySelector("[data-sx-panel]").getBoundingClientRect(), tools = document.querySelector("[data-sx-tools]").getBoundingClientRect();
      const ov = (a, b) => !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
      return { gap: Math.abs(it.bottom - top), inPlinth: it.left > pl.left && it.right < pl.right, panelHit: ov(it, panel), toolsHit: ov(it, tools), topCut: it.top < 50 };
    }, M);
    ok(geo.gap < 6 && geo.inPlinth, `ürün kaidenin üst yüzeyine oturuyor (fark ${geo.gap.toFixed(1)} px)`);
    ok(!geo.panelHit && !geo.toolsHit && !geo.topCut, `ürün bilgi paneli, araçlar ve başlıkla çakışmıyor${geo.panelHit || geo.toolsHit || geo.topCut ? " " + JSON.stringify(geo) : ""}`);
    if (COK) ok(await p.evaluate((M) => [...document.querySelectorAll(`[data-sx-item='${M}'] .sx-item__img`)].length === 3 && document.activeElement === document.querySelector("[data-sx-p-name]"), M), "3 gerçek açı yüklendi, odak ürün adında");
    else ok(await p.evaluate(() => getComputedStyle(document.querySelector(".sx-views")).display === "none" && document.activeElement === document.querySelector("[data-sx-p-name]")), "tek fotoğraflı üründe açı düğmeleri gizli, sahte açı yok; odak ürün adında");
    ok(/360° çekim henüz yok/.test(await p.textContent(".sx-panel__note")), "gerçek 3D/360° olmadığı yazıyor");
    ok(/^(\.\.\/)+urunler\/[a-z0-9-]+\/$/.test(await p.getAttribute("[data-sx-p-page]", "href")), "ürün sayfası bağlantısı doğru");
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/${name}-2-kaide.png` });
    if (COK) {
      await p.click("[data-sx-view='0']"); await p.waitForTimeout(200); s = await st(p); ok(s.view === 0, "düğme ile 1. açı");
      await p.mouse.move(cx + 120, cy); await p.mouse.down(); await p.mouse.move(cx - 200, cy, { steps: 10 }); await p.mouse.up(); await settle(p);
      s = await st(p); ok(s.view === 1, `sola sürükleme bir sonraki gerçek açıya döndü (${s.view})`);
      await p.keyboard.press("ArrowRight"); await settle(p); s = await st(p); ok(s.view === 2, "→ tuşu sonraki açı");
    }
    await p.click("[data-sx-zoom='1']"); await p.click("[data-sx-zoom='1']"); s = await st(p); ok(s.zoomT > 1.7, `+ ile yakınlaştı (${s.zoomT.toFixed(2)})`);
    if (SHOTS) { await p.waitForTimeout(600); await p.screenshot({ path: `${SHOTS}/${name}-3-zoom.png` }); }
    await p.keyboard.press("-"); await p.keyboard.press("-"); s = await st(p); ok(s.zoomT < 1.01, "− ile uzaklaştı");
    await p.keyboard.press("Escape"); await settle(p); await p.waitForTimeout(950); s = await st(p);
    ok(s.dT === 0 && s.view === s.main && await p.evaluate(() => document.querySelector("[data-sx-panel]").hidden), "Esc koleksiyona döndü, ana görsele geçti");
    ok(await p.evaluate(() => getComputedStyle(document.querySelector("[data-sx-plinth]")).opacity === "0"), "kaide sahneden çıktı");
    ok(await p.evaluate(() => document.activeElement === document.querySelector("[data-sx-open]")), "odak “Kaidede incele” düğmesinde");
    ok(errs.length === 0, `konsol/ağ hatası yok ${errs.join(" | ")}`);
    await ctx.close();
  }
  console.log("azaltilmis-hareket");
  { const ctx = await b.newContext({ ...devices["iPhone 15"], reducedMotion: "reduce" }); const p = await ctx.newPage();
    await p.goto(base, { waitUntil: "networkidle" }); await p.waitForTimeout(200);
    const st0 = await p.evaluate(() => +document.querySelector("[data-sx]").dataset.start);
    await p.click("[data-sx-next]"); await p.waitForTimeout(80);
    ok(await p.evaluate(() => document.querySelector("[data-sx]")._sx.S.cur) === st0 + 1, "ürün değişimi anında");
    await p.click("[data-sx-open]"); await p.waitForTimeout(80);
    ok(await p.evaluate(() => document.querySelector("[data-sx]")._sx.S.d) === 1, "detay anında açıldı");
    ok(!(await p.locator("[data-sx-tour]").count()), "otomatik açı turu yok");
    await ctx.close(); }
  await b.close(); server.close();
  console.log(fails ? `${fails} kontrol başarısız.` : "Tüm testler geçti.");
  process.exit(fails ? 1 : 0);
})();
