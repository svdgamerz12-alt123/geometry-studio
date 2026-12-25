/* The proof questions of the Circle chapter's exercises: given, to prove, then each statement with its
   reason. Every statement is also measured on the figure that is drawn. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const K = node ? require("./core.js") : g.Solve, T = (node ? require("../i18n.js") : g.I18N).T;
const { def, Nm, S, F } = K;
const { dist, mid, polar, angleAt, add, sub, mul, unit, foot } = K.v;
const chapter = "circle";
const O0 = [0, 0];

const at = (deg, r = 2, c = O0) => polar(c, r, deg);
/* where the lines ab and cd cross */
function cross(a, b, c, d) {
  const r = sub(b, a), s = sub(d, c), k = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / (r[0] * s[1] - r[1] * s[0]);
  return add(a, mul(r, k));
}
/* the other point where the line from p (on the circle) through q meets the circle */
function again(p, q, c) {
  const d = unit(sub(q, p)), w = sub(p, c), t = -2 * (w[0] * d[0] + w[1] * d[1]);
  return add(p, mul(d, t));
}

/* letters are the point names, in the order the question is usually written */
function proof(id, name, letters, o) {
  def({
    id, chapter, name, fields: [...letters].map((c, i) => Nm("n" + i, T`Point name`, c, { num: i + 1 })),
    build(L, v) {
      const n = [...letters].map((c, i) => v["n" + i]);
      const d = o(L, ...n);
      L.question = d.question;
      L.chips = d.chips;
      L.answerHead = T`Proved`;
      L.beat({ kind: "given", title: T`Given`, head: T`Given`, m: d.given, w: T`Read what the question gives.`, hot: d.hot || [] });
      L.beat({ kind: "given", title: T`To prove`, head: T`To prove`, m: d.claim, w: T`This is what we have to show.`, hot: d.hot || [] });
      for (const s of d.steps) L.beat({ head: s.build ? T`Construction` : T`Proof`, ...(s.build ? { kind: "helper" } : {}), title: s.t, m: s.m, ...(s.r ? { r: s.r } : {}), w: s.w, on: s.on || [], off: s.off || [], hot: s.hot || s.on || [], key: !!s.key });
      L.answers.push(...d.claim);
      L.beat({ kind: "answer", tag: T`Proved`, head: T`Hence proved`, title: T`Hence proved`, m: [...d.claim], key: true, w: T`Hence the statement is proved.`, hot: d.hot || [] });
      d.check(L);
    }
  });
}
const eq = (L, what, x, y) => L.check(what, x, y);
const q = (...list) => list;

/* tangents from a point: the line to the centre bisects both angles */
proof("cp-bisect", T`Proof: tangents from a point, OR bisects the angles`, "RMNO", (L, R, M, N, O) => {
  const r = [4, 0], m = at(60), n = at(-60);
  L.circle("c", O0, 2, { c: "circle" });
  L.seg("RM", r, m, { c: "blue" }); L.seg("RN", r, n, { c: "blue" }); L.seg("OM", O0, m, { c: "mint" }); L.seg("ON", O0, n, { c: "mint" }); L.seg("OR", O0, r, { c: "gold" });
  L.right("rM", m, O0, r); L.right("rN", n, O0, r);
  L.pt(O, O0); L.pt(R, r); L.pt(M, m); L.pt(N, n);
  return {
    question: q(T`${R + M} and ${R + N} are tangent segments to the circle with centre ${O}.`, T`Prove that seg ${O + R} bisects ∠${M + R + N} and ∠${M + O + N}.`),
    chips: [T`Tangent theorem`, T`Hypotenuse side test`], given: [T`${M} and ${N} are the points of contact`, T`centre ${O}`], claim: [`∠${M + R + O} ≅ ∠${N + R + O}`, `∠${M + O + R} ≅ ∠${N + O + R}`], hot: ["OR"],
    steps: [
      { t: T`Right angles at the contacts`, m: `∠${O + M + R} = ∠${O + N + R} = 90°`, r: T`tangent theorem`, w: T`A radius is perpendicular to the tangent at its end.`, hot: ["rM", "rN"] },
      { t: T`Two congruent triangles`, m: [`${O + R} = ${O + R} (${T`hypotenuse`})`, `${O + M} = ${O + N} (${T`radii`})`, `∴ Δ${O + M + R} ≅ Δ${O + N + R}`], r: T`hypotenuse side test`, w: T`Both triangles have a right angle.`, hot: ["OM", "ON", "OR"] },
      { t: T`Corresponding angles`, m: [`∠${M + R + O} ≅ ∠${N + R + O}`, `∠${M + O + R} ≅ ∠${N + O + R}`], r: T`c.a.c.t.`, w: T`So the segment ${O + R} cuts both angles into equal halves.`, key: true, hot: ["OR"] }
    ],
    check: L => { eq(L, "at R", angleAt(r, m, O0), angleAt(r, n, O0)); eq(L, "at O", angleAt(O0, m, r), angleAt(O0, n, r)); eq(L, "tangent", angleAt(m, O0, r), 90); }
  };
});

/* tangents as long as the radius make a square */
proof("cp-square", T`Proof: tangents equal to the radius make a square`, "ABCO", (L, A, B, C, O) => {
  const a = [2, 2], b = [0, 2], c = [2, 0];
  L.circle("c", O0, 2, { c: "circle" });
  L.seg("AB", a, b, { c: "blue" }); L.seg("AC", a, c, { c: "blue" }); L.seg("OB", O0, b, { c: "mint" }); L.seg("OC", O0, c, { c: "mint" });
  L.right("rB", b, O0, a); L.right("rC", c, O0, a);
  L.pt(O, O0); L.pt(A, a); L.pt(B, b); L.pt(C, c);
  return {
    question: q(T`${A + B} and ${A + C} are tangent segments of the circle with centre ${O}, and ${A + B} is equal to the radius.`, T`Prove that □${A + B + O + C} is a square.`),
    chips: [T`Tangent theorem`], given: [`${A + B} = r`, T`${B} and ${C} are the points of contact`], claim: [`□${A + B + O + C} ${T`is a square`}`], hot: ["AB", "AC"],
    steps: [
      { t: T`All four sides are equal`, m: [`${A + B} = ${A + C}`, `${O + B} = ${O + C} = r`, `∴ ${A + B} = ${B + O} = ${O + C} = ${C + A}`], r: T`tangent segment theorem`, w: T`${A + B} is given equal to the radius.`, hot: ["AB", "AC", "OB", "OC"] },
      { t: T`One right angle`, m: `∠${O + B + A} = 90°`, r: T`tangent theorem`, w: T`A radius is perpendicular to the tangent.`, hot: ["rB"] },
      { t: T`So it is a square`, m: `□${A + B + O + C} ${T`is a square`}`, w: T`A rhombus with one right angle is a square.`, key: true, hot: ["AB", "AC", "OB", "OC"] }
    ],
    check: L => { for (const [x, y] of [[a, b], [a, c], [O0, b], [O0, c]]) eq(L, "side", dist(x, y), 2); eq(L, "right", angleAt(b, O0, a), 90); }
  };
});

