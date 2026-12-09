#!/usr/bin/env node
// 360° görüntüleyici motor ve akıcılık testi (36 ve 72 kare).
// Kareler test sırasında tarayıcıda çizilen SENTETİK görsellerdir ("TEST 12/36"); gerçek ürün değildir,
// siteye konmaz, yalnızca geçici klasörde durur.
// Ölçülenler: etkileşime hazır olma süresi, tüm karelerin çözülme süresi, kare değişiminde gecikme,
// sürüklerken uzun görevler ve atlanan kareler, çözülmüş kare belleği (hesap).
// Senaryolar: ilk yükleme, yavaş / hızlı sürükleme, yön değiştirme, bırakma, yavaş ağ, bozuk kare.
// Chromium emülasyonudur; gerçek iPhone/iPad Safari testi değildir.
// Kullanım: node tests/viewer360.perf.cjs
const http = require("node:http");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { chromium, devices } = require("playwright");

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "cdl-360-"));
const VIEWER = fs.readFileSync(path.join(__dirname, "..", "src", "scripts", "viewer360.js"), "utf8");
const delayMs = 150;
let broken = null;

const srv = http
  .createServer((q, r) => {
    // /yavas/… ve /bozuk/… önekleri ayrı adres: tarayıcı önbelleği önceki testlerin karelerini vermesin
    let u = decodeURIComponent(q.url.split("?")[0]);
    const slow = u.startsWith("/yavas/");
    u = u.replace(/^\/(yavas|bozuk)\//, "/");
    if (broken && q.url.split("?")[0] === broken) return (r.statusCode = 404), r.end();
    const p = path.join(TMP, u);
    if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) return (r.statusCode = 404), r.end();
    r.setHeader("content-type", p.endsWith(".webp") ? "image/webp" : "text/html");
    const send = () => r.end(fs.readFileSync(p));
    p.endsWith(".webp") && slow ? setTimeout(send, delayMs) : send();
  })
  .listen(0);

let fail = 0;
const ok = (c, m) => (console.log(`  ${c ? "✓" : "✗"} ${m}`), c || fail++);
const pct = (a, q) => (a.length ? [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * q))] : 0);

