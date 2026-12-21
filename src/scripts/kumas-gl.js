// Yaşayan kumaş (WebGL): kumaş yüzeyinin kendisi hareket eder. Yöntem (her pikselde, tek geçiş):
//  1. Yükseklik alanı h(x, y, t): farklı yön ve dalga boyunda üç yavaş kıvrım dalgası + çember üzerinde gezen değer
//     gürültüsü. Bütün zaman terimleri döngü süresinin tam katları olduğundan hareket kesintisizdir, başa dönüş görünmez.
//  2. Kumaş fotoğrafı bu alanın eğimiyle bükülür (kıvrımlar yer değiştirir, kumaş bir yandan öbür yana akar).
//  3. Eğimden yüzey normali hesaplanır; yavaşça gezen şampanya ışığı normale göre kıvrımların sırtlarını aydınlatır,
//     kadife parlaması (sheen) eğik yüzeylerde belirir. Işık kumaşın parlaklığıyla çarpılır: üstüne eklenmiş parıltı değildir.
// Sahne ayarları (preset) data-kumas="<ad>" ile seçilir. Maske verilirse (giriş perdeleri) hareket yalnızca maskenin içindedir.
// Performans: dokunmatik / küçük ekranda düşük çözünürlük ve 30 fps; sekme arka plandayken ya da sahne ekran dışındayken durur.
// WebGL yoksa, veri tasarrufu açıksa ya da azaltılmış hareket isteniyorsa hiçbir şey yapılmaz: altındaki fotoğraf kalır.
(function () {
  // amp: bükülme, frek: kıvrım sıklığı, isik: ışık gücü, kis: genel parlaklık, sure: döngü (sn), dokuma: lif dokusu,
  // kar: kar, yon: akış yönü, ayna: dokuyu aynala, olcek/kx/ky: kesit (yakınlık ve kaydırma), zoom: döngü boyunca yavaş yakınlaşma
  // Hareket uyumu (21 Aralık 2026): bütün sahneler aynı döngü süresini (SURE), aynı akış yönünü ve aynı duvar saatini kullanır.
  // Faz sayfa açılışından değil gerçek saatten hesaplanır; sayfalar arasında geçince kumaş kaldığı yerden aynı ritimle sürer,
  // aynı sayfadaki bölümler de birbiriyle aynı anda kıvrılır. Üst bantlar (anagiris, katalog, urun) aynı dalga ayarındadır.
  var SURE = 30, BANT = { amp: 0.014, frek: 0.9 };
  var PRESETS = {
    giris: { amp: 0.0065, frek: 1.15, isik: 0.42, kis: 1.0 },
    anagiris: { amp: BANT.amp, frek: BANT.frek, isik: 0.5, kis: 1.0 },
    ust: { amp: BANT.amp, frek: BANT.frek, isik: 0.42, kis: 0.85, olcek: 1.2, ky: -0.08 },
    katalog: { amp: BANT.amp, frek: BANT.frek, isik: 0.3, kis: 0.72, olcek: 1.15, ky: 0.06 },
    showroom: { amp: 0.009, frek: 0.85, isik: 0.3, kis: 0.62, ayna: 1, olcek: 1.05 },
    urun: { amp: BANT.amp, frek: BANT.frek, isik: 0.26, kis: 0.6, olcek: 1.35, kx: 0.12, ky: 0.08 },
    yilbasi: { amp: 0.012, frek: 1.0, isik: 0.46, kis: 0.95, kar: 1, olcek: 1.1, kx: -0.05 },
    koleksiyon: { amp: 0.011, frek: 1.45, isik: 0.38, kis: 0.9, dokuma: 0.9, ayna: 1, olcek: 1.25 },
    hakkimizda: { amp: 0.006, frek: 0.65, isik: 0.24, kis: 0.7, ayna: 1, olcek: 1.45, kx: 0.15, ky: -0.1 },
    siparis: { amp: 0.011, frek: 0.95, isik: 0.36, kis: 0.85, kar: 1, ayna: 1, olcek: 1.25, kx: 0.08, ky: 0.04 },
    iletisim: { amp: 0.005, frek: 0.6, isik: 0.18, kis: 0.55, olcek: 1.6, kx: -0.18, ky: 0.12 },
  };
  Object.keys(PRESETS).forEach(function (k) { PRESETS[k].sure = SURE; PRESETS[k].yon = 1; });
  // Ortak saat: performance.now() + sayfanın açıldığı an = duvar saati (ms). Her sayfada aynı değeri verir.
  var SAAT0 = Date.now() - performance.now();
  var saat = function (now) { return (SAAT0 + now) / 1000; };
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var saveData = navigator.connection && navigator.connection.saveData;
  if (reduce || saveData) return;

  var VS = "attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}";
  var FS = [
    "precision mediump float;",
    "varying vec2 v;uniform sampler2D T,M;uniform vec2 R,I;uniform vec2 O;uniform float ph,amp,frek,isik,kis,dokuma,kar,yon,maske,ayna,olcek,zoom;uniform vec2 K;",
    "float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}",
    "float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}",
    "float H(vec2 p){float a=6.2831853*ph;",
    " float h=sin(p.x*1.7*frek+p.y*.55*frek-a*yon)*.55+sin(p.x*.8*frek-p.y*1.25*frek+a*2.*yon+1.3)*.3+sin(p.x*2.7*frek+p.y*1.1*frek-a*3.*yon+2.1)*.15;",
    " h+=(vn(p*1.4*frek+vec2(cos(a),sin(a))*.9)-.5)*.6;return h;}",
    // object-fit: cover + object-position (O) ile ekran → görsel koordinatı
    "vec2 cover(vec2 u){float ra=R.x/R.y,ia=I.x/I.y;vec2 s=ra>ia?vec2(1.,ia/ra):vec2(ra/ia,1.);return (u-.5)*s+.5+(1.-s)*(O-.5);}",
    "void main(){vec2 u=vec2(v.x,1.-v.y);vec2 t=cover(u);float a0=6.2831853*ph;t=(t-.5)/(olcek*(1.+zoom*(.5-.5*cos(a0))))+.5+K;if(ayna>.5)t.x=1.-t.x;t=clamp(t,.002,.998);",
    " float m=maske>.5?texture2D(M,t).r:1.;",
    " vec2 p=t*vec2(I.x/I.y,1.)*3.;float e=.02;float h=H(p);vec2 g=vec2(H(p+vec2(e,0))-h,H(p+vec2(0,e))-h)/e;",
    " vec2 tu=t+g*amp*m*vec2(1.,.6);vec3 c=texture2D(T,tu).rgb*kis;",
    " vec3 n=normalize(vec3(-g*.55*m,1.));float a=6.2831853*ph;",
    " vec3 L=normalize(vec3(cos(a)*.85,.35+.25*sin(a*2.),.55));float d=clamp(dot(n,L),0.,1.);",
    " float bx=ph*2.4-.7;float band=exp(-pow((t.x-bx-(t.y-.5)*.35)/.28,2.))*smoothstep(0.,.06,ph)*smoothstep(1.,.94,ph);",
    " float sheen=pow(1.-n.z,1.6)*2.2;float lum=dot(c,vec3(.3,.55,.15));",
    " vec3 gold=vec3(1.,.82,.58);c*=mix(1.,.82+.36*d,m);c+=gold*isik*m*band*(.35+sheen)*(.25+lum*1.6);",
    " if(dokuma>0.){float w=sin((t.x+t.y)*I.x*.9)*sin((t.x-t.y)*I.x*.9);c*=1.+dokuma*.06*w;}",
    // kar: her katman dikeyde Pk hücre periyotlu (Pk > görünen satır sayısı); döngüde tam Pk hücre düşer → dikişsiz
    " if(kar>0.){for(int k=0;k<3;k++){float fk=float(k),Pk=8.+fk*5.;vec2 q=u*vec2(R.x/R.y,1.)*(7.+fk*5.);q.y-=ph*Pk;q.x+=sin(q.y*6.2831853/Pk*2.+fk)*.3;",
    "  vec2 id=floor(q);id.y=mod(id.y,Pk);vec2 f=fract(q)-.5;float r=h21(id+fk*7.);if(r>.82){vec2 o=vec2(h21(id+3.1)-.5,h21(id+5.7)-.5)*.6;float s=smoothstep(.06-fk*.012,0.,length(f-o));c=mix(c,vec3(.96,.93,.88),s*.55);}}}",
    " gl_FragColor=vec4(c,1.);}",
  ].join("\n");

  function load(src) {
    return new Promise(function (res, rej) { var im = new Image(); im.decoding = "async"; im.onload = function () { res(im); }; im.onerror = rej; im.src = src; });
  }

  // Dokunma ve sürükleme sırasında kumaş durmaz (21 Aralık 2026): durup yeniden başlaması "takılma" gibi görünüyordu.
  // Çizim tek bir dörtgen ve hafif bir gölgelendiricidir; ana iş parçacığını meşgul etmez. Yalnızca ağır kurulum
  // (gölgelendirici derleme, doku yükleme) parmak ekrandayken ertelenir.
  var basili = false, devam = [], bekle = 0;
  var bas = function () { clearTimeout(bekle); basili = true; };
  var birak = function () { if (!basili) return; clearTimeout(bekle); bekle = setTimeout(function () { basili = false; }, 300); };
  addEventListener("pointerdown", bas, { capture: true, passive: true });
  ["pointerup", "pointercancel", "blur"].forEach(function (t) { addEventListener(t, birak, { capture: true, passive: true }); });
  // Ağır kurulum (gölgelendirici derleme, doku yükleme) tarayıcı boşa çıkınca ve hareket yokken yapılır.
  var bosta = function (f) {
    var dene = function () { if (basili) return setTimeout(dene, 150); f(); };
    "requestIdleCallback" in window ? requestIdleCallback(dene, { timeout: 1500 }) : setTimeout(dene, 60);
  };

  // ── Dolaşan kadife kurdele (16 Aralık 2026) ─────────────────────────────────────────────────────────────────────
  // Geniş bordo kadife bir kurdele SAYFA koordinatlarında, sayfanın tamamı boyunca çapraz dolaşır: bir kenardan girer,
  // ekranı çaprazlama geçip öbür kenardan çıkar, ekran dışında döner ve aşağıda yeniden girer. Kumaş zemin katmanında
  // çizildiği için daima kartların, metinlerin ve menünün ARKASINDADIR; tıklamayı engellemez. Kıvrımlar ve doku kurdele
  // boyunca akar (bir uçtan çekiliyormuş gibi); yol çok yavaş salınır. Bütün sahneler aynı saati kullanır: iki bölümün
  // sınırında kurdele kesintisiz devam eder. Giriş perdesinde (giris) çizilmez. Azaltılmış harekette hiç kurulmaz.
  var KVS = "attribute vec2 p;attribute vec3 d;uniform vec2 E,S;varying vec3 q;void main(){q=d;vec2 c=(p-E)/S;gl_Position=vec4(c.x*2.-1.,1.-c.y*2.,0.,1.);}";
  var KFS = [
    "precision mediump float;varying vec3 q;uniform sampler2D T;uniform float g,ak;",
    // q.x: kurdele boyunca konum (px), q.y: enine (-1..1), q.z: yüz eğimi cos(θ) (işaret: ön/arka yüz)
    "void main(){float v=q.y,cz=q.z,ac=abs(cz);",
    " float hw=max(ac*ak,.001);float aa=clamp((1.-abs(v))*hw/1.3,0.,1.);",
    " if(g>.5){gl_FragColor=vec4(.02,0.,.005,.55*aa*(1.-v*v*.6));return;}",
    " float x=q.x/760.;vec2 u=vec2(abs(fract(x*.5)*2.-1.),.32+(v*.5+.5)*.36);",
    " vec3 c=texture2D(T,u).rgb;float l=dot(c,vec3(.3,.55,.15));",
    // bordo kadife rengi: dokunun ışığı korunur, renk zeminden biraz daha dolgun
    " c=mix(vec3(.36,.04,.08),vec3(.78,.14,.20),smoothstep(.04,.42,l))*(.85+.7*l);",
    " float lam=.38+.72*ac;float sheen=pow(1.-ac,2.)*.7;float kenar=.86+.14*(1.-v*v);",
    " c=c*lam*kenar+vec3(.55,.30,.26)*sheen*(.6+.4*(1.-v*v));if(cz<0.)c*=.78;",
    " gl_FragColor=vec4(c,aa);}",
  ].join("\n");
  var kurdeleV = 0, kurdeleW = 0;
  function kurdele(gl, sh) {
    var pr = gl.createProgram();
    try { gl.attachShader(pr, sh(gl.VERTEX_SHADER, KVS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, KFS)); } catch (e) { return null; }
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    var U = {}; ["E", "S", "T", "g", "ak"].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
    var ap = gl.getAttribLocation(pr, "p"), ad = gl.getAttribLocation(pr, "d"), buf = gl.createBuffer();
    var N = 220, arr = new Float32Array((N + 1) * 2 * 5);
    // Katmull-Rom: yol noktaları arasında yumuşak geçiş
    var cr = function (a, b, c, d, t) { var t2 = t * t, t3 = t2 * t; return 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3); };
    return function (cvW, cvH, el, kucuk) {
      var W = document.documentElement.clientWidth;
      if (W !== kurdeleW || !kurdeleV) { kurdeleW = W; kurdeleV = Math.max(560, innerHeight); }
      var V = kurdeleV, r = el.getBoundingClientRect(), ex = r.left + scrollX, ey = r.top + scrollY;
      var t = window._kurdeleT != null ? window._kurdeleT : saat(performance.now()) % 86400; // ortak saat (günlük), sayfalar arasında kesintisiz
      // yalnızca bu sahnenin düşey aralığına yakın yol parçası hesaplanır
      var adim = V * 0.92, k0 = Math.floor((ey - V) / adim) - 1, k1 = Math.ceil((ey + r.height + V) / adim) + 1;
      var X = [], Y = [];
      for (var k = k0; k <= k1; k++) {
        var yan = ((k % 2) + 2) % 2 ? -0.16 : 1.16;
        X.push(W * (yan + 0.05 * Math.sin(t * 0.21 + k * 1.7))); Y.push(k * adim + V * 0.05 * Math.cos(t * 0.17 + k * 1.3));
        X.push(W * (0.5 + 0.16 * Math.sin(k * 2.3 + t * 0.13))); Y.push((k + 0.5) * adim + V * 0.08 * Math.sin(t * 0.19 + k));
      }
      var w = Math.min(190, Math.max(84, Math.min(W, V) * 0.13 + 30)), m = X.length - 3, sayi = 0, sOnce = 0, px = 0, py = 0;
      var akis = t * 46;
      for (var i = 0; i <= N; i++) {
        var f = (i / N) * m, j = Math.min(m - 1, Math.floor(f)), tt = f - j;
        var x = cr(X[j], X[j + 1], X[j + 2], X[j + 3], tt), y = cr(Y[j], Y[j + 1], Y[j + 2], Y[j + 3], tt);
        var x2 = cr(X[j], X[j + 1], X[j + 2], X[j + 3], Math.min(1, tt + 0.01)), y2 = cr(Y[j], Y[j + 1], Y[j + 2], Y[j + 3], Math.min(1, tt + 0.01));
        if (tt + 0.01 > 1) { x2 = x + (x - px); y2 = y + (y - py); }
        var dx = x2 - x, dy = y2 - y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
        if (i) sOnce += Math.hypot(x - px, y - py); px = x; py = y;
        // mutlak yay uzunluğu yaklaşık: yol noktası indeksinden (sahneler arasında aynı kalsın diye)
        var s = (k0 * 2 + f) * adim * 0.62 - akis;
        var th = 0.95 * Math.sin(s / 430) + 0.55 * Math.sin(s / 173 + 1.1);
        var cz = Math.cos(th), hw = (w / 2) * cz;
        for (var e = -1; e <= 1; e += 2) {
          var o = sayi * 5; arr[o] = x + nx * hw * e; arr[o + 1] = y + ny * hw * e; arr[o + 2] = s + akis * 2; arr[o + 3] = e; arr[o + 4] = cz; sayi++;
        }
      }
      gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(ap); gl.vertexAttribPointer(ap, 2, gl.FLOAT, false, 20, 0);
      gl.enableVertexAttribArray(ad); gl.vertexAttribPointer(ad, 3, gl.FLOAT, false, 20, 8);
      gl.uniform1i(U.T, 0); gl.uniform1f(U.ak, w / 2);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      // önce gölge (aşağı-sağa kaydırılmış), sonra kurdele
      gl.uniform2f(U.S, r.width, r.height);
      gl.uniform2f(U.E, ex - 10, ey - 18); gl.uniform1f(U.g, 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, sayi);
      gl.uniform2f(U.E, ex, ey); gl.uniform1f(U.g, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, sayi);
      gl.disable(gl.BLEND); gl.disableVertexAttribArray(ad);
      return pr;
    };
  }

  function mount(el) {
    var P = PRESETS[el.dataset.kumas]; if (!P) return;
    var img = el.querySelector("img"); if (!img) return;
    var cv = document.createElement("canvas");
    cv.className = "kumas-gl"; cv.setAttribute("aria-hidden", "true");
    var gl = cv.getContext("webgl", { alpha: false, antialias: false, premultipliedAlpha: false, powerPreference: "low-power" });
    if (!gl) return;
    var sh = function (t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    var pr = gl.createProgram();
    // highp varsa (iOS, Android, masaüstü) kar ve gürültü döngü dikişinde de piksel piksel aynı kalır
    var hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
    var fs = hp && hp.precision > 0 ? FS.replace("precision mediump float;", "precision highp float;") : FS;
    try { gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); } catch (e) { return; }
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr);
    var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var al = gl.getAttribLocation(pr, "a"); gl.enableVertexAttribArray(al); gl.vertexAttribPointer(al, 2, gl.FLOAT, false, 0, 0);
    var RB = el.dataset.kumas !== "giris" && el.dataset.kurdele !== "yok" ? kurdele(gl, sh) : null;
    var U = {}; ["T", "M", "R", "I", "O", "K", "ph", "amp", "frek", "isik", "kis", "dokuma", "kar", "yon", "maske", "ayna", "olcek", "zoom"].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
    var tex = function (unit, im) {
      var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
      [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (w) { gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE); });
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    };
    var pos = getComputedStyle(img).objectPosition.split(" ").map(function (s) { return parseFloat(s) / 100; });
    var kucuk = matchMedia("(pointer: coarse), (max-width: 820px)").matches;
    // 60 fps hedeflenir; cihaz yetişemiyorsa (ortalama kare aralığı > 24 ms) düzenli 30 fps'e iner: düzensiz atlanan kare
    // yerine eşit aralıklı kareler takılma hissi vermez. Faz zamana bağlı olduğu için hız iki durumda da aynıdır.
    // data-kumas-fps="30": içerikle yan yana duran büyük bölümler (ör. ÜRÜNLER) baştan 30 fps; yavaş kumaş için yeterli,
    // döner vitrin sürüklenirken ana iş parçacığına yer kalır. Piksel bütçesi: tuval en çok MAXPX piksel (kumaş yumuşak,
    // doku zaten büyütülüyor), büyük bölümler telefonda ve tablette GPU'yu boğmaz.
    var maxFps = el.dataset.kumasFps === "30" ? 30 : 60, olcek = kucuk ? 0.75 : 1, yavasKare = 0, MAXPX = kucuk ? 6e5 : 12e5;
    var on = false, vis = !document.hidden, raf = 0, last = 0, last0 = 0, iw = 1, ih = 1, ready = false;
    var resize = function () {
      pos = getComputedStyle(img).objectPosition.split(" ").map(function (x) { return parseFloat(x) / 100; }); // odak noktası ekran boyutuna göre
      var r = el.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, kucuk ? 1.5 : 2) * olcek;
      var px = r.width * r.height * dpr * dpr; if (px > MAXPX) dpr *= Math.sqrt(MAXPX / px);
      cv.width = Math.max(1, Math.round(r.width * dpr)); cv.height = Math.max(1, Math.round(r.height * dpr));
      gl.viewport(0, 0, cv.width, cv.height);
    };
    var frame = function (now) {
      raf = 0;
      if (!on || !vis) return;
      raf = requestAnimationFrame(frame);
      // Döner vitrin sürüklenirken (html.c3d-hareket) yalnızca vitrinle aynı bölümdeki kumaş kare çizmez: parmak altındaki
      // hareket akıcı kalır; kumaş yavaş olduğu için bırakınca kaldığı ritimden (duvar saati) devam eder.
      var bekle = el.closest(".home-products") && document.documentElement.classList.contains("c3d-hareket");
      if (bekle) { last0 = 0; return; }
      if (now - last < 1000 / maxFps - 2) return;
      last = now;
      var ph = el._kumasFaz != null ? el._kumasFaz : (saat(now) / P.sure) % 1; // _kumasFaz: test ve ekran görüntüsü için sabit faz
      if (last0) el._kumasMs = (el._kumasMs || 0) * 0.9 + (now - last0) * 0.1; // ortalama kare aralığı (ms)
      if (maxFps === 60 && el._kumasMs > 24 && ++yavasKare > 90) maxFps = 30;
      last0 = now;
      gl.uniform2f(U.R, cv.width, cv.height); gl.uniform2f(U.I, iw, ih); gl.uniform2f(U.O, pos[0] || 0.5, pos[1] || 0.5);
      gl.uniform1f(U.ph, ph); gl.uniform1f(U.amp, P.amp); gl.uniform1f(U.frek, P.frek); gl.uniform1f(U.isik, P.isik);
      gl.uniform1f(U.kis, P.kis); gl.uniform1f(U.dokuma, P.dokuma || 0); gl.uniform1f(U.kar, P.kar || 0); gl.uniform1f(U.yon, P.yon || 1);
      gl.uniform1f(U.ayna, P.ayna || 0); gl.uniform1f(U.olcek, P.olcek || 1); gl.uniform1f(U.zoom, P.zoom || 0); gl.uniform2f(U.K, P.kx || 0, P.ky || 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (RB) { RB(cv.width, cv.height, el, kucuk); gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.vertexAttribPointer(al, 2, gl.FLOAT, false, 0, 0); }
      if (!ready) { ready = true; el.classList.add("kumas-hazir"); cv.classList.add("is-hazir"); }
      el._kumasKare = (el._kumasKare || 0) + 1;
    };
    var start = function () { if (!raf && on && vis) raf = requestAnimationFrame(frame); };
    devam.push(start);
    var kaynak = img.currentSrc || img.src;
    var maske = el.dataset.kumasMaske ? el.dataset.kumasMaske.replace("{kadraj}", /dikey/.test(kaynak) ? "dikey" : "yatay") : null;
    Promise.all([load(kaynak), maske ? load(maske) : Promise.resolve(null)]).then(function (r) {
      return new Promise(function (ok) { bosta(function () { ok(r); }); });
    }).then(function (r) {
      iw = r[0].naturalWidth; ih = r[0].naturalHeight;
      tex(0, r[0]); gl.uniform1i(U.T, 0);
      if (r[1]) { tex(1, r[1]); gl.uniform1i(U.M, 1); gl.uniform1f(U.maske, 1); } else gl.uniform1f(U.maske, 0);
      (img.closest("picture") || img).insertAdjacentElement("afterend", cv);
      resize();
      addEventListener("resize", resize);
      // bölüm sonradan uzarsa (yazı tipi, görseller) tuval de uzar: altta sert kesik kalmaz
      if ("ResizeObserver" in window) { var rh = 0; new ResizeObserver(function () { var h = Math.round(el.getBoundingClientRect().height); if (h !== rh) { rh = h; resize(); start(); } }).observe(el); }
      // aynı anda birden çok kayıt gelirse en yenisi geçerlidir
      // Sahnenin yalnızca ince bir şeridi görünürken (ör. sayfa aşağı kaydırılmış) kumaş durur; okunan içerikle yarışmaz.
      new IntersectionObserver(function (es) { var e = es[es.length - 1]; on = e.isIntersecting && (RB ? true : e.intersectionRatio >= 0.4); start(); }, { threshold: [0, 0.4, 1] }).observe(el);
      document.addEventListener("visibilitychange", function () { vis = !document.hidden; start(); });
      // kadraj değişirse (telefon çevrildi): fotoğraf yeniden seçilir, sahne yeniden kurulur
      var mq = matchMedia("(min-aspect-ratio: 1/1)");
      (mq.addEventListener ? mq.addEventListener.bind(mq, "change") : mq.addListener.bind(mq))(function () {
        setTimeout(function () { if ((img.currentSrc || img.src) !== kaynak) { on = false; cv.remove(); el.classList.remove("kumas-hazir"); img.complete ? mount(el) : img.addEventListener("load", function () { mount(el); }, { once: true }); } }, 400);
      });
    }).catch(function () {});
    el._kumas = { canvas: cv, preset: P };
  }

  // Tembel kurulum: WebGL bağlamı yalnızca sahne ekrana yaklaşınca açılır (bir sayfada birden çok sahne olabilir)
  var kur = function (el) {
    var img = el.querySelector("img");
    var m = function () { bosta(function () { mount(el); }); };
    if (img && !img.complete) img.addEventListener("load", m, { once: true }); else m();
  };
  var go = function () {
    var io = "IntersectionObserver" in window && new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); kur(e.target); } }); }, { rootMargin: "200px 0px" });
    Array.prototype.forEach.call(document.querySelectorAll("[data-kumas]"), function (el) { if (io) io.observe(el); else kur(el); });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
})();
