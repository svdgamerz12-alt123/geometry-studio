/* Circle: tangents, touching circles, arcs and angles, cyclic quadrilaterals, chords and secants. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const K = node ? require("./core.js") : g.Solve, T = (node ? require("../i18n.js") : g.I18N).T;
const { def, F, S, Nm, PI } = K;
const { num, sg, br, rootOf, pi, round, near, BOOK, exact4, long } = K.m;
const { add, sub, mul, dist, unit, mid, polar, angleAt, cut, circumcentre, foot, dirOf, triangle } = K.v;
const chapter = "circle";
/* the text of a given value: a surd typed in the question stays a surd */
const val = (v, k) => (v.text && v.text[k]) || num(v[k]);
const cm = x => T`${x} cm`;

/* ---------- tangents from an outside point ---------- */
def({
  id: "tan-point", chapter, name: T`Tangent length from an outside point`,
  fields: [
    S("given", T`What is given`, "rd", [["rd", T`Radius and distance from the centre`], ["rt", T`Radius and tangent length`], ["dt", T`Distance and tangent length`]]),
    F("r", T`Radius (cm)`, 6, { show: v => v.given !== "dt" }),
    F("d", T`Length {o}{p} (cm)`, 12, { show: v => v.given !== "rt" }),
    F("t", T`Tangent length (cm)`, 8, { show: v => v.given !== "rd" }),
    S("parts", T`Find`, "all", [["len", T`Only the missing length`], ["angle", T`The length and the angle between the tangents`], ["all", T`Length, angle and area between the tangents and the arc`]]),
    PI(),
    Nm("o", T`Centre name`, "O"), Nm("p", T`Outside point name`, "P"), Nm("ab", T`Points of contact`, "AB")
  ],
  build(L, v) {
    const O = v.o, P = v.p, [A, B] = v.ab, seg = (x, y) => x + y;
    const PA = seg(P, A), PB = seg(P, B), OA = seg(O, A), OB = seg(O, B), OP = seg(O, P);
    let { r, d, t } = v;
    if (v.given === "rd") {
      if (!(d > r)) L.wrong(T`A tangent can be drawn only from a point outside the circle, so ${OP} must be more than the radius.`);
      t = Math.sqrt(d * d - r * r);
    } else if (v.given === "rt") d = Math.hypot(r, t);
    else {
      if (!(d > t)) L.wrong(T`${OP} is the longest side of the right angled triangle, so it must be more than the tangent length.`);
      r = Math.sqrt(d * d - t * t);
    }
    const half = Math.asin(r / d) * 180 / Math.PI, nice = [30, 45, 60].find(a => near(half, a, 1e-9));
    const wantAngle = v.parts !== "len", wantArea = v.parts === "all";
    if (wantAngle && !nice) L.cannot(T`The angle at ${P} is not 30°, 45° or 60° with these values, so it needs trigonometry tables. Choose "Only the missing length".`);
    const given = { rd: [[OA, val(v, "r"), "cm"], [OP, val(v, "d"), "cm"]], rt: [[OA, val(v, "r"), "cm"], [PA, val(v, "t"), "cm"]], dt: [[OP, val(v, "d"), "cm"], [PA, val(v, "t"), "cm"]] }[v.given];
    const find = { rd: PA, rt: OP, dt: OA }[v.given];

    /* the figure, to scale unless one length dwarfs the other */
    const k = d / r, shownK = Math.min(3.6, Math.max(1.16, k)), R = 1, D = shownK, Tt = Math.sqrt(D * D - R * R);
    L.notToScale = !near(shownK, k);
    const o = [0, 0], p = [D, 0], a = [R * R / D, R * Tt / D], b = [a[0], -a[1]];
    L.sector("sector", o, R, -dirOf(a), dirOf(a), { hidden: true, c: "violet" });
    L.region("region", [a, p, b], { c: o, r: R, from: b, to: a }, { c: "gold", hidden: !wantArea });
    L.poly("triA", [o, a, p], { c: "blue", hidden: true });
    L.poly("triB", [o, b, p], { c: "blue", hidden: true });
    L.circle("circle", o, R, { c: "circle" });
    L.seg("PA", p, add(a, mul(unit(sub(a, p)), 0.3)));
    L.seg("PB", p, add(b, mul(unit(sub(b, p)), 0.3)));
    L.seg("OP", o, p, { c: "faint", dash: true });
    L.seg("OA", o, a, { c: "helper", dash: true, hidden: true });
    L.seg("OB", o, b, { c: "helper", dash: true, hidden: true });
    L.right("rA", a, o, p, { hidden: true });
    L.right("rB", b, o, p, { hidden: true });
    L.pt(O, o); L.pt(P, p); L.pt(A, a); L.pt(B, b);
    if (v.given !== "dt") L.txt("lr", polar(o, R * 0.55, 215), T`radius ${val(v, "r")} cm`, { c: "gold" });
    if (v.given !== "rt") L.len("ld", o, p, cm(val(v, "d")), { c: "gold", side: -1 });
    if (v.given !== "rd") L.len("lt", a, p, cm(val(v, "t")), { c: "gold", side: 1 });
    L.len("lr6", o, a, cm(v.given === "dt" ? "?" : val(v, "r")), { c: "gold", side: 1, hidden: true });

    /* values used by the sums */
    const sq = x => round(x * x);
    const q = v.given === "rd" ? { n: sq(d) - sq(r), expr: `${OP}² − ${OA}²`, nums: `${val(v, "d")}² − ${val(v, "r")}²`, mid: `${num(sq(d))} − ${num(sq(r))}` }
      : v.given === "rt" ? { n: sq(r) + sq(t), expr: `${OA}² + ${PA}²`, nums: `${val(v, "r")}² + ${val(v, "t")}²`, mid: `${num(sq(r))} + ${num(sq(t))}` }
      : { n: sq(d) - sq(t), expr: `${OP}² − ${PA}²`, nums: `${val(v, "d")}² − ${val(v, "t")}²`, mid: `${num(sq(d))} − ${num(sq(t))}` };
    const root = rootOf(q.n, "cm"), found = root.value;
    const foundLabel = root.s.exact ? num(root.value) : root.s.rest < 1e4 && root.s.text.length < 9 ? root.s.text : num(root.value);
    L.len("found", ...({ rd: [a, p], rt: [o, p], dt: [o, a] }[v.given]), cm(foundLabel), { c: "mint", side: { rd: 1, rt: -1, dt: 1 }[v.given], hidden: true });
    const tText = v.given === "rd" ? foundLabel : val(v, "t"), tValue = v.given === "rd" ? found : t;
    const rText = v.given === "dt" ? foundLabel : val(v, "r"), rValue = v.given === "dt" ? found : r;

    L.question = [T`From a point ${P}, tangents ${PA} and ${PB} are drawn to a circle with centre ${O}. ${given[0][0]} = ${given[0][1]} cm and ${given[1][0]} = ${given[1][1]} cm.`,
      T`Find ${find}.`, ...(wantAngle ? [T`Find ∠${A + P + B}.`] : []), ...(wantArea ? [T`Find the area enclosed by ${PA}, ${PB} and the minor arc ${A + B}.`] : [])];
    L.chips = [T`Tangent theorem`, T`Pythagoras theorem`, ...(wantAngle ? [T`Tangent segment theorem`] : []), ...(wantArea ? [T`Area of a sector`] : [])];

    L.beat({ kind: "given", title: T`Read the question`, m: [`${given[0][0]} = ${given[0][1]} cm`, `${given[1][0]} = ${given[1][1]} cm`], w: T`${O} is the centre. ${PA} and ${PB} are tangents from the point ${P}, touching the circle at ${A} and ${B}.`, hot: ["PA", "PB"] });
    L.beat({ kind: "helper", head: T`Draw helper lines`, title: T`Join ${OA} and ${OB}`, m: T`Draw seg ${OA} and seg ${OB}.`, w: T`These lines are not in the question. We add them to make two triangles. Both are radii of the circle.`, on: ["OA", "OB", "lr6"], off: v.given !== "dt" ? ["lr"] : [], hot: ["OA", "OB"] });
    L.beat({ kind: "theorem", title: T`Radius meets tangent at 90°`, m: `∠${O + A + P} = ∠${O + B + P} = 90°`, r: T`tangent theorem`, w: T`A tangent is always perpendicular to the radius drawn to the point of contact.`, on: ["rA", "rB"], hot: ["rA", "rB"] });

    /* Pythagoras, with the squares standing on the three sides */
    const lab = (name, value) => `${name}² = ${value}`;
    const sides = [["sqOP", p, o, a, OP, v.given === "rt" ? null : sq(d), "gold"], ["sqOA", o, a, p, OA, v.given === "dt" ? null : sq(r), "mint"], ["sqPA", a, p, o, PA, v.given === "rd" ? null : sq(t), "coral"]];
    const squares = [];
    for (const [id, x, y, away, name, value, c] of sides) {
      L.square(id, x, y, away, lab(name, value == null ? "?" : num(value)), { c, hidden: true, full: true });
      squares.push(id);
      if (value == null) { L.square(id + "2", x, y, away, lab(name, num(q.n)), { c, hidden: true, full: true }); }
    }
    const unknown = { rd: "sqPA", rt: "sqOP", dt: "sqOA" }[v.given];
    L.beat({ head: T`Find ${find}`, title: T`Use Pythagoras theorem in Δ${O + A + P}`, m: `${OP}² = ${OA}² + ${PA}²`, r: T`Pythagoras theorem`, w: T`${OP} faces the right angle, so it is the hypotenuse. The square on it is equal to the other two squares together.`, on: ["triA", ...squares], hot: ["OP", "OA", "PA"] });
    L.beat({ title: T`Put in the lengths`, m: [`${find}² = ${q.nums}`, `${find}² = ${q.mid} = ${num(q.n)}`], w: T`Keep the unknown length alone on one side, then work out the squares.`, on: [unknown + "2"], off: [unknown], hot: [{ rd: "PA", rt: "OP", dt: "OA" }[v.given]] });
    L.beat({ title: T`Take the square root`, key: true, m: root.lines.map((l, i) => i ? l : `${find} = ${l}`), w: root.s.k > 1 && !root.s.exact ? T`${num(q.n)} = ${num(root.s.k * root.s.k)} × ${root.s.rest}, and the square root of ${num(root.s.k * root.s.k)} is ${root.s.k}.` + (root.book ? " " + T`We take √${root.book} = ${BOOK[root.book]}.` : "") : T`A length is positive, so we take the positive square root.`, on: ["found"], off: ["triA", ...squares, unknown + "2"], hot: ["found", { rd: "PA", rt: "OP", dt: "OA" }[v.given]] });
    L.answers.push(`${find} = ${root.short}`);

    if (wantAngle) {
      const both = `∠${A + P + B}`, ap = `∠${A + P + O}`, bp = `∠${B + P + O}`, total = 2 * nice, central = 180 - total;
      L.beat({ kind: "theorem", head: T`Find ∠${A + P + B}`, title: T`The two tangents are equal`, m: [`Δ${O + A + P} ≅ Δ${O + B + P}`, `${PB} = ${PA}`], r: T`hypotenuse-side test`, w: T`Both triangles have the hypotenuse ${OP}, and ${OA} = ${OB}. Fold along ${OP} and one falls on the other.`, on: ["triB"], hot: ["PB", "OB"], flip: { pts: [o, a, p], a: o, b: p } });
      const why = nice === 30 ? { m: [`${OA} = ½ ${OP}`, `∴ ${ap} = 30°`], r: T`converse of 30°-60°-90° theorem`, w: T`In a right angled triangle, if a side is half the hypotenuse, the angle facing it is 30°.`, hot: ["OA", "OP"] }
        : nice === 45 ? { m: [`${OA} = ${PA}`, `∴ ${ap} = 45°`], r: T`isosceles right triangle`, w: T`The two sides at the right angle are equal, so the other two angles are 45° each.`, hot: ["OA", "PA"] }
        : { m: [`${PA} = ½ ${OP}`, `∴ ∠${A + O + P} = 30°, ${ap} = 90° − 30° = 60°`], r: T`converse of 30°-60°-90° theorem`, w: T`The side ${PA} is half the hypotenuse, so the angle facing it is 30°. The two acute angles add to 90°.`, hot: ["PA", "OP"] };
      L.ang("a1", p, o, a, num(nice) + "°", { hidden: true, c: "gold", radius: 0.42 });
      L.ang("a2", p, b, o, num(nice) + "°", { hidden: true, c: "gold", radius: 0.42 });
      L.ang("aP", p, b, a, num(total) + "°", { hidden: true, c: "mint", radius: 0.55 });
      L.beat(Object.assign({ title: T`Find ${ap}` }, why, { on: ["a1", "triA"], hot: [...why.hot, "a1"] }));
      L.beat({ title: T`Add the two halves`, key: true, m: [`${bp} = ${ap} = ${nice}°`, `${both} = ${nice}° + ${nice}° = ${total}°`], r: T`angle addition`, w: T`The lower triangle is congruent to the upper one, so it has the same angle at ${P}.`, on: ["a2", "aP"], off: ["a1", "a2", "triA", "triB"], hot: ["aP"] });
      L.answers.push(`${both} = ${total}°`, `${ap} = ${nice}°`);
      if (wantArea) {
        const quad = O + A + P + B, theta = central, P_ = pi(v.pi, rValue);
        const tSurd = v.given === "rd" && !root.s.exact && root.book ? { k: root.s.k, m: root.s.rest } : null;
        const quadExact = tSurd ? `${num(rValue * tSurd.k)}√${tSurd.m}` : null;
        const quadValue = tSurd ? round(round(rValue * tSurd.k) * BOOK[tSurd.m]) : round(rValue * tValue);
        const sectorValue = round(theta / 360 * P_.v * rValue * rValue), left = round(quadValue - sectorValue);
        L.ang("aO", o, b, a, num(theta) + "°", { hidden: true, c: "mint", radius: 0.26 });
        L.txt("lS", [R * 0.5, 0], T`${num(sectorValue)} cm²`, { hidden: true, c: "violet", full: true });
        L.txt("lA", [R * 1.22 > D * 0.95 ? D * 0.85 : (R + D) / 2.15, 0], T`${num(left)} cm²`, { hidden: true, c: "ink" });
        L.beat({ head: T`Find the area`, title: T`Find ∠${A + O + B}`, m: `∠${A + O + B} = 360° − 90° − 90° − ${total}° = ${theta}°`, r: T`angles of a quadrilateral`, w: T`The four angles of ${quad} add up to 360°.`, on: ["aO"], off: ["found", "lr6"], hot: ["aO"] });
        L.beat({ title: T`Area of the whole shape ${quad}`, m: [`A(□${quad}) = 2 × A(Δ${O + A + P}) = 2 × ½ × ${OA} × ${PA}`, `= ${rText} × ${tText}` + (quadExact ? ` = ${quadExact}` : ""), `${tSurd ? "≈" : sg(rValue * tValue)} ${num(quadValue)} cm²`], w: T`The shape is made of two equal right angled triangles. In each one the sides at the right angle are the base and the height.`, on: ["triA", "triB", "found", "lr6"], off: ["region", "aP"], hot: ["OA", "PA", "OB", "PB"] });
        L.beat({ title: T`Area of the sector ${O}-${A + B}`, m: [`A(${O}-${A + B}) = θ/360 × πr²`, `= ${theta}/360 × ${P_.text} × ${rText}²`, `≈ ${num(sectorValue)} cm²`], r: T`area of a sector`, w: T`The shape also holds a slice of the circle. Its angle is the angle at the centre.`, on: ["sector", "lS"], off: ["triA", "triB"], hot: ["sector", "aO"] });
        L.beat({ title: T`Take the slice away`, key: true, m: [T`Required area` + ` = A(□${quad}) − A(${O}-${A + B})`, `= ${num(quadValue)} − ${num(sectorValue)}`, `= ${num(left)} cm²`], w: T`What is left between the two tangents and the arc is the region asked for.`, on: ["region", "lA"], off: ["found", "lr6", "aO"], move: { sector: [-R * 2.15, 0], lS: [-R * 2.15, 0] }, hot: ["region", "lA"] });
        L.answers.push(T`Area` + ` = ${num(left)} cm²`);
        /* the area found from the drawing itself */
        const exact = r * t - theta / 360 * Math.PI * r * r;
        const N = 4000, pts = [[d, 0]];
        const start = 90 - half; // the point of contact below, then round the arc to the one above
        for (let i = 0; i <= N; i++) pts.push(polar([0, 0], r, -start + 2 * start * i / N));
        let area = 0;
        for (let i = 0; i < pts.length; i++) { const u = pts[i], w = pts[(i + 1) % pts.length]; area += u[0] * w[1] - w[0] * u[1]; }
        L.check("area", Math.abs(area) / 2, exact, 1e-4);
      }
    }
    if (v.dia) L.answers.push(T`diameter` + ` = 2 × ${rText} = ${num(2 * rValue)} cm`);
    L.beat({ kind: "answer", head: T`Answer`, title: T`Answers`, m: [...L.answers], key: true, w: T`These are the final answers.`, hot: ["found", ...(wantAngle ? ["aP"] : []), ...(wantArea ? ["lA"] : [])] });
    /* checked on a figure built from the true lengths */
    const t0 = [r * r / d, r * Math.sqrt(1 - (r / d) ** 2)];
    L.check("PA", dist(t0, [d, 0]), t);
    L.check("radius", dist(t0, [0, 0]), r);
    L.check("right angle", angleAt(t0, [0, 0], [d, 0]), 90);
    if (nice) L.check("half angle", angleAt([d, 0], [0, 0], t0), nice);
  }
});

