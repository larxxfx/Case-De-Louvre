// Piyano müziği (22 Aralık 2026, sahibin isteği): sağ altta kapalı başlayan düğme. Hazır bir kayıt kullanılmaz; ezgi bu
// sitede tarayıcının ses motoruyla (Web Audio) çalınan özgün, yavaş bir akor dizisidir. Lisans gerektiren bir parça yok.
// Ses yalnızca ziyaretçi düğmeye basınca başlar, tekrar basınca söner. Tercih bu tarayıcıda hatırlanmaz (her ziyaret kapalı açılır).
(function () {
  var btn = document.querySelector("[data-muzik]");
  var AC = window.AudioContext || window.webkitAudioContext;
  if (!btn || !AC) { if (btn) btn.hidden = true; return; }
  var ac = null, ana = null, yanki = null, zaman = null, acik = false, adim = 0, sonraki = 0;
  // A minör, F, C, G (yavaş); sol el kök, sağ el arpej. Frekanslar MIDI nota numarasından.
  var DIZI = [
    { bas: 45, ust: [69, 72, 76, 72] },
    { bas: 41, ust: [65, 69, 72, 77] },
    { bas: 48, ust: [67, 72, 76, 79] },
    { bas: 43, ust: [67, 71, 74, 71] },
  ];
  var EZGI = [76, null, 74, 72, 77, null, 76, 72, 79, null, 76, 74, 74, null, 71, 67];
  var VURUS = 0.78; // saniye
  function hz(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function kur() {
    ac = new AC();
    ana = ac.createGain(); ana.gain.value = 0;
    var suz = ac.createBiquadFilter(); suz.type = "lowpass"; suz.frequency.value = 3200;
    yanki = ac.createConvolver();
    var uz = 2.6, n = Math.floor(ac.sampleRate * uz), b = ac.createBuffer(2, n, ac.sampleRate);
    for (var k = 0; k < 2; k++) { var d = b.getChannelData(k); for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6); }
    yanki.buffer = b;
    var kuru = ac.createGain(); kuru.gain.value = 0.72;
    var islak = ac.createGain(); islak.gain.value = 0.42;
    suz.connect(kuru); suz.connect(yanki); yanki.connect(islak);
    kuru.connect(ana); islak.connect(ana); ana.connect(ac.destination);
    ana._giris = suz;
  }
  // Piyanoya yakın ton: birkaç kısmi titreşim, hızlı vuruş, yavaş sönüş
  function nota(n, t, guc, uzun) {
    var f = hz(n), g = ac.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(guc, t + 0.006);
    g.gain.exponentialRampToValueAtTime(guc * 0.35, t + 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, t + uzun);
    g.connect(ana._giris);
    [[1, 1], [2, 0.32], [3, 0.12], [4, 0.05]].forEach(function (k) {
      var o = ac.createOscillator(); o.type = "sine"; o.frequency.value = f * k[0] * (1 + (Math.random() - 0.5) * 0.0015);
      var kg = ac.createGain(); kg.gain.value = k[1];
      o.connect(kg); kg.connect(g); o.start(t); o.stop(t + uzun + 0.05);
    });
  }
  function planla() {
    while (sonraki < ac.currentTime + 1.2) {
      var akor = DIZI[Math.floor(adim / 4) % DIZI.length], i = adim % 4;
      if (i === 0) nota(akor.bas, sonraki, 0.16, 3.6);
      nota(akor.ust[i], sonraki, 0.075, 2.4);
      var e = EZGI[adim % EZGI.length];
      if (e && Math.floor(adim / 16) % 2 === 1) nota(e + 12, sonraki + 0.02, 0.05, 2.8);
      sonraki += VURUS; adim++;
    }
  }
  function ac_() {
    if (!ac) kur();
    if (ac.state === "suspended") ac.resume();
    sonraki = ac.currentTime + 0.1;
    ana.gain.cancelScheduledValues(ac.currentTime);
    ana.gain.setTargetAtTime(0.55, ac.currentTime, 0.6);
    planla(); zaman = setInterval(planla, 400);
  }
  function kapa() {
    clearInterval(zaman); zaman = null;
    if (ac) { ana.gain.cancelScheduledValues(ac.currentTime); ana.gain.setTargetAtTime(0, ac.currentTime, 0.25); }
  }
  btn.addEventListener("click", function () {
    acik = !acik;
    btn.setAttribute("aria-pressed", acik ? "true" : "false");
    btn.classList.toggle("is-acik", acik);
    if (acik) ac_(); else kapa();
  });
  document.addEventListener("visibilitychange", function () { if (document.hidden && acik) btn.click(); });
})();
