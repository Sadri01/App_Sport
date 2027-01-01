// Ouvre l'application même avec un mauvais réseau. Les données des membres ne sont jamais mises en cache.
const CACHE = 'sportpotes-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const keep = (res) => {
    if (res.ok) {
      const copy = res.clone();
      e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy)));
    }
    return res;
  };
  // Les fichiers de /assets/ ont un nom unique par version : le cache suffit. Le reste : réseau d'abord.
  e.respondWith(
    url.pathname.includes('/assets/')
      ? caches.match(e.request).then((hit) => hit || fetch(e.request).then(keep))
      : fetch(e.request).then(keep).catch(() => caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || Response.error())),
  );
});
