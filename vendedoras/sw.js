/* Poly Ventas — service worker
 * Red primero: con conexión siempre carga la última versión publicada en GitHub;
 * sin conexión abre la copia guardada. Las llamadas a Google (Apps Script) no pasan por acá.
 * Al cambiar cualquier archivo de la app, subí también este con VERSION + 1.
 */
var VERSION = 2;
var CACHE = 'poly-ventas-v' + VERSION;
var ARCHIVOS = ['./', './index.html', './manifest.webmanifest', './jsQR.js',
                './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ARCHIVOS); })
    .then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;            // Apps Script y CDNs: directo a la red
  var clave = url.origin + url.pathname;                  // sin ?query, así la copia sirve siempre
  e.respondWith(
    fetch(req.url, { cache: 'no-store', credentials: 'same-origin' }).then(function (r) {
      if (r.ok) { var copia = r.clone(); caches.open(CACHE).then(function (c) { c.put(clave, copia); }); }
      return r;
    }).catch(function () {
      return caches.match(clave).then(function (r) { return r || caches.match('./index.html'); });
    })
  );
});
