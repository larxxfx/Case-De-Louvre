// 3D showroom (/showroom/): gerçek katalog fotoğrafları havada, yay şeklinde; ortadaki ürün kaidenin üstünde.
// Ürün seçilince merkeze gelir, diğerleri geri çekilir. Detayda katalogdaki gerçek açı fotoğrafları arasında geçilir;
// açılar arasında kare üretilmez (360° değildir). Ürün piksellerine ışık/renk uygulanmaz: fotoğraf olduğu gibi çizilir.
// Fare: hafif perspektif · sürükle/oklar: ürün değiştir · dokun/Enter: incele · tekerlek/iki parmak/+−: yakınlaştır.
(function () {
  var root = document.querySelector("[data-sr]");
  if (!root) return;
  var $ = function (s) { return root.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(root.querySelectorAll(s)); };
  var BASE = new URL(root.dataset.src, location.href).href;
  var DATA = JSON.parse($("[data-sr-data]").textContent);
  var P = DATA.products;
  var nb = function (t) { return t.replace(/([A-Z])-(\d+)$/, "$1\u2011$2"); }; // model kodu (C-31) satır sonunda bölünmez
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var coarse = matchMedia("(pointer: coarse)").matches;
  var conn = navigator.connection || {};
  var weak = (navigator.hardwareConcurrency || 4) <= 2 || conn.saveData === true;
  var fail = function () { $("[data-sr-loading]").classList.add("is-done"); $("[data-sr-fail]").hidden = false; root.dataset.mode = "fallback"; };
  if (weak) return fail();
  import(BASE + DATA.three).then(start, fail);

  function start(THREE) {
    var renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" }); } catch (e) { return fail(); }
    var host = $("[data-sr-canvas]");
    var pr = Math.min(devicePixelRatio || 1, coarse ? 1.5 : 2);
    renderer.setPixelRatio(pr);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(renderer.domElement);
    renderer.domElement.setAttribute("aria-hidden", "true");
    renderer.domElement.addEventListener("webglcontextlost", function (e) { e.preventDefault(); fail(); });

    var BG = 0x0b0607;
    var scene = new THREE.Scene();
    scene.background = new THREE.Color(BG);
    var camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);

    // ---------- Stüdyo: koyu zemin, kaidenin üstüne düşen sıcak ışık havuzu ----------
    var radial = function (size, stops) {
      var c = document.createElement("canvas"); c.width = c.height = size;
      var g = c.getContext("2d"), r = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      stops.forEach(function (s) { r.addColorStop(s[0], s[1]); });
      g.fillStyle = r; g.fillRect(0, 0, size, size);
      var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    };
    var floor = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), new THREE.MeshBasicMaterial({
      map: radial(512, [[0, "#3a2a24"], [0.18, "#24171a"], [0.5, "#120a0c"], [1, "#0b0607"]]), depthWrite: false, toneMapped: false,
    }));
    floor.rotation.x = -Math.PI / 2; floor.renderOrder = 0;
    scene.add(floor);
    // Arka perde: ışığın çarptığı dikey yüzey (yalnızca ton farkı; renk geçişi efekti değil, ışık düşüşü).
    var wall = new THREE.Mesh(new THREE.PlaneGeometry(30, 12), new THREE.MeshBasicMaterial({ map: radial(512, [[0, "#1d1214"], [0.55, "#0e0809"], [1, "#0b0607"]]), depthWrite: false, toneMapped: false }));
    wall.position.set(0, 3.2, -9); wall.renderOrder = 0;
    scene.add(wall);

    scene.add(new THREE.AmbientLight(0xffffff, 0.25));
    var spot = new THREE.SpotLight(0xffe7c8, 40, 14, 0.42, 0.65, 1.6);
    spot.position.set(0, 6.5, 1.6); spot.target.position.set(0, 0, 0);
    scene.add(spot, spot.target);
    var rim = new THREE.DirectionalLight(0xc6a36b, 0.6); rim.position.set(-3, 2, -2); scene.add(rim);

    // Kaide: koyu cilalı taş + ince şampanya altın kenar
    var plinth = new THREE.Group();
    var pBody = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.68, 0.16, 96), new THREE.MeshStandardMaterial({ color: 0x1b1315, roughness: 0.28, metalness: 0.55 }));
    pBody.position.y = 0.08;
    var pRim = new THREE.Mesh(new THREE.TorusGeometry(0.625, 0.008, 8, 128), new THREE.MeshStandardMaterial({ color: 0xd2ae74, roughness: 0.3, metalness: 0.85 }));
    pRim.rotation.x = Math.PI / 2; pRim.position.y = 0.162;
    plinth.add(pBody, pRim);
    scene.add(plinth);

    var shadowTex = radial(256, [[0, "rgba(0,0,0,0.85)"], [0.45, "rgba(0,0,0,0.38)"], [1, "rgba(0,0,0,0)"]]);

    // ---------- Ürün katmanları: fotoğraf olduğu gibi (ışık/renk çarpanı yok) ----------
    var VS = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }";
    var FS = [
      "uniform sampler2D map; uniform float uOpacity; uniform float uMirror; varying vec2 vUv;",
      "void main(){ vec4 c = texture2D(map, vUv);",
      "  float a = c.a * uOpacity;",
      "  if (uMirror > 0.5) a *= (1.0 - smoothstep(0.0, 0.42, vUv.y)) * 0.28;", // yansıma: zemine yakın kısım, çabuk sönümlenir
      "  if (a < 0.004) discard;",
      "  gl_FragColor = vec4(c.rgb, a);",
      "  #include <colorspace_fragment>",
      "}",
    ].join("\n");
    var small = Math.min(screen.width, screen.height) < 700 || coarse;
    var RES = small ? 560 : 960;
    var loader = new THREE.TextureLoader();
    var pending = 0;
    var loadTex = function (src, cb) {
      pending++;
      var t = loader.load(BASE + src + "-" + RES + ".webp", function () { pending--; t.needsUpdate = true; if (cb) cb(); }, undefined, function () { pending--; });
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      t.generateMipmaps = true;
      return t;
    };
    var H = 1.5; // ürün yüksekliği (sahne birimi)
    var items = P.map(function (p, i) {
      var g = new THREE.Group();
      var views = p.views.map(function (v, vi) {
        var mat = function (mirror) {
          return new THREE.ShaderMaterial({ uniforms: { map: { value: null }, uOpacity: { value: 0 }, uMirror: { value: mirror } }, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, toneMapped: false });
        };
        var geo = new THREE.PlaneGeometry(H * v.aspect, H);
        geo.translate(0, H / 2, 0); // taban noktası = ürünün alt kenarı
        var m = new THREE.Mesh(geo, mat(0)); m.renderOrder = 3;
        var r = new THREE.Mesh(geo, mat(1)); r.renderOrder = 1; r.scale.y = -1;
        g.add(m);
        scene.add(r);
        return { mesh: m, refl: r, w: vi === p.main ? 1 : 0, loaded: false, src: v.src };
      });
      var sh = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.42), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, toneMapped: false }));
      sh.rotation.x = -Math.PI / 2; sh.renderOrder = 2;
      scene.add(sh);
      scene.add(g);
      var seed = Math.sin((i + 1) * 12.9898) * 43758.5453; seed -= Math.floor(seed);
      return { p: p, g: g, views: views, sh: sh, seed: seed, view: p.main, op: 0, pos: new THREE.Vector3(), rotY: 0, rotZ: 0, scale: 1 };
    });
    var ensureView = function (it, vi) {
      var v = it.views[vi];
      if (v.loaded) return;
      v.loaded = true;
      var t = loadTex(v.src);
      v.mesh.material.uniforms.map.value = t; v.refl.material.uniforms.map.value = t;
    };
    items.forEach(function (it) { ensureView(it, it.p.main); }); // önce yalnızca ana görünümler (diğer açılar detayda yüklenir)

    // ---------- Durum ----------
    var S = { cur: Math.floor(P.length / 2), target: Math.floor(P.length / 2), detail: 0, detailT: 0, zoom: 1, zoomT: 1, yaw: 0, yawT: 0, panX: 0, panY: 0, mx: 0, my: 0, mxs: 0, mys: 0 };
    var center = function () { return Math.round(S.target); };
    var nameEl = $("[data-sr-name]"), devEl = $("[data-sr-device]");
    var picks = $$("[data-sr-pick]");
    var syncRail = function () {
      var p = P[center()];
      nameEl.textContent = nb(p.name); devEl.textContent = p.device;
      picks.forEach(function (b, i) { b.setAttribute("aria-current", i === center() ? "true" : "false"); });
      $("[data-sr-prev]").disabled = center() === 0;
      $("[data-sr-next]").disabled = center() === P.length - 1;
    };
    var go = function (i) { if (S.detail) return; S.target = Math.max(0, Math.min(P.length - 1, i)); syncRail(); kick(); };

    var detail = $("[data-sr-detail]"), viewsEl = $("[data-sr-views]");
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
      detail.hidden = false; root.classList.add("is-detail");
      requestAnimationFrame(function () { $("[data-sr-d-name]").focus({ preventScroll: true }); });
      kick();
    };
    var close = function () {
      if (!S.detail) return;
      var it = items[center()];
      S.detail = 0; S.zoomT = 1; S.yawT = 0; S.panX = S.panY = 0; it.view = it.p.main;
      root.classList.remove("is-detail");
      setTimeout(function () { if (!S.detail) detail.hidden = true; }, reduce ? 0 : 500);
      $("[data-sr-open]").focus({ preventScroll: true });
      kick();
    };
    var zoomBy = function (f) { S.zoomT = Math.max(1, Math.min(2.4, S.zoomT * f)); if (S.zoomT === 1) { S.panX = S.panY = 0; } kick(); };

    $("[data-sr-prev]").addEventListener("click", function () { go(center() - 1); });
    $("[data-sr-next]").addEventListener("click", function () { go(center() + 1); });
    $("[data-sr-open]").addEventListener("click", open);
    $("[data-sr-back]").addEventListener("click", close);
    picks.forEach(function (b) { b.addEventListener("click", function () { go(+b.dataset.srPick); }); });
    viewsEl.addEventListener("click", function (e) { var b = e.target.closest("[data-sr-view]"); if (b) setView(+b.dataset.srView); });
    $$("[data-sr-zoom]").forEach(function (b) { b.addEventListener("click", function () { zoomBy(+b.dataset.srZoom > 0 ? 1.35 : 1 / 1.35); }); });
    addEventListener("keydown", function (e) {
      if (e.target.closest && e.target.closest("a,input,textarea")) return;
      if (e.key === "ArrowLeft") { if (S.detail) setView(items[center()].view - 1); else go(center() - 1); e.preventDefault(); }
      else if (e.key === "ArrowRight") { if (S.detail) setView(items[center()].view + 1); else go(center() + 1); e.preventDefault(); }
      else if (e.key === "Escape" && S.detail) close();
      else if ((e.key === "+" || e.key === "=") && S.detail) zoomBy(1.35);
      else if (e.key === "-" && S.detail) zoomBy(1 / 1.35);
    });

    // ---------- İşaretçi: sürükleme, dokunma, iki parmakla yakınlaştırma ----------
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
      if (cv.setPointerCapture) try { cv.setPointerCapture(e.pointerId); } catch (_) {}
      if (ptrs.size === 2 && S.detail) {
        var a = Array.from(ptrs.values()); pinch = { d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), z: S.zoomT }; drag = null;
      } else if (ptrs.size === 1) drag = { x: e.clientX, y: e.clientY, cur: S.cur, panX: S.panX, panY: S.panY, moved: 0 };
    });
    cv.addEventListener("pointermove", function (e) {
      if (!ptrs.has(e.pointerId)) {
        if (e.pointerType === "mouse") { S.mx = (e.clientX / innerWidth) * 2 - 1; S.my = (e.clientY / innerHeight) * 2 - 1; kick(); }
        return;
      }
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && ptrs.size === 2) {
        var a = Array.from(ptrs.values());
        S.zoomT = Math.max(1, Math.min(2.4, pinch.z * Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) / pinch.d)); kick(); return;
      }
      if (!drag) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
      if (e.pointerType === "mouse") { S.mx = (e.clientX / innerWidth) * 2 - 1; S.my = (e.clientY / innerHeight) * 2 - 1; }
      if (!S.detail) {
        S.target = S.cur = Math.max(-0.35, Math.min(P.length - 0.65, drag.cur - dx / Math.max(160, innerWidth * 0.22)));
      } else if (S.zoomT > 1.02) {
        S.panX = Math.max(-0.6, Math.min(0.6, drag.panX + dx / innerWidth * 1.6 / S.zoomT));
        S.panY = Math.max(-0.7, Math.min(0.7, drag.panY - dy / innerHeight * 1.6 / S.zoomT));
      } else {
        S.yawT = Math.max(-0.45, Math.min(0.45, dx / innerWidth * 1.4));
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
        if (Math.abs(dx) > Math.min(90, innerWidth * 0.12)) setView(items[center()].view + (dx < 0 ? 1 : -1));
        S.yawT = 0;
      }
      kick();
    };
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);
    cv.addEventListener("wheel", function (e) {
      e.preventDefault();
      if (S.detail) zoomBy(e.deltaY < 0 ? 1.12 : 1 / 1.12);
      else if (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? Math.abs(e.deltaX) > 24 : Math.abs(e.deltaY) > 24) {
        var now = performance.now();
        if (!S.wheelAt || now - S.wheelAt > 420) { S.wheelAt = now; go(center() + ((Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) > 0 ? 1 : -1)); }
      }
    }, { passive: false });

    // ---------- Yerleşim ve kamera ----------
    var W = 1, Hh = 1, portrait = false;
    var TX = function () { return portrait ? 0 : 1.0; }, TY = function () { return portrait ? 0.3 : 0.3; };
    var resize = function () {
      W = host.clientWidth; Hh = host.clientHeight; portrait = W / Hh < 0.9;
      renderer.setSize(W, Hh, false);
      camera.aspect = W / Hh; camera.updateProjectionMatrix();
      kick();
    };
    addEventListener("resize", resize);
    resize();

    var damp = function (a, b, k, dt) { return reduce ? b : a + (b - a) * (1 - Math.exp(-k * dt)); };
    var camPos = new THREE.Vector3(), look = new THREE.Vector3();
    var perfN = 0, perfT = 0, perfLast = performance.now();
    var last = performance.now(), time = 0, idle = 0, raf = 0, running = true;
    function kick() { idle = 0; if (!raf && running) raf = requestAnimationFrame(frame); }

    function frame(now) {
      raf = 0;
      var dt = Math.min(0.05, (now - last) / 1000); last = now; time += dt;
      S.cur = drag && !S.detail ? S.cur : damp(S.cur, S.target, 6.5, dt);
      S.detailT = damp(S.detailT, S.detail, 4.2, dt);
      S.zoom = damp(S.zoom, S.zoomT, 8, dt);
      S.yaw = damp(S.yaw, S.yawT, 9, dt);
      S.mxs = damp(S.mxs, coarse ? 0 : S.mx, 3, dt); S.mys = damp(S.mys, coarse ? 0 : S.my, 3, dt);
      var D = S.detailT, c = center();
      var R = portrait ? 2.5 : 3.3, step = portrait ? 0.5 : 0.4;

      items.forEach(function (it, i) {
        var k = i - S.cur, a = k * step, sel = i === c;
        var bob = reduce ? 0 : Math.sin(time * 0.9 + it.seed * 6.28) * 0.045;
        var x = Math.sin(a) * R, z = (Math.cos(a) - 1) * R - Math.abs(k) * 0.1;
        var near = Math.max(0, 1 - Math.abs(k)); // 1 = tam ortada
        var y = 0.3 + (1 - near) * 0.55 + bob;
        var ry = -a * 0.9 + (reduce ? 0 : Math.sin(time * 0.5 + it.seed * 9) * 0.06);
        var rz = (1 - near) * (it.seed - 0.5) * 0.32 + (reduce ? 0 : Math.sin(time * 0.7 + it.seed * 4) * 0.018);
        var s = 0.78 + near * 0.22;
        var op = Math.max(0, Math.min(1, 1.6 - Math.abs(k) * 0.32));
        if (sel) {
          // seçilen ürün öne ve yukarı gelir, dik durur; detayda sürükleme ile hafif perspektif
          var tx = TX(), ty = TY();
          x += (tx - x) * D; y += (ty + bob * 0.5 - y) * D; z += (1.3 - z) * D;
          ry = ry * (1 - D) + S.yaw * D; rz *= 1 - D;
          s += (1.15 - s) * D;
          x += S.panX * D; y += S.panY * D;
        } else {
          z -= 3.2 * D; op *= 1 - 0.9 * D; x *= 1 + 0.4 * D;
        }
        it.g.position.set(x, y, z); it.g.rotation.set(0, ry, rz); it.g.scale.setScalar(s); it.op = op;
        it.views.forEach(function (v, vi) {
          v.w = damp(v.w, vi === it.view ? 1 : 0, 10, dt);
          var o = op * v.w * (v.mesh.material.uniforms.map.value && v.mesh.material.uniforms.map.value.image ? 1 : 0);
          v.mesh.material.uniforms.uOpacity.value = o;
          v.refl.material.uniforms.uOpacity.value = o * (1 - D * 0.6) * (y < 1.2 ? 1 : 0.4);
          v.refl.position.set(x, -y, z); v.refl.rotation.set(0, ry, -rz); v.refl.scale.set(s, -s, s);
        });
        it.sh.position.set(x, 0.003 + (sel ? 0.165 * (1 - D) * near : 0), z);
        it.sh.scale.set(s * (1 + y * 0.6), s * (1 + y * 0.6), 1);
        it.sh.material.opacity = op * Math.max(0, 0.75 - y * 0.55);
      });
      plinth.position.set(TX() * D, (TY() - 0.3) * D, 1.3 * D);

      // kamera: kadraj ekran oranına göre; fare ile hafif perspektif; detayda yakınlaştırma
      var vfov = THREE.MathUtils.degToRad(camera.fov), hf = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect);
      var span = portrait ? 3.1 : 5.2;
      var dist = Math.max(portrait ? 6.4 : 5.6, (span / 2) / Math.tan(hf / 2));
      // detay: ürün masaüstünde ekranın ortasında, telefonda alttaki bilgi panelinin üstünde (%29 hizası)
      var dDist = (portrait ? 7.6 : 6.2) / S.zoom + 1.3;
      var dd = dist + (dDist - dist) * D;
      var vis = 2 * (dd - 1.3) * Math.tan(vfov / 2);
      var pc = TY() + H * 1.15 / 2, dLook = pc - (0.5 - (portrait ? 0.31 : 0.5)) * vis;
      var ly = 0.95 + (dLook - 0.95) * D;
      camPos.set(S.mxs * 0.35 * (1 - D * 0.6), ly + 0.4 + S.mys * -0.18 * (1 - D * 0.5), dd);
      look.set(TX() * D * 0.15, ly, 0);
      camera.position.copy(camPos); camera.lookAt(look);
      renderer.render(scene, camera);

      if (!pending && $("[data-sr-loading]").classList.contains("is-done") === false && time > 0.15) $("[data-sr-loading]").classList.add("is-done");
      // uyarlanır çözünürlük: kare süresi uzun kalırsa piksel oranı adım adım düşer (en az 1)
      if (!reduce) { perfN++; perfT += (now - perfLast); perfLast = now;
        if (perfN === 40) { if (perfT / perfN > 26 && pr > 1) { pr = Math.max(1, pr - 0.25); renderer.setPixelRatio(pr); renderer.setSize(W, Hh, false); } perfN = 0; perfT = 0; } }
      idle += dt;
      var moving = !reduce || Math.abs(S.cur - S.target) > 1e-3 || Math.abs(S.detailT - S.detail) > 1e-3 || Math.abs(S.zoom - S.zoomT) > 1e-3 || pending > 0;
      if (running && (moving || idle < 1)) raf = requestAnimationFrame(frame);
    }
    document.addEventListener("visibilitychange", function () { running = !document.hidden; if (running) { last = performance.now(); kick(); } });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { running = e[0].isIntersecting && !document.hidden; if (running) kick(); }).observe(host);
    syncRail();
    root.dataset.mode = "webgl";
    root._sr = { S: S, items: items, open: open, close: close, go: go, setView: setView, center: center, camera: camera, renderer: renderer, frames: function () { return time; } };
    kick();
  }
})();
