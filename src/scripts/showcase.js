// Ana sayfa vitrini: gerçek ürün katmanını kaide görselindeki noktaya yerleştirir.
// Kaide görseli object-fit: cover ile kırpıldığından konum, görselin ekrandaki gerçek
// yerleşimi (ölçek + object-position) üzerinden hesaplanır. Görüntüleyici (viewer360.js) bundan sonra başlar.
(function () {
  var box = document.querySelector("[data-showcase]");
  if (!box) return;
  var stage = box.parentElement;
  var img = stage.querySelector(".stage__photo img");
  var A = JSON.parse(box.dataset.anchor), ratio = +box.dataset.ratio;
  var mq = window.matchMedia("(max-width: 900px)");
  function pct(v, free) { return /%$/.test(v) ? (parseFloat(v) / 100) * free : parseFloat(v) || 0; }
  function place() {
    var a = mq.matches ? A.mobile : A.desktop;
    var r = img.getBoundingClientRect(), p = stage.getBoundingClientRect();
    if (!r.width) return;
    var s = Math.max(r.width / a.w, r.height / a.h);
    var pos = getComputedStyle(img).objectPosition.split(" ");
    var ox = pct(pos[0], r.width - a.w * s), oy = pct(pos[1] || "50%", r.height - a.h * s);
    var h = A.height * s, w = h * ratio;
    var cx = r.left - p.left + ox + a.x * s, by = r.top - p.top + oy + a.y * s;
    box.style.width = w + "px";
    box.style.height = h + "px";
    box.style.left = cx - w / 2 + "px";
    box.style.top = by - h + "px";
    box.hidden = false;
  }
  place();
  img.addEventListener("load", place);
  if ("ResizeObserver" in window) new ResizeObserver(place).observe(img);
  else window.addEventListener("resize", place);
  if (mq.addEventListener) mq.addEventListener("change", place);
})();
