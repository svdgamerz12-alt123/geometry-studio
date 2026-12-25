/* Keeps the whole app on the device: it opens at once, asks the server for nothing, and works without internet.
   A new version is noticed by this file changing; it is fetched in the background while the old one runs.
   node tools/stamp.js rewrites the list below whenever a file of the app changes. */
/* stamp:start */
const VERSION = "545188d10080";
const FILES = {
 "fit.css": "181d622a8a41af4b",
 "fonts.css": "c09c42f1e8510f85",
 "fonts/fraunces-latin-opsz-normal.woff2": "460720442a1e802a",
 "fonts/ibm-plex-mono-latin-500-normal.woff2": "6e618344335cc436",
 "fonts/ibm-plex-mono-latin-600-normal.woff2": "cecb8f0bc58b996a",
 "fonts/ibm-plex-mono-latin-ext-500-normal.woff2": "18f641271b1393a0",
 "fonts/ibm-plex-mono-latin-ext-600-normal.woff2": "9203938fd230cf46",
 "fonts/ibm-plex-sans-greek-400-normal.woff2": "02296067bc904d2a",
 "fonts/ibm-plex-sans-greek-500-normal.woff2": "8cb6e20b4dbbaa5f",
 "fonts/ibm-plex-sans-greek-600-normal.woff2": "0a9ebd9019415ee9",
 "fonts/ibm-plex-sans-latin-400-normal.woff2": "3b646991d30055a9",
 "fonts/ibm-plex-sans-latin-500-normal.woff2": "0717336fb31fcdcd",
 "fonts/ibm-plex-sans-latin-600-normal.woff2": "8960851d691c054e",
 "fonts/ibm-plex-sans-latin-ext-400-normal.woff2": "c93d2a12aaa280f6",
 "fonts/ibm-plex-sans-latin-ext-500-normal.woff2": "2846035d85100f84",
 "fonts/ibm-plex-sans-latin-ext-600-normal.woff2": "b25dfd4f979e442a",
 "fonts/plus-jakarta-sans-latin-400-normal.woff2": "221a4135d06a4b33",
 "fonts/plus-jakarta-sans-latin-500-normal.woff2": "bad081c8dbc15aed",
 "fonts/plus-jakarta-sans-latin-600-normal.woff2": "8872bb5c9111df9b",
 "fonts/plus-jakarta-sans-latin-700-normal.woff2": "2050755bf475817c",
 "fonts/plus-jakarta-sans-latin-ext-400-normal.woff2": "65b5680bf2ba9c6c",
 "fonts/plus-jakarta-sans-latin-ext-500-normal.woff2": "d1584f50c388cae7",
 "fonts/plus-jakarta-sans-latin-ext-600-normal.woff2": "080a1fea8589c2bd",
 "fonts/plus-jakarta-sans-latin-ext-700-normal.woff2": "b202ec87899e7882",
 "glass.css": "21883148357e55f1",
 "icons/icon-192.png": "637ffca6be974aef",
 "icons/icon-512.png": "ea498df221ff31ff",
 "index.html": "6d0e82219ca47fe4",
 "js/app.js": "82b955e604160c6e",
 "js/clean.js": "05b30a2275b32876",
 "js/constructions.js": "b36c6011870a8c43",
 "js/diagram.js": "76812246e2edb862",
 "js/figure.js": "e9959c8993cf31a4",
 "js/geometry.js": "05be4c2154d60381",
 "js/i18n.js": "23879a7fa363cb49",
 "js/lang/bn.js": "b9469ac7272b140c",
 "js/lang/gu.js": "7d01bdbad9031d49",
 "js/lang/hi.js": "d1a9b43c537f6a85",
 "js/lang/kn.js": "28ef87fe70186842",
 "js/lang/mr.js": "672f9d9ff36eb13f",
 "js/lang/ta.js": "cfdae79dd35bca69",
 "js/lang/te.js": "d416b3689b7aa2b8",
 "js/menu.js": "f224286a438958bd",
 "js/photo.js": "097f8228c42c6f37",
 "js/player.js": "dd729a1e76590960",
 "js/reader.js": "2b71b013e3474397",
 "js/solve/area.js": "4ac4a415ebd817fd",
 "js/solve/circle.js": "78c06d8f040db6dd",
 "js/solve/circle2.js": "c50dd1858adcc406",
 "js/solve/coordinate.js": "bd322d892bb6b0fd",
 "js/solve/core.js": "2ab0dd222bddf083",
 "js/solve/mensuration-more.js": "e74bf1541e1d2ab1",
 "js/solve/mensuration.js": "9733cb0ae11a4f90",
 "js/solve/presets.js": "2c5f80c617db56a6",
 "js/solve/proof-circle.js": "64480688d337a70d",
 "js/solve/proof-sim.js": "b00452614ac77a47",
 "js/solve/proof.js": "29782ad9447a1218",
 "js/solve/pythagoras.js": "386686a313d134a7",
 "js/solve/ratio.js": "a4fa322f24288504",
 "js/solve/read-area.js": "53181f66488c6c94",
 "js/solve/read-circle.js": "3766e8ef6723f4c7",
 "js/solve/read-circle2.js": "8527f0468ef168d0",
 "js/solve/read-coordinate.js": "4c57c466038c3ff2",
 "js/solve/read-mensuration-more.js": "0dd82c93fa638d36",
 "js/solve/read-mensuration.js": "514bb4e6a42dde0b",
 "js/solve/read-proof-circle.js": "214dc519ecd09fa7",
 "js/solve/read-proof.js": "9e9b19a30532b6ea",
 "js/solve/read-pythagoras.js": "bdaeb503ab83bf63",
 "js/solve/read-ratio.js": "ced72791669e636b",
 "js/solve/read-similarity.js": "60f71472003acb71",
 "js/solve/read-trig.js": "f55d5f5462b8b1f4",
 "js/solve/read.js": "82a01acf55c0cca9",
 "js/solve/show.js": "44ebab7627cd1171",
 "js/solve/similarity.js": "f3714b47cfd668cb",
 "js/solve/theorem-circle.js": "62b14fb6fc1470a0",
 "js/solve/theorem-sim.js": "a748edd81f3df9c9",
 "js/solve/theorem.js": "b64135592475abb0",
 "js/solve/trig-heights.js": "70a8ce29376536f6",
 "js/solve/trig-math.js": "34318a6f9cfe29c6",
 "js/solve/trig-more.js": "84ae97053f368e2b",
 "js/solve/trig.js": "d4ddccb1b44accf2",
 "js/steps.js": "6d5d2e303d0ac4b2",
 "js/voice.js": "ff05853e16f0af55",
 "manifest.webmanifest": "31478bf1c0643fbd",
 "menu.css": "538eb88759e018db",
 "premium.css": "be5edbc0c321fcae",
 "solve.css": "711967e9f839e75b",
 "style.css": "8a9d5fdb22e9b2d9"
};
/* stamp:end */
const PREFIX = "geometry-studio", CACHE = PREFIX + "-" + VERSION;
const at = file => new URL(file, self.registration.scope).href;

