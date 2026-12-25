/* Proof questions of the textbook's Similarity chapter: given, to prove, then each statement with its
   reason. Every statement is also measured on the drawn figure (L.check) before it is shown. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const K = node ? require("./core.js") : g.Solve, T = (node ? require("../i18n.js") : g.I18N).T;
if (node) require("./theorem-sim.js");
const { def, F, S, Nm } = K;
const { add, sub, mul, dist, unit, lerp, polar, angleAt, foot, cut } = K.v;
const { open, close, corners } = K.simProof;
const chapter = "similarity";
const BPT = () => T`basic proportionality theorem`;
const CBPT = () => T`converse of basic proportionality theorem`;
const AA = () => T`AA test of similarity`;
const SAS = () => T`SAS test of similarity`;
const CSST = () => T`c.s.s.t.`;
const VOA = () => T`vertically opposite angles`;
const done = (L, result, hot, v) => close(L, result, hot, null, v && v.as);
const num = x => String(Math.round(x * 100) / 100);
const exact = x => Math.abs(x * 100 - Math.round(x * 100)) < 1e-9;
/* the two sides of a ratio are parallel when this is 0 */
const slant = (a, b, c, d) => Math.abs((b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0])) / (dist(a, b) * dist(c, d));

/* ---------- two altitudes: ΔCPA ~ ΔCQB ---------- */
def({
  id: "proof-altitudes", chapter, name: T`Proof: two altitudes give similar triangles`,
  fields: [
    S("calc", T`Also find {a}{c}`, "yes", [["yes", T`Yes`], ["no", T`No`]]),
    F("ap", T`Length {a}{p}`, 7, { show: v => v.calc === "yes" }), F("bq", T`Length {b}{q}`, 8, { show: v => v.calc === "yes" }), F("bc", T`Length {b}{c}`, 12, { show: v => v.calc === "yes" }),
    ...corners([["a", T`Top corner`, "A"], ["b", T`1st end of the base`, "B"], ["c", T`2nd end of the base`, "C"], ["p", T`Foot of the height on {b}{c}`, "P"], ["q", T`Foot of the height on {a}{c}`, "Q"]])
  ],
  build(L, v) {
    const { a: A, b: B, c: C, p: P, q: Q } = v, calc = v.calc === "yes", tri = A + B + C;
    const AP = A + P, BQ = B + Q, BC = B + C, AC = A + C, one = C + P + A, two = C + Q + B;
    const ap = calc ? v.ap : 7, bq = calc ? v.bq : 8, bc = calc ? v.bc : 12, ac = ap * bc / bq;
    if (!(bq < bc) || !(ap < ac) || !(ac - Math.sqrt(bc * bc - bq * bq) > 1e-9) || !(bc - Math.sqrt(ac * ac - ap * ap) > 1e-9)) L.wrong(T`With these lengths the two heights do not both fall inside the sides of a triangle. Check the question.`);
    const k = 6 / bc, pc = [6, 0], pb = [0, 0], px = (bc - Math.sqrt(ac * ac - ap * ap)) * k, pa = [px, ap * k], pp = [px, 0], pq = foot(pb, pa, pc);
    L.poly("t1", [pc, pp, pa], { c: "mint", hidden: true }); L.poly("t2", [pc, pq, pb], { c: "gold", hidden: true });
    L.seg("AB", pa, pb, { c: "blue" }); L.seg("BC", pb, pc, { c: "blue" }); L.seg("CA", pc, pa, { c: "blue" });
    L.seg("AP", pa, pp, { c: "mint" }); L.seg("BQ", pb, pq, { c: "gold" });
    L.right("rP", pp, pa, pc); L.right("rQ", pq, pb, pc);
    L.ang("angC", pc, pa, pb, "", { c: "coral", hidden: true });
    if (calc) {
      L.len("lap", pa, pp, num(ap), { c: "gold", away: pc }); L.len("lbq", pb, pq, num(bq), { c: "gold", away: pa }); L.len("lbc", pb, pc, num(bc), { c: "gold", away: pa });
      L.len("lac", pa, pc, num(ac), { c: "mint", away: pb, hidden: true });
    }
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(P, pp); L.pt(Q, pq);
    const claim = v.as || `Δ${one} ~ Δ${two}`;
    open(L, {
      statement: T`In Δ${tri}, ${AP} ⊥ ${BC}, ${BQ} ⊥ ${AC}, ${B}-${P}-${C} and ${A}-${Q}-${C}. Prove that ${claim}.` + (calc ? " " + T`If ${AP} = ${num(ap)}, ${BQ} = ${num(bq)} and ${BC} = ${num(bc)}, find ${AC}.` : ""),
      chips: [AA()],
      given: [`seg ${AP} ⊥ seg ${BC}, seg ${BQ} ⊥ seg ${AC}`].concat(calc ? [`${AP} = ${num(ap)}, ${BQ} = ${num(bq)}, ${BC} = ${num(bc)}`] : []), why: T`Two heights of the triangle are drawn.`,
      claim: [claim], hot: ["rP", "rQ"]
    });
    L.beat({ head: T`Proof`, title: T`Two right angles`, m: `∠${C + P + A} ≅ ∠${C + Q + B} = 90° … (1)`, w: T`Each height is perpendicular to its side.`, on: ["t1", "t2"], hot: ["rP", "rQ"] });
    L.beat({ title: T`A common angle`, m: `∠${A + C + P} ≅ ∠${B + C + Q} … (2)`, r: T`common angle`, w: T`Both triangles contain the angle at ${C}.`, on: ["angC"], hot: ["angC"] });
    L.beat({ title: T`So the triangles are similar`, key: true, m: claim, r: AA(), w: T`Two angles of one are equal to two angles of the other.`, hot: ["t1", "t2"] });
    const result = [claim];
    if (calc) {
      const AC_ = `${AC} ${exact(ac) ? "=" : "≈"} ${num(ac)}`;
      L.beat({ title: T`Corresponding sides`, m: `${AP}/${BQ} = ${AC}/${BC}`, r: CSST(), w: T`${AP} goes with ${BQ}, and ${C + A} goes with ${C + B}.`, off: ["angC"], hot: ["lap", "lbq", "lbc"] });
      L.beat({ title: T`Find ${AC}`, key: true, m: [`${num(ap)}/${num(bq)} = ${AC}/${num(bc)}`, `${AC} = (${num(ap)} × ${num(bc)})/${num(bq)}`, AC_], w: T`Cross multiply.`, on: ["lac"], hot: ["lac"] });
      result.push(`${AC_} cm`);
    }
    done(L, result, ["t1", "t2"]);
    L.check("height AP", angleAt(pp, pa, pc), 90); L.check("height BQ", angleAt(pq, pb, pc), 90);
    L.check("common angle", angleAt(pc, pa, pp), angleAt(pc, pb, pq));
    L.check("AC", dist(pa, pc), ac * k);
  }
});

