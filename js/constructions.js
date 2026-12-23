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
  const C = V(v.a, 0);
  return { B, C, A: lineLine(B, polar(B, 1, v.angB * RAD), C, polar(C, 1, Math.PI - v.angC * RAD)) };
}
function triangle(S, mode, v, [a, b, c], ox = 0) {
  const t = thirdCorner(mode, v), B = add(t.B, V(ox, 0)), C = add(t.C, V(ox, 0)), A = add(t.A, V(ox, 0));
  S.step(T`Draw the base ${b}${c}`, T`Draw seg ${b}${c} = ${fmt(v.a)} cm with the ruler.`, "new");
  const from = V((A.x + B.x + C.x) / 3, (A.y + B.y + C.y) / 3);
  S.point(b, B); S.measure(B, C, { from }); S.point(c, C);
  if (mode === "sss") {
    S.step(T`Locate point ${a}`, T`With centre ${b} and radius ${fmt(v.c)} cm draw an arc. With centre ${c} and radius ${fmt(v.b)} cm cut it. The cut is ${a}.`, "all");
    S.cut(B, A, { lab: fmt(v.c) + " cm", d: 1 }); S.cut(C, A, { lab: fmt(v.b) + " cm", d: 1 }); S.point(a, A);
    S.step(T`Join the sides`, T`Join ${a}${b} and ${a}${c}. Δ${a}${b}${c} is ready.`, "all");
    S.line(B, A); S.line(C, A);
    S.tag(B, A, fmt(v.c) + " cm", { keep: true, from }); S.tag(C, A, fmt(v.b) + " cm", { keep: true, from });
  } else if (mode === "sas") {
    S.step(T`Draw ∠${b} = ${fmt(v.angB)}°`, T`At ${b}, measure ${fmt(v.angB)}° with the protractor and draw a ray.`, "all");
    S.angleRay(B, C, v.angB, 1, v.c + 1);
    S.step(T`Cut off ${a}${b} = ${fmt(v.c)} cm`, T`With centre ${b} and radius ${fmt(v.c)} cm, cut the ray at ${a}.`, "all");
    S.cut(B, A, { lab: fmt(v.c) + " cm", d: 1 }); S.point(a, A); S.tag(B, A, fmt(v.c) + " cm", { keep: true, from });
    S.step(T`Join the third side`, T`Join ${a}${c}. Δ${a}${b}${c} is ready.`, "all");
    S.line(A, C);
  } else {
    S.step(T`Draw ∠${b} = ${fmt(v.angB)}°`, T`At ${b}, measure ${fmt(v.angB)}° with the protractor and draw a ray.`, "all");
    S.angleRay(B, C, v.angB, 1, dist(B, A) * 1.18 + 0.4);
    S.step(T`Draw ∠${c} = ${fmt(v.angC)}°`, T`At ${c}, measure ${fmt(v.angC)}° and draw a ray. The rays meet at ${a}.`, "all");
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
}
function triError(mode, v) {
  if (mode === "sss") {
    if (v.a + v.b <= v.c || v.b + v.c <= v.a || v.c + v.a <= v.b) return W("No triangle exists: any two sides together must be longer than the third.");
  }
  if (mode === "asa" && v.angB + v.angC >= 180) return W("No triangle exists: the two angles already add to 180° or more.");
  const t = thirdCorner(mode, v);
  if (Math.min(angleAt(t.A, t.B, t.C), angleAt(t.B, t.A, t.C), angleAt(t.C, t.A, t.B)) < 5)
    return T`This triangle is almost flat (an angle under 5°), so it cannot be drawn clearly.`;
  return null;
}
function triText(mode, v, [a, b, c]) {
  if (mode === "sss") return T`${b}${c} = ${fmt(v.a)} cm, ${c}${a} = ${fmt(v.b)} cm and ${a}${b} = ${fmt(v.c)} cm`;
  if (mode === "sas") return T`${a}${b} = ${fmt(v.c)} cm, ∠${b} = ${fmt(v.angB)}° and ${b}${c} = ${fmt(v.a)} cm`;
  return T`${b}${c} = ${fmt(v.a)} cm, ∠${b} = ${fmt(v.angB)}° and ∠${c} = ${fmt(v.angC)}°`;
}

/* ---------- form fields ---------- */
const L = (k, label, def, extra) => Object.assign({ k, label, def, type: "length", unit: "cm", min: 0.5, max: 30 }, extra);
const A = (k, label, def, extra) => Object.assign({ k, label, def, type: "angle", unit: "°", min: 5, max: 170 }, extra);
const R = (k, label, def) => ({ k, label, def, type: "whole", min: 1, max: 9 });
const N = (k, label, def) => ({ k, label, def, type: "name", size: def.length });
const triName = N("name", T`Triangle name`, "ABC");
const sharedName = N("name", T`Triangle name (middle letter is the shared corner)`, "ABC");
function triFields() {
  return [triName,
    { k: "mode", label: "Triangle is given by", type: "select", def: "sss", options: [["sss", "Three sides"], ["sas", "Two sides and the angle between"], ["asa", "Two angles and the side between"]] },
    L("a", "Side {1}{2}", 6),
    L("b", "Side {2}{0}", 5, { show: v => v.mode === "sss" }),
    L("c", "Side {0}{1}", 5.5, { show: v => v.mode !== "asa" }),
    A("angB", "∠{1}", 60, { show: v => v.mode !== "sss" }),
    A("angC", "∠{2}", 45, { show: v => v.mode === "asa" })];
}
const overlap = (x, y) => [...x].some(ch => y.includes(ch));

/* ---------- the question types ---------- */
const TYPES = [];
const def = t => TYPES.push(t);

def({
  id: "tangent-outside", group: T`Circles and tangents`, name: T`Tangents from an outside point`,
  fields: [L("r", T`Radius`, 2.7), L("d", T`Distance of the point from the centre`, 7.5),
    { k: "extra", label: T`Also draw the circle touching the circle and both tangents`, type: "select", def: "yes", options: [["yes", T`Yes`], ["no", "No"]] },
    { k: "bonus", label: T`Show a bonus circle after the answer (not part of the question)`, type: "select", def: "yes", options: [["yes", T`Yes`], ["no", "No"]], show: v => v.extra === "yes" },
    N("centre", T`Centre name`, "M"), N("point", T`Outside point name`, "P")],
  /* a second circle on the far side also satisfies the wording; it is drawn only as an extra */
  bonus(S, v) {
    const { r, d } = v;
    if (v.extra !== "yes" || v.bonus !== "yes" || d < 1.5 * r) return;
    const { M, P, Ap, Bp, Ae, Be, names } = S.ctx, { m, p } = names, Q2 = V(-r, 0);
    const n = namer([v.centre, v.point, "A", "B", "O", "Q", "C", "D", "N"]), q2 = n("E"), w2 = n("F");
    const C2 = lineLine(Q2, add(Q2, V(0, 1)), P, Ap), D2 = lineLine(Q2, add(Q2, V(0, 1)), P, Bp);
    S.step(T`Bonus: a bigger circle`, T`This is extra. Extend the tangents, and draw the tangent to the first circle at the other end, ${q2}.`, "new",
      { kind: "bonus", text: T`BONUS · not part of your question`, say: T`Bonus. This part is extra. It is not part of your question, so do not draw it in your answer` });
    const far = dist(P, C2) * 1.75, Af = toward(P, Ap, far), Bf = toward(P, Bp, far);
    S.line(Ae, Af, { st: "bonus", role: "result" }); S.line(Be, Bf, { st: "bonus", role: "result" });
    S.line(M, Q2, { role: "aid", st: "build2", d: 0.5 }); S.point(q2, Q2, { st: "violet" });
    const up = unit(sub(C2, D2));
    S.line(add(C2, mul(up, 0.6)), sub(D2, mul(up, 0.6)), { st: "build2", role: "aid" });
    const K = bisectAngle(S, C2, D2, Af, 0.5 * dist(C2, D2)), N2 = lineLine(C2, K, M, P), rho = dist(N2, Q2);
    S.line(C2, toward(C2, N2, dist(C2, N2) * 1.05), { st: "build2", role: "aid", d: 1.1 });
    S.line(Q2, N2, { role: "aid", st: "build2", d: 0.5 }); S.point(w2, N2, { st: "violet" });
    S.step(T`Bonus circle`, T`With centre ${w2} and radius ${w2}${q2}, this bigger circle also touches both tangents and the first circle. For your answer, keep only the smaller one.`, "new",
      { kind: "bonus", text: T`BONUS · not part of your question`, say: T`Still the bonus` });
    S.circle(N2, rho, { st: "bonus", role: "result", lab: `${w2}${q2}`, d: 3 });
    S.tag(N2, Q2, `★ ≈ ${fmt(rho)} cm`, { st: "violet", keep: true }); S.wait(3);
    S.check(`★ d(${w2}, t) (cm)`, lineDist(N2, P, Ap), rho);
    S.check(`★ ${m}${w2} = r₃ − r₁ (cm)`, dist(M, N2), rho + r);
  },
  check(v) {
    if (v.centre === v.point) return T`The centre and the point need different letters.`;
    if (v.d < v.r - 1e-9) return W("The point is inside the circle, so no tangent can be drawn from it.");
    if (v.d <= v.r + 1e-9) return W("The point is on the circle, so only one tangent exists there, not two.");
    if (v.d < v.r * 1.08) return T`The point is too close to the circle to draw clearly: make the distance at least 1.08 × the radius.`;
  },
  text: v => T`Draw a circle with centre ${v.centre} and radius ${fmt(v.r)} cm. Take point ${v.point} such that ${v.point}${v.centre} = ${fmt(v.d)} cm. Draw tangents to the circle from ${v.point}.` + (v.extra === "yes" ? T` Also draw a circle that touches this circle and both tangents.` : ""),
  build(S, v) {
    const { r, d, centre: m, point: p } = v, M = V(0, 0), P = V(d, 0);
    const n = namer([m, p]), o = n("O", "M"), a = n("A"), b = n("B"), q = n("Q"), c = n("C"), e = n("D"), w = n("N");
    S.step(T`Draw the circle`, T`Draw a circle with centre ${m} and radius ${fmt(r)} cm.`);
    S.point(m, M); S.givenCircle(M, r, 1.96);
    S.step(T`Take point ${p}`, T`Draw seg ${m}${p} = ${fmt(d)} cm.`, "all");
    S.measure(M, P); S.point(p, P);
    S.step(T`Bisect seg ${m}${p}`, T`Draw the perpendicular bisector of seg ${m}${p}. Name the midpoint ${o}.`, "all");
    const O = perpBisector(S, M, P).M; S.point(o, O, { role: "helper" });
    S.step(T`Circle on diameter ${m}${p}`, T`With centre ${o} and radius ${o}${m}, draw a circle. It cuts the first circle at ${a} and ${b}.`, "all");
    S.circle(O, dist(O, M), { st: "aux", role: "aux", lab: `${o}${m}` });
    const [X, Y] = circleCircle(O, dist(O, M), M, r), Ap = X.y > Y.y ? X : Y, Bp = X.y > Y.y ? Y : X;
    S.point(a, Ap); S.point(b, Bp);
    S.step(T`Draw the tangents`, T`Draw lines ${p}${a} and ${p}${b}. These are the tangents.`, "all");
    const ext = Math.min(1.2, 0.2 * dist(P, Ap)), Ae = toward(P, Ap, dist(P, Ap) + ext), Be = toward(P, Bp, dist(P, Bp) + ext);
    S.line(P, Ae, { st: "tan", role: "result", d: 1.4 }); S.line(P, Be, { st: "tan", role: "result", d: 1.4 });
    S.line(M, Ap, { st: "thin", role: "temp", pencil: false, d: 0.5 }); S.line(M, Bp, { st: "thin", role: "temp", pencil: false, d: 0.5 });
    S.right(Ap, M, P); S.right(Bp, M, P);
    S.tag(P, Ap, `≈ ${fmt(dist(P, Ap))} cm`, { st: "coral" }); S.wait(2.4);
    S.why.push(T`∠${m}${a}${p} is an angle in a semicircle, so it is 90°. A line perpendicular to a radius at its end is a tangent. The same holds at ${b}.`);
    S.needCircle(M, r); S.need(M, P); S.need(P, Ap); S.need(P, Bp);
    S.check(`∠${m}${a}${p}`, angleAt(Ap, M, P), 90, "°"); S.check(`∠${m}${b}${p}`, angleAt(Bp, M, P), 90, "°");
    S.check(`${m}${a} (cm)`, dist(M, Ap), r);
    S.check(`${p}${a} (cm)`, dist(P, Ap), Math.sqrt(d * d - r * r));
    if (v.extra === "yes") {
      const Q = lineCircle(M, P, M, r)[1];
      S.step(T`Perpendicular at ${q}`, T`Seg ${m}${p} cuts the circle at ${q}. Construct the perpendicular to ${m}${p} at ${q}. It cuts ${p}${a} at ${c} and ${p}${b} at ${e}.`, "new");
      S.point(q, Q);
      const half = dist(Q, lineLine(Q, add(Q, V(0, 1)), P, Ap));
      const K = perpAt(S, Q, V(1, 0), 0.5 * Math.min(d - r, half, r), 1);
      const C = lineLine(Q, K, P, Ap), D = lineLine(Q, K, P, Bp), up = unit(sub(C, D));
      S.line(add(C, mul(up, 0.18 * half)), sub(D, mul(up, 0.18 * half)), { st: "build2", role: "aid", d: 1.2 });
      S.right(Q, P, C); S.point(c, C); S.point(e, D);
      S.step(T`Bisect ∠${p}${c}${e}`, T`Draw the bisector of ∠${p}${c}${e}. It cuts seg ${m}${p} at ${w}, the centre of the new circle.`, "new");
      const K2 = bisectAngle(S, C, P, D, 0.5 * Math.min(dist(C, P), dist(C, D)));
      const Np = lineLine(C, K2, M, P), rho = dist(Np, Q);
      S.line(C, toward(C, Np, dist(C, Np) * 1.12), { st: "build2", role: "aid", d: 1.1 });
      S.point(w, Np, { st: "mint" });
      S.step(T`Draw the required circle`, T`With centre ${w} and radius ${w}${q}, draw the circle.`, "new");
      S.circle(Np, rho, { from: Math.PI, st: "ans", role: "result", lab: `${w}${q}` });
      S.disc(Np, rho); S.needCircle(Np, rho); S.need(C, D); S.tag(Np, Q, `${w}${q} ≈ ${fmt(rho)} cm`, { st: "mint" }); S.wait(2);
      S.why.push(T`${w} is on the bisectors of ∠${c}${p}${e} and ∠${p}${c}${e}, so it is the same distance from both tangents and from ${c}${e}.`);
      S.why.push(T`${w}${q} ⟂ ${c}${e}, and ${m}, ${q}, ${w} are in one line, so the two circles touch at ${q}.`);
      S.check(`d(${w}, ${p}${a}) (cm)`, lineDist(Np, P, Ap), rho);
      S.check(`d(${w}, ${p}${b}) (cm)`, lineDist(Np, P, Bp), rho);
      S.check(`${m}${w} = r₁ + r₂ (cm)`, dist(M, Np), r + rho);
      S.check(`r₂ (cm)`, rho, r * (d - r) / (d + r));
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
    S.step(T`Draw the tangent`, T`The line through ${p} perpendicular to ${o}${p} is the tangent.`, "all");
    const T1 = add(P, mul(w, 1.3 * r)), T2 = sub(P, mul(w, 1.3 * r));
    S.line(T2, T1, { st: "tan", role: "result", d: 1.6 }); S.right(P, O, T1); S.needCircle(O, r); S.need(O, P); S.need(T2, T1); S.wait(2);
    S.why.push(T`A line perpendicular to a radius at its outer end is a tangent to the circle.`);
    S.check(`∠(t, ${o}${p})`, angleAt(P, O, K), 90, "°");
    S.check(`d(${o}, t) (cm)`, lineDist(O, T1, T2), r);
  }
});

def({
  id: "tangent-nocentre", group: T`Circles and tangents`, name: T`Tangent at a point, without the centre`,
  fields: [L("r", T`Radius`, 3.2), L("chord", T`Length of the chord to draw`, 4.5), N("names", T`Point, chord end, third point`, "PQR")],
  check(v) {
    if (v.chord > 2 * v.r + 1e-9) return W("A chord cannot be longer than the diameter of the circle.");
    if (v.chord > 1.92 * v.r || v.chord < 0.5 * v.r) return T`Choose a chord between 0.5 × and 1.92 × the radius.`;
  },
  text: v => T`Draw a circle of radius ${fmt(v.r)} cm. Take point ${v.names[0]} on it and draw the tangent at ${v.names[0]} without using the centre.`,
  build(S, v) {
    const { r, chord } = v, [p, q, t] = v.names, O = V(0, 0), central = 2 * Math.asin(chord / (2 * r));
    const ap = -Math.PI / 2 - central / 2, P = polar(O, r, ap), Q = polar(O, r, ap + central), Rp = polar(O, r, ap + central + 0.56 * (2 * Math.PI - central));
    S.step(T`Draw the circle`, T`Draw a circle of radius ${fmt(r)} cm. The centre will not be used for the tangent.`, "new", { kind: "important", text: T`IMPORTANT · tangent without using the centre`, say: T`Important. We will not use the centre to draw this tangent` });
    S.givenCircle(O, r, 0.5, { fade: true });
    S.step(T`Draw a chord and an angle`, T`Take ${p} on the circle and draw chord ${p}${q} = ${fmt(chord)} cm. Take ${t} on the other arc and join ${t}${p} and ${t}${q}.`, "all");
    S.point(p, P); S.cut(P, Q, { lab: fmt(chord) + " cm" }); S.point(q, Q); S.line(P, Q);
    S.point(t, Rp); S.line(Rp, P, { role: "aid", st: "build2" }); S.line(Rp, Q, { role: "aid", st: "build2" });
    S.step(T`Copy ∠${p}${t}${q} to ${p}`, T`With the compass, copy ∠${p}${t}${q} at ${p} along ${p}${q}, on the side away from ${t}.`, "all");
    const away = sub(mul(mid(P, Q), 2), Rp);
    const J = copyAngle(S, Rp, P, Q, P, Q, away, 0.42 * Math.min(chord, dist(Rp, P), dist(Rp, Q)));
    S.step(T`Draw the tangent`, T`Draw the line through ${p} and the point just marked. It is the tangent at ${p}.`, "all");
    const w = unit(sub(J, P)), T1 = add(P, mul(w, 1.35 * r)), T2 = sub(P, mul(w, 1.35 * r));
    S.line(T2, T1, { st: "tan", role: "result", d: 1.6 }); S.needCircle(O, r); S.need(P, Q); S.need(T2, T1); S.need(Rp, P); S.need(Rp, Q); S.wait(2);
    S.why.push(T`The angle between a tangent and a chord equals the angle in the alternate segment (tangent–secant angle theorem).`);
    S.check(`∠(t, ${p}${q}) = ∠${p}${t}${q}`, angleAt(P, Q, J), angleAt(Rp, P, Q), "°");
    S.check("∠(t, r)", angleAt(P, O, J), 90, "°");
  }
});

def({
  id: "tangent-angle", group: T`Circles and tangents`, name: T`Two tangents with a given angle between them`,
  fields: [L("r", T`Radius`, 3), A("angle", T`Angle between the tangents`, 60, { min: 20, max: 160 }), N("centre", T`Centre name`, "O")],
  text: v => T`Draw a circle of radius ${fmt(v.r)} cm and draw two tangents to it so that the angle between them is ${fmt(v.angle)}°.`,
  build(S, v) {
    const { r, angle, centre: o } = v, O = V(0, 0), beta = 180 - angle, half = beta / 2 * RAD;
    const n = namer([o]), a = n("A"), b = n("B"), p = n("P"), Ap = polar(O, r, half), Bp = polar(O, r, -half);
    S.step(T`Draw the circle`, T`Draw a circle with centre ${o} and radius ${fmt(r)} cm.`);
    S.point(o, O); S.givenCircle(O, r, 2.5);
    S.step(T`Find the angle between the radii`, T`Angle between the radii = 180° − ${fmt(angle)}° = ${fmt(beta)}°. Draw radii ${o}${a} and ${o}${b} with this angle.`, "all");
    S.point(a, Ap); S.line(O, Ap); S.angleRay(O, Ap, beta, -1, r); S.point(b, Bp);
    const tangents = [];
    for (const [Tp, name, side] of [[Ap, a, -1], [Bp, b, 1]]) {
      S.step(T`Tangent at ${name}`, T`Extend ${o}${name} and construct the perpendicular to it at ${name}.`, "new");
      const u = unit(Tp);
      S.line(Tp, add(Tp, mul(u, 0.55 * r)), { role: "aid", st: "build2", d: 0.5 });
      tangents.push([Tp, perpAt(S, Tp, u, 0.4 * r, side)]);
    }
    const P = lineLine(...tangents[0], ...tangents[1]);
    S.step(T`Draw both tangents`, T`The two perpendiculars meet at ${p}. The angle between the tangents is ${fmt(angle)}°.`, "all");
    for (const Tp of [Ap, Bp]) { S.line(P, toward(P, Tp, dist(P, Tp) + 0.5 * r), { st: "tan", role: "result", d: 1.4 }); S.need(P, Tp); S.need(O, Tp); }
    S.needCircle(O, r);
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
    N("centre", T`Centre name`, "O"), N("ends", T`Names of the two end points`, "MN")],
  check(v) {
    if (v.ends.includes(v.centre)) return T`The centre and the two points need different letters.`;
    if (v.by === "chord" && v.chord > 2 * v.r + 1e-9) return W("A chord cannot be longer than the diameter of the circle.");
    if (v.by === "chord" && v.chord < 0.3 * v.r) return T`The chord is too short to draw clearly: take at least 0.3 × the radius.`;
  },
  text: v => v.by === "diameter"
    ? T`Draw a circle with centre ${v.centre} and radius ${fmt(v.r)} cm. Draw diameter ${v.ends}. Draw tangents to the circle at ${v.ends[0]} and ${v.ends[1]}.`
    : v.by === "chord"
    ? T`Draw a circle with centre ${v.centre} and radius ${fmt(v.r)} cm. Draw chord ${v.ends} of length ${fmt(v.chord)} cm. Draw tangents to the circle at ${v.ends[0]} and ${v.ends[1]}.`
    : T`Draw a circle with centre ${v.centre} and radius ${fmt(v.r)} cm. Take arc ${v.ends} of measure ${fmt(v.arc)}°. Draw tangents to the circle at ${v.ends[0]} and ${v.ends[1]}.`,
  build(S, v) {
    const { r, centre: o } = v, [m, n] = v.ends, O = V(0, 0);
    const half = v.by === "diameter" ? Math.PI / 2 : v.by === "chord" ? Math.asin(Math.min(1, v.chord / (2 * r))) : v.arc * RAD / 2;
    const Mp = polar(O, r, Math.PI / 2 + half), Np = polar(O, r, Math.PI / 2 - half);
    const meet = half < 66 * RAD, apex = meet ? V(0, r / Math.cos(half)) : null, flat = half > 89.99 * RAD;
    S.step(T`Draw the circle`, T`Draw a circle with centre ${o} and radius ${fmt(r)} cm.`);
    S.point(o, O); S.givenCircle(O, r, 4.2);
    if (v.by === "diameter") {
      S.step(T`Draw diameter ${m}${n}`, T`Draw a line through the centre ${o}. It cuts the circle at ${m} and ${n}, so ${m}${n} is a diameter.`, "all");
      S.line(Mp, Np); S.point(m, Mp); S.point(n, Np);
    } else if (v.by === "chord") {
      S.step(T`Draw chord ${m}${n}`, T`Take point ${m} on the circle. With centre ${m} and radius ${fmt(v.chord)} cm cut the circle at ${n}. Join ${m}${n}.`, "all");
      S.point(m, Mp); S.cut(Mp, Np, { lab: fmt(v.chord) + " cm" }); S.point(n, Np); S.line(Mp, Np); S.tag(Mp, Np, fmt(v.chord) + " cm", { keep: true });
    } else {
      S.step(T`Mark arc ${m}${n}`, T`Draw radius ${o}${m}. With the protractor make ∠${m}${o}${n} = ${fmt(v.arc)}°. It cuts the circle at ${n}, so arc ${m}${n} measures ${fmt(v.arc)}°.`, "all");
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
    S.step(T`Observe`, flat ? T`${m}${n} is a diameter, so the two tangents are parallel.` : meet ? T`The two tangents meet at a point. Both tangent lengths from that point are equal.` : T`The two tangents are not parallel. Produced further, they meet at one point.`, "all");
    S.wait(2.4);
    S.needCircle(O, r); if (v.by !== "arc") S.need(Mp, Np);
    S.why.push(T`A line perpendicular to a radius at its outer end is a tangent to the circle.`);
    if (v.by !== "arc") S.check(`${m}${n} (cm)`, dist(Mp, Np), v.by === "diameter" ? 2 * r : v.chord); else S.check(`∠${m}${o}${n}`, angleAt(O, Mp, Np), v.arc, "°");
    for (const [[E, K], name] of [[lines[0], m], [lines[1], n]]) S.check(`∠(t, ${o}${name})`, angleAt(E, O, K), 90, "°");
    if (apex) { const P1 = lineLine(...lines[0], ...lines[1]); S.check(`d(${m}) = d(${n}) (cm)`, dist(P1, Mp), dist(P1, Np)); }
  }
});

for (const [mode, id, name, fields] of [
  ["sss", "tri-sss", T`Three sides (SSS)`, [triName, L("a", T`Side {1}{2}`, 6), L("b", T`Side {2}{0}`, 5), L("c", T`Side {0}{1}`, 5.5)]],
  ["sas", "tri-sas", T`Two sides and included angle (SAS)`, [triName, L("c", T`Side {0}{1}`, 5), A("angB", "∠{1}", 55), L("a", T`Side {1}{2}`, 6)]],
  ["asa", "tri-asa", T`Two angles and included side (ASA)`, [triName, L("a", T`Side {1}{2}`, 6), A("angB", "∠{1}", 60), A("angC", "∠{2}", 45)]]
]) def({
  id, group: T`Triangles`, name, fields,
  check: v => triError(mode, v),
  text: v => T`Construct Δ${v.name} such that ${triText(mode, v, v.name)}.`,
  build(S, v) { const t = triangle(S, mode, v, v.name); S.wait(2); checkTriangle(S, mode, v, v.name, t); }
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
    const [a, b, c] = v.name, B = V(0, 0), C = V(v.a, 0), leg = Math.sqrt(v.h ** 2 - v.a ** 2), s = 0.45 * Math.min(v.a, leg);
    S.step(T`Draw seg ${b}${c}`, T`Draw seg ${b}${c} = ${fmt(v.a)} cm and extend it a little beyond ${b}.`);
    S.point(b, B); S.measure(B, C); S.point(c, C); S.line(B, V(-1.5 * s, 0), { role: "aid", st: "build2", d: 0.5 });
    S.step(T`Construct 90° at ${b}`, T`Construct the perpendicular to line ${b}${c} at ${b}.`, "new");
    const K = perpAt(S, B, V(1, 0), s, 1);
    S.line(B, polar(B, leg * 1.18 + 0.4, ang(sub(K, B))), { d: 1.1 }); S.right(B, C, K);
    S.step(T`Locate point ${a}`, T`With centre ${c} and radius ${fmt(v.h)} cm, cut the perpendicular at ${a}.`, "all");
    const pair = lineCircle(B, K, C, v.h), Ap = pair[0].y > pair[1].y ? pair[0] : pair[1];
    S.cut(C, Ap, { lab: fmt(v.h) + " cm", d: 1 }); S.point(a, Ap);
    S.step(T`Join the hypotenuse`, T`Join ${a}${c}. Δ${a}${b}${c} is ready.`, "all");
    S.line(C, Ap); S.tag(C, Ap, fmt(v.h) + " cm", { keep: true }); S.wait(2);
    S.needTriangle(Ap, B, C);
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
    S.step(T`Bisect seg ${d}${c}`, T`Draw the perpendicular bisector of seg ${d}${c}. It cuts ${b}${d} at ${a}.`, "all");
    perpBisector(S, D, C, [Ap]); S.point(a, Ap);
    S.step(T`Join ${a}${c}`, T`Join ${a}${c}. Δ${a}${b}${c} is the required triangle.`, "all");
    S.line(Ap, C, { st: "ans", role: "result" }); S.line(B, Ap, { st: "ans", role: "result" }); S.line(B, C, { st: "ans", role: "result" }); S.wait(2);
    S.needTriangle(Ap, B, C);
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
    S.step(T`Bisect seg ${d}${c}`, T`Draw the perpendicular bisector of seg ${d}${c}. It cuts the ray from ${b} at ${a}.`, "all");
    perpBisector(S, D, C, [Ap]); S.point(a, Ap);
    S.step(T`Join ${a}${c}`, T`Join ${a}${c}. Δ${a}${b}${c} is the required triangle.`, "all");
    S.line(Ap, C, { st: "ans", role: "result" }); S.line(B, Ap, { st: "ans", role: "result" }); S.line(B, C, { st: "ans", role: "result" }); S.wait(2);
    S.needTriangle(Ap, B, C);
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
    S.step(T`Draw the half angles`, T`At ${x} draw ${fmt(v.angB / 2)}° (half of ∠${b}). At ${y} draw ${fmt(v.angC / 2)}° (half of ∠${c}). The rays meet at ${a}.`, "all");
    S.angleRay(X, Y, v.angB / 2, 1, dist(X, Ap) * 1.12 + 0.3); S.angleRay(Y, X, v.angC / 2, -1, dist(Y, Ap) * 1.12 + 0.3); S.point(a, Ap);
    S.step(T`Bisect ${a}${x}`, T`The perpendicular bisector of seg ${a}${x} cuts ${x}${y} at ${b}.`, "all");
    perpBisector(S, X, Ap, [B]); S.point(b, B);
    S.step(T`Bisect ${a}${y}`, T`The perpendicular bisector of seg ${a}${y} cuts ${x}${y} at ${c}.`, "all");
    perpBisector(S, Y, Ap, [C]); S.point(c, C);
    S.step(T`Join the triangle`, T`Join ${a}${b} and ${a}${c}. Δ${a}${b}${c} is the required triangle.`, "all");
    S.line(Ap, B, { st: "ans", role: "result" }); S.line(Ap, C, { st: "ans", role: "result" }); S.line(B, C, { st: "ans", role: "result" }); S.wait(2);
    S.needTriangle(Ap, B, C);
    S.why.push(T`${b} is on the perpendicular bisector of ${a}${x}, so ${b}${x} = ${b}${a}. In the same way ${c}${y} = ${c}${a}. So the three sides together equal ${x}${y}.`);
    S.check(`${a}${b} + ${b}${c} + ${c}${a} (cm)`, dist(Ap, B) + dist(B, C) + dist(C, Ap), v.p);
    S.check(`∠${b}`, angleAt(B, Ap, C), v.angB, "°"); S.check(`∠${c}`, angleAt(C, Ap, B), v.angC, "°");
  }
});

def({
  id: "circumcircle", group: T`Circles of a triangle`, name: T`Circumcircle`,
  fields: triFields(),
  check: v => triError(v.mode, v),
  text: v => T`Construct Δ${v.name} in which ${triText(v.mode, v, v.name)}, and draw its circumcircle.`,
  build(S, v) {
    const [a, b, c] = v.name, o = namer([a, b, c])("O", "P"), t = triangle(S, v.mode, v, v.name);
    const O = lineLine(mid(t.B, t.C), add(mid(t.B, t.C), perp(unit(sub(t.C, t.B)))), mid(t.A, t.B), add(mid(t.A, t.B), perp(unit(sub(t.B, t.A)))));
    S.step(T`Bisect side ${b}${c}`, T`Draw the perpendicular bisector of seg ${b}${c}.`, "all"); perpBisector(S, t.B, t.C, [O]);
    S.step(T`Bisect side ${a}${b}`, T`Draw the perpendicular bisector of seg ${a}${b}. The two bisectors meet at ${o}.`, "all"); perpBisector(S, t.A, t.B, [O]); S.point(o, O);
    S.step(T`Draw the circumcircle`, T`With centre ${o} and radius ${o}${a}, draw the circle through ${a}, ${b} and ${c}.`, "all");
    const r = dist(O, t.A);
    S.needCircle(O, r); S.circle(O, r, { from: ang(sub(t.A, O)), st: "ans", role: "result", lab: `${o}${a}` }); S.line(O, t.A, { st: "thin", role: "aux", pencil: false, d: 0.4 }); S.tag(O, t.A, `≈ ${fmt(r)} cm`, { st: "mint" }); S.wait(2.4);
    S.why.push(T`Every point of a perpendicular bisector is equally far from both ends of the side, so the meeting point is equally far from all three corners.`);
    checkTriangle(S, v.mode, v, v.name, t);
    S.check(`${o}${a} = ${o}${b} (cm)`, dist(O, t.A), dist(O, t.B)); S.check(`${o}${a} = ${o}${c} (cm)`, dist(O, t.A), dist(O, t.C));
  }
});

def({
  id: "incircle", group: T`Circles of a triangle`, name: T`Incircle`,
  fields: triFields(),
  check: v => triError(v.mode, v),
  text: v => T`Construct Δ${v.name} in which ${triText(v.mode, v, v.name)}, and draw its incircle.`,
  build(S, v) {
    const [a, b, c] = v.name, n = namer([a, b, c]), i = n("I", "O"), d = n("D", "E"), t = triangle(S, v.mode, v, v.name), { A: Ap, B, C } = t;
    const gap = 0.45 * Math.min(dist(B, C), dist(B, Ap), dist(C, Ap));
    S.step(T`Bisect ∠${b}`, T`Draw the bisector of ∠${a}${b}${c}.`, "all");
    const K1 = bisectAngle(S, B, C, Ap, gap), E1 = lineLine(B, K1, C, Ap);
    S.line(B, toward(B, E1, dist(B, E1) * 0.9), { role: "aid", st: "build2" });
    S.step(T`Bisect ∠${c}`, T`Draw the bisector of ∠${a}${c}${b}. The bisectors meet at ${i}.`, "all");
    const K2 = bisectAngle(S, C, Ap, B, gap), I = lineLine(B, K1, C, K2), E2 = lineLine(C, K2, B, Ap);
    S.line(C, toward(C, E2, dist(C, E2) * 0.9), { role: "aid", st: "build2" }); S.point(i, I);
    S.step(T`Perpendicular from ${i}`, T`From ${i} construct the perpendicular to ${b}${c}. Name its foot ${d}.`, "new");
    const h = lineDist(I, B, C), [E, F] = lineCircle(B, C, I, 1.4 * h);
    if (E.x < B.x) S.line(B, V(E.x - 0.2 * h, 0), { role: "aid", st: "build2", d: 0.4 });
    if (F.x > C.x) S.line(C, V(F.x + 0.2 * h, 0), { role: "aid", st: "build2", d: 0.4 });
    S.cut(I, E); S.cut(I, F);
    const K3 = circleCircle(E, 0.68 * dist(E, F), F, 0.68 * dist(E, F))[1];
    S.cut(E, K3); S.cut(F, K3);
    const D = lineLine(I, K3, B, C);
    S.line(I, D, { role: "aid", st: "build2" }); S.right(D, I, C); S.point(d, D);
    S.step(T`Draw the incircle`, T`With centre ${i} and radius ${i}${d}, draw the circle. It touches all three sides.`, "all");
    const r = dist(I, D);
    S.needCircle(I, r); S.circle(I, r, { from: ang(sub(D, I)), st: "ans", role: "result", lab: `${i}${d}` }); S.disc(I, r); S.tag(I, D, `≈ ${fmt(r)} cm`, { st: "mint" }); S.wait(2.4);
    S.why.push(T`Every point of an angle bisector is equally far from the two arms of the angle, so the meeting point is equally far from all three sides.`);
    checkTriangle(S, v.mode, v, v.name, t);
    S.check(`d(${i}, ${a}${b}) (cm)`, lineDist(I, Ap, B), r); S.check(`d(${i}, ${a}${c}) (cm)`, lineDist(I, Ap, C), r); S.check(`d(${i}, ${b}${c}) (cm)`, lineDist(I, B, C), r);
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
    S.step(T`Mark ${k} equal parts`, T`Draw a ray from ${b} below ${b}${c}. With the compass mark ${k} equal parts ${b}₁ to ${b}${SUBS[k]}.`, "all");
    const pts = equalParts(S, B, along, u, k, b), Bn = pts[v.n], Bm = pts[v.m];
    const C2 = add(B, mul(sub(C, B), ratio)), A2 = add(B, mul(sub(Ap, B), ratio));
    if (ratio > 1) {
      S.line(C, toward(B, C, dist(B, C2) + 0.6), { role: "aid", st: "build2", d: 0.5 });
      S.line(Ap, toward(B, Ap, dist(B, A2) + 0.6), { role: "aid", st: "build2", d: 0.5 });
    }
    S.step(T`Join ${b}${SUBS[v.n]} to ${c}`, T`Join ${b}${SUBS[v.n]} and ${c}.`, "all"); S.line(Bn, C, { role: "aid", st: "build2" });
    S.step(T`Parallel through ${b}${SUBS[v.m]}`, T`Through ${b}${SUBS[v.m]} draw a line parallel to ${b}${SUBS[v.n]}${c} by copying the angle. It cuts line ${b}${c} at ${q}.`, "all");
    const gap = 0.45 * Math.min(dist(Bn, B), dist(Bn, C), dist(Bm, B));
    const J = copyAngle(S, Bn, B, C, Bm, B, C, gap), Qp = lineLine(Bm, J, B, C);
    S.line(Bm, toward(Bm, Qp, dist(Bm, Qp) * 1.08), { role: "aid", st: "build2" }); S.point(q, Qp, { st: "mint" });
    S.step(T`Parallel through ${q}`, T`Through ${q} draw a line parallel to ${c}${a}. It cuts line ${b}${a} at ${p}.`, "all");
    const gap2 = 0.4 * Math.min(dist(C, B), dist(C, Ap), dist(Qp, B));
    const J2 = copyAngle(S, C, B, Ap, Qp, B, Ap, gap2), Pp = lineLine(Qp, J2, B, Ap);
    S.line(Qp, Pp, { st: "ans", role: "result" }); S.point(p, Pp, { st: "mint" });
    S.step(T`The similar triangle`, T`Δ${p}${b}${q} is the required triangle.`, "all");
    S.line(B, Qp, { st: "ans", role: "result" }); S.line(B, Pp, { st: "ans", role: "result" }); S.needTriangle(Pp, B, Qp); S.wait(2.4);
    S.why.push(T`By the basic proportionality theorem the parallel lines divide the sides in the same ratio ${v.m} : ${v.n}.`);
    checkTriangle(S, v.mode, v, v.name, t);
    S.check(`${p}${b} ÷ ${a}${b}`, dist(Pp, B) / dist(Ap, B), ratio); S.check(`${b}${q} ÷ ${b}${c}`, dist(B, Qp) / dist(B, C), ratio); S.check(`${p}${q} ÷ ${a}${c}`, dist(Pp, Qp) / dist(Ap, C), ratio);
  }
});

def({
  id: "similar-separate", group: T`Similar triangles`, name: T`Two separate similar triangles`,
  fields: [N("name", T`First triangle`, "ABC"), N("other", T`Second triangle`, "PQR"), triFields()[1],
    L("a", T`Side {1}{2}`, 6), L("b", T`Side {2}{0}`, 5, { show: v => v.mode === "sss" }), L("c", T`Side {0}{1}`, 4.5, { show: v => v.mode !== "asa" }),
    A("angB", "∠{1}", 60, { show: v => v.mode !== "sss" }), A("angC", "∠{2}", 45, { show: v => v.mode === "asa" }),
    R("m", T`First side : second side — first part`, 5), R("n", T`First side : second side — second part`, 3)],
  check(v) { if (overlap(v.name, v.other)) return T`The two triangles need different letters.`; return similarCheck(v); },
  text: v => T`Δ${v.name} ~ Δ${v.other}. In Δ${v.name}, ${triText(v.mode, v, v.name)}. ${v.name[0]}${v.name[1]} : ${v.other[0]}${v.other[1]} = ${v.m} : ${v.n}. Construct both triangles.`,
  build(S, v) {
    const [a, b, c] = v.name, [p, q, r] = v.other, k = v.n / v.m, w = Object.assign({}, v, { a: v.a * k, b: v.b * k, c: v.c * k });
    const t1 = triangle(S, v.mode, v, v.name);
    const found = v.mode === "sss" ? `${p}${q} = ${fmt(w.c)} cm, ${q}${r} = ${fmt(w.a)} cm, ${r}${p} = ${fmt(w.b)} cm`
      : v.mode === "sas" ? `${p}${q} = ${fmt(w.c)} cm, ∠${q} = ${fmt(v.angB)}°, ${q}${r} = ${fmt(w.a)} cm`
        : `${q}${r} = ${fmt(w.a)} cm, ∠${q} = ${fmt(v.angB)}°, ∠${r} = ${fmt(v.angC)}°`;
    S.step(T`Work out the new sides`, T`Corresponding sides are in the ratio ${v.m} : ${v.n} and corresponding angles are equal, so ${found}.`, "all"); S.wait(3.2);
    const xs = t => [t.A.x, t.B.x, t.C.x], right = Math.max(...xs(t1)), left2 = Math.min(...xs(thirdCorner(v.mode, w)));
    const t2 = triangle(S, v.mode, w, v.other, right - left2 + Math.max(2.2, 0.3 * (v.a + w.a))); S.wait(2);
    S.why.push(T`Corresponding sides of similar triangles are in the same ratio.`);
    checkTriangle(S, v.mode, v, v.name, t1); checkTriangle(S, v.mode, w, v.other, t2);
    for (const [i, j, x, y] of [["A", "B", a + b, p + q], ["B", "C", b + c, q + r], ["C", "A", c + a, r + p]])
      S.check(`${y} ÷ ${x}`, dist(t2[i], t2[j]) / dist(t1[i], t1[j]), k);
  }
});

def({
  id: "perp-bisector", group: T`Basics`, name: T`Perpendicular bisector`,
  fields: [L("a", T`Length of the segment`, 6), N("name", T`Segment name`, "AB")],
  text: v => T`Draw seg ${v.name} = ${fmt(v.a)} cm and construct its perpendicular bisector.`,
  build(S, v) {
    const [a, b] = v.name, m = namer([a, b])("M", "O"), P = V(0, 0), Q = V(v.a, 0);
    S.step(T`Draw seg ${a}${b}`, T`Draw seg ${a}${b} = ${fmt(v.a)} cm.`); S.point(a, P); S.measure(P, Q); S.point(b, Q);
    S.step(T`Draw the arcs and join`, T`With centres ${a} and ${b} and a radius more than half of ${a}${b}, draw arcs on both sides. Join the two cuts.`, "all");
    const { M, u } = perpBisector(S, P, Q); S.need(P, Q); S.point(m, M); S.right(M, Q, add(M, u)); S.wait(2);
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
    S.step(T`Bisect it`, T`Draw an arc with centre ${b}. From the two cuts draw equal arcs, then join ${b} to where they meet.`, "all");
    const K = bisectAngle(S, B, C, Ap, 3.4), E = polar(B, 6.6, ang(K));
    S.line(B, E, { st: "ans", role: "result", d: 1.2 }); S.need(B, C); S.need(B, Ap); S.need(B, E); S.wait(2);
    S.check(`½∠${a}${b}${c} (1)`, angleAt(B, C, K), v.angle / 2, "°"); S.check(`½∠${a}${b}${c} (2)`, angleAt(B, K, Ap), v.angle / 2, "°");
  }
});

def({
  id: "divide", group: T`Basics`, name: T`Divide a segment in a ratio`,
  fields: [L("a", T`Length of the segment`, 7.6), R("m", T`First part`, 3), R("n", T`Second part`, 2), N("name", T`Segment name`, "AB")],
  text: v => T`Draw seg ${v.name} = ${fmt(v.a)} cm and divide it in the ratio ${v.m} : ${v.n}.`,
  build(S, v) {
    const [a, b] = v.name, p = v.point && !v.name.includes(v.point) ? v.point : namer([a, b])("P", "Q"), X = V(0, 0), Y = V(v.a, 0), k = v.m + v.n, u = clamp(v.a * 1.05 / k, 0.45, 2.5);
    S.step(T`Draw seg ${a}${b}`, T`Draw seg ${a}${b} = ${fmt(v.a)} cm.`); S.point(a, X); S.measure(X, Y); S.point(b, Y);
    S.step(T`Mark ${k} equal parts`, T`Draw a ray from ${a}. With the compass mark ${k} equal parts on it.`, "all");
    const pts = equalParts(S, X, -46 * RAD, u, k, a), last = pts[k], at = pts[v.m];
    S.step(T`Join the last point`, T`Join ${subName(a, k)} to ${b}.`, "all"); S.line(last, Y, { role: "aid", st: "build2" });
    S.step(T`Draw the parallel`, T`Through ${subName(a, v.m)} draw a line parallel to ${subName(a, k)}${b}. It cuts ${a}${b} at ${p}.`, "all");
    const gap = 0.45 * Math.min(dist(last, X), dist(last, Y), dist(at, X));
    const J = copyAngle(S, last, X, Y, at, X, Y, gap), P = lineLine(at, J, X, Y);
    S.line(at, toward(at, P, dist(at, P) * 1.1), { st: "ans", role: "result" }); S.point(p, P, { st: "mint" }); S.need(X, Y); S.need(X, last); S.need(last, Y); S.need(at, P); S.wait(2.4);
    S.why.push(T`By the basic proportionality theorem, ${a}${p} : ${p}${b} equals the ratio of the parts on the ray, ${v.m} : ${v.n}.`);
    S.check(`${a}${p} ÷ ${p}${b}`, dist(X, P) / dist(P, Y), v.m / v.n); S.check(`${a}${b} (cm)`, dist(X, Y), v.a);
  }
});
function subName(letter, i) { return letter + String(i).split("").map(d => SUBS[+d]).join(""); }

/* ---------- validation and construction ---------- */
function validate(type, v) {
  for (const f of type.fields) {
    if (f.show && !f.show(v)) continue;
    const x = v[f.k], label = fill(I.t(f.label), v);
    if (f.type === "name") {
      if (typeof x !== "string" || !new RegExp(`^[A-Z]{${f.size}}$`).test(x) || new Set(x).size !== x.length)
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
function run(id, values) {
  const type = TYPES.find(t => t.id === id);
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
    scene.step(T`Answer complete`, (ctx.done || T`Your construction is finished.`) + T` Do not erase the construction arcs.`, "all",
      { kind: "done", text: T`✓ ANSWER COMPLETE`, say: T`Your answer is complete` });
    (ctx.pings || []).forEach((p, i) => scene.ping(p, "mint", i * 0.6));
    scene.wait(3.4);
    if (type.bonus) type.bonus(scene, values);
  }
  catch (e) { return { error: T`These values cannot be constructed.` }; }
  if (scene.audit().length) return { error: I.t("The drawing did not pass inspection, so no figure is shown."), gaps: 1 };
  if (scene.checks.some(c => !c.ok)) return { error: T`The accuracy check failed for these values, so no figure is shown.`, scene };
  return { scene, text: type.text(values) };
}
function defaults(type) { const v = {}; for (const f of type.fields) v[f.k] = f.def; return v; }

const api = { TYPES, run, validate, defaults, fill };
if (typeof module === "object" && module.exports) module.exports = api; else g.Constructions = api;
})(this);
