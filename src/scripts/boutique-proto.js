// Butik prototipi: giriş kapısı → mermer koridor → tek ürün sergileme alanı (tek, sürekli WebGL sahnesi).
// Referans: kullanıcının ilettiği ChatGPT görselleri (01 dış cephe, 02 ana koridor, 03 mermer sütunlu sergileme).
// Önceki sürümden farkları: PBR malzemeler + ortam yansıması (altın, cilalı zemin), oluklu ve entasisli sütun gövdesi,
// Attik kaide, yaprak sıralı başlık, profilli kemer ve saçak, kasetli tonoz, gölgeli spot ışık, ürün fotoğraf panosu yerine
// kaide üstünde (arka planı ayrılmış gerçek fotoğraf). Fotoğraf/slayt geçişi yok: kamera aynı mekânda hareket eder.
// Parmak yukarı: ileri · aşağı: geri · sağa/sola: koridorun genişliğinde yana geçiş · ürüne dokun: yaklaş.
(function () {
  var root = document.querySelector("[data-bp]");
  if (!root) return;
  if (window.__bpStop) window.__bpStop();
  var BASE = new URL(root.dataset.src, location.href).href;
  var DATA = JSON.parse(root.querySelector("[data-bq-data]").textContent);
  var host = root.querySelector("[data-bq-canvas]");
  var $ = function (s) { return root.querySelector(s); };
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var coarse = matchMedia("(pointer: coarse)").matches;
  var fail = function () { $("[data-bq-loading]").classList.add("is-done"); $("[data-bq-fail]").hidden = false; };
  var fontsReady = Promise.race([
    document.fonts.load('600 64px "Cormorant Garamond"').catch(function () {}),
    new Promise(function (r) { setTimeout(r, 1500); }),
  ]);
  Promise.all([import(BASE + DATA.three), fontsReady]).then(function (m) { start(m[0]); }, fail);

  function start(THREE) {
    var renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" }); } catch (e) { return fail(); }
    var maxPR = Math.min(devicePixelRatio || 1, coarse ? 1.75 : 2), pr = Math.min(maxPR, 1.5);
    renderer.setPixelRatio(pr);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.appendChild(renderer.domElement);
    renderer.domElement.addEventListener("webglcontextlost", function (e) { e.preventDefault(); fail(); });

    var V3 = THREE.Vector3, V2 = THREE.Vector2, PI = Math.PI;
    var state = {};
    var scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1a0609);
    var camera = new THREE.PerspectiveCamera(55, 1, 0.05, 120);
    camera.rotation.order = "YXZ";

    // ---------- Ortam ışığı: sıcak saray ışığı veren küçük bir oda sahnesinden yansıma haritası (PMREM) ----------
    (function () {
      var env = new THREE.Scene();
      var box = new THREE.Mesh(new THREE.BoxGeometry(20, 10, 40), new THREE.MeshBasicMaterial({ color: 0x3a1a14, side: THREE.BackSide }));
      env.add(box);
      var warm = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.78, 0.5).multiplyScalar(6) });
      for (var i = -2; i <= 2; i++) {
        var p = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.2), warm);
        p.position.set(0, 4.9, i * 7); p.rotation.x = PI / 2; env.add(p);
      }
      var cream = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.95, 0.86, 0.72).multiplyScalar(1.4) });
      [-9.9, 9.9].forEach(function (x) {
        var w = new THREE.Mesh(new THREE.PlaneGeometry(36, 6), cream);
        w.position.set(x, 1, 0); w.rotation.y = x > 0 ? -PI / 2 : PI / 2; env.add(w);
      });
      var pm = new THREE.PMREMGenerator(renderer);
      scene.environment = pm.fromScene(env, 0.035).texture;
      pm.dispose();
    })();

    // ---------- Malzemeler (PBR) ----------
    var loader = new THREE.TextureLoader();
    var tex = function (path, rx, ry, clamp) {
      var t = loader.load(BASE + path, kick);
      if (clamp) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }   // kumaş: aynalama kıvrımlarda V deseni yapar, tek parça gerilir
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;   // küçük doku örneği aynalanarak dikişsiz döşenir
      t.repeat.set(rx || 1, ry || 1);
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      return t;
    };
    var M = {
      stone: new THREE.MeshStandardMaterial({ map: tex(DATA.marble, 2, 2), color: 0xffffff, roughness: 0.3, metalness: 0, envMapIntensity: 0.9 }),
      col: new THREE.MeshStandardMaterial({ map: tex(DATA.marble, 3, 7), color: 0xffffff, roughness: 0.26, metalness: 0, envMapIntensity: 1.0 }),
      stoneShade: new THREE.MeshStandardMaterial({ color: 0xdccbb1, roughness: 0.42, metalness: 0, envMapIntensity: 0.8 }),
      floor: new THREE.MeshPhysicalMaterial({ map: tex(DATA.marble, 6, 30), color: 0xffffff, roughness: 0.16, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.1 }),
      gold: new THREE.MeshStandardMaterial({ map: tex(DATA.gold, 1, 1), color: 0xffffff, roughness: 0.24, metalness: 1, envMapIntensity: 1.4 }),
      candle: new THREE.MeshBasicMaterial({ color: 0xffe2a8 }),
      velvet: new THREE.MeshPhysicalMaterial({ map: tex(DATA.velvet, 1, 1, true), color: 0xffffff, roughness: 0.85, sheen: 1, sheenColor: new THREE.Color(0x9a2234), sheenRoughness: 0.45, envMapIntensity: 0.4 }),
      velvetWide: new THREE.MeshPhysicalMaterial({ map: tex(DATA.velvet, 1, 1, true), color: 0xffffff, roughness: 0.85, sheen: 1, sheenColor: new THREE.Color(0x9a2234), sheenRoughness: 0.45, envMapIntensity: 0.4 }),
      carpet: new THREE.MeshPhysicalMaterial({ color: 0x5e0f1d, roughness: 0.95, sheen: 0.9, sheenColor: new THREE.Color(0xa8323f), sheenRoughness: 0.6, envMapIntensity: 0.3 }),
      wine: new THREE.MeshStandardMaterial({ color: 0x4a0f1c, roughness: 0.7, envMapIntensity: 0.5 }),
      glass: new THREE.MeshPhysicalMaterial({ color: 0xfff3dc, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.16, envMapIntensity: 2, depthWrite: false }),
    };

    // ---------- Geometri yardımcıları ----------
    // Birden çok geometriyi tek parça yapar (ayrı çizim çağrısı olmasın).
    function merge(list) {
      var pos = [], nor = [], uvs = [];
      list.forEach(function (g) {
        var n = g.index ? g.toNonIndexed() : g;
        if (!n.attributes.normal) n.computeVertexNormals();
        pos.push(n.attributes.position.array); nor.push(n.attributes.normal.array);
        uvs.push(n.attributes.uv ? n.attributes.uv.array : new Float32Array(n.attributes.position.count * 2));
      });
      var len = pos.reduce(function (a, b) { return a + b.length; }, 0);
      var P = new Float32Array(len), N = new Float32Array(len), U = new Float32Array(len / 3 * 2), o = 0, ou = 0;
      pos.forEach(function (a, i) { P.set(a, o); N.set(nor[i], o); U.set(uvs[i], ou); o += a.length; ou += uvs[i].length; });
      var g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(P, 3));
      g.setAttribute("normal", new THREE.BufferAttribute(N, 3));
      g.setAttribute("uv", new THREE.BufferAttribute(U, 2));
      g.computeBoundingSphere();
      return g;
    }
    function at(g, x, y, z, rx, ry, rz, s) {
      var m = new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), new V3(s || 1, s || 1, s || 1));
      return g.applyMatrix4(m);
    }
    function lathe(pts, seg) { return new THREE.LatheGeometry(pts.map(function (p) { return new V2(p[0], p[1]); }), seg || 48); }

    // Attik kaide profili: plint üstünde alt tor, skotia (içbükey), üst tor, ince silme.
    function atticBase(R) {
      var p = [[0, 0]], k;
      p.push([R * 1.32, 0]);
      for (k = 0; k <= 8; k++) { var a = -PI / 2 + (k / 8) * PI; p.push([R * 1.2 + Math.cos(a) * R * 0.14, R * 0.14 + Math.sin(a) * R * 0.14]); }
      for (k = 0; k <= 8; k++) { var b = (k / 8) * PI; p.push([R * 1.16 - Math.sin(b) * R * 0.1, R * 0.28 + (k / 8) * R * 0.16]); }
      for (k = 0; k <= 8; k++) { var c = -PI / 2 + (k / 8) * PI; p.push([R * 1.06 + Math.cos(c) * R * 0.1, R * 0.54 + Math.sin(c) * R * 0.1]); }
      p.push([R * 1.02, R * 0.66], [R * 1.0, R * 0.7], [0, R * 0.7]);
      return lathe(p, 56);
    }
    // Oluklu ve entasisli gövde: 24 oluk, oluk uçları yuvarlak biter, gövde yukarı doğru hafif incelir.
    function fluteShaft(R, h, flutes) {
      var radial = flutes * 8, g = new THREE.CylinderGeometry(1, 1, h, radial, 36, true);
      var p = g.attributes.position, v = new V3();
      for (var i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        var t = Math.min(1, Math.max(0, (v.y + h / 2) / h));           // 0 alt, 1 üst
        var r = R * (1 - 0.13 * Math.pow(t, 1.6));                     // entasis / incelme
        var th = Math.atan2(v.z, v.x), f = ((th / (2 * PI)) * flutes % 1 + 1) % 1;
        var prof = f > 0.1 && f < 0.9 ? Math.sin(PI * (f - 0.1) / 0.8) : 0;
        var end = Math.min(1, Math.min(t, 1 - t) / 0.045);             // oluklar uçta yuvarlanarak kapanır
        r *= 1 - 0.055 * prof * Math.sqrt(Math.max(0, end));
        p.setXYZ(i, Math.cos(th) * r, v.y + h / 2, Math.sin(th) * r);
      }
      g.computeVertexNormals();
      return g;
    }
    // Akantus yaprağı: kenarı dilimli, ortası çukur, ucu dışa kıvrılan bükük yüzey.
    function leaf(w, h) {
      var g = new THREE.PlaneGeometry(1, 1, 10, 14), p = g.attributes.position;
      for (var i = 0; i < p.count; i++) {
        var u = p.getX(i), v = p.getY(i) + 0.5;
        var lobes = 1 + 0.16 * Math.sin(v * 7 * PI) * (1 - v * 0.4);
        var width = Math.sin(PI * Math.min(1, v * 1.05 + 0.08)) * 0.5 + 0.5 * (1 - v);
        var x = u * w * width * lobes;
        var cup = Math.cos(u * PI) * 0.018 * (1 - v);
        var curl = Math.pow(v, 2.2) * h * 0.42;
        var y = v * h - Math.pow(Math.max(0, v - 0.78), 2) * h * 2.2;
        p.setXYZ(i, x, y, cup + curl);
      }
      g.computeVertexNormals();
      return g;
    }
    // Korint tipi başlık: çan gövde, iki sıra yaprak, köşelerde helezon, içbükey kenarlı abakus.
    function capital(R) {
      var H = R * 2.3, parts = [], k;
      parts.push(lathe([[0, 0], [R * 0.92, 0], [R * 0.93, H * 0.5], [R * 1.05, H * 0.86], [R * 1.12, H * 0.9], [0, H * 0.9]], 40));
      for (k = 0; k < 8; k++) {
        var a = (k / 8) * 2 * PI;
        parts.push(at(leaf(R * 0.62, H * 0.42), Math.cos(a) * R * 0.9, 0.02, Math.sin(a) * R * 0.9, 0, PI / 2 - a, 0));
        var b = a + PI / 8;
        parts.push(at(leaf(R * 0.6, H * 0.6), Math.cos(b) * R * 0.86, H * 0.14, Math.sin(b) * R * 0.86, 0, PI / 2 - b, 0));
      }
      // köşe helezonları
      for (k = 0; k < 4; k++) {
        var c = PI / 4 + (k / 4) * 2 * PI;
        var pts = [];
        for (var s = 0; s <= 40; s++) { var t = s / 40, ang = t * 2.6 * PI, rr = R * 0.2 * (1 - t * 0.78); pts.push(new V3(0, Math.sin(ang) * rr, Math.cos(ang) * rr - R * 0.2)); }
        var vol = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, R * 0.035, 8, false);
        parts.push(at(vol, Math.cos(c) * R * 1.18, H * 0.72, Math.sin(c) * R * 1.18, 0, -c + PI / 2, 0));
      }
      // abakus: kenarları içbükey kare
      var A = R * 1.42, sh = new THREE.Shape();
      sh.moveTo(-A, -A * 0.84); sh.lineTo(-A * 0.84, -A);
      sh.quadraticCurveTo(0, -A * 0.78, A * 0.84, -A); sh.lineTo(A, -A * 0.84);
      sh.quadraticCurveTo(A * 0.78, 0, A, A * 0.84); sh.lineTo(A * 0.84, A);
      sh.quadraticCurveTo(0, A * 0.78, -A * 0.84, A); sh.lineTo(-A, A * 0.84);
      sh.quadraticCurveTo(-A * 0.78, 0, -A, -A * 0.84);
      var ab = new THREE.ExtrudeGeometry(sh, { depth: H * 0.08, bevelEnabled: true, bevelThickness: H * 0.02, bevelSize: H * 0.02, bevelSegments: 2, curveSegments: 10 });
      parts.push(at(ab, 0, H * 0.9, 0, -PI / 2, 0, 0));
      // abakus ortası çiçekleri
      for (k = 0; k < 4; k++) { var d = (k / 4) * 2 * PI; parts.push(at(new THREE.SphereGeometry(R * 0.07, 10, 8), Math.cos(d) * A * 0.83, H * 0.95, Math.sin(d) * A * 0.83)); }
      return { geo: merge(parts), h: H * 1.02 };
    }
    // Sütun: plint + Attik kaide + oluklu gövde + altın bilezik + başlık. Parçalar örneklenmiş (InstancedMesh).
    function columnSet(R, totalH, list, opts) {
      opts = opts || {};
      var plinthH = R * 0.5, base = atticBase(R), baseH = R * 0.7, cap = capital(R * 0.87);
      var shaftH = totalH - plinthH - baseH - cap.h;
      var plinth = new THREE.BoxGeometry(R * 2.75, plinthH, R * 2.75); plinth.translate(0, plinthH / 2, 0);
      base.translate(0, plinthH, 0);
      var shaft = fluteShaft(R, shaftH, 24); shaft.translate(0, plinthH + baseH, 0);
      var ring = new THREE.TorusGeometry(R * 0.9, R * 0.05, 8, 48); ring.rotateX(PI / 2); ring.translate(0, plinthH + baseH + shaftH - R * 0.02, 0);
      var capG = cap.geo.clone(); capG.translate(0, plinthH + baseH + shaftH, 0);
      var stoneG = merge([plinth, base, capG]);
      var mk = function (g, mat, shadow) {
        var m = new THREE.InstancedMesh(g, mat, list.length), d = new THREE.Object3D();
        list.forEach(function (q, i) { d.position.set(q[0], q[1] || 0, q[2]); d.rotation.y = q[3] || 0; d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
        m.castShadow = !!shadow; m.receiveShadow = true;
        scene.add(m); return m;
      };
      mk(stoneG, M.stone, opts.shadow); mk(shaft, M.col, opts.shadow); mk(ring, M.gold, false);
      return totalH;
    }
    // Profilli kemer (arşivolt): basamaklı silmeler bir yarım daire boyunca çekilir.
    class ArcCurve extends THREE.Curve {
      constructor(r) { super(); this.r = r; }
      getPoint(t, o) { var a = PI * t; return (o || new V3()).set(-Math.cos(a) * this.r, Math.sin(a) * this.r, 0); }
    }
    function moldingShape(w, d) {
      var s = new THREE.Shape();
      s.moveTo(0, 0); s.lineTo(w * 0.25, 0); s.lineTo(w * 0.25, d * 0.15); s.lineTo(w * 0.5, d * 0.15); s.lineTo(w * 0.5, d * 0.3);
      s.quadraticCurveTo(w * 0.75, d * 0.3, w * 0.8, d * 0.55); s.lineTo(w, d * 0.6); s.lineTo(w, d); s.lineTo(0, d); s.lineTo(0, 0);
      return s;
    }
    function archivolt(r, w, d) {
      return new THREE.ExtrudeGeometry(moldingShape(w, d), { steps: 64, bevelEnabled: false, extrudePath: new ArcCurve(r) });
    }
    // Düz saçak / arşitrav: profil z boyunca çekilir.
    function cornice(len, w, d) {
      var g = new THREE.ExtrudeGeometry(moldingShape(w, d), { depth: len, bevelEnabled: false });
      return g;
    }
    // Yazı dokusu (marka tabelası).
    function label(lines, w, h, opt) {
      opt = opt || {};
      var cv = document.createElement("canvas"); cv.width = w; cv.height = h;
      var c = cv.getContext("2d");
      if (opt.bg) { c.fillStyle = opt.bg; c.fillRect(0, 0, w, h); }
      c.textAlign = "center"; c.textBaseline = "middle";
      lines.forEach(function (l) {
        c.font = l.font; c.fillStyle = l.color || "#f0d9a6";
        if (l.spacing && "letterSpacing" in c) c.letterSpacing = l.spacing;
        c.fillText(l.text, w / 2, l.y * h);
      });
      var t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      return t;
    }
    // Yumuşak temas gölgesi (dairesel geçiş).
    var shadowTex = (function () {
      var cv = document.createElement("canvas"); cv.width = cv.height = 128;
      var c = cv.getContext("2d"), g = c.createRadialGradient(64, 64, 4, 64, 64, 64);
      g.addColorStop(0, "rgba(40,14,8,.55)"); g.addColorStop(1, "rgba(40,14,8,0)");
      c.fillStyle = g; c.fillRect(0, 0, 128, 128);
      return new THREE.CanvasTexture(cv);
    })();
    var shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
    function contact(x, z, s) {
      var m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), shadowMat);
      m.rotation.x = -PI / 2; m.position.set(x, 0.004, z); scene.add(m);
    }
    function add(g, mat, x, y, z, o) {
      var m = new THREE.Mesh(g, mat); m.position.set(x || 0, y || 0, z || 0);
      if (o) { if (o.rx) m.rotation.x = o.rx; if (o.ry) m.rotation.y = o.ry; if (o.rz) m.rotation.z = o.rz; m.castShadow = !!o.cast; }
      m.receiveShadow = true; scene.add(m); return m;
    }

    // ---------- Ölçüler ----------
    var HW = 4.4;            // koridor yarı genişliği (duvar)
    var CX = 2.75;           // sütun sırası
    var COLR = 0.3;          // sütun alt yarıçapı
    var COLH = 5.6;          // sütun yüksekliği
    var SPACE = 3.8;         // sütun aralığı
    var NCOL = 7;
    var Z0 = -3.2;           // ilk sütun çifti
    var ZEND = Z0 - (NCOL - 1) * SPACE;   // son sütun çifti (-26)
    var ZAPSE = ZEND - 4.2;  // sergileme alanı merkezi
    var ENT = COLH + 0.95;   // saçak üstü (tonoz başlangıcı)
    var VR = CX + 0.2;       // tonoz yarıçapı

    // ---------- Zemin: cilalı krem mermer, altın kakma şeritler, bordo halı ----------
    add(new THREE.PlaneGeometry(HW * 2, 40), M.floor, 0, 0, -16, { rx: -PI / 2 });
    add(new THREE.PlaneGeometry(14, 14), M.floor, 0, 0, 7, { rx: -PI / 2 });              // dış avlu
    var inlay = [];
    for (var zi = 0; zi < NCOL; zi++) inlay.push(at(new THREE.BoxGeometry(HW * 2, 0.004, 0.05), 0, 0.002, Z0 - zi * SPACE));
    [-CX - 0.5, -1.25, 1.25, CX + 0.5].forEach(function (x) { inlay.push(at(new THREE.BoxGeometry(0.05, 0.004, 36), x, 0.002, -17)); });
    add(merge(inlay), M.gold);
    add(new THREE.BoxGeometry(1.9, 0.012, 34.5), M.carpet, 0, 0.006, -16.6);
    add(merge([at(new THREE.BoxGeometry(0.06, 0.014, 34.5), -0.98, 0.007, -16.6), at(new THREE.BoxGeometry(0.06, 0.014, 34.5), 0.98, 0.007, -16.6)]), M.gold);

    // ---------- Koridor sütunları + saçak + kemerli arkadlar ----------
    var cols = [];
    for (var i = 0; i < NCOL; i++) { cols.push([-CX, 0, Z0 - i * SPACE]); cols.push([CX, 0, Z0 - i * SPACE]); }
    columnSet(COLR, COLH, cols, { shadow: false });
    cols.forEach(function (q) { contact(q[0], q[2], 1.6); });
    // saçak (arşitrav + friz + korniş) her iki yanda
    [-1, 1].forEach(function (sd) {
      var len = (NCOL - 1) * SPACE + 1.6, zc = (Z0 + ZEND) / 2;
      add(new THREE.BoxGeometry(0.72, 0.5, len), M.stone, sd * CX, COLH + 0.25, zc);
      add(new THREE.BoxGeometry(0.62, 0.32, len), M.stoneShade, sd * CX, COLH + 0.66, zc);
      var cr = cornice(len, 0.28, 0.2); cr.translate(0, 0, -len / 2);
      add(cr, M.stone, sd * (CX - 0.3), COLH + 0.82, zc, { ry: sd > 0 ? 0 : PI });
      add(new THREE.BoxGeometry(0.74, 0.035, len), M.gold, sd * CX, COLH + 0.52, zc);
    });
    // enine kemerler (her sütun çiftinin üstünde, tonozu taşıyan profilli kemer) ve yan arkadlar
    for (i = 0; i < NCOL; i++) {
      var z = Z0 - i * SPACE;
      var av = archivolt(VR - 0.02, 0.34, 0.5); av.translate(0, 0, -0.25);
      add(av, M.stone, 0, ENT, z);
      var avg = new THREE.TorusGeometry(VR - 0.36, 0.022, 6, 64, PI);
      add(avg, M.gold, 0, ENT, z + 0.26);
      add(avg.clone(), M.gold, 0, ENT, z - 0.26);
    }
    // kasetli beşik tonoz
    var vault = new THREE.CylinderGeometry(VR, VR, (NCOL - 1) * SPACE + 1.2, 64, 1, true, PI / 2, PI);   // üst yarım (iç yüzü görünür)
    vault.rotateX(PI / 2); vault.rotateZ(0);
    // ışık sekmesini taklit eden hafif öz ışık (tonoz yalnızca alttan aydınlanıyor)
    add(vault, new THREE.MeshStandardMaterial({ color: 0xeadcc4, roughness: 0.5, side: THREE.BackSide, envMapIntensity: 0.7, emissive: 0x6b5236, emissiveIntensity: 0.55 }), 0, ENT, (Z0 + ZEND) / 2, { rz: 0 });
    (function () {
      var ribs = [], ros = [];
      var nA = 7;
      for (var b = 0; b < NCOL - 1; b++) {
        var z0 = Z0 - b * SPACE, z1 = z0 - SPACE;
        for (var s = 2; s <= 2; s++) {
          var zz = z0 - (s / 4) * SPACE, rib = new THREE.TorusGeometry(VR - 0.04, 0.04, 6, 48, PI);
          ribs.push(at(rib, 0, ENT, zz));
        }
        for (var a = 1; a < nA; a++) {
          var ang = (a / nA) * PI, x = -Math.cos(ang) * (VR - 0.04), y = ENT + Math.sin(ang) * (VR - 0.04);
          var lr = new THREE.BoxGeometry(0.07, 0.07, SPACE);
          ribs.push(at(lr, x, y, (z0 + z1) / 2, 0, 0, ang - PI / 2));
          for (var s2 = 0; s2 < 2; s2++) {
            var ang2 = ((a + 0.5) / nA) * PI; if (a === nA - 1) continue;
            ros.push(at(new THREE.SphereGeometry(0.06, 10, 8), -Math.cos(ang2) * (VR - 0.12), ENT + Math.sin(ang2) * (VR - 0.12), z0 - ((s2 + 0.5) / 2) * SPACE));
          }
        }
      }
      add(merge(ribs), M.stoneShade);
      add(merge(ros), M.gold);
    })();
    // yan neflerin düz tavanı ve duvarlar: bordo kadife panolar, altın çerçeve, pilastr
    [-1, 1].forEach(function (sd) {
      var zc = (Z0 + ZEND) / 2, len = (NCOL - 1) * SPACE + 3.2;
      add(new THREE.BoxGeometry(HW - CX + 0.4, 0.2, len), M.stone, sd * (CX + HW) / 2, ENT, zc);
      add(new THREE.BoxGeometry(0.2, ENT, len), M.stone, sd * (HW + 0.1), ENT / 2, zc);
      for (var b = 0; b < NCOL - 1; b++) {
        var z0 = Z0 - b * SPACE - SPACE / 2;
        var pan = add(new THREE.PlaneGeometry(SPACE - 1.0, 3.8), M.velvet, sd * (HW - 0.005), 2.75, z0, { ry: -sd * PI / 2 });
        pan.castShadow = false;
        var fr = [];
        fr.push(at(new THREE.BoxGeometry(0.04, 0.06, SPACE - 0.9), 0, 4.68, 0), at(new THREE.BoxGeometry(0.04, 0.06, SPACE - 0.9), 0, 0.82, 0));
        fr.push(at(new THREE.BoxGeometry(0.04, 3.92, 0.06), 0, 2.75, (SPACE - 0.9) / 2), at(new THREE.BoxGeometry(0.04, 3.92, 0.06), 0, 2.75, -(SPACE - 0.9) / 2));
        add(merge(fr), M.gold, sd * (HW - 0.02), 0, z0);
        // pilastr
        add(new THREE.BoxGeometry(0.12, ENT - 0.4, 0.5), M.stoneShade, sd * (HW - 0.06), (ENT - 0.4) / 2, Z0 - b * SPACE);
      }
      // süpürgelik
      add(new THREE.BoxGeometry(0.06, 0.55, len), M.stoneShade, sd * (HW - 0.03), 0.275, zc);
      add(new THREE.BoxGeometry(0.07, 0.03, len), M.gold, sd * (HW - 0.035), 0.56, zc);
    });

    // ---------- Avizeler: altın halka, kollar, mum ışıkları ----------
    var chandeliers = [Z0 - SPACE * 1.5, Z0 - SPACE * 4.5];
    var candleList = [];
    chandeliers.forEach(function (cz) {
      var y = ENT + VR - 2.4, g = [];
      [[0.9, 0], [0.62, 0.5], [0.38, 0.95]].forEach(function (rr) {
        g.push(at(new THREE.TorusGeometry(rr[0], 0.022, 8, 48), 0, y + rr[1], cz, PI / 2));
        for (var k = 0; k < (rr[0] > 0.8 ? 12 : 8); k++) {
          var a = (k / (rr[0] > 0.8 ? 12 : 8)) * 2 * PI;
          g.push(at(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 10), Math.cos(a) * rr[0], y + rr[1] + 0.05, cz + Math.sin(a) * rr[0]));
          candleList.push(at(new THREE.SphereGeometry(0.035, 8, 6), Math.cos(a) * rr[0], y + rr[1] + 0.13, cz + Math.sin(a) * rr[0]));
        }
      });
      g.push(at(new THREE.CylinderGeometry(0.02, 0.02, VR + ENT - y - 0.95, 6), 0, (y + 0.95 + ENT + VR) / 2, cz));
      g.push(at(new THREE.SphereGeometry(0.16, 16, 12), 0, y + 1.25, cz));
      add(merge(g), M.gold);
      var L = new THREE.PointLight(0xffc98a, 22, 0, 2); L.position.set(0, y + 0.2, cz); scene.add(L);
    });
    add(merge(candleList), M.candle);

    // ---------- Sergileme alanı: kadife fonlu yarım apsis, işlemeli mermer kaide, gerçek ürün ----------
    (function () {
      var R = 3.4;
      var drape = new THREE.CylinderGeometry(R, R, ENT + 0.6, 48, 1, true, PI / 2 + 0.05, PI - 0.1);
      add(drape, new THREE.MeshPhysicalMaterial({ map: tex(DATA.velvet, 1, 1, true), color: 0xffffff, roughness: 0.85, sheen: 1, sheenColor: new THREE.Color(0x9a2234), sheenRoughness: 0.45, side: THREE.BackSide, envMapIntensity: 0.4 }), 0, (ENT + 0.6) / 2, ZAPSE);
      var floorDisc = new THREE.CircleGeometry(R, 64, 0, PI); floorDisc.rotateX(-PI / 2);
      add(floorDisc, M.floor, 0, 0.003, ZAPSE);
      add(new THREE.TorusGeometry(1.25, 0.02, 6, 80), M.gold, 0, 0.01, ZAPSE + 0.6, { rx: PI / 2 });
      add(new THREE.TorusGeometry(1.45, 0.012, 6, 80), M.gold, 0, 0.01, ZAPSE + 0.6, { rx: PI / 2 });
      // apsis girişindeki büyük kemer
      var big = archivolt(CX + 0.5, 0.5, 0.7); big.translate(0, 0, -0.35);
      add(big, M.stone, 0, ENT, ZEND - 0.9);
      columnSet(COLR * 1.08, COLH, [[-(CX + 0.4), 0, ZEND - 0.9], [CX + 0.4, 0, ZEND - 0.9]], { shadow: false });
      // tabela: marka adı fonun üstünde (yalnızca yazı; amblem görseli ChatGPT'den beklenir)
      var sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.9), new THREE.MeshBasicMaterial({
        map: label([{ text: DATA.brand, font: '600 92px "Cormorant Garamond", serif', y: 0.42, spacing: "10px" }, { text: DATA.city, font: '500 40px "Cormorant Garamond", serif', y: 0.82, spacing: "22px" }], 1024, 360),
        transparent: true,
      }));
      sign.position.set(0, 4.7, ZAPSE - R + 0.25); scene.add(sign);

      // kaide: işlemeli Korint başlıklı kısa sütun + altın kenarlı mermer tabla
      var pz = ZAPSE + 0.6;
      columnSet(0.27, 1.25, [[0, 0, pz]], { shadow: true });
      var top = add(new THREE.CylinderGeometry(0.4, 0.38, 0.07, 64), M.stone, 0, 1.285, pz, { cast: true });
      add(new THREE.TorusGeometry(0.4, 0.012, 8, 64), M.gold, 0, 1.32, pz, { rx: PI / 2 });
      contact(0, pz, 2.2);

      // ürün: arka planı ayrılmış gerçek fotoğraf (MeshBasicMaterial: ışık rengi fotoğrafı değiştirmez); kaidenin biraz üstünde
      var ph = 0.62, pw = ph * DATA.product.aspect;
      var ptex = loader.load(BASE + DATA.product.photo, function () { state.photo = 1; kick(); });
      ptex.colorSpace = THREE.SRGBColorSpace; ptex.anisotropy = 8;
      var prod = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ map: ptex, transparent: true, alphaTest: 0.03 }));
      prod.position.set(0, 1.32 + 0.035 + ph / 2, pz);
      prod.castShadow = true;
      prod.customDepthMaterial = new THREE.MeshDepthMaterial({ map: ptex, alphaTest: 0.5, depthPacking: THREE.RGBADepthPacking });
      prod.userData.product = true; scene.add(prod);
      state.prod = prod; state.pz = pz;
      // ürün altı yumuşak gölge
      var sh = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), shadowMat); sh.rotation.x = -PI / 2; sh.position.set(0, 1.322, pz); scene.add(sh);
      // spot ışık: üstten, gölgeli
      var spot = new THREE.SpotLight(0xffe2b8, 60, 0, 0.42, 0.6, 2);
      spot.position.set(0.6, 5.6, pz + 1.6); spot.target.position.set(0, 1.4, pz);
      spot.castShadow = true; spot.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048); spot.shadow.bias = -0.0004; spot.shadow.radius = 4;
      spot.shadow.camera.near = 2; spot.shadow.camera.far = 9;
      scene.add(spot, spot.target);
      var fill = new THREE.PointLight(0xffd6a0, 8, 0, 2); fill.position.set(0, 3.2, ZAPSE - 1); scene.add(fill);
    })();

    // ---------- Giriş: dış cephe, sütunlar, bordo tente, altın çerçeveli cam kapılar ----------
    var doors = [];
    (function () {
      var W = 7.6, H = ENT + VR + 0.4, DW = 1.5, DH = 4.6;
      // cephe duvarı, kemerli kapı boşluğu
      var s = new THREE.Shape();
      s.moveTo(-W, 0); s.lineTo(W, 0); s.lineTo(W, H); s.lineTo(-W, H); s.lineTo(-W, 0);
      var hole = new THREE.Path(); hole.moveTo(-DW, 0); hole.lineTo(DW, 0); hole.lineTo(DW, DH - DW); hole.absarc(0, DH - DW, DW, 0, PI, false); hole.lineTo(-DW, 0);
      s.holes.push(hole);
      var face = new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: false, curveSegments: 32 });
      add(face, M.stone, 0, 0, -0.6);
      var ring = archivolt(DW + 0.02, 0.32, 0.75); ring.translate(0, 0, -0.55);
      add(ring, M.stone, 0, DH - DW, 0.1);
      add(new THREE.TorusGeometry(DW + 0.02, 0.025, 6, 64, PI), M.gold, 0, DH - DW, 0.06);
      // cephe sütunları (dörtlü), üstlerinde saçak
      columnSet(COLR * 1.15, COLH + 0.2, [[-2.6, 0, 0.55], [2.6, 0, 0.55], [-5.2, 0, 0.55], [5.2, 0, 0.55]], { shadow: false });
      [[-2.6, 0.55], [2.6, 0.55], [-5.2, 0.55], [5.2, 0.55]].forEach(function (q) { contact(q[0], q[1], 1.8); });
      add(new THREE.BoxGeometry(W * 2 - 2, 0.55, 1.0), M.stone, 0, COLH + 0.2 + 0.28, 0.45);
      add(new THREE.BoxGeometry(W * 2 - 1.6, 0.16, 1.15), M.stoneShade, 0, COLH + 0.2 + 0.63, 0.45);
      add(new THREE.BoxGeometry(W * 2 - 2, 0.04, 1.02), M.gold, 0, COLH + 0.2 + 0.57, 0.45);
      // basamaklar
      for (var k = 0; k < 3; k++) add(new THREE.BoxGeometry(4.6 + k * 0.7, 0.16 * (3 - k), 0.5), M.stone, 0, 0.08 * (3 - k), 0.25 + k * 0.5);
      // tente: bordo yarım kubbe, altın kenar
      var aw = new THREE.SphereGeometry(DW + 0.55, 48, 16, 0, PI, 0, PI / 2);
      aw.scale(1, 0.62, 0.62);
      add(aw, new THREE.MeshPhysicalMaterial({ color: 0x5c0e1d, roughness: 0.75, sheen: 0.8, sheenColor: new THREE.Color(0xa33343), side: THREE.DoubleSide, envMapIntensity: 0.4 }), 0, DH + 0.15, 0.2);
      var awEdge = new THREE.TorusGeometry(DW + 0.55, 0.035, 6, 64, PI); awEdge.rotateX(PI / 2); awEdge.scale(1, 1, 0.62);
      add(awEdge, M.gold, 0, DH + 0.15, 0.2);
      var sign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85), new THREE.MeshBasicMaterial({
        map: label([{ text: DATA.brand, font: '600 96px "Cormorant Garamond", serif', y: 0.42, spacing: "8px" }, { text: DATA.city, font: '500 40px "Cormorant Garamond", serif', y: 0.84, spacing: "20px" }], 1024, 256),
        transparent: true,
      }));
      sign.position.set(0, DH + 0.38, 1.52); sign.rotation.x = -0.18; scene.add(sign);
      // kapılar: altın çerçeveli cam, menteşe üzerinde açılır
      [-1, 1].forEach(function (sd) {
        var pivot = new THREE.Group(); pivot.position.set(sd * DW, 0, 0.02); scene.add(pivot);
        var frame = [];
        frame.push(at(new THREE.BoxGeometry(0.08, DH - DW + 0.6, 0.06), -sd * 0.04, (DH - DW + 0.6) / 2, 0));
        frame.push(at(new THREE.BoxGeometry(0.08, DH - DW + 0.6, 0.06), -sd * (DW - 0.04), (DH - DW + 0.6) / 2, 0));
        [0.05, 1.1, 2.3, DH - DW + 0.58].forEach(function (y) { frame.push(at(new THREE.BoxGeometry(DW, 0.07, 0.06), -sd * DW / 2, y, 0)); });
        var fm = new THREE.Mesh(merge(frame), M.gold); pivot.add(fm);
        var gl = new THREE.Mesh(new THREE.PlaneGeometry(DW - 0.08, DH - DW + 0.55), M.glass); gl.position.set(-sd * DW / 2, (DH - DW + 0.6) / 2, 0); pivot.add(gl);
        doors.push({ pivot: pivot, sd: sd });
      });
      // kapı lambaları
      [-1, 1].forEach(function (sd) {
        var L = new THREE.PointLight(0xffc98a, 10, 0, 2); L.position.set(sd * 1.95, 3.2, 1.1); scene.add(L);
        add(new THREE.SphereGeometry(0.1, 12, 10), M.candle, sd * 1.95, 3.2, 0.95);
        add(new THREE.CylinderGeometry(0.02, 0.05, 0.5, 8), M.gold, sd * 1.95, 2.9, 0.95);
      });
      var dirOut = new THREE.DirectionalLight(0xffe4c2, 0.3); dirOut.position.set(3, 8, 10); scene.add(dirOut);
    })();
    scene.add(new THREE.HemisphereLight(0xffe7cc, 0x3a1414, 0.45));

    // ---------- Koridorun ilk görünümü: ChatGPT koridor görseli birebir ----------
    // Görsel, kameranın önünde ekranı dolduran bir düzlemdir; içeri girildiğinde tam görünür. Kullanıcı ileri kaydırdıkça
    // kamera bu düzleme yaklaşır (görsel büyür), ardından düzlem saydamlaşır ve aynı malzemelerle kurulmuş 3D koridor açılır.
    var PLATE_Z = -2.5, PLATE_CAM = -0.9;
    var plateTex = loader.load(BASE + (coarse ? DATA.plateSmall : DATA.plate), kick);
    plateTex.colorSpace = THREE.SRGBColorSpace;
    var plate = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: plateTex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
    plate.renderOrder = 999; plate.frustumCulled = false; scene.add(plate);
    function fitPlate() {
      var d = PLATE_CAM - PLATE_Z, vh = 2 * d * Math.tan((camera.fov * PI / 180) / 2), vw = vh * camera.aspect;
      var h = Math.max(vh, vw / DATA.plateAspect);
      plate.scale.set(h * DATA.plateAspect, h, 1);
    }
    function plateAlpha(z) {
      if (z > 0.5 || z < -1.75) return 0;
      if (z > -0.6) return (0.5 - z) / 1.1;        // kapıdan geçerken belirir
      if (z > -1.1) return 1;                      // koridorun ilk görünümü: görsel birebir
      return (z + 1.75) / 0.65;                    // ileri kaydırınca 3D koridora açılır
    }

    // ---------- Kamera ve dolaşım ----------
    var EYE = 1.62;
    var LIM = { outZ: 9.5, doorZ: 2.2, inZ: 0.4, endZ: state.pz + 1.9 };
    var cam = { x: 0, z: 7.4, yaw: 0, pitch: 0.07 }, tgt = { x: 0, z: 7.4, yaw: 0, pitch: 0.07 }, vel = { z: 0, x: 0 };
    var entered = false, focused = false, doorOpen = 0, last = 0, raf = 0, dirty = true;
    function halfX(z) { return z > 0.8 ? 3.0 : z > ZEND - 0.5 ? 2.05 : 1.6; }
    function clampT() {
      var minZ = entered ? LIM.endZ : LIM.doorZ;
      tgt.z = Math.max(minZ, Math.min(LIM.outZ, tgt.z));
      if (tgt.z < 0.9 && tgt.z > -0.6) tgt.x = Math.max(-1.0, Math.min(1.0, tgt.x));
      var h = halfX(tgt.z); tgt.x = Math.max(-h, Math.min(h, tgt.x));
      if (tgt.z < 0.6 && tgt.z > -1.8) tgt.x = 0;   // görsel görünürken yana kayma yok (görselde derinlik yok)
      tgt.yaw = focused ? 0 : -tgt.x * 0.17;
      // sergileme alanına yaklaşırken bakış ürüne döner (yana geçilmiş olsa da ürün kadrajda kalır)
      if (!focused && tgt.z < ZEND + 2) { var w = Math.min(1, (ZEND + 2 - tgt.z) / 2.5); tgt.yaw = tgt.yaw * (1 - w) + Math.atan2(tgt.x, tgt.z - state.pz) * w; }
      tgt.pitch = focused ? (host.clientWidth <= 600 ? -0.16 : -0.04) : tgt.z > 1 ? 0.07 : tgt.z > -1.8 ? 0 : 0.035;
    }
    function kick() { dirty = true; if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }
    function damp(a, b, k) { return a + (b - a) * k; }
    var frames = [], prCheck = 0;
    function loop(now) {
      raf = 0;
      if (!root.dataset.ready) return;
      var dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
      // momentum
      if (!drag && (Math.abs(vel.z) > 0.002 || Math.abs(vel.x) > 0.002)) {
        tgt.z += vel.z * dt * 60; tgt.x += vel.x * dt * 60; vel.z *= Math.pow(0.9, dt * 60); vel.x *= Math.pow(0.9, dt * 60); clampT();
      }
      var k = reduce ? 1 : 1 - Math.exp(-dt * 5.5);
      cam.x = damp(cam.x, tgt.x, k); cam.z = damp(cam.z, tgt.z, k);
      cam.yaw = damp(cam.yaw, tgt.yaw, k); cam.pitch = damp(cam.pitch, tgt.pitch, k);
      var od = entered ? 1 : 0; doorOpen = reduce ? od : damp(doorOpen, od, 1 - Math.exp(-dt * 3));
      doors.forEach(function (d) { d.pivot.rotation.y = d.sd * doorOpen * 1.45; });
      camera.position.set(cam.x, EYE, cam.z);
      var pa = plateAlpha(cam.z); plate.visible = pa > 0.002; plate.material.opacity = Math.max(0, Math.min(1, pa));
      plate.position.set(cam.x, EYE, PLATE_Z); plate.rotation.set(0, 0, 0);
      camera.rotation.set(cam.pitch, cam.yaw, 0);
      if (state.prod) state.prod.rotation.y = Math.atan2(cam.x - state.prod.position.x, cam.z - state.prod.position.z) * 0.85;
      renderer.render(scene, camera);
      // uyarlanır çözünürlük (yalnızca ölçüme göre; sabit FPS iddiası yok)
      frames.push(dt); if (frames.length > 30) frames.shift();
      if (now - prCheck > 1500 && frames.length >= 20) {
        prCheck = now; var avg = frames.reduce(function (a, b) { return a + b; }, 0) / frames.length;
        if (avg > 0.026 && pr > 0.75) { pr = Math.max(0.75, pr - 0.25); renderer.setPixelRatio(pr); resize(); }
        else if (avg < 0.0145 && pr < maxPR) { pr = Math.min(maxPR, pr + 0.25); renderer.setPixelRatio(pr); resize(); }
        root.dataset.pr = pr;
      }
      root.dataset.z = cam.z.toFixed(2);
      var moving = Math.abs(cam.z - tgt.z) + Math.abs(cam.x - tgt.x) + Math.abs(cam.yaw - tgt.yaw) + Math.abs(doorOpen - (entered ? 1 : 0)) > 0.0015 || Math.abs(vel.z) + Math.abs(vel.x) > 0.002;
      if (moving || dirty) { dirty = false; raf = requestAnimationFrame(loop); }
    }
    function resize() {
      var w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // dikeyde (telefon) yatay görüş açısı ~72°, yatayda ~95° olacak biçimde dikey açı
      var hf = w / h < 1 ? 72 : 92;
      camera.fov = Math.max(48, Math.min(92, 2 * Math.atan(Math.tan((hf * PI / 180) / 2) / camera.aspect) * 180 / PI));
      camera.updateProjectionMatrix(); fitPlate(); kick();
    }
    addEventListener("resize", resize);

    // ---------- Dokunma / fare / klavye ----------
    var drag = null, pts = new Map();
    var el = renderer.domElement;
    el.addEventListener("pointerdown", function (e) {
      el.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
      drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), moved: 0 };
      vel.z = vel.x = 0; hint(false);
    });
    el.addEventListener("pointermove", function (e) {
      if (!drag || !pts.has(e.pointerId)) return;
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
      drag.moved += Math.abs(dx) + Math.abs(dy);
      if (focused) return;
      var H = el.clientHeight, W = el.clientWidth;
      var mz = (dy / H) * 9, mx = -(dx / W) * 4.2;   // yukarı kaydır → ileri; sola kaydır → sağa geç
      tgt.z += mz; tgt.x += mx; vel.z = vel.z * 0.5 + mz * 0.5; vel.x = vel.x * 0.5 + mx * 0.5;
      clampT(); kick();
    });
    function up(e) {
      pts.delete(e.pointerId);
      if (!drag) return;
      var tap = drag.moved < 8 && performance.now() - drag.t < 450;
      if (performance.now() - drag.t > 120 && Math.abs(vel.z) < 0.02) vel.z = 0;
      if (tap) pick(e.clientX, e.clientY);
      drag = null; kick();
    }
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    el.addEventListener("wheel", function (e) { e.preventDefault(); if (focused) return; tgt.z += e.deltaY * 0.01; clampT(); kick(); }, { passive: false });
    host.addEventListener("keydown", function (e) {
      var k = e.key;
      if (k === "ArrowUp") { if (!entered) enter(); else { tgt.z -= 1.4; clampT(); } }
      else if (k === "ArrowDown") { if (focused) unfocus(); else { tgt.z += 1.4; clampT(); } }
      else if (k === "ArrowLeft") { tgt.x -= 0.8; clampT(); }
      else if (k === "ArrowRight") { tgt.x += 0.8; clampT(); }
      else if (k === "Enter") { if (!entered) enter(); else focus(); }
      else if (k === "Escape") { if (focused) unfocus(); }
      else return;
      e.preventDefault(); kick();
    });

    var ray = new THREE.Raycaster(), ndc = new V2();
    function pick(x, y) {
      var r = el.getBoundingClientRect();
      ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      if (state.prod && ray.intersectObject(state.prod, false).length) { if (!entered) enter(); focus(); }
    }
    function enter() {
      if (entered) return;
      entered = true; tgt.z = Math.min(tgt.z, PLATE_CAM); tgt.x = 0; clampT();
      $("[data-bq-enter]").hidden = true; hint(true); kick();
    }
    function focus() {
      focused = true; tgt.x = 0; tgt.z = state.pz + 1.9; clampT();
      $("[data-bq-name]").textContent = DATA.product.name;
      $("[data-bq-device]").textContent = DATA.product.device;
      var img = $("[data-bq-img]"); img.src = BASE + DATA.product.photo; img.alt = DATA.product.name;
      $("[data-bq-buy]").href = DATA.product.shopier;
      $("[data-bq-panel]").hidden = false; kick();
    }
    function unfocus() {
      focused = false; $("[data-bq-panel]").hidden = true;
      tgt.z = state.pz + 4.6; clampT(); host.focus({ preventScroll: true }); kick();
    }
    $("[data-bq-go]").addEventListener("click", enter);
    $("[data-bq-back]").addEventListener("click", unfocus);
    var hintEl = $("[data-bq-hint]"), hintT = 0;
    function hint(show) {
      if (show) { hintEl.hidden = false; hintEl.classList.remove("is-done"); clearTimeout(hintT); hintT = setTimeout(function () { hintEl.classList.add("is-done"); }, 5000); }
      else hintEl.classList.add("is-done");
    }

    window.__bpStop = function () { cancelAnimationFrame(raf); removeEventListener("resize", resize); renderer.dispose(); };
    // test kancaları
    root._bp = { scene: scene,
      cam: cam, tgt: tgt, enter: enter, focus: focus, unfocus: unfocus,
      busy: function () { return !!raf; }, plateAlpha: function () { return plate.visible ? plate.material.opacity : 0; }, entered: function () { return entered; }, focused: function () { return focused; },
      productScreen: function () { var v = state.prod.position.clone().project(camera); return { x: (v.x + 1) / 2 * el.clientWidth, y: (1 - v.y) / 2 * el.clientHeight, front: v.z < 1 }; },
      photoLoaded: function () { return !!state.photo; },
    };
    resize();
    clampT(); cam.z = tgt.z; cam.x = tgt.x; cam.pitch = tgt.pitch;
    $("[data-bq-loading]").classList.add("is-done");
    $("[data-bq-enter]").hidden = false;
    root.dataset.ready = "1";
    kick();
  }
})();
