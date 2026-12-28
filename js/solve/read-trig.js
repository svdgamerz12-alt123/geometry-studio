/* Reading rules for Trigonometry. These are tried before the others, so each one returns null unless
   the question clearly is its own kind. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const R = node ? require("./read.js") : g.SolveReader, T = (node ? require("../i18n.js") : g.I18N).T;
const M = node ? require("./trig-math.js") : g.TrigMath;
const { unsure, numbers, value, V } = R;
const beyond = () => ({ status: "unsupported", message: T`I cannot find all the parts this question asks for yet, so I have not solved it.` });
const missing = () => unsure(T`The question does not give enough to find what it asks, or I could not read all of it.`);
const brackets = () => unsure(T`I could not read this expression surely. Put brackets around the top and the bottom of every fraction.`);
/* the whole question has been understood */
const all = q => { q.used.push([0, q.s.length]); };
const RATIO = /(?<![A-Za-z])(?:sin|cos|tan|cot|sec|cosec|csc)(?![a-z])/i;
/* the words as typed, without the question number and the remarks about the angle */
function clean(q) {
  return String(q.raw).normalize("NFC").replace(/[\u00a0\u2000-\u200b]/g, " ").replace(/\s+/g, " ").trim()
    .replace(/^(?:Q(?:ue(?:stion)?)?\s*\.?\s*\d+\s*[.):]?|\(\s*(?:\d{1,2}|[ivx]{1,4})\s*\)(?=\s*(?:Prove|If|Find|Show|sin|cos|tan|cot|sec|cosec|√|\())|\d{1,2}\s*[.)](?=\s+\D))\s*/i, "")
    .replace(/[,;]?\s*\(?\s*(?:where|when|if|for)\s+(?:∠\s*)?(?:θ|A|theta|the angle)\s+is\s+(?:an?\s+)?acute(?:\s+angle)?\s*\)?/i, "")
    .replace(/\(\s*(?:θ|A)\s+is\s+(?:an?\s+)?acute(?:\s+angle)?\s*\)/i, "")
    .replace(/[,;]?\s*(?:where\s+)?0°?\s*<\s*(?:θ|A)\s*<\s*90°/i, "").replace(/\s*[.।?]+\s*$/, "").trim();
}

/* ---------- prove an identity ---------- */
const THEOREMS = [["trig-thm-sin", "sin^2θ+cos^2θ=1"], ["trig-thm-tan", "1+tan^2θ=sec^2θ"], ["trig-thm-cot", "1+cot^2θ=cosec^2θ"]];
function identity(q) {
  let s = clean(q);
  const asked = /^(?:prove|show|verify)(?:\s+that)?(?:\s+the\s+following(?:\s+identity)?)?(?:\s+identity)?\s*[:\-–]?\s*/i.exec(s);
  if (asked) s = s.slice(asked[0].length);
  if (!RATIO.test(s) || s.split("=").length !== 2) return null;
  /* a bare equation is a question about the identity only when nothing but the expressions is there */
  if (/\b(?:if|find|prove|show|then|given|value|angle)\b/i.test(s)) return null;
  const [lhs, rhs] = s.split("=").map(x => x.trim()), a = M.parse(lhs), b = M.parse(rhs);
  if (!a || !b) return asked ? brackets() : null;
  if (!a.usesAngle && !b.usesAngle) return null;
  if (a.usesAngle && b.usesAngle && a.angle !== b.angle) return beyond();
  all(q);
  const th = a.usesAngle ? a.angle : b.angle;
  const flat = s.replace(/\s+/g, "").replace(/²/g, "^2").replace(/theta/gi, "θ").replace(new RegExp(th, "g"), "θ");
  const theorem = THEOREMS.find(t => t[1] === flat);
  if (theorem) return { id: theorem[0], values: { th } };
  return { id: "trig-identity", values: { lhs, rhs } };
}
identity.proofs = true;

