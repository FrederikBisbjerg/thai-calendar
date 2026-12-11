// Offline support.
var CACHE = 'thaical-v10';
var WAIT_MS = 3000;   // on a slow network the cached copy answers after this
var slowUntil = 0;    // after one slow or failed reply, cached copies answer at once for the rest of that start
var FILES = ['./', 'index.html', 'styles.css', 'thaical.js', 'store.js', 'app.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // Network first so updates show at once. With a cached copy, that copy answers when the network fails or has not
  // replied within WAIT_MS, and then at once for 30 s (the page loads its files in a chain, so one wait per start,
  // not one per file). The late reply still refreshes the cache, so the update shows at the next start.
  var copy = null;
  var net = fetch(e.request, { cache: 'no-cache' }).then(function (res) { if (res.ok) copy = res.clone(); return res; });
  e.waitUntil(net.then(function () {
    return copy && caches.open(CACHE).then(function (c) { return c.put(e.request, copy); });
  }).catch(function () { /* offline */ }));
  e.respondWith(caches.match(e.request, { ignoreSearch: true, cacheName: CACHE }).then(function (hit) {
    if (!hit) return net;
    if (Date.now() < slowUntil) return hit;
    var answered = false, slow = function () { slowUntil = Date.now() + 10 * WAIT_MS; return hit; };
    var timer = new Promise(function (resolve) { setTimeout(function () { resolve(answered ? hit : slow()); }, WAIT_MS); });
    return Promise.race([net.then(function (res) { answered = true; return res; }, slow), timer]);
  }));
});
