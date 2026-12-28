/* Question types. Each one builds its figure only by ruler, compass and protractor moves,
   then measures the finished figure against what the question asked. */
(function (g) {
"use strict";
const Geo = typeof module === "object" && module.exports ? require("./geometry.js") : g.Geo;
const I = typeof module === "object" && module.exports ? require("./i18n.js") : g.I18N;
const T = I.T, W = text => ({ wrong: text }); // W marks a question that is mathematically impossible
const { V, RAD, add, sub, mul, dot, cross, dist, unit, toward, ang, polar, mid, perp, fmt, clamp,
  foot, lineDist, angleAt, lineLine, lineCircle, circleCircle, Scene } = Geo;

const SUBS = "₀₁₂₃₄₅₆₇₈₉";
function namer(taken) {
  const used = new Set(taken);
  return (...prefs) => { for (const c of [...prefs, ..."ABCDEFGHJKLNPQRSTUVWXYZ"]) if (!used.has(c)) { used.add(c); return c; } };
}

/* ---------- working shown with the steps ---------- */
/* numbers inside a calculation: exact ones follow "=", rounded ones "≈" */
const round2 = x => Math.abs(x - Math.round(x * 100) / 100) < 1e-9;
const is = x => (round2(x) ? "= " : "≈ ") + fmt(x);
const full = x => String(Math.round(x * 10000) / 10000);
const WHY = {
  tangent: angle => T`A tangent is perpendicular to the radius at the point of contact, so ∠${angle} = 90°. By Pythagoras' theorem:`,
  measured: () => T`This length is not given in the question. Read it from your figure with the ruler.`
};
/* length of the tangent from p (d from the centre m) touching at a */
function tangentLength(S, { m, p, a }, d, r) {
  const sq = d * d - r * r, eq = round2(d) && round2(r) ? "=" : "≈";
  S.calc(WHY.tangent(m + a + p),
    `${p}${a}² = ${m}${p}² − ${m}${a}²`,
    `${p}${a}² ${eq} ${fmt(d)}² − ${fmt(r)}² = ${full(d * d)} − ${full(r * r)} = ${full(sq)}`,
    `${p}${a} = √${full(sq)} ${is(Math.sqrt(sq))} cm`);
}
/* how the radius of a triangle's circle can be checked by calculation, where school methods allow it */
function radiusWork(S, kind, v, t, [a, b, c], label) {
  const x = dist(t.B, t.C), y = dist(t.C, t.A), z = dist(t.A, t.B), sides = [[b + c, x], [c + a, y], [a + b, z]].sort((p, q) => q[1] - p[1]);
  const [[hn, h], [n1, l1], [n2, l2]] = sides, rightAngled = Math.abs(h * h - l1 * l1 - l2 * l2) < 1e-7 * h * h;
  if (rightAngled) {
    const R = h / 2, r = (l1 + l2 - h) / 2;
    const proof = v.mode === "rhs" ? [] : [`${n1}² + ${n2}² = ${full(l1 * l1)} + ${full(l2 * l2)} = ${full(h * h)} = ${hn}²`];
    if (v.mode === "sss" || v.mode === "rhs" || (v.mode === "sas" && round2(l1) && round2(l2))) {
      if (kind === "circum") S.calc(T`In a right-angled triangle the centre of the circumcircle is the midpoint of the hypotenuse, so the radius is half of it:`, ...proof, `${label} = ${hn} ÷ 2 ${is(R)} cm`);
      else S.calc(T`In a right-angled triangle the radius of the incircle is half of the sum of the two shorter sides minus the hypotenuse:`, ...proof, `${label} = (${n1} + ${n2} − ${hn}) ÷ 2 ${is(r)} cm`);
      return;
    }
  }
  if (v.mode !== "sss") return S.calc(WHY.measured());
  const half = (x + y + z) / 2, area = Math.sqrt(half * (half - x) * (half - y) * (half - z));
  S.calc(T`The radius can be checked by calculation, using Heron's formula for the area:`,
    `s = (${fmt(x)} + ${fmt(y)} + ${fmt(z)}) ÷ 2 ${is(half)}`,
    `A(Δ${a}${b}${c}) = √(${full(half)} × ${full(half - x)} × ${full(half - y)} × ${full(half - z)}) ${is(area)} cm²`,
    kind === "circum" ? `${label} = (${fmt(x)} × ${fmt(y)} × ${fmt(z)}) ÷ (4 × ${fmt(area)}) ${is(x * y * z / (4 * area))} cm`
      : `${label} = ${fmt(area)} ÷ ${full(half)} ${is(area / half)} cm`);
}
/* sides of the new triangle, each the same part of the given one */
function scaled(S, top, bottom, pairs) {
  S.calc(T`Corresponding sides of similar triangles are in the ratio ${top} : ${bottom}, so each new side is ${top}/${bottom} of the given side:`,
    ...pairs.map(([made, given, length]) => `${made} = ${top}/${bottom} × ${given} = ${top}/${bottom} × ${fmt(length)} ${round2(length) ? "" : "≈ "}`.replace(/ $/, "") + ` ${is(length * top / bottom)} cm`));
}

/* ---------- reusable ruler-and-compass moves ---------- */
function perpBisector(S, P, Q, include = []) {
  const d = dist(P, Q), R = 0.66 * d, [X, Y] = circleCircle(P, R, Q, R), M = mid(P, Q), u = unit(sub(Y, X));
  S.cut(P, X, { lab: T`over half` }); S.cut(P, Y); S.cut(Q, Y); S.cut(Q, X);
  const ts = [X, Y, ...include].map(p => dot(sub(p, M), u));
  S.line(add(M, mul(u, Math.min(...ts) - 0.1 * d)), add(M, mul(u, Math.max(...ts) + 0.1 * d)), { st: "build2", role: "aid", d: 1.1 });
  return { M, u };
}
/* perpendicular at F to the line with direction u; side +1 = left of u. Returns a point on it. */
function perpAt(S, F, u, s, side) {
  const E1 = sub(F, mul(u, s)), E2 = add(F, mul(u, s));
  S.cut(F, E1); S.cut(F, E2);
  const K = circleCircle(E1, 1.7 * s, E2, 1.7 * s)[side > 0 ? 0 : 1];
  S.cut(E1, K); S.cut(E2, K);
  return K;
}
function bisectAngle(S, v, p1, p2, gap) {
  const G = toward(v, p1, gap), H = toward(v, p2, gap);
  S.arcBetween(v, G, H);
  const [X, Y] = circleCircle(G, 0.66 * dist(G, H), H, 0.66 * dist(G, H));
  const K = dist(X, v) > dist(Y, v) ? X : Y;
  S.cut(G, K); S.cut(H, K);
  return K;
}
/* copy angle (a1, v1, b1) to v2 with first arm toward a2, opening to the side of sideRef */
function copyAngle(S, v1, a1, b1, v2, a2, sideRef, gap) {
  const G = toward(v1, a1, gap), H = toward(v1, b1, gap), I = toward(v2, a2, gap);
  S.arcBetween(v1, G, H);
  const side = p => Math.sign(cross(sub(a2, v2), sub(p, v2)));
  const pair = circleCircle(v2, gap, I, dist(G, H));
  const J = side(pair[0]) === side(sideRef) ? pair[0] : pair[1];
  S.arcBetween(v2, I, J);
  S.cut(I, J, { lab: T`same gap` });
  return J;
}
/* k equal steps marked along a ray with the compass */
function equalParts(S, O, a, u, k, letter) {
  S.line(O, polar(O, (k + 0.6) * u, a), { role: "aid", st: "build2" });
  const pts = [O];
  for (let i = 1; i <= k; i++) {
    const p = polar(O, i * u, a);
    S.cut(pts[i - 1], p, { pre: 0.3, d: 0.4, lab: i === 1 ? T`equal steps` : undefined });
    S.point(subName(letter, i), p, { ping: false, wait: 0.1 });
    pts.push(p);
  }
  return pts;
}

/* ---------- triangles ---------- */
function thirdCorner(mode, v) {
  const B = V(0, 0);
  if (mode === "sss") { const C = V(v.a, 0); return { B, C, A: circleCircle(B, v.c, C, v.b)[0] }; }
  if (mode === "sas") return { B, C: V(v.a, 0), A: polar(B, v.c, v.angB * RAD) };
  if (mode === "rhs") return { B, C: V(v.a, 0), A: V(0, Math.sqrt(v.h ** 2 - v.a ** 2)) };
  const C = V(v.a, 0);
  return { B, C, A: lineLine(B, polar(B, 1, v.angB * RAD), C, polar(C, 1, Math.PI - v.angC * RAD)) };
}
function rhsTriangle(S, v, [a, b, c], ox = 0) {
  const B = V(ox, 0), C = V(v.a + ox, 0), leg = Math.sqrt(v.h ** 2 - v.a ** 2), s = 0.45 * Math.min(v.a, leg);
  S.step(T`Draw seg ${b}${c}`, T`Draw seg ${b}${c} = ${fmt(v.a)} cm and extend it a little beyond ${b}.`);
  S.point(b, B); S.measure(B, C); S.point(c, C); S.line(B, V(ox - 1.5 * s, 0), { role: "aid", st: "build2", d: 0.5 });
  S.step(T`Construct 90° at ${b}`, T`Construct the perpendicular to line ${b}${c} at ${b}.`, "new");
  const K = perpAt(S, B, V(1, 0), s, 1);
  S.line(B, polar(B, leg * 1.18 + 0.4, ang(sub(K, B))), { d: 1.1 }); S.right(B, C, K);
  S.step(T`Locate point ${a}`, T`With ${c} as centre and radius ${fmt(v.h)} cm, draw an arc intersecting the perpendicular. Name the point of intersection as ${a}.`, "all");
  const pair = lineCircle(B, K, C, v.h), Ap = pair[0].y > pair[1].y ? pair[0] : pair[1];
  S.cut(C, Ap, { lab: fmt(v.h) + " cm", d: 1 }); S.point(a, Ap);
  const sq = v.h * v.h - v.a * v.a;
  S.calc(T`By Pythagoras' theorem the third side will be:`, `${a}${b}² = ${a}${c}² − ${b}${c}²`, `${a}${b}² = ${fmt(v.h)}² − ${fmt(v.a)}² = ${full(sq)}`, `${a}${b} = √${full(sq)} ${is(Math.sqrt(sq))} cm`);
  S.step(T`Join the hypotenuse`, T`Join seg ${a}${c} to obtain Δ${a}${b}${c}.`, "all");
  S.line(C, Ap); S.tag(C, Ap, fmt(v.h) + " cm", { keep: true });
  return { A: Ap, B, C };
}
function triangle(S, mode, v, [a, b, c], ox = 0) {
  if (mode === "rhs") return rhsTriangle(S, v, [a, b, c], ox);
  const t = thirdCorner(mode, v), B = add(t.B, V(ox, 0)), C = add(t.C, V(ox, 0)), A = add(t.A, V(ox, 0));
  S.step(T`Draw the base ${b}${c}`, T`Draw seg ${b}${c} = ${fmt(v.a)} cm.`, "new");
  const from = V((A.x + B.x + C.x) / 3, (A.y + B.y + C.y) / 3);
  S.point(b, B); S.measure(B, C, { from }); S.point(c, C);
  if (mode === "sss") {
    S.step(T`Locate point ${a}`, T`With ${b} as centre and radius ${fmt(v.c)} cm, draw an arc. With ${c} as centre and radius ${fmt(v.b)} cm, draw another arc intersecting it. Name the point of intersection as ${a}.`, "all");
    S.cut(B, A, { lab: fmt(v.c) + " cm", d: 1 }); S.cut(C, A, { lab: fmt(v.b) + " cm", d: 1 }); S.point(a, A);
    S.step(T`Join the sides`, T`Join seg ${a}${b} and seg ${a}${c} to obtain Δ${a}${b}${c}.`, "all");
    S.line(B, A); S.line(C, A);
    S.tag(B, A, fmt(v.c) + " cm", { keep: true, from }); S.tag(C, A, fmt(v.b) + " cm", { keep: true, from });
  } else if (mode === "sas") {
    S.step(T`Draw ∠${b} = ${fmt(v.angB)}°`, T`At ${b} draw a ray making ${fmt(v.angB)}° with ${b}${c}.`, "all");
    S.angleRay(B, C, v.angB, 1, v.c + 1);
    S.step(T`Cut off ${a}${b} = ${fmt(v.c)} cm`, T`With ${b} as centre and radius ${fmt(v.c)} cm, draw an arc intersecting the ray. Name the point of intersection as ${a}.`, "all");
    S.cut(B, A, { lab: fmt(v.c) + " cm", d: 1 }); S.point(a, A); S.tag(B, A, fmt(v.c) + " cm", { keep: true, from });
    S.step(T`Join the third side`, T`Join seg ${a}${c} to obtain Δ${a}${b}${c}.`, "all");
    S.line(A, C);
  } else {
    S.step(T`Draw ∠${b} = ${fmt(v.angB)}°`, T`At ${b} draw a ray making ${fmt(v.angB)}° with ${b}${c}.`, "all");
    S.angleRay(B, C, v.angB, 1, dist(B, A) * 1.18 + 0.4);
    S.step(T`Draw ∠${c} = ${fmt(v.angC)}°`, T`At ${c} draw a ray making ${fmt(v.angC)}° with ${c}${b}. Name the point where the two rays intersect as ${a}.`, "all");
    S.angleRay(C, B, v.angC, -1, dist(C, A) * 1.18 + 0.4);
    S.point(a, A);
  }
  return { A, B, C };
}
function checkTriangle(S, mode, v, [a, b, c], t) {
  S.needTriangle(t.A, t.B, t.C);
  S.check(`${b}${c} (cm)`, dist(t.B, t.C), v.a);
  if (mode === "sss") { S.check(`${a}${b} (cm)`, dist(t.A, t.B), v.c); S.check(`${a}${c} (cm)`, dist(t.A, t.C), v.b); }
  if (mode === "sas") { S.check(`${a}${b} (cm)`, dist(t.A, t.B), v.c); S.check(`∠${b}`, angleAt(t.B, t.A, t.C), v.angB, "°"); }
  if (mode === "asa") { S.check(`∠${b}`, angleAt(t.B, t.A, t.C), v.angB, "°"); S.check(`∠${c}`, angleAt(t.C, t.A, t.B), v.angC, "°"); }
  if (mode === "rhs") { S.check(`∠${b}`, angleAt(t.B, t.A, t.C), 90, "°"); S.check(`${a}${c} (cm)`, dist(t.A, t.C), v.h); }
}
function triError(mode, v) {
  if (mode === "sss") {
    if (v.a + v.b <= v.c || v.b + v.c <= v.a || v.c + v.a <= v.b) return W("No triangle exists: any two sides together must be longer than the third.");
  }
  if (mode === "asa" && v.angB + v.angC >= 180) return W("No triangle exists: the two angles already add to 180° or more.");
  if (mode === "rhs") {
    if (v.h <= v.a + 1e-9) return W("No triangle exists: the hypotenuse must be longer than the side.");
    if (v.h <= v.a * 1.01) return T`The hypotenuse is too close to the side to draw clearly.`;
  }
  const t = thirdCorner(mode, v);
  if (Math.min(angleAt(t.A, t.B, t.C), angleAt(t.B, t.A, t.C), angleAt(t.C, t.A, t.B)) < 5)
    return T`This triangle is almost flat (an angle under 5°), so it cannot be drawn clearly.`;
  return null;
}
function triText(mode, v, [a, b, c]) {
  if (mode === "sss") return T`${b}${c} = ${fmt(v.a)} cm, ${c}${a} = ${fmt(v.b)} cm and ${a}${b} = ${fmt(v.c)} cm`;
  if (mode === "sas") return T`${a}${b} = ${fmt(v.c)} cm, ∠${b} = ${fmt(v.angB)}° and ${b}${c} = ${fmt(v.a)} cm`;
  if (mode === "rhs") return T`∠${b} = 90°, hypotenuse ${a}${c} = ${fmt(v.h)} cm and ${b}${c} = ${fmt(v.a)} cm`;
  return T`${b}${c} = ${fmt(v.a)} cm, ∠${b} = ${fmt(v.angB)}° and ∠${c} = ${fmt(v.angC)}°`;
}

/* ---------- tangents from an outside point to circle (M, r), by the circle on MP as diameter ---------- */
function tangentsFrom(S, M, r, P, { m, p, o, a, b }, one) {
  S.step(T`Bisect seg ${m}${p}`, T`Draw the perpendicular bisector of seg ${m}${p}. Name the midpoint ${o}.`, "all");
  const O = perpBisector(S, M, P).M; S.point(o, O, { role: "helper" });
  S.step(T`Circle on diameter ${m}${p}`, one ? T`With ${o} as centre and radius ${o}${m}, draw a circle intersecting the given circle. Name one point of intersection as ${a}.`
    : T`With ${o} as centre and radius ${o}${m}, draw a circle intersecting the given circle at points ${a} and ${b}.`, "all");
  S.circle(O, dist(O, M), { st: "aux", role: "aux", lab: `${o}${m}` });
  const [X, Y] = circleCircle(O, dist(O, M), M, r), first = Math.abs(X.y - Y.y) > 1e-6 ? X.y > Y.y : X.x < Y.x, Ap = first ? X : Y, Bp = first ? Y : X;
  S.point(a, Ap); if (!one) S.point(b, Bp);
  if (one) S.step(T`Draw the tangent segment`, T`Join seg ${p}${a}. It is the required tangent segment.`, "all");
  else S.step(T`Draw the tangents`, T`Draw line ${p}${a} and line ${p}${b}. These are the tangents from point ${p}.`, "all");
  const ext = Math.min(1.2, 0.2 * dist(P, Ap)), Ae = toward(P, Ap, dist(P, Ap) + ext), Be = toward(P, Bp, dist(P, Bp) + ext);
  S.line(P, Ae, { st: "tan", role: "result", d: 1.4 }); if (!one) S.line(P, Be, { st: "tan", role: "result", d: 1.4 });
  S.line(M, Ap, { st: "thin", role: "temp", pencil: false, d: 0.5 }); if (!one) S.line(M, Bp, { st: "thin", role: "temp", pencil: false, d: 0.5 });
  S.right(Ap, M, P); if (!one) S.right(Bp, M, P);
  S.tag(P, Ap, `≈ ${fmt(dist(P, Ap))} cm`, { st: "coral" }); S.wait(2.4);
  return { Ap, Bp, Ae, Be };
}
const tangentChecks = (S, M, r, P, Ap, Bp, { m, p, a, b }) => {
  S.check(`∠${m}${a}${p}`, angleAt(Ap, M, P), 90, "°"); S.check(`∠${m}${b}${p}`, angleAt(Bp, M, P), 90, "°");
  S.check(`${m}${a} (cm)`, dist(M, Ap), r);
  S.check(`${p}${a} (cm)`, dist(P, Ap), Math.sqrt(dist(M, P) ** 2 - r * r));
};

/* ---------- form fields ---------- */
const L = (k, label, def, extra) => Object.assign({ k, label, def, type: "length", unit: "cm", min: 0.5, max: 30 }, extra);
const A = (k, label, def, extra) => Object.assign({ k, label, def, type: "angle", unit: "°", min: 5, max: 170 }, extra);
const R = (k, label, def) => ({ k, label, def, type: "whole", min: 1, max: 9 });
const N = (k, label, def) => ({ k, label, def, type: "name", size: def.length });
const triName = N("name", T`Triangle name`, "ABC");
const sharedName = N("name", T`Triangle name (middle letter is the shared corner)`, "ABC");
function triFields() {
  return [triName,
    { k: "mode", label: T`Triangle is given by`, type: "select", def: "sss", options: [["sss", T`Three sides`], ["sas", T`Two sides and the angle between`], ["asa", T`Two angles and the side between`], ["rhs", T`Right angle at {1}, hypotenuse and one side`]] },
    L("a", "Side {1}{2}", 6),
    L("b", "Side {2}{0}", 5, { show: v => v.mode === "sss" }),
    L("c", "Side {0}{1}", 5.5, { show: v => v.mode === "sss" || v.mode === "sas" }),
    L("h", T`Hypotenuse {0}{2}`, 7.5, { show: v => v.mode === "rhs" }),
    A("angB", "∠{1}", 60, { show: v => v.mode === "sas" || v.mode === "asa" }),
    A("angC", "∠{2}", 45, { show: v => v.mode === "asa" })];
}
const overlap = (x, y) => [...x].some(ch => y.includes(ch));
const centreText = v => v.centre ? T` Name the centre of the circle ${v.centre}.` : "";
/* for figures whose centre is called O unless the question says otherwise */
const otherCentre = v => v.centre === "O" ? "" : centreText(v);
/* "The two tangents are PA and PB": only when the question gave the letters */
const pairText = (p, ends) => p || ends ? T` The two tangents are ${p || "P"}${(ends || "AB")[0]} and ${p || "P"}${(ends || "AB")[1]}.` : "";

/* ---------- the question types ---------- */
const TYPES = [];
const def = t => TYPES.push(t);

def({
  id: "tangent-outside", group: T`Circles and tangents`, name: T`Tangents from an outside point`,
  fields: [L("r", T`Radius`, 2.7), L("d", T`Distance of the point from the centre`, 7.5),
    { k: "extra", label: T`Also draw the circle touching the circle and both tangents`, type: "select", def: "yes", options: [["yes", T`Yes`], ["no", "No"]] },
    { k: "bonus", label: T`Show a bonus circle after the answer (not part of the question)`, type: "select", def: "yes", options: [["yes", T`Yes`], ["no", "No"]], show: v => v.extra === "yes" },
    { k: "join", label: T`Also join the two points of contact`, type: "select", def: "no", options: [["no", "No"], ["yes", T`Yes`]] },
    N("centre", T`Centre name`, "M"), N("point", T`Outside point name`, "P"),
    Object.assign(N("ends", T`Names of the points of contact`, "AB"), { def: "", optional: true }),
    Object.assign(N("via", T`Name of the point where seg to the outside point cuts the circle (optional)`, "F"), { def: "", optional: true })],
  /* a second circle on the far side also satisfies the wording; it is drawn only as an extra */
  bonus(S, v) {
    const { r, d } = v;
    if (v.extra !== "yes" || v.bonus !== "yes" || d < 1.5 * r) return;
    const { M, P, Ap, Bp, Ae, Be, names } = S.ctx, { m, p } = names, Q2 = V(-r, 0);
    const n = namer([v.centre, v.point, "A", "B", "O", "Q", "C", "D", "N"]), q2 = n("E"), w2 = n("F");
    const C2 = lineLine(Q2, add(Q2, V(0, 1)), P, Ap), D2 = lineLine(Q2, add(Q2, V(0, 1)), P, Bp);
    S.step(T`Bonus: a bigger circle`, T`This is extra. Extend the tangents, and draw the tangent to the first circle at the other end, ${q2}.`, "all",
      { kind: "bonus", text: T`BONUS · not part of your question`, say: T`Bonus. This part is extra. It is not part of your question, so do not draw it in your answer` });
    const far = dist(P, C2) * 1.75, Af = toward(P, Ap, far), Bf = toward(P, Bp, far);
    S.line(Ae, Af, { st: "bonus", role: "result" }); S.line(Be, Bf, { st: "bonus", role: "result" });
    S.line(M, Q2, { role: "aid", st: "build2", d: 0.5 }); S.point(q2, Q2, { st: "violet" });
    const up = unit(sub(C2, D2));
    S.line(add(C2, mul(up, 0.6)), sub(D2, mul(up, 0.6)), { st: "build2", role: "aid" });
    const K = bisectAngle(S, C2, D2, Af, 0.5 * dist(C2, D2)), N2 = lineLine(C2, K, M, P), rho = dist(N2, Q2);
    S.line(C2, toward(C2, N2, dist(C2, N2) * 1.05), { st: "build2", role: "aid", d: 1.1 });
    S.line(Q2, N2, { role: "aid", st: "build2", d: 0.5 }); S.point(w2, N2, { st: "violet" });
    S.step(T`Bonus circle`, T`With centre ${w2} and radius ${w2}${q2}, this bigger circle also touches both tangents and the first circle. For your answer, keep only the smaller one.`, "all",
      { kind: "bonus", text: T`BONUS · not part of your question`, say: T`Still the bonus` });
    S.circle(N2, rho, { st: "bonus", role: "result", lab: `${w2}${q2}`, d: 3 });
    S.tag(N2, Q2, `★ ≈ ${fmt(rho)} cm`, { st: "violet", keep: true }); S.wait(3);
    S.check(`★ d(${w2}, t) (cm)`, lineDist(N2, P, Ap), rho);
    S.check(`★ ${m}${w2} = r₃ − r₁ (cm)`, dist(M, N2), rho + r);
  },
  check(v) {
    if (v.centre === v.point) return T`The centre and the point need different letters.`;
    const extra = [...(v.ends || ""), ...(v.via || "")];
    if (extra.includes(v.centre) || extra.includes(v.point) || new Set(extra).size !== extra.length) return T`Each point needs its own letter.`;
    if (v.d < v.r - 1e-9) return W("The point is inside the circle, so no tangent can be drawn from it.");
    if (v.d <= v.r + 1e-9) return W("The point is on the circle, so only one tangent exists there, not two.");
    if (v.d < v.r * 1.08) return T`The point is too close to the circle to draw clearly: make the distance at least 1.08 × the radius.`;
  },
  text: v => T`Draw a circle with centre ${v.centre} and radius ${fmt(v.r)} cm. Take point ${v.point} such that ${v.point}${v.centre} = ${fmt(v.d)} cm. Draw tangents to the circle from ${v.point}.`
    + (v.via ? T` Seg ${v.centre}${v.point} cuts the circle at ${v.via}.` : "")
    + (v.join === "yes" ? T` Join the points of contact ${v.ends || "AB"} and measure the length.` : "") + (v.ends && v.join !== "yes" ? pairText(v.point, v.ends) : "")
    + (v.extra === "yes" ? T` Also draw a circle that touches this circle and both tangents.` : ""),
  build(S, v) {
    const { r, d, centre: m, point: p } = v, M = V(0, 0), P = V(d, 0);
    const ends = v.ends || "", n = namer([m, p, ...ends, ...(v.via || "")]), o = n("O", "M"), a = ends[0] || n("A"), b = ends[1] || n("B"), q = v.via || n("Q"), c = n("C"), e = n("D"), w = n("N");
    S.step(T`Draw the circle`, T`Draw a circle with centre ${m} and radius ${fmt(r)} cm.`);
    S.point(m, M); S.givenCircle(M, r, 1.96);
    S.step(T`Take point ${p}`, T`Draw seg ${m}${p} = ${fmt(d)} cm.`, "all");
    S.measure(M, P); S.point(p, P);
    if (v.via) {
      const F = lineCircle(M, P, M, r)[1];
      S.step(T`Point ${v.via}`, T`Seg ${m}${p} intersects the circle at ${v.via}, so ${v.via}${p} = ${fmt(d - r)} cm.`, "all");
      S.point(v.via, F); S.tag(F, P, `${fmt(d - r)} cm`, { st: "mint" });
      S.calc(T`Subtract the radius from the whole segment:`, `${v.via}${p} = ${m}${p} − ${m}${v.via}`, `${v.via}${p} = ${fmt(d)} − ${fmt(r)} = ${fmt(d - r)} cm`);
    }
    const { Ap, Bp, Ae, Be } = tangentsFrom(S, M, r, P, { m, p, o, a, b });
    tangentLength(S, { m, p, a }, d, r);
    if (v.join === "yes") {
      S.step(T`Join ${a}${b}`, T`Join ${a} and ${b}. Seg ${a}${b} measures about ${fmt(dist(Ap, Bp))} cm.`, "all");
      S.line(Ap, Bp, { st: "ans", role: "result" }); S.need(Ap, Bp); S.tag(Ap, Bp, `≈ ${fmt(dist(Ap, Bp))} cm`, { st: "mint" });
      const L2 = Math.sqrt(d * d - r * r);
      S.calc(T`Seg ${m}${p} cuts seg ${a}${b} into two equal halves at right angles. Writing the area of Δ${m}${a}${p} in two ways gives:`,
        `${a}${b} = 2 × ${m}${a} × ${p}${a} ÷ ${m}${p}`, `${a}${b} ${round2(L2) ? "=" : "≈"} 2 × ${fmt(r)} × ${fmt(L2)} ÷ ${fmt(d)}`, `${a}${b} ${is(2 * r * L2 / d)} cm`);
    }
    S.answer = T`Line ${p}${a} and line ${p}${b} are the required tangents.`;
    S.why.push(T`∠${m}${a}${p} is an angle in a semicircle, so it is 90°. A line perpendicular to a radius at its end is a tangent. The same holds at ${b}.`);
    S.needCircle(M, r); S.need(M, P); S.need(P, Ap); S.need(P, Bp);
    S.check(`∠${m}${a}${p}`, angleAt(Ap, M, P), 90, "°"); S.check(`∠${m}${b}${p}`, angleAt(Bp, M, P), 90, "°");
    S.check(`${m}${a} (cm)`, dist(M, Ap), r);
    S.check(`${p}${a} (cm)`, dist(P, Ap), Math.sqrt(d * d - r * r));
    if (v.extra === "yes") {
      const Q = lineCircle(M, P, M, r)[1];
      S.step(T`Perpendicular at ${q}`, T`Seg ${m}${p} intersects the circle at ${q}. Construct the perpendicular to seg ${m}${p} at ${q}, intersecting line ${p}${a} at ${c} and line ${p}${b} at ${e}.`, "new");
      if (!v.via) S.point(q, Q);
      const half = dist(Q, lineLine(Q, add(Q, V(0, 1)), P, Ap));
      const K = perpAt(S, Q, V(1, 0), 0.5 * Math.min(d - r, half, r), 1);
      const C = lineLine(Q, K, P, Ap), D = lineLine(Q, K, P, Bp), up = unit(sub(C, D));
      S.line(add(C, mul(up, 0.18 * half)), sub(D, mul(up, 0.18 * half)), { st: "build2", role: "aid", d: 1.2 });
      S.right(Q, P, C); S.point(c, C); S.point(e, D);
      S.step(T`Bisect ∠${p}${c}${e}`, T`Draw the bisector of ∠${p}${c}${e}, intersecting seg ${m}${p} at ${w}. Point ${w} is the centre of the required circle.`, "new");
      const K2 = bisectAngle(S, C, P, D, 0.5 * Math.min(dist(C, P), dist(C, D)));
      const Np = lineLine(C, K2, M, P), rho = dist(Np, Q);
      S.line(C, toward(C, Np, dist(C, Np) * 1.12), { st: "build2", role: "aid", d: 1.1 });
      S.point(w, Np, { st: "mint" });
      S.step(T`Draw the required circle`, T`With ${w} as centre and radius ${w}${q}, draw the circle. It touches the given circle and both tangents.`, "new");
      S.circle(Np, rho, { from: Math.PI, st: "ans", role: "result", lab: `${w}${q}` });
      S.disc(Np, rho); S.needCircle(Np, rho); S.need(C, D); S.tag(Np, Q, `${w}${q} ≈ ${fmt(rho)} cm`, { st: "mint" });
      S.calc(T`Both circles touch the same two tangents, so their radii are in the ratio of the distances of their centres from ${p}:`,
        `${w}${q} ÷ ${m}${q} = ${p}${w} ÷ ${p}${m}`, `${w}${q} = ${m}${q} × (${m}${p} − ${m}${q}) ÷ (${m}${p} + ${m}${q})`, `${w}${q} = ${fmt(r)} × ${fmt(d - r)} ÷ ${fmt(d + r)} ${is(rho)} cm`);
      S.why.push(T`${w} is on the bisectors of ∠${c}${p}${e} and ∠${p}${c}${e}, so it is the same distance from both tangents and from ${c}${e}.`);
      S.why.push(T`${w}${q} ⟂ ${c}${e}, and ${m}, ${q}, ${w} are in one line, so the two circles touch at ${q}.`);
      S.check(`d(${w}, ${p}${a}) (cm)`, lineDist(Np, P, Ap), rho);
      S.check(`d(${w}, ${p}${b}) (cm)`, lineDist(Np, P, Bp), rho);
      S.check(`${m}${w} = r₁ + r₂ (cm)`, dist(M, Np), r + rho);
      S.check(`r₂ (cm)`, rho, r * (d - r) / (d + r));
      S.answer = T`Line ${p}${a} and line ${p}${b} are the required tangents, and the circle with centre ${w} is the required circle.`;
      S.ctx = { done: T`The tangents touch the first circle at ${a} and ${b}. The new circle touches it at ${q} and touches both tangents.`, pings: [Q, foot(Np, P, Ap), foot(Np, P, Bp)], M, P, Ap, Bp, Ae, Be, names: { m, p, w, q } };
    }
  }
});

def({
  id: "tangent-centre", group: T`Circles and tangents`, name: T`Tangent at a point, using the centre`,
  fields: [L("r", T`Radius`, 3), N("centre", T`Centre name`, "O"), N("point", T`Point on the circle`, "P")],
  check: v => v.centre === v.point ? T`The centre and the point need different letters.` : null,
  text: v => T`Draw a circle with centre ${v.centre} and radius ${fmt(v.r)} cm. Take point ${v.point} on it and draw the tangent at ${v.point} using the centre.`,
  build(S, v) {
    const { r, centre: o, point: p } = v, O = V(0, 0), a = 35 * RAD, P = polar(O, r, a), X = polar(O, 1.7 * r, a), u = unit(P);
    S.step(T`Draw the circle`, T`Draw a circle with centre ${o} and radius ${fmt(r)} cm.`);
    S.point(o, O); S.givenCircle(O, r, 2.6);
    S.step(T`Draw ray ${o}${p}`, T`Take point ${p} on the circle. Draw ray ${o}${p} and extend it beyond ${p}.`, "all");
    S.point(p, P); S.line(O, X, { role: "aid", st: "build2" });
    S.step(T`Perpendicular at ${p}`, T`Construct the perpendicular to ray ${o}${p} at ${p}.`, "new");
    const K = perpAt(S, P, u, 0.42 * r, 1), w = unit(sub(K, P));
    S.step(T`Draw the tangent`, T`The line through ${p} perpendicular to ray ${o}${p} is the tangent at ${p}.`, "all");
    const T1 = add(P, mul(w, 1.3 * r)), T2 = sub(P, mul(w, 1.3 * r));
    S.answer = T`The line drawn at ${p} is the required tangent.`;
    S.line(T2, T1, { st: "tan", role: "result", d: 1.6 }); S.right(P, O, T1); S.needCircle(O, r); S.need(O, P); S.need(T2, T1); S.wait(2);
    S.why.push(T`A line perpendicular to a radius at its outer end is a tangent to the circle.`);
    S.check(`∠(t, ${o}${p})`, angleAt(P, O, K), 90, "°");
    S.check(`d(${o}, t) (cm)`, lineDist(O, T1, T2), r);
  }
});

def({
  id: "tangent-nocentre", group: T`Circles and tangents`, name: T`Tangent at a point, without the centre`,
  fields: [L("r", T`Radius`, 3.2), L("chord", T`Length of the chord to draw`, 4.5), N("names", T`Point, chord end, third point`, "PQR"), N("centre", T`Centre name`, "O")],
  check(v) {
    if (v.names.includes(v.centre)) return T`Each point needs its own letter.`;
    if (v.chord > 2 * v.r + 1e-9) return W("A chord cannot be longer than the diameter of the circle.");
    if (v.chord > 1.92 * v.r || v.chord < 0.5 * v.r) return T`Choose a chord between 0.5 × and 1.92 × the radius.`;
  },
  text: v => T`Draw a circle of radius ${fmt(v.r)} cm. Take point ${v.names[0]} on it and draw the tangent at ${v.names[0]} without using the centre.`,
  build(S, v) {
    const { r, chord } = v, [p, q, t] = v.names, O = V(0, 0), central = 2 * Math.asin(chord / (2 * r));
    const ap = -Math.PI / 2 - central / 2, P = polar(O, r, ap), Q = polar(O, r, ap + central), Rp = polar(O, r, ap + central + 0.56 * (2 * Math.PI - central));
    S.step(T`Draw the circle`, T`Draw a circle of radius ${fmt(r)} cm. The centre will not be used for the tangent.`, "new", { kind: "important", text: T`IMPORTANT · tangent without using the centre`, say: T`Important. We will not use the centre to draw this tangent` });
    S.givenCircle(O, r, 0.5, { fade: true });
    S.point(v.centre, O); // the centre is part of the question; the construction does not touch it
    S.step(T`Draw a chord and an angle`, T`Take any point ${p} on the circle and draw chord ${p}${q} = ${fmt(chord)} cm. Take a point ${t} on the other arc and join seg ${t}${p} and seg ${t}${q}.`, "all");
    S.point(p, P); S.cut(P, Q, { lab: fmt(chord) + " cm" }); S.point(q, Q); S.line(P, Q);
    S.point(t, Rp); S.line(Rp, P, { role: "aid", st: "build2" }); S.line(Rp, Q, { role: "aid", st: "build2" });
    S.step(T`Copy ∠${p}${t}${q} to ${p}`, T`Using the compass, at ${p} construct an angle equal to ∠${p}${t}${q}, with chord ${p}${q} as one arm, on the side opposite to ${t}.`, "all");
    const away = sub(mul(mid(P, Q), 2), Rp);
    const J = copyAngle(S, Rp, P, Q, P, Q, away, 0.42 * Math.min(chord, dist(Rp, P), dist(Rp, Q)));
    S.step(T`Draw the tangent`, T`Draw the line through ${p} along the other arm of this angle. This line is the tangent at ${p}.`, "all");
    const w = unit(sub(J, P)), T1 = add(P, mul(w, 1.35 * r)), T2 = sub(P, mul(w, 1.35 * r));
    S.line(T2, T1, { st: "tan", role: "result", d: 1.6 }); S.needCircle(O, r); S.need(P, Q); S.need(T2, T1); S.need(Rp, P); S.need(Rp, Q); S.wait(2);
    S.answer = T`The line drawn at ${p} is the required tangent.`;
    S.why.push(T`The angle between a tangent and a chord equals the angle in the alternate segment (tangent–secant angle theorem).`);
    S.check(`∠(t, ${p}${q}) = ∠${p}${t}${q}`, angleAt(P, Q, J), angleAt(Rp, P, Q), "°");
    S.check("∠(t, r)", angleAt(P, O, J), 90, "°");
  }
});

def({
  id: "tangent-angle", group: T`Circles and tangents`, name: T`Two tangents with a given angle between them`,
  fields: [L("r", T`Radius`, 3), A("angle", T`Angle between the tangents`, 60, { min: 20, max: 160 }), N("centre", T`Centre name`, "O"),
    Object.assign(N("ends", T`Names of the points of contact`, "AB"), { def: "", optional: true }),
    Object.assign(N("point", T`Letter where the two tangents meet (optional)`, "P"), { def: "", optional: true })],
  check(v) {
    const used = [v.centre, ...(v.ends || ""), ...(v.point || "")];
    if (new Set(used).size !== used.length) return T`Each point needs its own letter.`;
  },
  text: v => T`Draw a circle of radius ${fmt(v.r)} cm and draw two tangents to it so that the angle between them is ${fmt(v.angle)}°.` + pairText(v.point, v.ends),
  build(S, v) {
    const { r, angle, centre: o } = v, O = V(0, 0), beta = 180 - angle, half = beta / 2 * RAD;
    const ends = v.ends || "", n = namer([o, ...ends, ...(v.point || "")]), a = ends[0] || n("A"), b = ends[1] || n("B"), p = v.point || n("P"), Ap = polar(O, r, half), Bp = polar(O, r, -half);
    S.step(T`Draw the circle`, T`Draw a circle with centre ${o} and radius ${fmt(r)} cm.`);
    S.point(o, O); S.givenCircle(O, r, 2.5);
    S.step(T`Find the angle between the radii`, T`Angle between the radii = 180° − ${fmt(angle)}° = ${fmt(beta)}°. Draw radii ${o}${a} and ${o}${b} with this angle.`, "all");
    S.point(a, Ap); S.line(O, Ap); S.angleRay(O, Ap, beta, -1, r); S.point(b, Bp);
    S.calc(T`In quadrilateral ${o}${a}${p}${b} the angles at ${a} and ${b} are 90°, and all four angles add to 360°:`,
      `∠${a}${o}${b} = 360° − 90° − 90° − ${fmt(angle)}°`, `∠${a}${o}${b} = 180° − ${fmt(angle)}° = ${fmt(beta)}°`);
    const tangents = [];
    for (const [Tp, name, side] of [[Ap, a, -1], [Bp, b, 1]]) {
      S.step(T`Tangent at ${name}`, T`Extend ${o}${name} and construct the perpendicular to it at ${name}.`, "new");
      const u = unit(Tp);
      S.line(Tp, add(Tp, mul(u, 0.55 * r)), { role: "aid", st: "build2", d: 0.5 });
      tangents.push([Tp, perpAt(S, Tp, u, 0.4 * r, side)]);
    }
    const P = lineLine(...tangents[0], ...tangents[1]);
    S.step(T`Draw both tangents`, T`The two perpendiculars intersect at ${p}. The angle between the tangents is ${fmt(angle)}°.`, "all");
    for (const Tp of [Ap, Bp]) { S.line(P, toward(P, Tp, dist(P, Tp) + 0.5 * r), { st: "tan", role: "result", d: 1.4 }); S.need(P, Tp); S.need(O, Tp); }
    S.needCircle(O, r);
    S.answer = T`Line ${p}${a} and line ${p}${b} are the required tangents.`;
    S.right(Ap, O, P); S.right(Bp, O, P); S.point(p, P); S.angleMark(P, Ap, Bp, fmt(angle) + "°"); S.wait(2);
    S.why.push(T`In quadrilateral ${o}${a}${p}${b} two angles are 90°, so the angle at ${p} and the angle at ${o} add to 180°.`);
    S.check(`∠${a}${p}${b}`, angleAt(P, Ap, Bp), angle, "°");
    S.check(`∠${o}${a}${p}`, angleAt(Ap, O, P), 90, "°"); S.check(`∠${o}${b}${p}`, angleAt(Bp, O, P), 90, "°");
    S.check(`${p}${a} = ${p}${b} (cm)`, dist(P, Ap), dist(P, Bp));
  }
});

def({
  id: "tangent-ends", group: T`Circles and tangents`, name: T`Tangents at both ends of a chord or arc`,
  fields: [L("r", T`Radius`, 3.4),
    { k: "by", label: T`What is drawn first?`, type: "select", def: "chord", options: [["chord", T`A chord of a given length`], ["arc", T`An arc of a given measure`], ["diameter", T`A diameter`]] },
    L("chord", T`Length of the chord`, 5.7, { show: v => v.by === "chord", max: 60 }),
    A("arc", T`Measure of the arc`, 100, { show: v => v.by === "arc", min: 20, max: 180 }),
    { k: "method", label: T`How are the tangents drawn?`, type: "select", def: "centre", show: v => v.by === "chord", options: [["centre", T`Using the centre`], ["nocentre", T`Without using the centre`]] },
    N("centre", T`Centre name`, "O"), N("ends", T`Names of the two end points`, "MN"),
    Object.assign(N("meet", T`Letter where the two tangents meet (optional)`, "P"), { def: "", optional: true, show: v => v.by !== "diameter" })],
  check(v) {
    if (v.ends.includes(v.centre)) return T`The centre and the two points need different letters.`;
    if (v.by === "chord" && v.chord > 2 * v.r + 1e-9) return W("A chord cannot be longer than the diameter of the circle.");
    if (v.by === "chord" && v.chord < 0.3 * v.r) return T`The chord is too short to draw clearly: take at least 0.3 × the radius.`;
    if (v.by === "chord" && v.method === "nocentre" && v.chord < 0.5 * v.r) return T`Choose a chord of at least 0.5 × the radius.`;
    if (v.meet && v.by !== "diameter") {
      if (v.ends.includes(v.meet) || v.meet === v.centre) return T`Each point needs its own letter.`;
      const half = v.by === "chord" ? Math.asin(Math.min(1, v.chord / (2 * v.r))) : v.arc * RAD / 2;
      if (half > 89.99 * RAD) return W("These two tangents are parallel, so they never meet.");
      if (half > 82 * RAD) return T`The two tangents meet too far away to draw clearly.`;
    }
  },
  text: v => (v.by === "diameter"
    ? T`Draw a circle with centre ${v.centre} and radius ${fmt(v.r)} cm. Draw diameter ${v.ends}. Draw tangents to the circle at ${v.ends[0]} and ${v.ends[1]}.`
    : v.by === "chord" && v.method === "nocentre"
    ? T`Draw a circle of radius ${fmt(v.r)} cm. Draw chord ${v.ends} of length ${fmt(v.chord)} cm. Draw tangents at ${v.ends[0]} and ${v.ends[1]} without using the centre.`
    : v.by === "chord"
    ? T`Draw a circle with centre ${v.centre} and radius ${fmt(v.r)} cm. Draw chord ${v.ends} of length ${fmt(v.chord)} cm. Draw tangents to the circle at ${v.ends[0]} and ${v.ends[1]}.`
    : T`Draw a circle with centre ${v.centre} and radius ${fmt(v.r)} cm. Take arc ${v.ends} of measure ${fmt(v.arc)}°. Draw tangents to the circle at ${v.ends[0]} and ${v.ends[1]}.`)
    + (v.meet && v.by !== "diameter" ? T` Let the two tangents meet at ${v.meet}.` : ""),
  build(S, v) {
    const { r, centre: o } = v, [m, n] = v.ends, O = V(0, 0), name = v.by === "diameter" ? "" : v.meet || "";
    const half = v.by === "diameter" ? Math.PI / 2 : v.by === "chord" ? Math.asin(Math.min(1, v.chord / (2 * r))) : v.arc * RAD / 2;
    const Mp = polar(O, r, Math.PI / 2 + half), Np = polar(O, r, Math.PI / 2 - half);
    const meet = half < (name ? 83 : 66) * RAD, apex = meet ? V(0, r / Math.cos(half)) : null, flat = half > 89.99 * RAD;
    if (v.by === "chord" && v.method === "nocentre") return chordNoCentre(S, v, { O, Mp, Np, half, apex, name });
    S.step(T`Draw the circle`, T`Draw a circle with centre ${o} and radius ${fmt(r)} cm.`);
    S.point(o, O); S.givenCircle(O, r, 4.2);
    if (v.by === "diameter") {
      S.step(T`Draw diameter ${m}${n}`, T`Draw a line through the centre ${o}, intersecting the circle at ${m} and ${n}. Seg ${m}${n} is a diameter.`, "all");
      S.line(Mp, Np); S.point(m, Mp); S.point(n, Np);
    } else if (v.by === "chord") {
      S.step(T`Draw chord ${m}${n}`, T`Take a point ${m} on the circle. With ${m} as centre and radius ${fmt(v.chord)} cm, draw an arc intersecting the circle at ${n}. Join seg ${m}${n}.`, "all");
      S.point(m, Mp); S.cut(Mp, Np, { lab: fmt(v.chord) + " cm" }); S.point(n, Np); S.line(Mp, Np); S.tag(Mp, Np, fmt(v.chord) + " cm", { keep: true });
    } else {
      S.step(T`Mark arc ${m}${n}`, T`Draw radius ${o}${m}. Using the protractor, draw ∠${m}${o}${n} = ${fmt(v.arc)}°, whose other arm intersects the circle at ${n}. So m(arc ${m}${n}) = ${fmt(v.arc)}°.`, "all");
      S.point(m, Mp); S.line(O, Mp); S.angleRay(O, Mp, v.arc, -1, r); S.point(n, Np);
    }
    const lines = [];
    for (const [E, name, side] of [[Mp, m, -1], [Np, n, 1]]) {
      S.step(T`Tangent at ${name}`, T`Draw ray ${o}${name} and construct the perpendicular to it at ${name}. This line is the tangent at ${name}.`, "all");
      const u = unit(E);
      S.line(O, add(E, mul(u, 0.55 * r)), { role: "aid", st: "build2", d: 0.5 });
      const K = perpAt(S, E, u, 0.4 * r, side), w = unit(sub(K, E));
      const inner = apex ? dist(E, apex) + 0.35 * r : 1.4 * r, E1 = add(E, mul(w, inner)), E2 = sub(E, mul(w, 1.1 * r));
      S.line(E2, E1, { st: "tan", role: "result", d: 1.4 }); S.right(E, O, E1); S.need(E2, E1);
      lines.push([E, K]);
    }
    if (name) meetPart(S, name, apex, Mp, Np, m, n, { O, o });
    else {
      S.step(T`Observe`, flat ? T`${m}${n} is a diameter, so the two tangents are parallel.` : meet ? T`The two tangents meet at a point. Both tangent lengths from that point are equal.` : T`The two tangents are not parallel. Produced further, they meet at one point.`, "all");
      S.wait(2.4);
    }
    S.answer = T`The lines drawn at ${m} and ${n} are the required tangents.`;
    S.needCircle(O, r); if (v.by !== "arc") S.need(Mp, Np);
    S.why.push(T`A line perpendicular to a radius at its outer end is a tangent to the circle.`);
    if (v.by !== "arc") S.check(`${m}${n} (cm)`, dist(Mp, Np), v.by === "diameter" ? 2 * r : v.chord); else S.check(`∠${m}${o}${n}`, angleAt(O, Mp, Np), v.arc, "°");
    for (const [[E, K], name] of [[lines[0], m], [lines[1], n]]) S.check(`∠(t, ${o}${name})`, angleAt(E, O, K), 90, "°");
    if (apex) { const P1 = lineLine(...lines[0], ...lines[1]); S.check(`d(${m}) = d(${n}) (cm)`, dist(P1, Mp), dist(P1, Np)); }
  }
});

/* the point where two tangents meet, named because the question names it */
function meetPart(S, p, P, A1, A2, a, b, centre) {
  const value = angleAt(P, A1, A2);
  S.step(T`The tangents meet at ${p}`, T`${p}${a} = ${p}${b}, about ${fmt(dist(P, A1))} cm: the two tangent segments from one outside point are equal. ∠${a}${p}${b} is about ${fmt(value)}°.`, "all");
  S.point(p, P); S.tag(P, A1, `≈ ${fmt(dist(P, A1))} cm`, { st: "coral" }); S.tag(P, A2, `≈ ${fmt(dist(P, A2))} cm`, { st: "coral" });
  S.angleMark(P, A1, A2, `≈ ${fmt(value)}°`);
  if (centre) {
    const { O, o } = centre, op = dist(O, P), r = dist(O, A1);
    S.calc(WHY.tangent(o + a + p), `${p}${a}² = ${o}${p}² − ${o}${a}²`, `${p}${a}² ≈ ${fmt(op)}² − ${fmt(r)}²`, `${p}${a} ≈ ${fmt(dist(P, A1))} cm`);
    S.calc(T`The angle between the tangents and the angle between the radii add to 180°:`, `∠${a}${p}${b} = 180° − ∠${a}${o}${b}`, `∠${a}${p}${b} ≈ 180° − ${fmt(angleAt(O, A1, A2))}° ≈ ${fmt(value)}°`);
  } else S.wait(3);
  S.check(`${p}${a} = ${p}${b} (cm)`, dist(P, A1), dist(P, A2));
}
/* tangents at both ends of a chord without the centre: the tangent-chord angle equals the angle in the alternate segment */
function chordNoCentre(S, v, { O, Mp, Np, half, apex, name }) {
  const { r, chord } = v, [m, n] = v.ends, t = namer([m, n, name, v.centre])("R", "Q", "S"), Z = polar(O, r, Math.PI / 2 + half + 0.56 * (2 * Math.PI - 2 * half));
  S.step(T`Draw the circle`, T`Draw a circle of radius ${fmt(r)} cm. The centre will not be used for the tangents.`, "new", { kind: "important", text: T`IMPORTANT · tangents without using the centre`, say: T`Important. We will not use the centre to draw these tangents` });
  S.givenCircle(O, r, 0.5, { fade: true });
  S.step(T`Draw chord ${m}${n}`, T`Take a point ${m} on the circle. With ${m} as centre and radius ${fmt(chord)} cm, draw an arc intersecting the circle at ${n}. Join seg ${m}${n}.`, "all");
  S.point(m, Mp); S.cut(Mp, Np, { lab: fmt(chord) + " cm" }); S.point(n, Np); S.line(Mp, Np); S.tag(Mp, Np, fmt(chord) + " cm", { keep: true });
  S.step(T`Take a third point ${t}`, T`Take a point ${t} on the other arc and join seg ${t}${m} and seg ${t}${n}.`, "all");
  S.point(t, Z); S.line(Z, Mp, { role: "aid", st: "build2" }); S.line(Z, Np, { role: "aid", st: "build2" });
  const away = sub(mul(mid(Mp, Np), 2), Z), lines = [];
  for (const [E, other, end] of [[Mp, Np, m], [Np, Mp, n]]) {
    S.step(T`Tangent at ${end}`, T`At ${end} construct an angle equal to ∠${m}${t}${n}, with chord ${m}${n} as one arm, on the side opposite to ${t}. Its other arm is the tangent at ${end}.`, "all");
    const J = copyAngle(S, Z, Mp, Np, E, other, away, 0.42 * Math.min(chord, dist(Z, Mp), dist(Z, Np)));
    let w = unit(sub(J, E));
    if (dot(w, sub(V(0, r / Math.max(0.05, Math.cos(half))), E)) < 0) w = mul(w, -1); // toward where they meet
    const inner = apex ? dist(E, apex) + 0.35 * r : 1.4 * r, E1 = add(E, mul(w, inner)), E2 = sub(E, mul(w, 1.1 * r));
    S.line(E2, E1, { st: "tan", role: "result", d: 1.4 }); S.need(E2, E1);
    lines.push([E, J]);
  }
  if (name) meetPart(S, name, apex, Mp, Np, m, n);
  else S.wait(2.4);
  S.answer = T`The lines drawn at ${m} and ${n} are the required tangents.`;
  S.needCircle(O, r); S.need(Mp, Np); S.need(Z, Mp); S.need(Z, Np);
  S.why.push(T`The angle between a tangent and a chord equals the angle in the alternate segment (tangent–secant angle theorem).`);
  S.check(`${m}${n} (cm)`, dist(Mp, Np), chord);
  for (const [[E, J], end, other] of [[lines[0], m, Np], [lines[1], n, Mp]]) {
    S.check(`∠(t, ${m}${n}) = ∠${m}${t}${n}`, angleAt(E, other, J), angleAt(Z, Mp, Np), "°");
    S.check(`∠(t, r) ${end}`, angleAt(E, O, J), 90, "°");
  }
}

for (const [mode, id, name, fields] of [
  ["sss", "tri-sss", T`Three sides (SSS)`, [triName, L("a", T`Side {1}{2}`, 6), L("b", T`Side {2}{0}`, 5), L("c", T`Side {0}{1}`, 5.5)]],
  ["sas", "tri-sas", T`Two sides and included angle (SAS)`, [triName, L("c", T`Side {0}{1}`, 5), A("angB", "∠{1}", 55), L("a", T`Side {1}{2}`, 6)]],
  ["asa", "tri-asa", T`Two angles and included side (ASA)`, [triName, L("a", T`Side {1}{2}`, 6), A("angB", "∠{1}", 60), A("angC", "∠{2}", 45)]]
]) def({
  id, group: T`Triangles`, name, fields,
  check: v => triError(mode, v),
  text: v => T`Construct Δ${v.name} such that ${triText(mode, v, v.name)}.`,
  build(S, v) { const [a, b, c] = v.name, t = triangle(S, mode, v, v.name); S.answer = T`Δ${a}${b}${c} is the required triangle.`; S.wait(2); checkTriangle(S, mode, v, v.name, t); }
});

def({
  id: "tri-rhs", group: T`Triangles`, name: T`Right angle, hypotenuse and one side`,
  fields: [triName, L("h", T`Hypotenuse {0}{2}`, 6.5), L("a", T`Side {1}{2}`, 4)],
  check(v) {
    if (v.h <= v.a + 1e-9) return W("No triangle exists: the hypotenuse must be longer than the side.");
    if (v.h <= v.a * 1.01) return T`The hypotenuse is too close to the side to draw clearly.`;
  },
  text: v => T`Construct Δ${v.name} such that ∠${v.name[1]} = 90°, hypotenuse ${v.name[0]}${v.name[2]} = ${fmt(v.h)} cm and ${v.name[1]}${v.name[2]} = ${fmt(v.a)} cm.`,
  build(S, v) {
    const [a, b, c] = v.name, { A: Ap, B, C } = rhsTriangle(S, v, v.name);
    S.wait(2);
    S.needTriangle(Ap, B, C);
    S.answer = T`Δ${a}${b}${c} is the required triangle.`;
    S.check(`∠${b}`, angleAt(B, Ap, C), 90, "°"); S.check(`${a}${c} (cm)`, dist(Ap, C), v.h); S.check(`${b}${c} (cm)`, dist(B, C), v.a);
  }
});

def({
  id: "tri-sum", group: T`Triangles`, name: T`Base, base angle and sum of other two sides`,
  fields: [triName, L("a", T`Base {1}{2}`, 6), A("angB", "∠{1}", 60), L("s", "{0}{1} + {0}{2}", 9, { max: 60 })],
  check(v) {
    if (v.s <= v.a + 1e-9) return W("No triangle exists: the sum of the two sides must be more than the base.");
    if (v.s <= v.a * 1.05) return T`The sum is too close to the base to draw clearly.`;
    const t = (v.s ** 2 - v.a ** 2) / (2 * (v.s - v.a * Math.cos(v.angB * RAD)));
    const P = polar(V(0, 0), t, v.angB * RAD), C = V(v.a, 0);
    if (Math.min(angleAt(P, V(0, 0), C), angleAt(C, P, V(0, 0))) < 5) return T`This triangle is almost flat, so it cannot be drawn clearly.`;
  },
  text: v => T`Construct Δ${v.name} in which ${v.name[1]}${v.name[2]} = ${fmt(v.a)} cm, ∠${v.name[1]} = ${fmt(v.angB)}° and ${v.name[0]}${v.name[1]} + ${v.name[0]}${v.name[2]} = ${fmt(v.s)} cm.`,
  build(S, v) {
    const [a, b, c] = v.name, B = V(0, 0), C = V(v.a, 0), d = namer([a, b, c])("D", "E"), D = polar(B, v.s, v.angB * RAD);
    S.step(T`Draw the base ${b}${c}`, T`Draw seg ${b}${c} = ${fmt(v.a)} cm.`);
    S.point(b, B); S.measure(B, C); S.point(c, C);
    S.step(T`Draw ∠${b} = ${fmt(v.angB)}°`, T`At ${b} draw a ray making ${fmt(v.angB)}° with ${b}${c}.`, "all");
    S.angleRay(B, C, v.angB, 1, v.s + 0.9);
    S.step(T`Mark ${b}${d} = ${fmt(v.s)} cm`, T`On the ray mark point ${d} so that ${b}${d} = ${fmt(v.s)} cm. Join ${d}${c}.`, "all");
    S.cut(B, D, { lab: fmt(v.s) + " cm", d: 1 }); S.point(d, D); S.line(D, C, { role: "aid", st: "build2" });
    const u = unit(sub(C, D)), Ap = lineLine(mid(D, C), add(mid(D, C), perp(u)), B, D);
    S.step(T`Bisect seg ${d}${c}`, T`Draw the perpendicular bisector of seg ${d}${c}, intersecting seg ${b}${d} at ${a}.`, "all");
    perpBisector(S, D, C, [Ap]); S.point(a, Ap);
    S.step(T`Join ${a}${c}`, T`Join seg ${a}${c}.`, "all");
    S.line(Ap, C, { st: "ans", role: "result" }); S.line(B, Ap, { st: "ans", role: "result" }); S.line(B, C, { st: "ans", role: "result" }); S.wait(2);
    S.needTriangle(Ap, B, C);
    S.answer = T`Δ${a}${b}${c} is the required triangle.`;
    S.why.push(T`${a} is on the perpendicular bisector of ${d}${c}, so ${a}${d} = ${a}${c}. Then ${a}${b} + ${a}${c} = ${a}${b} + ${a}${d} = ${b}${d}.`);
    S.check(`${b}${c} (cm)`, dist(B, C), v.a); S.check(`∠${b}`, angleAt(B, Ap, C), v.angB, "°"); S.check(`${a}${b} + ${a}${c} (cm)`, dist(Ap, B) + dist(Ap, C), v.s);
  }
});

def({
  id: "tri-diff", group: T`Triangles`, name: T`Base, base angle and difference of other two sides`,
  fields: [triName, L("a", T`Base {1}{2}`, 6.5), A("angB", "∠{1}", 50), L("k", T`Difference of {0}{1} and {0}{2}`, 2.5, { min: 0.3 }),
    { k: "which", label: T`Which side is longer?`, type: "select", def: "first", options: [["first", T`{0}{1} is longer`], ["second", T`{0}{2} is longer`]] }],
  check(v) {
    if (v.k >= v.a - 1e-9) return W("No triangle exists: the difference of two sides must be less than the base.");
    if (v.k >= v.a * 0.95) return T`The difference is too close to the base to draw clearly.`;
    const cs = v.a * Math.cos(v.angB * RAD), den = 2 * (v.which === "first" ? cs - v.k : cs + v.k);
    if (den <= 0) return W("No triangle exists with this angle and difference.");
    if (den <= 0.05) return T`No sensible triangle exists with these values.`;
    const len = (v.a ** 2 - v.k ** 2) / den;
    if (len > 60) return T`No sensible triangle exists with these values.`;
    const P = polar(V(0, 0), len, v.angB * RAD), C = V(v.a, 0);
    if (Math.min(angleAt(P, V(0, 0), C), angleAt(C, P, V(0, 0))) < 5) return T`This triangle is almost flat, so it cannot be drawn clearly.`;
  },
  text: v => { const [a, b, c] = v.name; return T`Construct Δ${v.name} in which ${b}${c} = ${fmt(v.a)} cm, ∠${b} = ${fmt(v.angB)}° and ${v.which === "first" ? `${a}${b} − ${a}${c}` : `${a}${c} − ${a}${b}`} = ${fmt(v.k)} cm.`; },
  build(S, v) {
    const [a, b, c] = v.name, B = V(0, 0), C = V(v.a, 0), d = namer([a, b, c])("D", "E"), first = v.which === "first";
    const ray = polar(B, 1, v.angB * RAD), D = polar(B, first ? v.k : -v.k, v.angB * RAD);
    const Ap = lineLine(mid(D, C), add(mid(D, C), perp(unit(sub(C, D)))), B, ray);
    S.step(T`Draw the base ${b}${c}`, T`Draw seg ${b}${c} = ${fmt(v.a)} cm.`);
    S.point(b, B); S.measure(B, C); S.point(c, C);
    S.step(T`Draw ∠${b} = ${fmt(v.angB)}°`, T`At ${b} draw a ray making ${fmt(v.angB)}° with ${b}${c}.` + (first ? "" : T` Extend the ray backwards below ${b}.`), "all", first ? null : { kind: "important", text: T`IMPORTANT · ${a}${c} is longer, so extend the ray backwards`, say: T`Important. Extend the ray backwards` });
    S.angleRay(B, C, v.angB, 1, dist(B, Ap) * 1.15 + 0.6);
    if (!first) S.line(B, polar(B, -(v.k + 0.8), v.angB * RAD), { role: "aid", st: "build2" });
    S.step(T`Mark ${b}${d} = ${fmt(v.k)} cm`, first ? T`Mark point ${d} on the ray so that ${b}${d} = ${fmt(v.k)} cm. Join ${d}${c}.` : T`Mark point ${d} on the opposite ray so that ${b}${d} = ${fmt(v.k)} cm. Join ${d}${c}.`, "all");
    S.cut(B, D, { lab: fmt(v.k) + " cm", d: 1 }); S.point(d, D); S.line(D, C, { role: "aid", st: "build2" });
    S.step(T`Bisect seg ${d}${c}`, T`Draw the perpendicular bisector of seg ${d}${c}, intersecting the ray from ${b} at ${a}.`, "all");
    perpBisector(S, D, C, [Ap]); S.point(a, Ap);
    S.step(T`Join ${a}${c}`, T`Join seg ${a}${c}.`, "all");
    S.line(Ap, C, { st: "ans", role: "result" }); S.line(B, Ap, { st: "ans", role: "result" }); S.line(B, C, { st: "ans", role: "result" }); S.wait(2);
    S.needTriangle(Ap, B, C);
    S.answer = T`Δ${a}${b}${c} is the required triangle.`;
    S.why.push(T`${a} is on the perpendicular bisector of ${d}${c}, so ${a}${d} = ${a}${c}. The difference of the two sides is therefore ${b}${d}.`);
    S.check(`${b}${c} (cm)`, dist(B, C), v.a); S.check(`∠${b}`, angleAt(B, Ap, C), v.angB, "°");
    S.check(first ? `${a}${b} − ${a}${c} (cm)` : `${a}${c} − ${a}${b} (cm)`, first ? dist(Ap, B) - dist(Ap, C) : dist(Ap, C) - dist(Ap, B), v.k);
  }
});

def({
  id: "tri-perimeter", group: T`Triangles`, name: T`Perimeter and two base angles`,
  fields: [triName, L("p", T`Perimeter`, 12, { min: 2, max: 60 }), A("angB", "∠{1}", 70, { min: 20, max: 140 }), A("angC", "∠{2}", 60, { min: 20, max: 140 })],
  check(v) {
    if (v.angB + v.angC >= 180) return W("No triangle exists: the two angles already add to 180° or more.");
    if (v.angB + v.angC >= 170) return T`The two angles add to almost 180°, which cannot be drawn clearly.`;
  },
  text: v => T`Construct Δ${v.name} in which ∠${v.name[1]} = ${fmt(v.angB)}°, ∠${v.name[2]} = ${fmt(v.angC)}° and perimeter = ${fmt(v.p)} cm.`,
  build(S, v) {
    const [a, b, c] = v.name, n = namer([a, b, c]), x = n("P", "X"), y = n("Q", "Y"), X = V(0, 0), Y = V(v.p, 0);
    const Ap = lineLine(X, polar(X, 1, v.angB / 2 * RAD), Y, polar(Y, 1, Math.PI - v.angC / 2 * RAD));
    const B = lineLine(mid(X, Ap), add(mid(X, Ap), perp(unit(sub(Ap, X)))), X, Y);
    const C = lineLine(mid(Y, Ap), add(mid(Y, Ap), perp(unit(sub(Ap, Y)))), X, Y);
    S.step(T`Draw the perimeter`, T`Draw seg ${x}${y} = perimeter = ${fmt(v.p)} cm.`);
    S.point(x, X); S.measure(X, Y); S.point(y, Y);
    S.step(T`Draw the half angles`, T`At ${x} draw a ray making ${fmt(v.angB / 2)}° (half of ∠${b}) and at ${y} a ray making ${fmt(v.angC / 2)}° (half of ∠${c}) with seg ${x}${y}. Name the point where the rays intersect as ${a}.`, "all");
    S.angleRay(X, Y, v.angB / 2, 1, dist(X, Ap) * 1.12 + 0.3); S.angleRay(Y, X, v.angC / 2, -1, dist(Y, Ap) * 1.12 + 0.3); S.point(a, Ap);
    S.calc(T`${b} will be chosen with ${b}${x} = ${b}${a}. Then the two base angles of Δ${a}${b}${x} are equal and together make ∠${b}. The same holds at ${c}:`,
      `∠${a}${x}${b} = ∠${b} ÷ 2 = ${fmt(v.angB)}° ÷ 2 = ${fmt(v.angB / 2)}°`, `∠${a}${y}${c} = ∠${c} ÷ 2 = ${fmt(v.angC)}° ÷ 2 = ${fmt(v.angC / 2)}°`);
    S.step(T`Bisect ${a}${x}`, T`Draw the perpendicular bisector of seg ${a}${x}, intersecting seg ${x}${y} at ${b}.`, "all");
    perpBisector(S, X, Ap, [B]); S.point(b, B);
    S.step(T`Bisect ${a}${y}`, T`Draw the perpendicular bisector of seg ${a}${y}, intersecting seg ${x}${y} at ${c}.`, "all");
    perpBisector(S, Y, Ap, [C]); S.point(c, C);
    S.step(T`Join the triangle`, T`Join seg ${a}${b} and seg ${a}${c}.`, "all");
    S.line(Ap, B, { st: "ans", role: "result" }); S.line(Ap, C, { st: "ans", role: "result" }); S.line(B, C, { st: "ans", role: "result" }); S.wait(2);
    S.needTriangle(Ap, B, C);
    S.answer = T`Δ${a}${b}${c} is the required triangle.`;
    S.why.push(T`${b} is on the perpendicular bisector of ${a}${x}, so ${b}${x} = ${b}${a}. In the same way ${c}${y} = ${c}${a}. So the three sides together equal ${x}${y}.`);
    S.check(`${a}${b} + ${b}${c} + ${c}${a} (cm)`, dist(Ap, B) + dist(B, C) + dist(C, Ap), v.p);
    S.check(`∠${b}`, angleAt(B, Ap, C), v.angB, "°"); S.check(`∠${c}`, angleAt(C, Ap, B), v.angC, "°");
  }
});

/* ---------- circles of a triangle, as parts that combined questions reuse ---------- */
/* the letter the question gave, if it is free, else the first free one */
const named = (wish, taken, ...prefs) => wish && !taken.includes(wish) ? wish : namer(taken)(...prefs);
/* perpendicular from I on to line PQ by compass; returns the foot and names it d */
function footPerp(S, I, P, Q, d) {
  const h = lineDist(I, P, Q), u = unit(sub(Q, P)), [E, F] = lineCircle(P, Q, I, 1.4 * h);
  if (dot(sub(E, P), u) < 0) S.line(P, sub(E, mul(u, 0.2 * h)), { role: "aid", st: "build2", d: 0.4 });
  if (dot(sub(F, Q), u) > 0) S.line(Q, add(F, mul(u, 0.2 * h)), { role: "aid", st: "build2", d: 0.4 });
  S.cut(I, E); S.cut(I, F);
  const [X, Y] = circleCircle(E, 0.68 * dist(E, F), F, 0.68 * dist(E, F)), K = dist(X, I) > dist(Y, I) ? X : Y;
  S.cut(E, K); S.cut(F, K);
  const D = lineLine(I, K, P, Q);
  S.line(I, D, { role: "aid", st: "build2" }); S.right(D, I, Q); S.point(d, D);
  return D;
}
function circumPart(S, t, [a, b, c], o) {
  const O = lineLine(mid(t.B, t.C), add(mid(t.B, t.C), perp(unit(sub(t.C, t.B)))), mid(t.A, t.B), add(mid(t.A, t.B), perp(unit(sub(t.B, t.A)))));
  S.step(T`Bisect side ${b}${c}`, T`Draw the perpendicular bisector of seg ${b}${c}.`, "all"); perpBisector(S, t.B, t.C, [O]);
  S.step(T`Bisect side ${a}${b}`, T`Draw the perpendicular bisector of seg ${a}${b}. Name the point of intersection of the two bisectors as ${o}.`, "all"); perpBisector(S, t.A, t.B, [O]); S.point(o, O);
  S.step(T`Draw the circumcircle`, T`With ${o} as centre and radius ${o}${a}, draw the circle passing through ${a}, ${b} and ${c}.`, "all");
  const r = dist(O, t.A);
  S.needCircle(O, r); S.circle(O, r, { from: ang(sub(t.A, O)), st: "ans", role: "result", lab: `${o}${a}` }); S.line(O, t.A, { st: "thin", role: "aux", pencil: false, d: 0.4 }); S.tag(O, t.A, `≈ ${fmt(r)} cm`, { st: "mint" }); S.wait(2.4);
  S.why.push(T`Every point of a perpendicular bisector is equally far from both ends of the side, so the meeting point is equally far from all three corners.`);
  return { O, r };
}
/* side: which side the perpendicular (and so the radius) is drawn to */
function incirclePart(S, t, [a, b, c], i, d, side = "12") {
  const { A: Ap, B, C } = t, gap = 0.45 * Math.min(dist(B, C), dist(B, Ap), dist(C, Ap));
  S.step(T`Bisect ∠${b}`, T`Draw the bisector of ∠${a}${b}${c}.`, "all");
  const K1 = bisectAngle(S, B, C, Ap, gap), E1 = lineLine(B, K1, C, Ap);
  S.line(B, toward(B, E1, dist(B, E1) * 0.9), { role: "aid", st: "build2" });
  S.step(T`Bisect ∠${c}`, T`Draw the bisector of ∠${a}${c}${b}. Name the point of intersection of the two bisectors as ${i}.`, "all");
  const K2 = bisectAngle(S, C, Ap, B, gap), I = lineLine(B, K1, C, K2), E2 = lineLine(C, K2, B, Ap);
  S.line(C, toward(C, E2, dist(C, E2) * 0.9), { role: "aid", st: "build2" }); S.point(i, I);
  const [from, to, ends] = side === "01" ? [Ap, B, a + b] : side === "20" ? [C, Ap, c + a] : [B, C, b + c];
  S.step(T`Perpendicular from ${i}`, T`From ${i} draw a perpendicular to seg ${ends[0]}${ends[1]}. Name the foot of the perpendicular as ${d}.`, "new");
  const D = footPerp(S, I, from, to, d);
  S.step(T`Draw the incircle`, T`With ${i} as centre and radius ${i}${d}, draw the circle. It touches all three sides.`, "all");
  const r = dist(I, D);
  S.needCircle(I, r); S.circle(I, r, { from: ang(sub(D, I)), st: "ans", role: "result", lab: `${i}${d}` }); S.disc(I, r); S.tag(I, D, `≈ ${fmt(r)} cm`, { st: "mint" }); S.wait(2.4);
  S.why.push(T`Every point of an angle bisector is equally far from the two arms of the angle, so the meeting point is equally far from all three sides.`);
  return { I, r, D };
}
const inChecks = (S, t, [a, b, c], i, I, r) => { S.check(`d(${i}, ${a}${b}) (cm)`, lineDist(I, t.A, t.B), r); S.check(`d(${i}, ${a}${c}) (cm)`, lineDist(I, t.A, t.C), r); S.check(`d(${i}, ${b}${c}) (cm)`, lineDist(I, t.B, t.C), r); };
const circumChecks = (S, t, [a, b, c], o, O) => { S.check(`${o}${a} = ${o}${b} (cm)`, dist(O, t.A), dist(O, t.B)); S.check(`${o}${a} = ${o}${c} (cm)`, dist(O, t.A), dist(O, t.C)); };
const CENTRE = wish => Object.assign(N("centre", T`Centre name`, wish), { def: "", optional: true });

def({
  id: "circumcircle", group: T`Circles of a triangle`, name: T`Circumcircle`,
  fields: [...triFields(), CENTRE("O")],
  check: v => triError(v.mode, v),
  text: v => T`Construct Δ${v.name} in which ${triText(v.mode, v, v.name)}, and draw its circumcircle.` + centreText(v),
  build(S, v) {
    const o = named(v.centre, [...v.name], "O", "P"), t = triangle(S, v.mode, v, v.name), { O } = circumPart(S, t, v.name, o);
    radiusWork(S, "circum", v, t, v.name, o + v.name[0]);
    S.answer = T`The circle with centre ${o} is the required circumcircle of Δ${v.name}.`;
    checkTriangle(S, v.mode, v, v.name, t);
    circumChecks(S, t, v.name, o, O);
  }
});

def({
  id: "incircle", group: T`Circles of a triangle`, name: T`Incircle`,
  fields: [...triFields(), CENTRE("I")],
  check: v => triError(v.mode, v),
  text: v => T`Construct Δ${v.name} in which ${triText(v.mode, v, v.name)}, and draw its incircle.` + centreText(v),
  build(S, v) {
    const [a, b, c] = v.name, i = named(v.centre, [a, b, c], "I", "O"), d = named("", [a, b, c, i], "D", "E"), t = triangle(S, v.mode, v, v.name), { I, r } = incirclePart(S, t, v.name, i, d);
    radiusWork(S, "in", v, t, v.name, i + d);
    S.answer = T`The circle with centre ${i} is the required incircle of Δ${v.name}.`;
    checkTriangle(S, v.mode, v, v.name, t);
    inChecks(S, t, v.name, i, I, r);
  }
});

const similarCheck = v => {
  if (v.m === v.n) return T`With equal ratio numbers the triangles are identical: use two different numbers.`;
  return triError(v.mode, v);
};

def({
  id: "similar-common", group: T`Similar triangles`, name: T`Similar triangle sharing a corner`,
  fields: [sharedName, ...triFields().slice(1), N("fresh", T`Letters for the two new corners`, "PQ"), R("m", T`New side : given side — new part`, 3), R("n", T`New side : given side — given part`, 5)],
  check(v) { if (overlap(v.fresh, v.name)) return T`The new letters must differ from the triangle's letters.`; return similarCheck(v); },
  text: v => { const [a, b, c] = v.name, [p, q] = v.fresh; return T`Construct Δ${v.name} in which ${triText(v.mode, v, v.name)}. Then construct Δ${p}${b}${q} ~ Δ${a}${b}${c} such that ${p}${b} : ${a}${b} = ${v.m} : ${v.n}.`; },
  build(S, v) {
    const [a, b, c] = v.name, [p, q] = v.fresh, t = triangle(S, v.mode, v, v.name), { A: Ap, B, C } = t, k = Math.max(v.m, v.n), ratio = v.m / v.n;
    const span = Math.max(dist(B, C), dist(B, Ap), dist(C, Ap)), u = clamp(dist(B, C) * Math.max(1, ratio) * 1.05 / k, Math.max(0.55, 0.085 * span), 4.5), along = -48 * RAD;
    S.step(T`Mark ${k} equal parts`, T`Draw a ray from ${b} making an acute angle with seg ${b}${c}, on the side opposite to ${a}. With the compass mark ${k} points ${b}₁ to ${b}${SUBS[k]} on it at equal distances.`, "all");
    scaled(S, v.m, v.n, [[p + b, a + b, dist(Ap, B)], [b + q, b + c, dist(B, C)], [p + q, a + c, dist(Ap, C)]]);
    const pts = equalParts(S, B, along, u, k, b), Bn = pts[v.n], Bm = pts[v.m];
    const C2 = add(B, mul(sub(C, B), ratio)), A2 = add(B, mul(sub(Ap, B), ratio));
    if (ratio > 1) {
      S.line(C, toward(B, C, dist(B, C2) + 0.6), { role: "aid", st: "build2", d: 0.5 });
      S.line(Ap, toward(B, Ap, dist(B, A2) + 0.6), { role: "aid", st: "build2", d: 0.5 });
    }
    S.step(T`Join ${b}${SUBS[v.n]} to ${c}`, T`Join seg ${b + SUBS[v.n]}${c}.`, "all"); S.line(Bn, C, { role: "aid", st: "build2" });
    S.step(T`Parallel through ${b}${SUBS[v.m]}`, T`Through ${b}${SUBS[v.m]} draw a line parallel to seg ${b}${SUBS[v.n]}${c} (by copying the angle), intersecting line ${b}${c} at ${q}.`, "all");
    const gap = 0.45 * Math.min(dist(Bn, B), dist(Bn, C), dist(Bm, B));
    const J = copyAngle(S, Bn, B, C, Bm, B, C, gap), Qp = lineLine(Bm, J, B, C);
    S.line(Bm, toward(Bm, Qp, dist(Bm, Qp) * 1.08), { role: "aid", st: "build2" }); S.point(q, Qp, { st: "mint" });
    S.step(T`Parallel through ${q}`, T`Through ${q} draw a line parallel to seg ${c}${a}, intersecting line ${b}${a} at ${p}.`, "all");
    const gap2 = 0.4 * Math.min(dist(C, B), dist(C, Ap), dist(Qp, B));
    const J2 = copyAngle(S, C, B, Ap, Qp, B, Ap, gap2), Pp = lineLine(Qp, J2, B, Ap);
    S.line(Qp, Pp, { st: "ans", role: "result" }); S.point(p, Pp, { st: "mint" });
    S.step(T`The similar triangle`, T`Darken seg ${p}${b} and seg ${b}${q} to show Δ${p}${b}${q}.`, "all");
    S.line(B, Qp, { st: "ans", role: "result" }); S.line(B, Pp, { st: "ans", role: "result" }); S.needTriangle(Pp, B, Qp); S.wait(2.4);
    S.answer = T`Δ${p}${b}${q} is the required triangle, similar to Δ${a}${b}${c}.`;
    S.why.push(T`By the basic proportionality theorem the parallel lines divide the sides in the same ratio ${v.m} : ${v.n}.`);
    checkTriangle(S, v.mode, v, v.name, t);
    S.check(`${p}${b} ÷ ${a}${b}`, dist(Pp, B) / dist(Ap, B), ratio); S.check(`${b}${q} ÷ ${b}${c}`, dist(B, Qp) / dist(B, C), ratio); S.check(`${p}${q} ÷ ${a}${c}`, dist(Pp, Qp) / dist(Ap, C), ratio);
  }
});

def({
  id: "similar-separate", group: T`Similar triangles`, name: T`Two separate similar triangles`,
  fields: [N("name", T`First triangle`, "ABC"), N("other", T`Second triangle`, "PQR"), triFields()[1],
    L("a", T`Side {1}{2}`, 6), L("b", T`Side {2}{0}`, 5, { show: v => v.mode === "sss" }), L("c", T`Side {0}{1}`, 4.5, { show: v => v.mode === "sss" || v.mode === "sas" }), L("h", T`Hypotenuse {0}{2}`, 7.5, { show: v => v.mode === "rhs" }),
    A("angB", "∠{1}", 60, { show: v => v.mode === "sas" || v.mode === "asa" }), A("angC", "∠{2}", 45, { show: v => v.mode === "asa" }),
    R("m", T`First side : second side — first part`, 5), R("n", T`First side : second side — second part`, 3)],
  check(v) { if (overlap(v.name, v.other)) return T`The two triangles need different letters.`; return similarCheck(v); },
  text: v => T`Δ${v.name} ~ Δ${v.other}. In Δ${v.name}, ${triText(v.mode, v, v.name)}. ${v.name[0]}${v.name[1]} : ${v.other[0]}${v.other[1]} = ${v.m} : ${v.n}. Construct both triangles.`,
  build(S, v) {
    const [a, b, c] = v.name, [p, q, r] = v.other, k = v.n / v.m, w = Object.assign({}, v, { a: v.a * k, b: v.b * k, c: v.c * k, h: v.h * k });
    const t1 = triangle(S, v.mode, v, v.name);
    const found = v.mode === "sss" ? `${p}${q} = ${fmt(w.c)} cm, ${q}${r} = ${fmt(w.a)} cm, ${r}${p} = ${fmt(w.b)} cm`
      : v.mode === "sas" ? `${p}${q} = ${fmt(w.c)} cm, ∠${q} = ${fmt(v.angB)}°, ${q}${r} = ${fmt(w.a)} cm`
      : v.mode === "rhs" ? `∠${q} = 90°, ${q}${r} = ${fmt(w.a)} cm, ${p}${r} = ${fmt(w.h)} cm`
        : `${q}${r} = ${fmt(w.a)} cm, ∠${q} = ${fmt(v.angB)}°, ∠${r} = ${fmt(v.angC)}°`;
    S.step(T`Work out the new sides`, T`Corresponding sides are in the ratio ${v.m} : ${v.n} and corresponding angles are equal, so ${found}.`, "all"); S.wait(1);
    scaled(S, v.n, v.m, [[p + q, a + b, dist(t1.A, t1.B)], [q + r, b + c, dist(t1.B, t1.C)], [r + p, c + a, dist(t1.C, t1.A)]]);
    const xs = t => [t.A.x, t.B.x, t.C.x], right = Math.max(...xs(t1)), left2 = Math.min(...xs(thirdCorner(v.mode, w)));
    const t2 = triangle(S, v.mode, w, v.other, right - left2 + Math.max(2.2, 0.3 * (v.a + w.a))); S.wait(2);
    S.answer = T`Δ${v.name} and Δ${v.other} are the required similar triangles.`;
    S.why.push(T`Corresponding sides of similar triangles are in the same ratio.`);
    checkTriangle(S, v.mode, v, v.name, t1); checkTriangle(S, v.mode, w, v.other, t2);
    for (const [i, j, x, y] of [["A", "B", a + b, p + q], ["B", "C", b + c, q + r], ["C", "A", c + a, r + p]])
      S.check(`${y} ÷ ${x}`, dist(t2[i], t2[j]) / dist(t1[i], t1[j]), k);
  }
});

/* ---------- combined and board-style questions ---------- */
const COMBINED = T`Combined and board questions`;
const optional = field => Object.assign(field, { def: "", optional: true });
const fits = (names, ...taken) => names.every(c => c && !taken.includes(c)) && new Set(names).size === names.length;
const SAME = () => T`Each point needs its own letter.`;

/* ---------- a tangent segment of a stated length, which may be a square root ---------- */
/* a length a ruler can set: to the millimetre */
const onRuler = x => Math.abs(x * 10 - Math.round(x * 10)) < 1e-9;
/* how to build √n with ruler lengths: the legs of a right triangle if they exist, else a geometric mean */
function rootPlan(n) {
  for (let x = Math.floor(Math.sqrt(n) * 2) / 2; x >= 0.5; x -= 0.5) {
    const y = Math.sqrt(n - x * x);
    if (y > 0.4 && Math.abs(y * 2 - Math.round(y * 2)) < 1e-9) return { way: "legs", x: Math.max(x, y), y: Math.min(x, y) };
  }
  for (let x = Math.floor(Math.sqrt(n) * 2) / 2; x >= 0.5; x -= 0.5) if (onRuler(n / x) && x + n / x <= 45) return { way: "mean", x, y: n / x };
  return { way: "mean", x: 1, y: n };
}
/* draws a segment of length √n to the left of x = edge and returns its two end letters */
function rootSegment(S, n, edge, name) {
  const plan = rootPlan(n), { x, y } = plan;
  if (plan.way === "legs") {
    const [e, f, h] = [name("X"), name("Y"), name("Z")], E = V(edge - x, 0), F = V(edge, 0), H = V(edge, y), s = 0.4 * Math.min(x, y);
    S.step(T`Construct a segment of length √${fmt(n)}`, T`√${fmt(n)} cm cannot be read on a ruler, so construct it first. Draw seg ${e}${f} = ${fmt(x)} cm and the perpendicular to it at ${f}.`, "new",
      { kind: "important", text: T`IMPORTANT · first construct a length of √${fmt(n)} cm`, say: T`Important. First construct this square root length` });
    S.calc(T`In a right-angled triangle with these two shorter sides, Pythagoras' theorem gives:`, `${e}${h}² = ${fmt(x)}² + ${fmt(y)}² = ${full(x * x)} + ${full(y * y)} = ${fmt(n)}`, `${e}${h} = √${fmt(n)} cm`);
    S.point(e, E); S.measure(E, F); S.point(f, F); S.line(F, V(edge + 1.4 * s, 0), { role: "aid", st: "build2", d: 0.4 });
    perpAt(S, F, V(1, 0), s, 1); S.line(F, V(edge, y * 1.15 + 0.4), { role: "aid", st: "build2" }); S.right(F, E, H);
    S.step(T`Join ${e}${h}`, T`Mark ${h} on the perpendicular with ${f}${h} = ${fmt(y)} cm and join seg ${e}${h}. Its length is √${fmt(n)} cm.`, "all");
    S.cut(F, H, { lab: fmt(y) + " cm" }); S.point(h, H); S.line(E, H, { st: "ans", role: "result" }); S.tag(E, H, `√${fmt(n)} cm`, { keep: true, st: "mint" });
    return { from: E, to: H, names: e + h };
  }
  const [e, f, z, w] = [name("X"), name("Y"), name("Z"), name("W")], E = V(edge - x - y, 0), F = V(edge, 0), Z = V(edge - y, 0), r = (x + y) / 2, C = V(edge - r, 0), W2 = V(edge - y, Math.sqrt(x * y)), s = 0.45 * Math.min(x, y, r);
  S.step(T`Construct a segment of length √${fmt(n)}`, T`√${fmt(n)} cm cannot be read on a ruler, so construct it first. Draw seg ${e}${f} = ${fmt(x + y)} cm and mark ${z} on it with ${e}${z} = ${fmt(x)} cm.`, "new",
    { kind: "important", text: T`IMPORTANT · first construct a length of √${fmt(n)} cm`, say: T`Important. First construct this square root length` });
  S.calc(T`In a semicircle, the square of the height at ${z} equals the product of the two parts of the diameter:`, `${z}${w}² = ${e}${z} × ${z}${f} = ${fmt(x)} × ${fmt(y)} = ${fmt(n)}`, `${z}${w} = √${fmt(n)} cm`);
  S.point(e, E); S.measure(E, F); S.point(f, F); S.cut(E, Z, { lab: fmt(x) + " cm" }); S.point(z, Z);
  S.step(T`Draw a semicircle and a perpendicular`, T`Draw a semicircle on seg ${e}${f} as diameter. Construct the perpendicular to seg ${e}${f} at ${z}, intersecting the semicircle at ${w}. Seg ${z}${w} = √${fmt(n)} cm.`, "all");
  perpBisector(S, E, F); S.arc(C, r, 0, Math.PI, { st: "build2", role: "aid", d: 1.4 });
  if (x < s) S.line(E, V(Z.x - s - 0.2, 0), { role: "aid", st: "build2", d: 0.3 });
  perpAt(S, Z, V(1, 0), s, 1); S.line(Z, V(Z.x, Math.max(W2.y * 1.12 + 0.3, 1.9 * s)), { role: "aid", st: "build2" }); S.right(Z, F, W2);
  S.point(w, W2); S.line(Z, W2, { st: "ans", role: "result" }); S.tag(Z, W2, `√${fmt(n)} cm`, { keep: true, st: "mint" });
  return { from: Z, to: W2, names: z + w };
}

def({
  id: "tangent-length", group: T`Circles and tangents`, name: T`Tangent segment of a given length`,
  fields: [L("r", T`Radius`, 3),
    { k: "by", label: T`The length is`, type: "select", def: "root", options: [["number", T`A number of cm`], ["root", T`A square root, like √40`]] },
    L("l", T`Length of the tangent segment`, 4, { show: v => v.by === "number" }),
    { k: "n", label: T`Number under the √ sign`, def: 40, type: "length", min: 1, max: 900, show: v => v.by === "root" },
    { k: "two", label: T`How many tangent segments?`, type: "select", def: "no", options: [["no", T`One`], ["yes", T`Both`]] },
    N("centre", T`Centre name`, "O"), N("point", T`Outside point name`, "P"),
    Object.assign(N("ends", T`Names of the points of contact`, "AB"), { def: "", optional: true, upto: true })],
  check(v) {
    const used = [v.centre, v.point, ...(v.ends || "")];
    if (new Set(used).size !== used.length) return T`Each point needs its own letter.`;
    const length = v.by === "root" ? Math.sqrt(v.n) : v.l;
    if (length < 0.3 * v.r) return T`The tangent segment is too short to draw clearly: take at least 0.3 × the radius.`;
    if (length > 8 * v.r) return T`The point is too far from the circle to draw clearly.`;
  },
  text: v => {
    const length = v.by === "root" ? `√${fmt(v.n)}` : fmt(v.l), a = (v.ends || "AB")[0], b = (v.ends || "AB")[1];
    return v.two === "yes"
      ? T`Draw a circle with centre ${v.centre} and radius ${fmt(v.r)} cm. Draw tangent segments ${v.point}${a} and ${v.point}${b}, each of length ${length} cm, from an exterior point ${v.point}.`
      : T`Draw a circle with centre ${v.centre} and radius ${fmt(v.r)} cm. Draw a tangent segment ${v.point}${a} of length ${length} cm from an exterior point ${v.point}.`;
  },
  build(S, v) {
    const { r, centre: o, point: p } = v, root = v.by === "root", length = root ? Math.sqrt(v.n) : v.l, two = v.two === "yes";
    const said = root ? `√${fmt(v.n)}` : fmt(v.l), square = root ? v.n : v.l * v.l, d = Math.sqrt(r * r + square);
    const ends = v.ends || "", n = namer([o, p, ...ends]), a = ends[0] || n("A"), b = ends[1] || n("B"), M = V(0, 0);
    const approx = round2(length) && !root ? "" : ` ≈ ${fmt(length)}`;
    const pythagoras = last => [`${o}${p}² = ${o}${a}² + ${p}${a}²`, `${o}${p}² = ${fmt(r)}² + ${root ? `(√${fmt(v.n)})²` : `${fmt(v.l)}²`} = ${full(r * r)} + ${full(square)} = ${full(r * r + square)}`, `${o}${p} = √${full(r * r + square)} ${is(d)} cm`, ...last];
    const byDistance = onRuler(d);
    let Ap, Bp;
    if (byDistance) {
      const P = V(d, 0);
      S.step(T`Draw the circle`, T`Draw a circle with centre ${o} and radius ${fmt(r)} cm.`);
      S.point(o, M); S.givenCircle(M, r, 1.96);
      S.step(T`Take point ${p}`, T`Take point ${p} such that ${o}${p} = ${fmt(d)} cm. This distance is worked out first.`, "all",
        { kind: "important", text: T`IMPORTANT · first find ${o}${p} by calculation`, say: T`Important. First find the distance of the point by calculation` });
      S.calc(WHY.tangent(o + a + p), ...pythagoras(root ? [`${p}${a} = √${fmt(v.n)} ≈ ${fmt(length)} cm`] : []));
      S.measure(M, P); S.point(p, P);
      const m = namer([o, p, a, b])("M", "N");
      ({ Ap, Bp } = tangentsFrom(S, M, r, P, { m: o, p, o: m, a, b }, !two));
      S.why.push(T`∠${o}${a}${p} is an angle in a semicircle, so it is 90°. A line perpendicular to a radius at its end is a tangent.`);
      S.need(M, P);
    } else {
      /* the point of contact is at the top, the tangent runs along the horizontal */
      let tool = null;
      const name = namer([o, p, a, b]);
      if (root && !onRuler(length)) tool = rootSegment(S, v.n, -(r + Math.max(1.5, 0.3 * r)), name);
      Ap = V(0, r); const P = V(length, r), u = V(0, 1), s = 0.45 * Math.min(r, length);
      S.step(T`Draw the circle`, T`Draw a circle with centre ${o} and radius ${fmt(r)} cm.`);
      S.point(o, M); S.givenCircle(M, r, 3.9);
      S.step(T`Draw radius ${o}${a}`, T`Take point ${a} on the circle. Draw ray ${o}${a} and extend it beyond ${a}.`, "all");
      S.point(a, Ap); S.line(M, V(0, r + 1.5 * s), { role: "aid", st: "build2" });
      S.step(T`Perpendicular at ${a}`, T`Construct the perpendicular to ray ${o}${a} at ${a}. This line is the tangent at ${a}.`, "new");
      perpAt(S, Ap, u, s, -1);
      S.line(V(-0.7 * s, r), V(length + Math.max(0.5, 0.12 * length), r), { role: "aid", st: "build2" }); S.right(Ap, M, P);
      S.step(T`Mark point ${p}`, tool ? T`With ${a} as centre and radius equal to seg ${tool.names}, draw an arc intersecting the tangent at ${p}. So ${p}${a} = √${fmt(v.n)} cm.`
        : T`With ${a} as centre and radius ${fmt(length)} cm, draw an arc intersecting the tangent at ${p}.`, "all");
      S.calc(WHY.tangent(o + a + p), ...pythagoras([]));
      S.cut(Ap, P, { lab: tool ? tool.names : fmt(length) + " cm", d: 1 }); S.point(p, P);
      S.line(Ap, P, { st: "ans", role: "result", d: 1.3 }); S.tag(Ap, P, `${tool ? said : fmt(length)} cm`, { st: "mint", keep: true }); S.wait(1.6);
      if (two) {
        const [X, Y] = circleCircle(P, length, M, r);
        Bp = dist(X, Ap) > dist(Y, Ap) ? X : Y;
        S.step(T`The second tangent segment`, T`With ${p} as centre and radius ${p}${a}, draw an arc intersecting the circle at ${b}. Draw seg ${p}${b}.`, "all");
        S.cut(P, Bp, { lab: `${p}${a}`, d: 1 }); S.point(b, Bp); S.line(P, Bp, { st: "ans", role: "result", d: 1.3 });
        S.line(M, Bp, { st: "thin", role: "temp", pencil: false, d: 0.4 }); S.wait(1.6);
      }
      S.why.push(T`A line perpendicular to a radius at its outer end is a tangent to the circle.`);
    }
    const P = byDistance ? V(d, 0) : V(length, r);
    S.answer = two ? T`Seg ${p}${a} and seg ${p}${b} are the required tangent segments, each ${said} cm long.` : T`Seg ${p}${a} is the required tangent segment, ${said} cm long.`;
    S.needCircle(M, r); S.need(P, Ap); if (two) S.need(P, Bp);
    S.check(`${p}${a} (cm)`, dist(P, Ap), length); S.check(`${o}${a} (cm)`, dist(M, Ap), r); S.check(`∠${o}${a}${p}`, angleAt(Ap, M, P), 90, "°");
    if (two) { S.check(`${p}${b} (cm)`, dist(P, Bp), length); S.check(`∠${o}${b}${p}`, angleAt(Bp, M, P), 90, "°"); }
  }
});

def({
  id: "tangent-concentric", group: T`Circles and tangents`, name: T`Concentric circles: tangent to the smaller one`,
  fields: [L("r", T`Smaller radius`, 3), L("big", T`Larger radius`, 5),
    { k: "two", label: T`How many tangent segments?`, type: "select", def: "no", options: [["no", T`One`], ["yes", T`Both`]] },
    N("centre", T`Centre name`, "O"), N("point", T`Point on the larger circle`, "A"),
    Object.assign(N("ends", T`Names of the points of contact`, "BC"), { def: "", optional: true, upto: true })],
  check(v) {
    const used = [v.centre, v.point, ...(v.ends || "")];
    if (new Set(used).size !== used.length) return T`Each point needs its own letter.`;
    if (v.big <= v.r + 1e-9) return W("The second circle must be bigger than the first: a tangent to a circle cannot start from a point inside it.");
    if (v.big < v.r * 1.08) return T`The two circles are too close together to draw clearly: make the larger radius at least 1.08 × the smaller.`;
  },
  text: v => {
    const b = (v.ends || "BC")[0], c = (v.ends || "BC")[1];
    return (v.two === "yes"
      ? T`Draw two concentric circles with centre ${v.centre} and radii ${fmt(v.r)} cm and ${fmt(v.big)} cm. Draw tangent segments ${v.point}${b} and ${v.point}${c} to the smaller circle from a point ${v.point} on the larger circle.`
      : T`Draw two concentric circles with centre ${v.centre} and radii ${fmt(v.r)} cm and ${fmt(v.big)} cm. Draw a tangent segment ${v.point}${b} to the smaller circle from a point ${v.point} on the larger circle.`)
      + T` Measure its length and check it by calculation.`;
  },
  build(S, v) {
    const { r, big, centre: o, point: p } = v, two = v.two === "yes", ends = v.ends || "", n = namer([o, p, ...ends]), a = ends[0] || n("B"), b = ends[1] || n("C"), m = n("M", "N");
    const M = V(0, 0), P = V(big, 0), length = Math.sqrt(big * big - r * r);
    S.step(T`Draw the two circles`, T`With the same centre ${o}, draw circles of radius ${fmt(r)} cm and ${fmt(big)} cm.`);
    S.point(o, M); S.givenCircle(M, r, 1.96); S.givenCircle(M, big, 2.5);
    S.step(T`Take point ${p}`, T`Take point ${p} on the larger circle and draw seg ${o}${p}.`, "all");
    S.point(p, P); S.line(M, P);
    const { Ap, Bp } = tangentsFrom(S, M, r, P, { m: o, p, o: m, a, b }, !two);
    S.step(T`Measure and check`, T`Measure seg ${p}${a}. It is about ${fmt(length)} cm. The calculation gives the same value.`, "all");
    tangentLength(S, { m: o, p, a }, big, r);
    S.answer = two ? T`Seg ${p}${a} and seg ${p}${b} are the required tangent segments, each about ${fmt(length)} cm long.` : T`Seg ${p}${a} is the required tangent segment, about ${fmt(length)} cm long.`;
    S.why.push(T`∠${o}${a}${p} is an angle in a semicircle, so it is 90°. A line perpendicular to a radius at its end is a tangent.`);
    S.needCircle(M, r); S.needCircle(M, big); S.need(M, P); S.need(P, Ap); if (two) S.need(P, Bp);
    S.check(`${o}${p} (cm)`, dist(M, P), big); S.check(`${o}${a} (cm)`, dist(M, Ap), r); S.check(`∠${o}${a}${p}`, angleAt(Ap, M, P), 90, "°"); S.check(`${p}${a} (cm)`, dist(P, Ap), length);
    if (two) S.check(`${p}${b} (cm)`, dist(P, Bp), length);
  }
});

/* ---------- medians and altitudes ---------- */
const cornerChoice = () => ({ k: "from", label: T`From which corner?`, type: "select", def: "0", options: [["0", "{0}"], ["1", "{1}"], ["2", "{2}"], ["12", T`{1} and {2}`], ["01", T`{0} and {1}`], ["02", T`{0} and {2}`], ["012", T`{0}, {1} and {2}`]] });
const cornersOf = v => [...v.from].map(Number);
/* is there a right angle, and at which corner (0, 1 or 2)? */
function rightCorner(t) {
  const c = [t.A, t.B, t.C];
  return [0, 1, 2].find(i => Math.abs(angleAt(c[i], c[(i + 1) % 3], c[(i + 2) % 3]) - 90) < 1e-6);
}
/* one letter for each foot: the question's letters if they are free */
function feetNames(v, wanted, extra) {
  const given = v.feet && ![...v.feet].some(c => v.name.includes(c)) ? v.feet : "";
  const n = namer([...v.name, ...given, ...extra]);
  return wanted.map((i, k) => given[k] || n(...(wanted.length > 1 ? ["D", "E", "F"].slice(k) : ["D", "M"])));
}
const feetField = label => ({ k: "feet", label, type: "name", size: 3, def: "", optional: true, upto: true });
const feetClash = v => (v.feet && [...v.feet].some(c => v.name.includes(c))) || (v.from.length === 3 && v.meet && (v.name + (v.feet || "")).includes(v.meet));

def({
  id: "median", group: T`Triangles`, name: T`Medians of a triangle`,
  fields: [...triFields(), cornerChoice(), feetField(T`Names of the midpoints (optional)`),
    optional(Object.assign(N("meet", T`Name of the point where the medians meet (optional)`, "G"), { show: v => v.from.length === 3 }))],
  check(v) {
    const bad = triError(v.mode, v);
    if (bad) return bad;
    if (feetClash(v)) return SAME();
  },
  text: v => T`Construct Δ${v.name} in which ${triText(v.mode, v, v.name)}.`
    + (v.from.length === 3 ? T` Draw all its three medians.` : v.from.length === 2 ? T` Draw the medians from ${v.name[+v.from[0]]} and ${v.name[+v.from[1]]}.` : T` Draw the median from ${v.name[+v.from]} and measure it.`),
  build(S, v) {
    const wanted = cornersOf(v), every = wanted.length === 3, g = every ? named(v.meet, [...v.name, ...(v.feet || "")], "G", "O") : "";
    const t = triangle(S, v.mode, v, v.name), corners = [t.A, t.B, t.C], right = rightCorner(t), mids = feetNames(v, wanted, [g]), drawn = [];
    wanted.forEach((i, k) => {
      const j = (i + 1) % 3, l = (i + 2) % 3, a = v.name[i], b = v.name[j], c = v.name[l], d = mids[k], side = dist(corners[j], corners[l]);
      const D = mid(corners[j], corners[l]);
      S.step(T`Midpoint of side ${b}${c}`, T`Draw the perpendicular bisector of seg ${b}${c}. It intersects seg ${b}${c} at its midpoint ${d}.`, "all");
      perpBisector(S, corners[j], corners[l]); S.point(d, D);
      S.calc(T`A median joins a corner to the midpoint of the opposite side, so:`, `${b}${d} = ${d}${c} = ${b}${c} ÷ 2 ${round2(side) ? "=" : "≈"} ${fmt(side)} ÷ 2 ${is(side / 2)} cm`);
      S.step(T`Draw median ${a}${d}`, T`Join seg ${a}${d}. It is the median from ${a}.`, "all");
      S.line(corners[i], D, { st: "ans", role: "result", d: 1.2 }); S.tag(corners[i], D, `≈ ${fmt(dist(corners[i], D))} cm`, { st: "mint" }); S.need(corners[i], D); S.wait(1.6);
      if (right === i) {
        if (v.mode === "sss") S.calc(T`By the converse of Pythagoras' theorem, ∠${a} is a right angle:`, `${a}${b}² + ${a}${c}² = ${full(dist(corners[i], corners[j]) ** 2)} + ${full(dist(corners[i], corners[l]) ** 2)} = ${full(side * side)} = ${b}${c}²`);
        S.calc(T`In a right-angled triangle the median on the hypotenuse is half of the hypotenuse:`, `${a}${d} = ½ × ${b}${c} = ½ × ${fmt(side)} ${is(side / 2)} cm`);
      }
      drawn.push({ a, d, D, C: corners[i], j, l });
    });
    S.needTriangle(t.A, t.B, t.C);
    if (every) {
      const G = V((t.A.x + t.B.x + t.C.x) / 3, (t.A.y + t.B.y + t.C.y) / 3), one = drawn[0];
      S.step(T`The centroid`, T`The three medians pass through one point ${g}, called the centroid.`, "all");
      S.point(g, G); S.wait(1.4);
      S.calc(T`The centroid divides every median in the ratio 2 : 1 from the corner:`, `${one.a}${g} : ${g}${one.d} = 2 : 1`, `${one.a}${g} = 2/3 × ${one.a}${one.d} ≈ 2/3 × ${fmt(dist(one.C, one.D))} ≈ ${fmt(dist(one.C, G))} cm`);
      S.answer = T`Seg ${drawn[0].a}${drawn[0].d}, seg ${drawn[1].a}${drawn[1].d} and seg ${drawn[2].a}${drawn[2].d} are the medians, and ${g} is the centroid.`;
      for (const m of drawn) S.check(`∠${m.a}${g}${m.d}`, angleAt(G, m.C, m.D), 180, "°");
    } else if (drawn.length === 2) S.answer = T`Seg ${drawn[0].a}${drawn[0].d} and seg ${drawn[1].a}${drawn[1].d} are the medians.`;
    else {
      const m = drawn[0];
      S.answer = right === wanted[0] ? T`Seg ${m.a}${m.d} is the median on the hypotenuse. Observation: its length is half of the hypotenuse.` : T`Seg ${m.a}${m.d} is the required median.`;
      if (right === wanted[0]) S.check(`${m.a}${m.d} = ½ ${[m.j, m.l].sort().map(k => v.name[k]).join("")} (cm)`, dist(m.C, m.D), dist(corners[m.j], corners[m.l]) / 2);
    }
    checkTriangle(S, v.mode, v, v.name, t);
    for (const m of drawn) S.check(`${v.name[m.j]}${m.d} = ${m.d}${v.name[m.l]} (cm)`, dist(corners[m.j], m.D), dist(m.D, corners[m.l]));
  }
});

def({
  id: "altitude", group: T`Triangles`, name: T`Altitudes of a triangle`,
  fields: [...triFields(), cornerChoice(), feetField(T`Names of the feet of the altitudes (optional)`),
    optional(Object.assign(N("meet", T`Name of the point where the altitudes meet (optional)`, "H"), { show: v => v.from.length === 3 }))],
  check(v) {
    const bad = triError(v.mode, v);
    if (bad) return bad;
    if (feetClash(v)) return SAME();
    const t = thirdCorner(v.mode, v), c = [t.A, t.B, t.C];
    if ([0, 1, 2].some(i => angleAt(c[i], c[(i + 1) % 3], c[(i + 2) % 3]) > 135)) return T`This triangle is too wide at one corner to draw its altitudes clearly.`;
    if ([0, 1, 2].some(i => { const a = angleAt(c[i], c[(i + 1) % 3], c[(i + 2) % 3]); return Math.abs(a - 90) > 1e-6 && Math.abs(a - 90) < 4; })) return T`One angle is so close to 90° that the figure cannot be drawn clearly.`;
  },
  text: v => T`Construct Δ${v.name} in which ${triText(v.mode, v, v.name)}.`
    + (v.from.length === 3 ? T` Draw all its three altitudes.` : v.from.length === 2 ? T` Draw the altitudes from ${v.name[+v.from[0]]} and ${v.name[+v.from[1]]}.` : T` Draw the altitude from ${v.name[+v.from]} and measure it.`),
  build(S, v) {
    const wanted = cornersOf(v), every = wanted.length === 3, t = triangle(S, v.mode, v, v.name), corners = [t.A, t.B, t.C], right = rightCorner(t);
    const h = right !== undefined ? v.name[right] : every ? named(v.meet, [...v.name, ...(v.feet || "")], "H", "O") : "";
    const feet = feetNames(v, wanted, [h]), drawn = [];
    const sides = [dist(t.B, t.C), dist(t.C, t.A), dist(t.A, t.B)];
    wanted.forEach((i, k) => {
      const j = (i + 1) % 3, l = (i + 2) % 3, a = v.name[i], b = v.name[j], c = v.name[l];
      if (right === j || right === l) { // a leg of a right-angled triangle is itself an altitude
        const other = right === j ? j : l, e = v.name[other];
        S.step(T`Altitude from ${a}`, T`∠${e} = 90°, so side ${a}${e} is itself the altitude from ${a}.`, "all");
        S.line(corners[i], corners[other], { st: "ans", role: "result", d: 1.2 }); S.tag(corners[i], corners[other], `≈ ${fmt(dist(corners[i], corners[other]))} cm`, { st: "mint" }); S.wait(1.6);
        drawn.push({ a, d: e, D: corners[other], C: corners[i], j, l });
        return;
      }
      const d = feet[k];
      S.step(T`Perpendicular from ${a} to ${b}${c}`, T`From ${a} draw a perpendicular to seg ${b}${c}, extending the side if needed. Name the foot of the perpendicular as ${d}.`, "all");
      const D = footPerp(S, corners[i], corners[j], corners[l], d);
      S.line(corners[i], D, { st: "ans", role: "result", d: 1 }); S.tag(corners[i], D, `≈ ${fmt(dist(corners[i], D))} cm`, { st: "mint" }); S.need(corners[i], D); S.wait(1.6);
      if (v.mode === "sss") {
        const [p, q, r] = sides, half = (p + q + r) / 2, area = Math.sqrt(half * (half - p) * (half - q) * (half - r));
        S.calc(T`The length of an altitude can be checked with the area, using Heron's formula:`, `s = (${fmt(p)} + ${fmt(q)} + ${fmt(r)}) ÷ 2 ${is(half)}`,
          `A(Δ${v.name}) = √(${full(half)} × ${full(half - p)} × ${full(half - q)} × ${full(half - r)}) ${is(area)} cm²`, `${a}${d} = 2 × ${fmt(area)} ÷ ${fmt(sides[i])} ≈ ${fmt(2 * area / sides[i])} cm`);
      } else S.calc(WHY.measured());
      drawn.push({ a, d, D, C: corners[i], j, l });
    });
    S.needTriangle(t.A, t.B, t.C);
    if (every) {
      if (right === undefined) {
        const H = lineLine(corners[0], drawn[0].D, corners[1], drawn[1].D);
        S.step(T`The orthocentre`, T`Extend the altitudes where needed. They pass through one point ${h}, called the orthocentre.`, "all");
        for (const m of drawn) {
          const u = sub(m.D, m.C), k = dot(sub(H, m.C), u) / dot(u, u);
          if (k > 1) S.line(m.D, H, { role: "aid", st: "build2", d: 0.6 }); else if (k < 0) S.line(m.C, H, { role: "aid", st: "build2", d: 0.6 });
        }
        S.point(h, H); S.wait(2);
        for (const m of drawn) S.check(`d(${h}, ${m.a}${m.d}) (cm)`, lineDist(H, m.C, m.D), 0);
      } else { S.step(T`The orthocentre`, T`In a right-angled triangle the three altitudes pass through the corner of the right angle, ${h}.`, "all"); S.ping(corners[right], "mint"); S.wait(2); }
      S.answer = T`Seg ${drawn[0].a}${drawn[0].d}, seg ${drawn[1].a}${drawn[1].d} and seg ${drawn[2].a}${drawn[2].d} are the altitudes, and ${h} is the orthocentre.`;
    } else S.answer = drawn.length === 2 ? T`Seg ${drawn[0].a}${drawn[0].d} and seg ${drawn[1].a}${drawn[1].d} are the altitudes.` : T`Seg ${drawn[0].a}${drawn[0].d} is the required altitude.`;
    checkTriangle(S, v.mode, v, v.name, t);
    for (const m of drawn) S.check(`∠(${m.a}${m.d}, ${v.name[m.j]}${v.name[m.l]})`, Math.acos(Math.min(1, Math.abs(dot(unit(sub(m.D, m.C)), unit(sub(corners[m.l], corners[m.j])))))) / RAD, 90, "°");
  }
});

const sidesOf = v => { const t = thirdCorner(v.mode, v); return [dist(t.B, t.C), dist(t.C, t.A), dist(t.A, t.B)]; };
const inradius = v => { const t = thirdCorner(v.mode, v), [a, b, c] = sidesOf(v); return Math.abs(cross(sub(t.B, t.A), sub(t.C, t.A))) / (a + b + c); };
/* the corners named in a sentence: "B", "B and C", "A, B and C" */
const listed = letters => letters.length === 1 ? letters[0] : letters.length === 2 ? T`${letters[0]} and ${letters[1]}` : T`${letters[0]}, ${letters[1]} and ${letters[2]}`;

def({
  id: "circum-tangents", group: COMBINED, name: T`Circumcircle with tangents at the corners`,
  fields: [...triFields(),
    { k: "at", label: T`Tangents at which corners?`, type: "select", def: "12", options: [["12", T`{1} and {2}`], ["01", T`{0} and {1}`], ["02", T`{0} and {2}`], ["0", "{0}"], ["1", "{1}"], ["2", "{2}"], ["012", T`{0}, {1} and {2}`]] },
    CENTRE("O"),
    optional(Object.assign(N("meet", T`Letter where the two tangents meet (optional)`, "P"), { show: v => v.at.length === 2 }))],
  check(v) {
    const bad = triError(v.mode, v);
    if (bad) return bad;
    const meet = v.at.length === 2 ? v.meet || "" : "";
    if ((v.centre && v.name.includes(v.centre)) || (meet && (v.name.includes(meet) || meet === v.centre))) return SAME();
    if (meet) {
      const t = thirdCorner(v.mode, v), c = [t.A, t.B, t.C], third = [0, 1, 2].find(i => !v.at.includes(String(i)));
      const A3 = angleAt(c[third], c[(third + 1) % 3], c[(third + 2) % 3]);
      if (Math.abs(A3 - 90) < 0.01) return W("These two tangents are parallel, so they never meet.");
      if (Math.abs(A3 - 90) < 6) return T`The two tangents meet too far away to draw clearly.`;
    }
  },
  text: v => T`Construct Δ${v.name} in which ${triText(v.mode, v, v.name)}, and draw its circumcircle. Draw tangents to the circle at ${listed([...v.at].map(i => v.name[+i]))}.`
    + (v.at.length === 2 && v.meet ? T` Let the two tangents meet at ${v.meet}.` : "") + centreText(v),
  build(S, v) {
    const names = [...v.name], meet = v.at.length === 2 ? v.meet || "" : "", o = named(v.centre, [...names, meet], "O", "M", "Q");
    const t = triangle(S, v.mode, v, v.name), { O, r } = circumPart(S, t, v.name, o), corners = [t.A, t.B, t.C], at = [...v.at].map(Number);
    radiusWork(S, "circum", v, t, v.name, o + v.name[0]);
    /* where two of the chosen tangents meet; null when parallel */
    const meetOf = (i, j) => {
      const u = unit(sub(corners[i], O)), w = unit(sub(corners[j], O)), cs = clamp(dot(u, w), -1, 1);
      return cs < -0.99999 ? null : add(O, mul(unit(add(u, w)), r / Math.cos(Math.acos(cs) / 2)));
    };
    const near = (P, far) => P && dist(P, O) <= far * r, lines = [];
    for (const i of at) {
      const E = corners[i], u = unit(sub(E, O)), w = perp(u), name = v.name[i];
      const meets = at.filter(j => j !== i).map(j => meetOf(i, j)).filter(P => near(P, meet ? 10 : 3.2)).map(P => dot(sub(P, E), w));
      S.step(T`Tangent at ${name}`, T`Draw ray ${o}${name} and construct the perpendicular to it at ${name}. This line is the tangent at ${name}.`, "all");
      S.line(O, add(E, mul(u, 0.55 * r)), { role: "aid", st: "build2", d: 0.5 });
      perpAt(S, E, u, 0.4 * r, meets.length && meets[0] < 0 ? -1 : 1);
      const lo = Math.min(-1.15 * r, ...meets.map(s => s - 0.25 * r)), hi = Math.max(1.15 * r, ...meets.map(s => s + 0.25 * r));
      const P1 = add(E, mul(w, lo)), P2 = add(E, mul(w, hi));
      S.line(P1, P2, { st: "tan", role: "result", d: 1.4 }); S.right(E, O, P2); S.need(P1, P2);
      lines.push({ E, w, name });
    }
    if (meet) {
      const P = meetOf(at[0], at[1]);
      meetPart(S, meet, P, corners[at[0]], corners[at[1]], v.name[at[0]], v.name[at[1]], { O, o });
    } else S.wait(2.4);
    S.answer = lines.length === 1
      ? T`The circle with centre ${o} is the required circumcircle, and the line drawn at ${lines[0].name} is the required tangent.`
      : T`The circle with centre ${o} is the required circumcircle, and the lines drawn at ${listed(lines.map(l => l.name))} are the required tangents.`;
    S.why.push(T`A line perpendicular to a radius at its outer end is a tangent to the circle.`);
    checkTriangle(S, v.mode, v, v.name, t);
    circumChecks(S, t, v.name, o, O);
    for (const l of lines) {
      S.check(`∠(t, ${o}${l.name})`, angleAt(l.E, O, add(l.E, l.w)), 90, "°");
      S.check(`d(${o}, t) (cm)`, lineDist(O, l.E, add(l.E, l.w)), r);
    }
  }
});

def({
  id: "incircle-tangents", group: COMBINED, name: T`Incircle, then tangents from a point on a perpendicular`,
  fields: [...triFields(),
    { k: "to", label: T`Perpendicular to which side?`, type: "select", def: "12", options: [["12", T`Side {1}{2}`], ["01", T`Side {0}{1}`], ["20", T`Side {2}{0}`]] },
    L("op", T`Distance of the point from the incentre`, 5, { max: 60 }),
    { k: "side", label: T`Which side of the incentre is the point?`, type: "select", def: "toward", options: [["toward", T`Towards the foot of the perpendicular`], ["away", T`The opposite side`]] },
    N("names", T`Incentre, foot of the perpendicular and point`, "ODP")],
  check(v) {
    const bad = triError(v.mode, v);
    if (bad) return bad;
    if (!fits([...v.names], ...v.name)) return SAME();
    const r = inradius(v);
    if (v.op < r - 1e-9) return W("The point would be inside the incircle, so no tangent can be drawn from it.");
    if (v.op <= r + 1e-9) return W("The point would be on the circle, so only one tangent exists there, not two.");
    if (v.op < r * 1.08) return T`The point is too close to the circle to draw clearly: make the distance at least 1.08 × the radius.`;
    if (v.op > r * 14) return T`The point is too far from the circle to draw clearly.`;
  },
  text: v => {
    const [o, d, p] = v.names, side = v.to === "01" ? v.name[0] + v.name[1] : v.to === "20" ? v.name[2] + v.name[0] : v.name[1] + v.name[2];
    return T`Construct Δ${v.name} in which ${triText(v.mode, v, v.name)}, and draw its incircle with centre ${o}. Draw a line through ${o} perpendicular to side ${side}, meeting it at ${d}. Take point ${p} on this line such that ${o}${p} = ${fmt(v.op)} cm and draw two tangents to the incircle from ${p}.`
      + (v.side === "away" ? T` Take ${p} on the opposite side of ${o} from ${d}.` : "");
  },
  build(S, v) {
    const [o, d, p] = v.names, away = v.side === "away", t = triangle(S, v.mode, v, v.name);
    const n = namer([...v.name, o, d, p]), a1 = n("E", "M"), b1 = n("F", "N"), m1 = n("M", "Q", "K");
    const { I, r, D } = incirclePart(S, t, v.name, o, d, v.to), dir = mul(unit(sub(D, I)), away ? -1 : 1), P = add(I, mul(dir, v.op));
    S.step(T`Take point ${p}`, away ? T`Extend ${d}${o} beyond ${o} and mark ${p} on it with ${o}${p} = ${fmt(v.op)} cm.` : T`Extend seg ${o}${d} and mark ${p} on it, towards ${d}, with ${o}${p} = ${fmt(v.op)} cm.`, "all",
      { kind: "important", text: T`IMPORTANT · ${p} may be taken on either side of ${o}`, say: T`Important. The point may be taken on either side of the centre` });
    S.line(I, add(I, mul(dir, v.op + 0.35)), { role: "aid", st: "build2" });
    S.cut(I, P, { lab: fmt(v.op) + " cm" }); S.point(p, P); S.tag(I, P, fmt(v.op) + " cm", { keep: true }); S.need(I, P);
    const { Ap, Bp } = tangentsFrom(S, I, r, P, { m: o, p, o: m1, a: a1, b: b1 });
    tangentLength(S, { m: o, p, a: a1 }, v.op, r);
    S.answer = T`Line ${p}${a1} and line ${p}${b1} are the required tangents.`;
    S.why.push(T`∠${o}${a1}${p} is an angle in a semicircle, so it is 90°. A line perpendicular to a radius at its end is a tangent. The same holds at ${b1}.`);
    S.needCircle(I, r); S.need(P, Ap); S.need(P, Bp);
    checkTriangle(S, v.mode, v, v.name, t);
    inChecks(S, t, v.name, o, I, r);
    S.check(`${o}${p} (cm)`, dist(I, P), v.op);
    const [e1, e2] = v.to === "01" ? [t.A, t.B] : v.to === "20" ? [t.C, t.A] : [t.B, t.C];
    S.check(`∠(${o}${p}, ${v.to === "01" ? v.name[0] + v.name[1] : v.to === "20" ? v.name[2] + v.name[0] : v.name[1] + v.name[2]})`, Math.acos(Math.abs(dot(dir, unit(sub(e2, e1))))) / RAD, 90, "°");
    tangentChecks(S, I, r, P, Ap, Bp, { m: o, p, a: a1, b: b1 });
  }
});

def({
  id: "both-circles", group: COMBINED, name: T`Incircle and circumcircle of one triangle`,
  fields: [...triFields(), N("names", T`Circumcentre and incentre`, "OI"),
    { k: "ratio", label: T`Ask for the ratio of the radii`, type: "select", def: "yes", options: [["yes", T`Yes`], ["no", "No"]] }],
  check(v) {
    const bad = triError(v.mode, v);
    if (bad) return bad;
    if (!fits([...v.names], ...v.name)) return SAME();
  },
  text: v => (v.ratio === "no" ? T`Construct Δ${v.name} in which ${triText(v.mode, v, v.name)}. Draw its circumcircle and its incircle.`
    : T`Construct Δ${v.name} in which ${triText(v.mode, v, v.name)}. Draw its circumcircle and its incircle, and find the ratio of their radii.`)
    + (v.names !== "OI" ? T` Name the circumcentre ${v.names[0]} and the incentre ${v.names[1]}.` : ""),
  build(S, v) {
    const [a, b, c] = v.name, [o, i] = v.names, sides = sidesOf(v), equal = sides.every(x => Math.abs(x - sides[0]) < 1e-9);
    const t = triangle(S, v.mode, v, v.name), { O, r: R1 } = circumPart(S, t, v.name, o);
    radiusWork(S, "circum", v, t, v.name, o + a);
    let I, r, D, c2 = i, d = named("", [a, b, c, o, i], "D", "E");
    if (equal) { // one point is both centres, and the bisector of the base already meets it at right angles
      c2 = o; I = O; D = mid(t.B, t.C); r = dist(O, D);
      S.step(T`The same point is the incentre`, T`Δ${v.name} is equilateral, so ${o} is also its incentre. The perpendicular bisector of ${b}${c} meets ${b}${c} at its midpoint ${d}.`, "all");
      S.line(O, D, { role: "aid", st: "build2", d: 0.5 }); S.right(D, O, t.C); S.point(d, D);
      S.step(T`Draw the incircle`, T`With ${o} as centre and radius ${o}${d}, draw the circle. It touches all three sides.`, "all");
      S.needCircle(I, r); S.circle(I, r, { from: ang(sub(D, I)), st: "ans", role: "result", lab: `${o}${d}` }); S.disc(I, r); S.wait(1.6);
    } else ({ I, r, D } = incirclePart(S, t, v.name, i, d));
    if (!equal) radiusWork(S, "in", v, t, v.name, i + d);
    S.step(T`Compare the radii`, T`Radius of the circumcircle ${o}${a} ≈ ${fmt(R1)} cm and radius of the incircle ${c2}${d} ≈ ${fmt(r)} cm. Their ratio is about ${fmt(R1 / r)} : 1.`, "all");
    S.tag(O, t.A, `≈ ${fmt(R1)} cm`, { st: "mint", keep: true }); S.tag(I, D, `≈ ${fmt(r)} cm`, { st: "mint", keep: true });
    S.calc(T`Divide the radius of the circumcircle by the radius of the incircle:`, `${o}${a} ÷ ${c2}${d} ≈ ${fmt(R1)} ÷ ${fmt(r)} ≈ ${fmt(R1 / r)}`);
    S.answer = equal ? T`The two circles with centre ${o} are the required circumcircle and incircle.` : T`The circles with centres ${o} and ${i} are the required circumcircle and incircle.`;
    if (equal) S.why.push(T`In an equilateral triangle the radius of the circumcircle is twice the radius of the incircle.`);
    checkTriangle(S, v.mode, v, v.name, t);
    circumChecks(S, t, v.name, o, O); inChecks(S, t, v.name, c2, I, r);
    if (equal) S.check("R ÷ r", R1 / r, 2);
  }
});

def({
  id: "circle-line", group: COMBINED, name: T`Circle through two points, touching a line at one of them`,
  fields: [L("a", T`Length of the segment`, 6), A("angle", T`Angle between the segment and the line`, 50, { min: 15, max: 165 }), N("names", T`Ends of the segment and a point on the line`, "ABQ"), N("centre", T`Centre name`, "O")],
  check: v => v.names.includes(v.centre) ? SAME() : null,
  text: v => { const [a, b, q] = v.names; return T`Draw seg ${a}${b} = ${fmt(v.a)} cm and ∠${b}${a}${q} = ${fmt(v.angle)}°. Draw a circle passing through ${a} and ${b} such that line ${a}${q} is a tangent to it.` + otherCentre(v); },
  build(S, v) {
    const [a, b, q] = v.names, o = v.centre, th = v.angle * RAD, A1 = V(0, 0), B = V(v.a, 0), u = V(Math.cos(th), Math.sin(th));
    const R1 = v.a / (2 * Math.sin(th)), O = V(v.a / 2, -v.a / 2 * Math.cos(th) / Math.sin(th)), s = 0.3 * Math.min(v.a, R1);
    S.step(T`Draw seg ${a}${b}`, T`Draw seg ${a}${b} = ${fmt(v.a)} cm.`); S.point(a, A1); S.measure(A1, B); S.point(b, B);
    S.step(T`Draw ∠${b}${a}${q}`, T`At ${a} draw a ray making ${fmt(v.angle)}° with ${a}${b}. Extend it backwards too: this is line ${a}${q}.`, "all");
    const Q = S.angleRay(A1, B, v.angle, 1, v.a * 0.9); S.point(q, Q);
    S.line(A1, mul(u, -1.5 * s), { role: "aid", st: "build2", d: 0.5 });
    S.step(T`Perpendicular at ${a}`, T`Construct the perpendicular to line ${a}${q} at ${a}. The centre must lie on it, because a tangent is perpendicular to the radius.`, "new");
    const n1 = perp(u), side = dot(n1, O) >= 0 ? 1 : -1;
    perpAt(S, A1, u, s, side);
    const reach = Math.max(R1 + 0.6, 1.7 * s);
    S.line(mul(n1, side * reach), mul(n1, -side * 0.3), { role: "aid", st: "build2" }); S.right(A1, Q, mul(n1, side));
    S.step(T`Bisect seg ${a}${b}`, T`Draw the perpendicular bisector of seg ${a}${b}, intersecting the perpendicular at ${o}. Point ${o} is the centre of the circle.`, "all");
    perpBisector(S, A1, B, [O]); S.point(o, O);
    S.step(T`Draw the circle`, T`With ${o} as centre and radius ${o}${a}, draw the circle. It passes through ${b} and touches line ${a}${q} at ${a}.`, "all");
    S.needCircle(O, R1); S.circle(O, R1, { from: ang(sub(A1, O)), st: "ans", role: "result", lab: `${o}${a}` }); S.tag(O, B, `≈ ${fmt(R1)} cm`, { st: "mint" });
    S.calc(WHY.measured());
    S.need(A1, B); S.need(A1, Q);
    S.answer = T`The circle with centre ${o} is the required circle.`;
    S.why.push(T`${o} is on the perpendicular bisector of ${a}${b}, so ${o}${a} = ${o}${b}. Line ${a}${q} is perpendicular to radius ${o}${a}, so it is a tangent at ${a}.`);
    S.check(`${a}${b} (cm)`, dist(A1, B), v.a); S.check(`∠${b}${a}${q}`, angleAt(A1, B, Q), v.angle, "°");
    S.check(`${o}${a} = ${o}${b} (cm)`, dist(O, A1), dist(O, B)); S.check(`∠${o}${a}${q}`, angleAt(A1, O, Q), 90, "°");
  }
});

def({
  id: "circle-point-line", group: COMBINED, name: T`Circle of given radius through a point, touching a line`,
  fields: [L("r", T`Radius`, 4), L("h", T`Distance of the point from the line`, 6, { max: 60 }), N("line", T`Line name`, "AB"), N("point", T`Point name`, "P"), N("centre", T`Centre name`, "O")],
  check(v) {
    if (v.line.includes(v.point) || v.line.includes(v.centre) || v.point === v.centre) return SAME();
    if (v.h > 2 * v.r + 1e-9) return W("The point is more than twice the radius away from the line, so no such circle can pass through it.");
    if (v.h < 0.15 * v.r) return T`The point is too close to the line to draw clearly.`;
  },
  text: v => T`Point ${v.point} is at a distance of ${fmt(v.h)} cm from line ${v.line}. Draw a circle of radius ${fmt(v.r)} cm which passes through ${v.point} and touches line ${v.line}.` + otherCentre(v),
  build(S, v) {
    const { r, h, point: p, centre: o } = v, [a, b] = v.line, n = namer([a, b, p, o]), m = n("M", "K"), q = n("N", "Q"), tp = n("T", "E");
    const dx = Math.sqrt(Math.max(0, r * r - (h - r) ** 2)), M = V(0, 0), P = V(0, h), N1 = V(0, r), O = V(dx, r), apart = Math.abs(h - r) > 0.08 * r;
    const X = V(-Math.max(1.15 * r, 1.4 * r - dx), 0), Y = V(Math.max(1.15 * r, dx + 1.4 * r), 0), s = 0.45 * Math.min(r, h);
    S.step(T`Draw line ${a}${b}`, T`Draw line ${a}${b}.`); S.line(X, Y, { d: 1.4 }); S.point(a, X); S.point(b, Y);
    S.step(T`Perpendicular at ${m}`, T`Take any point ${m} on line ${a}${b} and construct the perpendicular to it at ${m}.`, "new");
    S.point(m, M); perpAt(S, M, V(1, 0), s, 1);
    S.line(M, V(0, Math.max(h, r) + 0.5), { role: "aid", st: "build2" }); S.right(M, Y, V(0, 1));
    S.step(T`Mark point ${p}`, T`On the perpendicular mark ${p} such that ${m}${p} = ${fmt(h)} cm.`, "all");
    S.cut(M, P, { lab: fmt(h) + " cm" }); S.point(p, P); S.tag(M, P, fmt(h) + " cm", { keep: true });
    const through = apart ? N1 : P, mark = apart ? q : p;
    S.step(T`Line parallel to ${a}${b}`, apart
      ? T`Mark ${q} on the perpendicular with ${m}${q} = ${fmt(r)} cm. Through ${q} construct the line parallel to ${a}${b}. The centre lies on it.`
      : T`Through ${p} construct the line parallel to ${a}${b}. The centre lies on it.`, "all");
    if (apart) { S.cut(M, N1, { lab: fmt(r) + " cm" }); S.point(q, N1); }
    const s2 = 0.35 * r;
    S.line(through, V(0, through.y + 1.3 * s2), { role: "aid", st: "build2", d: 0.3 });
    perpAt(S, through, V(0, 1), s2, -1);
    S.line(V(-0.5 * r, through.y), V(dx + 0.7 * r, through.y), { role: "aid", st: "build2" }); S.right(through, M, V(1, through.y));
    S.step(T`Locate the centre`, T`With ${p} as centre and radius ${fmt(r)} cm, draw an arc intersecting the parallel line. Name the point of intersection as ${o}.`, "all");
    S.cut(P, O, { lab: fmt(r) + " cm", d: 1 }); S.point(o, O);
    let touch = tp, D;
    if (dx > 0.2 * r) {
      S.step(T`Point of contact`, T`From ${o} draw a perpendicular to line ${a}${b}. Name the foot of the perpendicular as ${tp}.`, "new");
      D = footPerp(S, O, X, Y, tp);
    } else {
      touch = m; D = M;
      if (dx > 1e-6) D = V(dx, 0);
      S.step(T`Point of contact`, T`The perpendicular from ${o} to line ${a}${b} meets it at ${m}.`, "all");
      S.line(O, D, { role: "aid", st: "build2" }); S.right(D, Y, O);
    }
    S.step(T`Draw the circle`, T`With ${o} as centre and radius ${fmt(r)} cm, draw the circle. It passes through ${p} and touches line ${a}${b} at ${touch}.`, "all");
    S.needCircle(O, r); S.circle(O, r, { from: ang(sub(P, O)), st: "ans", role: "result", lab: fmt(r) + " cm" }); S.tag(O, D, `${fmt(r)} cm`, { st: "mint", keep: true }); S.wait(2.8);
    S.need(X, Y);
    S.answer = T`The circle with centre ${o} is the required circle.`;
    S.why.push(T`The centre is ${fmt(r)} cm from line ${a}${b}, because it is on the parallel line, and ${fmt(r)} cm from ${p}. A second circle on the other side of ${m}${p} is also correct.`);
    S.check(`${m}${p} (cm)`, lineDist(P, X, Y), h); S.check(`${o}${p} (cm)`, dist(O, P), r); S.check(`d(${o}, ${a}${b}) (cm)`, lineDist(O, X, Y), r);
  }
});

def({
  id: "square-around", group: COMBINED, name: T`Square around a circle`,
  fields: [L("r", T`Radius`, 3), N("names", T`Square name`, "PQRS"), N("centre", T`Centre name`, "O")],
  check: v => v.names.includes(v.centre) ? SAME() : null,
  text: v => T`Draw a circle of radius ${fmt(v.r)} cm with centre ${v.centre}. Construct square ${v.names} around it so that each side of the square touches the circle.`,
  build(S, v) {
    const { r, centre: o } = v, [p, q, s1, t] = v.names, n = namer([...v.names, o]), a = n("A"), b = n("B"), c = n("C"), d = n("D");
    const O = V(0, 0), A1 = V(r, 0), B = V(-r, 0), C = V(0, r), D = V(0, -r), P = V(r, r), Q = V(-r, r), R2 = V(-r, -r), S2 = V(r, -r);
    S.step(T`Draw the circle`, T`Draw a circle with centre ${o} and radius ${fmt(r)} cm.`); S.point(o, O); S.givenCircle(O, r, 0.62);
    S.step(T`Draw diameter ${a}${b}`, T`Draw a line through ${o}, intersecting the circle at ${a} and ${b}.`, "all");
    S.line(V(1.18 * r, 0), V(-1.18 * r, 0), { role: "aid", st: "build2", d: 1 }); S.point(a, A1); S.point(b, B);
    S.step(T`Perpendicular diameter ${c}${d}`, T`Draw the perpendicular bisector of seg ${a}${b}. It passes through ${o} and intersects the circle at ${c} and ${d}.`, "all");
    perpBisector(S, B, A1, [C, D]); S.point(c, C); S.point(d, D); S.right(O, A1, C);
    S.step(T`Find the four corners`, T`With ${a} and ${c} as centres and radius ${fmt(r)} cm, draw arcs intersecting at ${p}. In the same way obtain points ${q}, ${s1} and ${t}.`, "all");
    for (const [E, F, corner, name] of [[A1, C, P, p], [C, B, Q, q], [B, D, R2, s1], [D, A1, S2, t]]) {
      S.cut(E, corner, { lab: fmt(r) + " cm", pre: 0.3, d: 0.45 }); S.cut(F, corner, { pre: 0.2, d: 0.45 }); S.point(name, corner, { st: "mint", wait: 0.2 });
    }
    S.step(T`Join the square`, T`Join seg ${p}${q}, seg ${q}${s1}, seg ${s1}${t} and seg ${t}${p}. Each side of square ${v.names} touches the circle, at ${a}, ${c}, ${b} and ${d}.`, "all");
    for (const [E, F] of [[P, Q], [Q, R2], [R2, S2], [S2, P]]) { S.line(E, F, { st: "ans", role: "result", d: 0.7 }); S.need(E, F); }
    S.tag(P, Q, `${fmt(2 * r)} cm`, { keep: true });
    S.calc(T`Each side of the square equals the diameter of the circle:`, `${p}${q} = 2 × ${o}${a} = 2 × ${fmt(r)} = ${fmt(2 * r)} cm`);
    S.needCircle(O, r);
    S.answer = T`Square ${v.names} is the required square.`;
    S.why.push(T`${o}${a}${p}${c} has all sides equal to the radius and a right angle at ${o}, so it is a square. Then side ${p}${t} is perpendicular to radius ${o}${a}, so it is a tangent at ${a}.`);
    for (const [E, F, name] of [[P, Q, p + q], [Q, R2, q + s1], [R2, S2, s1 + t], [S2, P, t + p]]) { S.check(`${name} (cm)`, dist(E, F), 2 * r); S.check(`d(${o}, ${name}) (cm)`, lineDist(O, E, F), r); }
    S.check(`∠${t}${p}${q}`, angleAt(P, S2, Q), 90, "°");
  }
});

def({
  id: "tangent-two", group: COMBINED, name: T`Tangents from two points on opposite sides`,
  fields: [L("r", T`Radius`, 3), L("d", T`Distance of the first point`, 7), L("e", T`Distance of the second point`, 7), N("centre", T`Centre name`, "O"), N("points", T`The two outside points`, "PQ")],
  check(v) {
    if (v.points.includes(v.centre)) return SAME();
    for (const x of [v.d, v.e]) {
      if (x < v.r - 1e-9) return W("The point is inside the circle, so no tangent can be drawn from it.");
      if (x <= v.r + 1e-9) return W("The point is on the circle, so only one tangent exists there, not two.");
      if (x < v.r * 1.08) return T`The point is too close to the circle to draw clearly: make the distance at least 1.08 × the radius.`;
    }
  },
  text: v => { const [p, q] = v.points, o = v.centre; return T`Draw a circle with centre ${o} and radius ${fmt(v.r)} cm. Take points ${p} and ${q} on a line through ${o}, on opposite sides of it, such that ${o}${p} = ${fmt(v.d)} cm and ${o}${q} = ${fmt(v.e)} cm. Draw tangents to the circle from ${p} and ${q}.`; },
  build(S, v) {
    const { r, d, e, centre: o } = v, [p, q] = v.points, M = V(0, 0), P = V(d, 0), Q = V(-e, 0);
    const n = namer([o, p, q]), a = n("A"), b = n("B"), c = n("C"), e2 = n("D"), m1 = n("M"), m2 = n("N");
    S.step(T`Draw the circle`, T`Draw a circle with centre ${o} and radius ${fmt(r)} cm.`); S.point(o, M); S.givenCircle(M, r, 1.96);
    S.step(T`Take points ${p} and ${q}`, T`Draw a line through ${o}. On it mark ${o}${p} = ${fmt(d)} cm and, on the other side, ${o}${q} = ${fmt(e)} cm.`, "all");
    S.measure(M, P); S.point(p, P); S.measure(M, Q); S.point(q, Q); S.need(Q, P);
    const one = tangentsFrom(S, M, r, P, { m: o, p, o: m1, a, b });
    tangentLength(S, { m: o, p, a }, d, r);
    const two = tangentsFrom(S, M, r, Q, { m: o, p: q, o: m2, a: c, b: e2 });
    tangentLength(S, { m: o, p: q, a: c }, e, r);
    S.answer = T`The tangents drawn from ${p} and ${q} are the required tangents.`;
    S.why.push(T`Each angle between a radius and its tangent is an angle in a semicircle, so it is 90°.`);
    S.needCircle(M, r); S.need(P, one.Ap); S.need(P, one.Bp); S.need(Q, two.Ap); S.need(Q, two.Bp);
    S.check(`${o}${p} (cm)`, dist(M, P), d); S.check(`${o}${q} (cm)`, dist(M, Q), e);
    tangentChecks(S, M, r, P, one.Ap, one.Bp, { m: o, p, a, b }); tangentChecks(S, M, r, Q, two.Ap, two.Bp, { m: o, p: q, a: c, b: e2 });
  }
});

def({
  id: "diameter-circle", group: COMBINED, name: T`Circle on a segment as diameter`,
  fields: [L("a", T`Length of the diameter`, 6.8), N("name", T`Segment name`, "AB"), N("point", T`Point on the circle`, "C")],
  check: v => v.name.includes(v.point) ? SAME() : null,
  text: v => T`Draw seg ${v.name} = ${fmt(v.a)} cm. Draw a circle with ${v.name} as diameter. Take a point ${v.point} on the circle and measure ∠${v.name[0]}${v.point}${v.name[1]}.`,
  build(S, v) {
    const [a, b] = v.name, c = v.point, o = named("", [a, b, c], "O", "M"), X = V(0, 0), Y = V(v.a, 0), O = V(v.a / 2, 0), r = v.a / 2, C = polar(O, r, 62 * RAD);
    S.step(T`Draw seg ${a}${b}`, T`Draw seg ${a}${b} = ${fmt(v.a)} cm.`); S.point(a, X); S.measure(X, Y); S.point(b, Y);
    S.step(T`Find the centre`, T`Draw the perpendicular bisector of seg ${a}${b}, intersecting seg ${a}${b} at its midpoint ${o}.`, "all");
    perpBisector(S, X, Y); S.point(o, O);
    S.calc(T`The radius is half of the diameter:`, `${o}${a} = ${a}${b} ÷ 2 = ${fmt(v.a)} ÷ 2 ${is(r)} cm`);
    S.step(T`Draw the circle`, T`With ${o} as centre and radius ${o}${a}, draw the circle with seg ${a}${b} as diameter.`, "all");
    S.needCircle(O, r); S.circle(O, r, { from: Math.PI, st: "ans", role: "result", lab: `${o}${a}` });
    S.step(T`Take point ${c}`, T`Take any point ${c} on the circle and join seg ${a}${c} and seg ${b}${c}.`, "all");
    S.line(X, C, { st: "tan", role: "result" }); S.line(Y, C, { st: "tan", role: "result" }); S.point(c, C); S.need(X, Y); S.need(X, C); S.need(Y, C);
    S.step(T`Measure ∠${a}${c}${b}`, T`Measure ∠${a}${c}${b}. It is 90°, since an angle in a semicircle is a right angle.`, "all");
    S.angleMark(C, X, Y, "90°"); S.wait(2.6);
    S.answer = `∠${a}${c}${b} = 90°.`;
    S.why.push(T`${o}${a} = ${o}${b} = ${o}${c}, so the base angles of the two small triangles add up to give ∠${a}${c}${b} = 90°.`);
    S.check(`${a}${b} (cm)`, dist(X, Y), v.a); S.check(`∠${a}${c}${b}`, angleAt(C, X, Y), 90, "°"); S.check(`${o}${c} (cm)`, dist(O, C), r);
  }
});

def({
  id: "perp-bisector", group: T`Basics`, name: T`Perpendicular bisector`,
  fields: [L("a", T`Length of the segment`, 6), N("name", T`Segment name`, "AB")],
  text: v => T`Draw seg ${v.name} = ${fmt(v.a)} cm and construct its perpendicular bisector.`,
  build(S, v) {
    const [a, b] = v.name, m = namer([a, b])("M", "O"), P = V(0, 0), Q = V(v.a, 0);
    S.step(T`Draw seg ${a}${b}`, T`Draw seg ${a}${b} = ${fmt(v.a)} cm.`); S.point(a, P); S.measure(P, Q); S.point(b, Q);
    S.step(T`Draw the arcs and join`, T`With ${a} and ${b} as centres and radius more than half of seg ${a}${b}, draw arcs on both sides of the segment. Draw the line joining the points where the arcs intersect.`, "all");
    const { M, u } = perpBisector(S, P, Q); S.need(P, Q); S.point(m, M); S.right(M, Q, add(M, u));
    S.calc(T`The bisector divides the segment into two equal halves:`, `${a}${m} = ${m}${b} = ${a}${b} ÷ 2 = ${fmt(v.a)} ÷ 2 ${is(v.a / 2)} cm`);
    S.answer = T`The line drawn is the perpendicular bisector of seg ${a}${b}.`;
    S.check(`${a}${m} = ${m}${b} (cm)`, dist(P, M), dist(M, Q)); S.check(`∠(⟂, ${a}${b})`, angleAt(M, Q, add(M, u)), 90, "°");
  }
});

def({
  id: "angle-bisector", group: T`Basics`, name: T`Angle bisector`,
  fields: [A("angle", T`Angle`, 70, { min: 10, max: 170 }), N("name", T`Angle name`, "ABC")],
  text: v => T`Draw ∠${v.name} = ${fmt(v.angle)}° and bisect it.`,
  build(S, v) {
    const [a, b, c] = v.name, B = V(0, 0), C = V(6, 0);
    S.step(T`Draw ∠${a}${b}${c}`, T`Draw ∠${a}${b}${c} = ${fmt(v.angle)}° with the protractor.`);
    S.point(b, B); S.line(B, C); S.point(c, C);
    const Ap = S.angleRay(B, C, v.angle, 1, 6); S.point(a, Ap);
    S.step(T`Bisect it`, T`With ${b} as centre, draw an arc intersecting both arms of the angle. With these two points as centres and equal radius, draw arcs that intersect each other. Draw the ray from ${b} through the point of intersection.`, "all");
    const K = bisectAngle(S, B, C, Ap, 3.4), E = polar(B, 6.6, ang(K));
    S.line(B, E, { st: "ans", role: "result", d: 1.2 }); S.need(B, C); S.need(B, Ap); S.need(B, E);
    S.calc(T`The bisector divides the angle into two equal angles:`, `½ × ∠${a}${b}${c} = ½ × ${fmt(v.angle)}° ${is(v.angle / 2)}°`);
    S.answer = T`The ray drawn from ${b} is the bisector of ∠${a}${b}${c}.`;
    S.check(`½∠${a}${b}${c} (1)`, angleAt(B, C, K), v.angle / 2, "°"); S.check(`½∠${a}${b}${c} (2)`, angleAt(B, K, Ap), v.angle / 2, "°");
  }
});

def({
  id: "perp-at-point", group: T`Basics`, name: T`Perpendicular at a point on a segment`,
  fields: [L("a", T`Length of the segment`, 9.7), L("x", T`Distance of the point from the first end`, 3.5, { min: 0.3 }), N("name", T`Segment name`, "AB"), N("point", T`Point name`, "P")],
  check(v) {
    if (v.name.includes(v.point)) return SAME();
    if (v.x > v.a - 1e-9) return W("The point must be inside the segment: its distance from one end must be less than the length of the segment.");
  },
  text: v => T`Draw seg ${v.name} = ${fmt(v.a)} cm. Take point ${v.point} on it such that ${v.name[0]}${v.point} = ${fmt(v.x)} cm. Construct a perpendicular to seg ${v.name} at ${v.point}.`,
  build(S, v) {
    const [a, b] = v.name, p = v.point, X = V(0, 0), Y = V(v.a, 0), P = V(v.x, 0), s = clamp(Math.min(v.x, v.a - v.x, 0.22 * v.a), 0.7, 2.2);
    S.step(T`Draw seg ${a}${b}`, T`Draw seg ${a}${b} = ${fmt(v.a)} cm.`); S.point(a, X); S.measure(X, Y); S.point(b, Y);
    S.step(T`Mark point ${p}`, T`With ${a} as centre and radius ${fmt(v.x)} cm, draw an arc intersecting seg ${a}${b} at ${p}.`, "all");
    S.cut(X, P, { lab: fmt(v.x) + " cm" }); S.point(p, P); S.tag(X, P, fmt(v.x) + " cm", { keep: true });
    S.calc(T`Subtract the given part from the whole segment:`, `${p}${b} = ${a}${b} − ${a}${p} = ${fmt(v.a)} − ${fmt(v.x)} = ${fmt(v.a - v.x)} cm`);
    S.step(T`Perpendicular at ${p}`, T`With ${p} as centre, draw arcs intersecting the line on both sides. With these two points as centres and a larger equal radius, draw arcs that intersect each other. Draw the line from ${p} through the point of intersection.`, "new");
    if (v.x < s) S.line(X, V(v.x - s - 0.2, 0), { role: "aid", st: "build2", d: 0.4 });
    if (v.a - v.x < s) S.line(Y, V(v.x + s + 0.2, 0), { role: "aid", st: "build2", d: 0.4 });
    const K = perpAt(S, P, V(1, 0), s, 1), E = V(v.x, Math.max(K.y + 0.6, 0.3 * v.a));
    S.line(P, E, { st: "ans", role: "result", d: 1.2 }); S.right(P, Y, E); S.need(X, Y); S.need(P, E); S.wait(2.6);
    S.answer = T`The line through ${p} is perpendicular to seg ${a}${b}.`;
    S.check(`${a}${p} (cm)`, dist(X, P), v.x); S.check(`∠(⟂, ${a}${b})`, angleAt(P, Y, K), 90, "°"); S.check(`${a}${b} (cm)`, dist(X, Y), v.a);
  }
});

def({
  id: "divide", group: T`Basics`, name: T`Divide a segment in a ratio`,
  fields: [L("a", T`Length of the segment`, 7.6), R("m", T`First part`, 3), R("n", T`Second part`, 2), N("name", T`Segment name`, "AB"), Object.assign(N("point", T`Name of the dividing point (optional)`, "P"), { def: "", optional: true })],
  text: v => v.point
    ? T`Draw seg ${v.name} = ${fmt(v.a)} cm. Take point ${v.point} on it such that ${v.name[0]}${v.point} : ${v.point}${v.name[1]} = ${v.m} : ${v.n}.`
    : T`Draw seg ${v.name} = ${fmt(v.a)} cm and divide it in the ratio ${v.m} : ${v.n}.`,
  build(S, v) {
    const [a, b] = v.name, p = v.point && !v.name.includes(v.point) ? v.point : namer([a, b])("P", "Q"), X = V(0, 0), Y = V(v.a, 0), k = v.m + v.n, u = clamp(v.a * 1.05 / k, 0.45, 2.5);
    S.step(T`Draw seg ${a}${b}`, T`Draw seg ${a}${b} = ${fmt(v.a)} cm.`); S.point(a, X); S.measure(X, Y); S.point(b, Y);
    S.step(T`Mark ${k} equal parts`, T`Draw a ray from ${a} making an acute angle with seg ${a}${b}. With the compass mark ${k} equal parts on it.`, "all");
    S.calc(T`The ratio ${v.m} : ${v.n} makes ${k} equal parts in all:`, `${a}${p} = ${v.m}/${k} × ${fmt(v.a)} ${is(v.a * v.m / k)} cm`, `${p}${b} = ${v.n}/${k} × ${fmt(v.a)} ${is(v.a * v.n / k)} cm`);
    const pts = equalParts(S, X, -46 * RAD, u, k, a), last = pts[k], at = pts[v.m];
    S.step(T`Join the last point`, T`Join seg ${subName(a, k)}${b}.`, "all"); S.line(last, Y, { role: "aid", st: "build2" });
    S.step(T`Draw the parallel`, T`Through ${subName(a, v.m)} draw a line parallel to seg ${subName(a, k)}${b}, intersecting seg ${a}${b} at ${p}.`, "all");
    const gap = 0.45 * Math.min(dist(last, X), dist(last, Y), dist(at, X));
    const J = copyAngle(S, last, X, Y, at, X, Y, gap), P = lineLine(at, J, X, Y);
    S.line(at, toward(at, P, dist(at, P) * 1.1), { st: "ans", role: "result" }); S.point(p, P, { st: "mint" }); S.need(X, Y); S.need(X, last); S.need(last, Y); S.need(at, P); S.wait(2.4);
    S.answer = T`Point ${p} divides seg ${a}${b} in the ratio ${v.m} : ${v.n}.`;
    S.why.push(T`By the basic proportionality theorem, ${a}${p} : ${p}${b} equals the ratio of the parts on the ray, ${v.m} : ${v.n}.`);
    S.check(`${a}${p} ÷ ${p}${b}`, dist(X, P) / dist(P, Y), v.m / v.n); S.check(`${a}${b} (cm)`, dist(X, Y), v.a);
  }
});
def({
  id: "divide-equal", group: T`Basics`, name: T`Divide a segment into equal parts`,
  fields: [L("a", T`Length of the segment`, 11.6), Object.assign(R("parts", T`Number of equal parts`, 3), { min: 3 }), N("name", T`Segment name`, "AB")],
  text: v => T`Draw seg ${v.name} = ${fmt(v.a)} cm and divide it into ${v.parts} equal parts.`,
  build(S, v) {
    const [a, b] = v.name, k = v.parts, X = V(0, 0), Y = V(v.a, 0), u = clamp(v.a * 1.05 / k, 0.45, 2.5);
    const taken = [a, b], names = [];
    for (let i = 1; i < k; i++) { const p = namer(taken)("P", "Q"); taken.push(p); names.push(p); }
    S.step(T`Draw seg ${a}${b}`, T`Draw seg ${a}${b} = ${fmt(v.a)} cm.`); S.point(a, X); S.measure(X, Y); S.point(b, Y);
    S.step(T`Mark ${k} equal parts`, T`Draw a ray from ${a} making an acute angle with seg ${a}${b}. With the compass mark ${k} equal parts on it.`, "all");
    S.calc(T`Each of the ${k} parts is:`, `${fmt(v.a)} ÷ ${k} ${is(v.a / k)} cm`);
    const pts = equalParts(S, X, -46 * RAD, u, k, a), last = pts[k];
    S.step(T`Join the last point`, T`Join seg ${subName(a, k)}${b}.`, "all"); S.line(last, Y, { role: "aid", st: "build2" });
    const found = [X];
    names.forEach((p, i) => {
      const at = pts[i + 1], gap = 0.45 * Math.min(dist(last, X), dist(last, Y), dist(at, X));
      S.step(T`Draw the parallel`, T`Through ${subName(a, i + 1)} draw a line parallel to seg ${subName(a, k)}${b}, intersecting seg ${a}${b} at ${p}.`, "all");
      const J = copyAngle(S, last, X, Y, at, X, Y, gap), P = lineLine(at, J, X, Y);
      S.line(at, toward(at, P, dist(at, P) * 1.1), { st: "ans", role: "result" }); S.point(p, P, { st: "mint" }); S.need(at, P);
      found.push(P);
    });
    found.push(Y);
    S.need(X, Y); S.need(X, last); S.need(last, Y); S.wait(2.4);
    S.answer = T`Seg ${a}${b} is divided into ${k} equal parts at ${names.join(", ")}.`;
    S.why.push(T`Parallel lines that cut equal parts on one line also cut equal parts on seg ${a}${b}.`);
    const ends = [a, ...names, b];
    for (let i = 1; i <= k; i++) S.check(`${ends[i - 1]}${ends[i]} (cm)`, dist(found[i - 1], found[i]), v.a / k);
  }
});
function subName(letter, i) { return letter + String(i).split("").map(d => SUBS[+d]).join(""); }

/* ---------- validation and construction ---------- */
function validate(type, v) {
  for (const f of type.fields) {
    if (f.show && !f.show(v)) continue;
    const x = v[f.k], label = fill(I.t(f.label), v);
    if (f.optional && (x === undefined || x === "")) continue;
    if (f.type === "name") {
      if (typeof x !== "string" || !new RegExp(`^[A-Z]{${f.upto ? "1," + f.size : f.size}}$`).test(x) || new Set(x).size !== x.length)
        return f.size > 1 ? T`${label}: use ${f.size} different capital letters.` : T`${label}: use one capital letter.`;
    } else if (f.type !== "select") {
      if (!Number.isFinite(x)) return T`${label}: enter a number.`;
      if (x < f.min || x > f.max) return T`${label}: enter a value from ${f.min} to ${f.max}.`;
      if (f.type === "whole" && !Number.isInteger(x)) return T`${label}: enter a whole number.`;
    }
  }
  return type.check ? type.check(v) || null : null;
}
/* puts the figure's letters into a label such as "Side {1}{2}" */
function fill(label, v) { const s = (v && v.name) || "ABC"; return label.replace(/\{(\d)\}/g, (_, i) => s[+i] || "ABC"[+i]); }
/* figures that are not in the list of presets, such as one built instruction by instruction */
const HIDDEN = [];
function run(id, values) {
  const type = TYPES.find(t => t.id === id) || HIDDEN.find(t => t.id === id);
  if (!type) return { error: T`Unknown question type.` };
  const bad = validate(type, values);
  if (bad) return bad.wrong ? { error: I.t(bad.wrong), wrong: true } : { error: I.t(bad) };
  const scene = new Scene();
  try {
    type.build(scene, values);
    const ctx = scene.ctx || {};
    const gaps = scene.missing();
    if (gaps) return { error: T`Part of the required figure was not drawn, so no answer is shown.`, gaps };
    scene.done = scene.steps.length;
    scene.step(T`Answer complete`, (ctx.done || scene.answer || T`Your construction is finished.`) + T` Do not erase the construction arcs.`, "all",
      { kind: "done", text: T`✓ ANSWER COMPLETE`, say: T`Your answer is complete` });
    (ctx.pings || []).forEach((p, i) => scene.ping(p, "mint", i * 0.6));
    scene.wait(3.4);
    if (type.bonus) type.bonus(scene, values);
  }
  catch (e) {
    if (e.stop) return { error: e.message, wrong: e.stop === "wrong" }; // it says itself why nothing is drawn
    return { error: T`These values cannot be constructed.` };
  }
  if (scene.audit().length) return { error: I.t("The drawing did not pass inspection, so no figure is shown."), gaps: 1 };
  if (scene.checks.some(c => !c.ok)) return { error: T`The accuracy check failed for these values, so no figure is shown.`, scene };
  return { scene, text: type.text(values) };
}
function defaults(type) { const v = {}; for (const f of type.fields) v[f.k] = f.def; return v; }

/* the corner of a triangle with the right angle: 0, 1, 2, or undefined */
const rightAt = v => { try { return rightCorner(thirdCorner(v.mode, v)); } catch (e) { return null; } }; // null: no such triangle
const kit = { namer, perpBisector, perpAt, bisectAngle, copyAngle, footPerp, tangentsFrom, tangentLength, circumPart, incirclePart, equalParts, subName, WHY };
const api = { TYPES, run, validate, defaults, fill, rightAt, hidden: t => HIDDEN.push(t), kit };
if (typeof module === "object" && module.exports) module.exports = api; else g.Constructions = api;
})(this);
