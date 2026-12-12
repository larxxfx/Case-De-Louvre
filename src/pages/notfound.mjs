import { layout } from "../layout.mjs";

// 404: bulunamayan adresler. Kök "/" mutlak: sayfa her derinlikte sunulabilir.
export function notFoundPage({ css, js }) {
  return layout({
    root: "/",
    path: null,
    current: "",
    title: "Sayfa bulunamadı | Case De Louvre",
    description: "Aradığınız sayfa bulunamadı. Case De Louvre koleksiyonuna göz atın.",
    css,
    js,
    noindex: true,
    main: `<section class="page-hero" aria-labelledby="page-title">
  <p class="eyebrow page-hero__eyebrow">404</p>
  <h1 class="page-hero__title" id="page-title" style="font-size:clamp(28px,4.6vw,66px)">SAYFA BULUNAMADI</h1>
  <p class="page-hero__sub">Aradığınız sayfa taşınmış ya da kaldırılmış olabilir.</p>
  <p class="page-hero__sub"><a href="/urunler/" style="text-decoration:underline">Koleksiyona göz atın</a> · <a href="/magaza/" style="text-decoration:underline">Mağaza</a></p>
</section>`,
  });
}