/* ---------- touching circles ---------- */
def({
  id: "touching", chapter, name: T`Distance between touching circles`,
  fields: [
    S("kind", T`The circles touch`, "ext", [["ext", T`Externally`], ["int", T`Internally`]]),
    S("find", T`Find`, "d", [["d", T`The distance between the centres`], ["r2", T`The other radius`]]),
    F("r1", T`Radius of the first circle (cm)`, 5), F("r2", T`Radius of the second circle (cm)`, 3, { show: v => v.find === "d" }),
    F("d", T`Distance between the centres (cm)`, 8, { show: v => v.find === "r2" }),
    S("other", T`The other circle is`, "small", [["small", T`Smaller than the first`], ["big", T`Bigger than the first`]], { show: v => v.find === "r2" && v.kind === "int" }),
    Nm("a", T`1st centre name`, "A"), Nm("b", T`2nd centre name`, "B"), Nm("t", T`Point of contact name`, "T")
  ],
  build(L, v) {
    const { a: A, b: B, t: Tn } = v, ext = v.kind === "ext", AB = A + B, AT = A + Tn, BT = B + Tn;
    let { r1, r2, d } = v;
    if (v.find === "d") {
      if (!ext && near(r1, r2)) L.wrong(T`Two equal circles cannot touch internally.`);
      d = ext ? r1 + r2 : Math.abs(r1 - r2);
    } else if (ext) {
      r2 = d - r1;
      if (!(r2 > 1e-9)) L.wrong(T`For circles touching externally, the distance between the centres must be more than each radius.`);
    } else {
      r2 = v.other === "small" ? r1 - d : r1 + d;
      if (!(r2 > 1e-9)) L.wrong(T`The smaller circle is inside, so the distance between the centres must be less than the radius of the first circle.`);
    }
    const big = Math.max(r1, r2), shrink = x => Math.max(x / big, 0.28);
    const s1 = shrink(r1), s2 = shrink(r2);
    L.notToScale = !near(s1 * big, r1) || !near(s2 * big, r2) || (!ext && Math.abs(s1 - s2) < 0.08);
    const D1 = !ext && Math.abs(s1 - s2) < 0.08 ? (r1 > r2 ? 1 : 0.8) : s1, D2 = !ext && Math.abs(s1 - s2) < 0.08 ? (r1 > r2 ? 0.8 : 1) : s2;
    const a = [0, 0], first = ext || D1 > D2, b = [ext ? D1 + D2 : first ? D1 - D2 : -(D2 - D1), 0], t = [D1, 0];
    L.circle("c1", a, D1, { c: "circle" }); L.circle("c2", b, D2, { c: "violet" });
    L.seg("line", ext ? a : first ? a : b, ext ? b : t, { c: "faint", dash: true, hidden: true });
    L.seg("r1", a, t, { c: "gold", hidden: true }); L.seg("r2", b, t, { c: "mint", hidden: true });
    L.pt(A, a); L.pt(B, b); L.pt(Tn, t);
    const given = v.find === "d" ? [[T`radius of circle with centre ${A}`, r1, "r1"], [T`radius of circle with centre ${B}`, r2, "r2"]] : [[T`radius of circle with centre ${A}`, r1, "r1"], [AB, d, "d"]];
    const above = (from, to) => to[0] >= from[0] ? 1 : -1;
    L.len("l1", a, t, cm(num(r1)), { c: "gold", side: above(a, t) });
    L.len("l2", b, t, v.find === "d" ? cm(num(r2)) : "?", { c: "mint", side: above(b, t) });
    L.len("ld", a, b, cm(num(d)), { c: v.find === "r2" ? "ink" : "coral", side: -above(a, b), hidden: true });
    L.question = [ext ? T`Two circles with centres ${A} and ${B} touch each other externally at ${Tn}.` : T`Two circles with centres ${A} and ${B} touch each other internally at ${Tn}.`,
      ...given.map(([n, x]) => `${n} = ${num(x)} cm`), v.find === "d" ? T`Find ${AB}.` : T`Find the radius of the circle with centre ${B}.`];
    L.chips = [T`Theorem of touching circles`];
    L.beat({ kind: "given", title: T`Read the question`, m: given.map(([n, x]) => `${n} = ${num(x)} cm`), w: ext ? T`The two circles lie outside each other and meet at just one point.` : T`One circle lies inside the other and they meet at just one point.`, hot: ["c1", "c2"] });
    L.beat({ kind: "theorem", title: T`Where the circles touch`, m: ext ? `${A} − ${Tn} − ${B}` : first ? `${A} − ${B} − ${Tn}` : `${B} − ${A} − ${Tn}`, r: T`theorem of touching circles`, w: T`The point of contact of two touching circles lies on the line joining their centres. So the three points are on one straight line.`, on: ["line"], hot: ["line"] });
    L.beat({ title: T`Mark the radii`, m: [`${AT} = ${num(r1)} cm`, v.find === "d" ? `${BT} = ${num(r2)} cm` : `${BT} = ?`], w: T`Each segment from a centre to the point of contact is a radius of that circle.`, on: ["r1", "r2"], hot: ["r1", "r2", "l1", "l2"] });
    if (v.find === "d") {
      const m = ext ? [`${AB} = ${AT} + ${BT}`, `= ${num(r1)} + ${num(r2)}`, `= ${num(d)} cm`] : [`${AB} = ${first ? `${AT} − ${BT}` : `${BT} − ${AT}`}`, `= ${num(Math.max(r1, r2))} − ${num(Math.min(r1, r2))}`, `= ${num(d)} cm`];
      L.beat({ title: ext ? T`Add the radii` : T`Subtract the radii`, key: true, m, w: ext ? T`Outside each other: the distance between the centres is the sum of the radii.` : T`One inside the other: the distance between the centres is the difference of the radii.`, on: ["ld"], hot: ["ld"] });
      L.answers.push(`${AB} = ${num(d)} cm`);
    } else {
      const m = ext ? [`${AB} = ${AT} + ${BT}`, `${num(d)} = ${num(r1)} + ${BT}`, `${BT} = ${num(d)} − ${num(r1)} = ${num(r2)} cm`]
        : v.other === "small" ? [`${AB} = ${AT} − ${BT}`, `${num(d)} = ${num(r1)} − ${BT}`, `${BT} = ${num(r1)} − ${num(d)} = ${num(r2)} cm`]
        : [`${AB} = ${BT} − ${AT}`, `${num(d)} = ${BT} − ${num(r1)}`, `${BT} = ${num(d)} + ${num(r1)} = ${num(r2)} cm`];
      L.beat({ title: T`Find the other radius`, key: true, m, w: T`Put the known lengths in, then solve for the unknown radius.`, on: ["ld"], hot: ["r2", "l2"] });
      L.answers.push(T`radius` + ` = ${num(r2)} cm`);
    }
    L.beat({ kind: "answer", head: T`Answer`, title: T`Answers`, m: [...L.answers], key: true, w: T`These are the final answers.`, hot: ["ld"] });
    /* the point of contact must be on both circles */
    const bx = ext ? r1 + r2 : r1 - r2, tx = r1;
    L.check("on first", Math.abs(tx), r1); L.check("on second", Math.abs(tx - bx), r2); L.check("centres", Math.abs(bx), d);
  }
});

