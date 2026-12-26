/* Circle: the rest of the textbook's number questions. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const K = node ? require("./core.js") : g.Solve, I = node ? require("../i18n.js") : g.I18N, T = I.T;
const { def, F, S, Nm } = K;
const { num, sg, rootOf, round, near, ratio, exact4, long } = K.m;
const { add, sub, mul, dist, unit, mid, polar, dirOf, angleAt, foot, cut, circumcentre } = K.v;
const chapter = "circle";
const val = (v, k) => (v.text && v.text[k]) || num(v[k]);
const cm = x => T`${x} cm`;
const O0 = [0, 0];
const deg = x => `${long(x)}°`;
/* the closing line of every lesson */
const done = (L, hot) => L.beat({ kind: "answer", head: T`Answer`, title: T`Answers`, m: [...L.answers], key: true, w: T`These are the final answers.`, hot: hot || [] });
const read = (L, m, w, hot, on) => L.beat({ kind: "given", title: T`Read the question`, m, w, hot: hot || [], on: on || [] });
/* a root as the lines of one sum: "OP = √72 = 6√2" */
const rootLines = (name, root) => root.lines.map((l, i) => i ? l : `${name} = ${l}`);
const nice = a => [30, 45, 60].find(n => near(a, n, 1e-7));

/* ---------- one tangent and the radius to its point of contact ---------- */
def({
  id: "radius-tangent", chapter, name: T`Radius and tangent: lengths and angles`,
  fields: [
    S("given", T`What is given`, "rt", [["rt", T`Radius and tangent length`], ["rd", T`Radius and distance from the centre`], ["dt", T`Distance and tangent length`]]),
    F("r", T`Radius (cm)`, 6, { show: v => v.given !== "dt" }),
    F("t", T`Tangent length (cm)`, 6, { show: v => v.given !== "rd" }),
    F("d", T`Length {o}{p} (cm)`, 12, { show: v => v.given !== "rt" }),
    Nm("o", T`Centre name`, "O"), Nm("a", T`Point of contact`, "A"), Nm("p", T`Point on the tangent`, "B")
  ],
  build(L, v) {
    const { o: O, a: A, p: P } = v;
    let { r, t, d } = v;
    if (v.given === "rd") { if (!(d > r)) L.wrong(T`A tangent can be drawn only from a point outside the circle, so ${O + P} must be more than the radius.`); t = Math.sqrt(d * d - r * r); }
    else if (v.given === "dt") { if (!(d > t)) L.wrong(T`${O + P} is the longest side of the right angled triangle, so it must be more than the tangent length.`); r = Math.sqrt(d * d - t * t); }
    else d = Math.hypot(r, t);
    const k = t / r, shown = Math.min(2.6, Math.max(0.45, k));
    L.notToScale = !near(shown, k);
    const o = O0, a = [0, -1], p = [shown, -1];
    L.circle("circle", o, 1, { c: "circle" });
    L.seg("tangent", [-0.8, -1], [shown + 0.35, -1]);
    L.seg("AP", a, p, { c: "gold" });
    L.seg("OA", o, a, { c: "mint" }); L.seg("OP", o, p, { c: "faint", dash: true, hidden: true });
    L.right("rA", a, o, p, { hidden: true });
    L.pt(O, o); L.pt(A, a); L.pt(P, p);
    const rText = v.given === "dt" ? null : val(v, "r");
    if (rText) L.len("lr", o, a, cm(rText), { c: "mint", side: -1 });
    if (v.given !== "rd") L.len("lt", a, p, cm(val(v, "t")), { c: "gold", side: -1 });
    if (v.given !== "rt") L.len("ld", o, p, cm(val(v, "d")), { c: "gold", side: 1, hidden: true });
    const sq = x => round(x * x);
    const lost = { rt: "d", rd: "t", dt: "r" }[v.given];
    const name = { d: O + P, t: A + P, r: O + A }[lost];
    const n = lost === "d" ? sq(r) + sq(t) : lost === "t" ? sq(d) - sq(r) : sq(d) - sq(t);
    const root = rootOf(n, "cm");
    const right = `∠${O + A + P}`, atP = `∠${O + P + A}`, atO = `∠${A + O + P}`;
    const half = Math.atan2(r, t) * 180 / Math.PI, at = nice(half);
    L.question = [T`Line ${A + P} touches a circle with centre ${O} at ${A}.`,
      v.given === "rt" ? `${O + A} = ${val(v, "r")} cm, ${A + P} = ${val(v, "t")} cm` : v.given === "rd" ? `${O + A} = ${val(v, "r")} cm, ${O + P} = ${val(v, "d")} cm` : `${O + P} = ${val(v, "d")} cm, ${A + P} = ${val(v, "t")} cm`,
      T`Find ${right}, the distance of ${O} from the line and ${name}.`];
    L.chips = [T`Tangent theorem`, T`Pythagoras theorem`];
    read(L, v.given === "rt" ? [`${O + A} = ${val(v, "r")} cm`, `${A + P} = ${val(v, "t")} cm`] : v.given === "rd" ? [`${O + A} = ${val(v, "r")} cm`, `${O + P} = ${val(v, "d")} cm`] : [`${O + P} = ${val(v, "d")} cm`, `${A + P} = ${val(v, "t")} cm`],
      T`${O} is the centre. The line touches the circle at only one point, ${A}.`, ["tangent", "OA"]);
    L.beat({ kind: "theorem", title: T`Radius meets tangent at 90°`, m: `${right} = 90°`, r: T`tangent theorem`, w: T`A tangent is always perpendicular to the radius drawn to the point of contact.`, on: ["rA"], hot: ["rA"] });
    L.answers.push(`${right} = 90°`);
    L.beat({ title: T`Distance of the centre from the line`, m: lost === "r" ? T`Distance of ${O} from the line = ${O + A}, the radius` : T`Distance of ${O} from the line = ${O + A} = ${rText} cm`, w: T`The distance from a point to a line is measured along the perpendicular. Here the perpendicular is the radius.`, hot: ["OA"] });
    L.beat({ title: T`Use Pythagoras theorem in Δ${O + A + P}`, key: true, m: [lost === "d" ? `${O + P}² = ${O + A}² + ${A + P}²` : lost === "t" ? `${A + P}² = ${O + P}² − ${O + A}²` : `${O + A}² = ${O + P}² − ${A + P}²`,
      lost === "d" ? `= ${num(sq(r))} + ${num(sq(t))} = ${num(n)}` : `= ${num(sq(d))} − ${num(lost === "t" ? sq(r) : sq(t))} = ${num(n)}`, ...rootLines(name, root)], r: T`Pythagoras theorem`, w: T`The side facing the right angle is the longest one.`, on: ["OP"], hot: ["OP", "OA", "AP"] });
    L.answers.push(T`Distance of ${O} from line ${A + P} = ${lost === "r" ? root.short : rText + " cm"}`);
    L.answers.push(`${name} = ${root.short}`);
    if (at) {
      const why = at === 45 ? T`${O + A} = ${A + P}, so the two acute angles are equal.` : at === 30 ? T`${O + A} is half of ${O + P}, so the angle facing it is 30°.` : T`${A + P} is half of ${O + P}, so the angle facing it is 30°.`;
      L.ang("aP", p, a, o, deg(at), { hidden: true, c: "gold", radius: 0.34 });
      L.ang("aO", o, a, p, deg(90 - at), { hidden: true, c: "coral", radius: 0.3 });
      L.beat({ title: T`Find the other angles`, key: true, m: [`${atP} = ${at}°`, `${atO} = 90° − ${at}° = ${90 - at}°`], r: at === 45 ? T`isosceles right triangle` : T`converse of 30°-60°-90° theorem`, w: why, on: ["aP", "aO"], hot: ["aP", "aO"] });
      L.answers.push(`${atP} = ${at}°`, `${atO} = ${90 - at}°`);
    }
    done(L, ["AP", "OA"]);
    L.check("tangent", dist(foot(o, a, p), o), 1);
    L.check("sides", Math.hypot(r, t), d);
    if (at) L.check("angle", angleAt([t, -r], [0, -r], O0), at);
  }
});

/* ---------- two parallel tangents ---------- */
def({
  id: "parallel-tangents", chapter, name: T`Distance between two parallel tangents`,
  fields: [F("r", T`Radius (cm)`, 4.5)],
  build(L, v) {
    const r = v.r, d = 2 * r;
    L.circle("circle", O0, 1, { c: "circle" });
    L.seg("t1", [-1.4, 1], [1.4, 1], { c: "gold" }); L.seg("t2", [-1.4, -1], [1.4, -1], { c: "gold" });
    L.seg("r1", O0, [0, 1], { c: "mint", hidden: true }); L.seg("r2", O0, [0, -1], { c: "mint", hidden: true });
    L.right("r1r", [0, 1], O0, [1, 1], { hidden: true }); L.right("r2r", [0, -1], O0, [1, -1], { hidden: true });
    L.pt("O", O0); L.pt("A", [0, 1]); L.pt("B", [0, -1]);
    L.len("lr", O0, [0, 1], cm(val(v, "r")), { c: "mint", side: -1, hidden: true });
    L.len("ld", [1.25, -1], [1.25, 1], cm(num(d)), { c: "coral", hidden: true, side: -1 });
    L.question = [T`Two parallel tangents are drawn to a circle of radius ${val(v, "r")} cm.`, T`Find the distance between them.`];
    L.chips = [T`Tangent theorem`];
    read(L, `OA = OB = ${val(v, "r")} cm`, T`The two tangents are parallel and touch the circle at A and B.`, ["t1", "t2"]);
    L.beat({ kind: "theorem", title: T`Join the centre to both points`, m: [`∠OAT = ∠OBT = 90°`, `A − O − B`], r: T`tangent theorem`, w: T`Each radius is perpendicular to its tangent. The tangents are parallel, so both radii lie on one straight line.`, on: ["r1", "r2", "r1r", "r2r", "lr"], hot: ["r1", "r2"] });
    L.beat({ title: T`Add the two radii`, key: true, m: [`AB = OA + OB`, `= ${num(r)} + ${num(r)} = ${num(d)} cm`], w: T`The distance between the tangents is the diameter of the circle.`, on: ["ld"], hot: ["ld"] });
    L.answers.push(T`Distance between the tangents` + ` = ${num(d)} cm`);
    done(L, ["ld"]);
    L.check("diameter", dist([0, r], [0, -r]), d);
  }
});

