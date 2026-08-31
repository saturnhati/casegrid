const CACHE = 'murdoku-v32';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './src/css/index.css',
  './src/css/_base.css',
  './src/css/_layout.css',
  './src/css/_controls.css',
  './src/css/_sidebar.css',
  './src/css/_grid.css',
  './src/css/_objects.css',
  './src/css/_modal.css',
  './src/css/_responsive.css',
  './src/js/index.js',
  './src/js/app/index.js',
  './src/js/app/_app.js',
  './src/js/defaults/index.js',
  './src/js/defaults/_defaults.js',
  './src/js/state/index.js',
  './src/js/state/_store.js',
  './src/js/state/_rooms.js',
  './src/js/state/_objects.js',
  './src/js/state/_flooring.js',
  './src/js/state/_characters.js',
  './src/js/state/_play.js',
  './src/js/render/index.js',
  './src/js/render/_util.js',
  './src/js/render/_grid.js',
  './src/js/render/_toolbar.js',
  './src/js/render/_sidebar.js',
  './src/js/render/_topbar.js',
  './src/js/render/_all.js',
  './src/js/edit/index.js',
  './src/js/edit/_edit.js',
  './src/js/play/index.js',
  './src/js/play/_play.js',
  './src/js/io/index.js',
  './src/js/io/_io.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
  './icons/apple-touch-icon.png',
  './assets/barrel.png',
  './assets/bed_blue.png',
  './assets/bed_green.png',
  './assets/bed_grey.png',
  './assets/bed_purple.png',
  './assets/bed_red.png',
  './assets/bed_turquoise.png',
  './assets/boulder.png',
  './assets/bush.png',
  './assets/cactus.png',
  './assets/car_green.png',
  './assets/car_grey.png',
  './assets/car_pink.png',
  './assets/car_purple.png',
  './assets/car_red.png',
  './assets/car_turquoise.png',
  './assets/car_yellow.png',
  './assets/chair_brown.png',
  './assets/chair_grey.png',
  './assets/chair_purple.png',
  './assets/chair_turquoise.png',
  './assets/crate.png',
  './assets/flowers_blue.png',
  './assets/flowers_orange.png',
  './assets/flowers_pink.png',
  './assets/flowers_purple.png',
  './assets/flowers_red.png',
  './assets/floor_grass.png',
  './assets/floor_grass_2.png',
  './assets/floor_grass_3.png',
  './assets/floor_grass_4.png',
  './assets/floor_water.png',
  './assets/horse.png',
  './assets/mud.png',
  './assets/oil_stain.png',
  './assets/plant.png',
  './assets/rug_corner.png',
  './assets/rug_four_inner.png',
  './assets/rug_inner.png',
  './assets/rug_side.png',
  './assets/rug_side_inner.png',
  './assets/rug_side_inner2.png',
  './assets/rug_single.png',
  './assets/rug_thin.png',
  './assets/rug_thin_corner.png',
  './assets/rug_thin_end.png',
  './assets/rug_thin_inner.png',
  './assets/shelf.png',
  './assets/statue.png',
  './assets/table.png',
  './assets/tarp_blue.png',
  './assets/tarp_green.png',
  './assets/tarp_pink.png',
  './assets/tarp_purple.png',
  './assets/tarp_red.png',
  './assets/tarp_turquoise.png',
  './assets/tarp_yellow.png',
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
