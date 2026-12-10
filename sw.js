/* Offline cache. Bump CACHE_VERSION whenever you change any file, so phones pick up the update. */
const CACHE_VERSION = 'playtime-v1';
const FILES = [
  './', 'index.html', 'manifest.webmanifest',
  'css/style.css',
  'js/audio.js', 'js/core.js', 'js/main.js',
  'js/games/garage.js', 'js/games/find.js', 'js/games/build.js', 'js/games/draw.js', 'js/games/puzzles.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then((hit) => hit || fetch(e.request).catch(() => caches.match('index.html')))
  );
});
