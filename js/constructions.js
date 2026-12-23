/* Question types. Each one builds its figure only by ruler, compass and protractor moves,
   then measures the finished figure against what the question asked. */
(function (g) {
"use strict";
const Geo = typeof module === "object" && module.exports ? require("./geometry.js") : g.Geo;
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
  S.cut(P, X, { lab: "over half" }); S.cut(P, Y); S.cut(Q, Y); S.cut(Q, X);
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
  S.cut(I, J, { lab: "same gap" });
  return J;
}
/* k equal steps marked along a ray with the compass */
function equalParts(S, O, a, u, k, letter) {
  S.line(O, polar(O, (k + 0.6) * u, a), { role: "aid", st: "build2" });
  const pts = [O];
  for (let i = 1; i <= k; i++) {
    const p = polar(O, i * u, a);
    S.cut(pts[i - 1], p, { pre: 0.3, d: 0.4, lab: i === 1 ? "equal steps" : undefined });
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
  S.step(`Draw the base ${b}${c}`, `Draw seg ${b}${c} = ${fmt(v.a)} cm with the ruler.`, "new");
  const from = V((A.x + B.x + C.x) / 3, (A.y + B.y + C.y) / 3);
  S.point(b, B); S.measure(B, C, { from }); S.point(c, C);
  if (mode === "sss") {
    S.step(`Locate point ${a}`, `With centre ${b} and radius ${fmt(v.c)} cm draw an arc. With centre ${c} and radius ${fmt(v.b)} cm cut it. The cut is ${a}.`, "all");
    S.cut(B, A, { lab: fmt(v.c) + " cm", d: 1 }); S.cut(C, A, { lab: fmt(v.b) + " cm", d: 1 }); S.point(a, A);
    S.step("Join the sides", `Join ${a}${b} and ${a}${c}. Δ${a}${b}${c} is ready.`, "all");
    S.line(B, A); S.line(C, A);
    S.tag(B, A, fmt(v.c) + " cm", { keep: true, from }); S.tag(C, A, fmt(v.b) + " cm", { keep: true, from });
  } else if (mode === "sas") {
    S.step(`Draw ∠${b} = ${fmt(v.angB)}°`, `At ${b}, measure ${fmt(v.angB)}° with the protractor and draw a ray.`, "all");
    S.angleRay(B, C, v.angB, 1, v.c + 1);
    S.step(`Cut off ${a}${b} = ${fmt(v.c)} cm`, `With centre ${b} and radius ${fmt(v.c)} cm, cut the ray at ${a}.`, "all");
    S.cut(B, A, { lab: fmt(v.c) + " cm", d: 1 }); S.point(a, A); S.tag(B, A, fmt(v.c) + " cm", { keep: true, from });
    S.step("Join the third side", `Join ${a}${c}. Δ${a}${b}${c} is ready.`, "all");
    S.line(A, C);
  } else {
    S.step(`Draw ∠${b} = ${fmt(v.angB)}°`, `At ${b}, measure ${fmt(v.angB)}° with the protractor and draw a ray.`, "all");
    S.angleRay(B, C, v.angB, 1, dist(B, A) * 1.18 + 0.4);
    S.step(`Draw ∠${c} = ${fmt(v.angC)}°`, `At ${c}, measure ${fmt(v.angC)}° and draw a ray. The rays meet at ${a}.`, "all");
    S.angleRay(C, B, v.angC, -1, dist(C, A) * 1.18 + 0.4);
    S.point(a, A);
  }
  return { A, B, C };
}
function checkTriangle(S, mode, v, [a, b, c], t) {
  S.check(`${b}${c} (cm)`, dist(t.B, t.C), v.a);
  if (mode === "sss") { S.check(`${a}${b} (cm)`, dist(t.A, t.B), v.c); S.check(`${a}${c} (cm)`, dist(t.A, t.C), v.b); }
  if (mode === "sas") { S.check(`${a}${b} (cm)`, dist(t.A, t.B), v.c); S.check(`∠${b}`, angleAt(t.B, t.A, t.C), v.angB, "°"); }
  if (mode === "asa") { S.check(`∠${b}`, angleAt(t.B, t.A, t.C), v.angB, "°"); S.check(`∠${c}`, angleAt(t.C, t.A, t.B), v.angC, "°"); }
}
function triError(mode, v) {
  if (mode === "sss") {
    if (v.a + v.b <= v.c || v.b + v.c <= v.a || v.c + v.a <= v.b) return "No triangle exists: any two sides together must be longer than the third.";
  }
  if (mode === "asa" && v.angB + v.angC >= 180) return "The two angles must add to less than 180°.";
  const t = thirdCorner(mode, v);
  if (Math.min(angleAt(t.A, t.B, t.C), angleAt(t.B, t.A, t.C), angleAt(t.C, t.A, t.B)) < 5)
    return "This triangle is almost flat (an angle under 5°), so it cannot be drawn clearly.";
  return null;
}
function triText(mode, v, [a, b, c]) {
  if (mode === "sss") return `${b}${c} = ${fmt(v.a)} cm, ${c}${a} = ${fmt(v.b)} cm and ${a}${b} = ${fmt(v.c)} cm`;
  if (mode === "sas") return `${a}${b} = ${fmt(v.c)} cm, ∠${b} = ${fmt(v.angB)}° and ${b}${c} = ${fmt(v.a)} cm`;
  return `${b}${c} = ${fmt(v.a)} cm, ∠${b} = ${fmt(v.angB)}° and ∠${c} = ${fmt(v.angC)}°`;
}

/* ---------- form fields ---------- */
const L = (k, label, def, extra) => Object.assign({ k, label, def, type: "length", unit: "cm", min: 0.5, max: 30 }, extra);
const A = (k, label, def, extra) => Object.assign({ k, label, def, type: "angle", unit: "°", min: 5, max: 170 }, extra);
const R = (k, label, def) => ({ k, label, def, type: "whole", min: 1, max: 9 });
const N = (k, label, def) => ({ k, label, def, type: "name", size: def.length });
const triName = N("name", "Triangle name", "ABC");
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
  id: "tangent-outside", group: "Circles and tangents", name: "Tangents from an outside point",
  fields: [L("r", "Radius", 2.7), L("d", "Distance of the point from the centre", 7.5),
    { k: "extra", label: "Also draw the circle touching the circle and both tangents", type: "select", def: "yes", options: [["yes", "Yes"], ["no", "No"]] },
    { k: "bonus", label: "Show a bonus circle after the answer (not part of the question)", type: "select", def: "yes", options: [["yes", "Yes"], ["no", "No"]], show: v => v.extra === "yes" },
    N("centre", "Centre name", "M"), N("point", "Outside point name", "P")],
  /* a second circle on the far side also satisfies the wording; it is drawn only as an extra */
  bonus(S, v) {
    const { r, d } = v;
    if (v.extra !== "yes" || v.bonus !== "yes" || d < 1.5 * r) return;
    const { M, P, Ap, Bp, Ae, Be, names } = S.ctx, { m, p } = names, Q2 = V(-r, 0);
    const n = namer([v.centre, v.point, "A", "B", "O", "Q", "C", "D", "N"]), q2 = n("E"), w2 = n("F");
    const C2 = lineLine(Q2, add(Q2, V(0, 1)), P, Ap), D2 = lineLine(Q2, add(Q2, V(0, 1)), P, Bp);
    S.step("Bonus: a bigger circle", `This is extra. Extend the tangents, and draw the tangent to the first circle at the other end, ${q2}.`, "new",
      { kind: "bonus", text: "BONUS · not part of your question", say: "Bonus. This part is extra. It is not part of your question, so do not draw it in your answer" });
    const far = dist(P, C2) * 1.75, Af = toward(P, Ap, far), Bf = toward(P, Bp, far);
    S.line(Ae, Af, { st: "bonus", role: "result" }); S.line(Be, Bf, { st: "bonus", role: "result" });
    S.line(M, Q2, { role: "aid", st: "build2", d: 0.5 }); S.point(q2, Q2, { st: "violet" });
    const up = unit(sub(C2, D2));
    S.line(add(C2, mul(up, 0.6)), sub(D2, mul(up, 0.6)), { st: "build2", role: "aid" });
    const K = bisectAngle(S, C2, D2, Af, 0.5 * dist(C2, D2)), N2 = lineLine(C2, K, M, P), rho = dist(N2, Q2);
    S.line(C2, toward(C2, N2, dist(C2, N2) * 1.05), { st: "build2", role: "aid", d: 1.1 });
    S.line(Q2, N2, { role: "aid", st: "build2", d: 0.5 }); S.point(w2, N2, { st: "violet" });
    S.step("Bonus circle", `With centre ${w2} and radius ${w2}${q2}, this bigger circle also touches both tangents and the first circle. For your answer, keep only the smaller one.`, "new",
      { kind: "bonus", text: "BONUS · not part of your question", say: "Still the bonus" });
    S.circle(N2, rho, { st: "bonus", role: "result", lab: `${w2}${q2}`, d: 3 });
    S.tag(N2, Q2, `bonus ≈ ${fmt(rho)} cm`, { st: "violet", keep: true }); S.wait(3);
    S.check(`Bonus: distance of ${w2} from the tangent`, lineDist(N2, P, Ap), rho);
    S.check(`Bonus: ${m}${w2} = radius difference`, dist(M, N2), rho + r);
  },
  check(v) {
    if (v.centre === v.point) return "The centre and the point need different letters.";
    if (v.d < v.r * 1.08) return "The point must be clearly outside the circle: make the distance at least 1.08 × the radius.";
  },
  text: v => `Draw a circle with centre ${v.centre} and radius ${fmt(v.r)} cm. Take point ${v.point} such that ${v.point}${v.centre} = ${fmt(v.d)} cm. Draw tangents to the circle from ${v.point}.` + (v.extra === "yes" ? " Also draw a circle that touches this circle and both tangents." : ""),
  build(S, v) {
    const { r, d, centre: m, point: p } = v, M = V(0, 0), P = V(d, 0);
    const n = namer([m, p]), o = n("O"), a = n("A"), b = n("B"), q = n("Q"), c = n("C"), e = n("D"), w = n("N");
    S.step("Draw the circle", `Draw a circle with centre ${m} and radius ${fmt(r)} cm.`);
    S.point(m, M); S.givenCircle(M, r, 1.96);
    S.step(`Take point ${p}`, `Draw seg ${m}${p} = ${fmt(d)} cm.`, "all");
    S.measure(M, P); S.point(p, P);
    S.step(`Bisect seg ${m}${p}`, `Draw the perpendicular bisector of seg ${m}${p}. Name the midpoint ${o}.`, "all");
    const O = perpBisector(S, M, P).M; S.point(o, O, { role: "helper" });
    S.step(`Circle on diameter ${m}${p}`, `With centre ${o} and radius ${o}${m}, draw a circle. It cuts the first circle at ${a} and ${b}.`, "all");
    S.circle(O, dist(O, M), { st: "aux", role: "aux", lab: `${o}${m}` });
    const [X, Y] = circleCircle(O, dist(O, M), M, r), Ap = X.y > Y.y ? X : Y, Bp = X.y > Y.y ? Y : X;
    S.point(a, Ap); S.point(b, Bp);
    S.step("Draw the tangents", `Draw lines ${p}${a} and ${p}${b}. These are the tangents.`, "all");
    const ext = Math.min(1.2, 0.2 * dist(P, Ap)), Ae = toward(P, Ap, dist(P, Ap) + ext), Be = toward(P, Bp, dist(P, Bp) + ext);
    S.line(P, Ae, { st: "tan", role: "result", d: 1.4 }); S.line(P, Be, { st: "tan", role: "result", d: 1.4 });
    S.line(M, Ap, { st: "thin", role: "temp", pencil: false, d: 0.5 }); S.line(M, Bp, { st: "thin", role: "temp", pencil: false, d: 0.5 });
    S.right(Ap, M, P); S.right(Bp, M, P);
    S.tag(P, Ap, `≈ ${fmt(dist(P, Ap))} cm`, { st: "coral" }); S.wait(2.4);
    S.why.push(`∠${m}${a}${p} is an angle in a semicircle, so it is 90°. A line perpendicular to a radius at its end is a tangent. The same holds at ${b}.`);
    S.check(`∠${m}${a}${p}`, angleAt(Ap, M, P), 90, "°"); S.check(`∠${m}${b}${p}`, angleAt(Bp, M, P), 90, "°");
    S.check(`${a} lies on the circle: ${m}${a} (cm)`, dist(M, Ap), r);
    S.check(`Tangent length ${p}${a} (cm)`, dist(P, Ap), Math.sqrt(d * d - r * r));
    if (v.extra === "yes") {
      const Q = lineCircle(M, P, M, r)[1];
      S.step(`Perpendicular at ${q}`, `Seg ${m}${p} cuts the circle at ${q}. Construct the perpendicular to ${m}${p} at ${q}. It cuts ${p}${a} at ${c} and ${p}${b} at ${e}.`, "new");
      S.point(q, Q);
      const half = dist(Q, lineLine(Q, add(Q, V(0, 1)), P, Ap));
      const K = perpAt(S, Q, V(1, 0), 0.5 * Math.min(d - r, half, r), 1);
      const C = lineLine(Q, K, P, Ap), D = lineLine(Q, K, P, Bp), up = unit(sub(C, D));
      S.line(add(C, mul(up, 0.18 * half)), sub(D, mul(up, 0.18 * half)), { st: "build2", role: "aid", d: 1.2 });
      S.right(Q, P, C); S.point(c, C); S.point(e, D);
      S.step(`Bisect ∠${p}${c}${e}`, `Draw the bisector of ∠${p}${c}${e}. It cuts seg ${m}${p} at ${w}, the centre of the new circle.`, "new");
      const K2 = bisectAngle(S, C, P, D, 0.5 * Math.min(dist(C, P), dist(C, D)));
      const Np = lineLine(C, K2, M, P), rho = dist(Np, Q);
      S.line(C, toward(C, Np, dist(C, Np) * 1.12), { st: "build2", role: "aid", d: 1.1 });
      S.point(w, Np, { st: "mint" });
      S.step("Draw the required circle", `With centre ${w} and radius ${w}${q}, draw the circle.`, "new");
      S.circle(Np, rho, { from: Math.PI, st: "ans", role: "result", lab: `${w}${q}` });
      S.disc(Np, rho); S.tag(Np, Q, `${w}${q} ≈ ${fmt(rho)} cm`, { st: "mint" }); S.wait(2);
      S.why.push(`${w} is on the bisectors of ∠${c}${p}${e} and ∠${p}${c}${e}, so it is the same distance from both tangents and from ${c}${e}.`);
      S.why.push(`${w}${q} ⟂ ${c}${e}, and ${m}, ${q}, ${w} are in one line, so the two circles touch at ${q}.`);
      S.check(`Distance of ${w} from ${p}${a} (cm)`, lineDist(Np, P, Ap), rho);
      S.check(`Distance of ${w} from ${p}${b} (cm)`, lineDist(Np, P, Bp), rho);
      S.check(`${m}${w} = both radii added (cm)`, dist(M, Np), r + rho);
      S.check(`New radius (cm)`, rho, r * (d - r) / (d + r));
      S.ctx = { done: `The tangents touch the first circle at ${a} and ${b}. The new circle touches it at ${q} and touches both tangents.`, pings: [Q, foot(Np, P, Ap), foot(Np, P, Bp)], M, P, Ap, Bp, Ae, Be, names: { m, p, w, q } };
    }
  }
});