/* ---------- touching circles, when the question does not say which way ---------- */
def({
  id: "touching-both", chapter, name: T`Distance between touching circles, both cases`,
  fields: [F("r1", T`Radius of the first circle (cm)`, 5.5), F("r2", T`Radius of the second circle (cm)`, 3.3), Nm("a", T`1st centre name`, "A"), Nm("b", T`2nd centre name`, "B")],
  build(L, v) {
    const { a: A, b: B, r1, r2 } = v, sum = round(r1 + r2), diff = round(Math.abs(r1 - r2)), big = Math.max(r1, r2), small = Math.max(0.3, Math.min(0.8, Math.min(r1, r2) / big));
    L.notToScale = !near(small, Math.min(r1, r2) / big);
    const gap = 1 + small + 0.5, o1 = [0, 0], e = [1 + small, 0], o2 = [gap + 1 + small, 0], i = [o2[0] + 1 - small, 0];
    L.circle("c1", o1, 1, { c: "circle" }); L.circle("c2", e, small, { c: "violet" });
    L.circle("c3", o2, 1, { c: "circle", hidden: true }); L.circle("c4", i, small, { c: "violet", hidden: true });
    L.seg("s1", o1, e, { c: "gold" }); L.seg("s2", o2, i, { c: "mint", hidden: true });
    L.pt(A, o1); L.pt(B, e);
    L.pt(A, o2, { id: "p2" + A, hidden: true }); L.pt(B, i, { id: "p2" + B, hidden: true });
    L.len("l1", o1, e, cm(num(sum)), { c: "gold", side: -1, hidden: true }); L.len("l2", o2, i, cm(num(diff)), { c: "mint", side: -1, hidden: true });
    L.question = [T`Two circles of radii ${val(v, "r1")} cm and ${val(v, "r2")} cm touch each other.`, T`Find the distance between their centres.`];
    L.chips = [T`Theorem of touching circles`];
    read(L, T`radius ${val(v, "r1")} cm and ${val(v, "r2")} cm`, T`The question does not say how they touch, so both ways are possible.`, ["c1", "c2"]);
    L.beat({ kind: "theorem", title: T`Touching externally`, key: true, m: [`${A + B} = ${val(v, "r1")} + ${val(v, "r2")} = ${num(sum)} cm`], r: T`theorem of touching circles`, w: T`Outside each other, the radii add up.`, on: ["l1"], hot: ["s1", "l1"] });
    if (diff > 0) {
      L.beat({ kind: "theorem", title: T`Touching internally`, key: true, m: [`${A + B} = ${num(big)} − ${num(Math.min(r1, r2))} = ${num(diff)} cm`], r: T`theorem of touching circles`, w: T`One inside the other, the radii are subtracted.`, on: ["c3", "c4", "s2", "p2" + A, "p2" + B, "l2"], hot: ["s2", "l2"] });
      L.answers.push(`${A + B} = ${num(sum)} cm ${T`(externally)`}`, `${A + B} = ${num(diff)} cm ${T`(internally)`}`);
    } else L.answers.push(`${A + B} = ${num(sum)} cm`);
    done(L);
    L.check("external", e[0] - o1[0], 1 + small); L.check("internal", i[0] - o2[0], 1 - small);
  }
});

/* ---------- common tangent of two circles touching externally ---------- */
def({
  id: "common-tangent", chapter, name: T`Common tangent of two touching circles`,
  fields: [F("r1", T`Radius of the first circle (cm)`, 4), F("r2", T`Radius of the second circle (cm)`, 6), Nm("a", T`1st centre name`, "A"), Nm("b", T`2nd centre name`, "B"), Nm("c", T`Point of contact on the 1st circle`, "C"), Nm("d", T`Point of contact on the 2nd circle`, "D"), Nm("e", T`Point where they touch`, "E"), Nm("m", T`Foot of the perpendicular`, "M")],
  build(L, v) {
    const { a: A, b: B, c: C, d: D, e: E, m: M } = v, r1 = v.r1, r2 = v.r2;
    const big = Math.max(r1, r2), small = Math.max(Math.min(r1, r2) / big, 0.3), R = r1 >= r2 ? 1 : small, s = r1 >= r2 ? small : 1;
    L.notToScale = !near(R / s, r1 / r2);
    const len = 2 * Math.sqrt(R * s), a = [0, R], b = [len, s], c = [0, 0], d = [len, 0];
    const flip = R < s, m = flip ? [len, R] : [0, s], e = add(a, mul(unit(sub(b, a)), R));
    L.circle("c1", a, R, { c: "circle" }); L.circle("c2", b, s, { c: "violet" });
    L.seg("l", [-0.5 * R, 0], [len + 0.5 * s, 0]); L.seg("CD", c, d, { c: "gold" });
    L.seg("AB", a, b, { c: "faint", dash: true, hidden: true });
    L.seg("AC", a, c, { c: "mint", hidden: true }); L.seg("BD", b, d, { c: "coral", hidden: true });
    L.seg("BM", flip ? a : b, m, { c: "helper", dash: true, hidden: true });
    L.right("rC", c, a, d, { hidden: true }); L.right("rD", d, b, c, { hidden: true });
    L.right("rM", m, flip ? b : a, flip ? a : b, { hidden: true });
    L.pt(A, a); L.pt(B, b); L.pt(C, c); L.pt(D, d); L.pt(E, e); L.pt(M, m, { hidden: true });
    L.len("l1", a, c, cm(val(v, "r1")), { c: "mint", side: -1, hidden: true });
    L.len("l2", b, d, cm(val(v, "r2")), { c: "coral", side: 1, hidden: true });
    const sum = round(r1 + r2), diff = round(Math.abs(r1 - r2)), n = round(4 * r1 * r2), root = rootOf(n, "cm");
    L.len("lx", c, d, cm(root.s.exact ? num(root.value) : root.s.text), { c: "gold", side: 1, hidden: true });
    const [P, Q] = flip ? [B, A] : [A, B];
    L.question = [T`Circles with centres ${A} and ${B} touch each other externally at ${E}. A common tangent touches them at ${C} and ${D}.`, T`Their radii are ${val(v, "r1")} cm and ${val(v, "r2")} cm.`, T`Find ${C + D}.`];
    L.chips = [T`Theorem of touching circles`, T`Tangent theorem`, T`Pythagoras theorem`];
    read(L, [`${A + C} = ${val(v, "r1")} cm`, `${B + D} = ${val(v, "r2")} cm`], T`${C + D} is the part of the common tangent between the two points of contact.`, ["c1", "c2", "CD"]);
    L.beat({ kind: "theorem", title: T`Join the centres`, m: [`${A} − ${E} − ${B}`, `${A + B} = ${A + E} + ${E + B} = ${num(r1)} + ${num(r2)} = ${num(sum)} cm`], r: T`theorem of touching circles`, w: T`The point of contact lies on the line joining the centres.`, on: ["AB"], hot: ["AB"] });
    L.beat({ kind: "theorem", title: T`Radii to the points of contact`, m: `∠${A + C + D} = ∠${B + D + C} = 90°`, r: T`tangent theorem`, w: T`Each radius is perpendicular to the tangent.`, on: ["AC", "BD", "rC", "rD", "l1", "l2"], hot: ["AC", "BD"] });
    if (diff > 1e-9) {
      L.beat({ kind: "helper", head: T`Draw a helper line`, title: T`Draw ${Q + M} ⟂ ${P}${flip ? D : C}`, m: [`□${M + C + D + Q} ${T`is a rectangle`}`, `${M + Q} = ${C + D}`, `${P + M} = ${num(Math.max(r1, r2))} − ${num(Math.min(r1, r2))} = ${num(diff)} cm`], w: T`It has three right angles, so it is a rectangle and its opposite sides are equal.`, on: ["BM", "p" + M, "rM"], hot: ["BM"] });
      L.beat({ title: T`Use Pythagoras theorem in Δ${P + M + Q}`, key: true, m: [`${M + Q}² = ${A + B}² − ${P + M}²`, `= ${num(sum)}² − ${num(diff)}² = ${num(n)}`, ...rootLines(C + D, root)], r: T`Pythagoras theorem`, w: T`The line joining the centres is the hypotenuse.`, on: ["lx"], hot: ["lx"] });
    } else {
      L.beat({ title: T`The radii are equal`, key: true, m: `${C + D} = ${A + B} = ${num(sum)} cm`, w: T`With equal radii the figure between the centres and the points of contact is a rectangle.`, on: ["lx"], hot: ["lx"] });
    }
    L.answers.push(`${C + D} = ${root.short}`);
    done(L, ["lx"]);
    L.check("length", dist([0, r1], [2 * Math.sqrt(r1 * r2), r2]), r1 + r2);
  }
});

/* ---------- a line through the point where two circles touch ---------- */
def({
  id: "touch-line", chapter, name: T`A line through the point of contact of two circles`,
  fields: [F("x", T`∠{p}{a}{r} in degrees`, 35, { max: 90 }), Nm("p", T`1st centre name`, "P"), Nm("q", T`2nd centre name`, "Q"), Nm("r", T`Point of contact`, "R"), Nm("a", T`Point on the 1st circle`, "A"), Nm("b", T`Point on the 2nd circle`, "B")],
  build(L, v) {
    const { p: P, q: Q, r: R, a: A, b: B } = v, x = v.x;
    if (!(x < 90)) L.wrong(T`The base angle of an isosceles triangle is less than 90°.`);
    const s = Math.min(70, Math.max(18, x));
    L.notToScale = !near(s, x);
    const p = [-1.15, 0], q = [0.85, 0], r = [0, 0], r1 = 1.15, r2 = 0.85;
    const along = polar(r, 1, 180 - s), a = mul(along, 2 * r1 * Math.cos(s * Math.PI / 180)), b = mul(along, -2 * r2 * Math.cos(s * Math.PI / 180));
    L.circle("c1", p, r1, { c: "circle" }); L.circle("c2", q, r2, { c: "violet" });
    L.seg("AB", a, b); L.seg("PQ", p, q, { c: "faint", dash: true, hidden: true });
    L.seg("PA", p, a, { c: "mint" }); L.seg("PR", p, r, { c: "mint", hidden: true }); L.seg("QR", q, r, { c: "coral", hidden: true }); L.seg("QB", q, b, { c: "coral" });
    L.ang("aA", a, p, r, deg(x), { c: "gold", radius: 0.3 });
    L.ang("aR1", r, p, a, deg(x), { c: "gold", radius: 0.26, hidden: true });
    L.ang("aR2", r, q, b, deg(x), { c: "gold", radius: 0.26, hidden: true });
    L.ang("aB", b, q, r, deg(x), { c: "gold", radius: 0.26, hidden: true });
    L.ang("aQ", q, r, b, deg(180 - 2 * x), { c: "mint", radius: 0.24, hidden: true });
    L.pt(P, p); L.pt(Q, q); L.pt(R, r); L.pt(A, a); L.pt(B, b);
    const PAR = `∠${P + A + R}`, PRA = `∠${P + R + A}`, QRB = `∠${Q + R + B}`, QBR = `∠${Q + B + R}`, RQB = `∠${R + Q + B}`, APR = `∠${A + P + R}`;
    L.question = [T`Circles with centres ${P} and ${Q} touch each other externally at ${R}. A line through ${R} meets the circles again at ${A} and ${B}.`, `${PAR} = ${deg(x)}`, T`Find ${RQB}.`];
    L.chips = [T`Theorem of touching circles`, T`Isosceles triangle theorem`];
    read(L, `${PAR} = ${deg(x)}`, T`One line passes through the point where the circles touch.`, ["AB", "aA"]);
    L.beat({ kind: "theorem", title: T`The centres and ${R} are in one line`, m: `${P} − ${R} − ${Q}`, r: T`theorem of touching circles`, w: T`The point of contact lies on the line joining the centres.`, on: ["PQ", "PR", "QR"], hot: ["PQ"] });
    L.beat({ title: T`First triangle`, m: [`${P + A} = ${P + R}`, `${PRA} = ${PAR} = ${deg(x)}`], r: T`radii; isosceles triangle theorem`, w: T`Two sides are radii, so the two base angles are equal.`, on: ["aR1"], hot: ["PA", "PR", "aR1"] });
    L.beat({ title: T`Cross over at ${R}`, m: `${QRB} = ${PRA} = ${deg(x)}`, r: T`vertically opposite angles`, w: T`Two straight lines cross at the point of contact.`, on: ["aR2"], hot: ["aR1", "aR2"] });
    L.beat({ title: T`Second triangle`, m: [`${Q + R} = ${Q + B}`, `${QBR} = ${QRB} = ${deg(x)}`, `${RQB} = 180° − 2 × ${deg(x)} = ${deg(180 - 2 * x)}`], key: true, r: T`isosceles triangle theorem; angle sum of a triangle`, w: T`The three angles of a triangle add up to 180°.`, on: ["aB", "aQ"], hot: ["aQ", "aB"] });
    L.answers.push(`${RQB} = ${deg(180 - 2 * x)}`);
    L.beat({ title: T`The two radii are parallel`, m: [`${PAR} = ${QBR}`, `∴ ${P + A} ∥ ${Q + B}`], r: T`alternate angles test`, w: T`The alternate angles made by the line are equal.`, hot: ["PA", "QB"] });
    done(L, ["aQ"]);
    L.check("A on circle", dist(a, p), r1); L.check("B on circle", dist(b, q), r2);
    L.check("angle", angleAt(q, r, b), 180 - 2 * s);
  }
});

