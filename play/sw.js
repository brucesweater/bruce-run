// Bruce Run web: service worker (copied into the dist folder by tools/build.mjs, which writes the build hash below).
// A second visit starts at once: vendor/ and assets/ come from the cache (cache-first, the files never change under one name);
// the page, game.js, style.css and assets/manifest.json are network-first (a new build is seen at once; the cache only when offline).
// A broken or stale cache must never stop the game: every failure falls back to the network as if there were no worker.
const BUILD = '55b7bab79f34';
const CACHE = 'brw-' + BUILD;
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    try { for (const k of await caches.keys()) if (k.startsWith('brw-') && k !== CACHE) await caches.delete(k); } catch (_) { }
    try { await self.clients.claim(); } catch (_) { }
  })());
});
const cacheFirst = p => /\/(vendor|assets)\//.test(p) && !/\/assets\/manifest\.json$/.test(p);
async function put(req, res) { try { if (res && res.ok && res.type === 'basic') { const c = await caches.open(CACHE); await c.put(req, res); } } catch (_) { } }
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let url; try { url = new URL(req.url); } catch (_) { return; }
  if (url.origin !== self.location.origin || req.headers.has('range')) return;      // (other sites, media ranges: the browser's own way)
  if (cacheFirst(url.pathname)) {
    e.respondWith((async () => {
      try { const hit = await caches.match(req); if (hit) return hit; } catch (_) { }
      const res = await fetch(req);
      put(req, res.clone());
      return res;
    })());
    return;
  }
  e.respondWith((async () => {
    try { const res = await fetch(req, { cache: 'no-cache' }); put(req, res.clone()); return res; }      // (always asks the server: the browser's 10-minute copy must not hide a new build)
    catch (err) { try { const hit = await caches.match(req); if (hit) return hit; } catch (_) { } throw err; }
  })());
});
