/* ==========================================================================
   GYM RPG v7.4 — Service Worker Partilhado (João & Midina)
   Exatamente igual nos dois repositórios (GYM-RPG e GYM-RPG-Lov).
   Isola a cache por repositório, evita entradas duplicadas e bloqueio HTTP cache.
   ========================================================================== */

const VERSION = 'v7.4';

function getCachePrefix() {
  try {
    const path = new URL(self.registration.scope).pathname.replace(/[^a-z0-9]/gi, '_') || 'root';
    return `gymrpg_${path}_`;
  } catch (e) {
    return 'gymrpg_app_';
  }
}

const CORE_ASSETS = [
  './',
  './index.html',
  './style.css',
  './config.js',
  './app.js',
  './manifest.json',
  './icon-192.png'
];

self.addEventListener('install', event => {
  const cacheName = getCachePrefix() + VERSION;
  event.waitUntil(
    caches.open(cacheName)
      .then(cache => Promise.all(CORE_ASSETS.map(u => {
        const abs = new URL(u, self.registration.scope).href;
        return fetch(abs, { cache: 'no-cache' })
          .then(res => (res && res.ok && res.status === 200) ? cache.put(abs, res) : null)
          .catch(() => {});
      })))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  const prefix = getCachePrefix();
  const current = prefix + VERSION;
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(k => (k.startsWith(prefix) && k !== current) || k.startsWith('gymrpg-'))
          .map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;

  const url = new URL(req.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  const host = url.hostname;
  if (
    host.includes('firebaseio.com') ||
    host.includes('firebasedatabase.app') ||
    (host.includes('googleapis.com') && !host.includes('fonts.googleapis.com')) ||
    host.includes('accounts.google.com') ||
    host.includes('onesignal.com') ||
    host.includes('workers.dev') ||
    url.pathname.includes('/push/onesignal/') ||
    /\.mp4(\?|$)/i.test(url.pathname)
  ) {
    return;
  }

  const cacheName = getCachePrefix() + VERSION;
  const isSameOrigin = url.origin === self.location.origin;
  const isCoreFile = isSameOrigin && (
    req.mode === 'navigate' ||
    /\.(html|css|js|json)(\?|$)/i.test(url.pathname) ||
    url.pathname.endsWith('/')
  );

  // Código (HTML/CSS/JS/JSON): Stale-While-Revalidate -> abre instantaneamente da cache e atualiza em segundo plano
  if (isCoreFile) {
    const cleanUrl = url.origin + url.pathname;
    event.respondWith(
      caches.open(cacheName).then(cache =>
        cache.match(cleanUrl).then(cached => {
          const netFetch = fetch(req.url, { cache: 'no-cache' })
            .then(res => {
              if (res && res.ok && res.status === 200) {
                cache.put(cleanUrl, res.clone()).catch(() => {});
              }
              return res;
            })
            .catch(() => cached || (req.mode === 'navigate' ? cache.match(new URL('./index.html', self.registration.scope).href) : undefined));
          if (cached) {
            event.waitUntil(netFetch);
            return cached;
          }
          return netFetch;
        })
      )
    );
    return;
  }

  // Imagens, fontes e Chart.js: Cache primeiro -> Rede em segundo plano
  const isStaticAsset =
    (isSameOrigin && /\.(png|jpg|jpeg|webp|svg|ico)(\?|$)/i.test(url.pathname)) ||
    host === 'fonts.googleapis.com' ||
    host === 'fonts.gstatic.com' ||
    host === 'cdn.jsdelivr.net';

  if (isStaticAsset) {
    event.respondWith(
      caches.match(req).then(cached => {
        if (cached) return cached;
        return fetch(req).then(res => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(cacheName).then(c => c.put(req, copy)).catch(() => {});
          }
          return res;
        });
      })
    );
  }
});
