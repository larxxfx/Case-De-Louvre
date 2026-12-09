// Dijital butik kamerası. Tek sürekli mekân: yalnızca .bq-world'ün transform'u değişir (rAF).
// Parmak yukarı/tekerlek: ileri. Parmak sağa: sağdaki vitrinlere döner, sola: soldakilere. Dokunma: ürüne yaklaşma.
(function () {
  var root = document.querySelector("[data-bq]");
  if (!root) return;
  var view = root.querySelector("[data-bq-view]");
  var world = root.querySelector("[data-bq-world]");
  var hint = root.querySelector("[data-bq-hint]");
  var panel = root.querySelector("[data-bq-panel]");
  var stops = [].slice.call(root.querySelectorAll("[data-bq-stop]"));
  var cards = [].slice.call(root.querySelectorAll("[data-bq-card]"));
  var parts = [].slice.call(world.children).map(function (el) {
    return { el: el, z: +el.dataset.bqZ || 0, len: +el.dataset.bqLen || 1, far: false };
  });
  var intro = root.querySelector("[data-bq-intro]");
  var TOTAL = +root.dataset.total, HALF = +root.dataset.half;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var MINZ = -700, MAXZ = TOTAL - 520, MAXYAW = 75;

  // Kamera: göz konumu (x, z) ve bakış açısı (yaw, derece). t* = hedef.
  var cam = { x: 0, z: MINZ, yaw: 0 }, tgt = { x: 0, z: MINZ, yaw: 0 };
  var P = 900, raf = 0, last = 0, focused = null, lastCull = 0;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function measure() {
    var r = view.getBoundingClientRect();
    P = Math.round(1.25 * Math.min(r.width, r.height * 1.05));
    view.style.setProperty("--bq-p", P + "px");
    root.style.setProperty("--bq-top", root.getBoundingClientRect().top + scrollY + "px");
    kick();
  }

  function apply() {
    world.style.transform = "translateZ(" + P + "px) rotateY(" + cam.yaw.toFixed(3) + "deg) translate3d(" + (-cam.x).toFixed(2) + "px,0," + cam.z.toFixed(2) + "px)";
  }

  // Görünmeyecek kadar uzak ya da gözün çok gerisindeki parçalar gizlenir; yakın görseller yüklenir.
  function cull() {
    var ahead = cam.z + 5200, behind = cam.z - (Math.abs(cam.yaw) > 30 ? 1200 : 500);
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i], far = p.z > ahead || p.z + p.len < behind;
      if (far !== p.far) { p.far = far; p.el.classList.toggle("is-far", far); }
    }
    for (var j = 0; j < cards.length; j++) {
      var c = cards[j], cz = +c.dataset.bqZ;
      if (!c._warm && cz < cam.z + 2600 && cz > cam.z - 800) warm(c);
    }
    if (intro) intro.style.opacity = clamp((250 - cam.z - 480) / 380, 0, 1);
    var cur = 0;
    for (var k = 0; k < stops.length; k++) if (cam.z >= +stops[k].dataset.z - 300) cur = k;
    for (var m = 0; m < stops.length; m++) stops[m].setAttribute("aria-current", m === cur ? "true" : "false");
  }
  function warm(card) {
    card._warm = true;
    [].forEach.call(card.querySelectorAll("[data-src],[data-srcset]"), function (el) {
      if (el.dataset.srcset) { el.srcset = el.dataset.srcset; el.removeAttribute("data-srcset"); }
      if (el.dataset.src) { el.src = el.dataset.src; el.removeAttribute("data-src"); }
    });
    var img = card.querySelector("img");
    if (img && img.decode) img.decode().catch(function () {});
  }

  function frame(t) {
    raf = 0;
    var dt = last ? Math.min(64, t - last) : 16;
    last = t;
    var k = reduce ? 1 : 1 - Math.exp(-dt / 140);
    var dz = tgt.z - cam.z, dx = tgt.x - cam.x, dy = tgt.yaw - cam.yaw;
    cam.z += dz * k; cam.x += dx * k; cam.yaw += dy * k;
    var settled = Math.abs(dz) < 0.3 && Math.abs(dx) < 0.3 && Math.abs(dy) < 0.02;
    if (settled) { cam.z = tgt.z; cam.x = tgt.x; cam.yaw = tgt.yaw; }
    apply();
    if (t - lastCull > 120 || settled) { lastCull = t; cull(); }
    if (!settled) raf = requestAnimationFrame(frame);
    else { last = 0; root.dataset.z = Math.round(cam.z); root.dataset.yaw = Math.round(cam.yaw); }
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  function done() { if (hint) hint.classList.add("is-done"); }

  function moveTo(z, yaw, x) {
    tgt.z = clamp(z, MINZ, MAXZ);
    tgt.yaw = clamp(yaw, -90, 90);
    tgt.x = x || 0;
    kick();
  }

  // Ürüne yaklaşma: göz çerçevenin karşısına gelir, duvara döner.
  function focus(card) {
    if (focused) focused.classList.remove("is-active");
    focused = card;
    card.classList.add("is-active");
    var side = +card.dataset.side, cz = +card.dataset.bqZ + 150;
    // Çerçeveye uzaklık ekran boyutuna göre: kart ekranda yaklaşık gerçek boyutunda görünür.
    var dist = clamp(P * 1.1, 380, 2 * HALF - 80);
    moveTo(cz, side * 90, side * (HALF - dist));
    root.querySelector("[data-bq-name]").textContent = card.dataset.name;
    root.querySelector("[data-bq-device]").textContent = "Uyumlu: " + card.dataset.device;
    root.querySelector("[data-bq-open]").href = card.getAttribute("href");
    root.querySelector("[data-bq-buy]").href = card.dataset.shopier;
    panel.hidden = false;
    root.dataset.focus = card.getAttribute("href");
    done();
  }
  function unfocus() {
    if (!focused) return;
    focused.classList.remove("is-active");
    focused = null;
    panel.hidden = true;
    delete root.dataset.focus;
    moveTo(tgt.z, 0, 0);
  }

  // Sürükleme: parmak yukarı = ileri. Bırakınca son hıza göre süzülür.
  var drag = null;
  view.addEventListener("pointerdown", function (e) {
    if (e.button) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: e.timeStamp, vy: 0, vx: 0, moved: false };
  });
  view.addEventListener("pointermove", function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var mx = e.clientX - drag.lx, my = e.clientY - drag.ly, dt = Math.max(1, e.timeStamp - drag.t);
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) {
      drag.moved = true;
      try { view.setPointerCapture(e.pointerId); } catch (_) {}
      if (focused) unfocus();
      done();
    }
    if (!drag.moved) return;
    var speed = 2.4 * (P / 900);
    tgt.z = clamp(tgt.z - my * speed, MINZ, MAXZ);
    tgt.yaw = clamp(tgt.yaw + mx * 0.16, -MAXYAW, MAXYAW);
    drag.vy = 0.8 * drag.vy + 0.2 * (my / dt);
    drag.vx = 0.8 * drag.vx + 0.2 * (mx / dt);
    drag.lx = e.clientX; drag.ly = e.clientY; drag.t = e.timeStamp;
    kick();
  });
  function end(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag;
    drag = null;
    if (d.moved) {
      if (!reduce) {
        tgt.z = clamp(tgt.z - d.vy * 260 * 2.4, MINZ, MAXZ);
        tgt.yaw = clamp(tgt.yaw + d.vx * 90 * 0.16, -MAXYAW, MAXYAW);
      }
      kick();
      view._suppress = true;
      setTimeout(function () { view._suppress = false; }, 0);
    }
  }
  view.addEventListener("pointerup", end);
  view.addEventListener("pointercancel", end);
  view.addEventListener("click", function (e) {
    var card = e.target.closest("[data-bq-card]");
    if (view._suppress) { e.preventDefault(); return; }
    if (!card) return;
    e.preventDefault();
    if (focused === card) location.href = card.getAttribute("href");
    else focus(card);
  });
  view.addEventListener("wheel", function (e) {
    e.preventDefault();
    if (focused) unfocus();
    done();
    var d = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaY;
    tgt.z = clamp(tgt.z + d * 1.4, MINZ, MAXZ);
    if (e.deltaX) tgt.yaw = clamp(tgt.yaw + e.deltaX * 0.08, -MAXYAW, MAXYAW);
    kick();
  }, { passive: false });

  // Klavye: ↑↓ ileri-geri, ←→ bakış, Enter en yakın ürüne yaklaşır / açar, Esc geri.
  view.addEventListener("keydown", function (e) {
    var k = e.key;
    if (k === "ArrowUp" || k === "ArrowDown") { e.preventDefault(); if (focused) unfocus(); moveTo(tgt.z + (k === "ArrowUp" ? 380 : -380), tgt.yaw); done(); }
    else if (k === "ArrowLeft" || k === "ArrowRight") { e.preventDefault(); if (focused) unfocus(); moveTo(tgt.z, clamp(tgt.yaw + (k === "ArrowLeft" ? -30 : 30), -MAXYAW, MAXYAW)); done(); }
    else if (k === "Enter") { e.preventDefault(); if (focused) location.href = focused.getAttribute("href"); else { var c = nearest(); if (c) focus(c); } }
    else if (k === "Escape") unfocus();
  });
  function nearest() {
    var best = null, bd = 1e9, want = tgt.yaw > 15 ? 1 : tgt.yaw < -15 ? -1 : 0;
    cards.forEach(function (c) {
      var d = +c.dataset.bqZ + 150 - cam.z;
      if (d < -200) return;
      if (want && +c.dataset.side !== want) return;
      if (Math.abs(d) < bd) { bd = Math.abs(d); best = c; }
    });
    return best;
  }

  stops.forEach(function (b) {
    b.addEventListener("click", function () { unfocus(); moveTo(+b.dataset.z, 0, 0); done(); });
  });
  root.querySelector("[data-bq-back]").addEventListener("click", function () { unfocus(); view.focus(); });

  if (window.ResizeObserver) new ResizeObserver(measure).observe(view);
  addEventListener("orientationchange", measure);
  measure();
  apply();
  cull();
  root.classList.add("is-ready");
  root._bq = { cam: cam, tgt: tgt, focus: focus, unfocus: unfocus };
})();