/* ---------- one ratio given, the others asked ---------- */
const F = "(sin|cos|tan|cot|sec|cosec|csc)", A = "\\s*(θ|theta|A)";
const NUMBER = `(?:${V})`, VALUE = `(${NUMBER}(?:\\s*\\/\\s*${NUMBER})?)`;
const named = f => f.toLowerCase() === "csc" ? "cosec" : f.toLowerCase();
/* "a f θ = b g θ" is one ratio */
const QUOTIENT = { "sin/cos": ["tan", false], "cos/sin": ["cot", false], "sec/cosec": ["tan", false], "cosec/sec": ["cot", false] };
function fraction(text) {
  const [top, bottom] = text.split("/").map(x => x.trim()), p = value(top), r = bottom ? value(bottom) : { x: 1, text: null };
  return { p, q: r };
}
function given(s) {
  let m;
  /* 5 sec θ − 12 cosec θ = 0, or 3 sin θ = 4 cos θ */
  const k = "(\\d*)\\s*";
  if ((m = new RegExp(`${k}${F}${A}\\s*(?:[-−]\\s*${k}${F}\\s*\\3\\s*=\\s*0|=\\s*${k}${F}\\s*\\3)(?![A-Za-z0-9])`, "i").exec(s))) {
    const a = +(m[1] || 1), f = named(m[2]), b = +((m[5] !== undefined ? m[4] : m[6]) || 1), g2 = named(m[5] || m[7]), pair = QUOTIENT[f + "/" + g2];
    if (!pair || !a || !b) return null;
    return { given: pair[0], p: { x: b, text: null }, q: { x: a, text: null }, th: m[3], from: m[0].trim(), at: [m.index, m[0].length] };
  }
  /* sin θ = 7/25, √3 tan θ = 1, 25 sin θ = 7 */
  if (!(m = new RegExp(`(?:((?:\\d+(?:\\.\\d+)?)?\\s*√\\s*\\d+|\\d+)\\s*)?${F}${A}\\s*=\\s*${VALUE}(?!\\.\\d|\\s*(?:[(√θ]|sin|cos|tan|cot|sec|cosec|A(?![a-z])|[x*+−\\-]))`, "i").exec(s))) return null;
  const v = fraction(m[4]), coefficient = m[1] ? value(m[1]) : null;
  if (!coefficient) return { given: named(m[2]), p: v.p, q: v.q, th: m[3], from: null, at: [m.index, m[0].length] };
  if (m[4].includes("/") || v.q.x !== 1) return null;
  return { given: named(m[2]), p: v.p, q: coefficient, th: m[3], from: m[0].trim(), at: [m.index, m[0].length] };
}
function ratios(q) {
  const s = clean(q).replace(/\btheta\b/gi, "θ");
  if (!/^(?:if|given|when)\b/i.test(s) && !/\bif\b/i.test(s)) return null;
  const g1 = given(s);
  if (!g1) return null;
  const rest = (s.slice(0, g1.at[0]) + " ; " + s.slice(g1.at[0] + g1.at[1])).trim();
  let m = /\b(?:find(?:\s+out)?|calculate|determine|what\s+(?:is|are|will\s+be))\b\s*:?\s*(.+)$/i.exec(rest);
  const blank = !m && new RegExp(`^(?:if|given|when)?[\\s;,]*then\\s+(?:the\\s+value\\s+of\\s+)?(${F}${A}(?:\\s*[,&]\\s*${F}${A})*)\\s*(?:=|is)\\s*(?:\\?|…+|_+)?$`, "i").exec(rest.replace(/\s+/g, " "));
  if (blank) m = Object.assign([blank[0], blank[1]], { index: 0 });
  if (!m) return null;
  if (!blank && !/^(?:if|given|when)?[\s;,]*(?:that)?[\s;,]*(?:then)?[\s;,]*$/i.test(rest.slice(0, m.index).trim())) return beyond();
  let want = m[1].trim().replace(/^(?:the\s+)?(?:values?\s+of\s+)?(?:the\s+)?/i, "").trim();
  want = want.replace(/,?\s*(?:by\s+)?using\s+(?:the\s+)?(?:trigonometric(?:al)?\s+)?(?:identity|identities)$/i, "").trim();
  const values = { given: g1.given, p: g1.p.x, q: g1.q.x, th: g1.th === "theta" ? "θ" : g1.th, text: {} };
  if (g1.p.text) values.text.p = g1.p.text;
  if (g1.q.text) values.text.q = g1.q.text;
  if (g1.from) values.from = g1.from;
  if (/^(?:(?:all|the|other|remaining|rest|five|of|trigonometric(?:al)?)\s+)*(?:(?:trigonometric(?:al)?\s+)?ratios)(?:\s+of\s+(?:θ|A))?$/i.test(want)) values.find = [];
  else {
    const one = new RegExp(`^${F}${A}$`, "i"), list = want.split(/\s*(?:,|&|\band\b)\s*(?:the\s+values?\s+of\s+)?/i).filter(Boolean).map(x => one.exec(x.trim()));
    if (list.length && list.every(Boolean)) {
      if (list.some(x => x[2].replace("theta", "θ") !== values.th)) return beyond();
      values.find = list.map(x => named(x[1]));
    } else {
      const e = M.parse(want);
      if (!e || !e.usesAngle || e.angle !== values.th || want.includes("=")) return beyond();
      values.expr = want; values.find = [];
    }
  }
  if (!g1.p.text && !g1.q.text && !(Number.isInteger(values.p) && Number.isInteger(values.q))) {
    values.from = values.from || `${g1.given} ${values.th} = ${values.p}${values.q === 1 ? "" : "/" + values.q}`;
    while (!(Number.isInteger(values.p) && Number.isInteger(values.q)) && values.p < 1e7 && values.q < 1e7) { values.p = +(values.p * 10).toFixed(6); values.q = +(values.q * 10).toFixed(6); }
  }
  if (values.q === 0) return unsure(T`The bottom of the fraction cannot be 0.`);
  all(q);
  return { id: "trig-ratios", values };
}

