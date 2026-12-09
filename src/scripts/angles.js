// Teşhir ürünü açı görüntüleyicisi: yalnızca gerçek fotoğraflar arasında geçiş (ara açı üretmez).
(function () {
  var open = document.querySelector("[data-angles-open]");
  var dlg = document.querySelector("dialog.angles");
  if (!open || !dlg || !dlg.showModal) { if (open) open.hidden = true; return; }
  var imgs = dlg.querySelectorAll(".angles__img"), labels = dlg.querySelectorAll(".angles__label span");
  var stage = dlg.querySelector(".angles__stage"), i = 0, x0 = null;
  function show(k) {
    i = (k + imgs.length) % imgs.length;
    imgs.forEach(function (el, j) { el.classList.toggle("is-on", j === i); });
    labels.forEach(function (el, j) { el.classList.toggle("is-on", j === i); });
  }
  open.addEventListener("click", function () { dlg.showModal(); stage.focus(); });
  dlg.querySelector("[data-angles-close]").addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.querySelectorAll("[data-angle]").forEach(function (b) { b.addEventListener("click", function () { show(i + +b.dataset.angle); }); });
  stage.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight") show(i + 1); else if (e.key === "ArrowLeft") show(i - 1); else return;
    e.preventDefault();
  });
  stage.addEventListener("pointerdown", function (e) { x0 = e.clientX; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener("pointermove", function (e) {
    if (x0 === null) return;
    var dx = e.clientX - x0;
    if (Math.abs(dx) > 50) { show(i + (dx < 0 ? 1 : -1)); x0 = e.clientX; }
  });
  ["pointerup", "pointercancel"].forEach(function (t) { stage.addEventListener(t, function () { x0 = null; }); });
})();
