/* Érintő – leckeoldal: megnyitás rögzítése, olvasósáv, gyakorlat, kvíz, könyvjelző, jegyzet, kész jelölés */
(function () {
  'use strict';
  var E = window.Erinto, body = document.body, id = body.getAttribute('data-lecke-id');
  if (!E || !id) return;
  var cim = body.getAttribute('data-lecke-cim');

  function L(a) { a.leckek = a.leckek || {}; a.leckek[id] = a.leckek[id] || {}; return a.leckek[id]; }
  function sajat() { return L(E.Tar.olvas()); }
  function holnap() { var d = new Date(); d.setDate(d.getDate() + 1); return E.ma(d); }

  /* A megnyitást csak a 18+ kapu elfogadása után rögzítjük */
  function rogzitMegnyitas() {
    E.Tar.modosit(function (a) {
      var l = L(a);
      if (!l.megnyitva) l.megnyitva = E.ma();
      l.utoljara = E.ma();
      a.utolso = { id: id, cim: cim, url: 'leckek/' + id + '.html' };
    });
  }
  if (E.Tar.olvas().kor) rogzitMegnyitas(); else document.addEventListener('erinto:kapu', rogzitMegnyitas);

  /* Olvasósáv */
  var sav = document.querySelector('.olvasosav span'), fut = false;
  function savFrissit() {
    fut = false;
    var h = document.documentElement.scrollHeight - window.innerHeight;
    sav.style.width = (h > 0 ? Math.min(100, 100 * window.scrollY / h) : 0) + '%';
  }
  if (sav) {
    window.addEventListener('scroll', function () { if (!fut) { fut = true; requestAnimationFrame(savFrissit); } }, { passive: true });
    savFrissit();
  }

  /* Kész jelölés */
  var keszGomb = document.getElementById('kesz-gomb');
  function keszKiir() {
    var k = !!sajat().kesz;
    keszGomb.setAttribute('aria-pressed', k ? 'true' : 'false');
    keszGomb.querySelector('span').textContent = k ? 'Kész, megjelölve' : 'Késznek jelölöm';
  }
  function keszre(ertek, csendben) {
    E.Tar.modosit(function (a) { var l = L(a); l.kesz = ertek; if (ertek) l.keszDatum = E.ma(); });
    keszKiir();
    if (!csendben) E.uzen(ertek ? 'A lecke kész' : 'Visszavonva');
  }
  if (keszGomb) {
    keszGomb.addEventListener('click', function () { keszre(!sajat().kesz); });
    keszKiir();
  }

  /* Gyakorlat lépései */
  var mentettLepesek = sajat().lepesek || [];
  document.querySelectorAll('.gyakorlat input[type="checkbox"]').forEach(function (p, i) {
    p.checked = !!mentettLepesek[i];
    p.addEventListener('change', function () {
      E.Tar.modosit(function (a) { var l = L(a); l.lepesek = l.lepesek || []; l.lepesek[i] = p.checked; });
    });
  });

  /* Kvíz */
  var kerdesek = document.querySelectorAll('.kviz-kerdes');
  var eredmeny = document.querySelector('.kviz-eredmeny'), ujra = document.getElementById('kviz-ujra');
  function mutat(k, valasztott) {
    var helyes = +k.getAttribute('data-helyes');
    k.querySelectorAll('.kviz-v').forEach(function (g) {
      var i = +g.getAttribute('data-i');
      g.disabled = true;
      g.classList.toggle('helyes', i === helyes);
      g.classList.toggle('rossz', i === valasztott && i !== helyes);
    });
    k.querySelector('.kviz-magy').hidden = false;
  }
  function alaphelyzet(k) {
    k.querySelectorAll('.kviz-v').forEach(function (g) { g.disabled = false; g.classList.remove('helyes', 'rossz'); });
    k.querySelector('.kviz-magy').hidden = true;
  }
  function osszegez() {
    var kv = sajat().kviz || {}, n = 0, jo = 0;
    kerdesek.forEach(function (k) {
      var v = kv[k.getAttribute('data-id')];
      if (v != null) { n++; if (v === +k.getAttribute('data-helyes')) jo++; }
    });
    var teljes = kerdesek.length > 0 && n === kerdesek.length;
    eredmeny.hidden = !teljes; ujra.hidden = !teljes;
    if (teljes) eredmeny.textContent = n + ' kérdésből ' + jo + ' helyes.';
    return teljes;
  }
  kerdesek.forEach(function (k) {
    var kid = k.getAttribute('data-id'), kv = sajat().kviz || {};
    if (kv[kid] != null) mutat(k, kv[kid]);
    k.querySelectorAll('.kviz-v').forEach(function (g) {
      g.addEventListener('click', function () {
        var i = +g.getAttribute('data-i'), jo = i === +k.getAttribute('data-helyes');
        E.Tar.modosit(function (a) {
          var l = L(a); l.kviz = l.kviz || {}; l.kviz[kid] = i;
          a.ismetles = a.ismetles || {};
          a.ismetles[kid] = jo ? { d: 1, e: holnap() } : { d: 0, e: E.ma() };
        });
        mutat(k, i);
        if (osszegez() && !sajat().kesz) keszre(true, true);
      });
    });
  });
  if (ujra) {
    ujra.addEventListener('click', function () {
      E.Tar.modosit(function (a) { L(a).kviz = {}; });
      kerdesek.forEach(alaphelyzet);
      osszegez();
      document.getElementById('kviz').scrollIntoView();
    });
    osszegez();
  }

  /* Könyvjelző */
  var kj = document.getElementById('konyvjelzo');
  function kjKiir() {
    var be = !!(E.Tar.olvas().konyvjelzok || {})[id];
    kj.setAttribute('aria-pressed', be ? 'true' : 'false');
    kj.querySelector('span').textContent = be ? 'Könyvjelzőzve' : 'Könyvjelző';
  }
  if (kj) {
    kj.addEventListener('click', function () {
      E.Tar.modosit(function (a) {
        a.konyvjelzok = a.konyvjelzok || {};
        if (a.konyvjelzok[id]) delete a.konyvjelzok[id]; else a.konyvjelzok[id] = cim;
      });
      kjKiir();
    });
    kjKiir();
  }

  /* Saját jegyzet */
  var j = document.getElementById('jegyzet');
  if (j) {
    j.value = sajat().jegyzet || '';
    if (j.value) j.closest('details').open = true;
    var szamlalo = E.el('small', { class: 'apro' });
    var allapot = E.el('span', { role: 'status' });
    j.after(szamlalo, allapot);
    function meret() { szamlalo.textContent = j.value.length + ' / 20 000 karakter · '; }
    meret();
    j.addEventListener('input', function () { meret(); allapot.textContent = 'Mentés…'; });
    j.addEventListener('input', E.kesleltet(function () {
      var ok = E.Tar.modosit(function (a) { L(a).jegyzet = j.value; });
      allapot.textContent = ok ? 'Mentve' : 'Sikertelen mentés';
    }, 400));
  }
})();

// A natív párbeszédablak kezeli az Esc billentyűt és a fókusz visszaadását.
document.querySelectorAll('.metszet').forEach(figure => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'gomb masodlagos';
  button.textContent = 'Nagyítás';
  const modal = document.createElement('dialog');
  modal.className = 'nagyito kep';
  modal.setAttribute('aria-label',figure.querySelector('svg').getAttribute('aria-label'));
  const close = document.createElement('button');
  close.className = 'gomb';
  close.textContent = 'Bezárás';
  close.onclick = () => modal.close();
  modal.append(close,figure.cloneNode(true));
  document.body.append(modal);
  figure.after(button);
  button.onclick = () => modal.showModal();
});