/* ---------- three circles touching one another ---------- */
def({
  id: "three-touching", chapter, name: T`Radii of three touching circles`,
  fields: [
    S("find", T`Find`, "radii", [["radii", T`The radii, from the sides of the triangle`], ["sides", T`The sides of the triangle, from the radii`]]),
    F("ab", T`Length {n0}{n1} (cm)`, 7, { show: v => v.find === "radii" }), F("bc", T`Length {n1}{n2} (cm)`, 9, { show: v => v.find === "radii" }), F("ca", T`Length {n2}{n0} (cm)`, 8, { show: v => v.find === "radii" }),
    F("r1", T`Radius at the 1st centre (cm)`, 3, { show: v => v.find === "sides" }), F("r2", T`Radius at the 2nd centre (cm)`, 4, { show: v => v.find === "sides" }), F("r3", T`Radius at the 3rd centre (cm)`, 5, { show: v => v.find === "sides" }),
    Nm("names", T`Centres`, "ABC")
  ],
  build(L, v) {
    const [A, B, C] = v.names;
    let { ab, bc, ca, r1, r2, r3 } = v;
    if (v.find === "radii") {
      r1 = (ab + ca - bc) / 2; r2 = (ab + bc - ca) / 2; r3 = (bc + ca - ab) / 2;
      if (!(r1 > 1e-9 && r2 > 1e-9 && r3 > 1e-9)) L.wrong(T`Any two sides of the triangle together must be longer than the third side.`);
    } else { ab = r1 + r2; bc = r2 + r3; ca = r3 + r1; }
    const { A: a, B: b, C: c } = triangle(bc, ca, ab), sc = 3 / Math.max(ab, bc, ca), [p, q, r] = [a, b, c].map(x => mul(x, sc));
    L.circle("c1", p, r1 * sc, { c: "circle" }); L.circle("c2", q, r2 * sc, { c: "violet" }); L.circle("c3", r, r3 * sc, { c: "mint" });
    L.seg("AB", p, q, { c: "ink", hidden: true }); L.seg("BC", q, r, { c: "ink", hidden: true }); L.seg("CA", r, p, { c: "ink", hidden: true });
    L.pt(A, p); L.pt(B, q); L.pt(C, r);
    const sides = [[A + B, ab, "AB", p, q], [B + C, bc, "BC", q, r], [C + A, ca, "CA", r, p]];
    const centre = mul(add(add(p, q), r), 1 / 3);
    for (const [name, x, id, u, w] of sides) L.len("l" + id, u, w, v.find === "radii" ? cm(num(x)) : cm(num(x)), { c: "gold", hidden: v.find === "sides", away: centre });
    L.question = [T`Three circles with centres ${A}, ${B} and ${C} touch one another externally.`, ...(v.find === "radii" ? [sides.map(([n, x]) => `${n} = ${num(x)} cm`).join(", "), T`Find the radius of each circle.`] : [T`Their radii are ${num(r1)} cm, ${num(r2)} cm and ${num(r3)} cm.`, T`Find the sides of Δ${A + B + C}.`])];
    L.chips = [T`Theorem of touching circles`];
    L.beat({ kind: "given", title: T`Read the question`, m: v.find === "radii" ? sides.map(([n, x]) => `${n} = ${num(x)} cm`) : [r1, r2, r3].map((x, i) => `r${"₁₂₃"[i]} = ${num(x)} cm`), w: T`Each circle touches the other two from outside.`, hot: ["c1", "c2", "c3"] });
    L.beat({ kind: "theorem", title: T`Join the centres`, m: [`${A + B} = r₁ + r₂`, `${B + C} = r₂ + r₃`, `${C + A} = r₃ + r₁`], r: T`theorem of touching circles`, w: T`The point of contact lies on the line joining the centres, so each side is the sum of two radii. Call the radii r₁, r₂ and r₃.`, on: ["AB", "BC", "CA"], hot: ["AB", "BC", "CA"] });
    if (v.find === "sides") {
      sides.forEach(([name, x, id], i) => {
        const [u, w] = [[r1, r2], [r2, r3], [r3, r1]][i];
        L.beat({ title: T`Find ${name}`, key: true, m: `${name} = ${num(u)} + ${num(w)} = ${num(x)} cm`, w: T`Add the two radii that lie on this side.`, on: ["l" + id], hot: [id, "l" + id] });
        L.answers.push(`${name} = ${num(x)} cm`);
      });
    } else {
      const total = (ab + bc + ca) / 2;
      L.beat({ title: T`Add all three`, m: [`2 (r₁ + r₂ + r₃) = ${num(ab)} + ${num(bc)} + ${num(ca)} = ${num(2 * total)}`, `r₁ + r₂ + r₃ = ${num(total)}`], w: T`Every radius is counted twice when the three sides are added.`, hot: ["AB", "BC", "CA"] });
      [[r1, A, bc, "c1"], [r2, B, ca, "c2"], [r3, C, ab, "c3"]].forEach(([x, name, opposite, id], i) => {
        const corner = [p, q, r][i], away = unit(sub(corner, centre));
        L.txt("rr" + i, add(corner, mul(away, x * sc * 0.55)), `${num(x)}`, { c: "coral", hidden: true });
        L.beat({ title: T`Radius of the circle with centre ${name}`, key: true, m: `r${"₁₂₃"[i]} = ${num(total)} − ${num(opposite)} = ${num(x)} cm`, w: T`Take away the side made of the other two radii.`, on: ["rr" + i], hot: [id, "rr" + i] });
        L.answers.push(T`radius at ${name}` + ` = ${num(x)} cm`);
      });
    }
    L.beat({ kind: "answer", head: T`Answer`, title: T`Answers`, m: [...L.answers], key: true, w: T`These are the final answers.` });
    L.check("AB", dist(a, b), r1 + r2); L.check("BC", dist(b, c), r2 + r3); L.check("CA", dist(c, a), r3 + r1);
  }
});

