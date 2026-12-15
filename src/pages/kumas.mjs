import { layout } from "../layout.mjs";
import { fabricBg } from "../components/fabric.mjs";

// Kumaş sahneleri önizlemesi (/kumas/): ortak kumaş arka planının (src/components/fabric.mjs) sayfa ayarları tam ekran,
// sahibin incelemesi için. Yalnızca önizleme derlemesinde (main dışındaki dallar) ya da KUMAS=1 ile üretilir; noindex.
const SAHNELER = [
  ["anagiris", "Ana giriş", "Geniş, ağır kıvrımlar; kıvrım sırtlarında gezen şampanya ışığı."],
  ["katalog", "Katalog", "Daha sakin ve düşük kontrastlı; ürün kartları öne çıkar."],
  ["showroom", "Showroom", "Ürünleri öne çıkaran koyu sahne; aynalanmış kesit."],
  ["urun", "Ürün detayı", "Koyu, sakin yüzey ve döngü boyunca çok yavaş yakınlaşma."],
  ["yilbasi", "Yılbaşı", "Sıcak altın ışık ve ince, seyrek kar."],
  ["koleksiyon", "Özel koleksiyon", "Sık kıvrımlar ve belirgin dokuma."],
  ["hakkimizda", "Hakkımızda", "Işıklı sırtın yakın kesiti, çok yavaş."],
  ["iletisim", "İletişim", "Alt kıvrımın yakın kesiti, en sakin sahne."],
];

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
${SAHNELER.map(([id, ad, not], i) => `  <section class="ks__sahne" aria-labelledby="ks-${id}">
    ${fabricBg(id, { eager: i === 0 })}
    <div class="ks__metin"><p class="ks__no">${String(i + 1).padStart(2, "0")} · ${id}</p><h2 id="ks-${id}">${ad}</h2><p>${not}</p></div>
  </section>`).join("\n")}
  <p class="ks__not">Önizleme: aynı kumaş fotoğrafı her sayfada farklı kesit, odak noktası, ışık ve hızla çalışır. Azaltılmış harekette ve WebGL olmayan cihazlarda durağan fotoğraf görünür.</p>
</div>`,
  });
}
