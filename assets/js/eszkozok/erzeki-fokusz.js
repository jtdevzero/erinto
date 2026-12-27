/* Érintő – Érzéki fókusz: öt lépcső, alkalmak számlálása, jegyzet, visszaszámláló a szerepcseréhez. */
(function () {
  'use strict';
  var E = window.Erinto, gy = document.getElementById('eszkoz');
  if (!E || !gy) return;
  var el = E.el, A = JSON.parse(document.getElementById('eszkoz-adat').textContent), PERC = A.perc || 15;

  function adat() {
    var a = E.Tar.olvas(), d = (a.eszkozok && a.eszkozok.ef) || {};
    d.alk = d.alk || {}; d.jegyzet = d.jegyzet || {};
    return d;
  }
  function ment(fn) {
    E.Tar.modosit(function (a) {
      a.eszkozok = a.eszkozok || {};
      var d = a.eszkozok.ef = a.eszkozok.ef || {};
      d.alk = d.alk || {}; d.jegyzet = d.jegyzet || {};
      fn(d);
    });
  }

  /* Visszaszámláló */
  var kijelzo = el('div', { class: 'meroszam', 'aria-live': 'off', text: PERC + ':00' }), fut = null, veg = 0;
  var allapot = el('p', { class: 'apro', 'aria-live': 'polite', text: 'Az időzítő ' + PERC + ' percet mér. A végén cseréljetek szerepet.' });
  function ketjegy(n) { return (n < 10 ? '0' : '') + n; }
  function mutat() {
    var m = Math.max(0, Math.round((veg - Date.now()) / 1000));
    kijelzo.textContent = Math.floor(m / 60) + ':' + ketjegy(m % 60);
    if (m <= 0) {
      megall();
      allapot.textContent = 'Letelt az idő. Cseréljetek szerepet, vagy fejezzétek be.';
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
      E.uzen('Letelt az idő');
    }
  }
  function megall() { clearInterval(fut); fut = null; indito.textContent = 'Indítás'; }
  var indito = el('button', { class: 'gomb', type: 'button', text: 'Indítás', onclick: function () {
    if (fut) { megall(); kijelzo.textContent = PERC + ':00'; allapot.textContent = 'Megállítva.'; return; }
    veg = Date.now() + PERC * 60000;
    fut = setInterval(mutat, 500);
    indito.textContent = 'Megállítás';
    allapot.textContent = 'Fut az idő. Tedd le a telefont, a végén rezgéssel jelez.';
    mutat();
  } });
  gy.appendChild(el('div', { class: 'kartya kozep' }, [kijelzo, allapot, el('div', { class: 'gombsor', style: 'justify-content:center;margin-bottom:0' }, [indito])]));

  /* Lépcsők */
  var lepcsok = el('div', { style: 'margin-top:1.4rem' });
  gy.appendChild(lepcsok);
  function rajzol() {
    var d = adat(), nyitva = -1;
    A.lepcsok.forEach(function (_, i) { if (nyitva === -1 && (d.alk[i] || 0) < 2) nyitva = i; });
    lepcsok.textContent = '';
    A.lepcsok.forEach(function (l, i) {
      var n = d.alk[i] || 0;
      var jegyzet = el('textarea', { 'aria-label': 'Jegyzet ehhez a lépcsőhöz', placeholder: 'Mit vettél észre?' });
      jegyzet.value = d.jegyzet[i] || '';
      jegyzet.addEventListener('input', E.kesleltet(function () { ment(function (x) { x.jegyzet[i] = jegyzet.value; }); }, 400));
      var reszlet = el('details', i === nyitva ? { open: true } : null, [
        el('summary', null, [el('span', { text: l.cim }), el('span', { class: 'cimke', text: n + ' alkalom' })]),
        el('div', { class: 'bent' }, [
          el('aside', { class: 'kiemeles figyelem' }, [el('span', { class: 'fej', text: 'Szabály' }), el('p', { text: l.szabaly })]),
          el('p', { text: l.leiras }),
          el('div', { class: 'gombsor' }, [
            el('button', { class: 'gomb kicsi', type: 'button', text: 'Alkalom rögzítése', onclick: function () { E.azonnal(); ment(function (x) { x.alk[i] = (x.alk[i] || 0) + 1; }); rajzol(); } }),
            n > 0 ? el('button', { class: 'gomb masodlagos kicsi', type: 'button', text: 'Visszavonás', onclick: function () { E.azonnal(); ment(function (x) { x.alk[i] = Math.max(0, (x.alk[i] || 0) - 1); }); rajzol(); } }) : null
          ]),
          jegyzet
        ])
      ]);
      lepcsok.appendChild(reszlet);
    });
  }
  rajzol();
})();
