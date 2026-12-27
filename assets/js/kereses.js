/* Érintő – keresés minden tartalomban (leckék, kérdések, tévhitek, praktikák, fogalmak, eszközök, programok, ajánló) */
(function () {
  'use strict';
  var E = window.Erinto, mezo = document.getElementById('kereso'), ki = document.getElementById('talalatok');
  var allapot = document.getElementById('kereses-allapot'), adat = window.ERINTO_KERESO || [];
  if (!E || !mezo) return;
  var TIPUS = { lecke: 'Lecke', kerdes: 'Kérdés', tevhit: 'Tévhit', fogalom: 'Fogalom', eszkoz: 'Eszköz', program: 'Program', tipp: 'Praktika', ajanlo: 'Ajánló' };
  var idx = adat.map(function (r) { return { c: E.norm(r.c), s: E.norm(r.s || '') }; });

  function kivonat(szoveg, normalt, szavak) {
    if (!szoveg) return '';
    var hely = -1;
    szavak.forEach(function (s) { var i = normalt.indexOf(s); if (i !== -1 && (hely === -1 || i < hely)) hely = i; });
    if (hely === -1 || szoveg.length <= 170) return szoveg.length > 170 ? szoveg.slice(0, 170) + '…' : szoveg;
    var tol = Math.max(0, hely - 60), ig = Math.min(szoveg.length, hely + 110);
    return (tol > 0 ? '…' : '') + szoveg.slice(tol, ig) + (ig < szoveg.length ? '…' : '');
  }

  function keres() {
    var szavak = E.norm(mezo.value).split(/\s+/).filter(function (s) { return s.length > 1; });
    ki.textContent = '';
    if (!szavak.length) { allapot.textContent = 'Írj be legalább két betűt.'; return; }
    var tal = [];
    adat.forEach(function (r, i) {
      var pont = 0;
      var ok = szavak.every(function (s) {
        var c = idx[i].c.indexOf(s) !== -1, t = idx[i].s.indexOf(s) !== -1;
        if (c) pont += 3;
        if (t) pont += 1;
        return c || t;
      });
      if (ok) tal.push({ r: r, i: i, p: pont + (r.t === 'lecke' ? 2 : 0) });
    });
    tal.sort(function (a, b) { return b.p - a.p; });
    allapot.textContent = tal.length === 0 ? 'Nincs találat. Próbáld rövidebb szóval.' : tal.length + ' találat' + (tal.length > 40 ? ', az első 40 látszik.' : '');
    tal.slice(0, 40).forEach(function (t) {
      ki.appendChild(E.el('a', { class: 'kartya', href: E.root + t.r.u }, [
        E.el('span', { class: 'cimke', text: TIPUS[t.r.t] || '' }),
        E.el('h3', { text: t.r.c }),
        E.el('p', { class: 'apro', text: kivonat(t.r.s || '', idx[t.i].s, szavak) })
      ]));
    });
  }

  var ido;
  mezo.addEventListener('input', function () { clearTimeout(ido); ido = setTimeout(keres, 150); });
  var q = /[?&]q=([^&]*)/.exec(location.search);
  if (q) { try { mezo.value = decodeURIComponent(q[1].replace(/\+/g, ' ')); } catch (e) { mezo.value = q[1]; } }
  keres();
  mezo.focus();
})();
