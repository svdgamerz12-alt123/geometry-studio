/* The theorems of the Circle chapter, proved the way the textbook proves them: given, to prove,
   construction, then each statement with its reason. Each statement is measured on the figure too. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const K = node ? require("./core.js") : g.Solve, T = (node ? require("../i18n.js") : g.I18N).T;
const { def, Nm } = K;
const { dist, mid, polar, angleAt, add, sub, mul, unit, foot, cut } = K.v;
const chapter = "circle";
const O0 = [0, 0];

/* the statement of the theorem, then "Given" and "To prove" */
function open(L, o) {
  L.question = [o.statement];
  L.chips = o.chips || [];
  L.answerHead = T`Proved`;
  L.beat({ kind: "given", title: T`Given`, head: T`Given`, m: o.given, w: o.why, hot: o.hot });
  L.beat({ kind: "given", title: T`To prove`, head: T`To prove`, m: o.claim, w: T`This is what we have to show.`, hot: o.asked || o.hot });
}
function close(L, result, hot, w) {
  L.answers.push(...result);
  L.beat({ kind: "answer", tag: T`Proved`, head: T`Hence proved`, title: T`Hence proved`, m: [...result], key: true, w: w || T`Hence the theorem is proved.`, hot });
}
const names = (...list) => list.map(([k, label, letter]) => Nm(k, label, letter));
/* the point where the lines ab and cd cross */
function cross(a, b, c, d) {
  const r = sub(b, a), s = sub(d, c), k = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / (r[0] * s[1] - r[1] * s[0]);
  return add(a, mul(r, k));
}

/* ---------- tangent theorem ---------- */
def({
  id: "thm-tangent", chapter, name: T`Tangent theorem: tangent ⊥ radius (proof)`,
  fields: names(["o", T`Centre name`, "O"], ["a", T`Point of contact`, "A"], ["b", T`Foot of the perpendicular`, "B"], ["c", T`Second point on the line`, "C"]),
  build(L, v) {
    const { o: O, a: A, b: B, c: C } = v;
    /* the line that is supposed not to be perpendicular really cuts the circle again: that is the contradiction */
    const a = polar(O0, 2, 232), c = polar(O0, 2, 308), b = mid(a, c);
    L.circle("circle", O0, 2, { c: "circle" });
    L.seg("l", [-2.3, a[1]], [2.3, a[1]], { c: "blue", hidden: true });
    L.seg("OA", O0, a, { c: "gold" }); L.seg("OB", O0, b, { c: "mint", hidden: true }); L.seg("OC", O0, c, { c: "coral", hidden: true });
    L.right("rB", b, O0, c, { hidden: true }); L.tick("k1", b, a, 1, { hidden: true }); L.tick("k2", b, c, 1, { hidden: true });
    /* the true tangent at A, shown once the supposition is given up */
    const along = polar(O0, 1, 232 + 90), t0 = sub(a, mul(along, 1.8)), t1 = add(a, mul(along, 1.8));
    L.seg("lt", t0, t1, { c: "blue" });
    L.right("rA", a, O0, t1, { hidden: true });
    L.pt(O, O0); L.pt(A, a); L.pt(B, b, { hidden: true }); L.pt(C, c, { hidden: true });
    const result = [`seg ${O + A} ⊥ line l`];
    open(L, {
      statement: T`Prove the tangent theorem: a tangent at any point of a circle is perpendicular to the radius at the point of contact.`,
      chips: [T`Indirect proof`, T`SAS test of congruence`],
      given: [T`Line l is a tangent to the circle with centre ${O} at point ${A}`], why: T`${O + A} is the radius at the point of contact.`,
      claim: result, hot: ["OA", "lt"]
    });
    L.beat({ head: T`Proof`, kind: "helper", title: T`Suppose it is not perpendicular`, m: [T`Suppose ${O + A} is not perpendicular to line l`, `seg ${O + B} ⊥ line l`], w: T`We use an indirect proof. ${B} is then a point other than ${A}. The figure is redrawn to show what this would mean.`, off: ["lt"], on: ["l", "OB", "rB", "p" + B], hot: ["l", "OB"] });
    L.beat({ head: T`Construction`, kind: "helper", title: T`Take point ${C}`, m: [`${A}-${B}-${C}, ${B + C} = ${B + A}`, T`join ${O + C}`], w: T`Take ${C} on line l on the other side of ${B}.`, on: ["OC", "p" + C, "k1", "k2"], hot: ["k1", "k2"] });
    L.beat({ head: T`Proof`, title: T`Two congruent triangles`, m: [`${B + C} = ${B + A}`, `∠${O + B + C} = ∠${O + B + A} = 90°`, `${O + B} = ${O + B}`, `∴ Δ${O + B + C} ≅ Δ${O + B + A}`, `∴ ${O + C} = ${O + A}`], r: T`SAS test`, w: T`${O + C} is then as long as the radius.`, hot: ["OC", "OA"] });
    L.beat({ title: T`A contradiction`, key: true, m: [T`${C} is on the circle`, T`line l meets the circle in two points, ${A} and ${C}`], w: T`A tangent meets the circle in one point only, so the supposition is false.`, hot: ["p" + A, "p" + C, "l"] });
    L.beat({ title: T`So the radius is perpendicular`, key: true, m: result, w: T`The supposition was wrong. The true tangent touches the circle only at ${A}.`, off: ["l", "OB", "rB", "OC", "p" + B, "p" + C, "k1", "k2"], on: ["lt", "rA"], hot: ["OA", "rA"] });
    close(L, result, ["OA", "lt"]);
    L.check("on circle", dist(O0, c), dist(O0, a)); L.check("perpendicular foot", angleAt(b, O0, c), 90); L.check("tangent", angleAt(a, O0, t1), 90);
  }
});

/* ---------- tangent segment theorem ---------- */
def({
  id: "thm-tangent-segment", chapter, name: T`Tangent segment theorem (proof)`,
  fields: names(["o", T`Centre name`, "O"], ["p", T`Outside point name`, "P"], ["a", T`First point of contact`, "A"], ["b", T`Second point of contact`, "B"]),
  build(L, v) {
    const { o: O, p: P, a: A, b: B } = v;
    const p = [-4, 0], a = polar(O0, 2, 120), b = polar(O0, 2, 240);
    L.poly("t1", [p, a, O0], { c: "mint", hidden: true }); L.poly("t2", [p, b, O0], { c: "gold", hidden: true });
    L.circle("circle", O0, 2, { c: "circle" });
    L.seg("PA", p, a, { c: "blue" }); L.seg("PB", p, b, { c: "blue" });
    L.seg("OA", O0, a, { c: "mint", hidden: true }); L.seg("OB", O0, b, { c: "mint", hidden: true }); L.seg("OP", O0, p, { c: "gold", hidden: true });
    L.right("rA", a, p, O0, { hidden: true }); L.right("rB", b, p, O0, { hidden: true });
    L.pt(O, O0); L.pt(P, p); L.pt(A, a); L.pt(B, b);
    const result = [`seg ${P + A} ≅ seg ${P + B}`];
    open(L, {
      statement: T`Prove the tangent segment theorem: tangent segments drawn from an external point to a circle are congruent.`,
      chips: [T`Tangent theorem`, T`Hypotenuse side test`],
      given: [T`${P} is outside the circle with centre ${O}`, T`${P + A} and ${P + B} are tangent segments`], why: T`${A} and ${B} are the points of contact.`,
      claim: result, hot: ["PA", "PB"]
    });
    L.beat({ head: T`Construction`, kind: "helper", title: T`Join the centre`, m: T`Draw seg ${O + A}, seg ${O + B} and seg ${O + P}`, w: T`This makes two triangles.`, on: ["OA", "OB", "OP"], hot: ["OA", "OB", "OP"] });
    L.beat({ head: T`Proof`, title: T`Two right angles`, m: `∠${P + A + O} = ∠${P + B + O} = 90°`, r: T`tangent theorem`, w: T`A tangent is perpendicular to the radius at its contact.`, on: ["rA", "rB"], hot: ["rA", "rB"] });
    L.beat({ title: T`Two congruent triangles`, m: [`${T`hypotenuse`} ${O + P} = ${O + P}`, `${O + A} = ${O + B} (${T`radii`})`, `∴ Δ${P + A + O} ≅ Δ${P + B + O}`], r: T`hypotenuse side test`, w: T`${O + P} is common to the two right angled triangles.`, on: ["t1", "t2"], hot: ["t1", "t2"] });
    L.beat({ title: T`Corresponding sides`, key: true, m: result, r: T`c.s.c.t.`, w: T`Corresponding sides of congruent triangles are congruent.`, off: ["t1", "t2"], hot: ["PA", "PB"] });
    close(L, result, ["PA", "PB"]);
    L.check("equal tangents", dist(p, a), dist(p, b)); L.check("right angle", angleAt(a, p, O0), 90);
  }
});

