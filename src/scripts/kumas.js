// Hareketli kumaş sahnesi (CASE DE LUEVRA). Bağımlılık yok: tek WebGL gölgelendirici.
// Gerçek saten fotoğrafı (sahibin onayladığı) akış bozulmasıyla dalgalanır; ışık, parlaklık eğiminden türetilen
// yüzey eğimine göre kıvrımlarda ilerler. Kaydırdıkça kamera yaklaşır, kıvrımlar derinleşir ve bordo kadife
// satenin kıvrım çukurlarından başlayarak yükselir (imza hareket). Kaydırma ele geçirilmez; yalnızca okunur.
// Yedek: azaltılmış hareket, WebGL yok, Save-Data ya da zayıf cihaz → durağan fotoğraf (HTML'de zaten var).
(function () {
  var root = document.querySelector("[data-kumas]");
  if (!root) return;
  var canvas = root.querySelector("canvas");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var conn = navigator.connection || {};
  var weak = (navigator.hardwareConcurrency || 8) <= 2 || conn.saveData === true;
  function setP(p) {
    root.style.setProperty("--kp", p.toFixed(3));
    root.classList.toggle("is-kadife", p > 0.55);
  }
  function progress() {
    var r = root.getBoundingClientRect();
    var span = r.height - innerHeight;
    return span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
  }
  // Metin rengi ve kadife durumu WebGL olmadan da kaydırmayı izler (durağan yedekte de doğru kontrast)
  var tick = false;
  addEventListener("scroll", function () {
    if (tick) return;
    tick = true;
    requestAnimationFrame(function () { tick = false; setP(progress()); });
  }, { passive: true });
  setP(progress());
  if (reduce.matches || weak || !canvas) return;

  var gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power", preserveDrawingBuffer: false });
  if (!gl) return;

  var VS = "attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}";
  var FS = [
    "precision mediump float;",
    "uniform sampler2D uS,uV;uniform vec2 uR,uSA,uVA,uM;uniform float uT,uP;varying vec2 v;",
    "float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}",
    "float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}",
    "float fb(vec2 p){return .55*n(p)+.30*n(p*2.03+3.1)+.15*n(p*4.01+7.7);}",
    "vec2 cv(vec2 u,vec2 ta){float r=uR.x/uR.y,t=ta.x/ta.y;vec2 s=r>t?vec2(1.,t/r):vec2(r/t,1.);return (u-.5)*s+.5;}",
    "float lu(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}",
    "void main(){",
    "  float z=1.+.16*uP;vec2 c=(v-.5)/z+.5+vec2(0.,.035*uP);",
    "  vec2 fl=vec2(fb(c*2.1+vec2(uT*.031,0.)),fb(c*2.1+vec2(4.3,uT*.027)))-.5;",
    "  vec2 su=cv(c+fl*(.012+.02*uP),uSA);su.y=1.-su.y;",
    "  vec3 s=texture2D(uS,su).rgb;float l0=lu(s);float e=.0026;",
    "  float lx=lu(texture2D(uS,su+vec2(e,0.)).rgb)-lu(texture2D(uS,su-vec2(e,0.)).rgb);",
    "  float ly=lu(texture2D(uS,su+vec2(0.,e)).rgb)-lu(texture2D(uS,su-vec2(0.,e)).rgb);",
    "  vec3 nr=normalize(vec3(-lx*7.,-ly*7.,1.));",
    "  vec3 L=normalize(vec3(cos(uT*.11)*.55+uM.x*.35,sin(uT*.083)*.55+uM.y*.35,.85));",
    "  float sh=pow(max(dot(nr,L),0.),22.)*smoothstep(.2,.75,l0);",
    "  float d=.012;float lm=(lu(texture2D(uS,su+vec2(d,d)).rgb)+lu(texture2D(uS,su-vec2(d,d)).rgb)+lu(texture2D(uS,su+vec2(d,-d)).rgb)+lu(texture2D(uS,su+vec2(-d,d)).rgb))*.25;",
    "  s*=mix(1.,.8+.4*lm,uP*.7);",
    "  s+=vec3(1.,.92,.8)*sh*(.09+.05*uP);",
    "  vec2 vu=cv(c*.92+.04+fl*.01,uVA);vu.y=1.-vu.y;vec3 k=texture2D(uV,vu).rgb;",
    "  float th=mix(-.25,1.2,smoothstep(.18,.92,uP));",
    "  float val=1.-lm+(fb(c*2.6+uT*.02)-.5)*.16;",
    "  float m=smoothstep(1.-th-.13,1.-th+.13,val);",
    "  gl_FragColor=vec4(mix(s,k,m),1.);",
    "}",
  ].join("\n");

  function sh(type, src) {
    var o = gl.createShader(type);
    gl.shaderSource(o, src);
    gl.compileShader(o);
    return gl.getShaderParameter(o, gl.COMPILE_STATUS) ? o : null;
  }
  var vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) return;
  var pr = gl.createProgram();
  gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  var buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  var a = gl.getAttribLocation(pr, "a");
  gl.enableVertexAttribArray(a);
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  var U = {};
  ["uS", "uV", "uR", "uSA", "uVA", "uM", "uT", "uP"].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });

  function tex(unit, url, sizeKey, done) {
    var img = new Image();
    img.decoding = "async";
    img.onload = function () {
      var t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform1i(U[unit ? "uV" : "uS"], unit);
      gl.uniform2f(U[sizeKey], img.naturalWidth, img.naturalHeight);
      done();
    };
    img.src = url;
  }
  var small = innerWidth < 900;
  var ready = 0;
  function loaded() { if (++ready === 2) { root.classList.add("is-canli"); start(); } }
  tex(0, small ? canvas.dataset.satenK : canvas.dataset.saten, "uSA", loaded);
  tex(1, small ? canvas.dataset.kadifeK : canvas.dataset.kadife, "uVA", loaded);

  function size() {
    var q = Math.min(devicePixelRatio || 1, 1.5) * (small ? 0.7 : 0.85);
    var w = Math.round(canvas.clientWidth * q), h = Math.round(canvas.clientHeight * q);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    gl.uniform2f(U.uR, w, h);
  }
  var mx = 0, my = 0, tx = 0, ty = 0;
  root.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse") return;
    tx = (e.clientX / innerWidth - 0.5) * 2; ty = (0.5 - e.clientY / innerHeight) * 2;
  }, { passive: true });

  var raf = 0, visible = true, t0 = performance.now(), sp = 0;
  function frame(now) {
    raf = 0;
    if (!visible || document.hidden) return;
    size();
    sp += (progress() - sp) * 0.12; // yumuşak, sıçramasız
    mx += (tx - mx) * 0.05; my += (ty - my) * 0.05;
    gl.uniform1f(U.uT, (now - t0) / 1000);
    gl.uniform1f(U.uP, sp);
    gl.uniform2f(U.uM, mx, my);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    raf = requestAnimationFrame(frame);
  }
  function start() { if (!raf) raf = requestAnimationFrame(frame); }
  new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) start(); }).observe(root);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) start(); });
  reduce.addEventListener && reduce.addEventListener("change", function (m) { if (m.matches) { root.classList.remove("is-canli"); visible = false; } });
  addEventListener("resize", function () { small = innerWidth < 900; });
})();