/* two touching circles and a line through the point of contact: the radii are parallel */
function parallelRadii(id, name, inside) {
  proof(id, name, inside ? "XYZAB" : "PQRAB", (L, P, Q, R, A, B) => {
    const p = inside ? [1, 0] : [-2, 0], qq = inside ? O0 : [1.4, 0], r1 = inside ? 2 : 2, r2 = inside ? 3 : 1.4, t = inside ? [3, 0] : O0;
    const a = at(inside ? 115 : 130, r1, p), b = again(t, a, qq);
    L.circle("c1", p, r1, { c: "circle" }); L.circle("c2", qq, r2, { c: "violet" });
    L.seg("AB", inside ? t : a, b, { c: "blue" }); L.seg("PA", p, a, { c: "gold" }); L.seg("QB", qq, b, { c: "gold" });
    L.seg("PQ", inside ? qq : p, inside ? t : qq, { c: "helper", hidden: true });
    L.pt(P, p); L.pt(Q, qq); L.pt(R, t); L.pt(A, a); L.pt(B, b);
    const claim = [`seg ${P + A} ∥ seg ${Q + B}`];
    return {
      question: q(inside ? T`Circles with centres ${P} and ${Q} touch internally at ${R}. ${B + R} is a chord of the bigger circle and meets the smaller circle at ${A}.` : T`Circles with centres ${P} and ${Q} touch each other externally at ${R}. A line through ${R} meets the circles again at ${A} and ${B}.`, T`Prove that seg ${P + A} ∥ seg ${Q + B}.`),
      chips: [T`Theorem of touching circles`, T`Isosceles triangle theorem`], given: [T`centres ${P}, ${Q}`, T`point of contact ${R}`], claim, hot: ["PA", "QB"],
      steps: [
        { t: T`Join the centres`, build: true, m: inside ? `${Q}-${P}-${R}` : `${P}-${R}-${Q}`, r: T`theorem of touching circles`, w: T`The point of contact is on the line of the centres.`, on: ["PQ"] },
        { t: T`The first triangle`, m: [`${P + A} = ${P + R} (${T`radii`})`, `∠${P + A + R} = ∠${P + R + A}`], r: T`isosceles triangle theorem`, w: T`Angles opposite equal sides are equal.`, hot: ["PA"] },
        { t: T`The second triangle`, m: [`${Q + B} = ${Q + R} (${T`radii`})`, `∠${Q + B + R} = ∠${Q + R + B}`], r: T`isosceles triangle theorem`, w: T`The same happens in the other circle.`, hot: ["QB"] },
        { t: T`Compare the angles`, m: [`∠${P + R + A} = ∠${Q + R + B}`, `∴ ∠${P + A + R} = ∠${Q + B + R}`], r: inside ? T`same angle` : T`vertically opposite angles`, w: inside ? T`${R}, ${P}, ${Q} are on one line, and so are ${R}, ${A}, ${B}.` : T`The two lines cross at ${R}.`, key: true, hot: ["AB"] },
        { t: T`The radii are parallel`, m: claim, r: inside ? T`corresponding angles test` : T`alternate angles test`, w: T`The line ${A + B} makes equal angles with both radii.`, key: true, hot: ["PA", "QB"] }
      ],
      check: L => { const u = sub(a, p), w = sub(b, qq); eq(L, "parallel", u[0] * w[1] - u[1] * w[0], 0); eq(L, "on circle", dist(qq, b), r2); eq(L, "on circle 1", dist(p, a), r1); }
    };
  });
}
parallelRadii("cp-parallel-ext", T`Proof: touching circles (outside), the radii are parallel`, false);
parallelRadii("cp-parallel-int", T`Proof: touching circles (inside), the radii are parallel`, true);

/* the same figure when the question goes on to the similar triangles and an angle */
def({
  id: "cp-touch-similar", chapter, name: T`Proof: touching circles, parallel radii and similar triangles`,
  fields: [Nm("p", T`Centre of the first circle`, "P"), Nm("q", T`Centre of the second circle`, "Q"), Nm("r", T`Point of contact`, "R"), Nm("a", T`Point on the first circle`, "A"), Nm("b", T`Point on the second circle`, "B"),
    F("angle", T`Angle at {a} in degrees (0 if not given)`, 35, { zero: true, max: 89 }), S("wants", T`Find`, "apex", [["apex", T`the angle at the centre`], ["base", T`an angle on the line`], ["none", T`nothing more`]])],
  build(L, v) {
    const { p: P, q: Q, r: R, a: A, b: B } = v, deg = v.angle || 0;
    const p = [-2, 0], qq = [1.4, 0], t = O0, turn = deg ? Math.min(70, Math.max(20, deg)) : 40;
    /* the base angle of each isosceles triangle is the slope of the line at R */
    const a = at(180 - 2 * turn, 2, p), b = again(t, a, qq);
    L.circle("c1", p, 2, { c: "circle" }); L.circle("c2", qq, 1.4, { c: "violet" });
    L.poly("t1", [a, p, t], { c: "mint", hidden: true }); L.poly("t2", [t, qq, b], { c: "gold", hidden: true });
    L.seg("AB", a, b, { c: "blue" }); L.seg("PA", p, a, { c: "gold" }); L.seg("QB", qq, b, { c: "gold" });
    L.seg("PQ", p, qq, { c: "helper", hidden: true });
    L.pt(P, p); L.pt(Q, qq); L.pt(R, t); L.pt(A, a); L.pt(B, b);
    const parallel = `seg ${P + A} ∥ seg ${Q + B}`, similar = `Δ${A + P + R} ~ Δ${R + Q + B}`;
    const known = deg && v.wants !== "none", found = known ? (v.wants === "apex" ? +(180 - 2 * deg).toFixed(4) : deg) : 0;
    const asked = v.wants === "apex" ? `∠${R + Q + B}` : `∠${Q + B + R}`;
    L.question = [T`Circles with centres ${P} and ${Q} touch each other externally at ${R}. A line through ${R} meets the circles again at ${A} and ${B}.`, T`Prove that seg ${P + A} ∥ seg ${Q + B} and ${similar}.`];
    if (known) L.question.push(T`If ∠${P + A + R} = ${deg}°, find ${asked}.`);
    L.chips = [T`Theorem of touching circles`, T`Isosceles triangle theorem`, T`AA test of similarity`];
    L.answerHead = T`Proved`;
    L.beat({ kind: "given", title: T`Given`, head: T`Given`, m: [T`centres ${P}, ${Q}`, T`point of contact ${R}`], w: T`Read what the question gives.`, hot: ["PA", "QB"] });
    L.beat({ kind: "given", title: T`To prove`, head: T`To prove`, m: [parallel, similar], w: T`This is what we have to show.`, hot: ["PA", "QB"] });
    L.beat({ head: T`Construction`, kind: "helper", title: T`Join the centres`, m: `${P}-${R}-${Q}`, r: T`theorem of touching circles`, w: T`The point of contact is on the line of the centres.`, on: ["PQ"] });
    L.beat({ head: T`Proof`, title: T`The first triangle`, m: [`${P + A} = ${P + R} (${T`radii`})`, `∠${P + A + R} = ∠${P + R + A}`], r: T`isosceles triangle theorem`, w: T`Angles opposite equal sides are equal.`, on: ["t1"], hot: ["PA"] });
    L.beat({ head: T`Proof`, title: T`The second triangle`, m: [`${Q + B} = ${Q + R} (${T`radii`})`, `∠${Q + B + R} = ∠${Q + R + B}`], r: T`isosceles triangle theorem`, w: T`The same happens in the other circle.`, on: ["t2"], hot: ["QB"] });
    L.beat({ head: T`Proof`, title: T`Compare the angles`, m: [`∠${P + R + A} = ∠${Q + R + B}`, `∴ ∠${P + A + R} = ∠${Q + B + R}`], r: T`vertically opposite angles`, w: T`The two lines cross at ${R}.`, key: true, hot: ["AB"] });
    L.beat({ head: T`Proof`, title: T`The radii are parallel`, m: parallel, r: T`alternate angles test`, w: T`The line ${A + B} makes equal angles with both radii.`, key: true, hot: ["PA", "QB"] });
    L.beat({ head: T`Proof`, title: T`Similar triangles`, m: [`∠${P + A + R} = ∠${Q + R + B}`, `∠${P + R + A} = ∠${Q + B + R}`, `∴ ${similar}`], r: T`AA test of similarity`, w: T`All four angles on the line are equal.`, key: true, hot: ["t1", "t2"] });
    if (known) {
      L.beat({ title: T`Use the given angle`, m: v.wants === "apex"
        ? [`∠${Q + R + B} = ∠${Q + B + R} = ∠${P + A + R} = ${deg}°`, `${asked} = 180° − ${deg}° − ${deg}° = ${found}°`]
        : [`${asked} = ∠${P + A + R} = ${found}°`], w: v.wants === "apex" ? T`The angles of a triangle add up to 180°.` : T`The two angles are equal, as proved.`, key: true, hot: ["t2"] });
    }
    const results = [parallel, similar, ...(known ? [`${asked} = ${found}°`] : [])];
    L.answers.push(...results);
    L.beat({ kind: "answer", tag: T`Proved`, head: T`Hence proved`, title: T`Hence proved`, m: results, key: true, w: T`Hence the statement is proved.`, off: ["t1", "t2"], hot: ["PA", "QB"] });
    const u = sub(a, p), w = sub(b, qq);
    L.check("parallel", u[0] * w[1] - u[1] * w[0], 0); L.check("on circle", dist(qq, b), 1.4); L.check("equal angles", angleAt(a, p, t), angleAt(b, qq, t)); L.check("centre angle", angleAt(qq, t, b), 180 - 2 * angleAt(a, p, t));
    if (known) L.check("given angle", angleAt(a, p, t), turn);
  }
});

