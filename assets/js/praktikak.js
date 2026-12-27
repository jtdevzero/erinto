/* Érintő – praktikák: kedvencek és kipróbált tételek jelölése, véletlen praktika, leckeszűrő jelzése.
   Tárolás: praktikak.k (kedvencek) és praktikak.p (kipróbáltak), a praktika azonosítója szerint. */
(function () {
  'use strict';
  var E = window.Erinto;
  if (!E) return;
  var tippek = [].slice.call(document.querySelectorAll('.tipp[data-tipp]'));
  if (!tippek.length) return;
  var MODOK = ['k', 'p'];

  function jelek() {
    var p = E.Tar.olvas().praktikak || {};
    return { k: p.k || {}, p: p.p || {} };
  }

  /* A tárolt jelölések kiírása: gombok állapota, a szűréshez használt data-jel, a címkék melletti darabszám */
  function frissit() {
    var j = jelek(), db = { k: 0, p: 0 };
    tippek.forEach(function (t) {
      var id = t.getAttribute('data-tipp'), van = [];
      MODOK.forEach(function (m) {
        var be = !!j[m][id], g = t.querySelector('[data-jelol="' + m + '"]');
        if (be) { van.push(m); db[m]++; }
        if (g) g.setAttribute('aria-pressed', be ? 'true' : 'false');
      });
      t.setAttribute('data-jel', van.join(' '));
    });
    MODOK.forEach(function (m) {
      var s = document.querySelector('[data-szam="' + m + '"]');
      if (s) s.textContent = db[m] ? '(' + db[m] + ')' : '';
    });
  }

  function ujraszur() {
    var ev;
    try { ev = new Event('erinto:szur'); } catch (e) { ev = document.createEvent('Event'); ev.initEvent('erinto:szur', false, false); }
    document.dispatchEvent(ev);
  }

  document.addEventListener('click', function (ev) {
    var g = ev.target.closest ? ev.target.closest('button[data-jelol]') : null;
    if (!g) return;
    var t = g.closest('.tipp'), id = t && t.getAttribute('data-tipp'), m = g.getAttribute('data-jelol');
    if (!id || MODOK.indexOf(m) === -1) return;
    E.Tar.modosit(function (a) {
      a.praktikak = a.praktikak || {};
      a.praktikak[m] = a.praktikak[m] || {};
      if (a.praktikak[m][id]) delete a.praktikak[m][id]; else a.praktikak[m][id] = 1;
    });
    frissit();
    ujraszur();
  });

  /* Véletlen praktika a szűrésnek megfelelők közül */
  function kiemel(t) {
    tippek.forEach(function (x) { x.classList.remove('kiemelt'); });
    t.classList.add('kiemelt');
    t.setAttribute('tabindex', '-1');
    var nyugodt = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    t.scrollIntoView({ block: 'center', behavior: nyugodt ? 'auto' : 'smooth' });
    try { t.focus({ preventScroll: true }); } catch (e) { /* régi böngésző: a görgetés elég */ }
  }
  var veletlen = document.getElementById('veletlen');
  if (veletlen) {
    veletlen.addEventListener('click', function () {
      var lathato = tippek.filter(function (t) { return !t.hidden; });
      if (!lathato.length) { E.uzen('Nincs a szűrésnek megfelelő praktika'); return; }
      var masok = lathato.filter(function (t) { return !t.classList.contains('kiemelt'); });
      var kor = masok.length ? masok : lathato;
      kiemel(kor[Math.floor(Math.random() * kor.length)]);
    });
  }

  /* Ha a lap egy leckéről érkező szűréssel nyílt meg (?l=L27), kiírjuk, melyik leckére szűr */
  var m = /[?&]l=(L\d+)/.exec(location.search), jelzes = document.getElementById('lecke-szuro'), cimek = document.getElementById('lecke-cimek');
  if (m && jelzes && cimek) {
    var c = {};
    try { c = JSON.parse(cimek.textContent) || {}; } catch (e) { c = {}; }
    if (c[m[1]]) { jelzes.querySelector('strong').textContent = c[m[1]]; jelzes.hidden = false; }
  }

  frissit();
})();
