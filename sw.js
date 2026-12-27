/* Keeps the whole app on the device: it opens at once, asks the server for nothing, and works without internet.
   A new version is noticed by this file changing. It is downloaded only when asked for: by the Update button,
   or by the page itself if "update automatically" is on. Until then the version on the device is served.
   node tools/stamp.js rewrites the list below whenever a file of the app changes. */
/* stamp:start */
const VERSION = "dc40ca9a9d20";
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
 "hologram.css": "581a40f6062bf127",
 "icons/icon-192.png": "637ffca6be974aef",
 "icons/icon-512.png": "ea498df221ff31ff",
 "index.html": "d7c8a9805ab4309a",
 "js/app.js": "252e624be4d6a8c4",
 "js/clean.js": "05b30a2275b32876",
 "js/constructions.js": "89bde73a2f1140d2",
 "js/diagram.js": "600e59c6124f322c",
 "js/figure.js": "28722371865e678e",
 "js/find-worker.js": "93903526321c4926",
 "js/find.js": "099f3f39e38bf1c2",
 "js/geometry.js": "05be4c2154d60381",
 "js/hold.js": "ad3fa6a1b3117353",
 "js/hologram.js": "86842522d50517a9",
 "js/hologram3d.js": "65d0a08880820269",
 "js/i18n.js": "23879a7fa363cb49",
 "js/lang/bn.js": "b5b99797ec1bb5dc",
 "js/lang/gu.js": "f1fd792c960652ab",
 "js/lang/hi.js": "d72dbf7459935940",
 "js/lang/kn.js": "afe08a4316d28918",
 "js/lang/mr.js": "e3cc15b2002a157b",
 "js/lang/ta.js": "6e4c5ab3ec5a0362",
 "js/lang/te.js": "8325fd334da723e6",
 "js/menu.js": "a7ce09848d7e0e9f",
 "js/photo.js": "3b1b9f7e282a3d05",
 "js/player.js": "6a442f8bb2de7ddc",
 "js/presets-construct.js": "f33f29a64237372a",
 "js/reader.js": "2de40c1ea5066e0f",
 "js/solve/area.js": "4545d9724567dc76",
 "js/solve/circle.js": "3103646f15a4faba",
 "js/solve/circle2.js": "f609dc3f5959db7d",
 "js/solve/coordinate.js": "888d5118d7656e58",
 "js/solve/core.js": "b9827f0a901dbcfc",
 "js/solve/extra.js": "dca6bd0ae530e904",
 "js/solve/mensuration-more.js": "c7a803abc00dd580",
 "js/solve/mensuration.js": "82b6c9e13a59eb3d",
 "js/solve/presets.js": "2706047a3755ed55",
 "js/solve/proof-circle.js": "3a306b2b0a93c392",
 "js/solve/proof-sim.js": "5d42b9882ddecd4b",
 "js/solve/proof.js": "d8f97abc28aeab67",
 "js/solve/pythagoras.js": "3567d4035e8f35ed",
 "js/solve/ratio.js": "fec513e6c5ea3798",
 "js/solve/read-area.js": "53181f66488c6c94",
 "js/solve/read-circle.js": "3766e8ef6723f4c7",
 "js/solve/read-circle2.js": "0663cc2753da647f",
 "js/solve/read-coordinate.js": "efb59dbb0f3f7771",
 "js/solve/read-extra.js": "9b7daa551e4e8e6a",
 "js/solve/read-mensuration-more.js": "68965646ab3086c9",
 "js/solve/read-mensuration.js": "1dad8b11ca94c4c2",
 "js/solve/read-proof-circle.js": "9c9ecf5b5d4faf67",
 "js/solve/read-proof.js": "e932ba4468ef6dc7",
 "js/solve/read-pythagoras.js": "789967d47b414d6b",
 "js/solve/read-ratio.js": "e5718aaa8264d43d",
 "js/solve/read-similarity.js": "29c0fff75931be01",
 "js/solve/read-trig.js": "ea4e64adf8d70973",
 "js/solve/read-word.js": "3010982b9bf654f7",
 "js/solve/read.js": "a5295334fabdfa52",
 "js/solve/show.js": "e800d2ae34ed292c",
 "js/solve/similarity.js": "dabf6a2bff08c534",
 "js/solve/theorem-circle.js": "2e602c5a5bf90649",
 "js/solve/theorem-sim.js": "a748edd81f3df9c9",
 "js/solve/theorem.js": "b64135592475abb0",
 "js/solve/trig-heights.js": "ead4ddb790566fa8",
 "js/solve/trig-math.js": "34318a6f9cfe29c6",
 "js/solve/trig-more.js": "c7185ecc8d98743b",
 "js/solve/trig.js": "d4ddccb1b44accf2",
 "js/solve/word.js": "9ad72174a69ea0e6",
 "js/steps.js": "cf4ce20386ce48d5",
 "js/trace.js": "e522ec5cc38fefd2",
 "js/track.js": "a63d2660fb066d7b",
 "js/update.js": "85fa96c48222985f",
 "js/voice.js": "3c55ca745decd666",
 "manifest.webmanifest": "31478bf1c0643fbd",
 "menu.css": "538eb88759e018db",
 "premium.css": "1adf5b10c92db534",
 "solve.css": "c5ea707a72e0a72f",
 "style.css": "06cb42170af5e586",
 "update.css": "f262f9312a3422b5"
};
/* stamp:end */
const PREFIX = "geometry-studio", CACHE = PREFIX + "-" + VERSION;
const META = "gs-meta"; // remembers which copy is in use; named apart, so that older versions of this file leave it alone
const at = file => new URL(file, self.registration.scope).href;
const NOTE = "waits-for-update-button"; // put into a copy once all of it is there
const ASKS = "asks-before-download"; // put beside it once the page of that copy can offer an update by itself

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
/* the copies of the app on this device, oldest first */
const copies = async () => (await caches.keys()).filter(k => k.startsWith(PREFIX + "-"));
const complete = async name => !!(await (await caches.open(name)).match(at(NOTE)));
/* the copy in use */
let using = null;
function serving() {
  if (!using) using = caches.open(META).then(c => c.match(at("serving"))).then(note => note && note.text())
    .then(async name => name && await caches.has(name) ? name : CACHE);
  return using;
}
async function serve(name) {
  await (await caches.open(META)).put(at("serving"), new Response(name));
  using = Promise.resolve(name);
}
/* all of this version, into its own copy; asked twice, it is fetched once */
let fetching = null;
function download() {
  if (!fetching) fetching = (async () => {
    const files = Object.entries(FILES), cache = await caches.open(CACHE);
    let done = 0;
    await Promise.all(files.map(async ([file, hash]) => {
      await cache.put(at(file), await fetchFile(file, hash));
      await tell({ type: "progress", done: ++done, total: files.length });
    }));
    await cache.put(at(NOTE), new Response("1"));
    await cache.put(at(ASKS), new Response("1"));
  })().finally(() => { fetching = null; });
  return fetching;
}
/* the Update button */
async function update() {
  try {
    await download();
    await serve(CACHE);
    await tell({ type: "applied" });
    await self.skipWaiting();
  } catch (e) { await tell({ type: "failed" }); }
}
/* A copy saved by the earlier kind of worker has a page that forgets the offer once this file is in charge.
   Only the small part that does the offering is replaced in it, so that it asks again; the update itself
   stays on the server until it is tapped for */