def({
  id: "tangent-centre", group: "Circles and tangents", name: "Tangent at a point, using the centre",
  fields: [L("r", "Radius", 3), N("centre", "Centre name", "O"), N("point", "Point on the circle", "P")],
  check: v => v.centre === v.point ? "The centre and the point need different letters." : null,
  text: v => `Draw a circle with centre ${v.centre} and radius ${fmt(v.r)} cm. Take point ${v.point} on it and draw the tangent at ${v.point} using the centre.`,
  build(S, v) {
    const { r, centre: o, point: p } = v, O = V(0, 0), a = 35 * RAD, P = polar(O, r, a), X = polar(O, 1.7 * r, a), u = unit(P);
    S.step("Draw the circle", `Draw a circle with centre ${o} and radius ${fmt(r)} cm.`);
    S.point(o, O); S.givenCircle(O, r, 2.6);
    S.step(`Draw ray ${o}${p}`, `Take point ${p} on the circle. Draw ray ${o}${p} and extend it beyond ${p}.`, "all");
    S.point(p, P); S.line(O, X, { role: "aid", st: "build2" });
    S.step(`Perpendicular at ${p}`, `Construct the perpendicular to ray ${o}${p} at ${p}.`, "new");
    const K = perpAt(S, P, u, 0.42 * r, 1), w = unit(sub(K, P));
    S.step("Draw the tangent", `The line through ${p} perpendicular to ${o}${p} is the tangent.`, "all");
    const T1 = add(P, mul(w, 1.3 * r)), T2 = sub(P, mul(w, 1.3 * r));
    S.line(T2, T1, { st: "tan", role: "result", d: 1.6 }); S.right(P, O, T1); S.wait(2);
    S.why.push("A line perpendicular to a radius at its outer end is a tangent to the circle.");
    S.check(`∠between ${o}${p} and the tangent`, angleAt(P, O, K), 90, "°");
    S.check(`Distance of ${o} from the tangent (cm)`, lineDist(O, T1, T2), r);
  }
});

