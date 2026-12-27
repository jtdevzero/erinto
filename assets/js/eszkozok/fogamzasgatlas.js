/* Érintő – Fogamzásgátlás-összehasonlító: módszerek hibaarány szerint rendezve, szűrőkkel. */
(function () {
  'use strict';
  var E = window.Erinto, gy = document.getElementById('eszkoz');
  if (!E || !gy) return;
  var el = E.el, A = JSON.parse(document.getElementById('eszkoz-adat').textContent);
  var M = A.modszerek.slice().sort(function (a, b) { return a.hiba - b.hiba; });
  var SZUROK = [
    ['', 'Mind', function () { return true; }],
    ['hormonmentes', 'Hormonmentes', function (m) { return !m.hormon && m.hiba < 85; }],
    ['tartos', 'Hosszú távú', function (m) { return m.tartos; }],
    ['ferfi', 'Férfi módszer', function (m) { return m.ferfi; }],
    ['vedelem', 'Fertőzés ellen is véd', function (m) { return m.vedelem; }]
  ];
  var aktiv = '';
  var chipek = el('div', { class: 'chipek', role: 'group', 'aria-label': 'Szűrők' }), lista = el('div'), szam = el('p', { class: 'talalat-szam', 'aria-live': 'polite' });

  function szin(h) { return h <= 1 ? 'var(--emerald)' : (h <= 9 ? 'var(--gold)' : 'var(--burgundy)'); }
  function rajzol() {
    chipek.textContent = '';
    SZUROK.forEach(function (s) {
      chipek.appendChild(el('button', { class: 'chip', type: 'button', 'aria-pressed': aktiv === s[0] ? 'true' : 'false', text: s[1], onclick: function () { aktiv = s[0]; rajzol(); } }));
    });
    var szuro = SZUROK.filter(function (s) { return s[0] === aktiv; })[0][2], talalat = M.filter(szuro);
    szam.textContent = talalat.length + ' módszer, a legmegbízhatóbbtól lefelé';
    lista.textContent = '';
    talalat.forEach(function (m) {
      var cimkek = [];
      if (m.tartam) cimkek.push(m.tartam);
      if (m.hiba < 85) cimkek.push(m.hormon ? 'hormonális' : 'hormonmentes');
      if (m.vedelem) cimkek.push('fertőzés ellen is véd');
      lista.appendChild(el('div', { class: 'kartya', style: 'margin-bottom:.6rem;--k:' + szin(m.hiba) }, [
        el('div', { style: 'display:flex;justify-content:space-between;gap:1rem;align-items:baseline' }, [
          el('strong', { text: m.nev }), el('span', { class: 'meroszam', style: 'font-size:1.25rem', text: m.kiir })
        ]),
        el('div', { class: 'oszlopsav', role: 'img', 'aria-label': 'Hibaarány: ' + m.kiir }, [el('span', { style: 'width:' + Math.max(1.5, Math.min(100, m.hiba * 4)) + '%' })]),
        el('div', { class: 'eszkozfej', style: 'margin:.5rem 0 .3rem' }, cimkek.map(function (c) { return el('span', { class: 'cimke', text: c }); })),
        el('p', { class: 'apro', text: m.megj })
      ]));
    });
  }
  gy.appendChild(chipek); gy.appendChild(szam); gy.appendChild(lista);
  rajzol();
})();
