// Offline cache for the SYSTEM site.
// Online: always fetch the newest files from GitHub (and refresh the cache).
// Offline or very slow: serve the last saved copy.
const CACHE = 'system-cache';
const CORE = ['./', 'index.html', 'app.js', 'style.css', 'nag.html', 'nag.js', 'greet.html', 'greet.js', 'locked.html', 'locked.js', 'cam.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'vo.js', 'arena.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

const plain = url => { const u = new URL(url); return u.origin + u.pathname; };   // ignore ?ext=...

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === self.location.origin;
  const font = /(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!same && !font) return;                 // GitHub API, AI calls: never cached

  if (font) {                                 // fonts: cached copy first, refresh in background
    e.respondWith(caches.open(CACHE).then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }

  e.respondWith((async () => {               // site files: network first, cache as fallback
    const c = await caches.open(CACHE);
    try {
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 4000);
      const r = await fetch(plain(req.url), { signal: ctl.signal, cache: 'no-cache' });
      clearTimeout(t);
      if (r.ok) c.put(plain(req.url), r.clone());
      return r;
    } catch (err) {
      const hit = await c.match(plain(req.url)) || (req.mode === 'navigate' ? await c.match(plain(new URL('index.html', self.registration.scope).href)) : null);
      if (hit) return hit;
      throw err;
    }
  })());
});
