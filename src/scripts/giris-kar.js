// Giriş ekranı karı (28 Aralık 2026): Blender'da render edilmiş 12 saniyelik kesintisiz kar döngüsü (tools/kar/kar.py).
// Video siyah zemin üzerinde beyaz tanelerdir; fotoğrafın üstüne mix-blend-mode:screen ile biner (siyah hiçbir şey eklemez).
// Saydam video kullanılmaz çünkü Safari saydam VP9 oynatmaz. Video ilk karesini oynatınca CSS karı gizlenir; video hiç
// gelmezse (dosya hatası, otomatik oynatmanın reddi, iPhone düşük güç modu) CSS karı olduğu gibi kalır, sayfa bozulmaz.
// Azaltılmış harekette ve veri tasarrufunda video hiç indirilmez.
// 28 Aralık 2026: aynı kurallarla sahnenin canlı ışığı (.isik: fotoğrafın kendi ışığından titreşen katmanlar, entrance.css)
// ve kapının ışığındaki Blender tozu (tools/giris/toz.py, sahnenin içindeki .cephe__toz kutusuna) da yüklendikten sonra gelir.
(function () {
  "use strict";
  // iOS Safari :active görünümünü ancak sayfada bir touchstart dinleyicisi varken uygular: düğme dokununca anında yansın
  document.addEventListener("touchstart", function () {}, { passive: true });
  var cephe = document.querySelector(".cephe");
  if (!cephe || !window.matchMedia) return;
  var az = matchMedia("(prefers-reduced-motion: reduce)"), ag = navigator.connection;
  if (az.matches || (ag && ag.saveData)) return;
  var yatay = matchMedia("(min-aspect-ratio: 4/5)"); // entrance.css ile aynı eşik: yatay görsel ↔ yatay video
  var v = null, boy = "";

  var kaldir = function () {
    if (v) { v.pause(); v.remove(); v = null; }
    boy = ""; cephe.classList.remove("kar-video");
  };
  var oynat = function () {
    if (!v || document.hidden) return;
    var p = v.play(); if (p && p.catch) p.catch(function () {}); // reddedilirse CSS karı kalır
  };
  var kur = function () {
    var yeni = yatay.matches ? "1600" : "900"; // telefon ve dikey tablet dikey, öbürleri yatay video
    if (yeni === boy) return;
    kaldir(); boy = yeni;
    var bu = document.createElement("video");
    bu.className = "cephe__kar-video"; bu.muted = true; bu.defaultMuted = true; bu.loop = true; bu.playsInline = true; bu.preload = "auto";
    bu.setAttribute("muted", ""); bu.setAttribute("playsinline", ""); bu.setAttribute("aria-hidden", "true"); bu.setAttribute("tabindex", "-1");
    bu.disablePictureInPicture = true; bu.disableRemotePlayback = true;
    var son;
    [["mp4", "video/mp4"], ["webm", "video/webm"]].forEach(function (s) {
      son = document.createElement("source"); son.src = "assets/kumas/giris-kar-" + yeni + "." + s[0] + "?v=__GKV__"; son.type = s[1]; bu.appendChild(son);
    });
    bu.addEventListener("playing", function () { if (bu === v) cephe.classList.add("kar-video"); });
    // Yalnızca son kaynak da çözülemezse vazgeç (ilk kaynağın hatasında tarayıcı ikincisini dener)
    bu.addEventListener("error", function (e) { if (bu === v && (e.target === son || e.target === bu)) kaldir(); }, true);
    v = bu; cephe.appendChild(bu); oynat();
  };
  // Toz: tek kare video (600×600), iki yönde aynı; kutunun yeri CSS'te yöne göre değişir
  var tozKutu = cephe.querySelector(".cephe__toz"), toz = null;
  var tozKur = function () {
    if (!tozKutu) return;
    var t = document.createElement("video");
    t.muted = true; t.defaultMuted = true; t.loop = true; t.playsInline = true; t.preload = "auto";
    t.setAttribute("muted", ""); t.setAttribute("playsinline", ""); t.setAttribute("tabindex", "-1");
    t.disablePictureInPicture = true; t.disableRemotePlayback = true;
    var tson;
    [["mp4", "video/mp4"], ["webm", "video/webm"]].forEach(function (s) {
      tson = document.createElement("source"); tson.src = "assets/kumas/giris-toz-600." + s[0] + "?v=__GKV__"; tson.type = s[1]; t.appendChild(tson);
    });
    t.addEventListener("playing", function () { tozKutu.classList.add("oynuyor"); });
    t.addEventListener("error", function (e) { if (e.target === tson || e.target === t) { t.remove(); toz = null; } }, true);
    toz = t; tozKutu.appendChild(t);
    var p = t.play(); if (p && p.catch) p.catch(function () {});
  };
  // Fotoğraf önce gelsin: videolar ve ışık katmanları sayfa yüklendikten sonra indirilir
  var basla = function () { cephe.classList.add("isik"); kur(); tozKur(); };
  if (document.readyState === "complete") basla(); else addEventListener("load", basla);
  var degisti = function () { if (boy) kur(); };
  yatay.addEventListener ? yatay.addEventListener("change", degisti) : yatay.addListener(degisti);
  var azaldi = function () { if (az.matches) { kaldir(); if (toz) { toz.pause(); toz.remove(); toz = null; } cephe.classList.remove("isik"); } };
  az.addEventListener ? az.addEventListener("change", azaldi) : az.addListener(azaldi);
  var tozOynat = function () { if (toz && !document.hidden) { var p = toz.play(); if (p && p.catch) p.catch(function () {}); } };
  document.addEventListener("visibilitychange", function () { if (document.hidden) { if (v) v.pause(); if (toz) toz.pause(); } else { oynat(); tozOynat(); } });
  // Geri tuşuyla önbellekten dönünce (bfcache) video durmuş olabilir
  addEventListener("pageshow", function (e) { if (e.persisted) { oynat(); tozOynat(); } });
})();
