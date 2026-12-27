/* The form, the controls, the settings and the written answer. */
(function () {
"use strict";
const C = window.Constructions, Voice = window.Voice, I = window.I18N, T = I.T, $ = id => document.getElementById(id);
const S = window.Solve, SR = window.SolveReader; // the problem solver and its question reader
const fields = $("fields"), error = $("error"), seek = $("seek"), playB = $("play"), poster = $("poster"), viewer = $("viewer");
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage is optional */ } }
};
const deviceLang = () => (navigator.languages || [navigator.language || "en"]).map(l => l.slice(0, 2)).find(l => I.has(l)) || "en";
/* kept in this browser only: one person's choices never change anyone else's copy of the app */
const settings = Object.assign({ skin: "premium", voice: true, voiceName: "", voiceRate: 1, voiceLang: "", subs: true, theme: "dark", size: 1, speed: 1, lang: "", tab: "ask", mode: "construct", anim: "full", full: "glass", list: "cards", allSteps: false, dtap: false, hspin: false }, store.get("gs-settings"));
let type = null, scene = null, voiced = null, applied = null, shown = -2, spoken = -1;
let solved = null; // the problem on the solver's screen
let diagrams = []; // what was read from the diagrams of the last photo
/* two parts of one app: constructions, and questions that are solved */
const solving = () => settings.mode === "solve";
const lib = () => solving() ? S : C;
const askKey = () => solving() ? "gs-ask-solve" : "gs-ask";
/* each part offers only the languages its wording is made in: the Problem solver has these so far.
   The saved choice is kept, so it comes back in the part that has it. */
const SOLVER_LANGS = ["en", "hi", "mr"];
const offered = code => I.has(code) && (!solving() || SOLVER_LANGS.includes(code));
const textChoice = () => { const code = settings.lang || deviceLang(); return offered(code) ? code : "en"; };
I.set(textChoice());

/* ---------- the voice's own language ("" = the same as the screen) ---------- */
const voiceLang = () => settings.voiceLang && offered(settings.voiceLang) ? settings.voiceLang : I.lang;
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
    /* a long sum must never be cut off at the edge (half a sum reads as a wrong one): it wraps before an = sign */
    for (const line of c.lines) {
      const p = document.createElement("code");
      line.split(/ (?=[=≈] )/).forEach((part, i) => { const piece = document.createElement("i"); piece.textContent = part; p.append(...(i ? [" ", piece] : [piece])); });
      box.append(p);
    }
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
/* the written step being drawn is marked, and swiped into view when the steps are a sideways row */
let marked = -1;
function markStep(i) {
  const list = $("written"), li = list.children[i];
  if (i === marked && (!li || li.classList.contains("now"))) return;
  marked = i;
  for (const other of list.children) other.classList.toggle("now", other === li);
  if (li) window.slideTo(list, li);
}
document.addEventListener("click", e => {
  if (!e.target.closest(".view-steps")) return;
  settings.allSteps = !settings.allSteps; apply();
});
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
    markStep(info.started ? info.step : -1);
    /* the words' box follows the figure, so the two move together */
    if (info.foot !== null && viewer.classList.contains("over")) viewer.style.setProperty("--words", info.foot + "px");
    viewer.classList.toggle("easing", info.easing);
    const badge = $("badge");
    badge.hidden = !note;
    viewer.classList.toggle("done", !!note && note.kind === "done");
    if (note && badge.textContent !== note.text) { badge.textContent = note.text; badge.dataset.kind = note.kind; again(badge); }
    if (info.playing && info.step !== spoken) speakStep(info.step);
    const over = !info.playing && info.started && info.t >= info.END - 0.03;
    playB.textContent = info.playing ? T`Pause` : over ? T`Replay` : T`Play`;
    playB.dataset.icon = info.playing ? "pause" : over ? "replay" : "play";
    seek.max = info.END.toFixed(2); seek.value = info.t; poster.hidden = info.started;
    seek.style.setProperty("--p", (info.END ? 100 * info.t / info.END : 0).toFixed(2) + "%");
  }
});

/* ---------- ready questions ---------- */
/* each part of the app has its own: the figures to construct there, ready problems in the solver.
   The constructions of the Std X textbook come first. */
