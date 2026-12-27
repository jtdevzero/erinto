/* Érintő – alapfunkciók: tárolás, beállítások, 18+ kapu, elrejtés, haladás, offline működés.
   Minden adat egyetlen localStorage-kulcs alatt, csak ezen az eszközön tárolódik. */
(function () {
  'use strict';
  var KULCS = 'erinto.v1';
  var gy = document.documentElement;
  var root = document.body.getAttribute('data-root') || '';
  var tartalek = {};

  /* Minden beolvasott adat (tárolóból vagy visszatöltött fájlból) ezen a szűrőn megy át:
     ami nem a várt kulcs, típus vagy formátum, az kimarad. */
  var tisztit = (function () {
    var LECKE = /^L\d{1,3}$/, NAP = /^\d{4}-\d\d-\d\d$/;
    function obj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
    function szoveg(x) { return typeof x === 'string' ? x.slice(0, 20000) : undefined; }
    function nap(x) { return typeof x === 'string' && NAP.test(x) && Number.isFinite(Date.parse(x)) &&
      new Date(x).toISOString().slice(0, 10) === x ? x : undefined; }
    function logikai(x) { return typeof x === 'boolean' ? x : undefined; }
    function jelzo(x) { return x === true || x === 1 ? 1 : x === false || x === 0 ? 0 : undefined; }
    function egesz(min, max) { return function (x) { return typeof x === 'number' && x >= min && x <= max && Math.floor(x) === x ? x : undefined; }; }
    function szam(min, max) { return function (x) { return typeof x === 'number' && x >= min && x <= max ? x : undefined; }; }
    function terkep(ertek, minta) {
      return function (x) {
        if (!obj(x)) return undefined;
        var ki = {};
        Object.keys(x).forEach(function (k) {
          if ((minta === NAP && !nap(k)) || k === '__proto__' || k.length > 60 || (minta && !minta.test(k))) return;
          var v = ertek(x[k]);
          if (v !== undefined) ki[k] = v;
        });
        return ki;
      };
    }
    function lista(ertek, ures) {
      return function (x) {
        if (!Array.isArray(x)) return undefined;
        return x.slice(0, 500).map(ertek).filter(function (v) { return ures || v !== undefined; });
      };
    }
    function alak(sema, kell) {
      return function (x) {
        if (!obj(x)) return undefined;
        var ki = {};
        Object.keys(sema).forEach(function (k) {
          if (!Object.prototype.hasOwnProperty.call(x, k)) return;
          var v = sema[k](x[k]);
          if (v !== undefined) ki[k] = v;
        });
        return (kell || []).every(function (k) { return ki[k] !== undefined; }) ? ki : undefined;
      };
    }
    var tengelyek = terkep(szam(0, 10));
    function szovegVagyLista(x) { return Array.isArray(x) ? lista(szoveg)(x) : szoveg(x); }
    var szintek = lista(egesz(1, 3));
    var gyoker = alak({
      kor: jelzo,
      leckek: terkep(alak({ megnyitva: nap, utoljara: nap, kesz: logikai, keszDatum: nap, lepesek: lista(function (v) { return v === null ? false : logikai(v); }), kviz: terkep(egesz(0, 20)), jegyzet: szoveg }), LECKE),
      konyvjelzok: terkep(szoveg, LECKE),
      utolso: alak({
        id: szoveg, cim: szoveg,
        url: function (x) { return typeof x === 'string' && /^leckek\/L\d{1,3}\.html$/.test(x) ? x : undefined; }
      }, ['url', 'cim']),
      beallitasok: alak({ tema: function(x) { return ['auto','vilagos','sotet'].includes(x) ? x : undefined; }, betu: function (x) { return x === 'kicsi' || x === 'nagy' || x === '' ? x : undefined; }, diszkret: logikai }),
      praktikak: alak({ k: terkep(jelzo), p: terkep(jelzo) }),
      profil: alak({ a: egesz(1,5), b: egesz(1,5), c: egesz(1,5), d: egesz(1,5), e: egesz(1,5) }, ["a","b","c","d","e"]),
      ismetles: terkep(alak({ d: egesz(0, 5), e: nap }, ['d', 'e'])),
      ismCsak: logikai,
      programok: terkep(alak({ f: terkep(jelzo), kezdes: nap }, ['f'])),
      eszkozok: alak({
        naplo: alak({ b: terkep(alak({ v: szam(0, 10), s: szam(0, 10), a: szam(0, 14), m: jelzo, j: szoveg }, ['v', 's', 'a']), NAP) }),
        ef: alak({ alk: terkep(egesz(0, 10000)), jegyzet: terkep(szoveg) }),
        gf: alak({ g: lista(egesz(0, 3), true), f: lista(egesz(0, 3), true), sajatG: szoveg, sajatF: szoveg }),
        itn: alak({ A: terkep(egesz(1, 3)), B: terkep(egesz(1, 3)), partner: szoveg }),
        kartyak: alak({ volt: terkep(jelzo), kedvenc: terkep(jelzo), szintek: function (x) { var t = szintek(x); return t && t.length ? t : undefined; } }),
        mf: alak({ napok: terkep(egesz(0, 1000), NAP), szint: egesz(0, 2), kezdes: nap }),
        vt: alak({ most: tengelyek, vagy: tengelyek, partner: tengelyek, mentesek: lista(alak({ d: nap, most: tengelyek, vagy: tengelyek }, ['d', 'most', 'vagy'])) }),
        vizit: terkep(szovegVagyLista),
        szk: alak({ ido: szoveg })
      })
    });
    return function (a) { return gyoker(a) || {}; };
  })();

  // Törlés után egy régi lap függő mentése se írhassa vissza a jegyzeteket.
  var elavult = false, voltAdat = false;
  function ervenytelenit() {
    elavult = true;
    tartalek = {};
    if (fuggok) fuggok.forEach(function (f) { f.megse(); });
  }
  window.addEventListener('storage', function (e) {
    if (e.key === null || (e.key === KULCS && e.newValue === null)) {
      ervenytelenit();
      location.reload();
    }
  });
  window.addEventListener('pageshow', function (e) { if (e.persisted) location.reload(); });
  var Tar = {
    olvas: function () {
      if (elavult) return {};
      try {
        var raw = localStorage.getItem(KULCS);
        if (raw === null && voltAdat) { ervenytelenit(); return {}; }
        voltAdat = raw !== null;
        tartalek = raw === null ? {} : tisztit(JSON.parse(raw));
      } catch (e) { /* nincs tartós tár */ }
      return tartalek;
    },
    ir: function (a) {
      if (elavult) return false;
      try {
        if (voltAdat && localStorage.getItem(KULCS) === null) { ervenytelenit(); return false; }
        localStorage.setItem(KULCS, JSON.stringify(a));
        voltAdat = true;
        tartalek = a;
        return true;
      } catch (e) { return false; }
    },
    modosit: function (fn) {
      var a = this.olvas();
      if (elavult) return null;
      fn(a);
      if (this.ir(a)) return a;
      uzen('Nem sikerült menteni. Ellenőrizd a böngésző tárhelyét.');
      return null;
    },
    torol: function () {
      try {
        localStorage.removeItem('erinto.media.v1');
        localStorage.removeItem('erinto.privat.v1');
        localStorage.removeItem(KULCS);
        if (localStorage.getItem(KULCS) !== null) return false;
        ervenytelenit();
        return true;
      } catch (e) { return false; }
    },
    kulcs: KULCS
  };

  function el(tag, attrs, gyerekek) {
    var e = document.createElement(tag), k;
    if (attrs) {
      for (k in attrs) {
        if (!Object.prototype.hasOwnProperty.call(attrs, k)) continue;
        var v = attrs[k];
        if (k === 'class') e.className = v;
        else if (k === 'text') e.textContent = v;
        else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
        else if (v === true) e.setAttribute(k, '');
        else if (v !== false && v != null) e.setAttribute(k, v);
      }
    }
    (gyerekek || []).forEach(function (g) {
      if (g == null || g === false) return;
      e.appendChild(typeof g === 'string' || typeof g === 'number' ? document.createTextNode(String(g)) : g);
    });
    return e;
  }

  function ketjegy(n) { return (n < 10 ? '0' : '') + n; }
  function ma(d) { d = d || new Date(); return d.getFullYear() + '-' + ketjegy(d.getMonth() + 1) + '-' + ketjegy(d.getDate()); }
  function datum(s) { var p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  var HONAP = ['január', 'február', 'március', 'április', 'május', 'június', 'július', 'augusztus', 'szeptember', 'október', 'november', 'december'];
  function szepDatum(d, idovel) {
    var s = d.getFullYear() + '. ' + HONAP[d.getMonth()] + ' ' + d.getDate() + '.';
    return idovel ? s + ' ' + ketjegy(d.getHours()) + ':' + ketjegy(d.getMinutes()) : s;
  }
  function napKulonbseg(a, b) { return Math.round((datum(ma(b)) - datum(ma(a))) / 86400000); }
  function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }

  /* Késleltetett mentés: gépelés közben ritkán ír, de mező elhagyásakor és a lap elhagyásakor azonnal */
  var fuggok = [];
  function kesleltet(fn, ms) {
    var ido = null;
    function fut() { if (ido === null) return; clearTimeout(ido); ido = null; fn(); }
    fut.megse = function () { clearTimeout(ido); ido = null; };
    fuggok.push(fut);
    return function () { clearTimeout(ido); ido = setTimeout(fut, ms); };
  }
  function azonnal() { fuggok.forEach(function (f) { f(); }); }
  window.addEventListener('pagehide', azonnal);
  document.addEventListener('focusout', azonnal);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') azonnal(); });

  /* A takaró elemen kívül minden legyen elérhetetlen billentyűzetről és képernyőolvasóval is */
  function zar(kivetel, be) {
    [].forEach.call(document.body.children, function (c) {
      if (c === kivetel || c.tagName === 'SCRIPT') return;
      if (be) c.setAttribute('inert', ''); else c.removeAttribute('inert');
    });
  }

  var ertesitoIdo;
  function uzen(szoveg) {
    var regi = document.querySelector('.ertesito');
    if (regi) regi.remove();
    var e = el('div', { class: 'ertesito', role: 'status', text: szoveg });
    document.body.appendChild(e);
    clearTimeout(ertesitoIdo);
    ertesitoIdo = setTimeout(function () { e.remove(); }, 2600);
  }

  function masol(szoveg) {
    function tartalekMasolas() {
      var t = el('textarea', { style: 'position:fixed;opacity:0', readonly: true });
      t.value = szoveg; document.body.appendChild(t); t.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      t.remove();
      uzen(ok ? 'Kimásolva' : 'Nem sikerült másolni, jelöld ki kézzel');
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(szoveg).then(function () { uzen('Kimásolva'); }, tartalekMasolas);
    } else tartalekMasolas();
  }

  /* Páros eszközök kódja: előtag + base64url(JSON). A kód olvasható adat, nem titkosítás. */
  function kodol(elotag, adat) {
    var s = btoa(unescape(encodeURIComponent(JSON.stringify(adat))));
    return elotag + '.' + s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function dekodol(elotag, kod) {
    try {
      kod = String(kod).trim();
      if (kod.indexOf(elotag + '.') !== 0) return null;
      var s = kod.slice(elotag.length + 1).replace(/-/g, '+').replace(/_/g, '/');
      while (s.length % 4) s += '=';
      return JSON.parse(decodeURIComponent(escape(atob(s))));
    } catch (e) { return null; }
  }

  /* Beállítások alkalmazása (a fejben lévő rövid szkript már megtette, itt a változásokat követjük) */
  function beallit() {
    var b = Tar.olvas().beallitasok || {};
    gy.setAttribute('data-tema', b.tema || 'auto');
    if (b.betu) gy.setAttribute('data-betu', b.betu); else gy.removeAttribute('data-betu');
    if (b.diszkret) { gy.setAttribute('data-diszkret', '1'); document.title = document.body.getAttribute('data-nev') || document.title; }
    else gy.removeAttribute('data-diszkret');
  }

  /* 18+ kapu */
  var kapu = document.getElementById('kapu');
  if (kapu) {
    if (Tar.olvas().kor) gy.removeAttribute('data-kapu');
    var igen = kapu.querySelector('[data-kapu-igen]'), nem = kapu.querySelector('[data-kapu-nem]');
    igen.addEventListener('click', function () {
      Tar.modosit(function (a) { a.kor = 1; });
      gy.removeAttribute('data-kapu');
      zar(kapu, false);
      var ev = document.createEvent('Event'); ev.initEvent('erinto:kapu', false, false); document.dispatchEvent(ev);
    });
    nem.addEventListener('click', function () {
      kapu.querySelector('.kapu-kerdes').hidden = true;
      kapu.querySelector('.kapu-nem').hidden = false;
    });
    if (gy.getAttribute('data-kapu') === '1') { zar(kapu, true); igen.focus(); }
  }

  /* Gyors elrejtés: semleges képernyő, semleges fülcím */
  var takaro = document.getElementById('takaro'), elrejtGomb = document.getElementById('elrejt'), regiCim = document.title;
  function elrejt(be) {
    if (!takaro) return;
    takaro.hidden = !be;
    zar(takaro, be);
    if (be) { regiCim = document.title; document.title = 'Jegyzetek'; takaro.querySelector('button').focus(); }
    else { document.title = regiCim; if (elrejtGomb) elrejtGomb.focus(); }
  }
  if (elrejtGomb && takaro) {
    elrejtGomb.addEventListener('click', function () { elrejt(true); });
    takaro.querySelector('button').addEventListener('click', function () { elrejt(false); });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && !takaro.hidden) elrejt(false); });
  }

  /* Haladás: leckesorok állapota, pillérkártyák sávja, „Folytatom”, könyvjelzők */
  function haladas() {
    var a = Tar.olvas(), L = a.leckek || {};
    document.querySelectorAll('[data-lecke]').forEach(function (s) {
      var l = L[s.getAttribute('data-lecke')];
      var all = l && l.kesz ? 'kesz' : (l && l.megnyitva ? 'megkezdett' : 'uj');
      s.setAttribute('data-allapot', all);
      var sr = s.querySelector('.allapot-szoveg');
      if (sr) sr.textContent = all === 'kesz' ? 'Kész' : (all === 'megkezdett' ? 'Megkezdett' : 'Új');
    });
    document.querySelectorAll('[data-leckek]').forEach(function (k) {
      var ids = k.getAttribute('data-leckek').split(',');
      var kesz = ids.filter(function (id) { return L[id] && L[id].kesz; }).length;
      var sav = k.querySelector('.sav > span'), sz = k.querySelector('.sav-szoveg');
      if (sav) sav.style.width = (100 * kesz / ids.length) + '%';
      if (sz) sz.textContent = ids.length + ' leckéből ' + kesz + ' kész';
    });
    var f = document.getElementById('folytatom');
    if (f && a.utolso && a.utolso.url) {
      f.hidden = false;
      f.querySelector('a').setAttribute('href', root + a.utolso.url);
      f.querySelector('.folytatom-cim').textContent = a.utolso.cim;
    }
    var kj = document.getElementById('konyvjelzok');
    if (kj) {
      var lista = kj.querySelector('ul'), jelzok = a.konyvjelzok || {}, idk = Object.keys(jelzok).sort();
      lista.textContent = '';
      idk.forEach(function (id) {
        lista.appendChild(el('li', null, [el('a', { href: root + 'leckek/' + id + '.html', text: jelzok[id] })]));
      });
      kj.hidden = idk.length === 0;
    }
  }

  window.Erinto = {
    Tar: Tar, el: el, ma: ma, datum: datum, szepDatum: szepDatum, napKulonbseg: napKulonbseg, norm: norm,
    uzen: uzen, masol: masol, tisztit: tisztit, kesleltet: kesleltet, azonnal: azonnal, kodol: kodol, dekodol: dekodol, root: root, haladas: haladas, beallit: beallit
  };

  beallit();
  haladas();

  /* Offline működés: csak https-en vagy helyi gépen */
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register(root + 'sw.js').catch(function () { /* offline mód nélkül is működik */ });
    });
  }
})();
