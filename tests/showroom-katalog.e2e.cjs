#!/usr/bin/env node
// Dinamik showroom: bütün katalog. Her ürün showroom'da mı, doğru fotoğrafı gösteriyor mu (görsel yolu ürünün kendi
// klasörü), görsel yükleniyor mu, fotoğrafsız ürünler raporlanıyor mu, koleksiyon filtreleri doğru mu, ürün değiştirme,
// kaide animasyonu ve gerçek açılar çalışıyor mu; telefon / iPad / masaüstü; konsol ve ağ hatası. Önce: node tools/build.mjs
const http = require("node:http"), fs = require("node:fs"), path = require("node:path");
const { chromium, devices } = require("playwright");
const ROOT = path.join(__dirname, ".."), DIST = path.join(ROOT, "dist");
const T = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".webp": "image/webp", ".avif": "image/avif", ".woff2": "font/woff2", ".png": "image/png" };
const server = http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split("?")[0]); if (u.endsWith("/")) u += "index.html";
  const f = path.join(DIST, u);
  if (!f.startsWith(DIST) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});
let fails = 0;
const ok = (c, m) => { console.log(`  ${c ? "✓" : "✗"} ${m}`); if (!c) fails++; };
const st = (p) => p.evaluate(() => { const x = document.querySelector("[data-sx]")._sx; return { c: x.center(), n: x.items.length, d: x.S.d, dT: x.S.dT, cur: x.S.cur, target: x.S.target }; });
const settle = (p) => p.waitForFunction(() => { const S = document.querySelector("[data-sx]")._sx.S; return Math.abs(S.cur - S.target) < 0.01 && Math.abs(S.d - S.dT) < 0.001 && !S.turning; }, null, { timeout: 15000 }).catch(() => {});