const TOPICS = ["Similar triangles", "Circles and tangents", "Combined and board questions", "More questions", "Triangles", "Circles of a triangle", "Basics"];
/* the worded constructions are read once, the first time the list is shown */
let worded = null;
function wordedItems() {
  if (!worded) worded = (window.ConstructPresets || []).map(text => Object.assign({ text }, window.Reader.read(text))).filter(got => got.status === "ok");
  return worded.map(({ type: id, text, values }) => {
    const t = C.TYPES.find(x => x.id === id);
    return { group: "More questions", key: text, id, text, values, name: I.t(t.name), source: t.name };
  });
}
function readyItems() {
  if (!solving()) return C.TYPES.filter(t => !t.hidden).map(t => ({ group: t.group, key: t.id, id: t.id, text: t.text(C.defaults(t)), name: I.t(t.name), source: t.name })).concat(wordedItems());
  return Object.entries(window.SolvePresets).flatMap(([chapter, items]) => items.map(([id, text]) => ({ group: S.CHAPTERS[chapter], key: text, id, text, name: I.t(S.byId(id).name), source: S.byId(id).name, kind: kindOf(id, text) })));
}
let ready = null; /* the ready question on the screen */
/* a theorem, or a question that asks for a proof */
function isProof(id, text) { return /^(thm|proof|trig-thm)-/.test(id) || /\bprove\b/i.test(text); }
/* a question about something real: a ladder, a tower, a bucket, a walk, a solid being melted */
const REAL_LIFE = /\b(?:ladder|tree|pole|tower|buildings?|lamp|shadow|wire|ships?|boats?|aeroplanes?|airplanes?|planes? (?:leaves|flies)|airport|pilot|trains?|car|road|river|bridge|cliff|lighthouse|kite|balloon|man|woman|boy|girl|persons?|observer|artist|walk\w*|started|field|garden|park|pool|pond|wheel|roller|buckets?|tank|pipe|(?<!as )well|bricks?|wall|coins?|tent|canvas|toy|funnel|ice\s*-?\s*cream|container|vessel|glass|jug|tumbler|bowl|cup|clock|sheet|rod|metal\w*|melt\w*|recast|casts?|capsules?|tablets?|medicine|sand|earth|water|oil|milk|juice|paint\w*|cost|tin|drum|pillar|chimney|flag|statue|slide|playground|room|carpet|plot|farm|horse|cow|goat|rope|hill|mountain|street|window|houses?|poles|wheels|gears?|discs?|lawn|school|library|shops|villages|towns|friends|circular ground)\b/i;
/* which of the solver's three lists a ready problem belongs to */
function kindOf(id, text) { return isProof(id, text) ? "proofs" : /^wp-/.test(id) || REAL_LIFE.test(text) ? "words" : "problems"; }
/* the names students know the theorems by, shown on their tiles and found by the search */
function shortName(id) {
  const names = { "thm-bpt": () => T`BPT`, "thm-bpt-converse": () => T`Converse of BPT`, "thm-bisector": () => T`Angle bisector theorem`,
    "thm-parallel-lines": () => T`Intercept theorem`, "thm-areas": () => T`Areas of similar triangles`, "thm-pythagoras": () => T`Pythagoras theorem`,
    "thm-converse": () => T`Converse of Pythagoras`, "thm-apollonius": () => T`Apollonius theorem`, "thm-similar": () => T`Similarity in right triangles`,
    "thm-geomean": () => T`Geometric mean theorem`, "thm-30": () => T`30°-60°-90° theorem`, "thm-45": () => T`45°-45°-90° theorem`, "thm-equilateral": () => "3 AB² = 4 AD²",
    "trig-thm-sin": () => "sin² + cos² = 1", "trig-thm-tan": () => "1 + tan² = sec²", "trig-thm-cot": () => "1 + cot² = cosec²" };
  return names[id] ? names[id]() : "";
}
/* other words a student may type in the search box */
const ALSO = { "thm-bpt": "basic proportionality thales", "thm-bpt-converse": "bpt basic proportionality thales", "thm-30": "30 60 90", "thm-45": "45 45 90", "thm-parallel-lines": "three parallel lines transversals" };
function listReady() {
  const list = $("readyList"), top = list.scrollTop, words = $("find").value.toLowerCase().replace(/²/g, "2").split(/\s+/).filter(Boolean);
  const all = readyItems(), kind = ["proofs", "words"].includes(settings.kind) ? settings.kind : "problems";
  $("readyHead").textContent = solving() ? T`Ready problems` : T`Ready constructions`;
  $("readyTip").textContent = solving() ? T`Tap a problem to solve it.` : T`Tap one to draw it.`;
  /* only the solver has these kinds: problems, word problems, and theorems and proofs */
  $("kinds").hidden = !solving();
  for (const button of $("kinds").children) {
    const mine = button.dataset.kind;
    button.setAttribute("aria-selected", !words.length && mine === kind);
    button.lastElementChild.textContent = all.filter(p => p.kind === mine).length;
  }
  $("find").placeholder = solving() ? T`Search: BPT, tangent, ladder…` : T`Search: tangent, incircle, similar…`;
  $("find").setAttribute("aria-label", $("find").placeholder);
  /* a search looks through everything, all the kinds */
  const shown = words.length
    ? all.filter(p => { const hay = [p.name, p.source, p.text, shortName(p.id), ALSO[p.id] || ""].join(" ").toLowerCase().replace(/²/g, "2"); return words.every(w => hay.includes(w)); })
    : solving() ? all.filter(p => p.kind === kind) : all;
  $("none").hidden = shown.length > 0;
  /* Settings > Presets list: cards, or one dropdown holding the same questions */
  const menu = settings.list === "menu", pick = $("pick");
  list.hidden = menu; pick.hidden = !menu || !shown.length;
  /* one row to a lesson; in a row of theorems and problems the named theorems come first */
  const order = (solving() ? Object.values(S.CHAPTERS) : TOPICS).map(group => ({ head: I.t(group),
    items: shown.filter(p => p.group === group).sort((x, y) => /^(trig-)?thm-/.test(y.id) - /^(trig-)?thm-/.test(x.id)) })).filter(g => g.items.length);
  pick.setAttribute("aria-label", $("readyHead").textContent);
  if (menu) {
    const count = {}; for (const p of all) count[p.name] = (count[p.name] || 0) + 1;
    /* several ready problems of one kind are told apart by how their questions begin */
    const option = p => new Option((shortName(p.id) ? shortName(p.id) + ": " : "") + p.name + (count[p.name] > 1 ? " — " + p.text.slice(0, 32).trim() + "…" : ""), p.key);
    pick.replaceChildren(new Option(words.length ? T`${shown.length} found. Choose one…` : T`Choose one…`, ""), ...order.map(({ head, items }) => {
      const group = document.createElement("optgroup"); group.label = head; group.append(...items.map(option));
      return group;
    }));
    showPicked();
    list.replaceChildren();
    return;
  }
  list.replaceChildren(...order.flatMap(({ head, items }) => {
    const h = document.createElement("h3"); h.textContent = head;
    const row = document.createElement("div"); row.className = "ready-row";
    row.append(...items.map(picked => {
      const { id, key, text, name } = picked;
      const b = document.createElement("button"), title = document.createElement("b"), q = document.createElement("span");
      b.type = "button"; b.dataset.key = key; b.setAttribute("aria-pressed", key === ready);
      title.textContent = name; q.textContent = text; q.lang = solving() || picked.values ? "en" : I.lang;
      const short = shortName(id);
      if (short) { const tag = document.createElement("em"); tag.textContent = short; b.append(tag); }
      b.append(title, q); b.onclick = () => solving() ? solveReady(text) : drawReady(picked);
      return b;
    }));
    return [h, row];
  }));
  list.scrollTop = top;
}
function showKind(kind) {
  settings.kind = kind; store.set("gs-settings", settings);
  $("find").value = ""; listReady(); $("readyList").scrollTop = 0;
}
for (const button of $("kinds").children) button.onclick = () => showKind(button.dataset.kind);
$("find").oninput = () => { listReady(); $("readyList").scrollTop = 0; };
$("find").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); e.target.blur(); } };
$("toProofs").onclick = () => { stale(false); setTab("presets"); showKind("proofs"); $("ready").scrollIntoView({ behavior: "smooth", block: "start" }); };
function showPicked() {
  $("pick").value = ready || "";
  if ($("pick").selectedIndex < 0) $("pick").value = "";
}
$("pick").onchange = () => {
  const item = readyItems().find(p => p.key === $("pick").value);
  if (item) solving() ? solveReady(item.text) : drawReady(item);
};
function markReady(key) {
  ready = key; showPicked();
  for (const b of $("readyList").querySelectorAll("button")) b.setAttribute("aria-pressed", b.dataset.key === key);
}
/* a figure with its usual sizes, or a worded question with the sizes it gives */
function drawReady({ id, key, text, values }) {
  hush(); choose(id, values || {}); markReady(key); openTweak(false);
  if (draw({ play: true, asked: values ? text : "" })) toFigure();
}
function solveReady(text) {
  /* a ready problem that comes with a diagram brings its own */
  const own = Object.values(window.SolvePresets).flat().find(p => p[1] === text);
  const got = SR.read(text, own && own[2]);
  if (got.status !== "ok") { error.textContent = got.message || ""; return; }
  hush(); markReady(text); choose(got.id, got.values); openTweak(false);
  if (solve(Object.assign({ id: got.id, values: got.values, asked: text }, partsToKeep(got)))) { show.toggle(); toFigure(); }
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
      /* a number that may be negative keeps the full keyboard, which has the minus sign */
      else { input.type = "number"; input.step = f.type === "whole" ? "1" : "any"; if (!f.signed) input.inputMode = "decimal"; }
    }
    input.id = "f_" + f.k; input.setAttribute("form", "form"); input.value = values[f.k]; box.append(input); fields.append(box);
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
    box.firstChild.textContent = lib().fill(I.t(f.label), v) + (f.num ? " " + f.num : "") + (f.unit ? ` (${f.unit})` : "");
    box.hidden = !!f.show && !f.show(v);
    box.querySelectorAll("option").forEach(o => { o.textContent = lib().fill(I.t(o.dataset.label), v); });
  }
}
const item = text => { const li = document.createElement("li"); li.textContent = text; return li; };
function stale(on) {
  if (on && player.info().playing) player.toggle();
  if (on) show.pause();
  document.querySelector(".show").classList.toggle("stale", on);
  $("nofig").hidden = !on;
}
function draw(opt = {}) {
  if (solving()) {
    if (!solve({ id: type.id, values: opt.values || read(), asked: opt.asked || "" })) return false;
    if (opt.play) show.toggle();
    return true;
  }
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
  clearRoom(); fitWords();
  store.set("gs-question", applied);
  showTweak();
  return true;
}
function choose(id, values) {
  type = lib().TYPES.find(t => t.id === id && !t.hidden) || lib().TYPES[0];
  renderFields(Object.assign(lib().defaults(type), type.id === id ? values : {}));
}

