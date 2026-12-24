/* The form, the controls, the settings and the written answer. */
(function () {
"use strict";
const C = window.Constructions, Voice = window.Voice, I = window.I18N, T = I.T, $ = id => document.getElementById(id);
const typeSel = $("type"), fields = $("fields"), error = $("error"), seek = $("seek"), playB = $("play"), poster = $("poster"), viewer = $("viewer");
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage is optional */ } }
};
const deviceLang = () => (navigator.languages || [navigator.language || "en"]).map(l => l.slice(0, 2)).find(l => I.has(l)) || "en";
/* kept in this browser only: one person's choices never change anyone else's copy of the app */
const settings = Object.assign({ skin: "premium", voice: true, voiceName: "", voiceRate: 1, voiceLang: "", subs: true, theme: "dark", size: 1, speed: 1, lang: "", tab: "ask" }, store.get("gs-settings"));
I.set(settings.lang || deviceLang());
let type = null, scene = null, voiced = null, applied = null, shown = -2, spoken = -1;

/* ---------- the voice's own language ("" = the same as the screen) ---------- */
const voiceLang = () => settings.voiceLang && I.has(settings.voiceLang) ? settings.voiceLang : I.lang;
const aloud = fn => I.use(voiceLang(), fn);
/* the voice keeps step with the animation speed, within what still sounds clear */
const say = text => Voice.say(text, settings.voiceRate * ({ 0.5: 0.8, 1.6: 1.3, 2.5: 1.6 }[settings.speed] || 1), settings.voiceName);
/* the figure on the screen, worded again for the voice */
function revoice() {
  Voice.setLang(voiceLang());
  voiced = !scene || voiceLang() === I.lang ? scene : aloud(() => derived(C.run(applied.id, applied.values), applied.asked, voiceLang())) || scene;
}

/* a button's wording, with its little symbol set apart so a look can show its own icon instead */
function label(el, text) {
  const [, symbol, words] = /^([^\p{L}\p{N}]*)(.*)$/su.exec(text);
  const emo = document.createElement("span"); emo.className = "emo"; emo.textContent = symbol;
  el.replaceChildren(emo, words);
}

/* replay an entrance on something whose words have just changed (only the premium look draws it) */
function again(...els) { for (const el of els) { el.classList.remove("swap"); void el.offsetWidth; el.classList.add("swap"); } }
/* a ripple where a button is touched */
document.addEventListener("pointerdown", e => {
  const b = e.target.closest && e.target.closest("button");
  if (!b || b.disabled) return;
  const r = b.getBoundingClientRect();
  b.style.setProperty("--rx", e.clientX - r.left + "px"); b.style.setProperty("--ry", e.clientY - r.top + "px");
  b.classList.remove("ripple"); void b.offsetWidth; b.classList.add("ripple");
}, { passive: true });

/* ---------- step wording ---------- */
const written = () => scene.steps.slice(0, scene.done);
/* what was worked out while reading the question goes with the first step, in the language asked for */
function derived(out, asked, lang) {
  if (!asked || !out.scene) return out.scene;
  const got = I.use(lang, () => window.Reader.read(asked));
  if (got.status === "ok" && got.type === applied.id && got.notes && got.notes.length) {
    const first = out.scene.steps[0];
    first.calc = [{ head: I.use(lang, () => T`From your question`), why: got.notes.join(" "), lines: [] }, ...(first.calc || [])];
  }
  return out.scene;
}
/* the working behind a step's numbers: the reason, then the sum line by line */
function working(s) {
  return (s.calc || []).map(c => {
    const box = document.createElement("div"); box.className = "calc";
    const head = document.createElement("strong"); head.textContent = c.head || T`Calculation`;
    const why = document.createElement("span"); why.textContent = c.why;
    box.append(head, why);
    for (const line of c.lines) { const p = document.createElement("code"); p.textContent = line; box.append(p); }
    return box;
  });
}
const workingText = s => (s.calc || []).flatMap(c => [c.why, ...c.lines]);
function heading(i) {
  const note = scene.steps[i].note;
  if (i < scene.done) return T`Step ${i + 1} of ${scene.done}`;
  return note && note.kind === "bonus" ? T`Extra` : T`Done`;
}
function narration(i) {
  return aloud(() => {
    const s = voiced.steps[i], lead = s.note ? s.note.say + ". " : "";
    return lead + (i < voiced.done ? T`Step ${i + 1}.` + " " : "") + [s.text, ...workingText(s).map(x => /[.:।]$/.test(x) ? x : x + ".")].join(" ");
  });
}
function speakStep(i) { spoken = i; if (settings.voice) say(narration(i)); }
function hush() { Voice.stop(); spoken = -1; }