/* ---------- a chord and its distance from the centre ---------- */
def({
  id: "chord-distance", chapter, name: T`Chord, radius and distance from the centre`,
  fields: [
    S("find", T`Find`, "chord", [["chord", T`The length of the chord`], ["dist", T`The distance of the chord from the centre`], ["radius", T`The radius`]]),
    F("r", T`Radius (cm)`, 5, { show: v => v.find !== "radius" }), F("h", T`Distance of the chord from the centre (cm)`, 3, { show: v => v.find !== "dist" }),
    F("c", T`Length of the chord (cm)`, 8, { show: v => v.find !== "chord" }),
    Nm("o", T`Centre name`, "O"), Nm("ab", T`Chord name`, "AB"), Nm("m", T`Foot of the perpendicular`, "M")
  ],
  build(L, v) {
    const O = v.o, [A, B] = v.ab, M = v.m, AB = A + B, OM = O + M, OA = O + A, AM = A + M;
    let { r, h, c } = v;
    if (v.find === "chord") {
      if (!(r > h)) L.wrong(T`A chord must be closer to the centre than the radius.`);
      c = 2 * Math.sqrt(r * r - h * h);
    } else if (v.find === "dist") {
      if (c > 2 * r * (1 + 1e-12)) L.wrong(T`No chord can be longer than the diameter.`);
      h = Math.sqrt(Math.max(0, r * r - c * c / 4));
    } else r = Math.hypot(h, c / 2);
    const k = Math.min(0.94, Math.max(0.2, h / r)), w = Math.sqrt(1 - k * k);
    L.notToScale = !near(k, h / r);
    const o = [0, 0], a = [-w, -k], b = [w, -k], m = [0, -k];
    L.circle("circle", o, 1, { c: "circle" });
    L.seg("AB", a, b); L.seg("OM", o, m, { c: "helper", dash: true, hidden: true }); L.seg("OA", o, a, { c: "helper", dash: true, hidden: true });
    L.right("rM", m, o, b, { hidden: true });
    L.poly("tri", [o, m, a], { c: "blue", hidden: true });
    L.pt(O, o); L.pt(A, a); L.pt(B, b); L.pt(M, m, { hidden: true });
    if (v.find !== "chord") L.len("lc", a, b, cm(num(c)), { c: "gold", side: -1 });
    if (v.find !== "dist") L.len("lh", o, m, cm(num(h)), { c: "gold", side: -1, hidden: true });
    if (v.find !== "radius") L.len("lr", o, a, cm(num(r)), { c: "gold", side: -1, hidden: true });
    const half = c / 2, sq = x => round(x * x);
    L.question = [T`${AB} is a chord of a circle with centre ${O}.`, ...(v.find === "chord" ? [T`The radius is ${num(r)} cm and the chord is ${num(h)} cm away from the centre.`, T`Find the length of ${AB}.`] : v.find === "dist" ? [T`The radius is ${num(r)} cm and ${AB} = ${num(c)} cm.`, T`Find the distance of the chord from the centre.`] : [T`${AB} = ${num(c)} cm and it is ${num(h)} cm away from the centre.`, T`Find the radius.`])];
    L.chips = [T`Perpendicular from the centre`, T`Pythagoras theorem`];
    L.beat({ kind: "given", title: T`Read the question`, m: [v.find !== "chord" ? `${AB} = ${num(c)} cm` : `${OA} = ${num(r)} cm`, v.find !== "dist" ? T`distance from centre` + ` = ${num(h)} cm` : `${OA} = ${num(r)} cm`], w: T`The distance of a chord from the centre is measured along the perpendicular.`, hot: ["AB"] });
    L.beat({ kind: "helper", head: T`Draw helper lines`, title: T`Drop a perpendicular`, m: T`Draw seg ${OM} ⟂ chord ${AB}, and join seg ${OA}.`, w: T`${OM} shows the distance of the chord from the centre. ${OA} is a radius.`, on: ["OM", "OA", "p" + M, "rM", "tri", ...(v.find !== "dist" ? ["lh"] : []), ...(v.find !== "radius" ? ["lr"] : [])], hot: ["OM", "OA"] });
    let answer;
    const half_ = num(half);
    if (v.find === "chord") {
      const n = sq(r) - sq(h), root = rootOf(n, "cm"), whole = round(2 * root.value);
      L.beat({ title: T`Use Pythagoras theorem in Δ${O + M + A}`, m: [`${AM}² = ${OA}² − ${OM}²`, `= ${num(r)}² − ${num(h)}² = ${num(n)}`, ...root.lines.map((l, i) => i ? l : `${AM} = ${l}`)], r: T`Pythagoras theorem`, w: T`${OA} is the hypotenuse of this right angled triangle.`, hot: ["OA", "OM"] });
      L.len("lf", a, b, cm(num(whole)), { c: "mint", side: -1, hidden: true });
      L.beat({ kind: "theorem", title: T`The perpendicular cuts the chord in half`, key: true, m: [`${AB} = 2 × ${AM}`, `= 2 × ${num(root.value)} = ${num(whole)} cm`], r: T`perpendicular from centre bisects the chord`, w: T`A perpendicular drawn from the centre to a chord passes through the middle of the chord.`, on: ["lf"], hot: ["AB", "lf"] });
      answer = `${AB} = ${num(whole)} cm`;
    } else {
      L.beat({ kind: "theorem", title: T`The perpendicular cuts the chord in half`, m: `${AM} = ½ ${AB} = ${half_} cm`, r: T`perpendicular from centre bisects the chord`, w: T`A perpendicular drawn from the centre to a chord passes through the middle of the chord.`, hot: ["AB"] });
      const n = v.find === "dist" ? sq(r) - sq(half) : sq(h) + sq(half), root = rootOf(Math.max(0, n), "cm"), name = v.find === "dist" ? OM : OA;
      L.len("lf", o, v.find === "dist" ? m : a, cm(num(root.value)), { c: "mint", side: -1, hidden: true });
      L.beat({ title: T`Use Pythagoras theorem in Δ${O + M + A}`, key: true, m: v.find === "dist" ? [`${OM}² = ${OA}² − ${AM}²`, `= ${num(r)}² − ${half_}² = ${num(n)}`, ...root.lines.map((l, i) => i ? l : `${OM} = ${l}`)] : [`${OA}² = ${OM}² + ${AM}²`, `= ${num(h)}² + ${half_}² = ${num(n)}`, ...root.lines.map((l, i) => i ? l : `${OA} = ${l}`)], r: T`Pythagoras theorem`, w: T`${OA} is the hypotenuse of this right angled triangle.`, on: ["lf"], hot: ["OA", "OM", "lf"] });
      answer = v.find === "dist" ? T`distance from centre` + ` = ${root.short}` : T`radius` + ` = ${root.short}`;
    }
    L.answers.push(answer);
    L.beat({ kind: "answer", head: T`Answer`, title: T`Answers`, m: [...L.answers], key: true, w: T`These are the final answers.`, hot: ["lf"] });
    const x = Math.sqrt(Math.max(0, r * r - h * h));
    L.check("chord", 2 * x, c, 1e-5); L.check("radius", Math.hypot(x, h), r);
  }
});

/* ---------- arcs, central angles and inscribed angles ---------- */
def({
  id: "arc-angle", chapter, name: T`Measures of arcs and inscribed angles`,
  fields: [
    S("given", T`What is given`, "central", [["central", T`The angle at the centre`], ["inscribed", T`The inscribed angle`], ["major", T`The measure of the major arc`], ["minor", T`The measure of the minor arc`]]),
    F("x", T`Its measure in degrees`, 100, { max: 360 }),
    Nm("o", T`Centre name`, "O"), Nm("ab", T`Ends of the arc`, "AB"), Nm("c", T`Point on the major arc`, "C")
  ],
  build(L, v) {
    const O = v.o, [A, B] = v.ab, C = v.c, x = v.x, AB = A + B;
    if (v.given === "central" || v.given === "minor") { if (!(x <= 180)) L.wrong(T`A minor arc and its central angle are at most 180°.`); }
    if (v.given === "inscribed" && !(x <= 90)) L.wrong(T`An inscribed angle standing on a minor arc is at most 90°.`);
    if (v.given === "major" && !(x >= 180 && x < 360)) L.wrong(T`A major arc is between 180° and 360°.`);
    const arc = v.given === "inscribed" ? 2 * x : v.given === "major" ? 360 - x : x;
    const big = 360 - arc, ins = arc / 2, shown = Math.min(180, Math.max(24, arc));
    L.notToScale = !near(shown, arc);
    const o = [0, 0], a = polar(o, 1, 270 - shown / 2), b = polar(o, 1, 270 + shown / 2), c = polar(o, 1, 100);
    L.circle("circle", o, 1, { c: "circle" });
    L.arc("minor", o, 1, 270 - shown / 2, 270 + shown / 2, { c: "gold", wide: true, hidden: true });
    L.arc("major", o, 1, 270 + shown / 2, 270 - shown / 2, { c: "violet", wide: true, hidden: true });
    L.seg("OA", o, a, { c: "mint", hidden: true }); L.seg("OB", o, b, { c: "mint", hidden: true });
    L.seg("CA", c, a, { c: "coral", hidden: true }); L.seg("CB", c, b, { c: "coral", hidden: true });
    L.ang("aO", o, a, b, num(arc) + "°", { hidden: true, c: "mint", radius: 0.25 });
    L.ang("aC", c, a, b, num(ins) + "°", { hidden: true, c: "coral", radius: 0.32 });
    L.txt("lm", polar(o, 1.2, 270), num(arc) + "°", { hidden: true, c: "gold" });
    L.txt("lM", polar(o, 1.2, 45), num(big) + "°", { hidden: true, c: "violet" });
    L.pt(O, o); L.pt(A, a); L.pt(B, b); L.pt(C, c);
    const centre = `∠${A + O + B}`, inscribed = `∠${A + C + B}`, minor = `m(arc ${AB})`, major = `m(arc ${A + C + B})`;
    const what = { central: [centre, x], inscribed: [inscribed, x], major: [major, x], minor: [minor, x] }[v.given];
    const asks = [minor, major, centre, inscribed].filter(n => n !== what[0]);
    L.question = [T`${A}, ${B} and ${C} are points on a circle with centre ${O}. ${C} is on the major arc.`, `${what[0]} = ${num(what[1])}°`, T`Find ${asks.join(", ")}.`];
    L.chips = [T`Measure of an arc`, T`Inscribed angle theorem`];
    L.beat({ kind: "given", title: T`Read the question`, m: `${what[0]} = ${num(what[1])}°`, w: T`The minor arc ${AB} is the shorter way from ${A} to ${B}. The major arc goes the long way, through ${C}.`, on: v.given === "central" ? ["OA", "OB", "aO"] : v.given === "inscribed" ? ["CA", "CB", "aC"] : v.given === "major" ? ["major", "lM"] : ["minor", "lm"], hot: v.given === "central" ? ["aO"] : v.given === "inscribed" ? ["aC"] : v.given === "major" ? ["major"] : ["minor"] });
    const steps = [];
    if (v.given === "inscribed") steps.push({ kind: "theorem", title: T`Find the minor arc`, m: `${minor} = 2 × ${inscribed} = 2 × ${num(x)}° = ${num(arc)}°`, r: T`inscribed angle theorem`, w: T`An inscribed angle is half of the arc it stands on, so the arc is twice the angle.`, on: ["minor", "lm"], hot: ["minor", "aC"] });
    if (v.given === "major") steps.push({ title: T`Find the minor arc`, m: `${minor} = 360° − ${num(x)}° = ${num(arc)}°`, r: T`a full circle is 360°`, w: T`The minor arc and the major arc together make the whole circle.`, on: ["minor", "lm"], hot: ["minor", "major"] });
    if (v.given !== "central") steps.push({ kind: "theorem", title: T`Angle at the centre`, m: `${centre} = ${minor} = ${num(arc)}°`, r: T`measure of an arc`, w: T`The measure of a minor arc is the measure of its angle at the centre.`, on: ["OA", "OB", "aO", "minor"], hot: ["aO", "minor"] });
    else steps.push({ kind: "theorem", title: T`Measure of the minor arc`, m: `${minor} = ${centre} = ${num(arc)}°`, r: T`measure of an arc`, w: T`The measure of a minor arc is the measure of its angle at the centre.`, on: ["minor", "lm"], hot: ["aO", "minor"] });
    if (v.given !== "major") steps.push({ title: T`Find the major arc`, m: `${major} = 360° − ${num(arc)}° = ${num(big)}°`, r: T`a full circle is 360°`, w: T`Whatever is not in the minor arc is in the major arc.`, on: ["major", "lM"], hot: ["major"] });
    if (v.given !== "inscribed") steps.push({ kind: "theorem", title: T`The inscribed angle`, m: `${inscribed} = ½ ${minor} = ½ × ${num(arc)}° = ${num(ins)}°`, r: T`inscribed angle theorem`, w: T`An inscribed angle is half of the arc it stands on.`, on: ["CA", "CB", "aC"], hot: ["aC", "minor"] });
    for (const s of steps) L.beat(Object.assign({ key: true }, s));
    for (const n of asks) L.answers.push(`${n} = ${num({ [minor]: arc, [major]: big, [centre]: arc, [inscribed]: ins }[n])}°`);
    L.beat({ kind: "answer", head: T`Answer`, title: T`Answers`, m: [...L.answers], key: true, w: T`These are the final answers.`, hot: ["aO", "aC"] });
    const p = polar(o, 1, 270 - arc / 2), q = polar(o, 1, 270 + arc / 2);
    L.check("central", angleAt(o, p, q), arc); L.check("inscribed", angleAt(polar(o, 1, 100), p, q), ins);
  }
});

