import { urunKargoDurumu } from "../data/kargo.mjs";
import { sepeteEkle } from "../components/sepet.mjs";
import { fabricBg } from "../components/fabric.mjs";
import { collectionOf } from "../data/catalog.mjs";
import { layout } from "../layout.mjs";
import { site } from "../data/site.mjs";
import { esc } from "../components/util.mjs";
import { icon } from "../components/icons.mjs";
import { season } from "../data/season.mjs";
import { kupDeko } from "../components/season-deco.mjs";
import { gallery, nameHtml, notListed, orderButton, priceHtml, productCard, spinSection, stockBadge } from "../components/catalog.mjs";

// /urunler/<slug>/ — ürün detayı. Yalnızca doğrulanmış bilgi gösterilir.
export function productPage({ css, js, product: p, products, media }) {
  const c = collectionOf(p);
  const m = media[p.slug];
  const related = products.filter((x) => x.collection === p.collection && x.slug !== p.slug).slice(0, 4);
  const first = ["iluma-prime", "iluma-one", "iluma"].includes(c.id);
  const facts = [
    ["Koleksiyon", c.label],
    p.device || c.id !== "aksesuar" ? ["Uyumlu cihaz", p.device || c.device] : null,
    p.source === "iqase" ? ["Uyumluluk", first ? "Tedarikçi ürün adına göre 1. nesil ILUMA içindir; ILUMA i modellerine uyumu doğrulanmadı." : "Tedarikçi ürün adına göre."] : null,
    p.materials ? ["Malzeme", p.materials] : null,
    ["Stok", p.stock === "in" ? "Stokta" : p.stock === "out" ? "Tükendi" : notListed(p) ? "Shopier’e henüz eklenmedi" : "Güncel stok Shopier’de"],
  ].filter(Boolean);
  const desc =
    p.description ||
    (p.source === "shopier"
      ? `${c.id === "aksesuar" ? "CASE DE LUEVRA aksesuar koleksiyonundan." : `${p.device || c.device} ile uyumlu kılıf.`} Sipariş ve ödeme Shopier’deki ürün sayfasında yapılır.`
      : p.source === "iqase"
      ? `${p.name}${c.id === "aksesuar" ? "" : `: ${p.device || c.device} için`}. Fiyat ve renk seçenekleri için bize ulaşın.`
      : `${p.name}, ${c.device} için CASE DE LUEVRA ${c.label} koleksiyonundan bir kılıf.`);
  const ogPhoto = m.photos[0];
  const ogPath = ogPhoto && !ogPhoto.remote ? `assets/products/${p.slug}/photos/${ogPhoto.name}-${ogPhoto.widths.at(-1)}.jpg` : null;
  const absUrl = (x) => (site.url ? new URL(x, site.url).href : null);
  const gorselUrl = ogPhoto?.remote || (ogPath && absUrl(ogPath));
  return layout({
    root: "../../",
    path: `urunler/${p.slug}/`,
    current: "urunler",
    title: `${p.name} | ${c.label} | CASE DE LUEVRA`,
    description: desc.slice(0, 160),
    css,
    js,
    ...(ogPath ? { ogImage: ogPath, ogSize: ogPhoto.size } : {}),
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Product",
      name: p.name,
      // yalnızca doğrulanmış veriler: sayfa adresi ve sitedeki gerçek ürün fotoğrafı (fiyat yalnızca doğrulanınca, offers'ta)
      ...(absUrl(`urunler/${p.slug}/`) ? { url: absUrl(`urunler/${p.slug}/`) } : {}),
      ...(gorselUrl ? { image: gorselUrl } : {}),
      brand: { "@type": "Brand", name: "CASE DE LUEVRA" },
      category: c.id === "aksesuar" ? "IQOS aksesuarı" : `${c.device} kılıfı`,
      ...(p.description ? { description: p.description } : {}),
      ...(p.price != null && p.shopierUrl
        ? { offers: { "@type": "Offer", price: p.price, priceCurrency: "TRY", url: p.shopierUrl, ...(p.stock ? { availability: p.stock === "in" ? "https://schema.org/InStock" : "https://schema.org/OutOfStock" } : {}) } }
        : {}),
    },
    main: `<div class="${season.aktif ? "kup-alan kup-alan--sayfa" : ""}">
${kupDeko({ fener: false, ilk: true })}<div class="pdp-sahne">${fabricBg("urun", { eager: true })}<div class="pdp container">
  <nav class="crumbs" aria-label="Sayfa yolu"><ol><li><a href="../../magaza/">Ana Sayfa</a></li><li><a href="../">Ürünler</a></li><li><a href="../#${c.id}">${esc(c.label)}</a></li><li aria-current="page">${esc(p.name)}</li></ol></nav>
  <div class="pdp__grid">
    <div class="pdp__media">${gallery(p, m)}</div>
    <div class="pdp__info">
      <p class="eyebrow pdp__collection">${esc(c.label)}</p>
      <h1 class="pdp__name">${nameHtml(p)}</h1>
      <div class="pdp__price-row">${priceHtml(p, "pdp__price")}${stockBadge(p)}</div>
      <p class="pdp__kargo${urunKargoDurumu(p.price).ucretsiz ? " is-ucretsiz" : ""}">${icon("truck")}<span>${urunKargoDurumu(p.price).metin}</span></p>
      <p class="pdp__desc">${esc(desc)}</p>
      <dl class="pdp__facts">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
      <div class="pdp__order">${orderButton(p)}${sepeteEkle(p, "pdp__sepet")}</div>
      <a class="pdp__back" href="../">${icon("arrowRight", "flip")} Tüm koleksiyon</a>
    </div>
  </div>
  ${spinSection(p, m)}
  ${related.length ? `<section class="related" aria-labelledby="related-title"><h2 class="section-rule" id="related-title"><span>AYNI KOLEKSİYONDAN</span></h2><ul class="pgrid pgrid--related">${related.map((r) => productCard(r, media[r.slug], { base: "../" })).join("")}</ul></section>` : ""}
</div>
</div>
</div>
<dialog class="lightbox" data-lightbox aria-label="Büyük fotoğraf"><button class="lightbox__close" type="button" data-close aria-label="Kapat">${icon("close")}</button><div class="lightbox__frame" data-pan><img alt=""></div></dialog>`,
  });
}