/* ---------- a circle cut into arcs ---------- */
def({
  id: "arc-sum", chapter, name: T`Arcs that together make the circle`,
  fields: [F("z", T`∠{e}{c}{f} in degrees`, 70, { max: 359 }), F("y", T`m(arc {d}{g}{f}) in degrees`, 200, { max: 359 }), Nm("c", T`Centre name`, "C"), Nm("d", T`1st point`, "D"), Nm("e", T`2nd point`, "E"), Nm("f", T`3rd point`, "F"), Nm("g", T`4th point`, "G")],
  build(L, v) {
    const { c: C, d: D, e: E, f: Fn, g: Gn } = v, z = v.z, y = v.y, x = 360 - y - z;
    if (!(x > 1e-9)) L.wrong(T`The arcs ${E + Fn} and ${D + Gn + Fn} together must be less than 360°.`);
    const sz = Math.min(160, Math.max(30, z)), sx = Math.min(160, Math.max(30, x)), sy = 360 - sz - sx;
    L.notToScale = !near(sz, z) || !near(sx, x);
    const o = O0, f = polar(o, 1, 0), e = polar(o, 1, sz), d = polar(o, 1, sz + sx), gg = polar(o, 1, sz + sx + sy / 2);
    L.circle("circle", o, 1, { c: "circle" });
    L.arc("big", o, 1, sz + sx, 360, { c: "violet", wide: true });
    L.arc("ef", o, 1, 0, sz, { c: "gold", wide: true, hidden: true });
    L.arc("de", o, 1, sz, sz + sx, { c: "mint", wide: true, hidden: true });
    L.seg("CE", o, e, { c: "gold" }); L.seg("CF", o, f, { c: "gold" });
    L.ang("aC", o, f, e, deg(z), { c: "gold", radius: 0.25 });
    L.txt("ly", polar(o, 1.24, sz + sx + sy / 2 + 25), deg(y), { c: "violet" });
    L.txt("lx", polar(o, 1.22, sz + sx / 2), deg(x), { c: "mint", hidden: true });
    L.pt(C, o); L.pt(D, d); L.pt(E, e); L.pt(Fn, f); L.pt(Gn, gg);
    const EF = `m(arc ${E + Fn})`, DGF = `m(arc ${D + Gn + Fn})`, DE = `m(arc ${D + E})`, DEF = `m(arc ${D + E + Fn})`;
    L.question = [T`${D}, ${E}, ${Fn} and ${Gn} are points on a circle with centre ${C}.`, `∠${E + C + Fn} = ${deg(z)}, ${DGF} = ${deg(y)}`, T`Find ${DE} and ${DEF}.`];
    L.chips = [T`Measure of an arc`, T`Arc addition property`];
    read(L, [`∠${E + C + Fn} = ${deg(z)}`, `${DGF} = ${deg(y)}`], T`The points split the circle into arcs.`, ["big", "aC"]);
    L.beat({ kind: "theorem", title: T`Arc ${E + Fn}`, m: `${EF} = ∠${E + C + Fn} = ${deg(z)}`, r: T`measure of an arc`, w: T`The measure of a minor arc is the measure of its central angle.`, on: ["ef"], hot: ["ef", "aC"] });
    L.beat({ title: T`Find ${DE}`, key: true, m: [`${DE} + ${EF} + ${DGF} = 360°`, `${DE} = 360° − ${deg(y)} − ${deg(z)} = ${deg(x)}`], r: T`a full circle is 360°`, w: T`The three arcs together make the whole circle.`, on: ["de", "lx"], hot: ["de"] });
    L.beat({ title: T`Find ${DEF}`, key: true, m: [`${DEF} = ${DE} + ${EF}`, `= ${deg(x)} + ${deg(z)} = ${deg(x + z)}`], r: T`arc addition property`, w: T`Two arcs that meet at one point add up.`, hot: ["de", "ef"] });
    L.answers.push(`${DE} = ${deg(x)}`, `${DEF} = ${deg(x + z)}`);
    done(L, ["de", "ef"]);
    L.check("whole circle", x + y + z, 360); L.check("central", angleAt(o, e, f), sz);
  }
});

/* ---------- a chord as long as the radius ---------- */
def({
  id: "chord-radius", chapter, name: T`Chord equal to the radius`,
  fields: [Nm("o", T`Centre name`, "O"), Nm("ab", T`Chord name`, "AB"), Nm("c", T`Point on the major arc`, "C")],
  build(L, v) {
    const O = v.o, [A, B] = v.ab, C = v.c, o = O0, a = polar(o, 1, 240), b = polar(o, 1, 300), c = polar(o, 1, 100);
    L.circle("circle", o, 1, { c: "circle" });
    L.arc("minor", o, 1, 240, 300, { c: "gold", wide: true, hidden: true }); L.arc("major", o, 1, 300, 240, { c: "violet", wide: true, hidden: true });
    L.seg("AB", a, b, { c: "coral" }); L.seg("OA", o, a, { c: "mint", hidden: true }); L.seg("OB", o, b, { c: "mint", hidden: true });
    L.seg("CA", c, a, { c: "helper", dash: true, hidden: true }); L.seg("CB", c, b, { c: "helper", dash: true, hidden: true });
    L.ang("aO", o, a, b, "60°", { hidden: true, c: "mint", radius: 0.25 });
    L.ang("aC", c, a, b, "30°", { hidden: true, c: "gold", radius: 0.36 });
    L.txt("lm", polar(o, 1.22, 270), "60°", { hidden: true, c: "gold" }); L.txt("lM", polar(o, 1.22, 40), "300°", { hidden: true, c: "violet" });
    L.pt(O, o); L.pt(A, a); L.pt(B, b); L.pt(C, c);
    const AOB = `∠${A + O + B}`, ACB = `∠${A + C + B}`, minor = `m(arc ${A + B})`, major = `m(arc ${A + C + B})`;
    L.question = [T`In a circle with centre ${O}, chord ${A + B} is as long as the radius. ${C} is a point on the major arc.`, T`Find ${AOB}, ${ACB}, ${minor} and ${major}.`];
    L.chips = [T`Equilateral triangle`, T`Inscribed angle theorem`];
    read(L, `${A + B} = ${O + A} = ${O + B}`, T`The chord is as long as the radius.`, ["AB"]);
    L.beat({ kind: "helper", head: T`Draw helper lines`, title: T`Join ${O + A} and ${O + B}`, m: [`Δ${O + A + B} ${T`is equilateral`}`, `${AOB} = 60°`], r: T`all sides are equal`, w: T`All three sides are equal to the radius, so every angle is 60°.`, on: ["OA", "OB", "aO"], hot: ["OA", "OB", "AB"] });
    L.beat({ kind: "theorem", title: T`The minor arc`, key: true, m: `${minor} = ${AOB} = 60°`, r: T`measure of an arc`, w: T`The measure of a minor arc is the measure of its central angle.`, on: ["minor", "lm"], hot: ["minor", "aO"] });
    L.beat({ title: T`The major arc`, key: true, m: `${major} = 360° − 60° = 300°`, r: T`a full circle is 360°`, w: T`Whatever is not in the minor arc is in the major arc.`, on: ["major", "lM"], hot: ["major"] });
    L.beat({ kind: "theorem", title: T`The angle at ${C}`, key: true, m: `${ACB} = ½ ${minor} = 30°`, r: T`inscribed angle theorem`, w: T`${C} is on the major arc. Its angle stands on the minor arc and is half of it.`, on: ["CA", "CB", "aC"], hot: ["aC", "minor"] });
    L.answers.push(`${AOB} = 60°`, `${ACB} = 30°`, `${minor} = 60°`, `${major} = 300°`);
    done(L, ["aO", "aC"]);
    L.check("equal chord", dist(a, b), 1); L.check("angle at C", angleAt(c, a, b), 30);
  }
});

/* ---------- cyclic quadrilateral with two equal sides ---------- */
def({
  id: "cyclic-iso", chapter, name: T`Cyclic quadrilateral with two equal sides`,
  fields: [F("x", T`∠{names4} in degrees`, 110, { max: 179 }), Nm("names", T`Quadrilateral`, "PQRS")],
  build(L, v) {
    const [P, Q, R, Sn] = v.names, x = v.x;
    if (!(x < 180)) L.wrong(T`Every angle of a cyclic quadrilateral is less than 180°.`);
    const s = Math.min(145, Math.max(35, x));
    L.notToScale = !near(s, x);
    const o = O0, q = polar(o, 1, 90), p = polar(o, 1, 90 + s), r = polar(o, 1, 90 - s), sd = polar(o, 1, 270);
    L.circle("circle", o, 1, { c: "circle" });
    L.arc("qr", o, 1, 90 - s, 90, { c: "gold", wide: true, hidden: true }); L.arc("pq", o, 1, 90, 90 + s, { c: "gold", wide: true, hidden: true });
    L.seg("PQ", p, q, { c: "coral" }); L.seg("QR", q, r, { c: "coral" }); L.seg("RS", r, sd); L.seg("SP", sd, p);
    L.seg("PR", p, r, { c: "helper", dash: true, hidden: true });
    L.tick("t1", p, q, 1, { c: "coral" }); L.tick("t2", q, r, 1, { c: "coral" });
    L.ang("aS", sd, p, r, deg(x), { c: "gold", radius: 0.3 });
    L.ang("aQ", q, p, r, deg(180 - x), { c: "mint", radius: 0.24, hidden: true });
    L.ang("aR", r, p, q, deg(x / 2), { c: "coral", radius: 0.3, hidden: true });
    L.txt("lpq", polar(o, 1.24, 90 + s / 2), deg(x), { c: "gold", hidden: true }); L.txt("lqr", polar(o, 1.24, 90 - s / 2), deg(x), { c: "gold", hidden: true });
    L.pt(P, p); L.pt(Q, q); L.pt(R, r); L.pt(Sn, sd);
    const PSR = `∠${P + Sn + R}`, PQR = `∠${P + Q + R}`, PRQ = `∠${P + R + Q}`, arcPQR = `m(arc ${P + Q + R})`, arcQR = `m(arc ${Q + R})`;
    L.question = [T`□${v.names} is cyclic, side ${P + Q} ≅ side ${R + Q} and ${PSR} = ${deg(x)}.`, T`Find ${PQR}, ${arcPQR}, ${arcQR} and ${PRQ}.`];
    L.chips = [T`Cyclic quadrilateral theorem`, T`Inscribed angle theorem`];
    read(L, [`${P + Q} ≅ ${R + Q}`, `${PSR} = ${deg(x)}`], T`All four corners lie on the circle.`, ["aS", "t1", "t2"]);
    L.beat({ kind: "theorem", title: T`Opposite angles`, key: true, m: [`${PQR} + ${PSR} = 180°`, `${PQR} = 180° − ${deg(x)} = ${deg(180 - x)}`], r: T`cyclic quadrilateral theorem`, w: T`Opposite angles of a cyclic quadrilateral are supplementary.`, on: ["aQ"], hot: ["aQ", "aS"] });
    L.beat({ kind: "theorem", title: T`Arc ${P + Q + R}`, key: true, m: `${arcPQR} = 2 × ${PSR} = 2 × ${deg(x)} = ${deg(2 * x)}`, r: T`inscribed angle theorem`, w: T`The angle at ${Sn} stands on arc ${P + Q + R}, so the arc is twice the angle.`, on: ["pq", "qr"], hot: ["pq", "qr", "aS"] });
    L.beat({ title: T`Equal chords cut equal arcs`, key: true, m: [`${arcQR} = m(arc ${P + Q})`, `${arcQR} = ½ × ${deg(2 * x)} = ${deg(x)}`], r: T`equal chords, equal arcs`, w: T`The two equal sides are chords, so their arcs are equal.`, on: ["lpq", "lqr"], hot: ["qr", "pq"] });
    L.beat({ kind: "theorem", title: T`Find ${PRQ}`, key: true, m: `${PRQ} = ½ m(arc ${P + Q}) = ${deg(x / 2)}`, r: T`inscribed angle theorem`, w: T`The angle at ${R} stands on arc ${P + Q}.`, on: ["PR", "aR"], hot: ["aR", "pq"] });
    L.answers.push(`${PQR} = ${deg(180 - x)}`, `${arcPQR} = ${deg(2 * x)}`, `${arcQR} = ${deg(x)}`, `${PRQ} = ${deg(x / 2)}`);
    done(L, ["aQ", "aR"]);
    L.check("equal sides", dist(p, q), dist(q, r)); L.check("opposite", angleAt(q, p, r) + angleAt(sd, p, r), 180);
  }
});