async function teach() {
  const used = await serving();
  if (used === CACHE) return;
  const cache = await caches.open(used);
  if (await cache.match(at(ASKS))) return;
  try {
    const parts = ["js/update.js", "update.css"];
    const got = await Promise.all(parts.map(file => fetchFile(file, FILES[file])));
    await Promise.all(parts.map((file, i) => cache.put(at(file), got[i])));
    await cache.put(at(ASKS), new Response("1"));
  } catch (e) { /* no internet: it stays as it is, and is tried again */ }
}
self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const older = (await copies()).filter(k => k !== CACHE), whole = [];
    for (const k of older) if (await complete(k)) whole.push(k);
    if (!whole.length) {
      /* the first copy on this device, or one from before the Update button, which knows nothing of
         waiting: everything is saved now, and it takes over */
      await download();
      await serve(CACHE);
      if (older.length) await self.skipWaiting();
      return;
    }
    /* an update: nothing is fetched until it is asked for */
    if (!whole.includes(await serving())) await serve(whole[whole.length - 1]);
  })());
});
self.addEventListener("message", e => {
  const reply = what => e.waitUntil(serving().then(name => e.ports[0].postMessage(what(name))));
  if (e.data === "apply") e.waitUntil(update());
  else if (e.data === "version" && e.ports[0]) { reply(name => name.slice(PREFIX.length + 1)); e.waitUntil(teach()); }
  else if (e.data === "pending" && e.ports[0]) reply(name => name !== CACHE);
});
/* this file can take charge without a tap, once the app has been closed: the copy in use stays */
self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    await teach();
    const used = await serving();
    for (const k of await copies()) if (k !== used && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url), home = new URL(self.registration.scope);
  if (e.request.method !== "GET" || url.origin !== home.origin || !url.pathname.startsWith(home.pathname)) return;
  const file = url.pathname.slice(home.pathname.length) || "index.html";
  e.respondWith(serving().then(name => caches.open(name)).then(cache => cache.match(at(file), { ignoreVary: true })).then(hit => hit || fetch(e.request)));
});
