/* The problem solver. A question type works out a "lesson": a figure, the written lines, what is
   said and the answers. Either animation style can play the same lesson (see show.js). */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const I = node ? require("../i18n.js") : g.I18N, T = I.T;

const CHAPTERS = { similarity: T`Similarity`, pythagoras: T`Pythagoras theorem`, circle: T`Circle`, coordinate: T`Coordinate geometry`, trigonometry: T`Trigonometry`, mensuration: T`Mensuration` };
const TYPES = [];
const def = t => TYPES.push(t);

/* ---------- numbers ---------- */
const round = (x, d = 2) => { const f = 10 ** d; return Math.round(x * f + Math.sign(x) * 1e-7) / f; };
const near = (a, b, tol = 1e-7) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));
const exact2 = x => Math.abs(x) < 0.005 && Math.abs(x) > 1e-10 ? Math.abs(x - Number(x.toPrecision(4))) < 1e-9 * Math.abs(x) : Math.abs(x - round(x)) < 1e-9;
/* a number as written by hand, at most two decimals */
/* a number typed into the question is never rounded when it is written out (sin 20° = 0.342) */
let typed = new Set();
const own = x => typed.has(Math.abs(x)) && Math.abs(x - round(x, 6)) < 1e-12;
/* something very small, such as the volume of a cube of side 0.01 cm, is not written as 0 */
const tiny = x => Math.abs(x) < 0.005 && Math.abs(x) > 1e-10;
const small = x => Number(x.toPrecision(4)).toFixed(12).replace(/\.?0+$/, "");
const num = x => { const r = own(x) ? x : round(x); return (tiny(x) ? small(x) : String(Object.is(r, -0) ? 0 : r)).replace("-", "−"); };
const sg = x => exact2(x) || own(x) ? "=" : "≈";
/* for a value that later sums use: up to four decimals (fine), in full only when it ends there (long) */
const exact4 = x => Math.abs(x - round(x, 4)) < 1e-9;
const fine = x => tiny(x) ? num(x) : String(round(x, 4) || 0).replace("-", "−");
const long = x => exact4(x) ? fine(x) : num(x);
/* the number under a root sign */
const under = x => Math.abs(x) < 1 ? fine(x) : long(x);
/* a signed number inside a sum: (−3) */
const br = x => x < 0 ? `(${num(x)})` : num(x);
/* k√m for the square root of a whole number: √108 = 6√3 */
function surd(n) {
  if (near(n, Math.round(n), 1e-10) && n < 1e10) {
    const m = Math.round(n);
    let k = 1;
    for (let i = Math.floor(Math.sqrt(m) + 1e-9); i > 1; i--) if (m % (i * i) === 0) { k = i; break; }
    const rest = m / (k * k);
    return { k, rest, exact: rest === 1, text: rest === 1 ? String(k) : (k === 1 ? "" : k) + "√" + rest };
  }
  const r = Math.sqrt(n);
  if (near(r, round(r), 1e-10)) return { k: round(r), rest: 1, exact: true, text: num(r) };
  return { k: 1, rest: n, exact: false, text: "√" + under(n) };
}
/* the books' values of the common square roots */
const BOOK = { 2: 1.41, 3: 1.73 };
/* "√108 = 6√3" and then the decimal, the way a student writes it. value is what the later sums use. */
function rootOf(n, unit = "") {
  const s = surd(n), u = unit ? " " + unit : "", first = "√" + under(n);
  if (s.exact) return { s, value: s.k, lines: [`${first} = ${s.text}${u}`], short: s.text + u };
  const chain = s.text === first ? first : `${first} = ${s.text}`;
  if (BOOK[s.rest]) {
    const value = round(s.k * BOOK[s.rest]);
    return { s, value, book: s.rest, lines: [`${chain}${u}`, `${s.k === 1 ? "" : s.k + " × "}${BOOK[s.rest]} = ${num(value)}${u}`].map((l, i) => i ? "≈ " + l : l), short: `${s.text} ≈ ${num(value)}${u}` };
  }
  const value = round(Math.sqrt(n));
  return { s, value, lines: [`${chain}${u}`, `≈ ${num(value)}${u}`], short: `${s.text} ≈ ${num(value)}${u}` };
}
const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
/* a ratio of two numbers in lowest terms, "3 : 4" */
function ratio(a, b) {
  let p = a, q = b;
  for (let i = 0; i < 4 && !(near(p, Math.round(p)) && near(q, Math.round(q))); i++) { p *= 10; q *= 10; }
  if (near(p, Math.round(p)) && near(q, Math.round(q))) {
    const d = gcd(Math.round(p), Math.round(q)) || 1;
    return [Math.round(p) / d, Math.round(q) / d];
  }
  return [round(a), round(b)];
}
/* a fraction in lowest terms, as text */
function frac(a, b) {
  const [p, q] = ratio(Math.abs(a), Math.abs(b)), s = (a < 0) !== (b < 0) && a ? "−" : "";
  return q === 1 ? s + p : `${s}${p}/${q}`;
}
/* which value of π the sum uses: the question's, else 22/7 when a length divides by 7 */
function pi(choice, ...lengths) {
  const seven = choice === "22/7" || (choice !== "3.14" && lengths.some(x => x > 0 && near(x / 3.5, Math.round(x / 3.5))));
  return seven ? { v: 22 / 7, text: "22/7" } : { v: 3.14, text: "3.14" };
}