/* ---------- AR = 5 AP and AS = 5 AQ: SR = 5 PQ ---------- */
def({
  id: "proof-diagonals-times", chapter, name: T`Proof: one side of a trapezium is k times the other`,
  fields: [F("k", T`How many times`, 5, { max: 20 }),
    ...corners([["p", T`First corner`, "P"], ["q", T`Second corner`, "Q"], ["r", T`Third corner`, "R"], ["s", T`Fourth corner`, "S"], ["a", T`Where the diagonals meet`, "A"]])],
  build(L, v) {
    const { p: P, q: Q, r: R, s: Sn, a: A } = v, k = v.k;
    if (!(k > 1.0001)) L.cannot(T`The number of times must be more than 1.`);
    const AR = A + R, AP = A + P, AS = A + Sn, AQ = A + Q, SR = Sn + R, PQ = P + Q, K_ = num(k);
    /* very unequal sides would leave no room for the letters */
    const drawn = Math.min(k, 3.2); L.notToScale = drawn !== k;
    const ps = [0, 0], pr = [6, 0], w = 6 / drawn, pp = [(6 - w) / 2 - 0.3, 4], pq = [pp[0] + w, 4], pa = cut(pp, pr, pq, ps);
    L.poly("t1", [pa, pp, pq], { c: "mint", hidden: true }); L.poly("t2", [pa, pr, ps], { c: "mint", hidden: true });
    L.seg("PQ", pp, pq, { c: "blue" }); L.seg("QR", pq, pr, { c: "blue" }); L.seg("RS", pr, ps, { c: "blue" }); L.seg("SP", ps, pp, { c: "blue" });
    L.seg("PR", pp, pr, { c: "gold" }); L.seg("QS", pq, ps, { c: "gold" });
    L.ang("v1", pa, pp, pq, "", { c: "coral", hidden: true }); L.ang("v2", pa, pr, ps, "", { c: "coral", hidden: true });
    L.pt(P, pp); L.pt(Q, pq); L.pt(R, pr); L.pt(Sn, ps); L.pt(A, pa, { toward: [pa[0] + 1, pa[1]] });
    const claim = `${SR} = ${K_}${PQ}`;
    open(L, {
      statement: T`In trapezium ${P + Q + R + Sn}, side ${PQ} ∥ side ${SR}. The diagonals ${P + R} and ${Q + Sn} meet at ${A}, ${AR} = ${K_}${AP} and ${AS} = ${K_}${AQ}. Prove that ${claim}.`,
      chips: [SAS()],
      given: [`${AR} = ${K_}${AP}`, `${AS} = ${K_}${AQ}`], why: T`${A} is where the two diagonals cross.`,
      claim: [claim], hot: ["PQ", "RS"]
    });
    L.beat({ head: T`Proof`, title: T`The two ratios`, m: [`${AR}/${AP} = ${K_} … (1)`, `${AS}/${AQ} = ${K_} … (2)`], r: T`given`, w: T`Both diagonals are cut in the same ratio.`, on: ["t1", "t2"], hot: ["PR", "QS"] });
    L.beat({ title: T`Equal angles at ${A}`, m: `∠${P + A + Q} ≅ ∠${R + A + Sn} … (3)`, r: VOA(), w: T`The two diagonals cross at ${A}.`, on: ["v1", "v2"], hot: ["v1", "v2"] });
    L.beat({ title: T`So the triangles are similar`, key: true, m: `Δ${A + R + Sn} ~ Δ${A + P + Q}`, r: SAS(), w: T`Two pairs of sides are in the same ratio and the angles between them are equal.`, hot: ["t1", "t2"] });
    L.beat({ title: T`The third sides`, m: [`${SR}/${PQ} = ${AR}/${AP} = ${K_}`, `∴ ${claim}`], r: CSST(), w: T`The third pair of sides is in the same ratio.`, off: ["v1", "v2"], hot: ["PQ", "RS"] });
    done(L, [claim], ["PQ", "RS"], v);
    L.check("first diagonal", dist(pa, pr) / dist(pa, pp), drawn); L.check("second diagonal", dist(pa, ps) / dist(pa, pq), drawn);
    L.check("sides", dist(ps, pr) / dist(pp, pq), drawn); L.check("parallel", slant(pp, pq, ps, pr), 0);
  }
});