def({
  id: "tangent-nocentre", group: "Circles and tangents", name: "Tangent at a point, without the centre",
  fields: [L("r", "Radius", 3.2), L("chord", "Length of the chord to draw", 4.5), N("names", "Point, chord end, third point", "PQR")],
  check(v) { if (v.chord > 1.92 * v.r || v.chord < 0.5 * v.r) return "Choose a chord between 0.5 × and 1.92 × the radius."; },
  text: v => `Draw a circle of radius ${fmt(v.r)} cm. Take point ${v.names[0]} on it and draw the tangent at ${v.names[0]} without using the centre.`,
  build(S, v) {
    const { r, chord } = v, [p, q, t] = v.names, O = V(0, 0), central = 2 * Math.asin(chord / (2 * r));
    const ap = -Math.PI / 2 - central / 2, P = polar(O, r, ap), Q = polar(O, r, ap + central), Rp = polar(O, r, ap + central + 0.56 * (2 * Math.PI - central));
    S.step("Draw the circle", `Draw a circle of radius ${fmt(r)} cm. The centre will not be used for the tangent.`, "new", { kind: "important", text: "IMPORTANT · tangent without using the centre", say: "Important. We will not use the centre to draw this tangent" });
    S.givenCircle(O, r, 0.5);
    S.step("Draw a chord and an angle", `Take ${p} on the circle and draw chord ${p}${q} = ${fmt(chord)} cm. Take ${t} on the other arc and join ${t}${p} and ${t}${q}.`, "all");
    S.point(p, P); S.cut(P, Q, { lab: fmt(chord) + " cm" }); S.point(q, Q); S.line(P, Q);
    S.point(t, Rp); S.line(Rp, P, { role: "aid", st: "build2" }); S.line(Rp, Q, { role: "aid", st: "build2" });
    S.step(`Copy ∠${p}${t}${q} to ${p}`, `With the compass, copy ∠${p}${t}${q} at ${p} along ${p}${q}, on the side away from ${t}.`, "all");
    const away = sub(mul(mid(P, Q), 2), Rp);
    const J = copyAngle(S, Rp, P, Q, P, Q, away, 0.42 * Math.min(chord, dist(Rp, P), dist(Rp, Q)));
    S.step("Draw the tangent", `Draw the line through ${p} and the point just marked. It is the tangent at ${p}.`, "all");
    const w = unit(sub(J, P)), T1 = add(P, mul(w, 1.35 * r)), T2 = sub(P, mul(w, 1.35 * r));
    S.line(T2, T1, { st: "tan", role: "result", d: 1.6 }); S.wait(2);
    S.why.push("The angle between a tangent and a chord equals the angle in the alternate segment (tangent–secant angle theorem).");
    S.check(`Angle at ${p} equals ∠${p}${t}${q}`, angleAt(P, Q, J), angleAt(Rp, P, Q), "°");
    S.check("Tangent is perpendicular to the radius", angleAt(P, O, J), 90, "°");
  }
});

