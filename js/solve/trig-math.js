/* Exact algebra for trigonometry. Every ratio is written with sin and cos, and two expressions are
   equal only if their difference is zero once sin² + cos² = 1 is used. Nothing here is approximate. */
(function (g) {
"use strict";

/* ---------- reading an expression ---------- */
const FNS = { sin: 1, cos: 1, tan: 1, cot: 1, sec: 1, cosec: 1, csc: 1 };
/* "(sin θ)/(1 + cos θ)", "sin²θ", "sin^2 θ", "√(sec²θ − 1)"; null when any part cannot be read */
function parse(text) {
  const src = String(text).replace(/\s+/g, " ").replace(/[²³⁴⁵⁶]/g, c => "^" + ("²³⁴⁵⁶".indexOf(c) + 2) + " ").replace(/[−–—]/g, "-")
    .replace(/[×·]/g, "*").replace(/÷/g, "/").replace(/\btheta\b/gi, "θ").replace(/[{[]/g, "(").replace(/[}\]]/g, ")").trim();
  const re = /\s*(cosec|csc|sin|cos|tan|cot|sec|\d+(?:\.\d+)?|θ|α|β|[Ax](?![a-z])|√|\^|[()+\-*\/°])/y;
  const tokens = [];
  let at = 0;
  while (at < src.length) {
    re.lastIndex = at;
    const m = re.exec(src);
    if (!m) return null;
    tokens.push(m[1]); at = re.lastIndex;
  }
  let i = 0, angle = null;
  const fail = () => { throw new Error("syntax"); };
  const isAngle = t => /^[θαβAx]$/.test(t || "");
  const isNum = t => /^\d/.test(t || "");
  const startsTerm = t => FNS[t] || isNum(t) || t === "(" || t === "√" || isAngle(t);
  function power() { if (tokens[i] !== "^") return 1; i++; if (!isNum(tokens[i])) fail(); return +tokens[i++]; }
  /* the angle of a ratio: θ, (θ), 30, 30°, (30°) */
  function argument() {
    let open = false;
    if (tokens[i] === "(") { open = true; i++; }
    let a;
    if (isAngle(tokens[i])) { a = tokens[i++]; if (angle && angle !== a) fail(); angle = a; }
    else if (isNum(tokens[i])) { a = +tokens[i++]; if (tokens[i] === "°") i++; if (isNum(tokens[i]) || isAngle(tokens[i])) fail(); }
    else fail();
    if (open && tokens[i++] !== ")") fail();
    return a;
  }
  function primary() {
    const t = tokens[i++];
    if (FNS[t]) {
      const f = t === "csc" ? "cosec" : t, p = power(), a = argument();
      return { k: "fn", f, p, a };
    }
    if (isNum(t)) return { k: "num", v: +t };
    if (t === "(") { const e = sum(); if (tokens[i++] !== ")") fail(); return { k: "group", e }; }
    if (t === "√") return { k: "sqrt", e: primary() };
    return fail();
  }
  function factor() {
    let e = primary();
    if (tokens[i] === "^") e = { k: "pow", e, n: power() };
    return e;
  }
  function term() {
    let e = factor(), divided = false;
    for (;;) {
      const t = tokens[i];
      if (t === "*") { i++; e = { k: "mul", a: e, b: factor() }; }
      else if (t === "/") { i++; divided = true; e = { k: "div", a: e, b: factor() }; }
      else if (startsTerm(t)) { if (divided) fail(); e = { k: "mul", a: e, b: factor() }; }
      else return e;
    }
  }
  function sum() {
    const sign = tokens[i] === "-" ? -1 : 1;
    if (tokens[i] === "-" || tokens[i] === "+") i++;
    const terms = [{ sign, e: term() }];
    while (tokens[i] === "+" || tokens[i] === "-") { const s = tokens[i++] === "+" ? 1 : -1; terms.push({ sign: s, e: term() }); }
    return terms.length === 1 && terms[0].sign === 1 ? terms[0].e : { k: "add", terms };
  }
  try {
    const e = sum();
    return i === tokens.length ? { e, angle: angle || "θ", usesAngle: !!angle } : null;
  } catch (err) { return null; }
}

/* ---------- writing an expression back ---------- */
const SUP = { 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶" };
const sup = n => n === 1 ? "" : SUP[n] || "^" + n;
const writeFn = (f, p, a) => typeof a === "number" ? `${f}${sup(p)} ${a}°` : `${f}${sup(p)}${p === 1 ? " " : ""}${a}`;
const strip = e => e.k === "group" ? strip(e.e) : e;
/* level: 0 a sum, 1 a product, 2 a single thing */
function write(e, level = 0) {
  const wrap = (text, mine) => mine < level ? `(${text})` : text;
  switch (e.k) {
    case "num": return String(e.v);
    case "fn": return writeFn(e.f, e.p, e.a);
    case "group": return write(e.e, level);
    case "add": return wrap(e.terms.map((t, i) => (t.sign < 0 ? (i ? " − " : "−") : (i ? " + " : "")) + write(t.e, 1)).join(""), 0);
    case "mul": return wrap(`${write(e.a, 1)}${strip(e.a).k === "num" && strip(e.b).k !== "num" ? "" : " · "}${write(e.b, 1)}`, 1);
    case "div": return wrap(`${write(e.a, 2)}/${write(e.b, 2)}`, 1);
    case "pow": return `${write(e.e, 2)}${sup(e.n)}`;
    case "sqrt": return `√(${write(strip(e.e), 0)})`;
  }
  return "";
}
/* the same expression with tan, cot, sec and cosec written with sin and cos */
function toSinCos(e) {
  if (e.k === "fn") {
    const s = { k: "fn", f: "sin", p: e.p, a: e.a }, c = { k: "fn", f: "cos", p: e.p, a: e.a }, one = { k: "num", v: 1 };
    const over = (a, b) => ({ k: "group", e: { k: "div", a, b } });
    if (e.f === "tan") return over(s, c);
    if (e.f === "cot") return over(c, s);
    if (e.f === "sec") return over(one, c);
    if (e.f === "cosec") return over(one, s);
    return e;
  }
  if (e.k === "group") { const inner = toSinCos(e.e); return inner.k === "group" ? inner : { k: "group", e: inner }; }
  if (e.k === "add") return { k: "add", terms: e.terms.map(t => ({ sign: t.sign, e: toSinCos(t.e) })) };
  if (e.k === "mul" || e.k === "div") return { k: e.k, a: toSinCos(e.a), b: toSinCos(e.b) };
  if (e.k === "pow") return { k: "pow", e: toSinCos(e.e), n: e.n };
  if (e.k === "sqrt") return { k: "sqrt", e: toSinCos(e.e) };
  return e;
}
const usesOthers = e => e.k === "fn" ? e.f !== "sin" && e.f !== "cos" : e.k === "add" ? e.terms.some(t => usesOthers(t.e)) : e.a && e.k !== "fn" ? usesOthers(e.a) || usesOthers(e.b) : e.e ? usesOthers(e.e) : false;

/* ---------- polynomials in s = sin and c = cos: "i,j" -> coefficient of s^i c^j ---------- */
const P = list => { const p = new Map(); for (const [i, j, v] of list) put(p, i, j, v); return p; };
function put(p, i, j, v) { const k = i + "," + j, x = (p.get(k) || 0) + v; if (Math.abs(x) < 1e-9) p.delete(k); else p.set(k, Math.abs(x - Math.round(x)) < 1e-9 ? Math.round(x) : x); }
const each = (p, f) => { for (const [k, v] of p) { const [i, j] = k.split(",").map(Number); f(i, j, v); } };
const addP = (a, b, sign = 1) => { const out = new Map(a); each(b, (i, j, v) => put(out, i, j, sign * v)); return out; };
const mulP = (a, b) => { const out = new Map(); each(a, (i, j, v) => each(b, (k, l, w) => put(out, i + k, j + l, v * w))); if (out.size > 400) throw new Error("too large"); return out; };
const ONE = P([[0, 0, 1]]);
/* using c² = 1 − s²: the one standard form, so equal expressions look the same */
function reduce(p) {
  const out = new Map();
  each(p, (i, j, v) => {
    const half = Math.floor(j / 2);
    let binom = 1;
    for (let n = 0; n <= half; n++) { put(out, i + 2 * n, j % 2, v * binom * (n % 2 ? -1 : 1)); binom = binom * (half - n) / (n + 1); }
  });
  return out;
}
/* the other standard form, using s² = 1 − c² */
const swap = p => { const out = new Map(); each(p, (i, j, v) => put(out, j, i, v)); return out; };
const reduceS = p => swap(reduce(swap(p)));
const same = (a, b) => addP(reduce(a), reduce(b), -1).size === 0;
const isZero = p => reduce(p).size === 0;
/* polynomial in s alone divided by another; null unless it divides exactly */
function divS(a, f) {
  const deg = p => Math.max(-1, ...[...p.keys()]);
  const rest = new Map(a), q = new Map(), df = deg(f), lead = f.get(df);
  for (let d = deg(rest); d >= df; d = deg(rest)) {
    const k = rest.get(d) / lead;
    q.set(d - df, k);
    for (const [i, v] of f) { const x = (rest.get(i + d - df) || 0) - k * v; if (Math.abs(x) < 1e-9) rest.delete(i + d - df); else rest.set(i + d - df, x); }
  }
  return rest.size ? null : q;
}
const parts = p => { const a = new Map(), b = new Map(); each(reduce(p), (i, j, v) => (j ? b : a).set(i, v)); return [a, b]; };
/* p ÷ f where both may hold sin and cos; null unless it divides exactly */
function divide(p, f) {
  const [fa, fb] = parts(f);
  const conj = fb.size ? addP(P([...fa].map(([i, v]) => [i, 0, v])), P([...fb].map(([i, v]) => [i, 1, v])), -1) : ONE;
  const norm = parts(mulP(f, conj))[0];
  if (!norm.size) return null;
  const [a, b] = parts(mulP(p, conj)), qa = divS(a, norm), qb = divS(b, norm);
  if (!qa || !qb) return null;
  const out = P([...[...qa].map(([i, v]) => [i, 0, v]), ...[...qb].map(([i, v]) => [i, 1, v])]);
  for (const v of out.values()) if (Math.abs(v - Math.round(v)) > 1e-9) return null;
  return out;
}

/* ---------- writing a polynomial, factorised when it can be ---------- */
const FACTORS = [[[1, 0, 1]], [[0, 1, 1]], [[0, 0, 1], [1, 0, 1]], [[0, 0, 1], [1, 0, -1]], [[0, 0, 1], [0, 1, 1]], [[0, 0, 1], [0, 1, -1]], [[1, 0, 1], [0, 1, 1]], [[1, 0, 1], [0, 1, -1]], [[0, 0, 1], [1, 1, 1]], [[0, 0, 1], [1, 1, -1]]].map(P);
const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
const content = p => { let d = 0; for (const v of p.values()) d = gcd(d, v); return d || 1; };
const degree = p => { let d = 0; each(p, (i, j) => { d = Math.max(d, i + j); }); return d; };
function poly(p, angle) {
  if (!p.size) return "0";
  const terms = [];
  each(p, (i, j, v) => terms.push([i, j, v]));
  /* numbers first, then by the powers; a positive term leads */
  terms.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]) || b[0] - a[0]);
  const first = terms.findIndex(t => t[2] > 0);
  if (first > 0) terms.unshift(...terms.splice(first, 1));
  return terms.map(([i, j, v], n) => {
    const mono = [i ? writeFn("sin", i, angle) : "", j ? writeFn("cos", j, angle) : ""].filter(Boolean).join(" · ");
    const size = Math.abs(v), body = mono ? (size === 1 ? mono : size + " " + mono) : String(size);
    return (v < 0 ? (n ? " − " : "−") : (n ? " + " : "")) + body;
  }).join("");
}
/* k × factors × rest */
function factorise(p) {
  let rest = new Map(p), k = 1;
  const factors = [];
  if (!rest.size) return { k: 0, factors, rest: ONE };
  k = content(rest);
  if ([...rest.values()].every(v => v < 0)) k = -k;
  rest = new Map([...rest].map(([key, v]) => [key, v / k]));
  for (const f of FACTORS) {
    for (;;) {
      if (rest.size === 1 && rest.has("0,0")) break;
      const q = divideExact(rest, f);
      if (!q) break;
      factors.push(f); rest = q;
    }
  }
  return { k, factors, rest };
}
/* division of plain polynomials (not using sin² + cos² = 1), so a written factor is what it looks like */
function divideExact(p, f) {
  const order = (a, b) => b[0] + b[1] - a[0] - a[1] || b[0] - a[0];
  const list = m => { const out = []; each(m, (i, j, v) => out.push([i, j, v])); return out.sort(order); };
  const lead = list(f)[0];
  let rest = new Map(p);
  const q = new Map();
  for (let n = 0; rest.size && n < 60; n++) {
    const top = list(rest).find(t => t[0] >= lead[0] && t[1] >= lead[1]);
    if (!top) return null;
    const k = top[2] / lead[2];
    if (Math.abs(k - Math.round(k)) > 1e-9) return null;
    put(q, top[0] - lead[0], top[1] - lead[1], k);
    rest = addP(rest, mulP(f, P([[top[0] - lead[0], top[1] - lead[1], k]])), -1);
  }
  return rest.size ? null : q;
}
/* the polynomial as a person would write it: factorised, and in whichever of sin or cos is shorter */
function tidy(p, angle) {
  const forms = [reduce(p), reduceS(p)].map(x => {
    const f = factorise(x), pieces = [];
    const count = new Map();
    for (const q of f.factors) count.set(q, (count.get(q) || 0) + 1);
    for (const [q, n] of count) pieces.push(q.size === 1 ? poly(P([...q].map(([key, v]) => { const [i, j] = key.split(",").map(Number); return [i * n, j * n, v]; })), angle) : `(${poly(q, angle)})${sup(n)}`);
    const restIsOne = f.rest.size === 1 && f.rest.get("0,0") === 1;
    if (!restIsOne) pieces.push(pieces.length || Math.abs(f.k) !== 1 || f.k < 0 ? `(${poly(f.rest, angle)})` : poly(f.rest, angle));
    const lead = Math.abs(f.k) !== 1 || !pieces.length ? String(f.k).replace("-", "−") : f.k < 0 ? "−" : "";
    const text = lead + pieces.join(" · ").replace(/^/, lead && pieces.length && lead !== "−" ? " " : "");
    return { text: text.replace(/^(−?\d+) \(/, "$1("), size: x.size * 10 + degree(x), many: x.size > 1 && pieces.length === 1 && lead === "" };
  });
  return forms[0].size <= forms[1].size ? forms[0].text : forms[1].text;
}
const single = text => !/ [+−] /.test(text.replace(/\([^()]*\)/g, "()")) && !/ · /.test(text);
function fraction(n, d, angle) {
  const top = tidy(n, angle);
  if (d.size === 1 && d.get("0,0") === 1) return top;
  const bottom = tidy(d, angle);
  return `${single(top) ? top : `(${top})`}/${single(bottom) ? bottom : `(${bottom})`}`;
}
/* take out whatever the top and the bottom share; returns the fraction and what was cancelled */
function cancel(n, d, angle) {
  const gone = [];
  n = reduce(n); d = reduce(d);
  if (!d.size) throw new Error("zero below");
  if (!n.size) return { n, d: ONE, gone };
  const k = gcd(content(n), content(d));
  if (k > 1) { n = new Map([...n].map(([key, v]) => [key, v / k])); d = new Map([...d].map(([key, v]) => [key, v / k])); }
  for (const f of FACTORS) {
    for (let t = 0; t < 8; t++) {
      if (d.size === 1 && d.has("0,0")) break;
      const a = divide(n, f), b = divide(d, f);
      if (!a || !b) break;
      n = a; d = b; gone.push(tidy(f, angle));
    }
  }
  /* a denominator that divides the top goes altogether */
  const whole = divide(n, d);
  if (whole) { if (!(d.size === 1 && d.has("0,0"))) gone.push(tidy(d, angle)); n = whole; d = ONE; }
  if ([...d.values()].every(v => v < 0)) { n = new Map([...n].map(([key, v]) => [key, -v])); d = new Map([...d].map(([key, v]) => [key, -v])); }
  return { n, d, gone };
}
/* an expression as one fraction of polynomials, nothing cancelled yet */
function ratio(e) {
  switch (e.k) {
    case "num": {
      if (!Number.isInteger(e.v)) return { n: P([[0, 0, Math.round(e.v * 1000)]]), d: P([[0, 0, 1000]]) };
      return { n: P([[0, 0, e.v]]), d: ONE };
    }
    case "fn": {
      if (typeof e.a === "number") throw new Error("a number for an angle");
      const s = P([[e.p, 0, 1]]), c = P([[0, e.p, 1]]);
      const [n, d] = { sin: [s, ONE], cos: [c, ONE], tan: [s, c], cot: [c, s], sec: [ONE, c], cosec: [ONE, s] }[e.f];
      return { n, d };
    }
    case "group": return ratio(e.e);
    case "add": return e.terms.map(t => ({ sign: t.sign, r: ratio(t.e) })).reduce((sum, { sign, r }) => same(sum.d, r.d) && isPlainSame(sum.d, r.d) ? { n: addP(sum.n, r.n, sign), d: sum.d } : { n: addP(mulP(sum.n, r.d), mulP(r.n, sum.d), sign), d: mulP(sum.d, r.d) }, { n: new Map(), d: ONE });
    case "mul": { const a = ratio(e.a), b = ratio(e.b); return { n: mulP(a.n, b.n), d: mulP(a.d, b.d) }; }
    case "div": { const a = ratio(e.a), b = ratio(e.b); if (isZero(b.n)) throw new Error("zero below"); return { n: mulP(a.n, b.d), d: mulP(a.d, b.n) }; }
    case "pow": { if (e.n > 12) throw new Error("too large"); let r = { n: ONE, d: ONE }; const b = ratio(e.e); for (let i = 0; i < e.n; i++) r = { n: mulP(r.n, b.n), d: mulP(r.d, b.d) }; return r; }
    case "sqrt": return root(ratio(e.e)).r;
  }
  throw new Error("unknown");
}
const isPlainSame = (a, b) => addP(a, b, -1).size === 0;
/* numbers at acute angles, to fix the sign of a square root and to check the working */
function value(p, th) { let x = 0; const s = Math.sin(th), c = Math.cos(th); each(p, (i, j, v) => { x += v * s ** i * c ** j; }); return x; }
/* the square root of a fraction, when it is a perfect square: tried among products of the usual factors */
function root(r) {
  const { n, d } = cancel(r.n, r.d, "θ");
  const bases = [P([[1, 0, 1]]), P([[0, 1, 1]]), FACTORS[2], FACTORS[3], FACTORS[4], FACTORS[5], FACTORS[6], FACTORS[7]];
  const tries = [];
  const build = (i, top, bottom, weight) => {
    if (i === bases.length) { tries.push({ top, bottom, weight }); return; }
    build(i + 1, top, bottom, weight);
    if (weight < 3) { build(i + 1, mulP(top, bases[i]), bottom, weight + 1); build(i + 1, top, mulP(bottom, bases[i]), weight + 1); }
  };
  build(0, ONE, ONE, 0);
  tries.sort((a, b) => a.weight - b.weight);
  for (const k of [1, 2, 4, 3]) for (const t of tries) {
    const top = mulP(t.top, P([[0, 0, k]]));
    if (!same(mulP(mulP(top, top), d), mulP(n, mulP(t.bottom, t.bottom)))) continue;
    const sign = value(top, 0.7) / value(t.bottom, 0.7) < 0 ? -1 : 1, out = { n: mulP(top, P([[0, 0, sign]])), d: t.bottom };
    /* it must be the positive root for every acute angle */
    if ([0.1, 0.5, 0.75, 1, 1.4].some(th => value(out.n, th) / value(out.d, th) < -1e-9)) continue;
    return { r: out };
  }
  throw new Error("no square root");
}
/* the number an expression stands for at this angle (radians); NaN when undefined */
function evaluate(e, th) {
  switch (e.k) {
    case "num": return e.v;
    case "fn": {
      const a = typeof e.a === "number" ? e.a * Math.PI / 180 : th, s = Math.sin(a), c = Math.cos(a);
      const x = { sin: s, cos: c, tan: s / c, cot: c / s, sec: 1 / c, cosec: 1 / s }[e.f];
      return Math.abs(x) > 1e12 ? NaN : x ** e.p;
    }
    case "group": return evaluate(e.e, th);
    case "add": return e.terms.reduce((x, t) => x + t.sign * evaluate(t.e, th), 0);
    case "mul": return evaluate(e.a, th) * evaluate(e.b, th);
    case "div": return evaluate(e.a, th) / evaluate(e.b, th);
    case "pow": return evaluate(e.e, th) ** e.n;
    case "sqrt": return Math.sqrt(evaluate(e.e, th));
  }
  return NaN;
}

/* a fraction multiplied out but not yet simplified */
function plain(n, d, angle) {
  const top = poly(n, angle);
  if (d.size === 1 && d.get("0,0") === 1) return top;
  const bottom = poly(d, angle);
  return `${n.size > 1 ? `(${top})` : top}/${d.size > 1 || / · /.test(bottom) ? `(${bottom})` : bottom}`;
}

const api = { plainSame: isPlainSame, plain, parse, write, toSinCos, usesOthers, ratio, cancel, tidy, fraction, reduce, same, mulP, addP, evaluate, strip, ONE, value };
if (typeof module === "object" && module.exports) module.exports = api;
else g.TrigMath = api;
})(typeof window !== "undefined" ? window : globalThis);
