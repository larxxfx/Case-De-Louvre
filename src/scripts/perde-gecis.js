// Sayfa geçişinde tam ekran kadife sahne perdesi (22 Aralık 2026, sahibin isteği: "Koleksiyonu Keşfet dediğinde sayfaya
// geçerken perde tam sayfa"). [data-perde-gecis] bağlantısına basınca perde üst köşelerden inip ekranı kapatır, sonra
// sayfa açılır; yeni sayfa kapalı perdeyle başlar (head'deki küçük kod, html.perde-gelis) ve perde çapraz biçimde üst
// köşelere toplanarak açılır. Ayrı dosyadır (assets/perde-gecis.js?v=<özet>); azaltılmış hareket tercihinde perde yok.
(function () {
  var d = document, kok = d.documentElement;
  var az = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var src = d.currentScript && d.currentScript.src;
  if (!src) return;
  var webp = new URL("img/perde-kadife.webp", src).href, jpg = new URL("img/perde-kadife.jpg", src).href;
  var st = d.createElement("style");
  st.textContent =
    ".perde-tam{position:fixed;inset:0;z-index:10001;pointer-events:none;overflow:hidden}" +
    ".perde-tam__k{position:absolute;top:0;bottom:0;left:0;width:50.6%;filter:drop-shadow(12px 8px 22px rgba(0,0,0,.6))}" +
    ".perde-tam__k--sag{left:auto;right:0;transform:scaleX(-1)}" +
    ".perde-tam__k b{position:absolute;inset:0;display:block;background:#3a0711 url(" + webp + ") 100% 0/cover no-repeat;" +
    "background-image:image-set(url(" + webp + ") type(\"image/webp\"),url(" + jpg + ") type(\"image/jpeg\"))}" +
    ".perde-tam__k b::after{content:\"\";position:absolute;inset:0;background:linear-gradient(180deg,rgba(12,0,4,.45),rgba(12,0,4,0) 30%),linear-gradient(90deg,rgba(12,0,4,.3),rgba(12,0,4,0) 30%,rgba(12,0,4,0) 86%,rgba(255,206,190,.08) 97%,rgba(201,154,92,.55))}" +
    ".perde-tam--ac .perde-tam__k b{animation:pt-ac 1.9s cubic-bezier(.6,.02,.22,1) .15s both}" +
    ".perde-tam--ac .perde-tam__k{animation:pt-son 2.05s linear both}" +
    ".perde-tam--kapa .perde-tam__k b{animation:pt-kapa .75s cubic-bezier(.4,0,.2,1) both}" +
    "@keyframes pt-ac{0%,8%{clip-path:polygon(0 0,100% 0,100% 100%,0 100%)}55%{clip-path:polygon(0 0,100% 0,52% 100%,0 100%)}100%{clip-path:polygon(0 0,26% 0,0 38%,0 100%)}}" +
    "@keyframes pt-kapa{0%{clip-path:polygon(0 0,26% 0,0 38%,0 100%)}55%{clip-path:polygon(0 0,100% 0,52% 100%,0 100%)}100%{clip-path:polygon(0 0,100% 0,100% 100%,0 100%)}}" +
    "@keyframes pt-son{0%,85%{opacity:1}100%{opacity:0}}";
  d.head.appendChild(st);
  function perde(cls) {
    var p = d.createElement("div");
    p.className = "perde-tam " + cls; p.setAttribute("aria-hidden", "true");
    p.innerHTML = "<i class=\"perde-tam__k\"><b></b></i><i class=\"perde-tam__k perde-tam__k--sag\"><b></b></i>";
    d.body.appendChild(p);
    return p;
  }
  // Gelen sayfa: kapalı perdeyle başlar, açılır
  if (kok.classList.contains("perde-gelis")) {
    var p = perde("");
    kok.classList.remove("perde-gelis");
    requestAnimationFrame(function () { requestAnimationFrame(function () { p.classList.add("perde-tam--ac"); }); });
    setTimeout(function () { if (p.parentNode) p.parentNode.removeChild(p); }, 2300);
  }
  if (az) return;
  // Giden sayfa: perde iner, sonra yeni sayfa açılır
  var kapanan = null;
  d.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[data-perde-gecis]");
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === "_blank") return;
    e.preventDefault();
    if (kapanan) return;
    kapanan = perde("perde-tam--kapa");
    try { sessionStorage.setItem("cdl-perde", "1"); } catch (_) {}
    setTimeout(function () { location.href = a.href; }, 780);
  });
  // Geri tuşuyla dönülünce (önbellekten) kapalı perde kalmasın
  addEventListener("pageshow", function (e) {
    if (e.persisted && kapanan) { kapanan.remove(); kapanan = null; }
  });
})();