def({
  id: "tangent-angle", group: "Circles and tangents", name: "Two tangents with a given angle between them",
  fields: [L("r", "Radius", 3), A("angle", "Angle between the tangents", 60, { min: 20, max: 160 }), N("centre", "Centre name", "O")],
  text: v => `Draw a circle of radius ${fmt(v.r)} cm and draw two tangents to it so that the angle between them is ${fmt(v.angle)}°.`,
  build(S, v) {
    const { r, angle, centre: o } = v, O = V(0, 0), beta = 180 - angle, half = beta / 2 * RAD;
    const n = namer([o]), a = n("A"), b = n("B"), p = n("P"), Ap = polar(O, r, half), Bp = polar(O, r, -half);
    S.step("Draw the circle", `Draw a circle with centre ${o} and radius ${fmt(r)} cm.`);
    S.point(o, O); S.givenCircle(O, r, 2.5);
    S.step("Find the angle between the radii", `Angle between the radii = 180° − ${fmt(angle)}° = ${fmt(beta)}°. Draw radii ${o}${a} and ${o}${b} with this angle.`, "all");
    S.point(a, Ap); S.line(O, Ap); S.angleRay(O, Ap, beta, -1, r); S.point(b, Bp);
    const tangents = [];
    for (const [T, name, side] of [[Ap, a, -1], [Bp, b, 1]]) {
      S.step(`Tangent at ${name}`, `Extend ${o}${name} and construct the perpendicular to it at ${name}.`, "new");
      const u = unit(T);
      S.line(T, add(T, mul(u, 0.55 * r)), { role: "aid", st: "build2", d: 0.5 });
      tangents.push([T, perpAt(S, T, u, 0.4 * r, side)]);
    }
    const P = lineLine(...tangents[0], ...tangents[1]);
    S.step("Draw both tangents", `The two perpendiculars meet at ${p}. The angle between the tangents is ${fmt(angle)}°.`, "all");
    for (const T of [Ap, Bp]) S.line(P, toward(P, T, dist(P, T) + 0.5 * r), { st: "tan", role: "result", d: 1.4 });
    S.right(Ap, O, P); S.right(Bp, O, P); S.point(p, P); S.angleMark(P, Ap, Bp, fmt(angle) + "°"); S.wait(2);
    S.why.push(`In quadrilateral ${o}${a}${p}${b} two angles are 90°, so the angle at ${p} and the angle at ${o} add to 180°.`);
    S.check(`∠${a}${p}${b}`, angleAt(P, Ap, Bp), angle, "°");
    S.check(`∠${o}${a}${p}`, angleAt(Ap, O, P), 90, "°"); S.check(`∠${o}${b}${p}`, angleAt(Bp, O, P), 90, "°");
    S.check(`${p}${a} = ${p}${b} (cm)`, dist(P, Ap), dist(P, Bp));
  }
});

for (const [mode, id, name, fields] of [
  ["sss", "tri-sss", "Three sides (SSS)", [triName, L("a", "Side {1}{2}", 6), L("b", "Side {2}{0}", 5), L("c", "Side {0}{1}", 5.5)]],
  ["sas", "tri-sas", "Two sides and included angle (SAS)", [triName, L("c", "Side {0}{1}", 5), A("angB", "∠{1}", 55), L("a", "Side {1}{2}", 6)]],
  ["asa", "tri-asa", "Two angles and included side (ASA)", [triName, L("a", "Side {1}{2}", 6), A("angB", "∠{1}", 60), A("angC", "∠{2}", 45)]]
]) def({
  id, group: "Triangles", name, fields,
  check: v => triError(mode, v),
  text: v => `Construct Δ${v.name} such that ${triText(mode, v, v.name)}.`,
  build(S, v) { const t = triangle(S, mode, v, v.name); S.wait(2); checkTriangle(S, mode, v, v.name, t); }
});

def({
  id: "tri-rhs", group: "Triangles", name: "Right angle, hypotenuse and one side",
  fields: [triName, L("h", "Hypotenuse {0}{2}", 6.5), L("a", "Side {1}{2}", 4)],
  check(v) { if (v.h <= v.a * 1.01) return "The hypotenuse must be longer than the side."; },
  text: v => `Construct Δ${v.name} such that ∠${v.name[1]} = 90°, hypotenuse ${v.name[0]}${v.name[2]} = ${fmt(v.h)} cm and ${v.name[1]}${v.name[2]} = ${fmt(v.a)} cm.`,
  build(S, v) {
    const [a, b, c] = v.name, B = V(0, 0), C = V(v.a, 0), leg = Math.sqrt(v.h ** 2 - v.a ** 2), s = 0.45 * Math.min(v.a, leg);
    S.step(`Draw seg ${b}${c}`, `Draw seg ${b}${c} = ${fmt(v.a)} cm and extend it a little beyond ${b}.`);
    S.point(b, B); S.measure(B, C); S.point(c, C); S.line(B, V(-1.5 * s, 0), { role: "aid", st: "build2", d: 0.5 });
    S.step(`Construct 90° at ${b}`, `Construct the perpendicular to line ${b}${c} at ${b}.`, "new");
    const K = perpAt(S, B, V(1, 0), s, 1);
    S.line(B, polar(B, leg * 1.18 + 0.4, ang(sub(K, B))), { d: 1.1 }); S.right(B, C, K);
    S.step(`Locate point ${a}`, `With centre ${c} and radius ${fmt(v.h)} cm, cut the perpendicular at ${a}.`, "all");
    const pair = lineCircle(B, K, C, v.h), Ap = pair[0].y > pair[1].y ? pair[0] : pair[1];
    S.cut(C, Ap, { lab: fmt(v.h) + " cm", d: 1 }); S.point(a, Ap);
    S.step("Join the hypotenuse", `Join ${a}${c}. Δ${a}${b}${c} is ready.`, "all");
    S.line(C, Ap); S.tag(C, Ap, fmt(v.h) + " cm", { keep: true }); S.wait(2);
    S.check(`∠${b}`, angleAt(B, Ap, C), 90, "°"); S.check(`${a}${c} (cm)`, dist(Ap, C), v.h); S.check(`${b}${c} (cm)`, dist(B, C), v.a);
  }
});

