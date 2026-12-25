/* Coordinate geometry chapter: the distance formula and what follows from it (collinear points,
   kinds of triangles and quadrilaterals, points equidistant from others), the section, midpoint and
   centroid formulas, and the slope of a line. Every figure is drawn on X and Y axes to scale. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const K = node ? require("./core.js") : g.Solve, I = node ? require("../i18n.js") : g.I18N, T = I.T;
const { def, F, S, Nm } = K;
const { num, near, exact2, surd, gcd } = K.m;
const { dist } = K.v;
const chapter = "coordinate";

/* ---------- numbers as a student writes them ---------- */
/* [p, q] when x is a simple fraction */
function fraction(x) {
  for (let q = 1; q <= 1000; q++) {
    const p = x * q;
    if (Math.abs(p - Math.round(p)) <= 1e-9 * Math.max(1, Math.abs(p))) return [Math.round(p), q];
  }
  return null;
}
const rough = x => !exact2(x) && !fraction(x);
/* 7, 2.5, 7/3, or a rounded decimal when there is nothing better */
function sh(x) {
  if (exact2(x)) return num(x);
  const f = fraction(x);
  return f ? (f[0] < 0 ? "−" : "") + Math.abs(f[0]) + "/" + f[1] : num(x);
}
const eq = x => rough(x) ? "≈" : "=";
/* a number that follows a minus sign or multiplies another needs brackets */
const wrap = t => /^−|\s[+−]\s/.test(t) ? `(${t})` : t;
const rootText = t => /[/.\s]/.test(t) ? `√(${t})` : `√${t}`;
/* the square root of sq, exactly when it can be written exactly */
function lengthOf(sq) {
  const value = Math.sqrt(sq), f = fraction(sq);
  let text = null, exact = false, k = 0, rest = 0, den = 1;
  if (f && f[0] >= 0 && f[0] * f[1] < 1e10) {
    const s = surd(f[0] * f[1]), d = gcd(s.k, f[1]) || 1;
    k = s.k / d; rest = s.rest; den = f[1] / d;
    if (rest === 1) { text = sh(value); exact = true; }
    else text = `${k === 1 ? "" : k}√${rest}${den === 1 ? "" : "/" + den}`;
  } else text = num(value);
  return { sq, value, text, exact, k, rest, den, surd: !exact && !!rest, full: exact ? text : rest ? `${text} ≈ ${num(value)}` : `≈ ${num(value)}` };
}
/* "= √25", "= 5"; "≈ 3.61" stands alone */
const is = (name, len) => len.full.startsWith("≈") ? `${name} ${len.full}` : `${name} = ${len.text}`;

/* ---------- points ---------- */
/* a typed surd stays as typed */
const val = (v, k) => (v.text && v.text[k]) || sh(v[k]);
const point = (v, name, kx, ky) => ({ name, x: v[kx], y: v[ky], tx: val(v, kx), ty: val(v, ky), label: `${name}(${val(v, kx)}, ${val(v, ky)})` });
const made = (name, x, y) => ({ name, x, y, tx: sh(x), ty: sh(y), label: `${name}(${sh(x)}, ${sh(y)})` });
const same = (p, q) => near(p.x, q.x, 1e-9) && near(p.y, q.y, 1e-9);
const sqDist = (p, q) => (q.x - p.x) ** 2 + (q.y - p.y) ** 2;
const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
/* three points in one line, judged against the size of the numbers */
const inLine = (a, b, c) => Math.abs(cross(a, b, c)) <= 1e-9 * Math.max(1e-9, Math.sqrt(sqDist(a, b) * sqDist(a, c)));
const distinct = (L, pts) => pts.forEach((p, i) => pts.slice(i + 1).forEach(q => { if (same(p, q)) L.cannot(T`${p.name} and ${q.name} are the same point.`); }));

/* ---------- the graph ---------- */
function niceStep(x) {
  const p = 10 ** Math.floor(Math.log10(x)), r = x / p;
  return (r <= 1 ? 1 : r <= 2 ? 2 : r <= 5 ? 5 : 10) * p;
}
/* axes that hold the points (and the origin, unless it is far away); returns where a point goes */
function graph(L, pts) {
  const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
  let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const own = Math.max(x1 - x0, y1 - y0) || Math.max(1, Math.abs(x0), Math.abs(y0));
  const all = [Math.min(x0, 0), Math.max(x1, 0), Math.min(y0, 0), Math.max(y1, 0)];
  if (Math.max(all[1] - all[0], all[3] - all[2]) <= own * 2.6) [x0, x1, y0, y1] = all;
  const span = Math.max(x1 - x0, y1 - y0) || own, step = niceStep(span / 8);
  /* neither side may be a thin strip */
  const least = Math.max(span * 0.55, step * 4);
  if (x1 - x0 < least) { const m = (x0 + x1) / 2; x0 = m - least / 2; x1 = m + least / 2; }
  if (y1 - y0 < least) { const m = (y0 + y1) / 2; y0 = m - least / 2; y1 = m + least / 2; }
  x0 = Math.floor(x0 / step - 0.5) * step; x1 = Math.ceil(x1 / step + 0.5) * step;
  y0 = Math.floor(y0 / step - 0.5) * step; y1 = Math.ceil(y1 / step + 0.5) * step;
  const k = 6 / Math.max(x1 - x0, y1 - y0);
  L.axes("axes", x0, x1, y0, y1, { step, sx: k, sy: k });
  const at = p => [p.x * k, p.y * k];
  at.k = k; at.step = step;
  return at;
}
const plot = (L, at, p, o) => L.pt(p.name, at(p), Object.assign({ name: p.label }, o));
const line = (L, at, p, q, o) => L.seg(p.name + q.name, at(p), at(q), Object.assign({ c: "blue" }, o));
const label = (L, at, id, p, q, text, o) => L.len(id, at(p), at(q), text, Object.assign({ c: "gold" }, o));

/* the distance formula written out for one pair */
function working(name, p, q) {
  const dx = q.x - p.x, dy = q.y - p.y, sq = dx * dx + dy * dy, len = lengthOf(sq);
  const lines = [`${name} = √[(${q.tx} − ${wrap(p.tx)})² + (${q.ty} − ${wrap(p.ty)})²]`];
  const parts = `√(${sh(dx * dx)} + ${sh(dy * dy)})`;
  lines.push(`${rough(dx * dx) || rough(dy * dy) ? "≈" : "="} ${parts}`);
  lines.push(`${eq(sq)} ${rootText(sh(sq))}`);
  if (len.exact) lines.push(`= ${len.text}`);
  else if (len.surd) { if (rootText(sh(sq)) !== len.text) lines.push(`= ${len.text}`); }
  else lines.push(`≈ ${num(len.value)}`);
  return { lines, len, sq, dx, dy };
}
const FORMULA = "d = √[(x₂ − x₁)² + (y₂ − y₁)²]";
const formulaBeat = (L, on) => L.beat({ kind: "theorem", title: T`Distance formula`, m: FORMULA, r: T`distance formula`, w: T`The distance between two points comes from how far apart their x and their y coordinates are.`, hot: on || [] });
const answerBeat = (L, hot, w) => L.beat({ kind: "answer", head: T`Answer`, title: T`Answers`, m: [...L.answers], key: true, w: w || T`These are the final answers.`, hot });
const given = (L, pts, extra, w, hot) => L.beat({ kind: "given", title: T`Read the question`, m: [...pts.map(p => p.label), ...(extra || [])], w: w || T`The points are marked on the X and Y axes.`, hot: hot || pts.map(p => "p" + p.name) });

/* coordinates of two, three or four named points, as form fields */
const XY = (i, name, x, y, o) => [F("x" + i, T`x of {${name}}`, x, Object.assign({ signed: true }, o)), F("y" + i, T`y of {${name}}`, y, Object.assign({ signed: true }, o))];

/* ---------- distance ---------- */
def({
  id: "distance", chapter, name: T`Distance between two points`,
  fields: [...XY(1, "a", 2, 3), ...XY(2, "b", 6, 6), Nm("a", T`First point`, "A"), Nm("b", T`Second point`, "B")],
  build(L, v) {
    const A = point(v, v.a, "x1", "y1"), B = point(v, v.b, "x2", "y2"), AB = v.a + v.b;
    distinct(L, [A, B]);
    const w = working(`d(${v.a}, ${v.b})`, A, B), bent = !near(w.dx, 0, 1e-12) && !near(w.dy, 0, 1e-12);
    const C = { x: B.x, y: A.y };
    const at = graph(L, [A, B]);
    if (bent) {
      L.seg("legx", at(A), at(C), { c: "helper", dash: true, hidden: true });
      L.seg("legy", at(C), at(B), { c: "helper", dash: true, hidden: true });
      L.right("rc", at(C), at(A), at(B), { hidden: true });
      L.len("lx", at(A), at(C), sh(Math.abs(w.dx)), { c: "violet", away: at(B), hidden: true });
      L.len("ly", at(C), at(B), sh(Math.abs(w.dy)), { c: "violet", away: at(A), hidden: true });
    }
    line(L, at, A, B);
    label(L, at, "lab", A, B, "?", bent ? { away: at(C) } : {});
    label(L, at, "found", A, B, w.len.surd ? w.len.text : num(w.len.value), Object.assign({ c: "mint", hidden: true }, bent ? { away: at(C) } : {}));
    plot(L, at, A); plot(L, at, B);
    L.question = [T`Find the distance between the points ${A.label} and ${B.label}.`];
    L.chips = [T`Distance formula`];
    given(L, [A, B]);
    formulaBeat(L, [AB]);
    if (bent) L.beat({ kind: "helper", title: T`Where the formula comes from`, m: `${AB}² = (x₂ − x₁)² + (y₂ − y₁)²`, r: T`Pythagoras theorem`, w: T`Going along and then up makes a right angled triangle, with ${AB} as its hypotenuse.`, on: ["legx", "legy", "rc", "lx", "ly"], hot: ["legx", "legy", "lx", "ly"] });
    L.beat({ title: T`Put in the coordinates`, m: w.lines.slice(0, 2), w: T`Take (x₁, y₁) from ${v.a} and (x₂, y₂) from ${v.b}.`, hot: ["p" + v.a, "p" + v.b] });
    L.beat({ title: T`Simplify`, key: true, m: w.lines.slice(2), w: T`A distance is positive, so we take the positive square root.`, on: ["found"], off: ["lab"], hot: ["found", AB] });
    L.answers.push(is(`d(${v.a}, ${v.b})`, w.len));
    answerBeat(L, ["found"]);
    L.check("distance", dist(at(A), at(B)) / at.k, w.len.value, 1e-9);
  }
});

/* ---------- a coordinate from a distance ---------- */
def({
  id: "distance-k", chapter, name: T`Unknown coordinate from a distance`,
  fields: [
    S("unknown", T`The unknown coordinate`, "x2", [["x2", T`x of {b}`], ["y2", T`y of {b}`]]),
    ...XY(1, "a", 1, 2), F("x2", T`x of {b}`, 7, { signed: true, show: v => v.unknown !== "x2" }), F("y2", T`y of {b}`, 10, { signed: true, show: v => v.unknown !== "y2" }),
    F("d", T`Distance {a}{b}`, 10), Nm("a", T`First point`, "A"), Nm("b", T`Second point`, "B")
  ],
  build(L, v) {
    const ux = v.unknown === "x2", sym = v.sym || (ux ? "x" : "y"), A = point(v, v.a, "x1", "y1"), AB = v.a + v.b;
    const known = ux ? v.y2 : v.x2, knownText = val(v, ux ? "y2" : "x2"), from = ux ? A.x : A.y, fromText = ux ? A.tx : A.ty;
    const gap = known - (ux ? A.y : A.x), d = v.d, dText = val(v, "d");
    const rest = d * d - gap * gap;
    if (rest < -1e-9 * d * d) L.wrong(T`No point fits: the distance ${dText} is smaller than the gap of ${sh(Math.abs(gap))} between the other coordinates.`);
    const r = lengthOf(Math.max(0, rest) < 1e-9 * d * d ? 0 : rest), one = r.value === 0;
    const values = one ? [from] : [from + r.value, from - r.value];
    const make = t => ux ? made(v.b, t, known) : made(v.b, known, t);
    const Bs = values.map(make), Bk = ux ? `${v.b}(${sym}, ${knownText})` : `${v.b}(${knownText}, ${sym})`;
    const at = graph(L, [A, ...Bs]);
    Bs.forEach((B, i) => {
      const name = v.b + (one ? "" : "₁₂"[i]);
      const P = Object.assign({}, B, { name, label: `${name}(${B.tx}, ${B.ty})` });
      L.seg("AB" + i, at(A), at(P), { c: "mint", hidden: true });
      label(L, at, "l" + i, A, P, dText, { hidden: true });
      L.pt(name, at(P), { name: P.label, hidden: true });
    });
    L.circle("locus", at(A), d * at.k, { c: "helper", dash: true, hidden: true });
    plot(L, at, A);
    L.question = [T`The distance between ${A.label} and ${Bk} is ${dText}.`, T`Find ${sym}.`];
    L.chips = [T`Distance formula`];
    given(L, [A], [Bk, `d(${v.a}, ${v.b}) = ${dText}`], T`One coordinate of ${v.b} is not known.`);
    formulaBeat(L);
    const diff = ux ? `(${sym} − ${wrap(fromText)})²` : `(${sym} − ${wrap(fromText)})²`;
    const other = `(${knownText} − ${wrap(ux ? A.ty : A.tx)})²`;
    L.beat({ title: T`Put in the coordinates`, m: [ux ? `${dText} = √[${diff} + ${other}]` : `${dText} = √[${other} + ${diff}]`], w: T`Write the unknown coordinate as ${sym}.` });
    L.beat({ title: T`Square both sides`, m: [`${sh(d * d)} = ${diff} + ${sh(gap * gap)}`, `${diff} = ${sh(d * d)} − ${sh(gap * gap)}`, `${diff} = ${sh(Math.max(0, rest))}`], w: T`Squaring removes the square root.` });
    const shown = r.exact ? r.text : r.surd ? r.text : num(r.value);
    L.beat({ title: T`Take the square root`, m: one ? [`${sym} − ${wrap(fromText)} = 0`] : [`${sym} − ${wrap(fromText)} = ±${shown}`, `${sym} = ${fromText} ± ${shown}`], w: one ? T`Only one value works here.` : T`A square has two square roots, so there are two values.`, on: ["locus"], hot: ["locus"] });
    const exactValues = values.map(t => r.surd && !exact2(t) ? `${fromText} ${t > from ? "+" : "−"} ${r.text}` : sh(t));
    L.beat({ title: T`The points that fit`, key: true, m: [one ? `${sym} = ${exactValues[0]}` : `${sym} = ${exactValues[0]}  |  ${sym} = ${exactValues[1]}`], w: T`Each value gives a point at the stated distance from ${v.a}.`, on: Bs.flatMap((_, i) => ["AB" + i, "l" + i, "p" + v.b + (one ? "" : "₁₂"[i])]), hot: Bs.map((_, i) => "AB" + i) });
    L.answers.push(one ? `${sym} = ${exactValues[0]}` : `${sym} = ${exactValues[0]}, ${sym} = ${exactValues[1]}`);
    answerBeat(L, Bs.map((_, i) => "AB" + i));
    Bs.forEach((B, i) => L.check("distance " + i, Math.sqrt(sqDist(A, B)), d, 1e-7));
  }
});

