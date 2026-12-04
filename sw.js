/* ==========================================================================
   GYM RPG v4.0 — Service Worker Partilhado (João & Midina)
   Exatamente igual nos dois repositórios (GYM-RPG e GYM-RPG-Lov).
   Isola a cache automaticamente por repositório para nunca haver conflitos.
   ========================================================================== */

const VERSION = 'v4.0';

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

// 1. Instalação: guarda logo os ficheiros essenciais para funcionar offline
self.addEventListener('install', event => {
  const cacheName = getCachePrefix() + VERSION;
  event.waitUntil(
    caches.open(cacheName)
      .then(cache => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

// 2. Ativação: apaga apenas caches antigas DESTE repositório (não mexe no outro jogo)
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

// 3. Interceção de pedidos
self.addEventListener('fetch', event => {
  const req = event.request;

  // Ignora pedidos que não sejam GET ou pedidos de vídeo com Range (evita bugs em MP4/iOS)
  if (req.method !== 'GET' || req.headers.has('range')) return;

  const url = new URL(req.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // Nunca intercetar APIs dinâmicas, Push, Firebase, Google ou vídeos MP4
  const host = url.hostname;
  if (
    host.includes('firebaseio.com') ||
    host.includes('firebasedatabase.app') ||
    host.includes('googleapis.com') && !host.includes('fonts.googleapis.com') ||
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

  // Ficheiros de código (HTML/CSS/JS/JSON): Rede primeiro → fallback para Cache se offline
  // Garante que vês logo as atualizações do GitHub sem ficares preso em versões antigas
  if (isCoreFile) {
    event.respondWith(
      fetch(req)
        .then(res => {
          if (res && res.ok && res.status === 200) {
            const copy = res.clone();
            caches.open(cacheName).then(c => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req).then(cached => cached || (req.mode === 'navigate' ? caches.match('./index.html') : undefined)))
    );
    return;
  }

  // Imagens (avatares, bosses, ícones), fontes e Chart.js: Cache primeiro → Rede em segundo plano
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