/* ---------- theorem of touching circles ---------- */
def({
  id: "thm-touching", chapter, name: T`Theorem of touching circles (proof)`,
  fields: names(["a", T`1st centre name`, "A"], ["b", T`2nd centre name`, "B"], ["c", T`Point of contact`, "C"]),
  build(L, v) {
    const { a: A, b: B, c: C } = v, a = [-2, 0], b = [1.3, 0], c = O0;
    L.circle("c1", a, 2, { c: "circle" }); L.circle("c2", b, 1.3, { c: "violet" });
    L.seg("l", [0, -2.2], [0, 2.2], { c: "coral", hidden: true });
    L.seg("CA", c, a, { c: "mint", hidden: true }); L.seg("CB", c, b, { c: "gold", hidden: true });
    L.right("rA", c, a, [0, 2], { hidden: true }); L.right("rB", c, b, [0, -2], { hidden: true });
    L.pt(A, a); L.pt(B, b); L.pt(C, c);
    const result = [T`${C} lies on line ${A + B}`];
    open(L, {
      statement: T`Prove the theorem of touching circles: if two circles touch each other, their point of contact lies on the line joining their centres.`,
      chips: [T`Tangent theorem`],
      given: [T`Circles with centres ${A} and ${B} touch each other at ${C}`], why: T`The two circles have only the point ${C} in common.`,
      claim: result, hot: ["p" + A, "p" + B, "p" + C]
    });
    L.beat({ head: T`Construction`, kind: "helper", title: T`Draw the common tangent`, m: T`Draw line l, the common tangent at ${C}; join ${C + A} and ${C + B}`, w: T`Line l touches both circles at ${C}.`, on: ["l", "CA", "CB"], hot: ["l"] });
    L.beat({ head: T`Proof`, title: T`Both radii are perpendicular to l`, m: [`seg ${C + A} ⊥ line l`, `seg ${C + B} ⊥ line l`], r: T`tangent theorem`, w: T`The tangent is perpendicular to the radius of each circle.`, on: ["rA", "rB"], hot: ["rA", "rB"] });
    L.beat({ title: T`Only one perpendicular`, m: T`Through ${C}, only one line can be perpendicular to l`, w: T`So ${C + A} and ${C + B} lie on the same line.`, hot: ["CA", "CB"] });
    L.beat({ title: T`Three collinear points`, key: true, m: [T`${A}, ${C} and ${B} are collinear`, result[0]], w: T`The same proof works when the circles touch internally.`, hot: ["CA", "CB", "p" + C] });
    close(L, result, ["CA", "CB"]);
    L.check("collinear", dist(a, c) + dist(c, b), dist(a, b));
  }
});

/* ---------- inscribed angle theorem ---------- */
def({
  id: "thm-inscribed", chapter, name: T`Inscribed angle theorem (proof)`,
  fields: names(["o", T`Centre name`, "O"], ["a", T`First end of the arc`, "A"], ["b", T`Vertex of the angle`, "B"], ["c", T`Other end of the arc`, "C"], ["d", T`End of the diameter`, "D"]),
  build(L, v) {
    const { o: O, a: A, b: B, c: C, d: D } = v, on = x => polar(O0, 2, x), m = `m(arc ${A + C})`, angle = `∠${A + B + C}`;
    /* one figure for each place of the centre; the diameter is BD with B on the left */
    const b = on(180), d = on(0);
    const cases = [{ k: "1", a: on(70), c: d }, { k: "2", a: on(70), c: on(-50) }, { k: "3", a: on(100), c: on(35) }];
    L.circle("circle", O0, 2, { c: "circle" });
    for (const s of cases) {
      const h = { hidden: true };
      L.seg("BA" + s.k, b, s.a, Object.assign({ c: "blue" }, h)); L.seg("BC" + s.k, b, s.c, Object.assign({ c: "blue" }, h));
      L.seg("OA" + s.k, O0, s.a, Object.assign({ c: "mint", dash: true }, h));
      if (s.k !== "1") L.seg("OC" + s.k, O0, s.c, Object.assign({ c: "mint", dash: true }, h));
    }
    L.seg("BD", b, d, { c: "coral", dash: true, hidden: true });
    cases.forEach(s => { L.pt(A, s.a, { id: "A" + s.k, hidden: true }); if (s.k !== "1") L.pt(C, s.c, { id: "C" + s.k, hidden: true }); });
    L.pt(C, d, { id: "C1", hidden: true });
    L.pt(O, O0); L.pt(B, b); L.pt(D, d, { hidden: true });
    const result = [`${angle} = ½ ${m}`];
    const show = s => ["BA" + s, "BC" + s, "A" + s, "C" + s];
    open(L, {
      statement: T`Prove the inscribed angle theorem: the measure of an inscribed angle is half of the measure of the arc intercepted by it.`,
      chips: [T`Exterior angle theorem`, T`Isosceles triangle theorem`],
      given: [T`${angle} is inscribed in the circle with centre ${O}`, T`it intercepts arc ${A + C}`], why: T`The centre can be on a side of the angle, inside it, or outside it.`,
      claim: result, hot: ["p" + B]
    });
    L.beat({ head: T`Case 1`, title: T`Centre on a side of the angle`, m: T`${O} is on seg ${B + C}; draw radius ${O + A}`, w: T`Here ${B + C} is a diameter.`, on: [...show("1"), "OA1"], hot: ["BC1", "OA1"] });
    L.beat({ head: T`Proof`, title: T`Isosceles triangle`, m: [`${O + A} = ${O + B} (${T`radii`})`, `∴ ∠${O + A + B} = ∠${O + B + A} = x`], r: T`isosceles triangle theorem`, w: T`Angles opposite equal sides are equal.`, hot: ["OA1", "BC1"] });
    L.beat({ title: T`Exterior angle`, key: true, m: [`∠${A + O + C} = x + x = 2x`, `${m} = ∠${A + O + C} = 2 ${angle}`, `∴ ${angle} = ½ ${m} … (1)`], r: T`exterior angle theorem; measure of a minor arc`, w: T`The angle at the centre is the outer angle of triangle ${O + A + B}.`, hot: ["OA1", "BA1"] });
    L.beat({ head: T`Case 2`, title: T`Centre inside the angle`, m: T`draw diameter ${B + D}`, w: T`The diameter splits the angle into two angles of case 1.`, off: [...show("1"), "OA1"], on: [...show("2"), "BD", "p" + D], hot: ["BD"] });
    L.beat({ title: T`Add the two parts`, key: true, m: [`∠${A + B + D} = ½ m(arc ${A + D})`, `∠${D + B + C} = ½ m(arc ${D + C})`, `∴ ${angle} = ½ [m(arc ${A + D}) + m(arc ${D + C})] = ½ ${m}`], r: T`case 1; arc addition`, w: T`Each part has a diameter as one side.`, hot: ["BA2", "BC2", "BD"] });
    L.beat({ head: T`Case 3`, title: T`Centre outside the angle`, m: T`draw diameter ${B + D}`, w: T`Now the angle is the difference of two angles of case 1.`, off: show("2"), on: show("3"), hot: ["BD"] });
    L.beat({ title: T`Subtract`, key: true, m: [`${angle} = ∠${A + B + D} − ∠${C + B + D}`, `= ½ m(arc ${A + D}) − ½ m(arc ${C + D})`, `= ½ ${m}`], r: T`case 1; arc addition`, w: T`What is left of arc ${A + D} is arc ${A + C}.`, hot: ["BA3", "BC3"] });
    close(L, result, ["BA3", "BC3"], T`In every case the angle is half the arc, so the theorem is proved.`);
    /* each case: the inscribed angle against half of the arc it cuts off */
    for (const [s, arc] of [["1", 70], ["2", 120], ["3", 65]]) { const k = cases[s - 1]; L.check("case " + s, angleAt(b, k.a, k.c), arc / 2); }
  }
});