def({
  id: "tri-sum", group: "Triangles", name: "Base, base angle and sum of other two sides",
  fields: [triName, L("a", "Base {1}{2}", 6), A("angB", "∠{1}", 60), L("s", "{0}{1} + {0}{2}", 9, { max: 60 })],
  check(v) {
    if (v.s <= v.a * 1.05) return "The sum of the two sides must be clearly more than the base.";
    const t = (v.s ** 2 - v.a ** 2) / (2 * (v.s - v.a * Math.cos(v.angB * RAD)));
    const P = polar(V(0, 0), t, v.angB * RAD), C = V(v.a, 0);
    if (Math.min(angleAt(P, V(0, 0), C), angleAt(C, P, V(0, 0))) < 5) return "This triangle is almost flat, so it cannot be drawn clearly.";
  },
  text: v => `Construct Δ${v.name} in which ${v.name[1]}${v.name[2]} = ${fmt(v.a)} cm, ∠${v.name[1]} = ${fmt(v.angB)}° and ${v.name[0]}${v.name[1]} + ${v.name[0]}${v.name[2]} = ${fmt(v.s)} cm.`,
  build(S, v) {
    const [a, b, c] = v.name, B = V(0, 0), C = V(v.a, 0), d = namer([a, b, c])("D", "E"), D = polar(B, v.s, v.angB * RAD);
    S.step(`Draw the base ${b}${c}`, `Draw seg ${b}${c} = ${fmt(v.a)} cm.`);
    S.point(b, B); S.measure(B, C); S.point(c, C);
    S.step(`Draw ∠${b} = ${fmt(v.angB)}°`, `At ${b} draw a ray making ${fmt(v.angB)}° with ${b}${c}.`, "all");
    S.angleRay(B, C, v.angB, 1, v.s + 0.9);
    S.step(`Mark ${b}${d} = ${fmt(v.s)} cm`, `On the ray mark point ${d} so that ${b}${d} = ${fmt(v.s)} cm. Join ${d}${c}.`, "all");
    S.cut(B, D, { lab: fmt(v.s) + " cm", d: 1 }); S.point(d, D); S.line(D, C, { role: "aid", st: "build2" });
    const u = unit(sub(C, D)), Ap = lineLine(mid(D, C), add(mid(D, C), perp(u)), B, D);
    S.step(`Bisect seg ${d}${c}`, `Draw the perpendicular bisector of seg ${d}${c}. It cuts ${b}${d} at ${a}.`, "all");
    perpBisector(S, D, C, [Ap]); S.point(a, Ap);
    S.step(`Join ${a}${c}`, `Join ${a}${c}. Δ${a}${b}${c} is the required triangle.`, "all");
    S.line(Ap, C, { st: "ans", role: "result" }); S.line(B, Ap, { st: "ans", role: "result" }); S.line(B, C, { st: "ans", role: "result" }); S.wait(2);
    S.why.push(`${a} is on the perpendicular bisector of ${d}${c}, so ${a}${d} = ${a}${c}. Then ${a}${b} + ${a}${c} = ${a}${b} + ${a}${d} = ${b}${d}.`);
    S.check(`${b}${c} (cm)`, dist(B, C), v.a); S.check(`∠${b}`, angleAt(B, Ap, C), v.angB, "°"); S.check(`${a}${b} + ${a}${c} (cm)`, dist(Ap, B) + dist(Ap, C), v.s);
  }
});

def({
  id: "tri-diff", group: "Triangles", name: "Base, base angle and difference of other two sides",
  fields: [triName, L("a", "Base {1}{2}", 6.5), A("angB", "∠{1}", 50), L("k", "Difference of {0}{1} and {0}{2}", 2.5, { min: 0.3 }),
    { k: "which", label: "Which side is longer?", type: "select", def: "first", options: [["first", "{0}{1} is longer"], ["second", "{0}{2} is longer"]] }],
  check(v) {
    if (v.k >= v.a * 0.95) return "The difference of two sides must be clearly less than the base.";
    const cs = v.a * Math.cos(v.angB * RAD), den = 2 * (v.which === "first" ? cs - v.k : cs + v.k);
    if (den <= 0.05) return "No triangle exists with this angle and difference.";
    const len = (v.a ** 2 - v.k ** 2) / den;
    if (len > 60) return "No sensible triangle exists with these values.";
    const P = polar(V(0, 0), len, v.angB * RAD), C = V(v.a, 0);
    if (Math.min(angleAt(P, V(0, 0), C), angleAt(C, P, V(0, 0))) < 5) return "This triangle is almost flat, so it cannot be drawn clearly.";
  },
  text: v => { const [a, b, c] = v.name; return `Construct Δ${v.name} in which ${b}${c} = ${fmt(v.a)} cm, ∠${b} = ${fmt(v.angB)}° and ${v.which === "first" ? `${a}${b} − ${a}${c}` : `${a}${c} − ${a}${b}`} = ${fmt(v.k)} cm.`; },
  build(S, v) {
    const [a, b, c] = v.name, B = V(0, 0), C = V(v.a, 0), d = namer([a, b, c])("D", "E"), first = v.which === "first";
    const ray = polar(B, 1, v.angB * RAD), D = polar(B, first ? v.k : -v.k, v.angB * RAD);
    const Ap = lineLine(mid(D, C), add(mid(D, C), perp(unit(sub(C, D)))), B, ray);
    S.step(`Draw the base ${b}${c}`, `Draw seg ${b}${c} = ${fmt(v.a)} cm.`);
    S.point(b, B); S.measure(B, C); S.point(c, C);
    S.step(`Draw ∠${b} = ${fmt(v.angB)}°`, `At ${b} draw a ray making ${fmt(v.angB)}° with ${b}${c}.` + (first ? "" : ` Extend the ray backwards below ${b}.`), "all", first ? null : { kind: "important", text: `IMPORTANT · ${a}${c} is longer, so extend the ray backwards`, say: "Important. Extend the ray backwards" });
    S.angleRay(B, C, v.angB, 1, dist(B, Ap) * 1.15 + 0.6);
    if (!first) S.line(B, polar(B, -(v.k + 0.8), v.angB * RAD), { role: "aid", st: "build2" });
    S.step(`Mark ${b}${d} = ${fmt(v.k)} cm`, `Mark point ${d} on the ${first ? "ray" : "opposite ray"} so that ${b}${d} = ${fmt(v.k)} cm. Join ${d}${c}.`, "all");
    S.cut(B, D, { lab: fmt(v.k) + " cm", d: 1 }); S.point(d, D); S.line(D, C, { role: "aid", st: "build2" });
    S.step(`Bisect seg ${d}${c}`, `Draw the perpendicular bisector of seg ${d}${c}. It cuts the ray from ${b} at ${a}.`, "all");
    perpBisector(S, D, C, [Ap]); S.point(a, Ap);
    S.step(`Join ${a}${c}`, `Join ${a}${c}. Δ${a}${b}${c} is the required triangle.`, "all");
    S.line(Ap, C, { st: "ans", role: "result" }); S.line(B, Ap, { st: "ans", role: "result" }); S.line(B, C, { st: "ans", role: "result" }); S.wait(2);
    S.why.push(`${a} is on the perpendicular bisector of ${d}${c}, so ${a}${d} = ${a}${c}. The difference of the two sides is therefore ${b}${d}.`);
    S.check(`${b}${c} (cm)`, dist(B, C), v.a); S.check(`∠${b}`, angleAt(B, Ap, C), v.angB, "°");
    S.check(first ? `${a}${b} − ${a}${c} (cm)` : `${a}${c} − ${a}${b} (cm)`, first ? dist(Ap, B) - dist(Ap, C) : dist(Ap, C) - dist(Ap, B), v.k);
  }
});