/* ---------- parallelogram: DE × BE = CE × TE ---------- */
def({
  id: "proof-parallelogram-line", chapter, name: T`Proof: a line through a corner of a parallelogram`,
  fields: corners([["a", T`First corner`, "A"], ["b", T`Second corner`, "B"], ["c", T`Third corner`, "C"], ["d", T`Fourth corner`, "D"], ["e", T`Point on side {b}{c}`, "E"], ["t", T`Where the line meets ray {a}{b}`, "T"]]),
  build(L, v) {
    const { a: A, b: B, c: C, d: D, e: E, t: Tn } = v, DE = D + E, BE = B + E, CE = C + E, TE = Tn + E, name = A + B + C + D;
    const pa = [0, 0], pb = [3.6, 0], pd = [1.3, 3.2], pc = [pd[0] + 3.6, 3.2], pe = lerp(pb, pc, 0.4), pt = cut(pd, pe, pa, pb);
    L.poly("t1", [pb, pe, pt], { c: "mint", hidden: true }); L.poly("t2", [pc, pe, pd], { c: "gold", hidden: true });
    L.seg("AB", pa, pb, { c: "blue" }); L.seg("BC", pb, pc, { c: "blue" }); L.seg("CD", pc, pd, { c: "blue" }); L.seg("DA", pd, pa, { c: "blue" });
    L.seg("BT", pb, pt, { c: "blue" }); L.seg("DT", pd, pt, { c: "gold" });
    L.ang("v1", pe, pb, pt, "", { c: "coral", hidden: true }); L.ang("v2", pe, pc, pd, "", { c: "coral", hidden: true });
    L.ang("a1", pt, pb, pd, "", { c: "gold", hidden: true }); L.ang("a2", pd, pc, pt, "", { c: "gold", hidden: true });
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(D, pd); L.pt(E, pe); L.pt(Tn, pt);
    const claim = `${DE} × ${BE} = ${CE} × ${TE}`;
    open(L, {
      statement: T`□${name} is a parallelogram and ${E} is a point on side ${B + C}. Line ${DE} meets ray ${A + B} at ${Tn}. Prove that ${claim}.`,
      chips: [AA()],
      given: [`□${name} ${T`is a parallelogram`}`, `${B}-${E}-${C}, ${A}-${B}-${Tn}`], why: T`The line from ${D} through ${E} goes on to meet side ${A + B} produced.`,
      claim: [claim], hot: ["DT"]
    });
    L.beat({ head: T`Proof`, title: T`Vertically opposite angles`, m: `∠${B + E + Tn} ≅ ∠${C + E + D} … (1)`, r: VOA(), w: T`Lines ${B + C} and ${D + Tn} cross at ${E}.`, on: ["t1", "t2", "v1", "v2"], hot: ["v1", "v2"] });
    L.beat({ title: T`Alternate angles`, m: `∠${B + Tn + E} ≅ ∠${C + D + E} … (2)`, r: T`alternate angles; ${A + B} ∥ ${C + D}, transversal ${D + Tn}`, w: T`Opposite sides of a parallelogram are parallel.`, off: ["v1", "v2"], on: ["a1", "a2"], hot: ["a1", "a2"] });
    L.beat({ title: T`So the triangles are similar`, key: true, m: `Δ${B + E + Tn} ~ Δ${C + E + D}`, r: AA(), w: T`From (1) and (2).`, off: ["a1", "a2"], hot: ["t1", "t2"] });
    L.beat({ title: T`Corresponding sides`, m: [`${BE}/${CE} = ${TE}/${DE}`, `∴ ${claim}`], r: CSST(), w: T`Cross multiply.`, hot: ["BC", "DT"] });
    done(L, [claim], ["DT"], v);
    L.check("product", dist(pd, pe) * dist(pb, pe), dist(pc, pe) * dist(pt, pe));
    L.check("alternate", angleAt(pt, pb, pe), angleAt(pd, pc, pe));
  }
});

/* ---------- AP/CP = BP/DP: ΔABP ~ ΔCDP ---------- */
def({
  id: "proof-crossing", chapter, name: T`Proof: two segments cut in the same ratio`,
  fields: corners([["a", T`End of the 1st segment`, "A"], ["b", T`End of the 2nd segment`, "B"], ["c", T`Other end of the 1st segment`, "C"], ["d", T`Other end of the 2nd segment`, "D"], ["p", T`Where they meet`, "P"]]),
  build(L, v) {
    const { a: A, b: B, c: C, d: D, p: P } = v, AP = A + P, CP = C + P, BP = B + P, DP = D + P;
    const pp = [0, 0], pa = polar(pp, 3, 145), pb = polar(pp, 3.6, 215), pc = mul(pa, -2 / 3), pd = mul(pb, -2 / 3);
    L.poly("t1", [pa, pb, pp], { c: "mint", hidden: true }); L.poly("t2", [pc, pd, pp], { c: "gold", hidden: true });
    L.seg("AC", pa, pc, { c: "blue" }); L.seg("BD", pb, pd, { c: "blue" }); L.seg("AB", pa, pb, { c: "gold" }); L.seg("CD", pc, pd, { c: "gold" });
    L.ang("v1", pp, pa, pb, "", { c: "coral", hidden: true }); L.ang("v2", pp, pc, pd, "", { c: "coral", hidden: true });
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(D, pd); L.pt(P, pp, { toward: [0, 1] });
    const claim = v.as || `Δ${A + B + P} ~ Δ${C + D + P}`, given = `${AP}/${CP} = ${BP}/${DP}`;
    open(L, {
      statement: T`Seg ${A + C} and seg ${B + D} intersect at ${P}, and ${given}. Prove that ${claim}.`,
      chips: [SAS()],
      given: [given], why: T`The two segments cross at ${P}.`,
      claim: [claim], hot: ["AC", "BD"]
    });
    L.beat({ head: T`Proof`, title: T`Equal angles at ${P}`, m: `∠${A + P + B} ≅ ∠${C + P + D}`, r: VOA(), w: T`The angles facing each other are equal.`, on: ["t1", "t2", "v1", "v2"], hot: ["v1", "v2"] });
    L.beat({ title: T`Sides around those angles`, m: given, r: T`given`, w: T`The sides of the two equal angles are in proportion.`, hot: ["AC", "BD"] });
    L.beat({ title: T`So the triangles are similar`, key: true, m: claim, r: SAS(), w: T`Two pairs of sides are in proportion and the included angles are equal.`, hot: ["t1", "t2"] });
    done(L, [claim], ["t1", "t2"]);
    L.check("ratio", dist(pa, pp) / dist(pc, pp), dist(pb, pp) / dist(pd, pp));
    L.check("angle", angleAt(pp, pa, pb), angleAt(pp, pc, pd));
  }
});

