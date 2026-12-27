/* Érintő – Vizitfelkészítő: rövid űrlapból rendezett összefoglaló az orvosi vizithez. */
(function () {
  'use strict';
  var E = window.Erinto, gy = document.getElementById('eszkoz');
  if (!E || !gy) return;
  var el = E.el, A = JSON.parse(document.getElementById('eszkoz-adat').textContent);

  function adat() { var a = E.Tar.olvas(); return (a.eszkozok && a.eszkozok.vizit) || {}; }
  function ment(kulcs, ertek) {
    E.Tar.modosit(function (a) { a.eszkozok = a.eszkozok || {}; a.eszkozok.vizit = a.eszkozok.vizit || {}; a.eszkozok.vizit[kulcs] = ertek; });
  }
  function szoveg(kulcs, felirat, tobbsoros, helyorzo) {
    var m = el(tobbsoros ? 'textarea' : 'input', tobbsoros ? { id: 'v-' + kulcs, placeholder: helyorzo || '' } : { type: 'text', id: 'v-' + kulcs, placeholder: helyorzo || '' });
    m.value = adat()[kulcs] || '';
    m.addEventListener('input', E.kesleltet(function () { ment(kulcs, m.value); }, 300));
    return el('div', { class: 'mezo' }, [el('label', { for: 'v-' + kulcs, text: felirat }), m]);
  }
  function valaszto(kulcs, felirat, lehetosegek, tobb) {
    var kivalasztott = adat()[kulcs] || (tobb ? [] : '');
    var gombok = lehetosegek.map(function (l) {
      return el('button', { class: 'chip', type: 'button', text: l, 'aria-pressed': (tobb ? kivalasztott.indexOf(l) !== -1 : kivalasztott === l) ? 'true' : 'false' });
    });
    gombok.forEach(function (g, i) {
      g.addEventListener('click', function () {
        var l = lehetosegek[i];
        if (tobb) { var h = kivalasztott.indexOf(l); if (h === -1) kivalasztott.push(l); else kivalasztott.splice(h, 1); }
        else kivalasztott = kivalasztott === l ? '' : l;
        ment(kulcs, kivalasztott);
        gombok.forEach(function (m, j) { m.setAttribute('aria-pressed', (tobb ? kivalasztott.indexOf(lehetosegek[j]) !== -1 : kivalasztott === lehetosegek[j]) ? 'true' : 'false'); });
      });
    });
    return el('div', { class: 'mezo' }, [el('span', { class: 'felirat', text: felirat }), el('div', { class: 'chipek', role: 'group', 'aria-label': felirat, style: 'margin:0' }, gombok)]);
  }

  var ki = el('div');
  function osszefoglalo() {
    var d = adat(), s = [];
    function sor(cim, ertek) { if (ertek && String(ertek).trim()) s.push(cim + ': ' + String(ertek).trim()); }
    s.push('Összefoglaló orvosi vizithez (' + E.szepDatum(new Date()) + ')'); s.push('');
    sor('Fő panasz', d.panasz); sor('Mióta tart', d.miota); sor('Kezdet', d.kezdet);
    sor('Mikor jelentkezik', (d.helyzet || []).join(', ')); sor('Tünetek', (d.tunetek || []).join(', '));
    sor('Szedett gyógyszerek és étrend-kiegészítők', d.gyogyszer); sor('Ismert betegségek', d.betegseg);
    sor('Dohányzás, alkohol', d.eletmod); sor('Amit eddig próbáltam', d.probaltam);
    if (d.kerdesek && d.kerdesek.trim()) { s.push(''); s.push('Kérdéseim:'); s.push(d.kerdesek.trim()); }
    return s.join('\n');
  }

  gy.appendChild(szoveg('panasz', 'Mi a fő panasz? Egy mondatban.', false, 'például: három hónapja gyengébb a merevedésem'));
  gy.appendChild(szoveg('miota', 'Mióta tart?', false, 'például: szeptember óta'));
  gy.appendChild(valaszto('kezdet', 'Hogyan kezdődött?', A.kezdet, false));
  gy.appendChild(valaszto('helyzet', 'Mikor jelentkezik?', A.helyzetek, true));
  gy.appendChild(valaszto('tunetek', 'Tünetek', A.tunetek, true));
  gy.appendChild(szoveg('gyogyszer', 'Szedett gyógyszerek és étrend-kiegészítők', true, 'név és adag, ha tudod'));
  gy.appendChild(szoveg('betegseg', 'Ismert betegségek', false, 'például: magas vérnyomás, cukorbetegség'));
  gy.appendChild(szoveg('eletmod', 'Dohányzás, alkohol', false, ''));
  gy.appendChild(szoveg('probaltam', 'Amit eddig próbáltál, és mi lett az eredménye', true, ''));
  gy.appendChild(szoveg('kerdesek', 'Kérdéseid az orvoshoz', true, 'legfeljebb három, a legfontosabb elöl'));
  gy.appendChild(el('div', { class: 'gombsor' }, [
    el('button', { class: 'gomb', type: 'button', text: 'Összefoglaló készítése', onclick: function () {
      setTimeout(function () {
        var t = osszefoglalo();
        ki.textContent = '';
        ki.appendChild(el('pre', { class: 'osszegzo', text: t }));
        ki.appendChild(el('div', { class: 'gombsor' }, [
          el('button', { class: 'gomb masodlagos', type: 'button', text: 'Másolás', onclick: function () { E.masol(t); } }),
          el('button', { class: 'gomb masodlagos', type: 'button', text: 'Nyomtatás', onclick: function () { window.print(); } })
        ]));
        ki.scrollIntoView();
      }, 350);
    } }),
    el('button', { class: 'gomb veszely', type: 'button', text: 'Űrlap törlése', onclick: function () {
      if (!window.confirm('Törlöd a beírt adatokat?')) return;
      E.Tar.modosit(function (a) { if (a.eszkozok) delete a.eszkozok.vizit; });
      location.reload();
    } })
  ]));
  gy.appendChild(ki);
})();