const player = window.Player($("cv"), {
  busy: () => settings.voice && Voice.busy(),
  onChange(info) {
    const s = scene.steps[info.step], note = info.started ? s.note : null;
    if (!info.started) {
      $("num").textContent = T`Finished figure`; $("ttl").textContent = T`Watch it being built`;
      $("txt").textContent = T`Press Play, or Next step to go one step at a time.`; $("calc").hidden = true; shown = -2;
    } else if (info.step !== shown) {
      shown = info.step; $("num").textContent = heading(info.step);
      $("ttl").textContent = s.title; $("txt").textContent = s.text; $("txt").parentElement.scrollTop = 0;
      $("calc").replaceChildren(...working(s)); $("calc").hidden = !s.calc;
      again($("num"), $("ttl"), $("txt"));
    }
    const badge = $("badge");
    badge.hidden = !note;
    if (note && badge.textContent !== note.text) { badge.textContent = note.text; badge.dataset.kind = note.kind; again(badge); }
    if (info.playing && info.step !== spoken) speakStep(info.step);
    const over = !info.playing && info.started && info.t >= info.END - 0.03;
    playB.textContent = info.playing ? T`Pause` : over ? T`Replay` : T`Play`;
    playB.dataset.icon = info.playing ? "pause" : over ? "replay" : "play";
    seek.max = info.END.toFixed(2); seek.value = info.t; poster.hidden = info.started;
    seek.style.setProperty("--p", (info.END ? 100 * info.t / info.END : 0).toFixed(2) + "%");
  }
});