/* equal chords AB, CD with C on arc AB: arcs AC and BD are equal */
proof("cp-chord-arcs", T`Proof: equal chords, arc AC = arc BD`, "ABCD", (L, A, B, C, D) => {
  const a = at(160), c = at(110), b = at(60), d = at(10);
  L.circle("c", O0, 2, { c: "circle" });
  L.seg("AB", a, b, { c: "blue" }); L.seg("CD", c, d, { c: "gold" });
  L.tick("k1", a, b, 1); L.tick("k2", c, d, 1);
  L.pt(A, a); L.pt(B, b); L.pt(C, c); L.pt(D, d);
  return {
    question: q(T`In a circle, chord ${A + B} ≅ chord ${C + D}.`, T`Prove that arc ${A + C} ≅ arc ${B + D}.`),
    chips: [T`Congruent chords have congruent arcs`], given: [`chord ${A + B} ≅ chord ${C + D}`], claim: [`arc ${A + C} ≅ arc ${B + D}`], hot: ["AB", "CD"],
    steps: [
      { t: T`Arcs of equal chords`, m: `m(arc ${A + C + B}) = m(arc ${C + B + D})`, r: T`arcs of congruent chords`, w: T`Congruent chords cut off congruent arcs.`, hot: ["AB", "CD"] },
      { t: T`Split each arc`, m: `m(arc ${A + C}) + m(arc ${C + B}) = m(arc ${C + B}) + m(arc ${B + D})`, r: T`arc addition property`, w: T`Each arc is made of two smaller arcs.` },
      { t: T`Take away the common arc`, m: [`m(arc ${A + C}) = m(arc ${B + D})`, `∴ arc ${A + C} ≅ arc ${B + D}`], w: T`Arc ${C + B} is on both sides.`, key: true }
    ],
    check: L => { eq(L, "chords", dist(a, b), dist(c, d)); eq(L, "arcs", dist(a, c), dist(b, d)); }
  };
});

/* an equilateral triangle in a circle */
proof("cp-equilateral-arcs", T`Proof: equilateral triangle, the three arcs are equal`, "QRSC", (L, Q, R, Sn, C) => {
  const a = at(90), b = at(-30), c = at(210);
  L.circle("c", O0, 2, { c: "circle" });
  L.seg("QR", a, b, { c: "blue" }); L.seg("RS", b, c, { c: "blue" }); L.seg("SQ", c, a, { c: "blue" });
  L.pt(Q, a); L.pt(R, b); L.pt(Sn, c);
  return {
    question: q(T`Δ${Q + R + Sn} is equilateral and its vertices are on a circle.`, T`Prove that arc ${Q + R}, arc ${R + Sn} and arc ${Q + Sn} are congruent, and find m(arc ${Q + R + Sn}).`),
    chips: [T`Congruent chords have congruent arcs`], given: [`${Q + R} = ${R + Sn} = ${Q + Sn}`], claim: [`arc ${Q + R} ≅ arc ${R + Sn} ≅ arc ${Q + Sn}`, `m(arc ${Q + R + Sn}) = 240°`], hot: ["QR", "RS", "SQ"],
    steps: [
      { t: T`Equal chords`, m: `chord ${Q + R} ≅ chord ${R + Sn} ≅ chord ${Q + Sn}`, w: T`The sides of an equilateral triangle are equal.`, hot: ["QR", "RS", "SQ"] },
      { t: T`Equal arcs`, m: `arc ${Q + R} ≅ arc ${R + Sn} ≅ arc ${Q + Sn}`, r: T`arcs of congruent chords`, w: T`Congruent chords cut off congruent arcs.`, key: true },
      { t: T`Measure of the arc`, m: [`3 × m(arc ${Q + R}) = 360°`, `m(arc ${Q + R}) = 120°`, `m(arc ${Q + R + Sn}) = 120° + 120° = 240°`], w: T`The three arcs make the whole circle.`, key: true }
    ],
    check: L => { eq(L, "sides", dist(a, b), dist(b, c)); eq(L, "sides 2", dist(c, a), dist(b, c)); eq(L, "angle", angleAt(O0, a, b), 120); }
  };
});

/* a point outside the circle sees a diameter at an acute angle */
proof("cp-acute", T`Proof: from outside, a diameter is seen at an acute angle`, "RSTX", (L, R, Sn, Tn, X) => {
  const r = [-2, 0], s = [2, 0], t = [1, 3.2], x = again(s, t, O0);
  L.circle("c", O0, 2, { c: "circle" });
  L.seg("RS", r, s, { c: "blue" }); L.seg("RT", r, t, { c: "gold" }); L.seg("ST", s, t, { c: "gold" }); L.seg("RX", r, x, { c: "coral", hidden: true });
  L.right("rX", x, r, s, { hidden: true });
  L.pt(R, r); L.pt(Sn, s); L.pt(Tn, t); L.pt(X, x, { hidden: true });
  return {
    question: q(T`${R + Sn} is a diameter of a circle and ${Tn} is a point outside the circle.`, T`Prove that ∠${R + Tn + Sn} is an acute angle.`),
    chips: [T`Angle in a semicircle`, T`Exterior angle theorem`], given: [T`${R + Sn} is a diameter`, T`${Tn} is outside the circle`], claim: [`∠${R + Tn + Sn} < 90°`], hot: ["RT", "ST"],
    steps: [
      { t: T`Join a point of the circle`, build: true, m: `${Sn}-${X}-${Tn}, seg ${R + X}`, w: T`${X} is where seg ${Sn + Tn} meets the circle.`, on: ["p" + X, "RX"] },
      { t: T`Angle in the semicircle`, m: `∠${R + X + Sn} = 90°`, r: T`angle in a semicircle`, w: T`${R + Sn} is a diameter.`, on: ["rX"] },
      { t: T`Exterior angle`, m: [`∠${R + X + Sn} > ∠${R + Tn + Sn}`, `∴ ∠${R + Tn + Sn} < 90°`], r: T`exterior angle theorem`, w: T`${R + X + Sn} is an exterior angle of Δ${R + X + Tn}, so it is larger than the angle at ${Tn}.`, key: true }
    ],
    check: L => { eq(L, "semicircle", angleAt(x, r, s), 90); L.check("acute", angleAt(t, r, s) < 90 ? 1 : 0, 1); }
  };
});

