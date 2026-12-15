// Katalog: koleksiyon filtresi, arama ve fiyata göre sıralama. JS yoksa tüm ürünler gruplu görünür.
(function () {
  var bar = document.querySelector("[data-toolbar]");
  var wrap = document.querySelector("[data-groups]");
  if (!bar || !wrap) return;
  bar.hidden = false;
  var chips = bar.querySelectorAll("[data-filter]");
  var q = bar.querySelector('input[name="q"]');
  var sort = bar.querySelector('select[name="sort"]');
  var status = bar.querySelector(".toolbar__status");
  var empty = document.querySelector("[data-empty]");
  var groups = wrap.querySelectorAll("[data-group]");
  var cards = Array.prototype.slice.call(wrap.querySelectorAll(".pcard"));
  cards.forEach(function (c, i) { c.dataset.order = i; });
  var state = { filter: "all", q: "", sort: "default" };

  function norm(s) { return (s || "").toLocaleLowerCase("tr").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i"); }

  function apply() {
    var term = norm(state.q.trim());
    var flat = state.sort !== "default";
    var shown = 0;
    // Sıralama açıkken gruplar tek listede birleşir.
    wrap.classList.toggle("is-flat", flat);
    var list = cards.slice();
    if (flat) {
      var dir = state.sort === "price-asc" ? 1 : -1;
      list.sort(function (a, b) {
        var pa = a.dataset.price === "" ? null : +a.dataset.price, pb = b.dataset.price === "" ? null : +b.dataset.price;
        if (pa === null && pb === null) return a.dataset.order - b.dataset.order;
        if (pa === null) return 1;
        if (pb === null) return -1;
        return (pa - pb) * dir || a.dataset.order - b.dataset.order;
      });
      var flatList = wrap.querySelector(".pgrid--flat");
      if (!flatList) { flatList = document.createElement("ul"); flatList.className = "pgrid pgrid--flat"; wrap.appendChild(flatList); }
      list.forEach(function (c) { flatList.appendChild(c); });
    } else {
      list.sort(function (a, b) { return a.dataset.order - b.dataset.order; });
      list.forEach(function (c) { wrap.querySelector('[data-group="' + c.dataset.collection + '"] .pgrid').appendChild(c); });
    }
    list.forEach(function (c) {
      var ok = (state.filter === "all" || c.dataset.collection === state.filter) && (!term || norm(c.dataset.ara || c.dataset.name).indexOf(term) !== -1);
      c.hidden = !ok;
      if (ok) shown++;
    });
    groups.forEach(function (g) { g.hidden = flat || !g.querySelector(".pcard:not([hidden])"); });
    chips.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.filter === state.filter)); });
    empty.hidden = shown !== 0;
    status.textContent = shown + " ürün gösteriliyor";
  }

  function fromHash() {
    var h = decodeURIComponent(location.hash.slice(1));
    var valid = Array.prototype.some.call(chips, function (b) { return b.dataset.filter === h; });
    state.filter = valid ? h : "all";
  }

  // Cihaz-önce akışı: sayfanın üstündeki model vitrini sekmeleri ([data-c3d-tab]) ile ızgara aynı seçimi paylaşır.
  // Vitrin sekmesi seçilince ızgara o cihaza süzülür; çip veya adresle (#cihaz) seçilince vitrin o sekmeye geçer.
  // "Tümü" yalnızca ızgarayı açar; vitrin son seçilen sekmede kalır.
  var tabs = Array.prototype.slice.call(document.querySelectorAll("[data-c3d-tab]"));
  function setFilter(id) {
    state.filter = id;
    history.replaceState(null, "", id === "all" ? location.pathname + location.search : "#" + id);
    apply();
  }
  function syncTab() {
    if (state.filter === "all") return;
    var t = tabs.filter(function (x) { return x.dataset.c3dTab === state.filter; })[0];
    if (t && t.getAttribute("aria-selected") !== "true") t.click();
  }
  tabs.forEach(function (t) {
    t.addEventListener("click", function () { if (state.filter !== t.dataset.c3dTab) setFilter(t.dataset.c3dTab); });
  });

  chips.forEach(function (b) {
    b.addEventListener("click", function () { setFilter(b.dataset.filter); syncTab(); });
  });
  q.addEventListener("input", function () { state.q = q.value; apply(); });
  sort.addEventListener("change", function () { state.sort = sort.value; apply(); });
  window.addEventListener("hashchange", function () { fromHash(); apply(); syncTab(); });
  fromHash();
  apply();
  // Vitrin betiği (carousel.js) bu betikten sonra yüklenir; sekme eşlemesi o hazır olunca yapılır.
  setTimeout(syncTab, 0);
})();
