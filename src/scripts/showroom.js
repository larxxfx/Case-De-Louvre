// Mermer showroom (/showroom/): bordo kadife duvar, krem mermer zemin, farklı yükseklikte mermer kaideler.
// Ürünler kaidelerin üstünde durur; ürün değişince eski ürün kaideden kalkıp yana kayar, yenisi orta kaideye iner.
// Detayda katalogdaki gerçek açı fotoğrafları arasında geçilir; açılar arasında kare üretilmez (360° değildir).
// Ürün piksellerine ışık/renk uygulanmaz: fotoğraf olduğu gibi çizilir. Işık, gölge ve yansıma yalnızca sahnededir.
// Fare: hafif perspektif · sürükle/oklar: ürün değiştir · dokun/Enter: incele · tekerlek/iki parmak/+−: yakınlaştır.
(function () {
  var root = document.querySelector("[data-sr]");
  if (!root) return;
  var $ = function (s) { return root.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(root.querySelectorAll(s)); };
  var BASE = new URL(root.dataset.src, location.href).href;
  var DATA = JSON.parse($("[data-sr-data]").textContent);
  var P = DATA.products;
  var nb = function (t) { return t.replace(/([A-Z])-(\d+)$/, "$1‑$2"); };
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var coarse = matchMedia("(pointer: coarse)").matches;
  var conn = navigator.connection || {};
  var weak = (navigator.hardwareConcurrency || 4) <= 2 || conn.saveData === true;
  var stage = $("[data-sr-stage]");
  var fail = function () { $("[data-sr-loading]").classList.add("is-done"); stage.hidden = true; $("[data-sr-fail]").hidden = false; root.dataset.mode = "fallback"; };
  if (weak) return fail();
  import(BASE + DATA.three).then(start, fail);

  function start(THREE) {
    var renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" }); } catch (e) { return fail(); }
    var host = $("[data-sr-canvas]");
    var pr = Math.min(devicePixelRatio || 1, coarse ? 1.5 : 2);
    renderer.setPixelRatio(pr);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    host.appendChild(renderer.domElement);
    renderer.domElement.setAttribute("aria-hidden", "true");
    renderer.domElement.addEventListener("webglcontextlost", function (e) { e.preventDefault(); fail(); });

    var scene = new THREE.Scene();
    scene.background = new THREE.Color(0x2a0710);
    var camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
    var small = Math.min(screen.width, screen.height) < 700 || coarse;
    var loader = new THREE.TextureLoader();
    var pending = 0;
    var tex = function (url, srgb) {
      pending++;
      var t = loader.load(url, function () { pending--; kick(); }, undefined, function () { pending--; });
      if (srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      return t;
    };

    // ---------- Mekân: mermer zemin, bordo kadife duvar ----------
    var marble = tex(BASE + DATA.marble + (small ? "-1024.jpg" : "-2048.jpg"));
    marble.wrapS = marble.wrapT = THREE.RepeatWrapping;
    var floorMat = new THREE.MeshStandardMaterial({ map: marble, roughness: 0.32, metalness: 0 });
    var floorTex = marble.clone(); floorTex.repeat.set(2.2, 2.2); floorMat.map = floorTex;
    var floor = new THREE.Mesh(new THREE.PlaneGeometry(22, 22), floorMat);
    floor.rotation.x = -Math.PI / 2; floor.position.z = 6.5;
    // zemin derinlik yazmaz: zeminin altındaki yansımalar görünür, kaideler ve ürünler yine önde kalır
    floorMat.depthWrite = false; floor.renderOrder = -1;
    scene.add(floor);
    var velvet = tex(BASE + DATA.velvet);
    velvet.wrapS = velvet.wrapT = THREE.RepeatWrapping; velvet.repeat.set(1.7, 0.8);
    var wall = new THREE.Mesh(new THREE.PlaneGeometry(26, 9), new THREE.MeshStandardMaterial({ map: velvet, roughness: 0.95, color: 0xffffff }));
    wall.position.set(0, 4.5, -4.5);
    scene.add(wall);

    // Işık: tek sıcak ana ışık önden-yukarıdan (gölgeler bununla tutarlı: arkaya ve hafif sağa düşer), dolgu ve kenar
    scene.add(new THREE.HemisphereLight(0xfff3e6, 0x5a2a20, 0.8));
    var key = new THREE.SpotLight(0xffe9cf, 70, 24, 0.85, 1, 1.4);
    key.position.set(-1.6, 6.2, 4.2); key.target.position.set(0, 0.2, -0.4);
    scene.add(key, key.target);
    var wash = new THREE.SpotLight(0xffd7b0, 90, 18, 1.0, 1, 1.2);
    wash.position.set(0, 4.5, 2); wash.target.position.set(0, 2.2, -4.5);
    scene.add(wash, wash.target);

    // Kaideler: krem mermer, ince şampanya altın kenar. Orta kaide en yüksek; yan kaideler daha alçak ve geride.
    var SLOTS = [
      { x: -4.6, z: -1.4, r: 0.5, h: 0.2 },
      { x: -2.35, z: -0.6, r: 0.56, h: 0.3 },
      { x: 0, z: 0, r: 0.72, h: 0.46 },
      { x: 2.35, z: -0.6, r: 0.56, h: 0.3 },
      { x: 4.6, z: -1.4, r: 0.5, h: 0.2 },
    ];
    var plinthMat = new THREE.MeshStandardMaterial({ map: marble, roughness: 0.28, metalness: 0 });
    var goldMat = new THREE.MeshStandardMaterial({ color: 0xc9a46a, roughness: 0.32, metalness: 0.9 });
    var radial = function (size, stops) {
      var c = document.createElement("canvas"); c.width = c.height = size;
      var g = c.getContext("2d"), r = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      stops.forEach(function (s) { r.addColorStop(s[0], s[1]); });
      g.fillStyle = r; g.fillRect(0, 0, size, size);
      return new THREE.CanvasTexture(c);
    };
    var aoTex = radial(256, [[0, "rgba(40,22,12,0.55)"], [0.6, "rgba(40,22,12,0.22)"], [1, "rgba(40,22,12,0)"]]);
    var contactTex = radial(256, [[0, "rgba(30,16,8,0.9)"], [0.35, "rgba(30,16,8,0.5)"], [1, "rgba(30,16,8,0)"]]);
    SLOTS.forEach(function (s) {
      var g = new THREE.Group();
      var body = new THREE.Mesh(new THREE.CylinderGeometry(s.r, s.r * 1.02, s.h, 96, 1), plinthMat);
      body.position.y = s.h / 2;
      var rim = new THREE.Mesh(new THREE.TorusGeometry(s.r * 1.001, 0.006, 8, 160), goldMat);
      rim.rotation.x = Math.PI / 2; rim.position.y = s.h - 0.018;
      // zemindeki ortam gölgesi (kaidenin oturduğu yer)
      var ao = new THREE.Mesh(new THREE.PlaneGeometry(s.r * 3.2, s.r * 3.2), new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false }));
      ao.rotation.x = -Math.PI / 2; ao.position.set(0.08, 0.002, -0.1);
      g.add(body, rim, ao);
      g.position.set(s.x, 0, s.z);
      scene.add(g);
      // zemindeki yansıma (cilalı mermer)
      var refl = new THREE.Mesh(body.geometry, new THREE.MeshBasicMaterial({ map: marble, transparent: true, opacity: 0.16, depthWrite: false }));
      refl.position.set(s.x, -s.h / 2, s.z); refl.renderOrder = 1;
      scene.add(refl);
      s.g = g;
    });

    // ---------- Ürün katmanları: fotoğraf olduğu gibi ----------
    var VS = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }";
    var FS = [
      "uniform sampler2D map; uniform float uOpacity; uniform float uMirror; varying vec2 vUv;",
      "void main(){ vec4 c = texture2D(map, vUv);",
      "  float a = c.a * uOpacity;",
      "  if (uMirror > 0.5) a *= (1.0 - smoothstep(0.0, 0.35, vUv.y)) * 0.22;",
      "  if (a < 0.004) discard;",
      "  gl_FragColor = vec4(c.rgb, a);",
      "  #include <colorspace_fragment>",
      "}",
    ].join("\n");
    var RES = small ? 560 : 960;
    var H = 1.5; // ILUMA ONE kılıf yüksekliği (sahne birimi)
    var items = P.map(function (p, i) {
      var g = new THREE.Group();
      var views = p.views.map(function (v, vi) {
        var mat = function (mirror) {
          return new THREE.ShaderMaterial({ uniforms: { map: { value: null }, uOpacity: { value: 0 }, uMirror: { value: mirror } }, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, toneMapped: false });
        };
        var geo = new THREE.PlaneGeometry(H * v.aspect, H);
        geo.translate(0, H / 2, 0); // taban = ürünün alt kenarı: kaidenin üst yüzüne oturur
        var m = new THREE.Mesh(geo, mat(0)); m.renderOrder = 4;
        var r = new THREE.Mesh(geo, mat(1)); r.renderOrder = 2; r.scale.y = -1;
        g.add(m); scene.add(r);
        return { mesh: m, refl: r, w: vi === p.main ? 1 : 0, loaded: false, src: v.src, aspect: v.aspect };
      });
      // temas gölgesi: ürünün kaideye değdiği yerde koyu, ışığın tersine (arkaya-sağa) uzar
      var sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false }));
      sh.rotation.x = -Math.PI / 2; sh.renderOrder = 3;
      scene.add(sh, g);
      return { p: p, g: g, views: views, sh: sh, view: p.main, op: 1 };
    });
    var ensureView = function (it, vi) {
      var v = it.views[vi];
      if (v.loaded) return;
      v.loaded = true;
      var t = tex(BASE + v.src + "-" + RES + ".webp");
      t.generateMipmaps = true;
      v.mesh.material.uniforms.map.value = t; v.refl.material.uniforms.map.value = t;
    };
    items.forEach(function (it) { ensureView(it, it.p.main); }); // diğer açılar detayda yüklenir

    // ---------- Durum ----------
    var S = { cur: Math.floor(P.length / 2), target: Math.floor(P.length / 2), detail: 0, detailT: 0, zoom: 1, zoomT: 1, yaw: 0, yawT: 0, panX: 0, panY: 0, mx: 0, my: 0, mxs: 0, mys: 0, scroll: 0 };
    var center = function () { return Math.round(S.target); };
    var nameEl = $("[data-sr-name]"), devEl = $("[data-sr-device]");
    var syncRail = function () {
      var p = P[center()];
      nameEl.textContent = nb(p.name); devEl.textContent = p.device;
      $("[data-sr-prev]").disabled = center() === 0;
      $("[data-sr-next]").disabled = center() === P.length - 1;
    };
    var go = function (i) { if (S.detail) return; S.target = Math.max(0, Math.min(P.length - 1, i)); syncRail(); kick(); };

    var detail = $("[data-sr-detail]"), viewsEl = $("[data-sr-views]"), zoombar = $("[data-sr-zoombar]");
    var setView = function (vi) {
      var it = items[center()];
      vi = (vi + it.views.length) % it.views.length;
      ensureView(it, vi);
      it.view = vi;
      $$("[data-sr-view]").forEach(function (b) { b.setAttribute("aria-pressed", +b.dataset.srView === vi ? "true" : "false"); });
      kick();
    };
    var open = function () {
      if (S.detail) return;
      var it = items[center()], p = it.p;
      S.target = center(); S.detail = 1; S.zoomT = 1; S.yawT = 0; S.panX = S.panY = 0;
      it.views.forEach(function (v, vi) { ensureView(it, vi); });
      $("[data-sr-d-device]").textContent = p.device;
      $("[data-sr-d-name]").textContent = nb(p.name);
      $("[data-sr-d-page]").href = p.href;
      viewsEl.innerHTML = p.views.map(function (v, vi) { return '<button type="button" data-sr-view="' + vi + '" aria-pressed="false">' + v.label + "</button>"; }).join("");
      setView(p.main);
      detail.hidden = false; zoombar.hidden = false; root.classList.add("is-detail");
      requestAnimationFrame(function () { $("[data-sr-d-name]").focus({ preventScroll: true }); });
      kick();
    };
    var close = function () {
      if (!S.detail) return;
      var it = items[center()];
      S.detail = 0; S.zoomT = 1; S.yawT = 0; S.panX = S.panY = 0; it.view = it.p.main;
      root.classList.remove("is-detail");
      setTimeout(function () { if (!S.detail) { detail.hidden = true; zoombar.hidden = true; } }, reduce ? 0 : 500);
      $("[data-sr-open]").focus({ preventScroll: true });
      kick();
    };
    var zoomBy = function (f) { S.zoomT = Math.max(1, Math.min(2.4, S.zoomT * f)); if (S.zoomT === 1) { S.panX = S.panY = 0; } kick(); };

    $("[data-sr-prev]").addEventListener("click", function () { go(center() - 1); });
    $("[data-sr-next]").addEventListener("click", function () { go(center() + 1); });
    $("[data-sr-open]").addEventListener("click", open);
    $("[data-sr-back]").addEventListener("click", close);
    viewsEl.addEventListener("click", function (e) { var b = e.target.closest("[data-sr-view]"); if (b) setView(+b.dataset.srView); });
    $$("[data-sr-zoom]").forEach(function (b) { b.addEventListener("click", function () { zoomBy(+b.dataset.srZoom > 0 ? 1.35 : 1 / 1.35); }); });
    // Aşağıdaki kartlardan: sahneye dön, ürünü orta kaideye getir
    $$("[data-sr-show]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (S.detail) close();
        go(+b.dataset.srShow);
        stage.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
        $("[data-sr-open]").focus({ preventScroll: true });
      });
    });
    addEventListener("keydown", function (e) {
      if (e.target.closest && e.target.closest("a,input,textarea,.sr-models")) return;
      if (e.key === "ArrowLeft") { if (S.detail) setView(items[center()].view - 1); else go(center() - 1); e.preventDefault(); }
      else if (e.key === "ArrowRight") { if (S.detail) setView(items[center()].view + 1); else go(center() + 1); e.preventDefault(); }
      else if (e.key === "Escape" && S.detail) close();
      else if ((e.key === "+" || e.key === "=") && S.detail) zoomBy(1.35);
      else if (e.key === "-" && S.detail) zoomBy(1 / 1.35);
    });

    // ---------- İşaretçi: yatay sürükleme ürün değiştirir; dikey kaydırma sayfaya kalır ----------
    var cv = renderer.domElement, ptrs = new Map(), drag = null, pinch = null;
    var ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    var hit = function (x, y) {
      var r = cv.getBoundingClientRect();
      ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      var meshes = []; items.forEach(function (it, i) { if (it.op > 0.3) it.views.forEach(function (v) { if (v.w > 0.5) { v.mesh.userData.i = i; meshes.push(v.mesh); } }); });
      var h = ray.intersectObjects(meshes, false);
      return h.length ? h[0].object.userData.i : -1;
    };
    cv.addEventListener("pointerdown", function (e) {
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptrs.size === 2 && S.detail) {
        var a = Array.from(ptrs.values()); pinch = { d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), z: S.zoomT }; drag = null;
      } else if (ptrs.size === 1) drag = { x: e.clientX, y: e.clientY, cur: S.cur, panX: S.panX, panY: S.panY, moved: 0, axis: null };
    });
    cv.addEventListener("pointermove", function (e) {
      if (e.pointerType === "mouse") { S.mx = (e.clientX / innerWidth) * 2 - 1; S.my = (e.clientY / innerHeight) * 2 - 1; kick(); }
      if (!ptrs.has(e.pointerId)) return;
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && ptrs.size === 2) {
        var a = Array.from(ptrs.values());
        S.zoomT = Math.max(1, Math.min(2.4, pinch.z * Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) / pinch.d)); kick(); return;
      }
      if (!drag) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
      if (!drag.axis && drag.moved > 8) drag.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (drag.axis === "y" && !S.detail) return; // dikey hareket: sayfa kaydırması (touch-action: pan-y)
      if (cv.setPointerCapture && !drag.cap) try { cv.setPointerCapture(e.pointerId); drag.cap = 1; } catch (_) {}
      if (!S.detail) {
        S.target = S.cur = Math.max(-0.35, Math.min(P.length - 0.65, drag.cur - dx / Math.max(180, innerWidth * 0.25)));
      } else if (S.zoomT > 1.02) {
        S.panX = Math.max(-0.6, Math.min(0.6, drag.panX + dx / innerWidth * 1.6 / S.zoomT));
        S.panY = Math.max(-0.6, Math.min(0.6, drag.panY - dy / innerHeight * 1.6 / S.zoomT));
      } else {
        S.yawT = Math.max(-0.3, Math.min(0.3, dx / innerWidth * 1.1));
      }
      kick();
    });
    var up = function (e) {
      ptrs.delete(e.pointerId);
      if (pinch) { if (ptrs.size < 2) pinch = null; drag = null; return; }
      if (!drag) return;
      var d = drag; drag = null;
      if (d.moved < 8) {
        var i = hit(e.clientX, e.clientY);
        if (!S.detail && i >= 0) { if (i === center()) open(); else go(i); }
        return;
      }
      if (!S.detail) { S.target = Math.max(0, Math.min(P.length - 1, Math.round(S.cur))); syncRail(); }
      else if (S.zoomT <= 1.02) {
        var dx = e.clientX - d.x;
        if (d.axis === "x" && Math.abs(dx) > Math.min(90, innerWidth * 0.12)) setView(items[center()].view + (dx < 0 ? 1 : -1));
        S.yawT = 0;
      }
      kick();
    };
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);
    cv.addEventListener("wheel", function (e) {
      if (S.detail) { e.preventDefault(); zoomBy(e.deltaY < 0 ? 1.12 : 1 / 1.12); return; }
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 20) { // yatay tekerlek/iz dörtgeni: ürün değiştir
        e.preventDefault();
        var now = performance.now();
        if (!S.wheelAt || now - S.wheelAt > 450) { S.wheelAt = now; go(center() + (e.deltaX > 0 ? 1 : -1)); }
      }
    }, { passive: false });

    // Kaydırma: sahne yapışkan; aşağı indikçe kamera kaideye yaklaşır ve koleksiyon bölümüne bağlanır (kaydırma ele geçirilmez)
    var onScroll = function () {
      var r = stage.getBoundingClientRect(), span = Math.max(1, r.height - innerHeight);
      S.scroll = Math.max(0, Math.min(1, -r.top / span));
      root.style.setProperty("--sp", S.scroll.toFixed(3));
      kick();
    };
    addEventListener("scroll", onScroll, { passive: true });

    // ---------- Yerleşim ve kamera ----------
    var W = 1, Hh = 1, portrait = false;
    var resize = function () {
      W = host.clientWidth; Hh = host.clientHeight; portrait = W / Hh < 0.9;
      renderer.setSize(W, Hh, false);
      camera.aspect = W / Hh; camera.updateProjectionMatrix();
      onScroll();
    };
    addEventListener("resize", resize);

    var damp = function (a, b, k, dt) { return reduce ? b : a + (b - a) * (1 - Math.exp(-k * dt)); };
    var lerp = function (a, b, t) { return a + (b - a) * t; };
    // sürekli konum: k = i - cur; k tamsayıyken ürün kaidenin üstünde, arada iki kaide arasında (hafifçe kalkarak) taşınır
    var slotAt = function (k) {
      var f = Math.max(-2.6, Math.min(2.6, k)) + 2, a = Math.floor(f), t = f - a;
      var A = SLOTS[Math.max(0, Math.min(4, a))], B = SLOTS[Math.max(0, Math.min(4, a + 1))];
      if (f < 0) { B = A; t = 0; } if (f > 4) { A = B = SLOTS[4]; t = 0; }
      var e = t * t * (3 - 2 * t);
      return { x: lerp(A.x, B.x, e) + (k > 2 ? (k - 2) * 2.2 : k < -2 ? (k + 2) * 2.2 : 0), z: lerp(A.z, B.z, e), h: lerp(A.h, B.h, e), lift: Math.sin(t * Math.PI) * 0.22 };
    };
    var camPos = new THREE.Vector3(), look = new THREE.Vector3();
    var perfN = 0, perfT = 0, perfLast = performance.now();
    var last = performance.now(), time = 0, idle = 0, raf = 0, running = true;
    function kick() { idle = 0; if (!raf && running) raf = requestAnimationFrame(frame); }

    function frame(now) {
      raf = 0;
      var dt = Math.min(0.05, (now - last) / 1000); last = now; time += dt;
      S.cur = drag && !S.detail && drag.axis === "x" ? S.cur : damp(S.cur, S.target, 4.5, dt);
      S.detailT = damp(S.detailT, S.detail, 4, dt);
      S.zoom = damp(S.zoom, S.zoomT, 8, dt);
      S.yaw = damp(S.yaw, S.yawT, 9, dt);
      S.mxs = damp(S.mxs, coarse ? 0 : S.mx, 3, dt); S.mys = damp(S.mys, coarse ? 0 : S.my, 3, dt);
      var D = S.detailT, c = center();
      var SC = portrait ? 0.9 : 1; // telefonda ürünler biraz küçük (yan kaideler kadraja sığsın)

      items.forEach(function (it, i) {
        var k = i - S.cur, s = slotAt(k), sel = i === c;
        var x = s.x, z = s.z, y = s.h + s.lift, ry = -x * 0.06, sc = SC * (1 - Math.min(1, Math.abs(k)) * 0.12);
        var op = Math.max(0, Math.min(1, 2.7 - Math.abs(k)));
        if (sel) { ry = ry * (1 - D) + S.yaw * D; x += S.panX * D; y += S.panY * D; sc *= 1 + 0.18 * D; }
        else { op *= 1 - 0.75 * D; }
        it.g.position.set(x, y, z + 0.001 * i); it.g.rotation.set(0, ry, 0); it.g.scale.setScalar(sc); it.op = op;
        it.views.forEach(function (v, vi) {
          v.w = damp(v.w, vi === it.view ? 1 : 0, 10, dt);
          var ready = v.mesh.material.uniforms.map.value && v.mesh.material.uniforms.map.value.image ? 1 : 0;
          var o = op * v.w * ready;
          v.mesh.material.uniforms.uOpacity.value = o;
          // yansıma: kaidenin üst yüzünde değil, zeminde; ürün kaide yüksekliği kadar aşağıda aynalanır
          v.refl.material.uniforms.uOpacity.value = o * (s.lift > 0.02 ? 0.5 : 1);
          v.refl.position.set(x, -y, z); v.refl.rotation.set(0, ry, 0); // ayna düzlemi zemin (y=0)
          v.refl.scale.set(sc, -sc, sc);
        });
        var wv = it.views[it.view];
        it.sh.position.set(x + 0.05 * sc, s.h + 0.004, z - 0.07 * sc);
        var lift = Math.max(0, y - s.h);
        it.sh.scale.set(H * wv.aspect * sc * (1.3 + lift * 2), 0.34 * sc * (1 + lift * 2), 1);
        it.sh.material.opacity = op * Math.max(0, 0.85 - lift * 3.2);
      });

      // Kamera: kadraj ekran oranına göre; kaydırınca kaideye yaklaşır; detayda ürüne yaklaşır ve ürün yana alınır
      var vfov = THREE.MathUtils.degToRad(camera.fov), hf = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect);
      var span = portrait ? 3.3 : 7.0; // dikeyde yan kaideler kadrajın kenarında kesilir, orta ürün büyük kalır
      var dist = Math.max(portrait ? 5.6 : 7.2, (span / 2) / Math.tan(hf / 2));
      dist *= 1 - 0.14 * S.scroll * (1 - D);
      var dDist = (portrait ? 8.4 : 6.0) / S.zoom;
      var dd = lerp(dist, dDist, D);
      var vis = 2 * dd * Math.tan(vfov / 2);
      var prodC = SLOTS[2].h + H * SC * 1.18 / 2;
      // detay: masaüstünde ürün ekranın sağ yarısında (bilgi kartı solda), telefonda üstte (bilgi kartı altta)
      var offX = portrait ? 0 : -vis * camera.aspect * 0.16;
      var colX = portrait ? 0 : -1.05; // masaüstünde sahne sağa kayar: soldaki başlıkla ürünler çakışmaz
      var offY = portrait ? -(0.5 - 0.32) * vis : 0;
      var lookY = lerp(0.82 + (portrait ? 0.1 : 0), prodC + offY, D);
      camPos.set(lerp(colX + S.mxs * 0.4, offX, D), lookY + lerp(0.9 - 0.25 * S.scroll, 0.25, D) - S.mys * 0.15 * (1 - D), dd + 0);
      look.set(lerp(colX, offX, D), lookY, 0);
      camera.position.copy(camPos); camera.lookAt(look);
      renderer.render(scene, camera);

      if (!pending && !$("[data-sr-loading]").classList.contains("is-done") && time > 0.15) $("[data-sr-loading]").classList.add("is-done");
      if (!reduce) { perfN++; perfT += now - perfLast; perfLast = now;
        if (perfN === 40) { if (perfT / perfN > 26 && pr > 1) { pr = Math.max(1, pr - 0.25); renderer.setPixelRatio(pr); renderer.setSize(W, Hh, false); } perfN = 0; perfT = 0; } }
      idle += dt;
      var moving = Math.abs(S.cur - S.target) > 1e-3 || Math.abs(S.detailT - S.detail) > 1e-3 || Math.abs(S.zoom - S.zoomT) > 1e-3 || Math.abs(S.yaw - S.yawT) > 1e-3 || pending > 0
        || Math.abs(S.mxs - (coarse ? 0 : S.mx)) > 1e-3 || Math.abs(S.mys - (coarse ? 0 : S.my)) > 1e-3 || items.some(function (it) { return it.views.some(function (v, vi) { return Math.abs(v.w - (vi === it.view ? 1 : 0)) > 1e-3; }); });
      if (running && (moving || idle < 0.5)) raf = requestAnimationFrame(frame);
    }
    document.addEventListener("visibilitychange", function () { running = !document.hidden; if (running) { last = performance.now(); kick(); } });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { running = e[0].isIntersecting && !document.hidden; if (running) { last = performance.now(); kick(); } }).observe(host);
    resize();
    syncRail();
    root.dataset.mode = "webgl";
    // bench: tam sahnenin bir karesini çizme süresi (ms), test ve performans ölçümü için
    var bench = function (n) { var gl = renderer.getContext(), px = new Uint8Array(4), t0 = performance.now(); for (var i = 0; i < n; i++) { renderer.render(scene, camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return (performance.now() - t0) / n; };
    root._sr = { S: S, items: items, open: open, close: close, go: go, setView: setView, center: center, camera: camera, renderer: renderer, bench: bench };
    kick();
  }
})();
