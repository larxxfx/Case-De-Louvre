#!/usr/bin/env node
// Yaşayan kumaş (src/scripts/kumas-gl.js): giriş ekranında perdeler hareket eder, kemer/butik/yazılar kıpırdamaz;
// sahneler (/kumas/) çizilir; ekran dışındaki sahne durur; azaltılmış harekette ve WebGL yokken tuval yoktur
// (durağan fotoğraf kalır); döngü dikişi görünmez; ortalama kare aralığı raporlanır (yazılım GPU'su: gerçek cihaz değil).
// Önce: KUMAS=1 node tools/build.mjs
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
const GL = { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] };
// İki PNG arasındaki farkı bölgelere göre ölç (tarayıcıda, canvas ile)
const fark = (p, a, b, kutular) => p.evaluate(async ([a, b, kutular]) => {
  const yukle = (s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = "data:image/png;base64," + s; });
  const [ia, ib] = await Promise.all([yukle(a), yukle(b)]);
  const c = document.createElement("canvas"); c.width = ia.width; c.height = ia.height; const x = c.getContext("2d");
  x.drawImage(ia, 0, 0); const da = x.getImageData(0, 0, c.width, c.height).data; x.drawImage(ib, 0, 0); const db = x.getImageData(0, 0, c.width, c.height).data;
  return kutular.map(([l, t, w, h]) => { let s = 0, n = 0; const dpr = ia.width / innerWidth;
    for (let y = Math.round(t * dpr); y < Math.round((t + h) * dpr); y += 2) for (let xx = Math.round(l * dpr); xx < Math.round((l + w) * dpr); xx += 2) { const i = (y * ia.width + xx) * 4; s += Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]); n++; }
    return s / Math.max(1, n) / 3; });
}, [a.toString("base64"), b.toString("base64"), kutular]);
(async () => {
  await new Promise((r) => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/`;
  const b = await chromium.launch(GL);
  // Mağaza vitrini (/magaza/): yaşayan kumaş zemini ve üstünde dolaşan kadife kurdele (giriş artık durağan cephe görseli)
  for (const [name, opts] of [["masaustu", { viewport: { width: 1440, height: 900 } }], ["iphone-15", devices["iPhone 15"]], ["ipad-dikey", devices["iPad (gen 7)"]], ["ipad-yatay", devices["iPad (gen 7) landscape"]]]) {
    console.log(name);
    const p = await b.newPage(opts);
    const errors = []; p.on("pageerror", (e) => errors.push(e.message)); p.on("console", (m) => m.type() === "error" && !/cloudflareinsights|ERR_TUNNEL/.test(m.text()) && errors.push(m.text()));
    await p.goto(base + "magaza/", { waitUntil: "networkidle" });
    await p.waitForFunction(() => document.querySelector(".hv [data-kumas]")?.classList.contains("kumas-hazir"), null, { timeout: 15000 }).catch(() => {});
    await p.waitForTimeout(1500);
    await p.addStyleTag({ content: ".season-snow-canvas{display:none!important}.kumas-gl{transition:none!important}" });
    ok(await p.evaluate(() => document.querySelector(".hv [data-kumas]").classList.contains("kumas-hazir")), "vitrin: kumaş tuvali çizildi");
    // kurdele: aynı kumaş fazında iki farklı kurdele zamanı → vitrin zemininde fark var
    const kutu = await p.evaluate(() => { const r = document.querySelector(".hv").getBoundingClientRect(); return [0, Math.max(0, r.top), innerWidth, Math.min(innerHeight, r.bottom) - Math.max(0, r.top)]; });
    await p.evaluate(() => { document.querySelectorAll("[data-kumas]").forEach((e) => (e._kumasFaz = 0.3)); window._kurdeleT = 0; }); await p.waitForTimeout(500); const s1 = await p.screenshot();
    await p.evaluate(() => { window._kurdeleT = 40; }); await p.waitForTimeout(500); const s2 = await p.screenshot();
    const [fK] = await fark(p, s1, s2, [kutu]);
    ok(fK > 0.3, `kadife kurdele hareket ediyor (fark ${fK.toFixed(2)})`);
    const ust = await p.evaluate(() => { const n = document.querySelector(".hv .hero__cta, .hv a.btn"), r = n.getBoundingClientRect(); const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return top && (top === n || n.contains(top)); });
    ok(ust, "vitrin düğmesi kumaşın ve kurdelenin üstünde, tıklanabilir");
    ok(errors.length === 0, `sayfa hatası yok ${errors.join(" | ")}`);
    await p.close();
  }
  console.log("sahneler (/kumas/)");
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.goto(base + "kumas/", { waitUntil: "networkidle" }); await p.waitForTimeout(600);
  await p.addStyleTag({ content: ".kumas-gl{transition:none!important}" }); // ölçümde belirme geçişi beklenmez
  for (let i = 0; i < 8; i++) {
    await p.evaluate((i) => scrollTo(0, document.querySelectorAll(".ks__sahne")[i].offsetTop), i);
    await p.waitForFunction((i) => document.querySelectorAll(".ks__sahne .kz")[i].classList.contains("kumas-hazir"), i, { timeout: 15000 }).catch(() => {});
  }
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(600);
  const ks = await p.evaluate(() => [...document.querySelectorAll(".ks__sahne .kz")].map((e) => [e.dataset.kumas, e.classList.contains("kumas-hazir")]));
  ok(ks.length === 8 && ks.every((x) => x[1]), `8 sahne çizildi (${ks.map((x) => x[0]).join(", ")})`);
  const f0 = await p.evaluate(() => document.querySelectorAll(".ks__sahne .kz")[7]._kumasKare || 0); await p.waitForTimeout(800);
  const f1 = await p.evaluate(() => document.querySelectorAll(".ks__sahne .kz")[7]._kumasKare || 0);
  ok(f1 === f0, `ekran dışındaki sahne duruyor (${f0} → ${f1} kare)`);
  for (let i = 0; i < 8; i++) {
    await p.evaluate((i) => { const s = document.querySelectorAll(".ks__sahne")[i]; scrollTo(0, s.offsetTop); }, i);
    await p.waitForFunction((i) => document.querySelectorAll(".ks__sahne .kz")[i].classList.contains("kumas-hazir"), i, { timeout: 15000 }).catch(() => {});
    const kare = (i) => p.evaluate((i) => document.querySelectorAll(".ks__sahne .kz")[i]._kumasKare || 0, i);
    const yeniKare = async (i) => { const k0 = await kare(i); await p.waitForFunction(([i, k0]) => (document.querySelectorAll(".ks__sahne .kz")[i]._kumasKare || 0) > k0 + 1, [i, k0], { timeout: 15000 }); };
    await p.waitForTimeout(600); // kaydırmadan sonra görünürlük gözlemcisi
    await p.evaluate((i) => { window._kurdeleT = 0; document.querySelectorAll(".ks__sahne .kz")[i]._kumasFaz = 0; }, i); await yeniKare(i); const a = await p.screenshot();
    await p.evaluate((i) => { document.querySelectorAll(".ks__sahne .kz")[i]._kumasFaz = 0.99999; }, i); await yeniKare(i); const c = await p.screenshot();
    const [d] = await fark(p, a, c, [[0, 0, 1280, 800]]);
    ok(d < 0.05, `${ks[i][0]}: döngü dikişi görünmüyor (ortalama fark ${d.toFixed(3)})`);
  }
  await p.close();
  console.log("azaltilmis-hareket");
  const r = await b.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
  await r.goto(base + "magaza/", { waitUntil: "networkidle" }); await r.waitForTimeout(800);
  ok(!(await r.locator("canvas.kumas-gl").count()) && await r.evaluate(() => document.querySelector(".hv .kz img").naturalWidth > 0), "azaltılmış harekette tuval yok, durağan fotoğraf görünüyor");
  await r.close(); await b.close();
  console.log("webgl-yok");
  const b2 = await chromium.launch({ args: ["--disable-webgl", "--disable-3d-apis"] });
  const q = await b2.newPage({ viewport: { width: 1280, height: 800 } }); const qe = []; q.on("pageerror", (e) => qe.push(e.message));
  await q.goto(base + "magaza/", { waitUntil: "networkidle" }); await q.waitForTimeout(800);
  ok(!(await q.locator("canvas.kumas-gl").count()) && await q.evaluate(() => document.querySelector(".hv .kz img").naturalWidth > 0) && !qe.length, "WebGL yokken hata yok, durağan fotoğraf görünüyor");
  await b2.close(); server.close();
  console.log(fails ? `${fails} kontrol başarısız.` : "Tüm testler geçti.");
  process.exit(fails ? 1 : 0);
})();
