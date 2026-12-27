/* Érintő – beállítások: betűméret, diszkrét mód, adatok exportja, visszatöltése és törlése */
(function () {
  'use strict';
  var E = window.Erinto;
  if (!E || !document.getElementById('beallitasok')) return;

  /* Betűméret */
  var betuGombok = document.querySelectorAll('[data-betu-ertek]');
  function betuKiir() {
    var b = (E.Tar.olvas().beallitasok || {}).betu || '';
    betuGombok.forEach(function (g) { g.setAttribute('aria-pressed', g.getAttribute('data-betu-ertek') === b ? 'true' : 'false'); });
  }
  betuGombok.forEach(function (g) {
    g.addEventListener('click', function () {
      E.Tar.modosit(function (a) { a.beallitasok = a.beallitasok || {}; a.beallitasok.betu = g.getAttribute('data-betu-ertek'); });
      E.beallit(); betuKiir();
    });
  });
  betuKiir();

  /* Diszkrét mód */
  var diszkret = document.getElementById('diszkret');
  diszkret.checked = !!(E.Tar.olvas().beallitasok || {}).diszkret;
  diszkret.addEventListener('change', function () {
    E.Tar.modosit(function (a) { a.beallitasok = a.beallitasok || {}; a.beallitasok.diszkret = diszkret.checked; });
    E.uzen(diszkret.checked ? 'Diszkrét mód bekapcsolva' : 'Diszkrét mód kikapcsolva');
    if (!diszkret.checked) location.reload(); else E.beallit();
  });

  /* Összesítő */
  function osszesito() {
    var a = E.Tar.olvas(), L = a.leckek || {}, idk = Object.keys(L);
    var kesz = idk.filter(function (i) { return L[i].kesz; }).length;
    var jegyzet = idk.filter(function (i) { return L[i].jegyzet; }).length;
    document.getElementById('adat-osszesito').textContent =
      idk.length + ' megnyitott lecke, ebből ' + kesz + ' kész, ' + jegyzet + ' jegyzet, ' +
      Object.keys(a.konyvjelzok || {}).length + ' könyvjelző, ' + Object.keys((a.praktikak || {}).k || {}).length +
      ' kedvenc praktika. Az eszközökbe és programokba írt adatok is ide tartoznak.';
  }
  osszesito();

  const tema = document.querySelector('#tema');
  tema.value = (E.Tar.olvas().beallitasok || {}).tema || 'auto';
  tema.onchange = () => {
    E.Tar.modosit(a => { a.beallitasok ||= {}; a.beallitasok.tema = tema.value; });
    E.beallit();
  };
  const jelszo = document.querySelector('#jelszo');
  const status = document.querySelector('#muvelet');
  document.querySelector('#export').onclick = async function () {
    const pw = jelszo.value;
    if (pw && pw.length < 12) { status.textContent = 'Legalább 12 karakteres jelszót adj meg.'; return; }
    if (!pw && !confirm('Jelszó nélkül a fájl minden adata olvasható lesz. Folytatod?')) return;
    this.disabled = true;
    try {
      const data = E.Tar.olvas();
      const blob = new Blob([JSON.stringify(pw ? await Mentes.zar(data,pw) : data)], {type:'application/json'});
      const url = URL.createObjectURL(blob);
      const a = E.el('a', {href:url,download:'erinto-' + E.ma() + '.json'});
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
      status.textContent = pw ? 'Titkosított fájl elkészült.' : 'Titkosítatlan fájl elkészült.';
    } catch { status.textContent = 'A mentés sikertelen. Ellenőrizd a böngésző támogatását.'; }
    finally { jelszo.value = ''; this.disabled = false; }
  };
  function azonos(x,y) {
    if (x === y) return true;
    if (!x || !y || typeof x !== 'object' || typeof y !== 'object' || Array.isArray(x)!==Array.isArray(y)) return false;
    return Object.keys(x).length === Object.keys(y).length &&
      Object.keys(x).every(k => Object.prototype.hasOwnProperty.call(y,k) && azonos(x[k],y[k]));
  }
  document.querySelector('#import').onchange = async function () {
    const f = this.files[0];
    if (!f) return;
    try {
      if (f.size > 16000000) throw Error();
      const file = JSON.parse(await f.text());
      const data = file.erinto === 2 ? await Mentes.nyit(file,jelszo.value) : file;
      const clean = E.tisztit(data);
      if (!Object.keys(clean).length || !azonos(clean,data)) throw Error();
      if (!confirm('A visszatöltés felülírja a jelenlegi adatokat. Folytatod?')) return;
      if (!E.Tar.ir(clean)) { status.textContent = 'Nem sikerült menteni. Ellenőrizd a tárhelyet.'; return; }
      location.reload();
    } catch { status.textContent = 'Hibás fájl vagy jelszó. A jelenlegi adatok megmaradtak.'; }
    finally { this.value = ''; jelszo.value = ''; }
  };
  document.querySelector('#torles').onclick = () => {
    if (!confirm('Minden helyi haladás, jegyzet és eszközadat törlődik. A letöltött fájlok megmaradnak. Törlöd?')) return;
    if (E.Tar.torol()) location.reload();
    else status.textContent = 'Nem sikerült törölni az adatokat.';
  };
  document.querySelector('#gyorsitotar').onclick = async function () {
    const info = document.querySelector('#offline-allapot');
    this.disabled = true;
    info.textContent = 'A teljes offline csomag ellenőrzése…';
    let timer;
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      if (!reg || !reg.active) throw Error();
      await reg.update();
      if (reg.installing || reg.waiting) {
        info.textContent = 'Új verzió érkezett. Zárd be az Érintő összes lapját, majd nyisd meg újra.';
        return;
      }
      const ok = await new Promise((resolve,reject) => {
        const channel = new MessageChannel();
        timer = setTimeout(reject, 90000);
        channel.port1.onmessage = e => resolve(e.data);
        reg.active.postMessage('frissit',[channel.port2]);
      });
      if (!ok) throw Error();
      info.textContent = 'A teljes offline csomag frissült.';
    } catch { info.textContent = 'Nem sikerült igazolni a frissítést. Próbáld újra internetkapcsolattal.'; }
    finally { clearTimeout(timer); this.disabled = false; }
  };
})();