/* ---------- how many tangents can be drawn from a point ---------- */
def({
  id: "tangent-count", chapter, name: T`Number of tangents through a point`,
  fields: [S("at", T`The point is`, "out", [["out", T`outside the circle`], ["on", T`on the circle`], ["in", T`inside the circle`]])],
  build(L, v) {
    const n = { out: 2, on: 1, in: 0 }[v.at], p = { out: [2.4, 0], on: [1.3, 0], in: [0.5, 0] }[v.at], r = 1.3;
    L.circle("c", [0, 0], r, { c: "circle" });
    const lines = [];
    if (v.at === "on") { L.seg("t1", [r, -1.5], [r, 1.5], { c: "gold", hidden: true }); lines.push("t1"); L.seg("op", [0, 0], p, { c: "mint" }); }
    if (v.at === "out") {
      const a = Math.acos(r / p[0]);
      [1, -1].forEach((sign, i) => {
        const t = [r * Math.cos(a), sign * r * Math.sin(a)], along = [p[0] + 1.3 * (t[0] - p[0]), p[1] + 1.3 * (t[1] - p[1])];
        L.seg("t" + (i + 1), p, along, { c: "gold", hidden: true }); lines.push("t" + (i + 1));
        L.check("tangent " + i, t[0] * (t[0] - p[0]) + t[1] * (t[1] - p[1]), 0);
      });
    }
    L.pt("O", [0, 0]); L.pt("P", p);
    const text = { out: T`outside the circle`, on: T`on the circle`, in: T`inside the circle` }[v.at];
    L.question = [T`Point P is ${text}.`, T`How many tangents to the circle can be drawn through it?`];
    L.chips = [T`Tangent`];
    read(L, T`Point P is ${text}`, T`A tangent meets the circle in exactly one point.`, ["c"]);
    if (n) L.beat({ title: T`Draw the tangents`, key: true, m: n === 1 ? T`only 1 tangent` : T`2 tangents`, w: n === 1 ? T`Only the line at right angles to the radius at P touches the circle.` : T`One tangent touches the circle on each side.`, on: lines, hot: lines });
    else L.beat({ title: T`No tangent passes through it`, key: true, m: T`0 tangents`, w: T`Every line through a point inside the circle cuts it in two points.` });
    L.answers.push(T`Number of tangents` + ` = ${n}`);
    done(L);
    L.check("count", lines.length, n);
  }
});

/* ---------- how many common tangents ---------- */
const COUNT = { sep: 4, ext: 3, cut: 2, int: 1, in: 0 };
def({
  id: "common-count", chapter, name: T`Number of common tangents of two circles`,
  fields: [S("kind", T`The two circles`, "ext", [["sep", T`Are apart from each other`], ["ext", T`Touch externally`], ["cut", T`Cross at two points`], ["int", T`Touch internally`], ["in", T`One lies inside the other`]])],
  build(L, v) {
    const k = v.kind, n = COUNT[k], R = 1, r = 0.55;
    const d = { sep: 2.3, ext: R + r, cut: 1.15, int: R - r, in: 0.12 }[k], a = [0, 0], b = [d, 0];
    L.circle("c1", a, R, { c: "circle" }); L.circle("c2", b, r, { c: "violet" });
    const lines = [];
    const tangent = (sign, inner, id) => { // the line x·cos + y·sin = R that also touches the second circle
      const c = (R - (inner ? -r : r)) / d, phi = Math.acos(Math.max(-1, Math.min(1, c))) * sign;
      const nrm = [Math.cos(phi), Math.sin(phi)], p = mul(nrm, R), dir = [-nrm[1], nrm[0]], along = (b[0] - p[0]) * dir[0] + (b[1] - p[1]) * dir[1];
      L.seg(id, add(p, mul(dir, Math.min(0, along) - 0.6)), add(p, mul(dir, Math.max(0, along) + 0.6)), { c: "gold", hidden: true });
      lines.push({ id, p, dir });
    };
    if (n >= 2) { tangent(1, false, "u1"); tangent(-1, false, "u2"); }
    if (k === "sep") { tangent(1, true, "i1"); tangent(-1, true, "i2"); }
    if (k === "ext" || k === "int") { L.seg("i1", [R, -1.1], [R, 1.1], { c: "coral", hidden: true }); lines.push({ id: "i1", p: [R, 0], dir: [0, 1] }); }
    L.pt("A", a); L.pt("B", b);
    const text = { sep: T`apart from each other`, ext: T`touching externally`, cut: T`crossing at two points`, int: T`touching internally`, in: T`with one inside the other` }[k];
    L.question = [T`Two circles are ${text}.`, T`How many common tangents can be drawn to them?`];
    L.chips = [T`Common tangent`];
    read(L, T`Two circles, ${text}`, T`A common tangent touches both circles.`, ["c1", "c2"]);
    if (n) L.beat({ title: T`Draw every line that touches both`, key: true, m: T`${n} such lines can be drawn`, w: k === "sep" ? T`Two lines pass outside both circles and two cross between them.` : k === "ext" ? T`Two lines pass outside both circles, and one passes through the point of contact.` : k === "cut" ? T`Only the two outer lines touch both circles.` : T`Only the line at the point of contact touches both circles.`, on: lines.map(l => l.id), hot: lines.map(l => l.id) });
    else L.beat({ title: T`No line can touch both`, key: true, m: T`0 common tangents`, w: T`Any line touching the inner circle cuts the outer circle.` });
    L.answers.push(T`Number of common tangents` + ` = ${n}`);
    done(L);
    L.check("count", lines.length, n);
    for (const l of lines) {
      const gap = c => Math.abs((c[0] - l.p[0]) * -l.dir[1] + (c[1] - l.p[1]) * l.dir[0]);
      L.check("touches first " + l.id, gap(a), R); L.check("touches second " + l.id, gap(b), r);
    }
  }
});

/* ---------- each circle passes through the other's centre ---------- */
def({
  id: "circles-through", chapter, name: T`Two circles through each other's centres`,
  fields: [F("d", T`Distance between the centres (cm)`, 12), Nm("a", T`1st centre name`, "A"), Nm("b", T`2nd centre name`, "B")],
  build(L, v) {
    const { a: A, b: B } = v, a = [0, 0], b = [1, 0];
    L.circle("c1", a, 1, { c: "circle" }); L.circle("c2", b, 1, { c: "violet" });
    L.seg("AB", a, b, { c: "gold" }); L.pt(A, a); L.pt(B, b);
    L.len("ld", a, b, cm(val(v, "d")), { c: "gold", side: -1 });
    L.question = [T`Two circles with centres ${A} and ${B} cross each other so that each passes through the centre of the other. ${A + B} = ${val(v, "d")} cm.`, T`Find the radius of each circle.`];
    L.chips = [T`Radius of a circle`];
    read(L, `${A + B} = ${val(v, "d")} cm`, T`Each circle passes through the other centre.`, ["AB"]);
    L.beat({ title: T`The distance is a radius`, key: true, m: [T`${B} lies on the circle with centre ${A}, so radius = ${A + B}`, T`${A} lies on the circle with centre ${B}, so radius = ${B + A}`, T`radius` + ` = ${val(v, "d")} cm`], w: T`A segment from the centre to any point on the circle is a radius.`, hot: ["c1", "c2", "ld"] });
    L.answers.push(T`radius` + ` = ${val(v, "d")} cm`);
    done(L, ["ld"]);
    L.check("on circle", dist(a, b), 1);
  }
});

/* ---------- a circle inside a parallelogram ---------- */
def({
  id: "circle-parallelogram", chapter, name: T`Circle touching all sides of a parallelogram`,
  fields: [
    S("find", T`Find`, "side", [["side", T`The other side`], ["type", T`The kind of parallelogram`]]),
    F("ae", T`Length {a}{e} (cm)`, 4.5, { show: v => v.find === "side" }), F("eb", T`Length {e}{b} (cm)`, 5.5, { show: v => v.find === "side" }),
    Nm("names", T`Parallelogram`, "ABCD"), Nm("points", T`Points of contact`, "EFGH")
  ],
  build(L, v) {
    const [A, B, C, D] = v.names, [E, Fn, Gn, H] = v.points;
    /* a rhombus round the unit circle */
    const half = 34, a = [-1 / Math.sin(half * Math.PI / 180), 0], b = [0, -1 / Math.cos(half * Math.PI / 180)], c = mul(a, -1), d = mul(b, -1);
    const e = foot(O0, a, b), f = foot(O0, b, c), g_ = foot(O0, c, d), h = foot(O0, d, a);
    L.circle("circle", O0, 1, { c: "circle" });
    L.seg("AB", a, b); L.seg("BC", b, c); L.seg("CD", c, d); L.seg("DA", d, a);
    L.pt(A, a); L.pt(B, b); L.pt(C, c); L.pt(D, d);
    L.pt(E, e); L.pt(Fn, f); L.pt(Gn, g_); L.pt(H, h);
    const side = v.find === "side", total = side ? round(v.ae + v.eb) : null;
    if (side) { L.len("l1", a, e, val(v, "ae"), { c: "gold" }); L.len("l2", e, b, val(v, "eb"), { c: "mint" }); L.len("lx", d, a, cm(num(total)), { c: "coral", hidden: true }); }
    L.question = [T`A circle touches all four sides of parallelogram ${v.names}, at ${E} on ${A + B}, ${Fn} on ${B + C}, ${Gn} on ${C + D} and ${H} on ${D + A}.`, ...(side ? [`${A + E} = ${val(v, "ae")} cm, ${E + B} = ${val(v, "eb")} cm`, T`Find ${A + D}.`] : [T`What kind of parallelogram is it?`])];
    L.chips = [T`Tangent segment theorem`, T`Rhombus`];
    read(L, side ? [`${A + E} = ${val(v, "ae")} cm`, `${E + B} = ${val(v, "eb")} cm`] : T`${v.names} is a parallelogram round a circle`, T`Every side of the parallelogram is a tangent.`, ["circle"]);
    L.beat({ kind: "theorem", title: T`Tangent segments are equal`, m: [`${A + E} = ${A + H}, ${B + E} = ${B + Fn}`, `${C + Gn} = ${C + Fn}, ${D + Gn} = ${D + H}`], r: T`tangent segment theorem`, w: T`From each corner, the two tangent segments to the circle have the same length.`, hot: ["AB", "BC", "CD", "DA"] });
    L.beat({ title: T`Add all four`, m: [`(${A + E} + ${E + B}) + (${C + Gn} + ${Gn + D}) = (${A + H} + ${H + D}) + (${B + Fn} + ${Fn + C})`, `${A + B} + ${C + D} = ${A + D} + ${B + C}`], w: T`The pieces on each side add up to the whole side.`, hot: ["AB", "CD"] });
    L.beat({ title: T`Opposite sides are equal`, key: true, m: [`${A + B} = ${C + D}, ${A + D} = ${B + C}`, `2 ${A + B} = 2 ${A + D}`, `∴ ${A + B} = ${A + D}`], r: T`sides of a parallelogram`, w: T`Two adjacent sides are equal, so all four sides are equal.`, hot: ["AB", "DA"] });
    if (side) {
      L.beat({ title: T`Find ${A + D}`, key: true, m: [`${A + B} = ${A + E} + ${E + B} = ${val(v, "ae")} + ${val(v, "eb")} = ${num(total)}`, `${A + D} = ${A + B} = ${num(total)} cm`], w: T`The parallelogram is a rhombus, so the other side has the same length.`, on: ["lx"], hot: ["lx"] });
      L.answers.push(`${A + D} = ${num(total)} cm`);
    }
    L.answers.push(T`${v.names} is a rhombus`);
    done(L, ["AB", "DA"]);
    L.check("touches", dist(e, O0), 1); L.check("equal tangents", dist(a, e), dist(a, h)); L.check("sides", dist(a, b), dist(b, c));
  }
});