/* ---------- angle in a semicircle ---------- */
def({
  id: "thm-semicircle", chapter, name: T`Angle in a semicircle is a right angle (proof)`,
  fields: names(["a", T`First end of the diameter`, "A"], ["b", T`Vertex on the circle`, "B"], ["c", T`Other end of the diameter`, "C"], ["d", T`Point on the other semicircle`, "D"]),
  build(L, v) {
    const { a: A, b: B, c: C, d: D } = v, a = polar(O0, 2, 180), c = polar(O0, 2, 0), b = polar(O0, 2, 65), d = polar(O0, 2, 270);
    L.circle("circle", O0, 2, { c: "circle" });
    L.arc("low", O0, 2, 180, 360, { c: "gold", wide: true, hidden: true });
    L.seg("AC", a, c, { c: "gold" }); L.seg("BA", b, a, { c: "blue" }); L.seg("BC", b, c, { c: "blue" });
    L.ang("aB", b, a, c, "?", { c: "mint", radius: 0.3 }); L.right("rB", b, a, c, { hidden: true });
    L.pt(A, a); L.pt(B, b); L.pt(C, c); L.pt(D, d, { hidden: true });
    const result = [`∠${A + B + C} = 90°`];
    open(L, {
      statement: T`Prove that an angle inscribed in a semicircle is a right angle.`,
      chips: [T`Inscribed angle theorem`],
      given: [T`seg ${A + C} is a diameter`, T`∠${A + B + C} is inscribed in the semicircle`], why: T`${B} is a point on the circle.`,
      claim: result, hot: ["AC", "aB"]
    });
    L.beat({ head: T`Proof`, title: T`The arc it cuts off`, m: `m(arc ${A + D + C}) = 180°`, r: T`${A + C} is a diameter`, w: T`The arc opposite to ${B} is a semicircle.`, on: ["low", "p" + D], hot: ["low"] });
    L.beat({ title: T`Use the inscribed angle theorem`, key: true, m: [`∠${A + B + C} = ½ m(arc ${A + D + C})`, `= ½ × 180° = 90°`], r: T`inscribed angle theorem`, w: T`The angle is half of its intercepted arc.`, off: ["aB"], on: ["rB"], hot: ["rB", "low"] });
    close(L, result, ["rB"]);
    L.check("right angle", angleAt(b, a, c), 90);
  }
});

/* ---------- angles in the same arc ---------- */
def({
  id: "thm-same-arc", chapter, name: T`Angles inscribed in the same arc are congruent (proof)`,
  fields: names(["p", T`First end of the arc`, "P"], ["q", T`First vertex`, "Q"], ["r", T`Second vertex`, "R"], ["s", T`Other end of the arc`, "S"], ["t", T`Point on the intercepted arc`, "T"]),
  build(L, v) {
    const { p: P, q: Q, r: R, s: S, t: Tn } = v, p = polar(O0, 2, 210), s = polar(O0, 2, 330), q = polar(O0, 2, 125), r = polar(O0, 2, 55), t = polar(O0, 2, 270);
    L.circle("circle", O0, 2, { c: "circle" });
    L.arc("low", O0, 2, 210, 330, { c: "gold", wide: true, hidden: true });
    L.seg("QP", q, p, { c: "blue" }); L.seg("QS", q, s, { c: "blue" }); L.seg("RP", r, p, { c: "mint" }); L.seg("RS", r, s, { c: "mint" });
    L.ang("aQ", q, p, s, "", { c: "gold", radius: 0.35 }); L.ang("aR", r, p, s, "", { c: "gold", radius: 0.35 });
    L.pt(P, p); L.pt(Q, q); L.pt(R, r); L.pt(S, s); L.pt(Tn, t, { hidden: true });
    const result = [`∠${P + Q + S} ≅ ∠${P + R + S}`];
    open(L, {
      statement: T`Prove that angles inscribed in the same arc are congruent.`,
      chips: [T`Inscribed angle theorem`],
      given: [T`∠${P + Q + S} and ∠${P + R + S} are inscribed in the same arc`], why: T`Both stand on the same arc ${P + Tn + S}.`,
      claim: result, hot: ["aQ", "aR"]
    });
    L.beat({ head: T`Proof`, title: T`The first angle`, m: `∠${P + Q + S} = ½ m(arc ${P + Tn + S}) … (1)`, r: T`inscribed angle theorem`, w: T`It is half of the arc it cuts off.`, on: ["low", "p" + Tn], hot: ["aQ", "low"] });
    L.beat({ title: T`The second angle`, m: `∠${P + R + S} = ½ m(arc ${P + Tn + S}) … (2)`, r: T`inscribed angle theorem`, w: T`It cuts off the same arc.`, hot: ["aR", "low"] });
    L.beat({ title: T`Compare`, key: true, m: [T`From (1) and (2):`, result[0]], w: T`Both are half of the same arc.`, hot: ["aQ", "aR"] });
    close(L, result, ["aQ", "aR"]);
    L.check("same angle", angleAt(q, p, s), angleAt(r, p, s));
  }
});

/* ---------- opposite angles of a cyclic quadrilateral ---------- */
def({
  id: "thm-cyclic", chapter, name: T`Theorem of cyclic quadrilateral (proof)`,
  fields: names(["names", T`Quadrilateral`, "ABCD"]),
  build(L, v) {
    const [A, B, C, D] = v.names, a = polar(O0, 2, 115), b = polar(O0, 2, 200), c = polar(O0, 2, 320), d = polar(O0, 2, 40);
    L.circle("circle", O0, 2, { c: "circle" });
    L.arc("BCD", O0, 2, 200, 400, { c: "gold", wide: true, hidden: true }); L.arc("DAB", O0, 2, 40, 200, { c: "mint", wide: true, hidden: true });
    L.seg("AB", a, b); L.seg("BC", b, c); L.seg("CD", c, d); L.seg("DA", d, a);
    L.ang("aA", a, b, d, "", { c: "gold", radius: 0.35 }); L.ang("aC", c, b, d, "", { c: "mint", radius: 0.35 });
    L.ang("aB", b, a, c, "", { c: "coral", radius: 0.28, hidden: true }); L.ang("aD", d, a, c, "", { c: "coral", radius: 0.28, hidden: true });
    L.pt(A, a); L.pt(B, b); L.pt(C, c); L.pt(D, d);
    const result = [`∠${A} + ∠${C} = 180°`, `∠${B} + ∠${D} = 180°`];
    open(L, {
      statement: T`Prove the theorem of cyclic quadrilateral: opposite angles of a cyclic quadrilateral are supplementary.`,
      chips: [T`Inscribed angle theorem`],
      given: [`□${v.names} ${T`is cyclic`}`], why: T`All four vertices are on the circle.`,
      claim: result, hot: ["aA", "aC"]
    });
    L.beat({ head: T`Proof`, title: T`Angle ${A}`, m: `∠${D + A + B} = ½ m(arc ${B + C + D}) … (1)`, r: T`inscribed angle theorem`, w: T`Angle ${A} cuts off the arc that contains ${C}.`, on: ["BCD"], hot: ["aA", "BCD"] });
    L.beat({ title: T`Angle ${C}`, m: `∠${B + C + D} = ½ m(arc ${B + A + D}) … (2)`, r: T`inscribed angle theorem`, w: T`Angle ${C} cuts off the other arc.`, on: ["DAB"], hot: ["aC", "DAB"] });
    L.beat({ title: T`Add (1) and (2)`, key: true, m: [`∠${A} + ∠${C} = ½ [m(arc ${B + C + D}) + m(arc ${B + A + D})]`, `= ½ × 360° = 180°`], w: T`The two arcs make the whole circle.`, hot: ["BCD", "DAB"] });
    L.beat({ title: T`The other pair`, key: true, m: [`∠${A} + ∠${B} + ∠${C} + ∠${D} = 360°`, `∴ ${result[1]}`], r: T`sum of the angles of a quadrilateral`, w: T`Take away the first pair from 360°.`, off: ["BCD", "DAB"], on: ["aB", "aD"], hot: ["aB", "aD"] });
    close(L, result, ["aA", "aC", "aB", "aD"]);
    L.check("A and C", angleAt(a, b, d) + angleAt(c, b, d), 180); L.check("B and D", angleAt(b, a, c) + angleAt(d, a, c), 180);
  }
});