async function mark(res) {
  const sum = await crypto.subtle.digest("SHA-256", await res.arrayBuffer());
  return [...new Uint8Array(sum)].slice(0, 8).map(b => b.toString(16).padStart(2, "0")).join("");
}
/* one file, exactly as this version has it: from the copy already on the device if it has not changed */
async function fetchFile(file, hash) {
  const right = async res => res && res.ok && !res.redirected && await mark(res.clone()) === hash;
  const old = await caches.match(at(file), { ignoreVary: true });
  if (await right(old)) return old;
  const res = await fetch(at(file), { cache: "no-cache" });
  if (await right(res)) return res;
  /* the server can hand out the previous copy for a few minutes: ask again under a fresh name */
  const again = await fetch(at(file) + "?v=" + hash, { cache: "reload" });
  if (await right(again)) return again;
  throw new Error(file + " is not the file this version expects");
}
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE)
    .then(cache => Promise.all(Object.entries(FILES).map(([file, hash]) => fetchFile(file, hash).then(res => cache.put(at(file), res)))))
    .then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url), home = new URL(self.registration.scope);
  if (e.request.method !== "GET" || url.origin !== home.origin || !url.pathname.startsWith(home.pathname)) return;
  const file = url.pathname.slice(home.pathname.length) || "index.html";
  if (!Object.prototype.hasOwnProperty.call(FILES, file)) return; // not part of the app
  e.respondWith(caches.open(CACHE).then(cache => cache.match(at(file), { ignoreVary: true })).then(hit => hit || fetch(e.request)));
});
