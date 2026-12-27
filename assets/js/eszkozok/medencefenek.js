/* Érintő – Medencefenék-edző: vezetett feszítés és lazítás, napi két edzés, hathetes naptár. */
(function () {
  'use strict';
  var E = window.Erinto, gy = document.getElementById('eszkoz');
  if (!E || !gy) return;
  var el = E.el, A = JSON.parse(document.getElementById('eszkoz-adat').textContent);
  var fut = null;

  function adat() {
    var a = E.Tar.olvas(), d = (a.eszkozok && a.eszkozok.mf) || {};
    d.napok = d.napok || {}; d.szint = d.szint || 0;
    return d;
  }
  function ment(fn) {
    E.Tar.modosit(function (a) {
      a.eszkozok = a.eszkozok || {};
      var d = a.eszkozok.mf = a.eszkozok.mf || {};
      d.napok = d.napok || {}; d.szint = d.szint || 0;
      fn(d);
    });
  }

  var chipek = el('div', { class: 'chipek', role: 'group', 'aria-label': 'Szint' });
  var kor = el('div', { class: 'kor' }), felirat = el('strong', { text: 'Kész vagy?' }), szam = el('span', { text: '' });
  var mero = el('div', { class: 'idomero' }, [kor, el('div', { class: 'felirat', 'aria-live': 'polite' }, [felirat, szam])]);
  var allas = el('p', { class: 'kozep apro' });
  var gomb = el('button', { class: 'gomb', type: 'button', text: 'Indítás' });
  var naptar = el('div'), leiras = el('p', { class: 'kozep apro' });

  function leirasKiir() {
    var s = A.szintek[adat().szint];
    leiras.textContent = s[3] + ' lassú ismétlés (' + s[1] + ' mp feszítés, ' + s[2] + ' mp lazítás), utána ' + s[4] + ' gyors.';
  }
  function chipKiir() {
    var d = adat();
    chipek.textContent = '';
    A.szintek.forEach(function (s, i) {
      chipek.appendChild(el('button', { class: 'chip', type: 'button', 'aria-pressed': d.szint === i ? 'true' : 'false', text: s[0], onclick: function () {
        if (fut) return;
        ment(function (m) { m.szint = i; });
        chipKiir(); leirasKiir();
      } }));
    });
  }
  function naptarKiir() {
    var d = adat(), ma = E.ma();
    naptar.textContent = '';
    naptar.appendChild(el('h2', { text: 'Hat hét' }));
    if (!d.kezdes) { naptar.appendChild(el('p', { class: 'apro', text: 'Az első edzés után itt követheted a haladásodat. A cél napi két edzés.' })); return; }
    var kezd = E.datum(d.kezdes), racs = el('div', { class: 'naptar', role: 'img', 'aria-label': 'Az elmúlt hat hét edzései' }), osszes = 0, i;
    for (i = 0; i < 42; i++) {
      var nap = new Date(kezd.getFullYear(), kezd.getMonth(), kezd.getDate() + i), kulcs = E.ma(nap), n = Math.min(2, d.napok[kulcs] || 0);
      osszes += d.napok[kulcs] || 0;
      racs.appendChild(el('span', { 'data-n': n, title: E.szepDatum(nap) + ': ' + (d.napok[kulcs] || 0) + ' edzés', text: String(nap.getDate()) }));
    }
    naptar.appendChild(racs);
    naptar.appendChild(el('p', { class: 'apro', text: 'Kezdés: ' + E.szepDatum(kezd) + '. Ma ' + (d.napok[ma] || 0) + ' edzés, összesen ' + osszes + '. A világos mező egy, a telt mező két edzést jelent.' }));
    if (E.napKulonbseg(kezd, new Date()) >= 42) {
      naptar.appendChild(el('div', { class: 'gombsor' }, [el('button', { class: 'gomb masodlagos', type: 'button', text: 'Új hat hét indítása', onclick: function () {
        ment(function (m) { m.kezdes = E.ma(); }); naptarKiir();
      } })]));
    }
  }

  function megall(uzenet) {
    clearInterval(fut); fut = null;
    mero.classList.remove('feszit');
    felirat.textContent = uzenet || 'Megállítva'; szam.textContent = ''; allas.textContent = '';
    gomb.textContent = 'Indítás';
  }
  function indit() {
    var s = A.szintek[adat().szint], lista = [], i, k = 0, veg = 0;
    for (i = 0; i < s[3]; i++) { lista.push(['feszit', s[1], 'Lassú: ' + (i + 1) + ' / ' + s[3]]); lista.push(['lazit', s[2], 'Lassú: ' + (i + 1) + ' / ' + s[3]]); }
    for (i = 0; i < s[4]; i++) { lista.push(['feszit', 1, 'Gyors: ' + (i + 1) + ' / ' + s[4]]); lista.push(['lazit', 1, 'Gyors: ' + (i + 1) + ' / ' + s[4]]); }
    function lep() {
      if (k >= lista.length) {
        megall('Kész');
        ment(function (m) { m.napok[E.ma()] = (m.napok[E.ma()] || 0) + 1; if (!m.kezdes) m.kezdes = E.ma(); });
        if (navigator.vibrate) navigator.vibrate([150, 80, 150]);
        E.uzen('Edzés rögzítve');
        naptarKiir();
        return;
      }
      var f = lista[k];
      veg = Date.now() + f[1] * 1000;
      mero.classList.toggle('feszit', f[0] === 'feszit');
      felirat.textContent = f[0] === 'feszit' ? 'Feszítsd' : 'Engedd el';
      allas.textContent = f[2];
      if (navigator.vibrate && f[0] === 'feszit') navigator.vibrate(40);
    }
    function ora() {
      if (Date.now() >= veg) { k++; lep(); if (!fut) return; }
      szam.textContent = String(Math.max(1, Math.ceil((veg - Date.now()) / 1000)));
    }
    gomb.textContent = 'Megállítás';
    lep();
    fut = setInterval(ora, 100);
    ora();
  }
  gomb.addEventListener('click', function () { if (fut) megall(); else indit(); });

  gy.appendChild(chipek);
  gy.appendChild(leiras);
  gy.appendChild(mero);
  gy.appendChild(allas);
  gy.appendChild(el('div', { class: 'gombsor', style: 'justify-content:center' }, [gomb]));
  gy.appendChild(naptar);
  chipKiir(); leirasKiir(); naptarKiir();
})();