/* every rectangle is cyclic */
proof("cp-rectangle", T`Proof: a rectangle is a cyclic quadrilateral`, "ABCD", (L, A, B, C, D) => {
  const a = at(145), b = at(215), c = at(-35), d = at(35);
  L.poly("r", [a, b, c, d], { c: "blue" }); L.seg("AB", a, b, { c: "blue" }); L.seg("BC", b, c, { c: "blue" }); L.seg("CD", c, d, { c: "blue" }); L.seg("DA", d, a, { c: "blue" });
  L.circle("c", O0, 2, { c: "circle", hidden: true });
  L.right("rA", a, b, d); L.right("rC", c, b, d);
  L.pt(A, a); L.pt(B, b); L.pt(C, c); L.pt(D, d);
  return {
    question: q(T`□${A + B + C + D} is a rectangle.`, T`Prove that □${A + B + C + D} is a cyclic quadrilateral.`),
    chips: [T`Converse of the cyclic quadrilateral theorem`], given: [T`□${A + B + C + D} is a rectangle`], claim: [`□${A + B + C + D} ${T`is cyclic`}`], hot: ["AB", "BC", "CD", "DA"],
    steps: [
      { t: T`Two opposite angles`, m: [`∠${A} = 90°, ∠${C} = 90°`, `∠${A} + ∠${C} = 180°`], w: T`Every angle of a rectangle is a right angle.`, hot: ["rA", "rC"] },
      { t: T`So it is cyclic`, m: `□${A + B + C + D} ${T`is cyclic`}`, r: T`converse of cyclic quadrilateral theorem`, w: T`If opposite angles are supplementary, a circle passes through all four corners.`, key: true, on: ["c"] }
    ],
    check: L => { eq(L, "A", angleAt(a, b, d), 90); eq(L, "C", angleAt(c, b, d), 90); }
  };
});

/* two altitudes: two cyclic sets of four points */
proof("cp-altitudes", T`Proof: two altitudes give cyclic points`, "WXYZTP", (L, W, X, Y, Z, Tn, P) => {
  const w = [0.6, 3.6], x = [-2.4, 0], y = [2.6, 0], z = foot(y, w, x), t = foot(x, w, y), p = cross(y, z, x, t);
  L.seg("WX", w, x, { c: "blue" }); L.seg("XY", x, y, { c: "blue" }); L.seg("YW", y, w, { c: "blue" }); L.seg("YZ", y, z, { c: "gold" }); L.seg("XT", x, t, { c: "mint" });
  L.right("rZ", z, y, w); L.right("rT", t, x, w);
  const c1 = mid(w, p), c2 = mid(x, y);
  L.circle("k1", c1, dist(c1, w), { c: "violet", hidden: true }); L.circle("k2", c2, dist(c2, x), { c: "coral", hidden: true });
  L.pt(W, w); L.pt(X, x); L.pt(Y, y); L.pt(Z, z); L.pt(Tn, t); L.pt(P, p);
  return {
    question: q(T`In Δ${W + X + Y}, seg ${Y + Z} and seg ${X + Tn} are altitudes that meet at ${P}.`, T`Prove that □${W + Z + P + Tn} is cyclic, and that the points ${X}, ${Z}, ${Tn}, ${Y} are concyclic.`),
    chips: [T`Converse of the cyclic quadrilateral theorem`], given: [`${Y + Z} ⊥ ${W + X}`, `${X + Tn} ⊥ ${W + Y}`], claim: [`□${W + Z + P + Tn} ${T`is cyclic`}`, T`${X}, ${Z}, ${Tn}, ${Y} are concyclic`], hot: ["YZ", "XT"],
    steps: [
      { t: T`Two right angles`, m: [`∠${W + Z + P} = 90°`, `∠${W + Tn + P} = 90°`, `∠${W + Z + P} + ∠${W + Tn + P} = 180°`], w: T`An altitude meets the side at a right angle.`, hot: ["rZ", "rT"] },
      { t: T`The first four points`, m: `□${W + Z + P + Tn} ${T`is cyclic`}`, r: T`converse of cyclic quadrilateral theorem`, w: T`Its opposite angles are supplementary.`, key: true, on: ["k1"] },
      { t: T`Equal angles on one side`, m: `∠${X + Z + Y} = ∠${X + Tn + Y} = 90°`, w: T`Both angles stand on the segment ${X + Y}, on the same side of it.`, off: ["k1"], hot: ["XY"] },
      { t: T`The other four points`, m: T`${X}, ${Z}, ${Tn}, ${Y} are concyclic`, r: T`converse of the theorem of angles in the same arc`, w: T`Points that see a segment at equal angles lie on one circle with its ends.`, key: true, on: ["k2"] }
    ],
    check: L => { eq(L, "Z", angleAt(z, y, w), 90); eq(L, "T", angleAt(t, x, w), 90); eq(L, "circle 1", dist(c1, z), dist(c1, w)); eq(L, "circle 1b", dist(c1, t), dist(c1, w)); eq(L, "circle 2", dist(c2, z), dist(c2, x)); eq(L, "circle 2b", dist(c2, t), dist(c2, x)); }
  };
});

/* diameter EF, tangent DF, DE cuts the circle at G */
proof("cp-diameter-tangent", T`Proof: DE × GE = 4r²`, "DEFG", (L, D, E, F, G) => {
  const e = [0, 2], f = [0, -2], d = [3, -2], gg = again(e, d, O0);
  L.circle("c", O0, 2, { c: "circle" });
  L.seg("EF", e, f, { c: "blue" }); L.seg("DF", d, f, { c: "gold" }); L.seg("DE", d, e, { c: "blue" }); L.seg("FG", f, gg, { c: "coral", hidden: true });
  L.right("rF", f, e, d); L.right("rG", gg, f, e, { hidden: true });
  L.pt(D, d); L.pt(E, e); L.pt(F, f); L.pt(G, gg);
  return {
    question: q(T`Seg ${E + F} is a diameter and seg ${D + F} is a tangent segment at ${F}. Seg ${D + E} meets the circle again at ${G}. The radius is r.`, T`Prove that ${D + E} × ${G + E} = 4r².`),
    chips: [T`Angle in a semicircle`, T`AA test of similarity`], given: [T`${E + F} is a diameter`, T`${D + F} is a tangent at ${F}`], claim: [`${D + E} × ${G + E} = 4r²`], hot: ["DE"],
    steps: [
      { t: T`Join ${F} and ${G}`, build: true, m: `seg ${F + G}`, w: T`This makes a right angle on the diameter.`, on: ["FG"] },
      { t: T`Two right angles`, m: [`∠${F + G + E} = 90°`, `∠${D + F + E} = 90°`], r: T`angle in a semicircle; tangent theorem`, w: T`${E + F} is a diameter and ${D + F} touches at its end.`, on: ["rG"], hot: ["rG", "rF"] },
      { t: T`Similar triangles`, m: [`∠${F + E + G} ≅ ∠${D + E + F} (${T`common`})`, `∴ Δ${E + G + F} ~ Δ${E + F + D}`], r: T`AA test`, w: T`Two pairs of angles are equal.`, hot: ["EF", "DE", "FG"] },
      { t: T`Corresponding sides`, m: [`${G + E}/${E + F} = ${E + F}/${D + E}`, `${D + E} × ${G + E} = ${E + F}²`, `${D + E} × ${G + E} = (2r)² = 4r²`], w: T`The diameter is twice the radius.`, key: true }
    ],
    check: L => { eq(L, "product", dist(d, e) * dist(gg, e), 16); eq(L, "on circle", dist(O0, gg), 2); eq(L, "right", angleAt(gg, f, e), 90); }
  };
});