/* ---------- cyclic quadrilateral with a relation between opposite angles ---------- */
def({
  id: "cyclic-ratio", chapter, name: T`Opposite angles of a cyclic quadrilateral in a ratio`,
  fields: [F("m", T`How many times ∠{v1}`, 2, { max: 100 }), F("n", T`equals how many times ∠{v2}`, 3, { max: 100 }), S("find", T`Find`, "c", [["c", T`The second angle`], ["a", T`The first angle`], ["both", T`Both angles`]]), Nm("names", T`Quadrilateral`, "ABCD")],
  build(L, v) {
    const [A, B, C, D] = v.names, { m, n } = v;
    const x = 180 * n / (m + n), y = 180 - x, shown = Math.min(140, Math.max(40, x));
    L.notToScale = !near(shown, x);
    const b = polar(O0, 1, 210), d = polar(O0, 1, 210 + 2 * shown), a = polar(O0, 1, 210 + shown + 180), c = polar(O0, 1, 210 + shown);
    L.circle("circle", O0, 1, { c: "circle" });
    L.seg("AB", a, b); L.seg("BC", b, c); L.seg("CD", c, d); L.seg("DA", d, a);
    L.ang("aA", a, b, d, `∠${A}`, { c: "gold", radius: 0.28 }); L.ang("aC", c, b, d, `∠${C}`, { c: "mint", radius: 0.22 });
    L.ang("vA", a, b, d, deg(x), { c: "gold", radius: 0.28, hidden: true }); L.ang("vC", c, b, d, deg(y), { c: "mint", radius: 0.22, hidden: true });
    L.pt(A, a); L.pt(B, b); L.pt(C, c); L.pt(D, d);
    const both = v.find === "both";
    L.question = [T`□${v.names} is cyclic and ${num(m)} × ∠${A} = ${num(n)} × ∠${C}.`, T`Find ${both ? `∠${A} ∠${C}` : v.find === "c" ? "∠" + C : "∠" + A}.`];
    L.chips = [T`Cyclic quadrilateral theorem`];
    read(L, `${num(m)}∠${A} = ${num(n)}∠${C}`, T`The relation joins the two opposite angles.`, ["aA", "aC"]);
    L.beat({ kind: "theorem", title: T`Opposite angles`, m: `∠${A} + ∠${C} = 180°`, r: T`cyclic quadrilateral theorem`, w: T`Opposite angles of a cyclic quadrilateral are supplementary.`, hot: ["aA", "aC"] });
    L.beat({ title: T`Solve the two equations`, key: true, m: [`∠${A} = ${num(n)}/${num(m)} ∠${C}`, `${num(n)}/${num(m)} ∠${C} + ∠${C} = 180°`, `∠${C} = ${num(m)} × 180° ÷ ${num(m + n)} ${exact4(y) ? "=" : "≈"} ${deg(y)}`, `∠${A} = 180° − ${deg(y)} = ${deg(x)}`], w: T`Write one angle in terms of the other, then use the sum.`, on: ["vA", "vC"], off: ["aA", "aC"], hot: ["vA", "vC"] });
    if (v.find !== "c") L.answers.push(`∠${A} ${exact4(x) ? "=" : "≈"} ${deg(x)}`);
    if (v.find !== "a") L.answers.push(`∠${C} ${exact4(y) ? "=" : "≈"} ${deg(y)}`);
    done(L, ["aC"]);
    L.check("relation", m * x, n * y); L.check("supplement", angleAt(a, b, d) + angleAt(c, b, d), 180);
  }
});

/* ---------- two equal arcs and the triangle they make ---------- */
def({
  id: "arcs-triangle", chapter, name: T`Triangle from two equal arcs`,
  fields: [F("x", T`m(arc {a}{b}) = m(arc {b}{c}) in degrees`, 120, { max: 179 }), Nm("a", T`1st point`, "A"), Nm("b", T`2nd point`, "B"), Nm("c", T`3rd point`, "C")],
  build(L, v) {
    const { a: A, b: B, c: C } = v, x = v.x, third = 360 - 2 * x, equi = near(x, 120);
    if (!(x < 180)) L.wrong(T`Two equal arcs that meet at only one point must each be less than 180°.`);
    const s = Math.min(160, Math.max(30, x));
    L.notToScale = !near(s, x);
    const b = polar(O0, 1, 90), a = polar(O0, 1, 90 + s), c = polar(O0, 1, 90 - s);
    L.circle("circle", O0, 1, { c: "circle" });
    L.arc("ab", O0, 1, 90, 90 + s, { c: "gold", wide: true }); L.arc("bc", O0, 1, 90 - s, 90, { c: "gold", wide: true });
    L.arc("ca", O0, 1, 90 + s, 90 - s, { c: "violet", wide: true, hidden: true });
    L.seg("AB", a, b); L.seg("BC", b, c); L.seg("CA", c, a);
    L.txt("l1", polar(O0, 1.24, 90 + s / 2), deg(x), { c: "gold" }); L.txt("l2", polar(O0, 1.24, 90 - s / 2), deg(x), { c: "gold" });
    L.txt("l3", polar(O0, 1.22, 270), deg(third), { c: "violet", hidden: true });
    L.pt(A, a); L.pt(B, b); L.pt(C, c);
    const tri = A + B + C;
    L.question = [T`${A}, ${B} and ${C} are points on a circle with m(arc ${A + B}) = m(arc ${B + C}) = ${deg(x)}.`, T`What kind of triangle is Δ${tri}?`];
    L.chips = [T`Equal arcs, equal chords`];
    read(L, [`m(arc ${A + B}) = ${deg(x)}`, `m(arc ${B + C}) = ${deg(x)}`], T`The two arcs share only the point ${B}.`, ["ab", "bc"]);
    L.beat({ title: T`The third arc`, m: `m(arc ${C + A}) = 360° − 2 × ${deg(x)} = ${deg(third)}`, r: T`a full circle is 360°`, w: T`The three arcs make the whole circle.`, on: ["ca", "l3"], hot: ["ca"] });
    L.beat({ kind: "theorem", title: equi ? T`All three sides are equal` : T`Two sides are equal`, key: true, m: equi ? [`${A + B} = ${B + C} = ${C + A}`, T`Δ${tri} is an equilateral triangle`] : [`${A + B} = ${B + C}`, T`Δ${tri} is an isosceles triangle`], r: T`equal arcs, equal chords`, w: T`Equal arcs of one circle have equal chords.`, hot: ["AB", "BC", "CA"] });
    L.answers.push(equi ? T`Δ${tri} is an equilateral triangle` : T`Δ${tri} is an isosceles triangle`);
    done(L, ["AB", "BC"]);
    L.check("equal chords", dist(a, b), dist(b, c));
    if (equi) L.check("equilateral", dist(c, a), dist(a, b));
  }
});

/* ---------- an angle standing on a diameter, from inside, on and outside ---------- */
const CLAIMS = { noacute: T`it is not possible that it is acute`, noright: T`it cannot be a right angle`, obtuse: T`it is an obtuse angle`, acute: T`it is an acute angle`, right: T`it is a right angle`, unsure: T`no definite statement can be made about it` };
const truth = (where, c) => ({ noacute: where !== "out", noright: where !== "on", obtuse: where === "in", acute: where === "out", right: where === "on", unsure: false })[c];
def({
  id: "diameter-point", chapter, name: T`Angle on a diameter from a point`,
  fields: [S("where", T`The point lies`, "in", [["in", T`Inside the circle`], ["on", T`On the circle`], ["out", T`Outside the circle`]]), Nm("ab", T`Diameter name`, "XZ"), Nm("y", T`The point`, "Y")],
  build(L, v) {
    const [A, B] = v.ab, Y = v.y, w = v.where, a = [-1, 0], b = [1, 0], y = { in: [0.15, 0.55], on: polar(O0, 1, 72), out: [0.2, 1.55] }[w];
    L.circle("circle", O0, 1, { c: "circle" });
    L.seg("d", a, b); L.seg("YA", y, a, { c: "mint" }); L.seg("YB", y, b, { c: "mint" });
    const meet = w === "in" ? mul(unit(sub(y, a)), 1) : null;
    let c = y;
    if (w !== "on") { /* where line AY meets the circle again */
      const u = unit(sub(y, a)), t = -2 * (a[0] * u[0] + a[1] * u[1]);
      c = add(a, mul(u, t));
      L.seg("ext", w === "in" ? y : c, w === "in" ? c : y, { c: "helper", dash: true, hidden: true });
      L.seg("CB", c, b, { c: "helper", dash: true, hidden: true });
      L.right("rC", c, a, b, { hidden: true });
    }
    L.ang("aY", y, a, b, `∠${A + Y + B}`, { c: "gold", radius: 0.22 });
    L.pt("O", O0); L.pt(A, a); L.pt(B, b); L.pt(Y, y);
    const C = "CDEFGHPQRS".split("").find(ch => ![A, B, Y, "O"].includes(ch));
    if (w !== "on") L.pt(C, c, { hidden: true });
    const angle = `∠${A + Y + B}`, kind = { in: T`an obtuse angle, more than 90°`, on: T`a right angle, 90°`, out: T`an acute angle, less than 90°` }[w];
    const claims = Array.isArray(v.claims) ? v.claims : null;
    L.question = [T`${A + B} is a diameter of a circle. ${Y} is a point ${w === "in" ? T`inside the circle` : w === "on" ? T`on the circle` : T`outside the circle`}.`, claims ? T`Which statements about ${angle} are true?` : T`What can be said about ${angle}?`];
    L.chips = [T`Angle in a semicircle`];
    read(L, T`${A + B} is a diameter`, T`We compare the angle at ${Y} with the angle made from a point on the circle.`, ["d", "aY"]);
    if (w === "on") L.beat({ kind: "theorem", title: T`Angle in a semicircle`, key: true, m: `${angle} = 90°`, r: T`inscribed angle theorem`, w: T`The angle stands on a semicircle of 180°, so it is half of that.`, hot: ["aY"] });
    else {
      L.beat({ kind: "theorem", title: w === "in" ? T`Extend ${A + Y} to the circle` : T`Mark where ${A + Y} meets the circle`, m: `∠${A + C + B} = 90°`, r: T`angle in a semicircle`, w: T`${C} is on the circle, so the angle there is a right angle.`, on: ["ext", "CB", "rC", "p" + C], hot: ["rC"] });
      L.beat({ title: T`Compare the two angles`, key: true, m: w === "in" ? [`${angle} = ∠${A + C + B} + ∠${C + B + Y}`, `${angle} > 90°`] : [`∠${A + C + B} = ${angle} + ∠${C + B + Y}`, `${angle} < 90°`], r: T`exterior angle theorem`, w: w === "in" ? T`The angle at ${Y} is an outer angle of triangle ${Y + C + B}.` : T`The right angle at ${C} is an outer angle of triangle ${C + Y + B}.`, hot: ["aY"] });
    }
    if (claims) {
      const roman = ["(i)", "(ii)", "(iii)", "(iv)", "(v)"], yes = claims.map((c_, i) => truth(w, c_) ? roman[i] : null).filter(Boolean);
      L.beat({ title: T`Check each statement`, m: claims.map((c_, i) => `${roman[i]} ${I.t(CLAIMS[c_])}: ${truth(w, c_) ? T`true` : T`false`}`), w: T`${angle} is ${kind}.`, hot: ["aY"] });
      const word = [T`None`, T`Only one`, T`Only two`, T`Only three`, T`Only four`, T`Only five`][yes.length];
      L.answers.push(yes.length === claims.length ? T`All the statements are true` : T`${word} of the statements are true: ${yes.join(", ")}`);
    } else L.answers.push(T`${angle} is ${kind}`);
    done(L, ["aY"]);
    L.check("angle kind", Math.sign(Math.round((angleAt(y, a, b) - 90) * 1e6)), { in: 1, on: 0, out: -1 }[w]);
    if (meet) L.check("on circle", Math.hypot(c[0], c[1]), 1);
  }
});