/* ---------- exterior angle of a cyclic quadrilateral ---------- */
def({
  id: "thm-exterior", chapter, name: T`Exterior angle of a cyclic quadrilateral (proof)`,
  fields: names(["names", T`Quadrilateral`, "ABCD"], ["e", T`Point on the side produced`, "E"]),
  build(L, v) {
    const [A, B, C, D] = v.names, E = v.e, a = polar(O0, 2, 115), b = polar(O0, 2, 210), c = polar(O0, 2, 315), d = polar(O0, 2, 40);
    const e = add(c, mul(unit(sub(c, b)), 1.3));
    L.circle("circle", O0, 2, { c: "circle" });
    L.seg("AB", a, b); L.seg("BC", b, c); L.seg("CD", c, d); L.seg("DA", d, a); L.seg("CE", c, e, { c: "coral" });
    L.ang("aE", c, d, e, "", { c: "coral", radius: 0.35 }); L.ang("aC", c, b, d, "", { c: "mint", radius: 0.3, hidden: true }); L.ang("aA", a, b, d, "", { c: "gold", radius: 0.35 });
    L.pt(A, a); L.pt(B, b); L.pt(C, c); L.pt(D, d); L.pt(E, e);
    const result = [`∠${D + C + E} ≅ ∠${B + A + D}`];
    open(L, {
      statement: T`Prove that an exterior angle of a cyclic quadrilateral is congruent to its interior opposite angle.`,
      chips: [T`Cyclic quadrilateral theorem`],
      given: [`□${v.names} ${T`is cyclic`}`, `${B}-${C}-${E}`], why: T`∠${D + C + E} is the exterior angle at ${C}.`,
      claim: result, hot: ["aE", "aA"]
    });
    L.beat({ head: T`Proof`, title: T`Angles in a linear pair`, m: `∠${D + C + E} + ∠${B + C + D} = 180° … (1)`, r: T`angles in a linear pair`, w: T`${B}, ${C} and ${E} are on one line.`, on: ["aC"], hot: ["aE", "aC"] });
    L.beat({ title: T`Opposite angles`, m: `∠${B + A + D} + ∠${B + C + D} = 180° … (2)`, r: T`cyclic quadrilateral theorem`, w: T`Opposite angles of a cyclic quadrilateral are supplementary.`, hot: ["aA", "aC"] });
    L.beat({ title: T`Compare`, key: true, m: [T`From (1) and (2):`, result[0]], w: T`Both make 180° with the same angle.`, off: ["aC"], hot: ["aE", "aA"] });
    close(L, result, ["aE", "aA"]);
    L.check("exterior", angleAt(c, d, e), angleAt(a, b, d));
  }
});

/* ---------- angle between a tangent and a chord ---------- */
def({
  id: "thm-tan-chord", chapter, name: T`Tangent secant angle theorem (proof)`,
  fields: names(["o", T`Centre name`, "O"], ["a", T`Second end of the chord`, "A"], ["b", T`Point of contact`, "B"], ["c", T`Point on the tangent`, "C"], ["m", T`Other end of the diameter`, "M"]),
  build(L, v) {
    const { o: O, a: A, b: B, c: C, m: Mn } = v, on = x => polar(O0, 2, x), angle = `∠${A + B + C}`, arc = `m(arc ${A + B})`;
    const b = on(270), mm = on(90), c = [3, -2];
    const cases = [{ k: "1", a: mm, deg: 180 }, { k: "2", a: on(20), deg: 110 }, { k: "3", a: on(150), deg: 240 }];
    L.circle("circle", O0, 2, { c: "circle" });
    L.seg("l", [-2.6, -2], c, { c: "blue" });
    L.seg("BM", b, mm, { c: "coral", dash: true, hidden: true });
    for (const s of cases) L.seg("BA" + s.k, b, s.a, { c: "gold", hidden: true });
    for (const s of cases.slice(1)) L.seg("AM" + s.k, mm, s.a, { c: "mint", dash: true, hidden: true });
    L.right("rB", b, mm, c, { hidden: true });
    L.right("rA2", cases[1].a, b, mm, { hidden: true }); L.right("rA3", cases[2].a, b, mm, { hidden: true });
    L.pt(O, O0); L.pt(B, b); L.pt(C, c); L.pt(Mn, mm, { hidden: true });
    L.pt(A, mm, { id: "A1", hidden: true }); L.pt(A, cases[1].a, { id: "A2", hidden: true }); L.pt(A, cases[2].a, { id: "A3", hidden: true });
    const result = [`${angle} = ½ ${arc}`];
    open(L, {
      statement: T`Prove the tangent secant angle theorem: if an angle with its vertex on the circle has one side touching the circle and the other side intersecting it in one more point, then its measure is half the measure of its intercepted arc.`,
      chips: [T`Tangent theorem`, T`Inscribed angle theorem`],
      given: [T`∠${A + B + C} has its vertex on the circle`, T`line ${B + C} touches at ${B}, and ${B + A} cuts the circle again at ${A}`], why: T`The centre can be on the side ${B + A}, outside the angle, or inside it.`,
      claim: result, hot: ["l", "p" + B]
    });
    L.beat({ head: T`Case 1`, title: T`Centre on the side ${B + A}`, m: [`∠${A + B + C} = 90° (${T`tangent theorem`})`, `${arc} = 180°`, `∴ ${angle} = ½ ${arc}`], w: T`Here ${B + A} is a diameter and the arc is a semicircle.`, on: ["BA1", "A1", "rB"], hot: ["BA1", "rB"] });
    L.beat({ head: T`Case 2`, title: T`Centre outside the angle`, m: T`draw diameter ${B + Mn}; join ${A + Mn}`, w: T`Now ${angle} is less than 90°.`, off: ["BA1", "A1", "rB"], on: ["BA2", "A2", "BM", "p" + Mn, "AM2", "rA2"], hot: ["BM", "AM2"] });
    L.beat({ head: T`Proof`, title: T`Two equal angles`, m: [`∠${B + A + Mn} = 90°`, `∴ ∠${A + Mn + B} = 90° − ∠${A + B + Mn}`, `${angle} = 90° − ∠${A + B + Mn}`, `∴ ${angle} = ∠${A + Mn + B}`], r: T`angle in a semicircle; tangent theorem`, w: T`Both are what is left from 90° after ∠${A + B + Mn}.`, hot: ["rA2", "BM"] });
    L.beat({ title: T`Half of the arc`, key: true, m: [`∠${A + Mn + B} = ½ ${arc}`, `∴ ${angle} = ½ ${arc}`], r: T`inscribed angle theorem`, w: T`The angle at ${Mn} is inscribed and cuts off arc ${A + B}.`, hot: ["AM2", "BA2"] });
    L.beat({ head: T`Case 3`, title: T`Centre inside the angle`, m: T`draw diameter ${B + Mn}; join ${A + Mn}`, w: T`Now ${angle} is more than 90°.`, off: ["BA2", "A2", "AM2", "rA2"], on: ["BA3", "A3", "AM3", "rA3"], hot: ["BM", "AM3"] });
    L.beat({ title: T`Add the two parts`, key: true, m: [`${angle} = ∠${A + B + Mn} + ∠${Mn + B + C}`, `= ½ m(arc ${A + Mn}) + ½ m(${T`semicircle`} ${Mn + B})`, `= ½ ${arc}`], r: T`inscribed angle theorem; tangent theorem`, w: T`The second part is 90°, half of a semicircle.`, hot: ["BA3", "BM"] });
    close(L, result, ["BA3", "l"], T`In every case the angle is half the arc, so the theorem is proved.`);
    for (const s of cases) L.check("case " + s.k, angleAt(b, s.a, c), s.deg / 2);
  }
});