/* ---------- a point on an axis equidistant from two points ---------- */
def({
  id: "equidistant", chapter, name: T`Point on an axis equidistant from two points`,
  fields: [
    S("axis", T`The point lies on`, "x", [["x", T`X-axis`], ["y", T`Y-axis`]]),
    ...XY(1, "a", -1, 3), ...XY(2, "b", 5, 5), Nm("a", T`First point`, "A"), Nm("b", T`Second point`, "B"), Nm("p", T`The point to find`, "P")
  ],
  build(L, v) {
    const ux = v.axis === "x", sym = ux ? "x" : "y", A = point(v, v.a, "x1", "y1"), B = point(v, v.b, "x2", "y2");
    distinct(L, [A, B]);
    const a = ux ? A.x : A.y, b = ux ? B.x : B.y, oa = ux ? A.y : A.x, ob = ux ? B.y : B.x;
    const top = b * b + ob * ob - a * a - oa * oa, bottom = 2 * (b - a);
    const axis = ux ? T`X-axis` : T`Y-axis`;
    if (near(bottom, 0, 1e-12)) {
      if (near(oa * oa, ob * ob, 1e-9)) L.cannot(T`Every point on the ${axis} is equidistant from these two points, so there is no single answer.`);
      L.wrong(T`No point on the ${axis} is equidistant from these two points.`);
    }
    const t = top / bottom, P = ux ? made(v.p, t, 0) : made(v.p, 0, t);
    if (same(P, A) || same(P, B)) L.cannot(T`${P.name} and ${same(P, A) ? A.name : B.name} are the same point.`);
    const at = graph(L, [A, B, P]);
    const PA = v.p + v.a, PB = v.p + v.b, unknown = ux ? `${v.p}(${sym}, 0)` : `${v.p}(0, ${sym})`;
    line(L, at, A, B, { c: "ink", dash: true });
    L.seg(PA, at(P), at(A), { c: "mint", hidden: true }); L.seg(PB, at(P), at(B), { c: "mint", hidden: true });
    L.tick("t1", at(P), at(A), 1, { hidden: true }); L.tick("t2", at(P), at(B), 1, { hidden: true });
    plot(L, at, A); plot(L, at, B); L.pt(P.name, at(P), { name: P.label, hidden: true });
    L.question = [ux ? T`Find the point on the X-axis which is equidistant from ${A.label} and ${B.label}.` : T`Find the point on the Y-axis which is equidistant from ${A.label} and ${B.label}.`];
    L.chips = [T`Distance formula`];
    given(L, [A, B], [`${PA} = ${PB}`], T`We need a point on the ${axis} that is the same distance from both.`);
    L.beat({ title: T`Name the point`, m: unknown, w: ux ? T`Every point on the X-axis has y = 0.` : T`Every point on the Y-axis has x = 0.` });
    formulaBeat(L);
    const sqOf = p => ux ? `(${sym} − ${wrap(p.tx)})² + (0 − ${wrap(p.ty)})²` : `(0 − ${wrap(p.tx)})² + (${sym} − ${wrap(p.ty)})²`;
    L.beat({ title: T`Set the squares equal`, m: [`${PA}² = ${PB}²`, `${sqOf(A)} = ${sqOf(B)}`], w: T`Equal distances have equal squares, so no square root is needed.`, on: [PA, PB, "p" + v.p], hot: [PA, PB] });
    const side = (m, o) => { const c = -2 * m, k = m * m + o * o; return `${sym}² ${near(c, 0, 1e-12) ? "" : `${c < 0 ? "−" : "+"} ${near(Math.abs(c), 1, 1e-12) ? "" : sh(Math.abs(c))}${sym} `}+ ${sh(k)}`; };
    L.beat({ title: T`Open the brackets`, m: [`${side(a, oa)} = ${side(b, ob)}`], w: T`The ${sym}² on both sides cancels.` });
    L.beat({ title: T`Find ${sym}`, key: true, m: [`${near(bottom, 1, 1e-12) ? "" : near(bottom, -1, 1e-12) ? "−" : sh(bottom)}${sym} = ${sh(top)}`, `${sym} ${eq(t)} ${sh(t)}`], w: T`Keep the terms with ${sym} on one side and the numbers on the other.`, on: ["t1", "t2"], hot: [PA, PB, "p" + v.p] });
    L.answers.push(`${v.p}(${P.tx}, ${P.ty})`);
    answerBeat(L, ["p" + v.p, PA, PB]);
    L.check("equidistant", Math.sqrt(sqDist(P, A)), Math.sqrt(sqDist(P, B)), 1e-7);
  }
});

/* ---------- slopes ---------- */
/* slope of the line through p and q: {value, text, lines}; value null when it is not defined */
function slopeOf(name, p, q) {
  const dx = q.x - p.x, dy = q.y - p.y, head = `${name} = (${q.ty} − ${wrap(p.ty)}) ÷ (${q.tx} − ${wrap(p.tx)})`;
  if (near(dx, 0, 1e-12)) return { value: null, text: T`not defined`, lines: [head, `${name} = ${sh(dy)} ÷ 0`] };
  const value = dy / dx;
  return { value, text: sh(value), lines: [head, `${name} ${rough(dx) || rough(dy) ? "≈" : "="} ${sh(dy)} ÷ ${wrap(sh(dx))} ${eq(value)} ${sh(value)}`] };
}
const equalSlopes = (a, b, c, d) => Math.abs((b.x - a.x) * (d.y - c.y) - (b.y - a.y) * (d.x - c.x)) <= 1e-9 * Math.max(1e-9, Math.sqrt(sqDist(a, b) * sqDist(c, d)));
const slopeName = s => T`slope of ${s}`;
const slopeFormula = (L, hot) => L.beat({ kind: "theorem", title: T`Slope of a line`, m: "m = (y₂ − y₁) ÷ (x₂ − x₁)", r: T`slope formula`, w: T`The slope is how much y changes for a change of 1 in x.`, hot: hot || [] });

def({
  id: "slope", chapter, name: T`Slope of the line through two points`,
  fields: [...XY(1, "a", 2, 3), ...XY(2, "b", 4, 7), Nm("a", T`First point`, "A"), Nm("b", T`Second point`, "B")],
  build(L, v) {
    const A = point(v, v.a, "x1", "y1"), B = point(v, v.b, "x2", "y2"), AB = v.a + v.b;
    distinct(L, [A, B]);
    const s = slopeOf(slopeName(AB), A, B), at = graph(L, [A, B]);
    const C = { x: B.x, y: A.y }, bent = !near(B.x, A.x, 1e-12) && !near(B.y, A.y, 1e-12);
    if (bent) {
      L.seg("legx", at(A), at(C), { c: "helper", dash: true, hidden: true }); L.seg("legy", at(C), at(B), { c: "helper", dash: true, hidden: true });
      L.len("lx", at(A), at(C), sh(B.x - A.x), { c: "violet", away: at(B), hidden: true }); L.len("ly", at(C), at(B), sh(B.y - A.y), { c: "violet", away: at(A), hidden: true });
    }
    line(L, at, A, B); plot(L, at, A); plot(L, at, B);
    L.question = [T`Find the slope of the line passing through ${A.label} and ${B.label}.`];
    L.chips = [T`Slope of a line`];
    given(L, [A, B]);
    slopeFormula(L, [AB]);
    L.beat({ title: T`Put in the coordinates`, key: true, m: s.lines, w: s.value === null ? T`We cannot divide by 0: the line is parallel to the Y-axis, so its slope is not defined.` : s.value === 0 ? T`The line is parallel to the X-axis, so y does not change and the slope is 0.` : T`Subtract the coordinates of ${v.a} from those of ${v.b}, in the same order.`, on: bent ? ["legx", "legy", "lx", "ly"] : [], hot: bent ? ["legx", "legy", "lx", "ly"] : [AB] });
    L.answers.push(`${slopeName(AB)}: ${s.text}`);
    answerBeat(L, [AB]);
    if (s.value !== null) L.check("slope", (at(B)[1] - at(A)[1]) / (at(B)[0] - at(A)[0]), s.value, 1e-7);
    else L.check("vertical", at(B)[0], at(A)[0], 1e-9);
  }
});

const SPECIAL = { 0: "0", 30: "1/√3", 45: "1", 60: "√3", 120: "−√3", 135: "−1", 150: "−1/√3" };
def({
  id: "slope-angle", chapter, name: T`Slope and the angle with the X-axis`,
  fields: [
    S("find", T`Find`, "m", [["m", T`The slope from the angle`], ["angle", T`The angle from the slope`]]),
    F("angle", T`Angle with the positive X-axis (°)`, 45, { signed: true, show: v => v.find === "m" }),
    F("m", T`Slope`, 1, { signed: true, show: v => v.find === "angle" })
  ],
  build(L, v) {
    const byAngle = v.find === "m";
    let angle = v.angle, m = v.m, angleText, mText;
    if (byAngle) {
      if (!(angle >= 0 && angle < 180)) L.cannot(T`The inclination of a line is from 0° up to, but not including, 180°.`);
      angleText = val(v, "angle") + "°";
      const special = SPECIAL[angle];
      m = angle === 90 ? null : Math.tan(angle * Math.PI / 180);
      mText = angle === 90 ? T`not defined` : special !== undefined ? special : num(m);
    } else {
      angle = (Math.atan(m) * 180 / Math.PI + 180) % 180;
      mText = val(v, "m");
      const key = Object.keys(SPECIAL).find(k => near(Math.tan(k * Math.PI / 180), m, 1e-9) || near(m, 0, 1e-12) && k === "0");
      if (key !== undefined) angle = +key;
      angleText = (key !== undefined ? key : num(angle)) + "°";
    }
    const special = SPECIAL[Math.round(angle)] !== undefined && near(angle, Math.round(angle), 1e-9) || near(angle, 90, 1e-9);
    const O = [0, 0], R = 3, tip = [R * Math.cos(angle * Math.PI / 180), R * Math.sin(angle * Math.PI / 180)];
    L.axes("axes", -4, 4, angle > 90 ? -1.5 : -1.5, 4, { step: 1, sx: 1, sy: 1 });
    L.seg("line", [-tip[0] * 0.35, -tip[1] * 0.35], [tip[0] * 1.15, tip[1] * 1.15], { c: "blue" });
    L.seg("xpos", O, [3.5, 0], { c: "ink" });
    if (angle > 0.5) L.ang("th", O, [1, 0], tip, byAngle ? angleText : "θ", { radius: 0.7, c: "gold" });
    if (angle > 0.5 && !byAngle) L.ang("found", O, [1, 0], tip, angleText, { radius: 0.7, c: "mint", hidden: true });
    L.pt("O", O);
    L.question = [byAngle ? T`A line makes an angle of ${angleText} with the positive direction of the X-axis. Find its slope.` : T`The slope of a line is ${mText}. Find the angle it makes with the positive direction of the X-axis.`];
    L.chips = [T`Slope of a line`];
    L.beat({ kind: "given", title: T`Read the question`, m: [byAngle ? `θ = ${angleText}` : `m = ${mText}`], w: T`θ is the angle from the positive X-axis to the line, measured anticlockwise.`, hot: ["line"] });
    L.beat({ kind: "theorem", title: T`Slope and inclination`, m: "m = tan θ", w: T`The slope of a line is the tangent ratio of the angle it makes with the positive X-axis.`, hot: angle > 0.5 ? ["th"] : ["line"] });
    if (byAngle) {
      L.beat({ title: T`Put in the angle`, key: true, m: angle === 90 ? [`m = tan 90°`] : [`m = tan ${angleText}`, `m ${SPECIAL[angle] !== undefined ? "=" : "≈"} ${mText}`], w: angle === 90 ? T`tan 90° is not defined: the line is parallel to the Y-axis.` : angle > 90 ? T`For an obtuse angle, tan θ = −tan (180° − θ).` : SPECIAL[angle] !== undefined ? T`This is a standard value of tan from the table.` : T`This value of tan is taken from a calculator or tables.`, hot: ["line"] });
      L.answers.push(`m: ${mText}`);
    } else {
      L.beat({ title: T`Find the angle`, key: true, m: [`tan θ = ${mText}`, `θ ${special ? "=" : "≈"} ${angleText}`], w: m < 0 ? T`A negative slope means the line makes an obtuse angle.` : special ? T`This is a standard value of tan from the table.` : T`This angle is found with a calculator or tables.`, on: angle > 0.5 ? ["found"] : [], off: angle > 0.5 ? ["th"] : [], hot: angle > 0.5 ? ["found"] : ["line"] });
      L.answers.push(`θ ${special ? "=" : "≈"} ${angleText}`);
    }
    answerBeat(L, ["line"]);
    if (angle !== 90) L.check("tan", Math.tan(angle * Math.PI / 180), byAngle ? m : v.m, 1e-7);
  }
});

def({
  id: "parallel-lines", chapter, name: T`Are two lines parallel? (slopes)`,
  fields: [...XY(1, "a", 1, 2), ...XY(2, "b", 3, 6), ...XY(3, "c", 4, 1), ...XY(4, "d", 6, 5),
    S("claim", T`The question says`, "ask", [["ask", T`Check whether they are parallel`], ["yes", T`Show that they are parallel`]]),
    Nm("a", T`First point of line 1`, "A"), Nm("b", T`Second point of line 1`, "B"), Nm("c", T`First point of line 2`, "C"), Nm("d", T`Second point of line 2`, "D")],
  build(L, v) {
    const A = point(v, v.a, "x1", "y1"), B = point(v, v.b, "x2", "y2"), C = point(v, v.c, "x3", "y3"), D = point(v, v.d, "x4", "y4");
    distinct(L, [A, B]); distinct(L, [C, D]);
    const AB = v.a + v.b, CD = v.c + v.d, s = slopeOf(slopeName(AB), A, B), t = slopeOf(slopeName(CD), C, D);
    const equal = equalSlopes(A, B, C, D), one = equal && inLine(A, B, C) && inLine(A, B, D);
    if (v.claim === "yes" && (!equal || one)) L.wrong(one ? T`Lines ${AB} and ${CD} are the same line, not two parallel lines.` : T`Line ${AB} is not parallel to line ${CD}: their slopes are different.`);
    const at = graph(L, [A, B, C, D]);
    line(L, at, A, B); line(L, at, C, D, { c: "mint" });
    for (const p of [A, B, C, D]) if (!L.ids.has("p" + p.name)) plot(L, at, p);
    L.question = [T`Is the line through ${A.label} and ${B.label} parallel to the line through ${C.label} and ${D.label}?`];
    L.chips = [T`Slope of a line`, T`Parallel lines`];
    given(L, [A, B, C, D]);
    slopeFormula(L);
    L.beat({ title: T`Slope of line ${AB}`, m: s.lines, hot: [AB], w: T`Use the two points on this line.` });
    L.beat({ title: T`Slope of line ${CD}`, m: t.lines, hot: [CD], w: T`Use the two points on this line.` });
    const verdict = one ? T`The two lines are the same line.` : equal ? T`Yes, line ${AB} is parallel to line ${CD}.` : T`No, line ${AB} is not parallel to line ${CD}.`;
    L.beat({ title: T`Compare the slopes`, key: true, m: [`${s.text} ${equal ? "=" : "≠"} ${t.text}`], r: equal ? T`equal slopes` : T`unequal slopes`, w: one ? T`The slopes are equal and all four points lie on one line.` : equal ? T`Two different lines with equal slopes are parallel.` : T`Parallel lines must have equal slopes.`, hot: [AB, CD] });
    L.answers.push(verdict);
    answerBeat(L, [AB, CD]);
    L.check("parallel", equal ? 0 : 1, Math.abs(Math.sin(Math.atan2(B.y - A.y, B.x - A.x) - Math.atan2(D.y - C.y, D.x - C.x))) < 1e-8 ? 0 : 1);
  }
});