/* ---------- ∠BAC = ∠ADC: CA² = CB × CD ---------- */
def({
  id: "proof-common-angle", chapter, name: T`Proof: CA² = CB × CD`,
  fields: corners([["a", T`Top corner`, "A"], ["b", T`1st end of the base`, "B"], ["c", T`2nd end of the base`, "C"], ["d", T`Point on the base`, "D"]]),
  build(L, v) {
    const { a: A, b: B, c: C, d: D } = v, CA = C + A, CB = C + B, CD = C + D, tri = A + B + C;
    const pb = [0, 0], pc = [6, 0], pa = [2, 3.6], cd = dist(pc, pa) ** 2 / 6, pd = [6 - cd, 0];
    L.poly("t1", [pb, pa, pc], { c: "blue", hidden: true }); L.poly("t2", [pa, pd, pc], { c: "mint", hidden: true });
    L.seg("AB", pa, pb, { c: "blue" }); L.seg("BC", pb, pc, { c: "blue" }); L.seg("CA", pc, pa, { c: "blue" }); L.seg("AD", pa, pd, { c: "mint" });
    L.ang("big", pa, pb, pc, "", { c: "gold", radius: 0.75 }); L.ang("small", pd, pa, pc, "", { c: "gold", radius: 0.4 });
    L.ang("angC", pc, pa, pb, "", { c: "coral", hidden: true });
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(D, pd);
    const claim = `${CA}² = ${CB} × ${CD}`;
    open(L, {
      statement: T`In Δ${tri}, ${D} is a point on side ${B + C} such that ∠${B + A + C} = ∠${A + D + C}. Prove that ${claim}.`,
      chips: [AA()],
      given: [`∠${B + A + C} ≅ ∠${A + D + C}`, `${B}-${D}-${C}`], why: T`The two equal angles are marked.`,
      claim: [claim], hot: ["big", "small"]
    });
    L.beat({ head: T`Proof`, title: T`Compare Δ${B + A + C} and Δ${A + D + C}`, m: `∠${B + A + C} ≅ ∠${A + D + C} … (1)`, r: T`given`, w: T`One pair of equal angles is given.`, on: ["t1", "t2"], hot: ["big", "small"] });
    L.beat({ title: T`A common angle`, m: `∠${A + C + B} ≅ ∠${D + C + A} … (2)`, r: T`common angle`, w: T`Both triangles contain the angle at ${C}.`, on: ["angC"], hot: ["angC"] });
    L.beat({ title: T`So the triangles are similar`, key: true, m: `Δ${B + A + C} ~ Δ${A + D + C}`, r: AA(), w: T`From (1) and (2).`, off: ["angC"], hot: ["t1", "t2"] });
    L.beat({ title: T`Corresponding sides`, m: [`${CA}/${CD} = ${CB}/${CA}`, `∴ ${claim}`], r: CSST(), w: T`${CA} is a side of both triangles. Cross multiply.`, hot: ["CA", "BC"] });
    done(L, [claim], ["CA"], v);
    L.check("given angles", angleAt(pa, pb, pc), angleAt(pd, pa, pc));
    L.check("square", dist(pc, pa) ** 2, dist(pc, pb) * dist(pc, pd));
  }
});

/* ---------- ∠APQ = ∠ABC: AP/PB = AQ/QC ---------- */
def({
  id: "proof-equal-angles", chapter, name: T`Proof: equal angles give a parallel line`,
  fields: [S("how", T`The angles are`, "measure", [["measure", T`given in degrees`], ["equal", T`given as equal`]]),
    F("x", T`The equal angles (degrees)`, 60, { max: 179, show: v => v.how !== "equal" }),
    ...corners([["a", T`Top corner`, "A"], ["b", T`1st end of the base`, "B"], ["c", T`2nd end of the base`, "C"], ["p", T`Point on side {a}{b}`, "P"], ["q", T`Point on side {a}{c}`, "Q"]])],
  build(L, v) {
    const { a: A, b: B, c: C, p: P, q: Q } = v, inDegrees = v.how !== "equal", x = inDegrees ? v.x : 60, AP = A + P, PB = P + B, AQ = A + Q, QC = Q + C, PQ = P + Q, BC = B + C, tri = A + B + C;
    if (!(x > 0 && x < 180)) L.wrong(T`An angle of a triangle must be between 0° and 180°. Check the question.`);
    const drawn = Math.max(35, Math.min(80, x)); L.notToScale = drawn !== x;
    /* the angle at C only shapes the figure */
    const other = Math.min(50, (180 - drawn) * 0.6), pb = [0, 0], pc = [6, 0], ab = 6 * Math.sin(other * Math.PI / 180) / Math.sin((drawn + other) * Math.PI / 180);
    const pa = polar(pb, ab, drawn), pp = lerp(pa, pb, 0.55), pq = lerp(pa, pc, 0.55);
    L.seg("AB", pa, pb, { c: "blue" }); L.seg("BC", pb, pc, { c: "blue" }); L.seg("CA", pc, pa, { c: "blue" }); L.seg("PQ", pp, pq, { c: "gold" });
    const deg = inDegrees ? num(x) + "°" : "";
    if (!inDegrees) L.notToScale = true;
    L.ang("angP", pp, pa, pq, deg, { c: "gold" }); L.ang("angB", pb, pa, pc, deg, { c: "gold" });
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(P, pp); L.pt(Q, pq);
    const claim = `${AP}/${PB} = ${AQ}/${QC}`;
    open(L, {
      statement: inDegrees ? T`In Δ${tri}, ${A}-${P}-${B}, ${A}-${Q}-${C}, ∠${A + P + Q} = ${num(x)}° and ∠${A + B + C} = ${num(x)}°. Prove that ${claim}.`
        : T`In Δ${tri}, ${A}-${P}-${B}, ${A}-${Q}-${C} and ∠${A + P + Q} = ∠${A + B + C}. Prove that ${claim}.`,
      chips: [BPT()],
      given: inDegrees ? [`∠${A + P + Q} = ${num(x)}°`, `∠${A + B + C} = ${num(x)}°`] : [`∠${A + P + Q} = ∠${A + B + C}`], why: T`The two marked angles have the same measure.`,
      claim: [claim], hot: ["angP", "angB"]
    });
    L.beat({ head: T`Proof`, title: T`Corresponding angles are equal`, m: `∠${A + P + Q} ≅ ∠${A + B + C}`, r: inDegrees ? T`both are ${num(x)}°` : T`given`, w: T`These are corresponding angles for lines ${PQ} and ${BC} with transversal ${A + B}.`, hot: ["angP", "angB"] });
    L.beat({ title: T`So the lines are parallel`, key: true, m: `seg ${PQ} ∥ seg ${BC}`, r: T`corresponding angles test`, w: T`Equal corresponding angles make the lines parallel.`, hot: ["PQ", "BC"] });
    L.beat({ title: T`Use the basic proportionality theorem`, m: claim, r: BPT(), w: T`A line parallel to one side divides the other two sides in the same ratio.`, hot: ["AB", "CA"] });
    done(L, [claim], ["PQ"], v);
    L.check("angle P", angleAt(pp, pa, pq), drawn); L.check("angle B", angleAt(pb, pa, pc), drawn);
    L.check("ratio", dist(pa, pp) / dist(pp, pb), dist(pa, pq) / dist(pq, pc));
  }
});

