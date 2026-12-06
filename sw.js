// Keeps Stitch working with no internet after the first visit.
var C = 'stitch-v6', FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon.svg', 'icon-192.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(C).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (n) { return n !== C; }).map(function (n) { return caches.delete(n); })); }).then(function () { return self.clients.claim(); })); });
// network first so updates arrive, but give up after 1.5 s and use the cache:
// on a hotspot with no internet a request can hang for a minute instead of failing
function fromCache(q) { return caches.match(q, { ignoreSearch: true }).then(function (r) { return r || caches.match('index.html'); }); }
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var net = fetch(e.request).then(function (r) { if (r.ok) { var cp = r.clone(); caches.open(C).then(function (c) { c.put(e.request, cp); }); } return r; });
  var slow = new Promise(function (ok, no) { setTimeout(function () { fromCache(e.request).then(function (r) { r ? ok(r) : no(); }); }, 1500); });
  e.respondWith(Promise.race([net, slow]).catch(function () { return fromCache(e.request).then(function (r) { return r || net; }); }));
});
