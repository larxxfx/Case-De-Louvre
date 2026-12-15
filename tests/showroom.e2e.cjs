#!/usr/bin/env node
// Mermer showroom prototipi (/showroom/): WebGL sahnesi açılır; oklar, yatay sürükleme ve dokunma ile ürün değişir
// (dikey sürükleme sayfayı kaydırır, ürünü değiştirmez); kartlardaki “Kaidede incele” ürünü orta kaideye getirir;
// ortadaki ürüne dokununca detay açılır; detayda gerçek açı fotoğrafları arasında geçilir ve yakınlaştırılır;
// Esc koleksiyona döner. Azaltılmış harekette geçişler anında. WebGL yoksa sahne gizlenir, gerçek fotoğraflı kartlar kalır.
// Ayrıca: konsol/ağ hatası yok, yatay taşma yok, kare hızı ölçülür (yazılım GPU'su: gerçek cihazdan yavaştır).
// Önce: SHOWROOM=1 node tools/build.mjs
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
  if (!fs.existsSync(path.join(DIST, "showroom", "index.html"))) { console.error("dist/showroom yok: SHOWROOM=1 node tools/build.mjs"); process.exit(1); }
  await new Promise((r) => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/showroom/`;
  const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const ready = (p) => p.waitForFunction(() => { const r = document.querySelector("[data-sr]"); return r.dataset.mode === "fallback" || document.querySelector("[data-sr-loading]").classList.contains("is-done"); }, null, { timeout: 40000 });
  const st = (p) => p.evaluate(() => { const r = document.querySelector("[data-sr]")._sr; return { cur: r.S.cur, target: r.S.target, detail: r.S.detail, zoomT: r.S.zoomT, view: r.items[r.center()].view, center: r.center(), n: r.items.length }; });
  // Yazılım GPU'sunda (CI) kare hızı düşük olabilir: sabit bekleme yerine hareketin oturmasını bekle.
  const settle = (p) => p.waitForFunction(() => { const S = document.querySelector("[data-sr]")._sr.S; return Math.abs(S.cur - S.target) < 0.02 && Math.abs(S.detailT - S.detail) < 0.02; }, null, { timeout: 15000 }).catch(() => {});
  const perf = {};
  for (const [name, opts] of [["iphone-15", devices["iPhone 15"]], ["iphone-se", devices["iPhone SE"]], ["ipad-dikey", devices["iPad (gen 7)"]], ["ipad-yatay", devices["iPad (gen 7) landscape"]], ["masaustu", { viewport: { width: 1440, height: 900 } }]]) {
    console.log(name);
    const ctx = await b.newContext(opts); const p = await ctx.newPage(); const errs = [];
    p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
    p.on("response", (r) => r.status() >= 400 && errs.push(`${r.status()} ${r.url()}`));
    await p.goto(base); await ready(p); await p.waitForTimeout(600);
    ok(await p.evaluate(() => document.querySelector("[data-sr]").dataset.mode) === "webgl", "WebGL sahnesi açıldı");
    let s = await st(p);
    ok(s.n === 3 && s.center === 1, `3 ürün, ortadaki ürün seçili (${s.center})`);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "yatay taşma yok");
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/${name}-1-acilis.png` });
    // kare çizim süresi (yazılım GPU; gerçek cihazın GPU'su daha hızlıdır)
    const ms = await p.evaluate(() => document.querySelector("[data-sr]")._sr.bench(20));
    perf[name] = +ms.toFixed(1); console.log(`    kare çizim süresi (swiftshader): ${ms.toFixed(1)} ms (~${Math.round(1000 / ms)} fps)`);
    // ok düğmesi
    await p.click("[data-sr-next]"); await settle(p); s = await st(p);
    ok(s.center === 2 && Math.abs(s.cur - 2) < 0.05, "› düğmesi sonraki ürünü ortaya getirdi");
    ok(await p.evaluate(() => /C.55$/.test(document.querySelector("[data-sr-name]").textContent)), "ürün adı güncellendi (C-55)");
    ok(await p.locator("[data-sr-next]").isDisabled(), "son üründe › devre dışı");
    // sürükleme (dokunma/fare): sağa sürükle → önceki ürün
    const box = await p.locator("[data-sr-canvas] canvas").boundingBox();
    const cx = box.x + box.width / 2, cy = box.y + box.height * 0.45;
    await p.mouse.move(cx - 60, cy); await p.mouse.down(); await p.mouse.move(cx + 160, cy, { steps: 8 }); await p.mouse.up(); await settle(p);
    s = await st(p); ok(s.center === 1 && Number.isInteger(s.target), `sürükleme ürün değiştirdi ve bir ürüne oturdu (${s.target})`);
    await p.mouse.move(cx, cy - 80); await p.mouse.down(); await p.mouse.move(cx + 10, cy + 120, { steps: 8 }); await p.mouse.up(); await settle(p);
    s = await st(p); ok(s.center === 1, "dikey sürükleme ürünü değiştirmedi (sayfa kaydırmasına kalır)");
    // ortadaki ürüne dokun → detay
    const pt = await p.evaluate(() => { const r = document.querySelector("[data-sr]")._sr, it = r.items[r.center()]; const v = it.g.position.clone(); v.y += 0.75 * it.g.scale.y; v.project(r.camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; });
    await p.mouse.click(pt.x, pt.y); await settle(p); s = await st(p);
    ok(s.detail === 1, "ortadaki ürüne dokunmak detayı açtı");
    ok(await p.evaluate(() => !document.querySelector("[data-sr-detail]").hidden && document.activeElement === document.querySelector("[data-sr-d-name]")), "detay paneli göründü, odak ürün adında");
    ok(await p.evaluate(() => document.querySelectorAll("[data-sr-view]").length) === 3, "3 gerçek açı düğmesi");
    ok(await p.evaluate(() => /360° çekim henüz yok/.test(document.querySelector(".sr-detail__note").textContent)), "360° olmadığı açıkça yazıyor");
    ok(await p.evaluate(() => { const r = document.querySelector("[data-sr-d-page]").getAttribute("href"); return /^\.\.\/urunler\/[a-z0-9-]+\/$/.test(r); }), "ürün sayfası bağlantısı doğru");
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/${name}-2-detay.png` });
    // panel ve ürün çakışmıyor: ürün ekran merkezi panelin dışında
    const clash = await p.evaluate(() => { const r = document.querySelector("[data-sr]")._sr, it = r.items[r.center()]; const v = it.g.position.clone(); v.y += 0.75 * it.g.scale.y; v.project(r.camera); const x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight; const e = document.elementFromPoint(x, y); return !!(e && e.closest(".sr-detail")); });
    ok(!clash, "ürünün merkezi bilgi panelinin altında kalmıyor");
    // açı değiştirme: düğme, sürükleme, ok tuşu
    await p.click("[data-sr-view='1']"); await p.waitForTimeout(500); s = await st(p); ok(s.view === 1, "düğme ile 2. açı");
    await p.mouse.move(cx + 80, cy); await p.mouse.down(); await p.mouse.move(cx - 160, cy, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(500);
    s = await st(p); ok(s.view === 2, "sola sürükleme sonraki açıya geçti");
    await p.keyboard.press("ArrowRight"); await p.waitForTimeout(300); s = await st(p); ok(s.view === 0, "→ tuşu açılar arasında döndü");
    // yakınlaştırma
    await p.click("[data-sr-zoom='1']"); await p.click("[data-sr-zoom='1']"); s = await st(p); ok(s.zoomT > 1.7, `+ ile yakınlaştı (${s.zoomT.toFixed(2)})`);
    await p.keyboard.press("-"); s = await st(p); ok(s.zoomT < 1.7, "− ile uzaklaştı");
    if (SHOTS) { await p.waitForTimeout(700); await p.screenshot({ path: `${SHOTS}/${name}-3-zoom.png` }); }
    await p.keyboard.press("Escape"); await settle(p); await p.waitForTimeout(600); s = await st(p);
    ok(s.detail === 0 && await p.evaluate(() => document.querySelector("[data-sr-detail]").hidden), "Esc koleksiyona döndü");
    ok(await p.evaluate(() => document.activeElement === document.querySelector("[data-sr-open]")), "odak İncele düğmesine döndü");
    await p.click("[data-sr-show='0']"); await p.waitForTimeout(300); await settle(p); s = await st(p);
    ok(s.center === 0 && await p.evaluate(() => scrollY < 5 || document.querySelector("[data-sr-stage]").getBoundingClientRect().top > -5), "“Kaidede incele” ürünü orta kaideye getirdi, sahneye döndü");
    ok(await p.evaluate(() => [...document.querySelectorAll(".sr-card img")].every((i) => { i.scrollIntoView(); return true; })), "kartlar var");
    await p.evaluate(() => scrollTo(0, innerHeight * 0.4)); await p.waitForTimeout(300);
    ok(await p.evaluate(() => +getComputedStyle(document.querySelector("[data-sr]")).getPropertyValue("--sp") > 0.3), "kaydırma sahneye bağlı (--sp)");
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/${name}-4-kaydir.png` });
    ok(errs.length === 0, `konsol/ağ hatası yok ${errs.join(" | ")}`);
    await ctx.close();
  }
  console.log("azaltilmis-hareket");
  { const ctx = await b.newContext({ ...devices["iPhone 15"], reducedMotion: "reduce" }); const p = await ctx.newPage();
    await p.goto(base); await ready(p); await p.waitForTimeout(500);
    await p.click("[data-sr-next]"); await p.waitForTimeout(120);
    const c1 = await p.evaluate(() => document.querySelector("[data-sr]")._sr.S.cur);
    ok(c1 === 2, "ürün değişimi anında (ara kare yok)");
    await p.click("[data-sr-open]"); await p.waitForTimeout(100); const s = await st(p);
    ok(s.detail === 1, "detay anında açıldı");
    await ctx.close(); }
  console.log("webgl-yok");
  { const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
    await p.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t) { return /webgl/.test(t) ? null : g.apply(this, arguments); }; });
    await p.goto(base); await ready(p);
    ok(await p.evaluate(() => document.querySelector("[data-sr]").dataset.mode) === "fallback", "WebGL yoksa yedek liste");
    ok(await p.evaluate(() => document.querySelector("[data-sr-stage]").hidden && !document.querySelector("[data-sr-fail]").hidden), "sahne gizlendi, açıklama göründü");
    await p.evaluate(() => document.querySelectorAll(".sr-card img").forEach((i) => { i.loading = "eager"; })); await p.waitForTimeout(800);
    ok(await p.evaluate(() => [...document.querySelectorAll(".sr-card img")].every((i) => i.complete && i.naturalWidth > 0)), "gerçek fotoğraflı kartlar yüklendi");
    await ctx.close(); }
  await b.close(); server.close();
  console.log("kare çizim süresi ms:", JSON.stringify(perf));
  console.log(fails ? `${fails} kontrol başarısız.` : "Tüm testler geçti.");
  process.exit(fails ? 1 : 0);
})();