/* ---------- a point inside a triangle: PR ∥ DF ---------- */
def({
  id: "proof-inner-point", chapter, name: T`Proof: parallel lines round a point inside a triangle`,
  fields: corners([["d", T`1st corner of the triangle`, "D"], ["e", T`2nd corner of the triangle`, "E"], ["f", T`3rd corner of the triangle`, "F"], ["x", T`Point inside the triangle`, "X"], ["p", T`Point on {x}{d}`, "P"], ["q", T`Point on {x}{e}`, "Q"], ["r", T`Point on {x}{f}`, "R"]]),
  build(L, v) {
    const { d: D, e: E, f: Fn, x: X, p: P, q: Q, r: R } = v, XP = X + P, PD = P + D, XQ = X + Q, QE = Q + E, XR = X + R, RF = R + Fn, PQ = P + Q, QR = Q + R, PR = P + R, DE = D + E, EF = E + Fn, DF = D + Fn;
    const pd = [3, 5], pe = [0, 0], pf = [6.4, 0], px = [3.15, 1.9], pp = lerp(px, pd, 0.5), pq = lerp(px, pe, 0.5), pr = lerp(px, pf, 0.5);
    L.poly("t1", [px, pd, pe], { c: "mint", hidden: true }); L.poly("t2", [px, pe, pf], { c: "gold", hidden: true });
    L.seg("DE", pd, pe, { c: "blue" }); L.seg("EF", pe, pf, { c: "blue" }); L.seg("FD", pf, pd, { c: "blue" });
    L.seg("XD", px, pd, { c: "blue" }); L.seg("XE", px, pe, { c: "blue" }); L.seg("XF", px, pf, { c: "blue" });
    L.seg("PQ", pp, pq, { c: "gold" }); L.seg("QR", pq, pr, { c: "gold" }); L.seg("PR", pp, pr, { c: "mint", hidden: true });
    L.pt(D, pd); L.pt(E, pe); L.pt(Fn, pf); L.pt(X, px, { toward: [px[0] + 0.5, px[1] + 1] }); L.pt(P, pp); L.pt(Q, pq); L.pt(R, pr);
    const claim = `seg ${PR} ∥ seg ${DF}`;
    open(L, {
      statement: T`${X} is a point inside Δ${D + E + Fn}, joined to its corners. ${P}, ${Q} and ${R} are points on seg ${X + D}, seg ${X + E} and seg ${X + Fn}. If seg ${PQ} ∥ seg ${DE} and seg ${QR} ∥ seg ${EF}, prove that ${claim}.`,
      chips: [BPT()],
      given: [`seg ${PQ} ∥ seg ${DE}`, `seg ${QR} ∥ seg ${EF}`], why: T`Two of the inner lines are parallel to two sides.`,
      claim: [claim], hot: ["PQ", "QR"]
    });
    L.beat({ head: T`Proof`, title: T`In Δ${X + D + E}`, m: [`seg ${PQ} ∥ seg ${DE}`, `∴ ${XP}/${PD} = ${XQ}/${QE} … (1)`], r: BPT(), w: T`A line parallel to one side divides the other two sides in the same ratio.`, on: ["t1"], hot: ["PQ", "DE"] });
    L.beat({ title: T`In Δ${X + E + Fn}`, m: [`seg ${QR} ∥ seg ${EF}`, `∴ ${XQ}/${QE} = ${XR}/${RF} … (2)`], r: BPT(), w: T`The same theorem in the next triangle.`, off: ["t1"], on: ["t2"], hot: ["QR", "EF"] });
    L.beat({ title: T`Put (1) and (2) together`, m: `${XP}/${PD} = ${XR}/${RF}`, r: T`from (1) and (2)`, w: T`Both are equal to ${XQ}/${QE}.`, off: ["t2"], hot: ["XD", "XF"] });
    L.beat({ title: T`So the third line is parallel too`, key: true, m: claim, r: CBPT(), w: T`In Δ${X + D + Fn} the line ${PR} divides two sides in the same ratio.`, on: ["PR"], hot: ["PR", "FD"] });
    done(L, [claim], ["PR", "FD"]);
    L.check("PQ", slant(pp, pq, pd, pe), 0); L.check("QR", slant(pq, pr, pe, pf), 0); L.check("PR", slant(pp, pr, pd, pf), 0);
  }
});