/* ---------- two chords crossing inside ---------- */
def({
  id: "thm-chords", chapter, name: T`Theorem of internal division of chords (proof)`,
  fields: names(["a", T`First chord: first end`, "A"], ["b", T`First chord: other end`, "B"], ["c", T`Second chord: first end`, "C"], ["d", T`Second chord: other end`, "D"], ["e", T`Point where they cross`, "E"]),
  build(L, v) {
    const { a: A, b: B, c: C, d: D, e: E } = v, a = polar(O0, 2, 160), b = polar(O0, 2, 340), c = polar(O0, 2, 60), d = polar(O0, 2, 255), e = cross(a, b, c, d);
    L.poly("t1", [c, a, e], { c: "mint", hidden: true }); L.poly("t2", [b, d, e], { c: "gold", hidden: true });
    L.circle("circle", O0, 2, { c: "circle" });
    L.seg("AB", a, b, { c: "blue" }); L.seg("CD", c, d, { c: "blue" });
    L.seg("AC", a, c, { c: "mint", dash: true, hidden: true }); L.seg("BD", b, d, { c: "mint", dash: true, hidden: true });
    L.ang("eA", e, c, a, "", { c: "coral", radius: 0.25, hidden: true }); L.ang("eD", e, b, d, "", { c: "coral", radius: 0.25, hidden: true });
    L.ang("aA", a, c, e, "", { c: "gold", radius: 0.4, hidden: true }); L.ang("aD", d, e, b, "", { c: "gold", radius: 0.4, hidden: true });
    L.pt(A, a); L.pt(B, b); L.pt(C, c); L.pt(D, d); L.pt(E, e);
    const result = [`${A + E} × ${E + B} = ${C + E} × ${E + D}`];
    open(L, {
      statement: T`Prove the theorem of internal division of chords: if two chords of a circle intersect inside the circle, the product of the two parts of one chord equals the product of the two parts of the other.`,
      chips: [T`Inscribed angle theorem`, T`AA test of similarity`],
      given: [T`chords ${A + B} and ${C + D} intersect at ${E} inside the circle`], why: T`${E} divides each chord into two parts.`,
      claim: result, hot: ["AB", "CD"]
    });
    L.beat({ head: T`Construction`, kind: "helper", title: T`Join the ends`, m: T`draw seg ${A + C} and seg ${B + D}`, w: T`This makes two triangles.`, on: ["AC", "BD", "t1", "t2"], hot: ["AC", "BD"] });
    L.beat({ head: T`Proof`, title: T`Vertically opposite angles`, m: `∠${A + E + C} ≅ ∠${D + E + B}`, r: T`vertically opposite angles`, w: T`The two chords cross at ${E}.`, on: ["eA", "eD"], hot: ["eA", "eD"] });
    L.beat({ title: T`Angles in the same arc`, m: `∠${C + A + E} ≅ ∠${B + D + E}`, r: T`angles inscribed in the same arc`, w: T`Both stand on arc ${B + C}.`, on: ["aA", "aD"], hot: ["aA", "aD"] });
    L.beat({ title: T`Similar triangles`, m: [`Δ${C + A + E} ~ Δ${B + D + E}`, `${A + E}/${D + E} = ${C + E}/${B + E}`], r: T`AA test; c.s.s.t.`, w: T`Corresponding sides are in the same ratio.`, hot: ["t1", "t2"] });
    L.beat({ title: T`Cross multiply`, key: true, m: result, w: T`This is what we wanted.`, off: ["t1", "t2"], hot: ["AB", "CD"] });
    close(L, result, ["AB", "CD"]);
    L.check("product", dist(a, e) * dist(e, b), dist(c, e) * dist(e, d));
  }
});

/* two secants or a secant and a tangent from the point E, to the right of the circle */
const E0 = [4.2, 0];
/* where the line from E at this direction meets the circle: the nearer point, then the farther */
function secant(deg) {
  const u = [Math.cos(deg * Math.PI / 180), Math.sin(deg * Math.PI / 180)], mid_ = -(E0[0] * u[0] + E0[1] * u[1]), half = Math.sqrt(mid_ * mid_ - (E0[0] ** 2 - 4));
  return [add(E0, mul(u, mid_ - half)), add(E0, mul(u, mid_ + half))];
}

/* ---------- two secants from a point outside ---------- */
def({
  id: "thm-secants", chapter, name: T`Theorem of external division of chords (proof)`,
  fields: names(["a", T`Secant 1: farther point`, "A"], ["b", T`Secant 1: nearer point`, "B"], ["c", T`Secant 2: farther point`, "C"], ["d", T`Secant 2: nearer point`, "D"], ["e", T`Outside point name`, "E"]),
  build(L, v) {
    const { a: A, b: B, c: C, d: D, e: E } = v, [b, a] = secant(163), [d, c] = secant(197), e = E0;
    L.poly("t1", [a, d, e], { c: "mint", hidden: true }); L.poly("t2", [c, b, e], { c: "gold", hidden: true });
    L.circle("circle", O0, 2, { c: "circle" });
    L.seg("EA", e, a, { c: "blue" }); L.seg("EC", e, c, { c: "blue" });
    L.seg("AD", a, d, { c: "mint", dash: true, hidden: true }); L.seg("CB", c, b, { c: "gold", dash: true, hidden: true });
    L.ang("aA", a, e, d, "", { c: "coral", radius: 0.55, hidden: true }); L.ang("aC", c, e, b, "", { c: "coral", radius: 0.55, hidden: true }); L.ang("aE", e, a, c, "", { c: "gold", radius: 0.6, hidden: true });
    L.pt(A, a); L.pt(B, b); L.pt(C, c); L.pt(D, d); L.pt(E, e);
    const result = [`${E + A} × ${E + B} = ${E + C} × ${E + D}`];
    open(L, {
      statement: T`Prove the theorem of external division of chords: if secants containing chords ${A + B} and ${C + D} of a circle intersect outside the circle at ${E}, then ${result[0]}.`,
      chips: [T`Inscribed angle theorem`, T`AA test of similarity`],
      given: [`${E}-${B}-${A}, ${E}-${D}-${C}`], why: T`The two secants meet outside the circle at ${E}.`,
      claim: result, hot: ["EA", "EC"]
    });
    L.beat({ head: T`Construction`, kind: "helper", title: T`Join across`, m: T`draw seg ${A + D} and seg ${B + C}`, w: T`This makes two triangles with the corner ${E}.`, on: ["AD", "CB"], hot: ["AD", "CB"] });
    L.beat({ head: T`Proof`, title: T`Common angle`, m: `∠${A + E + D} ≅ ∠${C + E + B}`, r: T`common angle`, w: T`Both triangles use the angle at ${E}.`, on: ["aE", "t1", "t2"], hot: ["aE"] });
    L.beat({ title: T`Angles in the same arc`, m: `∠${D + A + E} ≅ ∠${B + C + E}`, r: T`angles inscribed in the same arc`, w: T`Both stand on arc ${B + D}.`, on: ["aA", "aC"], hot: ["aA", "aC"] });
    L.beat({ title: T`Similar triangles`, m: [`Δ${A + D + E} ~ Δ${C + B + E}`, `${E + A}/${E + C} = ${E + D}/${E + B}`], r: T`AA test; c.s.s.t.`, w: T`Corresponding sides are in the same ratio.`, hot: ["t1", "t2"] });
    L.beat({ title: T`Cross multiply`, key: true, m: result, w: T`This is what we wanted.`, off: ["t1", "t2"], hot: ["EA", "EC"] });
    close(L, result, ["EA", "EC"]);
    L.check("product", dist(e, a) * dist(e, b), dist(e, c) * dist(e, d));
    L.check("equal angles", angleAt(a, e, d), angleAt(c, e, b));
  }
});

