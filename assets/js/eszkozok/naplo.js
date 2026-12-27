/* Érintő – Vágy- és közérzetnapló: napi bejegyzés, vonaldiagram, egyszerű összevetések. */
(function () {
  'use strict';
  var E = window.Erinto, gy = document.getElementById('eszkoz');
  if (!E || !gy) return;
  var el = E.el;

  function adat() { var a = E.Tar.olvas(), d = (a.eszkozok && a.eszkozok.naplo) || {}; d.b = d.b || {}; return d; }
  function ment(fn) {
    E.Tar.modosit(function (a) {
      a.eszkozok = a.eszkozok || {};
      var d = a.eszkozok.naplo = a.eszkozok.naplo || {};
      d.b = d.b || {};
      fn(d);
    });
  }
  function atlag(t) { return t.length ? t.reduce(function (s, x) { return s + x; }, 0) / t.length : null; }
  function egytized(x) { return x.toFixed(1).replace('.', ','); }

  var datum = el('input', { type: 'date', id: 'n-datum' }); datum.value = E.ma(); datum.max = E.ma();
  var vagyKi = el('output', { text: '5' }), vagy = el('input', { type: 'range', min: '0', max: '10', step: '1', id: 'n-vagy' }); vagy.value = 5;
  var stresszKi = el('output', { text: '5' }), stressz = el('input', { type: 'range', min: '0', max: '10', step: '1', id: 'n-stressz' }); stressz.value = 5;
  var alvas = el('input', { type: 'number', min: '0', max: '14', step: '0.5', id: 'n-alvas', inputmode: 'decimal' }); alvas.value = 7;
  var mozgas = el('input', { type: 'checkbox', id: 'n-mozgas' });
  var megj = el('input', { type: 'text', id: 'n-megj', maxlength: '140', placeholder: 'ciklusnap, alkohol, különleges esemény…' });
  vagy.addEventListener('input', function () { vagyKi.textContent = vagy.value; });
  stressz.addEventListener('input', function () { stresszKi.textContent = stressz.value; });

  function betolt() {
    var b = adat().b[datum.value];
    vagy.value = b ? b.v : 5; stressz.value = b ? b.s : 5; alvas.value = b ? b.a : 7; mozgas.checked = b ? !!b.m : false; megj.value = b ? (b.j || '') : '';
    vagyKi.textContent = vagy.value; stresszKi.textContent = stressz.value;
  }
  datum.addEventListener('change', betolt);

  var abra = el('figure', { class: 'abra' }), osszevetes = el('div'), lista = el('div');

  function rajzol() {
    var b = adat().b, napok = Object.keys(b).filter(function (n) { return /^\d{4}-\d\d-\d\d$/.test(n); }).sort(), utolso = napok.slice(-30);
    abra.hidden = utolso.length < 2;
    if (utolso.length >= 2) {
      var W = 320, H = 130, bal = 22, jobb = W - 6, fent = 8, lent = H - 18;
      var x = function (i) { return bal + (jobb - bal) * i / (utolso.length - 1); };
      var y = function (v) { return lent - (lent - fent) * v / 10; };
      var vonal = function (kulcs) { return utolso.map(function (n, i) { return x(i).toFixed(1) + ',' + y(b[n][kulcs]).toFixed(1); }).join(' '); };
      var s = '';
      [0, 5, 10].forEach(function (v) { s += '<line x1="' + bal + '" y1="' + y(v) + '" x2="' + jobb + '" y2="' + y(v) + '" stroke="#e2e8f0"/><text x="' + (bal - 5) + '" y="' + (y(v) + 4) + '" text-anchor="end" class="t">' + v + '</text>'; });
      s += '<polyline points="' + vonal('s') + '" fill="none" stroke="#7f1d1d" stroke-width="1.6" stroke-dasharray="4 3"/>';
      s += '<polyline points="' + vonal('v') + '" fill="none" stroke="#1e40af" stroke-width="2.2" stroke-linejoin="round"/>';
      s += '<text x="' + bal + '" y="' + (H - 3) + '" class="t">' + utolso[0].slice(5).replace('-', '.') + '.</text><text x="' + jobb + '" y="' + (H - 3) + '" text-anchor="end" class="t">' + utolso[utolso.length - 1].slice(5).replace('-', '.') + '.</text>';
      abra.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Vonaldiagram a vágy és a stressz alakulásáról">' + s + '</svg>' +
        '<figcaption><span style="color:#1e40af;font-weight:700">Folytonos kék:</span> vágy · <span style="color:#7f1d1d;font-weight:700">szaggatott burgundi:</span> stressz. Az utolsó ' + utolso.length + ' bejegyzés.</figcaption>';
    }

    osszevetes.textContent = '';
    if (napok.length >= 10) {
      var jo = [], rossz = [], moz = [], nem = [];
      napok.forEach(function (n) {
        (b[n].a >= 7 ? jo : rossz).push(b[n].v);
        (b[n].m ? moz : nem).push(b[n].v);
      });
      osszevetes.appendChild(el('h2', { text: 'Mi mozog együtt' }));
      var sorok = [];
      if (jo.length >= 3 && rossz.length >= 3) sorok.push('Legalább 7 óra alvás után az átlagos vágyszinted ' + egytized(atlag(jo)) + ', kevesebb alvás után ' + egytized(atlag(rossz)) + '.');
      if (moz.length >= 3 && nem.length >= 3) sorok.push('Mozgással töltött napokon ' + egytized(atlag(moz)) + ', mozgás nélkül ' + egytized(atlag(nem)) + '.');
      if (!sorok.length) sorok.push('Még kevés a változatosság az adatokban az összevetéshez.');
      sorok.forEach(function (t) { osszevetes.appendChild(el('p', { text: t })); });
      osszevetes.appendChild(el('p', { class: 'apro', text: napok.length + ' bejegyzés alapján. Ezek együttjárások, okot nem bizonyítanak.' }));
    } else if (napok.length) {
      osszevetes.appendChild(el('p', { class: 'apro', text: 'Még ' + (10 - napok.length) + ' bejegyzés kell az összevetéshez.' }));
    }

    lista.textContent = '';
    if (napok.length) lista.appendChild(el('h2', { text: 'Bejegyzések' }));
    napok.slice().reverse().slice(0, 60).forEach(function (n) {
      var e = b[n];
      lista.appendChild(el('div', { class: 'naplosor' }, [
        el('strong', { text: n.slice(5).replace('-', '.') + '.' }),
        el('span', { text: 'vágy ' + e.v + ' · alvás ' + String(e.a).replace('.', ',') + ' óra · stressz ' + e.s + (e.m ? ' · mozgás' : '') + (e.j ? ' · ' + e.j : '') }),
        el('button', { class: 'torol-x', type: 'button', 'aria-label': 'A ' + n + ' napi bejegyzés törlése', text: '✕', onclick: function () {
          if (!window.confirm('Törlöd ezt a bejegyzést?')) return;
          ment(function (d) { delete d.b[n]; }); rajzol(); betolt();
        } })
      ]));
    });
  }

  gy.appendChild(el('div', { class: 'kartya' }, [
    el('div', { class: 'mezo' }, [el('label', { for: 'n-datum', text: 'Nap' }), datum]),
    el('div', { class: 'mezo' }, [el('label', { for: 'n-vagy', text: 'Vágy (0–10)' }), el('div', { class: 'csuszka-sor' }, [vagy, vagyKi])]),
    el('div', { class: 'mezo' }, [el('label', { for: 'n-stressz', text: 'Stressz (0–10)' }), el('div', { class: 'csuszka-sor' }, [stressz, stresszKi])]),
    el('div', { class: 'mezo' }, [el('label', { for: 'n-alvas', text: 'Alvás az előző éjjel (óra)' }), alvas]),
    el('label', { class: 'pipa' }, [mozgas, el('span', { text: 'Volt ma legalább 20 perc mozgás' })]),
    el('div', { class: 'mezo' }, [el('label', { for: 'n-megj', text: 'Megjegyzés' }), megj]),
    el('div', { class: 'gombsor', style: 'margin-bottom:0' }, [el('button', { class: 'gomb', type: 'button', text: 'Mentés', onclick: function () {
      if (!datum.value || datum.value > E.ma()) { E.uzen('Válassz mai vagy korábbi napot'); return; }
      var a = parseFloat(String(alvas.value).replace(',', '.'));
      ment(function (d) { d.b[datum.value] = { v: +vagy.value, s: +stressz.value, a: isNaN(a) ? 0 : Math.max(0, Math.min(14, a)), m: mozgas.checked ? 1 : 0, j: megj.value.trim() }; });
      E.uzen('Elmentve'); rajzol();
    } })])
  ]));
  gy.appendChild(abra);
  gy.appendChild(osszevetes);
  gy.appendChild(lista);
  betolt(); rajzol();
})();