/* one coordinate from a condition on slopes; the condition is linear in any single coordinate */
const UNKNOWN = [["x1", T`x of {a}`], ["y1", T`y of {a}`], ["x2", T`x of {b}`], ["y2", T`y of {b}`], ["x3", T`x of {c}`], ["y3", T`y of {c}`], ["x4", T`x of {d}`], ["y4", T`y of {d}`]];
const needs = (v, i) => i <= 2 || i === 3 && v.cond !== "slope" || i === 4 && v.cond === "parallel";
const slot = (i, name, x, y) => ["x", "y"].map((c, j) => F(c + i, c === "x" ? T`x of {${name}}` : T`y of {${name}}`, j ? y : x, { signed: true, show: v => v.unknown !== c + i && needs(v, i) }));
def({
  id: "slope-k", chapter, name: T`Unknown coordinate using slopes`,
  fields: [
    S("cond", T`The condition`, "collinear", [["collinear", T`Three points are collinear`], ["slope", T`The line has a given slope`], ["parallel", T`Two lines are parallel`]]),
    S("unknown", T`The unknown coordinate`, "y3", UNKNOWN),
    ...slot(1, "a", 1, 2), ...slot(2, "b", 3, 6), ...slot(3, "c", 5, 10), ...slot(4, "d", 7, 9),
    F("m", T`Slope`, 2, { signed: true, show: v => v.cond === "slope" }),
    Nm("a", T`First point`, "A"), Nm("b", T`Second point`, "B"), Nm("c", T`Third point`, "C", { show: v => v.cond !== "slope" }), Nm("d", T`Fourth point`, "D", { show: v => v.cond === "parallel" })
  ],
  build(L, v) {
    const u = v.unknown, iu = +u[1], count = v.cond === "slope" ? 2 : v.cond === "collinear" ? 3 : 4;
    if (iu > count) L.cannot(T`The unknown coordinate belongs to a point this condition does not use.`);
    const sym = v.sym || "k", names = [v.a, v.b, v.c, v.d].slice(0, count), m = v.m;
    const at_ = t => names.map((name, i) => {
      const n = i + 1, x = u === "x" + n ? t : v["x" + n], y = u === "y" + n ? t : v["y" + n];
      return { name, x, y, tx: u === "x" + n ? sym : val(v, "x" + n), ty: u === "y" + n ? sym : val(v, "y" + n) };
    });
    const f = t => {
      const [A, B, C, D] = at_(t);
      return v.cond === "slope" ? (B.y - A.y) - m * (B.x - A.x) : v.cond === "collinear" ? cross(A, B, C) : (B.x - A.x) * (D.y - C.y) - (B.y - A.y) * (D.x - C.x);
    };
    const f0 = f(0), lead = f(1) - f0, scale = 1e-9 * Math.max(1, Math.abs(f0));
    if (Math.abs(lead) <= scale) {
      if (Math.abs(f0) <= scale) L.cannot(T`Every value of ${sym} satisfies this condition, so there is no single answer.`);
      L.wrong(T`No value of ${sym} satisfies this condition.`);
    }
    const k = -f0 / lead, pts = at_(k).map(p => Object.assign(p, { label: `${p.name}(${p.tx}, ${p.ty})`, shown: `${p.name}(${sh(p.x)}, ${sh(p.y)})` }));
    const [A, B, C, D] = pts, AB = v.a + v.b, BC = v.b + v.c, CD = v.c + v.d;
    if (same(A, B)) L.cannot(T`With this value, ${v.a} and ${v.b} become the same point, so the line is not defined.`);
    if (v.cond === "collinear" && (same(B, C) || same(A, C))) L.cannot(T`With this value, two of the points become the same point.`);
    if (v.cond === "parallel") {
      if (same(C, D)) L.cannot(T`With this value, ${v.c} and ${v.d} become the same point, so the line is not defined.`);
      if (inLine(A, B, C) && inLine(A, B, D)) L.wrong(T`With this value the two lines become one line, so they cannot be parallel.`);
    }
    const at = graph(L, pts);
    L.seg(AB, at(A), at(B), { c: "blue", hidden: true });
    if (v.cond === "collinear") L.seg(BC, at(B), at(C), { c: "blue", hidden: true });
    if (v.cond === "parallel") L.seg(CD, at(C), at(D), { c: "mint", hidden: true });
    for (const [i, p] of pts.entries()) {
      const unknown = u[1] === String(i + 1);
      L.pt(p.name, at(p), { name: unknown ? p.shown : p.label, hidden: unknown });
    }
    const head = v.cond === "collinear" ? T`The points ${A.label}, ${B.label} and ${C.label} are collinear.`
      : v.cond === "slope" ? T`The slope of the line through ${A.label} and ${B.label} is ${val(v, "m")}.`
      : T`The line through ${A.label} and ${B.label} is parallel to the line through ${C.label} and ${D.label}.`;
    L.question = [head, T`Find ${sym}.`];
    L.chips = [T`Slope of a line`];
    L.beat({ kind: "given", title: T`Read the question`, m: [...pts.map(p => p.label), ...(v.cond === "slope" ? [`m = ${val(v, "m")}`] : [])], w: T`One coordinate is not known; we call it ${sym}.`, hot: pts.filter((p, i) => u[1] !== String(i + 1)).map(p => "p" + p.name) });
    slopeFormula(L);
    const frac = (p, q) => `(${q.ty} − ${wrap(p.ty)}) ÷ (${q.tx} − ${wrap(p.tx)})`;
    const left = frac(A, B), right = v.cond === "collinear" ? frac(B, C) : v.cond === "slope" ? val(v, "m") : frac(C, D);
    const names2 = v.cond === "collinear" ? [slopeName(AB), slopeName(BC)] : v.cond === "parallel" ? [slopeName(AB), slopeName(CD)] : [slopeName(AB), "m"];
    L.beat({ title: T`Write the condition`, m: [`${names2[0]} = ${names2[1]}`, `${left} = ${right}`], w: v.cond === "collinear" ? T`Points are collinear when the slopes of ${AB} and ${BC} are equal.` : v.cond === "parallel" ? T`Parallel lines have equal slopes.` : T`The slope of ${AB} must equal the given slope.` });
    const cross1 = v.cond === "slope" ? `(${B.ty} − ${wrap(A.ty)}) = ${wrap(right)} × (${B.tx} − ${wrap(A.tx)})`
      : v.cond === "collinear" ? `(${B.ty} − ${wrap(A.ty)})(${C.tx} − ${wrap(B.tx)}) = (${C.ty} − ${wrap(B.ty)})(${B.tx} − ${wrap(A.tx)})`
      : `(${B.ty} − ${wrap(A.ty)})(${D.tx} − ${wrap(C.tx)}) = (${D.ty} − ${wrap(C.ty)})(${B.tx} − ${wrap(A.tx)})`;
    const coef = near(lead, 1, 1e-9) ? "" : near(lead, -1, 1e-9) ? "−" : sh(lead);
    L.beat({ title: T`Cross multiply and simplify`, m: [cross1, `${coef}${sym} = ${sh(-f0 === 0 ? 0 : -f0)}`], w: T`Open the brackets and keep the terms with ${sym} on one side.` });
    L.beat({ title: T`Find ${sym}`, key: true, m: [`${sym} ${eq(k)} ${sh(k)}`], w: T`Divide by the number in front of ${sym}.`, on: [AB, ...(v.cond === "collinear" ? [BC] : v.cond === "parallel" ? [CD] : []), "p" + pts[iu - 1].name], hot: ["p" + pts[iu - 1].name] });
    L.answers.push(`${sym} ${eq(k)} ${sh(k)}`);
    answerBeat(L, ["p" + pts[iu - 1].name]);
    L.check("condition", f(k), 0, 1e-6 * Math.max(1, Math.abs(f0)));
  }
});

/* ---------- collinear points ---------- */
def({
  id: "collinear", chapter, name: T`Are three points collinear?`,
  fields: [...XY(1, "a", 1, -3), ...XY(2, "b", 2, -5), ...XY(3, "c", -4, 7),
    S("method", T`Method`, "distance", [["distance", T`Distance formula`], ["slope", T`Slopes`]]),
    S("claim", T`The question says`, "ask", [["ask", T`Check whether they are collinear`], ["yes", T`Show that they are collinear`]]),
    Nm("a", T`First point`, "A"), Nm("b", T`Second point`, "B"), Nm("c", T`Third point`, "C")],
  build(L, v) {
    const A = point(v, v.a, "x1", "y1"), B = point(v, v.b, "x2", "y2"), C = point(v, v.c, "x3", "y3");
    distinct(L, [A, B, C]);
    const AB = v.a + v.b, BC = v.b + v.c, AC = v.a + v.c, yes = inLine(A, B, C);
    if (v.claim === "yes" && !yes) L.wrong(T`${v.a}, ${v.b} and ${v.c} are not collinear, so this cannot be shown.`);
    const at = graph(L, [A, B, C]);
    line(L, at, A, B); line(L, at, B, C); line(L, at, A, C, { c: "blue" });
    plot(L, at, A); plot(L, at, B); plot(L, at, C);
    L.question = [T`Determine whether the points ${A.label}, ${B.label} and ${C.label} are collinear.`];
    const verdict = yes ? T`The points ${v.a}, ${v.b} and ${v.c} are collinear.` : T`The points ${v.a}, ${v.b} and ${v.c} are not collinear.`;
    if (v.method === "slope") {
      L.chips = [T`Slope of a line`];
      given(L, [A, B, C]);
      slopeFormula(L);
      const s = slopeOf(slopeName(AB), A, B), t = slopeOf(slopeName(BC), B, C);
      L.beat({ title: T`Slope of line ${AB}`, m: s.lines, w: T`Use the points ${v.a} and ${v.b}.`, hot: [AB] });
      L.beat({ title: T`Slope of line ${BC}`, m: t.lines, w: T`Use the points ${v.b} and ${v.c}.`, hot: [BC] });
      L.beat({ title: T`Compare the slopes`, key: true, m: [`${s.text} ${yes ? "=" : "≠"} ${t.text}`], w: yes ? T`The slopes are equal and ${v.b} is on both lines, so the three points lie on one line.` : T`The slopes are different, so the three points do not lie on one line.`, hot: [AB, BC] });
    } else {
      L.chips = [T`Distance formula`];
      given(L, [A, B, C]);
      formulaBeat(L);
      const list = [[AB, A, B], [BC, B, C], [AC, A, C]].map(([n, p, q]) => ({ n, p, q, w: working(n, p, q) }));
      for (const s of list) {
        label(L, at, "l" + s.n, s.p, s.q, s.w.len.surd ? s.w.len.text : num(s.w.len.value), { hidden: true, off: s.n === AC ? 2.4 : 1, side: s.n === AC ? -1 : 1 });
        L.beat({ title: T`Find ${s.n}`, m: s.w.lines, w: T`Use the distance formula for ${s.n}.`, on: ["l" + s.n], hot: [s.n, "l" + s.n] });
      }
      const sorted = [...list].sort((x, y) => y.w.len.value - x.w.len.value), [big, p, q] = sorted;
      const sum = p.w.len.value + q.w.len.value, lens = [p.w.len, q.w.len, big.w.len];
      /* lengths with the same surd add like like terms */
      const alike = lens.every(l => l.rest && l.rest === lens[0].rest && l.den === 1);
      const sumText = alike ? (lens[0].rest === 1 ? sh(sum) : `${p.w.len.k + q.w.len.k === 1 ? "" : p.w.len.k + q.w.len.k}√${lens[0].rest}`) : `≈ ${num(sum)}`;
      L.beat({ title: T`Compare the lengths`, key: true, m: [`${p.n} + ${q.n} = ${p.w.len.text} + ${q.w.len.text} ${alike ? "= " + sumText : sumText}`, `${big.n} ${alike ? "=" : "≈"} ${alike ? big.w.len.text : num(big.w.len.value)}`, `${p.n} + ${q.n} ${yes ? "=" : "≠"} ${big.n}`], w: yes ? T`The two shorter lengths add up to the longest, so the three points lie on one line.` : T`The two shorter lengths do not add up to the longest, so the points form a triangle.`, hot: list.map(s => s.n) });
    }
    L.answers.push(verdict);
    /* "can these points form a triangle?" */
    if (v.triangle && yes) L.answers.push(T`So the segments joining them do not form a triangle.`);
    answerBeat(L, [AB, BC]);
    const lens = [sqDist(A, B), sqDist(B, C), sqDist(A, C)].map(Math.sqrt).sort((x, y) => x - y);
    L.check("collinear", yes ? 1 : 0, lens[0] + lens[1] - lens[2] < 1e-7 * lens[2] ? 1 : 0);
  }
});

