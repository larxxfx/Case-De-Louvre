import { layout } from "../layout.mjs";

// Kumaş sahneleri önizlemesi (/kumas/): yaşayan kumaş motorunun (src/scripts/kumas-gl.js) sahne ayarları tam ekran,
// sahibin incelemesi için. Yalnızca önizleme derlemesinde (main dışındaki dallar) ya da KUMAS=1 ile üretilir; noindex.
// Doku: sahibin bordo kadife fotoğrafı (tools/prepare_kumas_gl.py). WebGL yoksa aynı fotoğraf durağan görünür.
const SAHNELER = [
  ["anagiris", "A · Ana giriş", "Derin bordo kadife, geniş ve ağır kıvrımlar, yavaş akış, kıvrım sırtlarında gezen şampanya ışığı."],
  ["katalog", "B · Katalog girişi", "Daha karanlık ve sakin yüzey, düşük genlik: üstündeki ürün ve yazılar öne çıkar."],
  ["yilbasi", "C · Yılbaşı", "Bordo kadife, sıcak altın ışık ve ince, seyrek kar."],
  ["koleksiyon", "D · Özel koleksiyon", "Farklı kompozisyon (dokunun aynalanmış yakın kesiti), daha sık kıvrımlar ve belirgin dokuma."],
];
const IMG = "../assets/kumas/kadife";

export function kumasPage({ css, js }) {
  return layout({
    path: "kumas/",
    root: "../",
    bare: true,
    noindex: true,
    title: "Kumaş sahneleri (önizleme) | CASE DE LUEVRA",
    description: "CASE DE LUEVRA yaşayan kumaş sahneleri önizlemesi.",
    css,
    js,
    main: `<div class="ks">
${SAHNELER.map(([id, ad, not]) => `  <section class="ks__sahne" data-kumas="${id}" aria-labelledby="ks-${id}">
    <picture><source type="image/webp" srcset="${IMG}-960.webp 960w, ${IMG}-1600.webp 1600w" sizes="100vw"><img src="${IMG}-1600.jpg" srcset="${IMG}-960.jpg 960w, ${IMG}-1600.jpg 1600w" sizes="100vw" alt="" width="1600" height="800" decoding="async"></picture>
    <div class="ks__metin"><h2 id="ks-${id}">${ad}</h2><p>${not}</p></div>
  </section>`).join("\n")}
  <p class="ks__not">Önizleme: yaşayan kumaş motoru. Sahneler ayrı ayrı ayarlanır; aynı fotoğraf farklı kıvrım, ışık ve hızla çalışır. Azaltılmış harekette ve WebGL olmayan cihazlarda durağan fotoğraf görünür.</p>
</div>`,
  });
}