/* ---------- cyclic quadrilaterals ---------- */
function cyclic(L, names, i, x) {
  const V = [], half = (360 - 2 * x) / 2, at = 135;
  const angle = [at, at + half, at + half + x, at + half + 2 * x];
  for (let k = 0; k < 4; k++) V[(i + k) % 4] = polar([0, 0], 1, angle[k]);
  L.circle("circle", [0, 0], 1, { c: "circle" });
  for (let k = 0; k < 4; k++) L.seg("s" + k, V[k], V[(k + 1) % 4]);
  for (let k = 0; k < 4; k++) L.pt(names[k], V[k]);
  return V;
}
def({
  id: "cyclic", chapter, name: T`Angles of a cyclic quadrilateral`,
  fields: [
    Nm("names", T`Name of the quadrilateral`, "ABCD"),
    S("which", T`The given angle is at`, "0", [["0", T`1st letter`], ["1", T`2nd letter`], ["2", T`3rd letter`], ["3", T`4th letter`]]),
    F("x", T`Its measure in degrees`, 75, { max: 360 })
  ],
  build(L, v) {
    const n = v.names, i = +v.which, j = (i + 2) % 4, x = v.x, y = 180 - x, Q = n;
    if (!(x < 180)) L.wrong(T`An angle of a cyclic quadrilateral is less than 180°.`);
    const shown = Math.min(152, Math.max(28, x));
    L.notToScale = !near(shown, x);
    const V = cyclic(L, n, i, shown), name = k => "∠" + n[k];
    L.ang("a1", V[i], V[(i + 1) % 4], V[(i + 3) % 4], num(x) + "°", { c: "gold", radius: 0.26 });
    L.ang("a2", V[j], V[(j + 1) % 4], V[(j + 3) % 4], num(y) + "°", { c: "mint", radius: 0.26, hidden: true });
    L.question = [T`${"□" + Q} is a cyclic quadrilateral.`, `${name(i)} = ${num(x)}°`, T`Find ${name(j)}.`];
    L.chips = [T`Cyclic quadrilateral theorem`];
    L.beat({ kind: "given", title: T`Read the question`, m: `${name(i)} = ${num(x)}°`, w: T`A cyclic quadrilateral has all four of its corners on one circle.`, hot: ["a1"] });
    L.beat({ kind: "theorem", title: T`Opposite angles`, m: `${name(i)} + ${name(j)} = 180°`, r: T`cyclic quadrilateral theorem`, w: T`Opposite angles of a cyclic quadrilateral are supplementary: together they make 180°.`, on: ["a2"], hot: ["a1", "a2"] });
    L.beat({ title: T`Solve`, key: true, m: [`${num(x)}° + ${name(j)} = 180°`, `${name(j)} = 180° − ${num(x)}° = ${num(y)}°`], w: T`Take the known angle away from 180°.`, on: ["a2"], hot: ["a2"] });
    L.answers.push(`${name(j)} = ${num(y)}°`);
    L.beat({ kind: "answer", head: T`Answer`, title: T`Answers`, m: [...L.answers], key: true, w: T`These are the final answers.`, hot: ["a2"] });
    L.check("given", angleAt(V[i], V[(i + 1) % 4], V[(i + 3) % 4]), shown);
    L.check("opposite", angleAt(V[j], V[(j + 1) % 4], V[(j + 3) % 4]), 180 - shown);
  }
});
const expr = (a, b) => (near(a, 1) ? "x" : near(a, -1) ? "−x" : num(a) + "x") + (near(b, 0) ? "" : b < 0 ? " − " + num(-b) : " + " + num(b));
def({
  id: "cyclic-x", chapter, name: T`Find x in a cyclic quadrilateral`,
  fields: [
    Nm("names", T`Name of the quadrilateral`, "MRPN"),
    S("pair", T`The two angles are at`, "1", [["0", T`1st and 3rd letters`], ["1", T`2nd and 4th letters`]]),
    F("a", T`1st angle: number with x`, 5, { signed: true }), F("b", T`1st angle: number added`, -13, { signed: true }),
    F("c", T`2nd angle: number with x`, 4, { signed: true }), F("d", T`2nd angle: number added`, 4, { signed: true })
  ],
  build(L, v) {
    const n = v.names, i = +v.pair, j = i + 2, { a, b, c, d } = v;
    if (near(a + c, 0)) L.wrong(T`The x terms cancel, so x cannot be found from these angles.`);
    const x = (180 - b - d) / (a + c), p = a * x + b, q = c * x + d;
    if (!(p > 0 && q > 0 && p < 180 && q < 180)) L.wrong(T`These expressions do not give two angles between 0° and 180°.`);
    const shown = Math.min(152, Math.max(28, p));
    L.notToScale = !near(shown, p);
    const V = cyclic(L, n, i, shown), name = k => "∠" + n[k];
    L.ang("a1", V[i], V[(i + 1) % 4], V[(i + 3) % 4], `(${expr(a, b)})°`, { c: "gold", radius: 0.24 });
    L.ang("a2", V[j % 4], V[(j + 1) % 4], V[(j + 3) % 4], `(${expr(c, d)})°`, { c: "coral", radius: 0.24 });
    L.ang("b1", V[i], V[(i + 1) % 4], V[(i + 3) % 4], num(p) + "°", { c: "mint", radius: 0.24, hidden: true });
    L.ang("b2", V[j % 4], V[(j + 1) % 4], V[(j + 3) % 4], num(q) + "°", { c: "mint", radius: 0.24, hidden: true });
    L.question = [T`${"□" + n} is a cyclic quadrilateral.`, `${name(i)} = (${expr(a, b)})°, ${name(j)} = (${expr(c, d)})°`, T`Find ${name(i)} and ${name(j)}.`];
    L.chips = [T`Cyclic quadrilateral theorem`];
    L.beat({ kind: "given", title: T`Read the question`, m: [`${name(i)} = (${expr(a, b)})°`, `${name(j)} = (${expr(c, d)})°`], w: T`The two angles are opposite corners of a cyclic quadrilateral.`, hot: ["a1", "a2"] });
    L.beat({ kind: "theorem", title: T`Opposite angles`, m: `${name(i)} + ${name(j)} = 180°`, r: T`cyclic quadrilateral theorem`, w: T`Opposite angles of a cyclic quadrilateral are supplementary: together they make 180°.`, hot: ["a1", "a2"] });
    L.beat({ title: T`Form the equation`, m: [`(${expr(a, b)}) + (${expr(c, d)}) = 180`, `${expr(a + c, b + d)} = 180`], w: T`Add the two expressions. Join the x terms, then join the plain numbers.`, hot: ["a1", "a2"] });
    L.beat({ title: T`Solve for x`, m: [`${expr(a + c, 0)} = 180 ${b + d < 0 ? "+" : "−"} ${num(Math.abs(b + d))} = ${num(180 - b - d)}`, `x = ${num(180 - b - d)} ÷ ${br(a + c)} ${exact4(x) ? "=" : "≈"} ${long(x)}`], w: T`Move the number to the other side and divide by the number with x.` });
    const xIn = x < 0 ? `(${long(x)})` : long(x);
    L.beat({ title: T`Put x back`, key: true, m: [`${name(i)} = ${br(a)} × ${xIn} + ${br(b)} ${sg(p)} ${num(p)}°`, `${name(j)} = ${br(c)} × ${xIn} + ${br(d)} ${sg(q)} ${num(q)}°`], w: T`Check: the two answers must add up to 180°.`, on: ["b1", "b2"], off: ["a1", "a2"], hot: ["b1", "b2"] });
    L.answers.push(`x ${exact4(x) ? "=" : "≈"} ${long(x)}`, `${name(i)} = ${num(p)}°`, `${name(j)} = ${num(q)}°`);
    L.beat({ kind: "answer", head: T`Answer`, title: T`Answers`, m: [...L.answers], key: true, w: T`These are the final answers.`, hot: ["b1", "b2"] });
    L.check("sum", p + q, 180);
    L.check("figure", angleAt(V[i], V[(i + 1) % 4], V[(i + 3) % 4]) + angleAt(V[j % 4], V[(j + 1) % 4], V[(j + 3) % 4]), 180);
  }
});