/* ---------- what kind of triangle ---------- */
const KINDS3 = { equilateral: T`an equilateral triangle`, "right-isosceles": T`a right angled isosceles triangle`, right: T`a right angled triangle`, isosceles: T`an isosceles triangle`, scalene: T`a scalene triangle` };
const ASKED3 = { ask: T`Find the type`, equilateral: T`Show it is equilateral`, isosceles: T`Show it is isosceles`, right: T`Show it is right angled`, "right-isosceles": T`Show it is right angled isosceles`, scalene: T`Show it is scalene` };
def({
  id: "triangle-type", chapter, name: T`Type of a triangle from its vertices`,
  fields: [...XY(1, "a", 1, 1), ...XY(2, "b", 4, 4), ...XY(3, "c", 4, 1),
    S("claim", T`The question says`, "ask", Object.entries(ASKED3)),
    Nm("a", T`First vertex`, "A"), Nm("b", T`Second vertex`, "B"), Nm("c", T`Third vertex`, "C")],
  build(L, v) {
    const A = point(v, v.a, "x1", "y1"), B = point(v, v.b, "x2", "y2"), C = point(v, v.c, "x3", "y3");
    distinct(L, [A, B, C]);
    const tri = v.a + v.b + v.c;
    if (inLine(A, B, C)) L.wrong(T`${v.a}, ${v.b} and ${v.c} lie on one line, so they do not form a triangle.`);
    const sides = [[v.a + v.b, A, B, C], [v.b + v.c, B, C, A], [v.a + v.c, A, C, B]].map(([n, p, q, o]) => ({ n, p, q, o, w: working(n, p, q) }));
    const sq = sides.map(s => s.w.sq), big = sq.indexOf(Math.max(...sq)), rest = sq.filter((_, i) => i !== big);
    const equal = (x, y) => near(x, y, 1e-9);
    const equilateral = equal(sq[0], sq[1]) && equal(sq[1], sq[2]);
    const isosceles = equal(sq[0], sq[1]) || equal(sq[1], sq[2]) || equal(sq[0], sq[2]);
    const right = near(sq[big], rest[0] + rest[1], 1e-9);
    const kind = equilateral ? "equilateral" : right && isosceles ? "right-isosceles" : right ? "right" : isosceles ? "isosceles" : "scalene";
    const holds = { ask: true, equilateral, isosceles, right, "right-isosceles": right && isosceles, scalene: !isosceles }[v.claim];
    if (!holds) L.wrong(T`These points form ${I.t(KINDS3[kind])}, so the statement in the question is not true.`);
    const corner = sides[big].o;
    const at = graph(L, [A, B, C]);
    L.poly("tri", [at(A), at(B), at(C)], { c: "blue" });
    for (const s of sides) line(L, at, s.p, s.q);
    if (right) L.right("r", at(corner), at(sides[big].p), at(sides[big].q), { hidden: true });
    for (const s of sides) label(L, at, "l" + s.n, s.p, s.q, s.w.len.surd ? s.w.len.text : num(s.w.len.value), { hidden: true, away: at(s.o) });
    plot(L, at, A); plot(L, at, B); plot(L, at, C);
    L.question = [T`The vertices of Δ${tri} are ${A.label}, ${B.label} and ${C.label}.`, T`Find the type of the triangle.`];
    L.chips = [T`Distance formula`, ...(right ? [T`Converse of Pythagoras theorem`] : [])];
    given(L, [A, B, C]);
    formulaBeat(L);
    for (const s of sides) L.beat({ title: T`Find ${s.n}`, m: s.w.lines, w: T`Use the distance formula for ${s.n}.`, on: ["l" + s.n], hot: [s.n, "l" + s.n] });
    const squares = sides.map(s => `${s.n}² ${eq(s.w.sq)} ${sh(s.w.sq)}`);
    if (equilateral) L.beat({ title: T`Compare the sides`, key: true, m: [`${sides[0].n} = ${sides[1].n} = ${sides[2].n}`], w: T`All three sides are equal.`, hot: sides.map(s => s.n) });
    else {
      const pair = [[0, 1], [1, 2], [0, 2]].find(([i, j]) => equal(sq[i], sq[j]));
      L.beat({ title: T`Compare the sides`, key: !right, m: pair ? [...squares, `${sides[pair[0]].n} = ${sides[pair[1]].n}`] : [...squares, `${sides[0].n} ≠ ${sides[1].n} ≠ ${sides[2].n} ≠ ${sides[0].n}`], w: pair ? T`Two sides are equal.` : T`No two sides are equal.`, hot: pair ? [sides[pair[0]].n, sides[pair[1]].n] : sides.map(s => s.n) });
      const [i, j] = [0, 1, 2].filter(n => n !== big);
      L.beat({ title: T`Test the longest side`, key: right, m: [`${sides[i].n}² + ${sides[j].n}² ${eq(sq[i] + sq[j])} ${sh(sq[i] + sq[j])}`, `${sides[big].n}² ${eq(sq[big])} ${sh(sq[big])}`, `${sides[i].n}² + ${sides[j].n}² ${right ? "=" : "≠"} ${sides[big].n}²`], r: right ? T`converse of Pythagoras theorem` : "", w: right ? T`So the angle at ${corner.name}, opposite the longest side, is 90°.` : T`So the triangle has no right angle.`, on: right ? ["r"] : [], hot: right ? ["r", sides[big].n] : [sides[big].n] });
    }
    L.answers.push(T`Δ${tri} is ${I.t(KINDS3[kind])}.`);
    answerBeat(L, sides.map(s => s.n));
    L.check("figure", dist(at(A), at(B)) / at.k, sides[0].w.len.value, 1e-9);
  }
});

/* ---------- what kind of quadrilateral ---------- */
const KINDS4 = { square: T`a square`, rectangle: T`a rectangle`, rhombus: T`a rhombus`, parallelogram: T`a parallelogram`, trapezium: T`a trapezium`, plain: T`a quadrilateral with no parallel sides` };
const ASKED4 = { ask: T`Find the type`, parallelogram: T`Show it is a parallelogram`, rectangle: T`Show it is a rectangle`, rhombus: T`Show it is a rhombus`, square: T`Show it is a square`, trapezium: T`Show it is a trapezium` };
/* do the segments pq and rs cross each other between their ends? */
const crosses = (p, q, r, s) => cross(p, q, r) * cross(p, q, s) < 0 && cross(r, s, p) * cross(r, s, q) < 0;
def({
  id: "quad-type", chapter, name: T`Type of a quadrilateral from its vertices`,
  fields: [...XY(1, "a", 1, 2), ...XY(2, "b", 5, 3), ...XY(3, "c", 6, 6), ...XY(4, "d", 2, 5),
    S("claim", T`The question says`, "ask", Object.entries(ASKED4)),
    S("method", T`Method`, "distance", [["distance", T`Distance formula`], ["slope", T`Slopes`]]),
    Nm("a", T`First vertex`, "A"), Nm("b", T`Second vertex`, "B"), Nm("c", T`Third vertex`, "C"), Nm("d", T`Fourth vertex`, "D")],
  build(L, v) {
    const pts = [point(v, v.a, "x1", "y1"), point(v, v.b, "x2", "y2"), point(v, v.c, "x3", "y3"), point(v, v.d, "x4", "y4")];
    const [A, B, C, D] = pts, quad = pts.map(p => p.name).join("");
    distinct(L, pts);
    for (let i = 0; i < 4; i++) if (inLine(pts[i], pts[(i + 1) % 4], pts[(i + 2) % 4])) L.wrong(T`Three of these points lie on one line, so they do not form a quadrilateral.`);
    if (crosses(A, B, C, D) || crosses(B, C, D, A)) L.wrong(T`Taken in the order ${quad}, the sides cross each other, so this is not a quadrilateral.`);
    const sides = [0, 1, 2, 3].map(i => ({ n: pts[i].name + pts[(i + 1) % 4].name, p: pts[i], q: pts[(i + 1) % 4] }));
    const diagonals = [{ n: v.a + v.c, p: A, q: C }, { n: v.b + v.d, p: B, q: D }];
    for (const s of [...sides, ...diagonals]) s.w = working(s.n, s.p, s.q);
    const equal = (x, y) => near(x.w.sq, y.w.sq, 1e-9);
    const par1 = equalSlopes(A, B, D, C), par2 = equalSlopes(B, C, A, D);
    const pgram = par1 && par2, allSides = sides.every(s => equal(s, sides[0])), sameDiag = equal(diagonals[0], diagonals[1]);
    const kind = pgram && allSides && sameDiag ? "square" : pgram && allSides ? "rhombus" : pgram && sameDiag ? "rectangle" : pgram ? "parallelogram" : par1 || par2 ? "trapezium" : "plain";
    const holds = { ask: true, parallelogram: pgram, rectangle: pgram && sameDiag, rhombus: pgram && allSides, square: kind === "square", trapezium: par1 || par2 }[v.claim];
    if (!holds) L.wrong(T`These points form ${I.t(KINDS4[kind])}, so the statement in the question is not true.`);
    /* slopes are enough for parallel sides; the rest needs lengths */
    const slopes = v.method === "slope" && (v.claim === "parallelogram" || v.claim === "trapezium" || v.claim === "ask" && (kind === "trapezium" || kind === "plain"));
    const bySlopes = slopes || kind === "trapezium" || kind === "plain";
    const at = graph(L, pts);
    L.poly("quad", pts.map(at), { c: "blue" });
    for (const s of sides) line(L, at, s.p, s.q);
    for (const s of diagonals) line(L, at, s.p, s.q, { c: "mint", dash: true, hidden: true });
    if (!bySlopes) for (const s of sides) label(L, at, "l" + s.n, s.p, s.q, s.w.len.surd ? s.w.len.text : num(s.w.len.value), { hidden: true, away: at(pts.find(p => p !== s.p && p !== s.q)) });
    for (const p of pts) plot(L, at, p);
    L.question = [T`The vertices of □${quad}, in order, are ${A.label}, ${B.label}, ${C.label} and ${D.label}.`, T`Find the type of the quadrilateral.`];
    given(L, pts);
    if (bySlopes) {
      L.chips = [T`Slope of a line`];
      slopeFormula(L);
      const list = sides.map(s => ({ s, m: slopeOf(slopeName(s.n), s.p, s.q) }));
      for (const x of list) L.beat({ title: T`Slope of side ${x.s.n}`, m: x.m.lines, w: T`Use the two ends of this side.`, hot: [x.s.n] });
      const [ab, bc, cd, da] = list;
      L.beat({ title: T`Compare opposite sides`, key: true, m: [`${ab.m.text} ${par1 ? "=" : "≠"} ${cd.m.text}  (${ab.s.n}, ${cd.s.n})`, `${bc.m.text} ${par2 ? "=" : "≠"} ${da.m.text}  (${bc.s.n}, ${da.s.n})`], w: pgram ? T`Both pairs of opposite sides are parallel.` : par1 || par2 ? T`Only one pair of opposite sides is parallel.` : T`Neither pair of opposite sides is parallel.`, hot: sides.map(s => s.n) });
    } else {
      L.chips = [T`Distance formula`];
      formulaBeat(L);
      for (const s of sides) L.beat({ title: T`Find side ${s.n}`, m: s.w.lines, w: T`Use the distance formula for ${s.n}.`, on: ["l" + s.n], hot: [s.n, "l" + s.n] });
      for (const s of diagonals) L.beat({ title: T`Find diagonal ${s.n}`, m: s.w.lines, w: T`The diagonals tell a rectangle from other parallelograms.`, on: [s.n], hot: [s.n] });
      const [ab, bc, cd, da] = sides, [d1, d2] = diagonals;
      const lines = allSides ? [`${ab.n} = ${bc.n} = ${cd.n} = ${da.n}`] : [`${ab.n} = ${cd.n}`, `${bc.n} = ${da.n}`];
      lines.push(`${d1.n} ${sameDiag ? "=" : "≠"} ${d2.n}`);
      const why = kind === "square" ? T`All sides are equal and the diagonals are equal.` : kind === "rhombus" ? T`All sides are equal but the diagonals are not.` : kind === "rectangle" ? T`Opposite sides are equal and the diagonals are equal.` : T`Opposite sides are equal but the diagonals are not.`;
      L.beat({ title: T`Compare sides and diagonals`, key: true, m: lines, w: why, hot: sides.map(s => s.n) });
    }
    const asked = v.claim !== "ask" && v.claim !== kind;
    L.answers.push(T`□${quad} is ${I.t(KINDS4[asked ? v.claim : kind])}.`);
    if (asked) L.answers.push(T`In fact it is ${I.t(KINDS4[kind])}.`);
    answerBeat(L, sides.map(s => s.n));
    L.check("figure", dist(at(A), at(B)) / at.k, sides[0].w.len.value, 1e-9);
    if (pgram) L.check("diagonals bisect", Math.hypot(A.x + C.x - B.x - D.x, A.y + C.y - B.y - D.y), 0, 1e-7 * Math.max(1, sides[0].w.len.value));
  }
});

def({
  id: "fourth-vertex", chapter, name: T`Fourth vertex of a parallelogram`,
  fields: [...XY(1, "a", 1, 2), ...XY(2, "b", 5, 3), ...XY(3, "c", 6, 6),
    Nm("a", T`First vertex`, "A"), Nm("b", T`Second vertex`, "B"), Nm("c", T`Third vertex`, "C"), Nm("d", T`Fourth vertex`, "D")],
  build(L, v) {
    const A = point(v, v.a, "x1", "y1"), B = point(v, v.b, "x2", "y2"), C = point(v, v.c, "x3", "y3"), quad = v.a + v.b + v.c + v.d;
    distinct(L, [A, B, C]);
    if (inLine(A, B, C)) L.wrong(T`${v.a}, ${v.b} and ${v.c} lie on one line, so they cannot be corners of a parallelogram.`);
    const D = made(v.d, A.x + C.x - B.x, A.y + C.y - B.y), M = average("M", [A, C]);
    const at = graph(L, [A, B, C, D]);
    const AC = v.a + v.c, BD = v.b + v.d;
    L.poly("quad", [at(A), at(B), at(C), at(D)], { c: "blue", hidden: true });
    line(L, at, A, B); line(L, at, B, C); line(L, at, C, D, { hidden: true }); line(L, at, A, D, { hidden: true });
    L.seg(AC, at(A), at(C), { c: "mint", dash: true, hidden: true }); L.seg(BD, at(B), at(D), { c: "mint", dash: true, hidden: true });
    plot(L, at, A); plot(L, at, B); plot(L, at, C); L.pt(D.name, at(D), { name: D.label, hidden: true });
    if (![v.a, v.b, v.c, v.d].includes("M")) L.pt("M", at(M), { hidden: true });
    L.question = [T`${A.label}, ${B.label} and ${C.label} are three vertices of parallelogram ${quad}.`, T`Find the fourth vertex ${v.d}.`];
    L.chips = [T`Midpoint formula`];
    given(L, [A, B, C], [], T`In ${quad} the vertices are taken in order, so ${AC} and ${BD} are the diagonals.`);
    L.beat({ kind: "theorem", title: T`Diagonals of a parallelogram`, m: T`midpoint of ${AC} = midpoint of ${BD}`, r: T`property of a parallelogram`, w: T`The diagonals of a parallelogram bisect each other.`, on: [AC], hot: [AC] });
    L.beat({ title: T`Midpoint of ${AC}`, m: [`x = (${sumText([A.tx, C.tx])}) ÷ 2 ${eq(M.x)} ${M.tx}`, `y = (${sumText([A.ty, C.ty])}) ÷ 2 ${eq(M.y)} ${M.ty}`], w: T`Both ends of this diagonal are known.`, on: L.ids.has("pM") ? ["pM"] : [], hot: [AC] });
    for (const c of ["x", "y"]) L.beat({ title: T`Find ${c} of ${v.d}`, key: c === "y", m: [`(${c}₄ + ${wrap(B["t" + c])}) ÷ 2 = ${M["t" + c]}`, `${c}₄ = 2 × ${wrap(M["t" + c])} − ${wrap(B["t" + c])}`, `${c}₄ ${eq(D[c])} ${D["t" + c]}`], w: T`The midpoint of ${BD} is the same point.`, on: c === "y" ? ["p" + v.d, BD, v.c + v.d, v.a + v.d, "quad"] : [], hot: c === "y" ? ["p" + v.d] : [AC] });
    L.answers.push(D.label);
    answerBeat(L, ["p" + v.d]);
    L.check("opposite sides", Math.sqrt(sqDist(A, B)), Math.sqrt(sqDist(D, C)), 1e-7);
    L.check("other sides", Math.sqrt(sqDist(B, C)), Math.sqrt(sqDist(A, D)), 1e-7);
  }
});

/* ---------- midpoint and section ---------- */
const average = (name, pts) => made(name, pts.reduce((s, p) => s + p.x, 0) / pts.length, pts.reduce((s, p) => s + p.y, 0) / pts.length);
const sumText = list => list.map((t, i) => i ? wrap(t) : t).join(" + ");

