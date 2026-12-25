/* Turns a checked reading and its solved figure into a lesson the problem solver can play:
   the figure, the facts as understood, the theorem steps with their working, and the answer.
   Every line that states a relation is worded from what the figure actually shows. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const K = node ? require("../core.js") : g.Solve, E = node ? require("./engine.js") : g.AIEngine, T = (node ? require("../../i18n.js") : g.I18N).T;
const { num } = K.m;
const { sub, add, mul, unit, dist } = K.v;

const key = s => [...s].sort().join("");
const near = (a, b, tol = 1e-5) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));
/* a number as a student writes it: 12, 4.8, 8√2, 5/3, else two decimals */
function exact(v) {
  if (Math.abs(v - Math.round(v * 100) / 100) < 1e-6 * Math.max(1, Math.abs(v))) return num(v);
  for (const q of [3, 6, 7, 9, 11]) if (near(v * q, Math.round(v * q), 1e-7)) return `${Math.round(v * q)}/${q}`;
  for (const d of [1, 2, 3, 4]) {
    const sq = (v * d) ** 2;
    if (sq < 1e6 && near(sq, Math.round(sq), 1e-7)) { const s = K.m.surd(Math.round(sq)); if (!s.exact) return s.text + (d > 1 ? "/" + d : ""); }
  }
  return num(v);
}
const approx = v => { const e = exact(v), d = num(v); return e === d ? (Math.abs(v - +d.replace("−", "-")) < 1e-6 ? d : "≈ " + d) : `${e} ≈ ${d}`; };
const unitOf = q => /सेमी|(?<![A-Za-z])cm(?![A-Za-z])/.test(q) ? "cm" : /(?<![A-Za-z])km(?![A-Za-z])|किमी/.test(q) ? "km" : /(?<![A-Za-z])mm(?![A-Za-z])|मिमी/.test(q) ? "mm" : /(?:\d|√\d+)\s*m(?![A-Za-z])|met(?:re|er)s?\b|मीटर|\d\s*मी(?![ऀ-ॿ])/.test(q) ? "m" : "none";

const tri = t => "Δ" + t, angle = t => "∠" + t;
/* a sum such as AB + CD = BC + 2 DE, from terms whose total is 0 */
function sides(terms, power) {
  const word = ([c, s]) => (Math.abs(c) === 1 ? "" : num(Math.abs(c)) + " ") + s + power;
  const left = terms.filter(t => t[0] > 0), right = terms.filter(t => t[0] < 0);
  return `${left.map(word).join(" + ") || "0"} = ${right.map(word).join(" + ") || "0"}`;
}
function goalText(goal) {
  const k = goal[0];
  if (k === "expr") return goal[1].map(([c, s], i) => (i ? (c < 0 ? " − " : " + ") : c < 0 ? "−" : "") + (Math.abs(c) === 1 ? "" : num(Math.abs(c)) + " ") + s).join("");
  if (k === "eqlen") return sides(goal[1], "");
  if (k === "eqsq") return sides(goal[1], "²");
  if (k === "ang") return angle(goal[1]);
  if (k === "area") return `A(${tri(goal[1])})`;
  if (k === "lenratio") return `${goal[1]} / ${goal[2]}`;
  if (k === "arearatio") return `A(${tri(goal[1])}) / A(${tri(goal[2])})`;
  if (k === "eqang") return `${angle(goal[1])} = ${angle(goal[2])}`;
  if (k === "sumang") return `${angle(goal[1])} + ${angle(goal[2])} = ${num(goal[3])}°`;
  return `${angle(goal[1])} = ${num(goal[2])}°`;
}

/* what the reading says, one line to a fact: shown to the student to check against the book */
function understood(f) {
  const given = [], find = [], prove = [];
  for (const [o, pts, r] of f.circle) given.push(T`Circle with centre ${o} passes through ${pts.join(", ")}` + (r != null ? `, ${T`radius`} = ${exact(r)} cm` : ""));
  for (const l of f.lines) if (l.length > 2) given.push(T`${l.join(", ")} lie on one line, in this order`);
  for (const [t, , q] of f.tangent) given.push(T`Line ${t + q} touches the circle at ${t}`);
  for (const [a, b, v] of f.len) given.push(`${a + b} = ${exact(v)} cm`);
  for (const [s, c, x, p] of f.sym) given.push(`${s} = ${c === 1 ? "" : num(c)}${x}${p ? (p > 0 ? " + " : " − ") + num(Math.abs(p)) : ""}`);
  for (const [a, b] of f.eq) given.push(`${a} = ${b}`);
  for (const [a, b, v] of f.ratio) given.push(`${a} : ${b} = ${exact(v)}`);
  for (const [t, v] of f.ang) given.push(`${angle(t)} = ${num(v)}°`);
  for (const [a, b, v] of f.angsum) given.push(`${angle(a)} + ${angle(b)} = ${num(v)}°`);
  for (const [a, b] of f.perp) given.push(`${a} ⊥ ${b}`);
  for (const [a, b] of f.para) given.push(`${a} ∥ ${b}`);
  for (const [m, a, b] of f.mid) given.push(T`${m} is the midpoint of ${a + b}`);
  for (const [a, b] of f.similar) given.push(`${tri(a)} ∼ ${tri(b)}`);
  for (const [a, b, v] of f.arearatio) given.push(`A(${tri(a)}) / A(${tri(b)}) = ${exact(v)}`);
  for (const goal of f.goals) (E.isProof(goal) ? prove : find).push(goalText(goal));
  return { given, find, prove };
}

