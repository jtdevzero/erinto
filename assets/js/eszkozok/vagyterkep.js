/* Érintő – Vágytérkép: tíz tengely, „most” és „szeretném” érték, sugárdiagram, páros összevetés kóddal. */
(function () {
  'use strict';
  var E = window.Erinto, gy = document.getElementById('eszkoz');
  if (!E || !gy) return;
  var el = E.el, A = JSON.parse(document.getElementById('eszkoz-adat').textContent);
  var T = A.tengelyek.map(function (t) { return { id: t[0], cim: t[1], leiras: t[2] }; }), N = T.length;
  var CX = 175, CY = 150, R = 88;

  function adat() {
    var a = E.Tar.olvas(), d = (a.eszkozok && a.eszkozok.vt) || {};
    d.most = d.most || {}; d.vagy = d.vagy || {}; d.mentesek = d.mentesek || [];
    return d;
  }
  function ment(fn) {
    E.Tar.modosit(function (a) {
      a.eszkozok = a.eszkozok || {};
      var d = a.eszkozok.vt = a.eszkozok.vt || {};
      d.most = d.most || {}; d.vagy = d.vagy || {}; d.mentesek = d.mentesek || [];
      fn(d);
    });
  }
  function ert(o, id) { return typeof o[id] === 'number' ? o[id] : 5; }
  function pont(i, e) {
    var sz = -Math.PI / 2 + i * 2 * Math.PI / N;
    return (CX + R * e / 10 * Math.cos(sz)).toFixed(1) + ',' + (CY + R * e / 10 * Math.sin(sz)).toFixed(1);
  }
  function sokszog(ertekek, szin, tolt, szagg) {
    return '<polygon points="' + ertekek.map(function (e, i) { return pont(i, e); }).join(' ') + '" fill="' + tolt + '" stroke="' + szin +
      '" stroke-width="2"' + (szagg ? ' stroke-dasharray="5 4"' : '') + ' stroke-linejoin="round"/>';
  }
  function radar(d) {
    var s = '';
    [2, 4, 6, 8, 10].forEach(function (k) {
      s += '<polygon points="' + T.map(function (_, i) { return pont(i, k); }).join(' ') + '" fill="none" stroke="#e2e8f0"/>';
    });
    T.forEach(function (t, i) {
      var sz = -Math.PI / 2 + i * 2 * Math.PI / N, lx = CX + (R + 14) * Math.cos(sz), ly = CY + (R + 14) * Math.sin(sz);
      var horgony = Math.abs(lx - CX) < 10 ? 'middle' : (lx > CX ? 'start' : 'end');
      s += '<line x1="' + CX + '" y1="' + CY + '" x2="' + pont(i, 10).replace(',', '" y2="') + '" stroke="#e2e8f0"/>' +
        '<text x="' + lx.toFixed(1) + '" y="' + (ly + 4).toFixed(1) + '" text-anchor="' + horgony + '">' + t.cim + '</text>';
    });
    s += sokszog(T.map(function (t) { return ert(d.most, t.id); }), '#1e40af', 'rgba(30,64,175,.12)', false);
    s += sokszog(T.map(function (t) { return ert(d.vagy, t.id); }), '#b8860b', 'rgba(184,134,11,.10)', false);
    if (d.partner) s += sokszog(T.map(function (t) { return ert(d.partner, t.id); }), '#047857', 'none', true);
    return '<svg class="radar" viewBox="0 0 350 300" role="img" aria-label="Sugárdiagram a tíz tengely mostani és vágyott értékeivel">' + s + '</svg>';
  }

  var abra = el('figure', { class: 'abra' }), kulonbseg = el('div'), paros = el('div'), mentesek = el('div');

  function frissit() {
    var d = adat();
    abra.innerHTML = radar(d) + '<figcaption><span style="color:#1e40af;font-weight:700">Kék:</span> most · <span style="color:#8a6408;font-weight:700">arany:</span> szeretném' +
      (d.partner ? ' · <span style="color:#047857;font-weight:700">zöld szaggatott:</span> a partnered ezt szeretné' : '') + '</figcaption>';
    var tobb = [], kevesebb = [];
    T.forEach(function (t) {
      var k = ert(d.vagy, t.id) - ert(d.most, t.id);
      if (k >= 2) tobb.push({ t: t, k: k }); else if (k <= -2) kevesebb.push({ t: t, k: k });
    });
    tobb.sort(function (a, b) { return b.k - a.k; });
    kulonbseg.textContent = '';
    kulonbseg.appendChild(el('h3', { text: 'Ahol a legnagyobb a különbség' }));
    if (!tobb.length && !kevesebb.length) kulonbseg.appendChild(el('p', { class: 'apro', text: 'A mostani és a vágyott értékek közel vannak egymáshoz. Állítsd be a csúszkákat, és itt megjelenik, hol érdemes változtatni.' }));
    tobb.slice(0, 3).forEach(function (x) {
      var o = (A.otletek || {})[x.t.id];
      kulonbseg.appendChild(el('div', { class: 'kartya', style: 'margin-bottom:.6rem' }, [
        el('strong', { text: x.t.cim + ': most ' + ert(d.most, x.t.id) + ', szeretnéd ' + ert(d.vagy, x.t.id) }),
        o ? el('p', { class: 'apro' }, [o[1] + ' ', el('a', { href: E.root + 'leckek/' + o[0] + '.html', text: 'A lecke megnyitása' })]) : null
      ]));
    });
    if (kevesebb.length) kulonbseg.appendChild(el('p', { class: 'apro', text: 'Ebből kevesebbet szeretnél: ' + kevesebb.map(function (x) { return x.t.cim; }).join(', ') + '.' }));

    paros.textContent = '';
    if (d.partner) {
      var kozos = [], elter = [];
      T.forEach(function (t) {
        var a = ert(d.vagy, t.id), b = ert(d.partner, t.id);
        if (a >= 7 && b >= 7) kozos.push(t.cim);
        if (Math.abs(a - b) >= 4) elter.push(t.cim + ' (te ' + a + ', ő ' + b + ')');
      });
      paros.appendChild(el('p', null, [el('strong', { text: 'Mindketten sokat szeretnétek belőle: ' }), kozos.length ? kozos.join(', ') + '.' : 'most nincs ilyen tengely.']));
      paros.appendChild(el('p', null, [el('strong', { text: 'Itt eltér, amit szeretnétek: ' }), elter.length ? elter.join(', ') + '.' : 'nincs nagy eltérés.']));
    }

    mentesek.textContent = '';
    if (d.mentesek.length) {
      mentesek.appendChild(el('h3', { text: 'Korábbi állapotok' }));
      d.mentesek.slice().reverse().forEach(function (m) {
        var atlag = T.reduce(function (s, t) { return s + Math.abs(ert(m.vagy, t.id) - ert(m.most, t.id)); }, 0) / N;
        mentesek.appendChild(el('p', { class: 'apro', text: E.szepDatum(E.datum(m.d)) + ': az átlagos különbség a mostani és a vágyott között ' + atlag.toFixed(1).replace('.', ',') + ' pont.' }));
      });
    }
  }

  var ido;
  function csuszka(t, kulcs, felirat) {
    var d = adat(), ki = el('output', { text: String(ert(d[kulcs], t.id)) });
    var r = el('input', { type: 'range', min: '0', max: '10', step: '1', 'aria-label': t.cim + ', ' + felirat });
    r.value = ert(d[kulcs], t.id);
    r.addEventListener('input', function () {
      ki.textContent = r.value;
      ment(function (x) { x[kulcs][t.id] = +r.value; });
      clearTimeout(ido); ido = setTimeout(frissit, 60);
    });
    return el('div', null, [el('span', { class: 'apro', text: felirat }), el('div', { class: 'csuszka-sor' }, [r, ki])]);
  }

  gy.appendChild(abra);
  gy.appendChild(kulonbseg);
  gy.appendChild(el('h2', { text: 'Tengelyek' }));
  T.forEach(function (t) {
    gy.appendChild(el('div', { class: 'kartya', style: 'margin-bottom:.7rem' }, [
      el('strong', { text: t.cim }), el('p', { class: 'apro', text: t.leiras }),
      csuszka(t, 'most', 'Most ennyire van jelen'), csuszka(t, 'vagy', 'Ennyire szeretném')
    ]));
  });
  gy.appendChild(el('div', { class: 'gombsor' }, [
    el('button', { class: 'gomb masodlagos', type: 'button', text: 'Mai állapot mentése', onclick: function () {
      ment(function (d) {
        d.mentesek = d.mentesek.filter(function (m) { return m.d !== E.ma(); });
        d.mentesek.push({ d: E.ma(), most: JSON.parse(JSON.stringify(d.most)), vagy: JSON.parse(JSON.stringify(d.vagy)) });
        d.mentesek = d.mentesek.slice(-12);
      });
      E.uzen('Elmentve'); frissit();
    } })
  ]));

  gy.appendChild(el('h2', { text: 'Összevetés a partnereddel' }));
  gy.appendChild(el('p', { text: 'A kódod azt tartalmazza, amit szeretnél. Küldd el a partnerednek, és illeszd be ide az övét.' }));
  var kodGomb = el('button', { class: 'gomb masodlagos', type: 'button', text: 'A kódom másolása', onclick: function () {
    var d = adat();
    E.masol(E.kodol('VT', { v: T.map(function (t) { return ert(d.vagy, t.id); }) }));
  } });
  var be = el('input', { type: 'text', id: 'vt-partner', class: 'kodmezo', placeholder: 'VT.…', autocomplete: 'off' });
  gy.appendChild(el('div', { class: 'gombsor' }, [kodGomb]));
  gy.appendChild(el('div', { class: 'mezo' }, [el('label', { for: 'vt-partner', text: 'A partnered kódja' }), be]));
  gy.appendChild(el('div', { class: 'gombsor' }, [
    el('button', { class: 'gomb', type: 'button', text: 'Rávetítem a térképre', onclick: function () {
      var o = E.dekodol('VT', be.value);
      if (!o || !Array.isArray(o.v) || o.v.length !== N) { E.uzen('Ez a kód nem olvasható'); return; }
      ment(function (d) { d.partner = {}; T.forEach(function (t, i) { d.partner[t.id] = typeof o.v[i] === 'number' ? Math.max(0, Math.min(10, o.v[i] || 0)) : 0; }); });
      frissit(); abra.scrollIntoView();
    } }),
    el('button', { class: 'gomb masodlagos', type: 'button', text: 'Partner levétele', onclick: function () { ment(function (d) { delete d.partner; }); frissit(); } })
  ]));
  gy.appendChild(paros);
  gy.appendChild(mentesek);
  frissit();
})();