/* ---------- a condition about the angle, then something to find or prove ---------- */
/* a small reader for an expression in one letter, to check the value the question states */
function letterValue(src, letter, x) {
  const t = src.replace(/²/g, "^2").replace(/[−–]/g, "-").match(/\d+(?:\.\d+)?|[a-z]|[()+\-*\/^]/g) || [];
  let i = 0, bad = t.join("") !== src.replace(/²/g, "^2").replace(/[−–]/g, "-").replace(/\s+/g, "");
  const atom = () => {
    const c = t[i++];
    if (c === "(") { const v = sum(); if (t[i++] !== ")") bad = true; return v; }
    if (c === letter) return x;
    if (/^\d/.test(c || "")) return +c;
    if (c === "-") return -atom();
    bad = true; return NaN;
  };
  const power = () => { let v = atom(); if (t[i] === "^") { i++; v **= atom(); } return v; };
  const term = () => { let v = power(); for (;;) { if (t[i] === "*") { i++; v *= power(); } else if (t[i] === "/") { i++; v /= power(); } else if (t[i] === letter || t[i] === "(") v *= power(); else return v; } };
  const sum = () => { let v = term(); while (t[i] === "+" || t[i] === "-") v = t[i++] === "+" ? v + term() : v - term(); return v; };
  const out = sum();
  return bad || i !== t.length ? NaN : out;
}
function conditions(q) {
  let s = clean(q).replace(/\btheta\b/gi, "θ").replace(/[−–]/g, "-");
  const m = /^(?:if|given(?:\s+that)?)\s+(.+?)\s*(?:,\s*(?:then\s+)?|\s+then\s+|\.\s+)(?:then\s+)?(prove|show|find|what\s+is|calculate)\b\s*(?:that|the\s+values?\s+of|out\s+the\s+value\s+of)?\s*:?\s*(.+)$/i.exec(s);
  if (!m) return null;
  const th = (/θ/.exec(m[1]) || /(?<![a-z])A(?![a-z])/.exec(m[1]) || [])[0];
  if (!th) return null;
  const flat = x => x.replace(/\s+/g, "").replace(/²/g, "^2").replace(/³/g, "^3").replace(/⁴/g, "^4").replace(/csc/gi, "cosec").replace(new RegExp(th, "g"), "θ")
    .replace(/1\/\(?tan(\^\d)?θ\)?/gi, "cot$1θ").replace(/1\/\(?sin(\^\d)?θ\)?/gi, "cosec$1θ").replace(/1\/\(?cos(?!ec)(\^\d)?θ\)?/gi, "sec$1θ").replace(/[·×.*]/g, "").toLowerCase();
  const sides = m[1].split("=").map(x => x.trim());
  if (sides.length !== 2) return null;
  const c = flat(sides[0]), k = sides[1].replace(/\s+/g, "");
  const prove = /^(prove|show)$/i.test(m[2]);
  let lhs = m[3].trim(), rhs = null;
  if (prove) { const p = lhs.split("=").map(x => x.trim()); if (p.length !== 2) return null; [lhs, rhs] = p; }
  else if (lhs.includes("=")) return null;
  const either = (a, b) => [`${a}+${b}`, `${b}+${a}`];
  const is = (x, a, b) => either(a, b).includes(x);
  /* not a pair this rule knows: the other rules may */
  const no = () => null;
  const wrong = () => ({ status: "wrong", message: T`The value to be proved does not follow from the condition. Check the question.` });
  const values = { th, text: {} };
  if (prove) values.prove = true;
  const done_ = () => { all(q); return { id: "trig-given", values }; };
  /* sin θ + sin² θ = 1 */
  for (const [kind, a, b] of [["one", "sin", "cos"], ["onec", "cos", "sin"]]) {
    if (!is(c, `${a}θ`, `${a}^2θ`) || k !== "1") continue;
    let l = flat(lhs), r = rhs && flat(rhs);
    if (prove && l === "1") [l, r] = [r, l];
    if (!is(l, `${b}^2θ`, `${b}^4θ`)) return no();
    if (prove && r !== "1") return wrong();
    Object.assign(values, { kind, k: 1 });
    return done_();
  }
  const number = x => { const n = /^(-?\d+(?:\.\d+)?)(?:\/(\d+(?:\.\d+)?))?$/.exec(x.replace(/\s+/g, "")); return n ? +n[1] / (n[2] ? +n[2] : 1) : NaN; };
  /* which side of a "prove" is the expression and which its value */
  const match = pick => {
    if (!prove) return { want: pick(flat(lhs)), stated: null };
    const first = pick(flat(lhs));
    return first ? { want: first, stated: rhs } : { want: pick(flat(rhs)), stated: lhs };
  };
  for (const [kind, a, b] of [["tan", "tan", "cot"], ["sin", "sin", "cosec"], ["cos", "cos", "sec"]]) {
    if (!is(c, `${a}θ`, `${b}θ`)) continue;
    const K_ = number(k);
    if (!Number.isInteger(K_)) return no();
    const { want, stated } = match(x => ["sq", "cube", "fourth"].find((w, i) => is(x, `${a}^${i + 2}θ`, `${b}^${i + 2}θ`)));
    if (!want) return no();
    const out = want === "sq" ? K_ * K_ - 2 : want === "cube" ? K_ ** 3 - 3 * K_ : (K_ * K_ - 2) ** 2 - 2;
    if (stated !== null && K_ >= 2 && !(Math.abs(number(stated) - out) < 1e-9)) return wrong();
    Object.assign(values, { kind, k: K_, find: want });
    return done_();
  }
  for (const [kind, sign] of [["sum", "+"], ["diff", "-"]]) {
    if (!(kind === "sum" ? is(c, "sinθ", "cosθ") : c === "sinθ-cosθ")) continue;
    const root = /^√(\d+)$/.exec(k), K_ = root ? Math.sqrt(+root[1]) : number(k);
    if (!Number.isFinite(K_)) return no();
    const { want, stated } = match(x => is(x, "tanθ", "cotθ") ? "tancot" : ["sinθcosθ", "cosθsinθ"].includes(x) ? "sc" : is(x, "secθ", "cosecθ") ? "seccosec" : is(x, "sin^3θ", "cos^3θ") ? "cubes" : null);
    if (!want || ((want === "seccosec" || want === "cubes") && (kind === "diff" || root))) return no();
    const prod = (kind === "sum" ? K_ * K_ - 1 : 1 - K_ * K_) / 2;
    const out = want === "sc" ? prod : want === "tancot" ? 1 / prod : want === "seccosec" ? K_ / prod : K_ * (1 - prod);
    if (stated !== null && !(Math.abs(number(stated) - out) < 1e-6)) return wrong();
    Object.assign(values, { kind, k: root ? K_ : number(k), find: want });
    if (root) values.text.k = k;
    return done_();
  }
  for (const [kind, a, b] of [["secant", "sec", "tan"], ["cosecant", "cosec", "cot"]]) {
    if (!is(c, `${a}θ`, `${b}θ`)) continue;
    const letter = /^[pqkm]$/.test(k) ? k : null, K_ = letter ? 2 : number(k);
    if (!letter && !Number.isFinite(K_)) return no();
    const { want, stated } = match(x => ["sin", "cos", "tan", "cot", "sec", "cosec"].find(f => x === f + "θ"));
    if (!want || (kind === "secant" && !["sec", "tan", "sin", "cos"].includes(want))) return no();
    if (stated !== null) {
      for (const p of letter ? [2, 3.7] : [K_]) {
        const plus = (p * p + 1) / (2 * p), minus = (p * p - 1) / (2 * p);
        const table = kind === "secant" ? { sec: plus, tan: minus, sin: minus / plus, cos: 1 / plus } : { cosec: plus, cot: minus, cos: minus / plus, sin: 1 / plus, tan: 1 / minus };
        const got = letter ? letterValue(stated, letter, p) : number(stated);
        if (!Number.isFinite(got)) return no();
        if (Math.abs(got - table[want]) > 1e-7) return wrong();
      }
    }
    Object.assign(values, { kind, k: K_, find: want });
    if (letter) values.letter = letter;
    return done_();
  }
  return null;
}
conditions.proofs = true;