/* diameter PQ, RS perpendicular to it */
proof("cp-mean", T`Proof: SR² = PS × SQ`, "PQRS", (L, P, Q, R, Sn) => {
  const p = [-2.4, 0], qq = [2.4, 0], r = at(115, 2.4), s = [r[0], 0];
  L.circle("c", O0, 2.4, { c: "circle" });
  L.seg("PQ", p, qq, { c: "blue" }); L.seg("RS", r, s, { c: "gold" }); L.seg("PR", p, r, { c: "coral", hidden: true }); L.seg("QR", qq, r, { c: "coral", hidden: true });
  L.right("rS", s, r, qq); L.right("rR", r, p, qq, { hidden: true });
  L.pt(P, p); L.pt(Q, qq); L.pt(R, r); L.pt(Sn, s);
  return {
    question: q(T`Seg ${P + Q} is a diameter, ${R} is on the circle and seg ${R + Sn} ⊥ seg ${P + Q}.`, T`Prove that ${Sn + R}² = ${P + Sn} × ${Sn + Q}.`),
    chips: [T`Angle in a semicircle`, T`Theorem of geometric mean`], given: [T`${P + Q} is a diameter`, `${R + Sn} ⊥ ${P + Q}`], claim: [`${Sn + R}² = ${P + Sn} × ${Sn + Q}`], hot: ["RS"],
    steps: [
      { t: T`Join ${R} to the ends`, build: true, m: `seg ${P + R}, seg ${Q + R}`, w: T`This makes a triangle on the diameter.`, on: ["PR", "QR"] },
      { t: T`A right angle`, m: `∠${P + R + Q} = 90°`, r: T`angle in a semicircle`, w: T`${P + Q} is a diameter.`, on: ["rR"] },
      { t: T`Geometric mean`, m: `${Sn + R}² = ${P + Sn} × ${Sn + Q}`, r: T`theorem of geometric mean`, w: T`${R + Sn} is the perpendicular from the right angle to the hypotenuse.`, key: true, hot: ["RS", "PQ"] }
    ],
    check: L => { eq(L, "mean", d2(r, s), dist(p, s) * dist(s, qq)); eq(L, "right", angleAt(r, p, qq), 90); }
  };
});
const d2 = (a, b) => dist(a, b) ** 2;

/* feet of the perpendiculars from the ends of a diameter on a tangent */
proof("cp-feet", T`Proof: feet from the ends of a diameter, CP = CQ`, "ABCTPQ", (L, A, B, C, Tn, P, Q) => {
  const t = [0, 2], a = at(155), b = at(-25), p = [a[0], 2], qq = [b[0], 2];
  L.circle("c", O0, 2, { c: "circle" });
  L.seg("AB", a, b, { c: "blue" }); L.seg("l", [-2.4, 2], [2.4, 2], { c: "violet" }); L.seg("AP", a, p, { c: "gold" }); L.seg("BQ", b, qq, { c: "gold" });
  L.seg("CT", O0, t, { c: "coral", hidden: true }); L.seg("CP", O0, p, { c: "mint" }); L.seg("CQ", O0, qq, { c: "mint" });
  L.right("rP", p, a, t); L.right("rQ", qq, b, t); L.right("rT", t, O0, qq, { hidden: true });
  L.pt(A, a); L.pt(B, b); L.pt(C, O0); L.pt(Tn, t); L.pt(P, p); L.pt(Q, qq);
  return {
    question: q(T`Seg ${A + B} is a diameter of a circle with centre ${C}. Line ${P + Q} touches the circle at ${Tn}. Seg ${A + P} ⊥ line ${P + Q} and seg ${B + Q} ⊥ line ${P + Q}.`, T`Prove that seg ${C + P} ≅ seg ${C + Q}.`),
    chips: [T`Tangent theorem`, T`Property of intercepts of parallel lines`], given: [`${A + C} = ${C + B}`, `${A + P} ⊥ ${P + Q}, ${B + Q} ⊥ ${P + Q}`], claim: [`seg ${C + P} ≅ seg ${C + Q}`], hot: ["CP", "CQ"],
    steps: [
      { t: T`Join the point of contact`, build: true, m: `seg ${C + Tn}`, r: T`tangent theorem`, w: T`${C + Tn} is perpendicular to the tangent.`, on: ["CT", "rT"] },
      { t: T`Three parallel lines`, m: `${A + P} ∥ ${C + Tn} ∥ ${B + Q}`, w: T`All three are perpendicular to line ${P + Q}.`, hot: ["AP", "CT", "BQ"] },
      { t: T`Equal intercepts`, m: [`${A + C} = ${C + B}`, `∴ ${P + Tn} = ${Tn + Q}`], r: T`property of intercepts`, w: T`Parallel lines that cut equal parts on one line cut equal parts on every line.` },
      { t: T`Perpendicular bisector`, m: [`${C + Tn} ⊥ ${P + Q}, ${P + Tn} = ${Tn + Q}`, `∴ ${C + P} = ${C + Q}`], r: T`perpendicular bisector theorem`, w: T`${C} is on the perpendicular bisector of seg ${P + Q}.`, key: true, hot: ["CP", "CQ"] }
    ],
    check: L => { eq(L, "equal", dist(O0, p), dist(O0, qq)); eq(L, "tangent", angleAt(t, O0, qq), 90); }
  };
});

/* no three points of a circle are on one line */
proof("cp-noncollinear", T`Proof: three points of a circle are not collinear`, "ABCO", (L, A, B, C, O) => {
  const a = at(150), b = at(260), c = at(20);
  L.circle("c", O0, 2, { c: "circle" });
  L.seg("OA", O0, a, { c: "mint" }); L.seg("OB", O0, b, { c: "mint" }); L.seg("OC", O0, c, { c: "mint" });
  L.seg("AB", a, b, { c: "blue" }); L.seg("BC", b, c, { c: "blue" });
  L.pt(A, a); L.pt(B, b); L.pt(C, c); L.pt(O, O0);
  return {
    question: q(T`${A}, ${B} and ${C} are three different points on a circle with centre ${O}.`, T`Prove that ${A}, ${B} and ${C} are not collinear.`),
    chips: [T`Indirect proof`], given: [`${O + A} = ${O + B} = ${O + C}`], claim: [T`${A}, ${B}, ${C} are not collinear`], hot: ["AB", "BC"],
    steps: [
      { t: T`Suppose they are on one line`, m: T`suppose ${A}, ${B}, ${C} are on line l`, w: T`We use an indirect proof. ${B} is taken between ${A} and ${C}.` },
      { t: T`Two perpendicular bisectors`, m: [`${O + A} = ${O + B} ⇒ ${O} ${T`is on the perpendicular bisector of`} ${A + B}`, `${O + B} = ${O + C} ⇒ ${O} ${T`is on the perpendicular bisector of`} ${B + C}`], r: T`perpendicular bisector theorem`, w: T`A point equally far from two points is on their perpendicular bisector.`, hot: ["OA", "OB", "OC"] },
      { t: T`A contradiction`, m: T`two different perpendiculars to line l cannot meet`, w: T`Both bisectors would be perpendicular to the same line, so they are parallel and cannot both pass through ${O}.`, key: true },
      { t: T`So they are not on one line`, m: T`${A}, ${B}, ${C} are not collinear`, w: T`The supposition was wrong.`, key: true, hot: ["AB", "BC"] }
    ],
    check: L => { const u = sub(b, a), v = sub(c, a); L.check("not on a line", Math.abs(u[0] * v[1] - u[1] * v[0]) > 0.5 ? 1 : 0, 1); }
  };
});

