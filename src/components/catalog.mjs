// Katalog ve ürün detay sayfası bileşenleri.
import { sepeteEkle } from "./sepet.mjs";
import { SHOPIER_STORE, site } from "../data/site.mjs";
import { collections, collectionOf } from "../data/catalog.mjs";
import { esc, ext, urunLink, urunLinkNot } from "./util.mjs";
import { icon } from "./icons.mjs";
import { monogram } from "./monogram.mjs";

export const PRODUCTS = "assets/products";
export const tl = (n) => `${new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(n)} TL`;

export function stockBadge(p) {
  if (p.stock === "in") return `<span class="stock stock--in">Stokta</span>`;
  if (p.stock === "out") return `<span class="stock stock--out">Tükendi</span>`;
  return "";
}

// Tedarikçi kataloğundan eklenen, Shopier'de henüz satışta olmayan ürün (fiyatı ve bağlantısı yok)
/** Ürün adı (müşteriye görünen ad; tedarikçi kodu içermez). */
export const nameHtml = (p) => esc(p.name);

export const notListed = (p) => p.source === "iqase" && !p.shopierUrl;

export function priceHtml(p, cls = "") {
  if (p.price == null && notListed(p)) return `<p class="price price--unknown ${cls}">Shopier’e yakında</p>`;
  if (p.price == null) return `<p class="price price--unknown ${cls}">Fiyat Shopier’de</p>`;
  const old = p.oldPrice != null ? `<s class="price__old"><span class="sr-only">Eski fiyat: </span>${tl(p.oldPrice)}</s> ` : "";
  return `<p class="price ${cls}">${old}<span class="price__now">${tl(p.price)}</span></p>`;
}

/** Ürün fotoğrafı (AVIF/WebP/JPEG) ya da fotoğraf yoksa marka yer tutucusu. */
export function productImage(p, photo, { sizes, eager = false, cls = "" } = {}) {
  if (!photo) {
    return `<div class="ph ${cls}" role="img" aria-label="${esc(p.name)}: ürün fotoğrafı yakında">${monogram("ph__mono")}<span class="ph__text">Fotoğraf yakında</span></div>`;
  }
  if (photo.remote) {
    // Shopier fotoğrafı (sahibin kendi çekimi, cdn.shopier.app): tek kaynak, kare kadrajda
    return `<picture class="${cls}"><img src="${esc(photo.remote)}" width="${photo.size[0]}" height="${photo.size[1]}" alt="${esc(p.fullName || p.name)}${photo.alt ? `, ${esc(photo.alt)}` : ""}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" referrerpolicy="no-referrer"></picture>`;
  }
  const base = `${PRODUCTS}/${p.slug}/photos/${photo.name}`;
  const set = (e) => photo.widths.map((w) => `${base}-${w}.${e} ${w}w`).join(", ");
  const fallback = photo.widths[Math.floor(photo.widths.length / 2)];
  // Kare olmayan fotoğraf (ör. yeni çekimler) kare kartta kırpılmaz: "sigdir" sınıfı ile bütünüyle sığdırılır.
  const kare = Math.abs(photo.size[0] / photo.size[1] - 1) <= 0.02;
  cls = [cls, kare ? "" : "sigdir"].filter(Boolean).join(" ");
  return `<picture class="${cls}">${photo.noAvif ? "" : `<source type="image/avif" srcset="${set("avif")}" sizes="${sizes}">`}<source type="image/webp" srcset="${set("webp")}" sizes="${sizes}"><img src="${base}-${fallback}.jpg" srcset="${set("jpg")}" sizes="${sizes}" width="${photo.size[0]}" height="${photo.size[1]}" alt="${esc(p.name)}${photo.alt ? `, ${esc(photo.alt)}` : ""}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></picture>`;
}

export function productCard(p, media, { headingLevel = 3, base = "" } = {}) {
  const c = collectionOf(p);
  const h = `h${headingLevel}`;
  return `<li class="pcard${p.stock === "out" ? " pcard--out" : ""}${p.source === "iqase" && !p.yeniFoto ? " pcard--studio" : ""}" data-collection="${c.id}" data-name="${esc(p.name.toLocaleLowerCase("tr"))}"${p.code ? ` data-ara="${esc(`${p.name} ${p.code}`.toLocaleLowerCase("tr"))}"` : ""} data-price="${p.price ?? ""}">
  <a class="pcard__link" ${urunLink(p, base)}>
    <span class="pcard__media">${productImage(p, media.photos[0], { sizes: "(max-width: 340px) calc(100vw - 40px), (max-width: 560px) calc(50vw - 26px), (max-width: 1000px) 45vw, 300px" })}${stockBadge(p)}${media.spin ? `<span class="pcard__360">360°</span>` : ""}</span>
    <span class="pcard__body">
      <span class="pcard__collection">${esc(c.label)}</span>
      <${h} class="pcard__name">${nameHtml(p)}</${h}>
      ${priceHtml(p, "pcard__price").replace(/<p /, "<span ").replace(/<\/p>$/, "</span>")}
      <span class="pcard__cta">${p.source === "shopier" ? `Shopier’de Satın Al ${icon("arrowUpRight")}` : `Detayları incele ${icon("arrowRight")}`}</span>${urunLinkNot(p)}
    </span><span class="isik" aria-hidden="true"></span>
  </a>${sepeteEkle(p, "pcard__sepet")}
</li>`;
}

