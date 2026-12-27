/* Érintő – időzített ismétlés a kvízkérdésekből és a tévhitekből.
   Minden tétel egy „dobozban” áll (0–5). Jó válasz után egy dobozzal feljebb lép, és később jön újra. */
(function () {
  'use strict';
  var E = window.Erinto, gyoker = document.getElementById('ismetles');
  if (!E || !gyoker) return;
  var MIND = window.ERINTO_ISM || [], KOZ = [0, 1, 3, 7, 16, 35], HOSSZ = 10;
  var el = E.el;

  function allapot() { return E.Tar.olvas().ismetles || {}; }
  function megnyitott() {
    var L = E.Tar.olvas().leckek || {}, o = {};
    Object.keys(L).forEach(function (id) { if (L[id].megnyitva) o[id] = 1; });
    return o;
  }
  function keszlet(csak) { var m = megnyitott(); return MIND.filter(function (t) { return !csak || m[t.l]; }); }
  function esedekes(lista) {
    var a = allapot(), ma = E.ma();
    return lista.filter(function (t) { var s = a[t.id]; return !s || s.e <= ma; });
  }
  function kever(t) {
    t = t.slice();
    for (var i = t.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = t[i]; t[i] = t[j]; t[j] = x; }
    return t;
  }
  function rogzit(id, jo) {
    E.Tar.modosit(function (a) {
      a.ismetles = a.ismetles || {};
      var s = a.ismetles[id] || { d: 0 };
      s.d = jo ? Math.min(5, (s.d || 0) + 1) : 0;
      var d = new Date(); d.setDate(d.getDate() + KOZ[s.d]);
      s.e = E.ma(d);
      a.ismetles[id] = s;
    });
  }

  function kezdo() {
    var vanMegnyitott = Object.keys(megnyitott()).length > 0;
    var csak = vanMegnyitott && (E.Tar.olvas().ismCsak !== false);
    var k = keszlet(csak), es = esedekes(k), a = allapot();
    var tanult = k.filter(function (t) { return a[t.id] && a[t.id].d >= 3; }).length;
    gyoker.textContent = '';
    gyoker.appendChild(el('div', { class: 'racs harom' }, [
      el('div', { class: 'kartya' }, [el('div', { class: 'meroszam', text: es.length }), el('p', { class: 'apro', text: 'tétel esedékes ma' })]),
      el('div', { class: 'kartya' }, [el('div', { class: 'meroszam', text: tanult }), el('p', { class: 'apro', text: 'tétel már jól megy' })]),
      el('div', { class: 'kartya' }, [el('div', { class: 'meroszam', text: k.length }), el('p', { class: 'apro', text: 'tétel a készletben' })])
    ]));
    var pipa = el('input', { type: 'checkbox' });
    pipa.checked = csak; pipa.disabled = !vanMegnyitott;
    pipa.addEventListener('change', function () { E.Tar.modosit(function (x) { x.ismCsak = pipa.checked; }); kezdo(); });
    gyoker.appendChild(el('label', { class: 'pipa', style: 'margin-top:1rem' }, [pipa, el('span', { text: 'Csak azokból a leckékből kérdezz, amelyeket már megnyitottam' })]));
    if (es.length === 0) {
      gyoker.appendChild(el('p', { text: k.length === 0 ? 'Még nincs miből kérdezni. Nyiss meg egy leckét, vagy vedd ki a pipát.' : 'Mára nincs esedékes ismétlés. Új tételekhez nyiss meg egy leckét, vagy vedd ki a pipát.' }));
      return;
    }
    gyoker.appendChild(el('div', { class: 'gombsor' }, [
      el('button', { class: 'gomb', type: 'button', text: 'Indítás (' + Math.min(HOSSZ, es.length) + ' tétel)', onclick: function () { kor(es); } })
    ]));
  }

  function kor(es) {
    var a = allapot();
    var regi = kever(es.filter(function (t) { return a[t.id]; })), uj = kever(es.filter(function (t) { return !a[t.id]; }));
    var sor = regi.sort(function(x,y){ return a[x.id].d - a[y.id].d || a[x.id].e.localeCompare(a[y.id].e); }).concat(uj).slice(0, HOSSZ), osszes = sor.length, elsore = 0, hibas = {}, ujrakerdezve = {}, n = 0;

    function kovetkezo() {
      if (!sor.length) return vege();
      var t = sor.shift();
      n++;
      gyoker.textContent = '';
      gyoker.appendChild(el('p', { class: 'apro', text: Math.min(n, osszes) + ' / ' + osszes + (n > osszes ? ' · ismétlés' : '') }));
      var kartya = el('div', { class: 'kartya kerdeskartya', style: 'text-align:left' });
      gyoker.appendChild(kartya);
      function lezar(jo) {
        if (!ujrakerdezve[t.id]) { rogzit(t.id, jo); if (jo) elsore++; }
        if (!jo) { hibas[t.l] = t.lc; if (!ujrakerdezve[t.id]) { ujrakerdezve[t.id] = 1; sor.push(t); } }
      }
      if (t.t === 'k') {
        kartya.appendChild(el('p', { class: 'k', text: t.k }));
        var sorrend = kever(t.v.map(function (_, i) { return i; })), gombok = [];
        var magy = el('p', { class: 'kviz-magy', hidden: true, text: t.m });
        var tovabb = el('button', { class: 'gomb', type: 'button', hidden: true, text: 'Tovább', onclick: kovetkezo });
        var doboz = el('div', { class: 'kviz-valaszok' });
        sorrend.forEach(function (i) {
          var g = el('button', { class: 'kviz-v', type: 'button', text: t.v[i] });
          g.addEventListener('click', function () {
            gombok.forEach(function (x) { x.g.disabled = true; x.g.classList.toggle('helyes', x.i === t.h); });
            if (i !== t.h) g.classList.add('rossz');
            magy.hidden = false; tovabb.hidden = false; tovabb.focus();
            lezar(i === t.h);
          });
          gombok.push({ g: g, i: i });
          doboz.appendChild(g);
        });
        kartya.appendChild(doboz); kartya.appendChild(magy);
        kartya.appendChild(el('div', { class: 'gombsor' }, [tovabb]));
      } else {
        kartya.appendChild(el('span', { class: 'cimke', text: 'Gyakori tévhit' }));
        kartya.appendChild(el('p', { class: 'k', text: '„' + t.k + '”' }));
        kartya.appendChild(el('p', { class: 'apro', text: 'Gondold végig, mi a helyzet valójában, aztán nézd meg.' }));
        var teny = el('p', { class: 'kviz-magy', hidden: true, text: t.m });
        var ert = el('div', { class: 'gombsor', hidden: true }, [
          el('button', { class: 'gomb', type: 'button', text: 'Tudtam', onclick: function () { lezar(true); kovetkezo(); } }),
          el('button', { class: 'gomb masodlagos', type: 'button', text: 'Nem tudtam', onclick: function () { lezar(false); kovetkezo(); } })
        ]);
        var mut = el('button', { class: 'gomb', type: 'button', text: 'Megmutatom' });
        mut.addEventListener('click', function () { teny.hidden = false; ert.hidden = false; mut.hidden = true; });
        kartya.appendChild(teny);
        kartya.appendChild(el('div', { class: 'gombsor' }, [mut]));
        kartya.appendChild(ert);
      }
      gyoker.appendChild(el('p', { class: 'apro' }, ['Lecke: ', el('a', { href: E.root + 'leckek/' + t.l + '.html', text: t.lc })]));
    }

    function vege() {
      gyoker.textContent = '';
      gyoker.appendChild(el('div', { class: 'kartya' }, [
        el('h2', { text: 'Kör vége' }),
        el('p', { text: osszes + ' tételből ' + elsore + ' ment elsőre.' })
      ]));
      var idk = Object.keys(hibas);
      if (idk.length) {
        gyoker.appendChild(el('h3', { text: 'Ezeket érdemes újraolvasni' }));
        gyoker.appendChild(el('ul', null, idk.map(function (id) {
          return el('li', null, [el('a', { href: E.root + 'leckek/' + id + '.html', text: hibas[id] })]);
        })));
      }
      gyoker.appendChild(el('div', { class: 'gombsor' }, [el('button', { class: 'gomb', type: 'button', text: 'Vissza az áttekintéshez', onclick: kezdo })]));
    }
    kovetkezo();
  }

  kezdo();
})();