def({
  id: "tri-perimeter", group: "Triangles", name: "Perimeter and two base angles",
  fields: [triName, L("p", "Perimeter", 12, { min: 2, max: 60 }), A("angB", "∠{1}", 70, { min: 20, max: 140 }), A("angC", "∠{2}", 60, { min: 20, max: 140 })],
  check(v) { if (v.angB + v.angC >= 170) return "The two angles must add to less than 170°."; },
  text: v => `Construct Δ${v.name} in which ∠${v.name[1]} = ${fmt(v.angB)}°, ∠${v.name[2]} = ${fmt(v.angC)}° and perimeter = ${fmt(v.p)} cm.`,
  build(S, v) {
    const [a, b, c] = v.name, n = namer([a, b, c]), x = n("P", "X"), y = n("Q", "Y"), X = V(0, 0), Y = V(v.p, 0);
    const Ap = lineLine(X, polar(X, 1, v.angB / 2 * RAD), Y, polar(Y, 1, Math.PI - v.angC / 2 * RAD));
    const B = lineLine(mid(X, Ap), add(mid(X, Ap), perp(unit(sub(Ap, X)))), X, Y);
    const C = lineLine(mid(Y, Ap), add(mid(Y, Ap), perp(unit(sub(Ap, Y)))), X, Y);
    S.step("Draw the perimeter", `Draw seg ${x}${y} = perimeter = ${fmt(v.p)} cm.`);
    S.point(x, X); S.measure(X, Y); S.point(y, Y);
    S.step("Draw the half angles", `At ${x} draw ${fmt(v.angB / 2)}° (half of ∠${b}). At ${y} draw ${fmt(v.angC / 2)}° (half of ∠${c}). The rays meet at ${a}.`, "all");
    S.angleRay(X, Y, v.angB / 2, 1, dist(X, Ap) * 1.12 + 0.3); S.angleRay(Y, X, v.angC / 2, -1, dist(Y, Ap) * 1.12 + 0.3); S.point(a, Ap);
    S.step(`Bisect ${a}${x}`, `The perpendicular bisector of seg ${a}${x} cuts ${x}${y} at ${b}.`, "all");
    perpBisector(S, X, Ap, [B]); S.point(b, B);
    S.step(`Bisect ${a}${y}`, `The perpendicular bisector of seg ${a}${y} cuts ${x}${y} at ${c}.`, "all");
    perpBisector(S, Y, Ap, [C]); S.point(c, C);
    S.step("Join the triangle", `Join ${a}${b} and ${a}${c}. Δ${a}${b}${c} is the required triangle.`, "all");
    S.line(Ap, B, { st: "ans", role: "result" }); S.line(Ap, C, { st: "ans", role: "result" }); S.line(B, C, { st: "ans", role: "result" }); S.wait(2);
    S.why.push(`${b} is on the bisector of ${a}${x}, so ${b}${x} = ${b}${a}. In the same way ${c}${y} = ${c}${a}. So the three sides together equal ${x}${y}.`);
    S.check("Perimeter (cm)", dist(Ap, B) + dist(B, C) + dist(C, Ap), v.p);
    S.check(`∠${b}`, angleAt(B, Ap, C), v.angB, "°"); S.check(`∠${c}`, angleAt(C, Ap, B), v.angC, "°");
  }
});

def({
  id: "circumcircle", group: "Circles of a triangle", name: "Circumcircle",
  fields: triFields(),
  check: v => triError(v.mode, v),
  text: v => `Construct Δ${v.name} in which ${triText(v.mode, v, v.name)}, and draw its circumcircle.`,
  build(S, v) {
    const [a, b, c] = v.name, o = namer([a, b, c])("O", "P"), t = triangle(S, v.mode, v, v.name);
    const O = lineLine(mid(t.B, t.C), add(mid(t.B, t.C), perp(unit(sub(t.C, t.B)))), mid(t.A, t.B), add(mid(t.A, t.B), perp(unit(sub(t.B, t.A)))));
    S.step(`Bisect side ${b}${c}`, `Draw the perpendicular bisector of seg ${b}${c}.`, "all"); perpBisector(S, t.B, t.C, [O]);
    S.step(`Bisect side ${a}${b}`, `Draw the perpendicular bisector of seg ${a}${b}. The two bisectors meet at ${o}.`, "all"); perpBisector(S, t.A, t.B, [O]); S.point(o, O);
    S.step("Draw the circumcircle", `With centre ${o} and radius ${o}${a}, draw the circle through ${a}, ${b} and ${c}.`, "all");
    const r = dist(O, t.A);
    S.circle(O, r, { from: ang(sub(t.A, O)), st: "ans", role: "result", lab: `${o}${a}` }); S.line(O, t.A, { st: "thin", role: "aux", pencil: false, d: 0.4 }); S.tag(O, t.A, `≈ ${fmt(r)} cm`, { st: "mint" }); S.wait(2.4);
    S.why.push("Every point of a perpendicular bisector is equally far from both ends of the side, so the meeting point is equally far from all three corners.");
    checkTriangle(S, v.mode, v, v.name, t);
    S.check(`${o}${a} = ${o}${b} (cm)`, dist(O, t.A), dist(O, t.B)); S.check(`${o}${a} = ${o}${c} (cm)`, dist(O, t.A), dist(O, t.C));
  }
});

def({
  id: "incircle", group: "Circles of a triangle", name: "Incircle",
  fields: triFields(),
  check: v => triError(v.mode, v),
  text: v => `Construct Δ${v.name} in which ${triText(v.mode, v, v.name)}, and draw its incircle.`,
  build(S, v) {
    const [a, b, c] = v.name, n = namer([a, b, c]), i = n("I", "O"), d = n("D", "E"), t = triangle(S, v.mode, v, v.name), { A: Ap, B, C } = t;
    const gap = 0.45 * Math.min(dist(B, C), dist(B, Ap), dist(C, Ap));
    S.step(`Bisect ∠${b}`, `Draw the bisector of ∠${a}${b}${c}.`, "all");
    const K1 = bisectAngle(S, B, C, Ap, gap), E1 = lineLine(B, K1, C, Ap);
    S.line(B, toward(B, E1, dist(B, E1) * 0.9), { role: "aid", st: "build2" });
    S.step(`Bisect ∠${c}`, `Draw the bisector of ∠${a}${c}${b}. The bisectors meet at ${i}.`, "all");
    const K2 = bisectAngle(S, C, Ap, B, gap), I = lineLine(B, K1, C, K2), E2 = lineLine(C, K2, B, Ap);
    S.line(C, toward(C, E2, dist(C, E2) * 0.9), { role: "aid", st: "build2" }); S.point(i, I);
    S.step(`Perpendicular from ${i}`, `From ${i} construct the perpendicular to ${b}${c}. Name its foot ${d}.`, "new");
    const h = lineDist(I, B, C), [E, F] = lineCircle(B, C, I, 1.4 * h);
    if (E.x < B.x) S.line(B, V(E.x - 0.2 * h, 0), { role: "aid", st: "build2", d: 0.4 });
    if (F.x > C.x) S.line(C, V(F.x + 0.2 * h, 0), { role: "aid", st: "build2", d: 0.4 });
    S.cut(I, E); S.cut(I, F);
    const K3 = circleCircle(E, 0.68 * dist(E, F), F, 0.68 * dist(E, F))[1];
    S.cut(E, K3); S.cut(F, K3);
    const D = lineLine(I, K3, B, C);
    S.line(I, D, { role: "aid", st: "build2" }); S.right(D, I, C); S.point(d, D);
    S.step("Draw the incircle", `With centre ${i} and radius ${i}${d}, draw the circle. It touches all three sides.`, "all");
    const r = dist(I, D);
    S.circle(I, r, { from: ang(sub(D, I)), st: "ans", role: "result", lab: `${i}${d}` }); S.disc(I, r); S.tag(I, D, `≈ ${fmt(r)} cm`, { st: "mint" }); S.wait(2.4);
    S.why.push("Every point of an angle bisector is equally far from the two arms of the angle, so the meeting point is equally far from all three sides.");
    checkTriangle(S, v.mode, v, v.name, t);
    S.check(`Distance of ${i} from ${a}${b} (cm)`, lineDist(I, Ap, B), r); S.check(`Distance of ${i} from ${a}${c} (cm)`, lineDist(I, Ap, C), r); S.check(`Distance of ${i} from ${b}${c} (cm)`, lineDist(I, B, C), r);
  }
});

