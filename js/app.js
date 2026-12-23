/* The form, the controls, the settings and the written answer. */
(function () {
"use strict";
const C = window.Constructions, Voice = window.Voice, $ = id => document.getElementById(id);
const typeSel = $("type"), fields = $("fields"), error = $("error"), seek = $("seek"), playB = $("play"), poster = $("poster"), viewer = $("viewer");
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage is optional */ } }
};
const settings = Object.assign({ voice: true, voiceName: "", voiceRate: 1, subs: true, theme: "dark", size: 1, speed: 1 }, store.get("gs-settings"));
let type = null, scene = null, applied = null, shown = -2, spoken = -1;

/* ---------- step wording ---------- */
const written = () => scene.steps.slice(0, scene.done);
function heading(i) {
  const note = scene.steps[i].note;
  if (i < scene.done) return `Step ${i + 1} of ${scene.done}`;
  return note && note.kind === "bonus" ? "Extra" : "Done";
}
function narration(i) {
  const s = scene.steps[i], lead = s.note ? s.note.say + ". " : "";
  return lead + (i < scene.done ? `Step ${i + 1}. ` : "") + s.text;
}
function speakStep(i) { spoken = i; if (settings.voice) Voice.say(narration(i), settings.voiceRate, settings.voiceName); }
function hush() { Voice.stop(); spoken = -1; }

const player = window.Player($("cv"), {
  busy: () => settings.voice && Voice.busy(),
  onChange(info) {
    const s = scene.steps[info.step], note = info.started ? s.note : null;
    if (!info.started) {
      $("num").textContent = "Finished figure"; $("ttl").textContent = "Watch it being built";
      $("txt").textContent = "Press Play, or Next step to go one step at a time."; shown = -2;
    } else if (info.step !== shown) {
      shown = info.step; $("num").textContent = heading(info.step);
      $("ttl").textContent = s.title; $("txt").textContent = s.text; $("txt").parentElement.scrollTop = 0;
    }
    const badge = $("badge");
    badge.hidden = !note;
    if (note && badge.textContent !== note.text) { badge.textContent = note.text; badge.dataset.kind = note.kind; }
    if (info.playing && info.step !== spoken) speakStep(info.step);
    playB.textContent = info.playing ? "Pause" : info.started && info.t >= info.END - 0.03 ? "Replay" : "Play";
    seek.max = info.END.toFixed(2); seek.value = info.t; poster.hidden = info.started;
  }
});

/* ---------- question form ---------- */
for (const group of [...new Set(C.TYPES.map(t => t.group))]) {
  const og = document.createElement("optgroup"); og.label = group;
  for (const t of C.TYPES.filter(t => t.group === group)) og.append(new Option(t.name, t.id));
  typeSel.append(og);
}
function renderFields(values) {
  fields.textContent = "";
  for (const f of type.fields) {
    const box = document.createElement("label"); box.className = "field" + (f.type === "select" ? " wide" : ""); box.dataset.k = f.k;
    const span = document.createElement("span"); box.append(span);
    let input;
    if (f.type === "select") {
      input = document.createElement("select");
      for (const [value, label] of f.options) { const o = new Option(label, value); o.dataset.label = label; input.append(o); }
    } else {
      input = document.createElement("input");
      if (f.type === "name") { input.type = "text"; input.maxLength = f.size; input.autocapitalize = "characters"; input.spellcheck = false; }
      else { input.type = "number"; input.step = f.type === "whole" ? "1" : "any"; input.inputMode = "decimal"; }
    }
    input.id = "f_" + f.k; input.value = values[f.k]; box.append(input); fields.append(box);
  }
  relabel();
}
function read() {
  const v = {};
  for (const f of type.fields) {
    const raw = $("f_" + f.k).value.trim();
    v[f.k] = f.type === "select" ? raw : f.type === "name" ? raw.toUpperCase() : raw === "" ? NaN : Number(raw);
  }
  return v;
}
function relabel() {
  const v = read();
  for (const f of type.fields) {
    const box = fields.querySelector(`[data-k="${f.k}"]`);
    box.firstChild.textContent = C.fill(f.label, v) + (f.unit ? ` (${f.unit})` : "");
    box.hidden = !!f.show && !f.show(v);
    box.querySelectorAll("option").forEach(o => { o.textContent = C.fill(o.dataset.label, v); });
  }
}
const item = text => { const li = document.createElement("li"); li.textContent = text; return li; };
function draw(opt = {}) {
  const values = read(), out = C.run(type.id, values);
  error.textContent = out.error || "";
  if (out.error) return false;
  hush();
  scene = out.scene; applied = { id: type.id, values }; shown = -2;
  $("question").textContent = out.text;
  $("written").replaceChildren(...written().map(s => item(s.text)));
  $("why").replaceChildren(...scene.why.map(item)); $("whyBox").hidden = !scene.why.length;
  $("checks").replaceChildren(...scene.checks.map(c => {
    const li = item(`${c.label}: ${c.actual.toFixed(4)}${c.unit} ✓`); li.title = `Required ${c.expected.toFixed(4)}${c.unit}`; return li;
  }));
  $("count").textContent = `All ${scene.checks.length} measurements match.`;
  player.load(scene, opt);
  store.set("gs-question", applied);
  return true;
}
function choose(id, values) {
  type = C.TYPES.find(t => t.id === id) || C.TYPES[0];
  typeSel.value = type.id;
  renderFields(Object.assign(C.defaults(type), values));
}
typeSel.onchange = () => { choose(typeSel.value); error.textContent = ""; draw(); };
fields.addEventListener("input", relabel);
$("form").addEventListener("submit", e => {
  e.preventDefault();
  if (draw({ play: true })) viewer.scrollIntoView({ behavior: "smooth", block: "start" });
});