/* ---------- points and a tangent line ---------- */
def({
  id: "tangent-points", chapter, name: T`Where points lie near a tangent line`,
  fields: [F("r", T`Radius (cm)`, 9), F("q", T`Distance {o}{q} (cm)`, 8, { show: v => v.q !== 0 }), F("s", T`Distance {o}{s} (cm)`, 15, { show: v => v.s !== 0 }),
    Nm("o", T`Centre name`, "O"), Nm("p", T`Point of contact`, "P"), Nm("qn", T`Second point`, "Q", { show: () => false }), Nm("sn", T`Point on the line`, "R", { show: () => false })],
  build(L, v) {
    const O = v.o, P = v.p, Q = v.qn, R = v.sn, r = v.r;
    const hasQ = v.q > 0, hasS = v.s > 0;
    const k = hasS && v.s > r ? Math.min(2.2, Math.sqrt(v.s * v.s - r * r) / r) : 1.3;
    L.notToScale = hasS && v.s > r && !near(k, Math.sqrt(v.s * v.s - r * r) / r);
    const o = O0, p = [0, -1], r1 = [k, -1], r2 = [-k, -1];
    L.circle("circle", o, 1, { c: "circle" });
    L.seg("l", [-k - 0.3, -1], [k + 0.3, -1]);
    L.seg("OP", o, p, { c: "mint" }); L.right("rP", p, o, r1);
    L.pt(O, o); L.pt(P, p);
    const q = hasQ ? polar(o, Math.min(1.5, v.q / r), 35) : null;
    if (hasQ) { L.pt(Q, q, { hidden: true }); L.seg("OQ", o, q, { c: "gold", dash: true, hidden: true }); }
    if (hasS && v.s > r * (1 + 1e-9)) {
      L.seg("OR1", o, r1, { c: "coral", dash: true, hidden: true }); L.seg("OR2", o, r2, { c: "coral", dash: true, hidden: true });
      L.pt(R, r1, { hidden: true }); L.pt(R + "′", r2, { hidden: true });
      if (v.s > r * (1 + 1e-9)) { const found = rootOf(round(v.s * v.s - r * r), "cm").short; L.len("y1", p, r1, found, { c: "coral", hidden: true, side: -1 }); L.len("y2", p, r2, found, { c: "coral", hidden: true, side: 1 }); }
      L.len("x1", p, r1, "?", { c: "coral", hidden: true, side: -1 }); L.len("x2", p, r2, "?", { c: "coral", hidden: true, side: 1 });
    }
    L.question = [T`Line l touches a circle with centre ${O} at ${P}. The radius is ${val(v, "r")} cm.`, T`Find d(${O}, ${P}).`];
    if (hasQ) L.question.push(T`${O + Q} = ${val(v, "q")} cm: where does ${Q} lie?`);
    if (hasS) L.question.push(T`${O + R} = ${val(v, "s")} cm: how many such points ${R} are on line l, and how far are they from ${P}?`);
    L.chips = [T`Tangent theorem`, T`Pythagoras theorem`];
    read(L, T`radius` + ` = ${val(v, "r")} cm`, T`Line l touches the circle only at ${P}.`, ["l", "OP"]);
    L.beat({ kind: "theorem", title: T`Distance of the point of contact`, key: true, m: `d(${O}, ${P}) = ${val(v, "r")} cm`, r: T`${P} is on the circle`, w: T`${O + P} is a radius, and it is perpendicular to the tangent.`, hot: ["OP", "rP"] });
    L.answers.push(`d(${O}, ${P}) = ${val(v, "r")} cm`);
    if (hasQ) {
      const where = near(v.q, r) ? T`on the circle` : v.q < r ? T`inside the circle` : T`outside the circle`;
      L.beat({ title: T`Where ${Q} lies`, key: true, m: [`${O + Q} = ${val(v, "q")} ${near(v.q, r) ? "=" : v.q < r ? "<" : ">"} ${val(v, "r")}`, T`${Q} lies ${where}`], w: T`A point nearer than the radius is inside the circle, and a farther one is outside.`, on: ["OQ", "p" + Q], hot: ["OQ"] });
      L.answers.push(T`${Q} lies ${where}`);
    }
    if (hasS) {
      if (v.s < r * (1 - 1e-9)) {
        L.beat({ title: T`No such point`, key: true, m: `${val(v, "s")} < ${val(v, "r")}`, w: T`Every point of the tangent is at least one radius away from the centre.`, hot: ["l"] });
        L.answers.push(T`No point of line l is ${val(v, "s")} cm from ${O}`);
      } else if (near(v.s, r)) {
        L.beat({ title: T`Only one point`, key: true, m: `${R} = ${P}`, w: T`Only the point of contact is exactly one radius away.`, hot: ["OP"] });
        L.answers.push(T`Only one point, ${P} itself`);
      } else {
        const n = round(v.s * v.s - r * r), root = rootOf(n, "cm");
        L.beat({ title: T`Points on the line`, key: true, m: T`2 points, one on each side of ${P}`, w: T`The circle of radius ${val(v, "s")} cm round ${O} cuts the line twice.`, on: ["OR1", "OR2", "p" + R, "p" + R + "′", "x1", "x2"], hot: ["OR1", "OR2"] });
        L.beat({ title: T`Use Pythagoras theorem in Δ${O + P + R}`, key: true, m: [`${P + R}² = ${O + R}² − ${O + P}²`, `= ${val(v, "s")}² − ${val(v, "r")}² = ${num(n)}`, ...rootLines(P + R, root)], r: T`Pythagoras theorem`, w: T`${O + R} faces the right angle at ${P}.`, on: ["y1", "y2"], off: ["x1", "x2"], hot: ["y1", "y2"] });
        L.answers.push(T`2 points ${R}, each ${root.short} from ${P}`);
      }
    }
    done(L);
    L.check("touching", dist(foot(o, [-1, -1], [1, -1]), o), 1);
  }
});

/* ---------- a radius of the bigger circle that touches the smaller one inside it ---------- */
def({
  id: "inner-radius-tangent", chapter, name: T`Circles touching inside: a radius that touches the smaller one`,
  fields: [F("big", T`Radius of the bigger circle (cm)`, 9), F("small", T`Radius of the smaller circle (cm)`, 2.5),
    Nm("m", T`Bigger circle's centre`, "M"), Nm("n", T`Smaller circle's centre`, "N"), Nm("t", T`Point of contact of the circles`, "T"), Nm("s", T`Where the radius touches the smaller circle`, "S"), Nm("r", T`End of the radius`, "R")],
  build(L, v) {
    const { m: M, n: N, t: Tn, s: Sn, r: R } = v, big = v.big, small = v.small;
    if (!(big > 2 * small * (1 + 1e-9))) L.wrong(T`The bigger radius must be more than twice the smaller one, or no radius from ${M} can touch the smaller circle.`);
    const s = Math.max(0.2, Math.min(0.42, small / big));
    L.notToScale = !near(s, small / big);
    const m = O0, n = [1 - s, 0], t = [1, 0], half = Math.asin(s / (1 - s)), ms = (1 - s) * Math.cos(half), dir = [Math.cos(half), Math.sin(half)], sd = mul(dir, ms), rr = dir;
    L.circle("c1", m, 1, { c: "circle" }); L.circle("c2", n, s, { c: "violet" });
    L.seg("MT", m, t, { c: "faint", dash: true }); L.seg("MR", m, rr, { c: "gold" }); L.seg("NS", n, sd, { c: "mint", hidden: true });
    L.right("rS", sd, n, m, { hidden: true });
    L.pt(M, m); L.pt(N, n); L.pt(Tn, t); L.pt(Sn, sd); L.pt(R, rr);
    const mn = round(big - small), n2 = round(mn * mn - small * small), root = rootOf(n2, "cm"), MS = root.value, SR = round(big - MS), q = ratio(MS, SR);
    L.question = [T`Circles with centres ${M} and ${N} touch internally at ${Tn}. Radius ${M + R} of the bigger circle touches the smaller circle at ${Sn}.`, T`The radii are ${val(v, "big")} cm and ${val(v, "small")} cm.`, T`Find ${M + Tn}, ${M + N}, ∠${N + Sn + M} and ${M + Sn} : ${Sn + R}.`];
    L.chips = [T`Theorem of touching circles`, T`Tangent theorem`, T`Pythagoras theorem`];
    read(L, [`${M + R} = ${val(v, "big")} cm`, `${N + Tn} = ${val(v, "small")} cm`], T`The small circle lies inside the big one and touches it at ${Tn}.`, ["c1", "c2"]);
    L.beat({ title: T`Find ${M + Tn}`, key: true, m: `${M + Tn} = ${val(v, "big")} cm`, w: T`${Tn} is on the bigger circle, so ${M + Tn} is its radius.`, hot: ["MT"] });
    L.beat({ kind: "theorem", title: T`Find ${M + N}`, key: true, m: [`${M} − ${N} − ${Tn}`, `${M + N} = ${M + Tn} − ${N + Tn} = ${val(v, "big")} − ${val(v, "small")} = ${num(mn)} cm`], r: T`theorem of touching circles`, w: T`Both centres and the point of contact are on one line.`, hot: ["MT"] });
    L.beat({ kind: "theorem", title: T`The angle at ${Sn}`, key: true, m: `∠${N + Sn + M} = 90°`, r: T`tangent theorem`, w: T`${M + R} touches the small circle, so it is perpendicular to the radius at ${Sn}.`, on: ["NS", "rS"], hot: ["rS"] });
    L.beat({ title: T`Use Pythagoras theorem in Δ${N + Sn + M}`, m: [`${M + Sn}² = ${M + N}² − ${N + Sn}²`, `= ${num(mn)}² − ${val(v, "small")}² = ${num(n2)}`, ...rootLines(M + Sn, root), `${Sn + R} = ${M + R} − ${M + Sn} ${sg(SR)} ${num(SR)} cm`], r: T`Pythagoras theorem`, w: T`${M + N} is the hypotenuse.`, hot: ["MR", "NS"] });
    const clean = root.s.exact;
    L.beat({ title: T`The ratio`, key: true, m: `${M + Sn} : ${Sn + R} ${clean ? "=" : "≈"} ${num(MS)} : ${num(SR)}${clean ? ` = ${q[0]} : ${q[1]}` : ""}`, w: T`Divide both numbers by their common factor.`, hot: ["MR"] });
    L.answers.push(`${M + Tn} = ${val(v, "big")} cm`, `${M + N} = ${num(mn)} cm`, `∠${N + Sn + M} = 90°`, clean ? `${M + Sn} : ${Sn + R} = ${q[0]} : ${q[1]}` : `${M + Sn} : ${Sn + R} ≈ ${num(MS)} : ${num(SR)}`);
    done(L);
    L.check("touches small", dist(n, sd), s, 1e-6); L.check("right", angleAt(sd, n, m), 90);
  }
});