export function catalogToolbar(products) {
  const count = (id) => products.filter((p) => p.collection === id).length;
  const anyPrice = products.some((p) => p.price != null);
  const chips = [{ id: "all", label: "Tümü", n: products.length }, ...collections.filter((c) => count(c.id)).map((c) => ({ id: c.id, label: c.label, n: count(c.id) }))]
    .map((c, i) => `<button type="button" class="chip" data-filter="${c.id}" aria-pressed="${i === 0}">${esc(c.label)} <span class="chip__n">${c.n}</span></button>`)
    .join("");
  return `<div class="toolbar" data-toolbar hidden>
  <div class="toolbar__chips" role="group" aria-label="Koleksiyon filtresi">${chips}</div>
  <div class="toolbar__tools">
    <label class="field field--search"><span class="sr-only">Ürün ara</span>${icon("search")}<input type="search" name="q" placeholder="Ürün ara" autocomplete="off" enterkeyhint="search"></label>
    <label class="field field--sort"><span class="sr-only">Sırala</span>
      <select name="sort"${anyPrice ? "" : ' disabled title="Fiyatlar doğrulandığında açılır"'}>
        <option value="default">Önerilen</option>
        <option value="price-asc">Fiyat: artan</option>
        <option value="price-desc">Fiyat: azalan</option>
      </select>${icon("chevronDown")}
    </label>
  </div>
  <p class="toolbar__status" role="status" aria-live="polite"></p>
</div>`;
}

/** Sipariş düğmesi: ürün sayfası → doğrudan; tükendi → devre dışı; bağlantı yok → mağaza. */
export function orderButton(p) {
  if (p.stock === "out")
    return `<button class="btn btn--cream order-btn" type="button" disabled>${icon("bag")}<span>Tükendi</span></button><p class="order-note">Bu ürün şu anda stokta yok.</p>`;
  if (notListed(p))
    return `<a class="btn btn--outline order-btn" ${ext(site.instagram.url)}>${icon("bag")}<span>Instagram’dan Bilgi Al</span>${icon("arrowUpRight")}<span class="sr-only"> (yeni sekmede açılır)</span></a><p class="order-note">Bu model henüz Shopier mağazamıza eklenmedi; fiyat ve renk seçenekleri için Instagram’dan ya da <a href="mailto:${site.email}">${site.email}</a> adresinden bize yazın.</p>`;
  if (p.shopierUrl)
    return `<a class="btn btn--cream order-btn" ${ext(p.shopierUrl)}>${icon("bag")}<span>Shopier’de Sipariş Ver</span>${icon("arrowUpRight")}<span class="sr-only"> (yeni sekmede açılır)</span></a><p class="order-note">Ödeme ve teslimat Shopier üzerinden güvenle yapılır.</p>`;
  return `<a class="btn btn--outline order-btn" ${ext(SHOPIER_STORE)}>${icon("bag")}<span>Shopier Mağazasında İncele</span>${icon("arrowUpRight")}<span class="sr-only"> (yeni sekmede açılır)</span></a><p class="order-note">Bu ürünün Shopier bağlantısı yakında eklenecek; şimdilik mağaza sayfasında bulabilirsiniz.</p>`;
}