/* ---------- question form ---------- */
function listTypes() {
  const keep = typeSel.value;
  typeSel.replaceChildren(...[...new Set(C.TYPES.map(t => t.group))].map(group => {
    const og = document.createElement("optgroup"); og.label = I.t(group);
    for (const t of C.TYPES.filter(t => t.group === group)) og.append(new Option(I.t(t.name), t.id));
    return og;
  }));
  if (keep) typeSel.value = keep;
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
    box.firstChild.textContent = C.fill(I.t(f.label), v) + (f.unit ? ` (${f.unit})` : "");
    box.hidden = !!f.show && !f.show(v);
    box.querySelectorAll("option").forEach(o => { o.textContent = C.fill(I.t(o.dataset.label), v); });
  }
}
const item = text => { const li = document.createElement("li"); li.textContent = text; return li; };
function stale(on) {
  if (on && player.info().playing) player.toggle();
  document.querySelector(".show").classList.toggle("stale", on);
  $("nofig").hidden = !on;
}
function draw(opt = {}) {
  const id = opt.steps ? "steps" : type.id, values = opt.steps || read(), out = C.run(id, values);
  error.textContent = out.error || "";
  if (out.error) return false;
  stale(false);
  hush();
  applied = { id, values, asked: opt.asked || "" }; shown = -2;
  scene = derived(out, applied.asked, I.lang);
  revoice();
  if ($("question").textContent !== out.text) { $("question").textContent = out.text; again($("question")); }
  $("written").replaceChildren(...written().map(s => { const li = item(s.text); li.append(...working(s)); return li; }));
  /* a figure with working gets a taller caption, the same height at every step so the drawing does not jump */
  viewer.classList.toggle("hascalc", scene.steps.some(s => s.calc));
  $("result").textContent = scene.answer ? "∴ " + scene.answer : ""; $("result").hidden = !scene.answer;
  $("why").replaceChildren(...scene.why.map(item)); $("whyBox").hidden = !scene.why.length;
  $("checks").replaceChildren(...scene.checks.map(c => {
    const li = item(`${c.label}: ${c.actual.toFixed(4)}${c.unit} ✓`); li.title = T`Required ${c.expected.toFixed(4) + c.unit}`; return li;
  }));
  $("count").textContent = T`All ${scene.checks.length} measurements match.`;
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

/* ---------- ask in words or with a photo ---------- */
const qtext = $("qtext"), reply = $("reply");
let answer = null, fromPhoto = null; // the words the last photo gave
const HEADS = { ok: () => T`✓ I understood this question`, wrong: () => T`✗ This question is wrong`, ask: () => T`I am not sure about this question`, limit: () => T`The app cannot draw this clearly`, unsupported: () => T`This kind of question is not supported yet` };
/* the book types are tried first; a question outside them is followed instruction by instruction */
function readQuestion(text) {
  const got = window.Reader.read(text);
  if (got.status === "ok") {
    /* a book type that would leave one of the instructions out is not the whole answer */
    if (!window.Steps.unused(text, got, window.Reader.read)) return got;
    const all = window.Steps.read(text);
    return all.status === "ok" ? all : got;
  }
  const own = window.Steps.read(text);
  if (own.status === "ok" || (own.followed && own.status === "wrong")) return own;
  if (got.status === "unsupported" && own.message) return Object.assign({}, got, { message: own.message });
  return got;
}
/* the reader must never leave the button doing nothing */
function understand() {
  try {
    const got = readQuestion(qtext.value);
    const odd = qtext.value === fromPhoto && got.status === "ok" ? window.Photo.unread(qtext.value) : [];
    return odd.length ? { status: "ask", message: T`One word in the photo could not be read: “${odd[0]}”. Correct it in the box, then tap "Read the question".` } : got;
  }
  catch (e) { return { status: "ask", message: T`I could not tell which construction this is. Check the wording, or pick it under Presets.` }; }
}
function showReply(quiet) {
  if (!qtext.value.trim()) { reply.hidden = true; answer = null; return; }
  answer = understand();
  reply.hidden = false; reply.dataset.kind = answer.status;
  $("replyHead").textContent = HEADS[answer.status]();
  $("replyText").textContent = answer.status === "ok" ? answer.question : answer.message;
  const notes = [...(answer.notes || [])];
  /* a photo can be misread: a doubt about the question may only be a doubt about the reading,
     and a question that reads well may still carry a misread number */
  if (qtext.value === fromPhoto) notes.unshift(answer.status === "ok" ? T`This was read from a photo. Check the numbers against your book before drawing.`
    : T`These words were read from a photo, which can be misread. Check them against your book.`);
  $("replyNotes").replaceChildren(...notes.map(item));
  $("drawIt").hidden = answer.status !== "ok";
  if (quiet) return;
  again(reply);
  if (answer.status !== "ok") { hush(); stale(true); }
  reply.scrollIntoView({ behavior: "smooth", block: "nearest" });
  if (answer.status === "wrong" && settings.voice) say(aloud(() => HEADS.wrong().replace("✗", "") + ". " + understand().message));
}
$("solve").onclick = () => { hush(); showReply(); };
qtext.addEventListener("input", () => { reply.hidden = true; answer = null; store.set("gs-ask", qtext.value); });
$("drawIt").onclick = () => {
  if (!answer || answer.status !== "ok") return;
  const steps = answer.type === "steps" ? answer.values : null;
  if (!steps) choose(answer.type, answer.values);
  if (draw({ play: true, asked: qtext.value, steps })) viewer.scrollIntoView({ behavior: "smooth", block: "start" });
};
/* several questions on one picture: the student taps the one wanted */
function offer(list) {
  const picks = $("picks");
  picks.replaceChildren(...list.map(text => {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = text; b.setAttribute("aria-pressed", "false");
    b.onclick = () => {
      for (const other of picks.children) other.setAttribute("aria-pressed", other === b);
      qtext.value = fromPhoto = text; store.set("gs-ask", text);
      hush(); showReply();
    };
    return b;
  }));
  picks.hidden = !list.length;
}
$("photoBtn").onclick = () => $("photo").click();
/* what figure the words from a photo ask for, "" if they cannot be understood */
function figureOf(text) {
  try { const r = window.Reader.read(text); return r.status === "ok" && !window.Photo.unread(text).length ? JSON.stringify([r.type, r.values]) : ""; }
  catch (e) { return ""; }
}
$("photo").onchange = async e => {
  const file = e.target.files[0], note = $("ocr"), shot = $("shot");
  e.target.value = "";
  if (!file) return;
  hush(); reply.hidden = true; answer = null; offer([]);
  if (shot.src) URL.revokeObjectURL(shot.src);
  shot.src = URL.createObjectURL(file); shot.hidden = false;
  note.hidden = false; note.textContent = T`Reading the photo…`; note.classList.add("busy");
  $("photoBtn").disabled = $("solve").disabled = true;
  try {
    const { text: found, questions, choices, left } = await window.Photo.read(file, [I.lang, voiceLang()], share => { note.textContent = T`Reading the photo…` + " " + Math.round(share * 100) + "%"; }, figureOf);
    if (!found) note.textContent = T`No words could be read. Take the photo straight, close and in good light.` + (I.lang === "en" ? " " + T`If the question is not in English, choose its language at the top and add the photo again.` : "");
    else if (questions.length > 1 || choices) {
      qtext.value = ""; fromPhoto = null; store.set("gs-ask", "");
      offer(choices || questions);
      note.textContent = choices ? T`I read this photo two ways. Tap the one that matches your book.` : T`This photo has ${questions.length} questions. Tap the one you want.`;
      note.scrollIntoView({ behavior: "smooth", block: "nearest" });
    } else {
      qtext.value = fromPhoto = found; store.set("gs-ask", found);
      note.textContent = T`Check the words below against your book, correct any mistake, then tap "Read the question".`;
      qtext.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
    /* nothing is left out without saying so */
    if (found && left && left.length) {
      const words = left[0].replace(/^.*?(?=[\p{L}\p{M}]{3,})/u, ""); // the half-read marks before the first word are not shown
      note.append(" " + T`Left out a line cut off at the edge of the photo: “${words.length > 50 ? words.slice(0, 50) + "…" : words}”. If it belongs to your question, take the photo again.`);
    }
  } catch (err) {
    note.textContent = T`The photo reader could not start. It needs the internet the first time. You can type the question instead.`;
  }
  $("photoBtn").disabled = $("solve").disabled = false; note.classList.remove("busy");
};
function setTab(tab) {
  settings.tab = tab;
  for (const [button, panel, name] of [["tabAsk", "ask", "ask"], ["tabPre", "form", "presets"]]) {
    $(button).setAttribute("aria-selected", tab === name); $(panel).hidden = tab !== name;
  }
  $("tabAsk").parentElement.dataset.on = tab;
  store.set("gs-settings", settings);
}
$("tabAsk").onclick = () => setTab("ask");
$("tabPre").onclick = () => { stale(false); setTab("presets"); };
$("earlier").onclick = () => stale(false);

/* ---------- language ---------- */
function words() {
  document.documentElement.lang = I.lang;
  for (const el of document.querySelectorAll("[data-t]")) {
    if (!el.dataset.en) el.dataset.en = el.textContent.trim();
    el.textContent = I.t(el.dataset.en);
  }
  qtext.placeholder = T`Type or paste the question here`;
  $("lang").setAttribute("aria-label", T`Text language`);
  $("pace").setAttribute("aria-label", T`Animation speed`);
  fullLabel(viewer.classList.contains("full"));
}
function fullLabel(on) {
  label($("full"), on ? T`✕ Close` : T`⛶ Full screen`);
  $("full").dataset.icon = on ? "close" : "full";
}
/* two separate choices: the language on the screen and the language of the voice */
function listLangs() {
  const options = () => Object.keys(I.NAMES).filter(I.has).map(code => new Option(I.NAMES[code], code));
  for (const id of ["lang", "textLang"]) { $(id).replaceChildren(...options()); $(id).value = I.lang; }
  $("voiceLang").replaceChildren(new Option(T`Same as the text`, ""), ...options());
  $("voiceLang").value = settings.voiceLang; if ($("voiceLang").selectedIndex < 0) $("voiceLang").value = "";
}
function setTextLang(code) {
  hush();
  const before = voiceLang();
  settings.lang = I.set(code);
  if (voiceLang() !== before) settings.voiceName = "";
  words(); listTypes(); relabel(); listLangs();
  if (applied) redraw(applied);
  if (!reply.hidden) showReply(true);
  revoice(); listVoices(); apply();
}
/* the figure on the screen drawn again, leaving the form as it is */
function redraw(was) {
  if (was.id === "steps") return draw({ steps: was.values, asked: was.asked });
  const form = { id: type.id, values: read() };
  choose(was.id, was.values); draw({ asked: was.asked }); choose(form.id, form.values);
}
/* only the voice changes, so the figure stays where it is */
function setVoiceLang(code) {
  hush();
  const before = voiceLang();
  settings.voiceLang = code;
  if (voiceLang() !== before) settings.voiceName = "";
  revoice(); listVoices(); apply();
  if (settings.voice && !player.info().playing) say(aloud(() => T`This is the voice for your constructions.`));
}
$("lang").onchange = e => setTextLang(e.target.value);
$("textLang").onchange = e => setTextLang(e.target.value);
$("voiceLang").onchange = e => setVoiceLang(e.target.value);

/* ---------- playback ---------- */
function toggle() { player.toggle(); if (!player.info().playing) hush(); }
playB.onclick = poster.onclick = toggle;
$("next").onclick = () => { hush(); player.next(); };
$("back").onclick = () => { hush(); player.back(); };
seek.oninput = () => { hush(); player.seek(+seek.value); };

/* ---------- settings ---------- */
const look = () => settings.theme === "auto" ? (matchMedia("(prefers-color-scheme: light)").matches ? "paper" : "dark") : settings.theme;
function apply() {
  const theme = look(), premium = settings.skin !== "classic", paper = theme === "paper";
  document.documentElement.dataset.skin = premium ? "premium" : "classic";
  document.documentElement.dataset.look = theme;
  document.querySelector('meta[name="theme-color"]').content = !premium ? "#0a111f" : paper ? "#f5f2ea" : "#070a15";
  document.documentElement.style.setProperty("--big", settings.size);
  viewer.classList.toggle("nosubs", !settings.subs);
  player.setLook(premium ? (paper ? "premium-paper" : "premium") : theme, +settings.size);
  player.setSpeed(+settings.speed);
  const on = settings.voice && Voice.supported, b = $("voice"), speaks = Voice.supported && Voice.hasVoice();
  label(b, !Voice.supported || (on && !speaks) ? T`🔇 No voice here` : on ? T`🔊 Voice on` : T`🔇 Voice off`);
  b.dataset.icon = on && speaks ? "on" : "off";
  b.setAttribute("aria-pressed", on); b.disabled = !Voice.supported;
  $("voiceNote").hidden = speaks;
  $("voiceNote").textContent = !Voice.supported ? T`This browser cannot read aloud. Open the app in Chrome, Edge or Safari to hear the voice.` : T`This device has no voice for this language. Add it in your phone's text-to-speech settings.`;
  for (const [id, key] of [["voiceOn", "voice"], ["subs", "subs"]]) $(id).checked = !!settings[key];
  for (const [id, key] of [["voiceRate", "voiceRate"], ["theme", "theme"], ["size", "size"], ["speed", "speed"], ["pace", "speed"]]) $(id).value = String(settings[key]);
  $("skin").value = premium ? "premium" : "classic";
  store.set("gs-settings", settings);
}
function setVoice(on) {
  settings.voice = on; apply();
  if (!on) hush();
  else if (scene && player.info().playing) speakStep(player.info().step);
  else if (Voice.supported) say(aloud(() => T`Voice is on.`));
}
$("voice").onclick = () => setVoice(!settings.voice);
$("voiceOn").onchange = e => setVoice(e.target.checked);
$("subs").onchange = e => { settings.subs = e.target.checked; apply(); };
for (const id of ["voiceRate", "theme", "size", "speed", "skin"]) $(id).onchange = e => { settings[id] = id === "theme" || id === "skin" ? e.target.value : +e.target.value; apply(); };
$("pace").onchange = e => { settings.speed = +e.target.value; apply(); };
function listVoices() {
  const sel = $("voiceName");
  sel.replaceChildren(new Option(T`Device default`, ""), ...Voice.voices().map(v => new Option(`${v.name} (${v.lang})`, v.name)));
  sel.value = settings.voiceName; if (sel.selectedIndex < 0) sel.value = "";
}
$("voiceName").onchange = e => { settings.voiceName = e.target.value; apply(); say(aloud(() => T`This is the voice for your constructions.`)); };
Voice.onVoices(() => { listVoices(); apply(); });
matchMedia("(prefers-color-scheme: light)").addEventListener?.("change", apply);
$("openSettings").onclick = () => {
  const panel = $("settings"); panel.hidden = !panel.hidden;
  $("openSettings").setAttribute("aria-expanded", !panel.hidden);
  if (!panel.hidden) listVoices();
};
/* full screen: a page overlay everywhere, plus the browser's real full screen where it exists */
function setFull(on) {
  viewer.classList.toggle("full", on);
  fullLabel(on);
  try {
    if (on && viewer.requestFullscreen) viewer.requestFullscreen().catch(() => {});
    else if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
  } catch (e) { /* the overlay still works */ }
}
$("full").onclick = () => setFull(!viewer.classList.contains("full"));
document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && viewer.classList.contains("full")) setFull(false); });
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && viewer.classList.contains("full")) setFull(false);
  if (/^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === " ") { e.preventDefault(); toggle(); }
  if (e.key === "ArrowRight") { hush(); player.next(); }
  if (e.key === "ArrowLeft") { hush(); player.back(); }
});
document.addEventListener("visibilitychange", () => { if (document.hidden && player.info().playing) toggle(); });
$("copy").onclick = () => {
  const lines = [$("question").textContent, "", T`Steps of construction` + ":", ...written().flatMap((s, i) => [`${i + 1}. ${s.text}`, ...workingText(s).map(x => "   " + x)]), ...(scene.answer ? ["∴ " + scene.answer] : [])];
  navigator.clipboard.writeText(lines.join("\n")).then(() => { $("copy").textContent = T`Copied`; }, () => { $("copy").textContent = T`Could not copy`; });
  setTimeout(() => { $("copy").textContent = T`Copy steps`; }, 2000);
};

/* ---------- install on the device and work offline (hosted copy only) ---------- */
let prompt = null;
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); prompt = e; $("install").hidden = false; });
$("install").onclick = () => { if (prompt) prompt.prompt(); $("install").hidden = true; };
if (!window.claude && "serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});

function start(data) {
  words(); listLangs(); Voice.setLang(voiceLang()); listTypes(); setTab(settings.tab);
  qtext.value = store.get("gs-ask") || "";
  const saved = data && data.id ? data : store.get("gs-question"), own = saved && saved.id === "steps";
  choose(saved && !own ? saved.id : "tangent-outside", saved && !own ? saved.values : {});
  if (!draw(Object.assign({ asked: saved && saved.asked, steps: own ? saved.values : null }, data && data.started ? { t: data.t } : {}))) { choose("tangent-outside", {}); draw(); }
  apply();
}
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => { const i = player.info(); return Object.assign({}, applied, { t: i.t, started: i.started }); });
if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
})();
