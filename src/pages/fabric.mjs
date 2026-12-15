// Hareketli kumaş deneyimi prototipi (/kumas/): yalnızca KUMAS=1 ile derlenir, yayına ve site haritasına girmez (noindex).
// Yapı (sahibin talimatı): kumaş sahnesi → marka hikâyesi → koleksiyon girişi → ürün koleksiyonu → editoryal → alt bilgi.
// Marka hikâyesi ve editoryal bölümler sitenin mevcut, onaylı metin ve bileşenleridir; yeni metin uydurulmaz.
import { layout } from "../layout.mjs";
import { fabricHero } from "../components/fabric-hero.mjs";
import { aboutSection } from "../components/about.mjs";
import { presentationSection } from "../components/presentation.mjs";
import { modelCarousel } from "../components/carousel.mjs";
import { icon } from "../components/icons.mjs";

export function fabricPage({ css, js, products, media }) {
  return layout({
    root: "../",
    path: "kumas/",
    noindex: true,
    title: "Kumaş deneyimi prototipi | CASE DE LUEVRA",
    description: "CASE DE LUEVRA ana sayfa prototipi: hareketli şampanya saten ve bordo kadife sahnesi.",
    css,
    js,
    main: `${fabricHero({ root: "../" })}
${aboutSection()}
<section class="kumas-giris" aria-labelledby="kumas-giris-baslik">
  <h2 id="kumas-giris-baslik">KOLEKSİYON</h2>
  <p>Her detayda zarafet.</p>
</section>
<div class="home-products"><div class="container">
${modelCarousel(products, media, { base: "../urunler/" }).replace('<h2 class="section-rule c3d__title" id="c3d-title"><span>Modeline Göre Keşfet</span></h2>', "").replace('aria-labelledby="c3d-title"', 'aria-labelledby="kumas-giris-baslik"')}
<p class="home-products__all"><a class="btn btn--outline" href="../urunler/">Tüm koleksiyon sayfası ${icon("arrowRight")}</a></p>
</div></div>
${presentationSection()}`,
  });
}