/* ---------- isosceles triangle with two angle bisectors: ED ∥ BC ---------- */
def({
  id: "proof-isosceles-bisectors", chapter, name: T`Proof: two angle bisectors of an isosceles triangle`,
  fields: corners([["a", T`Top corner`, "A"], ["b", T`1st end of the base`, "B"], ["c", T`2nd end of the base`, "C"], ["d", T`Where the bisector from {b} meets {a}{c}`, "D"], ["e", T`Where the bisector from {c} meets {a}{b}`, "E"]]),
  build(L, v) {
    const { a: A, b: B, c: C, d: D, e: E } = v, AB = A + B, AC = A + C, BC = B + C, AD = A + D, DC = D + C, AE = A + E, EB = E + B, ED = E + D, tri = A + B + C;
    const pa = [3, 5], pb = [0, 0], pc = [6, 0], side = dist(pa, pb), r = side / (side + 6), pd = lerp(pa, pc, r), pe = lerp(pa, pb, r);
    L.seg("AB", pa, pb, { c: "blue" }); L.seg("BC", pb, pc, { c: "blue" }); L.seg("CA", pc, pa, { c: "blue" });
    L.seg("BD", pb, pd, { c: "mint" }); L.seg("CE", pc, pe, { c: "gold" }); L.seg("ED", pe, pd, { c: "coral", hidden: true });
    L.ang("b1", pb, pa, pd, "", { c: "mint", radius: 0.65 }); L.ang("b2", pb, pd, pc, "", { c: "mint", radius: 0.82 });
    L.ang("c1", pc, pa, pe, "", { c: "gold", radius: 0.65 }); L.ang("c2", pc, pe, pb, "", { c: "gold", radius: 0.82 });
    L.tick("k1", pa, pb, 1); L.tick("k2", pa, pc, 1);
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(D, pd); L.pt(E, pe);
    const claim = `seg ${ED} ∥ seg ${BC}`;
    open(L, {
      statement: T`In Δ${tri}, ray ${B + D} bisects ∠${A + B + C} and ray ${C + E} bisects ∠${A + C + B}. If seg ${AB} ≅ seg ${AC}, prove that ${ED} ∥ ${BC}.`,
      chips: [T`Theorem of an angle bisector`],
      given: [`${AB} = ${AC}`, `∠${A + B + D} ≅ ∠${D + B + C}`, `∠${A + C + E} ≅ ∠${E + C + B}`], why: T`The two equal sides are marked, and both base angles are bisected.`,
      claim: [claim], hot: ["k1", "k2"]
    });
    L.beat({ head: T`Proof`, title: T`The bisector from ${B}`, m: `${AD}/${DC} = ${AB}/${BC} … (1)`, r: T`theorem of an angle bisector`, w: T`In Δ${tri}, ${B + D} bisects the angle at ${B}.`, hot: ["BD", "AB", "BC"] });
    L.beat({ title: T`The bisector from ${C}`, m: `${AE}/${EB} = ${AC}/${BC} … (2)`, r: T`theorem of an angle bisector`, w: T`In Δ${tri}, ${C + E} bisects the angle at ${C}.`, hot: ["CE", "CA", "BC"] });
    L.beat({ title: T`The equal sides`, m: [`${AB} = ${AC}`, `∴ ${AE}/${EB} = ${AD}/${DC}`], r: T`from (1), (2) and the given`, w: T`The right hand sides of (1) and (2) are equal.`, hot: ["k1", "k2"] });
    L.beat({ title: T`So the line is parallel`, key: true, m: claim, r: CBPT(), w: T`Line ${ED} divides sides ${AB} and ${AC} in the same ratio.`, on: ["ED"], hot: ["ED", "BC"] });
    done(L, [claim], ["ED", "BC"]);
    L.check("equal sides", dist(pa, pb), dist(pa, pc));
    L.check("first bisector", angleAt(pb, pa, pd), angleAt(pb, pd, pc)); L.check("second bisector", angleAt(pc, pa, pe), angleAt(pc, pe, pb));
    L.check("parallel", slant(pe, pd, pb, pc), 0);
  }
});

/* ---------- a bisector, then a parallel through the point where it meets the far side ---------- */
def({
  id: "proof-bisector-parallel", chapter, name: T`Proof: an angle bisector and a parallel line`,
  fields: corners([["v", T`Corner whose angle is bisected`, "B"], ["x", T`Corner above the parallel line`, "A"], ["y", T`Third corner`, "C"], ["d", T`Where the bisector meets {x}{y}`, "D"], ["e", T`Point on side {x}{v}`, "E"]]),
  build(L, v) {
    const { v: V, x: X, y: Y, d: D, e: E } = v, XV = X + V, VY = V + Y, XD = X + D, DY = D + Y, XE = X + E, EV = E + V, VD = V + D, DE = D + E, tri = X + V + Y;
    const px = [2, 4.6], pv = [0, 0], py = [6.2, 0], t = dist(px, pv) / (dist(px, pv) + dist(pv, py)), pd = lerp(px, py, t), pe = lerp(px, pv, t);
    L.seg("XV", px, pv, { c: "blue" }); L.seg("VY", pv, py, { c: "blue" }); L.seg("YX", py, px, { c: "blue" });
    L.seg("VD", pv, pd, { c: "mint" }); L.seg("DE", pd, pe, { c: "gold" });
    L.ang("b1", pv, px, pd, "", { c: "mint", radius: 0.65 }); L.ang("b2", pv, pd, py, "", { c: "mint", radius: 0.82 });
    L.pt(X, px); L.pt(V, pv); L.pt(Y, py); L.pt(D, pd); L.pt(E, pe);
    const claim = `${XV}/${VY} = ${XE}/${EV}`;
    open(L, {
      statement: T`In Δ${tri}, ray ${VD} bisects ∠${X + V + Y}, ${X}–${D}–${Y}. Seg ${DE} ∥ side ${VY}, ${X}–${E}–${V}. Prove that ${v.as || claim}.`,
      chips: [T`Theorem of an angle bisector`],
      given: [`∠${X + V + D} ≅ ∠${D + V + Y}`, `seg ${DE} ∥ seg ${VY}`], why: T`The angle is bisected, and the line through ${D} is parallel to ${VY}.`,
      claim: [claim], hot: ["VD", "DE"]
    });
    L.beat({ head: T`Proof`, title: T`The bisector from ${V}`, m: `${XD}/${DY} = ${XV}/${VY} … (1)`, r: T`theorem of an angle bisector`, w: T`In Δ${tri}, ${VD} bisects the angle at ${V}.`, hot: ["VD", "XV", "VY"] });
    L.beat({ title: T`The parallel line`, m: `${XE}/${EV} = ${XD}/${DY} … (2)`, r: BPT(), w: T`Line ${DE} is parallel to ${VY} and cuts the other two sides.`, hot: ["DE", "VY"] });
    L.beat({ title: T`Put the two together`, key: true, m: claim, r: T`from (1) and (2)`, w: T`Both ratios are equal to ${XD}/${DY}.`, hot: ["XV", "VY", "DE"] });
    done(L, [claim], ["XV", "VY"], v);
    L.check("bisector", angleAt(pv, px, pd), angleAt(pv, pd, py)); L.check("parallel", slant(pe, pd, pv, py), 0);
    L.check("ratio", dist(px, pv) / dist(pv, py), dist(px, pe) / dist(pe, pv));
  }
});