/* ---------- a chord through the middle of a radius, parallel to the tangent ---------- */
def({
  id: "half-radius-chord", chapter, name: T`Chord through the midpoint of a radius`,
  fields: [F("c", T`Length of the chord (cm)`, 12), Nm("o", T`Centre name`, "O"), Nm("p", T`Point of contact`, "P"), Nm("q", T`Midpoint of the radius`, "Q"), Nm("rs", T`Chord name`, "RS")],
  build(L, v) {
    const O = v.o, P = v.p, Q = v.q, [R, Sn] = v.rs, c = v.c;
    const p = [0, -1], q = [0, -0.5], w = Math.sqrt(3) / 2, r = [-w, -0.5], s = [w, -0.5];
    L.circle("circle", O0, 1, { c: "circle" });
    L.seg("l", [-1.3, -1], [1.3, -1]); L.seg("OP", O0, p, { c: "mint" }); L.seg("RS", r, s, { c: "gold" });
    L.seg("OR", O0, r, { c: "coral", hidden: true });
    L.right("rQ", q, O0, s, { hidden: true });
    L.pt(O, O0); L.pt(P, p); L.pt(Q, q); L.pt(R, r); L.pt(Sn, s);
    L.len("lc", q, s, cm(val(v, "c")), { c: "gold", side: 1 });
    const n = round(c * c / 3), root = rootOf(n, "cm");
    L.question = [T`Line l touches a circle with centre ${O} at ${P}. ${Q} is the midpoint of radius ${O + P}. Chord ${R + Sn} passes through ${Q} and is parallel to l.`, `${R + Sn} = ${val(v, "c")} cm`, T`Find the radius.`];
    L.chips = [T`Tangent theorem`, T`Perpendicular from the centre`, T`Pythagoras theorem`];
    read(L, `${R + Sn} = ${val(v, "c")} cm`, T`The chord is parallel to the tangent.`, ["RS"]);
    L.beat({ kind: "theorem", title: T`The chord is perpendicular to ${O + P}`, m: [`${O + P} ⊥ l, ${R + Sn} ∥ l`, `∴ ${O + Q} ⊥ ${R + Sn}`], r: T`tangent theorem`, w: T`A line perpendicular to one of two parallel lines is perpendicular to the other.`, on: ["rQ"], hot: ["rQ"] });
    L.beat({ title: T`The chord is cut in half`, m: [`${R + Q} = ½ ${R + Sn} = ${num(c / 2)} cm`, `${O + Q} = ½ ${O + P} = r/2`], r: T`perpendicular from centre bisects the chord`, w: T`Call the radius r.`, on: ["OR"], hot: ["OR", "RS"] });
    L.beat({ title: T`Use Pythagoras theorem in Δ${O + Q + R}`, key: true, m: [`r² = (r/2)² + ${num(c / 2)}²`, `¾ r² = ${num(c * c / 4)}`, `r² = ${num(n)}`, ...rootLines("r", root)], r: T`Pythagoras theorem`, w: T`${O + R} is a radius and faces the right angle.`, hot: ["OR"] });
    L.answers.push(T`radius` + ` = ${root.short}`);
    done(L, ["OR"]);
    L.check("chord", dist(r, s) * c / Math.sqrt(3), c); L.check("on circle", dist(r, O0), 1);
  }
});

/* ---------- radius from a point on a chord ---------- */
def({
  id: "point-on-chord", chapter, name: T`Radius from a point on a chord`,
  fields: [F("c", T`Length of the chord (cm)`, 25), F("m", T`Length {a}{l} (cm)`, 9), F("h", T`Distance {o}{l} (cm)`, 5),
    Nm("o", T`Centre name`, "O"), Nm("a", T`1st end of the chord`, "M"), Nm("b", T`2nd end of the chord`, "N"), Nm("l", T`Point on the chord`, "L")],
  build(L, v) {
    const { o: O, a: A, b: B, l: Ln } = v, c = v.c, m = v.m, h = v.h;
    if (!(m < c)) L.wrong(T`${A + Ln} must be shorter than the chord.`);
    const kl = Math.abs(c / 2 - m);
    if (!(h * h > kl * kl + 1e-9)) L.wrong(T`${O + Ln} is too short for a point at that place on the chord.`);
    const ok = Math.sqrt(h * h - kl * kl), r2 = round(h * h + m * (c - m), 6), r = Math.sqrt(r2);
    const sc = 1 / r, a = [-c / 2 * sc, -ok * sc], b = [c / 2 * sc, -ok * sc], l = [(m - c / 2) * sc, -ok * sc], k = [0, -ok * sc];
    const K_ = "KPQRSTUV".split("").find(ch => ![O, A, B, Ln].includes(ch));
    L.circle("circle", O0, 1, { c: "circle" });
    L.seg("AB", a, b); L.seg("OL", O0, l, { c: "gold" }); L.seg("OK", O0, k, { c: "helper", dash: true, hidden: true }); L.seg("OA", O0, a, { c: "coral", hidden: true });
    L.right("rK", k, O0, b, { hidden: true });
    L.pt(O, O0); L.pt(A, a); L.pt(B, b); L.pt(Ln, l); L.pt(K_, k, { hidden: true });
    L.len("l1", a, l, val(v, "m"), { c: "mint", side: 1 }); L.len("l2", O0, l, val(v, "h"), { c: "gold", side: 1 });
    const root = rootOf(r2, "cm");
    L.question = [T`Chord ${A + B} of a circle with centre ${O} is ${val(v, "c")} cm long. ${Ln} is a point on it with ${A + Ln} = ${val(v, "m")} cm and ${O + Ln} = ${val(v, "h")} cm.`, T`Find the radius.`];
    L.chips = [T`Perpendicular from the centre`, T`Pythagoras theorem`];
    read(L, [`${A + B} = ${val(v, "c")} cm`, `${A + Ln} = ${val(v, "m")} cm`, `${O + Ln} = ${val(v, "h")} cm`], T`${Ln} divides the chord into two parts.`, ["AB", "OL"]);
    L.beat({ kind: "helper", head: T`Draw a helper line`, title: T`Draw ${O + K_} ⟂ ${A + B}`, m: [`${A + K_} = ½ ${A + B} = ${num(c / 2)} cm`, `${K_ + Ln} = ${num(kl)} cm`], r: T`perpendicular from centre bisects the chord`, w: T`The perpendicular from the centre meets the chord at its middle.`, on: ["OK", "rK", "p" + K_], hot: ["OK"] });
    L.beat({ title: T`Triangle ${O + K_ + Ln}`, m: `${O + K_}² = ${O + Ln}² − ${K_ + Ln}² = ${val(v, "h")}² − ${num(kl)}² = ${num(h * h - kl * kl)}`, r: T`Pythagoras theorem`, w: T`This gives the distance of the chord from the centre.`, hot: ["OL", "OK"] });
    L.beat({ title: T`Triangle ${O + K_ + A}`, key: true, m: [`r² = ${O + K_}² + ${A + K_}²`, `= ${num(h * h - kl * kl)} + ${num(c * c / 4)} = ${num(r2)}`, ...rootLines("r", root)], r: T`Pythagoras theorem`, w: T`The radius to the end of the chord is the hypotenuse.`, on: ["OA"], hot: ["OA"] });
    L.answers.push(T`radius` + ` = ${root.short}`);
    done(L, ["OA"]);
    L.check("point", Math.hypot(l[0], l[1]) * r, h); L.check("end on circle", Math.hypot(a[0], a[1]), 1);
  }
});

/* ---------- angle between a tangent and a secant from outside ---------- */
def({
  id: "tan-secant-angle", chapter, name: T`Angle between a tangent and a secant`,
  fields: [
    S("find", T`Find`, "near", [["near", T`The nearer arc`], ["angle", T`The angle`], ["far", T`The farther arc`]]),
    F("y", T`m(arc {t}{b}) in degrees`, 140, { max: 359, show: v => v.find !== "far" }), F("x", T`m(arc {t}{a}) in degrees`, 68, { max: 359, show: v => v.find !== "near" }),
    F("z", T`∠{a}{p}{t} in degrees`, 36, { max: 179, show: v => v.find !== "angle" }),
    Nm("p", T`Outside point name`, "O"), Nm("t", T`Point of contact`, "P"), Nm("a", T`Secant: nearer point`, "Q"), Nm("b", T`Secant: farther point`, "R")
  ],
  build(L, v) {
    const { p: P, t: Tn, a: A, b: B } = v;
    let { x, y, z } = v;
    if (v.find === "angle") z = (y - x) / 2; else if (v.find === "near") x = y - 2 * z; else y = x + 2 * z;
    if (!(x > 0 && y > x && x + y < 360 && z > 0)) L.wrong(T`These measures cannot fit one tangent and one secant on a circle.`);
    /* T at the top; the nearer arc runs one way from it to A, the farther arc the other way to B */
    const sx = Math.max(25, Math.min(130, x)), sy = Math.max(sx + 30, Math.min(330 - sx, y)), o = O0;
    const t = polar(o, 1, 90), a = polar(o, 1, 90 + sx), b = polar(o, 1, 90 - sy);
    const dir = unit(sub(b, a)), k = (t[1] - a[1]) / dir[1], p = add(a, mul(dir, k));
    if (!(k < 0 && Math.abs(p[0]) < 5)) L.cannot(T`This figure cannot be drawn clearly with these measures.`);
    L.notToScale = !near(sx, x) || !near(sy, y);
    L.circle("circle", o, 1, { c: "circle" });
    L.arc("near", o, 1, 90, 90 + sx, { c: "gold", wide: true }); L.arc("far", o, 1, 90 - sy, 90, { c: "violet", wide: true });
    L.seg("PT", p, [0.5, 1]); L.seg("PB", p, b);
    L.seg("TA", t, a, { c: "helper", dash: true, hidden: true }); L.seg("TB", t, b, { c: "helper", dash: true, hidden: true });
    L.ang("aP", p, t, b, v.find === "angle" ? "?" : deg(z), { c: "mint", radius: 0.3 });
    L.pt(P, p); L.pt(Tn, t); L.pt(A, a); L.pt(B, b);
    L.txt("lx", polar(o, 1.24, 90 + sx / 2), v.find === "near" ? "?" : deg(x), { c: "gold" });
    L.txt("ly", polar(o, 1.24, 90 - sy / 2), v.find === "far" ? "?" : deg(y), { c: "violet" });
    if (v.find === "angle") L.ang("vP", p, t, b, deg(z), { c: "mint", radius: 0.3, hidden: true });
    else L.txt("lf", polar(o, 1.24, v.find === "near" ? 90 + sx / 2 : 90 - sy / 2), deg(v.find === "near" ? x : y), { c: v.find === "near" ? "gold" : "violet", hidden: true });
    const found = v.find === "angle" ? { on: ["vP"], off: ["aP"] } : { on: ["lf"], off: [v.find === "near" ? "lx" : "ly"] };
    const angle = `∠${A + P + Tn}`, nearArc = `m(arc ${Tn + A})`, farArc = `m(arc ${Tn + B})`;
    const given = [v.find !== "angle" ? `${angle} = ${deg(z)}` : null, v.find !== "far" ? `${farArc} = ${deg(y)}` : null, v.find !== "near" ? `${nearArc} = ${deg(x)}` : null].filter(Boolean);
    L.question = [T`Line ${P + Tn} is a tangent at ${Tn} and ${P + A + B} is a secant.`, given.join(", "), T`Find ${v.find === "angle" ? angle : v.find === "near" ? nearArc : farArc}.`];
    L.chips = [T`Tangent secant angle theorem`, T`Exterior angle theorem`];
    read(L, given, T`The tangent and the secant start from the same outside point.`, ["PT", "PB"]);
    L.beat({ kind: "helper", head: T`Why the rule works`, title: T`Join ${Tn + A} and ${Tn + B}`, m: [`∠${A + Tn + P} = ½ ${nearArc}`, `∠${Tn + A + B} = ½ ${farArc}`, `∠${Tn + A + B} = ${angle} + ∠${A + Tn + P}`], r: T`tangent secant angle theorem; exterior angle theorem`, w: T`The angle at ${A} is an outer angle of triangle ${P + Tn + A}.`, on: ["TA", "TB"], hot: ["TA", "TB"] });
    L.beat({ kind: "theorem", title: T`The rule`, m: `${angle} = ½ [${farArc} − ${nearArc}]`, r: T`angle between tangent and secant`, w: T`The angle is half the difference of the two arcs it cuts off.`, off: ["TA", "TB"], hot: ["aP", "near"] });
    const sum = v.find === "angle" ? [`${angle} = ½ (${deg(y)} − ${deg(x)}) = ${deg(z)}`] : v.find === "near" ? [`${deg(z)} = ½ (${deg(y)} − ${nearArc})`, `${nearArc} = ${deg(y)} − 2 × ${deg(z)} = ${deg(x)}`] : [`${deg(z)} = ½ (${farArc} − ${deg(x)})`, `${farArc} = 2 × ${deg(z)} + ${deg(x)} = ${deg(y)}`];
    L.beat({ title: T`Put in the measures`, key: true, m: sum, w: T`Multiply by 2, then move the known arc across.`, on: found.on, off: found.off, hot: found.on });
    L.answers.push(v.find === "angle" ? `${angle} = ${deg(z)}` : v.find === "near" ? `${nearArc} = ${deg(x)}` : `${farArc} = ${deg(y)}`);
    done(L, v.find === "angle" ? ["vP"] : ["lf"]);
    L.check("angle in figure", angleAt(p, t, b), (sy - sx) / 2);
    L.check("rule", z, (y - x) / 2);
  }
});

