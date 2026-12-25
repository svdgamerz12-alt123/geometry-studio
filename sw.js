/* Keeps the whole app on the device: it opens at once, asks the server for nothing, and works without internet.
   A new version is noticed by this file changing; it is fetched in the background while the old one runs.
   node tools/stamp.js rewrites the list below whenever a file of the app changes. */
/* stamp:start */
const VERSION = "3247a32e1d4c";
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
 "index.html": "f42297de2162f6a4",
 "js/app.js": "96a1395c0f193771",
 "js/clean.js": "05b30a2275b32876",
 "js/constructions.js": "26f69f2c90f3290e",
 "js/diagram.js": "76812246e2edb862",
 "js/figure.js": "e9959c8993cf31a4",
 "js/geometry.js": "05be4c2154d60381",
 "js/i18n.js": "23879a7fa363cb49",
 "js/lang/bn.js": "cf90eff3a2496967",
 "js/lang/gu.js": "6d4a3d4766344632",
 "js/lang/hi.js": "0578fc2bd31ad8a5",
 "js/lang/kn.js": "a4c72ea517ae30be",
 "js/lang/mr.js": "b21bec02cdb69209",
 "js/lang/ta.js": "814143dc5cba5b04",
 "js/lang/te.js": "64389905da29e0b8",
 "js/menu.js": "a7ce09848d7e0e9f",
 "js/photo.js": "097f8228c42c6f37",
 "js/player.js": "dd729a1e76590960",
 "js/presets-construct.js": "f33f29a64237372a",
 "js/reader.js": "44c9be753865a04b",
 "js/solve/area.js": "4545d9724567dc76",
 "js/solve/circle.js": "78c06d8f040db6dd",
 "js/solve/circle2.js": "547dd22ef0ffcbe0",
 "js/solve/coordinate.js": "888d5118d7656e58",
 "js/solve/core.js": "7d03bb1a4bd702fb",
 "js/solve/extra.js": "8a4548f7850b8542",
 "js/solve/mensuration-more.js": "1e581d0f94f18f3b",
 "js/solve/mensuration.js": "addf038836f29617",
 "js/solve/presets.js": "a8138a91f3b4da30",
 "js/solve/proof-circle.js": "3a306b2b0a93c392",
 "js/solve/proof-sim.js": "5d42b9882ddecd4b",
 "js/solve/proof.js": "d8f97abc28aeab67",
 "js/solve/pythagoras.js": "b47c9c81b5d56b98",
 "js/solve/ratio.js": "fec513e6c5ea3798",
 "js/solve/read-area.js": "53181f66488c6c94",
 "js/solve/read-circle.js": "3766e8ef6723f4c7",
 "js/solve/read-circle2.js": "0663cc2753da647f",
 "js/solve/read-coordinate.js": "b9a5b9c9397e07a4",
 "js/solve/read-extra.js": "ee3002250b4d8b7f",
 "js/solve/read-mensuration-more.js": "740cd30ce7adf616",
 "js/solve/read-mensuration.js": "1dad8b11ca94c4c2",
 "js/solve/read-proof-circle.js": "9c9ecf5b5d4faf67",
 "js/solve/read-proof.js": "e932ba4468ef6dc7",
 "js/solve/read-pythagoras.js": "789967d47b414d6b",
 "js/solve/read-ratio.js": "e5718aaa8264d43d",
 "js/solve/read-similarity.js": "29c0fff75931be01",
 "js/solve/read-trig.js": "ea4e64adf8d70973",
 "js/solve/read-word.js": "65933e7538d7b002",
 "js/solve/read.js": "90d69d6098f43c00",
 "js/solve/show.js": "0ada0db12d87b8ee",
 "js/solve/similarity.js": "dabf6a2bff08c534",
 "js/solve/theorem-circle.js": "2e602c5a5bf90649",
 "js/solve/theorem-sim.js": "a748edd81f3df9c9",
 "js/solve/theorem.js": "b64135592475abb0",
 "js/solve/trig-heights.js": "284132573a4b6a41",
 "js/solve/trig-math.js": "34318a6f9cfe29c6",
 "js/solve/trig-more.js": "84ae97053f368e2b",
 "js/solve/trig.js": "d4ddccb1b44accf2",
 "js/solve/word.js": "238e9abeb21cd4c1",
 "js/steps.js": "cf4ce20386ce48d5",
 "js/update.js": "45d2f97744b8470f",
 "js/voice.js": "ff05853e16f0af55",
 "manifest.webmanifest": "31478bf1c0643fbd",
 "menu.css": "538eb88759e018db",
 "premium.css": "1adf5b10c92db534",
 "solve.css": "4e2de47219f09e19",
 "style.css": "2550461ed129153e",
 "update.css": "f291eea84f45cdf9"
};
/* stamp:end */
const PREFIX = "geometry-studio", CACHE = PREFIX + "-" + VERSION;
const at = file => new URL(file, self.registration.scope).href;
const NOTE = "waits-for-update-button";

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
/* the open app shows how much of the new version has arrived */
async function tell(message) {
  for (const page of await self.clients.matchAll({ type: "window", includeUncontrolled: true })) page.postMessage(message);
}
self.addEventListener("install", e => {
  const files = Object.entries(FILES);
  let done = 0;
  e.waitUntil(caches.open(CACHE)
    .then(cache => Promise.all(files.map(([file, hash]) => fetchFile(file, hash).then(res => cache.put(at(file), res))
      .then(() => tell({ type: "progress", done: ++done, total: files.length })))))
    .then(async () => {
      /* A new version waits for the Update button. A copy from before that button knows nothing of
         waiting, so it is replaced at once: each version leaves a note that it does know. */
      const older = (await caches.keys()).filter(k => k.startsWith(PREFIX) && k !== CACHE);
      const notes = await Promise.all(older.map(k => caches.open(k).then(c => c.match(at(NOTE)))));
      await (await caches.open(CACHE)).put(at(NOTE), new Response("1"));
      if (!notes.some(Boolean)) await self.skipWaiting();
    }));
});
self.addEventListener("message", e => {
  if (e.data === "apply") self.skipWaiting();
  else if (e.data === "version" && e.ports[0]) e.ports[0].postMessage(VERSION);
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
