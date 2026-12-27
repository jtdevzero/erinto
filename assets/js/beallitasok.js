/* Érintő – beállítások: betűméret, diszkrét mód, adatok exportja, visszatöltése és törlése */
(function () {
  'use strict';
  var E = window.Erinto;
  if (!E || !document.getElementById('beallitasok')) return;

  /* Betűméret */
  var betuGombok = document.querySelectorAll('[data-betu-ertek]');
  function betuKiir() {
    var b = (E.Tar.olvas().beallitasok || {}).betu || '';
    betuGombok.forEach(function (g) { g.setAttribute('aria-pressed', g.getAttribute('data-betu-ertek') === b ? 'true' : 'false'); });
  }
  betuGombok.forEach(function (g) {
    g.addEventListener('click', function () {
      E.Tar.modosit(function (a) { a.beallitasok = a.beallitasok || {}; a.beallitasok.betu = g.getAttribute('data-betu-ertek'); });
      E.beallit(); betuKiir();
    });
  });
  betuKiir();

  /* Diszkrét mód */
  var diszkret = document.getElementById('diszkret');
  diszkret.checked = !!(E.Tar.olvas().beallitasok || {}).diszkret;
  diszkret.addEventListener('change', function () {
    E.Tar.modosit(function (a) { a.beallitasok = a.beallitasok || {}; a.beallitasok.diszkret = diszkret.checked; });
    E.uzen(diszkret.checked ? 'Diszkrét mód bekapcsolva' : 'Diszkrét mód kikapcsolva');
    if (!diszkret.checked) location.reload(); else E.beallit();
  });

  /* Összesítő */
  function osszesito() {
    var a = E.Tar.olvas(), L = a.leckek || {}, idk = Object.keys(L);
    var kesz = idk.filter(function (i) { return L[i].kesz; }).length;
    var jegyzet = idk.filter(function (i) { return L[i].jegyzet; }).length;
    document.getElementById('adat-osszesito').textContent =
      idk.length + ' megnyitott lecke, ebből ' + kesz + ' kész, ' + jegyzet + ' jegyzet, ' +
      Object.keys(a.konyvjelzok || {}).length + ' könyvjelző, ' + Object.keys((a.praktikak || {}).k || {}).length +
      ' kedvenc praktika. Az eszközökbe és programokba írt adatok is ide tartoznak.';
  }
  osszesito();

  /* Export */
  document.getElementById('export').addEventListener('click', function () {
    var blob = new Blob([JSON.stringify(E.Tar.olvas(), null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = E.el('a', { href: url, download: 'erinto-adatok-' + E.ma() + '.json' });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  });

  /* Visszatöltés */
  var fajl = document.getElementById('import');
  fajl.addEventListener('change', function () {
    var f = fajl.files && fajl.files[0];
    if (!f) return;
    if (f.size > 2000000) { E.uzen('Ez a fájl túl nagy egy Érintő-mentéshez'); fajl.value = ''; return; }
    var olvaso = new FileReader();
    olvaso.onload = function () {
      try {
        var adat = JSON.parse(String(olvaso.result));
        adat = E.tisztit(adat);
        if (!Object.keys(adat).length) throw new Error('nem Érintő-mentés');
        if (!window.confirm('A visszatöltés felülírja az ezen az eszközön tárolt adatokat. Folytatod?')) return;
        if (!E.Tar.ir(adat)) { E.uzen('Nem sikerült menteni: a tárhely megtelt vagy le van tiltva'); fajl.value = ''; return; }
        E.uzen('Adatok visszatöltve');
        osszesito(); betuKiir(); E.beallit();
      } catch (e) {
        E.uzen('Ez a fájl nem olvasható be');
      }
      fajl.value = '';
    };
    olvaso.readAsText(f);
  });

  /* Törlés: csak a saját kulcsunkat és a saját gyorsítótárunkat töröljük */
  document.getElementById('torles').addEventListener('click', function () {
    if (!window.confirm('Minden haladás, jegyzet és eszközadat törlődik erről az eszközről. Ez nem vonható vissza. Törlöd?')) return;
    E.Tar.torol();
    location.reload();
  });
  document.getElementById('gyorsitotar').addEventListener('click', function () {
    if (!window.caches) { E.uzen('Ezen az eszközön nincs offline tár'); return; }
    caches.keys().then(function (nevek) {
      return Promise.all(nevek.filter(function (n) { return n.indexOf('erinto-') === 0; }).map(function (n) { return caches.delete(n); }));
    }).then(function () { location.reload(); });
  });
})();
