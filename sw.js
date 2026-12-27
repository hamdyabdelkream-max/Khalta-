/* كاش أوفلاين بسيط: الملفات الأساسية بتتخزن أول زيارة وبتشتغل بعدها بدون نت. */
var CACHE = 'khalta-v7-surge';
var FILES = [
  './', 'index.html', 'styles.css', 'images.js', 'data.js', 'mascot.js', 'app.js', 'manifest.webmanifest',
  'assets/fonts/lalezar-arabic.woff2', 'assets/fonts/lalezar-latin.woff2',
  'assets/fonts/tajawal-400-arabic.woff2', 'assets/fonts/tajawal-500-arabic.woff2',
  'assets/fonts/tajawal-700-arabic.woff2', 'assets/fonts/tajawal-800-arabic.woff2',
  'assets/img/icon-192.png', 'assets/img/icon-512.png'
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then(function (hit) {
    if (hit) return hit;
    return fetch(e.request).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
      return res;
    }).catch(function () { return caches.match('index.html'); });
  }));
});
