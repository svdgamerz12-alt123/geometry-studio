/* Coordinate geometry answers checked against figures whose answers are known beforehand:
   each case is built backwards from the answer, then the solver has to find it again. */
const K = require("../js/solve/core.js");
require("../js/solve/coordinate.js");
let seed = 11;
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const int = (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));
const nz = (lo, hi) => int(lo, hi) || 1;
const pick = a => a[int(0, a.length - 1)];
let done = 0, problems = 0;
const fail = (id, v, why) => { if (++problems <= 12) console.log("PROBLEM", id, JSON.stringify(v), why); };
const P = (i, p) => ({ ["x" + i]: p[0], ["y" + i]: p[1] });
function run(id, v, expect) {
  const out = K.run(id, v);
  done++;
  if (out.error) return fail(id, v, "refused: " + out.error);
  const why = expect(out.lesson.answers, out.lesson);
  if (why) fail(id, v, why + " | got " + out.lesson.answers.join(" ; "));
}
function refused(id, v) {
  done++;
  const out = K.run(id, v);
  if (!out.error) fail(id, v, "should be refused, got " + out.lesson.answers.join(" ; "));
}
/* "−22/3", "3.5", "2√13", "5√2/3", "−7" as numbers */
function value(t) {
  const m = /^(−?)(\d+(?:\.\d+)?)?(?:√(\d+))?(?:\/(\d+))?$/.exec(t.trim());
  if (!m || !(m[2] || m[3])) return NaN;
  return (m[1] ? -1 : 1) * (m[2] ? +m[2] : 1) * (m[3] ? Math.sqrt(+m[3]) : 1) / (m[4] ? +m[4] : 1);
}
const close = (a, b, tol = 0.006) => Math.abs(a - b) <= tol;
/* "P(3, −2)" */
const coords = t => { const m = /\((.+), (.+)\)/.exec(t); return m ? [value(m[1]), value(m[2])] : [NaN, NaN]; };
const atPoint = (t, p) => { const c = coords(t); return close(c[0], p[0]) && close(c[1], p[1]); };
const lengthIn = t => value(t.replace(/^.*?= /, "").replace(/^.*?≈ /, "").split(" ≈ ")[0]);

