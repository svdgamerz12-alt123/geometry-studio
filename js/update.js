/* Updates made visible: the offer of a new version, its download once that is tapped for, the restart into
   it, and what changed. sw.js does the fetching; it says how far it is, and which version it is. */
(function () {
"use strict";
const I = window.I18N, T = I.T, $ = id => document.getElementById(id);
/* what changed, told once on each device: change `id`, `date` and `items` with each release worth telling about */
const NEWS = {
  id: "2026-12-27-4", date: [2026, 11, 27],
  items: () => [
    T`The hologram now finds your own drawing and sits on it by itself, so its lengths match yours.`,
    T`Move the phone or pick it up again, and the hologram looks for your drawing and goes back to it.`,
    T`A cloth or a table is no longer taken for your page.`,
    T`A new ⟳ button turns the whole hologram screen, letters and words, to face you.`,
    T`Small bug fixes.`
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
/* a new version is downloaded when it is tapped for, or at once on opening if that is switched on.
   `stale`: the worker in charge has not downloaded its own version yet */
let reg = null, applying = false, taken = null, applied = null, offered = false, wanted = false, stale = false, heard = 0;
const opened = Date.now();
let touched = false;
const auto = () => read("gs-auto") === "on";
const justOpened = () => Date.now() - opened < 20000;
const typing = () => /^(TEXTAREA|INPUT|SELECT)$/.test((document.activeElement || {}).tagName || "");
const percent = () => total ? Math.round(done / total * 100) : 0;
function set(next) { state = next; words(); }

/* the line in Settings and, while a new version waits, the small bar at the foot of the screen */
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
  if (restarting || $("offer") || state !== "ready") { if (bar) bar.remove(); return; }
  if (!bar) {
    bar = make("div", { id: "update" }, make("span"), make("button", { type: "button", onclick: apply }));
    bar.setAttribute("role", "status");
    document.body.append(bar);
  }
  const [text, button] = bar.children;
  bar.dataset.state = state;
  text.textContent = T`A new version is ready.`;
  button.textContent = T`Update`;
}
/* the screen that covers the app while it updates */
function cover(message) {
  restarting = true; pill();
  for (const id of ["offer", "news", "toast"]) if ($(id)) $(id).remove();
  const text = make("p", { textContent: message }), bar = make("i");
  const screen = make("div", { id: "restart" },
    drawn("compass", `<circle class="ring" cx="32" cy="32" r="24"/><g class="arm"><path d="M32 32 56 32"/><circle cx="56" cy="32" r="3"/></g><circle class="pin" cx="32" cy="32" r="3"/>`),
    text, make("div", { className: "meter" }, bar));
  screen.setAttribute("role", "status");
  document.body.append(screen);
  addEventListener("pageshow", e => { if (e.persisted) screen.remove(); });
  return { screen, text, bar };
}
/* the new version is already in place: a short picture of the restart, so it is not taken for a blink */
function restart() {
  if (restarting) return;
  if (!calm.matches) cover(T`Updating…`); else restarting = true;
  setTimeout(() => location.reload(), calm.matches ? 0 : 1300);
}
/* Update now: the download, shown as it arrives, then the restart into it */
function fetchAndRestart(worker) {
  const takesOver = worker === reg.waiting; // it has to take charge before the app opens again
  const swapped = new Promise(ok => { taken = ok; });
  let arrived = false;
  applied = () => { arrived = true; };
  swapped.then(applied);
  done = 0; total = 0; applying = true;
  set("loading");
  const view = cover(T`Downloading update… ${0}%`);
  view.screen.classList.add("fetching");
  const began = Date.now();
  heard = began;
  const stop = () => { clearInterval(timer); applied = null; };
  const failed = () => {
    stop();
    view.screen.remove();
    restarting = false; applying = false; wanted = false;
    set("ready");
    toast(T`The update did not finish. The app will try again.`, "");
    reg.update().catch(() => {});
  };
  const timer = setInterval(() => {
    if (!applying) return failed(); // the worker said it could not
    /* never ahead of what has arrived, and never so fast that it cannot be seen */
    const seen = Math.floor(Math.min(arrived ? 100 : percent(), calm.matches ? 100 : (Date.now() - began) / 16));
    view.text.textContent = T`Downloading update… ${seen}%`;
    view.bar.style.width = seen + "%";
    if (arrived && seen >= 100) {
      stop();
      view.text.textContent = T`Updating…`;
      const wait = takesOver ? Promise.race([swapped, new Promise(ok => setTimeout(ok, 8000))]) : Promise.resolve();
      wait.then(() => setTimeout(() => location.reload(), 500));
    } else if (!arrived && Date.now() - heard > 45000) failed();
  }, 80);
  worker.postMessage("apply");
}
/* the Update button */
function apply() {
  if (restarting) return;
  const next = reg && (reg.waiting || (stale && navigator.serviceWorker.controller));
  if (!next) return restart(); // it is already in place: only the app has to open again
  fetchAndRestart(next);
}
/* a new version can be had. It is offered in a box while the app has only just opened, or when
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
function toast(text, sign = "✓ ") {
  const note = make("div", { id: "toast", textContent: sign + text });
  note.setAttribute("role", "status");
  document.body.append(note);
  setTimeout(() => note.remove(), 4200);
}
function ask(worker, what, then) {
  const channel = new MessageChannel();
  channel.port1.onmessage = e => then(e.data);
  worker.postMessage(what, [channel.port2]);
}
/* which version is running: if it is not the one seen last time, say so */
function askVersion() {
  const worker = hosted && navigator.serviceWorker.controller;
  if (!worker) return;
  ask(worker, "version", version => {
    const before = read("gs-version");
    if (before && before !== version && !told) { told = true; toast(T`The app is updated`); }
    write("gs-version", version);
  });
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
    if (found.waiting || stale) ready();
    else if (!found.installing) { wanted = false; set("latest"); } // one installing is offered when it is in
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
  /* what's new is told once this version is really the one running, not while it is only offered */
  let welcomed = false;
  const welcome = () => {
    if (welcomed) return;
    welcomed = true;
    if (returning && read("gs-news") !== NEWS.id) { told = true; showNews(true); }
    write("gs-news", NEWS.id);
    askVersion();
  };
  const worker = hosted && navigator.serviceWorker.controller;
  if (!worker) return welcome();
  const slow = setTimeout(welcome, 1500);
  ask(worker, "pending", yes => { clearTimeout(slow); if (!yes) welcome(); });
}

/* sw.js keeps the whole app on the device, so it opens at once. A newer version is only noticed: nothing
   of it is downloaded until it is asked for. With "update automatically" on, that is done by itself if the
   app has only just opened and nothing has been touched; otherwise it is offered with an Update button */
if (hosted) {
  const workers = navigator.serviceWorker;
  let had = !!workers.controller;
  for (const kind of ["pointerdown", "keydown"]) addEventListener(kind, () => { touched = true; }, { once: true, capture: true, passive: true });
  const waiting = () => {
    if (!had || restarting || !(reg.waiting || stale)) return;
    if (auto() && !touched && justOpened()) apply(); else ready();
  };
  workers.addEventListener("message", e => {
    if (!applying || !e.data) return; // only a download that was asked for here is shown
    heard = Date.now();
    if (e.data.type === "progress") { done = e.data.done; total = e.data.total; words(); }
    else if (e.data.type === "applied" && applied) applied();
    else if (e.data.type === "failed") applying = false;
  });
  workers.addEventListener("controllerchange", () => {
    if (!had) { had = true; askVersion(); return; } // the first copy being saved, not a newer one
    if (applying) { if (taken) taken(); return; }
    /* a newer worker took over by itself, for instance from another open tab */
    ask(workers.controller, "pending", yes => {
      if (yes) { stale = true; waiting(); }
      else if (!touched && justOpened()) restart(); else ready();
    });
  });
  const register = () => workers.register("sw.js", { updateViaCache: "none" }).then(found => {
    reg = found;
    const watch = worker => {
      if (!worker || !had) return;
      worker.addEventListener("statechange", () => {
        if (worker.state === "installed") setTimeout(waiting, 400); // one that takes over by itself has done so by now
        if (worker.state === "redundant" && state === "checking" && !reg.installing && !reg.waiting) set("failed");
      });
    };
    watch(reg.installing);
    waiting(); // noticed earlier and not yet tapped for
    if (had) ask(workers.controller, "pending", yes => { if (yes) { stale = true; if (!reg.waiting && !reg.installing) waiting(); } });
    reg.addEventListener("updatefound", () => watch(reg.installing));
    reg.update().catch(() => {}); // ask at once, not when the browser gets round to it
    document.addEventListener("visibilitychange", () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => {});
  if (document.readyState === "complete") register(); else addEventListener("load", register, { once: true });
}
window.Updates = { start, words };
})();
