// Kart teslimi prototipi (/deneyim/): yalnızca DENEYIM=1 ile derlenir, yayına ve site haritasına girmez (noindex).
// Stride mimarisinin dürüst 2B uyarlaması: hero çerçevesindeki ürün görseli, aşağıdaki vitrinde KENDİ kartındaki
// aynı <img> öğesidir. Kaydırma ilerlemesine göre o öğeye FLIP dönüşümü uygulanır (scripts/deneyim.js); görsel
// yeniden oluşturulmaz, döndürülmez, 3B gibi gösterilmez. JS yoksa veya azaltılmış harekette sayfa durağan ve eksiksizdir.
// Tasarım planı: docs/CASE_DE_LUEVRA_IMPLEMENTATION_PLAN.md §2 E, design/scrollcraft/builds/luevra-urun-yolculugu/BRIEF.md.
import { layout } from "../layout.mjs";
import { collectionOf } from "../data/catalog.mjs";
import { productCard, productImage, orderButton } from "../components/catalog.mjs";
import { esc } from "../components/util.mjs";

export const EXPERIENCE_SLUG = "cognac-brown-leather-pouch";

export function experiencePage({ css, js, products, media }) {
  const hero = products.find((p) => p.slug === EXPERIENCE_SLUG);
  const c = collectionOf(hero);
  const others = products.filter((p) => p.collection === hero.collection && p.slug !== hero.slug).slice(0, 3);
  // Hedef kart, hero çerçevesinin altındaki sağ sütunda: görselin yolu dikey kalır, metinlerin üstünden geçmez.
  const row = [...others, hero];
  const cards = row.map((p) => productCard(p, media[p.slug], { base: "../urunler/" }).replace(`<li class="pcard`, `<li${p === hero ? ' data-teslim-hedef' : ""} class="pcard`)).join("\n");
  return layout({
    root: "../",
    path: "deneyim/",
    noindex: true,
    title: `${hero.name} | Deneyim prototipi | CASE DE LUEVRA`,
    description: "CASE DE LUEVRA ürün sunumu prototipi: ürün, kaydırdıkça kendi kartına yerleşir.",
    css,
    js,
    main: `<section class="teslim" aria-labelledby="teslim-title" data-teslim>
  <div class="teslim__hero container">
    <div class="teslim__metin">
      <p class="teslim__model">${esc(c.label)}</p>
      <h1 class="teslim__ad" id="teslim-title">${esc(hero.name)}</h1>
      <p class="teslim__not">Aşağı kaydırın: ürün vitrindeki kendi yerine geçer.</p>
      <div class="teslim__eylem">${orderButton(hero)}</div>
    </div>
    <div class="teslim__cerceve" data-teslim-baslangic aria-hidden="true">
      <span class="teslim__sabit">${productImage(hero, media[hero.slug].photos[0], { sizes: "(max-width: 700px) 80vw, 440px", eager: true })}</span>
    </div>
  </div>
  <div class="teslim__vitrin container">
    <h2 class="teslim__baslik">${esc(c.device)} için kılıflar</h2>
    <ul class="pgrid teslim__kartlar" role="list">
${cards}
    </ul>
    <p class="teslim__ara">Her kılıf, uyumlu olduğu cihazın vitrininde durur. Bu sayfa bir prototiptir; yalnızca doğrulanmış ürün bilgisi gösterilir.</p>
  </div>
</section>`,
  });
}
