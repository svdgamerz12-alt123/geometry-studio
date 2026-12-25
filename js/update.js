/* Updates made visible: how much of a new version has arrived, the restart into it, and what changed.
   sw.js does the fetching; it says how far it is, and which version it is. */
(function () {
"use strict";
const I = window.I18N, T = I.T, $ = id => document.getElementById(id);
/* what changed, told once on each device: change `id`, `date` and `items` with each release worth telling about */
const NEWS = {
  id: "2026-12-25-2", date: [2026, 11, 25],
  items: () => [
    T`At least 16 new preset questions for each of the 7 chapters.`,
    T`More kinds of geometry problems can be solved now.`,
    T`Typed questions are understood in more wordings.`,
    T`Tangents at the ends of a diameter or a chord are now handled correctly.`
  ]
};
const read = key => { try { return localStorage.getItem(key); } catch (e) { return null; } };
const write = (key, value) => { try { localStorage.setItem(key, value); } catch (e) { /* storage is optional */ } };
const returning = read("gs-settings") !== null; // asked before the app saves anything: used on this device before?
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const hosted = !window.claude && "serviceWorker" in navigator && location.protocol === "https:";
const make = (tag, props, ...inside) => { const el = Object.assign(document.createElement(tag), props); el.append(...inside); return el; };
const drawn = (cls, shapes) => { const box = make("span", { className: cls }); box.setAttribute("aria-hidden", "true"); box.innerHTML = `<svg viewBox="0 0 64 64">${shapes}</svg>`; return box; };
const day = () => new Date(...NEWS.date).toLocaleDateString(I.lang + "-IN", { day: "numeric", month: "long", year: "numeric" });

/* idle · checking · loading · ready · latest · offline · failed */
let state = "idle", done = 0, total = 0, restarting = false, told = false, started = false;
const percent = () => total ? Math.round(done / total * 100) : 0;
function set(next) { state = next; words(); }

/* the line in Settings and, while a new version is on its way, the small bar at the foot of the screen */
function words() {
  const line = $("verLine");
  if (!line) return;
  const version = T`Version of ${day()}`;
  line.textContent = state === "checking" ? T`Checking…` : state === "loading" ? T`Downloading update… ${percent()}%`
    : state === "ready" ? T`A new version is ready.` : state === "latest" ? "✓ " + T`You have the latest version.` + " " + version
    : state === "offline" ? T`Could not check. Connect to the internet and try again.`
    : state === "failed" ? T`The update did not finish. The app will try again.` : version;
  line.dataset.state = state;
  const button = $("checkUpdate");
  button.hidden = !hosted;
  button.textContent = state === "ready" ? T`Update` : T`Check for update`;
  button.disabled = state === "checking" || state === "loading";
  button.classList.toggle("go", state === "ready");
  $("showNews").textContent = T`What's new`;
  const meter = $("verBar");
  meter.hidden = state !== "loading";
  meter.firstElementChild.style.width = percent() + "%";
  pill();
}
function pill() {
  let bar = $("update");
  if (restarting || (state !== "loading" && state !== "ready")) { if (bar) bar.remove(); return; }
  if (!bar) {
    bar = make("div", { id: "update" }, make("span"), make("button", { type: "button", onclick: restart }), make("div", { className: "meter" }, make("i")));
    bar.setAttribute("role", "status");
    document.body.append(bar);
  }
  const [text, button, meter] = bar.children;
  bar.dataset.state = state;
  text.textContent = state === "ready" ? T`A new version is ready.` : T`Downloading update… ${percent()}%`;
  button.textContent = T`Update`; button.hidden = state !== "ready";
  meter.hidden = state !== "loading";
  meter.firstElementChild.style.width = percent() + "%";
}
/* a short picture of the restart, so it is not taken for a blink; then the new version opens */
function restart() {
  if (restarting) return;
  restarting = true; pill();
  if (calm.matches) return location.reload();
  const screen = make("div", { id: "restart" },
    drawn("compass", `<circle class="ring" cx="32" cy="32" r="24"/><g class="arm"><path d="M32 32 56 32"/><circle cx="56" cy="32" r="3"/></g><circle class="pin" cx="32" cy="32" r="3"/>`),
    make("p", { textContent: T`Updating…` }), make("div", { className: "meter" }, make("i")));
  screen.setAttribute("role", "status");
  document.body.append(screen);
  setTimeout(() => location.reload(), 1300);
  addEventListener("pageshow", e => { if (e.persisted) screen.remove(); });
}
/* "the app is updated" after a new version, or the same list again from Settings */
function showNews(updated) {
  if ($("news") || !window.HTMLDialogElement) return;
  const list = make("ul", {}, ...NEWS.items().map((text, i) => { const li = make("li", { textContent: text }); li.style.setProperty("--i", i); return li; }));
  const close = () => { box.close(); box.remove(); };
  const box = make("dialog", { id: "news" },
    drawn("tick", `<circle cx="32" cy="32" r="28"/><path d="M19 33l9 9 17-19"/>`),
    make("h2", { textContent: updated ? T`The app is updated` : T`What's new` }), make("p", { textContent: day() }), list,
    make("button", { type: "button", textContent: T`Got it`, onclick: close }));
  box.addEventListener("cancel", () => setTimeout(() => box.remove()));
  document.body.append(box);
  box.tabIndex = -1;
  box.showModal();
  box.focus(); // no ring on the button until a key asks for one
}
function toast(text) {
  const note = make("div", { id: "toast", textContent: "✓ " + text });
  note.setAttribute("role", "status");
  document.body.append(note);
  setTimeout(() => note.remove(), 4200);
}
/* which version is running: if it is not the one seen last time, say so */
function askVersion() {
  const worker = hosted && navigator.serviceWorker.controller;
  if (!worker) return;
  const channel = new MessageChannel();
  channel.port1.onmessage = e => {
    const before = read("gs-version");
    if (before && before !== e.data && !told) { told = true; toast(T`The app is updated`); }
    write("gs-version", e.data);
  };
  worker.postMessage("version", [channel.port2]);
}
async function check() {
  if (state === "ready") return restart();
  set("checking");
  const shown = new Promise(ok => setTimeout(ok, 700)); // long enough to be seen
  try {
    if (navigator.onLine === false) throw new Error("offline");
    const reg = await navigator.serviceWorker.getRegistration();
    await reg.update();
    await shown;
    if (state === "checking") set(reg.installing || reg.waiting ? "loading" : "latest");
  } catch (e) { await shown; if (state === "checking") set("offline"); }
}
/* called once the app is on the screen in the chosen language */
function start() {
  if (started) return;
  started = true;
  $("checkUpdate").onclick = check;
  $("showNews").onclick = () => showNews(false);
  words();
  if (returning && read("gs-news") !== NEWS.id) { told = true; showNews(true); }
  write("gs-news", NEWS.id);
  askVersion();
}

/* sw.js keeps the whole app on the device, so it opens at once. A newer version is fetched in the
   background; if the app has only just opened and nothing has been touched it starts again on it,
   otherwise a small bar offers it */
if (hosted) {
  const workers = navigator.serviceWorker, opened = Date.now();
  let had = !!workers.controller, touched = false;
  for (const kind of ["pointerdown", "keydown"]) addEventListener(kind, () => { touched = true; }, { once: true, capture: true, passive: true });
  workers.addEventListener("message", e => {
    if (!had || !e.data || e.data.type !== "progress") return; // the first copy being saved is not an update
    done = e.data.done; total = e.data.total;
    if (state !== "ready") set("loading");
  });
  workers.addEventListener("controllerchange", () => {
    if (!had) { had = true; askVersion(); return; } // the first copy being saved, not a newer one
    if (!touched && Date.now() - opened < 8000) restart(); else set("ready");
  });
  const register = () => workers.register("sw.js", { updateViaCache: "none" }).then(reg => {
    const watch = worker => {
      if (!worker || !had) return;
      if (state !== "ready") set("loading");
      worker.addEventListener("statechange", () => { if (worker.state === "redundant" && state === "loading") set("failed"); });
    };
    watch(reg.installing);
    reg.addEventListener("updatefound", () => watch(reg.installing));
    reg.update().catch(() => {}); // ask at once, not when the browser gets round to it
    document.addEventListener("visibilitychange", () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => {});
  if (document.readyState === "complete") register(); else addEventListener("load", register, { once: true });
}
window.Updates = { start, words };
})();
