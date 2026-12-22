// Koleksiyon kartlarında derinlik: fareyle kartın üzerinde gezinince kart imleci izleyerek hafifçe eğilir, ışık o yöne kayar.
// Hareket kritik sönümlü bir yayla o anki değerden hedefe gider; imleç çıkınca aynı yoldan düzlüğe döner. Dokunmatik ekranda ve
// azaltılmış hareket tercihinde çalışmaz.
(function () {
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var W = 2 * Math.PI / 0.45; // yanıt süresi 0,45 s, sönüm 1
  Array.prototype.forEach.call(document.querySelectorAll(".card__link"), function (el) {
    var x = 0, y = 0, vx = 0, vy = 0, tx = 0, ty = 0, son = 0, raf = 0;
    function adim(t) {
      var dt = Math.min(0.032, son ? (t - son) / 1000 : 0.016); son = t;
      vx += (W * W * (tx - x) - 2 * W * vx) * dt; x += vx * dt;
      vy += (W * W * (ty - y) - 2 * W * vy) * dt; y += vy * dt;
      el.style.transform = "perspective(900px) rotateX(" + (-y * 4).toFixed(3) + "deg) rotateY(" + (x * 5).toFixed(3) + "deg) translateZ(0)";
      el.style.setProperty("--isik-x", (50 + x * 40).toFixed(1) + "%");
      el.style.setProperty("--isik-y", (50 + y * 40).toFixed(1) + "%");
      if (Math.abs(tx - x) + Math.abs(ty - y) + Math.abs(vx) + Math.abs(vy) < 0.001 && !tx && !ty) { el.style.transform = ""; el.classList.remove("is-yay"); raf = 0; son = 0; return; }
      raf = requestAnimationFrame(adim);
    }
    function surt() { el.classList.add("is-yay"); if (!raf) raf = requestAnimationFrame(adim); }
    el.addEventListener("pointermove", function (e) {
      var r = el.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width * 2 - 1; ty = (e.clientY - r.top) / r.height * 2 - 1;
      el.classList.add("is-derin"); surt();
    });
    el.addEventListener("pointerleave", function () { tx = 0; ty = 0; el.classList.remove("is-derin"); surt(); });
  });
})();
