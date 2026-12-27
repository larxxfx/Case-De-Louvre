import { order } from "../data/site.mjs";
import { esc } from "./util.mjs";
import { icon } from "./icons.mjs";
import { fabricBg } from "./fabric.mjs";

// "Nasıl sipariş veririm?" üç adım (21 Aralık 2026, sahibin notu "daha kaliteli olsun"): her adım kemerli, altın
// çerçeveli bir kart; büyük italik numara, çift halkalı ikon, adın altında kısa açıklama. Adımlar arasında zambak bağlantı.
export function orderStepsSection() {
  const steps = order.steps
    .map(
      (s, i) => `<li class="step">${i ? `<span class="step__bag" aria-hidden="true">${icon("fleur")}</span>` : ""}<span class="step__no" aria-hidden="true">${esc(s.no)}</span><span class="step__icon">${icon(s.icon)}</span><h3 class="step__baslik">${esc(s.title)}</h3><p class="step__text">${esc(s.text)}</p></li>`,
    )
    .join("");
  // 21 Aralık 2026 (sahibin notu): arkada hareketli kumaş, üstünde kumaşla birlikte yağan kar (kumas-video.js "siparis").
  return `<section class="order" id="siparis" aria-labelledby="order-title">
  ${fabricBg("siparis", { fps: 30 })}
  <div class="container">
    <p class="order__fleur" aria-hidden="true">${icon("fleur")}</p>
    <h2 class="eyebrow order__title" id="order-title">${esc(order.title)}</h2>
    <p class="order__text">${esc(order.text)}</p>
    <ol class="order__steps">${steps}</ol>
  </div>
</section>`;
}