/* ---------- a tangent and a secant from a point outside ---------- */
def({
  id: "thm-tan-secant", chapter, name: T`Tangent secant segments theorem (proof)`,
  fields: names(["e", T`Outside point name`, "E"], ["t", T`Point of contact`, "T"], ["a", T`Secant: nearer point`, "A"], ["b", T`Secant: farther point`, "B"]),
  build(L, v) {
    const { e: E, t: Tn, a: A, b: B } = v, e = E0, [a, b] = secant(196);
    const t = polar(O0, 2, Math.acos(2 / E0[0]) * 180 / Math.PI);
    L.poly("t1", [e, a, t], { c: "mint", hidden: true }); L.poly("t2", [e, t, b], { c: "gold", hidden: true });
    L.circle("circle", O0, 2, { c: "circle" });
    L.seg("ET", e, t, { c: "blue" }); L.seg("EB", e, b, { c: "blue" });
    L.seg("TA", t, a, { c: "mint", dash: true, hidden: true }); L.seg("TB", t, b, { c: "mint", dash: true, hidden: true });
    L.ang("aE", e, t, b, "", { c: "coral", radius: 0.6, hidden: true }); L.ang("aT", t, e, a, "", { c: "gold", radius: 0.45, hidden: true }); L.ang("aB", b, t, a, "", { c: "gold", radius: 0.6, hidden: true });
    L.pt(E, e); L.pt(Tn, t); L.pt(A, a); L.pt(B, b);
    const result = [`${E + A} × ${E + B} = ${E + Tn}²`];
    open(L, {
      statement: T`Prove the tangent secant segments theorem: if a secant through ${E} cuts the circle at ${A} and ${B}, and a tangent through ${E} touches it at ${Tn}, then ${result[0]}.`,
      chips: [T`Tangent secant angle theorem`, T`AA test of similarity`],
      given: [`${E}-${A}-${B}`, T`${E + Tn} is a tangent at ${Tn}`], why: T`The secant and the tangent meet outside the circle at ${E}.`,
      claim: result, hot: ["ET", "EB"]
    });
    L.beat({ head: T`Construction`, kind: "helper", title: T`Join ${Tn + A} and ${Tn + B}`, m: T`draw seg ${Tn + A} and seg ${Tn + B}`, w: T`This makes two triangles with the corner ${E}.`, on: ["TA", "TB"], hot: ["TA", "TB"] });
    L.beat({ head: T`Proof`, title: T`Common angle`, m: `∠${A + E + Tn} ≅ ∠${Tn + E + B}`, r: T`common angle`, w: T`Both triangles use the angle at ${E}.`, on: ["aE", "t1", "t2"], hot: ["aE"] });
    L.beat({ title: T`Tangent and chord`, m: `∠${E + Tn + A} ≅ ∠${Tn + B + A}`, r: T`tangent secant angle theorem; inscribed angle theorem`, w: T`Each is half of arc ${Tn + A}.`, on: ["aT", "aB"], hot: ["aT", "aB"] });
    L.beat({ title: T`Similar triangles`, m: [`Δ${E + A + Tn} ~ Δ${E + Tn + B}`, `${E + A}/${E + Tn} = ${E + Tn}/${E + B}`], r: T`AA test; c.s.s.t.`, w: T`Corresponding sides are in the same ratio.`, hot: ["t1", "t2"] });
    L.beat({ title: T`Cross multiply`, key: true, m: result, w: T`This is what we wanted.`, off: ["t1", "t2"], hot: ["ET", "EB"] });
    close(L, result, ["ET", "EB"]);
    L.check("tangent", angleAt(t, O0, e), 90); L.check("product", dist(e, a) * dist(e, b), dist(e, t) ** 2);
    L.check("equal angles", angleAt(t, e, a), angleAt(b, t, a));
  }
});

/* ---------- the angle between two chords, inside and outside the circle ---------- */
function chordAngle(id, name, inside) {
  def({
    id, chapter, name,
    fields: names(["a", T`First chord: first end`, "A"], ["b", T`First chord: other end`, "B"], ["c", T`Second chord: first end`, "C"], ["d", T`Second chord: other end`, "D"], ["e", T`Point where they cross`, "E"]),
    build(L, v) {
      const { a: A, b: B, c: C, d: D, e: E } = v;
      let a, b, c, d, e;
      if (inside) { a = polar(O0, 2, 150); b = polar(O0, 2, 340); c = polar(O0, 2, 215); d = polar(O0, 2, 60); e = cross(a, b, c, d); }
      else { [b, a] = secant(163); [d, c] = secant(197); e = E0; }
      L.circle("circle", O0, 2, { c: "circle" });
      L.seg("AB", inside ? a : e, inside ? b : a, { c: "blue" }); L.seg("CD", inside ? c : e, inside ? d : c, { c: "blue" });
      L.seg("AD", a, d, { c: "mint", dash: true, hidden: true });
      L.ang("aE", e, a, c, "", { c: "coral", radius: inside ? 0.3 : 0.7, hidden: true });
      L.ang("aD", d, a, c, "", { c: "gold", radius: 0.45, hidden: true }); L.ang("aA", a, b, d, "", { c: "gold", radius: 0.6, hidden: true });
      L.pt(A, a); L.pt(B, b); L.pt(C, c); L.pt(D, d); L.pt(E, e);
      const sign = inside ? "+" : "−", AEC = A + E + C, result = [`∠${AEC} = ½ [m(arc ${A + C}) ${sign} m(arc ${B + D})]`];
      open(L, {
        statement: inside
          ? T`Prove that if two chords ${A + B} and ${C + D} of a circle intersect inside the circle at ${E}, then ${result[0]}.`
          : T`Prove that if the lines containing chords ${A + B} and ${C + D} of a circle intersect outside the circle at ${E}, then ${result[0]}.`,
        chips: [T`Inscribed angle theorem`, T`Exterior angle theorem`],
        given: inside ? [`${A}-${E}-${B}, ${C}-${E}-${D}`] : [`${E}-${B}-${A}, ${E}-${D}-${C}`],
        why: inside ? T`${E} is a point inside the circle.` : T`${E} is a point outside the circle.`,
        claim: result, hot: ["AB", "CD"]
      });
      L.beat({ head: T`Construction`, kind: "helper", title: T`Join ${A + D}`, m: T`draw seg ${A + D}`, w: T`This makes a triangle with the corner ${E}.`, on: ["AD"], hot: ["AD"] });
      L.beat({ head: T`Proof`, title: T`Two inscribed angles`, m: [`∠${C + D + A} = ½ m(arc ${A + C}) … (1)`, `∠${D + A + B} = ½ m(arc ${B + D}) … (2)`], r: T`inscribed angle theorem`, w: T`Each angle is half the arc it cuts off.`, on: ["aD", "aA"], hot: ["aD", "aA"] });
      if (inside) L.beat({ title: T`Exterior angle of the triangle`, m: `∠${AEC} = ∠${C + D + A} + ∠${D + A + B}`, r: T`exterior angle theorem`, w: T`∠${AEC} is an exterior angle of Δ${A + E + D}.`, on: ["aE"], hot: ["aE"] });
      else L.beat({ title: T`Exterior angle of the triangle`, m: [`∠${C + D + A} = ∠${AEC} + ∠${D + A + B}`, `∴ ∠${AEC} = ∠${C + D + A} − ∠${D + A + B}`], r: T`exterior angle theorem`, w: T`∠${C + D + A} is an exterior angle of Δ${A + D + E}.`, on: ["aE"], hot: ["aE"] });
      L.beat({ title: T`Use (1) and (2)`, key: true, m: [`∠${AEC} = ½ m(arc ${A + C}) ${sign} ½ m(arc ${B + D})`, `∴ ${result[0]}`], w: T`This is what we wanted.`, hot: ["aE"] });
      close(L, result, ["AB", "CD"]);
      L.check("half the arcs", angleAt(e, a, c), (angleAt(O0, a, c) + (inside ? 1 : -1) * angleAt(O0, b, d)) / 2);
    }
  });
}
chordAngle("thm-angle-inside", T`Angle between chords meeting inside the circle (proof)`, true);
chordAngle("thm-angle-outside", T`Angle between chords meeting outside the circle (proof)`, false);

