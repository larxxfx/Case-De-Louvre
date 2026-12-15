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
  var PRESETS = {
    // amp: bükülme, frek: kıvrım sıklığı, isik: ışık gücü, kis: genel parlaklık, sure: döngü (sn), dokuma: lif dokusu, kar: kar
    giris: { amp: 0.0065, frek: 1.15, isik: 0.42, kis: 1.0, sure: 26, dokuma: 0.0, kar: 0, yon: 1 },
    anagiris: { amp: 0.016, frek: 0.9, isik: 0.5, kis: 1.0, sure: 30, dokuma: 0.0, kar: 0, yon: 1 },
    katalog: { amp: 0.007, frek: 0.75, isik: 0.22, kis: 0.72, sure: 44, dokuma: 0.0, kar: 0, yon: -1 },
    yilbasi: { amp: 0.012, frek: 1.0, isik: 0.46, kis: 0.95, sure: 32, dokuma: 0.0, kar: 1, yon: 1 },
    koleksiyon: { amp: 0.011, frek: 1.45, isik: 0.38, kis: 0.9, sure: 28, dokuma: 0.9, kar: 0, yon: -1, cevir: 1 },
  };
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var saveData = navigator.connection && navigator.connection.saveData;
  if (reduce || saveData) return;

  var VS = "attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}";
  var FS = [
    "precision mediump float;",
    "varying vec2 v;uniform sampler2D T,M;uniform vec2 R,I;uniform vec2 O;uniform float ph,amp,frek,isik,kis,dokuma,kar,yon,maske,cevir;",
    "float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}",
    "float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}",
    "float H(vec2 p){float a=6.2831853*ph;",
    " float h=sin(p.x*1.7*frek+p.y*.55*frek-a*yon)*.55+sin(p.x*.8*frek-p.y*1.25*frek+a*2.*yon+1.3)*.3+sin(p.x*2.7*frek+p.y*1.1*frek-a*3.*yon+2.1)*.15;",
    " h+=(vn(p*1.4*frek+vec2(cos(a),sin(a))*.9)-.5)*.6;return h;}",
    // object-fit: cover + object-position (O) ile ekran → görsel koordinatı
    "vec2 cover(vec2 u){float ra=R.x/R.y,ia=I.x/I.y;vec2 s=ra>ia?vec2(1.,ia/ra):vec2(ra/ia,1.);return (u-.5)*s+.5+(1.-s)*(O-.5);}",
    "void main(){vec2 u=vec2(v.x,1.-v.y);vec2 t=cover(u);if(cevir>.5)t=vec2(1.-t.x,t.y)*.8+.1;",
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
    var U = {}; ["T", "M", "R", "I", "O", "ph", "amp", "frek", "isik", "kis", "dokuma", "kar", "yon", "maske", "cevir"].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
    var tex = function (unit, im) {
      var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
      [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (w) { gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE); });
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    };
    var pos = getComputedStyle(img).objectPosition.split(" ").map(function (s) { return parseFloat(s) / 100; });
    var kucuk = matchMedia("(pointer: coarse), (max-width: 820px)").matches;
    var maxFps = kucuk ? 30 : 60, olcek = kucuk ? 0.75 : 1;
    var on = false, vis = !document.hidden, raf = 0, t0 = performance.now(), last = 0, last0 = 0, iw = 1, ih = 1, ready = false;
    var resize = function () {
      var r = el.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, kucuk ? 1.5 : 2) * olcek;
      cv.width = Math.max(1, Math.round(r.width * dpr)); cv.height = Math.max(1, Math.round(r.height * dpr));
      gl.viewport(0, 0, cv.width, cv.height);
    };
    var frame = function (now) {
      raf = 0;
      if (!on || !vis) return;
      raf = requestAnimationFrame(frame);
      if (now - last < 1000 / maxFps - 2) return;
      last = now;
      var ph = el._kumasFaz != null ? el._kumasFaz : ((now - t0) / 1000 / P.sure) % 1; // _kumasFaz: test ve ekran görüntüsü için sabit faz
      if (last0) el._kumasMs = (el._kumasMs || 0) * 0.9 + (now - last0) * 0.1; // ortalama kare aralığı (ms)
      last0 = now;
      gl.uniform2f(U.R, cv.width, cv.height); gl.uniform2f(U.I, iw, ih); gl.uniform2f(U.O, pos[0] || 0.5, pos[1] || 0.5);
      gl.uniform1f(U.ph, ph); gl.uniform1f(U.amp, P.amp); gl.uniform1f(U.frek, P.frek); gl.uniform1f(U.isik, P.isik);
      gl.uniform1f(U.kis, P.kis); gl.uniform1f(U.dokuma, P.dokuma); gl.uniform1f(U.kar, P.kar); gl.uniform1f(U.yon, P.yon); gl.uniform1f(U.cevir, P.cevir || 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (!ready) { ready = true; el.classList.add("kumas-hazir"); }
      el._kumasKare = (el._kumasKare || 0) + 1;
    };
    var start = function () { if (!raf && on && vis) raf = requestAnimationFrame(frame); };
    var kaynak = img.currentSrc || img.src;
    var maske = el.dataset.kumasMaske ? el.dataset.kumasMaske.replace("{kadraj}", /dikey/.test(kaynak) ? "dikey" : "yatay") : null;
    Promise.all([load(kaynak), maske ? load(maske) : Promise.resolve(null)]).then(function (r) {
      iw = r[0].naturalWidth; ih = r[0].naturalHeight;
      tex(0, r[0]); gl.uniform1i(U.T, 0);
      if (r[1]) { tex(1, r[1]); gl.uniform1i(U.M, 1); gl.uniform1f(U.maske, 1); } else gl.uniform1f(U.maske, 0);
      (img.closest("picture") || img).insertAdjacentElement("afterend", cv);
      resize();
      addEventListener("resize", resize);
      new IntersectionObserver(function (es) { on = es[0].isIntersecting; start(); }).observe(el);
      document.addEventListener("visibilitychange", function () { vis = !document.hidden; start(); });
      // kadraj değişirse (telefon çevrildi): fotoğraf yeniden seçilir, sahne yeniden kurulur
      var mq = matchMedia("(min-aspect-ratio: 1/1)");
      (mq.addEventListener ? mq.addEventListener.bind(mq, "change") : mq.addListener.bind(mq))(function () {
        setTimeout(function () { if ((img.currentSrc || img.src) !== kaynak) { on = false; cv.remove(); el.classList.remove("kumas-hazir"); img.complete ? mount(el) : img.addEventListener("load", function () { mount(el); }, { once: true }); } }, 400);
      });
    }).catch(function () {});
    el._kumas = { canvas: cv, preset: P };
  }

  var go = function () { Array.prototype.forEach.call(document.querySelectorAll("[data-kumas]"), function (el) {
    var img = el.querySelector("img");
    if (img && !img.complete) img.addEventListener("load", function () { mount(el); }, { once: true }); else mount(el);
  }); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
})();