for (let n = 0; n < 1500; n++) {
  const a = [int(-12, 12), int(-12, 12)], d = [nz(-9, 9), nz(-9, 9)], b = [a[0] + d[0], a[1] + d[1]];
  const turn = [-d[1], d[0]];
  /* distance */
  run("distance", { ...P(1, a), ...P(2, b) }, ans => !close(lengthIn(ans[0]), Math.hypot(...d)) && "distance");
  /* section: every point found, then found again the other way round */
  const m = int(1, 5), r = int(1, 5), s = m + r, A = [a[0] * s, a[1] * s], B = [A[0] + d[0] * s, A[1] + d[1] * s], Q = [A[0] + d[0] * m, A[1] + d[1] * m];
  run("section", { find: "p", ...P(1, A), ...P(2, B), m, n: r }, ans => !atPoint(ans[0], Q) && "section");
  run("section", { find: "b", ...P(1, A), xp: Q[0], yp: Q[1], m, n: r }, ans => !atPoint(ans[0], B) && "second end");
  run("section", { find: "a", ...P(2, B), xp: Q[0], yp: Q[1], m, n: r }, ans => !atPoint(ans[0], A) && "first end");
  const ratioIs = ans => { const t = /= (\S+) : (\S+)/.exec(ans[0]) || /≈ (\S+) : (\S+)/.exec(ans[0]); return t && close(value(t[1]) / value(t[2]), m / r); };
  run("ratio", { unknown: "none", ...P(1, A), ...P(2, B), xp: Q[0], yp: Q[1] }, ans => !ratioIs(ans) && "ratio");
  run("ratio", { unknown: "x", ...P(1, A), ...P(2, B), yp: Q[1] }, ans => !(ratioIs(ans) && close(value(ans[1].split("= ")[1]), Q[0])) && "ratio and x");
  run("ratio", { unknown: "y", ...P(1, A), ...P(2, B), xp: Q[0] }, ans => !(ratioIs(ans) && close(value(ans[1].split("= ")[1]), Q[1])) && "ratio and y");
  refused("ratio", { unknown: "none", ...P(1, A), ...P(2, B), xp: Q[0] + turn[0], yp: Q[1] + turn[1] });
  refused("ratio", { unknown: "none", ...P(1, A), ...P(2, B), xp: B[0] + d[0], yp: B[1] + d[1] });
  /* axis ratio: the ends m and r units on the two sides of the axis */
  const h = int(1, 5), x0 = int(-9, 9), lean = nz(-4, 4);
  run("axis-ratio", { axis: "x", x1: x0 - lean * m, y1: -h * m, x2: x0 + lean * r, y2: h * r }, ans => !(ratioIs(ans) && atPoint(ans[1], [x0, 0])) && "x axis");
  run("axis-ratio", { axis: "y", y1: x0 - lean * m, x1: h * m, y2: x0 + lean * r, x2: -h * r }, ans => !(ratioIs(ans) && atPoint(ans[1], [0, x0])) && "y axis");
  refused("axis-ratio", { axis: "x", x1: x0, y1: h, x2: x0 + 3, y2: h + m });
  /* midpoint and equal parts */
  run("midpoint", { find: "mid", ...P(1, a), ...P(2, b) }, ans => !atPoint(ans[0], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]) && "midpoint");
  run("midpoint", { find: "end", ...P(1, a), xm: a[0] + d[0], ym: a[1] + d[1] }, ans => !atPoint(ans[0], [a[0] + 2 * d[0], a[1] + 2 * d[1]]) && "other end");
  const parts = int(2, 6);
  run("equal-parts", { parts, ...P(1, a), x2: a[0] + d[0] * parts, y2: a[1] + d[1] * parts }, ans => !(ans.length === parts - 1 && ans.every((t, i) => atPoint(t, [a[0] + d[0] * (i + 1), a[1] + d[1] * (i + 1)]))) && "parts");
  /* centroid and medians */
  const c = [a[0] + turn[0] * 2 + d[0], a[1] + turn[1] * 2 + d[1]], g = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3];
  run("centroid", { find: "g", ...P(1, a), ...P(2, b), ...P(3, c) }, ans => !atPoint(ans[0], g) && "centroid");
  run("centroid", { find: "c", ...P(1, a), ...P(2, b), xg: g[0], yg: g[1] }, ans => !atPoint(ans[0], c) && "third vertex");
  const med = [[a, b, c], [b, a, c], [c, a, b]].map(([p, q, t]) => Math.hypot(p[0] - (q[0] + t[0]) / 2, p[1] - (q[1] + t[1]) / 2));
  run("medians", { ...P(1, a), ...P(2, b), ...P(3, c) }, ans => !ans.every((t, i) => close(lengthIn(t), med[i])) && "medians");
  /* circle through three points: whole-number points on a circle of radius 5k */
  const k = int(1, 3), o = [int(-9, 9), int(-9, 9)], ring = [[5, 0], [4, 3], [3, 4], [0, 5], [-3, 4], [-4, 3], [-5, 0], [-4, -3], [-3, -4], [0, -5], [3, -4], [4, -3]];
  const i1 = int(0, 3), i2 = int(4, 7), i3 = int(8, 11), on = [i1, i2, i3].map(i => [o[0] + ring[i][0] * k, o[1] + ring[i][1] * k]);
  run("circumcentre", { ...P(1, on[0]), ...P(2, on[1]), ...P(3, on[2]) }, ans => !(atPoint(ans[0], o) && close(lengthIn(ans[1]), 5 * k)) && "circle");
  refused("circumcentre", { ...P(1, a), ...P(2, b), x3: a[0] + 3 * d[0], y3: a[1] + 3 * d[1] });
  /* distance and unknown coordinate */
  const far = Math.hypot(...d);
  run("distance-k", { unknown: "x2", ...P(1, a), y2: b[1], d: far, text: {} }, ans => !ans[0].split(", ").map(t => value(t.split("= ")[1])).some(x => close(x, b[0])) && "unknown x");
  run("distance-k", { unknown: "y2", ...P(1, a), x2: b[0], d: far, text: {} }, ans => !ans[0].split(", ").map(t => value(t.split("= ")[1])).some(y => close(y, b[1])) && "unknown y");
  refused("distance-k", { unknown: "x2", ...P(1, a), y2: a[1] + 20, d: 3 });
  /* a point on an axis equidistant from two points: two points mirrored about a line through it */
  const t = int(-9, 9), u = [nz(-6, 6), nz(1, 6)], w = [nz(-6, 6), nz(1, 6)];
  const r2 = Math.hypot(...u), e1 = [t + u[0], u[1]], e2 = [t - u[1], u[0]];
  if (!(e1[0] === e2[0])) run("equidistant", { axis: "x", ...P(1, e1), ...P(2, e2) }, ans => !atPoint(ans[0], [t, 0]) && "on x axis");
  if (!(e1[0] === e2[0])) run("equidistant", { axis: "y", x1: e1[1], y1: e1[0], x2: e2[1], y2: e2[0] }, ans => !atPoint(ans[0], [0, t]) && "on y axis");
  /* slopes */
  run("slope", { ...P(1, a), ...P(2, b) }, ans => !close(value(ans[0].split(": ")[1]), d[1] / d[0]) && "slope");
  const on3 = [a[0] + d[0] * 3, a[1] + d[1] * 3], off = [on3[0] + turn[0], on3[1] + turn[1]];
  const says = (ans, yes) => yes ? !/not/.test(ans[0]) : /not/.test(ans[0]);
  for (const method of ["distance", "slope"]) {
    run("collinear", { method, ...P(1, a), ...P(2, b), ...P(3, on3) }, ans => !says(ans, true) && "collinear");
    run("collinear", { method, ...P(1, a), ...P(2, b), ...P(3, off) }, ans => !says(ans, false) && "not collinear");
    refused("collinear", { method, claim: "yes", ...P(1, a), ...P(2, b), ...P(3, off) });
  }
  const shift = [a[0] + turn[0] * 2, a[1] + turn[1] * 2];
  run("parallel-lines", { ...P(1, a), ...P(2, b), ...P(3, shift), x4: shift[0] + d[0] * 2, y4: shift[1] + d[1] * 2 }, ans => !/^Yes/.test(ans[0]) && "parallel");
  run("parallel-lines", { ...P(1, a), ...P(2, b), ...P(3, shift), x4: shift[0] + d[0] * 2 + turn[0], y4: shift[1] + d[1] * 2 + turn[1] }, ans => !/^No/.test(ans[0]) && "not parallel");
  /* one coordinate left out of a figure that satisfies the condition */
  const cond = pick(["collinear", "slope", "parallel"]);
  const set = cond === "parallel" ? [a, b, shift, [shift[0] + d[0] * 2, shift[1] + d[1] * 2]] : cond === "collinear" ? [a, b, on3] : [a, b];
  const which = int(0, set.length - 1), axis = int(0, 1), unknown = "xy"[axis] + (which + 1);
  const values = Object.assign({ cond, unknown, m: d[1] / d[0] }, ...set.map((p, i) => P(i + 1, p)));
  delete values[unknown];
  run("slope-k", values, ans => !close(value(ans[0].split(/= |≈ /)[1]), set[which][axis]) && "k should be " + set[which][axis]);
  /* slopes of the special angles */
  const ang = pick([0, 30, 45, 60, 120, 135, 150]);
  run("slope-angle", { find: "angle", m: Math.tan(ang * Math.PI / 180) }, ans => !ans[0].includes(ang + "°") && "angle");
  /* kinds of quadrilateral, turned and moved */
  const p0 = [int(-9, 9), int(-9, 9)], e = [nz(-5, 5), nz(-5, 5)], f = [-e[1], e[0]];
  const at = (i, j) => [p0[0] + e[0] * i + f[0] * j, p0[1] + e[1] * i + f[1] * j];
  const shapes = {
    square: [at(0, 0), at(1, 0), at(1, 1), at(0, 1)],
    rectangle: [at(0, 0), at(3, 0), at(3, 1), at(0, 1)],
    rhombus: [at(0, 0), at(2, 1), at(0, 2), at(-2, 1)],
    parallelogram: [at(0, 0), at(3, 0), at(4, 2), at(1, 2)],
    trapezium: [at(0, 0), at(5, 0), at(3, 2), at(2, 2)],
    plain: [at(0, 0), at(5, 0), at(4, 3), at(1, 2)]
  };
  const words = { square: "a square", rectangle: "a rectangle", rhombus: "a rhombus", parallelogram: "a parallelogram", trapezium: "a trapezium", plain: "no parallel sides" };
  for (const [kind, q] of Object.entries(shapes)) {
    const quad = Object.assign({}, ...q.map((p, i) => P(i + 1, p)));
    for (const method of ["distance", "slope"]) run("quad-type", { method, ...quad }, ans => !ans[0].includes(words[kind]) && "should be " + kind);
    /* a claim is accepted exactly when it is true of the shape */
    const truths = { parallelogram: ["square", "rectangle", "rhombus", "parallelogram"], rectangle: ["square", "rectangle"], rhombus: ["square", "rhombus"], square: ["square"] };
    for (const [claim, list] of Object.entries(truths)) if (list.includes(kind)) run("quad-type", { claim, ...quad }, () => false); else refused("quad-type", { claim, ...quad });
  }
  refused("quad-type", { ...P(1, at(0, 0)), ...P(2, at(2, 2)), ...P(3, at(2, 0)), ...P(4, at(0, 2)) });
  /* kinds of triangle */
  const tri = q => Object.assign({}, ...q.map((p, i) => P(i + 1, p)));
  run("triangle-type", tri([at(0, 0), at(3, 0), at(0, 4)]), ans => !/right angled triangle/.test(ans[0]) && "right");
  run("triangle-type", tri([at(0, 0), at(2, 0), at(0, 2)]), ans => !/right angled isosceles/.test(ans[0]) && "right isosceles");
  run("triangle-type", tri([at(0, 0), at(4, 0), at(2, 3)]), ans => !/an isosceles/.test(ans[0]) && "isosceles");
  run("triangle-type", tri([at(0, 0), at(5, 0), at(1, 2)]), ans => !/right angled triangle/.test(ans[0]) && "right at the third corner");
  run("triangle-type", tri([at(0, 0), at(7, 0), at(2, 3)]), ans => !/scalene/.test(ans[0]) && "scalene");
  refused("triangle-type", tri([at(0, 0), at(1, 1), at(3, 3)]));
  refused("triangle-type", { claim: "equilateral", ...tri([at(0, 0), at(4, 0), at(2, 3)]) });
}
/* equilateral triangles need surds */
for (let n = 1; n < 40; n++) {
  const s = int(1, 9), o = [int(-9, 9), int(-9, 9)];
  run("triangle-type", { claim: "equilateral", x1: o[0], y1: o[1], x2: o[0] + 2 * s, y2: o[1], x3: o[0] + s, y3: o[1] + s * Math.sqrt(3) }, ans => !/equilateral/.test(ans[0]) && "equilateral");
}
console.log(`${done} cases, ${problems} problems`);
process.exit(problems ? 1 : 0);
