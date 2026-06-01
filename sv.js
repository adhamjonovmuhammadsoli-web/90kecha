/* ═══════════════════════════════════════════════
   SERVICE WORKER — sw.js
   90 Kecha – offline cache + background sync
═══════════════════════════════════════════════ */
const CACHE_NAME = '90kecha-v2.0.0';
const STATIC_ASSETS = [
  './index.html',
  './variables.css',
  './base.css',
  './animations.css',
  './components.css',
  './screens.css',
  './app.js',
  './notifications.js',
  './prayer.js',
  './state.js',
  './storage.js',
  './lantern-bg.png',
  './manifest.json',
  'https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600;700&family=Crimson+Pro:ital,wght@0,300;0,400;0,600;1,400&family=IBM+Plex+Mono:wght@400;500&display=swap'
];

/* ── Install: pre-cache all static assets ── */
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting())
  );
});

/* ── Activate: remove old caches ── */
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

/* ── Fetch: smart caching strategy ── */
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  /* Prayer times API — Network First (fresh data is important) */
  if (url.hostname.includes('namozvaqti.uz')) {
    event.respondWith(
      fetch(event.request, { signal: AbortSignal.timeout(6000) })
        .then(res => {
          /* Cache the fresh response */
          const clone = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(event.request, clone));
          return res;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  /* Google Fonts — Cache First */
  if (url.hostname.includes('fonts.gstatic.com') || url.hostname.includes('fonts.googleapis.com')) {
    event.respondWith(
      caches.match(event.request).then(cached => cached || fetch(event.request))
    );
    return;
  }

  /* Everything else — Cache First, fallback to network */
  event.respondWith(
    caches.match(event.request)
      .then(cached => cached || fetch(event.request)
        .then(res => {
          if (res.ok) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then(c => c.put(event.request, clone));
          }
          return res;
        })
      )
      .catch(() => caches.match('./index.html')) /* Offline fallback */
  );
});

/* ── Push notifications (for future native push support) ── */
self.addEventListener('push', event => {
  const data = event.data?.json() || {};
  event.waitUntil(
    self.registration.showNotification(data.title || '🌙 90 Kecha', {
      body:    data.body || 'Tahajjud vaqti keldi!',
      icon:    '/icons/icon-192.png',
      badge:   '/icons/icon-96.png',
      tag:     '90k-tahajjud',
      vibrate: [200, 100, 200],
      data:    { url: data.url || '/' }
    })
  );
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(
    clients.openWindow(event.notification.data?.url || '/')
  );
});