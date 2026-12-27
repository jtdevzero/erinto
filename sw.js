/* Érintő – offline működés. A generátor (forras/build.py) tölti ki a verziót és a fájllistát.
   Csak a saját, „erinto-” kezdetű gyorsítótárunkhoz nyúlunk, mert ugyanazon a címen más oldalak is futhatnak. */
const VERZIO = '69aaf2ff39';
const TAR = 'erinto-' + VERZIO;
const FAJLOK = ["./", "ajanlo.html", "beallitasok.html", "eszkozok/erzeki-fokusz.html", "eszkozok/fogamzasgatlas.html", "eszkozok/gaz-fek.html", "eszkozok/igen-talan-nem.html", "eszkozok/index.html", "eszkozok/kartyak.html", "eszkozok/medencefenek.html", "eszkozok/naplo.html", "eszkozok/szuresi-kalkulator.html", "eszkozok/vagyterkep.html", "eszkozok/vizit.html", "fogalomtar.html", "forrasok.html", "index.html", "ismetles.html", "kereses.html", "leckek/L01.html", "leckek/L02.html", "leckek/L03.html", "leckek/L04.html", "leckek/L05.html", "leckek/L06.html", "leckek/L07.html", "leckek/L08.html", "leckek/L09.html", "leckek/L10.html", "leckek/L11.html", "leckek/L12.html", "leckek/L13.html", "leckek/L14.html", "leckek/L15.html", "leckek/L16.html", "leckek/L17.html", "leckek/L18.html", "leckek/L19.html", "leckek/L20.html", "leckek/L21.html", "leckek/L22.html", "leckek/L23.html", "leckek/L24.html", "leckek/L25.html", "leckek/L26.html", "leckek/L27.html", "leckek/L28.html", "leckek/L29.html", "leckek/L30.html", "leckek/L31.html", "leckek/L32.html", "leckek/L33.html", "leckek/L34.html", "leckek/L35.html", "leckek/L36.html", "leckek/L37.html", "leckek/L38.html", "leckek/L39.html", "leckek/L40.html", "leckek/L41.html", "leckek/L42.html", "leckek/L43.html", "leckek/L44.html", "leckek/L45.html", "leckek/L46.html", "leckek/L47.html", "leckek/L48.html", "manifest.webmanifest", "menu.html", "pillerek/egeszseg.html", "pillerek/eletszakaszok.html", "pillerek/kommunikacio.html", "pillerek/melyebb.html", "pillerek/sokfeleseg.html", "pillerek/technika.html", "pillerek/test.html", "pillerek/vagy.html", "praktikak.html", "programok/index.html", "programok/intim.html", "programok/kommunikacio.html", "programok/medencefenek.html", "programok/szorongas.html", "segitseg.html", "tudastar.html", "assets/adat/ismetles.js", "assets/adat/kereso.js", "assets/adat/tippek.js", "assets/css/stilus.css", "assets/fonts/inter-latin-ext-wght-normal.woff2", "assets/fonts/inter-latin-wght-normal.woff2", "assets/fonts/lora-latin-ext-wght-normal.woff2", "assets/fonts/lora-latin-wght-normal.woff2", "assets/ikon/ikon-180.png", "assets/ikon/ikon-192.png", "assets/ikon/ikon-512.png", "assets/ikon/ikon-maszk-512.png", "assets/ikon/ikon.svg", "assets/js/alap.js", "assets/js/beallitasok.js", "assets/js/eszkozok/erzeki-fokusz.js", "assets/js/eszkozok/fogamzasgatlas.js", "assets/js/eszkozok/gaz-fek.js", "assets/js/eszkozok/igen-talan-nem.js", "assets/js/eszkozok/kartyak.js", "assets/js/eszkozok/medencefenek.js", "assets/js/eszkozok/naplo.js", "assets/js/eszkozok/szuresi-kalkulator.js", "assets/js/eszkozok/vagyterkep.js", "assets/js/eszkozok/vizit.js", "assets/js/ismetles.js", "assets/js/kereses.js", "assets/js/lecke.js", "assets/js/lista.js", "assets/js/maitipp.js", "assets/js/praktikak.js", "assets/js/program.js"];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(TAR).then((c) => Promise.all(FAJLOK.map((u) =>
      fetch(new Request(u, { cache: 'reload' })).then((v) => { if (v.ok) return c.put(u, v); }).catch(() => {})
    ))).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((nevek) => Promise.all(nevek.filter((n) => n.startsWith('erinto-') && n !== TAR).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const k = e.request;
  if (k.method !== 'GET' || new URL(k.url).origin !== self.location.origin) return;
  e.respondWith(
    caches.open(TAR).then((c) => c.match(k, { ignoreSearch: true }).then((tarolt) => {
      const halo = fetch(k).then((v) => { if (v && v.ok) c.put(k, v.clone()); return v; });
      if (tarolt) { halo.catch(() => {}); return tarolt; }
      return halo.catch(() => new Response(
        '<!doctype html><html lang="hu"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Nincs kapcsolat</title><p style="font-family:sans-serif;padding:2rem">Nincs internetkapcsolat, és ez az oldal még nincs elmentve.</p></html>',
        { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      ));
    }))
  );
});