/* ---------- median and the bisectors of the two angles beside it: XY ∥ QR ---------- */
def({
  id: "proof-median-bisectors", chapter, name: T`Proof: angle bisectors on the two sides of a median`,
  fields: corners([["p", T`Top corner`, "P"], ["q", T`1st end of the base`, "Q"], ["r", T`2nd end of the base`, "R"], ["m", T`Midpoint of the base`, "M"], ["x", T`Point on side {p}{q}`, "X"], ["y", T`Point on side {p}{r}`, "Y"]]),
  build(L, v) {
    const { p: P, q: Q, r: R, m: M, x: X, y: Y } = v, PM = P + M, MQ = M + Q, MR = M + R, PX = P + X, XQ = X + Q, PY = P + Y, YR = Y + R, XY = X + Y, QR = Q + R, tri = P + Q + R;
    const pp = [2.2, 4.4], pq = [0, 0], pr = [6.4, 0], pm = [3.2, 0], d = dist(pp, pm), r = d / (d + 3.2), px = lerp(pp, pq, r), py = lerp(pp, pr, r);
    L.seg("PQ", pp, pq, { c: "blue" }); L.seg("QR", pq, pr, { c: "blue" }); L.seg("RP", pr, pp, { c: "blue" }); L.seg("PM", pp, pm, { c: "blue" });
    L.seg("MX", pm, px, { c: "mint" }); L.seg("MY", pm, py, { c: "gold" }); L.seg("XY", px, py, { c: "coral", hidden: true });
    L.ang("a1", pm, pp, px, "", { c: "mint", radius: 0.55 }); L.ang("a2", pm, px, pq, "", { c: "mint", radius: 0.7 });
    L.ang("b1", pm, pp, py, "", { c: "gold", radius: 0.55 }); L.ang("b2", pm, py, pr, "", { c: "gold", radius: 0.7 });
    L.tick("k1", pq, pm, 2); L.tick("k2", pm, pr, 2);
    L.pt(P, pp); L.pt(Q, pq); L.pt(R, pr); L.pt(M, pm); L.pt(X, px); L.pt(Y, py);
    const claim = `seg ${XY} ∥ seg ${QR}`;
    open(L, {
      statement: T`In Δ${tri}, seg ${PM} is a median. The bisectors of ∠${P + M + Q} and ∠${P + M + R} meet side ${P + Q} and side ${P + R} in ${X} and ${Y}. Prove that ${XY} ∥ ${QR}.`,
      chips: [T`Theorem of an angle bisector`],
      given: [`${MQ} = ${MR}`, `∠${P + M + X} ≅ ∠${X + M + Q}`, `∠${P + M + Y} ≅ ∠${Y + M + R}`], why: T`${M} is the midpoint of ${QR}, and the two angles at ${M} are bisected.`,
      claim: [claim], hot: ["k1", "k2"]
    });
    L.beat({ head: T`Proof`, title: T`In Δ${P + M + Q}`, m: `${PX}/${XQ} = ${P + M}/${MQ} … (1)`, r: T`theorem of an angle bisector`, w: T`Ray ${M + X} bisects ∠${P + M + Q}.`, hot: ["MX", "PM", "PQ"] });
    L.beat({ title: T`In Δ${P + M + R}`, m: `${PY}/${YR} = ${P + M}/${MR} … (2)`, r: T`theorem of an angle bisector`, w: T`Ray ${M + Y} bisects ∠${P + M + R}.`, hot: ["MY", "PM", "RP"] });
    L.beat({ title: T`The median`, m: [`${MQ} = ${MR}`, `∴ ${PX}/${XQ} = ${PY}/${YR}`], r: T`from (1), (2) and the median`, w: T`A median cuts the base into two equal parts.`, hot: ["k1", "k2"] });
    L.beat({ title: T`So the line is parallel`, key: true, m: claim, r: CBPT(), w: T`Line ${XY} divides sides ${P + Q} and ${P + R} in the same ratio.`, on: ["XY"], hot: ["XY", "QR"] });
    done(L, [claim], ["XY", "QR"]);
    L.check("median", dist(pq, pm), dist(pm, pr));
    L.check("first bisector", angleAt(pm, pp, px), angleAt(pm, px, pq)); L.check("second bisector", angleAt(pm, pp, py), angleAt(pm, py, pr));
    L.check("parallel", slant(px, py, pq, pr), 0);
  }
});

/* ---------- AD ∥ BC, diagonals meet at P: AP/PD = PC/BP ---------- */
def({
  id: "proof-diagonals-ratio", chapter, name: T`Proof: AP/PD = PC/BP for a trapezium`,
  fields: corners([["a", T`First corner`, "A"], ["b", T`Second corner`, "B"], ["c", T`Third corner`, "C"], ["d", T`Fourth corner`, "D"], ["p", T`Where the diagonals meet`, "P"]]),
  build(L, v) {
    const { a: A, b: B, c: C, d: D, p: P } = v, AD = A + D, BC = B + C, AP = A + P, PD = P + D, PC = P + C, BP = B + P, name = A + B + C + D;
    const pa = [1.2, 3.8], pd = [4.3, 3.8], pb = [0, 0], pc = [6.4, 0], pp = cut(pa, pc, pb, pd);
    L.poly("t1", [pa, pp, pd], { c: "mint", hidden: true }); L.poly("t2", [pc, pp, pb], { c: "gold", hidden: true });
    L.seg("AB", pa, pb, { c: "blue" }); L.seg("BC", pb, pc, { c: "blue" }); L.seg("CD", pc, pd, { c: "blue" }); L.seg("DA", pd, pa, { c: "blue" });
    L.seg("AC", pa, pc, { c: "gold" }); L.seg("BD", pb, pd, { c: "gold" });
    L.ang("a1", pa, pc, pd, "", { c: "coral", hidden: true }); L.ang("c1", pc, pa, pb, "", { c: "coral", hidden: true });
    L.ang("d1", pd, pb, pa, "", { c: "mint", hidden: true }); L.ang("b1", pb, pd, pc, "", { c: "mint", hidden: true });
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(D, pd); L.pt(P, pp, { toward: [pp[0] + 1, pp[1]] });
    const claim = `${AP}/${PD} = ${PC}/${BP}`;
    open(L, {
      statement: T`In □${name}, seg ${AD} ∥ seg ${BC}. Diagonals ${A + C} and ${B + D} intersect at ${P}. Show that ${claim}.`,
      chips: [AA()],
      given: [`seg ${AD} ∥ seg ${BC}`], why: T`The diagonals cross at ${P}.`,
      claim: [claim], hot: ["DA", "BC"]
    });
    L.beat({ head: T`Proof`, title: T`First pair of alternate angles`, m: `∠${P + A + D} ≅ ∠${P + C + B} … (1)`, r: T`alternate angles; ${AD} ∥ ${BC}, transversal ${A + C}`, w: T`The diagonal crosses both parallel sides.`, on: ["t1", "t2", "a1", "c1"], hot: ["a1", "c1"] });
    L.beat({ title: T`Second pair of alternate angles`, m: `∠${P + D + A} ≅ ∠${P + B + C} … (2)`, r: T`alternate angles; ${AD} ∥ ${BC}, transversal ${B + D}`, w: T`The other diagonal does the same.`, off: ["a1", "c1"], on: ["d1", "b1"], hot: ["d1", "b1"] });
    L.beat({ title: T`So the triangles are similar`, key: true, m: `Δ${A + P + D} ~ Δ${C + P + B}`, r: AA(), w: T`From (1) and (2).`, off: ["d1", "b1"], hot: ["t1", "t2"] });
    L.beat({ title: T`Corresponding sides`, m: [`${AP}/${C + P} = ${PD}/${P + B}`, `∴ ${claim}`], r: CSST(), w: T`Exchange the two middle terms.`, hot: ["AC", "BD"] });
    done(L, [claim], ["AC", "BD"], v);
    L.check("ratio", dist(pa, pp) / dist(pp, pd), dist(pp, pc) / dist(pb, pp));
    L.check("parallel", slant(pa, pd, pb, pc), 0);
  }
});

