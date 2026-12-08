#!/usr/bin/env node
// Siteyi derler: src/ -> dist/. Bağımlılık yok (Node 20+).
// Kullanım: node tools/build.mjs   (yayın adresi için: SITE_URL=https://... node tools/build.mjs)
import { readFile, writeFile, mkdir, cp, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { page } from "../src/page.mjs";
import { monogramFavicon } from "../src/components/monogram.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "src");
const DIST = join(ROOT, "dist");

// Bileşen sırasıyla CSS dosyaları.
const STYLES = ["tokens", "base", "header", "hero", "features", "collections", "order-steps", "shopier-banner", "footer"];

const minifyCss = (s) =>
  s
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s+/g, " ")
    .replace(/\s*([{}:;,>])\s*/g, "$1")
    .replace(/;}/g, "}")
    // "and (" gibi medya sorgularındaki boşluklar korunur
    .replace(/\band\(/g, "and (")
    .trim();

const css = minifyCss((await Promise.all(STYLES.map((n) => readFile(join(SRC, "styles", `${n}.css`), "utf8")))).join("\n"));
const js = (await readFile(join(SRC, "menu.js"), "utf8")).replace(/^\s*\/\/.*$/gm, "").replace(/\n\s*/g, "\n").trim();

await rm(DIST, { recursive: true, force: true });
await mkdir(join(DIST, "assets"), { recursive: true });
await cp(join(SRC, "assets", "fonts"), join(DIST, "assets", "fonts"), { recursive: true });
await cp(join(SRC, "assets", "img"), join(DIST, "assets", "img"), { recursive: true });
await cp(join(SRC, "assets", "apple-touch-icon.png"), join(DIST, "assets", "apple-touch-icon.png"));
await writeFile(join(DIST, "assets", "favicon.svg"), monogramFavicon());
await cp(join(SRC, "static"), DIST, { recursive: true });

const html = page({ css, js });
await writeFile(join(DIST, "index.html"), html);
console.log(`dist/index.html  ${(Buffer.byteLength(html) / 1024).toFixed(1)} KB (CSS ${(css.length / 1024).toFixed(1)} KB satır içi)`);
