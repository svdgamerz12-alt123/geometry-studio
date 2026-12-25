/* Reads a typed (or photographed) question for the problem solver. It never guesses: every number
   in the question must be understood and every part that is asked must be one that gets answered,
   otherwise it says so instead of solving a different question. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const K = node ? require("./core.js") : g.Solve, T = (node ? require("../i18n.js") : g.I18N).T;
const RULES = []; // each chapter adds its rules: (q) => null or { id, values, notes }
const WORDS = []; // the strict word-problem rules (read-word.js), tried when those have not solved it
/* other ways of saying the same thing: [pattern, the usual words] */
const PHRASES = [];
/* q.figures holds the diagrams read from the photo, for the rules that need one */

/* ---------- putting the words in one form ---------- */
const SUP = { "²": "^2", "³": "^3" };
function normalize(text) {
  return String(text || "").normalize("NFC").replace(/[\u00a0\u2000-\u200b]/g, " ")
    .replace(/[−–—]/g, "-").replace(/[º˚]/g, "°").replace(/[∆▲△]/g, "Δ").replace(/[☐▢◻]/g, "□").replace(/×/g, "x").replace(/[’‘]/g, "'")
    .replace(/[∼～]/g, "~").replace(/[⌢◠]/g, "⌒").replace(/[½⅓¼⅔¾]/g, c => ({ "½": " 1/2 ", "⅓": " 1/3 ", "¼": " 1/4 ", "⅔": " 2/3 ", "¾": " 3/4 " })[c]).replace(/∥|\|\|/g, " parallel to ")
    .replace(/(^|\n)\s*(?:Q(?:ue(?:stion)?)?\s*\.?\s*(?:no\.?\s*)?\d+\s*[.):]?|\(\s*(?:\d{1,2}|[ivx]{1,4}|[a-h])\s*\)|(?:\d{1,2}(?:\s?[*★☆✱✳⋆]{1,2})?|[*★☆✱✳⋆]{1,2}|[ivx]{1,4})\s*[.)](?=\s+\D))\s*/gi, "$1")
    .replace(/(\s|:)\(\s*(?:\d|[ivx]{1,4}|[a-h])\s*\)(?=\s*(?:[A-Za-z∠⌒Δ□]))/g, "$1")
    /* the words may be written either way, but a name is only ever capital letters ("angle is" is not a name) */
    .replace(/\b(?:[Aa]ngle|ANGLE)\s+(?=[A-Z]{1,3}\b)/g, "∠").replace(/\b(?:[Tt]riangle|TRIANGLE)\s+(?=[A-Z]{3}\b)/g, "Δ")
    .replace(/\b(?:cyclic\s+)?quadrilateral\s+(?=[A-Z]{4}\b)/g, m => /cyclic/i.test(m) ? "cyclic □" : "quadrilateral □")
    .replace(/(?:\bm\s*\(\s*|\bmeasure\s+of\s+(?:the\s+)?(?:minor\s+|major\s+)?)arc\s*([A-Z]{2,3})\b\s*\)?/gi, (m, name) => name === name.toUpperCase() ? "⌒" + name : m)
    .replace(/\bm\s*\(\s*⌒\s*([A-Z]{2,3})\s*\)/g, "⌒$1").replace(/\b(?:minor\s+|major\s+)?arc\s+([A-Z]{2,3})\b/g, "⌒$1").replace(/⌒\s+/g, "⌒")
    .replace(/\bd\s*\(\s*([A-Z])\s*,\s*([A-Z])\s*\)/g, "$1$2")
    .replace(/\b(?:l|m)\s*\(\s*(?:seg(?:ment)?\.?\s*)?([A-Z]{2})\s*\)/g, "$1")
    .replace(/\b(?:[Ss]eg(?:ment)?\.?|[Ss]ide|[Ll]ine [Ss]egment|SEG|SIDE)\s+(?=[A-Z]{2}\b)/g, "")
    .replace(/\bsqrt\s*\(?\s*(\d+)\s*\)?|\broot\s*(?=\d)(\d+)/gi, (m, a, b) => "√" + (a || b))
    .replace(/(\d)\s*(?:degrees?\b|deg\b)/gi, "$1°")
    /* "For finding AB with the help of information given in figure 2.20, complete following activity" */
    .replace(/\bfor\s+finding\b/gi, "Find").replace(/\bwith\s+(?:the\s+)?help\s+of\s+(?:the\s+)?information\s+(?:given\s+)?(?:in\s+(?:the\s+)?fig(?:ure)?\b\.?(?:\s*\d+(?:\.\d+)?)?)?\s*,?/gi, " ").replace(/,?\s*\bcomplete\s+(?:the\s+)?(?:following\s+)?activity\s*(?:given\s+below)?/gi, "")
    .replace(/\bcent(?:er)\b/gi, "centre").replace(/(?<!\(\s*-?\s*\d*)(\d),(\d{3})\b/g, "$1$2")
    .replace(/[²³]/g, c => SUP[c]).replace(/[ \t]+/g, " ");
}
/* a number, possibly with a square root: 6, 2.5, 6√3, √2 */
const V = "(?:\\d+(?:\\.\\d+)?\\s*)?√\\s*\\d+|\\d+(?:\\.\\d+)?";
const UNIT = "(?:\\s*(?:cm|mm|km|m|units?)\\b\\.?)?";
/* "DB = 3CD" or "PM = √3 a" gives no length: the number multiplies what follows it */
const NOT_PRODUCT = "(?!\\s*(?:[x*]\\s*)?\\(?\\s*[A-Z]{2}(?![A-Za-z])(?!\\s*=))(?!\\s*[x*]?\\s*[abkxy](?![A-Za-z]))(?!\\s*times\\b)";
function value(raw) {
  const m = /^(\d+(?:\.\d+)?)?\s*√\s*(\d+)$/.exec(raw.trim());
  if (m) return { x: (m[1] ? +m[1] : 1) * Math.sqrt(+m[2]), text: (m[1] || "") + "√" + m[2] };
  return { x: +raw, text: null };
}