/* ---------- plane geometry on [x, y] ---------- */
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const mul = (a, k) => [a[0] * k, a[1] * k];
const size = a => Math.hypot(a[0], a[1]);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const unit = a => { const d = size(a) || 1; return [a[0] / d, a[1] / d]; };
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const lerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const polar = (c, r, deg) => [c[0] + r * Math.cos(deg * Math.PI / 180), c[1] + r * Math.sin(deg * Math.PI / 180)];
const dirOf = v => Math.atan2(v[1], v[0]) * 180 / Math.PI;
const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
/* the angle at v between v-a and v-b, in degrees */
const angleAt = (v, a, b) => { const p = sub(a, v), q = sub(b, v); return Math.abs(Math.atan2(cross(p, q), p[0] * q[0] + p[1] * q[1])) * 180 / Math.PI; };
const foot = (p, a, b) => { const d = sub(b, a), k = ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] * d[0] + d[1] * d[1]); return add(a, mul(d, k)); };
/* where lines ab and cd cross */
function cut(a, b, c, d) {
  const r = sub(b, a), s = sub(d, c), k = cross(sub(c, a), s) / cross(r, s);
  return add(a, mul(r, k));
}
function circumcentre(a, b, c) {
  const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
  const s = p => p[0] * p[0] + p[1] * p[1];
  return [(s(a) * (b[1] - c[1]) + s(b) * (c[1] - a[1]) + s(c) * (a[1] - b[1])) / d, (s(a) * (c[0] - b[0]) + s(b) * (a[0] - c[0]) + s(c) * (b[0] - a[0])) / d];
}
/* the triangle with these sides: B at the origin, C along the x axis, A above */
function triangle(a, b, c) {
  const x = (c * c + a * a - b * b) / (2 * a), y = Math.sqrt(Math.max(0, c * c - x * x));
  return { A: [x, y], B: [0, 0], C: [a, 0] };
}

