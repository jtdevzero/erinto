/* Érintő – Szűrési kalkulátor: a kockázatos helyzet időpontjából kiszámolja a sürgős határidőket és a tesztek ablakperiódusát. */
(function () {
  'use strict';
  var E = window.Erinto, gy = document.getElementById('eszkoz');
  if (!E || !gy) return;
  var el = E.el, A = JSON.parse(document.getElementById('eszkoz-adat').textContent);

  function mentett() { var a = E.Tar.olvas(); return (a.eszkozok && a.eszkozok.szk && a.eszkozok.szk.ido) || ''; }
  function ment(ido) { E.Tar.modosit(function (a) { a.eszkozok = a.eszkozok || {}; a.eszkozok.szk = { ido: ido }; }); }

  var mezo = el('input', { type: 'datetime-local', id: 'szk-ido' });
  mezo.value = mentett();
  var ki = el('div', { 'aria-live': 'polite' });

  function sor(allapot, cim, mikor, felirat, megj) {
    return el('li', { 'data-a': allapot }, [
      el('span', { class: 'all', text: felirat }), el('strong', { text: cim }), el('span', { class: 'mikor', text: mikor }), el('span', { class: 'apro', text: megj })
    ]);
  }

  function szamol() {
    ki.textContent = '';
    if (!mezo.value) { ki.appendChild(el('p', { class: 'apro', text: 'Add meg az időpontot. Ha csak a napot tudod, válassz egy hozzávetőleges órát.' })); return; }
    var esemeny = new Date(mezo.value), most = new Date();
    if (isNaN(esemeny.getTime())) return;
    if (esemeny > most) { ki.appendChild(el('p', { text: 'Ez az időpont a jövőben van. Ellenőrizd a dátumot.' })); return; }
    var eltelt = (most - esemeny) / 3600000;

    ki.appendChild(el('h2', { text: 'Sürgős határidők' }));
    var surgos = el('ul', { class: 'idovonal' });
    A.surgos.forEach(function (s) {
      var hatar = new Date(esemeny.getTime() + s[1] * 3600000), maradt = s[1] - eltelt;
      if (maradt > 0) {
        var szoveg = maradt >= 2 ? 'Még kb. ' + Math.floor(maradt) + ' óra' : 'Kevesebb mint ' + Math.max(1, Math.ceil(maradt)) + ' óra';
        surgos.appendChild(sor('surgos', s[0], szoveg + '. Határidő: ' + E.szepDatum(hatar, true), 'Még belefér', s[2]));
      } else {
        surgos.appendChild(sor('korai', s[0], 'Lejárt: ' + E.szepDatum(hatar, true), 'Lejárt', s[2]));
      }
    });
    ki.appendChild(surgos);

    ki.appendChild(el('h2', { text: 'Tesztek' }));
    var tesztek = el('ul', { class: 'idovonal' });
    A.tesztek.forEach(function (t) {
      var tol = new Date(esemeny.getTime() + t[1] * 86400000), biztos = new Date(esemeny.getTime() + t[2] * 86400000);
      if (most < tol) tesztek.appendChild(sor('korai', t[0], 'Legkorábban: ' + E.szepDatum(tol), 'Még korai', t[3]));
      else if (most < biztos) tesztek.appendChild(sor('lehet', t[0], 'Már elvégezhető. A negatív eredményt ' + E.szepDatum(biztos) + ' után meg kell ismételni.', 'Elvégezhető', t[3]));
      else tesztek.appendChild(sor('biztos', t[0], E.szepDatum(biztos) + ' óta megbízható eredményt ad.', 'Megbízható', t[3]));
    });
    ki.appendChild(tesztek);
    ki.appendChild(el('p', { text: 'Ha tüneted van (folyás, égő érzés, seb, kiütés), ne várd ki az ablakperiódust, menj el a szűrőhelyre most.' }));
  }

  mezo.addEventListener('change', function () { ment(mezo.value); szamol(); });
  gy.appendChild(el('div', { class: 'kartya' }, [
    el('div', { class: 'mezo', style: 'margin-bottom:.4rem' }, [el('label', { for: 'szk-ido', text: 'Mikor történt?' }), mezo]),
    el('div', { class: 'gombsor', style: 'margin-bottom:0' }, [el('button', { class: 'gomb masodlagos kicsi', type: 'button', text: 'Időpont törlése', onclick: function () { mezo.value = ''; ment(''); szamol(); } })])
  ]));
  gy.appendChild(ki);
  szamol();
})();