/* ---------- one question being read ---------- */
class Q {
  constructor(text) {
    this.raw = String(text || ""); this.s = normalize(text); this.used = []; this.notes = [];
    this.lengths = []; this.angles = []; this.arcs = [];
    /* the unit the question uses; "none" when it gives bare numbers */
    const found = [["cm", /(?:(?:\d|\?)\s*|\bsq\.?\s*|\bcu\.?\s*|\bsquare\s+|\bcubic\s+)cm(?![A-Za-z])|\bcentimet(?:re|er)s?\b/i], ["mm", /\d\s*mm(?![A-Za-z])|\bmillimet(?:re|er)s?\b/i], ["km", /\d\s*km(?![A-Za-z])|\bkilomet(?:re|er)s?\b/i], ["m", /(?:\d\s*|\bsq\.?\s*)m(?![A-Za-z²(])|\bmet(?:re|er)s?\b/i]].filter(([, re]) => re.test(this.s));
    this.units = found.length ? found[0][0] : "none";
    this.mixed = found.length > 1;
    this.constants();
    this.facts();
  }
  /* the question with everything already understood blanked out, so that positions stay the same */
  open() {
    let s = this.s;
    for (const [a, b] of this.used) s = s.slice(0, a) + " ".repeat(b - a) + s.slice(b);
    return s;
  }
  has(re) { return re.test(this.s); }
  /* take a fact out of the question so that nothing is counted twice */
  take(re, fn) {
    const all = new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g");
    let m;
    const s = this.open();
    while ((m = all.exec(s))) {
      if (fn(m) !== false) this.used.push([m.index, m.index + m[0].length]);
    }
  }
  constants() {
    this.pi = "auto";
    this.take(/(?:π|\bpi\b)\s*(?:=|as|is|to be)\s*(22\s*\/\s*7|3\.14\d*)/i, m => { this.pi = m[1].startsWith("22") ? "22/7" : "3.14"; });
    this.take(/(22\s*\/\s*7|3\.14)\s+as\s+(?:the\s+value\s+of\s+)?(?:π|pi)\b/i, m => { this.pi = m[1].startsWith("22") ? "22/7" : "3.14"; });
    this.take(/√\s*(2|3)\s*(?:=|as|is)\s*(1\.\d+)/, m => {
      /* the textbook's own shaded triangle question uses the longer value */
      if (m[1] === "3" && m[2] === "1.732" && /equilateral/i.test(this.s) && /sector/i.test(this.s)) { this.root3 = m[2]; return; }
      if (Math.abs(+m[2] - K.m.BOOK[m[1]]) > 0.0005) this.odd = T`The question gives √${m[1]} = ${m[2]}, but this app works with √${m[1]} = ${K.m.BOOK[m[1]]}.`;
    });
  }
  facts() {
    const put = (list, name, raw, at) => { const v = value(raw); list.push({ name, x: v.x, text: v.text, at }); };
    this.take(new RegExp(`⌒([A-Z]{2,3})\\s*\\)?\\s*(?:=|is|measures)\\s*(${V})\\s*°?`), m => put(this.arcs, m[1], m[2], m.index));
    this.take(/∠\s*([A-Z]{1,3})\s*(?:=|is)\s*\(?\s*(-?\s*\d*(?:\.\d+)?)\s*x\s*(?:([+-])\s*(\d+(?:\.\d+)?))?\s*\)?\s*°?/, m => {
      const a = m[2].replace(/\s/g, "");
      this.angles.push({ name: m[1], a: a === "" ? 1 : a === "-" ? -1 : +a, b: m[3] ? (m[3] === "-" ? -1 : 1) * +m[4] : 0, expr: true, at: m.index });
    });
    this.take(new RegExp(`∠\\s*([A-Z]{1,3})\\s*(?:=|is|measures)\\s*(${V})\\s*°?`), m => put(this.angles, m[1], m[2], m.index));
    this.take(new RegExp(`(?<![A-Za-z∠⌒Δ□])([A-Z]{2})\\s*(?:=|is(?:\\s+equal\\s+to)?|measures|of\\s+length)\\s*(${V})(?!\\d|\\.\\d|\\s*/|\\s*:\\s*\\d)${NOT_PRODUCT}${UNIT}`), m => put(this.lengths, m[1], m[2], m.index));
  }
  /* what the question asks to find: the givens already understood are left out */
  get targets() {
    const s = this.open(), parts = [];
    const re = /\b(?:find(?:\s+out)?|calculate|determine|what\s+(?:is|are|will\s+be)|how\s+(?:long|much|far))\b\s*:?/gi;
    let m;
    while ((m = re.exec(s))) {
      const rest = s.slice(m.index + m[0].length);
      const end = rest.search(/(?:\.(?!\d)|\?|\bif\b|\bgiven\b|$)/i);
      parts.push(rest.slice(0, end < 0 ? rest.length : end));
    }
    return parts.join(" ; ").replace(/\s+/g, " ").trim();
  }
  /* the length of the segment with these two ends, in either order */
  length(a, b) { return this.lengths.find(l => l.name === a + b || l.name === b + a); }
  /* every number must have been understood */
  left() {
    const m = /\d+(?:\.\d+)?/.exec(this.open());
    return m ? m[0] : null;
  }
  /* split what is asked into the listed kinds; clean is false when something else is asked too */
  want(list) {
    let s = " " + this.targets + " ";
    const found = [];
    for (const [key, re] of list) s = s.replace(new RegExp(re.source, re.flags.includes("i") ? "gi" : "g"), (...m) => { found.push({ key, g: m.slice(1, -2) }); return " ; "; });
    s = s.replace(FILLER, " ");
    return { found, has: k => found.some(f => f.key === k), all: k => found.filter(f => f.key === k), clean: !/[A-Za-z∠⌒Δ□√]/.test(s) };
  }
  /* the first value stated in one of these ways; two different values for one thing are not accepted */
  stated(...patterns) {
    let out = null;
    for (const source of patterns) this.take(new RegExp(source.replace(/V/g, `(${V})${UNIT}`), "i"), m => {
      const v = value(m[m.length - 1]);
      if (out && Math.abs(out.x - v.x) > 1e-9) this.odd = T`The question gives two different values for the same thing.`;
      out = v;
    });
    return out;
  }
  /* a length named by its two end letters, in either order; marks it as used */
  seg(a, b) {
    const all = this.lengths.filter(l => l.name === a + b || l.name === b + a);
    for (const l of all) l.ok = true;
    if (all.some(l => Math.abs(l.x - all[0].x) > 1e-9)) this.odd = T`The question gives two different values for ${a + b}.`;
    return all[0] || null;
  }
  /* the first match whose captured point names really are capital letters */
  match(re) {
    const all = new RegExp(re.source, re.flags.replace("g", "") + "g");
    let m;
    while ((m = all.exec(this.s))) {
      if (m.slice(1).every(x => x === undefined || x === x.toUpperCase())) return m;
      all.lastIndex = m.index + 1;
    }
    return null;
  }
}
const FILLER = /\b(?:which|drawn|away|has|have|cm|the|its|their|of|a|an|and|also|then|each|both|length|lengths|measure|measures|value|values|segment|seg|side|is|are|be|will|it|this|that|these|from|to|in|on|at|circle|circles|following|i|ii|iii)\b/gi;
/* unused capital letters, for points the question does not name */
function spare(used, ...wanted) {
  const taken = new Set(used.join(""));
  return wanted.map(w => {
    for (const c of w + "ABCDEFGHJKLMNPQRSTUVWXYZ") if (!taken.has(c)) { taken.add(c); return c; }
  });
}
/* put values, with any surds as typed, in the form the solver takes */
function numbers(map) {
  const out = {}, text = {};
  for (const k in map) if (map[k]) { out[k] = map[k].x; if (map[k].text) text[k] = map[k].text; }
  out.text = text;
  return out;
}

/* ---------- reading ---------- */
const BUILD = /\b(?:construct|draw)\b|रचना|आकृति\s+(?:खींच|बना)|काढा|बनाइए|खींचिए|रचें/i;
const unsure = message => ({ status: "ask", message });
/* "(A) 15 (B) 13 (C) 5 (D) 12" at the end of a question: the choices are set aside, the question is
   solved on its own, and the choice that agrees with the answer is named */
const OPTIONS = /\(\s*A\s*\)\s*([\s\S]+?)\s*\(\s*B\s*\)\s*([\s\S]+?)\s*\(\s*C\s*\)\s*([\s\S]+?)\s*\(\s*D\s*\)\s*([\s\S]+?)\s*$/;
function read(text, figures) {
  const first = readUsual(text, figures, RULES);
  if (first.status === "ok" || first.status === "construction" || !WORDS.length) return first;
  const word = readUsual(text, figures, WORDS);
  return word.status === "ok" ? word : first;
}
/* a question refused as typed is tried once more in the books' usual words */
function readUsual(text, figures, rules) {
  const first = readAs(text, figures, rules);
  if (first.status !== "ask" && first.status !== "unsupported") return first;
  const usual = PHRASES.reduce((s, [re, words]) => s.replace(re, words), String(text || ""));
  if (usual === String(text || "")) return first;
  const second = readAs(usual, figures, rules);
  return second.status === "ok" || second.status === "wrong" ? second : first;
}
function readAs(text, figures, rules) {
  if (!String(text || "").trim()) return unsure(T`Type the question first.`);
  let options = null;
  const listed = OPTIONS.exec(String(text));
  if (listed && listed.index > 0 && listed.slice(1).every(o => o.length < 60)) {
    options = listed.slice(1);
    text = String(text).slice(0, listed.index);
  }
  if (BUILD.test(text) && !/\b(?:find|calculate|prove|determine)\b/i.test(text)) return { status: "construction", message: T`This looks like a construction question. Switch to Construction to have it drawn.` };
  const q = new Q(text);
  q.figures = figures || [];
  q.options = options;
  /* "show that" is taken only by the rules that can check the statement by working it out */
  const proof = /\b(?:prove|show\s+that|verify)\b|सिद्ध|साबित/i.test(q.s);
  const unproved = { status: "unsupported", message: T`I cannot prove this one yet. Only some textbook proofs are covered so far.` };
  if (q.odd) return unsure(q.odd);
  let out = null;
  for (const rule of rules) if ((!proof || rule.proofs) && (!q.mixed || rule.mixed) && (out = rule(q))) break;
  /* two units in one question: only the rules that convert them may take it */
  if (!out && q.mixed) return unsure(T`This question mixes two units. Change them to one unit and ask again.`);
  if (!out && proof) return unproved;
  if (!out && q.has(/\bfig(?:ure)?\b/i) && !q.lengths.length && !q.angles.length && !q.figures.length) return { status: "ask", message: T`This question needs its figure. Add a photo of it, or type the lengths and angles shown in the figure.` };
  /* areas of two triangles and a height: which lines are perpendicular is only in the figure */
  if (!out && q.has(/A\s*\(\s*Δ/) && q.has(/\bfind\b/i) && q.lengths.length && !q.has(/⊥|perpendicular|altitude|height/i)) return { status: "ask", message: T`If the figure shows heights, type them too, for example: PM ⊥ QS.` };
  if (!out) return { status: "unsupported", message: T`I cannot solve this one surely yet. Check the wording, or choose the kind of question under Presets.` };
  /* q.shown says which of the photo's diagrams the rule took, so that the screen can show it */
  const done = r => q.shown === undefined ? r : Object.assign({}, r, { figure: q.shown });
  if (out.status) return done(out);
  if (q.odd) return done(unsure(q.odd));
  const idle = [...q.lengths, ...q.angles, ...q.arcs].find(f => !f.ok);
  if (idle) return done(unsure(T`I could not tell how ${idle.name} is used here, so I have not solved it. Check the wording, or use Presets.`));
  const extra = q.left();
  if (extra !== null) return done(unsure(T`I could not tell what the number ${extra} means here, so I have not solved it. Check the wording, or use Presets.`));
  const values = Object.assign(K.defaults(K.byId(out.id)), { u: q.units }, out.values);
  /* a rule that already answered by choosing among them needs no second choosing */
  if (q.options && !q.chosen) values.choices = q.options;
  const got = K.run(out.id, values);
  if (got.error) return done({ status: got.wrong ? "wrong" : "limit", message: got.error });
  return done({ status: "ok", id: out.id, values, question: got.lesson.question.map(l => /[.?!।]$/.test(l) ? l : l + ".").join(" "), notes: K.relabel([...(out.notes || []), ...q.notes], values.u) });
}

const api = { read, RULES, WORDS, PHRASES, normalize, Q, unsure, spare, numbers, value, V, UNIT };
if (node) module.exports = api; else g.SolveReader = api;
})(this);
