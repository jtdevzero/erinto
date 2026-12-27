/* Érintő – szűrhető listák (tudástár, praktikák, fogalomtár, ajánló): szöveges keresés, címkék és legördülő szűrők.
   Egy tétel akkor látszik, ha minden beírt szó szerepel benne, és minden bekapcsolt szűrőcsoport értéke megvan
   a tétel data-<csoport> jellemzőjében (a jellemző több, szóközzel elválasztott értéket is tartalmazhat). */
(function () {
  'use strict';
  var E = window.Erinto, mezo = document.getElementById('szuro');
  if (!E || !mezo) return;
  var tetelek = [].slice.call(document.querySelectorAll('.tetel'));
  var szam = document.getElementById('talalat-szam'), ures = document.getElementById('nincs-talalat');
  var egyseg = (szam && szam.getAttribute('data-egyseg')) || 'találat';
  var aktiv = {};

  /* A kereshető szöveg: a data-nem-keres jelű részek (gombok, linkek) kimaradnak */
  function szovege(csomo) {
    var s = '';
    for (var c = csomo.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 3) s += c.nodeValue + ' ';
      else if (c.nodeType === 1 && !c.hasAttribute('data-nem-keres')) s += szovege(c);
    }
    return s;
  }
  var szovegek = tetelek.map(function (t) { return E.norm(szovege(t)); });

  function illik(t, cs, ertek) {
    var v = t.getAttribute('data-' + cs);
    return v != null && (' ' + v + ' ').indexOf(' ' + ertek + ' ') !== -1;
  }

  function szur() {
    var szavak = E.norm(mezo.value).split(/\s+/).filter(Boolean), n = 0;
    tetelek.forEach(function (t, i) {
      var ok = szavak.every(function (s) { return szovegek[i].indexOf(s) !== -1; });
      if (ok) Object.keys(aktiv).forEach(function (cs) { if (aktiv[cs] && !illik(t, cs, aktiv[cs])) ok = false; });
      t.hidden = !ok;
      if (ok) n++;
    });
    document.querySelectorAll('[data-csoport]').forEach(function (c) { c.hidden = !c.querySelector('.tetel:not([hidden])'); });
    if (szam) szam.textContent = n + ' ' + egyseg;
    if (ures) ures.hidden = n !== 0;
  }

  /* A vezérlők állapota mindig az aktív szűrőket tükrözi */
  function vezerlok() {
    document.querySelectorAll('.chip[data-szuro]').forEach(function (c) {
      var be = (c.getAttribute('data-ertek') || '') === (aktiv[c.getAttribute('data-szuro')] || '');
      c.setAttribute('aria-pressed', be ? 'true' : 'false');
    });
    document.querySelectorAll('select[data-szuro]').forEach(function (s) {
      var cs = s.getAttribute('data-szuro');
      s.value = aktiv[cs] || '';
      if (s.value !== (aktiv[cs] || '')) { s.value = ''; aktiv[cs] = ''; }
    });
  }

  mezo.addEventListener('input', szur);
  document.querySelectorAll('.chip[data-szuro]').forEach(function (c) {
    c.addEventListener('click', function () {
      var cs = c.getAttribute('data-szuro'), v = c.getAttribute('data-ertek') || '';
      aktiv[cs] = aktiv[cs] === v ? '' : v;   /* a bekapcsolt címke újabb érintésre kikapcsol */
      vezerlok();
      szur();
    });
  });
  document.querySelectorAll('select[data-szuro]').forEach(function (s) {
    s.addEventListener('change', function () { aktiv[s.getAttribute('data-szuro')] = s.value; szur(); });
  });
  document.addEventListener('erinto:szur', szur);   /* más szkript jelzi, hogy a tételek jellemzői változtak */

  /* Kezdőállapot a webcímből: ?q=szöveg, illetve bármelyik szűrőcsoport, például ?kat=oralis vagy ?l=L27 */
  location.search.slice(1).split('&').forEach(function (p) {
    var i = p.indexOf('='), k, v;
    if (i < 1) return;
    try { k = decodeURIComponent(p.slice(0, i)); v = decodeURIComponent(p.slice(i + 1).replace(/\+/g, ' ')); } catch (e) { return; }
    if (k === 'q') mezo.value = v;
    else if (/^[a-z]+$/.test(k) && tetelek.some(function (t) { return illik(t, k, v); })) aktiv[k] = v;
  });
  vezerlok();
  szur();
})();