/* ---------- the problem solver ---------- */
const show = window.Show($("solved"), {
  say, hush,
  busy: () => settings.voice && Voice.busy(),
  heard: () => Voice.heard(),
  voiceOn: () => settings.voice && Voice.supported,
  canSpeak: () => Voice.supported && Voice.hasVoice(),
  speed: () => +settings.speed,
  panes: () => settings.full === "panels" ? "" : sidePanel() ? "glass side" : "glass",
  setVoice: on => setVoice(on),
  setSpeed: v => { settings.speed = v; apply(); },
  setStyle: v => { settings.anim = v; apply(); }
});
/* A ready question is picked from the list; its numbers and letters are changed under the question itself. */
function openTweak(on) {
  $("tweakBody").hidden = !on; $("tweakBtn").setAttribute("aria-expanded", on);
}
function placeEditor() {
  (solving() ? $("solved").querySelector(".sv-q") : $("question")).after($("tweak"));
  openTweak(false);
}
/* only when the form is the one for what is on the screen: a question followed instruction by instruction has none */
function showTweak() {
  const on = solving() ? solved : applied;
  $("tweak").hidden = !(on && type && on.id === type.id);
}
$("tweakBtn").onclick = () => openTweak($("tweakBody").hidden);
/* the parts (a), (b), (c) of a question, for the buttons above the working */
function toldPart(parts, p) {
  if (p.told === "figure") return T`The figure is drawn in the animation.`;
  if (p.told === "theorem" && parts[p.of]) { const by = S.run(parts[p.of].id, parts[p.of].values); return by.error ? "" : by.lesson.chips.join(", "); }
  return "";
}
function partsOf(job) {
  if (!Array.isArray(job.parts)) return null;
  const list = job.parts.map(p => ({ tag: p.tag, text: p.text, ok: p.status === "ok", answer: toldPart(job.parts, p), why: T`I cannot solve this part yet.` }));
  return { list, at: job.part || 0, pick(i) {
    const p = job.parts[i];
    if (type && p.id !== type.id) choose(p.id, p.values);
    if (solve(Object.assign({}, job, { id: p.id, values: p.values, part: i }))) show.toggle();
  } };
}
/* what is kept of the parts: enough to work them again */
const partsToKeep = got => got.parts ? { parts: got.parts.map(({ tag, text, status, id, values, told, of }) => ({ tag, text, status, id, values, told, of })), part: got.parts.findIndex(p => p.status === "ok") } : {};
/* work a problem and put it on the screen; keep = the same problem again in another language */
function solve(job, keep) {
  const out = S.run(job.id, job.values);
  error.textContent = out.error || "";
  if (out.error) return false;
  stale(false);
  Voice.setLang(voiceLang());
  const worded = voiceLang() === I.lang ? out : aloud(() => S.run(job.id, job.values));
  solved = job;
  show.load(out.lesson, worded.lesson || out.lesson, keep, I.t(S.CHAPTERS[out.chapter]), partsOf(job));
  store.set("gs-solve", job);
  showTweak();
  return true;
}
fields.addEventListener("input", () => { relabel(); markReady(null); });
$("form").addEventListener("submit", e => {
  e.preventDefault();
  if (draw({ play: true })) { openTweak(false); toFigure(); }
});
const toFigure = () => (solving() ? document.querySelector(".sv-card") : viewer).scrollIntoView({ behavior: "smooth", block: "start" });

/* ---------- ask in words or with a photo ---------- */
const qtext = $("qtext"), reply = $("reply");
let answer = null, fromPhoto = null; // the words the last photo gave
/* the diagrams of the photo, on the screen for the student to check */
const forSolver = () => window.Diagram.forSolver(diagrams);
/* every drawing on the photo, cut out and given to its question, also those with nothing to read in them, such as
   a cone in a cylinder: { texts: the questions, list: [{ src, question, figure }] } */
