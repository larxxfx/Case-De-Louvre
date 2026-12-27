#!/usr/bin/env node
// Yaşayan kumaş (src/scripts/kumas-video.js, 27 Aralık 2026): Blender döngüsü videosu ekrandaki bölümde oynar, ekran
// dışındakiler durur; bölümler aynı fazda kıvrılır; vitrin düğmesi kumaşın üstünde tıklanır; azaltılmış harekette video
// yoktur (durağan fotoğraf kalır); video açılamazsa da fotoğraf kalır. Sunucu Range (206) isteğini karşılar: Safari gibi.
// Döngü dikişi videonun kendisinde ölçüldü (son kare ile ilk kare arası ortalama piksel farkı 0,4 / 255).
// Önce: KUMAS=1 node tools/build.mjs
const http = require("node:http"), fs = require("node:fs"), path = require("node:path");
const { chromium, devices } = require("playwright");
const DIST = path.join(__dirname, "..", "dist");
const T = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".webp": "image/webp", ".avif": "image/avif", ".woff2": "font/woff2", ".png": "image/png", ".mp4": "video/mp4", ".webm": "video/webm", ".json": "application/json" };
let videoYok = false;
const server = http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split("?")[0]); if (u.endsWith("/")) u += "index.html";
  const f = path.join(DIST, u);
  if ((videoYok && /kumas-dongu/.test(u)) || !f.startsWith(DIST) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  const st = fs.statSync(f), tip = T[path.extname(f)] || "application/octet-stream", rg = q.headers.range && /bytes=(\d+)-(\d*)/.exec(q.headers.range);
  if (rg) { const a = +rg[1], b = rg[2] ? Math.min(+rg[2], st.size - 1) : st.size - 1; r.writeHead(206, { "content-type": tip, "content-range": `bytes ${a}-${b}/${st.size}`, "accept-ranges": "bytes", "content-length": b - a + 1 }); return fs.createReadStream(f, { start: a, end: b }).pipe(r); }
  r.writeHead(200, { "content-type": tip, "accept-ranges": "bytes", "content-length": st.size }); fs.createReadStream(f).pipe(r);
});
let fails = 0;
const ok = (c, m) => { console.log(`  ${c ? "✓" : "✗"} ${m}`); if (!c) fails++; };
const oynuyor = (p, sec) => p.evaluate(async (sec) => { const v = document.querySelector(sec + " video.kumas-video"); if (!v) return false; const t0 = v.currentTime; await new Promise((r) => setTimeout(r, 700)); return !v.paused && v.currentTime !== t0; }, sec);
(async () => {
  await new Promise((r) => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/`;
  const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
  for (const [name, opts] of [["masaustu", { viewport: { width: 1440, height: 900 } }], ["iphone-15", devices["iPhone 15"]], ["ipad-dikey", devices["iPad (gen 7)"]], ["ipad-yatay", devices["iPad (gen 7) landscape"]]]) {
    console.log(name);
    const p = await b.newPage(opts);
    const errors = []; p.on("pageerror", (e) => errors.push(e.message)); p.on("console", (m) => m.type() === "error" && !/cloudflareinsights|ERR_TUNNEL/.test(m.text()) && errors.push(m.text()));
    await p.goto(base + "magaza/", { waitUntil: "networkidle" });
    await p.waitForFunction(() => document.querySelector(".hv [data-kumas]")?.classList.contains("kumas-hazir"), null, { timeout: 15000 }).catch(() => {});
    ok(await p.evaluate(() => document.querySelector(".hv [data-kumas]").classList.contains("kumas-hazir")), "vitrin: kumaş videosu başladı");
    ok(await oynuyor(p, ".hv"), "vitrin zemininde kumaş kıvrılıyor (video ilerliyor)");
    ok(!(await p.locator("canvas.kumas-gl").count()), "kare kare çizilen WebGL tuvali yok");
    const boy = await p.evaluate(() => document.querySelector(".hv video.kumas-video").currentSrc.match(/kumas-dongu-(\d+)/)?.[1]);
    ok(boy === (name === "iphone-15" ? "960" : "1600"), `cihaza uygun dosya (${boy})`);
    const ust = await p.evaluate(() => { const n = document.querySelector(".hv .hero__cta, .hv a.btn"), r = n.getBoundingClientRect(); const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return top && (top === n || n.contains(top)); });
    ok(ust, "vitrin düğmesi kumaşın üstünde, tıklanabilir");
    // ekran dışındaki bölümlerin videosu yok ya da durmuş
    const disarida = await p.evaluate(() => [...document.querySelectorAll("[data-kumas]")].filter((e) => { const r = e.getBoundingClientRect(); return r.top > innerHeight + 200 || r.bottom < -200; }).every((e) => !e._kumasVideo || e._kumasVideo.paused));
    ok(disarida, "ekran dışındaki kumaş videoları duruyor");
    // aşağı inince alttaki bölüm de aynı fazda oynar
    await p.evaluate(() => { const e = [...document.querySelectorAll("[data-kumas]")].pop(); e.scrollIntoView({ block: "center" }); });
    await p.waitForFunction(() => { const e = [...document.querySelectorAll("[data-kumas]")].pop(); return e.classList.contains("kumas-hazir"); }, null, { timeout: 15000 }).catch(() => {});
    const faz = await p.evaluate(() => { const v = [...document.querySelectorAll("[data-kumas]")].pop()._kumasVideo; return v ? Math.abs(((v.currentTime - (Date.now() / 1000) % 30) + 45) % 30 - 15) : 99; });
    ok(faz < 1.5, `alttaki bölüm de oynuyor, sayfadakilerle aynı fazda (sapma ${faz.toFixed(2)} s)`);
    ok(errors.length === 0, `sayfa hatası yok ${errors.join(" | ")}`);
    await p.close();
  }
  console.log("sahneler (/kumas/)");
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.goto(base + "kumas/", { waitUntil: "networkidle" });
  const n = await p.locator(".ks__sahne .kz").count(), hazir = [];
  for (let i = 0; i < n; i++) {
    await p.evaluate((i) => scrollTo(0, document.querySelectorAll(".ks__sahne")[i].offsetTop), i);
    await p.waitForFunction((i) => document.querySelectorAll(".ks__sahne .kz")[i].classList.contains("kumas-hazir"), i, { timeout: 15000 }).catch(() => {});
    hazir.push(await p.evaluate((i) => document.querySelectorAll(".ks__sahne .kz")[i].classList.contains("kumas-hazir"), i));
  }
  ok(n >= 8 && hazir.every(Boolean), `${n} sahnenin hepsinde kumaş oynadı`);
  await p.close();
  console.log("azaltilmis-hareket");
  const r = await b.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
  await r.goto(base + "magaza/", { waitUntil: "networkidle" }); await r.waitForTimeout(800);
  ok(!(await r.locator("video.kumas-video").count()) && await r.evaluate(() => document.querySelector(".hv .kz img").naturalWidth > 0), "azaltılmış harekette video yok, durağan fotoğraf görünüyor");
  await r.close();
  console.log("video-acilmiyor");
  videoYok = true;
  const q = await b.newPage({ viewport: { width: 1280, height: 800 } }); const qe = []; q.on("pageerror", (e) => qe.push(e.message));
  await q.goto(base + "magaza/", { waitUntil: "networkidle" }); await q.waitForTimeout(1200);
  ok(!(await q.evaluate(() => document.querySelector(".hv [data-kumas]").classList.contains("kumas-hazir"))) && await q.evaluate(() => document.querySelector(".hv .kz img").naturalWidth > 0) && !qe.length, "video gelmezse hata yok, durağan fotoğraf görünüyor");
  await q.close(); await b.close(); server.close();
  console.log(fails ? `${fails} kontrol başarısız.` : "Tüm testler geçti.");
  process.exit(fails ? 1 : 0);
})();
