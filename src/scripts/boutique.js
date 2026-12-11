// Dijital butik: tek, sürekli bir WebGL mekânı (three.js, yalnızca bu sayfa yükler).
// Kurgu (kullanıcının ChatGPT görselleri): dış cephe → mermer koridor → rotunda → ILUMA i / ONE / PRIME salonları.
// Kamera her zaman aynı sahnede hareket eder: fotoğraf değişimi, geçiş efekti, video yok.
// Parmak yukarı: ilerle · aşağı: geri · sağa/sola: dön · ürüne dokun: yaklaş ve incele · iki parmak: ileri/geri.
(function () {
  var root = document.querySelector("[data-bq]");
  if (!root) return;
  if (window.__bqStop) window.__bqStop();
  var BASE = new URL(root.dataset.src, location.href).href;
  var DATA = JSON.parse(root.querySelector("[data-bq-data]").textContent);
  var host = root.querySelector("[data-bq-canvas]");
  var $ = function (s) { return root.querySelector(s); };
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var coarse = matchMedia("(pointer: coarse)").matches;
  var fail = function () { $("[data-bq-loading]").classList.add("is-done"); $("[data-bq-fail]").hidden = false; };
  var fontsReady = Promise.race([
    Promise.all([document.fonts.load('600 64px "Cormorant Garamond"'), document.fonts.load('400 64px "EB Garamond"')]).catch(function () {}),
    new Promise(function (r) { setTimeout(r, 1500); }),
  ]);
  Promise.all([import(BASE + DATA.three), fontsReady]).then(function (m) { start(m[0]); }, fail);

  function start(THREE) {
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: (devicePixelRatio || 1) < 2, powerPreference: "high-performance" });
    } catch (e) { return fail(); }
    var maxPR = Math.min(devicePixelRatio || 1, coarse ? 1.5 : 2), pr = maxPR;
    renderer.setPixelRatio(pr);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    host.appendChild(renderer.domElement);
    renderer.domElement.addEventListener("webglcontextlost", function (e) { e.preventDefault(); fail(); });

    var scene = new THREE.Scene();
    var FOG = 0x2a0b12;
    scene.background = new THREE.Color(0x14040a);
    scene.fog = new THREE.Fog(FOG, 12, 46);
    var camera = new THREE.PerspectiveCamera(60, 1, 0.08, 90);
    camera.rotation.order = "YXZ";

    // ---------- Malzemeler (krem mermer, bordo kadife, şampanya altın) ----------
    var loader = new THREE.TextureLoader();
    var tex = function (path, rx, ry) {
      var t = loader.load(BASE + path, kick);
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx || 1, ry || 1);
      t.anisotropy = 4;
      return t;
    };
    var L = function (c, o) { return new THREE.MeshLambertMaterial(Object.assign({ color: c }, o || {})); };
    var S = function (c, r, m, o) { return new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: m }, o || {})); };
    var VT1 = tex(DATA.velvet, 1, 1), VT2 = tex(DATA.velvet, 2, 1);
    var M = {
      stone: L(0xeadfcd),
      stoneWarm: L(0xe2d2ba),
      floor: S(0xf1e8da, 0.32, 0),
      gold: S(0xd6b071, 0.32, 0.55, { emissive: 0x3a2508 }),
      goldGlow: new THREE.MeshBasicMaterial({ color: 0xffe0a6 }),
      wine: L(0x6a1222),
      carpet: L(0x5e0f1d),
      // Kadife: ChatGPT kumaş görseli olduğu gibi (renk çarpanı yok, hafif kendi ışığı: koyu dokunun kararmaması için)
      velvet: L(0xffffff, { map: VT1, emissiveMap: VT1, emissive: 0xffffff, emissiveIntensity: 0.55 }),
      velvetDeep: L(0xffffff, { map: VT2, emissiveMap: VT2, emissive: 0xffffff, emissiveIntensity: 0.45 }),
      glass: new THREE.MeshBasicMaterial({ color: 0xffc77a, transparent: true, opacity: 0.32 }),
      dark: L(0x1a0609),
      leaf: L(0x7d1424),
    };

    var world = new THREE.Group();
    scene.add(world);
    var add = function (geo, mat, x, y, z, ry, parent) {
      var m = new THREE.Mesh(geo, mat);
      m.position.set(x || 0, y || 0, z || 0);
      if (ry) m.rotation.y = ry;
      (parent || world).add(m);
      return m;
    };
    var box = function (w, h, d, mat, x, y, z, ry, parent) { return add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, ry, parent); };
    var plane = function (w, h, mat, x, y, z, ry, parent) { return add(new THREE.PlaneGeometry(w, h), mat, x, y, z, ry, parent); };
    var floorRect = function (x0, x1, z0, z1, mat, y) {
      var m = plane(x1 - x0, z1 - z0, mat || M.floor, (x0 + x1) / 2, y || 0, (z0 + z1) / 2);
      m.rotation.x = -Math.PI / 2;
      return m;
    };
    var ceilRect = function (x0, x1, z0, z1, y, mat) {
      var m = plane(x1 - x0, z1 - z0, mat || M.stoneWarm, (x0 + x1) / 2, y, (z0 + z1) / 2);
      m.rotation.x = Math.PI / 2;
      return m;
    };
    var strip = function (x0, x1, z0, z1, y) { return floorRect(x0, x1, z0, z1, M.gold, y || 0.004); };

    // ---------- Yazı levhaları (tuval dokusu: marka ve koleksiyon adları) ----------
    function label(lines, w, h, opt) {
      opt = opt || {};
      var c = document.createElement("canvas"), k = 512 / w;
      c.width = 512; c.height = Math.round(h * k);
      var g = c.getContext("2d");
      if (opt.bg) { g.fillStyle = opt.bg; g.fillRect(0, 0, c.width, c.height); }
      if (opt.border) { g.strokeStyle = "#d9b77a"; g.lineWidth = 6; g.strokeRect(10, 10, c.width - 20, c.height - 20); }
      g.textAlign = "center"; g.textBaseline = "middle";
      var y = c.height / 2 - ((lines.length - 1) * (opt.gap || 0.32) * c.height) / 2;
      lines.forEach(function (t) {
        var size = (t.size || 0.3) * c.height;
        g.font = (t.weight || 600) + " " + size + "px " + (t.font || '"Cormorant Garamond", Georgia, serif');
        g.fillStyle = t.color || "#e8cd95";
        var txt = t.spacing ? t.text.split("").join(String.fromCharCode(8202)) : t.text;
        g.fillText(txt, c.width / 2, y, c.width * 0.94);
        y += (opt.gap || 0.32) * c.height;
      });
      var t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      return new THREE.MeshBasicMaterial({ map: t, transparent: !opt.bg, depthWrite: !!opt.bg, fog: !!opt.fog });
    }
    var shadowTex = (function () {
      var c = document.createElement("canvas"); c.width = c.height = 128;
      var g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 4, 64, 64, 62);
      r.addColorStop(0, "rgba(0,0,0,.55)"); r.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = r; g.fillRect(0, 0, 128, 128);
      return new THREE.CanvasTexture(c);
    })();
    var shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });

    // ---------- Sütunlar: oluklu gövde, kaide, iyon başlığı (InstancedMesh: az çizim çağrısı) ----------
    var parts = {};
    function part(key, geo, mat) { if (!parts[key]) parts[key] = { geo: geo, mat: mat, list: [] }; return parts[key]; }
    function fluted(r, h) {
      var g = new THREE.CylinderGeometry(r, r * 1.06, h, 48, 1, true);
      var p = g.attributes.position;
      for (var i = 0; i < p.count; i++) {
        var x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), f = 1 - 0.05 * (0.5 + 0.5 * Math.cos(a * 20));
        p.setX(i, x * f); p.setZ(i, z * f);
      }
      g.computeVertexNormals();
      return g;
    }
    var tmp = new THREE.Object3D();
    function column(x, z, h, r, ry) {
      // h: toplam yükseklik (kaide + gövde + başlık)
      var base = 0.2 * r / 0.3, cap = 0.34 * r / 0.3, shaft = h - base - cap, key = h.toFixed(2) + "_" + r.toFixed(2);
      var put = function (k, geo, mat, px, py, pz, rx, rz) {
        tmp.position.set(x + px, py, z + pz); tmp.rotation.set(rx || 0, ry || 0, rz || 0); tmp.updateMatrix();
        part(k + key, geo, mat).list.push(tmp.matrix.clone());
      };
      put("pl", new THREE.BoxGeometry(r * 2.7, base * 0.5, r * 2.7), M.stone, 0, base * 0.25, 0);
      put("tb", new THREE.TorusGeometry(r * 1.08, r * 0.14, 8, 32), M.stone, 0, base * 0.62, 0, Math.PI / 2);
      put("gb", new THREE.TorusGeometry(r * 1.02, r * 0.05, 6, 32), M.gold, 0, base * 0.92, 0, Math.PI / 2);
      put("sh", fluted(r, shaft), M.stone, 0, base + shaft / 2, 0);
      put("ec", new THREE.TorusGeometry(r * 1.0, r * 0.16, 8, 32), M.stone, 0, base + shaft + cap * 0.18, 0, Math.PI / 2);
      put("ab", new THREE.BoxGeometry(r * 2.9, cap * 0.28, r * 2.9), M.stone, 0, base + shaft + cap * 0.82, 0);
      put("ga", new THREE.BoxGeometry(r * 2.95, cap * 0.06, r * 2.95), M.gold, 0, base + shaft + cap * 0.66, 0);
      // volütler: başlığın iki yanında kıvrım
      var vg = new THREE.TorusGeometry(r * 0.24, r * 0.08, 8, 20);
      [-1, 1].forEach(function (s) {
        var c = Math.cos(ry || 0), sn = Math.sin(ry || 0), lx = s * r * 1.15;
        put("vo" + s, vg, M.stoneWarm, lx * c, base + shaft + cap * 0.45, -lx * sn);
      });
    }
    function flushParts() {
      Object.keys(parts).forEach(function (k) {
        var p = parts[k], im = new THREE.InstancedMesh(p.geo, p.mat, p.list.length);
        p.list.forEach(function (m, i) { im.setMatrixAt(i, m); });
        im.instanceMatrix.needsUpdate = true;
        im.computeBoundingSphere();
        world.add(im);
      });
    }
    function archRing(R, tube, x, y, z, ry, mat) {
      var m = add(new THREE.TorusGeometry(R, tube, 8, 28, Math.PI), mat || M.gold, x, y, z);
      m.rotation.y = ry || 0;
      return m;
    }
    // Avize: altın halka + mum ışıkları
    var candleGeo = new THREE.SphereGeometry(0.045, 8, 6), candles = [];
    function chandelier(x, y, z, R) {
      var g = new THREE.Group(); g.position.set(x, y, z); world.add(g);
      var ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.035, 8, 48), M.gold); ring.rotation.x = Math.PI / 2; g.add(ring);
      var glow = new THREE.Mesh(new THREE.TorusGeometry(R, 0.012, 6, 64), M.goldGlow); glow.rotation.x = Math.PI / 2; glow.position.y = -0.03; g.add(glow);
      var n = Math.max(8, Math.round(R * 10));
      for (var i = 0; i < n; i++) {
        var a = (i / n) * Math.PI * 2;
        tmp.position.set(x + Math.cos(a) * R, y + 0.09, z + Math.sin(a) * R); tmp.rotation.set(0, 0, 0); tmp.updateMatrix();
        candles.push(tmp.matrix.clone());
      }
      var rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.6, 6), M.gold); rod.position.y = 0.8; g.add(rod);
    }

    // =========================== MEKÂN ===========================
    // 1) Dış cephe ve giriş (z ≥ 0)
    floorRect(-12, 12, 0, 16, M.stoneWarm);
    for (var sx = -10; sx <= 10; sx += 2) strip(sx - 0.02, sx + 0.02, 0.6, 16);
    var facade = new THREE.Shape();
    facade.moveTo(-10, 0); facade.lineTo(10, 0); facade.lineTo(10, 11); facade.lineTo(-10, 11); facade.lineTo(-10, 0);
    var hole = new THREE.Path();
    hole.moveTo(-1.8, 0); hole.lineTo(1.8, 0); hole.lineTo(1.8, 3.6); hole.absarc(0, 3.6, 1.8, 0, Math.PI, false); hole.lineTo(-1.8, 0);
    facade.holes.push(hole);
    var fg = new THREE.ExtrudeGeometry(facade, { depth: 0.6, bevelEnabled: false, curveSegments: 24 });
    add(fg, M.stone, 0, 0, -0.6);
    [-6.4, -2.8, 2.8, 6.4].forEach(function (x) { column(x, 0.55, 7.2, 0.34, 0); });
    box(20, 0.7, 1.2, M.stone, 0, 7.55, 0.4);
    box(20, 0.06, 1.25, M.gold, 0, 7.18, 0.4);
    box(20, 0.35, 1.0, M.stoneWarm, 0, 8.05, 0.3);
    // Kemer çerçevesi ve tente
    archRing(1.95, 0.12, 0, 3.6, 0.05, 0, M.stoneWarm);
    archRing(2.1, 0.035, 0, 3.6, 0.12, 0, M.gold);
    var awn = add(new THREE.SphereGeometry(2.25, 32, 12, 0, Math.PI, 0, Math.PI / 2), M.wine, 0, 5.05, 0.05);
    awn.scale.set(1, 0.85, 0.75);
    var awnEdge = add(new THREE.TorusGeometry(2.25, 0.04, 6, 40, Math.PI), M.gold, 0, 5.05, 0.06);
    awnEdge.scale.set(1, 1, 1);
    plane(4.2, 0.9, label([{ text: DATA.brand, size: 0.48, spacing: 1 }, { text: DATA.city, size: 0.22, spacing: 1 }], 4.2, 0.9, { gap: 0.46 }), 0, 5.75, 1.95).rotation.x = -0.25;
    plane(0.8, 0.8, label([{ text: "⚜", size: 0.9, font: "Georgia, serif" }], 0.8, 0.8), 0, 6.95, 1.0).rotation.x = -0.75;
    plane(9, 1.1, label([{ text: DATA.brand, size: 0.5, spacing: 1 }, { text: DATA.city, size: 0.2, spacing: 1 }], 9, 1.1, { gap: 0.46 }), 0, 9.1, 0.82);
    // Kapı kanatları (menteşeli; içeri girerken açılır) ve kemerli cam
    var doors = [-1, 1].map(function (s) {
      var pivot = new THREE.Group(); pivot.position.set(s * 1.8, 0, -0.3); world.add(pivot);
      box(1.8, 3.6, 0.08, M.glass, -s * 0.9, 1.8, 0, 0, pivot);
      box(0.08, 3.6, 0.1, M.gold, -s * 1.76, 1.8, 0, 0, pivot);
      box(0.08, 3.6, 0.1, M.gold, -s * 0.04, 1.8, 0, 0, pivot);
      for (var yy = 0.05; yy < 3.7; yy += 0.9) box(1.8, 0.06, 0.1, M.gold, -s * 0.9, yy, 0, 0, pivot);
      box(0.05, 3.5, 0.1, M.gold, -s * 0.9, 1.8, 0, 0, pivot);
      return { pivot: pivot, s: s };
    });
    var transom = new THREE.Shape(); transom.absarc(0, 0, 1.8, 0, Math.PI, false); transom.lineTo(1.8, 0);
    add(new THREE.ShapeGeometry(transom, 24), M.glass, 0, 3.6, -0.3);
    for (var st = 0; st < 3; st++) box(7 - st * 0.9, 0.05, 0.6, st % 2 ? M.stone : M.stoneWarm, 0, 0.025, 2.0 - st * 0.6);
    [-3.9, 3.9].forEach(function (x) {
      add(new THREE.CylinderGeometry(0.42, 0.32, 0.8, 20), M.gold, x, 0.4, 1.4);
      var bush = add(new THREE.IcosahedronGeometry(0.62, 1), M.leaf, x, 1.25, 1.4); bush.scale.y = 0.85;
      add(new THREE.SphereGeometry(0.14, 12, 8), M.goldGlow, x * 0.82, 3.3, 0.7);
      box(0.12, 0.5, 0.12, M.gold, x * 0.82, 3.0, 0.62);
    });

    // 2) Mermer koridor (z: 0 … -36): sütunlu kemerler, kadife perdeler, bordo halı, avizeler
    var CZ0 = -0.3, CZ1 = -36;
    floorRect(-3.6, 3.6, CZ1, CZ0);
    floorRect(-0.95, 0.95, CZ1, CZ0, M.carpet, 0.006);
    strip(-1.05, -0.95, CZ1, CZ0, 0.007); strip(0.95, 1.05, CZ1, CZ0, 0.007);
    strip(-2.25, -2.2, CZ1, CZ0); strip(2.2, 2.25, CZ1, CZ0);
    for (var z = -2; z > CZ1; z -= 2) { strip(-3.6, -1.05, z - 0.02, z + 0.02); strip(1.05, 3.6, z - 0.02, z + 0.02); }
    [-1, 1].forEach(function (s) {
      plane(36, 5.2, M.stone, s * 3.6, 2.6, (CZ0 + CZ1) / 2, -s * Math.PI / 2);
      for (var z = -3; z > CZ1; z -= 4) {
        column(s * 2.7, z, 5, 0.3, 0);
        if (z - 4 > CZ1) {
          archRing(2, 0.09, s * 2.7, 5, z - 2, Math.PI / 2, M.stoneWarm);
          plane(3.3, 4.6, M.velvet, s * 3.55, 2.4, z - 2, -s * Math.PI / 2);
          box(0.06, 0.06, 3.4, M.gold, s * 3.5, 4.75, z - 2);
          add(new THREE.SphereGeometry(0.09, 10, 8), M.goldGlow, s * 3.4, 3.1, z - 0.4);
        }
      }
    });
    var vault = add(new THREE.CylinderGeometry(3.6, 3.6, -CZ1, 32, 1, true, Math.PI / 2, Math.PI), M.stoneWarm, 0, 5.2, CZ1 / 2);
    vault.rotation.x = Math.PI / 2; vault.material = M.stoneWarm.clone(); vault.material.side = THREE.DoubleSide;
    for (var zr = -3; zr > CZ1; zr -= 4) archRing(3.5, 0.11, 0, 5.2, zr, 0, M.stone);
    for (var zc = -7; zc > CZ1 + 2; zc -= 8) chandelier(0, 5.2, zc, 0.9);

    // 3) Rotunda (merkez 0,-42): sütun halkası, kubbe, altın halka avize, sancak, teşhir sütunu
    var RC = -42, RR = 7.2;
    var disc = add(new THREE.CircleGeometry(RR, 64), M.floor, 0, 0.001, RC); disc.rotation.x = -Math.PI / 2;
    [1.6, 1.7, 4.4, 4.48].forEach(function (r, i) {
      var g = add(new THREE.RingGeometry(r, r + (i % 2 ? 0.06 : 0.03), 64), M.gold, 0, 0.006, RC); g.rotation.x = -Math.PI / 2;
    });
    var wallMat = M.stone.clone(); wallMat.side = THREE.BackSide;
    add(new THREE.CylinderGeometry(RR, RR, 7, 64, 1, true, 0.5, Math.PI - 0.5 - 0.32), wallMat, 0, 3.5, RC);
    add(new THREE.CylinderGeometry(RR, RR, 7, 64, 1, true, Math.PI + 0.32, Math.PI - 0.5 - 0.32), wallMat, 0, 3.5, RC);
    var dome = add(new THREE.SphereGeometry(RR, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), M.stoneWarm.clone(), 0, 7, RC);
    dome.material.side = THREE.BackSide;
    [45, 90, 135, 225, 270, 315].forEach(function (d) {
      var a = (d * Math.PI) / 180;
      column(Math.sin(a) * 5.7, RC + Math.cos(a) * 5.7, 6, 0.34, a);
      plane(3.2, 5, M.velvetDeep, Math.sin(a) * (RR - 0.08), 2.6, RC + Math.cos(a) * (RR - 0.08), a + Math.PI);
    });
    chandelier(0, 6.3, RC, 2.6);
    var banner = plane(1.6, 3, label([{ text: "⚜", size: 0.22, font: "Georgia, serif" }], 1.6, 3, { bg: "#6e1424", border: true }), 0, 4.6, RC - 0.02);
    banner.material.side = THREE.DoubleSide;
    // teşhir sütunu + ana sayfa vitrinindeki gerçek ekose ürün (arka planı ayrılmış gerçek fotoğraf)
    add(new THREE.CylinderGeometry(0.85, 0.85, 0.16, 40), M.stone, 0, 0.08, RC);
    column(0, RC, 1.3, 0.48, 0);
    add(new THREE.CylinderGeometry(0.72, 0.72, 0.06, 40), M.stoneWarm, 0, 1.33, RC);
    add(new THREE.TorusGeometry(0.72, 0.018, 6, 48), M.gold, 0, 1.36, RC).rotation.x = Math.PI / 2;
    var fshadow = plane(0.9, 0.9, shadowMat, 0, 1.367, RC); fshadow.rotation.x = -Math.PI / 2;
    var featureTex = loader.load(BASE + DATA.feature.photo, kick); featureTex.colorSpace = THREE.SRGBColorSpace;
    var feature = plane(0.62, 0.9, new THREE.MeshBasicMaterial({ map: featureTex, transparent: true, alphaTest: 0.02 }), 0, 1.36 + 0.12 + 0.45, RC);
    feature.userData.feature = true;

    // 4) Koleksiyon salonu (z -49 … -58): üç kemerli giriş (ILUMA i · ONE · PRIME), kadife perdeler
    var HZ0 = -48.8, HZ1 = -58, HX = 11;
    floorRect(-HX, HX, HZ1, HZ0);
    for (var hx = -10; hx <= 10; hx += 2) strip(hx - 0.02, hx + 0.02, HZ1, HZ0);
    ceilRect(-HX, HX, HZ1, HZ0, 7);
    plane(-HZ1 + HZ0, 7, M.stone, -HX, 3.5, (HZ0 + HZ1) / 2, Math.PI / 2);
    plane(-HZ1 + HZ0, 7, M.stone, HX, 3.5, (HZ0 + HZ1) / 2, -Math.PI / 2);
    plane(HX - 2.1, 7, M.stone, -(HX + 2.1) / 2, 3.5, HZ0, 0);
    plane(HX - 2.1, 7, M.stone, (HX + 2.1) / 2, 3.5, HZ0, 0);
    var ORDER = ["iluma-i", "iluma-i-one", "iluma-i-prime"], SX = { "iluma-i": -7, "iluma-i-one": 0, "iluma-i-prime": 7 };
    var back = new THREE.Shape();
    back.moveTo(-HX, 0); back.lineTo(HX, 0); back.lineTo(HX, 7); back.lineTo(-HX, 7); back.lineTo(-HX, 0);
    ORDER.forEach(function (id) {
      var cx = SX[id], h = new THREE.Path();
      h.moveTo(cx - 1.3, 0); h.lineTo(cx + 1.3, 0); h.lineTo(cx + 1.3, 3.2); h.absarc(cx, 3.2, 1.3, 0, Math.PI, false); h.lineTo(cx - 1.3, 0);
      back.holes.push(h);
    });
    add(new THREE.ShapeGeometry(back, 24), M.wine, 0, 0, HZ1);
    var drape = plane(2 * HX, 1.6, M.velvet, 0, 6.2, HZ1 + 0.05);
    drape.material = M.velvet;
    var hits = [];
    ORDER.forEach(function (id) {
      var cx = SX[id], col = DATA.collections.find(function (c) { return c.id === id; });
      archRing(1.42, 0.1, cx, 3.2, HZ1 + 0.06, 0, M.gold);
      box(0.12, 3.2, 0.16, M.gold, cx - 1.36, 1.6, HZ1 + 0.06);
      box(0.12, 3.2, 0.16, M.gold, cx + 1.36, 1.6, HZ1 + 0.06);
      column(cx - 2.2, HZ1 + 0.45, 5.2, 0.26, 0);
      column(cx + 2.2, HZ1 + 0.45, 5.2, 0.26, 0);
      plane(3.4, 0.7, label([{ text: col.label, size: 0.55, spacing: 1 }], 3.4, 0.7), cx, 5.05, HZ1 + 0.08);
      var hit = box(2.6, 4.4, 0.4, M.gold, cx, 2.2, HZ1 + 0.3); hit.visible = false; hit.userData.salon = id; hits.push(hit);
    });
    chandelier(-5.5, 5.8, -53.4, 1.1); chandelier(5.5, 5.8, -53.4, 1.1);

    // 5) Salonlar: her koleksiyonun ürünleri kendi salonunda, mermer sütunların üzerinde
    var products = [];
    var plaqueGeo = new THREE.PlaneGeometry(0.66, 0.13), photoGeo = new THREE.PlaneGeometry(0.5, 0.5);
    var pending = new THREE.MeshLambertMaterial({ color: 0x2a0a10 });
    function display(p, x, z, ry) {
      column(x, z, 1.12, 0.22, ry);
      var g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; world.add(g);
      box(0.6, 0.6, 0.05, M.gold, 0, 1.47, -0.02, 0, g).rotation.x = -0.12;
      var photo = new THREE.Mesh(photoGeo, pending); photo.position.set(0, 1.47, 0.009); photo.rotation.x = -0.12; g.add(photo);
      box(0.06, 0.2, 0.06, M.gold, 0, 1.18, -0.06, 0, g);
      var pl = new THREE.Mesh(plaqueGeo, label([{ text: p.name, size: 0.42, font: '"EB Garamond", Georgia, serif', weight: 400, color: "#f2e8d8" }], 0.66, 0.13, { bg: "#3a0c16" }));
      pl.position.set(0, 0.86, 0.3); g.add(pl);
      var sh = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.4), shadowMat); sh.rotation.x = -Math.PI / 2; sh.position.set(0, 1.125, -0.02); g.add(sh);
      var hit = box(0.66, 1.9, 0.66, M.gold, x, 0.95, z); hit.visible = false; hit.userData.product = p; hits.push(hit);
      var n = new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry));
      var item = { p: p, photo: photo, pos: new THREE.Vector3(x, 1.47, z), n: n, loaded: false };
      products.push(item);
      hit.userData.item = item;
      return item;
    }
    var SALON_END = {};
    ORDER.forEach(function (id) {
      var cx = SX[id], list = DATA.products.filter(function (p) { return p.collection === id; });
      var rows = Math.ceil(list.length / 2), zEnd = Math.min(-66, -60.4 - (rows - 1) * 1.9 - 2.4);
      SALON_END[id] = zEnd;
      floorRect(cx - 3, cx + 3, zEnd, HZ1);
      floorRect(cx - 0.7, cx + 0.7, zEnd, HZ1, M.carpet, 0.006);
      strip(cx - 0.78, cx - 0.7, zEnd, HZ1, 0.007); strip(cx + 0.7, cx + 0.78, zEnd, HZ1, 0.007);
      ceilRect(cx - 3, cx + 3, zEnd, HZ1, 4.6);
      plane(HZ1 - zEnd, 4.6, M.stone, cx - 3, 2.3, (HZ1 + zEnd) / 2, Math.PI / 2);
      plane(HZ1 - zEnd, 4.6, M.stone, cx + 3, 2.3, (HZ1 + zEnd) / 2, -Math.PI / 2);
      plane(6, 4.6, M.velvetDeep, cx, 2.3, zEnd, 0);
      var col = DATA.collections.find(function (c) { return c.id === id; });
      plane(3.6, 0.9, label([{ text: col.label, size: 0.5, spacing: 1 }, { text: list.length + " KILIF", size: 0.2, spacing: 1 }], 3.6, 0.9, { gap: 0.44 }), cx, 3.6, zEnd + 0.04);
      chandelier(cx, 4.1, (HZ1 + zEnd) / 2, 0.8);
      list.forEach(function (p, i) {
        var s = i % 2 ? 1 : -1, z = -60.4 - Math.floor(i / 2) * 1.9;
        display(p, cx + s * 1.65, z, s < 0 ? Math.PI / 2 - 0.55 : -(Math.PI / 2 - 0.55));
      });
    });
    var cm = new THREE.InstancedMesh(candleGeo, M.goldGlow, candles.length);
    candles.forEach(function (m, i) { cm.setMatrixAt(i, m); });
    world.add(cm);
    flushParts();

    // Işık: yarım küre + üstten sıcak ışık + kamerayı izleyen tek nokta ışık (mobilde ucuz)
    scene.add(new THREE.HemisphereLight(0xfff0dc, 0x6a3a2a, 1.35));
    var sun = new THREE.DirectionalLight(0xffe2b8, 0.9); sun.position.set(2, 10, 6); scene.add(sun);
    var lamp = new THREE.PointLight(0xffc98a, 9, 11, 1.6); scene.add(lamp);

    // ---------- Yürünebilir alan ve rota ağı ----------
    var REG = [
      { r: [-6, 6, 0.9, 12.5], id: "giris" },
      { r: [-1.3, 1.3, -1.4, 0.9], id: "giris" },
      { r: [-2.0, 2.0, -37.2, -1.4], id: "koridor" },
      { c: [0, RC, 5.0], id: "rotunda" },
      { r: [-1.7, 1.7, -50, -45], id: "rotunda" },
      { r: [-10.2, 10.2, -57.3, -49.4], id: "rotunda" },
    ];
    ORDER.forEach(function (id) {
      var cx = SX[id];
      REG.push({ r: [cx - 1.1, cx + 1.1, -59.2, -57.3], id: id });
      REG.push({ r: [cx - 0.95, cx + 0.95, SALON_END[id] + 0.9, -59.2], id: id });
    });
    function inside(g, x, z) {
      if (g.r) return x >= g.r[0] && x <= g.r[1] && z >= g.r[2] && z <= g.r[3];
      var dx = x - g.c[0], dz = z - g.c[1]; return dx * dx + dz * dz <= g.c[2] * g.c[2];
    }
    function nearestIn(g, x, z) {
      if (g.r) return [Math.min(Math.max(x, g.r[0]), g.r[1]), Math.min(Math.max(z, g.r[2]), g.r[3])];
      var dx = x - g.c[0], dz = z - g.c[1], d = Math.hypot(dx, dz) || 1, k = Math.min(1, g.c[2] / d);
      return [g.c[0] + dx * k, g.c[1] + dz * k];
    }
    function walk(x, z) {
      var best = null, bd = 1e9;
      for (var i = 0; i < REG.length; i++) {
        if (inside(REG[i], x, z)) { best = [x, z]; break; }
        var q = nearestIn(REG[i], x, z), d = (q[0] - x) * (q[0] - x) + (q[1] - z) * (q[1] - z);
        if (d < bd) { bd = d; best = q; }
      }
      // rotunda ortasındaki teşhir sütunu: etrafından dolaş
      var dx = best[0], dz = best[1] - RC, dd = Math.hypot(dx, dz);
      if (dd < 1.5) { var k = 1.5 / (dd || 1); best = [dx * k || 1.5, RC + dz * k]; }
      return best;
    }
    function regionAt(x, z) {
      for (var i = 0; i < REG.length; i++) if (inside(REG[i], x, z)) return REG[i].id;
      return "giris";
    }
    var NODES = { E: [0, 10.5], D: [0, 0], C1: [0, -12], C2: [0, -24], C3: [0, -35], Ra: [0, -37.6], Rs: [2.4, -42], Rb: [0, -46.4], H: [0, -52] };
    var EDGES = [["E", "D"], ["D", "C1"], ["C1", "C2"], ["C2", "C3"], ["C3", "Ra"], ["Ra", "Rs"], ["Rs", "Rb"], ["Rb", "H"]];
    ORDER.forEach(function (id) {
      var cx = SX[id];
      NODES["A" + id] = [cx, -55.6]; NODES["S" + id] = [cx, -60]; NODES["T" + id] = [cx, SALON_END[id] + 1.2];
      EDGES.push(["H", "A" + id], ["A" + id, "S" + id], ["S" + id, "T" + id]);
    });
    function nearestNode(x, z) {
      var reg = regionAt(x, z), best = null, bd = 1e9;
      Object.keys(NODES).forEach(function (k) {
        var n = NODES[k];
        if (regionAt(n[0], n[1]) !== reg && reg !== "rotunda" && reg !== "giris" && reg !== "koridor") return;
        var d = Math.hypot(n[0] - x, n[1] - z);
        if (d < bd) { bd = d; best = k; }
      });
      return best;
    }
    function path(a, b) {
      var prev = {}, q = [a]; prev[a] = null;
      while (q.length) {
        var u = q.shift(); if (u === b) break;
        EDGES.forEach(function (e) {
          var v = e[0] === u ? e[1] : e[1] === u ? e[0] : null;
          if (v && !(v in prev)) { prev[v] = u; q.push(v); }
        });
      }
      var out = []; for (var n = b; n; n = prev[n]) out.unshift(n);
      return out;
    }

    // ---------- Kamera ----------
    var EYE = 1.6;
    var cam = { x: 0, z: 10.5, yaw: 0, pitch: -0.03 };
    var tgt = { x: 0, z: 10.5, yaw: 0, pitch: -0.03 };
    var route = [], doorOpen = 0, doorTarget = 0, raf = 0, last = 0, entered = false, focused = null;
    var frames = [], lastRegion = "";
    function size() {
      var w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = w / h < 0.8 ? 68 : w / h < 1.2 ? 62 : 54;
      camera.updateProjectionMatrix();
      kick();
    }
    function angDiff(a, b) { var d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; }
    function routeTo(x, z, yaw, via) {
      var a = nearestNode(cam.x, cam.z), b = via || nearestNode(x, z), ids = path(a, b);
      route = ids.map(function (k) { return { x: NODES[k][0], z: NODES[k][1] }; });
      if (route.length && Math.hypot(route[0].x - cam.x, route[0].z - cam.z) < 0.4) route.shift();
      route.push({ x: x, z: z, yaw: yaw, end: true });
      kick();
    }
    var STOPS = {
      giris: function () { routeTo(0, 10.5, 0); },
      koridor: function () { routeTo(0, -6, 0); },
      rotunda: function () { routeTo(0, -39.4, 0); },
    };
    ORDER.forEach(function (id) { STOPS[id] = function () { routeTo(SX[id], -59.6, 0); }; });

    function frame(t) {
      raf = 0;
      if (!root.isConnected) return stop();
      var dt = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60;
      last = t;
      var moving = false;
      if (route.length) {
        var wp = route[0], dx = wp.x - cam.x, dz = wp.z - cam.z, d = Math.hypot(dx, dz);
        var v = reduce ? 1e9 : Math.min(7, Math.max(1.6, d * 1.6 + 1.2));
        if (v * dt >= d) {
          cam.x = wp.x; cam.z = wp.z; route.shift();
          if (wp.end) tgt.yaw = wp.yaw != null ? wp.yaw : cam.yaw;
        } else {
          cam.x += (dx / d) * v * dt; cam.z += (dz / d) * v * dt;
          if (d > 0.6) tgt.yaw = cam.yaw + angDiff(cam.yaw, Math.atan2(-dx, -dz));
        }
        tgt.x = cam.x; tgt.z = cam.z;
        moving = true;
      } else {
        var k = reduce ? 1 : 1 - Math.exp(-dt / 0.16);
        cam.x += (tgt.x - cam.x) * k; cam.z += (tgt.z - cam.z) * k;
        if (Math.abs(tgt.x - cam.x) > 0.002 || Math.abs(tgt.z - cam.z) > 0.002) moving = true;
        else { cam.x = tgt.x; cam.z = tgt.z; }
      }
      tgt.pitch = focused ? -0.08 : cam.z > 2 ? 0.1 : -0.03;
      var ky = reduce ? 1 : 1 - Math.exp(-dt / (route.length ? 0.3 : 0.14));
      var dy = angDiff(cam.yaw, tgt.yaw);
      cam.yaw += dy * ky; cam.pitch += (tgt.pitch - cam.pitch) * ky;
      if (Math.abs(dy) > 0.0005 || Math.abs(tgt.pitch - cam.pitch) > 0.0005) moving = true;
      else { cam.yaw = cam.yaw + dy; cam.pitch = tgt.pitch; }
      // kapılar: yaklaşınca açılır
      doorTarget = cam.z < 6.5 || entered ? 1 : 0;
      var dd = doorTarget - doorOpen;
      if (Math.abs(dd) > 0.002) { doorOpen += dd * (reduce ? 1 : 1 - Math.exp(-dt / 0.35)); moving = true; } else doorOpen = doorTarget;
      doors.forEach(function (o) { o.pivot.rotation.y = o.s * doorOpen * 1.75; });

      camera.position.set(cam.x, EYE, cam.z);
      camera.rotation.set(cam.pitch, cam.yaw, 0);
      lamp.position.set(cam.x - Math.sin(cam.yaw) * 2, 3.2, cam.z - Math.cos(cam.yaw) * 2);
      feature.rotation.y = Math.atan2(cam.x - feature.position.x, cam.z - feature.position.z);
      lazy();
      renderer.render(scene, camera);
      var reg = regionAt(cam.x, cam.z);
      if (reg !== lastRegion) { lastRegion = reg; root.dataset.region = reg; stopsEl.forEach(function (b) { b.setAttribute("aria-current", b.dataset.bqStop === reg ? "true" : "false"); }); }
      adapt(dt, moving);
      if (moving) raf = requestAnimationFrame(frame);
      else { last = 0; root.dataset.idle = "1"; }
    }
    function kick() { root.dataset.idle = ""; if (!raf) raf = requestAnimationFrame(frame); }
    // Uyarlanır kalite: hareket sırasında kareler yavaşsa çözünürlük düşer, hızlıysa geri yükselir.
    function adapt(dt, moving) {
      if (!moving) return;
      frames.push(dt);
      if (frames.length < 40) return;
      var avg = frames.reduce(function (a, b) { return a + b; }, 0) / frames.length;
      frames = [];
      var next = avg > 0.026 ? Math.max(0.75, pr - 0.25) : avg < 0.014 ? Math.min(maxPR, pr + 0.25) : pr;
      if (next !== pr) { pr = next; renderer.setPixelRatio(pr); size(); }
      root.dataset.pr = pr;
    }
    // Ürün fotoğrafları kamera yaklaşınca yüklenir.
    function lazy() {
      for (var i = 0; i < products.length; i++) {
        var it = products[i];
        if (it.loaded || !it.p.photo) continue;
        if (Math.hypot(it.pos.x - cam.x, it.pos.z - cam.z) < 16) load(it);
      }
    }
    function load(it) {
      it.loaded = true;
      loader.load(BASE + it.p.photo, function (t) {
        t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
        it.photo.material = new THREE.MeshBasicMaterial({ map: t });
        root.dataset.photos = (+root.dataset.photos || 0) + 1;
        kick();
      });
    }

    // ---------- Ürün inceleme ----------
    var panel = $("[data-bq-panel]");
    function focus(it) {
      if (!it.loaded) load(it);
      var vx = it.pos.x + it.n.x * 1.55, vz = it.pos.z + it.n.z * 1.55;
      var q = walk(vx, vz);
      routeTo(q[0], q[1], Math.atan2(it.n.x, it.n.z));
      tgt.pitch = -0.08;
      openPanel(it.p.name, it.p.device, it.p.photo, it.p.shopier, it.p.href);
      focused = it;
      root.dataset.focus = it.p.slug;
    }
    function openPanel(name, device, photo, buy, href) {
      $("[data-bq-name]").textContent = name;
      $("[data-bq-device]").textContent = device ? "Uyumlu: " + device : "Teşhir ürünü";
      var img = $("[data-bq-img]"); img.src = photo ? BASE + photo : ""; img.alt = name; resetZoom();
      $("[data-bq-buy]").href = buy;
      $("[data-bq-open]").href = href;
      $("[data-bq-open]").hidden = !device;
      panel.hidden = false;
    }
    function closePanel() {
      panel.hidden = true; focused = null; delete root.dataset.focus; tgt.pitch = -0.03; kick();
    }
    $("[data-bq-back]").addEventListener("click", function () { closePanel(); host.focus(); });

    // Panel fotoğrafı: iki parmakla / tekerlekle yakınlaştırma, sürükleyerek kaydırma, çift dokunuşla sıfırlama.
    var zoomBox = $("[data-bq-zoom]"), zimg = $("[data-bq-img]"), Z = { s: 1, x: 0, y: 0 }, zp = {};
    function applyZoom() {
      var w = zoomBox.clientWidth, h = zoomBox.clientHeight;
      Z.s = Math.min(4, Math.max(1, Z.s));
      Z.x = Math.min(0, Math.max(w - w * Z.s, Z.x)); Z.y = Math.min(0, Math.max(h - h * Z.s, Z.y));
      zimg.style.transform = "translate(" + Z.x + "px," + Z.y + "px) scale(" + Z.s + ")";
      zoomBox.dataset.scale = Z.s.toFixed(2);
    }
    function resetZoom() { Z = { s: 1, x: 0, y: 0 }; applyZoom(); }
    function zoomAt(px, py, s) { var k = s / Z.s; Z.x = px - (px - Z.x) * k; Z.y = py - (py - Z.y) * k; Z.s = s; applyZoom(); }
    zoomBox.addEventListener("pointerdown", function (e) { zp[e.pointerId] = { x: e.offsetX, y: e.offsetY }; try { zoomBox.setPointerCapture(e.pointerId); } catch (_) {} });
    zoomBox.addEventListener("pointermove", function (e) {
      var p = zp[e.pointerId]; if (!p) return;
      var ids = Object.keys(zp), r = zoomBox.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (ids.length === 2) {
        var o = zp[ids[0] == e.pointerId ? ids[1] : ids[0]], d0 = Math.hypot(p.x - o.x, p.y - o.y), d1 = Math.hypot(x - o.x, y - o.y);
        if (d0 > 0) zoomAt((x + o.x) / 2, (y + o.y) / 2, Z.s * (d1 / d0));
      } else if (Z.s > 1) { Z.x += x - p.x; Z.y += y - p.y; applyZoom(); }
      p.x = x; p.y = y;
    });
    var lastTap = 0;
    ["pointerup", "pointercancel"].forEach(function (ev) {
      zoomBox.addEventListener(ev, function (e) {
        delete zp[e.pointerId];
        if (ev === "pointerup") { var n = e.timeStamp; if (n - lastTap < 300) { Z.s > 1 ? resetZoom() : zoomAt(e.offsetX, e.offsetY, 2.2); } lastTap = n; }
      });
    });
    zoomBox.addEventListener("wheel", function (e) { e.preventDefault(); var r = zoomBox.getBoundingClientRect(); zoomAt(e.clientX - r.left, e.clientY - r.top, Z.s * (e.deltaY < 0 ? 1.15 : 1 / 1.15)); }, { passive: false });

    // ---------- Dokunmatik / fare / tekerlek / klavye ----------
    var hint = $("[data-bq-hint]"), enterUi = $("[data-bq-enter]"), nav = $("[data-bq-nav]");
    var stopsEl = [].slice.call(root.querySelectorAll("[data-bq-stop]"));
    function done() { hint.classList.add("is-done"); }
    function enter() {
      if (entered) return;
      entered = true;
      enterUi.hidden = true; nav.hidden = false; hint.hidden = false;
      setTimeout(done, 5000);
      if (cam.z > 1) routeTo(0, -4, 0, "C1");
      kick();
    }
    $("[data-bq-go]").addEventListener("click", function () { enter(); host.focus(); });
    stopsEl.forEach(function (b) { b.addEventListener("click", function () { if (!entered) { entered = true; enterUi.hidden = true; nav.hidden = false; } closePanel(); STOPS[b.dataset.bqStop](); done(); }); });

    function stepForward(m) {
      var q = walk(tgt.x - Math.sin(tgt.yaw) * m, tgt.z - Math.cos(tgt.yaw) * m);
      tgt.x = q[0]; tgt.z = q[1];
      if (!entered && tgt.z < 6) enter();
    }
    var pts = {}, drag = null, pinch0 = 0;
    host.addEventListener("pointerdown", function (e) {
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(pts);
      if (ids.length === 1) drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: e.timeStamp, vx: 0, vy: 0, moved: false };
      else if (ids.length === 2) { var a = pts[ids[0]], b = pts[ids[1]]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); if (drag) drag.moved = true; }
      try { host.setPointerCapture(e.pointerId); } catch (_) {}
    });
    host.addEventListener("pointermove", function (e) {
      var p = pts[e.pointerId]; if (!p) return;
      p.x = e.clientX; p.y = e.clientY;
      var ids = Object.keys(pts);
      if (ids.length === 2) {
        var a = pts[ids[0]], b = pts[ids[1]], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch0) { route = []; stepForward(((d - pinch0) / host.clientHeight) * 6); kick(); }
        pinch0 = d;
        return;
      }
      if (!drag || e.pointerId !== drag.id) return;
      var mx = e.clientX - drag.x, my = e.clientY - drag.y, dt = Math.max(1, e.timeStamp - drag.t);
      if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 7) { drag.moved = true; route = []; if (focused) closePanel(); done(); }
      if (!drag.moved) return;
      var H = host.clientHeight, W = host.clientWidth;
      stepForward((-my / H) * 7);
      tgt.yaw -= (mx / W) * 1.9;
      drag.vx = 0.75 * drag.vx + 0.25 * (mx / dt); drag.vy = 0.75 * drag.vy + 0.25 * (my / dt);
      drag.x = e.clientX; drag.y = e.clientY; drag.t = e.timeStamp;
      kick();
    });
    function up(e) {
      var wasDrag = drag && e.pointerId === drag.id ? drag : null;
      delete pts[e.pointerId];
      if (Object.keys(pts).length < 2) pinch0 = 0;
      if (!wasDrag) return;
      drag = null;
      if (wasDrag.moved) {
        if (!reduce && e.type === "pointerup") {
          stepForward(((-wasDrag.vy * 240) / host.clientHeight) * 7);
          tgt.yaw -= ((wasDrag.vx * 180) / host.clientWidth) * 1.9;
          kick();
        }
      } else if (e.type === "pointerup") tap(e.clientX, e.clientY);
    }
    host.addEventListener("pointerup", up);
    host.addEventListener("pointercancel", up);
    var ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    function pick(cx, cy) {
      var r = host.getBoundingClientRect();
      ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      var list = hits.concat([feature]), hit = ray.intersectObjects(list, false)[0];
      return hit && hit.distance < 22 ? hit.object : null;
    }
    function tap(cx, cy) {
      if (!entered) { enter(); return; }
      var o = pick(cx, cy);
      if (!o) return;
      if (o.userData.item) focus(o.userData.item);
      else if (o.userData.salon) { closePanel(); STOPS[o.userData.salon](); }
      else if (o.userData.feature) {
        routeTo(0, -39.2, 0);
        openPanel(DATA.feature.name, "", DATA.feature.photo, DATA.feature.shopier, DATA.feature.href);
        root.dataset.focus = "teshir";
      }
    }
    host.addEventListener("wheel", function (e) {
      e.preventDefault();
      route = [];
      if (focused) closePanel();
      done();
      var d = e.deltaMode === 1 ? e.deltaY * 30 : e.deltaY;
      stepForward(-d * 0.012);
      if (e.deltaX) tgt.yaw -= e.deltaX * 0.003;
      kick();
    }, { passive: false });
    host.addEventListener("keydown", function (e) {
      var k = e.key;
      if (k === "ArrowUp" || k === "ArrowDown") { e.preventDefault(); route = []; if (focused) closePanel(); if (!entered) enter(); stepForward(k === "ArrowUp" ? 2 : -2); kick(); done(); }
      else if (k === "ArrowLeft" || k === "ArrowRight") { e.preventDefault(); route = []; tgt.yaw += k === "ArrowLeft" ? 0.45 : -0.45; kick(); done(); }
      else if (k === "Enter") {
        e.preventDefault();
        if (!entered) return enter();
        if (focused) { location.href = focused.p.href; return; }
        var o = pick(host.getBoundingClientRect().left + host.clientWidth / 2, host.getBoundingClientRect().top + host.clientHeight * 0.55);
        if (o) tap(host.getBoundingClientRect().left + host.clientWidth / 2, host.getBoundingClientRect().top + host.clientHeight * 0.55);
        else { var n = nearestProduct(); if (n) focus(n); }
      } else if (k === "Escape") closePanel();
    });
    function nearestProduct() {
      var best = null, bd = 6;
      products.forEach(function (it) {
        var dx = it.pos.x - cam.x, dz = it.pos.z - cam.z, d = Math.hypot(dx, dz);
        var ang = Math.abs(angDiff(cam.yaw, Math.atan2(-dx, -dz)));
        if (ang < 0.9 && d < bd) { bd = d; best = it; }
      });
      return best;
    }

    var ro = window.ResizeObserver ? new ResizeObserver(size) : null;
    if (ro) ro.observe(host); else addEventListener("resize", size);
    function stop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (ro) ro.disconnect();
      renderer.dispose();
      window.__bqStop = null;
    }
    window.__bqStop = stop;
    size();
    renderer.render(scene, camera);
    $("[data-bq-loading]").classList.add("is-done");
    enterUi.hidden = false;
    root.classList.add("is-ready");
    // Testler ve hata ayıklama için (kullanıcıya görünmez).
    root._bq = {
      cam: cam, tgt: tgt, products: products, stops: STOPS, region: function () { return regionAt(cam.x, cam.z); },
      enter: enter, focus: function (slug) { var it = products.filter(function (x) { return x.p.slug === slug; })[0]; if (it) focus(it); return !!it; },
      screenOf: function (slug) {
        var it = products.filter(function (x) { return x.p.slug === slug; })[0];
        var v = it.pos.clone().project(camera), r = host.getBoundingClientRect();
        return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height, behind: v.z > 1 };
      },
      pickAt: function (x, y) { var o = pick(x, y); return o && o.userData.item ? o.userData.item.p.slug : null; },
      busy: function () { return !!raf || route.length > 0; },
    };
    kick();
  }
})();
