// Giriş ekranı menüsü: aç/kapa, Escape ile kapanır ve odak düğmeye döner, bağlantı seçilince kapanır.
(function () {
  var d = document.documentElement;
  var btn = document.querySelector(".giris__menu-btn");
  var nav = document.getElementById("giris-menu");
  if (!btn || !nav) return;
  function set(open) {
    btn.setAttribute("aria-expanded", String(open));
    d.classList.toggle("menu-open", open);
    if (open) { var a = nav.querySelector("a"); if (a) a.focus(); }
  }
  btn.addEventListener("click", function () { set(btn.getAttribute("aria-expanded") !== "true"); });
  nav.addEventListener("click", function (e) { if (e.target === nav || e.target.closest("a")) set(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && d.classList.contains("menu-open")) { set(false); btn.focus(); }
  });
  document.addEventListener("focusin", function (e) {
    if (d.classList.contains("menu-open") && !nav.contains(e.target) && e.target !== btn) set(false);
  });
})();