def({
  id: "midpoint", chapter, name: T`Midpoint of a segment`,
  fields: [
    S("find", T`Find`, "mid", [["mid", T`The midpoint`], ["end", T`The other end, from the midpoint`]]),
    ...XY(1, "a", 22, 20), ...XY(2, "b", 0, 16, { show: v => v.find === "mid" }),
    ...["x", "y"].map((c, i) => F(c + "m", c === "x" ? T`x of {m}` : T`y of {m}`, [11, 18][i], { signed: true, show: v => v.find === "end" })),
    Nm("a", T`One end`, "A"), Nm("b", T`Other end`, "B"), Nm("m", T`Midpoint`, "M")
  ],
  build(L, v) {
    const end = v.find === "end", A = point(v, v.a, "x1", "y1"), AB = v.a + v.b;
    const M = end ? point(v, v.m, "xm", "ym") : average(v.m, [A, point(v, v.b, "x2", "y2")]);
    const B = end ? made(v.b, 2 * M.x - A.x, 2 * M.y - A.y) : point(v, v.b, "x2", "y2");
    distinct(L, [A, B]);
    const at = graph(L, [A, B]);
    const unknown = end ? B : M;
    L.seg(AB, at(A), at(B), { c: "blue", hidden: end });
    L.tick("t1", at(A), at(M), 1, { hidden: true }); L.tick("t2", at(M), at(B), 1, { hidden: true });
    plot(L, at, A); plot(L, at, end ? M : B); L.pt(unknown.name, at(unknown), { name: unknown.label, hidden: true });
    L.question = end ? [T`${M.label} is the midpoint of seg ${AB} and ${A.label} is one end.`, T`Find ${v.b}.`] : [T`Find the coordinates of the midpoint of the segment joining ${A.label} and ${B.label}.`];
    L.chips = [T`Midpoint formula`];
    given(L, end ? [A, M] : [A, B], [], undefined);
    L.beat({ kind: "theorem", title: T`Midpoint formula`, m: ["x = (x₁ + x₂) ÷ 2", "y = (y₁ + y₂) ÷ 2"], r: T`midpoint formula`, w: T`The midpoint lies halfway, so its coordinates are the averages of the ends.` });
    if (end) {
      L.beat({ title: T`Find x of ${v.b}`, m: [`${M.tx} = (${A.tx} + x₂) ÷ 2`, `x₂ = 2 × ${wrap(M.tx)} − ${wrap(A.tx)}`, `x₂ ${eq(B.x)} ${B.tx}`], w: T`Put the known values in the formula and solve for x₂.` });
      L.beat({ title: T`Find y of ${v.b}`, key: true, m: [`${M.ty} = (${A.ty} + y₂) ÷ 2`, `y₂ = 2 × ${wrap(M.ty)} − ${wrap(A.ty)}`, `y₂ ${eq(B.y)} ${B.ty}`], w: T`Do the same for y.`, on: [AB, "p" + v.b, "t1", "t2"], hot: ["p" + v.b, AB] });
      L.answers.push(B.label);
    } else {
      L.beat({ title: T`Find x`, m: [`x = (${sumText([A.tx, B.tx])}) ÷ 2`, `x ${eq(M.x)} ${M.tx}`], w: T`Add the two x coordinates and halve.`, hot: [AB] });
      L.beat({ title: T`Find y`, key: true, m: [`y = (${sumText([A.ty, B.ty])}) ÷ 2`, `y ${eq(M.y)} ${M.ty}`], w: T`Add the two y coordinates and halve.`, on: ["p" + v.m, "t1", "t2"], hot: ["p" + v.m, AB] });
      L.answers.push(M.label);
    }
    answerBeat(L, ["p" + unknown.name]);
    L.check("halfway", Math.sqrt(sqDist(A, M)), Math.sqrt(sqDist(M, B)), 1e-7);
  }
});

/* "3 : 4" from the numbers, and the ratio a number stands for */
const ratioText = (m, n) => `${sh(m)} : ${sh(n)}`;
function asRatio(k) {
  const f = fraction(k);
  return f ? [f[0], f[1]] : [+num(k).replace("−", "-"), 1];
}
const SECTION = ["x = (m·x₂ + n·x₁) ÷ (m + n)", "y = (m·y₂ + n·y₁) ÷ (m + n)"];
const sectionBeat = (L, PAB) => L.beat({ kind: "theorem", title: T`Section formula`, m: SECTION, r: T`section formula`, w: T`A point dividing ${PAB} in the ratio m : n is nearer to the end with the smaller share.` });

def({
  id: "section", chapter, name: T`Point dividing a segment in a ratio (section formula)`,
  fields: [
    S("find", T`Find`, "p", [["p", T`The dividing point`], ["b", T`The second end`], ["a", T`The first end`]]),
    ...XY(1, "a", -1, 7, { show: v => v.find !== "a" }), ...XY(2, "b", 4, -3, { show: v => v.find !== "b" }),
    ...["x", "y"].map((c, i) => F(c + "p", c === "x" ? T`x of {p}` : T`y of {p}`, [1, 3][i], { signed: true, show: v => v.find !== "p" })),
    F("m", T`Ratio: first part`, 2), F("n", T`Ratio: second part`, 3),
    Nm("a", T`First end`, "A"), Nm("b", T`Second end`, "B"), Nm("p", T`Dividing point`, "P")
  ],
  build(L, v) {
    const { find, m, n } = v, mt = val(v, "m"), nt = val(v, "n"), AB = v.a + v.b;
    let A, B, P;
    if (find === "p") {
      A = point(v, v.a, "x1", "y1"); B = point(v, v.b, "x2", "y2");
      P = made(v.p, (m * B.x + n * A.x) / (m + n), (m * B.y + n * A.y) / (m + n));
    } else {
      P = point(v, v.p, "xp", "yp");
      if (find === "b") { A = point(v, v.a, "x1", "y1"); B = made(v.b, ((m + n) * P.x - n * A.x) / m, ((m + n) * P.y - n * A.y) / m); }
      else { B = point(v, v.b, "x2", "y2"); A = made(v.a, ((m + n) * P.x - m * B.x) / n, ((m + n) * P.y - m * B.y) / n); }
    }
    distinct(L, [A, B]);
    const unknown = find === "p" ? P : find === "b" ? B : A;
    const at = graph(L, [A, B, P]);
    L.seg(AB, at(A), at(B), { c: "blue", hidden: find !== "p" });
    label(L, at, "lm", A, P, mt, { c: "gold", hidden: true }); label(L, at, "ln", P, B, nt, { c: "violet", hidden: true });
    for (const p of [A, P, B]) L.pt(p.name, at(p), { name: p.label, hidden: p === unknown });
    const knownEnd = find === "b" ? A : B;
    L.question = find === "p" ? [T`Find the coordinates of point ${v.p} which divides seg ${AB} joining ${A.label} and ${B.label} in the ratio ${mt} : ${nt}.`]
      : [T`${P.label} divides seg ${AB} in the ratio ${mt} : ${nt}, and ${knownEnd.label} is one end.`, T`Find ${unknown.name}.`];
    L.chips = [T`Section formula`];
    given(L, find === "p" ? [A, B] : [P, knownEnd], [`${v.a}${v.p} : ${v.p}${v.b} = ${mt} : ${nt}`]);
    sectionBeat(L, AB);
    const on = ["lm", "ln", "p" + unknown.name, AB];
    if (find === "p") {
      L.beat({ title: T`Find x`, m: [`x = (${wrap(mt)} × ${wrap(B.tx)} + ${wrap(nt)} × ${wrap(A.tx)}) ÷ (${mt} + ${nt})`, `x ${rough(m * B.x + n * A.x) ? "≈" : "="} ${sh(m * B.x + n * A.x)} ÷ ${sh(m + n)}`, `x ${eq(P.x)} ${P.tx}`], w: T`Here m = ${mt} belongs to the second end ${v.b}, and n = ${nt} to the first end ${v.a}.`, hot: [AB] });
      L.beat({ title: T`Find y`, key: true, m: [`y = (${wrap(mt)} × ${wrap(B.ty)} + ${wrap(nt)} × ${wrap(A.ty)}) ÷ (${mt} + ${nt})`, `y ${rough(m * B.y + n * A.y) ? "≈" : "="} ${sh(m * B.y + n * A.y)} ÷ ${sh(m + n)}`, `y ${eq(P.y)} ${P.ty}`], w: T`Use the y coordinates in the same way.`, on, hot: ["p" + v.p, "lm", "ln"] });
    } else {
      const other = find === "b" ? A : B, share = find === "b" ? mt : nt, weight = find === "b" ? nt : mt, sub = find === "b" ? "₂" : "₁";
      for (const c of ["x", "y"]) {
        const formula = find === "b" ? `(${wrap(mt)} × ${c}${sub} + ${wrap(nt)} × ${wrap(other["t" + c])}) ÷ (${mt} + ${nt})` : `(${wrap(mt)} × ${wrap(other["t" + c])} + ${wrap(nt)} × ${c}${sub}) ÷ (${mt} + ${nt})`;
        L.beat({ title: T`Find ${c} of ${unknown.name}`, key: c === "y", m: [`${P["t" + c]} = ${formula}`, `${wrap(share)} × ${c}${sub} = ${wrap(P["t" + c])} × ${sh(m + n)} − ${wrap(weight)} × ${wrap(other["t" + c])}`, `${c}${sub} ${eq(unknown[c])} ${unknown["t" + c]}`], w: T`Put in the known values and solve for ${c}${sub}.`, on: c === "y" ? on : [], hot: c === "y" ? ["p" + unknown.name, AB] : ["p" + v.p] });
      }
    }
    L.answers.push(unknown.label);
    answerBeat(L, ["p" + unknown.name]);
    L.check("ratio", Math.sqrt(sqDist(A, P)) * n, Math.sqrt(sqDist(P, B)) * m, 1e-7);
    L.check("on the segment", Math.sqrt(sqDist(A, P)) + Math.sqrt(sqDist(P, B)), Math.sqrt(sqDist(A, B)), 1e-7);
  }
});

def({
  id: "ratio", chapter, name: T`Ratio in which a point divides a segment`,
  fields: [
    S("unknown", T`Unknown coordinate of {p}`, "none", [["none", T`None`], ["x", T`x of {p}`], ["y", T`y of {p}`]]),
    ...XY(1, "a", 8, 9), ...XY(2, "b", 1, 2),
    ...["x", "y"].map((c, i) => F(c + "p", c === "x" ? T`x of {p}` : T`y of {p}`, [6, 7][i], { signed: true, show: v => v.unknown !== c })),
    Nm("a", T`First end`, "A"), Nm("b", T`Second end`, "B"), Nm("p", T`Dividing point`, "P")
  ],
  build(L, v) {
    const A = point(v, v.a, "x1", "y1"), B = point(v, v.b, "x2", "y2"), AB = v.a + v.b, u = v.unknown, sym = v.sym || "k";
    distinct(L, [A, B]);
    /* the ratio comes from a coordinate that is known and actually changes along the segment */
    const c = u === "x" ? "y" : u === "y" ? "x" : Math.abs(B.x - A.x) >= Math.abs(B.y - A.y) ? "x" : "y";
    const pc = v[c + "p"], a = A[c], b = B[c];
    if (near(a, b, 1e-12)) {
      if (!near(pc, a, 1e-9)) L.wrong(T`${v.p} does not lie on seg ${AB}.`);
      L.cannot(T`The given coordinate is the same all along seg ${AB}, so the ratio cannot be found from it.`);
    }
    const k = (pc - a) / (b - pc);
    if (!(k > 1e-9) || !Number.isFinite(k)) L.wrong(T`${v.p} does not lie between ${v.a} and ${v.b}, so it does not divide seg ${AB}.`);
    const o = c === "x" ? "y" : "x", other = (k * B[o] + A[o]) / (k + 1);
    if (u === "none" && !near(other, v[o + "p"], 1e-7)) L.wrong(T`${v.p} does not lie on seg ${AB}.`);
    const P = made(v.p, c === "x" ? pc : other, c === "x" ? other : pc);
    P.tx = u === "x" ? P.tx : val(v, "xp"); P.ty = u === "y" ? P.ty : val(v, "yp");
    P.label = `${v.p}(${P.tx}, ${P.ty})`;
    const asked = u === "x" ? `${v.p}(${sym}, ${P.ty})` : u === "y" ? `${v.p}(${P.tx}, ${sym})` : P.label;
    const [m, n] = asRatio(k), whole = !!fraction(k);
    const at = graph(L, [A, B, P]);
    line(L, at, A, B);
    label(L, at, "lm", A, P, sh(m), { c: "gold", hidden: true }); label(L, at, "ln", P, B, sh(n), { c: "violet", hidden: true });
    plot(L, at, A); plot(L, at, B); L.pt(P.name, at(P), { name: P.label, hidden: u !== "none" });
    L.question = [T`In what ratio does ${asked} divide seg ${AB} joining ${A.label} and ${B.label}?`, ...(u === "none" ? [] : [T`Also find ${sym}.`])];
    L.chips = [T`Section formula`];
    given(L, [A, B], [asked]);
    sectionBeat(L, AB);
    L.beat({ title: T`Let the ratio be m : n`, m: [`${P["t" + c]} = (m × ${wrap(B["t" + c])} + n × ${wrap(A["t" + c])}) ÷ (m + n)`], w: T`The ${c} coordinate of ${v.p} is known, so use it.`, hot: [AB] });
    L.beat({ title: T`Solve for m : n`, key: true, m: [`${wrap(P["t" + c])}(m + n) = ${sh(b)}m + ${wrap(sh(a))}n`, `${sh(pc - b)}m = ${sh(a - pc)}n`, `m : n ${whole ? "=" : "≈"} ${ratioText(m, n)}`], w: T`Collect the m terms on one side and the n terms on the other.`, on: ["lm", "ln"], hot: ["lm", "ln"] });
    if (u !== "none") L.beat({ title: T`Find ${sym}`, key: true, m: [`${sym} = (${sh(m)} × ${wrap(B["t" + o])} + ${sh(n)} × ${wrap(A["t" + o])}) ÷ (${sh(m)} + ${sh(n)})`, `${sym} ${eq(other)} ${sh(other)}`], w: T`Use the same ratio for the other coordinate.`, on: ["p" + v.p], hot: ["p" + v.p] });
    L.answers.push(`${v.a}${v.p} : ${v.p}${v.b} ${whole ? "=" : "≈"} ${ratioText(m, n)}`);
    if (u !== "none") L.answers.push(`${sym} ${eq(other)} ${sh(other)}`);
    answerBeat(L, ["p" + v.p]);
    L.check("ratio", Math.sqrt(sqDist(A, P)) / Math.sqrt(sqDist(P, B)), k, 1e-6);
  }
});

