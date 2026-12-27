/* Érintő – Gáz–fék önfelmérő: 12 + 12 állítás négyfokú skálán, két összpontszám, a legerősebb fékek listája. */
(function () {
  'use strict';
  var E = window.Erinto, gy = document.getElementById('eszkoz');
  if (!E || !gy) return;
  var el = E.el, A = JSON.parse(document.getElementById('eszkoz-adat').textContent);
  var SZOVEG = {
    g: ['A gázpedálod visszafogott: kevés dolog hoz magától izgalomba. Neked valószínűleg több idő, több érintés és jó körülmények kellenek, és a vágyad inkább válaszként érkezik.',
      'A gázpedálod közepesen érzékeny. Megfelelő helyzetben könnyen megjön a kedved, hétköznapi ingerre ritkábban.',
      'A gázpedálod érzékeny: sokféle inger gyorsan izgalomba hoz. Ez adottság, amellyel a vágyad többnyire spontán jelentkezik.'],
    f: ['A féked ritkán fog: kevés dolog zökkent ki. Stresszes időszakban is megmaradhat a kedved.',
      'A féked közepesen érzékeny. Bizonyos helyzetek leállítanak, ezeket érdemes név szerint ismerned.',
      'A féked érzékeny: sok minden képes leállítani az izgalmat. Ez nem hiba, viszont azt jelenti, hogy neked a körülmények rendezése többet ér bármilyen új ingernél.']
  };

  function adat() {
    var a = E.Tar.olvas(), d = (a.eszkozok && a.eszkozok.gf) || {};
    d.g = d.g || []; d.f = d.f || [];
    return d;
  }
  function ment(fn) {
    E.Tar.modosit(function (a) {
      a.eszkozok = a.eszkozok || {};
      var d = a.eszkozok.gf = a.eszkozok.gf || {};
      d.g = d.g || []; d.f = d.f || [];
      fn(d);
    });
  }
  function megvalaszolt(t, n) { var db = 0, i; for (i = 0; i < n; i++) if (typeof t[i] === 'number') db++; return db; }
  function osszeg(t) { return t.reduce(function (s, x) { return s + (typeof x === 'number' ? x : 0); }, 0); }
  function szint(p, max) { return p <= max / 3 ? 0 : (p <= 2 * max / 3 ? 1 : 2); }

  var eredmeny = el('div', { 'aria-live': 'polite' });

  function eredmenyKiir() {
    var d = adat(), ng = megvalaszolt(d.g, A.gaz.length), nf = megvalaszolt(d.f, A.fek.length);
    eredmeny.textContent = '';
    eredmeny.appendChild(el('h2', { text: 'Eredmény' }));
    if (ng < A.gaz.length || nf < A.fek.length) {
      eredmeny.appendChild(el('p', { text: 'Még ' + (A.gaz.length - ng + A.fek.length - nf) + ' állítás van hátra. Az eredmény akkor jelenik meg, ha mindegyikre válaszoltál.' }));
      return;
    }
    var g = osszeg(d.g), f = osszeg(d.f), mg = A.gaz.length * 3, mf = A.fek.length * 3;
    function sav(cim, p, max, szin, szoveg) {
      return el('div', { class: 'kartya', style: 'margin-bottom:.7rem;--k:' + szin }, [
        el('strong', { text: cim + ': ' + p + ' / ' + max }),
        el('div', { class: 'oszlopsav' }, [el('span', { style: 'width:' + (100 * p / max) + '%' })]),
        el('p', { text: szoveg })
      ]);
    }
    eredmeny.appendChild(sav('Gáz', g, mg, 'var(--emerald)', SZOVEG.g[szint(g, mg)]));
    eredmeny.appendChild(sav('Fék', f, mf, 'var(--burgundy)', SZOVEG.f[szint(f, mf)]));
    var eros = [];
    A.fek.forEach(function (s, i) { if (d.f[i] >= 2) eros.push({ s: s, p: d.f[i] }); });
    eros.sort(function (a, b) { return b.p - a.p; });
    if (eros.length) {
      eredmeny.appendChild(el('h3', { text: 'A legerősebb fékjeid' }));
      eredmeny.appendChild(el('ul', { class: 'eredmenylista', style: '--k:var(--burgundy)' }, eros.slice(0, 4).map(function (x) { return el('li', { text: x.s }); })));
      eredmeny.appendChild(el('p', { text: 'Válassz ki egyet, és gondold végig, mi csökkentené. A legtöbb vágyprobléma mögött túl sok fék áll, és ezek egy része a körülményeken múlik.' }));
    }
  }

  function blokk(kulcs, cim, allitasok) {
    var d = adat(), doboz = el('div');
    doboz.appendChild(el('h2', { text: cim }));
    allitasok.forEach(function (s, i) {
      var gombok = A.skala.map(function (felirat, x) {
        return el('button', { type: 'button', 'aria-pressed': d[kulcs][i] === x ? 'true' : 'false', text: felirat });
      });
      gombok.forEach(function (gomb, x) {
        gomb.addEventListener('click', function () {
          ment(function (m) { m[kulcs][i] = x; });
          gombok.forEach(function (m, j) { m.setAttribute('aria-pressed', j === x ? 'true' : 'false'); });
          eredmenyKiir();
        });
      });
      doboz.appendChild(el('div', { class: 'itn-tetel' }, [el('p', { text: (i + 1) + '. ' + s }), el('div', { class: 'skala', role: 'group', 'aria-label': s }, gombok)]));
    });
    return doboz;
  }

  function sajatLista(kulcs, cim, helyorzo) {
    var t = el('textarea', { id: 'sajat-' + kulcs, placeholder: helyorzo });
    t.value = adat()[kulcs] || '';
    t.addEventListener('input', E.kesleltet(function () { ment(function (m) { m[kulcs] = t.value; }); }, 400));
    return el('div', { class: 'mezo' }, [el('label', { for: 'sajat-' + kulcs, text: cim }), t]);
  }

  gy.appendChild(blokk('g', 'Ami beindít', A.gaz));
  gy.appendChild(blokk('f', 'Ami leállít', A.fek));
  gy.appendChild(eredmeny);
  gy.appendChild(el('h2', { text: 'Saját lista' }));
  gy.appendChild(el('p', { text: 'Az állítások általánosak. Írd le a saját szavaiddal, mi hat rád a legerősebben.' }));
  gy.appendChild(sajatLista('sajatG', 'Az én gázaim', 'Helyzet, napszak, mondat, érintés…'));
  gy.appendChild(sajatLista('sajatF', 'Az én fékjeim', 'Ami kizökkent vagy visszatart…'));
  gy.appendChild(el('div', { class: 'gombsor' }, [el('button', { class: 'gomb veszely', type: 'button', text: 'Válaszok törlése', onclick: function () {
    if (!window.confirm('Törlöd a válaszaidat?')) return;
    ment(function (m) { m.g = []; m.f = []; });
    location.reload();
  } })]));
  eredmenyKiir();
})();
