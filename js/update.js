/* Updates made visible: how much of a new version has arrived, the restart into it, and what changed.
   sw.js does the fetching; it says how far it is, and which version it is. */
(function () {
"use strict";
const I = window.I18N, T = I.T, $ = id => document.getElementById(id);
/* what changed, told once on each device: change `id`, `date` and `items` with each release worth telling about */
const NEWS = {
  id: "2026-12-25-3", date: [2026, 11, 25],
  items: () => [
    T`The Problem solver has a new Word problems tab.`,
    T`27 new kinds of word problems can be solved, such as lamp posts, broken trees, wheels, tents and water tanks.`,
    T`Two wrong answers are fixed: a ladder's angle with the wall, and one kind of shadow question.`,
    T`You can tap Update now for a new version, or turn on automatic updates in Settings.`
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
/* the new version waits on the device until it is tapped for, or at once on opening if that is switched on */
let reg = null, applying = false, taken = null, offered = false, wanted = false;
const opened = Date.now();
let touched = false;
const auto = () => read("gs-auto") === "on";
const justOpened = () => Date.now() - opened < 20000;
const typing = () => /^(TEXTAREA|INPUT|SELECT)$/.test((document.activeElement || {}).tagName || "");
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
  $("autoRow").hidden = !hosted;
  $("autoUpdate").checked = auto();
  $("showNews").textContent = T`What's new`;
  const meter = $("verBar");
  meter.hidden = state !== "loading";
  meter.firstElementChild.style.width = percent() + "%";
  pill();
}
function pill() {
  let bar = $("update");
  if (restarting || $("offer") || (state !== "loading" && state !== "ready")) { if (bar) bar.remove(); return; }
  if (!bar) {
    bar = make("div", { id: "update" }, make("span"), make("button", { type: "button", onclick: apply }), make("div", { className: "meter" }, make("i")));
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
/* a short picture of the restart, so it is not taken for a blink; then the new version opens.
   With `swapping`, it also waits until the new version has taken over from the old one */
function restart(swapping) {
  if (restarting) return;
  restarting = true; pill();
  for (const id of ["offer", "news"]) if ($(id)) $(id).remove();
  const pause = new Promise(ok => setTimeout(ok, calm.matches ? 0 : 1300));
  const swap = swapping === true ? new Promise(ok => { taken = ok; setTimeout(ok, 8000); }) : null;
  Promise.all([pause, swap]).then(() => location.reload());
  if (calm.matches) return;
  const screen = make("div", { id: "restart" },
    drawn("compass", `<circle class="ring" cx="32" cy="32" r="24"/><g class="arm"><path d="M32 32 56 32"/><circle cx="56" cy="32" r="3"/></g><circle class="pin" cx="32" cy="32" r="3"/>`),
    make("p", { textContent: T`Updating…` }), make("div", { className: "meter" }, make("i")));
  screen.setAttribute("role", "status");
  document.body.append(screen);
  addEventListener("pageshow", e => { if (e.persisted) screen.remove(); });
}
/* the Update button: the version that has been waiting takes over, and the app opens on it */
function apply() {
  if (restarting) return;
  const next = reg && reg.waiting;
  if (!next) return restart(); // it is already in place: only the app has to open again
  applying = true;
  restart(true);
  next.postMessage("apply");
}
/* a new version is on the device. It is offered in a box while the app has only just opened, or when
   it was asked for; otherwise the small bar offers it, so nothing lands on top of work in hand */
function ready() {
  set("ready");
  if (wanted || (!offered && justOpened() && !typing())) offer();
  wanted = false;
}
function offer() {
  if ($("offer") || $("news") || restarting || !window.HTMLDialogElement) return;
  offered = true;
  const close = () => { box.close(); box.remove(); pill(); };
  const box = make("dialog", { id: "offer" },
    drawn("arrow", `<circle cx="32" cy="32" r="28"/><path d="M32 45V20M21 31l11-11 11 11"/>`),
    make("h2", { textContent: T`A new version is ready.` }),
    make("p", { textContent: T`Tap to update. Your settings stay as they are.` }),
    make("button", { type: "button", className: "now", textContent: T`Update now`, onclick: () => { close(); apply(); } }),
    make("button", { type: "button", className: "later", textContent: T`Later`, onclick: close }));
  box.addEventListener("cancel", () => setTimeout(() => { box.remove(); pill(); }));
  document.body.append(box);
  box.tabIndex = -1;
  box.showModal();
  box.focus();
  pill(); // the small bar waits while the box is up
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
  if (state === "ready") return apply();
  set("checking");
  const shown = new Promise(ok => setTimeout(ok, 700)); // long enough to be seen
  try {
    if (navigator.onLine === false) throw new Error("offline");
    const found = await navigator.serviceWorker.getRegistration();
    wanted = true;
    await found.update();
    await shown;
    if (state !== "checking") return;
    if (found.waiting) ready();
    else if (found.installing) set("loading");
    else { wanted = false; set("latest"); }
  } catch (e) { await shown; if (state === "checking") set("offline"); }
}
/* called once the app is on the screen in the chosen language */
function start() {
  if (started) return;
  started = true;
  $("checkUpdate").onclick = check;
  $("showNews").onclick = () => showNews(false);
  $("autoUpdate").onchange = e => {
    write("gs-auto", e.target.checked ? "on" : "off");
    if (e.target.checked && state === "ready") apply();
  };
  words();
  if (returning && read("gs-news") !== NEWS.id) { told = true; showNews(true); }
  write("gs-news", NEWS.id);
  askVersion();
}

/* sw.js keeps the whole app on the device, so it opens at once. A newer version is fetched in the
   background and then waits. With "update automatically" on, it takes over if the app has only just
   opened and nothing has been touched; otherwise it is offered with an Update button */
if (hosted) {
  const workers = navigator.serviceWorker;
  let had = !!workers.controller;
  for (const kind of ["pointerdown", "keydown"]) addEventListener(kind, () => { touched = true; }, { once: true, capture: true, passive: true });
  const waiting = () => {
    if (!had || restarting || !reg.waiting) return;
    if (auto() && !touched && justOpened()) apply(); else ready();
  };
  workers.addEventListener("message", e => {
    if (!had || !e.data || e.data.type !== "progress") return; // the first copy being saved is not an update
    done = e.data.done; total = e.data.total;
    if (state !== "ready") set("loading");
  });
  workers.addEventListener("controllerchange", () => {
    if (!had) { had = true; askVersion(); return; } // the first copy being saved, not a newer one
    if (applying) { if (taken) taken(); return; }
    /* it took over from somewhere else, for instance another open tab */
    if (!touched && justOpened()) restart(); else ready();
  });
  const register = () => workers.register("sw.js", { updateViaCache: "none" }).then(found => {
    reg = found;
    const watch = worker => {
      if (!worker || !had) return;
      if (state !== "ready") set("loading");
      worker.addEventListener("statechange", () => {
        if (worker.state === "installed") setTimeout(waiting, 400); // one that takes over by itself has done so by now
        if (worker.state === "redundant" && state === "loading" && !reg.installing && !reg.waiting) set("failed");
      });
    };
    watch(reg.installing);
    waiting(); // fetched earlier and not yet tapped for
    reg.addEventListener("updatefound", () => watch(reg.installing));
    reg.update().catch(() => {}); // ask at once, not when the browser gets round to it
    document.addEventListener("visibilitychange", () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => {});
  if (document.readyState === "complete") register(); else addEventListener("load", register, { once: true });
}
window.Updates = { start, words };
})();