/* ---------- standard angles ---------- */
function standard(q) {
  let s = clean(q);
  const asked = /=\s*\?\s*$/.test(String(q.raw).trim()) || /^(?:find|calculate|evaluate|simplify|what\s+is|write)\s*(?:out\s+)?(?:the\s+)?(?:value\s+of\s+)?\s*:?\s*/i.exec(s);
  const head = /^(?:find|calculate|evaluate|simplify|what\s+is|write)\s*(?:out\s+)?(?:the\s+)?(?:value\s+of\s+)?\s*:?\s*/i.exec(s);
  if (head) s = s.slice(head[0].length);
  s = s.replace(/\s*=\s*(?:\?|…+|_+)?\s*$/, "").trim();
  if (!RATIO.test(s) || s.includes("=")) return null;
  const e = M.parse(s);
  if (!e) return null;
  if (e.usesAngle && !asked && !/^simplify\s*:?\s*/i.test(s)) return null;
  all(q);
  return { id: e.usesAngle ? "trig-simplify" : "trig-value", values: { expr: s } };
}

/* ---------- heights and distances ---------- */
const LEN = `(${V})\\s*(?:m(?![A-Za-z²])|met(?:re|er)s?(?![A-Za-z]))`;
const THING = "(?:church|tower|building|lighthouse|light\\s*house|tree|pole|temple|hill|cliff|monument|chimney|wall|house|statue|minar|flagstaff|mast)";
/* "sin 70° = 0.94" is given: a ladder on a platform, or a plane coming down */
function givenSine(q) {
  const s = String(q.s).replace(/degrees?/gi, "°").replace(/(\d)\s+°/g, "$1°");
  const sine = /sin\s*(\d+(?:\.\d+)?)\s*°\s*=\s*(0?\.\d+)/i.exec(s);
  if (!sine) return null;
  const rest = s.slice(0, sine.index) + " " + s.slice(sine.index + sine[0].length);
  const deg = +sine[1], one = re => { const m = [...rest.matchAll(re)]; return m.length === 1 ? +m[0][1] : null; };
  const angles = [...rest.matchAll(/(\d+(?:\.\d+)?)\s*°/g)].map(m => +m[1]);
  if (!angles.length || angles.some(a => a !== deg)) return null;
  const numbers_ = (rest.replace(/\d+(?:\.\d+)?\s*°/g, " ").match(/\d+(?:\.\d+)?/g) || []).length;
  const len = "(\\d+(?:\\.\\d+)?)\\s*(?:m(?![A-Za-z])|met(?:re|er)s?(?![A-Za-z]))";
  if (/ladder/i.test(rest) && /platform/i.test(rest) && /height/i.test(rest)) {
    const l = one(new RegExp("(?:extended|length)[^.]{0,30}?(?:up\\s*to|is|of)\\s+" + len, "gi")) ?? one(new RegExp(len + "\\s+long\\s+ladder", "gi")) ?? one(new RegExp("ladder\\s+of\\s+length\\s+" + len, "gi"));
    const p = one(new RegExp("platform\\s+is\\s+(?:at\\s+a\\s+height\\s+of\\s+)?" + len, "gi"));
    if (l === null || p === null || numbers_ !== 2) return null;
    all(q);
    return { id: "ht-ladder", values: numbers({ l: value(String(l)), p: value(String(p)), angle: value(String(deg)), sine: value(sine[2]) }) };
  }
  if (/plane|pilot/i.test(rest) && /depression/i.test(rest) && /land/i.test(rest) && /height/i.test(rest)) {
    const speed = one(/(\d+(?:\.\d+)?)\s*(?:km\s*\/\s*h(?:r|our)?|kmph|km\s+per\s+hour)(?![A-Za-z])/gi), t = one(/(\d+(?:\.\d+)?)\s*(?:seconds|second|secs?)(?![A-Za-z])/gi);
    if (speed === null || t === null || numbers_ !== 2) return null;
    all(q);
    return { id: "ht-descent", values: numbers({ speed: value(String(speed)), t: value(String(t)), angle: value(String(deg)), sine: value(sine[2]) }) };
  }
  return null;
}

/* "seen at a higher level from the horizontal line, the angle formed is …" */
function sightAngle(q) {
  const s = String(q.s);
  if (!/horizontal/i.test(s) || !/angle/i.test(s) || /\d/.test(s.replace(/\([A-D]\)\s*0\b/g, ""))) return null;
  if (!(q.options || []).some(o => /elevation|depression/i.test(o))) return null;
  const up = /higher|above|upward|look(?:ing)?\s+up|see(?:ing)?\s+up/i.test(s), down = /lower|below|downward|look(?:ing)?\s+down/i.test(s);
  if (up === down) return null;
  all(q);
  return { id: "sight-angle", values: { dir: up ? "up" : "down" } };
}