let drawn = { texts: [], list: [] };
const termsOf = t => new Set(String(t).toLowerCase().match(/[\p{L}\p{M}]{2,}|\d+(?:\.\d+)?/gu) || []);
/* the drawings that stand with the question in the box; it may have been corrected a little since */
function itsDrawings() {
  const text = qtext.value.trim();
  if (!solving() || !text || !drawn.list.length) return [];
  const now = termsOf(text), like = drawn.texts.map(t => { if (t === qtext.value) return 2; const set = termsOf(t), both = [...now].filter(x => set.has(x)).length; return both / Math.max(1, now.size + set.size - both); });
  const best = Math.max(...like);
  return best < 0.55 ? [] : drawn.list.filter(d => d.question === like.indexOf(best));
}
function photoOf(d) {
  const img = document.createElement("img");
  img.src = d.src; img.width = d.w; img.height = d.h; img.className = "dg-photo"; img.alt = T`Diagram from your photo`;
  return img;
}
/* the question is worked from the diagram that stands with it before any other on the page */
function askSolver(text) {
  const all = forSolver(), first = [...new Set(itsDrawings().map(d => d.figure).filter(i => i !== null && all[i]))], order = [...first, ...all.map((f, i) => i).filter(i => !first.includes(i))];
  const got = SR.read(text, order.map(i => all[i]));
  if (got.figure !== undefined) got.figure = order[got.figure];
  return got;
}
function showDiagram() {
  window.Diagram.show($("diagram"), solving() ? diagrams : [], () => {
    store.set("gs-figures", diagrams);
    if (qtext.value.trim()) showReply(true);
  }, drawn.list.filter(d => d.figure === null && d.question >= 0).map(photoOf));
  markFigure();
}
/* the diagram the question on the screen was answered from: drawn with the answer, and marked in the list */
function markFigure() {
  const open = solving() && answer && !reply.hidden, i = open ? answer.figure : undefined, f = i === undefined ? null : diagrams[i];
  /* solved from the words alone: the diagram beside the question is shown as it is in the photo */
  const own = open && !f ? itsDrawings() : [], loose = drawn.list.filter(d => d.figure === null && d.question >= 0);
  const marked = f ? [i] : own.map(d => d.figure === null ? diagrams.length + loose.indexOf(d) : d.figure);
  [...$("diagram").querySelectorAll(".dg-card")].forEach((card, k) => {
    const on = marked.includes(k); let tag = card.querySelector(".dg-used");
    card.classList.toggle("used", on);
    if (on) {
      if (!tag) { tag = document.createElement("p"); tag.className = "dg-used"; card.prepend(tag); }
      tag.textContent = f ? T`✓ Used for this question` : T`✓ The diagram of this question`;
    } else if (tag) tag.remove();
  });
  const box = $("replyFig");
  box.hidden = !f && !own.length;
  box.querySelector("figcaption").textContent = own.length ? T`Diagram from your photo` : !f ? "" : f.no ? T`This question uses figure ${f.no}` : T`This question uses this diagram`;
  box.querySelector("div").replaceChildren(...(f ? [window.Diagram.sketch(f)] : own.map(photoOf)));
  const used = $("diagram").querySelector(".dg-card.used");
  if (used) window.slideTo(used.parentNode, used);
}
function keepDiagrams(list, pieces, texts) {
  diagrams = list || []; store.set("gs-figures", diagrams);
  drawn = { texts: texts || [], list: pieces || [] }; store.set("gs-drawings", drawn);
  showDiagram();
}
const HEADS = { ok: () => T`✓ I understood this question`, wrong: () => T`✗ This question is wrong`, ask: () => T`I am not sure about this question`, limit: () => solving() ? T`This cannot be solved here yet` : T`The app cannot draw this clearly`, unsupported: () => T`This kind of question is not supported yet`, switch: () => solving() ? T`This is a construction question` : T`This is a question to solve` };
/* words that ask for something to be drawn */
const MAKES = /\b(?:construct|draw)\b|रचना|रचें|काढा|खींचिए|बनाइए|દોરો|রচনা|অঙ্কন|வரை|గీయండి|ರಚಿಸಿ/i;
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
    if (solving()) {
      const got = askSolver(qtext.value);
      return got.status === "construction" ? { status: "switch", message: got.message } : got;
    }
    /* a question that asks for a value, and nothing to draw, belongs to the solver */
    if (!MAKES.test(qtext.value) && SR.read(qtext.value, forSolver()).status === "ok") return { status: "switch", message: T`This question asks you to find something, not to construct. The Problem solver can answer it.` };
    const got = readQuestion(qtext.value);
    /* "(a) Draw the figure. (b) Find PQ.": nothing to construct, but the solver knows it */
    if ((got.status === "ask" || got.status === "unsupported") && !/\bconstruct/i.test(qtext.value) && SR.read(qtext.value, forSolver()).status === "ok") return { status: "switch", message: T`This question asks you to find something, not to construct. The Problem solver can answer it.` };
    const odd = qtext.value === fromPhoto && got.status === "ok" ? window.Photo.unread(qtext.value) : [];
    return odd.length ? { status: "ask", message: T`One word in the photo could not be read: “${odd[0]}”. Correct it in the box, then tap "Read the question".` } : got;
  }
  catch (e) { return { status: "ask", message: solving() ? T`I could not read this question surely. Check the wording, or pick its kind under Presets.` : T`I could not tell which construction this is. Check the wording, or pick it under Presets.` }; }
}
function showReply(quiet) {
  if (!qtext.value.trim()) { reply.hidden = true; answer = null; markFigure(); return; }
  answer = understand();
  reply.hidden = false; reply.dataset.kind = answer.status;
  const parts = answer.status === "ok" && answer.parts, can = parts ? parts.filter(p => p.status === "ok" || p.told).length : 0;
  $("replyHead").textContent = parts && can < parts.length ? T`✓ I can solve ${can} of the ${parts.length} parts` : HEADS[answer.status]();
  $("replyText").textContent = parts ? answer.stem : answer.status === "ok" ? answer.question : answer.message;
  $("replyText").hidden = !$("replyText").textContent;
  $("replyParts").hidden = !parts;
  $("replyParts").replaceChildren(...(parts || []).map(p => {
    const li = document.createElement("li"), tag = document.createElement("b"), words = document.createElement("span"), ok = p.status === "ok" || p.told;
    li.className = ok ? "can" : "cannot"; tag.textContent = p.tag; words.textContent = p.text;
    li.append(tag, words);
    if (!ok) { const why = document.createElement("small"); why.textContent = T`I cannot solve this part yet.`; li.append(why); }
    return li;
  }));
  const notes = [...(answer.notes || [])];
  /* a photo can be misread: a doubt about the question may only be a doubt about the reading,
     and a question that reads well may still carry a misread number */
  if (qtext.value === fromPhoto) notes.unshift(answer.status !== "ok" ? T`These words were read from a photo, which can be misread. Check them against your book.`
    : solving() ? T`This was read from a photo. Check the numbers against your book before solving.` : T`This was read from a photo. Check the numbers against your book before drawing.`);
  const odd = diagrams.flatMap(f => window.Figure.odd(f));
  if (solving() && odd.length && /similar/i.test(qtext.value)) notes.unshift(T`Check ${odd.join(", ")}: the number read does not fit the way it is drawn.`);
  if (solving() && answer.status === "ok" && answer.figure === undefined) {
    if (itsDrawings().length) notes.push(T`The values are taken from the words. If the diagram shows a value that the words do not, type it in too.`);
    else if (qtext.value === fromPhoto && /\bfig(?:ure)?\b|आकृती|आकृति/i.test(qtext.value)) notes.push(T`I did not find this question's diagram in the photo. It is solved from the words.`);
    else if (diagrams.length) notes.push(T`No diagram is used for this question. It is solved from the words.`);
  }
  $("replyNotes").replaceChildren(...notes.map(item));
  markFigure();
  $("drawIt").hidden = answer.status !== "ok" && answer.status !== "switch";
  goWords();
  if (quiet) return;
  again(reply);
  if (answer.status !== "ok" && answer.status !== "switch") { hush(); stale(true); }
  reply.scrollIntoView({ behavior: "smooth", block: "nearest" });
  if (answer.status === "wrong" && settings.voice) say(aloud(() => HEADS.wrong().replace("✗", "") + ". " + understand().message));
}
$("solve").onclick = () => { hush(); showReply(); };
qtext.addEventListener("input", () => { reply.hidden = true; answer = null; markFigure(); store.set(askKey(), qtext.value); if (!qtext.value.trim() && (diagrams.length || drawn.list.length)) keepDiagrams([]); });
$("drawIt").onclick = () => {
  if (answer && answer.status === "switch") {
    /* the same question, taken to the other part of the app */
    const text = qtext.value, photo = fromPhoto === text;
    setMode(solving() ? "construct" : "solve", true);
    qtext.value = text; if (photo) fromPhoto = text; store.set(askKey(), text);
    setTab("ask"); showDiagram(); showReply();
    return;
  }
  if (!answer || answer.status !== "ok") return;
  openTweak(false);
  if (solving()) {
    choose(answer.id, answer.values);
    if (solve(Object.assign({ id: answer.id, values: answer.values, asked: qtext.value }, partsToKeep(answer)))) { show.toggle(); toFigure(); }
    return;
  }
  const steps = answer.type === "steps" ? answer.values : null;
  if (!steps) choose(answer.type, answer.values);
  markReady(null);
  if (draw({ play: true, asked: qtext.value, steps })) toFigure();
};
/* several questions on one picture: the student taps the one wanted */
function offer(list) {
  const picks = $("picks");
  picks.replaceChildren(...list.map((text, q) => {
    const b = document.createElement("button"), words = document.createElement("span"), inside = SR.partsIn(text), foot = document.createElement("div");
    b.type = "button"; b.setAttribute("aria-pressed", "false"); b.append(words); words.textContent = text;
    /* the sub-questions stay with their question; the card says how many there are, and shows its diagram */
    if (inside) { const many = document.createElement("small"); many.textContent = T`${inside.parts.length} parts`; foot.append(many); }
    if (solving()) foot.append(...drawn.list.filter(d => d.question === q).slice(0, 2).map(photoOf));
    if (foot.childElementCount) b.append(foot);
    b.onclick = () => {
      for (const other of picks.children) other.setAttribute("aria-pressed", other === b);
      qtext.value = fromPhoto = text; store.set(askKey(), text);
      hush(); showReply();
    };
    return b;
  }));
  picks.hidden = !list.length;
}
$("photoBtn").onclick = () => $("photo").click();
/* what figure the words from a photo ask for, "" if they cannot be understood */
function figureOf(text, figures) {
  try {
    const r = solving() ? SR.whole(text, window.Diagram.forSolver(figures || [])) : window.Reader.read(text);
    return r.status === "ok" && !window.Photo.unread(text).length ? JSON.stringify([solving() ? r.id : r.type, r.values]) : "";
  }
  catch (e) { return ""; }
}
/* the same for a question that is only understood part by part */
figureOf.parts = (text, figures) => {
  try { const r = solving() ? SR.read(text, window.Diagram.forSolver(figures || [])) : {}; return r.parts ? JSON.stringify(r.parts.map(p => [p.id, p.values])) : ""; }
  catch (e) { return ""; }
};
$("photo").onchange = async e => {
  const file = e.target.files[0], note = $("ocr"), shot = $("shot");
  e.target.value = "";
  if (!file) return;
  hush(); reply.hidden = true; answer = null; offer([]); keepDiagrams([]);
  if (shot.src) URL.revokeObjectURL(shot.src);
  shot.src = URL.createObjectURL(file); shot.hidden = false;
  note.hidden = false; note.textContent = T`Reading the photo…`; note.classList.add("busy");
  $("photoBtn").disabled = $("solve").disabled = true;
  try {
    const { text: found, questions, choices, left, figures, drawings } = await window.Photo.read(file, [I.lang, voiceLang()], share => { note.textContent = T`Reading the photo…` + " " + Math.round(share * 100) + "%"; }, figureOf);
    /* two readings of one question have the same diagram */
    keepDiagrams(figures, choices ? choices.flatMap((t, q) => (drawings || []).map(d => Object.assign({}, d, { question: d.question === 0 ? q : -1 }))) : drawings, choices || (questions.length > 1 ? questions : [found]));
    if (!found) note.textContent = T`No words could be read. Take the photo straight, close and in good light.` + (I.lang === "en" ? " " + T`If the question is not in English, choose its language at the top and add the photo again.` : "");
    else if (questions.length > 1 || choices) {
      qtext.value = ""; fromPhoto = null; store.set(askKey(), "");
      offer(choices || questions);
      note.textContent = choices ? T`I read this photo two ways. Tap the one that matches your book.` : T`This photo has ${questions.length} questions. Tap the one you want.`;
      note.scrollIntoView({ behavior: "smooth", block: "nearest" });
    } else {
      qtext.value = fromPhoto = found; store.set(askKey(), found);
      note.textContent = T`Check the words below against your book, correct any mistake, then tap "Read the question".`;
      qtext.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
    /* nothing is left out without saying so */
    /* junk read off the margin (all capitals, stray marks) is not a line of a question */
    if (found && left && left.length && (left[0].match(/\p{Ll}{3,}|[\u0900-\u0D7F]{3,}/gu) || []).length > 1) {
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
  modeWords();
  window.Updates.words();
  /* under each settings heading, what is kept there */
  for (const set of document.querySelectorAll(".set")) set.querySelector("small").textContent = [...set.querySelectorAll(".set-body > label > span")].map(el => el.textContent).join(" · ");
}
/* the words that differ between the two parts of the app */
function goWords() {
  const go = solving() ? T`Solve it step by step` : T`Draw it step by step`;
  label($("go"), go);
  label($("drawIt"), answer && answer.status === "switch" ? (solving() ? T`Open Construction` : T`Open the Problem solver`) : go);
}
function modeWords() {
  goWords();
}
function fullLabel(on) {
  label($("full"), on ? T`✕ Close` : T`⛶ Full screen`);
  $("full").dataset.icon = on ? "close" : "full";
}
/* two separate choices: the language on the screen and the language of the voice */
function listLangs() {
  const options = () => Object.keys(I.NAMES).filter(offered).map(code => new Option(I.NAMES[code], code));
  for (const id of ["lang", "textLang"]) { $(id).replaceChildren(...options()); $(id).value = I.lang; }
  $("voiceLang").replaceChildren(new Option(T`Same as the text`, ""), ...options());
  $("voiceLang").value = settings.voiceLang; if ($("voiceLang").selectedIndex < 0) $("voiceLang").value = "";
}
/* the language is fetched before it is put on; only the latest choice counts */
let textTurn = 0, voiceTurn = 0;
function setTextLang(code) {
  const turn = ++textTurn;
  I.need(code).then(ok => {
    if (turn !== textTurn) return;
    if (ok) putTextLang(code); else listLangs();
  });
}
function putTextLang(code) {
  hush();
  const before = voiceLang();
  settings.lang = I.set(code);
  if (voiceLang() !== before) settings.voiceName = "";
  words(); listReady(); relabel(); listLangs(); showDiagram();
  if (solving()) { if (solved) solve(solved, true); }
  else if (applied) redraw(applied);
  if (!reply.hidden) showReply(true);
  revoice(); listVoices(); apply();
}
/* the figure on the screen drawn again, leaving the form as it is */
function redraw(was) {
  if (was.id === "steps") return draw({ steps: was.values, asked: was.asked });
  const form = { id: type.id, values: read() };
  choose(was.id, was.values); draw({ asked: was.asked }); choose(form.id, form.values); showTweak();
}
/* only the voice changes, so the figure stays where it is */
function setVoiceLang(code) {
  const turn = ++voiceTurn;
  I.need(code || I.lang).then(ok => {
    if (turn !== voiceTurn) return;
    if (ok) putVoiceLang(code); else listLangs();
  });
}
function putVoiceLang(code) {
  hush();
  const before = voiceLang();
  settings.voiceLang = code;
  if (voiceLang() !== before) settings.voiceName = "";
  revoice(); listVoices(); apply();
  if (solving() && solved) solve(solved, true);
  if (settings.voice && !player.info().playing) say(aloud(voiceSample));
}
const voiceSample = () => solving() ? T`This is the voice for your solutions.` : T`This is the voice for your constructions.`;
$("lang").onchange = e => setTextLang(e.target.value);
$("textLang").onchange = e => setTextLang(e.target.value);
$("voiceLang").onchange = e => setVoiceLang(e.target.value);

/* ---------- playback ---------- */
function toggle() { player.toggle(); if (!player.info().playing) hush(); }
playB.onclick = poster.onclick = () => { toggle(); seeFigure(); };
$("next").onclick = () => { hush(); player.next(); seeFigure(); };
$("back").onclick = () => { hush(); player.back(); seeFigure(); };
seek.oninput = () => { hush(); player.seek(+seek.value); };

/* ---------- hologram draw-along: the camera guides the student's own drawing of the figure on the screen ---------- */
const holo = $("holo");
holo.onclick = () => {
  if (solving() || !scene) return;
  if (player.info().playing) toggle();
  hush();
  holo.setAttribute("aria-pressed", true);
  window.Hologram.open({
    scene, lend: player.lend, look: "premium-paper",
    advanced: !!settings.holo3d, setAdvanced: on => { settings.holo3d = on; store.set("gs-settings", settings); },
    turn: () => +settings.holoTurn || 0, setTurn: a => { settings.holoTurn = a; store.set("gs-settings", settings); },
    doubleTap: () => !!settings.dtap,
    spin: () => !!settings.hspin,
    voiceOn: () => settings.voice && Voice.supported, setVoice, hush, busy: () => settings.voice && Voice.busy(),
    speak: words => { if (settings.voice) say(aloud(words)); },
    line: i => { const s = voiced.steps[i]; return (s.note ? s.note.say + ". " : "") + s.text; },
    closed: () => holo.setAttribute("aria-pressed", false)
  });
};

/* ---------- settings ---------- */
const look = () => settings.theme === "auto" ? (matchMedia("(prefers-color-scheme: light)").matches ? "paper" : "dark") : settings.theme;
let styled = ""; // the solver animation now in use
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
  for (const [id, key] of [["voiceOn", "voice"], ["subs", "subs"], ["doubleTap", "dtap"], ["turnFig", "hspin"]]) $(id).checked = !!settings[key];
  for (const [id, key] of [["fullStyle", "full"], ["listStyle", "list"], ["voiceRate", "voiceRate"], ["theme", "theme"], ["size", "size"], ["speed", "speed"], ["pace", "speed"], ["solveAnim", "anim"]]) $(id).value = String(settings[key]);
  $("solved").classList.toggle("nosubs", !settings.subs);
  document.body.classList.toggle("allsteps", !!settings.allSteps);
  for (const b of document.querySelectorAll(".view-steps")) b.textContent = settings.allSteps ? T`Swipe view` : T`Show all`;
  if (styled !== settings.anim) show.setStyle(styled = settings.anim);
  show.refresh();
  if (viewer.classList.contains("full")) clearRoom(); else fitWords();
  if (solving() && document.body.classList.contains("sv-locked")) show.relay();
  $("skin").value = premium ? "premium" : "classic";
  store.set("gs-settings", settings);
}
function setVoice(on) {
  settings.voice = on; apply();
  if (!on) hush();
  else if (solving() && show.info().playing) show.refresh(true);
  else if (!solving() && scene && player.info().playing) speakStep(player.info().step);
  else if (Voice.supported) say(aloud(() => T`Voice is on.`));
}
$("voice").onclick = () => setVoice(!settings.voice);
$("voiceOn").onchange = e => setVoice(e.target.checked);
$("solveAnim").onchange = e => { settings.anim = e.target.value; apply(); };
$("fullStyle").onchange = e => { settings.full = e.target.value; apply(); };
$("listStyle").onchange = e => { settings.list = e.target.value; apply(); listReady(); };
$("subs").onchange = e => { settings.subs = e.target.checked; apply(); };
$("doubleTap").onchange = e => { settings.dtap = e.target.checked; apply(); };
$("turnFig").onchange = e => { settings.hspin = e.target.checked; apply(); };
/* the phone turned its screen: the new layout comes up softly instead of jumping in */
if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener("change", () => {
  if (document.body.animate && !matchMedia("(prefers-reduced-motion: reduce)").matches && !document.querySelector("#holo-view:not([hidden])")) document.body.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 380, easing: "ease-out" });
});
for (const id of ["voiceRate", "theme", "size", "speed", "skin"]) $(id).onchange = e => { settings[id] = id === "theme" || id === "skin" ? e.target.value : +e.target.value; apply(); };
$("pace").onchange = e => { settings.speed = +e.target.value; apply(); };
function listVoices() {
  const sel = $("voiceName");
  sel.replaceChildren(new Option(T`Device default`, ""), ...Voice.voices().map(v => new Option(`${v.name} (${v.lang})`, v.name)));
  sel.value = settings.voiceName; if (sel.selectedIndex < 0) sel.value = "";
}
$("voiceName").onchange = e => { settings.voiceName = e.target.value; apply(); say(aloud(voiceSample)); };
Voice.onVoices(() => { listVoices(); apply(); });
matchMedia("(prefers-color-scheme: light)").addEventListener?.("change", apply);
/* Settings slides down and up, and so does each of its groups; one group is open at a time */
const slideEase = "cubic-bezier(.22,.8,.24,1)";
function slideGroup(set, open) {
  const from = set.offsetHeight; // measured while any earlier slide is still on it
  set.getAnimations().forEach(a => a.cancel());
  const finish = () => { set.open = open; set.classList.remove("shut"); set.style.overflow = ""; };
  if (calm.matches || !set.animate) return finish();
  set.classList.toggle("shut", !open);
  if (open) set.open = true;
  const to = open ? set.offsetHeight : set.firstElementChild.offsetHeight + set.offsetHeight - set.clientHeight;
  set.style.overflow = "hidden";
  set.animate([{ height: from + "px" }, { height: to + "px" }], { duration: 340, easing: slideEase, fill: "forwards" }).onfinish = function () { finish(); this.cancel(); };
}
const groups = [...document.querySelectorAll("#settings .set")];
const isOpen = set => set.open && !set.classList.contains("shut");
for (const set of groups) set.firstElementChild.onclick = e => {
  e.preventDefault();
  const opening = !isOpen(set);
  for (const other of groups) if (other !== set && isOpen(other)) slideGroup(other, false);
  slideGroup(set, opening);
};
let settingsOpen = false;
$("openSettings").onclick = () => {
  const panel = $("settings"), from = panel.hidden ? 0 : panel.offsetHeight;
  settingsOpen = !settingsOpen;
  $("openSettings").setAttribute("aria-expanded", settingsOpen);
  panel.getAnimations().forEach(a => a.cancel());
  if (settingsOpen) { panel.hidden = false; listVoices(); }
  if (calm.matches || !panel.animate) { panel.hidden = !settingsOpen; return; }
  const style = getComputedStyle(panel), none = { height: "0px", paddingTop: "0px", paddingBottom: "0px", marginBottom: "0px", borderTopWidth: "0px", borderBottomWidth: "0px", opacity: 0 };
  const full = { height: panel.offsetHeight + "px", paddingTop: style.paddingTop, paddingBottom: style.paddingBottom, marginBottom: style.marginBottom, borderTopWidth: style.borderTopWidth, borderBottomWidth: style.borderBottomWidth, opacity: 1 };
  panel.style.overflow = "hidden";
  const start = from ? Object.assign({}, full, { height: from + "px" }) : none; // from wherever it stands now
  panel.animate([start, settingsOpen ? full : none], { duration: 360, easing: slideEase, fill: "forwards" }).onfinish = function () {
    panel.hidden = !settingsOpen; panel.style.overflow = ""; this.cancel();
  };
};
/* a screen wide enough for a panel at the side; a phone held upright keeps the words at the bottom */
const wide = () => innerWidth >= 600 && innerWidth > innerHeight * 1.1;
/* a phone held sideways is too short for words under the figure (the drawing would shrink to a dot),
   so there the glass panel stands at the side without being asked */
