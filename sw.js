/* toujours la dernière version quand il y a Internet, la dernière connue sinon */
const C = 'cr-grandes-ecoles-3';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  const cdn = /^(www\.gstatic\.com|fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com)$/.test(u.hostname);
  if ((u.origin !== location.origin && !cdn) || u.pathname.endsWith('/version.json')) return;
  e.respondWith((async () => {
    const c = await caches.open(C), k = await c.match(e.request); if (cdn && k) return k;
    try { const r = await fetch(e.request.mode === 'navigate' ? new Request(e.request.url, { cache: 'no-cache' }) : e.request); if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()); return r; } catch (x) { if (k) return k; throw x; }
  })());
});