/* ---------- the figure, turned the way a textbook draws it ---------- */
function upright(f, P) {
  const pts = Object.keys(P);
  let base = null, top = null;
  if (f.tri.length) [top, ...base] = f.tri[0];
  else if (f.len.length) base = [f.len[0][0], f.len[0][1]];
  else if (f.tangent.length) base = [f.tangent[0][0], f.tangent[0][2]];
  if (!base) base = [pts[0], pts[1]];
  const u = unit(sub(P[base[1]], P[base[0]]));
  let Q = Object.fromEntries(pts.map(p => [p, [P[p][0] * u[0] + P[p][1] * u[1], -P[p][0] * u[1] + P[p][1] * u[0]]]));
  const high = top ? Q[top][1] - Q[base[0]][1] : pts.reduce((s, p) => s + Q[p][1] - Q[base[0]][1], 0);
  if (high < 0) for (const p of pts) Q[p] = [Q[p][0], -Q[p][1]];
  const xs = pts.map(p => Q[p][0]), ys = pts.map(p => Q[p][1]);
  const size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 1e-9);
  const k = 6 / size, x0 = Math.min(...xs), y0 = Math.min(...ys);
  return Object.fromEntries(pts.map(p => [p, [(Q[p][0] - x0) * k, (Q[p][1] - y0) * k]]));
}

/* ---------- the steps ---------- */
/* The working: values known from the question, and relations from the theorems. A relation with one
   unknown gives that unknown; this is repeated until what is asked has a value. Each value is also
   measured on the figure, and one that does not agree is never written. */