const sideways = () => innerWidth >= 480 && innerHeight <= 520 && innerWidth > innerHeight * 1.1;
const sidePanel = () => sideways() || (settings.full === "side" && wide());
/* how tall the words are before playing, and at each step */
function wordHeights(stage) {
  const probe = document.createElement("div"); probe.className = "sub probe";
  stage.append(probe);
  const measure = (text, sums) => {
    const p = document.createElement("p"), box = document.createElement("div");
    p.textContent = text; box.className = "calcs"; box.append(...sums);
    probe.replaceChildren(p, ...(sums.length ? [box] : []));
    return probe.offsetHeight;
  };
  const out = { idle: measure(T`Press Play, or Next step to go one step at a time.`, []), steps: scene.steps.map(s => measure(s.text, s.calc ? working(s) : [])) };
  probe.remove();
  return out;
}
/* full screen with glass subtitles: the title and the words take strips of their own, so nothing covers the figure.
   Each step's words take what they need, and the figure glides into the rest. */
function clearRoom() {
  const on = viewer.classList.contains("full") && settings.full !== "panels", side = on && sidePanel();
  viewer.classList.toggle("glass", on);
  viewer.classList.toggle("side", side);
  if (viewer.classList.contains("full")) viewer.classList.remove("over");
  if (!on || !scene) { if (viewer.classList.contains("full") || !scene) player.setInsets(0, 0); return; }
  if (side) { // the panel's place is set by the style sheet; the figure keeps to the left of it
    player.setInsets(0, 0, Math.ceil(viewer.getBoundingClientRect().right - viewer.querySelector(".ctl").getBoundingClientRect().left) + 8);
    return;
  }
  const stage = viewer.querySelector(".stage"), top = viewer.querySelector(".top"), ctl = viewer.querySelector(".ctl");
  const under = Math.ceil(stage.getBoundingClientRect().bottom - ctl.getBoundingClientRect().top);
  let words = { idle: 0, steps: scene.steps.map(() => 0) };
  if (settings.subs) {
    words = wordHeights(stage);
    const cap = Math.round(stage.clientHeight * 0.3); // a very long step scrolls in its own box
    words = { idle: Math.min(words.idle, cap), steps: words.steps.map(h => Math.min(h, cap)) };
  }
  viewer.style.setProperty("--under", under + "px");
  viewer.style.setProperty("--subs", Math.max(words.idle, ...words.steps) + "px");
  viewer.style.setProperty("--idle", words.idle + "px");
  const head = top.offsetTop + top.offsetHeight + 4, foot = h => under + h + 16;
  player.setStepInsets(scene.steps.map(() => head), words.steps.map(foot), [head, foot(words.idle)], true);
}
/* upright and outside full screen, the title and the words lie over the top and bottom of the figure's own space,
   each only as tall as the step needs */
