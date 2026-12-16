// Showroom (/showroom/): gerçek ürün fotoğrafları yay şeklinde yan yana; seçilen ürün merkeze gelir, diğerleri kenarlara
// çekilir, mevcut mermer kaide fotoğrafı sahneye girer ve ürün kaidenin üstüne oturur. Hareketler sırayla (aynı anda değil).
// Detayda katalogdaki gerçek açı fotoğrafları arasında "dönüş" geçişiyle geçilir: geçiş anında görüntü daralır, en ince
// noktada gerçek bir sonraki açı fotoğrafına geçilir. Açılar arasında kare üretilmez; gerçek 3D model yoktur (sayfada yazar).
// Fare/dokunma: yatay sürükle = ürün (koleksiyon) ya da açı (detay) · dokun = seç/incele · tekerlek, iki parmak, +/− = yakınlaştır.
(function () {
  var root = document.querySelector("[data-sx]");
  if (!root) return;
  var $ = function (s) { return root.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(root.querySelectorAll(s)); };
  var P = JSON.parse($("[data-sx-data]").textContent);
  var nb = function (t) { return t.replace(/([A-Z])-(\d+)$/, "$1‑$2"); };
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var stage = $(".sx-stage"), world = $("[data-sx-world]"), plinth = $("[data-sx-plinth]");
  var els = $$("[data-sx-item]");
  var PL = { cx: 0.526, top: 0.125, ratio: 322 / 800 }; // kaide fotoğrafında ürünün oturduğu nokta (tools/prepare_showroom_sahne.py)

  // Her ürünün tüm açıları aynı kutuda üst üste; yalnızca etkin olan görünür (diğer açılar detayda yüklenir)
  // görsel adresi: ekran yoğunluğuna göre 560 ya da 960 piksellik sürüm (kesim ya da ürün fotoğrafı)
  var vs = function (v) { return RES > 600 ? v.s960 : v.s560; };
  var items = els.map(function (el, i) {
    var p = P[i], btn = el.querySelector("button"), main = el.querySelector("img");
    if (!main) return { p: p, el: el, btn: btn, imgs: [], view: 0, aspect: 0.62 }; // fotoğrafı yok: yer tutucu
    var imgs = p.views.map(function (v, vi) {
      if (vi === p.main) return main;
      var im = document.createElement("img");
      im.className = "sx-item__img"; im.alt = ""; im.draggable = false; im.setAttribute("data-off", "");
      im.dataset.src = "1";
      btn.appendChild(im);
      return im;
    });
    return { p: p, el: el, btn: btn, imgs: imgs, view: p.main, aspect: p.views[p.main].aspect };
  });

  // ---------- Durum ----------
  var S = { t0: -1e9, cur: +root.dataset.start, target: +root.dataset.start, d: 0, dT: 0, zoom: 1, zoomT: 1, panX: 0, panY: 0, turn: 0, turnDir: 1, turning: false };
  var center = function () { return Math.round(S.target); };
  var V = { w: 1, h: 1, portrait: false, rowH: 300, gap: 140, baseY: 300, dpr: 1 };
  var RES = 560;
  var measure = function () {
    V.w = stage.clientWidth; V.h = stage.clientHeight; V.portrait = V.w / V.h < 0.85; V.dpr = devicePixelRatio || 1;
    V.rowH = Math.round(Math.min(V.h * (V.portrait ? 0.36 : 0.5), V.portrait ? V.w * 0.9 : 560));
    V.gap = Math.max(V.portrait ? 92 : 128, V.w * (V.portrait ? 0.25 : 0.125));
    V.baseY = V.h * (V.portrait ? 0.64 : 0.74); // ürünlerin taban çizgisi
    root.style.setProperty("--pody", Math.round(V.baseY) + "px"); // mermer platform ürün tabanının altında
    // detay: kaide genişliği ve ürün yüksekliği; masaüstünde sahne sağa kayar (bilgi solda), telefonda üstte (bilgi altta)
    V.pw = Math.min(V.portrait ? V.w * 0.88 : V.h * 0.86, V.portrait ? 560 : 820);
    V.ph = V.pw * PL.ratio;
    V.cx = V.portrait ? V.w / 2 : V.w * 0.56;
    // dikeyde: bilgi paneli altta (%40) ve araç satırı onun üstünde (~62 px); kaide bunların üstünde biter
    V.plinthTop = V.portrait ? V.h * 0.6 - 62 - V.ph : V.h * 0.93 - V.ph; // kaidenin üst kenarı
    var room = V.plinthTop + V.ph * PL.top - (V.portrait ? 78 : 96); // başlık çubuğunun altına kadar kalan yükseklik
    V.detH = Math.min(V.portrait ? V.h * 0.36 : V.h * 0.54, V.pw * 0.78, room);
    // yatayda bilgi paneli solda: kaidedeki ürün panelin sağ kenarını aşmasın (geniş fotoğraflarda)
    var pad = parseFloat(getComputedStyle(root).getPropertyValue("--pad")) || 24;
    V.panelR = V.portrait ? -1e9 : pad + Math.min(380, window.innerWidth * 0.32) + 18;
    // çerçeveli fotoğrafın paspartusu (~%15) da hesaba katılır
    V.maxW = V.portrait ? 1e9 : 2 * (V.cx + (PL.cx - 0.5) * V.pw - V.panelR) * 0.85;
    var need = V.detH * V.dpr > 600 || V.rowH * V.dpr > 600 ? 960 : 560;
    if (need !== RES) { RES = need; items.forEach(function (it) { it.imgs.forEach(function (im, vi) { if (!im.dataset.src || vi === it.view) { im.removeAttribute("srcset"); im.src = vs(it.p.views[vi]); } }); }); }
    root.style.setProperty("--pw", V.pw + "px");
    kick();
  };
  var loadViews = function (it) { it.imgs.forEach(function (im, vi) { if (im.dataset.src) { im.src = vs(it.p.views[vi]); im.removeAttribute("data-src"); } }); };

  var nameEl = $("[data-sx-name]"), devEl = $("[data-sx-device]");
  var syncRail = function () {
    var p = P[center()];
    nameEl.textContent = nb(p.name); devEl.textContent = p.device;
    $("[data-sx-prev]").disabled = center() === 0;
    $("[data-sx-next]").disabled = center() === P.length - 1;
    els.forEach(function (el, i) { el.querySelector("button").tabIndex = i === center() ? 0 : -1; });
  };
  // Kaydırma izi: her ürün bir adım (ekran yüksekliğinin %60'ı); sayfanın doğal kaydırması hedef konumu belirler.
  var iz = document.querySelector("[data-sx-iz]"), izSpans = iz ? Array.prototype.slice.call(iz.children) : [];
  var STEP = function () { return Math.round(Math.max(260, innerHeight * 0.6)); };
  var sizeIz = function () {
    if (!iz) return;
    iz.style.height = (innerHeight + (P.length - 1) * STEP()) + "px";
    izSpans.forEach(function (sp, i) { sp.style.top = (i * STEP()) + "px"; });
  };
  var lastC = -1, hedef = null, hedefT = 0;
  // Anlık kaydırma: sitenin genel yumuşak kaydırması (scroll-behavior: smooth) burada istenmez (açılış, sürükleme sonu)
  var anlik = function (y) { var h = document.documentElement, eski = h.style.scrollBehavior; h.style.scrollBehavior = "auto"; scrollTo(0, y); h.style.scrollBehavior = eski; };
  var fromScroll = function () {
    if (!iz || S.dT || drag) return;
    // go() ile başlayan yumuşak kaydırma sürerken hedef ürün sabit kalır (ara konumlar seçimi geri almaz)
    if (hedef !== null) { if (Math.abs(scrollY - hedef) < 2 || performance.now() > hedefT) hedef = null; else return; }
    var t = scrollY / STEP();
    if (Math.abs(t - Math.round(t)) < 0.02) t = Math.round(t); // piksel yuvarlaması / oturtma payı
    S.target = Math.max(0, Math.min(P.length - 1, t));
    if (center() !== lastC) { lastC = center(); syncRail(); }
    kick();
  };
  // Ürüne git: kaydırma konumu ürünün adımına taşınır (oklar, klavye ve seçimde yumuşak; sürüklemeden sonra anında)
  var go = function (i, anında) {
    if (S.dT) return;
    i = Math.max(0, Math.min(P.length - 1, i));
    if (!iz) { S.target = i; syncRail(); kick(); return; }
    S.target = i; lastC = center(); syncRail(); kick();
    hedef = i * STEP(); hedefT = performance.now() + 1500;
    if (reduce || anında) anlik(hedef); else scrollTo({ top: hedef, behavior: "smooth" });
  };

  // ---------- Detay: aç / kapat ----------
  var IG = $("[data-sx-p-shop]").getAttribute("href"); // Shopier bağlantısı olmayan ürün: Instagram
  var panel = $("[data-sx-panel]"), tools = $("[data-sx-tools]"), viewsEl = $("[data-sx-views]");
  var syncView = function () {
    var it = items[center()], v = it.p.views[it.view];
    $("[data-sx-p-viewrow]").hidden = !v;
    if (!v) return;
    $("[data-sx-p-view]").textContent = v.label;
    $("[data-sx-p-count]").textContent = (it.view + 1) + " / " + it.p.views.length + " gerçek açı";
    $$("[data-sx-view]").forEach(function (b) { b.setAttribute("aria-pressed", +b.dataset.sxView === it.view ? "true" : "false"); });
  };
  var setView = function (vi) {
    var it = items[center()];
    if (!it.imgs.length) return;
    it.view = (vi + it.imgs.length) % it.imgs.length;
    it.imgs.forEach(function (im, k) { if (k === it.view) im.removeAttribute("data-off"); else im.setAttribute("data-off", ""); });
    it.aspect = it.p.views[it.view].aspect;
    syncView(); kick();
  };
  // "dönüş" geçişi: genişlik kosinüsle daralır, en ince anda bir sonraki gerçek açıya geçilir, sonra açılır
  var turnTo = function (dir) {
    if (S.turning) return;
    if (items[center()].imgs.length < 2) return; // tek görünüm: döndürülecek gerçek açı yok
    if (reduce) { setView(items[center()].view + dir); return; }
    S.turning = true; S.turnDir = dir; S.turnT0 = performance.now(); S.swapped = false; kick();
  };
  var open = function () {
    if (S.dT) return;
    var it = items[center()], p = it.p;
    S.target = S.cur = center(); S.dT = 1; S.zoomT = 1; S.panX = S.panY = 0; S.t0 = performance.now();
    if (iz) { anlik(center() * STEP()); document.documentElement.classList.add("sx-kilit"); } // detayda sayfa kaymaz
    loadViews(it);
    $("[data-sx-p-device]").textContent = p.device;
    $("[data-sx-p-name]").textContent = nb(p.name);
    $("[data-sx-p-page]").href = p.href;
    // fiyat/stok yalnızca doğrulanmış katalog verisinden (derlemede üretilir); Shopier bağlantısı varsa o ürünün sayfası
    $("[data-sx-p-price]").innerHTML = p.price + (p.stock || "");
    $("[data-sx-p-shop]").href = p.shopier || IG;
    $("[data-sx-p-shop-text]").textContent = p.shopier ? "Shopier’de İncele" : "Instagram’dan Bilgi Al";
    $("[data-sx-p-note]").innerHTML = p.kind === "kesim" && p.views.length > 1
      ? "<strong>Çok açılı görüntüleyici:</strong> katalogdaki gerçek açı fotoğrafları. Yatay sürükleyerek ya da düğmelerle açı değiştirin; iki parmakla, tekerlekle veya + / − ile yakınlaştırın. Açılar arasında kare üretilmez: gerçek 3D model ve 360° çekim henüz yok."
      : p.kind === "yok" ? "Bu ürünün fotoğrafı henüz eklenmedi." : "Bu ürünün tek gerçek görünümü var; açı üretilmez, 360° çekim henüz yok. İki parmakla, tekerlekle veya + / − ile yakınlaştırın.";
    $(".sx-views").hidden = p.views.length < 2;
    viewsEl.innerHTML = p.views.map(function (v, vi) { return '<button type="button" data-sx-view="' + vi + '" aria-pressed="false" aria-label="' + v.label + '">' + (vi + 1) + "</button>"; }).join("");
    syncView();
    panel.hidden = false; tools.hidden = false; root.classList.add("is-detail");
    setTimeout(function () { $("[data-sx-p-name]").focus({ preventScroll: true }); }, reduce ? 0 : 700);
    kick();
  };
  var close = function () {
    if (!S.dT) return;
    var it = items[center()];
    S.dT = 0; S.zoomT = 1; S.panX = S.panY = 0; S.t0 = performance.now(); S.turning = false;
    setView(it.p.main);
    root.classList.remove("is-detail");
    document.documentElement.classList.remove("sx-kilit");
    setTimeout(function () { if (!S.dT) { panel.hidden = true; tools.hidden = true; } }, reduce ? 0 : 900);
    $("[data-sx-open]").focus({ preventScroll: true });
    kick();
  };
  var zoomBy = function (f) { S.zoomT = Math.max(1, Math.min(2.6, S.zoomT * f)); if (S.zoomT === 1) S.panX = S.panY = 0; kick(); };

  $("[data-sx-prev]").addEventListener("click", function () { go(center() - 1); });
  $("[data-sx-next]").addEventListener("click", function () { go(center() + 1); });
  $("[data-sx-open]").addEventListener("click", open);
  $("[data-sx-back]").addEventListener("click", close);
  viewsEl.addEventListener("click", function (e) { var b = e.target.closest("[data-sx-view]"); if (b) setView(+b.dataset.sxView); });
  $$("[data-sx-zoom]").forEach(function (b) { b.addEventListener("click", function () { zoomBy(+b.dataset.sxZoom > 0 ? 1.35 : 1 / 1.35); }); });
  addEventListener("keydown", function (e) {
    if (e.target.closest && e.target.closest("a,input,textarea")) return;
    if (e.key === "ArrowLeft") { if (S.dT) turnTo(-1); else go(center() - 1); e.preventDefault(); }
    else if (e.key === "ArrowRight") { if (S.dT) turnTo(1); else go(center() + 1); e.preventDefault(); }
    else if (e.key === "Escape" && S.dT) close();
    else if ((e.key === "+" || e.key === "=") && S.dT) zoomBy(1.35);
    else if (e.key === "-" && S.dT) zoomBy(1 / 1.35);
  });

  // ---------- İşaretçi ----------
  var ptrs = new Map(), drag = null, pinch = null, suppressUntil = 0; // sürüklemeden hemen sonra gelen tıklama seçim sayılmaz
  // platform: kullanıcı ürünleri sürüklerken yavaşlar, bırakınca kendi hızına döner
  var podHiz = function (r) { root.querySelectorAll(".sx-pod__disk,.sx-pod__side").forEach(function (el) { (el.getAnimations ? el.getAnimations() : []).forEach(function (a) { a.playbackRate = r; }); }); };
  stage.addEventListener("pointerdown", function () { podHiz(0.25); }, { passive: true });
  addEventListener("pointerup", function () { podHiz(1); }, { passive: true });
  stage.addEventListener("pointerdown", function (e) {
    if (e.target.closest(".sx-panel,.sx-tools,.sx-rail,.sx-top")) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 2 && S.dT) { var a = Array.from(ptrs.values()); pinch = { d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), z: S.zoomT }; drag = null; return; }
    if (ptrs.size === 1) drag = { x: e.clientX, y: e.clientY, cur: S.cur, panX: S.panX, panY: S.panY, moved: 0, axis: null, id: e.pointerId };
  });
  stage.addEventListener("pointermove", function (e) {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && ptrs.size === 2) { var a = Array.from(ptrs.values()); S.zoomT = Math.max(1, Math.min(2.6, pinch.z * Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) / pinch.d)); kick(); return; }
    if (!drag) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
    if (!drag.axis && drag.moved > 8) {
      drag.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (drag.axis === "x" || S.dT) try { stage.setPointerCapture(e.pointerId); } catch (_) {}
    }
    if (drag.axis === "y" && !S.dT) return; // dikey hareket sayfanın
    if (!S.dT) { S.target = S.cur = Math.max(-0.4, Math.min(P.length - 0.6, drag.cur - dx / V.gap)); }
    else if (S.zoomT > 1.02) { S.panX = drag.panX + dx; S.panY = drag.panY + dy; }
    else { S.dragTurn = Math.max(-1, Math.min(1, dx / (V.w * 0.28))); }
    kick();
  });
  var up = function (e) {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId);
    if (pinch) { if (ptrs.size < 2) pinch = null; return; }
    if (!drag) return;
    var d = drag; drag = null;
    if (d.moved > 8) suppressUntil = performance.now() + 80;
    if (!S.dT) { if (d.axis === "x") go(Math.round(S.cur), true); }
    else if (S.dragTurn) { var t = S.dragTurn; S.dragTurn = 0; if (Math.abs(t) > 0.35) turnTo(t < 0 ? 1 : -1); }
    kick();
  };
  stage.addEventListener("pointerup", up);
  stage.addEventListener("pointercancel", up);
  els.forEach(function (el, i) {
    el.querySelector("button").addEventListener("click", function (e) {
      if (performance.now() < suppressUntil) { e.preventDefault(); return; }
      if (S.dT) return;
      if (i === center()) open(); else go(i);
    });
  });
  // Tekerlek: detayda yakınlaştırma; koleksiyonda sayfanın doğal kaydırması (ele geçirilmez, kaydırma izi ürünleri taşır)
  stage.addEventListener("wheel", function (e) {
    if (S.dT) { e.preventDefault(); zoomBy(e.deltaY < 0 ? 1.1 : 1 / 1.1); }
  }, { passive: false });
  addEventListener("scroll", fromScroll, { passive: true });
  // Sahne kabı kaydırılmaz (overflow: clip); eski Safari'de odak ya da tarayıcı kabı kaydırırsa anında sıfırlanır
  stage.addEventListener("scroll", function () { if (stage.scrollTop || stage.scrollLeft) { stage.scrollTop = 0; stage.scrollLeft = 0; } });

  // ---------- Yerleşim (her karede) ----------
  var ease = function (t) { t = Math.max(0, Math.min(1, t)); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }; // easeInOutCubic
  var seg = function (t, a, b) { return ease((t - a) / (b - a)); };
  var damp = function (a, b, k, dt) { return reduce ? b : a + (b - a) * (1 - Math.exp(-k * dt)); };
  var last = performance.now(), raf = 0;
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  var DUR = 1150;

  function frame(now) {
    raf = 0;
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!(drag && drag.axis === "x" && !S.dT)) S.cur = damp(S.cur, S.target, 7, dt);
    // detay ilerlemesi: sabit süreli, sıralı aşamalar
    var raw = reduce ? S.dT : Math.max(0, Math.min(1, (now - S.t0) / DUR));
    S.d = S.dT ? raw : 1 - raw;
    if (reduce) S.d = S.dT;
    var D = S.d;
    // aşamalar (açılış): 0–.45 diğerleri kenara · .1–.6 seçilen merkeze · .3–.85 kaide girer · .55–1 ürün kaideye oturur
    var aOut = seg(D, 0, 0.45), aMove = seg(D, 0.1, 0.6), aPl = seg(D, 0.3, 0.85), aLand = seg(D, 0.55, 1);
    if (!S.dT) { aOut = seg(D, 0.35, 1); aMove = seg(D, 0.15, 0.85); aPl = seg(D, 0.05, 0.6); aLand = seg(D, 0, 0.45); } // kapanış ters sırada
    S.zoom = damp(S.zoom, S.zoomT, 9, dt);
    root.style.setProperty("--d", D.toFixed(3));
    root.style.setProperty("--bgs", (1 + 0.05 * aMove).toFixed(4));

    // dönüş geçişi (detay): 0 → .5 daral → açı değiş → .5 → 1 açıl
    var turnSX = 1;
    if (S.turning) {
      var tp = Math.min(1, (now - S.turnT0) / 720);
      if (tp >= 0.5 && !S.swapped) { S.swapped = true; setView(items[center()].view + S.turnDir); }
      turnSX = Math.max(0.04, Math.abs(Math.cos(tp * Math.PI)));
      if (tp >= 1) { S.turning = false; turnSX = 1; }
    } else if (S.dragTurn) {
      turnSX = Math.max(0.12, Math.cos(Math.abs(S.dragTurn) * Math.PI / 2 * 0.9));
    }

    var c = center();
    var detBottom = V.plinthTop + V.ph * PL.top; // ürünün kaide üstündeki taban noktası
    items.forEach(function (it, i) {
      var k = i - S.cur, ak = Math.abs(k), sgn = k < 0 ? -1 : 1;
      // uzaktaki ürünler (bütün katalogda) çizilmez: yalnızca merkezin iki yanındaki ~7 ürün
      if (ak > 7.5 && !(S.dT && i === c)) { if (!it.gizli) { it.el.style.visibility = "hidden"; it.gizli = true; } return; }
      if (it.gizli) { it.el.style.visibility = ""; it.gizli = false; }
      // koleksiyon: yay (yanlar hafif yukarıda ve küçük), hafif eğim ve derinlik
      var h = Math.min(V.rowH, V.gap * 0.92 / it.aspect), x = k * V.gap * (1 - 0.045 * Math.min(ak, 4)), y = V.baseY - Math.pow(Math.min(ak, 4), 1.35) * V.h * 0.028;
      var s = Math.max(0.5, 1 - 0.15 * ak), rz = Math.max(-1, Math.min(1, k)) * 4 + k * 1.5, ry = -Math.max(-3, Math.min(3, k)) * 9;
      var op = Math.max(0, Math.min(1, 1.9 - ak * 0.38)), br = 1 - Math.min(0.32, ak * 0.16), sh = 0.32;
      if (i === c) {
        var tH = Math.min(V.detH, V.pw * 0.82 / it.aspect, V.maxW / it.aspect), tx = V.cx + (PL.cx - 0.5) * V.pw - V.w / 2, ty = detBottom;
        x += (tx - x) * aMove; y += (ty - y - (1 - aLand) * V.h * 0.05 * aMove) * aMove;
        h += (tH - h) * aMove; s += (1 - s) * aMove; rz *= 1 - aMove; ry *= 1 - aMove; br += (1 - br) * aMove; op += (1 - op) * aMove;
        sh = 0.32 + 0.45 * aLand;
      } else {
        // kenarlara çekil: aynı taraf, ekran kenarına doğru; soluk ama görünür
        var edge = sgn * (V.w * 0.5 - 40 + ak * 24);
        x += (edge - x) * aOut; s *= 1 - 0.35 * aOut; op *= 1 - 0.55 * aOut; br -= 0.2 * aOut; y += V.h * 0.04 * aOut;
      }
      it.el.style.setProperty("--h", h.toFixed(1) + "px");
      it.el.style.setProperty("--a", it.aspect);
      var w = h * it.aspect;
      it.el.style.transform = "translate3d(" + (V.w / 2 + x - w / 2).toFixed(1) + "px," + (y - h).toFixed(1) + "px,0) rotateZ(" + rz.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg) scale(" + s.toFixed(4) + ")";
      it.el.style.opacity = op.toFixed(3);
      it.el.style.zIndex = String(i === c ? 50 : 40 - Math.round(ak * 4));
      it.el.style.setProperty("--b", Math.max(0.5, br).toFixed(3));
      it.el.style.setProperty("--sh", sh.toFixed(3));
      it.el.style.setProperty("--sx", i === c ? turnSX.toFixed(3) : "1");
      it.el.style.pointerEvents = S.dT && i !== c ? "none" : "";
    });

    // kaide: aşağıdan girer (sahnenin altından), ürün indikten sonra yerinde kalır
    var plX = V.cx - V.pw / 2, plY = V.plinthTop + (1 - aPl) * (V.h - V.plinthTop + 20);
    plinth.style.transform = "translate3d(" + plX.toFixed(1) + "px," + plY.toFixed(1) + "px,0)";
    plinth.style.opacity = Math.min(1, aPl * 1.4).toFixed(3);
    plinth.style.zIndex = "45";

    // yakınlaştırma: ürün merkezinden; yakındayken sürükleme kaydırır
    var oy = detBottom - V.detH * 0.55;
    var maxPan = (S.zoom - 1) * V.h * 0.35;
    S.panX = Math.max(-maxPan, Math.min(maxPan, S.panX)); S.panY = Math.max(-maxPan, Math.min(maxPan, S.panY));
    root.style.setProperty("--zox", (V.cx + (PL.cx - 0.5) * V.pw).toFixed(1) + "px");
    root.style.setProperty("--zoy", oy.toFixed(1) + "px");
    world.style.transform = S.zoom > 1.001 || S.panX || S.panY ? "translate3d(" + (S.panX * (S.zoom > 1.02 ? 1 : 0)).toFixed(1) + "px," + (S.panY * (S.zoom > 1.02 ? 1 : 0)).toFixed(1) + "px,0) scale(" + S.zoom.toFixed(4) + ")" : "";

    var moving = Math.abs(S.cur - S.target) > 1e-3 || now - S.t0 < DUR + 50 || Math.abs(S.zoom - S.zoomT) > 1e-3 || S.turning;
    if (moving) raf = requestAnimationFrame(frame);
  }

  addEventListener("resize", function () { var c = center(); measure(); sizeIz(); if (iz && !S.dT) anlik(c * STEP()); });
  if ("scrollRestoration" in history) history.scrollRestoration = "manual"; // yenilemede tarayıcı eski konumu geri yüklemesin
  measure();
  sizeIz();
  if (iz) { hedef = S.target * STEP(); hedefT = performance.now() + 600; anlik(hedef); lastC = center(); }
  syncRail();
  root.dataset.ready = "1";
  root._sx = { S: S, items: items, open: open, close: close, go: go, setView: setView, turnTo: turnTo, center: center, V: V };
})();
