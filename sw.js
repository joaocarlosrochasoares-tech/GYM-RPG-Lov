/* ==========================================================================
   GYM RPG v9.0 — Service Worker Partilhado (João, Midina & Liga de Amigos)
   - Código (HTML/CSS/JS/JSON): Stale-While-Revalidate (arranque instantâneo
     da cache + atualização silenciosa em segundo plano).
   - Vídeos MP4 & Imagens: Cache persistente (gymrpg_media_v1) com suporte
     total a pedidos Range (206 Partial Content) — nunca volta a descarregar!
   ========================================================================== */

const VERSION = 'v9.0';
const MEDIA_CACHE = 'gymrpg_media_v1';
const MAX_MEDIA_ENTRIES = 85;
const _warmingVideos = new Set();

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
          .filter(k => k !== MEDIA_CACHE && ((k.startsWith(prefix) && k !== current) || k.startsWith('gymrpg-')))
          .map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

function fetchWithTimeout(reqUrl, ms) {
  return new Promise((resolve, reject) => {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const tid = setTimeout(() => {
      if (ctrl) try { ctrl.abort(); } catch (e) {}
      reject(new Error('timeout'));
    }, ms);
    fetch(reqUrl, { cache: 'no-cache', ...(ctrl ? { signal: ctrl.signal } : {}) })
      .then(res => { clearTimeout(tid); resolve(res); })
      .catch(err => { clearTimeout(tid); reject(err); });
  });
}

async function trimMediaCache(cache) {
  try {
    const keys = await cache.keys();
    if (keys.length > MAX_MEDIA_ENTRIES) {
      const delCount = keys.length - MAX_MEDIA_ENTRIES;
      await Promise.all(keys.slice(0, delCount).map(k => cache.delete(k)));
    }
  } catch (e) {}
}

async function warmVideoInCache(cleanUrl) {
  if (_warmingVideos.has(cleanUrl)) return;
  _warmingVideos.add(cleanUrl);
  try {
    const cache = await caches.open(MEDIA_CACHE);
    const existing = await cache.match(cleanUrl);
    if (existing) return;
    const res = await fetch(cleanUrl);
    if (res && res.ok && res.status === 200) {
      await cache.put(cleanUrl, res);
      await trimMediaCache(cache);
    }
  } catch (e) {
  } finally {
    _warmingVideos.delete(cleanUrl);
  }
}

async function serveVideo(req, cleanUrl, event) {
  const cache = await caches.open(MEDIA_CACHE);
  const cached = await cache.match(cleanUrl);
  if (cached) {
    const rangeHdr = req.headers.get('range');
    if (!rangeHdr) return cached;
    const m = /bytes=(\d*)-(\d*)/i.exec(rangeHdr);
    if (!m) return cached;
    const buf = await cached.arrayBuffer();
    const total = buf.byteLength;
    let start, end;
    if (m[1] === '' && m[2] !== '') {
      const suffix = parseInt(m[2], 10);
      start = Math.max(0, total - suffix);
      end = total - 1;
    } else {
      start = parseInt(m[1], 10) || 0;
      end = m[2] ? Math.min(total - 1, parseInt(m[2], 10)) : (total - 1);
    }
    if (start >= total || end < start) {
      return new Response('', {
        status: 416,
        headers: { 'Content-Range': `bytes */${total}` }
      });
    }
    const chunk = buf.slice(start, end + 1);
    return new Response(chunk, {
      status: 206,
      statusText: 'Partial Content',
      headers: {
        'Content-Type': cached.headers.get('Content-Type') || 'video/mp4',
        'Content-Range': `bytes ${start}-${end}/${total}`,
        'Content-Length': String(chunk.byteLength),
        'Accept-Ranges': 'bytes'
      }
    });
  }

  // Não está em cache ainda: reproduz direto da rede e guarda em segundo plano
  if (!req.headers.has('range')) {
    const res = await fetch(req);
    if (res && res.ok && res.status === 200) {
      event.waitUntil(cache.put(cleanUrl, res.clone()).then(() => trimMediaCache(cache)).catch(() => {}));
    }
    return res;
  }
  event.waitUntil(warmVideoInCache(cleanUrl));
  return fetch(req);
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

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
    url.pathname.includes('/push/onesignal/')
  ) {
    return;
  }

  const isSameOrigin = url.origin === self.location.origin;
  const cleanUrl = url.origin + url.pathname;

  // Vídeos MP4: Cache persistente com suporte a Range (206)
  if (isSameOrigin && /\.mp4(\?|$)/i.test(url.pathname)) {
    event.respondWith(serveVideo(req, cleanUrl, event));
    return;
  }

  if (req.headers.has('range')) return;

  const cacheName = getCachePrefix() + VERSION;
  const isCoreFile = isSameOrigin && (
    req.mode === 'navigate' ||
    /\.(html|css|js|json)(\?|$)/i.test(url.pathname) ||
    url.pathname.endsWith('/')
  );

  // Código (HTML/CSS/JS/JSON): Stale-While-Revalidate -> abre em ~20ms da cache e atualiza em segundo plano
  if (isCoreFile) {
    event.respondWith(
      caches.open(cacheName).then(cache =>
        cache.match(cleanUrl).then(cached => {
          const netProm = fetchWithTimeout(req.url, 3000)
            .then(res => {
              if (res && res.ok && res.status === 200) {
                cache.put(cleanUrl, res.clone()).catch(() => {});
              }
              return res;
            })
            .catch(() => null);

          if (cached) {
            event.waitUntil(netProm);
            return cached;
          }
          return netProm.then(res =>
            res || (req.mode === 'navigate' ? cache.match(new URL('./index.html', self.registration.scope).href) : undefined)
          );
        })
      )
    );
    return;
  }

  // Imagens, fontes e Chart.js: Cache persistente (MEDIA_CACHE) primeiro -> Rede
  const isStaticAsset =
    (isSameOrigin && /\.(png|jpg|jpeg|webp|svg|ico)(\?|$)/i.test(url.pathname)) ||
    host === 'fonts.googleapis.com' ||
    host === 'fonts.gstatic.com' ||
    host === 'cdn.jsdelivr.net';

  if (isStaticAsset) {
    const key = isSameOrigin ? cleanUrl : req;
    event.respondWith(
      caches.open(MEDIA_CACHE).then(cache =>
        cache.match(key).then(cached => {
          if (cached) return cached;
          return fetch(req).then(res => {
            if (res && res.status === 200) {
              cache.put(key, res.clone()).then(() => trimMediaCache(cache)).catch(() => {});
            }
            return res;
          });
        })
      )
    );
  }
});