/* ---------- the angle between a tangent and a chord ---------- */
def({
  id: "tan-chord", chapter, name: T`Tangent–chord angle theorem`,
  fields: [
    S("given", T`What is given`, "angle", [["angle", T`The angle between tangent and chord`], ["arc", T`The measure of the arc inside that angle`]]),
    F("x", T`Its measure in degrees`, 58, { max: 360 }),
    Nm("a", T`Point of contact`, "A"), Nm("b", T`Other end of the chord`, "B"), Nm("c", T`Point on the other arc`, "C"), Nm("t", T`Point on the tangent`, "T")
  ],
  build(L, v) {
    const { a: A, b: B, c: C, t: Tn } = v, angle = v.given === "angle" ? v.x : v.x / 2, arc = 2 * angle;
    if (!(angle < 180)) L.wrong(v.given === "angle" ? T`The angle between a tangent and a chord is less than 180°.` : T`An arc is less than 360°.`);
    const shown = Math.min(150, Math.max(22, angle));
    L.notToScale = !near(shown, angle);
    const o = [0, 0], a = [0, -1], b = polar(o, 1, 270 + 2 * shown), c = polar(o, 1, 90 + shown), t = [1.35, -1];
    L.circle("circle", o, 1, { c: "circle" });
    L.arc("arc", o, 1, 270, 270 + 2 * shown, { c: "gold", wide: true, hidden: v.given === "angle" });
    L.seg("tangent", [-1.35, -1], t); L.seg("AB", a, b);
    L.seg("CA", c, a, { c: "coral", hidden: true }); L.seg("CB", c, b, { c: "coral", hidden: true });
    L.ang("aA", a, t, b, num(angle) + "°", { c: "mint", radius: 0.3, hidden: v.given === "arc" });
    L.ang("aC", c, a, b, num(angle) + "°", { c: "coral", radius: 0.3, hidden: true });
    L.txt("larc", polar(o, 1.22, 270 + shown), num(arc) + "°", { c: "gold", hidden: v.given === "angle" });
    L.pt(A, a); L.pt(B, b); L.pt(C, c); L.pt(Tn, t);
    const between = `∠${Tn + A + B}`, arcName = `m(arc ${A + B})`, inside = `∠${A + C + B}`;
    L.question = [T`Line ${A + Tn} is a tangent at ${A}, ${A + B} is a chord and ${C} is a point on the other arc.`, v.given === "angle" ? `${between} = ${num(angle)}°` : `${arcName} = ${num(arc)}°`, v.given === "angle" ? T`Find ${arcName} and ${inside}.` : T`Find ${between} and ${inside}.`];
    L.chips = [T`Tangent secant angle theorem`, T`Inscribed angle theorem`];
    L.beat({ kind: "given", title: T`Read the question`, m: v.given === "angle" ? `${between} = ${num(angle)}°` : `${arcName} = ${num(arc)}°`, w: T`The line touches the circle at ${A}. The chord starts from the same point.`, hot: ["tangent", "AB"] });
    L.beat({ kind: "theorem", title: T`Tangent and chord`, m: `${between} = ½ ${arcName}`, r: T`tangent secant angle theorem`, w: T`The angle between a tangent and a chord is half of the arc lying inside the angle.`, on: ["arc", "aA"], hot: ["aA", "arc"] });
    if (v.given === "angle") L.beat({ title: T`Find the arc`, key: true, m: `${arcName} = 2 × ${num(angle)}° = ${num(arc)}°`, w: T`The arc is twice the angle.`, on: ["larc", "arc"], hot: ["arc", "larc"] });
    else L.beat({ title: T`Find the angle`, key: true, m: `${between} = ½ × ${num(arc)}° = ${num(angle)}°`, w: T`Take half of the arc.`, on: ["aA"], hot: ["aA"] });
    L.beat({ kind: "theorem", head: T`The angle in the other segment`, title: T`Find ${inside}`, key: true, m: `${inside} = ½ ${arcName} = ${num(angle)}°`, r: T`inscribed angle theorem`, w: T`${C} is on the other side, and its angle stands on the same arc. So it equals the angle between the tangent and the chord.`, on: ["CA", "CB", "aC"], hot: ["aC", "arc"] });
    L.answers.push(v.given === "angle" ? `${arcName} = ${num(arc)}°` : `${between} = ${num(angle)}°`, `${inside} = ${num(angle)}°`);
    L.beat({ kind: "answer", head: T`Answer`, title: T`Answers`, m: [...L.answers], key: true, w: T`These are the final answers.`, hot: ["aA", "aC"] });
    L.check("at contact", angleAt(a, t, b), shown); L.check("alternate", angleAt(c, a, b), shown);
  }
});