/* parallel chords cut off equal arcs, so EG = FH */
proof("cp-parallel-chords", T`Proof: parallel chords, chord EG = chord FH`, "EFGH", (L, E, F, G, H) => {
  const e = at(145), f = at(35), gg = at(215), h = at(-35);
  L.circle("c", O0, 2, { c: "circle" });
  L.seg("EF", e, f, { c: "blue" }); L.seg("GH", gg, h, { c: "blue" }); L.seg("EG", e, gg, { c: "gold" }); L.seg("FH", f, h, { c: "gold" }); L.seg("FG", f, gg, { c: "coral", hidden: true });
  L.pt(E, e); L.pt(F, f); L.pt(G, gg); L.pt(H, h);
  return {
    question: q(T`In a circle, chord ${E + F} ∥ chord ${G + H}.`, T`Prove that chord ${E + G} ≅ chord ${F + H}.`),
    chips: [T`Inscribed angle theorem`], given: [`${E + F} ∥ ${G + H}`], claim: [`chord ${E + G} ≅ chord ${F + H}`], hot: ["EG", "FH"],
    steps: [
      { t: T`Draw a chord across`, build: true, m: `seg ${F + G}`, w: T`It cuts both parallel chords.`, on: ["FG"] },
      { t: T`Alternate angles`, m: `∠${E + F + G} = ∠${F + G + H}`, r: T`alternate angles`, w: T`${E + F} ∥ ${G + H} and ${F + G} is the transversal.`, hot: ["EF", "GH", "FG"] },
      { t: T`Equal arcs`, m: [`½ m(arc ${E + G}) = ½ m(arc ${F + H})`, `∴ arc ${E + G} ≅ arc ${F + H}`], r: T`inscribed angle theorem`, w: T`Each angle is half of the arc it cuts off.`, key: true },
      { t: T`Equal chords`, m: `chord ${E + G} ≅ chord ${F + H}`, r: T`chords of congruent arcs`, w: T`Congruent arcs have congruent chords.`, key: true, hot: ["EG", "FH"] }
    ],
    check: L => { eq(L, "chords", dist(e, gg), dist(f, h)); eq(L, "parallel", e[1] - f[1], gg[1] - h[1]); }
  };
});

/* internal touch, the big centre D on the small circle: the small circle halves every chord from E */
proof("cp-half-chord", T`Proof: circles touching inside, EA = AB`, "CDEAB", (L, C, D, E, A, B) => {
  const d = O0, e = [3, 0], c = [1.5, 0], b = at(125, 3), a = again(e, b, c);
  L.circle("c1", c, 1.5, { c: "circle" }); L.circle("c2", d, 3, { c: "violet" });
  L.seg("ED", e, d, { c: "blue", hidden: true }); L.seg("EB", e, b, { c: "blue" }); L.seg("DA", d, a, { c: "gold", hidden: true });
  L.right("rA", a, d, e, { hidden: true });
  L.pt(C, c); L.pt(D, d); L.pt(E, e); L.pt(A, a); L.pt(B, b);
  return {
    question: q(T`Circles with centres ${C} and ${D} touch internally at ${E}, and ${D} is on the inner circle. Chord ${E + B} of the outer circle meets the inner circle at ${A}.`, T`Prove that seg ${E + A} ≅ seg ${A + B}.`),
    chips: [T`Angle in a semicircle`], given: [T`${D} is on the circle with centre ${C}`, T`point of contact ${E}`], claim: [`seg ${E + A} ≅ seg ${A + B}`], hot: ["EB"],
    steps: [
      { t: T`A diameter of the inner circle`, build: true, m: [`${E}-${C}-${D}`, `seg ${D + A}`], r: T`theorem of touching circles`, w: T`${E}, ${C}, ${D} are on one line, so ${E + D} is a diameter of the inner circle.`, on: ["ED", "DA"] },
      { t: T`A right angle`, m: `∠${E + A + D} = 90°`, r: T`angle in a semicircle`, w: T`${A} is on the inner circle.`, on: ["rA"] },
      { t: T`The perpendicular from the centre`, m: [`seg ${D + A} ⊥ chord ${E + B}`, `∴ ${E + A} = ${A + B}`], r: T`perpendicular from the centre bisects the chord`, w: T`${D} is the centre of the outer circle.`, key: true, hot: ["DA", "EB"] }
    ],
    check: L => { eq(L, "halves", dist(e, a), dist(a, b)); eq(L, "right", angleAt(a, d, e), 90); }
  };
});

/* the bisector of the angle in a semicircle */
proof("cp-bisector-diameter", T`Proof: bisector of the angle in a semicircle, AD = BD`, "ABCD", (L, A, B, C, D) => {
  const a = [-2, 0], b = [2, 0], c = at(65), d = at(-90);
  L.circle("c", O0, 2, { c: "circle" });
  L.seg("AB", a, b, { c: "blue" }); L.seg("AC", a, c, { c: "blue" }); L.seg("BC", b, c, { c: "blue" }); L.seg("CD", c, d, { c: "gold" });
  L.seg("AD", a, d, { c: "mint" }); L.seg("BD", b, d, { c: "mint" });
  L.right("rC", c, a, b);
  L.pt(A, a); L.pt(B, b); L.pt(C, c); L.pt(D, d);
  return {
    question: q(T`Seg ${A + B} is a diameter and ${C} is on the circle. The bisector of ∠${A + C + B} meets the circle at ${D}.`, T`Prove that seg ${A + D} ≅ seg ${B + D}.`),
    chips: [T`Inscribed angle theorem`], given: [T`${A + B} is a diameter`, `∠${A + C + D} ≅ ∠${B + C + D}`], claim: [`seg ${A + D} ≅ seg ${B + D}`], hot: ["AD", "BD"],
    steps: [
      { t: T`Equal angles cut equal arcs`, m: [`∠${A + C + D} = ∠${B + C + D}`, `∴ arc ${A + D} ≅ arc ${B + D}`], r: T`inscribed angle theorem`, w: T`Each inscribed angle is half of its arc.`, hot: ["CD"] },
      { t: T`Equal chords`, m: `seg ${A + D} ≅ seg ${B + D}`, r: T`chords of congruent arcs`, w: T`Congruent arcs have congruent chords.`, key: true, hot: ["AD", "BD"] }
    ],
    check: L => { eq(L, "chords", dist(a, d), dist(b, d)); eq(L, "bisector", angleAt(c, a, d), angleAt(c, b, d)); }
  };
});

