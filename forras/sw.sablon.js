/* Érintő – offline működés. A generátor (forras/build.py) tölti ki a verziót és a fájllistát.
   Csak a saját, „erinto-” kezdetű gyorsítótárunkhoz nyúlunk, mert ugyanazon a címen más oldalak is futhatnak. */
const VERZIO = '__VERZIO__';
const TAR = 'erinto-' + VERZIO;
const FAJLOK = __FAJLOK__;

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
