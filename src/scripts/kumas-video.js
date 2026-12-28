// Yaşayan kumaş (27 Aralık 2026): Blender'da hazırlanmış 30 saniyelik kesintisiz kadife döngüsü (tools/kumas/kumas-dongu.py).
// Eskiden her kumaşlı bölüm kendi WebGL tuvalinde kumaşı her karede yeniden hesaplıyordu; bir sayfada altı tuval aynı
// anda çalışınca iPad'de kaydırma takılıyordu. Şimdi kumaş, tarayıcının donanımla çözdüğü tek bir video dosyasıdır:
// ana iş parçacığında kare başına iş yok. Fotoğraf (fabric.mjs) her zaman altta durur; video ilk karesi gelince üstüne
// yumuşakça belirir. Yalnızca ekrandaki bölümün videosu oynar; azaltılmış harekette, veri tasarrufunda ve tarayıcı
// otomatik oynatmayı reddedince (iPhone düşük güç modu) video hiç yoktur: durağan kadife fotoğrafı kalır.
(function () {
  "use strict";
  var els = [].slice.call(document.querySelectorAll("[data-kumas]"));
  if (!els.length || !("IntersectionObserver" in window)) return;
  var az = matchMedia("(prefers-reduced-motion: reduce)"), ag = navigator.connection;
  if (az.matches || (ag && ag.saveData)) return;
  var SURE = 30; // döngü süresi (s): bütün bölümler ve sayfalar duvar saatine bağlı aynı fazda kıvrılır
  var boy = Math.min(screen.width, screen.height) <= 820 && Math.max(screen.width, screen.height) <= 1000 ? 960 : 1600; // telefon küçük dosya
  // Adres betiğin kendi yerine göre (assets/kumas-video.js → assets/kumas/): her sayfa derinliğinde doğru dosya
  var kok = (document.currentScript && document.currentScript.src) || location.href;
  var kaynak = function (uz) { return new URL("kumas/kumas-dongu-" + boy + "." + uz + "?v=__KV__", kok).href; };
  var faz = function () { return (Date.now() / 1000) % SURE; };
  var hizala = function (v) {
    if (!(v.duration > 0)) return;
    var t = faz(), d = Math.abs(v.currentTime - t);
    if (d > 0.4 && d < SURE - 0.4) { try { v.currentTime = t; } catch (e) {} }
  };
  var kur = function (el) {
    var v = document.createElement("video");
    v.className = "kumas-video"; v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.preload = "auto";
    v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("aria-hidden", "true"); v.setAttribute("tabindex", "-1");
    v.disablePictureInPicture = true; v.disableRemotePlayback = true;
    [["mp4", "video/mp4"], ["webm", "video/webm"]].forEach(function (s) { var o = document.createElement("source"); o.src = kaynak(s[0]); o.type = s[1]; v.appendChild(o); });
    v.addEventListener("loadedmetadata", function () { hizala(v); });
    v.addEventListener("playing", function () { el.classList.add("kumas-hazir"); });
    v.addEventListener("error", function () { v.remove(); el._kumasVideo = null; }, true);
    el.appendChild(v); el._kumasVideo = v;
    return v;
  };
  var oynat = function (el) {
    if (document.hidden) return;
    var v = el._kumasVideo || kur(el);
    hizala(v);
    var p = v.play(); if (p && p.catch) p.catch(function () {}); // reddedilirse fotoğraf kalır
  };
  var durdur = function (el) { var v = el._kumasVideo; if (v && !v.paused) v.pause(); };
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { e.target._kumasGorunur = e.isIntersecting; (e.isIntersecting ? oynat : durdur)(e.target); });
  }, { rootMargin: "120px 0px" });
  els.forEach(function (el) { io.observe(el); });
  document.addEventListener("visibilitychange", function () {
    els.forEach(function (el) { if (document.hidden) durdur(el); else if (el._kumasGorunur) oynat(el); });
  });
  var kapat = function () { if (!az.matches) return; io.disconnect(); els.forEach(function (el) { durdur(el); el.classList.remove("kumas-hazir"); }); };
  az.addEventListener ? az.addEventListener("change", kapat) : az.addListener(kapat);
})();
