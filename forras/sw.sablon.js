/* Érintő – offline működés. A generátor (forras/build.py) tölti ki a verziót és a fájllistát.
   Csak a saját, „erinto-” kezdetű gyorsítótárunkhoz nyúlunk, mert ugyanazon a címen más oldalak is futhatnak. */
const VERZIO = '__VERZIO__';
const TAR = 'erinto-' + VERZIO;
const FAJLOK = __FAJLOK__;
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
