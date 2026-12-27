/* Érintő – vezetett programok: kipipálható feladatok, haladás, újrakezdés */
(function () {
  'use strict';
  var E = window.Erinto, gyoker = document.querySelector('[data-program]');
  if (!E || !gyoker) return;
  var pid = gyoker.getAttribute('data-program');
  var pipak = [].slice.call(gyoker.querySelectorAll('input[data-f]'));
  var sav = document.querySelector('.program-sav > span'), szoveg = document.querySelector('.program-sav-szoveg');
  var kezdes = document.getElementById('program-kezdes');

  function sajat(a) { a.programok = a.programok || {}; a.programok[pid] = a.programok[pid] || { f: {} }; return a.programok[pid]; }
  function kiir() {
    var p = sajat(E.Tar.olvas()), kesz = 0;
    pipak.forEach(function (x) { x.checked = !!p.f[x.getAttribute('data-f')]; if (x.checked) kesz++; });
    if (sav) sav.style.width = (pipak.length ? 100 * kesz / pipak.length : 0) + '%';
    if (szoveg) szoveg.textContent = pipak.length + ' feladatból ' + kesz + ' kész';
    if (kezdes) kezdes.textContent = p.kezdes ? 'Elkezdve: ' + E.szepDatum(E.datum(p.kezdes)) : 'Még nem kezdted el.';
  }
  pipak.forEach(function (x) {
    x.addEventListener('change', function () {
      E.Tar.modosit(function (a) {
        var p = sajat(a);
        if (x.checked) { p.f[x.getAttribute('data-f')] = 1; if (!p.kezdes) p.kezdes = E.ma(); }
        else delete p.f[x.getAttribute('data-f')];
      });
      kiir();
    });
  });
  var ujra = document.getElementById('program-ujra');
  if (ujra) {
    ujra.addEventListener('click', function () {
      if (!window.confirm('Törlöd a program eddigi haladását?')) return;
      E.Tar.modosit(function (a) { a.programok = a.programok || {}; delete a.programok[pid]; });
      kiir();
    });
  }
  kiir();
})();
