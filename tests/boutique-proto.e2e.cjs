#!/usr/bin/env node
// Butik prototipi (/butik/prototip/) testi: giriş → koridor → tek ürün sergileme alanı.
// Denetlenenler: sahne hatasız açılıyor; kapıdan içeri girilmeden koridora geçilemiyor; "Mağazaya Gir" içeri yürütüyor;
// parmak yukarı = ileri, aşağı = geri; sağa/sola = koridorun genişliğinde yana geçiş (duvardan dışarı çıkmıyor);
// ürüne dokununca kamera yaklaşıyor, panel doğru ürünü ve Shopier bağlantısını gösteriyor; geri dönüş; klavye; reduced-motion.
// Chromium + yazılım WebGL (SwiftShader) emülasyonudur: gerçek iPhone/iPad Safari ve FPS ölçümü değildir.
// Kullanım: node tools/build.mjs && node tests/boutique-proto.e2e.cjs
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { chromium, devices } = require("playwright");

const DIST = path.join(__dirname, "..", "dist");
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".webp": "image/webp", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const srv = http
  .createServer((q, r) => {
    let p = path.join(DIST, decodeURIComponent(q.url.split("?")[0]));
    if (fs.statSync(p, { throwIfNoEntry: false })?.isDirectory()) p = path.join(p, "index.html");
    if (!fs.existsSync(p)) return (r.statusCode = 404), r.end();
    r.setHeader("content-type", TYPES[path.extname(p)] || "application/octet-stream");
    r.end(fs.readFileSync(p));
  })
  .listen(0);

let fail = 0;
const ok = (c, m) => (console.log(`  ${c ? "✓" : "✗"} ${m}`), c || fail++);
const B = (p, f) => p.evaluate(f);
const cam = (p) => B(p, () => { const b = document.querySelector("[data-bp]")._bp; return { x: b.cam.x, z: b.cam.z }; });
const idle = (p) => p.waitForFunction(() => !document.querySelector("[data-bp]")._bp.busy(), null, { timeout: 90000 });
async function drag(p, dx, dy, steps = 10) {
  const v = p.viewportSize(), x = v.width / 2, y = v.height * 0.5;
  await p.mouse.move(x, y); await p.mouse.down();
  for (let i = 1; i <= steps; i++) { await p.mouse.move(x + (dx * i) / steps, y + (dy * i) / steps); await p.waitForTimeout(16); }
  await p.waitForTimeout(150); await p.mouse.up();
}

(async () => {
  const port = srv.address().port;
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const cases = [
    ["masaustu", { viewport: { width: 1280, height: 800 } }],
    ["iphone-15", { ...devices["iPhone 15"], deviceScaleFactor: 1 }],
    ["ipad-pro-11", { ...devices["iPad Pro 11"], deviceScaleFactor: 1 }],
    ["azaltilmis-hareket", { viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" }],
  ];
  for (const [name, opts] of cases) {
    console.log(name);
    const ctx = await browser.newContext(opts);
    const p = await ctx.newPage();
    const errs = [];
    p.on("pageerror", (e) => errs.push(e.message));
    p.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
    await p.goto(`http://localhost:${port}/butik/prototip/`);
    await p.waitForFunction(() => document.querySelector("[data-bp]").dataset.ready, null, { timeout: 120000 });
    await idle(p);
    ok(await p.isVisible("[data-bq-go]"), "giriş: 'Mağazaya Gir' görünür");
    await drag(p, 0, -300); await idle(p);
    ok((await cam(p)).z > 2, "kapı açılmadan içeri girilemiyor");
    await p.click("[data-bq-go]"); await idle(p);
    ok((await cam(p)).z < 0, "Mağazaya Gir: kamera kapıdan içeri yürüdü");
    if (name === "azaltilmis-hareket") { ok(!errs.length, "sayfa hatası yok"); await ctx.close(); continue; }
    let a = await cam(p); await drag(p, 0, -260); await idle(p); let b = await cam(p);
    ok(b.z < a.z - 1, `yukarı kaydır: ileri (${a.z.toFixed(1)} → ${b.z.toFixed(1)})`);
    a = b; await drag(p, 0, 160); await idle(p); b = await cam(p);
    ok(b.z > a.z + 0.5, "aşağı kaydır: geri");
    a = b; await drag(p, -260, 0); await idle(p); b = await cam(p);
    ok(b.x > a.x + 0.4, "sola kaydır: sağa geçiş");
    for (let i = 0; i < 4; i++) await drag(p, -600, 0, 6);
    await idle(p); b = await cam(p);
    ok(b.x <= 2.06, `duvardan dışarı çıkmıyor (x ${b.x.toFixed(2)})`);
    for (let i = 0; i < 4; i++) await drag(p, 600, 0, 6);
    await idle(p);
    for (let i = 0; i < 8; i++) await drag(p, 0, -400, 6);
    await idle(p);
    const s = await B(p, () => document.querySelector("[data-bp]")._bp.productScreen());
    ok(s.front && s.x > 0 && s.x < p.viewportSize().width && await B(p, () => document.querySelector("[data-bp]")._bp.photoLoaded()), "koridor sonunda ürün görünür, fotoğraf yüklendi");
    await p.mouse.click(s.x, s.y); await idle(p);
    ok(!(await p.isHidden("[data-bq-panel]")), "ürüne dokununca panel açıldı");
    ok(await B(p, () => document.querySelector("[data-bp]")._bp.focused()), "kamera ürüne yaklaştı");
    ok((await p.getAttribute("[data-bq-buy]", "href")).startsWith("https://www.shopier.com/"), "Shopier bağlantısı");
    await p.click("[data-bq-back]"); await idle(p);
    ok(await p.isHidden("[data-bq-panel]"), "Koridora dön: panel kapandı");
    await p.focus("[data-bq-canvas]"); a = await cam(p); await p.keyboard.press("ArrowDown"); await idle(p);
    ok((await cam(p)).z > a.z, "klavye: aşağı ok geri götürüyor");
    ok(!errs.length, `sayfa hatası yok ${errs.slice(0, 2).join(" | ")}`);
    await ctx.close();
  }
  await browser.close(); srv.close();
  console.log(fail ? `${fail} kontrol başarısız.` : "Tüm testler geçti.");
  process.exit(fail ? 1 : 0);
})();
