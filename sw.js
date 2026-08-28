const CACHE = 'murdoku-v16';
const ASSETS = [
  './',
  './index.html',
  './css/style.css',
  './manifest.webmanifest',
  './js/app.js',
  './js/defaults.js',
  './js/state.js',
  './js/render.js',
  './js/edit.js',
  './js/play.js',
  './js/io.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
  './icons/apple-touch-icon.png',
  './assets/barrel.png',
  './assets/bed.png',
  './assets/boulder.png',
  './assets/bush.png',
  './assets/cactus.png',
  './assets/chair_brown.png',
  './assets/chair_grey.png',
  './assets/chair_purple.png',
  './assets/chair_turquoise.png',
  './assets/crate.png',
  './assets/flowers.png',
  './assets/plant.png',
  './assets/shelf.png',
  './assets/statue.png',
  './assets/table.png',
  './assets/tree.png',
  './assets/tv.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then((hit) => hit || fetch(e.request).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match('./index.html')))
  );
});