const similarCheck = v => {
  if (v.m === v.n) return "The two ratio numbers must be different.";
  return triError(v.mode, v);
};

def({
  id: "similar-common", group: "Similar triangles", name: "Similar triangle sharing a corner",
  fields: [...triFields(), N("fresh", "Letters for the two new corners", "PQ"), R("m", "New side : given side — new part", 3), R("n", "New side : given side — given part", 5)],
  check(v) { if (overlap(v.fresh, v.name)) return "The new letters must differ from the triangle's letters."; return similarCheck(v); },
  text: v => { const [a, b, c] = v.name, [p, q] = v.fresh; return `Construct Δ${v.name} in which ${triText(v.mode, v, v.name)}. Then construct Δ${p}${b}${q} ~ Δ${a}${b}${c} such that ${p}${b} : ${a}${b} = ${v.m} : ${v.n}.`; },
  build(S, v) {
    const [a, b, c] = v.name, [p, q] = v.fresh, t = triangle(S, v.mode, v, v.name), { A: Ap, B, C } = t, k = Math.max(v.m, v.n), ratio = v.m / v.n;
    const u = clamp(dist(B, C) * 1.05 / k, 0.55, 2.5), along = -48 * RAD;
    S.step(`Mark ${k} equal parts`, `Draw a ray from ${b} below ${b}${c}. With the compass mark ${k} equal parts ${b}₁ to ${b}${SUBS[k]}.`, "all");
    const pts = equalParts(S, B, along, u, k, b), Bn = pts[v.n], Bm = pts[v.m];
    const C2 = add(B, mul(sub(C, B), ratio)), A2 = add(B, mul(sub(Ap, B), ratio));
    if (ratio > 1) {
      S.line(C, toward(B, C, dist(B, C2) + 0.6), { role: "aid", st: "build2", d: 0.5 });
      S.line(Ap, toward(B, Ap, dist(B, A2) + 0.6), { role: "aid", st: "build2", d: 0.5 });
    }
    S.step(`Join ${b}${SUBS[v.n]} to ${c}`, `Join ${b}${SUBS[v.n]} and ${c}.`, "all"); S.line(Bn, C, { role: "aid", st: "build2" });
    S.step(`Parallel through ${b}${SUBS[v.m]}`, `Through ${b}${SUBS[v.m]} draw a line parallel to ${b}${SUBS[v.n]}${c} by copying the angle. It cuts line ${b}${c} at ${q}.`, "all");
    const gap = 0.45 * Math.min(dist(Bn, B), dist(Bn, C), dist(Bm, B));
    const J = copyAngle(S, Bn, B, C, Bm, B, C, gap), Qp = lineLine(Bm, J, B, C);
    S.line(Bm, toward(Bm, Qp, dist(Bm, Qp) * 1.08), { role: "aid", st: "build2" }); S.point(q, Qp, { st: "mint" });
    S.step(`Parallel through ${q}`, `Through ${q} draw a line parallel to ${c}${a}. It cuts line ${b}${a} at ${p}.`, "all");
    const gap2 = 0.4 * Math.min(dist(C, B), dist(C, Ap), dist(Qp, B));
    const J2 = copyAngle(S, C, B, Ap, Qp, B, Ap, gap2), Pp = lineLine(Qp, J2, B, Ap);
    S.line(Qp, Pp, { st: "ans", role: "result" }); S.point(p, Pp, { st: "mint" });
    S.step("The similar triangle", `Δ${p}${b}${q} is the required triangle.`, "all");
    S.line(B, Qp, { st: "ans", role: "result" }); S.line(B, Pp, { st: "ans", role: "result" }); S.wait(2.4);
    S.why.push(`By the basic proportionality theorem the parallel lines divide the sides in the same ratio ${v.m} : ${v.n}.`);
    checkTriangle(S, v.mode, v, v.name, t);
    S.check(`${p}${b} ÷ ${a}${b}`, dist(Pp, B) / dist(Ap, B), ratio); S.check(`${b}${q} ÷ ${b}${c}`, dist(B, Qp) / dist(B, C), ratio); S.check(`${p}${q} ÷ ${a}${c}`, dist(Pp, Qp) / dist(Ap, C), ratio);
  }
});

def({
  id: "similar-separate", group: "Similar triangles", name: "Two separate similar triangles",
  fields: [N("name", "First triangle", "ABC"), N("other", "Second triangle", "PQR"), L("c", "Side {0}{1}", 4.5), L("a", "Side {1}{2}", 6), L("b", "Side {2}{0}", 5), R("m", "First side : second side — first part", 5), R("n", "First side : second side — second part", 3)],
  check(v) { if (overlap(v.name, v.other)) return "The two triangles need different letters."; return similarCheck(Object.assign({ mode: "sss" }, v)); },
  text: v => `Δ${v.name} ~ Δ${v.other}. In Δ${v.name}, ${v.name[0]}${v.name[1]} = ${fmt(v.c)} cm, ${v.name[1]}${v.name[2]} = ${fmt(v.a)} cm and ${v.name[2]}${v.name[0]} = ${fmt(v.b)} cm. ${v.name[0]}${v.name[1]} : ${v.other[0]}${v.other[1]} = ${v.m} : ${v.n}. Construct both triangles.`,
  build(S, v) {
    const [a, b, c] = v.name, [p, q, r] = v.other, k = v.n / v.m, w = { a: v.a * k, b: v.b * k, c: v.c * k };
    const t1 = triangle(S, "sss", v, v.name);
    S.step("Work out the new sides", `Sides are in the ratio ${v.m} : ${v.n}, so ${p}${q} = ${fmt(w.c)} cm, ${q}${r} = ${fmt(w.a)} cm and ${r}${p} = ${fmt(w.b)} cm.`, "all"); S.wait(3.2);
    const right = Math.max(t1.A.x, t1.B.x, t1.C.x), left2 = Math.min(0, thirdCorner("sss", w).A.x);
    const t2 = triangle(S, "sss", w, v.other, right - left2 + Math.max(2.2, 0.3 * (v.a + w.a))); S.wait(2);
    S.why.push("Corresponding sides of similar triangles are in the same ratio.");
    checkTriangle(S, "sss", v, v.name, t1); checkTriangle(S, "sss", w, v.other, t2);
    S.check(`${p}${q} ÷ ${a}${b}`, dist(t2.A, t2.B) / dist(t1.A, t1.B), k);
  }
});