/* two crossing circles with a common tangent */
proof("cp-common-supp", T`Proof: ∠PRQ + ∠PSQ = 180°`, "PQRS", (L, P, Q, R, S_) => {
  /* both circles sit on the line y = 0, touching it at P and Q */
  const r1 = 2, r2 = 1.5, p = [0, 0], qq = [3, 0], o1 = [0, r1], o2 = [3, r2];
  const dx = o2[0] - o1[0], dy = o2[1] - o1[1], D = Math.hypot(dx, dy), aa = (r1 * r1 - r2 * r2 + D * D) / (2 * D), h = Math.sqrt(r1 * r1 - aa * aa);
  const m = [o1[0] + aa * dx / D, o1[1] + aa * dy / D], x = [m[0] + h * dy / D, m[1] - h * dx / D], y = [m[0] - h * dy / D, m[1] + h * dx / D];
  const rr = x[1] < y[1] ? x : y, s = x[1] < y[1] ? y : x;
  L.circle("c1", o1, r1, { c: "circle" }); L.circle("c2", o2, r2, { c: "violet" });
  L.seg("l", [-1.2, 0], [4.2, 0], { c: "blue" });
  L.seg("PR", p, rr, { c: "gold" }); L.seg("QR", qq, rr, { c: "gold" }); L.seg("PS", p, s, { c: "mint" }); L.seg("QS", qq, s, { c: "mint" }); L.seg("RS", rr, s, { c: "helper", hidden: true });
  L.pt(P, p); L.pt(Q, qq); L.pt(R, rr); L.pt(S_, s);
  return {
    question: q(T`Two circles cross each other at ${S_} and ${R}. Line ${P + Q} is a common tangent touching them at ${P} and ${Q}.`, T`Prove that ∠${P + R + Q} + ∠${P + S_ + Q} = 180°.`),
    chips: [T`Tangent secant angle theorem`], given: [T`${P + Q} touches both circles`, T`the circles meet at ${R} and ${S_}`], claim: [`∠${P + R + Q} + ∠${P + S_ + Q} = 180°`], hot: ["PR", "QR", "PS", "QS"],
    steps: [
      { t: T`Join the common chord`, build: true, m: `seg ${R + S_}`, w: T`It splits the angle at ${S_} into two parts.`, on: ["RS"] },
      { t: T`Angles with the tangent`, m: [`∠${R + P + Q} = ∠${P + S_ + R}`, `∠${R + Q + P} = ∠${Q + S_ + R}`], r: T`tangent secant angle theorem`, w: T`An angle between a tangent and a chord equals the angle in the other part of the circle.`, key: true, hot: ["l", "PR", "QR"] },
      { t: T`Add them`, m: `∠${R + P + Q} + ∠${R + Q + P} = ∠${P + S_ + Q}`, w: T`The two angles at ${S_} make ∠${P + S_ + Q}.`, hot: ["PS", "QS", "RS"] },
      { t: T`Angles of Δ${P + R + Q}`, m: [`∠${P + R + Q} + ∠${R + P + Q} + ∠${R + Q + P} = 180°`, `∴ ∠${P + R + Q} + ∠${P + S_ + Q} = 180°`], w: T`The angles of a triangle add up to 180°.`, key: true }
    ],
    check: L => eq(L, "sum", angleAt(rr, p, qq) + angleAt(s, p, qq), 180)
  };
});

/* two crossing circles, a line through each common point */
proof("cp-crossing-parallel", T`Proof: two crossing circles, seg SQ ∥ seg RP`, "MNRSPQ", (L, M, N, R, S_, P, Q) => {
  const h = 1.5, o1 = [-1.3, 0], o2 = [1.1, 0], m = [0, h], n = [0, -h], r1 = dist(o1, m), r2 = dist(o2, m);
  const rr = at(130, r1, o1), s = again(m, rr, o2), p = at(232, r1, o1), qq = again(n, p, o2);
  L.circle("c1", o1, r1, { c: "circle" }); L.circle("c2", o2, r2, { c: "violet" });
  L.seg("RS", rr, s, { c: "blue" }); L.seg("PQ", p, qq, { c: "blue" }); L.seg("RP", rr, p, { c: "gold" }); L.seg("SQ", s, qq, { c: "gold" }); L.seg("MN", m, n, { c: "helper", hidden: true });
  L.pt(M, m); L.pt(N, n); L.pt(R, rr); L.pt(S_, s); L.pt(P, p); L.pt(Q, qq);
  return {
    question: q(T`Two circles cross at ${M} and ${N}. A line through ${M} meets them at ${R} and ${S_}, and a line through ${N} meets them at ${P} and ${Q}.`, T`Prove that seg ${S_ + Q} ∥ seg ${R + P}.`),
    chips: [T`Cyclic quadrilateral`], given: [`${R}-${M}-${S_}`, `${P}-${N}-${Q}`], claim: [`seg ${S_ + Q} ∥ seg ${R + P}`], hot: ["SQ", "RP"],
    steps: [
      { t: T`Join the common chord`, build: true, m: `seg ${M + N}`, w: T`This makes a cyclic quadrilateral in each circle.`, on: ["MN"] },
      { t: T`The first circle`, m: `∠${M + N + Q} = ∠${P + R + M}`, r: T`exterior angle of a cyclic quadrilateral`, w: T`□${R + M + N + P} is cyclic.`, hot: ["RP", "MN"] },
      { t: T`The second circle`, m: `∠${M + N + Q} + ∠${M + S_ + Q} = 180°`, r: T`opposite angles of a cyclic quadrilateral`, w: T`□${M + S_ + Q + N} is cyclic.`, hot: ["SQ", "MN"] },
      { t: T`Interior angles`, m: [`∠${P + R + S_} + ∠${R + S_ + Q} = 180°`, `∴ seg ${S_ + Q} ∥ seg ${R + P}`], r: T`interior angles test`, w: T`The interior angles on one side of line ${R + S_} add up to 180°.`, key: true, hot: ["SQ", "RP", "RS"] }
    ],
    check: L => { const u = sub(qq, s), v = sub(p, rr); eq(L, "parallel", (u[0] * v[1] - u[1] * v[0]) / (dist(qq, s) * dist(p, rr)), 0); eq(L, "on 2", dist(o2, s), r2); eq(L, "on 2b", dist(o2, qq), r2); L.check("R M S in order", dist(rr, m) + dist(m, s), dist(rr, s)); L.check("P N Q in order", dist(p, n) + dist(n, qq), dist(p, qq)); }
  };
});

/* tangents at the ends of a secant through a common point meet in a point concyclic with A, B, D */
proof("cp-tangent-cyclic", T`Proof: tangents at B and D, □ABCD is cyclic`, "AEBDC", (L, A, E, B, D, C) => {
  const h = 1.5, o1 = [-1.3, 0], o2 = [1.1, 0], a = [0, h], e = [0, -h], r1 = dist(o1, a), r2 = dist(o2, a);
  const b = at(200, r1, o1), d = again(e, b, o2);
  const tb = add(b, [-(b[1] - o1[1]), b[0] - o1[0]]), td = add(d, [-(d[1] - o2[1]), d[0] - o2[0]]), c = cross(b, tb, d, td);
  L.circle("c1", o1, r1, { c: "circle" }); L.circle("c2", o2, r2, { c: "violet" });
  L.seg("BD", b, d, { c: "blue" }); L.seg("CB", c, b, { c: "gold" }); L.seg("CD", c, d, { c: "gold" });
  L.seg("AB", a, b, { c: "mint" }); L.seg("AD", a, d, { c: "mint" }); L.seg("AE", a, e, { c: "helper", hidden: true });
  L.pt(A, a); L.pt(E, e); L.pt(B, b); L.pt(D, d); L.pt(C, c);
  return {
    question: q(T`Two circles cross at ${A} and ${E}. A line through ${E} meets the circles at ${B} and ${D}. The tangents at ${B} and ${D} meet at ${C}.`, T`Prove that □${A + B + C + D} is cyclic.`),
    chips: [T`Tangent secant angle theorem`, T`Converse of the cyclic quadrilateral theorem`], given: [`${B}-${E}-${D}`, T`${C + B} and ${C + D} are tangents`], claim: [`□${A + B + C + D} ${T`is cyclic`}`], hot: ["CB", "CD"],
    steps: [
      { t: T`Join the common chord`, build: true, m: `seg ${A + E}`, w: T`It splits the angle at ${A} into two parts.`, on: ["AE"] },
      { t: T`Angles with the tangents`, m: [`∠${C + B + D} = ∠${B + A + E}`, `∠${C + D + B} = ∠${D + A + E}`], r: T`tangent secant angle theorem`, w: T`An angle between a tangent and a chord equals the angle in the other part of the circle.`, key: true, hot: ["CB", "CD", "BD"] },
      { t: T`Add them`, m: `∠${C + B + D} + ∠${C + D + B} = ∠${B + A + D}`, w: T`The two angles at ${A} make ∠${B + A + D}.`, hot: ["AB", "AD"] },
      { t: T`Angles of Δ${B + C + D}`, m: [`∠${B + C + D} + ∠${C + B + D} + ∠${C + D + B} = 180°`, `∴ ∠${B + C + D} + ∠${B + A + D} = 180°`], w: T`The angles of a triangle add up to 180°.`, key: true },
      { t: T`So it is cyclic`, m: `□${A + B + C + D} ${T`is cyclic`}`, r: T`converse of cyclic quadrilateral theorem`, w: T`Its opposite angles are supplementary.`, key: true, hot: ["AB", "AD", "CB", "CD"] }
    ],
    check: L => { eq(L, "sum", angleAt(c, b, d) + angleAt(a, b, d), 180); eq(L, "tangent 1", angleAt(b, o1, c), 90); eq(L, "tangent 2", angleAt(d, o2, c), 90); L.check("B E D in order", dist(b, e) + dist(e, d), dist(b, d)); }
  };
});