function calculator(P) {
  const measureLen = s => dist(P[s[0]], P[s[1]]), measureAng = t => E.angleOf(P, t);
  const lk = s => "L" + key(s);
  /* one angle can have several names when points lie on its arms */
  const heading = (v, p) => { let a = Math.atan2(P[p][1] - P[v][1], P[p][0] - P[v][0]) * 180 / Math.PI; return Math.round(a * 1000) / 1000; };
  const ak = t => "A" + t[1] + [heading(t[1], t[0]), heading(t[1], t[2])].sort((x, y) => x - y).join(",");
  const values = new Map(), relations = [], sums = [], links = [], totals = [], same_ = new Map();
  const root = k => { while (same_.has(k)) k = same_.get(k); return k; };
  const seed = (k, v) => { if (!values.has(k)) values.set(k, { v, line: null, deps: [], order: 0 }); };
  const get = k => values.get(k).v;
  let order = 0;
  /* keys: what takes part; solve(i) gives { v, line } for the i-th from the others; late: tried last */
  const relation = (keys, solve, late) => relations.push({ keys, solve, late });
  const L = s => `${exact(get(lk(s)))}`, A = t => `${num(get(ak(t)))}°`;
  const api = {
    lk, ak, seed, values,
    len: (s, v) => seed(lk(s), v),
    angle: (t, v) => seed(ak(t), v),
    /* whole = part + part */
    sum(w, a, b) {
      sums.push([w, a, b]);
      relation([lk(w), lk(a), lk(b)], i => i === 0 ? { v: get(lk(a)) + get(lk(b)), line: `${w} = ${a} + ${b} = ${L(a)} + ${L(b)}` }
        : { v: get(lk(w)) - get(lk(i === 1 ? b : a)), line: `${i === 1 ? a : b} = ${w} − ${i === 1 ? b : a} = ${L(w)} − ${L(i === 1 ? b : a)}` });
    },
    /* a = c × b */
    ratio(a, b, c, late) {
      if (lk(a) === lk(b)) return;
      const one = near(c, 1), times = /^[\d.]+$/.test(exact(c)) ? exact(c) : `(${exact(c)})`;
      if (!late) links.push([a, b, c]);
      relation([lk(a), lk(b)], i => i === 0 ? { v: c * get(lk(b)), line: one ? `${a} = ${b} = ${L(b)}` : `${a} = ${times} × ${b} = ${times} × ${L(b)}` }
        : { v: get(lk(a)) / c, line: one ? `${b} = ${a} = ${L(a)}` : `${b} = ${a} ÷ ${times} = ${L(a)} ÷ ${times}` }, late);
    },
    /* two equal parts making a whole: each is half of it */
    halves(w, a, b) {
      relation([lk(w), lk(a)], i => i === 1 ? { v: get(lk(w)) / 2, line: `${a} = ${b} = ½ × ${w} = ½ × ${L(w)}` } : { v: 2 * get(lk(a)), line: `${w} = 2 × ${a} = 2 × ${L(a)}` });
    },
    /* h² = a² + b² */
    pyth(h, a, b) {
      relation([lk(h), lk(a), lk(b)], i => {
        if (i === 0) { const sq = get(lk(a)) ** 2 + get(lk(b)) ** 2; return { v: Math.sqrt(sq), line: `${h}² = ${a}² + ${b}² = ${L(a)}² + ${L(b)}² = ${exact(sq)}` }; }
        const x = i === 1 ? a : b, y = i === 1 ? b : a, sq = get(lk(h)) ** 2 - get(lk(y)) ** 2;
        return sq > 0 ? { v: Math.sqrt(sq), line: `${x}² = ${h}² − ${y}² = ${L(h)}² − ${L(y)}² = ${exact(sq)}` } : null;
      });
    },
    /* a/b = c/d */
    prop(a, b, c, d) {
      const s = [a, b, c, d], keys = s.map(lk);
      if (new Set(keys).size < 4) return;
      const mate = [1, 0, 3, 2], cross = [[2, 3], [3, 2], [0, 1], [1, 0]];
      relation(keys, i => {
        const m = mate[i], [x, y] = cross[i];
        return { v: get(keys[m]) * get(keys[x]) / get(keys[y]), line: `${s[i]} / ${s[m]} = ${s[x]} / ${s[y]},  ${s[i]} / ${L(s[m])} = ${L(s[x])} / ${L(s[y])}` };
      });
    },
    /* two angles equal, or adding to 180° */
    angles(a, b) {
      if (ak(a) === ak(b)) return;
      const equal = near(measureAng(a), measureAng(b), 1e-4), flat = !equal && near(measureAng(a) + measureAng(b), 180, 1e-6);
      if (!equal && !flat) return;
      if (equal && root(ak(a)) !== root(ak(b))) same_.set(root(ak(a)), root(ak(b)));
      relation([ak(a), ak(b)], i => {
        const x = i ? b : a, y = i ? a : b;
        return equal ? { v: get(ak(y)), line: `${angle(x)} = ${angle(y)} = ${A(y)}` } : { v: 180 - get(ak(y)), line: `${angle(x)} = 180° − ${angle(y)} = 180° − ${A(y)}` };
      });
    },
    /* the angle on the circle is half the angle at the centre (or half the rest of the turn) */
    half(atCentre, onCircle) {
      const big = measureAng(atCentre), small = measureAng(onCircle), reflex = !near(big, 2 * small, 1e-6);
      if (reflex && !near(360 - big, 2 * small, 1e-6)) return;
      relation([ak(atCentre), ak(onCircle)], i => i ? { v: (reflex ? 360 - get(ak(atCentre)) : get(ak(atCentre))) / 2, line: reflex ? `${angle(onCircle)} = ½ × (360° − ${A(atCentre)})` : `${angle(onCircle)} = ½ × ${angle(atCentre)} = ½ × ${A(atCentre)}` }
        : { v: reflex ? 360 - 2 * get(ak(onCircle)) : 2 * get(ak(onCircle)), line: reflex ? `${angle(atCentre)} = 360° − 2 × ${A(onCircle)}` : `${angle(atCentre)} = 2 × ${angle(onCircle)} = 2 × ${A(onCircle)}` });
    },
    /* angles that together make `total` */
    total(list, total, why) {
      const keys = list.map(ak);
      if (new Set(keys).size < keys.length) return;
      totals.push([list, total, why]);
      relation(keys, i => {
        const rest = list.filter((_, j) => j !== i);
        return { v: total - rest.reduce((s, t) => s + get(ak(t)), 0), line: `${angle(list[i])} = ${total}° − ${rest.map(A).join(" − ")}${why ? `  (${why})` : ""}` };
      }, total === 180 && list.length === 3);
    },
    /* the chain of lines that gives the value of k, or null */
    solve(k) {
      const accept = (target, v, line, deps) => {
        const real = api.measured.get(target);
        if (!Number.isFinite(v) || real === undefined || !near(v, real, 1e-4)) return false;
        values.set(target, { v, line, deps, order: ++order });
        return true;
      };
      /* a relation with exactly one unknown */
      const single = late => {
        for (const r of relations) {
          if (!!r.late !== late) continue;
          const unknown = r.keys.map((q, i) => values.has(q) ? -1 : i).filter(i => i >= 0);
          if (unknown.length !== 1) continue;
          const got = r.solve(unknown[0]), target = r.keys[unknown[0]];
          if (got && accept(target, got.v, got.line, r.keys.filter(q => q !== target))) return true;
        }
        return false;
      };
      /* a whole whose two parts are in a known proportion, such as the two equal halves */
      const halved = () => {
        for (const [w, a, b] of sums) {
          if (!values.has(lk(w)) || values.has(lk(a)) || values.has(lk(b))) continue;
          const link = links.find(([x, y]) => (lk(x) === lk(a) && lk(y) === lk(b)) || (lk(x) === lk(b) && lk(y) === lk(a)));
          if (!link) continue;
          const c = lk(link[0]) === lk(a) ? link[2] : 1 / link[2];
          const line = near(c, 1) ? `${a} = ${b} = ½ × ${w} = ½ × ${L(w)}` : `${a} = ${w} × ${exact(c / (c + 1))} = ${L(w)} × ${exact(c / (c + 1))}`;
          if (accept(lk(a), get(lk(w)) * c / (c + 1), line, [lk(w)])) return true;
        }
        return false;
      };
      /* equal angles that together with the known ones make a known total */
      const shared = () => {
        for (const [list, total, why] of totals) {
          const open = list.filter(t => !values.has(ak(t))), done = list.filter(t => values.has(ak(t)));
          if (open.length < 2 || new Set(open.map(t => root(ak(t)))).size !== 1) continue;
          const v = (total - done.reduce((sum, t) => sum + get(ak(t)), 0)) / open.length;
          const rest = done.length ? `(${total}°${done.map(t => " − " + A(t)).join("")})` : `${total}°`;
          const line = `${open.map(angle).join(" = ")} = ${rest} ÷ ${open.length}${why ? `  (${why})` : ""}`;
          if (!accept(ak(open[0]), v, line, done.map(ak))) continue;
          for (const t of open.slice(1)) values.set(ak(t), { v, line: null, deps: [ak(open[0])], order });
          return true;
        }
        return false;
      };
      for (let round = 0; round < 60 && !values.has(k); round++) if (!(single(false) || halved() || shared() || single(true))) break;
      if (!values.has(k)) return null;
      const need = new Set();
      const walk = q => { if (need.has(q)) return; need.add(q); values.get(q).deps.forEach(walk); };
      walk(k);
      return [...need].map(q => [q, values.get(q)]).filter(([, x]) => x.line).sort((a, b) => a[1].order - b[1].order)
        .map(([q, x]) => `${x.line}${q[0] === "L" ? `,  so ${x.line.split(" = ")[0].split(" / ")[0].replace("²", "")} = ${approx(x.v)} cm` : ` = ${approx(x.v)}°`}`);
    },
    /* rewrites a sum of lengths, one equal length or one line at a time, until every length in it is known */
    express(terms) {
      const name = new Map();
      const nm = s => { const k = key(s); if (!name.has(k)) name.set(k, s); return k; };
      const clean = m => new Map([...m].filter(([, c]) => Math.abs(c) > 1e-9));
      const code = m => [...m].map(([k, c]) => k + ":" + c.toFixed(6)).sort().join(" ");
      const text = m => [...m].sort((x, y) => (x[1] < 0) - (y[1] < 0)).map(([k, c], i) => (i ? (c < 0 ? " − " : " + ") : c < 0 ? "−" : "") + (near(Math.abs(c), 1) ? "" : exact(Math.abs(c)) + " ") + name.get(k)).join("");
      const start = new Map();
      for (const [c, s] of terms) start.set(nm(s), (start.get(nm(s)) || 0) + c);
      /* what can be known of each length, without changing what solve() has said */
      const can = new Map();
      const knows = k => { if (!can.has(k)) can.set(k, !!api.solve("L" + k)); return can.get(k); };
      const moves = [];
      for (const [a, b, c] of links) moves.push({ take: [[nm(a), 1]], put: [[nm(b), c]] }, { take: [[nm(b), 1]], put: [[nm(a), 1 / c]] });
      for (const [w, a, b] of sums) moves.push({ take: [[nm(w), 1]], put: [[nm(a), 1], [nm(b), 1]] }, { take: [[nm(a), 1], [nm(b), 1]], put: [[nm(w), 1]] }, { take: [[nm(w), 1], [nm(a), -1]], put: [[nm(b), 1]] }, { take: [[nm(w), 1], [nm(b), -1]], put: [[nm(a), 1]] });
      let queue = [{ m: clean(start), path: [] }];
      const seen = new Set([code(queue[0].m)]);
      for (let depth = 0; depth < 8 && queue.length && seen.size < 6000; depth++) {
        const next = [];
        for (const { m, path } of queue) for (const move of moves) {
          /* how many times the left side of the rule is present */
          let n = 0;
          const [k0, c0] = move.take[0], have = m.get(k0);
          if (!have || Math.sign(have) !== Math.sign(c0) && move.take.length > 1) continue;
          n = have / c0;
          if (move.take.length > 1) {
            const [k1, c1] = move.take[1], other = m.get(k1);
            if (!other || Math.sign(other / c1) !== Math.sign(n)) continue;
            n = Math.sign(n) * Math.min(Math.abs(n), Math.abs(other / c1));
          }
          const out = new Map(m);
          for (const [k, c] of move.take) out.set(k, (out.get(k) || 0) - n * c);
          for (const [k, c] of move.put) out.set(k, (out.get(k) || 0) + n * c);
          const got = clean(out), id = code(got);
          if (seen.has(id) || got.size > terms.length + 2 || !got.size) continue;
          seen.add(id);
          const way = [...path, got];
          if ([...got.keys()].every(knows)) return { terms: [...got].map(([k, c]) => [c, name.get(k)]), lines: way.map((x, i) => `${i ? "  " : text(clean(start)) + " "}= ${text(x)}`) };
          next.push({ m: got, path: way });
        }
        queue = next;
      }
      return null;
    },
    measured: new Map(),
    expect(s) { api.measured.set(lk(s), measureLen(s)); },
    expectAngle(t) { api.measured.set(ak(t), measureAng(t)); }
  };
  return api;
}