/* ---------- two equal chords and the arcs between them ---------- */
def({
  id: "equal-chords", chapter, name: T`Arcs made by two equal chords`,
  fields: [F("a", T`∠{p}{o}{r} in degrees`, 70, { max: 359 }), F("b", T`m(arc {r}{s}) in degrees`, 80, { max: 179 }),
    Nm("o", T`Centre name`, "O"), Nm("p", T`1st chord: 1st end`, "P"), Nm("q", T`1st chord: 2nd end`, "Q"), Nm("r", T`2nd chord: 1st end`, "R"), Nm("s", T`2nd chord: 2nd end`, "S")],
  build(L, v) {
    const { o: O, p: P, q: Q, r: R, s: Sn } = v, x = v.a, y = v.b, qs = 360 - x - 2 * y;
    if (!(x < 180 && y < 180 && qs > 0)) L.wrong(T`These arcs cannot fit on one circle without the chords crossing.`);
    const scale = [x, y, qs].some(n => n < 25) ? null : 1;
    const sx = scale ? x : 70, sy = scale ? y : 80;
    L.notToScale = !scale;
    const p = polar(O0, 1, 90 + sx / 2), r = polar(O0, 1, 90 - sx / 2), s = polar(O0, 1, 90 - sx / 2 - sy), q = polar(O0, 1, 90 + sx / 2 + sy);
    L.circle("circle", O0, 1, { c: "circle" });
    L.arc("pr", O0, 1, 90 - sx / 2, 90 + sx / 2, { c: "mint", wide: true });
    L.arc("rs", O0, 1, 90 - sx / 2 - sy, 90 - sx / 2, { c: "gold", wide: true });
    L.arc("pq", O0, 1, 90 + sx / 2, 90 + sx / 2 + sy, { c: "gold", wide: true, hidden: true });
    L.arc("qs", O0, 1, 90 + sx / 2 + sy, 90 - sx / 2 - sy + 360, { c: "violet", wide: true, hidden: true });
    L.seg("PQ", p, q, { c: "coral" }); L.seg("RS", r, s, { c: "coral" });
    L.tick("t1", p, q, 1, { c: "coral" }); L.tick("t2", r, s, 1, { c: "coral" });
    L.seg("OP", O0, p, { c: "faint", dash: true }); L.seg("OR", O0, r, { c: "faint", dash: true });
    L.ang("aO", O0, r, p, deg(x), { c: "mint", radius: 0.25 });
    L.txt("lrs", polar(O0, 1.24, 90 - sx / 2 - sy / 2), deg(y), { c: "gold" });
    L.txt("lpq", polar(O0, 1.24, 90 + sx / 2 + sy / 2), deg(y), { c: "gold", hidden: true });
    L.txt("lqs", polar(O0, 1.24, 270), deg(qs), { c: "violet", hidden: true });
    L.pt(O, O0); L.pt(P, p); L.pt(Q, q); L.pt(R, r); L.pt(Sn, s);
    const PR = `m(arc ${P + R})`, RS = `m(arc ${R + Sn})`, PQ = `m(arc ${P + Q})`, QS = `m(arc ${Q + Sn})`, QSR = `m(arc ${Q + Sn + R})`;
    L.question = [T`${O} is the centre, chord ${P + Q} ≅ chord ${R + Sn}, ∠${P + O + R} = ${deg(x)} and ${RS} = ${deg(y)}.`, T`Find ${PR}, ${QS} and ${QSR}.`];
    L.chips = [T`Equal chords, equal arcs`, T`Arc addition property`];
    read(L, [`${P + Q} ≅ ${R + Sn}`, `∠${P + O + R} = ${deg(x)}`, `${RS} = ${deg(y)}`], T`The two chords are equal.`, ["PQ", "RS"]);
    L.beat({ kind: "theorem", title: T`Arc ${P + R}`, key: true, m: `${PR} = ∠${P + O + R} = ${deg(x)}`, r: T`measure of an arc`, w: T`A minor arc has the measure of its central angle.`, hot: ["pr", "aO"] });
    L.beat({ kind: "theorem", title: T`Equal chords cut equal arcs`, m: `${PQ} = ${RS} = ${deg(y)}`, r: T`equal chords, equal arcs`, w: T`Equal chords of one circle have equal arcs.`, on: ["pq", "lpq"], hot: ["pq", "rs"] });
    L.beat({ title: T`Arc ${Q + Sn}`, key: true, m: `${QS} = 360° − (${deg(x)} + ${deg(y)} + ${deg(y)}) = ${deg(qs)}`, r: T`a full circle is 360°`, w: T`Four arcs make the whole circle.`, on: ["qs", "lqs"], hot: ["qs"] });
    L.beat({ title: T`Arc ${Q + Sn + R}`, key: true, m: `${QSR} = ${QS} + ${RS} = ${deg(qs)} + ${deg(y)} = ${deg(qs + y)}`, r: T`arc addition property`, w: T`The arc goes from ${Q} through ${Sn} to ${R}.`, hot: ["qs", "rs"] });
    L.answers.push(`${PR} = ${deg(x)}`, `${QS} = ${deg(qs)}`, `${QSR} = ${deg(qs + y)}`);
    done(L);
    L.check("equal chords", dist(p, q), dist(r, s));
  }
});

/* ---------- crossing chords: one chord's whole length is known ---------- */
def({
  id: "chord-split", chapter, name: T`Intersecting chords: split a chord of known length`,
  fields: [F("pa", T`Length {p}{a} (cm)`, 9), F("pb", T`Length {p}{b} (cm)`, 8), F("s", T`Whole length {c}{d} (cm)`, 18),
    Nm("a", T`1st chord: 1st end`, "M"), Nm("b", T`1st chord: 2nd end`, "N"), Nm("c", T`2nd chord: 1st end`, "R"), Nm("d", T`2nd chord: 2nd end`, "S"), Nm("p", T`Point where they cross`, "D")],
  build(L, v) {
    const { a: A, b: B, c: C, d: D, p: P } = v, pa = v.pa, pb = v.pb, s = v.s, prod = round(pa * pb, 6), disc = round(s * s - 4 * prod, 6);
    if (disc < -1e-9) L.wrong(T`Chord ${C + D} is too short: two parts of it cannot multiply to ${num(prod)}.`);
    const root = Math.sqrt(Math.max(0, disc)), x1 = (s - root) / 2, x2 = (s + root) / 2;
    const big = Math.max(pa, pb, x2), k = 1 / big, p = O0, u = polar(p, 1, 8), w = polar(p, 1, 76);
    const a = mul(u, -pa * k), b = mul(u, pb * k), c = mul(w, -x1 * k), d = mul(w, x2 * k), o = circumcentre(a, b, c), R = dist(o, a);
    L.circle("circle", o, R, { c: "circle" });
    L.seg("AB", a, b); L.seg("CD", c, d);
    L.pt(A, a); L.pt(B, b); L.pt(C, c); L.pt(D, d); L.pt(P, p);
    L.len("l1", p, a, val(v, "pa"), { c: "gold" }); L.len("l2", p, b, val(v, "pb"), { c: "gold" });
    L.len("x1", p, c, num(x1), { c: "mint", hidden: true }); L.len("x2", p, d, num(x2), { c: "mint", hidden: true });
    const CP = P + C, PD = P + D, two = disc > 1e-9, sq = near(root, Math.round(root * 100) / 100);
    L.question = [T`Chords ${A + B} and ${C + D} of a circle cross at ${P} inside the circle.`, `${P + A} = ${val(v, "pa")}, ${P + B} = ${val(v, "pb")}, ${C + D} = ${val(v, "s")}`, T`Find ${CP} and ${PD}.`];
    L.chips = [T`Theorem of internal division of chords`, T`Quadratic equation`];
    read(L, [`${P + A} = ${val(v, "pa")} cm`, `${P + B} = ${val(v, "pb")} cm`, `${C + D} = ${val(v, "s")} cm`], T`One chord is known in two parts, the other only as a whole.`, ["AB", "CD"]);
    L.beat({ kind: "theorem", title: T`The rule for two chords`, m: `${P + A} × ${P + B} = ${P + C} × ${P + D}`, r: T`theorem of internal division of chords`, w: T`Call one part x. The other part is the rest of the chord.`, hot: ["AB", "CD"] });
    L.beat({ title: T`Make the equation`, m: [`${P + C} = x, ${P + D} = ${val(v, "s")} − x`, `x (${val(v, "s")} − x) = ${val(v, "pa")} × ${val(v, "pb")} = ${num(prod)}`, `x² − ${num(s)}x + ${num(prod)} = 0`], w: T`Move everything to one side.`, hot: ["CD"] });
    L.beat({ title: T`Solve it`, key: true, m: sq ? [`(x − ${num(x1)})(x − ${num(x2)}) = 0`, two ? `x = ${num(x1)} ${T`or`} x = ${num(x2)}` : `x = ${num(x1)}`] : [`x = (${num(s)} ± √${num(disc)}) ÷ 2`, `x ≈ ${num(x1)} ${T`or`} x ≈ ${num(x2)}`], w: two ? T`Both values are possible: they are the two parts of the chord.` : T`Both parts are equal.`, on: ["x1", "x2"], hot: ["x1", "x2"] });
    const eq = sq ? "=" : "≈";
    L.answers.push(two ? `${CP} ${eq} ${num(x1)} ${T`or`} ${num(x2)} cm` : `${CP} = ${num(x1)} cm`);
    L.answers.push(two ? `${PD} ${eq} ${num(x2)} ${T`or`} ${num(x1)} cm` : `${PD} = ${num(x1)} cm`);
    done(L, ["x1", "x2"]);
    L.check("product", x1 * x2, pa * pb); L.check("sum", x1 + x2, s); L.check("on circle", dist(o, d), R);
  }
});
})(this);