/* the orthocentre is the incentre of the triangle of the feet */
proof("cp-incentre", T`Proof: the orthocentre is the incentre of ΔDEF`, "ABCDEFO", (L, A, B, C, D, E, F, O) => {
  const a = [0.6, 3.6], b = [-2.4, 0], c = [2.6, 0], d = foot(a, b, c), e = foot(b, c, a), f = foot(c, a, b), o = cross(a, d, b, e);
  L.seg("AB", a, b, { c: "blue" }); L.seg("BC", b, c, { c: "blue" }); L.seg("CA", c, a, { c: "blue" });
  L.seg("AD", a, d, { c: "helper" }); L.seg("BE", b, e, { c: "helper" }); L.seg("CF", c, f, { c: "helper" });
  L.seg("DE", d, e, { c: "gold" }); L.seg("EF", e, f, { c: "gold" }); L.seg("FD", f, d, { c: "gold" });
  L.right("rD", d, a, c); L.right("rE", e, b, a); L.right("rF", f, c, b);
  const c1 = mid(o, b);
  L.circle("k1", c1, dist(c1, b), { c: "violet", hidden: true });
  L.pt(A, a); L.pt(B, b); L.pt(C, c); L.pt(D, d); L.pt(E, e); L.pt(F, f); L.pt(O, o);
  return {
    question: q(T`Seg ${A + D}, seg ${B + E} and seg ${C + F} are altitudes of Δ${A + B + C}, and ${O} is where they meet.`, T`Prove that ${O} is the incentre of Δ${D + E + F}.`),
    chips: [T`Cyclic quadrilateral`, T`Angles in the same arc`], given: [`${A + D} ⊥ ${B + C}, ${B + E} ⊥ ${C + A}, ${C + F} ⊥ ${A + B}`], claim: [T`${O} is the incentre of Δ${D + E + F}`], hot: ["DE", "EF", "FD"],
    steps: [
      { t: T`A cyclic quadrilateral`, m: [`∠${O + F + B} + ∠${O + D + B} = 180°`, `□${O + F + B + D} ${T`is cyclic`}`], r: T`converse of cyclic quadrilateral theorem`, w: T`Both angles are right angles.`, on: ["k1"] },
      { t: T`Angles in the same arc`, m: `∠${O + D + F} = ∠${O + B + F}`, r: T`angles in the same arc`, w: T`Both stand on arc ${O + F}.`, hot: ["AD", "BE", "FD"] },
      { t: T`The same on the other side`, m: `∠${O + D + E} = ∠${O + C + E}`, w: T`□${O + D + C + E} is cyclic in the same way.`, off: ["k1"], hot: ["AD", "CF", "DE"] },
      { t: T`The two angles are equal`, m: [`∠${O + B + F} = 90° − ∠${A} = ∠${O + C + E}`, `∴ ∠${O + D + F} = ∠${O + D + E}`], w: T`So ${D + O} bisects ∠${F + D + E}.`, key: true, hot: ["AD", "FD", "DE"] },
      { t: T`Two bisectors meet at the incentre`, m: [`${E + O} ${T`bisects`} ∠${D + E + F}`, T`${O} is the incentre of Δ${D + E + F}`], w: T`In the same way ${E + O} bisects the angle at ${E}.`, key: true, hot: ["DE", "EF", "FD"] }
    ],
    check: L => { eq(L, "at D", angleAt(d, f, o), angleAt(d, e, o)); eq(L, "at E", angleAt(e, d, o), angleAt(e, f, o)); eq(L, "cyclic", dist(c1, f), dist(c1, b)); eq(L, "cyclic 2", dist(c1, d), dist(c1, b)); }
  };
});

/* equal angles at A make the two chords equal */
proof("cp-equal-chords-diameter", T`Proof: MS ⊥ AD, MT ⊥ AC, AD = AC`, "ABMCDST", (L, A, B, M, C, D, S_, Tn) => {
  const a = [-2.4, 0], b = [2.4, 0], c = at(70, 2.4), d = at(-70, 2.4), s = foot(O0, a, d), t = foot(O0, a, c);
  L.circle("c", O0, 2.4, { c: "circle" });
  L.seg("AB", a, b, { c: "blue" }); L.seg("AC", a, c, { c: "gold" }); L.seg("AD", a, d, { c: "gold" }); L.seg("MS", O0, s, { c: "mint" }); L.seg("MT", O0, t, { c: "mint" });
  L.right("rS", s, O0, a); L.right("rT", t, O0, a);
  L.pt(A, a); L.pt(B, b); L.pt(M, O0); L.pt(C, c); L.pt(D, d); L.pt(S_, s); L.pt(Tn, t);
  return {
    question: q(T`Seg ${A + B} is a diameter of a circle with centre ${M}. Seg ${M + S_} ⊥ chord ${A + D}, seg ${M + Tn} ⊥ chord ${A + C} and ∠${D + A + B} ≅ ∠${C + A + B}.`, T`Prove that ${A + D} = ${A + C}.`),
    chips: [T`AAS test`, T`Perpendicular from the centre`], given: [`∠${D + A + B} ≅ ∠${C + A + B}`, `${M + S_} ⊥ ${A + D}, ${M + Tn} ⊥ ${A + C}`], claim: [`${A + D} = ${A + C}`], hot: ["AD", "AC"],
    steps: [
      { t: T`Two congruent triangles`, m: [`∠${M + S_ + A} = ∠${M + Tn + A} = 90°`, `∠${S_ + A + M} ≅ ∠${Tn + A + M}`, `${A + M} = ${A + M}`, `∴ Δ${A + S_ + M} ≅ Δ${A + Tn + M}`], r: T`AAS test`, w: T`Two angles and one side are equal.`, hot: ["MS", "MT", "AB"] },
      { t: T`Equal halves`, m: `${A + S_} = ${A + Tn}`, r: T`c.s.c.t.`, w: T`Corresponding sides of congruent triangles.` },
      { t: T`Each foot halves its chord`, m: [`${A + D} = 2 ${A + S_}`, `${A + C} = 2 ${A + Tn}`, `∴ ${A + D} = ${A + C}`], r: T`perpendicular from the centre bisects the chord`, w: T`The perpendicular from the centre cuts a chord into two equal parts.`, key: true, hot: ["AD", "AC"] }
    ],
    check: L => { eq(L, "chords", dist(a, d), dist(a, c)); eq(L, "half", dist(a, s), dist(a, d) / 2); eq(L, "right", angleAt(t, O0, a), 90); }
  };
});
})(this);