/* ---------- the two converses that put four points on one circle ---------- */
def({
  id: "thm-cyclic-converse", chapter, name: T`Converse of the cyclic quadrilateral theorem (proof)`,
  fields: names(["a", T`First corner`, "A"], ["b", T`Second corner`, "B"], ["c", T`Third corner`, "C"], ["d", T`Fourth corner`, "D"], ["e", T`Point where the line cuts the circle`, "E"]),
  build(L, v) {
    const { a: A, b: B, c: C, d: D, e: E } = v, a = polar(O0, 2, 205), b = polar(O0, 2, 320), c = polar(O0, 2, 30), e = polar(O0, 2, 112), far = add(e, mul(unit(sub(e, c)), 1.1));
    L.circle("circle", O0, 2, { c: "circle", hidden: true });
    L.seg("AB", a, b, { c: "blue" }); L.seg("BC", b, c, { c: "blue" });
    L.seg("CDt", c, e, { c: "blue" }); L.seg("DAt", e, a, { c: "blue" }); L.pt(D, e, { id: "pDt" });
    L.seg("CD", c, far, { c: "blue", hidden: true }); L.seg("DA", far, a, { c: "blue", hidden: true });
    L.seg("AE", a, e, { c: "mint", dash: true, hidden: true });
    L.ang("aB", b, a, c, "", { c: "gold", radius: 0.4 }); L.ang("aDt", e, c, a, "", { c: "coral", radius: 0.4 });
    L.ang("aD", far, c, a, "", { c: "coral", radius: 0.4, hidden: true }); L.ang("aE", e, c, a, "", { c: "mint", radius: 0.4, hidden: true });
    L.pt(A, a); L.pt(B, b); L.pt(C, c); L.pt(D, far, { hidden: true }); L.pt(E, e, { hidden: true });
    const result = [`□${A + B + C + D} ${T`is cyclic`}`];
    open(L, {
      statement: T`Prove that if a pair of opposite angles of a quadrilateral is supplementary, then the quadrilateral is cyclic.`,
      chips: [T`Indirect proof`, T`Exterior angle theorem`],
      given: [`∠${A + B + C} + ∠${A + D + C} = 180°`], why: T`The angles at ${B} and ${D} are opposite angles.`,
      claim: result, hot: ["aB", "aDt"]
    });
    L.beat({ head: T`Proof`, kind: "helper", title: T`Suppose it is not cyclic`, m: [T`Draw the circle through ${A}, ${B} and ${C}`, T`Suppose ${D} is not on it; line ${C + D} cuts it at ${E}`], w: T`We use an indirect proof. Here ${D} is outside the circle; if it is inside, the proof is the same.`, off: ["CDt", "DAt", "pDt", "aDt"], on: ["circle", "CD", "DA", "AE", "p" + D, "p" + E, "aD"], hot: ["circle", "p" + D, "p" + E] });
    L.beat({ title: T`A cyclic quadrilateral`, m: [`∠${A + B + C} + ∠${A + E + C} = 180°`, `∠${A + B + C} + ∠${A + D + C} = 180°`, `∴ ∠${A + E + C} = ∠${A + D + C}`], r: T`theorem of cyclic quadrilateral; given`, w: T`${A}, ${B}, ${C} and ${E} are on one circle.`, on: ["aE"], hot: ["aE", "aD"] });
    L.beat({ title: T`A contradiction`, key: true, m: [`∠${A + E + C} > ∠${A + D + C}`], r: T`exterior angle theorem`, w: T`∠${A + E + C} is an exterior angle of Δ${A + D + E}, so it cannot be equal to ∠${A + D + C}.`, hot: ["aE", "aD"] });
    L.beat({ title: T`So it is cyclic`, key: true, m: result, w: T`The supposition was wrong, so ${D} is on the circle.`, off: ["CD", "DA", "AE", "p" + D, "p" + E, "aD", "aE"], on: ["CDt", "DAt", "pDt", "aDt"], hot: ["circle"] });
    close(L, result, ["circle"]);
    L.check("supplementary", angleAt(b, a, c) + angleAt(e, c, a), 180);
    L.check("exterior angle is bigger", angleAt(e, c, a) - angleAt(far, c, a), angleAt(a, e, far));
  }
});
def({
  id: "thm-concyclic", chapter, name: T`Equal angles on one side make four points concyclic (proof)`,
  fields: names(["a", T`First point on the line`, "A"], ["b", T`Second point on the line`, "B"], ["c", T`First point where the angle is`, "C"], ["d", T`Second point where the angle is`, "D"], ["e", T`Point where the line cuts the circle`, "E"]),
  build(L, v) {
    const { a: A, b: B, c: C, d: D, e: E } = v, a = polar(O0, 2, 215), b = polar(O0, 2, 325), c = polar(O0, 2, 115), e = polar(O0, 2, 50), far = add(e, mul(unit(sub(e, a)), 1));
    L.circle("circle", O0, 2, { c: "circle", hidden: true });
    L.seg("AB", a, b, { c: "gold" }); L.seg("CA", c, a, { c: "blue" }); L.seg("CB", c, b, { c: "blue" });
    L.seg("DAt", e, a, { c: "blue" }); L.seg("DBt", e, b, { c: "blue" }); L.pt(D, e, { id: "pDt" });
    L.seg("DA", far, a, { c: "blue", hidden: true }); L.seg("DB", far, b, { c: "blue", hidden: true });
    L.seg("EB", e, b, { c: "mint", dash: true, hidden: true });
    L.ang("aC", c, a, b, "", { c: "coral", radius: 0.45 }); L.ang("aDt", e, a, b, "", { c: "coral", radius: 0.45 });
    L.ang("aD", far, a, b, "", { c: "coral", radius: 0.45, hidden: true }); L.ang("aE", e, a, b, "", { c: "mint", radius: 0.45, hidden: true });
    L.pt(A, a); L.pt(B, b); L.pt(C, c); L.pt(D, far, { hidden: true }); L.pt(E, e, { hidden: true });
    const result = [T`${A}, ${B}, ${C}, ${D} are concyclic`];
    open(L, {
      statement: T`Prove that if two points on a given line subtend equal angles at two distinct points which lie on the same side of the line, then the four points are concyclic.`,
      chips: [T`Indirect proof`, T`Exterior angle theorem`],
      given: [`∠${A + C + B} ≅ ∠${A + D + B}`, T`${C} and ${D} are on the same side of line ${A + B}`], why: T`Both angles are subtended by ${A} and ${B}.`,
      claim: result, hot: ["aC", "aDt"]
    });
    L.beat({ head: T`Proof`, kind: "helper", title: T`Suppose ${D} is not on the circle`, m: [T`Draw the circle through ${A}, ${B} and ${C}`, T`Suppose ${D} is not on it; line ${A + D} cuts it at ${E}`], w: T`We use an indirect proof. Here ${D} is outside the circle; if it is inside, the proof is the same.`, off: ["DAt", "DBt", "pDt", "aDt"], on: ["circle", "DA", "DB", "EB", "p" + D, "p" + E, "aD"], hot: ["circle", "p" + D, "p" + E] });
    L.beat({ title: T`Angles in the same arc`, m: [`∠${A + E + B} = ∠${A + C + B}`, `∴ ∠${A + E + B} = ∠${A + D + B}`], r: T`angles inscribed in the same arc; given`, w: T`${C} and ${E} are on the same arc.`, on: ["aE"], hot: ["aE", "aC"] });
    L.beat({ title: T`A contradiction`, key: true, m: [`∠${A + E + B} > ∠${A + D + B}`], r: T`exterior angle theorem`, w: T`∠${A + E + B} is an exterior angle of Δ${B + D + E}, so it cannot be equal to ∠${A + D + B}.`, hot: ["aE", "aD"] });
    L.beat({ title: T`So the four points are concyclic`, key: true, m: result, w: T`The supposition was wrong, so ${D} is on the circle.`, off: ["DA", "DB", "EB", "p" + D, "p" + E, "aD", "aE"], on: ["DAt", "DBt", "pDt", "aDt"], hot: ["circle"] });
    close(L, result, ["circle"]);
    L.check("equal angles", angleAt(c, a, b), angleAt(e, a, b));
    L.check("exterior angle is bigger", angleAt(e, a, b) - angleAt(far, a, b), angleAt(b, e, far));
  }
});

