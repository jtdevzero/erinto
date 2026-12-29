/* Érintő – offline működés. A generátor (forras/build.py) tölti ki a verziót és a fájllistát.
   Csak a saját, „erinto-” kezdetű gyorsítótárunkhoz nyúlunk, mert ugyanazon a címen más oldalak is futhatnak. */
const VERZIO = '26a6ee4a2b';
const TAR = 'erinto-' + VERZIO;
const FAJLOK = ["./", "ajanlo.html", "beallitasok.html", "eszkozok/erzeki-fokusz.html", "eszkozok/fogamzasgatlas.html", "eszkozok/gaz-fek.html", "eszkozok/igen-talan-nem.html", "eszkozok/index.html", "eszkozok/kartyak.html", "eszkozok/labor.html", "eszkozok/medencefenek.html", "eszkozok/naplo.html", "eszkozok/szuresi-kalkulator.html", "eszkozok/vagyterkep.html", "eszkozok/vizit.html", "fogalomtar.html", "forrasok.html", "index.html", "ismetles.html", "kereses.html", "leckek/L01.html", "leckek/L02.html", "leckek/L03.html", "leckek/L04.html", "leckek/L05.html", "leckek/L06.html", "leckek/L07.html", "leckek/L08.html", "leckek/L09.html", "leckek/L10.html", "leckek/L100.html", "leckek/L101.html", "leckek/L102.html", "leckek/L103.html", "leckek/L104.html", "leckek/L11.html", "leckek/L12.html", "leckek/L13.html", "leckek/L14.html", "leckek/L15.html", "leckek/L16.html", "leckek/L17.html", "leckek/L18.html", "leckek/L19.html", "leckek/L20.html", "leckek/L21.html", "leckek/L22.html", "leckek/L23.html", "leckek/L24.html", "leckek/L25.html", "leckek/L26.html", "leckek/L27.html", "leckek/L28.html", "leckek/L29.html", "leckek/L30.html", "leckek/L31.html", "leckek/L32.html", "leckek/L33.html", "leckek/L34.html", "leckek/L35.html", "leckek/L36.html", "leckek/L37.html", "leckek/L38.html", "leckek/L39.html", "leckek/L40.html", "leckek/L41.html", "leckek/L42.html", "leckek/L43.html", "leckek/L44.html", "leckek/L45.html", "leckek/L46.html", "leckek/L47.html", "leckek/L48.html", "leckek/L49.html", "leckek/L50.html", "leckek/L51.html", "leckek/L52.html", "leckek/L53.html", "leckek/L54.html", "leckek/L55.html", "leckek/L56.html", "leckek/L57.html", "leckek/L58.html", "leckek/L59.html", "leckek/L60.html", "leckek/L61.html", "leckek/L62.html", "leckek/L63.html", "leckek/L64.html", "leckek/L65.html", "leckek/L66.html", "leckek/L67.html", "leckek/L68.html", "leckek/L69.html", "leckek/L70.html", "leckek/L71.html", "leckek/L72.html", "leckek/L73.html", "leckek/L74.html", "leckek/L75.html", "leckek/L76.html", "leckek/L77.html", "leckek/L78.html", "leckek/L79.html", "leckek/L80.html", "leckek/L81.html", "leckek/L82.html", "leckek/L83.html", "leckek/L84.html", "leckek/L85.html", "leckek/L86.html", "leckek/L87.html", "leckek/L88.html", "leckek/L89.html", "leckek/L90.html", "leckek/L91.html", "leckek/L92.html", "leckek/L93.html", "leckek/L94.html", "leckek/L95.html", "leckek/L96.html", "leckek/L97.html", "leckek/L98.html", "leckek/L99.html", "manifest.webmanifest", "menu.html", "pillerek/egeszseg.html", "pillerek/eletszakaszok.html", "pillerek/kommunikacio.html", "pillerek/melyebb.html", "pillerek/sokfeleseg.html", "pillerek/technika.html", "pillerek/test.html", "pillerek/vagy.html", "praktikak.html", "programok/figyelem.html", "programok/index.html", "programok/intim.html", "programok/kommunikacio.html", "programok/medencefenek.html", "programok/szorongas.html", "programok/ter.html", "segitseg.html", "tudastar.html", "utak.html", "assets/adat/ismetles.js", "assets/adat/kereso.js", "assets/adat/tippek.js", "assets/art/L01.webp", "assets/art/L02.webp", "assets/art/L03.webp", "assets/art/L04.webp", "assets/art/L05.webp", "assets/art/L06.webp", "assets/art/L07.webp", "assets/art/L08.webp", "assets/art/L09.webp", "assets/art/L10.webp", "assets/art/L100.webp", "assets/art/L101.webp", "assets/art/L102.webp", "assets/art/L103.webp", "assets/art/L104.webp", "assets/art/L11.webp", "assets/art/L12.webp", "assets/art/L13.webp", "assets/art/L14.webp", "assets/art/L15.webp", "assets/art/L16.webp", "assets/art/L17.webp", "assets/art/L18.webp", "assets/art/L19.webp", "assets/art/L20.webp", "assets/art/L21.webp", "assets/art/L22.webp", "assets/art/L23.webp", "assets/art/L24.webp", "assets/art/L25.webp", "assets/art/L26.webp", "assets/art/L27.webp", "assets/art/L28.webp", "assets/art/L29.webp", "assets/art/L30.webp", "assets/art/L31.webp", "assets/art/L32.webp", "assets/art/L33.webp", "assets/art/L34.webp", "assets/art/L35.webp", "assets/art/L36.webp", "assets/art/L37.webp", "assets/art/L38.webp", "assets/art/L39.webp", "assets/art/L40.webp", "assets/art/L41.webp", "assets/art/L42.webp", "assets/art/L43.webp", "assets/art/L44.webp", "assets/art/L45.webp", "assets/art/L46.webp", "assets/art/L47.webp", "assets/art/L48.webp", "assets/art/L49.webp", "assets/art/L50.webp", "assets/art/L51.webp", "assets/art/L52.webp", "assets/art/L53.webp", "assets/art/L54.webp", "assets/art/L55.webp", "assets/art/L56.webp", "assets/art/L57.webp", "assets/art/L58.webp", "assets/art/L59.webp", "assets/art/L60.webp", "assets/art/L61.webp", "assets/art/L62.webp", "assets/art/L63.webp", "assets/art/L64.webp", "assets/art/L65.webp", "assets/art/L66.webp", "assets/art/L67.webp", "assets/art/L68.webp", "assets/art/L69.webp", "assets/art/L70.webp", "assets/art/L71.webp", "assets/art/L72.webp", "assets/art/L73.webp", "assets/art/L74.webp", "assets/art/L75.webp", "assets/art/L76.webp", "assets/art/L77.webp", "assets/art/L78.webp", "assets/art/L79.webp", "assets/art/L80.webp", "assets/art/L81.webp", "assets/art/L82.webp", "assets/art/L83.webp", "assets/art/L84.webp", "assets/art/L85.webp", "assets/art/L86.webp", "assets/art/L87.webp", "assets/art/L88.webp", "assets/art/L89.webp", "assets/art/L90.webp", "assets/art/L91.webp", "assets/art/L92.webp", "assets/art/L93.webp", "assets/art/L94.webp", "assets/art/L95.webp", "assets/art/L96.webp", "assets/art/L97.webp", "assets/art/L98.webp", "assets/art/L99.webp", "assets/art/P0.webp", "assets/art/P1.webp", "assets/art/P2.webp", "assets/art/P3.webp", "assets/art/P4.webp", "assets/art/P5.webp", "assets/art/P6.webp", "assets/art/P7.webp", "assets/art/cover.webp", "assets/css/stilus.css", "assets/fonts/inter-latin-ext-wght-normal.woff2", "assets/fonts/inter-latin-wght-normal.woff2", "assets/fonts/lora-latin-ext-wght-normal.woff2", "assets/fonts/lora-latin-wght-normal.woff2", "assets/ikon/ikon-180.png", "assets/ikon/ikon-192.png", "assets/ikon/ikon-512.png", "assets/ikon/ikon-maszk-512.png", "assets/ikon/ikon.svg", "assets/js/alap.js", "assets/js/beallitasok.js", "assets/js/eszkozok/erzeki-fokusz.js", "assets/js/eszkozok/fogamzasgatlas.js", "assets/js/eszkozok/gaz-fek.js", "assets/js/eszkozok/igen-talan-nem.js", "assets/js/eszkozok/kartyak.js", "assets/js/eszkozok/medencefenek.js", "assets/js/eszkozok/naplo.js", "assets/js/eszkozok/szuresi-kalkulator.js", "assets/js/eszkozok/vagyterkep.js", "assets/js/eszkozok/vizit.js", "assets/js/ismetles.js", "assets/js/kereses.js", "assets/js/lecke.js", "assets/js/lista.js", "assets/js/maitipp.js", "assets/js/mentes.js", "assets/js/praktikak.js", "assets/js/privat.js", "assets/js/program.js", "assets/js/utak.js", "assets/media.mjs", "assets/tarlat.json", "assets/tarlat.mjs"];
const scope = self.registration.scope;
const urls = new Set(FAJLOK.map(path => new URL(path, scope).href));

// addAll egyetlen műveletben ír, hiba esetén az előző készlet marad.
async function frissit() {
  const cache = await caches.open(TAR);
  await cache.addAll([...urls].map(url => new Request(url, {cache:'reload'})));
}
self.addEventListener('install', e => e.waitUntil(frissit()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const keys = await caches.keys();
  await Promise.all(keys.filter(k => /^erinto-[a-f0-9]{10}$/.test(k) && k !== TAR)
    .map(k => caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('message', e => {
  if (e.data !== 'frissit' || !e.ports[0]) return;
  e.waitUntil(frissit().then(() => e.ports[0].postMessage(true),
    () => e.ports[0].postMessage(false)));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  url.search = '';
  if (!urls.has(url.href)) return;
  e.respondWith((async () => {
    const cache = await caches.open(TAR);
    const hit = await cache.match(url.href);
    if (hit) return hit;
    try { return await fetch(e.request); }
    catch {
      return new Response('Nincs kapcsolat. Csatlakozz az internethez, majd frissítsd az offline tárat.', {
        status:503, headers:{'Content-Type':'text/plain; charset=utf-8'}
      });
    }
  })());
});