def({
  id: "axis-ratio", chapter, name: T`Ratio in which an axis divides a segment`,
  fields: [
    S("axis", T`The axis`, "x", [["x", T`X-axis`], ["y", T`Y-axis`]]),
    ...XY(1, "a", 2, -4), ...XY(2, "b", 5, 6), Nm("a", T`First end`, "A"), Nm("b", T`Second end`, "B"), Nm("p", T`Point on the axis`, "P")
  ],
  build(L, v) {
    const A = point(v, v.a, "x1", "y1"), B = point(v, v.b, "x2", "y2"), AB = v.a + v.b, onX = v.axis === "x";
    distinct(L, [A, B]);
    const c = onX ? "y" : "x", o = onX ? "x" : "y", a = A[c], b = B[c], axis = onX ? T`X-axis` : T`Y-axis`;
    if (near(a, 0, 1e-12) || near(b, 0, 1e-12)) L.cannot(T`One end of seg ${AB} lies on the ${axis}, so the axis does not divide the segment into two parts.`);
    if (a * b > 0) L.wrong(T`${v.a} and ${v.b} are on the same side of the ${axis}, so the ${axis} does not cut seg ${AB}.`);
    const k = -a / b, other = (k * B[o] + A[o]) / (k + 1);
    const P = onX ? made(v.p, other, 0) : made(v.p, 0, other), [m, n] = asRatio(k), whole = !!fraction(k);
    const at = graph(L, [A, B, P]);
    line(L, at, A, B);
    label(L, at, "lm", A, P, sh(m), { c: "gold", hidden: true }); label(L, at, "ln", P, B, sh(n), { c: "violet", hidden: true });
    plot(L, at, A); plot(L, at, B); L.pt(P.name, at(P), { name: P.label, hidden: true });
    L.question = [onX ? T`Find the ratio in which the X-axis divides the segment joining ${A.label} and ${B.label}.` : T`Find the ratio in which the Y-axis divides the segment joining ${A.label} and ${B.label}.`, T`Also find the point of division.`];
    L.chips = [T`Section formula`];
    given(L, [A, B]);
    L.beat({ title: T`Name the point on the axis`, m: onX ? `${v.p}(x, 0)` : `${v.p}(0, y)`, w: onX ? T`Every point on the X-axis has y = 0.` : T`Every point on the Y-axis has x = 0.`, hot: [AB] });
    sectionBeat(L, AB);
    L.beat({ title: T`Find the ratio`, key: true, m: [`0 = (m × ${wrap(B["t" + c])} + n × ${wrap(A["t" + c])}) ÷ (m + n)`, `${wrap(B["t" + c])}m = ${sh(-a)}n`, `m : n ${whole ? "=" : "≈"} ${ratioText(m, n)}`], w: T`The fraction is 0 only when its top is 0.`, on: ["p" + v.p, "lm", "ln"], hot: ["p" + v.p] });
    L.beat({ title: T`Find ${o} of ${v.p}`, key: true, m: [`${o} = (${sh(m)} × ${wrap(B["t" + o])} + ${sh(n)} × ${wrap(A["t" + o])}) ÷ (${sh(m)} + ${sh(n)})`, `${o} ${eq(other)} ${sh(other)}`], w: T`Use the same ratio for the other coordinate.`, hot: ["p" + v.p] });
    L.answers.push(`${v.a}${v.p} : ${v.p}${v.b} ${whole ? "=" : "≈"} ${ratioText(m, n)}`, P.label);
    answerBeat(L, ["p" + v.p]);
    L.check("on the segment", Math.sqrt(sqDist(A, P)) + Math.sqrt(sqDist(P, B)), Math.sqrt(sqDist(A, B)), 1e-7);
    L.check("ratio", Math.sqrt(sqDist(A, P)) / Math.sqrt(sqDist(P, B)), k, 1e-6);
  }
});

def({
  id: "equal-parts", chapter, name: T`Points dividing a segment into equal parts`,
  fields: [
    F("parts", T`Number of equal parts`, 3, { type: "whole", max: 6 }),
    ...XY(1, "a", -14, -10), ...XY(2, "b", 6, -2), Nm("a", T`First end`, "A"), Nm("b", T`Second end`, "B"), Nm("p", T`Name of the first point`, "P")
  ],
  build(L, v) {
    const A = point(v, v.a, "x1", "y1"), B = point(v, v.b, "x2", "y2"), AB = v.a + v.b, n = v.parts;
    distinct(L, [A, B]);
    if (n < 2) L.cannot(T`A segment is divided into at least 2 equal parts.`);
    /* the points are named onwards from the first letter, leaving out the letters of the ends */
    const names = [];
    for (const ch of v.p + "PQRSTUVWXYZCDEFGHJKLMN") if (names.length < n - 1 && ch !== v.a && ch !== v.b && !names.includes(ch)) names.push(ch);
    const pts = names.map((name, i) => made(name, ((i + 1) * B.x + (n - i - 1) * A.x) / n, ((i + 1) * B.y + (n - i - 1) * A.y) / n));
    const at = graph(L, [A, B]);
    line(L, at, A, B);
    const chain = [A, ...pts, B];
    for (let i = 0; i < n; i++) L.tick("t" + i, at(chain[i]), at(chain[i + 1]), 1, { hidden: true });
    plot(L, at, A); plot(L, at, B);
    for (const p of pts) L.pt(p.name, at(p), { name: p.label, hidden: true });
    L.question = [n === 3 ? T`Find the coordinates of the points of trisection of seg ${AB} joining ${A.label} and ${B.label}.` : T`Find the points which divide seg ${AB} joining ${A.label} and ${B.label} into ${n} equal parts.`];
    L.chips = [T`Section formula`];
    given(L, [A, B]);
    sectionBeat(L, AB);
    pts.forEach((P, i) => {
      const m = i + 1, k = n - m;
      L.beat({ title: T`Find ${P.name}`, key: true, m: [`${v.a}${P.name} : ${P.name}${v.b} = ${m} : ${k}`, `x = (${m} × ${wrap(B.tx)} + ${k} × ${wrap(A.tx)}) ÷ ${n} ${eq(P.x)} ${P.tx}`, `y = (${m} × ${wrap(B.ty)} + ${k} × ${wrap(A.ty)}) ÷ ${n} ${eq(P.y)} ${P.ty}`], w: T`${P.name} is at the end of ${m} of the ${n} equal parts from ${v.a}.`, on: ["p" + P.name, ...(i === pts.length - 1 ? chain.slice(1).map((_, j) => "t" + j) : [])], hot: ["p" + P.name] });
      L.check("part " + m, Math.sqrt(sqDist(A, P)) * n, Math.sqrt(sqDist(A, B)) * m, 1e-7);
    });
    L.answers.push(...pts.map(p => p.label));
    answerBeat(L, pts.map(p => "p" + p.name));
  }
});

/* ---------- centroid and medians ---------- */
def({
  id: "centroid", chapter, name: T`Centroid of a triangle`,
  fields: [
    S("find", T`Find`, "g", [["g", T`The centroid`], ["c", T`The third vertex, from the centroid`]]),
    ...XY(1, "a", 4, 7), ...XY(2, "b", 8, 4), ...XY(3, "c", 7, 11, { show: v => v.find === "g" }),
    ...["x", "y"].map((ch, i) => F(ch + "g", ch === "x" ? T`x of {g}` : T`y of {g}`, [6, 7][i], { signed: true, show: v => v.find === "c" })),
    Nm("a", T`First vertex`, "A"), Nm("b", T`Second vertex`, "B"), Nm("c", T`Third vertex`, "C"), Nm("g", T`Centroid`, "G")
  ],
  build(L, v) {
    const back = v.find === "c", A = point(v, v.a, "x1", "y1"), B = point(v, v.b, "x2", "y2"), tri = v.a + v.b + v.c;
    const G = back ? point(v, v.g, "xg", "yg") : null, C = back ? made(v.c, 3 * G.x - A.x - B.x, 3 * G.y - A.y - B.y) : point(v, v.c, "x3", "y3");
    const O = G || average(v.g, [A, B, C]);
    distinct(L, [A, B, C]);
    if (inLine(A, B, C)) L.wrong(T`${v.a}, ${v.b} and ${v.c} lie on one line, so they do not form a triangle.`);
    const at = graph(L, [A, B, C]);
    L.poly("tri", [at(A), at(B), at(C)], { c: "blue", hidden: back });
    line(L, at, A, B); line(L, at, B, C, { hidden: back }); line(L, at, A, C, { hidden: back });
    const mids = [average("m1", [B, C]), average("m2", [A, C]), average("m3", [A, B])];
    [A, B, C].forEach((p, i) => L.seg("med" + i, at(p), at(mids[i]), { c: "mint", dash: true, hidden: true }));
    plot(L, at, A); plot(L, at, B);
    L.pt(C.name, at(C), { name: C.label, hidden: back });
    L.pt(O.name, at(O), { name: O.label, hidden: !back });
    L.question = back ? [T`${O.label} is the centroid of Δ${tri}, with ${A.label} and ${B.label}.`, T`Find ${v.c}.`] : [T`Find the centroid of the triangle whose vertices are ${A.label}, ${B.label} and ${C.label}.`];
    L.chips = [T`Centroid formula`];
    given(L, back ? [A, B, O] : [A, B, C]);
    L.beat({ kind: "theorem", title: T`Centroid formula`, m: ["x = (x₁ + x₂ + x₃) ÷ 3", "y = (y₁ + y₂ + y₃) ÷ 3"], r: T`centroid formula`, w: T`The centroid is the point where the three medians meet.` });
    const meds = ["med0", "med1", "med2"];
    if (back) {
      for (const c of ["x", "y"]) L.beat({ title: T`Find ${c} of ${v.c}`, key: c === "y", m: [`${O["t" + c]} = (${sumText([A["t" + c], B["t" + c]])} + ${c}₃) ÷ 3`, `${c}₃ = 3 × ${wrap(O["t" + c])} − ${wrap(A["t" + c])} − ${wrap(B["t" + c])}`, `${c}₃ ${eq(C[c])} ${C["t" + c]}`], w: T`Put in the known values and solve for ${c}₃.`, on: c === "y" ? ["p" + v.c, "tri", v.b + v.c, v.a + v.c, ...meds] : [], hot: c === "y" ? ["p" + v.c] : ["p" + O.name] });
      L.answers.push(C.label);
    } else {
      L.beat({ title: T`Find x`, m: [`x = (${sumText([A.tx, B.tx, C.tx])}) ÷ 3`, `x ${eq(O.x)} ${O.tx}`], w: T`Add the three x coordinates and divide by 3.`, hot: ["tri"] });
      L.beat({ title: T`Find y`, key: true, m: [`y = (${sumText([A.ty, B.ty, C.ty])}) ÷ 3`, `y ${eq(O.y)} ${O.ty}`], w: T`Add the three y coordinates and divide by 3.`, on: [...meds, "p" + O.name], hot: ["p" + O.name, ...meds] });
      L.answers.push(O.label);
    }
    answerBeat(L, ["p" + (back ? v.c : O.name)]);
    /* the centroid is two thirds of the way down a median */
    L.check("median", O.x, A.x + (mids[0].x - A.x) * 2 / 3, 1e-7);
    L.check("median y", O.y, A.y + (mids[0].y - A.y) * 2 / 3, 1e-7);
  }
});

def({
  id: "centroid-k", chapter, name: T`Unknown coordinates from the centroid`,
  fields: [
    S("ux", T`Unknown x coordinate`, "x1", [["none", T`None`], ["x1", T`x of {a}`], ["x2", T`x of {b}`], ["x3", T`x of {c}`]]),
    S("uy", T`Unknown y coordinate`, "y3", [["none", T`None`], ["y1", T`y of {a}`], ["y2", T`y of {b}`], ["y3", T`y of {c}`]]),
    ...[["1", "a", -2, -6], ["2", "b", -2, 3], ["3", "c", 4, 3]].flatMap(([i, n, x, y]) => [F("x" + i, T`x of {${n}}`, x, { signed: true, show: v => v.ux !== "x" + i }), F("y" + i, T`y of {${n}}`, y, { signed: true, show: v => v.uy !== "y" + i })]),
    F("xg", T`x of {g}`, 0, { signed: true }), F("yg", T`y of {g}`, 0, { signed: true }),
    Nm("a", T`First vertex`, "A"), Nm("b", T`Second vertex`, "B"), Nm("c", T`Third vertex`, "C"), Nm("g", T`Centroid`, "G")
  ],
  build(L, v) {
    const tri = v.a + v.b + v.c, G = point(v, v.g, "xg", "yg"), syms = { x: v.sx || "h", y: v.sy || "k" }, solved = {};
    if (v.ux === "none" && v.uy === "none") L.cannot(T`Choose the coordinate that is not known.`);
    const corner = [v.a, v.b, v.c].map((name, i) => ({ name, i: i + 1 }));
    for (const c of ["x", "y"]) {
      const u = v["u" + c], others = corner.filter(p => u !== c + p.i);
      const total = others.reduce((s, p) => s + v[c + p.i], 0);
      if (u === "none") { if (!near(total / 3, G[c], 1e-7)) L.wrong(T`${v.g} is not the centroid: the known coordinate does not match.`); }
      else solved[c] = 3 * G[c] - total;
    }
    const pts = corner.map(p => {
      const get = c => v["u" + c] === c + p.i ? { value: solved[c], known: syms[c], found: sh(solved[c]) } : { value: v[c + p.i], known: val(v, c + p.i), found: val(v, c + p.i) };
      const x = get("x"), y = get("y");
      return { name: p.name, x: x.value, y: y.value, tx: x.found, ty: y.found, given: `${p.name}(${x.known}, ${y.known})`, label: `${p.name}(${x.found}, ${y.found})`, open: v.ux === "x" + p.i || v.uy === "y" + p.i };
    });
    const [A, B, C] = pts;
    distinct(L, pts);
    if (inLine(A, B, C)) L.wrong(T`With these values the three points lie on one line, so they do not form a triangle.`);
    const at = graph(L, [...pts, G]);
    L.poly("tri", pts.map(at), { c: "blue", hidden: true });
    for (const [p, q] of [[A, B], [B, C], [A, C]]) line(L, at, p, q, { hidden: p.open || q.open });
    for (const p of pts) L.pt(p.name, at(p), { name: p.label, hidden: p.open });
    plot(L, at, G);
    const asked = ["x", "y"].filter(c => v["u" + c] !== "none").map(c => syms[c]);
    L.question = [T`${G.label} is the centroid of Δ${tri}, with vertices ${A.given}, ${B.given} and ${C.given}.`, T`Find ${asked.join(", ")}.`];
    L.chips = [T`Centroid formula`];
    L.beat({ kind: "given", title: T`Read the question`, m: [...pts.map(p => p.given), G.label], w: T`Some coordinates are not known.`, hot: ["p" + v.g] });
    L.beat({ kind: "theorem", title: T`Centroid formula`, m: ["x = (x₁ + x₂ + x₃) ÷ 3", "y = (y₁ + y₂ + y₃) ÷ 3"], r: T`centroid formula`, w: T`The centroid is the point where the three medians meet.` });
    const open = pts.filter(p => p.open).map(p => "p" + p.name), sides = [[A, B], [B, C], [A, C]].map(([p, q]) => p.name + q.name);
    const list = ["x", "y"].filter(c => v["u" + c] !== "none");
    list.forEach((c, n) => {
      const sym = syms[c], terms = corner.map(p => v["u" + c] === c + p.i ? sym : val(v, c + p.i));
      const rest = corner.filter(p => v["u" + c] !== c + p.i).map(p => val(v, c + p.i));
      const last = n === list.length - 1;
      L.beat({ title: T`Find ${sym}`, key: true, m: [`${G["t" + c]} = (${sumText(terms)}) ÷ 3`, `${sym} = 3 × ${wrap(G["t" + c])} − ${wrap(rest[0])} − ${wrap(rest[1])}`, `${sym} ${eq(solved[c])} ${sh(solved[c])}`], w: T`Put in the known values and solve for ${sym}.`, on: last ? [...open, ...sides, "tri"] : [], hot: last ? open : ["p" + v.g] });
      L.answers.push(`${sym} ${eq(solved[c])} ${sh(solved[c])}`);
    });
    answerBeat(L, open);
    L.check("centroid x", (A.x + B.x + C.x) / 3, G.x, 1e-7);
    L.check("centroid y", (A.y + B.y + C.y) / 3, G.y, 1e-7);
  }
});