/* ---------- "=" only between equal things ---------- */
/* the value of a written sum such as "22/7 × 0.84 × 1.2" or "√(3² + 4²)"; null when it holds anything else */
const PARTS = { "½": 1 / 2, "⅓": 1 / 3, "⅔": 2 / 3, "¼": 1 / 4, "¾": 3 / 4 };
function sumValue(text, pi = Math.PI) {
  const s = String(text).replace(/\s+/g, "");
  if (!s || !/^[0-9.+\-−×÷/()[\]{}√²³π½⅓⅔¼¾]+$/.test(s)) return null;
  let i = 0;
  const more = () => i < s.length && /[0-9([{√π½⅓⅔¼¾]/.test(s[i]);
  const primary = () => {
    const c = s[i];
    if (c === "−" || c === "-") { i++; return -power(); }
    if (c === "√") { i++; return Math.sqrt(primary()); }
    if (c === "π") { i++; return pi; }
    if (c in PARTS) { i++; return PARTS[c]; }
    if (c === "(" || c === "[" || c === "{") { i++; const x = total(); i++; return x; }
    const m = /^\d+(\.\d+)?/.exec(s.slice(i));
    if (!m) { i = s.length + 1; return NaN; }
    i += m[0].length; return +m[0];
  };
  const power = () => { let x = primary(); while (s[i] === "²" || s[i] === "³") x **= s[i++] === "²" ? 2 : 3; return x; };
  const product = () => {
    let x = power();
    for (;;) {
      if (s[i] === "×") { i++; x *= power(); }
      else if (s[i] === "/" || s[i] === "÷") { i++; x /= power(); }
      else if (more()) x *= power();
      else return x;
    }
  };
  const total = () => {
    let x = product();
    while (s[i] === "+" || s[i] === "-" || s[i] === "−") x += (s[i++] === "+" ? 1 : -1) * product();
    return x;
  };
  const x = total();
  return i === s.length && Number.isFinite(x) ? x : null;
}
/* a side of an equation without the unit written after it */
function bare(written) {
  const text = String(written).replace(/^\s*(?:₹|Rs\.?)\s*/, "");
  const m = /(°|\s+(?!π)\p{L}[\p{L}\p{M}. /]*[²³]?)\s*$/u.exec(text);
  return m ? { sum: text.slice(0, m.index), unit: m[1].replace(/[\s.]/g, "") } : { sum: text, unit: "" };
}
/* "≈" wherever the numbers written do not give exactly the number written after them */
const ROUNDED = "⟦≈⟧";
function honest(lines) {
  let carry = null;
  return lines.map(line => {
    const marked = String(line).replace(/=\s*⟦≈⟧/g, "≈ ").replace(/⟦≈⟧/g, "").replace(/(\d*√\d+(?:\.\d+)?)²/g, "($1)²");
    const parts = marked.split(/(\s*[=≈]\s*)/);
    for (let i = 1; i < parts.length; i += 2) {
      if (parts[i].trim() !== "=") continue;
      const left = i === 1 && !parts[0].trim() ? carry : parts[i - 1];
      /* "√3 = 1.73" is the value the question gives to use */
      if (left === null || /^\s*√\d+\s*$/.test(left)) continue;
      const a = bare(left), b = bare(parts[i + 1]);
      if (a.unit && b.unit && a.unit !== b.unit) continue;
      let seen = false, exact = false, close = false;
      for (const pi of [Math.PI, 22 / 7, 3.14]) {
        const x = sumValue(a.sum, pi), y = sumValue(b.sum, pi);
        if (x === null || y === null) break;
        const off = Math.abs(x - y);
        seen = true;
        exact = exact || off <= 1e-9 * Math.max(1, Math.abs(x));
        close = close || off <= 0.01 * Math.max(Math.abs(x), Math.abs(y)) + 0.01;
      }
      if (seen && !exact && close) parts[i] = parts[i].replace("=", "≈");
    }
    for (let i = 3; i < parts.length; i += 2)
      if (parts[i].trim() === "=" && parts[i - 1].trim() === parts[i + 1].trim()) { parts.splice(i, 2); i -= 2; }
    const again = parts.length === 3 && !parts[0].trim() && parts[1].trim() === "=" && carry !== null && parts[2].trim() === String(carry).trim();
    carry = parts.length > 1 ? parts[parts.length - 1] : marked;
    return again ? null : parts.join("");
  }).filter(x => x !== null);
}
/* the mark on a value that was rounded where it was written, taken out of every other text */
function unmark(x) {
  if (typeof x === "string") return x.replace(/⟦≈⟧/g, "");
  if (x && typeof x === "object") for (const k in x) x[k] = unmark(x[k]);
  return x;
}

/* ---------- the lesson ---------- */
const stop = (kind, message) => { const e = new Error(message); e.stop = kind; throw e; };
class Lesson {
  constructor() { this.els = []; this.beats = []; this.answers = []; this.checks = []; this.chips = []; this.question = []; this.notToScale = false; this.ids = new Set(); }
  /* a circle's centre is "at"; "c" on any element is its colour */
  add(el) {
    if (this.ids.has(el.id)) throw new Error("two elements called " + el.id);
    this.ids.add(el.id); this.els.push(el); return el.id;
  }
  pt(name, p, o) { return this.add(Object.assign({ id: "p" + name, k: "pt", p, name }, o)); }
  seg(id, a, b, o) { return this.add(Object.assign({ id, k: "seg", a, b }, o)); }
  circle(id, c, r, o) { return this.add(Object.assign({ id, k: "circle", at: c, r }, o)); }
  /* anticlockwise from a0 to a1 degrees */
  arc(id, c, r, a0, a1, o) { return this.add(Object.assign({ id, k: "arc", at: c, r, a0, a1: a1 < a0 ? a1 + 360 : a1 }, o)); }
  ellipse(id, c, rx, ry, o) { return this.add(Object.assign({ id, k: "ellipse", at: c, rx, ry }, o)); }
  poly(id, pts, o) { return this.add(Object.assign({ id, k: "poly", pts }, o)); }
  sector(id, c, r, a0, a1, o) { return this.add(Object.assign({ id, k: "sector", at: c, r, a0, a1: a1 < a0 ? a1 + 360 : a1 }, o)); }
  /* the region bounded by straight edges and one arc: A -> P -> B -> back along the circle to A */
  region(id, pts, arc, o) { return this.add(Object.assign({ id, k: "region", pts, arc }, o)); }
  right(id, v, a, b, o) { return this.add(Object.assign({ id, k: "right", v, a, b }, o)); }
  ang(id, v, a, b, text, o) { return this.add(Object.assign({ id, k: "ang", v, a, b, text }, o)); }
  len(id, a, b, text, o) { return this.add(Object.assign({ id, k: "len", a, b, text }, o)); }
  txt(id, p, text, o) { return this.add(Object.assign({ id, k: "txt", p, text }, o)); }
  tick(id, a, b, n, o) { return this.add(Object.assign({ id, k: "tick", a, b, n }, o)); }
  /* the square standing on side ab, on the side away from the point "away" */
  square(id, a, b, away, text, o) { return this.add(Object.assign({ id, k: "square", a, b, away, text }, o)); }
  axes(id, x0, x1, y0, y1, o) { return this.add(Object.assign({ id, k: "axes", x0, x1, y0, y1 }, o)); }
  beat(b) {
    this.beats.push(b);
    return b;
  }
  /* a value found from the figure itself must agree with the value found by the sum */
  check(label, got, want, tol) { this.checks.push({ label, got, want, ok: Number.isFinite(got) && near(got, want, tol || 1e-6) }); }
  wrong(message) { stop("wrong", message); }
  cannot(message) { stop("limit", message); }
  finish() {
    for (const b of this.beats) {
      b.m = honest([].concat(b.m || []));
      for (const list of [b.on, b.off, b.hot, Object.keys(b.move || {})])
        for (const id of list || []) if (!this.ids.has(id)) throw new Error("no element " + id);
    }
    this.answers = this.answers.map(a => honest([a])[0]);
    for (const part of ["els", "beats", "question", "chips"]) unmark(this[part]);
    return this;
  }
}

/* ---------- multiple choice ---------- */
/* a written value as a number: "30 cm", "40√2 cm", "6°", "14π", "44/π cm" */
function amount(text) {
  /* a number, π or a surd, or one of them over another: 5, 3√2, 7/3, 1/√3, √3/2, 14π, 7/π */
  const term = "(\\d+(?:\\.\\d+)?)?\\s*(π)?\\s*(?:√\\s*(\\d+))?";
  const m = new RegExp("^\\s*[-−]?\\s*" + term + "(?:\\s*\\/\\s*" + term + ")?\\s*(?:°|(?:(?:sq|cu)\\.?\\s*)?(?:cm|mm|km|m|units?|सेमी|मी|मिमी|किमी)\\s*(?:\\^\\s*[23]|[²³])?)?\\s*[.,;]?\\s*$").exec(text);
  if (!m || (!m[1] && !m[2] && !m[3]) || (/\//.test(text) && !m[4] && !m[5] && !m[6])) return null;
  const part = (n, pi, root) => (n ? +n : 1) * (pi ? 22 / 7 : 1) * (root ? Math.sqrt(+root) : 1);
  const x = part(m[1], m[2], m[3]) / (m[4] || m[5] || m[6] ? part(m[4], m[5], m[6]) : 1);
  return /^\s*[-−]/.test(text) ? -x : x;
}
/* the length unit written after a number: its size in cm, and whether it is a length, an area or a volume */
function unitOf(text, asked) {
  const m = /(?<![A-Za-z])(cm|mm|km|m|सेमी|मिमी|किमी|मी)(?![A-Za-z])\s*(\^\s*[23]|[²³])?/.exec(text);
  if (!m) return null;
  const word = { "सेमी": "cm", "मिमी": "mm", "किमी": "km", "मी": "m" }[m[1]] || m[1];
  /* the working lines are written in cm and relabelled to the question's unit afterwards */
  const name = word === "cm" && asked ? (asked === "none" ? null : asked) : word;
  if (!name) return null;
  const power = !m[2] ? 1 : /2|²/.test(m[2]) ? 2 : 3;
  return { power, size: { mm: 0.1, cm: 1, m: 100, km: 100000 }[name] ** power };
}
const symbols = text => String(text).replace(/\^\s*2/g, "²").replace(/[\s.,;]/g, "");
const plainWords = text => String(text).toLowerCase().replace(/[^a-z]+/g, " ").trim();
/* which of the choices is the answer; null unless exactly one of them is */
function choose(L, choices, asked_) {
  const asked = L.question.join(" "), per = T`Perimeter`, area = T`Area`;
  /* a chapter still worded in English is matched by the English words too */
  const narrowed = L.answers.filter(a => new RegExp(`${per}|perimeter`, "i").test(asked) ? a.includes(per) || /perimeter/i.test(a) : /\barea\b/i.test(asked) ? a.includes(area) || /\barea\b/i.test(a) || /^A\(/.test(a) : true);
  /* "the area is 440, find the height": nothing asked for is an area, so every answer counts */
  const relevant = narrowed.length ? narrowed : L.answers;
  /* "m: 1/√3" gives its value after a colon */
  const values = relevant.flatMap(a => (/[=≈]/.test(a) ? a.split(/=|≈/).slice(1) : [a.split(":").pop()]).map(t => ({ x: amount(t), u: unitOf(t, asked_) }))).filter(v => v.x !== null);
  const numeric = choices.map(amount);
  /* 100 cm and 1 m are the same length; 1 cm and 1 m are not */
  const same = (v, c, o) => {
    const u = unitOf(c);
    if (v.u && u && v.u.power !== u.power) return false;
    const x = v.u && u ? v.x * v.u.size / u.size : v.x;
    return Math.abs(x - o) <= Math.min(0.006, 0.01 * Math.max(Math.abs(x), Math.abs(o))) + 1e-9 * Math.abs(x);
  };
  const hits = choices.map((c, i) => numeric[i] !== null ? values.some(v => same(v, c, numeric[i]))
    /* an option in symbols, such as sec²θ, must be the whole right hand side */
    : /θ/.test(c) && relevant.some(a => a.includes("=") && symbols(a.split("=").pop()) === symbols(c))
    || plainWords(c).length > 3 && relevant.some(a => ` ${plainWords(a)} `.includes(` ${plainWords(c)} `)));
  const list = choices.map((c, i) => `(${"ABCD"[i]}) ${c.trim().replace(/[.,;]$/, "")}`);
  let chosen = null;
  const found = hits.filter(Boolean).length;
  if (found === 1) {
    chosen = T`Correct option: ${list[hits.indexOf(true)]}`;
    const line = "⟦option⟧";
    L.answers.push(line);
    L.beat({ kind: "answer", head: T`Answer`, title: T`The correct option`, m: [line], key: true, w: T`Compare the answer with the four options.` });
  } else if (!found && numeric.every(x => x !== null)) {
    L.answers.push(T`None of the four options matches this answer. Check the question.`);
    L.beat({ kind: "answer", head: T`Answer`, title: T`The correct option`, m: [L.answers[L.answers.length - 1]], w: T`Compare the answer with the four options.` });
  }
  return { list: list.join("    "), chosen };
}

/* ---------- running a type ---------- */
const byId = id => TYPES.find(t => t.id === id);
/* lessons are worded in cm; a question in another unit (or in none) gets its own */
const LOCAL = { m: "मी", km: "किमी", mm: "मिमी" };
const UNITS = { m: ["m", "m²", "m³"], km: ["km", "km²", "km³"], mm: ["mm", "mm²", "mm³"], none: ["units", "sq. units", "cubic units"] };
function relabel(x, unitName) {
  const u = UNITS[unitName];
  if (!u) {
    /* Hindi and Marathi textbooks write cm as सेमी in the working lines too */
    const cm = I.t("cm");
    if (cm === "cm") return x;
    if (typeof x === "string") return x.replace(/(?<![A-Za-z])cm(?![A-Za-z])/g, cm);
    if (x && typeof x === "object") for (const k in x) x[k] = relabel(x[k], unitName);
    return x;
  }
  /* translated lines write cm as सेमी, so that has to follow the question's unit too */
  const local = unitName === "none" ? I.t("units") : LOCAL[unitName];
  if (typeof x === "string") return x.replace(/(?<![A-Za-z])cm(²|³)?(?![A-Za-z])/g, (m, p) => I.t(u[p === "²" ? 1 : p === "³" ? 2 : 0])).replace(/सेमी/g, () => (local === "units" ? "सेमी" : local));
  if (x && typeof x === "object") for (const k in x) x[k] = relabel(x[k], unitName);
  return x;
}
/* "seg AB" in working lines is written रेख AB in Hindi and Marathi textbooks */
function segments(x) {
  const word = I.t("seg");
  if (word === "seg") return x;
  if (typeof x === "string") return x.replace(/(?<![A-Za-z])(seg|ray|line|arc|chord)(?= [A-Za-z]{1,3}(?![A-Za-z]))/g, m => (m === "seg" ? word : I.t(m)));
  if (x && typeof x === "object") for (const k in x) x[k] = segments(x[k]);
  return x;
}
const shows = (f, v) => !f.show || f.show(v);
function validate(type, v) {
  const names = [];
  for (const f of type.fields) {
    if (!shows(f, v)) continue;
    const x = v[f.k], what = fill(I.t(f.label), v);
    if (f.type === "name") {
      if (!new RegExp(`^[A-Z]{${f.size}}$`).test(x || "")) return T`${what}: type ${f.size} capital letters.`;
      names.push(...x);
    } else if (f.type === "number" || f.type === "whole") {
      if (!Number.isFinite(x)) return T`${what}: type a number.`;
      if (f.signed ? Math.abs(x) > 1000 : !(x > 0 || (f.zero && x === 0))) return f.signed ? T`${what}: keep it between −1000 and 1000.` : T`${what}: it must be more than 0.`;
      if (x > (f.max || 100000)) return T`${what}: that is too large.`;
      if (f.type === "whole" && !Number.isInteger(x)) return T`${what}: type a whole number.`;
    }
  }
  if (new Set(names).size !== names.length) return T`Every point needs its own letter.`;
  return null;
}
const fill = (label, v) => String(label).replace(/\{(\w+)\}/g, (m, k) => v[k] != null && v[k] !== "" ? v[k] : m);
function run(id, values) {
  const type = byId(id);
  if (!type) return { error: T`This kind of question is not supported yet` };
  const v = Object.assign(defaults(type), values), bad = validate(type, v);
  if (bad) return { error: bad };
  const L = new Lesson();
  typed = new Set(Object.values(v).filter(x => typeof x === "number").map(Math.abs));
  try {
    type.build(L, v);
    const offered = Array.isArray(v.choices) && v.choices.length === 4 ? choose(L, v.choices, v.u) : null;
    L.finish();
    for (const part of ["els", "beats", "question", "answers", "chips"]) { relabel(L[part], v.u); segments(L[part]); }
    if (offered) {
      L.question.push(offered.list);
      if (offered.chosen) { L.answers = L.answers.map(a => a === "⟦option⟧" ? offered.chosen : a); for (const b of L.beats) b.m = b.m.map(a => a === "⟦option⟧" ? offered.chosen : a); }
    }
  } catch (e) {
    if (e.stop) return { error: e.message, wrong: e.stop === "wrong" };
    if (node && process.env.SOLVE_DEBUG) console.error(e);
    return { error: T`This question cannot be solved with these values.` };
  } finally { typed = new Set(); }
  if (L.checks.some(c => !c.ok)) return { error: T`The accuracy check failed for these values, so no answer is shown.`, lesson: L };
  if (!L.answers.length || !L.beats.length) return { error: T`This question cannot be solved with these values.` };
  /* one working for all the parts of a question: each answer gets the label of its part, in their order */
  if (Array.isArray(v.tags)) {
    const own = v.tags.map(p => [p.tag, run(p.id, p.values)]), list = own.flatMap(([tag, r]) => r.error ? [] : r.lesson.answers.map(a => [tag, a]));
    if (list.length === L.answers.length && list.every(([, a]) => L.answers.includes(a))) {
      const was = L.answers.join("\n"), now = list.map(([tag, a]) => tag + " " + a);
      for (const b of L.beats) if (b.kind === "answer" && [].concat(b.m).join("\n") === was) b.m = [...now];
      L.answers = now;
    }
  }
  L.banner = T`✓ PROBLEM SOLVED`; L.closing = T`Your problem is solved`;
  return { lesson: L, chapter: type.chapter };
}
const defaults = type => Object.fromEntries(type.fields.map(f => [f.k, f.def]));

/* field helpers for the Presets form */
const F = (k, label, def_, o) => Object.assign({ k, label, type: "number", def: def_ }, o);
const S = (k, label, def_, options, o) => Object.assign({ k, label, type: "select", def: def_, options }, o);
const Nm = (k, label, def_, o) => Object.assign({ k, label, type: "name", def: def_, size: def_.length }, o);
/* the value of π, asked only where a type needs it */
const PI = () => S("pi", T`Value of π`, "auto", [["auto", T`Choose for me`], ["22/7", "22/7"], ["3.14", "3.14"]]);

const api = {
  CHAPTERS, TYPES, def, byId, run, validate, defaults, fill, shows, relabel, Lesson, F, S, Nm, PI,
  m: { round, near, exact2, exact4, num, fine, long, sg, br, surd, rootOf, gcd, ratio, frac, pi, BOOK, sumValue, ROUNDED },
  v: { add, sub, mul, size, dist, unit, mid, lerp, polar, dirOf, cross, angleAt, foot, cut, circumcentre, triangle }
};
if (node) module.exports = api; else g.Solve = api;
})(this);