const stacked = () => !sideways() && matchMedia("(min-height:521px)").matches && viewer.clientWidth < 1080;
/* otherwise the words get a box as tall as the longest step needs and no taller: the figure has the rest */
function fitWords() {
  const stage = viewer.querySelector(".stage");
  if (!scene || viewer.classList.contains("full") || !stage.clientWidth) return;
  const over = stacked();
  viewer.classList.toggle("over", over);
  viewer.classList.add("measured");
  const words = wordHeights(stage), heads = headHeights(), most = Math.max(...heads.steps, heads.idle);
  viewer.style.setProperty("--head", most + "px");
  if (over) {
    /* the figure always keeps a good height; only very large letters make the words scroll */
    const tall = stage.clientHeight, fit = (h, head) => settings.subs ? Math.round(Math.min(h + 2, Math.max(tall * 0.34, tall - head - 220))) : 0;
    player.setStepInsets(heads.steps, words.steps.map((h, i) => fit(h, heads.steps[i])), [heads.idle, fit(words.idle, heads.idle)], false);
    const info = player.info();
    viewer.style.setProperty("--words", info.foot + "px");
    return;
  }
  player.setInsets(0, 0);
  const longest = Math.max(words.idle, ...words.steps);
  const cap = Math.max(stage.clientHeight * 0.34, stage.clientHeight - stage.querySelector(".top").offsetHeight - 240);
  viewer.style.setProperty("--words", Math.min(longest + 2, Math.round(cap)) + "px");
}
/* how tall the title bar is before playing and at each step (a long title, an "extra" label) */
function headHeights() {
  const top = viewer.querySelector(".top"), num = $("num"), ttl = $("ttl"), badge = $("badge");
  const was = [num.textContent, ttl.textContent, badge.textContent, badge.hidden];
  viewer.style.removeProperty("--head");
  const tall = (a, b, note) => { num.textContent = a; ttl.textContent = b; badge.hidden = !note; badge.textContent = note ? note.text : ""; return top.offsetHeight; };
  const out = { idle: tall(T`Finished figure`, T`Watch it being built`, null), steps: scene.steps.map((s, i) => tall(heading(i), s.title, s.note)) };
  [num.textContent, ttl.textContent, badge.textContent, badge.hidden] = was;
  return out;
}
new ResizeObserver(() => { if (viewer.classList.contains("full")) clearRoom(); else fitWords(); }).observe(viewer);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitWords);
/* a tap on a button brings the whole card on to the screen, so the figure is never half out of sight */
function seeFigure() {
  const r = viewer.getBoundingClientRect();
  if (!viewer.classList.contains("full") && r.height <= innerHeight && (r.top < -4 || r.bottom > innerHeight + 4)) viewer.scrollIntoView({ behavior: "smooth", block: "start" });
}