/* ---------- chords crossing inside, secants from outside, tangent with secant ---------- */
/* four lengths with x1 × x2 = y1 × y2, one of them unknown */
function solveProduct(v, keys, find) {
  const [a, b, c, d] = keys.map(k => v[k]), all = { [keys[0]]: a, [keys[1]]: b, [keys[2]]: c, [keys[3]]: d };
  const i = keys.indexOf(find), partner = keys[i ^ 1], others = i < 2 ? [keys[2], keys[3]] : [keys[0], keys[1]];
  all[find] = all[others[0]] * all[others[1]] / all[partner];
  return { all, partner, others };
}
def({
  id: "chords", chapter, name: T`Intersecting chords: find a length`,
  fields: [
    S("find", T`Find`, "pd", [["pa", "{p}{a}"], ["pb", "{p}{b}"], ["pc", "{p}{c}"], ["pd", "{p}{d}"]]),
    F("pa", T`Length {p}{a} (cm)`, 6, { show: v => v.find !== "pa" }), F("pb", T`Length {p}{b} (cm)`, 4, { show: v => v.find !== "pb" }),
    F("pc", T`Length {p}{c} (cm)`, 3, { show: v => v.find !== "pc" }), F("pd", T`Length {p}{d} (cm)`, 8, { show: v => v.find !== "pd" }),
    Nm("a", T`1st chord: 1st end`, "A"), Nm("b", T`1st chord: 2nd end`, "B"), Nm("c", T`2nd chord: 1st end`, "C"), Nm("d", T`2nd chord: 2nd end`, "D"), Nm("p", T`Point where they cross`, "P")
  ],
  build(L, v) {
    const { a: A, b: B, c: C, d: D, p: P } = v, keys = ["pa", "pb", "pc", "pd"], names = { pa: P + A, pb: P + B, pc: P + C, pd: P + D };
    const { all, partner, others } = solveProduct(v, keys, v.find);
    const x = all[v.find], biggest = Math.max(...keys.map(k => all[k]));
    const shown = {};
    for (const k of keys) shown[k] = all[k] / biggest;
    const low = Math.min(...keys.map(k => shown[k]));
    L.notToScale = low < 0.1;
    if (low < 0.1) { shown.pa = Math.max(shown.pa, 0.2); shown.pb = Math.max(shown.pb, 0.2); shown.pc = Math.max(shown.pc, 0.2); shown.pd = shown.pa * shown.pb / shown.pc; }
    const p = [0, 0], u = polar(p, 1, 8), w = polar(p, 1, 76);
    const a = mul(u, -shown.pa), b = mul(u, shown.pb), c = mul(w, -shown.pc), d = mul(w, shown.pd), o = circumcentre(a, b, c), R = dist(o, a);
    L.circle("circle", o, R, { c: "circle" });
    L.poly("t1", [a, p, c], { c: "blue", hidden: true }); L.poly("t2", [d, p, b], { c: "violet", hidden: true });
    L.seg("AB", a, b); L.seg("CD", c, d);
    L.seg("AC", a, c, { c: "helper", dash: true, hidden: true }); L.seg("BD", b, d, { c: "helper", dash: true, hidden: true });
    L.pt(A, a); L.pt(B, b); L.pt(C, c); L.pt(D, d); L.pt(P, p);
    const ends = { pa: a, pb: b, pc: c, pd: d };
    for (const k of keys) L.len("l" + k, p, ends[k], k === v.find ? "?" : cm(val(v, k)), { c: k === v.find ? "coral" : "gold" });
    L.len("lx", p, ends[v.find], cm(num(x)), { c: "mint", hidden: true });
    L.question = [T`Chords ${A + B} and ${C + D} of a circle cross at ${P}.`, keys.filter(k => k !== v.find).map(k => `${names[k]} = ${val(v, k)}`).join(", "), T`Find ${names[v.find]}.`];
    L.chips = [T`Theorem of internal division of chords`, T`AA test of similarity`];
    L.beat({ kind: "given", title: T`Read the question`, m: keys.filter(k => k !== v.find).map(k => `${names[k]} = ${val(v, k)} cm`), w: T`Two chords cross inside the circle. Each chord is cut into two parts.`, hot: ["AB", "CD"] });
    L.beat({ kind: "helper", head: T`Why the rule works`, title: T`Join ${A + C} and ${B + D}`, m: [`∠${C + A + B} = ∠${C + D + B}`, `∠${A + P + C} = ∠${D + P + B}`], r: T`same arc; vertically opposite angles`, w: T`Join the ends to make two triangles. Angles on the same arc are equal, and so are vertically opposite angles.`, on: ["AC", "BD", "t1", "t2"], hot: ["AC", "BD"] });
    L.beat({ kind: "theorem", title: T`The triangles are similar`, m: [`Δ${C + A + P} ~ Δ${B + D + P}`, `${P + A} / ${P + D} = ${P + C} / ${P + B}`, `∴ ${P + A} × ${P + B} = ${P + C} × ${P + D}`], r: T`AA test of similarity`, w: T`In similar triangles the sides are in proportion. Cross multiplying gives the rule for two chords.`, hot: ["t1", "t2"] });
    L.beat({ head: T`Find ${names[v.find]}`, title: T`Put in the lengths`, m: `${keys.slice(0, 2).map(k => k === v.find ? names[k] : val(v, k)).join(" × ")} = ${keys.slice(2).map(k => k === v.find ? names[k] : val(v, k)).join(" × ")}`, w: T`Write the known lengths in the rule.`, off: ["AC", "BD", "t1", "t2"], hot: ["lpa", "lpb", "lpc", "lpd"] });
    L.beat({ title: T`Solve`, key: true, m: [`${names[v.find]} = (${val(v, others[0])} × ${val(v, others[1])}) ÷ ${val(v, partner)}`, `${sg(x)} ${num(x)} cm`], w: T`Divide by the length that stands next to the unknown.`, on: ["lx"], off: ["l" + v.find], hot: ["lx"] });
    L.answers.push(`${names[v.find]} ${sg(x)} ${num(x)} cm`);
    L.beat({ kind: "answer", head: T`Answer`, title: T`Answers`, m: [...L.answers], key: true, w: T`These are the final answers.`, hot: ["lx"] });
    L.check("product", all.pa * all.pb, all.pc * all.pd);
    L.check("fourth point on circle", dist(o, d), R);
  }
});
def({
  id: "secants", chapter, name: T`Two secants: find a length`,
  fields: [
    S("find", T`Find`, "pd", [["pa", "{p}{a}"], ["pb", "{p}{b}"], ["pc", "{p}{c}"], ["pd", "{p}{d}"]]),
    F("pa", T`Length {p}{a} (cm)`, 4, { show: v => v.find !== "pa" }), F("pb", T`Length {p}{b} (cm)`, 12, { show: v => v.find !== "pb" }),
    F("pc", T`Length {p}{c} (cm)`, 3, { show: v => v.find !== "pc" }), F("pd", T`Length {p}{d} (cm)`, 16, { show: v => v.find !== "pd" }),
    Nm("p", T`Outside point name`, "P"), Nm("a", T`1st secant: nearer point`, "A"), Nm("b", T`1st secant: farther point`, "B"), Nm("c", T`2nd secant: nearer point`, "C"), Nm("d", T`2nd secant: farther point`, "D")
  ],
  build(L, v) {
    const { a: A, b: B, c: C, d: D, p: P } = v, keys = ["pa", "pb", "pc", "pd"], names = { pa: P + A, pb: P + B, pc: P + C, pd: P + D };
    const { all, partner, others } = solveProduct(v, keys, v.find), x = all[v.find];
    if (!(all.pa < all.pb) || !(all.pc < all.pd)) L.wrong(T`On each secant the farther point must be farther from ${P} than the nearer point. These lengths do not fit a circle.`);
    const big = Math.max(all.pb, all.pd), s = k => all[k] / big;
    const p = [0, 0], u = polar(p, 1, 19), w = polar(p, 1, -19);
    const a = mul(u, s("pa")), b = mul(u, s("pb")), c = mul(w, s("pc")), d = mul(w, s("pd")), o = circumcentre(a, b, c), R = dist(o, a);
    L.circle("circle", o, R, { c: "circle" });
    L.seg("PB", p, b); L.seg("PD", p, d);
    L.seg("AD", a, d, { c: "helper", dash: true, hidden: true }); L.seg("CB", c, b, { c: "helper", dash: true, hidden: true });
    L.pt(P, p); L.pt(A, a); L.pt(B, b); L.pt(C, c); L.pt(D, d);
    const ends = { pa: [a, 1], pb: [b, 1], pc: [c, -1], pd: [d, -1] };
    for (const k of keys) { const whole = k === "pb" || k === "pd"; L.len("l" + k, p, ends[k][0], (whole ? names[k] + " = " : "") + (k === v.find ? "?" : val(v, k)), { c: k === v.find ? "coral" : "gold", side: ends[k][1], off: whole ? 2.3 : 1 }); }
    L.len("lx", p, ends[v.find][0], cm(num(x)), { c: "mint", hidden: true, side: ends[v.find][1], off: v.find === "pb" || v.find === "pd" ? 2.3 : 1 });
    L.question = [T`Two secants from ${P} cut a circle: one at ${A} then ${B}, the other at ${C} then ${D}.`, keys.filter(k => k !== v.find).map(k => `${names[k]} = ${val(v, k)}`).join(", "), T`Find ${names[v.find]}.`];
    L.chips = [T`Theorem of external division of chords`, T`AA test of similarity`];
    L.beat({ kind: "given", title: T`Read the question`, m: keys.filter(k => k !== v.find).map(k => `${names[k]} = ${val(v, k)} cm`), w: T`Both lengths on a secant are measured from ${P}.`, hot: ["PB", "PD"] });
    L.beat({ kind: "helper", head: T`Why the rule works`, title: T`Join ${A + D} and ${C + B}`, m: [`∠${P + D + A} = ∠${P + B + C}`, `∠${A + P + D} = ∠${C + P + B}`], r: T`same arc; common angle`, w: T`This makes two triangles that overlap. Angles on the same arc are equal and the angle at ${P} is shared.`, on: ["AD", "CB"], hot: ["AD", "CB"] });
    L.beat({ kind: "theorem", title: T`The triangles are similar`, m: [`Δ${P + A + D} ~ Δ${P + C + B}`, `${P + A} / ${P + C} = ${P + D} / ${P + B}`, `∴ ${P + A} × ${P + B} = ${P + C} × ${P + D}`], r: T`AA test of similarity`, w: T`In similar triangles the sides are in proportion. Cross multiplying gives the rule for two secants.`, hot: ["AD", "CB"] });
    L.beat({ head: T`Find ${names[v.find]}`, title: T`Put in the lengths`, m: `${keys.slice(0, 2).map(k => k === v.find ? names[k] : val(v, k)).join(" × ")} = ${keys.slice(2).map(k => k === v.find ? names[k] : val(v, k)).join(" × ")}`, w: T`Write the known lengths in the rule.`, off: ["AD", "CB"], hot: ["lpa", "lpb", "lpc", "lpd"] });
    L.beat({ title: T`Solve`, key: true, m: [`${names[v.find]} = (${val(v, others[0])} × ${val(v, others[1])}) ÷ ${val(v, partner)}`, `${sg(x)} ${num(x)} cm`], w: T`Divide by the length that stands next to the unknown.`, on: ["lx"], off: ["l" + v.find], hot: ["lx"] });
    L.answers.push(`${names[v.find]} ${sg(x)} ${num(x)} cm`);
    for (const part of v.also || []) {
      const [near_, far, name] = part === "ab" ? ["pa", "pb", A + B] : ["pc", "pd", C + D], chord = round(all[far] - all[near_], 6);
      L.beat({ title: T`Find ${name}`, key: true, m: `${name} = ${names[far]} − ${names[near_]} = ${num(all[far])} − ${num(all[near_])} = ${num(chord)} cm`, w: T`The chord is the part of the secant inside the circle.`, hot: ["lx"] });
      L.answers.push(`${name} ${sg(chord)} ${num(chord)} cm`);
    }
    L.beat({ kind: "answer", head: T`Answer`, title: T`Answers`, m: [...L.answers], key: true, w: T`These are the final answers.`, hot: ["lx"] });
    L.check("product", all.pa * all.pb, all.pc * all.pd);
    L.check("fourth point on circle", dist(o, d), R);
  }
});
def({
  id: "tan-secant", chapter, name: T`Tangent and secant: find a length`,
  fields: [
    S("find", T`Find`, "pt", [["pt", "{p}{t}"], ["pa", "{p}{a}"], ["pb", "{p}{b}"]]),
    F("pt", T`Length {p}{t} (cm)`, 6, { show: v => v.find !== "pt" }), F("pa", T`Length {p}{a} (cm)`, 4, { show: v => v.find !== "pa" }), F("pb", T`Length {p}{b} (cm)`, 9, { show: v => v.find !== "pb" }),
    Nm("p", T`Outside point name`, "P"), Nm("t", T`Point of contact`, "T"), Nm("a", T`Secant: nearer point`, "A"), Nm("b", T`Secant: farther point`, "B")
  ],
  build(L, v) {
    const { p: P, t: Tn, a: A, b: B } = v, PT = P + Tn, PA = P + A, PB = P + B;
    let { pt, pa, pb } = v;
    if (v.find === "pt") pt = Math.sqrt(pa * pb); else if (v.find === "pa") pa = pt * pt / pb; else pb = pt * pt / pa;
    if (!(pa < pb)) L.wrong(T`${PB} must be longer than ${PA}, and the tangent ${PT} lies between them in length. These lengths do not fit a circle.`);
    const s = 1 / pb, p = [0, 0], t = polar(p, pt * s, 24), a = polar(p, pa * s, -12), b = polar(p, 1, -12), o = circumcentre(a, b, t), R = dist(o, a);
    L.circle("circle", o, R, { c: "circle" });
    L.seg("PT", p, add(t, mul(unit(t), 0.16))); L.seg("PB", p, b);
    L.seg("TA", t, a, { c: "helper", dash: true, hidden: true }); L.seg("TB", t, b, { c: "helper", dash: true, hidden: true });
    L.pt(P, p); L.pt(Tn, t); L.pt(A, a); L.pt(B, b);
    L.len("lpt", p, t, v.find === "pt" ? "?" : cm(val(v, "pt")), { c: v.find === "pt" ? "coral" : "gold", side: 1 });
    L.len("lpa", p, a, v.find === "pa" ? `${PA} = ?` : `${val(v, "pa")}`, { c: v.find === "pa" ? "coral" : "gold", side: -1 });
    L.len("lpb", p, b, v.find === "pb" ? `${PB} = ?` : `${PB} = ${val(v, "pb")}`, { c: v.find === "pb" ? "coral" : "gold", side: -1, off: 2.3 });
    const x = { pt, pa, pb }[v.find], name = { pt: PT, pa: PA, pb: PB }[v.find];
    const ends = { pt: [p, t, 1, 1], pa: [p, a, -1, 1], pb: [p, b, -1, 2.3] }[v.find];
    L.len("lx", ends[0], ends[1], cm(num(x)), { c: "mint", hidden: true, side: ends[2], off: ends[3] });
    const given = [["pt", PT], ["pa", PA], ["pb", PB]].filter(([k]) => k !== v.find).map(([k, n]) => `${n} = ${val(v, k)}`);
    L.question = [T`${PT} is a tangent at ${Tn}. A secant from ${P} cuts the circle at ${A} and then at ${B}.`, given.join(", "), T`Find ${name}.`];
    L.chips = [T`Tangent secant segments theorem`, T`AA test of similarity`];
    L.beat({ kind: "given", title: T`Read the question`, m: given.map(g_ => g_ + " cm"), w: T`Every length here is measured from the outside point ${P}.`, hot: ["PT", "PB"] });
    L.beat({ kind: "helper", head: T`Why the rule works`, title: T`Join ${Tn + A} and ${Tn + B}`, m: [`∠${P + Tn + A} = ∠${P + B + Tn}`, `∠${Tn + P + A} = ∠${B + P + Tn}`], r: T`tangent secant angle theorem; common angle`, w: T`The angle between the tangent and the chord equals the angle in the other segment.`, on: ["TA", "TB"], hot: ["TA", "TB"] });
    L.beat({ kind: "theorem", title: T`The triangles are similar`, m: [`Δ${P + Tn + A} ~ Δ${P + B + Tn}`, `${PT} / ${PB} = ${PA} / ${PT}`, `∴ ${PT}² = ${PA} × ${PB}`], r: T`AA test of similarity`, w: T`In similar triangles the sides are in proportion. Cross multiplying gives the rule.`, hot: ["TA", "TB"] });
    const root = v.find === "pt" ? rootOf(round(pa * pb), "cm") : null;
    L.beat({ head: T`Find ${name}`, title: T`Put in the lengths`, m: v.find === "pt" ? `${PT}² = ${val(v, "pa")} × ${val(v, "pb")} = ${num(pa * pb)}` : v.find === "pa" ? `${val(v, "pt")}² = ${PA} × ${val(v, "pb")}` : `${val(v, "pt")}² = ${val(v, "pa")} × ${PB}`, w: T`Write the known lengths in the rule.`, off: ["TA", "TB"], hot: ["lpt", "lpa", "lpb"] });
    L.beat({ title: T`Solve`, key: true, m: v.find === "pt" ? root.lines.map((l, i) => i ? l : `${PT} = ${l}`) : [`${name} = ${val(v, "pt")}² ÷ ${val(v, v.find === "pa" ? "pb" : "pa")}`, `= ${num(pt * pt)} ÷ ${val(v, v.find === "pa" ? "pb" : "pa")}`, `${sg(x)} ${num(x)} cm`], w: v.find === "pt" ? T`A length is positive, so we take the positive square root.` : T`Divide by the length that stands next to the unknown.`, on: ["lx"], off: ["l" + v.find], hot: ["lx"] });
    L.answers.push(v.find === "pt" ? `${PT} = ${root.short}` : `${name} ${sg(x)} ${num(x)} cm`);
    const chord = round(pb - pa, 6), also = v.also || [];
    if (also.includes("ab") || also.includes("half")) {
      L.beat({ title: T`Find ${A + B}`, key: true, m: `${A + B} = ${PB} − ${PA} = ${num(pb)} − ${num(pa)} = ${num(chord)} cm`, w: T`The chord is the part of the secant inside the circle.`, hot: ["lx"] });
      if (also.includes("ab")) L.answers.push(`${A + B} ${sg(chord)} ${num(chord)} cm`);
    }
    if (also.includes("half") && v.foot) {
      const E = v.foot, O = v.o, e = mid(a, b);
      L.seg("OE", o, e, { c: "helper", dash: true, hidden: true }); L.right("rE", e, o, b, { hidden: true });
      L.pt(O, o, { hidden: true }); L.pt(E, e, { hidden: true });
      L.beat({ kind: "theorem", title: T`Find ${B + E}`, key: true, m: [`${O + E} ⊥ ${A + B}`, `${B + E} = ½ ${A + B} = ${num(chord / 2)} cm`], r: T`perpendicular from centre bisects the chord`, w: T`A perpendicular from the centre passes through the middle of the chord.`, on: ["OE", "rE", "p" + O, "p" + E], hot: ["OE"] });
      L.answers.push(`${B + E} ${sg(chord / 2)} ${num(chord / 2)} cm`);
    }
    L.beat({ kind: "answer", head: T`Answer`, title: T`Answers`, m: [...L.answers], key: true, w: T`These are the final answers.`, hot: ["lx"] });
    /* the line PT must only touch the circle */
    const f = foot(o, p, t);
    L.check("tangent touches", dist(o, f), R);
    L.check("product", pt * pt, pa * pb);
  }
});