const page = (n, pre = "") => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>body{margin:0;background:#140509}
.spin{position:relative;width:min(560px,92vw);margin:40px auto;aspect-ratio:1}
.spin__stage{position:absolute;inset:0;touch-action:pan-y}
.spin__poster,.spin__canvas{position:absolute;inset:0;width:100%;height:100%}
.spin__poster[hidden]{display:none}.spin__progress{position:absolute;left:0;right:0;bottom:0;height:2px}</style>
<div class="spin" data-spin data-base="${pre}f${n}/" data-frames="${n}" data-w="800" data-h="800" data-small="sm/">
<div class="spin__stage" tabindex="0"><img class="spin__poster" src="${pre}f${n}/sm/frame-001.webp" alt=""><canvas class="spin__canvas"></canvas></div>
<div class="spin__progress"><span></span></div><p data-spin-status></p></div>
<script>${VIEWER}</script>`;

async function makeFrames(b, n) {
  const p = await b.newPage();
  for (const [dir, size] of [[`f${n}`, 800], [`f${n}/sm`, 640]]) {
    fs.mkdirSync(path.join(TMP, dir), { recursive: true });
    const files = await p.evaluate(([n, size]) => {
      const c = document.createElement("canvas"); c.width = c.height = size;
      const x = c.getContext("2d"), out = [];
      for (let i = 0; i < n; i++) {
        x.fillStyle = "#1e0a0e"; x.fillRect(0, 0, size, size);
        const a = (2 * Math.PI * i) / n;
        x.strokeStyle = "#c6a36b"; x.lineWidth = 6; x.beginPath(); x.ellipse(size / 2, size / 2, size * 0.32, size * 0.11, 0, 0, 7); x.stroke();
        x.fillStyle = "#f2e8d8"; x.beginPath(); x.arc(size / 2 + size * 0.32 * Math.cos(a), size / 2 + size * 0.11 * Math.sin(a), 26, 0, 7); x.fill();
        x.font = "28px sans-serif"; x.fillText(`TEST ${i + 1}/${n}`, 24, 48);
        out.push(c.toDataURL("image/webp", 0.86).split(",")[1]);
      }
      return out;
    }, [n, size]);
    files.forEach((d, i) => fs.writeFileSync(path.join(TMP, dir, `frame-${String(i + 1).padStart(3, "0")}.webp`), Buffer.from(d, "base64")));
  }
  fs.writeFileSync(path.join(TMP, `p${n}.html`), page(n));
  fs.writeFileSync(path.join(TMP, `yavas-p${n}.html`), page(n, "/yavas/"));
  fs.writeFileSync(path.join(TMP, `bozuk-p${n}.html`), page(n, "/bozuk/"));
  await p.close();
}

// Sürükleme: her adımda bir ekran karesi bekle, gerçek parmak/fare hızına yakın
async function drag(p, box, from, to, steps) {
  const y = box.y + box.height / 2;
  await p.mouse.move(box.x + box.width * from, y);
  await p.mouse.down();
  for (let i = 1; i <= steps; i++) {
    await p.mouse.move(box.x + box.width * (from + ((to - from) * i) / steps), y);
    await p.evaluate(() => new Promise(requestAnimationFrame));
  }
  await p.mouse.up();
}

async function watch(p) {
  await p.evaluate(() => {
    window.__long = 0; window.__gaps = 0; window.__run = true;
    try { new PerformanceObserver((l) => (window.__long += l.getEntries().length)).observe({ type: "longtask" }); } catch {}
    let last = performance.now();
    (function tick(t) { if (t - last > 50) window.__gaps++; last = t; if (window.__run) requestAnimationFrame(tick); })(last);
  });
}

(async () => {
  const url = `http://localhost:${srv.address().port}/`;
  const b = await chromium.launch();
  for (const n of [36, 72]) await makeFrames(b, n);

  for (const n of [36, 72]) for (const [name, opts] of [["masaustu", { viewport: { width: 1280, height: 800 } }], ["iphone-15", devices["iPhone 15"]]]) {
    console.log(`${n} kare · ${name}`);
    const c = await b.newContext(opts);
    const p = await c.newPage();
    const errs = []; p.on("pageerror", (e) => errs.push(e.message));
    await p.goto(url + `p${n}.html`);
    await p.waitForSelector(".spin.is-loaded", { timeout: 20000 });
    const m0 = await p.$eval(".spin", (e) => ({ ...e.spinMetrics, frame: e.dataset.frame }));
    const decodedMB = Math.round((n / m0.stride) * (m0.small ? 640 * 640 : 800 * 800) * 4 / 1e6);
    console.log(`    hazır: ${m0.interactiveMs} ms · tüm kareler: ${m0.completeMs} ms · ${m0.small ? "640" : "800"} px · her ${m0.stride}. kare · çözülmüş bellek ≈ ${decodedMB} MB`);
    ok(m0.interactiveMs > 0 && m0.interactiveMs <= m0.completeMs, "ilk kare ve komşuları tüm karelerden önce hazır");
    ok(decodedMB <= (opts.hasTouch ? 160 : 600), `çözülmüş kare belleği bütçede (${decodedMB} MB)`);

    const box = await p.locator(".spin__stage").boundingBox();
    await watch(p);
    await p.$eval(".spin", (e) => { e.spinMetrics.latencies = []; e.spinMetrics.held = 0; });
    await drag(p, box, 0.8, 0.2, 40);   // yavaş
    await drag(p, box, 0.2, 0.9, 8);    // hızlı
    await drag(p, box, 0.9, 0.5, 6);    // yön değiştirme
    await p.waitForTimeout(1200);       // bırakma + süzülme biter
    const m = await p.$eval(".spin", (e) => ({ lat: e.spinMetrics.latencies, held: e.spinMetrics.held, frame: +e.dataset.frame }));
    const perf = await p.evaluate(() => { window.__run = false; return { long: window.__long, gaps: window.__gaps }; });
    console.log(`    kare değişimi: ${m.lat.length} değişim · p50 ${pct(m.lat, 0.5).toFixed(1)} ms · p95 ${pct(m.lat, 0.95).toFixed(1)} ms · uzun görev ${perf.long} · >50 ms boşluk ${perf.gaps}`);
    ok(m.lat.length >= 10, "sürükleme kareleri değiştiriyor");
    ok(pct(m.lat, 0.95) <= 40, "kare değişimi bir-iki ekran karesinde çiziliyor (p95 ≤ 40 ms)");
    ok(m.held === 0, "yükleme bitince istenen kare hep hazır, eski açıda bekleme yok");
    ok(perf.long === 0, "sürüklerken uzun görev yok");
    const f1 = m.frame; await p.waitForTimeout(500);
    ok(f1 === +(await p.$eval(".spin", (e) => e.dataset.frame)), "bırakıldıktan sonra kendi kendine dönmüyor");
    ok(!errs.length, "sayfa hatası yok" + (errs.length ? `: ${errs.join("; ")}` : ""));
    await c.close();
  }

  // Yavaş ağ: her kare 150 ms gecikmeyle; yükleme sürerken sürükleme
  console.log("yavaş ağ · 72 kare");
  {
    const c = await b.newContext({ viewport: { width: 1280, height: 800 } });
    const p = await c.newPage();
    await p.goto(url + "yavas-p72.html", { waitUntil: "domcontentloaded" });
    await p.waitForFunction(() => document.querySelector(".spin").spinMetrics.interactiveMs > 0, null, { timeout: 20000 });
    const early = await p.$eval(".spin", (e) => ({ loaded: e.classList.contains("is-loaded"), w: e.querySelector(".spin__progress span").style.width }));
    ok(!early.loaded, `ilk kareler hazır, kalanlar yükleniyor (ilerleme ${early.w})`);
    const box = await p.locator(".spin__stage").boundingBox();
    await drag(p, box, 0.5, 0.35, 10);
    await p.waitForSelector(".spin.is-loaded", { timeout: 30000 });
    await p.waitForTimeout(1500);
    const m = await p.$eval(".spin", (e) => ({ held: e.spinMetrics.held, frame: e.dataset.frame, shown: e.dataset.shown }));
    console.log(`    hazır olmayan karede son çizilen açıda bekleme: ${m.held} kez`);
    ok(m.shown === m.frame, `yükleme bitince istenen açı çiziliyor (istenen ${m.frame}, çizilen ${m.shown})`);
    await c.close();
  }

  // Bozuk kare: aynı kare iki kez yüklenemezse görüntüleyici "tam" sayılmıyor
  console.log("bozuk kare · 36 kare");
  broken = "/bozuk/f36/sm/frame-010.webp";
  {
    const c = await b.newContext({ viewport: { width: 1280, height: 800 } });
    const p = await c.newPage();
    await p.goto(url + "bozuk-p36.html");
    await p.waitForSelector(".spin.is-incomplete", { timeout: 20000 });
    const s = await p.$eval(".spin", (e) => ({ loaded: e.classList.contains("is-loaded"), failed: e.dataset.failed }));
    ok(s.failed === "1" && !s.loaded, "eksik kare bildiriliyor, yükleme tamamlandı sayılmıyor");
    await c.close();
  }
  broken = null;

  await b.close();
  srv.close();
  fs.rmSync(TMP, { recursive: true, force: true });
  console.log(fail ? `${fail} kontrol başarısız.` : "Tüm testler geçti.");
  process.exit(fail ? 1 : 0);
})();