/* full screen: a page overlay everywhere, plus the browser's real full screen on computers */
function setFull(on) {
  viewer.classList.toggle("full", on);
  fullLabel(on);
  clearRoom(); fitWords();
  try {
    if (on) FullScreen.enter(viewer, () => setFull(false));
    else FullScreen.leave(viewer);
  } catch (e) { /* the overlay still works */ }
}
$("full").onclick = () => setFull(!viewer.classList.contains("full"));
document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && viewer.classList.contains("full")) setFull(false); });
document.addEventListener("keydown", e => {
  if (window.Hologram.state()) return; // the camera view is over the page
  if (e.key === "Escape" && viewer.classList.contains("full")) setFull(false);
  if (/^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === " ") { e.preventDefault(); if (solving()) show.toggle(); else toggle(); }
  if (e.key === "ArrowRight") { if (solving()) show.next(); else { hush(); player.next(); } }
  if (e.key === "ArrowLeft") { if (solving()) show.back(); else { hush(); player.back(); } }
});
document.addEventListener("visibilitychange", () => { if (document.hidden) { show.pause(); if (player.info().playing) toggle(); } });
$("copy").onclick = () => {
  const lines = [$("question").textContent, "", T`Steps of construction` + ":", ...written().flatMap((s, i) => [`${i + 1}. ${s.text}`, ...workingText(s).map(x => "   " + x)]), ...(scene.answer ? ["∴ " + scene.answer] : [])];
  navigator.clipboard.writeText(lines.join("\n")).then(() => { $("copy").textContent = T`Copied`; }, () => { $("copy").textContent = T`Could not copy`; });
  setTimeout(() => { $("copy").textContent = T`Copy steps`; }, 2000);
};