function writer(f, P, calc) {
  const len = s => dist(P[s[0]], P[s[1]]), deg = t => E.angleOf(P, t);
  const cm = v => `${approx(v)} cm`;
  /* two angles from the figure: equal, or adding to 180° */
  const pair = (a, b) => near(deg(a), deg(b), 1e-4) ? `${angle(a)} = ${angle(b)}` : near(deg(a) + deg(b), 180, 1e-6) ? `${angle(a)} + ${angle(b)} = 180°` : null;
  /* a right angle between two named segments that share an end or cross at a named point */
  const lines = E.linesOf(f);
  const rightBetween = (a, b) => {
    for (const v of Object.keys(P)) {
      const on = s => s.includes(v) || lines.some(l => l.has(v) && l.has(s[0]) && l.has(s[1]));
      if (on(a) && on(b)) for (const x of a) for (const y of b) if (x !== v && y !== v) calc.angle(x + v + y, 90);
    }
  };

  const symOf = s => f.sym.find(x => key(x[0]) === key(s)), symText = ([, c, x, p]) => `${c === 1 ? "" : num(c)}${x}${p ? (p > 0 ? " + " : " − ") + num(Math.abs(p)) : ""}`;
  const lengthOf = s => { const x = f.len.find(w => key(w[0] + w[1]) === key(s)); return x ? x[2] : null; };

  /* one step of the reasoning: { title, m, r, w, segs, angles } */
  return function (why) {
    const [kind, a, b, c, d] = why;
    const step = (title, m, r, o = {}) => Object.assign({ title, m: [].concat(m).filter(Boolean), r, segs: [], angles: [] }, o);
    const equal = (title, x, y, r, w) => { calc.ratio(x, y, 1); return step(title, `${x} = ${y}`, r, { segs: [x, y], w }); };
    switch (kind) {
      case "sum": calc.sum(a, b, c); return null;
      case "givenLen": calc.len(a, b); return null;
      case "givenEq": calc.ratio(a, b, 1); return null;
      case "givenRatio": calc.ratio(a, c, b); return null;
      case "givenSym": return null;
      case "midpoint": calc.ratio(b[0] + a, a + b[1], 1); calc.halves(b, b[0] + a, a + b[1]); return step(T`Midpoint`, `${b[0] + a} = ${a + b[1]}`, T`${a} is the midpoint of ${b}`, { segs: [b] });
      case "radii": return equal(T`Radii of one circle`, a, b, T`radii of the same circle`, T`All radii of a circle are equal.`);
      case "radius": calc.len(a, b); return null;
      case "sameArc": {
        const line = pair(a, b);
        if (!line) return null;
        calc.angles(a, b);
        return step(line.includes("+") ? T`Cyclic quadrilateral theorem` : T`Angles in the same arc`, line, line.includes("+") ? T`opposite angles of a cyclic quadrilateral` : T`angles inscribed in the same arc`, { angles: [a, b] });
      }
      case "centre": {
        const big = deg(a), small = deg(b);
        const line = near(big, 2 * small, 1e-6) ? `${angle(b)} = ½ ${angle(a)}` : near(360 - big, 2 * small, 1e-6) ? `${angle(b)} = ½ (360° − ${angle(a)})` : null;
        calc.half(a, b);
        return line && step(T`Inscribed angle theorem`, line, T`inscribed angle theorem`, { angles: [a, b], w: T`An angle on the circle is half the angle of the arc it cuts off.` });
      }
      case "givenAngle": calc.angle(a, b); return null;
      case "givenAngleSum": calc.total([a, b], c); return null;
      case "givenPara": return null;
      case "givenPerp": rightBetween(a, b); return null;
      case "tangentRadius": rightBetween(a, b); return step(T`Tangent theorem`, `${b} ⊥ ${a}`, T`tangent theorem`, { segs: [a, b], w: T`A tangent is perpendicular to the radius at the point of contact.` });
      case "tangentChord": {
        const line = pair(a, b);
        if (line) calc.angles(a, b);
        return line && step(T`Tangent and chord`, line, T`angle between a tangent and a chord`, { angles: [a, b] });
      }
      case "tangentsEqual": return equal(T`Tangent segment theorem`, a, b, T`tangent segment theorem`, T`The two tangents from one point are equal.`);
      case "givenSimilar": case "aaTest": case "sssTest": case "sasTest": {
        const p = [a.slice(0, 2), a.slice(1), a[2] + a[0]], q = [b.slice(0, 2), b.slice(1), b[2] + b[0]];
        const at = t => [t[2] + t[0] + t[1], t[0] + t[1] + t[2], t[1] + t[2] + t[0]];
        at(a).forEach((x, i) => calc.angles(x, at(b)[i]));
        if (p.every((s, i) => near(len(s), len(q[i]), 1e-6))) {
          const sides = p.map((s, i) => [s, q[i]]).filter(([s, t]) => key(s) !== key(t));
          sides.forEach(([s, t]) => calc.ratio(s, t, 1));
          return step(T`Congruent triangles`, [`${tri(a)} ≅ ${tri(b)}`, sides.map(([s, t]) => `${s} = ${t}`).join(",  ")], T`test of congruence`, { segs: [...p, ...q], w: T`Their angles are equal and a matching side is equal, so the triangles are congruent.` });
        }
        for (const [i, j] of [[0, 1], [1, 2], [0, 2]]) calc.prop(p[i], q[i], p[j], q[j]);
        const test = { givenSimilar: T`given`, aaTest: T`AA test of similarity`, sssTest: T`SSS test of similarity`, sasTest: T`SAS test of similarity` }[kind];
        return step(T`Similar triangles`, [`${tri(a)} ∼ ${tri(b)}`, `${p[0]} / ${q[0]} = ${p[1]} / ${q[1]} = ${p[2]} / ${q[2]}`], test, { segs: [...p, ...q], w: T`In similar triangles the matching angles are equal and the matching sides are in proportion.` });
      }
      case "areaSides": {
        const x = a.slice(0, 2), y = b.slice(0, 2), r = len(x) / len(y);
        calc.ratio(x, y, r);
        return step(T`Areas of similar triangles`, [`A(${tri(a)}) / A(${tri(b)}) = ${x}² / ${y}²`, near(r, 1) ? `${x} = ${y}` : `${x} / ${y} = ${exact(r)}`], T`theorem of areas of similar triangles`, { segs: [x, y] });
      }
      case "soLen": return null; // the working below shows how each value comes
      case "soRatio": calc.ratio(a, c, b, true); return null;
      case "isoscelesAngles": {
        const line = pair(a, b);
        if (line) calc.angles(a, b);
        return line && step(T`Isosceles triangle theorem`, [`${c} = ${d}`, `∴ ${line}`], T`isosceles triangle theorem`, { segs: [c, d], angles: [a, b], w: T`Angles opposite equal sides are equal.` });
      }
      case "isoscelesSides": {
        const line = pair(c, d);
        calc.ratio(a, b, 1);
        return line && step(T`Isosceles triangle theorem`, [line, `∴ ${a} = ${b}`], T`converse of the isosceles triangle theorem`, { segs: [a, b], angles: [c, d], w: T`Sides opposite equal angles are equal.` });
      }
      case "pythagoras": {
        calc.pyth(a, b, c); calc.angle(d, 90);
        /* sides written with a letter are put in at once */
        const algebra = [a, b, c].some(x => symOf(x)), word = x => symOf(x) ? `(${symText(symOf(x))})` : lengthOf(x) !== null ? exact(lengthOf(x)) : x;
        return step(T`Pythagoras theorem`, [`${angle(d)} = 90°`, `${a}² = ${b}² + ${c}²`, algebra ? `${word(a)}² = ${word(b)}² + ${word(c)}²` : ""], T`Pythagoras theorem`, { segs: [a, b, c], w: T`In a right angled triangle the square of the hypotenuse equals the sum of the squares of the other two sides.` });
      }
      case "pythagorasConverse": calc.angle(a, 90); return step(T`Converse of Pythagoras theorem`, [`${b}² = ${c}² + ${d}²`, `∴ ${angle(a)} = 90°`], T`converse of Pythagoras theorem`, { segs: [b, c, d], angles: [a] });
      case "thirtySixty":
        calc.ratio(a, b, 2);
        return step(T`30° – 60° – 90° triangle`, `${a} = 2 × ${b}`, T`30°-60°-90° triangle theorem`, { segs: [a, b], w: T`The side opposite 30° is half the hypotenuse.` });
      case "perpBisector": rightBetween(a + b, c); return step(T`Perpendicular bisector`, [`${a + c[0]} = ${a + c[1]},  ${b + c[0]} = ${b + c[1]}`, `∴ ${a + b} ⊥ ${c}`], T`perpendicular bisector theorem`, { segs: [a + b, c] });
      case "threeParallels": calc.prop(a, b, c, d); return step(T`Three parallel lines`, `${a} / ${b} = ${c} / ${d}`, T`property of three parallel lines and their transversals`, { segs: [a, b, c, d] });
      case "parallelogram": return equal(T`Parallelogram`, a, b, T`opposite sides of parallelogram ${c}`);
      case "solvedLen": calc.len(a, b); return step(T`Solve the equations`, [symOf(a) ? `∴ ${symOf(a)[2]} = ${exact((b - symOf(a)[3]) / symOf(a)[1])}` : "", `∴ ${a} = ${cm(b)}`], T`from the lines above`, { segs: [a], w: T`The lines above give equations for the unknown lengths. Solving them together gives this value.` });
      case "solvedSym": return step(T`Solve the equations`, `∴ ${a} = ${approx(b)}`, T`from the lines above`, { w: T`The lines above give equations for the unknown lengths. Solving them together gives this value.` });
      case "drawPerp": rightBetween(a, b); return step(T`Draw a helper line`, T`Draw seg ${a} ⊥ ${b}.`, null, { segs: [a, b], helper: true, w: T`This line is not in the question. It is added to make right angled triangles.` });
      case "extendMeet": return step(T`Draw a helper line`, T`Extend ${a} and ${b} to meet at ${c}.`, null, { segs: [a, b], helper: true, w: T`This line is not in the question. It is added for the proof.` });
      case "takeMid": calc.ratio(b[0] + a, a + b[1], 1); calc.halves(b, b[0] + a, a + b[1]); return step(T`Draw a helper line`, T`Take ${a}, the midpoint of ${b}.`, null, { segs: [b], helper: true, w: T`This point is not in the question. It is added for the proof.` });
      default: return null;
    }
  };
}