def({
  id: "perp-bisector", group: "Basics", name: "Perpendicular bisector",
  fields: [L("a", "Length of the segment", 6), N("name", "Segment name", "AB")],
  text: v => `Draw seg ${v.name} = ${fmt(v.a)} cm and construct its perpendicular bisector.`,
  build(S, v) {
    const [a, b] = v.name, m = namer([a, b])("M", "O"), P = V(0, 0), Q = V(v.a, 0);
    S.step(`Draw seg ${a}${b}`, `Draw seg ${a}${b} = ${fmt(v.a)} cm.`); S.point(a, P); S.measure(P, Q); S.point(b, Q);
    S.step("Draw the arcs and join", `With centres ${a} and ${b} and a radius more than half of ${a}${b}, draw arcs on both sides. Join the two cuts.`, "all");
    const { M, u } = perpBisector(S, P, Q); S.point(m, M); S.right(M, Q, add(M, u)); S.wait(2);
    S.check(`${a}${m} = ${m}${b} (cm)`, dist(P, M), dist(M, Q)); S.check("Angle with the segment", angleAt(M, Q, add(M, u)), 90, "°");
  }
});

def({
  id: "angle-bisector", group: "Basics", name: "Angle bisector",
  fields: [A("angle", "Angle", 70, { min: 10, max: 170 }), N("name", "Angle name", "ABC")],
  text: v => `Draw ∠${v.name} = ${fmt(v.angle)}° and bisect it.`,
  build(S, v) {
    const [a, b, c] = v.name, B = V(0, 0), C = V(6, 0);
    S.step(`Draw ∠${a}${b}${c}`, `Draw ∠${a}${b}${c} = ${fmt(v.angle)}° with the protractor.`);
    S.point(b, B); S.line(B, C); S.point(c, C);
    const Ap = S.angleRay(B, C, v.angle, 1, 6); S.point(a, Ap);
    S.step("Bisect it", `Draw an arc with centre ${b}. From the two cuts draw equal arcs, then join ${b} to where they meet.`, "all");
    const K = bisectAngle(S, B, C, Ap, 3.4), E = polar(B, 6.6, ang(K));
    S.line(B, E, { st: "ans", role: "result", d: 1.2 }); S.wait(2);
    S.check("First half", angleAt(B, C, K), v.angle / 2, "°"); S.check("Second half", angleAt(B, K, Ap), v.angle / 2, "°");
  }
});

def({
  id: "divide", group: "Basics", name: "Divide a segment in a ratio",
  fields: [L("a", "Length of the segment", 7.6), R("m", "First part", 3), R("n", "Second part", 2), N("name", "Segment name", "AB")],
  text: v => `Draw seg ${v.name} = ${fmt(v.a)} cm and divide it in the ratio ${v.m} : ${v.n}.`,
  build(S, v) {
    const [a, b] = v.name, p = namer([a, b])("P", "Q"), X = V(0, 0), Y = V(v.a, 0), k = v.m + v.n, u = clamp(v.a * 1.05 / k, 0.45, 2.5);
    S.step(`Draw seg ${a}${b}`, `Draw seg ${a}${b} = ${fmt(v.a)} cm.`); S.point(a, X); S.measure(X, Y); S.point(b, Y);
    S.step(`Mark ${k} equal parts`, `Draw a ray from ${a}. With the compass mark ${k} equal parts on it.`, "all");
    const pts = equalParts(S, X, -46 * RAD, u, k, a), last = pts[k], at = pts[v.m];
    S.step("Join the last point", `Join ${subName(a, k)} to ${b}.`, "all"); S.line(last, Y, { role: "aid", st: "build2" });
    S.step("Draw the parallel", `Through ${subName(a, v.m)} draw a line parallel to ${subName(a, k)}${b}. It cuts ${a}${b} at ${p}.`, "all");
    const gap = 0.45 * Math.min(dist(last, X), dist(last, Y), dist(at, X));
    const J = copyAngle(S, last, X, Y, at, X, Y, gap), P = lineLine(at, J, X, Y);
    S.line(at, toward(at, P, dist(at, P) * 1.1), { st: "ans", role: "result" }); S.point(p, P, { st: "mint" }); S.wait(2.4);
    S.why.push(`By the basic proportionality theorem, ${a}${p} : ${p}${b} equals the ratio of the parts on the ray, ${v.m} : ${v.n}.`);
    S.check(`${a}${p} ÷ ${p}${b}`, dist(X, P) / dist(P, Y), v.m / v.n); S.check(`${a}${b} (cm)`, dist(X, Y), v.a);
  }
});
function subName(letter, i) { return letter + String(i).split("").map(d => SUBS[+d]).join(""); }

/* ---------- validation and construction ---------- */
function validate(type, v) {
  for (const f of type.fields) {
    if (f.show && !f.show(v)) continue;
    const x = v[f.k], label = fill(f.label, v);
    if (f.type === "name") {
      if (typeof x !== "string" || !new RegExp(`^[A-Z]{${f.size}}$`).test(x) || new Set(x).size !== x.length)
        return `${label}: use ${f.size} different capital letter${f.size > 1 ? "s" : ""}.`;
    } else if (f.type !== "select") {
      if (!Number.isFinite(x)) return `${label}: enter a number.`;
      if (x < f.min || x > f.max) return `${label}: enter a value from ${f.min} to ${f.max}.`;
      if (f.type === "whole" && !Number.isInteger(x)) return `${label}: enter a whole number.`;
    }
  }
  return type.check ? type.check(v) || null : null;
}
/* puts the figure's letters into a label such as "Side {1}{2}" */
function fill(label, v) { const s = (v && v.name) || "ABC"; return label.replace(/\{(\d)\}/g, (_, i) => s[+i] || "ABC"[+i]); }
function run(id, values) {
  const type = TYPES.find(t => t.id === id);
  if (!type) return { error: "Unknown question type." };
  const error = validate(type, values);
  if (error) return { error };
  const scene = new Scene();
  try {
    type.build(scene, values);
    const ctx = scene.ctx || {};
    scene.done = scene.steps.length;
    scene.step("Answer complete", (ctx.done || "Your construction is finished.") + " Do not erase the construction arcs.", "all",
      { kind: "done", text: "✓ ANSWER COMPLETE", say: "Your answer is complete" });
    (ctx.pings || []).forEach((p, i) => scene.ping(p, "mint", i * 0.6));
    scene.wait(3.4);
    if (type.bonus) type.bonus(scene, values);
  }
  catch (e) { return { error: "These values cannot be constructed. " + e.message }; }
  if (scene.checks.some(c => !c.ok)) return { error: "The accuracy check failed for these values, so no figure is shown.", scene };
  return { scene, text: type.text(values) };
}
function defaults(type) { const v = {}; for (const f of type.fields) v[f.k] = f.def; return v; }

const api = { TYPES, run, validate, defaults, fill };
if (typeof module === "object" && module.exports) module.exports = api; else g.Constructions = api;
})(this);