/* ---------- install on the device and work offline (hosted copy only) ---------- */
let prompt = null;
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); prompt = e; $("install").hidden = false; });
$("install").onclick = () => { if (prompt) prompt.prompt(); $("install").hidden = true; };
/* the highlight on the two parts of the app follows the choice at once */
function markMode() {
  $("modes").dataset.on = settings.mode;
  $("modeCon").setAttribute("aria-selected", !solving()); $("modeSol").setAttribute("aria-selected", solving());
}
/* the old part slides away, the other one slides in from its side of the switch */
const calm = matchMedia("(prefers-reduced-motion: reduce)");
let turn = 0;
function glide(side, change, leave) {
  const main = document.querySelector("main"), mine = ++turn, root = document.documentElement;
  if (calm.matches || !main.animate) return change();
  const off = x => ({ opacity: 0, transform: `translateX(${x}px)` }), here = { opacity: 1, transform: "none" };
  main.getAnimations().forEach(a => a.cancel());
  root.classList.add("gliding");
  const enter = () => {
    if (mine !== turn) return;
    change();
    main.getAnimations().forEach(a => a.cancel());
    const come = main.animate([off(36 * side), here], { duration: 420, easing: "cubic-bezier(.22,.9,.24,1)" });
    come.onfinish = () => { if (mine === turn) root.classList.remove("gliding"); };
  };
  if (!leave) return enter();
  main.animate([here, off(-28 * side)], { duration: 140, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" }).onfinish = enter;
}
/* the screen for the chosen part of the app */
function modeScreen() {
  document.body.dataset.mode = settings.mode;
  markMode();
  $("solved").hidden = !solving();
  $("toProofs").hidden = !solving();
  placeEditor();
  modeWords();
}
/* the problem or figure last seen in this part, or a first example */
function openSaved(data) {
  if (solving()) {
    const saved = store.get("gs-solve"), known = saved && S.byId(saved.id);
    choose(known ? saved.id : "tan-point", known ? saved.values : {});
    if (!known || !solve(saved)) { choose("tan-point", {}); solve({ id: type.id, values: S.defaults(type) }); }
    return;
  }
  const saved = data && data.id ? data : store.get("gs-question"), own = saved && saved.id === "steps";
  choose(saved && !own ? saved.id : "tangent-outside", saved && !own ? saved.values : {});
  if (!draw(Object.assign({ asked: saved && saved.asked, steps: own ? saved.values : null }, data && data.started ? { t: data.t } : {}))) { choose("tangent-outside", {}); draw(); }
}
function setMode(mode, atOnce) {
  if (settings.mode === mode) return;
  hush(); show.close(); setFull(false);
  if (player.info().playing) player.toggle();
  settings.mode = mode; store.set("gs-settings", settings);
  markMode();
  /* the other part may offer other languages; fetch theirs before anything is worded */
  const next = textChoice(), spokenIn = settings.voiceLang && offered(settings.voiceLang) ? settings.voiceLang : next;
  const show_ = () => {
    const enter = () => { if (settings.mode === mode) enterMode(); };
    glide(mode === "solve" ? 1 : -1, enter, !atOnce);
  };
  if (I.loaded(next) && I.loaded(spokenIn)) show_(); else Promise.all([I.need(next), I.need(spokenIn)]).then(() => { if (settings.mode === mode) show_(); });
}
function enterMode() {
  const before = voiceLang();
  I.set(textChoice());
  if (voiceLang() !== before) settings.voiceName = "";
  words(); listLangs(); Voice.setLang(voiceLang()); listVoices();
  answer = null; fromPhoto = null; reply.hidden = true; offer([]); $("ocr").hidden = true; $("shot").hidden = true; error.textContent = "";
  qtext.value = store.get(askKey()) || "";
  $("find").value = ""; stale(false); modeScreen(); listReady(); openSaved(); showDiagram(); apply();
}
$("modeCon").onclick = () => setMode("construct");
$("modeSol").onclick = () => setMode("solve");

function start(data) {
  words(); listLangs(); Voice.setLang(voiceLang()); modeScreen(); listReady(); setTab(settings.tab);
  qtext.value = store.get(askKey()) || "";
  diagrams = store.get("gs-figures") || []; drawn = store.get("gs-drawings") || drawn; showDiagram();
  openSaved(data);
  apply();
  window.Updates.start();
}
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => { const i = player.info(); return Object.assign({}, applied, { t: i.t, started: i.started }); });
/* only the languages in use are fetched, the screen's and the voice's */
const begin = data => Promise.all([I.need(I.lang), I.need(voiceLang())]).then(() => start(data));
if (hot && hot.ready) hot.ready(begin); else begin((hot && hot.data) || {});
})();
