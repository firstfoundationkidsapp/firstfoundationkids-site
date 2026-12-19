/* First Foundation Kids service worker.
   Network-first for pages; cached fallback for offline visits.
   Static game assets are cached after first use. API calls and Range audio requests are never cached. */
'use strict';
var VER = 'ffk-v191-1';
var PAGES = VER + '-pages';
var FILES = VER + '-files';
var CORE = ['/', '/offline.html', '/site.webmanifest', '/icon-192.png', '/icon-512.png', '/icon-maskable-512.png'];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(PAGES)
      .then(function (cache) { return cache.addAll(CORE); })
      .catch(function () {})
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (key) {
        return key.indexOf('ffk-v') === 0 && key.indexOf(VER) !== 0;
      }).map(function (key) { return caches.delete(key); }));
    }).then(function () { return self.clients.claim(); })
  );
});

var STATIC = /^\/(voice|music|meshy|assets|books)\/|\.(mp3|ogg|glb|webp|png|jpg|jpeg|svg|woff2?|ttf|js|css)$/i;

function trimCache(cacheName, maxEntries) {
  caches.open(cacheName).then(function (cache) {
    cache.keys().then(function (keys) {
      if (keys.length > maxEntries) {
        keys.slice(0, keys.length - maxEntries).forEach(function (key) { cache.delete(key); });
      }
    });
  });
}

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;

  var url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.indexOf('/api/') === 0 || url.pathname === '/sw.js') return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).then(function (response) {
        if (response.ok && url.search === '') {
          var copy = response.clone();
          caches.open(PAGES).then(function (cache) { cache.put(url.pathname, copy); });
        }
        return response;
      }).catch(function () {
        return caches.open(PAGES).then(function (cache) {
          return cache.match(url.pathname).then(function (page) {
            if (page) return page;
            return cache.match('/offline.html').then(function (offline) {
              return offline || cache.match('/');
            });
          });
        });
      })
    );
    return;
  }

  if (!STATIC.test(url.pathname)) return;
  event.respondWith(
    caches.open(FILES).then(function (cache) {
      return cache.match(request).then(function (cached) {
        var network = function () {
          return fetch(request).then(function (response) {
            if (response.ok && response.status === 200 && response.type === 'basic') {
              cache.put(request, response.clone());
              trimCache(FILES, 450);
            }
            return response;
          });
        };
        if (cached) {
          var hashed = /\.[0-9a-f]{8}\.[a-z0-9]+$/i.test(url.pathname);
          var cachedAt = Date.parse(cached.headers.get('date') || '') || 0;
          if (!hashed && Date.now() - cachedAt > 86400000) event.waitUntil(network().catch(function () {}));
          return cached;
        }
        return network();
      });
    })
  );
});
