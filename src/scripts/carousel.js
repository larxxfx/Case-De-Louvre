// Model vitrini: 3D dönen ürün kartları. Çerçeve kütüphanesi yok; her karede yalnızca
// transform/opacity yazılır, sürüklerken ölçüm (layout) yapılmaz. Otomatik dönüş yok: kullanıcı yönetir.
// - Sürükleme (fare/parmak), önceki/sonraki düğmeleri, ← → tuşları, Enter ile ürünü açma
// - Yan karta dokununca o kart öne gelir; öndeki karta dokununca ürün sayfası açılır
// - Yalnızca öndeki kart ve yakın komşuların görselleri yüklenir ve önceden çözülür
(function () {
  var root = document.querySelector("[data-c3d-root]");
  if (!root) return;
  root.hidden = false;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  function Carousel(stage, status) {
    var ring = stage.querySelector(".c3d__ring");
    var cards = Array.prototype.slice.call(stage.querySelectorAll("[data-c3d-card]"));
    var links = cards.map(function (c) { return c.querySelector("a"); });
    var n = cards.length, loop = n >= 4;
    var pos = 0, active = -1, W = 0, raf = 0, anim = 0;
    var down = null, moved = false, lastX = 0, lastT = 0, vel = 0;

    function wrap(d) {
      if (!loop) return d;
      d = ((d % n) + n) % n;
      return d > n / 2 ? d - n : d;
    }
    function clampPos(p) { return loop ? p : Math.max(0, Math.min(n - 1, p)); }
    // Geometri CSS değişkenleriyle ayarlanabilir (ör. ana sayfa kış bölümü); yoksa varsayılanlar.
    var G = { rot: 42, gap: 0.74, depth: 0.55 };
    function measure() {
      W = cards[0].offsetWidth || 1;
      var cs = getComputedStyle(stage);
      ["rot", "gap", "depth"].forEach(function (k) { var v = parseFloat(cs.getPropertyValue("--c3d-" + k)); if (!isNaN(v)) G[k] = v; });
      schedule();
    }
    function schedule() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; paint(); }); }

    function paint() {
      for (var i = 0; i < n; i++) {
        var d = wrap(i - pos), a = Math.abs(d), s = d < 0 ? -1 : 1, c = cards[i];
        if (a > 3.4) { c.style.visibility = "hidden"; continue; }
        var near = Math.min(a, 1), far = Math.max(a - 1, 0);
        var x = s * (near * W * G.gap + far * W * 0.42);
        var z = -(near * W * G.depth + far * W * 0.32);
        var rot = -s * near * G.rot - s * far * 6;
        c.style.visibility = "visible";
        c.style.transform = "translate3d(" + x.toFixed(1) + "px,0," + z.toFixed(1) + "px) rotateY(" + rot.toFixed(2) + "deg)";
        c.style.opacity = a < 2.4 ? 1 : Math.max(0, (3.4 - a) / 1);
        c.style.zIndex = 100 - Math.round(a * 10);
        c.style.setProperty("--shade", Math.min(a, 2) * 0.32);
        c.style.setProperty("--uzak", a.toFixed(2));
        if (a < 2.6) warm(c);
      }
      var k = ((Math.round(pos) % n) + n) % n;
      if (k !== active) setActive(k);
    }

    // Görsel: yaklaşınca yükle ve çöz, böylece kart öne gelirken boş görünmez
    function warm(c) {
      if (c.dataset.warm) return;
      c.dataset.warm = 1;
      var img = c.querySelector("img");
      if (!img) return;
      c.querySelectorAll("[data-srcset]").forEach(function (e) { e.srcset = e.dataset.srcset; });
      if (img.dataset.src) img.src = img.dataset.src;
      if (img.decode) img.decode().catch(function () {});
    }

    function setActive(k) {
      if (active >= 0) { cards[active].classList.remove("is-active"); links[active].tabIndex = -1; links[active].removeAttribute("aria-current"); }
      active = k;
      cards[k].classList.add("is-active");
      links[k].tabIndex = 0;
      status.textContent = (k + 1) + " / " + n + " · " + cards[k].querySelector(".c3d__name").textContent;
    }

    function go(to) {
      cancelAnimationFrame(anim);
      to = clampPos(to);
      if (reduce.matches) { pos = to; schedule(); return; }
      var from = pos, t0 = performance.now(), dur = Math.min(700, 320 + Math.abs(to - from) * 120);
      (function step(t) {
        var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
        pos = from + (to - from) * e;
        paint();
        if (p < 1) anim = requestAnimationFrame(step);
      })(t0);
    }
    function nearest(i) { return pos + wrap(i - pos); } // döngüde en kısa yoldan

    // Sürükleme sürerken (ve bırakıştan sonraki yerleşme boyunca) html.c3d-hareket sınıfı durur
    // (html.c3d-hareket; 27 Aralık 2026 kumaş artık video, sürüklemeyi etkilemez).
    var hareketT = 0;
    function hareket(on) {
      clearTimeout(hareketT);
      if (on) document.documentElement.classList.add("c3d-hareket");
      else hareketT = setTimeout(function () { document.documentElement.classList.remove("c3d-hareket"); }, 900);
    }
    stage.addEventListener("pointerdown", function (e) {
      if (e.button) return;
      cancelAnimationFrame(anim);
      down = { x: e.clientX, y: e.clientY, pos: pos, id: e.pointerId };
      moved = false; lastX = e.clientX; lastT = performance.now(); vel = 0;
    });
    stage.addEventListener("pointermove", function (e) {
      if (!down || e.pointerId !== down.id) return;
      var dx = e.clientX - down.x;
      if (!moved) {
        var dy = e.clientY - down.y;
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        // dikey: sayfa kaysın; bırakınca tıklama sayılmasın
        if (Math.abs(dy) > Math.abs(dx)) { down = null; moved = true; return; }
        moved = true;
        stage.setPointerCapture(e.pointerId);
        stage.classList.add("is-dragging");
        hareket(true);
      }
      var now = performance.now();
      pos = clampPos(down.pos - dx / (W * 0.74));
      vel = -(e.clientX - lastX) / (W * 0.74) / Math.max(now - lastT, 1);
      lastX = e.clientX; lastT = now;
      schedule();
    });
    function up(e) {
      if (!down || e.pointerId !== down.id) return;
      if (!stage.classList.contains("is-dragging")) { down = null; return; }
      down = null;
      stage.classList.remove("is-dragging");
      hareket(false);
      if (!moved) return;
      var fling = performance.now() - lastT < 80 ? vel * 220 : 0;
      go(Math.round(pos + Math.max(-2, Math.min(2, fling))));
    }
    stage.addEventListener("pointerup", up);
    stage.addEventListener("pointercancel", up);
    stage.addEventListener("click", function (e) {
      var a = e.target.closest("a");
      if (!a) return;
      if (moved) { e.preventDefault(); moved = false; return; }
      var i = links.indexOf(a);
      if (i !== active) { e.preventDefault(); go(nearest(i)); }
    });
    stage.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") go(Math.round(pos) + 1);
      else if (e.key === "ArrowLeft") go(Math.round(pos) - 1);
      else if (e.key === "Enter" && e.target === stage) links[active].click();
      else return;
      e.preventDefault();
    });
    // Sekme ile öndeki karta gelindiğinde de öne alınmış olsun
    stage.addEventListener("focusin", function (e) { var i = links.indexOf(e.target); if (i >= 0 && i !== active) go(nearest(i)); });

    var panel = stage.parentElement;
    panel.querySelector("[data-c3d-prev]").addEventListener("click", function () { go(Math.round(pos) - 1); });
    panel.querySelector("[data-c3d-next]").addEventListener("click", function () { go(Math.round(pos) + 1); });
    if ("ResizeObserver" in window) new ResizeObserver(measure).observe(stage); else window.addEventListener("resize", measure);
    measure();
    paint();
    stage.classList.add("is-live");
    return { measure: measure };
  }

  var made = {};
  function init(panel) {
    if (!panel.querySelector("[data-c3d]")) return; // ürünü olmayan kutu (Aksesuar): döner vitrin yok
    if (made[panel.id]) return made[panel.id].measure();
    made[panel.id] = Carousel(panel.querySelector("[data-c3d]"), panel.querySelector("[data-c3d-status]"));
  }
  var tabs = Array.prototype.slice.call(root.querySelectorAll("[data-c3d-tab]"));
  var strip = root.querySelector("[data-c3d-tabs]");
  // Model şeridi: seçilen model kartı şeridin ortasına kayar (sayfa dikeyde kımıldamaz)
  var programmatic = 0;
  function center(tab) {
    if (!strip) return;
    var left = tab.offsetLeft - (strip.clientWidth - tab.offsetWidth) / 2;
    programmatic = Date.now();
    strip.scrollTo({ left: left, behavior: reduce.matches ? "auto" : "smooth" });
  }
  function select(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab, p = document.getElementById(t.getAttribute("aria-controls"));
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      p.hidden = !on;
      if (on) init(p);
    });
    if (focus) tab.focus({ preventScroll: true });
    center(tab);
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { select(t); });
    t.addEventListener("keydown", function (e) {
      var k = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!k) return;
      e.preventDefault();
      select(tabs[(i + k + tabs.length) % tabs.length], true);
    });
  });
  init(root.querySelector("[data-c3d-panel]:not([hidden])"));

  if (strip) {
    var cur = function () { return tabs.filter(function (t) { return t.getAttribute("aria-selected") === "true"; })[0]; };
    var step = function (k) { var i = tabs.indexOf(cur()); var t = tabs[(i + k + tabs.length) % tabs.length]; t.click(); };
    var mp = root.querySelector("[data-c3d-mprev]"), mn = root.querySelector("[data-c3d-mnext]");
    if (mp) mp.addEventListener("click", function () { step(-1); });
    if (mn) mn.addEventListener("click", function () { step(1); });
    // Parmakla/fareyle kaydırma bitince ortadaki model seçilir (seçim tıklamayla aynı yoldan: katalog ızgarası da eşlenir)
    var settle = 0;
    strip.addEventListener("scroll", function () {
      clearTimeout(settle);
      settle = setTimeout(function () {
        if (Date.now() - programmatic < 700 || strip.classList.contains("is-dragging")) return;
        var mid = strip.scrollLeft + strip.clientWidth / 2, best = null, bd = 1e9;
        tabs.forEach(function (t) { var d = Math.abs(t.offsetLeft + t.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = t; } });
        if (best && best.getAttribute("aria-selected") !== "true") best.click();
      }, 160);
    }, { passive: true });
    // Masaüstünde fareyle sürükleme (dokunmatikte tarayıcının kendi kaydırması kullanılır)
    var drag = null, dragged = false;
    strip.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse" || e.button) return;
      drag = { x: e.clientX, left: strip.scrollLeft, id: e.pointerId }; dragged = false;
    });
    strip.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x;
      if (!dragged && Math.abs(dx) < 6) return;
      if (!dragged) { dragged = true; strip.classList.add("is-dragging"); strip.setPointerCapture(e.pointerId); }
      strip.scrollLeft = drag.left - dx;
    });
    var end = function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      drag = null;
      if (!dragged) return;
      strip.classList.remove("is-dragging");
      // bırakınca en yakın model ortaya oturur ve seçilir
      var mid = strip.scrollLeft + strip.clientWidth / 2, best = tabs[0], bd = 1e9;
      tabs.forEach(function (t) { var d = Math.abs(t.offsetLeft + t.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = t; } });
      if (best.getAttribute("aria-selected") === "true") center(best); else best.click();
    };
    strip.addEventListener("pointerup", end);
    strip.addEventListener("pointercancel", end);
    // sürükleme sonrası tıklama sayılmasın
    strip.addEventListener("click", function (e) { if (dragged) { e.stopPropagation(); e.preventDefault(); dragged = false; } }, true);
    // açılışta seçili model ortada (yumuşak kaydırma olmadan)
    var first = cur();
    if (first) strip.scrollLeft = first.offsetLeft - (strip.clientWidth - first.offsetWidth) / 2;
    if ("ResizeObserver" in window) new ResizeObserver(function () { var t = cur(); if (t) strip.scrollLeft = t.offsetLeft - (strip.clientWidth - t.offsetWidth) / 2; }).observe(strip);
  }
})();
