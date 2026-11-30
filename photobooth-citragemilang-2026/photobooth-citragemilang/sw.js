// Service worker: simpan fail aplikasi supaya boleh dibuka tanpa internet.
// Bila anda kemas kini aplikasi, tukar nombor versi di bawah (v1 -> v2 ...).
const CACHE = 'photobooth-cg-v1';
const ASSETS = [
  './', './index.html', './style.css', './app.js', './config.js', './manifest.webmanifest',
  './assets/frame-ungu-potret.png', './assets/frame-ungu-landskap.png',
  './assets/frame-biru-potret.png', './assets/frame-biru-landskap.png',
  './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png',
  './icons/apple-touch-icon.png', './icons/favicon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Ambil dari simpanan dulu (laju & luar talian), kemas kini di belakang tabir.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    caches.open(CACHE).then(async cache => {
      const cached = await cache.match(req, { ignoreSearch: true }) ||
        (req.mode === 'navigate' ? await cache.match('./index.html') : undefined);
      const network = fetch(req).then(res => {
        if (res && res.ok) cache.put(req, res.clone());
        return res;
      }).catch(() => cached);
      return cached || network;
    })
  );
});
