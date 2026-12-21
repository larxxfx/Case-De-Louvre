import { order } from "../data/site.mjs";
import { esc } from "./util.mjs";
import { icon } from "./icons.mjs";

// "Nasıl sipariş veririm?" üç adım.
export function orderStepsSection() {
  const steps = order.steps
    .map(
      (s) => `<li class="step"><span class="step__icon">${icon(s.icon)}</span><span class="step__no" aria-hidden="true">${esc(s.no)}</span><p class="step__text">${esc(s.text)}</p></li>`,
    )
    .join("");
  return `<section class="order" id="siparis" aria-labelledby="order-title">
  <div class="container">
    <h2 class="eyebrow order__title" id="order-title">${esc(order.title)}</h2>
    <p class="order__text">${esc(order.text)}</p>
    <ol class="order__steps">${steps}</ol>
  </div>
</section>`;
}
