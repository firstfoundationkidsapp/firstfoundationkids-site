/* FirstFoundationkids service worker (v190).
   - Pages: network first, so a new release shows at once; the last copy is used when offline.
   - Voice, music, 3D models, pictures, scripts: served from cache after the first time (faster repeat visits).
   - Never touches /api/, other sites, non-GET requests or partial (Range) requests for audio. */
var VER = "ffk-castle330-4", PAGES = VER + "-pages2", FILES = VER + "-files";
self.addEventListener("install", function(e){
  e.waitUntil(caches.open(PAGES).then(function(c){ return c.addAll(["/", "/site.webmanifest", "/icon-192.png", "/icon-512.png"]); }).catch(function(){}).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(ks){ return Promise.all(ks.filter(function(k){ return k!==PAGES && k!==FILES; }).map(function(k){ return caches.delete(k); })); }).then(function(){ return self.clients.claim(); }));
});
var STATIC = /^\/(voice|music|meshy|assets|books)\/|\.(mp3|ogg|glb|webp|png|jpg|jpeg|svg|woff2?|ttf|js|css)$/i;
function trim(name, max){ caches.open(name).then(function(c){ c.keys().then(function(ks){ if(ks.length > max) ks.slice(0, ks.length - max).forEach(function(k){ c.delete(k); }); }); }); }
self.addEventListener("fetch", function(e){
  var r = e.request; if(r.method !== "GET" || r.headers.has("range")) return;
  var u = new URL(r.url); if(u.origin !== location.origin || u.pathname.indexOf("/api/") === 0 || u.pathname === "/sw.js") return;
  if(r.mode === "navigate"){
    e.respondWith(fetch(r).then(function(res){ if(res.ok && u.search === ""){ var cp = res.clone(); caches.open(PAGES).then(function(c){ c.put(u.pathname, cp); }); } return res; })
      .catch(function(){ return caches.match(u.pathname).then(function(m){ return m || caches.match("/"); }); }));
    return;
  }
  if(!STATIC.test(u.pathname)) return;
  e.respondWith(caches.open(FILES).then(function(c){ return c.match(r).then(function(m){
    var net = function(){ return fetch(r).then(function(res){ if(res.ok && res.status === 200 && res.type === "basic"){ c.put(r, res.clone()); trim(FILES, 400); } return res; }); };
    if(m){ /* file names with a content hash never change; others are re-checked at most once a day */
      var hashed = /\.[0-9a-f]{8}\.[a-z0-9]+$/i.test(u.pathname), d = Date.parse(m.headers.get("date") || "") || 0;
      if(!hashed && Date.now() - d > 86400000) e.waitUntil(net().catch(function(){}));
      return m; }
    return net();
  }); }));
});