def({
  id: "medians", chapter, name: T`Lengths of the medians`,
  fields: [...XY(1, "a", -1, 1), ...XY(2, "b", 5, -3), ...XY(3, "c", 3, 5),
    S("which", T`Which median`, "all", [["all", T`All three`], ["1", T`From {a}`], ["2", T`From {b}`], ["3", T`From {c}`]]),
    Nm("a", T`First vertex`, "A"), Nm("b", T`Second vertex`, "B"), Nm("c", T`Third vertex`, "C")],
  build(L, v) {
    const A = point(v, v.a, "x1", "y1"), B = point(v, v.b, "x2", "y2"), C = point(v, v.c, "x3", "y3"), tri = v.a + v.b + v.c;
    distinct(L, [A, B, C]);
    if (inLine(A, B, C)) L.wrong(T`${v.a}, ${v.b} and ${v.c} lie on one line, so they do not form a triangle.`);
    const names = ["D", "E", "F", "P", "Q", "R", "S", "T"].filter(n => ![v.a, v.b, v.c].includes(n)).slice(0, 3);
    const only = v.which === "all" ? -1 : +v.which - 1;
    /* the midpoint of one asked median may have a letter of its own */
    if (only >= 0 && v.m && ![v.a, v.b, v.c].includes(v.m)) { const others = names.filter(n => n !== v.m); names.splice(0, 3, ...others.slice(0, 2)); names.splice(only, 0, v.m); }
    const mids = [[B, C], [A, C], [A, B]].map((pair, i) => ({ pair, from: [A, B, C][i], m: average(names[i], pair) })).filter((_, i) => only < 0 || i === only);
    const at = graph(L, [A, B, C]);
    L.poly("tri", [at(A), at(B), at(C)], { c: "blue" });
    line(L, at, A, B); line(L, at, B, C); line(L, at, A, C);
    for (const x of mids) {
      x.n = x.from.name + x.m.name;
      L.seg(x.n, at(x.from), at(x.m), { c: "mint", hidden: true });
      x.w = working(x.n, x.from, x.m);
    }
    plot(L, at, A); plot(L, at, B); plot(L, at, C);
    for (const x of mids) L.pt(x.m.name, at(x.m), { name: x.m.name, hidden: true });
    for (const x of mids) label(L, at, "l" + x.n, x.from, x.m, x.w.len.surd ? x.w.len.text : num(x.w.len.value), { hidden: true });
    L.question = only < 0 ? [T`Find the lengths of the medians of the triangle whose vertices are ${A.label}, ${B.label} and ${C.label}.`]
      : [T`The vertices of Δ${tri} are ${A.label}, ${B.label} and ${C.label}.`, T`Find the length of median ${mids[0].from.name + mids[0].m.name}.`];
    L.chips = [T`Midpoint formula`, T`Distance formula`];
    given(L, [A, B, C]);
    L.beat({ kind: "theorem", title: T`Median`, m: ["x = (x₁ + x₂) ÷ 2", "y = (y₁ + y₂) ÷ 2"], r: T`midpoint formula`, w: T`A median joins a vertex to the midpoint of the opposite side.` });
    for (const x of mids) {
      const [p, q] = x.pair;
      L.beat({ head: T`Median ${x.n}`, title: T`Midpoint of ${p.name + q.name}`, m: [`${x.m.name}((${sumText([p.tx, q.tx])}) ÷ 2, (${sumText([p.ty, q.ty])}) ÷ 2)`, x.m.label], w: T`${x.m.name} is the midpoint of the side opposite ${x.from.name}.`, on: ["p" + x.m.name], hot: ["p" + x.m.name, p.name + q.name] });
      L.beat({ title: T`Length of ${x.n}`, key: true, m: x.w.lines, w: T`Use the distance formula from ${x.from.name} to ${x.m.name}.`, on: [x.n, "l" + x.n], hot: [x.n, "l" + x.n] });
      L.answers.push(is(x.n, x.w.len));
    }
    answerBeat(L, mids.map(x => x.n));
    for (const x of mids) L.check(x.n, dist(at(x.from), at(x.m)) / at.k, x.w.len.value, 1e-9);
  }
});

/* ---------- the circle through three points ---------- */
/* "2x − 3y = 5" with whole numbers reduced */
function equation(a, b, c) {
  if ([a, b, c].every(x => near(x, Math.round(x), 1e-9))) {
    const d = gcd(gcd(Math.round(a), Math.round(b)), Math.round(c)) || 1;
    a /= d; b /= d; c /= d;
  }
  if (a < -1e-9 || near(a, 0, 1e-9) && b < 0) { a = -a; b = -b; c = -c; }
  const term = (k, s, first) => near(k, 0, 1e-9) ? "" : `${first ? (k < 0 ? "−" : "") : k < 0 ? " − " : " + "}${near(Math.abs(k), 1, 1e-9) ? "" : sh(Math.abs(k))}${s}`;
  const x = term(a, "x", true);
  return `${x}${term(b, "y", !x)} = ${sh(near(c, 0, 1e-9) ? 0 : c)}`;
}
def({
  id: "circumcentre", chapter, name: T`Centre and radius of the circle through three points`,
  fields: [...XY(1, "a", 6, -6), ...XY(2, "b", 3, -7), ...XY(3, "c", 3, 3),
    Nm("a", T`First point`, "A"), Nm("b", T`Second point`, "B"), Nm("c", T`Third point`, "C"), Nm("p", T`Centre`, "P")],
  build(L, v) {
    const A = point(v, v.a, "x1", "y1"), B = point(v, v.b, "x2", "y2"), C = point(v, v.c, "x3", "y3");
    distinct(L, [A, B, C]);
    if (inLine(A, B, C)) L.wrong(T`The three points are in one line, so no circle passes through all of them.`);
    const eqn = (p, q) => [2 * (q.x - p.x), 2 * (q.y - p.y), q.x * q.x + q.y * q.y - p.x * p.x - p.y * p.y];
    const [a1, b1, c1] = eqn(A, B), [a2, b2, c2] = eqn(B, C), det = a1 * b2 - a2 * b1;
    const P = made(v.p, (c1 * b2 - c2 * b1) / det, (a1 * c2 - a2 * c1) / det), r = lengthOf(sqDist(P, A));
    if ([A, B, C].some(q => same(P, q))) L.cannot(T`This question cannot be solved with these values.`);
    const rv = Math.sqrt(sqDist(P, A));
    /* a nearly straight set of points makes a circle too large to draw */
    if (rv > 12 * Math.sqrt(Math.max(sqDist(A, B), sqDist(B, C), sqDist(A, C)))) L.cannot(T`The three points are so nearly in one line that the circle is too large to draw.`);
    const at = graph(L, [A, B, C, { x: P.x - rv, y: P.y - rv }, { x: P.x + rv, y: P.y + rv }]);
    L.circle("cir", at(P), rv * at.k, { c: "blue", hidden: true });
    [A, B, C].forEach((q, i) => L.seg("r" + i, at(P), at(q), { c: "mint", hidden: true }));
    label(L, at, "lr", P, A, r.surd ? r.text : num(r.value), { hidden: true });
    plot(L, at, A); plot(L, at, B); plot(L, at, C); L.pt(P.name, at(P), { name: P.label, hidden: true });
    const PA = v.p + v.a, PB = v.p + v.b, PC = v.p + v.c;
    L.question = [T`Find the coordinates of the centre of the circle passing through ${A.label}, ${B.label} and ${C.label}.`, T`Also find its radius.`];
    L.chips = [T`Distance formula`];
    given(L, [A, B, C]);
    L.beat({ title: T`Name the centre`, m: [`${v.p}(x, y)`, `${PA} = ${PB} = ${PC}`], w: T`The centre is the same distance from every point on the circle.` });
    formulaBeat(L);
    const sqOf = q => `(x − ${wrap(q.tx)})² + (y − ${wrap(q.ty)})²`;
    for (const [n1, n2, p, q, coef, nth] of [[PA, PB, A, B, [a1, b1, c1], 1], [PB, PC, B, C, [a2, b2, c2], 2]]) {
      L.beat({ head: nth === 1 ? T`First equation` : T`Second equation`, title: T`Use ${n1} = ${n2}`, m: [`${sqOf(p)} = ${sqOf(q)}`, `${equation(...coef)}   …(${nth})`], w: T`Open the brackets: x² and y² cancel, leaving a simple equation.`, on: ["r" + (nth - 1), "r" + nth], hot: ["r" + (nth - 1), "r" + nth] });
    }
    L.beat({ title: T`Solve the two equations`, key: true, m: [`x ${eq(P.x)} ${P.tx}`, `y ${eq(P.y)} ${P.ty}`], w: T`Solving equations (1) and (2) together gives the centre.`, on: ["p" + v.p], hot: ["p" + v.p] });
    const w = working(`r = ${PA}`, P, A);
    L.beat({ title: T`Find the radius`, key: true, m: w.lines, w: T`The radius is the distance from the centre to any of the three points.`, on: ["cir", "lr"], hot: ["cir", "lr"] });
    L.answers.push(P.label, is("r", r));
    answerBeat(L, ["cir", "p" + v.p]);
    L.check("B on the circle", Math.sqrt(sqDist(P, B)), rv, 1e-6);
    L.check("C on the circle", Math.sqrt(sqDist(P, C)), rv, 1e-6);
  }
});
/* ---------- slopes of all the sides, or of both diagonals ---------- */
def({
  id: "slopes-all", chapter, name: T`Slopes of the sides or diagonals`,
  fields: [S("kind", T`Find the slopes of`, "sides3", [["sides3", T`the sides of a triangle`], ["sides4", T`the sides of a quadrilateral`], ["diagonals", T`the diagonals of a quadrilateral`]]),
    ...XY(1, "a", 1, -1), ...XY(2, "b", 0, 4), ...XY(3, "c", -5, 3), ...XY(4, "d", -3, 3, { show: v => v.kind !== "sides3" }),
    Nm("a", T`First vertex`, "A"), Nm("b", T`Second vertex`, "B"), Nm("c", T`Third vertex`, "C"), Nm("d", T`Fourth vertex`, "D", { show: v => v.kind !== "sides3" })],
  build(L, v) {
    const n = v.kind === "sides3" ? 3 : 4, names = [v.a, v.b, v.c, v.d].slice(0, n);
    const pts = names.map((name, i) => point(v, name, "x" + (i + 1), "y" + (i + 1)));
    distinct(L, pts);
    const pairs = v.kind === "diagonals" ? [[0, 2], [1, 3]] : n === 3 ? [[0, 1], [1, 2], [0, 2]] : [[0, 1], [1, 2], [2, 3], [3, 0]];
    const at = graph(L, pts), figure = names.join("");
    if (v.kind === "diagonals") for (let i = 0; i < 4; i++) line(L, at, pts[i], pts[(i + 1) % 4], { c: "helper" });
    for (const [i, j] of pairs) line(L, at, pts[i], pts[j], v.kind === "diagonals" ? { c: "mint", dash: true } : {});
    for (const p of pts) plot(L, at, p);
    const list = pts.map(p => p.label).join(", ");
    L.question = [v.kind === "diagonals" ? T`Find the slopes of the diagonals of the quadrilateral with vertices ${list}.` : T`Find the slope of each side of ${figure} with vertices ${list}.`];
    L.chips = [T`Slope of a line`];
    given(L, pts);
    slopeFormula(L);
    for (const [i, j] of pairs) {
      const P = pts[i], Q = pts[j], name = P.name + Q.name, s = slopeOf(slopeName(name), P, Q);
      L.beat({ title: T`Slope of line ${name}`, m: s.lines, w: s.value === null ? T`We cannot divide by 0: the line is parallel to the Y-axis, so its slope is not defined.` : T`Use the points ${P.name} and ${Q.name}.`, hot: [name, "p" + P.name, "p" + Q.name] });
      L.answers.push(`${slopeName(name)}: ${s.text}`);
      if (s.value !== null) L.check("slope " + name, (at(Q)[1] - at(P)[1]) / (at(Q)[0] - at(P)[0]), s.value, 1e-7);
      else L.check("vertical " + name, at(Q)[0], at(P)[0], 1e-9);
    }
    answerBeat(L, pairs.map(([i, j]) => pts[i].name + pts[j].name));
  }
});

/* ---------- several angles with the X-axis, one after another ---------- */
def({
  id: "slope-angles", chapter, name: T`Slopes of lines from their angles`,
  fields: [S("count", T`Number of angles`, "3", [["2", "2"], ["3", "3"]]),
    F("a1", T`First angle (°)`, 45, { signed: true }), F("a2", T`Second angle (°)`, 60, { signed: true }), F("a3", T`Third angle (°)`, 90, { signed: true, show: v => v.count === "3" })],
  build(L, v) {
    const angles = [v.a1, v.a2, v.a3].slice(0, +v.count), R_ = 3, ids = [];
    for (const a of angles) if (!(a >= 0 && a < 180)) L.cannot(T`The inclination of a line is from 0° up to, but not including, 180°.`);
    L.axes("axes", -4, 4, -1.5, 4, { step: 1, sx: 1, sy: 1 });
    L.seg("xpos", [0, 0], [3.5, 0], { c: "ink" });
    L.pt("O", [0, 0]);
    L.question = [T`Find the slopes of the lines which make these angles with the positive direction of the X-axis: ${angles.map(a => sh(a) + "°").join(", ")}.`];
    L.chips = [T`Slope of a line`];
    L.beat({ kind: "given", title: T`Read the question`, m: angles.map((a, i) => `θ${"₁₂₃"[i]} = ${sh(a)}°`), w: T`θ is the angle from the positive X-axis to the line, measured anticlockwise.` });
    L.beat({ kind: "theorem", title: T`Slope and inclination`, m: "m = tan θ", w: T`The slope of a line is the tangent ratio of the angle it makes with the positive X-axis.` });
    angles.forEach((a, i) => {
      const id = "line" + i, rad = a * Math.PI / 180, tip = [R_ * Math.cos(rad), R_ * Math.sin(rad)], col = ["blue", "mint", "gold"][i];
      L.seg(id, [-tip[0] * 0.3, -tip[1] * 0.3], tip, { c: col, hidden: true });
      const on = [id];
      if (a > 0.5) { L.ang("th" + i, [0, 0], [1, 0], tip, sh(a) + "°", { radius: 0.6 + 0.35 * i, c: col, hidden: true }); on.push("th" + i); }
      const special = SPECIAL[a], vertical = near(a, 90, 1e-9);
      const text = vertical ? T`not defined` : special !== undefined ? special : num(Math.tan(rad));
      const rel = vertical ? " =" : special !== undefined ? " =" : " ≈";
      L.beat({ title: T`Slope for ${sh(a) + "°"}`, key: true, m: vertical ? [`m = tan 90°`] : [`m = tan ${sh(a)}°`, `m${rel} ${text}`], w: vertical ? T`tan 90° is not defined: the line is parallel to the Y-axis.` : a > 90 ? T`For an obtuse angle, tan θ = −tan (180° − θ).` : special !== undefined ? T`This is a standard value of tan from the table.` : T`This value of tan is taken from a calculator or tables.`, on, hot: on });
      L.answers.push(`${sh(a)}°: m${rel} ${text}`);
      ids.push(id);
    });
    answerBeat(L, ids);
    L.check("angles", angles.length, +v.count, 0);
  }
});