/* ---------- playback ---------- */
function toggle() { player.toggle(); if (!player.info().playing) hush(); }
playB.onclick = poster.onclick = toggle;
$("next").onclick = () => { hush(); player.next(); };
$("back").onclick = () => { hush(); player.back(); };
seek.oninput = () => { hush(); player.seek(+seek.value); };

/* ---------- settings ---------- */
const look = () => settings.theme === "auto" ? (matchMedia("(prefers-color-scheme: light)").matches ? "paper" : "dark") : settings.theme;
function apply() {
  const theme = look();
  document.documentElement.dataset.look = theme;
  document.documentElement.style.setProperty("--big", settings.size);
  viewer.classList.toggle("nosubs", !settings.subs);
  player.setLook(theme, +settings.size);
  player.setSpeed(+settings.speed);
  const on = settings.voice && Voice.supported, b = $("voice");
  b.textContent = !Voice.supported ? "🔇 No voice here" : on ? "🔊 Voice on" : "🔇 Voice off";
  b.setAttribute("aria-pressed", on); b.disabled = !Voice.supported;
  $("voiceNote").hidden = Voice.supported;
  for (const [id, key] of [["voiceOn", "voice"], ["subs", "subs"]]) $(id).checked = !!settings[key];
  for (const [id, key] of [["voiceRate", "voiceRate"], ["theme", "theme"], ["size", "size"], ["speed", "speed"]]) $(id).value = String(settings[key]);
  store.set("gs-settings", settings);
}
function setVoice(on) {
  settings.voice = on; apply();
  if (!on) hush();
  else if (scene && player.info().playing) speakStep(player.info().step);
  else if (Voice.supported) Voice.say("Voice is on.", settings.voiceRate, settings.voiceName);
}
$("voice").onclick = () => setVoice(!settings.voice);
$("voiceOn").onchange = e => setVoice(e.target.checked);
$("subs").onchange = e => { settings.subs = e.target.checked; apply(); };
for (const id of ["voiceRate", "theme", "size", "speed"]) $(id).onchange = e => { settings[id] = id === "theme" ? e.target.value : +e.target.value; apply(); };
function listVoices() {
  const sel = $("voiceName");
  sel.replaceChildren(new Option("Device default", ""), ...Voice.voices().map(v => new Option(`${v.name} (${v.lang})`, v.name)));
  sel.value = settings.voiceName; if (sel.selectedIndex < 0) sel.value = "";
}
$("voiceName").onchange = e => { settings.voiceName = e.target.value; apply(); Voice.say("This is the voice for your constructions.", settings.voiceRate, settings.voiceName); };
Voice.onVoices(listVoices);
matchMedia("(prefers-color-scheme: light)").addEventListener?.("change", apply);
$("openSettings").onclick = () => {
  const panel = $("settings"); panel.hidden = !panel.hidden;
  $("openSettings").setAttribute("aria-expanded", !panel.hidden);
  if (!panel.hidden) listVoices();
};
/* full screen: a page overlay everywhere, plus the browser's real full screen where it exists */
function setFull(on) {
  viewer.classList.toggle("full", on);
  $("full").textContent = on ? "✕ Close" : "⛶ Full screen";
  try {
    if (on && viewer.requestFullscreen) viewer.requestFullscreen().catch(() => {});
    else if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
  } catch (e) { /* the overlay still works */ }
}
$("full").onclick = () => setFull(!viewer.classList.contains("full"));
document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && viewer.classList.contains("full")) setFull(false); });
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && viewer.classList.contains("full")) setFull(false);
  if (/^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(e.target.tagName)) return;
  if (e.key === " ") { e.preventDefault(); toggle(); }
  if (e.key === "ArrowRight") { hush(); player.next(); }
  if (e.key === "ArrowLeft") { hush(); player.back(); }
});
document.addEventListener("visibilitychange", () => { if (document.hidden && player.info().playing) toggle(); });
$("copy").onclick = () => {
  const lines = [$("question").textContent, "", "Steps of construction:", ...written().map((s, i) => `${i + 1}. ${s.text}`)];
  navigator.clipboard.writeText(lines.join("\n")).then(() => { $("copy").textContent = "Copied"; }, () => { $("copy").textContent = "Could not copy"; });
  setTimeout(() => { $("copy").textContent = "Copy steps"; }, 2000);
};

/* ---------- install on the device and work offline (hosted copy only) ---------- */
let prompt = null;
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); prompt = e; $("install").hidden = false; });
$("install").onclick = () => { if (prompt) prompt.prompt(); $("install").hidden = true; };
if (!window.claude && "serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});

function start(data) {
  const saved = data && data.id ? data : store.get("gs-question");
  choose(saved ? saved.id : "tangent-outside", saved ? saved.values : {});
  if (!draw(data && data.started ? { t: data.t } : {})) { choose("tangent-outside", {}); draw(); }
  apply();
}
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => { const i = player.info(); return Object.assign({}, applied, { t: i.t, started: i.started }); });
if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
})();