const UPRIGHT_ANGLE = /(?:°|\bangle)\s*(?:with|to)\s+(?:the\s+|a\s+)?(?:vertical\b|wall\b|pole\b)|\bangle\s+between\s+(?:the\s+|a\s+)?(?:ladder|string|rope|wire)\s+and\s+(?:the\s+|a\s+)?(?:wall|vertical|pole)|(?:with|to)\s+(?:the\s+|a\s+)?(?:vertical|wall)(?:\s+wall)?\s+(?:an?\s+angle|is\s+\d|of\s+\d)/i;
function heights(q) {
  if (!q.has(/angle|shadow|slide|ladder|string|wire|rope|broke/i) || q.has(/[Δ□⌒∠]|\bcircle|\btriangle|\bchord|\btangent/i)) return null;
  if (!q.has(/angles?\s+of\s+(?:elevation|depression)|(?:makes?|making|made|forms?|forming|inclined)\b[^.?]*\b(?:angle|ground|horizontal)|angle\s+made|\bat\s+an\s+angle\s+of\s+\d/i) && !q.has(UPRIGHT_ANGLE)) return null;
  if (!q.has(/metre|meter|\d\s*m(?![A-Za-z])/i)) return null;
  const s = clean(q).replace(/light[\s-]+house/gi, "lighthouse").replace(/\s*\(?\s*(?:use|take|given)?\s*,?\s*√\s*[23]\s*=\s*1\.\d+\s*\)?\s*\.?/gi, " ").replace(/degrees?/gi, "°").replace(/(\d)\s+°/g, "$1°");
  const used = [];
  const take = re => {
    const r = new RegExp(re, "gi"); let m, out = null;
    while ((m = r.exec(s))) {
      const a = m.index, b = a + m[0].length;
      if (used.some(([x, y]) => a < y && x < b)) continue;
      used.push([a, b]);
      if (out && out !== m[1]) return { clash: true };
      out = m[1];
    }
    return out && { ...value(out), raw: out };
  };
  const angles = [...s.matchAll(/(\d+(?:\.\d+)?)\s*°/g)].map(m => +m[1]);
  if (angles.some(a => ![30, 45, 60].includes(a))) return unsure(T`I can solve heights and distances for angles of 30°, 45° and 60° only.`);
  const elevation = /angles?\s+of\s+elevation|elevation\s+of/i.test(s), depression = /depression/i.test(s);
  const numbersLeft = () => { let t = s; for (const [a, b] of used) t = t.slice(0, a) + " ".repeat(b - a) + t.slice(b); return /\d/.test(t.replace(/\d+(?:\.\d+)?\s*°/g, " ")); };
  const asks = (/(?:\b(?:find(?:\s+out)?|calculate|determine|what\s+(?:is|will\s+be|was)|how\s+(?:far|high|tall|long)|at\s+what\s+height)\b)[^]*$/i.exec(s) || [""])[0];
  if (!asks) return null;
  const finish = (id, values) => { if (numbersLeft()) return unsure(T`I could not tell what one of the numbers means here, so I have not solved it.`); all(q); return { id, values }; };
  const pack = map => numbers(map);

  /* two buildings on opposite sides of a road */
  if (/two\s+buildings/i.test(s)) {
    const w = take(`(?:road|street)\\s+of\\s+width\\s+${LEN}`) || take(`(?:road|street)\\s+(?:which\\s+is\\s+)?${LEN}\\s+wide`) || take(`width\\s+of\\s+(?:the\\s+)?(?:road|street)\\s+is\\s+${LEN}`) || take(`${LEN}\\s+wide\\s+(?:road|street)`);
    const h = take(`first\\s+(?:building|one)[^.]{0,30}?(?:which\\s+is\\s+|is\\s+|of\\s+height\\s+|having\\s+(?:a\\s+)?height\\s+of\\s+)${LEN}(?:\\s+(?:high|tall))?`) || take(`height\\s+of\\s+(?:the\\s+)?first\\s+(?:building\\s+)?is\\s+${LEN}`);
    if (!w || !h || angles.length !== 1 || !elevation || depression) return missing();
    if (!/height\s+of\s+(?:the\s+)?(?:second|other)/i.test(asks)) return beyond();
    return finish("ht-buildings", Object.assign(pack({ w, h }), { angle: String(angles[0]) }));
  }
  /* the shapes that need two right angled triangles */
  const degrees = angles.map(String);
  /* "makes 60° with the wall": that angle is measured from the upright, not from the ground */
  const upright = !elevation && !depression && UPRIGHT_ANGLE.test(s) && !/(?:ground|horizontal|bank|level)\b/i.test(s.replace(/from\s+the\s+ground|on\s+the\s+ground|above\s+the\s+ground|level\s+ground/gi, ""));
  if (UPRIGHT_ANGLE.test(s) && !elevation && !depression && !(upright && angles.length === 1 && /ladder|string|rope|wire|slide/i.test(s) && !/broke|two\b|another|second/i.test(s))) return beyond();
  const askHeight = /\bheight|how\s+(?:high|tall)/i.test(asks);
  /* two equal poles, one on each side of a road */
  if (/two\s+(?:poles|pillars|posts|towers|buildings)/i.test(s) && /equal\s+heights?|same\s+height/i.test(s)) {
    const w = take(`(?:road|street)\\s+(?:which\\s+is\\s+|is\\s+|of\\s+width\\s+)?${LEN}(?:\\s+(?:wide|broad))?`) || take(`${LEN}\\s+(?:wide|broad)\\s+(?:road|street)`) || take(`width\\s+of\\s+(?:the\\s+)?(?:road|street)\\s+is\\s+${LEN}`);
    if (!w || w.clash || angles.length !== 2 || !elevation || depression || !/between|on\s+the\s+road/i.test(s)) return missing();
    if (!askHeight) return beyond();
    return finish("ht-pillars", Object.assign(pack({ w }), { a: degrees[0], b: degrees[1] }));
  }
  /* something flying level */
  if (/aeroplane|airplane|\bplane\b|\bjet\b|helicopter/i.test(s) && /speed/i.test(asks)) {
    const h = take(`height\\s+of\\s+${LEN}`) || take(`${LEN}\\s+above`) || take(`(?:flying|flies)\\s+(?:level\\s+|horizontally\\s+)?(?:at\\s+)?(?:a\\s+height\\s+of\\s+)?${LEN}\\s*(?:high)?`);
    const time = take(`(\\d+(?:\\.\\d+)?)\\s*(?:seconds|second|secs?\\b)`);
    if (!h || h.clash || !time || time.clash || angles.length !== 2 || !elevation || depression || !(angles[0] > angles[1])) return missing();
    return finish("ht-plane", Object.assign(pack({ h, t: time }), { a: degrees[0], b: degrees[1] }));
  }
  /* two things seen from a height */
  if (depression && /(?:two|2)\s+(?:ships|boats|cars|points|objects|stones|buses)|another\s+(?:ship|boat|car)/i.test(s)) {
    const opposite = /opposite\s+(?:sides|directions)|either\s+side|both\s+sides/i.test(s), same = /same\s+(?:side|direction|straight\s+line)|one\s+behind/i.test(s) && !opposite;
    const h = take(`(?:lighthouse|light\\s+house|cliff|tower|building|hill)\\s+(?:of\\s+height\\s+|which\\s+is\\s+|is\\s+)?${LEN}(?:\\s+(?:high|tall))?`) || take(`${LEN}\\s+(?:high|tall)\\s+(?:lighthouse|light\\s+house|cliff|tower|building|hill)`) || take(`height\\s+of\\s+(?:the\\s+)?(?:lighthouse|light\\s+house|cliff|tower|building|hill)\\s+is\\s+${LEN}`);
    if (!h || h.clash || angles.length !== 2 || elevation || opposite === same) return missing();
    if (!/distance\s+between|how\s+far\s+apart/i.test(asks)) return beyond();
    return finish("ht-two", Object.assign(pack({ x: h }), { where: opposite ? "opposite" : "same", a: degrees[0], b: degrees[1], known: "height" }));
  }
  /* from the top of one building: top of another above, its foot below */
  if (elevation && depression && /top\s+of/i.test(s) && /foot|base|bottom/i.test(s)) {
    const h = take(`from\\s+(?:the\\s+)?(?:top|roof|terrace)\\s+of\\s+(?:a\\s+|an\\s+|the\\s+)?${LEN}\\s+(?:high\\s+|tall\\s+)?${THING}`) || take(`from\\s+(?:the\\s+)?(?:top|roof|terrace)\\s+of\\s+(?:a\\s+|an\\s+|the\\s+)?${THING}\\s+(?:of\\s+height\\s+|which\\s+is\\s+)?${LEN}(?:\\s+(?:high|tall))?`) || take(`window\\s+(?:of\\s+(?:a\\s+|the\\s+)?[a-z]+\\s+)?(?:which\\s+is\\s+|is\\s+|at\\s+a\\s+height\\s+of\\s+)?${LEN}\\s+(?:above|high\\s+from)`);
    if (!h || h.clash || angles.length !== 2) return missing();
    let up, low;
    if (/elevation\s+and\s+(?:the\s+)?(?:angle\s+of\s+)?depression/i.test(s)) [up, low] = angles;
    else if (/depression\s+and\s+(?:the\s+)?(?:angle\s+of\s+)?elevation/i.test(s)) [low, up] = angles;
    else { up = +(/elevation[^°]*?(\d+)\s*°/i.exec(s) || [])[1]; low = +(/depression[^°]*?(\d+)\s*°/i.exec(s) || [])[1]; }
    if (!up || !low || !askHeight && !/distance|how\s+far/i.test(asks)) return beyond();
    return finish("ht-across", Object.assign(pack({ h }), { up: String(up), low: String(low) }));
  }
  /* each top seen from the foot of the other */
  const mutual = [...s.matchAll(/top\s+of\s+(?:a|an|the)\s+([a-z]+)\s+from\s+(?:the\s+)?(?:foot|base|bottom)\s+of\s+(?:a|an|the)\s+([a-z]+)\s+is\s+(\d+)\s*°/gi)];
  if (mutual.length === 2 && elevation && !depression && angles.length === 2) {
    const [x, y] = mutual.map(m => ({ top: m[1].toLowerCase(), from: m[2].toLowerCase(), angle: m[3] }));
    if (x.top === y.top || x.top !== y.from || y.top !== x.from) return missing();
    let known = null, h = null;
    for (const one of [x, y]) {
      const got = take(`(?:height\\s+of\\s+(?:the\\s+)?${one.top}\\s+is\\s+|${one.top}\\s+is\\s+|if\\s+(?:the\\s+)?${one.top}\\s+(?:is\\s+)?)${LEN}(?:\\s+(?:high|tall))?`);
      if (got) { if (known) return missing(); known = one; h = got; }
    }
    if (!known) return missing();
    const other = known === x ? y : x;
    if (!new RegExp(`height\\s+of\\s+(?:the\\s+)?${other.top}|how\\s+(?:high|tall)\\s+is\\s+(?:the\\s+)?${other.top}`, "i").test(asks)) return beyond();
    const house = t => /building|house/.test(t), pair = house(known.top) && house(other.top) ? "buildings" : house(other.top) ? "tb" : house(known.top) ? "bt" : "towers";
    return finish("ht-mutual", Object.assign(pack({ h }), { a: known.angle, b: other.angle, pair }));
  }
  /* something standing on top of a tower */
  if (/(?:flag\s*-?\s*(?:staff|pole|post)?|mast|antenna|statue)\b[^.]{0,60}?(?:on\s+(?:the\s+)?(?:top\s+of\s+)?(?:a|the)|surmount|mounted|fixed|placed|stands?\s+on)/i.test(s) && angles.length === 2 && elevation && !depression) {
    const dist = take(`(?:at\\s+a\\s+|the\\s+)?distance\\s+of\\s+${LEN}`) || take(`${LEN}\\s+(?:away\\s+)?from\\s+(?:the\\s+)?(?:foot|base|bottom|tower|building)(?:\\s+of\\s+(?:the\\s+|a\\s+)?(?:tower|building))?`);
    const tower = take(`height\\s+of\\s+(?:the\\s+)?(?:tower|building)\\s+is\\s+${LEN}`) || take(`${LEN}\\s+(?:high|tall)\\s+(?:tower|building)`) || take(`(?:tower|building)\\s+(?:is\\s+|of\\s+height\\s+)${LEN}(?:\\s+(?:high|tall))?`);
    const flag = take(`height\\s+of\\s+(?:the\\s+)?(?:flag\\s*-?\\s*(?:staff|pole|post)?|mast|antenna|statue)\\s+is\\s+${LEN}`) || take(`${LEN}\\s+(?:high|tall|long)\\s+(?:flag\\s*-?\\s*(?:staff|pole|post)?|mast|antenna|statue)`) || take(`(?:flag\\s*-?\\s*(?:staff|pole|post)|mast|antenna|statue)\\s+(?:of\\s+(?:height|length)\\s+)${LEN}`);
    const have = [["dist", dist], ["tower", tower], ["flag", flag]].filter(([, x]) => x);
    if (have.length !== 1 || have[0][1].clash) return missing();
    if (!askHeight && !/distance|how\s+far/i.test(asks)) return beyond();
    return finish("ht-flag", Object.assign(pack({ x: have[0][1] }), { known: have[0][0], a: String(Math.min(...angles)), b: String(Math.max(...angles)), on: /building|house/i.test(s) && !/tower/i.test(s) ? "building" : "tower" }));
  }
  /* a tree broken in a storm */
  if (/\bbr(?:oke|oken|eaks?)\b/i.test(s) && /tree/i.test(s)) {
    const d = take(`${LEN}\\s+(?:away\\s+)?from\\s+(?:the\\s+)?(?:base|foot|bottom|root)`) || take(`(?:at\\s+a\\s+)?distance\\s+of\\s+${LEN}`)
      || take(`distance\\s+(?:between\\s+the\\s+(?:foot|base|bottom)|from\\s+the\\s+(?:foot|base|bottom))[^.]{0,90}?\\bis\\s+${LEN}`);
    if (!d && angles.length === 1) {
      const h = take(`tree\\s+(?:of\\s+height\\s+|which\\s+is\\s+|is\\s+)?${LEN}\\s*(?:high|tall|in\\s+height)?`) || take(`${LEN}\\s+(?:high|tall)\\s+tree`) || take(`height\\s+of\\s+(?:the\\s+|a\\s+)?tree\\s+is\\s+${LEN}`);
      if (!h || h.clash || angles[0] === 45) return missing();
      if (!/at\s+what\s+height|height\s+(?:at\s+which|from\s+the\s+ground|where|of\s+the\s+point)|where\s+(?:did\s+)?(?:it|the\s+tree)/i.test(asks) && !/at\s+what\s+height/i.test(s)) return beyond();
      return finish("ht-tree-total", Object.assign(pack({ h }), { angle: String(angles[0]) }));
    }
    if (!d || angles.length !== 1) return missing();
    if (!/height\s+of\s+(?:the\s+)?tree|how\s+(?:high|tall)/i.test(asks)) return beyond();
    return finish("ht-tree", Object.assign(pack({ d }), { angle: String(angles[0]) }));
  }
  /* two poles joined at their tops */
  if (/two\s+poles/i.test(s)) {
    const m = new RegExp(`heights?\\s+(?:of\\s+)?${LEN.replace(/^\((.*?)\)\\s\*/, "($1)(?:\\s*(?:m|met(?:re|er)s?))?\\s*")}`, "i");
    const h = new RegExp(`heights?\\s+(?:of\\s+)?(${V})\\s*(?:m\\b|met(?:re|er)s?)?\\s*and\\s+${LEN}`, "i").exec(s);
    const l = take(`(?:wire|rope)[^.]{0,50}?(?:\\bis|\\bin|\\bof\\s+length)\\s+${LEN}`);
    if (!h || !l || angles.length) return missing();
    if (!/angle/i.test(asks)) return beyond();
    used.push([h.index, h.index + h[0].length]);
    const a = value(h[1]), b = value(h[2]), rise = Math.abs(a.x - b.x);
    if (!rise) return beyond();
    if (rise >= l.x) return { status: "wrong", message: T`The wire is shorter than the difference of the two heights, which is not possible.` };
    return finish("ht-one", { find: "angle", known: "height", known2: "line", x: rise, y: l.x, text: {}, note: `AB = ${Math.max(a.x, b.x)} − ${Math.min(a.x, b.x)} = ${rise} m` });
  }
  /* anything with two upright things or two places is not one right angled triangle */
  const plural = /\btwo\b|\banother\b|\bother\b(?!\s+end)|\bsecond\b|\bboth\b|\bships\b|\bcars\b|\bboats\b|\bpoints\b|opposite\s+sides|\btowards\b|walk|mov(?:es|ed|ing)/i.test(s);
  if (angles.length === 2) {
    if (depression) return beyond();
    const walk = take(`(?:walk(?:s|ed|ing)?|mov(?:es|ed|ing)|go(?:es|ing)?|comes?)\\s+${LEN}\\s+(?:towards|nearer|closer|near)`) || take(`(?:walk(?:s|ed|ing)?|mov(?:es|ed|ing))\\s+(?:towards\\s+[a-z ]{0,30}?(?:by\\s+)?|a\\s+distance\\s+of\\s+)${LEN}`);
    if (walk) {
      if (!/height/i.test(asks)) return beyond();
      return finish("ht-two", Object.assign(pack({ x: walk }), { where: "same", a: String(Math.min(...angles)), b: String(Math.max(...angles)), known: "between" }));
    }
    return beyond();
  }
  if (angles.length > 2) return beyond();
  if (plural) return beyond();
  if (elevation && /from\s+the\s+(?:top|roof|terrace)/i.test(s)) return beyond();
  /* the foot or top of another upright thing is looked at (the top one stands on does not count) */
  if (depression && /(?<!\b(?:from|on|at)\s+(?:the\s+)?)\b(?:bottom|foot|base|top)\s+of\s+(?:a|another)\s+(?:building|tower|pole)/i.test(s)) return beyond();
  const eye = take(`(?:boy|girl|man|woman|person|observer)\\s+(?:who\\s+is\\s+|of\\s+height\\s+|is\\s+)?${LEN}\\s*(?:tall|high)?`) || take(`${LEN}\\s+tall\\s+(?:boy|girl|man|woman|person|observer)`);
  const line = take(`length\\s+of\\s+(?:the\\s+|a\\s+)?(?:string|wire|ladder|rope|slide|ramp)\\s+(?:is\\s+|=\\s*)${LEN}`) || take(`(?:string|wire|ladder|rope|slide|ramp)\\s+of\\s+length\\s+${LEN}(?:\\s+long)?`) || take(`(?<!\\b(?:foot|top|end|bottom|base)\\s+of\\s+(?:(?:the|a|this|that)\\s+)?)(?:string|wire|ladder|rope|slide|ramp)\\s+(?:which\\s+is\\s+|is\\s+)?${LEN}(?:\\s+long)?(?!\\s*(?:away|from|above|below|off)\\b)`) || take(`${LEN}\\s+long\\s+(?:string|wire|ladder|rope|slide|ramp)`) || take(`(?:string|wire|rope)\\s+of\\s+(?:a\\s+|the\\s+)?kite\\s+is\\s+${LEN}(?:\\s+long)?`);
  const dist = take(`distance\\s+of\\s+the\\s+foot\\s+of\\s+(?:the\\s+|a\\s+)?(?:ladder|wire|rope)\\s+from\\s+(?:the\\s+|a\\s+)?(?:wall|pole|tower|building)\\s+is\\s+${LEN}`) || take(`(?:at\\s+a\\s+|the\\s+)?distance\\s+of\\s+${LEN}`) || take(`${LEN}\\s+(?:away\\s+)?from\\s+(?:the\\s+|its\\s+|a\\s+|an\\s+)?(?:(?:foot|base|bottom)(?:\\s+of\\s+(?:the\\s+|a\\s+)?${THING})?|${THING}|wall)`) || take(`(?:shadow[^.]{0,30}?)(?:is\\s+|of\\s+length\\s+)${LEN}(?:\\s+long)?`) || take(`${LEN}\\s+long\\s+shadow`) || take(`shadow\\s+${LEN}\\s+long`);
  const height = take(`height\\s+of\\s+the\\s+top\\s+of\\s+(?:the\\s+|a\\s+)?(?:ladder|wire|rope|slide|ramp)\\s+(?:above|from)\\s+the\\s+ground\\s+is\\s+${LEN}`) || take(`height\\s+of\\s+(?:the\\s+|a\\s+)?[a-z ]{0,20}?(?:is\\s+|=\\s*)${LEN}`) || take(`${LEN}\\s*(?:high|tall|height)`) || take(`(?:(?:at|reach(?:es|ing)?)\\s+(?:a\\s+|the\\s+)?height\\s+of|${THING}\\s+of\\s+height)\\s+${LEN}`) || take(`height\\s+${LEN}`)
    /* "the top of the ladder is 6 m above the ground" */
    || (!elevation && !depression && /ladder|rope|wire|string|slide|kite|ramp/i.test(s) ? take(`${LEN}\\s+(?:above|from)\\s+the\\s+ground`) : null);
  if ([line, dist, height, eye].some(x => x && x.clash)) return unsure(T`The question gives two different values for the same thing.`);
  const have = Object.entries({ line, dist, height }).filter(([, x]) => x);
  let find = null;
  if (/length\s+of\s+(?:the\s+|a\s+)?(?:string|wire|ladder|rope|slide|ramp)|how\s+long\s+is\s+the\s+(?:string|wire|ladder|rope|slide|ramp)/i.test(asks)) find = "line";
  else if (/(?:find|calculate|determine|what)[^.?]{0,25}?\bangle\b/i.test(asks)) find = "angle";
  else if (/how\s+far|\bdistance\b|length\s+of\s+(?:its\s+|the\s+)?shadow/i.test(asks)) find = "dist";
  else if (/\bheight\b|how\s+(?:high|tall)/i.test(asks)) find = "height";
  if (!find) return beyond();
  if (find === "angle") {
    if (have.length !== 2 || angles.length || eye) return missing();
    const [[k1, x1], [k2, x2]] = have;
    return finish("ht-one", Object.assign(pack({ x: x1, y: x2 }), { find: "angle", known: k1, known2: k2 }));
  }
  if (angles.length !== 1 || have.length !== 1 || have[0][0] === find) return missing();
  if (eye && (find !== "height" || have[0][0] !== "dist" || !elevation)) return beyond();
  const values = Object.assign(pack({ x: have[0][1], eye }), { find, known: have[0][0], angle: String(upright ? 90 - angles[0] : angles[0]) });
  if (depression) values.look = "down";
  if (upright) values.turn = T`Angle with the ground = 90° − ${angles[0]}° = ${90 - angles[0]}°`;
  return finish("ht-one", values);
}

/* "show that" about a number is a proof the other chapters do not take */
R.RULES.unshift(conditions, identity, ratios, standard, givenSine, sightAngle, heights);
if (node) module.exports = { conditions, identity, ratios, standard, heights };
})(this);