/* ---------- arcs and their chords ---------- */
function equalChords(L, P, Q, R, S, O) {
  const p = polar(O0, 2, 165), q = polar(O0, 2, 95), r = polar(O0, 2, 15), s = polar(O0, 2, -55);
  L.circle("circle", O0, 2, { c: "circle" });
  L.arc("PQ", O0, 2, 95, 165, { c: "gold", wide: true }); L.arc("RS", O0, 2, -55, 15, { c: "gold", wide: true });
  L.poly("t1", [O0, p, q], { c: "mint", hidden: true }); L.poly("t2", [O0, r, s], { c: "violet", hidden: true });
  L.seg("cPQ", p, q, { c: "blue" }); L.seg("cRS", r, s, { c: "blue" });
  for (const [id, x] of [["OP", p], ["OQ", q], ["OR", r], ["OS", s]]) L.seg(id, O0, x, { c: "mint", dash: true, hidden: true });
  L.ang("a1", O0, p, q, "", { c: "coral", radius: 0.4, hidden: true }); L.ang("a2", O0, r, s, "", { c: "coral", radius: 0.4, hidden: true });
  L.pt(O, O0); L.pt(P, p); L.pt(Q, q); L.pt(R, r); L.pt(S, s);
  return { p, q, r, s };
}
const CHORD_NAMES = () => names(["o", T`Centre name`, "O"], ["p", T`First chord: first end`, "P"], ["q", T`First chord: other end`, "Q"], ["r", T`Second chord: first end`, "R"], ["s", T`Second chord: other end`, "S"]);
def({
  id: "thm-arcs-chords", chapter, name: T`Congruent arcs have congruent chords (proof)`,
  fields: CHORD_NAMES(),
  build(L, v) {
    const { o: O, p: P, q: Q, r: R, s: S } = v, k = equalChords(L, P, Q, R, S, O);
    const result = [`chord ${P + Q} ≅ chord ${R + S}`];
    open(L, {
      statement: T`Prove that chords corresponding to congruent arcs of a circle are congruent.`,
      chips: [T`SAS test of congruence`],
      given: [`arc ${P + Q} ≅ arc ${R + S}`], why: T`The two arcs have the same measure.`,
      claim: result, hot: ["PQ", "RS"]
    });
    L.beat({ head: T`Construction`, kind: "helper", title: T`Draw the radii`, m: T`draw seg ${O + P}, ${O + Q}, ${O + R} and ${O + S}`, w: T`This makes two triangles at the centre.`, on: ["OP", "OQ", "OR", "OS", "t1", "t2"], hot: ["OP", "OQ", "OR", "OS"] });
    L.beat({ head: T`Proof`, title: T`Equal central angles`, m: `∠${P + O + Q} = m(arc ${P + Q}) = m(arc ${R + S}) = ∠${R + O + S}`, r: T`measure of an arc`, w: T`The measure of a minor arc is its central angle.`, on: ["a1", "a2"], hot: ["a1", "a2"] });
    L.beat({ title: T`Congruent triangles`, m: [`${O + P} = ${O + R}, ${O + Q} = ${O + S} (${T`radii`})`, `∠${P + O + Q} = ∠${R + O + S}`, `∴ Δ${P + O + Q} ≅ Δ${R + O + S}`], r: T`SAS test`, w: T`Two sides and the angle between them match.`, hot: ["t1", "t2"] });
    L.beat({ title: T`Corresponding sides`, key: true, m: result, r: T`c.s.c.t.`, w: T`The chords are the third sides of the two triangles.`, off: ["t1", "t2"], hot: ["cPQ", "cRS"] });
    close(L, result, ["cPQ", "cRS"]);
    L.check("chords", dist(k.p, k.q), dist(k.r, k.s));
  }
});
def({
  id: "thm-chords-arcs", chapter, name: T`Congruent chords have congruent arcs (proof)`,
  fields: CHORD_NAMES(),
  build(L, v) {
    const { o: O, p: P, q: Q, r: R, s: S } = v, k = equalChords(L, P, Q, R, S, O);
    const result = [`arc ${P + Q} ≅ arc ${R + S}`];
    open(L, {
      statement: T`Prove that arcs corresponding to congruent chords of a circle are congruent.`,
      chips: [T`SSS test of congruence`],
      given: [`chord ${P + Q} ≅ chord ${R + S}`], why: T`The two chords have the same length.`,
      claim: result, hot: ["cPQ", "cRS"]
    });
    L.beat({ head: T`Construction`, kind: "helper", title: T`Draw the radii`, m: T`draw seg ${O + P}, ${O + Q}, ${O + R} and ${O + S}`, w: T`This makes two triangles at the centre.`, on: ["OP", "OQ", "OR", "OS", "t1", "t2"], hot: ["OP", "OQ", "OR", "OS"] });
    L.beat({ head: T`Proof`, title: T`Congruent triangles`, m: [`${O + P} = ${O + R}, ${O + Q} = ${O + S} (${T`radii`})`, `${P + Q} = ${R + S}`, `∴ Δ${P + O + Q} ≅ Δ${R + O + S}`], r: T`SSS test`, w: T`All three sides match.`, hot: ["t1", "t2"] });
    L.beat({ title: T`Equal central angles`, m: `∠${P + O + Q} = ∠${R + O + S}`, r: T`c.a.c.t.`, w: T`Corresponding angles of congruent triangles.`, on: ["a1", "a2"], hot: ["a1", "a2"] });
    L.beat({ title: T`So the arcs are equal`, key: true, m: [`m(arc ${P + Q}) = ∠${P + O + Q} = ∠${R + O + S} = m(arc ${R + S})`, result[0]], r: T`measure of an arc`, w: T`Equal central angles cut off equal arcs.`, off: ["t1", "t2"], hot: ["PQ", "RS"] });
    close(L, result, ["PQ", "RS"]);
    L.check("chords", dist(k.p, k.q), dist(k.r, k.s)); L.check("arcs", angleAt(O0, k.p, k.q), angleAt(O0, k.r, k.s));
  }
});
})(this);
