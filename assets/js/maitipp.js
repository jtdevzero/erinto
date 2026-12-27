/* Érintő – a kezdőlap „Mai praktika” kártyája: naponta más praktika, a „Másik” gomb újat ad */
(function () {
  'use strict';
  var E = window.Erinto, doboz = document.getElementById('maitipp'), T = window.ERINTO_TIPPEK || [];
  if (!E || !doboz || !T.length) return;
  var cim = doboz.querySelector('h2'), szoveg = doboz.querySelector('p'), link = doboz.querySelector('[data-tipp-link]');
  /* A nap sorszámából számolt hely: egy napon belül ugyanaz, másnap másik */
  var nap = Math.floor(E.datum(E.ma()).getTime() / 86400000);
  var i = ((nap * 7919) % T.length + T.length) % T.length;

  function mutat() {
    cim.textContent = T[i].c;
    szoveg.textContent = T[i].s;
    if (link) link.setAttribute('href', E.root + 'praktikak.html#t-' + T[i].i);
  }

  var masik = document.getElementById('masik-tipp');
  if (masik) {
    masik.addEventListener('click', function () {
      if (T.length > 1) {
        var j;
        do { j = Math.floor(Math.random() * T.length); } while (j === i);
        i = j;
      }
      mutat();
    });
  }
  mutat();
})();
