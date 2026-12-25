/* The AI solver's checker. An AI only turns the question into facts (points, lengths, angles...).
   This file then (1) builds the figure from those facts and measures what is asked, and (2) looks
   for the theorem steps that lead there. Nothing the AI says about the answer is taken on trust.
   Runs in a web worker in the app, and in Node for the tests. */
(function (g) {
"use strict";

const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const cross = (u, v) => u[0] * v[1] - u[1] * v[0];
const dot = (u, v) => u[0] * v[0] + u[1] * v[1];
const unit = v => { const d = Math.hypot(v[0], v[1]) + 1e-12; return [v[0] / d, v[1] / d]; };
/* interior angle ABC in degrees */
const ang = (a, b, c) => { const u = sub(a, b), v = sub(c, b); return Math.atan2(Math.abs(cross(u, v)), dot(u, v)) * 180 / Math.PI; };
const perms = (list, k) => k === 0 ? [[]] : list.flatMap((x, i) => perms(list.filter((_, j) => j !== i), k - 1).map(rest => [x, ...rest]));
const combos = (list, k) => k === 0 ? [[]] : list.length < k ? [] : [...combos(list.slice(1), k - 1).map(c => [list[0], ...c]), ...combos(list.slice(1), k)];

/* ---------- numbers: build the figure ---------- */
function linesOf(f) {
  const L = (f.lines || []).map(l => new Set(l));
  for (const [t, , x] of f.tangent || []) L.push(new Set([t, x]));
  for (const [m, a, b] of f.mid || []) L.push(new Set([m, a, b]));
  let merged = true;
  while (merged) {
    merged = false;
    search: for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++)
      if ([...L[i]].filter(p => L[j].has(p)).length >= 2) { for (const p of L[j]) L[i].add(p); L.splice(j, 1); merged = true; break search; }
  }
  return L;
}

function residualMaker(f) {
  const names = f.pts, at = Object.fromEntries(names.map((p, i) => [p, 2 * i]));
  const radii = (f.circle || []).map((c, k) => c[2] == null ? k : -1).filter(k => k >= 0);
  const syms = [...new Set((f.sym || []).map(s => s[2]))].sort();
  const lines = linesOf(f).map(l => [...l].sort());
  const n = names.length, size = 2 * n + radii.length + syms.length;
  const radiusAt = Object.fromEntries(radii.map((k, i) => [k, 2 * n + i]));
  const symAt = Object.fromEntries(syms.map((s, i) => [s, 2 * n + radii.length + i]));
  const tris = f.tri || [], pairs = combos(names, 2);
  function fun(x) {
    const P = p => [x[at[p]], x[at[p] + 1]];
    const seg = s => D(P(s[0]), P(s[1]));
    const angle = t => ang(P(t[0]), P(t[1]), P(t[2]));
    const along = s => unit(sub(P(s[1]), P(s[0])));
    const r = [];
    for (const [a, b, ...rest] of lines) for (const c of rest) r.push(cross(unit(sub(P(b), P(a))), sub(P(c), P(a))));
    (f.circle || []).forEach(([o, pts, rad], k) => { const rr = rad != null ? rad : x[radiusAt[k]]; for (const p of pts) r.push(D(P(p), P(o)) - rr); });
    for (const [a, b, v] of f.len || []) r.push(D(P(a), P(b)) - v);
    for (const [s1, s2] of f.eq || []) r.push(seg(s1) - seg(s2));
    for (const [s1, s2, k] of f.ratio || []) r.push(seg(s1) - k * seg(s2));
    for (const [s, coef, sym, c] of f.sym || []) r.push(seg(s) - coef * x[symAt[sym]] - c);
    for (const [t, v] of f.ang || []) r.push((angle(t) - v) / 30);
    for (const [a, b, v] of f.angsum || []) r.push((angle(a) + angle(b) - v) / 30);
    for (const [a, b] of f.perp || []) r.push(dot(along(a), along(b)));
    for (const [a, b] of f.para || []) r.push(cross(along(a), along(b)));
    for (const [t, o, q] of f.tangent || []) r.push(dot(unit(sub(P(o), P(t))), unit(sub(P(q), P(t)))));
    for (const [m, a, b] of f.mid || []) { const M = P(m), A = P(a), B = P(b); r.push(2 * M[0] - A[0] - B[0], 2 * M[1] - A[1] - B[1]); }
    for (const [t1, t2] of f.similar || []) {
      const k = [0, 1, 2].map(i => D(P(t1[i]), P(t1[(i + 1) % 3])) / (D(P(t2[i]), P(t2[(i + 1) % 3])) + 1e-12));
      r.push(k[0] - k[1], k[1] - k[2]);
    }
    for (const [t1, t2, k] of f.arearatio || []) r.push(D(P(t1[0]), P(t1[1])) - Math.sqrt(k) * D(P(t2[0]), P(t2[1])));
    /* which of the possible drawings is meant (what a figure in the book shows) */
    const gap = 0.15;
    for (const d of f.draw || []) {
      if (d[0] === "between") {
        const a = P(d[1]), m = P(d[2]), b = P(d[3]), u = sub(b, a), t = dot(sub(m, a), u) / (dot(u, u) + 1e-12);
        r.push(Math.max(0, 0.04 - t), Math.max(0, t - 0.96));
      } else if (d[0] === "opposite" || d[0] === "same") {
        const p = P(d[1]), q = P(d[2]), a = P(d[3]), u = unit(sub(P(d[4]), a));
        const s = cross(u, sub(p, a)) * cross(u, sub(q, a));
        r.push(Math.max(0, gap + (d[0] === "opposite" ? s : -s)));
      } else if (d[0] === "around") {
        const o = P(d[1]), pts = d[2];
        let turn = 0;
        for (let i = 0; i < pts.length; i++) {
          const u = sub(P(pts[i]), o), v = sub(P(pts[(i + 1) % pts.length]), o);
          let a = Math.atan2(cross(u, v), dot(u, v));
          if (a < 0) a += 2 * Math.PI;
          turn += a;
        }
        r.push(turn - 2 * Math.PI);
      }
    }
    for (const [a, b] of pairs) r.push(Math.max(0, 0.6 - D(P(a), P(b))));
    for (const t of tris) { const a = P(t[0]); r.push(Math.max(0, 1.0 - Math.abs(cross(unit(sub(P(t[1]), a)), sub(P(t[2]), a))))); }
    for (const s of syms) r.push(Math.max(0, 0.1 - x[symAt[s]]));
    return r;
  }
  return { fun, size, at, symAt, syms, n };
}

/* solves A x = b for a symmetric positive matrix A (flat, m×m) */
function cholesky(A, b, m) {
  for (let j = 0; j < m; j++) {
    let s = A[j * m + j];
    for (let k = 0; k < j; k++) s -= A[j * m + k] * A[j * m + k];
    if (!(s > 0)) return null;
    const d = Math.sqrt(s);
    A[j * m + j] = d;
    for (let i = j + 1; i < m; i++) {
      let t = A[i * m + j];
      for (let k = 0; k < j; k++) t -= A[i * m + k] * A[j * m + k];
      A[i * m + j] = t / d;
    }
  }
  for (let i = 0; i < m; i++) { let t = b[i]; for (let k = 0; k < i; k++) t -= A[i * m + k] * b[k]; b[i] = t / A[i * m + i]; }
  for (let i = m - 1; i >= 0; i--) { let t = b[i]; for (let k = i + 1; k < m; k++) t -= A[k * m + i] * b[k]; b[i] = t / A[i * m + i]; }
  return b;
}
const sumSq = r => { let s = 0; for (const v of r) s += v * v; return s; };
const worst = r => { let s = 0; for (const v of r) { const a = Math.abs(v); if (!(a <= s)) s = a; } return s; };
/* Levenberg–Marquardt: move the unknowns until every fact holds */
function leastSquares(fun, x, steps = 200) {
  const m = x.length;
  let r = fun(x), cost = sumSq(r), lambda = 1e-3;
  for (let it = 0; it < steps && cost > 1e-24; it++) {
    const J = [];
    for (let j = 0; j < m; j++) {
      const h = 1e-7 * Math.max(1, Math.abs(x[j])), was = x[j];
      x[j] = was + h;
      const r2 = fun(x);
      x[j] = was;
      J.push(r2.map((v, i) => (v - r[i]) / h));
    }
    const JtJ = new Float64Array(m * m), Jtr = new Float64Array(m);
    for (let a = 0; a < m; a++) {
      const Ja = J[a];
      let s = 0;
      for (let i = 0; i < r.length; i++) s += Ja[i] * r[i];
      Jtr[a] = -s;
      for (let b = 0; b <= a; b++) {
        const Jb = J[b];
        let t = 0;
        for (let i = 0; i < r.length; i++) t += Ja[i] * Jb[i];
        JtJ[a * m + b] = JtJ[b * m + a] = t;
      }
    }
    let moved = false;
    while (lambda < 1e9) {
      const A = JtJ.slice(), b = Jtr.slice();
      for (let i = 0; i < m; i++) A[i * m + i] += lambda * (A[i * m + i] + 1e-3);
      const d = cholesky(A, b, m);
      if (d) {
        const x2 = x.map((v, i) => v + d[i]), r2 = fun(x2), c2 = sumSq(r2);
        if (c2 < cost) {
          const gain = (cost - c2) / cost;
          x = x2; r = r2; cost = c2; lambda = Math.max(1e-9, lambda / 4); moved = gain > 1e-9;
          break;
        }
      }
      lambda *= 8;
    }
    if (!moved) break;
    /* a start that is going nowhere is given up early */
    if (it === 40 && cost > 0.5) break;
  }
  return { x, r };
}

function random(seed) { return () => (seed = (seed * 48271) % 2147483647) / 2147483647; }
/* a start that already looks like the drawing: circle points on their circle (in order, if the
   figure says which way round they go), corners where two tangents meet */
function sketch(f, rm, x, rnd) {
  const set = (p, v) => { x[rm.at[p]] = v[0]; x[rm.at[p] + 1] = v[1]; };
  const get = p => [x[rm.at[p]], x[rm.at[p] + 1]];
  const placed = new Set();
  for (const [o, pts, r] of f.circle || []) {
    if (!placed.has(o)) { set(o, [-2 + 4 * rnd(), -2 + 4 * rnd()]); placed.add(o); }
    const c = get(o), radius = r != null ? r : 3 + 3 * rnd(), round = (f.draw || []).find(d => d[0] === "around" && d[1] === o);
    const order = round ? [...round[2].filter(p => pts.includes(p)), ...pts.filter(p => !round[2].includes(p))] : pts;
    const from = 2 * Math.PI * rnd();
    order.forEach((p, i) => {
      if (placed.has(p)) return;
      const a = round ? from + 2 * Math.PI * (i + 0.5 * (rnd() - 0.5)) / order.length : 2 * Math.PI * rnd();
      set(p, [c[0] + radius * Math.cos(a), c[1] + radius * Math.sin(a)]);
      placed.add(p);
    });
  }
  const touching = new Map();
  for (const [t, o, q] of f.tangent || []) if (placed.has(t)) (touching.get(q) || touching.set(q, []).get(q)).push([t, o]);
  /* a point on a side that touches the circle is also named through the line the side is on */
  for (const l of linesOf(f)) for (const [t, o] of f.tangent || []) if (l.has(t) && placed.has(t)) for (const q of l) if (q !== t && !placed.has(q)) {
    const list = touching.get(q) || touching.set(q, []).get(q);
    if (!list.some(w => w[0] === t)) list.push([t, o]);
  }
  for (const [q, list] of touching) {
    if (placed.has(q)) continue;
    const [t1, o1] = list[0], a = get(t1), u = unit(sub(a, get(o1))), along = [-u[1], u[0]];
    let at = null;
    if (list.length > 1) {
      const [t2, o2] = list[1], b = get(t2), w = unit(sub(b, get(o2))), den = cross(along, [-w[1], w[0]]);
      if (Math.abs(den) > 0.05) { const k = cross(sub(b, a), [-w[1], w[0]]) / den; at = [a[0] + along[0] * k, a[1] + along[1] * k]; }
    }
    if (!at) { const k = (rnd() < 0.5 ? -1 : 1) * (2 + 6 * rnd()); at = [a[0] + along[0] * k, a[1] + along[1] * k]; }
    if (Math.hypot(at[0], at[1]) < 60) { set(q, at); placed.add(q); }
  }
}
/* several different figures that satisfy every fact */
function figures(f, want = 4, tries = 250, deadline = Infinity, seed = 7) {
  const rm = residualMaker(f), rnd = random(seed), out = [];
  for (let t = 0; t < tries && Date.now() < deadline; t++) {
    const x0 = Array.from({ length: rm.size }, (_, i) => i < 2 * rm.n ? -9 + 18 * rnd() : 1 + 7 * rnd());
    if (t % 2 && f.circle && f.circle.length) sketch(f, rm, x0, rnd);
    const { x, r } = leastSquares(rm.fun, x0);
    if (worst(r) < 1e-7) {
      const P = Object.fromEntries(f.pts.map(p => [p, [x[rm.at[p]], x[rm.at[p] + 1]]]));
      const S = Object.fromEntries(rm.syms.map(s => [s, x[rm.symAt[s]]]));
      out.push({ P, S });
      if (out.length >= want) break;
    }
  }
  return out;
}

const segLen = (P, s) => D(P[s[0]], P[s[1]]);
const areaOf = (P, t) => Math.abs(cross(sub(P[t[1]], P[t[0]]), sub(P[t[2]], P[t[0]]))) / 2;
const angleOf = (P, t) => ang(P[t[0]], P[t[1]], P[t[2]]);
/* what a goal comes to on a figure; a statement to prove comes to 0 when it is true */
function measure(goal, P) {
  const k = goal[0];
  if (k === "expr" || k === "eqlen") return goal[1].reduce((s, [c, q]) => s + c * segLen(P, q), 0);
  if (k === "eqsq") return goal[1].reduce((s, [c, q]) => s + c * segLen(P, q) ** 2, 0);
  if (k === "ang") return angleOf(P, goal[1]);
  if (k === "area") return areaOf(P, goal[1]);
  if (k === "lenratio") return segLen(P, goal[1]) / segLen(P, goal[2]);
  if (k === "arearatio") return areaOf(P, goal[1]) / areaOf(P, goal[2]);
  if (k === "eqang") return angleOf(P, goal[1]) - angleOf(P, goal[2]);
  if (k === "sumang") return angleOf(P, goal[1]) + angleOf(P, goal[2]) - goal[3];
  if (k === "angval") return angleOf(P, goal[1]) - goal[2];
  throw new Error("goal " + k);
}
const isProof = goal => ["eqlen", "eqsq", "eqang", "sumang", "angval"].includes(goal[0]);

/* ---------- theorems: find the steps ---------- */
const TOL = 1e-7;
const maxAbs = v => { let s = 0; for (const x of v) if (Math.abs(x) > s) s = Math.abs(x); return s; };
/* linear equations, each with its reason */
class Lin {
  constructor(diagram, engine) { this.x = diagram; this.e = engine; this.rows = []; this.eqs = []; this.n = diagram.length; }
  reduce(t) {
    const v = Float64Array.from(t);
    let c = 0;
    for (const [p, r, rc] of this.rows) {
      const f = v[p];
      if (f > 1e-10 || f < -1e-10) { for (let i = 0; i < this.n; i++) v[i] -= f * r[i]; c += f * rc; }
    }
    return [v, c];
  }
  value(t) { const [v, c] = this.reduce(t); return maxAbs(v) < TOL ? c : null; }
  vec(terms) { const v = new Float64Array(this.n); for (const [i, c] of terms) v[i] += c; return v; }
  dot(a) { let s = 0; for (let i = 0; i < this.n; i++) s += a[i] * this.x[i]; return s; }
  add(terms, k, why, src = []) {
    const a = this.vec(terms);
    if (Math.abs(this.dot(a) - k) > 1e-4 * Math.max(1, Math.abs(k) * 1e-2)) return false; // the figure does not agree: the rule does not apply
    const [v, c] = this.reduce(a);
    if (maxAbs(v) < TOL) return false;
    let p = 0;
    for (let i = 1; i < this.n; i++) if (Math.abs(v[i]) > Math.abs(v[p])) p = i;
    const lead = v[p], r = v.map(q => q / lead), rc = (k - c) / lead;
    for (const row of this.rows) {
      const f = row[1][p];
      if (Math.abs(f) > 1e-10) { for (let i = 0; i < this.n; i++) row[1][i] -= f * r[i]; row[2] -= f * rc; }
    }
    this.rows.push([p, r, rc]);
    this.e.count += 1;
    this.eqs.push({ num: this.e.count, a, k, why, src });
    return true;
  }
  /* a small set of earlier equations that gives the target */
  support(target, before) {
    const gives = list => {
      const basis = [];
      const reduce = (vec, used) => {
        for (const b of basis) {
          const f = vec[b.p];
          if (Math.abs(f) > 1e-10) { for (let i = 0; i < this.n; i++) vec[i] -= f * b.v[i]; for (const [q, c] of b.used) used.set(q, (used.get(q) || 0) - f * c); }
        }
      };
      for (const q of list) {
        const v = Float64Array.from(q.a), used = new Map([[q, 1]]);
        reduce(v, used);
        let p = 0;
        for (let i = 1; i < this.n; i++) if (Math.abs(v[i]) > Math.abs(v[p])) p = i;
        if (Math.abs(v[p]) < 1e-8) continue;
        const lead = v[p];
        for (let i = 0; i < this.n; i++) v[i] /= lead;
        for (const [k, c] of used) used.set(k, c / lead);
        basis.push({ p, v, used });
        const t = Float64Array.from(target), mix = new Map();
        reduce(t, mix);
        if (maxAbs(t) < 1e-6) return [...mix].filter(([, c]) => Math.abs(c) > 1e-8).map(([k]) => k);
      }
      return null;
    };
    let use = gives(this.eqs.filter(q => q.num < before));
    if (!use) return null;
    use.sort((a, b) => a.num - b.num);
    for (const q of [...use].reverse()) {
      const rest = use.filter(w => w !== q);
      if (rest.length && gives(rest)) use = rest;
    }
    return use;
  }
}

/* polynomials for the few Pythagoras equations that need solving: Map "i,j" -> coefficient */
const poly = {
  of: (c, vars = []) => new Map([[[...vars].sort((a, b) => a - b).join(","), c]]),
  add(a, b, k = 1) { const out = new Map(a); for (const [m, c] of b) out.set(m, (out.get(m) || 0) + k * c); for (const [m, c] of out) if (Math.abs(c) < 1e-9) out.delete(m); return out; },
  mul(a, b) {
    let out = new Map();
    for (const [m1, c1] of a) for (const [m2, c2] of b) out = poly.add(out, poly.of(c1 * c2, [...(m1 ? m1.split(",").map(Number) : []), ...(m2 ? m2.split(",").map(Number) : [])]));
    return out;
  },
  vars: a => new Set([...a.keys()].flatMap(m => m ? m.split(",").map(Number) : []))
};

class Engine {
  constructor(f, P, S, deadline = Infinity) {
    this.f = f; this.P = P; this.count = 0; this.deadline = deadline;
    this.pts = f.pts;
    this.lines = linesOf(f);
    for (const [a, b] of combos(this.pts, 2)) if (!this.lines.some(l => l.has(a) && l.has(b))) this.lines.push(new Set([a, b]));
    this.segs = combos(this.pts, 2);
    this.si = new Map(this.segs.map(([a, b], i) => [a + b, i]));
    this.segs.forEach(([a, b], i) => this.si.set(b + a, i));
    this.syms = Object.keys(S).sort();
    const length = this.segs.map(([a, b]) => D(P[a], P[b]));
    const dirs = this.lines.map(l => { const [a, b] = [...l].sort(); const v = sub(P[b], P[a]); return ((Math.atan2(v[1], v[0]) * 180 / Math.PI) % 180 + 180) % 180; });
    this.A = new Lin(Float64Array.from(dirs), this);
    this.L = new Lin(Float64Array.from([...length, ...this.syms.map(s => S[s])]), this);
    this.R = new Lin(Float64Array.from(length, Math.log), this);
    this.Q = new Lin(Float64Array.from(length, x => x * x), this);
    this.tris = combos(this.pts, 3).filter(t => !this.lines.some(l => t.every(p => l.has(p))));
    this.lineIndex = new Map();
    this.lines.forEach((l, i) => { for (const [a, b] of combos([...l], 2)) this.lineIndex.set(a + b, i), this.lineIndex.set(b + a, i); });
    this.similar = [];
    this.done = new Set();
    this.tangentAt = new Map(); // "T O" -> line index of the tangent at T
  }
  late() { if (Date.now() > this.deadline) throw new Error("time"); }
  s(a, b) { return this.si.get(a + b); }
  sn(name) { return this.si.get(name); }
  ln(a, b) { return this.lineIndex.get(a + b); }
  /* directed angle from line BA to line BC, at t = "ABC" */
  dirTerms(t, k = 1) { const [a, b, c] = t; return [[this.ln(b, c), k], [this.ln(b, a), -k]]; }
  angleEq(terms, why, src = [], shift = 0) {
    const v = this.A.dot(this.A.vec(terms));
    return this.A.add(terms, shift + 180 * Math.round((v - shift) / 180), why, src);
  }
  knownAngle(terms) { const v = this.A.value(this.A.vec(terms)); return v === null ? null : ((v % 180) + 180) % 180; }
  isMod(terms, x) { const v = this.knownAngle(terms); return v !== null && Math.min(Math.abs(v - x), Math.abs(v - x - 180), Math.abs(v - x + 180)) < 1e-5; }
  unitVec(n, i, k = 1) { const v = new Float64Array(n); v[i] = k; return v; }
  /* |a| = k |b| already derived? */
  sameLen(a, b, k = 1) {
    if (a === b || this.sn(a) === this.sn(b)) return null;
    const t = this.R.vec([[this.sn(a), 1], [this.sn(b), -1]]), v = this.R.value(t);
    return v !== null && Math.abs(v - Math.log(k)) < 1e-6 ? ["ratio", t] : null;
  }
  setLen(a, b, v, why, src = []) {
    const i = this.s(a, b);
    let x = this.L.add([[i, 1]], v, why, src);
    x = this.R.add([[i, 1]], Math.log(v), why, src) || x;
    x = this.Q.add([[i, 1]], v * v, why, src) || x;
    return x;
  }
  setRatio(a, b, k, why, src = []) { // |a| = k |b|
    const i = this.sn(a), j = this.sn(b);
    if (i === j) return false;
    let x = this.L.add([[i, 1], [j, -k]], 0, why, src);
    x = this.R.add([[i, 1], [j, -1]], Math.log(k), why, src) || x;
    x = this.Q.add([[i, 1], [j, -k * k]], 0, why, src) || x;
    return x;
  }
  /* which sign makes a given interior angle agree with the directed one */
  sign(t) {
    const now = this.A.dot(this.A.vec(this.dirTerms(t))), th = angleOf(this.P, t);
    const off = s => Math.abs((((now - s * th + 90) % 180) + 180) % 180 - 90);
    return off(1) <= off(-1) ? 1 : -1;
  }

  /* facts as given, and theorems that only need the facts */
  given() {
    const f = this.f, P = this.P;
    for (const l of this.lines) for (const [a, b, c] of combos([...l].sort(), 3)) {
      const [, p, q, mid] = [[D(P[a], P[b]), a, b, c], [D(P[a], P[c]), a, c, b], [D(P[b], P[c]), b, c, a]].reduce((m, x) => x[0] > m[0] ? x : m);
      this.L.add([[this.s(p, q), 1], [this.s(p, mid), -1], [this.s(mid, q), -1]], 0, ["sum", p + q, p + mid, mid + q]);
    }
    for (const [a, b, v] of f.len || []) this.setLen(a, b, v, ["givenLen", a + b, v]);
    for (const [a, b] of f.eq || []) this.setRatio(a, b, 1, ["givenEq", a, b]);
    for (const [a, b, k] of f.ratio || []) this.setRatio(a, b, k, ["givenRatio", a, k, b]);
    for (const [s, coef, sym, c] of f.sym || []) this.L.add([[this.sn(s), 1], [this.segs.length + this.syms.indexOf(sym), -coef]], c, ["givenSym", s, coef, sym, c]);
    for (const [m, a, b] of f.mid || []) this.setRatio(a + m, m + b, 1, ["midpoint", m, a + b]);
    for (const [o, pts, rad] of f.circle || []) {
      for (const p of pts.slice(1)) this.setRatio(o + pts[0], o + p, 1, ["radii", o + pts[0], o + p]);
      if (rad != null) this.setLen(o, pts[0], rad, ["radius", o + pts[0], rad]);
      for (const [a, b] of combos([...pts].sort(), 2)) {
        const others = pts.filter(p => p !== a && p !== b).sort();
        for (const [c, d] of combos(others, 2)) this.angleEq([...this.dirTerms(a + c + b), ...this.dirTerms(a + d + b, -1)], ["sameArc", a + c + b, a + d + b]);
        for (const c of others) this.angleEq([...this.dirTerms(a + o + b), ...this.dirTerms(a + c + b, -2)], ["centre", a + o + b, a + c + b]);
      }
    }
    for (const [t1, t2] of f.similar || []) this.similarity(t1, t2, ["givenSimilar", t1, t2], []);
    for (const [t1, t2, k] of f.arearatio || []) this.setRatio(t1.slice(0, 2), t2.slice(0, 2), Math.sqrt(k), ["areaSides", t1, t2]);
    for (const [a, b] of f.para || []) this.angleEq([[this.ln(a[0], a[1]), 1], [this.ln(b[0], b[1]), -1]], ["givenPara", a, b]);
    for (const [a, b] of f.perp || []) this.angleEq([[this.ln(a[0], a[1]), 1], [this.ln(b[0], b[1]), -1]], ["givenPerp", a, b], [], 90);
    for (const [t, v] of f.ang || []) this.angleEq(this.dirTerms(t), ["givenAngle", t, v], [], this.sign(t) * v);
    for (const [a, b, v] of f.angsum || []) this.angleEq([...this.dirTerms(a, this.sign(a)), ...this.dirTerms(b, this.sign(b))], ["givenAngleSum", a, b, v], [], v);
    for (const [t, o, x] of f.tangent || []) {
      this.angleEq([[this.ln(o, t), 1], [this.ln(t, x), -1]], ["tangentRadius", t + x, o + t], [], 90);
      const pts = (f.circle || []).filter(c => c[0] === o).flatMap(c => c[1]).filter(p => p !== t);
      for (const [b, c] of perms(pts, 2)) this.angleEq([...this.dirTerms(x + t + b), ...this.dirTerms(t + c + b, -1)], ["tangentChord", x + t + b, t + c + b]);
      this.tangentAt.set(t + o, this.ln(t, x));
    }
    this.tangentLengths();
  }
  tangentLengths() {
    let fresh = false;
    for (const [k1, l1] of this.tangentAt) for (const [k2, l2] of this.tangentAt) {
      const [t1, o1] = k1, [t2, o2] = k2;
      if (o1 === o2 && t1 < t2) for (const x of this.lines[l1]) if (this.lines[l2].has(x) && x !== t1 && x !== t2) fresh = this.setRatio(x + t1, x + t2, 1, ["tangentsEqual", x + t1, x + t2]) || fresh;
    }
    return fresh;
  }
  turn(t) { return cross(sub(this.P[t[1]], this.P[t[0]]), sub(this.P[t[2]], this.P[t[0]])) > 0 ? 1 : -1; }
  similarity(t1, t2, why, src) {
    const key = t1 + "~" + t2;
    if (this.done.has(key)) return false;
    this.done.add(key);
    this.similar.push([t1, t2]);
    const same = this.turn(t1) * this.turn(t2);
    let fresh = false;
    for (let i = 0; i < 2; i++) {
      const a = t1[i], b = t1[(i + 1) % 3], c = t1[(i + 2) % 3], d = t2[i], e = t2[(i + 1) % 3], h = t2[(i + 2) % 3];
      fresh = this.angleEq([...this.dirTerms(a + b + c), ...this.dirTerms(d + e + h, -same)], why, src) || fresh;
    }
    const pairs = [[t1[0] + t1[1], t2[0] + t2[1]], [t1[1] + t1[2], t2[1] + t2[2]], [t1[2] + t1[0], t2[2] + t2[0]]];
    const k = pairs.map(([a, b]) => segLen(this.P, a) / segLen(this.P, b));
    for (const [[a, b], [c, d]] of [[pairs[0], pairs[1]], [pairs[1], pairs[2]]])
      fresh = this.R.add([[this.sn(a), 1], [this.sn(b), -1], [this.sn(c), -1], [this.sn(d), 1]], 0, why, src) || fresh;
    if (Math.abs(k[0] - 1) < 1e-6) {
      const sameSet = (a, b) => this.sn(a) === this.sn(b);
      if (pairs.some(([a, b]) => sameSet(a, b) || this.sameLen(a, b)))
        for (const [a, b] of pairs) if (!sameSet(a, b)) fresh = this.setRatio(a, b, 1, why, src) || fresh;
    }
    return fresh;
  }

  /* carry what one system knows over to the others */
  carry() {
    let fresh = false;
    const n = this.segs.length;
    for (let i = 0; i < n; i++) {
      if (this.done.has("v" + i)) continue;
      const [a, b] = this.segs[i];
      const lt = this.L.vec([[i, 1]]);
      let v = this.L.value(lt), src = ["length", lt];
      if (v === null) { const r = this.R.value(this.unitVec(n, i)); if (r !== null) { v = Math.exp(r); src = ["ratio", this.unitVec(n, i)]; } }
      if (v === null) { const q = this.Q.value(this.unitVec(n, i)); if (q !== null && q > 0) { v = Math.sqrt(q); src = ["square", this.unitVec(n, i)]; } }
      if (v !== null && v > 1e-9) { this.done.add("v" + i); fresh = this.setLen(a, b, v, ["soLen", a + b, v], [src]) || fresh; }
    }
    const base = this.segs.map(([a, b]) => Math.log(D(this.P[a], this.P[b])));
    for (let i = 0; i < n; i++) {
      this.late();
      for (let j = i + 1; j < n; j++) {
        if (this.done.has(i * 1000 + j)) continue;
        const k = Math.exp(base[i] - base[j]);
        let found = null;
        const t = this.L.vec([[i, 1], [j, -k]]), v = this.L.value(t);
        if (v !== null && Math.abs(v) < 1e-6) found = ["length", t];
        if (!found) { const r = new Float64Array(n); r[i] = 1; r[j] = -1; const w = this.R.value(r); if (w !== null && Math.abs(w - Math.log(k)) < 1e-6) found = ["ratio", r]; }
        if (!found) { const q = new Float64Array(n); q[i] = 1; q[j] = -k * k; const w = this.Q.value(q); if (w !== null && Math.abs(w) < 1e-6) found = ["square", q]; }
        if (found) {
          this.done.add(i * 1000 + j);
          const n1 = this.segs[i].join(""), n2 = this.segs[j].join("");
          fresh = this.setRatio(n1, n2, k, ["soRatio", n1, k, n2], [found]) || fresh;
        }
      }
    }
    return fresh;
  }

  /* theorems that wait for something to be derived first */
  theorems() {
    const P = this.P;
    let fresh = false;
    const or = x => { fresh = x || fresh; };
    for (const tri of this.tris) {
      this.late();
      for (let i = 0; i < 3; i++) {
        const a = tri[i], b = tri[(i + 1) % 3], c = tri[(i + 2) % 3];
        const iso = [...this.dirTerms(a + b + c), ...this.dirTerms(b + c + a, -1)];
        const eq = this.sameLen(a + b, a + c);
        if (eq) or(this.angleEq(iso, ["isoscelesAngles", a + b + c, b + c + a, a + b, a + c], [eq]));
        else if (Math.abs(D(P[a], P[b]) - D(P[a], P[c])) < 1e-6 && this.isMod(iso, 0)) or(this.setRatio(a + b, a + c, 1, ["isoscelesSides", a + b, a + c, a + b + c, b + c + a], [["angle", this.A.vec(iso)]]));
        const right = this.dirTerms(b + a + c);
        if (this.isMod(right, 90)) {
          const src = [["angle", this.A.vec(right)]];
          or(this.Q.add([[this.s(b, c), 1], [this.s(a, b), -1], [this.s(a, c), -1]], 0, ["pythagoras", b + c, a + b, a + c, b + a + c], src));
          for (const [x, y] of [[b, c], [c, b]]) {
            const th = ang(P[a], P[x], P[y]);
            if (this.knownAngle(this.dirTerms(a + x + y)) !== null) {
              if (Math.abs(th - 60) < 1e-6) or(this.setRatio(x + y, a + x, 2, ["thirtySixty", x + y, a + x, a + x + y], src));
              if (Math.abs(th - 30) < 1e-6) or(this.setRatio(x + y, a + y, 2, ["thirtySixty", x + y, a + y, a + x + y], src));
            }
          }
        } else {
          const t = new Float64Array(this.segs.length);
          t[this.s(b, c)] += 1; t[this.s(a, b)] -= 1; t[this.s(a, c)] -= 1;
          const v = this.Q.value(t);
          if (v !== null && Math.abs(v) < 1e-6) or(this.angleEq(right, ["pythagorasConverse", b + a + c, b + c, a + b, a + c], [["square", t]], 90));
        }
      }
    }
    or(this.similarTriangles());
    /* a line at right angles to a radius at its end is a tangent */
    for (const [o, pts] of this.f.circle || []) for (const t of pts) for (const x of this.pts)
      if (x !== o && x !== t && !this.tangentAt.has(t + o) && this.isMod(this.dirTerms(o + t + x), 90)) { this.tangentAt.set(t + o, this.ln(t, x)); fresh = true; }
    or(this.tangentLengths());
    /* perpendicular bisector */
    for (const [p, r] of combos(this.pts, 2)) {
      const eq = this.pts.filter(x => x !== p && x !== r && this.sameLen(x + p, x + r));
      for (const [x, y] of combos(eq, 2)) or(this.angleEq([[this.ln(x, y), 1], [this.ln(p, r), -1]], ["perpBisector", x, y, p + r], [this.sameLen(x + p, x + r), this.sameLen(y + p, y + r)], 90));
    }
    /* parallel lines: intercepts and parallelograms */
    const par = (a, b, c, d) => this.ln(a, b) !== this.ln(c, d) && this.isMod([[this.ln(a, b), 1], [this.ln(c, d), -1]], 0);
    const triples = this.lines.flatMap(l => perms([...l], 3)).filter(t => Math.abs(D(P[t[0]], P[t[2]]) - D(P[t[0]], P[t[1]]) - D(P[t[1]], P[t[2]])) < 1e-6);
    for (const [a, p, d] of triples) for (const [b, q, c] of triples) {
      this.late();
      if (new Set([a, p, d, b, q, c]).size === 6 && par(a, b, p, q) && par(p, q, d, c))
        or(this.R.add([[this.s(a, p), 1], [this.s(p, d), -1], [this.s(b, q), -1], [this.s(q, c), 1]], 0, ["threeParallels", a + p, p + d, b + q, q + c]));
    }
    if (this.pts.length <= 12) for (const [a, b, c, d] of perms(this.pts, 4)) {
      if (a < b && a < c && a < d && par(a, b, c, d) && par(b, c, d, a)) {
        or(this.setRatio(a + b, c + d, 1, ["parallelogram", a + b, c + d, a + b + c + d]));
        or(this.setRatio(b + c, d + a, 1, ["parallelogram", b + c, d + a, a + b + c + d]));
      }
    }
    return fresh;
  }

  similarTriangles() {
    const P = this.P;
    let fresh = false;
    const all = this.tris.flatMap(t => perms(t, 3));
    const two = p => [ang(P[p[2]], P[p[0]], P[p[1]]), ang(P[p[0]], P[p[1]], P[p[2]])];
    const angles = new Map(all.map(p => [p.join(""), two(p)]));
    for (const t1 of this.tris) {
      this.late();
      const mine = angles.get(t1.join(""));
      for (const t2 of all) {
        const theirs = angles.get(t2.join(""));
        if (Math.abs(mine[0] - theirs[0]) > 1e-5 || Math.abs(mine[1] - theirs[1]) > 1e-5) continue;
        const n1 = t1.join(""), n2 = t2.join("");
        if (n1 === n2 || this.done.has(n1 + "~" + n2) || this.done.size > 6000) continue;
        const same = this.turn(t1) * this.turn(t2), eqs = [];
        for (let i = 0; i < 3; i++) {
          const a = t1[i], b = t1[(i + 1) % 3], c = t1[(i + 2) % 3], d = t2[i], e = t2[(i + 1) % 3], h = t2[(i + 2) % 3];
          const terms = [...this.dirTerms(a + b + c), ...this.dirTerms(d + e + h, -same)];
          if (this.isMod(terms, 0)) eqs.push([i, terms]);
        }
        if (eqs.length >= 2) {
          fresh = this.similarity(n1, n2, ["aaTest", n1, n2], eqs.slice(0, 2).map(e => ["angle", this.A.vec(e[1])])) || fresh;
          continue;
        }
        const sides = t => [t[0] + t[1], t[1] + t[2], t[2] + t[0]];
        const s1 = sides(t1), s2 = sides(t2);
        const equal = s1.map((a, i) => this.sn(a) !== this.sn(s2[i]) ? this.sameLen(a, s2[i]) : ["length", this.L.vec([])]);
        if (equal.every(Boolean)) { fresh = this.similarity(n1, n2, ["sssTest", n1, n2], equal) || fresh; continue; }
        for (const [i, terms] of eqs) { // the angle at t1[i+1] matches: are the sides about it in the same ratio?
          const m = (i + 1) % 3;
          const a1 = t1[m] + t1[(m + 1) % 3], a2 = t1[m] + t1[(m + 2) % 3], u1 = t2[m] + t2[(m + 1) % 3], u2 = t2[m] + t2[(m + 2) % 3];
          const q = this.R.vec([[this.sn(a1), 1], [this.sn(u1), -1], [this.sn(a2), -1], [this.sn(u2), 1]]);
          const v = this.R.value(q);
          if (v !== null && Math.abs(v) < 1e-6) { fresh = this.similarity(n1, n2, ["sasTest", n1, n2], [["angle", this.A.vec(terms)], ["ratio", q]]) || fresh; break; }
        }
      }
    }
    return fresh;
  }

  /* Pythagoras with an unknown length: put the known relations in and solve one equation in one unknown */
  squares() {
    const n = this.segs.length, size = n + this.syms.length;
    const expr = new Map(), used = new Set();
    for (const [p, r, c] of this.L.rows) {
      let e = poly.of(c);
      for (let j = 0; j < size; j++) if (j !== p && Math.abs(r[j]) > 1e-9) { e = poly.add(e, poly.of(-r[j], [j])); used.add(j); }
      expr.set(p, e);
    }
    let eqs = [];
    const others = new Set();
    for (const q of this.Q.eqs) {
      if (q.why[0] !== "pythagoras") continue;
      let total = poly.of(-q.k);
      for (let i = 0; i < n; i++) {
        if (Math.abs(q.a[i]) < 1e-9) continue;
        let term;
        if (expr.has(i) || used.has(i)) { const e = expr.get(i) || poly.of(1, [i]); term = poly.mul(e, e); }
        else { term = poly.of(1, [size + i]); others.add(size + i); }
        total = poly.add(total, term, Math.round(q.a[i]));
      }
      eqs.push(total);
    }
    if (!eqs.length) return false;
    for (const v of others) { // take the lengths nothing else mentions out, one by one
      const k = eqs.findIndex(e => e.has(String(v)));
      if (k < 0) continue;
      const e = eqs[k], c = e.get(String(v)), rest = new Map(e);
      rest.delete(String(v));
      const value = poly.add(new Map(), rest, -1 / c);
      eqs = eqs.filter((_, j) => j !== k).map(w => {
        if (!w.has(String(v))) return w;
        const cw = w.get(String(v)), left = new Map(w);
        left.delete(String(v));
        return poly.add(left, value, cw);
      });
    }
    let fresh = false;
    for (const e of eqs) {
      const vars = [...poly.vars(e)];
      if (vars.length !== 1 || vars[0] >= size) continue;
      const i = vars[0], a = e.get(`${i},${i}`) || 0, b = e.get(String(i)) || 0, c = e.get("") || 0;
      let roots = [];
      if (Math.abs(a) > 1e-9) { const d = b * b - 4 * a * c; if (d >= -1e-9) { const s = Math.sqrt(Math.max(0, d)); roots = [(-b + s) / (2 * a), (-b - s) / (2 * a)]; } }
      else if (Math.abs(b) > 1e-9) roots = [-c / b];
      for (const z of roots) if (Math.abs(z - this.L.x[i]) < 1e-5 * Math.max(1, Math.abs(z))) {
        const src = [["pythagoras", null]], v = this.L.x[i];
        if (i < n) fresh = this.setLen(this.segs[i][0], this.segs[i][1], v, ["solvedLen", this.segs[i].join(""), v], src) || fresh;
        else fresh = this.L.add([[i, 1]], v, ["solvedSym", this.syms[i - n], v], src) || fresh;
      }
    }
    return fresh;
  }

  run(rounds = 8) {
    this.given();
    for (let i = 0; i < rounds; i++) {
      this.late();
      let fresh = this.carry();
      fresh = this.theorems() || fresh;
      if (!fresh) fresh = this.squares();
      if (!fresh) break;
    }
    return this;
  }

  /* is the goal reached? from which equations? */
  reach(goal) {
    const k = goal[0], n = this.segs.length;
    const angle = terms => ["angle", this.A.vec(terms)];
    const segKnown = s => { const t = this.L.vec([[this.sn(s), 1]]); return this.L.value(t) !== null ? ["length", t] : null; };
    if (k === "expr" || k === "eqlen") {
      const t = this.L.vec(goal[1].map(([c, s]) => [this.sn(s), c]));
      if (this.L.value(t) !== null) return [["length", t]];
      const each = goal[1].map(([, s]) => segKnown(s));
      if (each.every(Boolean)) return each;
      if (k === "eqlen" && goal[1].length === 2) { const [[c1, a], [c2, b]] = goal[1]; const e = this.sameLen(a, b, -c2 / c1); if (e) return [e]; }
      return null;
    }
    if (k === "eqsq") {
      const t = new Float64Array(n);
      for (const [c, s] of goal[1]) t[this.sn(s)] += c;
      const v = this.Q.value(t);
      return v !== null && Math.abs(v) < 1e-5 ? [["square", t]] : null;
    }
    if (k === "ang") { const t = this.A.vec(this.dirTerms(goal[1])); return this.A.value(t) !== null ? [["angle", t]] : null; }
    if (k === "eqang" || k === "sumang") {
      const a = goal[1], b = goal[2];
      const terms = [...this.dirTerms(a, this.sign(a)), ...this.dirTerms(b, this.sign(b) * (k === "eqang" ? -1 : 1))];
      return this.isMod(terms, k === "eqang" ? 0 : goal[3] % 180) ? [angle(terms)] : null;
    }
    if (k === "angval") {
      const terms = this.dirTerms(goal[1], this.sign(goal[1]));
      return this.isMod(terms, goal[2] % 180) ? [angle(terms)] : null;
    }
    if (k === "lenratio") {
      const a = goal[1], b = goal[2], r = segLen(this.P, a) / segLen(this.P, b);
      const e = this.sameLen(a, b, r);
      if (e) return [e];
      return segKnown(a) && segKnown(b) ? [segKnown(a), segKnown(b)] : null;
    }
    if (k === "area") {
      const [a, b, c] = goal[1];
      for (const [x, y, z] of [[a, b, c], [b, c, a], [c, a, b]]) {
        if (this.isMod(this.dirTerms(y + x + z), 90) && segKnown(x + y) && segKnown(x + z)) return [angle(this.dirTerms(y + x + z)), segKnown(x + y), segKnown(x + z)];
        for (const d of this.pts) {
          if (d === x || d === y || d === z || !this.lines[this.ln(y, z)].has(d)) continue;
          if (this.isMod(this.dirTerms(x + d + y), 90) && segKnown(x + d) && segKnown(y + z)) return [angle(this.dirTerms(x + d + y)), segKnown(x + d), segKnown(y + z)];
        }
      }
      return null;
    }
    if (k === "arearatio") {
      const set = t => [...t].sort().join("");
      for (const [t1, t2] of this.similar) {
        if ((set(t1) === set(goal[1]) && set(t2) === set(goal[2])) || (set(t2) === set(goal[1]) && set(t1) === set(goal[2]))) {
          const t = new Float64Array(n);
          t[this.sn(t1[0] + t1[1])] += 1; t[this.sn(t2[0] + t2[1])] -= 1;
          if (this.R.value(t) !== null) return [["ratio", t]];
        }
      }
      return null;
    }
    return null;
  }

  /* the reasons actually needed, in the order they were found */
  steps(targets) {
    const system = { angle: this.A, length: this.L, ratio: this.R, square: this.Q };
    const out = new Map(), seen = new Set();
    const walk = (src, before) => {
      const [name, t] = src;
      if (name === "pythagoras") { for (const q of this.Q.eqs) if (q.why[0] === "pythagoras" && q.num < before) add(q); return; }
      if (maxAbs(t) < 1e-12) return;
      const used = system[name].support(t, before);
      if (used) used.forEach(add);
    };
    const add = q => {
      if (seen.has(q.num)) return;
      seen.add(q.num);
      for (const s of q.src) if (s) walk(s, q.num);
      out.set(q.num, q.why);
    };
    for (const t of targets) walk(t, this.count + 1);
    const lines = [], texts = new Set();
    for (const num of [...out.keys()].sort((a, b) => a - b)) {
      const key = JSON.stringify(out.get(num));
      if (!texts.has(key)) { texts.add(key); lines.push(out.get(num)); }
    }
    return lines;
  }
}

/* helper lines a teacher would try: foot of a perpendicular, where two lines meet, a midpoint */
function* helpers(f) {
  const lines = linesOf(f);
  const segs = [];
  for (const [o, pts] of f.circle || []) for (const p of pts) segs.push([o, p]);
  for (const l of lines) segs.push([...l].sort().slice(0, 2));
  for (const [a, b] of f.len || []) segs.push([a, b]);
  for (const key of ["eq", "ratio", "para", "perp"]) for (const s of f[key] || []) segs.push([s[0][0], s[0][1]], [s[1][0], s[1][1]]);
  for (const t of f.tri || []) segs.push([t[0], t[1]], [t[1], t[2]], [t[0], t[2]]);
  const unique = [...new Map(segs.map(s => { const q = [...s].sort(); return [q.join(""), q]; })).values()].sort((a, b) => a.join("") < b.join("") ? -1 : 1);
  const on = (p, a, b) => lines.some(l => l.has(p) && l.has(a) && l.has(b));
  for (const [a, b] of unique) for (const p of f.pts) if (p !== a && p !== b && !on(p, a, b)) yield ["foot", p, a, b];
  for (const [[a, b], [c, d]] of combos(unique, 2)) {
    if (a === c || a === d || b === c || b === d || on(c, a, b) || on(d, a, b)) continue;
    yield ["meet", a, b, c, d];
  }
  for (const [a, b] of unique) yield ["mid", a, b];
}
function withHelper(f, fig, h) {
  const X = [..."XYZWVUTSRQ"].find(c => !f.pts.includes(c));
  if (!X) return null;
  const P = Object.assign({}, fig.P);
  if (h[0] === "foot") {
    const [, p, a, b] = h, u = sub(P[b], P[a]), k = dot(sub(P[p], P[a]), u) / dot(u, u);
    P[X] = [P[a][0] + u[0] * k, P[a][1] + u[1] * k];
  } else if (h[0] === "meet") {
    const [, a, b, c, d] = h, u = sub(P[b], P[a]), v = sub(P[d], P[c]), den = cross(u, v);
    if (Math.abs(den) < 1e-6 * Math.hypot(...u) * Math.hypot(...v)) return null;
    const k = cross(sub(P[c], P[a]), v) / den;
    P[X] = [P[a][0] + u[0] * k, P[a][1] + u[1] * k];
  } else P[X] = [(P[h[1]][0] + P[h[2]][0]) / 2, (P[h[1]][1] + P[h[2]][1]) / 2];
  const size = Math.max(...f.pts.map(q => D(P[q], P[f.pts[0]])));
  if (Math.min(...f.pts.map(q => D(P[X], P[q]))) < 1e-3 * size || Math.hypot(...P[X]) > 100 * size) return null;
  const g2 = Object.assign({}, f, { pts: [...f.pts, X], lines: [...(f.lines || [])] });
  let why;
  if (h[0] === "foot") { g2.lines.push([h[2], X, h[3]]); g2.perp = [...(f.perp || []), [h[1] + X, h[2] + h[3]]]; why = ["drawPerp", h[1] + X, h[2] + h[3]]; }
  else if (h[0] === "meet") { g2.lines.push([h[1], h[2], X], [h[3], h[4], X]); why = ["extendMeet", h[1] + h[2], h[3] + h[4], X]; }
  else { g2.mid = [...(f.mid || []), [X, h[1], h[2]]]; why = ["takeMid", X, h[1] + h[2]]; }
  return { f: g2, fig: { P, S: fig.S }, why, helper: h, X, at: P[X] };
}

function derive(f, fig, goals, deadline) {
  const e = new Engine(f, fig.P, fig.S, deadline).run();
  const targets = [];
  for (const goal of goals) {
    const t = e.reach(goal);
    if (!t) return null;
    targets.push(...t);
  }
  return e.steps(targets);
}

/* ---------- the whole job ---------- */
/* lengths are brought to a friendly size before the figure is built, then put back */
function scaleOf(f) {
  const given = [...(f.len || []).map(l => l[2]), ...(f.circle || []).map(c => c[2]).filter(v => v != null)];
  const big = Math.max(0, ...given);
  return big > 0 ? 7 / big : 1;
}
function scaled(f, k) {
  return Object.assign({}, f, {
    len: (f.len || []).map(([a, b, v]) => [a, b, v * k]),
    circle: (f.circle || []).map(([o, p, r]) => [o, p, r == null ? r : r * k]),
    sym: (f.sym || []).map(([s, coef, sym, c]) => [s, coef * k, sym, c * k]),
  });
}
/* facts in, checked result out:
   { ok: true, P, S, values, proof, steps, helper } or { ok: false, why: "nofigure" | "loose" | "false" } */
function solve(f, opts = {}) {
  const deadline = Date.now() + (opts.ms || 20000);
  const k = scaleOf(f), goals = f.goals;
  const found = figures(scaled(f, k), opts.want || 4, opts.tries || 250, deadline - (opts.ms || 20000) * 0.35);
  if (!found.length) return { ok: false, why: "nofigure" };
  const figs = found.map(({ P, S }) => ({ P: Object.fromEntries(Object.entries(P).map(([p, q]) => [p, [q[0] / k, q[1] / k]])), S }));
  /* one figure may be a lucky accident: what is asked must come out the same on several */
  if (figs.length < 2) return { ok: false, why: "loose" };
  const all = goals.map(g2 => figs.map(({ P }) => measure(g2, P)));
  const size = Math.max(...Object.values(figs[0].P).map(q => D(q, figs[0].P[f.pts[0]])), 1e-9);
  const values = [];
  for (let i = 0; i < goals.length; i++) {
    const v = all[i], goal = goals[i];
    if (isProof(goal)) {
      const unitSize = goal[0] === "eqsq" ? size * size : goal[0] === "eqlen" ? size : 1;
      if (v.some(x => Math.abs(x) > 1e-5 * unitSize)) return { ok: false, why: "false" };
      values.push(0);
    } else {
      if (Math.max(...v) - Math.min(...v) > 1e-4 * Math.max(1, Math.abs(v[0]))) return { ok: false, why: "loose" };
      values.push(v.reduce((a, b) => a + b, 0) / v.length);
    }
  }
  const out = { ok: true, P: figs[0].P, S: figs[0].S, figures: figs.length, values, proof: goals.every(isProof), steps: null, helper: null };
  if (opts.steps === false) return out;
  try {
    out.steps = derive(f, figs[0], goals, deadline);
    if (!out.steps) {
      for (const h of helpers(f)) {
        if (Date.now() > deadline - 1000) break;
        const w = withHelper(f, figs[0], h);
        if (!w) continue;
        const s = derive(w.f, w.fig, goals, deadline);
        if (s) { out.steps = [w.why, ...s]; out.helper = { kind: w.helper, name: w.X, at: w.at }; break; }
      }
    }
  } catch (e) {
    if (e.message !== "time") out.error = String(e && e.message || e);
    out.steps = null;
  }
  return out;
}

const api = { solve, figures, measure, isProof, linesOf, Engine, ang, angleOf, segLen, areaOf };
if (typeof module === "object" && module.exports) module.exports = api; else g.AIEngine = api;
})(this);
