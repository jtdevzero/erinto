/* Érintő – Beszélgetésindító kártyák: három szint, véletlen húzás, kedvencek. */
(function () {
  'use strict';
  var E = window.Erinto, gy = document.getElementById('eszkoz');
  if (!E || !gy) return;
  var el = E.el, A = JSON.parse(document.getElementById('eszkoz-adat').textContent);
  var K = A.kerdesek.map(function (k, i) { return { i: i, sz: k[0], k: k[1] }; });
  var aktualis = null;

  function adat() {
    var a = E.Tar.olvas(), d = (a.eszkozok && a.eszkozok.kartyak) || {};
    d.volt = d.volt || {}; d.kedvenc = d.kedvenc || {}; d.szintek = d.szintek || [1];
    return d;
  }
  function ment(fn) {
    E.Tar.modosit(function (a) {
      a.eszkozok = a.eszkozok || {};
      var d = a.eszkozok.kartyak = a.eszkozok.kartyak || {};
      d.volt = d.volt || {}; d.kedvenc = d.kedvenc || {}; d.szintek = d.szintek || [1];
      fn(d);
    });
  }

  var chipek = el('div', { class: 'chipek', role: 'group', 'aria-label': 'Szintek' });
  var kartya = el('div', { class: 'kartya kerdeskartya' });
  var allas = el('p', { class: 'talalat-szam', 'aria-live': 'polite' });
  var kedvencek = el('div');

  function keszlet() { var d = adat(); return K.filter(function (k) { return d.szintek.indexOf(k.sz) !== -1; }); }
  function kiir() {
    var d = adat(), ke = keszlet(), volt = ke.filter(function (k) { return d.volt[k.i]; }).length;
    chipek.textContent = '';
    A.szintek.forEach(function (s) {
      chipek.appendChild(el('button', { class: 'chip', type: 'button', 'aria-pressed': d.szintek.indexOf(s[0]) !== -1 ? 'true' : 'false', text: s[1], title: s[2],
        onclick: function () {
          ment(function (x) {
            var h = x.szintek.indexOf(s[0]);
            if (h === -1) x.szintek.push(s[0]); else if (x.szintek.length > 1) x.szintek.splice(h, 1);
          });
          kiir();
        } }));
    });
    allas.textContent = ke.length + ' kártyából ' + volt + ' már volt';
    kartya.textContent = '';
    if (aktualis) {
      var szint = A.szintek.filter(function (s) { return s[0] === aktualis.sz; })[0];
      kartya.appendChild(el('span', { class: 'cimke p', style: 'align-self:center', text: szint[1] }));
      kartya.appendChild(el('p', { class: 'k', text: aktualis.k }));
    } else {
      kartya.appendChild(el('p', { class: 'apro', text: 'Válasszatok szintet, és húzzatok egy kártyát.' }));
    }
    kedvencek.textContent = '';
    var kl = K.filter(function (k) { return d.kedvenc[k.i]; });
    if (kl.length) {
      kedvencek.appendChild(el('h3', { text: 'Kedvenc kérdések' }));
      kedvencek.appendChild(el('ul', null, kl.map(function (k) { return el('li', { text: k.k }); })));
    }
    kedvencGomb.hidden = !aktualis;
    if (aktualis) kedvencGomb.setAttribute('aria-pressed', d.kedvenc[aktualis.i] ? 'true' : 'false');
  }

  function huz() {
    var d = adat(), ke = keszlet(), uj = ke.filter(function (k) { return !d.volt[k.i]; });
    if (!uj.length) {
      ment(function (x) { ke.forEach(function (k) { delete x.volt[k.i]; }); });
      uj = ke;
      E.uzen('Minden kártya volt már, újrakevertem');
    }
    aktualis = uj[Math.floor(Math.random() * uj.length)];
    ment(function (x) { x.volt[aktualis.i] = 1; });
    kiir();
  }

  var kedvencGomb = el('button', { class: 'gomb masodlagos', type: 'button', text: 'Kedvenc', hidden: true, onclick: function () {
    ment(function (x) { if (x.kedvenc[aktualis.i]) delete x.kedvenc[aktualis.i]; else x.kedvenc[aktualis.i] = 1; });
    kiir();
  } });

  gy.appendChild(chipek);
  gy.appendChild(kartya);
  gy.appendChild(el('div', { class: 'gombsor' }, [el('button', { class: 'gomb', type: 'button', text: 'Húzok egy kártyát', onclick: huz }), kedvencGomb]));
  gy.appendChild(allas);
  gy.appendChild(kedvencek);
  kiir();
})();