/* ---------- which of four points fits ---------- */
const PICK = { parY: T`seg {a}{b} is parallel to the Y-axis`, parX: T`seg {a}{b} is parallel to the X-axis`, right: T`right of the origin on the X-axis`, left: T`left of the origin on the X-axis`, above: T`above the origin on the Y-axis`, below: T`below the origin on the Y-axis` };
def({
  id: "pick-point", chapter, name: T`Choose the point that fits`,
  fields: [S("cond", T`The point is`, "right", Object.entries(PICK)),
    ...XY(1, "a", 1, 3, { show: v => v.cond === "parY" || v.cond === "parX" }),
    ...[[T`x of option A`, T`y of option A`, -2, 0], [T`x of option B`, T`y of option B`, 0, 2], [T`x of option C`, T`y of option C`, 2, 3], [T`x of option D`, T`y of option D`, 2, 0]].flatMap(([lx, ly, x, y], i) => [F("px" + (i + 1), lx, x, { signed: true }), F("py" + (i + 1), ly, y, { signed: true })]),
    Nm("a", T`Given point`, "A", { show: v => v.cond === "parY" || v.cond === "parX" }), Nm("b", T`Point to choose`, "B", { show: v => v.cond === "parY" || v.cond === "parX" })],
  build(L, v) {
    const par = v.cond === "parY" || v.cond === "parX", A = par ? point(v, v.a, "x1", "y1") : null;
    const opts = [1, 2, 3, 4].map(i => { const x = v["px" + i], y = v["py" + i], tx = val(v, "px" + i), ty = val(v, "py" + i), o = "ABCD"[i - 1]; return { o, x, y, tx, ty, shown: `(${tx}, ${ty})` }; });
    const tests = { parY: p => near(p.x, A.x, 1e-9) && !near(p.y, A.y, 1e-9), parX: p => near(p.y, A.y, 1e-9) && !near(p.x, A.x, 1e-9), right: p => near(p.y, 0, 1e-9) && p.x > 1e-9, left: p => near(p.y, 0, 1e-9) && p.x < -1e-9, above: p => near(p.x, 0, 1e-9) && p.y > 1e-9, below: p => near(p.x, 0, 1e-9) && p.y < -1e-9 };
    const hits = opts.filter(tests[v.cond]);
    if (hits.length !== 1) L.wrong(hits.length ? T`More than one option fits, so check the question.` : T`None of the four options fits. Check the question.`);
    const hit = hits[0], at = graph(L, [...opts, ...(par ? [A] : []), { x: 0, y: 0 }]);
    for (const p of opts) L.pt("o" + p.o, at(p), { name: `(${p.o})`, hidden: true });
    if (par) { plot(L, at, A); L.seg("guide", at(A), at(hit), { c: "mint", hidden: true }); }
    L.pt("Origin", at({ x: 0, y: 0 }), { name: "O" });
    const what = I.t(PICK[v.cond]).replace("{a}", v.a).replace("{b}", v.b), list = opts.map(p => `(${p.o}) ${p.shown}`).join("    ");
    L.question = [par ? T`${A.label} is given and ${what}. Which point can ${v.b} be?` : T`Which point lies ${what}?`, list];
    L.chips = [T`Co-ordinates of a point`];
    L.beat({ kind: "given", title: T`Read the question`, m: [...(par ? [A.label] : []), ...opts.map(p => `(${p.o}) ${p.shown}`)], w: T`The four options are marked on the graph.`, on: opts.map(p => "po" + p.o) });
    const rule = { parY: `x = ${par ? A.tx : ""}`, parX: `y = ${par ? A.ty : ""}`, right: "y = 0, x > 0", left: "y = 0, x < 0", above: "x = 0, y > 0", below: "x = 0, y < 0" }[v.cond];
    const why = { parY: T`Every point on a line parallel to the Y-axis has the same x co-ordinate.`, parX: T`Every point on a line parallel to the X-axis has the same y co-ordinate.`, right: T`On the X-axis y is 0, and to the right of the origin x is positive.`, left: T`On the X-axis y is 0, and to the left of the origin x is negative.`, above: T`On the Y-axis x is 0, and above the origin y is positive.`, below: T`On the Y-axis x is 0, and below the origin y is negative.` }[v.cond];
    L.beat({ kind: "theorem", title: T`What the point needs`, m: rule, w: why });
    L.beat({ title: T`Check the options`, key: true, m: [`(${hit.o}) ${hit.shown}: ${rule}`], w: T`Only this option satisfies the condition.`, on: par ? ["guide"] : [], hot: ["po" + hit.o] });
    L.answers.push(T`Correct option: ${`(${hit.o}) ${hit.shown}`}`);
    answerBeat(L, ["po" + hit.o]);
    L.check("fits", tests[v.cond](hit) ? 1 : 0, 1, 0);
  }
});

/* ---------- distance between points written with a letter, such as (a, 0) and (0, a) ---------- */
const times = (k, s) => near(k, 0, 1e-12) ? "0" : (near(k, 1, 1e-12) ? "" : near(k, -1, 1e-12) ? "−" : sh(k)) + s;
def({
  id: "distance-letter", chapter, name: T`Distance between points written with a letter`,
  fields: [F("x1", T`x of the first point (times the letter)`, -3, { signed: true }), F("y1", T`y of the first point (times the letter)`, 1, { signed: true }),
    F("x2", T`x of the second point (times the letter)`, 1, { signed: true }), F("y2", T`y of the second point (times the letter)`, -2, { signed: true }),
    S("letter", T`The letter`, "a", [["a", "a"], ["b", "b"], ["k", "k"], ["m", "m"], ["p", "p"]]), Nm("a", T`First point`, "R"), Nm("b", T`Second point`, "S")],
  build(L, v) {
    const s = v.letter, P = { name: v.a, x: v.x1, y: v.y1 }, Q = { name: v.b, x: v.x2, y: v.y2 };
    for (const p of [P, Q]) { p.tx = times(p.x, s); p.ty = times(p.y, s); p.label = `${p.name}(${p.tx}, ${p.ty})`; }
    distinct(L, [P, Q]);
    const dx = Q.x - P.x, dy = Q.y - P.y, sq = dx * dx + dy * dy, len = lengthOf(sq);
    if (!len.exact && !len.rest) L.cannot(T`This question cannot be solved with these values.`);
    const answer = len.exact ? times(len.value, s) : `${len.k === 1 ? "" : len.k}${s}√${len.rest}${len.den === 1 ? "" : "/" + len.den}`;
    const at = graph(L, [P, Q]), name = `d(${v.a}, ${v.b})`;
    line(L, at, P, Q); plot(L, at, P); plot(L, at, Q);
    L.question = [T`Find the distance between the points ${P.label} and ${Q.label}.`];
    L.chips = [T`Distance formula`];
    given(L, [P, Q], [], T`The figure is drawn taking ${s} as 1 unit.`);
    formulaBeat(L, [v.a + v.b]);
    const wx = times(dx, s), wy = times(dy, s);
    L.beat({ title: T`Put in the coordinates`, m: [`${name} = √[(${Q.tx} − ${wrap(P.tx)})² + (${Q.ty} − ${wrap(P.ty)})²]`, `= √[(${wx})² + (${wy})²]`], w: T`Subtract the coordinates of ${v.a} from those of ${v.b}.`, hot: ["p" + v.a, "p" + v.b] });
    L.beat({ title: T`Simplify`, key: true, m: [`= √(${times(sq, s + "²")})`, `${name} = ${answer}`], w: T`Take ${s} as a positive number, so that √(${s}²) = ${s}.`, hot: [v.a + v.b] });
    L.answers.push(`${name} = ${answer}`);
    answerBeat(L, [v.a + v.b]);
    L.check("distance", dist(at(P), at(Q)) / at.k, len.value, 1e-9);
  }
});

/* ---------- all the places the fourth vertex can be ---------- */
def({
  id: "fourth-any", chapter, name: T`All possible fourth vertices of a parallelogram`,
  fields: [...XY(1, "a", 5, 6), ...XY(2, "b", 1, -2), ...XY(3, "c", 3, -2), Nm("a", T`First vertex`, "A"), Nm("b", T`Second vertex`, "B"), Nm("c", T`Third vertex`, "C"), Nm("d", T`Fourth vertex`, "D")],
  build(L, v) {
    const A = point(v, v.a, "x1", "y1"), B = point(v, v.b, "x2", "y2"), C = point(v, v.c, "x3", "y3");
    distinct(L, [A, B, C]);
    if (inLine(A, B, C)) L.wrong(T`${v.a}, ${v.b} and ${v.c} lie on one line, so they cannot be corners of a parallelogram.`);
    /* each of the three sides of the triangle can be the diagonal of the parallelogram */
    const cases = [[A, C, B], [A, B, C], [B, C, A]].map(([p, q, o], i) => ({ p, q, o, D: made(v.d + "₁₂₃"[i], p.x + q.x - o.x, p.y + q.y - o.y) }));
    const at = graph(L, [A, B, C, ...cases.map(c => c.D)]);
    line(L, at, A, B); line(L, at, B, C); line(L, at, A, C);
    for (const p of [A, B, C]) plot(L, at, p);
    cases.forEach((c, i) => {
      L.seg("e" + i, at(c.p), at(c.D), { c: ["mint", "gold", "violet"][i], dash: true, hidden: true });
      L.seg("f" + i, at(c.q), at(c.D), { c: ["mint", "gold", "violet"][i], dash: true, hidden: true });
      L.pt(c.D.name, at(c.D), { name: c.D.label, hidden: true });
    });
    L.question = [T`Three vertices of a parallelogram are ${A.label}, ${B.label} and ${C.label}.`, T`Find the possible coordinates of the fourth vertex ${v.d}.`];
    L.chips = [T`Midpoint formula`];
    given(L, [A, B, C], [], T`The order of the vertices is not stated, so any side of triangle ${v.a + v.b + v.c} can be a diagonal.`);
    L.beat({ kind: "theorem", title: T`Diagonals of a parallelogram`, m: T`the diagonals have the same midpoint`, r: T`property of a parallelogram`, w: T`The diagonals of a parallelogram bisect each other.` });
    cases.forEach((c, i) => {
      const diag = c.p.name + c.q.name;
      L.beat({ title: T`When ${diag} is a diagonal`, key: true, m: [`x = ${sumText([c.p.tx, c.q.tx])} − ${wrap(c.o.tx)} ${eq(c.D.x)} ${c.D.tx}`, `y = ${sumText([c.p.ty, c.q.ty])} − ${wrap(c.o.ty)} ${eq(c.D.y)} ${c.D.ty}`], w: T`The midpoint of ${diag} is also the midpoint of the other diagonal, which joins ${c.o.name} and ${v.d}.`, on: ["e" + i, "f" + i, "p" + c.D.name], hot: ["e" + i, "f" + i, diag] });
      L.answers.push(c.D.label);
      L.check("midpoints " + i, (c.p.x + c.q.x) / 2, (c.o.x + c.D.x) / 2, 1e-9);
      L.check("midpoints y " + i, (c.p.y + c.q.y) / 2, (c.o.y + c.D.y) / 2, 1e-9);
    });
    answerBeat(L, cases.map(c => "p" + c.D.name));
  }
});

/* ---------- a segment in equal parts, when two of the dividing points are known ---------- */
def({
  id: "parts-from-two", chapter, name: T`Equal parts when two points are known`,
  fields: [F("parts", T`Number of equal parts`, 5, { type: "whole", max: 6 }), F("i", T`First known point is number`, 2, { type: "whole", zero: true, max: 6 }), F("j", T`Second known point is number`, 4, { type: "whole", zero: true, max: 6 }),
    F("x1", T`x of the first known point`, 12, { signed: true }), F("y1", T`y of the first known point`, 14, { signed: true }), F("x2", T`x of the second known point`, 4, { signed: true }), F("y2", T`y of the second known point`, 18, { signed: true })],
  build(L, v) {
    const n = v.parts, i = v.i, j = v.j;
    if (n < 2 || i > n || j > n || i === j) L.cannot(T`This question cannot be solved with these values.`);
    const names = v.names && v.names.length === n + 1 ? [...v.names] : ["A", ..."PQRSTU".slice(0, n - 1), "B"];
    const I1 = { name: names[i], x: v.x1, y: v.y1 }, J1 = { name: names[j], x: v.x2, y: v.y2 };
    if (same(I1, J1)) L.cannot(T`${I1.name} and ${J1.name} are the same point.`);
    const sx = (J1.x - I1.x) / (j - i), sy = (J1.y - I1.y) / (j - i);
    const pts = names.map((name, k) => made(name, I1.x + (k - i) * sx, I1.y + (k - i) * sy));
    const known = [pts[i], pts[j]], at = graph(L, pts), A = pts[0], B = pts[n];
    L.seg("AB", at(A), at(B), { c: "blue" });
    pts.forEach((p, k) => L.pt(p.name, at(p), { name: k === i || k === j ? p.label : p.name, hidden: !(k === i || k === j) }));
    const chain = names.join("–");
    L.question = [T`Seg ${A.name}${B.name} is divided into ${n} equal parts, ${chain}.`, T`${known[0].label} and ${known[1].label} are given. Find the other points.`];
    L.chips = [T`Midpoint formula`];
    L.beat({ kind: "given", title: T`Read the question`, m: [chain, known[0].label, known[1].label], w: T`All the parts are equal, so from one point to the next x and y change by the same amounts.` });
    const gap = j - i;
    L.beat({ title: T`Change in one part`, m: [`x: (${known[1].tx} − ${wrap(known[0].tx)}) ÷ ${gap < 0 ? "(" + sh(gap) + ")" : gap} ${eq(sx)} ${sh(sx)}`, `y: (${known[1].ty} − ${wrap(known[0].ty)}) ÷ ${gap < 0 ? "(" + sh(gap) + ")" : gap} ${eq(sy)} ${sh(sy)}`], w: T`From ${known[0].name} to ${known[1].name} the number of parts is ${Math.abs(gap)}.`, hot: ["p" + known[0].name, "p" + known[1].name] });
    const rest = pts.map((p, k) => k).filter(k => k !== i && k !== j);
    for (const k of rest) {
      const p = pts[k], steps = k - i;
      L.beat({ title: T`Find ${p.name}`, key: true, m: [`x = ${known[0].tx} + ${wrap(sh(steps))} × ${wrap(sh(sx))} ${eq(p.x)} ${p.tx}`, `y = ${known[0].ty} + ${wrap(sh(steps))} × ${wrap(sh(sy))} ${eq(p.y)} ${p.ty}`], w: steps > 0 ? T`Count the parts forward from ${known[0].name}.` : T`Count the parts backward from ${known[0].name}.`, on: ["p" + p.name], hot: ["p" + p.name] });
      L.answers.push(p.label);
    }
    answerBeat(L, rest.map(k => "p" + pts[k].name));
    for (let k = 1; k <= n; k++) L.check("part " + k, Math.sqrt(sqDist(pts[k - 1], pts[k])), Math.sqrt(sx * sx + sy * sy), 1e-7);
  }
});
})(this);