/* ---------- the angle made by two chords or two secants ---------- */
def({
  id: "angle-arcs", chapter, name: T`Angle from two intercepted arcs`,
  fields: [
    S("where", T`The lines cross`, "in", [["in", T`Inside the circle`], ["out", T`Outside the circle`]]),
    S("find", T`Find`, "angle", [["angle", T`The angle between them`], ["arc", T`The second arc`]]),
    F("x", T`m(arc {a}{c}) in degrees`, 40, { max: 360 }), F("y", T`m(arc {b}{d}) in degrees`, 100, { max: 360, show: v => v.find === "angle" }),
    F("z", T`The angle in degrees`, 70, { max: 180, show: v => v.find === "arc" }),
    Nm("a", T`1st line: 1st point`, "A"), Nm("b", T`1st line: 2nd point`, "B"), Nm("c", T`2nd line: 1st point`, "C"), Nm("d", T`2nd line: 2nd point`, "D"), Nm("p", T`Point where they cross`, "P")
  ],
  build(L, v) {
    const { a: A, b: B, c: C, d: D, p: P } = v, inside = v.where === "in", x = v.x;
    let y = v.y, z = v.z;
    if (v.find === "angle") z = inside ? (x + y) / 2 : (y - x) / 2; else y = inside ? 2 * z - x : 2 * z + x;
    if (!inside && !(y > x)) L.wrong(T`Outside the circle, the farther arc ${B + D} must be bigger than the nearer arc ${A + C}.`);
    if (!(y > 0 && x + y < 360 && z > 0 && z < 180)) L.wrong(T`These arcs cannot fit on one circle.`);
    const dx = Math.max(16, x), dy = Math.max(inside ? 16 : dx + 24, y), scale = Math.min(1, 340 / (dx + dy));
    const sx = dx * scale, sy = dy * scale;
    L.notToScale = !near(sx, x) || !near(sy, y);
    const o = [0, 0];
    let a, b, c, d, a0, a1, b0, b1;
    if (inside) {
      const gap = (360 - sx - sy) / 2;
      a0 = 180 - sx / 2; a1 = a0 + sx; b0 = a1 + gap; b1 = b0 + sy;
      a = polar(o, 1, a0); c = polar(o, 1, a1); b = polar(o, 1, b0); d = polar(o, 1, b1);
    } else {
      a0 = 180 - sx / 2; a1 = 180 + sx / 2; b0 = -sy / 2; b1 = sy / 2;
      a = polar(o, 1, a0); c = polar(o, 1, a1); b = polar(o, 1, b1); d = polar(o, 1, b0);
    }
    const p = cut(a, b, c, d);
    L.circle("circle", o, 1, { c: "circle" });
    L.arc("arc1", o, 1, a0, a1, { c: "gold", wide: true }); L.arc("arc2", o, 1, b0, b1, { c: "violet", wide: true });
    L.seg("AB", inside ? a : p, b); L.seg("CD", inside ? c : p, d);
    L.seg("AD", a, d, { c: "helper", dash: true, hidden: true });
    L.txt("l1", polar(o, 1.24, (a0 + a1) / 2), v.find === "arc" || v.find === "angle" ? num(x) + "°" : "", { c: "gold" });
    L.txt("l2", polar(o, 1.24, (b0 + b1) / 2), v.find === "angle" ? num(y) + "°" : "?", { c: v.find === "angle" ? "violet" : "coral" });
    L.txt("l3", polar(o, 1.24, (b0 + b1) / 2), num(y) + "°", { c: "mint", hidden: true });
    L.pt(A, a); L.pt(B, b); L.pt(C, c); L.pt(D, d); L.pt(P, p);
    const asked = v.as && v.as[1] === P ? v.as : "";
    const angle = `∠${asked || A + P + C}`, one = `m(arc ${A + C})`, two = `m(arc ${B + D})`;
    /* the mark sits on the side the name points to */
    const [e1, e2] = asked && inside && asked.includes(B) && asked.includes(D) ? [b, d] : [a, c];
    L.ang("aP", p, e1, e2, num(z) + "°", { c: "mint", radius: inside ? 0.2 : 0.26, hidden: v.find === "angle" });
    L.question = [inside ? T`Chords ${A + B} and ${C + D} of a circle cross at ${P} inside the circle.` : T`Secants ${P + A + B} and ${P + C + D} cross at ${P} outside the circle.`, v.find === "angle" ? `${one} = ${num(x)}°, ${two} = ${num(y)}°` : `${one} = ${num(x)}°, ${angle} = ${num(z)}°`, T`Find ${v.find === "angle" ? angle : two}.`];
    L.chips = [inside ? T`Angle between chords` : T`Angle between secants`, T`Exterior angle theorem`];
    L.beat({ kind: "given", title: T`Read the question`, m: v.find === "angle" ? [`${one} = ${num(x)}°`, `${two} = ${num(y)}°`] : [`${one} = ${num(x)}°`, `${angle} = ${num(z)}°`], w: inside ? T`The two arcs lie opposite each other, one inside each of the vertically opposite angles.` : T`One arc is near the point ${P} and the other is far from it.`, hot: ["arc1", "arc2"] });
    L.beat({ kind: "helper", head: T`Why the rule works`, title: T`Join ${A + D}`, m: inside ? [`${angle} = ∠${A + D + C} + ∠${B + A + D}`, `= ½ ${one} + ½ ${two}`] : [`∠${B + A + D} = ${angle} + ∠${A + D + C}`, `${angle} = ∠${B + A + D} − ∠${A + D + C} = ½ ${two} − ½ ${one}`], r: T`exterior angle theorem; inscribed angle theorem`, w: inside ? T`The angle at ${P} is an outer angle of triangle ${A + P + D}. Each of the two far angles is half of an arc.` : T`In triangle ${A + P + D}, the angle at ${A} on the far side is an outer angle. So the angle at ${P} is the difference of two inscribed angles.`, on: ["AD"], hot: ["AD"] });
    L.beat({ kind: "theorem", title: T`The rule`, m: inside ? `${angle} = ½ [${one} + ${two}]` : `${angle} = ½ [${two} − ${one}]`, r: inside ? T`angle between chords` : T`angle between secants`, w: inside ? T`The angle between two chords is half the sum of the two arcs it cuts off.` : T`The angle between two secants is half the difference of the two arcs it cuts off.`, on: ["aP"], off: ["AD"], hot: ["aP", "arc1", "arc2"] });
    if (v.find === "angle") L.beat({ title: T`Put in the arcs`, key: true, m: [inside ? `${angle} = ½ (${num(x)}° + ${num(y)}°)` : `${angle} = ½ (${num(y)}° − ${num(x)}°)`, `= ½ × ${num(inside ? x + y : y - x)}° = ${num(z)}°`], w: T`Work inside the bracket first, then take half.`, on: ["aP"], hot: ["aP"] });
    else L.beat({ title: T`Find the arc`, key: true, m: inside ? [`${num(z)}° = ½ (${num(x)}° + ${two})`, `${two} = 2 × ${num(z)}° − ${num(x)}° = ${num(y)}°`] : [`${num(z)}° = ½ (${two} − ${num(x)}°)`, `${two} = 2 × ${num(z)}° + ${num(x)}° = ${num(y)}°`], w: T`Multiply both sides by 2, then move the known arc across.`, on: ["l3"], off: ["l2"], hot: ["l3", "arc2"] });
    L.answers.push(v.find === "angle" ? `${angle} = ${num(z)}°` : `${two} = ${num(y)}°`);
    L.beat({ kind: "answer", head: T`Answer`, title: T`Answers`, m: [...L.answers], key: true, w: T`These are the final answers.`, hot: ["aP", "l3"] });
    L.check("angle in figure", angleAt(p, a, c), inside ? (sx + sy) / 2 : (sy - sx) / 2);
    L.check("angle rule", z, inside ? (x + y) / 2 : (y - x) / 2);
  }
});
})(this);
