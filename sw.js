/* Keeps a copy of the app so it also opens without internet. Always tries the network first. */
const CACHE = "geometry-studio-v23";
const FILES = ["./", "index.html", "style.css", "premium.css", "solve.css", "menu.css", "glass.css", "manifest.webmanifest", "js/i18n.js", "js/lang/hi.js", "js/lang/mr.js", "js/lang/gu.js", "js/lang/bn.js", "js/lang/ta.js", "js/lang/te.js", "js/lang/kn.js", "js/geometry.js", "js/constructions.js", "js/steps.js", "js/reader.js", "js/clean.js", "js/figure.js", "js/diagram.js", "js/photo.js", "js/player.js", "js/voice.js", "js/solve/core.js", "js/solve/circle.js", "js/solve/similarity.js", "js/solve/pythagoras.js", "js/solve/coordinate.js", "js/solve/proof.js", "js/solve/theorem.js", "js/solve/read.js", "js/solve/read-circle.js", "js/solve/read-similarity.js", "js/solve/read-pythagoras.js", "js/solve/read-coordinate.js", "js/solve/read-proof.js", "js/solve/show.js", "js/solve/presets.js", "js/menu.js", "js/app.js", "icons/icon-192.png", "icons/icon-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("geometry-studio") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  /* "no-cache" asks the server whether the file changed, so an update is used at once */
  e.respondWith(fetch(e.request.mode === "navigate" ? e.request.url : e.request, { cache: "no-cache" }).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