/* the facts the working can start from, and the relations every figure has */
function prepare(f, P, calc) {
  const pts = Object.keys(P), lines = E.linesOf(f);
  for (const a of pts) for (const b of pts) if (a < b) calc.expect(a + b);
  const flat = (a, b, c) => lines.some(l => l.has(a) && l.has(b) && l.has(c));
  for (const v of pts) for (const a of pts) for (const b of pts) if (a < b && a !== v && b !== v && !flat(a, v, b)) calc.expectAngle(a + v + b);
  for (const [a, b, v] of f.len) calc.len(a + b, v);
  for (const [o, p, r] of f.circle) if (r != null) for (const q of p) calc.len(o + q, r);
  for (const [t, v] of f.ang) calc.angle(t, v);
  for (const [a, b] of f.eq) calc.ratio(a, b, 1);
  for (const [a, b, v] of f.ratio) calc.ratio(a, b, v);
  for (const [m, a, b] of f.mid) { calc.ratio(a + m, m + b, 1); calc.halves(a + b, a + m, m + b); }
}
function figureRelations(f, P, calc) {
  const pts = Object.keys(P), lines = E.linesOf(f);
  const flat = (a, b, c) => lines.some(l => l.has(a) && l.has(b) && l.has(c));
  /* the angles of a triangle, and two angles on a straight line */
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) for (let k = j + 1; k < pts.length; k++) {
    const [a, b, c] = [pts[i], pts[j], pts[k]];
    if (!flat(a, b, c)) calc.total([c + a + b, a + b + c, b + c + a], 180, T`angles of a triangle`);
  }
  /* the four angles of a quadrilateral whose sides are drawn */
  const sides = new Set();
  for (const l of lines) for (const a of l) for (const b of l) if (a < b) sides.add(a + b);
  for (const [o, p] of f.circle) for (const q of p) sides.add(key(o + q));
  for (const t of f.tri) for (const x of [t.slice(0, 2), t.slice(1), t[2] + t[0]]) sides.add(key(x));
  for (const [a, b] of f.len) sides.add(key(a + b));
  const turn = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]));
  if (pts.length <= 12) for (const a of pts) for (const b of pts) for (const c of pts) for (const d of pts) {
    if (!(a < b && a < c && a < d && b < d) || b === c || c === d) continue;
    const q = [a, b, c, d];
    if (!q.every((x, i) => sides.has(key(x + q[(i + 1) % 4])))) continue;
    const t = q.map((x, i) => turn(P[x], P[q[(i + 1) % 4]], P[q[(i + 2) % 4]]));
    if (t[0] && t.every(x => x === t[0])) calc.total(q.map((x, i) => q[(i + 3) % 4] + x + q[(i + 1) % 4]), 360, T`angles of a quadrilateral`);
  }
  for (const l of lines) for (const m of l) for (const a of l) for (const b of l) {
    if (a >= b || a === m || b === m || dot2(P[a], P[m], P[b]) >= 0) continue;
    for (const x of pts) if (!l.has(x)) calc.total([a + m + x, x + m + b], 180, T`linear pair`);
  }
}
const dot2 = (a, m, b) => (a[0] - m[0]) * (b[0] - m[0]) + (a[1] - m[1]) * (b[1] - m[1]);