/* ---------- a square in a right angled triangle: DE² = BD × EC ---------- */
def({
  id: "proof-square", chapter, name: T`Proof: a square inside a right angled triangle`,
  fields: corners([["a", T`Corner with the right angle`, "A"], ["b", T`1st end of the base`, "B"], ["c", T`2nd end of the base`, "C"], ["d", T`1st corner of the square on {b}{c}`, "D"], ["e", T`2nd corner of the square on {b}{c}`, "E"], ["f", T`Corner of the square on {a}{c}`, "F"], ["g", T`Corner of the square on {a}{b}`, "G"]]),
  build(L, v) {
    const { a: A, b: B, c: C, d: D, e: E, f: Fn, g: G } = v, DE = D + E, BD = B + D, EC = E + C, sq = D + E + Fn + G;
    const agf = A + G + Fn, dbg = D + B + G, efc = E + Fn + C;
    const pb = [0, 0], pc = [8, 0], pa = [2.88, 3.84], side = 8 * 3.84 / 11.84, bd = 0.75 * side;
    const pd = [bd, 0], pe = [bd + side, 0], pg = [bd, side], pf = [bd + side, side];
    L.poly("t1", [pa, pg, pf], { c: "blue", hidden: true }); L.poly("t2", [pd, pb, pg], { c: "mint", hidden: true }); L.poly("t3", [pe, pf, pc], { c: "gold", hidden: true });
    L.seg("AB", pa, pb, { c: "blue" }); L.seg("BC", pb, pc, { c: "blue" }); L.seg("CA", pc, pa, { c: "blue" });
    L.seg("DG", pd, pg, { c: "coral" }); L.seg("GF", pg, pf, { c: "coral" }); L.seg("FE", pf, pe, { c: "coral" });
    L.right("rA", pa, pb, pc); L.right("rD", pd, pg, pb); L.right("rE", pe, pf, pc);
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(D, pd); L.pt(E, pe); L.pt(Fn, pf); L.pt(G, pg);
    const result = [`Δ${agf} ~ Δ${dbg}`, `Δ${agf} ~ Δ${efc}`, `Δ${dbg} ~ Δ${efc}`, `${DE}² = ${BD} × ${EC}`];
    open(L, {
      statement: T`□${sq} is a square and ∠${B + A + C} = 90°. Prove that Δ${agf} ~ Δ${dbg}, Δ${agf} ~ Δ${efc}, Δ${dbg} ~ Δ${efc} and ${DE}² = ${BD} × ${EC}.`,
      chips: [AA()],
      given: [`□${sq} ${T`is a square`}`, `∠${B + A + C} = 90°`, `${B}-${D}-${E}-${C}`], why: T`The square stands on ${B + C}, with ${G} on ${A + B} and ${Fn} on ${A + C}.`,
      claim: result, hot: ["rA"]
    });
    L.beat({ head: T`Proof`, title: T`Δ${agf} and Δ${dbg}`, m: [`∠${A + G + Fn} ≅ ∠${D + B + G}`, `∠${G + A + Fn} ≅ ∠${B + D + G} = 90°`, `∴ Δ${agf} ~ Δ${dbg} … (1)`], r: T`corresponding angles, ${G + Fn} ∥ ${B + C}; AA test`, w: T`Opposite sides of a square are parallel, so ${G + Fn} ∥ ${B + C}.`, on: ["t1", "t2"], hot: ["t1", "t2", "GF", "BC"] });
    L.beat({ title: T`Δ${agf} and Δ${efc}`, m: [`∠${A + Fn + G} ≅ ∠${E + C + Fn}`, `∠${G + A + Fn} ≅ ∠${Fn + E + C} = 90°`, `∴ Δ${agf} ~ Δ${efc} … (2)`], r: T`corresponding angles; AA test`, w: T`The same reasoning on the other side of the square.`, off: ["t2"], on: ["t3"], hot: ["t1", "t3"] });
    L.beat({ title: T`Δ${dbg} and Δ${efc}`, m: `Δ${dbg} ~ Δ${efc} … (3)`, r: T`from (1) and (2)`, w: T`Two triangles similar to the same triangle are similar to each other.`, off: ["t1"], on: ["t2"], hot: ["t2", "t3"] });
    L.beat({ title: T`Corresponding sides`, m: [`${BD}/${Fn + E} = ${D + G}/${EC}`, `∴ ${D + G} × ${E + Fn} = ${BD} × ${EC}`], r: T`c.s.s.t. in (3)`, w: T`Cross multiply.`, hot: ["DG", "FE"] });
    L.beat({ title: T`The sides of the square`, key: true, m: [`${D + G} = ${E + Fn} = ${DE}`, `∴ ${result[3]}`], r: T`sides of a square`, w: T`All sides of a square are equal.`, off: ["t2", "t3"], hot: ["DG", "FE"] });
    done(L, result, ["DG", "FE"]);
    L.check("square", dist(pd, pe), dist(pd, pg)); L.check("square", dist(pg, pf), dist(pe, pf));
    L.check("G on AB", slant(pb, pg, pb, pa), 0); L.check("F on AC", slant(pc, pf, pc, pa), 0);
    L.check("right angle", angleAt(pa, pb, pc), 90); L.check("product", dist(pd, pe) ** 2, dist(pb, pd) * dist(pe, pc));
  }
});
})(this);
