#!/usr/bin/env node
// Erişilebilirlik taraması: axe-core (WCAG 2.0/2.1/2.2 A ve AA kuralları), tüm sayfalar × iPhone 15 ve masaüstü.
// Tek bir ihlal testi düşürür. Kurulum: npm install --no-save playwright@1 axe-core@4.14.1 (ikisi tek komutta) ; önce: node tools/build.mjs
// Not: otomatik tarama sorunların yalnızca bir kısmını bulur; klavye ve ekran okuyucu denetiminin yerine geçmez.
const http = require("node:http"), fs = require("node:fs"), path = require("node:path");
const { chromium, devices } = require("playwright");
let AXE;
try { AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8"); }
catch { console.error("axe-core bulunamadı: npm install --no-save playwright@1 axe-core@4.14.1"); process.exit(1); }
const DIST = path.join(__dirname, "..", "dist");
const T = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".webp": "image/webp", ".avif": "image/avif", ".woff2": "font/woff2", ".png": "image/png" };
const server = http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split("?")[0]); if (u.endsWith("/")) u += "index.html";
  const f = path.join(DIST, u);
  if (!f.startsWith(DIST) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});
const slugs = fs.readdirSync(path.join(DIST, "urunler")).filter((d) => fs.existsSync(path.join(DIST, "urunler", d, "index.html")));
const PAGES = ["", "magaza/", "urunler/", "404.html", ...(fs.existsSync(path.join(DIST, "deneyim")) ? ["deneyim/"] : []), ...slugs.map((s) => `urunler/${s}/`)];
const VIEWS = [["iphone-15", devices["iPhone 15"]], ["masaustu", { viewport: { width: 1440, height: 900 } }]];
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

server.listen(0, async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let fails = 0;
  try {
    for (const [name, opts] of VIEWS) {
      const ctx = await browser.newContext({ ...opts, reducedMotion: "reduce" });
      for (const url of PAGES) {
        const p = await ctx.newPage();
        await p.goto(base + url, { waitUntil: "networkidle" });
        await p.addScriptTag({ content: AXE });
        const v = await p.evaluate(async (tags) => (await axe.run(document, { runOnly: { type: "tag", values: tags } })).violations.map((x) => ({ id: x.id, impact: x.impact, help: x.help, nodes: x.nodes.slice(0, 3).map((n) => n.target.join(" ")) })), TAGS);
        if (v.length) { fails += v.length; console.log(`  ✗ ${name} /${url}`); for (const x of v) console.log(`      ${x.impact} ${x.id}: ${x.help} → ${x.nodes.join(" | ")}`); }
        await p.close();
      }
      console.log(`${name}: ${PAGES.length} sayfa tarandı`);
      await ctx.close();
    }
  } catch (e) { fails++; console.error(e); }
  finally { await browser.close(); server.close(); }
  console.log(fails ? `${fails} erişilebilirlik ihlali` : "Erişilebilirlik taraması geçti (axe WCAG 2.2 AA: 0 ihlal).");
  process.exit(fails ? 1 : 0);
});