export function gallery(p, media) {
  const photos = media.photos;
  if (!photos.length) return `<div class="gallery gallery--empty">${productImage(p, null, { cls: "gallery__ph" })}</div>`;
  const slides = photos
    .map((ph, i) => `<li class="gallery__slide" id="foto-${i + 1}"><button class="gallery__zoom" type="button" data-zoom="${i}" aria-label="Fotoğraf ${i + 1}: büyüt">${productImage(p, ph, { sizes: "(max-width: 900px) 100vw, 640px", eager: i === 0 })}</button></li>`)
    .join("");
  const thumbs =
    photos.length > 1
      ? `<ol class="gallery__thumbs">${photos
          .map((ph, i) => `<li><button type="button" data-go="${i}" aria-label="Fotoğraf ${i + 1}"${i === 0 ? ' aria-current="true"' : ""}>${productImage(p, { ...ph, alt: "" }, { sizes: "88px" })}</button></li>`)
          .join("")}</ol>`
      : "";
  // Çerçeve ilk fotoğrafın kendi oranını alır: dikey/yatay fotoğrafın üstünde-altında boş bant kalmaz (kırpma/esnetme yok)
  const [w0, h0] = photos[0].size;
  return `<div class="gallery${p.source === "iqase" && !p.yeniFoto ? " gallery--studio" : ""}" data-gallery style="--ar:${w0}/${h0};--arn:${(w0 / h0).toFixed(4)}">
  <div class="gallery__frame"><ol class="gallery__track" tabindex="0" aria-label="${esc(p.name)} fotoğrafları">${slides}</ol></div>
  ${photos.length > 1 ? `<div class="gallery__nav"><button type="button" data-step="-1" aria-label="Önceki fotoğraf">${icon("arrowRight", "flip")}</button><span class="gallery__count" aria-hidden="true"><span data-index>1</span> / ${photos.length}</span><button type="button" data-step="1" aria-label="Sonraki fotoğraf">${icon("arrowRight")}</button></div>` : ""}
  ${thumbs}
</div>`;
}

/** 360° alanı: kareler varsa görüntüleyici, yoksa "yakında". Tek fotoğrafı döndürüp 360° gibi göstermez. */
export function spinSection(p, media) {
  const s = media.spin;
  if (!s) {
    return `<section class="spin-section" aria-labelledby="spin-title">
  <h2 class="eyebrow spin-section__title" id="spin-title">360° ÜRÜN İNCELEME</h2>
  <div class="spin-soon">${monogram("spin-soon__mono")}<p class="spin-soon__head">Yakında</p><p class="spin-soon__text">Bu ürünün 360 derece çekimi hazırlanıyor. O zamana kadar gerçek ürün fotoğraflarını inceleyebilirsiniz.</p></div>
</section>`;
  }
  const base = `${PRODUCTS}/${p.slug}/360/`;
  return `<section class="spin-section" aria-labelledby="spin-title">
  <h2 class="eyebrow spin-section__title" id="spin-title">360° ÜRÜN İNCELEME</h2>
  <div class="spin" data-spin data-base="${base}" data-frames="${s.frames}" data-w="${s.size[0]}" data-h="${s.size[1]}"${s.small ? ' data-small="sm/"' : ""} style="aspect-ratio:${s.size[0]}/${s.size[1]}">
    <div class="spin__stage" tabindex="0" role="img" aria-roledescription="360 derece görüntüleyici" aria-label="${esc(p.name)}, 360 derece. Döndürmek için sürükleyin ya da ok tuşlarını kullanın.">
      <img class="spin__poster" src="${base}${s.small ? "sm/" : ""}frame-001.webp" width="${s.size[0]}" height="${s.size[1]}" alt="" loading="lazy" decoding="async">
      <canvas class="spin__canvas" aria-hidden="true"></canvas>
    </div>
    <div class="spin__progress" aria-hidden="true"><span></span></div>
    <p class="sr-only" aria-live="polite" data-spin-status></p>
    <div class="spin__controls">
      <button type="button" data-act="prev" aria-label="Sola döndür">${icon("rotateLeft")}</button>
      <button type="button" data-act="zoom-out" aria-label="Uzaklaştır">${icon("minus")}</button>
      <span class="spin__hint">${icon("drag")} Sürükleyerek döndürün</span>
      <button type="button" data-act="zoom-in" aria-label="Yakınlaştır">${icon("plus")}</button>
      <button type="button" data-act="next" aria-label="Sağa döndür">${icon("rotateRight")}</button>
    </div>
  </div>
</section>`;
}

/** Filtre çubuğu + koleksiyon grupları (katalog sayfası ve ana sayfa). base: ürün bağlantılarının öneki. */
export function catalogBlock(products, media, { base = "", headingLevel = 2 } = {}) {
  const h = `h${headingLevel}`;
  const groups = collections
    .filter((c) => products.some((p) => p.collection === c.id))
    .map((c) => {
      const items = products.filter((p) => p.collection === c.id);
      return `<section class="cgroup" data-group="${c.id}" aria-labelledby="g-${c.id}">
  <${h} class="section-rule cgroup__title" id="g-${c.id}"><span>${esc(c.label)}</span></${h}>
  <ul class="pgrid">${items.map((p) => productCard(p, media[p.slug], { headingLevel: headingLevel + 1, base })).join("")}</ul>
</section>`;
    })
    .join("\n");
  return `${catalogToolbar(products)}
  <div class="catalog__groups" data-groups>
${groups}
  </div>
  <p class="catalog__empty" data-empty hidden>Aramanızla eşleşen ürün bulunamadı.</p>`;
}
