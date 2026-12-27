/* Érintő – Igen / talán / nem lista. Két profil (saját és partner), összevetés kóddal vagy egy eszközön. */
(function () {
  'use strict';
  var E = window.Erinto, gy = document.getElementById('eszkoz');
  if (!E || !gy) return;
  var el = E.el, A = JSON.parse(document.getElementById('eszkoz-adat').textContent);
  var TETELEK = [];
  A.kategoriak.forEach(function (k) { k.tetelek.forEach(function (t) { TETELEK.push({ id: t[0], t: t[1] }); }); });
  var JEL = (function () {
    var s = TETELEK.map(function (t) { return t.id; }).join(','), h = 0, i;
    for (i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 99991;
    return h;
  })();
  var FELIRAT = { 1: 'Igen', 2: 'Talán', 3: 'Nem' };
  var ful = 'kitoltes', kie = 'A';

  function adat() { var a = E.Tar.olvas(); return (a.eszkozok && a.eszkozok.itn) || { A: {}, B: {} }; }
  function ment(fn) {
    E.Tar.modosit(function (a) {
      a.eszkozok = a.eszkozok || {};
      a.eszkozok.itn = a.eszkozok.itn || { A: {}, B: {} };
      fn(a.eszkozok.itn);
    });
  }
  function szam(v) { return TETELEK.filter(function (t) { return v[t.id]; }).length; }
  function kod(v) { return E.kodol('ITN', { j: JEL, v: TETELEK.map(function (t) { return v[t.id] || 0; }).join('') }); }
  function visszafejt(k) {
    var o = E.dekodol('ITN', k);
    if (!o || o.j !== JEL || typeof o.v !== 'string' || o.v.length !== TETELEK.length) return null;
    var v = {};
    TETELEK.forEach(function (t, i) { var x = +o.v.charAt(i); if (x >= 1 && x <= 3) v[t.id] = x; });
    return v;
  }

  function fulek() {
    function f(id, szoveg) {
      return el('button', { class: 'ful', type: 'button', role: 'tab', 'aria-selected': ful === id ? 'true' : 'false', text: szoveg,
        onclick: function () { ful = id; rajzol(); } });
    }
    return el('div', { class: 'fulek', role: 'tablist' }, [f('kitoltes', 'Kitöltés'), f('osszevetes', 'Összevetés')]);
  }

  function kitoltes() {
    var v = adat()[kie] || {}, doboz = el('div');
    doboz.appendChild(el('div', { class: 'chipek', role: 'group', 'aria-label': 'Kinek a listája' }, [
      el('button', { class: 'chip', type: 'button', 'aria-pressed': kie === 'A' ? 'true' : 'false', text: 'Saját listám', onclick: function () { kie = 'A'; rajzol(); } }),
      el('button', { class: 'chip', type: 'button', 'aria-pressed': kie === 'B' ? 'true' : 'false', text: 'Partnerem listája ezen az eszközön', onclick: function () { kie = 'B'; rajzol(); } })
    ]));
    if (kie === 'B') doboz.appendChild(el('p', { class: 'apro', text: 'Add át a telefont a partnerednek. Itt a te válaszaid nem látszanak. Ha két eszközön töltitek ki, erre a fülre nincs szükség.' }));
    var allas = el('p', { class: 'talalat-szam', 'aria-live': 'polite' });
    function allasKiir() { allas.textContent = TETELEK.length + ' tételből ' + szam(adat()[kie] || {}) + ' megválaszolva'; }
    doboz.appendChild(allas);
    A.kategoriak.forEach(function (k) {
      doboz.appendChild(el('h3', { text: k.cim }));
      k.tetelek.forEach(function (t) {
        var gombok = [1, 2, 3].map(function (x) {
          return el('button', { type: 'button', 'data-v': x, 'aria-pressed': v[t[0]] === x ? 'true' : 'false', text: FELIRAT[x] });
        });
        gombok.forEach(function (g, i) {
          g.addEventListener('click', function () {
            var x = i + 1, uj;
            ment(function (d) { d[kie] = d[kie] || {}; if (d[kie][t[0]] === x) delete d[kie][t[0]]; else d[kie][t[0]] = x; uj = d[kie][t[0]]; });
            gombok.forEach(function (m, j) { m.setAttribute('aria-pressed', uj === j + 1 ? 'true' : 'false'); });
            allasKiir();
          });
        });
        doboz.appendChild(el('div', { class: 'itn-tetel' }, [el('p', { text: t[1] }), el('div', { class: 'harmas', role: 'group', 'aria-label': t[1] }, gombok)]));
      });
    });
    doboz.appendChild(el('div', { class: 'gombsor' }, [
      el('button', { class: 'gomb', type: 'button', text: 'Tovább az összevetéshez', onclick: function () { ful = 'osszevetes'; rajzol(); window.scrollTo(0, 0); } }),
      el('button', { class: 'gomb veszely', type: 'button', text: 'Ennek a listának a törlése', onclick: function () {
        if (!window.confirm('Törlöd ezt a listát?')) return;
        ment(function (d) { d[kie] = {}; }); rajzol();
      } })
    ]));
    allasKiir();
    return doboz;
  }

  function eredmeny(a, b) {
    var igen = [], beszel = [], rejtett = 0;
    TETELEK.forEach(function (t) {
      var x = a[t.id], y = b[t.id];
      if (x === 1 && y === 1) igen.push(t.t);
      else if ((x === 1 || x === 2) && (y === 1 || y === 2)) beszel.push(t.t);
      else if (x || y) rejtett++;
    });
    var d = el('div', { class: 'kartya', style: 'margin-top:1.2rem' });
    d.appendChild(el('h2', { text: 'Az összevetés eredménye' }));
    d.appendChild(el('h3', { text: 'Mindketten igent mondtatok (' + igen.length + ')' }));
    d.appendChild(igen.length ? el('ul', { class: 'eredmenylista' }, igen.map(function (s) { return el('li', { text: s }); }))
      : el('p', { class: 'apro', text: 'Ilyen tétel most nincs. A talánok között érdemes szétnézni.' }));
    d.appendChild(el('h3', { text: 'Érdemes beszélni róla (' + beszel.length + ')' }));
    d.appendChild(el('p', { class: 'apro', text: 'Itt legalább egyikőtök talánt mondott. A talán azt jelenti: most nem biztos, de nyitott rá, hogy beszéljetek róla.' }));
    if (beszel.length) d.appendChild(el('ul', { class: 'eredmenylista', style: '--k:var(--gold)' }, beszel.map(function (s) { return el('li', { text: s }); })));
    d.appendChild(el('p', { class: 'apro', text: rejtett + ' további tételnél legalább egyikőtök nemet mondott vagy nem válaszolt. Ezek rejtve maradnak.' }));
    return d;
  }

  function osszevetes() {
    var d = adat(), doboz = el('div'), ki = el('div');
    if (szam(d.A || {}) === 0) {
      doboz.appendChild(el('p', { text: 'Előbb töltsd ki a saját listádat a Kitöltés fülön.' }));
      return doboz;
    }
    var sajatKod = kod(d.A);
    doboz.appendChild(el('h3', { text: 'Két eszközön' }));
    doboz.appendChild(el('p', { text: 'Küldd el a kódodat a partnerednek, és kérd el az övét. A kódot a saját eszközén ugyanezen az oldalon kapja meg.' }));
    var sajat = el('textarea', { class: 'kodmezo', readonly: true, rows: '3', 'aria-label': 'A saját kódod' });
    sajat.value = sajatKod;
    doboz.appendChild(el('div', { class: 'mezo' }, [el('span', { class: 'felirat', text: 'A te kódod' }), sajat]));
    doboz.appendChild(el('div', { class: 'gombsor' }, [el('button', { class: 'gomb masodlagos', type: 'button', text: 'Kód másolása', onclick: function () { E.masol(sajatKod); } })]));
    var be = el('textarea', { class: 'kodmezo', rows: '3', id: 'partnerkod', placeholder: 'ITN.…' });
    be.value = d.partner || '';
    doboz.appendChild(el('div', { class: 'mezo' }, [el('label', { for: 'partnerkod', text: 'A partnered kódja' }), be]));
    doboz.appendChild(el('div', { class: 'gombsor' }, [el('button', { class: 'gomb', type: 'button', text: 'Összevetés a kóddal', onclick: function () {
      var b = visszafejt(be.value);
      if (!b) { E.uzen('Ez a kód nem olvasható. Ellenőrizd, hogy a teljes kódot másoltad-e be.'); return; }
      ment(function (x) { x.partner = be.value.trim(); });
      ki.textContent = ''; ki.appendChild(eredmeny(d.A, b)); ki.scrollIntoView();
    } })]));
    doboz.appendChild(el('h3', { text: 'Egy eszközön' }));
    if (szam(d.B || {}) > 0) {
      doboz.appendChild(el('div', { class: 'gombsor' }, [el('button', { class: 'gomb', type: 'button', text: 'Összevetés az itt kitöltött partnerlistával', onclick: function () {
        ki.textContent = ''; ki.appendChild(eredmeny(d.A, d.B)); ki.scrollIntoView();
      } })]));
    } else {
      doboz.appendChild(el('p', { class: 'apro', text: 'Ha a partnered ezen az eszközön tölti ki a listát, a Kitöltés fülön válts a „Partnerem listája” nézetre.' }));
    }
    doboz.appendChild(ki);
    return doboz;
  }

  function rajzol() {
    gy.textContent = '';
    gy.appendChild(fulek());
    gy.appendChild(ful === 'kitoltes' ? kitoltes() : osszevetes());
  }
  rajzol();
})();