/* the lines of the figure once a helper point has been added */
function extendLines(f, helper) {
  const [kind, ...n] = helper.kind, X = helper.name, lines = [...f.lines];
  const out = { lines };
  if (kind === "foot") { lines.push([n[1], X, n[2]]); out.perp = [...f.perp, [n[0] + X, n[1] + n[2]]]; }
  else if (kind === "meet") lines.push([n[0], n[1], X], [n[2], n[3], X]);
  else out.mid = [...f.mid, [X, n[0], n[1]]];
  out.pts = [...f.pts, X];
  return out;
}
/* the second triangle with its letters put in the order that matches the first, if they are similar */
function matching(P, a, b) {
  const orders = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  for (const o of orders) {
    const t = o.map(i => b[i]).join("");
    const k = [0, 1, 2].map(i => dist(P[a[i]], P[a[(i + 1) % 3]]) / dist(P[t[i]], P[t[(i + 1) % 3]]));
    if (near(k[0], k[1], 1e-5) && near(k[1], k[2], 1e-5)) return t;
  }
  return null;
}

/* result: what AIEngine.solve gave back; reading: what AIFacts.check gave back */
function build(reading, result) {
  const f = reading.f, question = reading.question, u = unitOf(question);
  const P = result.P, helper = result.helper;
  /* the helper point, if one was needed, joins the figure */
  const all = Object.assign({}, P);
  if (helper) all[helper.name] = helper.at;
  const Q = upright(f, all);
  const L = new K.Lesson();
  const H = helper ? helper.name : null;

  /* ----- the figure as the question gives it ----- */
  const onLine = [];
  f.circle.forEach(([o, pts], i) => L.circle("c" + i, Q[o], dist(Q[o], Q[pts[0]]), { c: "circle" }));
  const lines = E.linesOf(f);
  lines.forEach(set => {
    const pts = [...set];
    let ends = [pts[0], pts[1]];
    for (const a of pts) for (const b of pts) if (dist(Q[a], Q[b]) > dist(Q[ends[0]], Q[ends[1]])) ends = [a, b];
    const d = unit(sub(Q[ends[1]], Q[ends[0]]));
    let from = Q[ends[0]], to = Q[ends[1]];
    /* a tangent is drawn a little past its point of contact */
    for (const [t] of f.tangent) if (set.has(t)) { if (t === ends[0]) from = sub(from, mul(d, 0.8)); if (t === ends[1]) to = add(to, mul(d, 0.8)); }
    onLine.push({ set, id: L.seg("L" + onLine.length, from, to) });
  });
  const drawn = new Map();
  const segment = (s, o) => {
    const line = onLine.find(l => l.set.has(s[0]) && l.set.has(s[1]));
    if (line) return line.id;
    if (!drawn.has(key(s))) drawn.set(key(s), L.seg("s" + key(s), Q[s[0]], Q[s[1]], o));
    return drawn.get(key(s));
  };
  const wanted = [...f.len.map(x => x[0] + x[1]), ...f.eq.flat(), ...f.ratio.flatMap(x => [x[0], x[1]]), ...f.sym.map(x => x[0]), ...f.perp.flat(), ...f.para.flat()];
  for (const t of f.tri) wanted.push(t.slice(0, 2), t.slice(1), t[2] + t[0]);
  for (const goal of f.goals) {
    if (goal[0] === "expr" || goal[0] === "eqlen" || goal[0] === "eqsq") wanted.push(...goal[1].map(x => x[1]));
    else if (goal[0] === "lenratio") wanted.push(goal[1], goal[2]);
    else for (const t of goal.slice(1)) if (typeof t === "string") wanted.push(t.slice(0, 2), t.slice(1));
  }
  for (const [t] of f.ang) wanted.push(t.slice(0, 2), t.slice(1));
  wanted.forEach(s => segment(s));

  const rights = new Set();
  const rightAt = (v, a, b, o) => {
    const id = "r" + v + key(a + b);
    if (rights.has(id) || v === a || v === b) return null;
    rights.add(id);
    return L.right(id, Q[v], Q[a], Q[b], o);
  };
  /* where two perpendicular lines meet */
  const corner = (a, b) => {
    for (const v of Object.keys(P)) {
      const on = s => s.includes(v) || lines.some(l => l.has(v) && l.has(s[0]) && l.has(s[1]));
      if (on(a) && on(b)) { const x = a[0] !== v ? a[0] : a[1], y = b[0] !== v ? b[0] : b[1]; rightAt(v, x, y); return; }
    }
  };
  f.perp.forEach(([a, b]) => corner(a, b));
  f.ang.forEach(([t, v], i) => { if (Math.abs(v - 90) < 1e-9) rightAt(t[1], t[0], t[2]); else L.ang("g" + i, Q[t[1]], Q[t[0]], Q[t[2]], num(v) + "°", { c: "gold" }); });
  const lengthIds = f.len.map(([a, b, v], i) => L.len("l" + i, Q[a], Q[b], `${exact(v)} cm`, { c: "gold" }));
  for (const [o, pts, r] of f.circle) if (r != null && !f.len.some(x => key(x[0] + x[1]) === key(o + pts[0]))) { segment(o + pts[0], { dash: true, c: "faint" }); L.len("rad" + o, Q[o], Q[pts[0]], `${exact(r)} cm`, { c: "gold" }); }
  for (const p of Object.keys(P)) L.pt(p, Q[p]);

  /* ----- the helper line, shown when its step comes ----- */
  const extra = [];
  if (helper) {
    const [kind, ...n] = helper.kind;
    const dash = { c: "helper", dash: true, hidden: true };
    if (kind === "foot") { const [p, a, b] = n; extra.push(L.seg("h1", Q[p], Q[H], dash)); extra.push(L.seg("h2", dist(Q[H], Q[a]) > dist(Q[H], Q[b]) ? Q[a] : Q[b], Q[H], dash)); extra.push(rightAt(H, p, dist(Q[H], Q[a]) > 1e-6 ? a : b, { hidden: true })); }
    else if (kind === "meet") { const [a, b, c, d] = n; extra.push(L.seg("h1", dist(Q[H], Q[a]) > dist(Q[H], Q[b]) ? Q[a] : Q[b], Q[H], dash)); extra.push(L.seg("h2", dist(Q[H], Q[c]) > dist(Q[H], Q[d]) ? Q[c] : Q[d], Q[H], dash)); }
    extra.push(L.pt(H, Q[H], { hidden: true }));
  }

  /* ----- the lesson ----- */
  const said = understood(f);
  L.question = [question];
  const goals = f.goals, values = result.values, proving = goals.every(E.isProof);
  L.beat({
    kind: "given", title: T`Read the question`,
    m: [...said.given, ...(said.find.length ? [T`Find: ${said.find.join(", ")}`] : []), ...(said.prove.length ? [T`To prove: ${said.prove.join(", ")}`] : [])],
    w: T`These are the facts read from the question. Check them against your book.`, hot: lengthIds
  });

  const chips = new Set();
  let shown = 0;
  const real = Object.assign({}, P);
  if (helper) real[H] = helper.at;
  const calc = calculator(real);
  const full = helper ? Object.assign({}, f, extendLines(f, helper)) : f;
  prepare(full, real, calc);
  const beatFor = step => {
    const hot = [], on = step.helper ? extra.filter(Boolean) : [];
    for (const seg of step.segs) if (seg && seg.length === 2 && [...seg].every(p => Q[p])) {
      if (H && seg.includes(H)) continue;
      const id = segment(seg, { c: "helper", dash: true, hidden: true });
      hot.push(id);
      on.push(id);
    }
    shown++;
    L.beat({ kind: step.helper ? "helper" : step.theorem ? "theorem" : "step", title: step.title, m: step.m, r: step.r || undefined, w: step.w || "", on, hot });
  };
  if (result.steps) {
    const write = writer(full, real, calc), told = new Set();
    for (const why of result.steps) {
      const step = write(why);
      if (!step || !step.m.length || told.has(step.m.join("|"))) continue;
      told.add(step.m.join("|"));
      step.theorem = !!step.r && !/lines above/.test(step.r);
      if (step.theorem) chips.add(step.title);
      beatFor(step);
    }
  }
  /* then the sums, one relation at a time, up to each thing that is asked */
  figureRelations(full, real, calc);
  const done = new Set();
  for (const goal of goals) {
    let lines = null, title = T`Working`;
    if (goal[0] === "expr" && result.steps) {
      let terms = goal[1];
      let chains = terms.map(([, s]) => calc.solve(calc.lk(s)));
      lines = [];
      if (!chains.every(Boolean)) {
        const other = calc.express(terms);
        if (other) { lines.push(...other.lines); terms = other.terms; chains = terms.map(([, s]) => calc.solve(calc.lk(s))); }
      }
      if (chains.every(Boolean)) {
        lines.push(...chains.flat());
        if (terms.length > 1 || lines.length === 0 || terms !== goal[1]) {
          const value = terms.reduce((t, [c, s]) => t + c * calc.values.get(calc.lk(s)).v, 0);
          const sum = terms.map(([c, s], i) => (i ? (c < 0 ? " − " : " + ") : c < 0 ? "−" : "") + (near(Math.abs(c), 1) ? "" : exact(Math.abs(c)) + " × ") + exact(calc.values.get(calc.lk(s)).v)).join("");
          lines.push(`${goalText(goal)} = ${sum} = ${approx(value)} cm`);
        }
      } else lines = [];
    } else if (goal[0] === "ang" && result.steps) {
      calc.expectAngle(goal[1]);
      lines = calc.solve(calc.ak(goal[1]));
    } else if (goal[0] === "arearatio") {
      const pair = matching(real, goal[1], goal[2]);
      if (pair) {
        const [x, y] = [goal[1].slice(0, 2), pair.slice(0, 2)], r = E.segLen(real, x) / E.segLen(real, y);
        title = T`Areas of similar triangles`;
        const angles = [[goal[1][2] + goal[1][0] + goal[1][1], pair[2] + pair[0] + pair[1]], [goal[1][0] + goal[1][1] + goal[1][2], pair[0] + pair[1] + pair[2]]];
        lines = [...angles.map(([p, q]) => `${angle(p)} = ${angle(q)}`), `${tri(goal[1])} ∼ ${tri(pair)}  (${T`AA test of similarity`})`,
          `A(${tri(goal[1])}) / A(${tri(goal[2])}) = ${x}² / ${y}² = (${exact(r)})² = ${exact(r * r)}`];
        chips.add(title);
      }
    }
    lines = [...new Set(lines || [])].filter(line => !done.has(line));
    lines.forEach(line => done.add(line));
    /* long sums are shown a few lines at a time */
    for (let i = 0; i < lines.length; i += 3) beatFor({ title, m: lines.slice(i, i + 3), segs: [], w: i ? "" : T`Put the known values into the relations above, one step at a time.` });
  }

  /* ----- the answer ----- */
  const answers = goals.map((goal, i) => {
    if (E.isProof(goal)) return goalText(goal);
    const v = values[i], name = goalText(goal);
    if (goal[0] === "ang") return `${name} = ${approx(v)}°`;
    if (goal[0] === "area") return `${name} = ${approx(v)} cm²`;
    if (goal[0] === "lenratio" || goal[0] === "arearatio") return `${name} = ${K.m.ratio(Math.round(v * 1e6) / 1e6, 1).join(" : ")}`;
    return `${name} = ${approx(v)} cm`;
  });
  const lengthGoal = goals.findIndex(g2 => g2[0] === "expr" && g2[1].length === 1);
  if (lengthGoal >= 0) { const s = goals[lengthGoal][1][0][1]; segment(s); L.len("found", Q[s[0]], Q[s[1]], `${exact(values[lengthGoal])} cm`, { c: "mint", side: -1, hidden: true }); }
  const found = lengthGoal >= 0 ? ["found"] : [];
  goals.forEach((goal, i) => { if (goal[0] === "ang") { const t = goal[1]; found.push(L.ang("fa" + i, Q[t[1]], Q[t[0]], Q[t[2]], num(values[i]) + "°", { c: "mint", hidden: true, radius: 0.42 })); } });
  L.answers = proving ? (shown ? answers.map(a => T`Hence proved: ${a}`) : answers.map(a => T`True on every figure drawn: ${a}`)) : answers;
  if (proving && !shown) L.answerHead = T`Checked, not proved`;
  L.beat({
    kind: "answer", head: T`Answer`, title: proving && shown ? T`Hence proved` : T`Answer`, m: L.answers.slice(), key: true, on: found, hot: found,
    w: proving ? (shown ? T`Each line above was also checked on an accurately drawn figure.` : T`The steps of the proof could not be worked out. The statement was only checked on accurately drawn figures.`)
      : shown ? T`Checked: the figure was drawn accurately from the facts and measured.` : T`The steps could not be worked out. This answer comes from drawing the figure accurately and measuring it.`
  });
  L.chips = [...chips].slice(0, 4);
  if (!L.chips.length) L.chips = [T`AI solver (Beta)`];

  /* the drawn figure must itself agree with the question */
  for (const [a, b, v] of f.len) L.check(a + b, dist(all[a], all[b]), v, 1e-5);
  for (const [t, v] of f.ang) L.check("∠" + t, E.angleOf(all, t), v, 1e-4);
  L.finish();
  if (L.checks.some(c => !c.ok)) return null;
  for (const part of ["els", "beats", "question", "answers", "chips"]) if (part !== "question") K.relabel(L[part], u);
  L.banner = T`✓ PROBLEM SOLVED`; L.closing = T`Your problem is solved`;
  return { lesson: L, steps: shown, unit: u, understood: K.relabel(said, u), values };
}

const api = { build, understood, goalText, exact, unitOf };
if (node) module.exports = api; else g.AILesson = api;
})(this);