(async () => {
  const { products, collections, collectionOf } = await import(path.join(ROOT, "src", "data", "catalog.mjs"));
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "src", "assets", "showroom", "manifest.json"), "utf8"));
  await new Promise((r) => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/`;
  const b = await chromium.launch();
  const kolSay = Object.fromEntries(collections.map((c) => [c.id, products.filter((p) => collectionOf(p).id === c.id).length]));

  // 1. Masaüstü: bütün sayfalar ve bütün ürünler
  console.log("masaustu (bütün katalog)");
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = []; p.on("pageerror", (e) => errors.push(e.message)); p.on("response", (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
  p.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && errors.push(m.text()));
  await p.goto(base + "showroom/", { waitUntil: "networkidle" });
  const filtre = await p.$$eval(".sx-filtre a", (a) => a.map((x) => ({ href: new URL(x.href).pathname, text: x.textContent.trim(), cur: x.getAttribute("aria-current") })));
  const tumu = await p.evaluate(() => JSON.parse(document.querySelector("[data-sx-data]").textContent));
  ok(tumu.length === products.length && products.every((x) => tumu.some((t) => t.slug === x.slug)), `Tümü: katalogdaki ${products.length} ürünün hepsi showroom'da (${tumu.length})`);
  ok(filtre[0].cur === "page" && filtre[0].href === "/showroom/", "Tümü sayfası etkin filtre");
  const eksik = [], yanlis = [], kirik = [];
  for (const sayfa of filtre) {
    const kid = sayfa.href.split("/").filter(Boolean)[1] || "tumu";
    if (kid !== "tumu") await p.goto(base + sayfa.href.slice(1), { waitUntil: "networkidle" });
    const P = await p.evaluate(() => JSON.parse(document.querySelector("[data-sx-data]").textContent));
    if (kid !== "tumu") {
      ok(P.length === kolSay[kid] && P.every((i) => i.collection === kid) && (await p.getAttribute(`.sx-filtre a[href$="${sayfa.href.split("/").filter(Boolean).pop()}/"]`, "aria-current")) === "page",
        `${kid}: yalnızca bu koleksiyonun ${kolSay[kid]} ürünü, filtre etkin (${P.length})`);
    }
    // her ürüne geç: ad, cihaz ve görsel doğru ürüne ait; görsel yüklenir
    for (let i = 0; i < P.length; i++) {
      await p.evaluate((i) => document.querySelector("[data-sx]")._sx.go(i, true), i);
      await p.waitForTimeout(30);
      const r = await p.evaluate(async (i) => {
        const x = document.querySelector("[data-sx]")._sx, it = x.items[i], im = it.imgs[it.view];
        if (im) { if (im.loading === "lazy") im.loading = "eager"; if (!im.complete || !im.naturalWidth) await im.decode().catch(() => {}); }
        return { c: x.center(), name: document.querySelector("[data-sx-name]").textContent, src: im ? im.currentSrc || im.src : null, w: im ? im.naturalWidth : 0, kind: it.p.kind };
      }, i);
      const it = P[i], kat = products.find((x) => x.slug === it.slug);
      if (r.c !== i || r.name !== kat.name) yanlis.push(`${kid}#${i} ${it.slug}: merkez ${r.c}, ad "${r.name}"`);
      if (r.kind === "yok") { eksik.push(it.slug); continue; }
      const klasor = r.kind === "kesim" ? `/assets/showroom/${it.slug}/` : `/assets/products/${it.slug}/photos/`;
      if (!r.src || !r.src.includes(klasor)) yanlis.push(`${it.slug}: görsel başka klasörden (${r.src})`);
      if (!r.w) kirik.push(`${it.slug}: görsel yüklenmedi`);
      if (r.kind === "kesim" && it.views.length !== manifest[it.slug].length) yanlis.push(`${it.slug}: açı sayısı manifestle uyuşmuyor`);
    }
  }
  ok(!yanlis.length, `her ürün kendi adı ve kendi fotoğrafıyla (${yanlis.length ? yanlis.slice(0, 5).join(" | ") : "hepsi doğru"})`);
  ok(!kirik.length, `bütün ürün görselleri yüklendi ${kirik.slice(0, 5).join(" | ")}`);
  console.log(`  · fotoğrafsız ürün (yer tutucu): ${eksik.length ? eksik.join(", ") : "yok"}`);
  const kesimSay = tumu.filter((i) => i.kind === "kesim").length, fotoSay = tumu.filter((i) => i.kind === "foto").length, cok = tumu.filter((i) => i.views.length > 1).length;
  console.log(`  · ${kesimSay} kesim (${cok} çok açılı), ${fotoSay} çerçeveli fotoğraf`);
  // kaide animasyonu ve gerçek açılar: her türden bir ürün
  await p.goto(base + "showroom/", { waitUntil: "networkidle" });
  const ornek = [tumu.findIndex((i) => i.views.length > 2), tumu.findIndex((i) => i.kind === "kesim" && i.views.length === 1), tumu.findIndex((i) => i.kind === "foto")].filter((i) => i >= 0);
  for (const i of ornek) {
    const it = tumu[i];
    await p.evaluate((i) => document.querySelector("[data-sx]")._sx.go(i, true), i); await settle(p);
    await p.click("[data-sx-open]"); await p.waitForTimeout(300);
    const mid = await st(p);
    await settle(p); await p.waitForTimeout(100);
    const g = await p.evaluate((i) => {
      const el = document.querySelector(`[data-sx-item='${i}']`).getBoundingClientRect(), pl = document.querySelector("[data-sx-plinth] img").getBoundingClientRect();
      return { gap: Math.abs(el.bottom - (pl.top + pl.height * 0.125)), pl: +getComputedStyle(document.querySelector("[data-sx-plinth]")).opacity, price: document.querySelector("[data-sx-p-price]").textContent.trim(), shop: document.querySelector("[data-sx-p-shop]").href, views: document.querySelectorAll("[data-sx-view]").length, viewsHidden: getComputedStyle(document.querySelector(".sx-views")).display === "none" };
    }, i);
    const kat = products.find((x) => x.slug === it.slug);
    ok(mid.d > 0.05 && mid.d < 0.95 && g.pl === 1 && g.gap < 6, `${it.kind}/${it.views.length} açı · ${it.slug}: kaide girer, ürün kaideye oturur (fark ${g.gap.toFixed(1)} px)`);
    ok(kat.shopierUrl ? g.shop === kat.shopierUrl : /instagram\.com/.test(g.shop), `${it.slug}: satın alma bağlantısı katalogdaki gibi (${kat.shopierUrl ? "Shopier ürünü" : "Instagram"})`);
    ok(kat.price == null ? !/\d+[.,]?\d*\s*TL|₺/.test(g.price) : g.price.length > 0, `${it.slug}: fiyat uydurulmuyor ("${g.price}")`);
    if (it.views.length > 1) {
      ok(g.views === it.views.length && !g.viewsHidden, `${it.slug}: ${it.views.length} gerçek açı düğmesi`);
      const srcs = [];
      for (let v = 0; v < it.views.length; v++) { await p.click(`[data-sx-view='${v}']`); await p.waitForTimeout(80); srcs.push(await p.evaluate((i) => { const x = document.querySelector("[data-sx]")._sx.items[i]; const im = x.imgs[x.view]; return (im.currentSrc || im.src).replace(/-\d+\.webp.*/, ""); }, i)); }
      ok(srcs.every((s, v) => s.endsWith(`/assets/showroom/${it.slug}/aci-${v + 1}`)), `${it.slug}: açılar doğru sırada, kendi dosyaları`);
    } else ok(g.viewsHidden, `${it.slug}: tek görünüm, açı düğmesi yok (açı üretilmez)`);
    await p.keyboard.press("Escape"); await settle(p);
  }
  ok(!errors.length, `konsol ve ağ hatası yok ${errors.slice(0, 3).join(" | ")}`);
  await p.close();

  // 2. Telefon ve iPad: her koleksiyon sayfası, ilk/son ürün, detay, taşma
  for (const [name, opts] of [["iphone-15", devices["iPhone 15"]], ["ipad-dikey", devices["iPad (gen 7)"]], ["ipad-yatay", devices["iPad (gen 7) landscape"]]]) {
    console.log(name);
    const q = await b.newPage(opts);
    const e2 = []; q.on("pageerror", (e) => e2.push(e.message)); q.on("response", (r) => r.status() >= 400 && e2.push(`${r.status()} ${r.url()}`));
    let tasma = false, sorun = [];
    for (const sayfa of filtre) {
      await q.goto(base + sayfa.href.slice(1), { waitUntil: "networkidle" });
      tasma = tasma || (await q.evaluate(() => document.documentElement.scrollWidth > innerWidth));
      const n = (await st(q)).n;
      for (const i of [0, n - 1]) {
        await q.evaluate((i) => document.querySelector("[data-sx]")._sx.go(i, true), i); await settle(q);
        const r = await q.evaluate(() => { const nm = document.querySelector("[data-sx-name]").getBoundingClientRect(); return { inside: nm.left >= 0 && nm.right <= innerWidth, filtre: [...document.querySelectorAll(".sx-filtre a")].every((a) => a.getBoundingClientRect().height >= 40) }; });
        if (!r.inside || !r.filtre) sorun.push(`${sayfa.href}#${i}`);
      }
    }
    ok(!tasma && !sorun.length, `bütün koleksiyon sayfaları: taşma yok, ad ekranda, filtreler dokunmaya uygun ${sorun.join(" ")}`);
    await q.goto(base + "showroom/", { waitUntil: "networkidle" });
    await q.click("[data-sx-open]"); await settle(q); await q.waitForTimeout(100);
    const g = await q.evaluate(() => { const c = document.querySelector("[data-sx]")._sx.center(); const el = document.querySelector(`[data-sx-item='${c}']`).getBoundingClientRect(), panel = document.querySelector("[data-sx-panel]").getBoundingClientRect(); return { cakisma: !(el.bottom <= panel.top || el.top >= panel.bottom || el.right <= panel.left || el.left >= panel.right), ust: el.top < 40 }; });
    ok(!g.cakisma && !g.ust, "detayda ürün bilgi paneli ve başlıkla çakışmıyor");
    ok(!e2.length, `sayfa ve ağ hatası yok ${e2.slice(0, 2).join(" | ")}`);
    await q.close();
  }
  await b.close(); server.close();
  console.log(fails ? `${fails} kontrol başarısız.` : "Tüm testler geçti.");
  process.exit(fails ? 1 : 0);
})();
