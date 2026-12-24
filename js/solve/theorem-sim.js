/* The theorems of the Similarity chapter, proved the way the textbook proves them: given, to prove,
   construction, then each statement with its reason. Each statement is measured on the figure too. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const K = node ? require("./core.js") : g.Solve, T = (node ? require("../i18n.js") : g.I18N).T;
const { def, Nm } = K;
const { add, sub, mul, dist, unit, lerp, angleAt, foot, cut } = K.v;
const chapter = "similarity";
const BPT = () => T`basic proportionality theorem`;

/* the statement of the theorem, then "Given" and "To prove" */
function open(L, o) {
  L.question = [o.statement];
  L.chips = o.chips || [];
  L.answerHead = T`Proved`;
  L.beat({ kind: "given", title: T`Given`, head: T`Given`, m: o.given, w: o.why, hot: o.hot });
  L.beat({ kind: "given", title: T`To prove`, head: T`To prove`, m: o.claim, w: T`This is what we have to show.`, hot: o.asked || o.hot });
}
function close(L, result, hot, say, asked) {
  /* a question typed with its own letters may write the same equation another way round */
  if (asked && asked.replace(/\s/g, "") !== result[0].replace(/\s/g, "")) {
    L.beat({ title: T`As the question writes it`, m: [`∴ ${asked}`], w: T`This is the same statement, written the way the question writes it.`, hot });
    result = [asked]; say = null;
  }
  L.answers.push(...result);
  L.beat({ kind: "answer", tag: T`Proved`, head: T`Hence proved`, title: T`Hence proved`, m: say || [...result], key: true, w: T`Hence the theorem is proved.`, hot });
}
const area = (a, b, c) => Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2;
const corners = list => list.map(([k, label, letter]) => Nm(k, label, letter));
const SIDE_LINE = () => corners([["a", T`Top corner`, "A"], ["b", T`1st end of the base`, "B"], ["c", T`2nd end of the base`, "C"], ["p", T`Point on side {a}{b}`, "P"], ["q", T`Point on side {a}{c}`, "Q"]]);

/* ---------- basic proportionality theorem ---------- */
def({
  id: "thm-bpt", chapter, name: T`Basic proportionality theorem (proof)`,
  fields: SIDE_LINE(),
  build(L, v) {
    const { a: A, b: B, c: C, p: P, q: Q } = v, tri = A + B + C;
    const AP = A + P, PB = P + B, AQ = A + Q, QC = Q + C, PQ = P + Q, BC = B + C;
    const apq = A + P + Q, pqb = P + Q + B, pqc = P + Q + C, k = 0.55;
    const pa = [2.3, 4.4], pb = [0, 0], pc = [6, 0], pp = lerp(pa, pb, k), pq = lerp(pa, pc, k);
    const hq = foot(pq, pa, pb), hp = foot(pp, pa, pc);
    L.poly("apq", [pa, pp, pq], { c: "gold", hidden: true }); L.poly("pqb", [pp, pq, pb], { c: "mint", hidden: true }); L.poly("pqc", [pp, pq, pc], { c: "coral", hidden: true });
    L.seg("AB", pa, pb, { c: "blue" }); L.seg("BC", pb, pc, { c: "blue" }); L.seg("CA", pc, pa, { c: "blue" });
    /* the line runs a little past the two sides */
    L.seg("l", lerp(pp, pq, -0.3), lerp(pp, pq, 1.3), { c: "gold" });
    L.seg("PC", pp, pc, { c: "mint", hidden: true }); L.seg("BQ", pb, pq, { c: "mint", hidden: true });
    L.seg("h1", pq, hq, { c: "coral", hidden: true }); L.right("r1", hq, pq, pa, { hidden: true });
    L.seg("h2", pp, hp, { c: "coral", hidden: true }); L.right("r2", hp, pp, pc, { hidden: true });
    L.txt("lname", lerp(pp, pq, 1.42), "l", { c: "gold" });
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(P, pp); L.pt(Q, pq);
    const result = [`${AP}/${PB} = ${AQ}/${QC}`];
    open(L, {
      statement: v.lettered ? T`In Δ${v.tri}, seg ${PQ} ∥ side ${BC}, ${A}-${P}-${B} and ${A}-${Q}-${C}. Prove that ${v.as}.`
        : T`Prove the basic proportionality theorem: if a line parallel to a side of a triangle intersects the other two sides in two distinct points, then it divides those sides in the same ratio.`,
      chips: [T`Areas of triangles with equal heights`],
      given: [`Δ${tri}`, `line l ∥ seg ${BC}`, `${A}-${P}-${B}, ${A}-${Q}-${C}`], why: T`The line meets side ${A + B} at ${P} and side ${A + C} at ${Q}.`,
      claim: result, hot: ["l", "BC"]
    });
    L.beat({ head: T`Construction`, title: T`Join ${P + C} and ${B + Q}`, m: T`Draw seg ${P + C} and seg ${B + Q}`, w: T`These two segments give us triangles to compare.`, on: ["PC", "BQ"], hot: ["PC", "BQ"] });
    L.beat({ head: T`Proof`, title: T`Compare Δ${apq} and Δ${pqb}`, m: `A(Δ${apq})/A(Δ${pqb}) = ${AP}/${PB} … (1)`, r: T`triangles of equal height: areas are in the ratio of the bases`, w: T`Both have the vertex ${Q}, and their bases lie on ${A + B}, so the height from ${Q} is the same.`, on: ["apq", "pqb", "h1", "r1"], hot: ["apq", "pqb", "h1"] });
    L.beat({ title: T`Compare Δ${apq} and Δ${pqc}`, m: `A(Δ${apq})/A(Δ${pqc}) = ${AQ}/${QC} … (2)`, r: T`triangles of equal height: areas are in the ratio of the bases`, w: T`Both have the vertex ${P}, and their bases lie on ${A + C}, so the height from ${P} is the same.`, off: ["pqb", "h1", "r1"], on: ["pqc", "h2", "r2"], hot: ["apq", "pqc", "h2"] });
    L.beat({ title: T`Δ${pqb} and Δ${pqc}`, m: `A(Δ${pqb}) = A(Δ${pqc}) … (3)`, r: T`same base ${PQ}, between the same parallel lines`, w: T`They stand on the same base ${PQ}, and ${B} and ${C} are the same distance from it.`, off: ["apq", "h2", "r2"], on: ["pqb"], hot: ["pqb", "pqc", "l", "BC"] });
    L.beat({ title: T`Put (1), (2) and (3) together`, key: true, m: [`A(Δ${apq})/A(Δ${pqb}) = A(Δ${apq})/A(Δ${pqc})`, `∴ ${result[0]}`], r: T`from (1), (2) and (3)`, w: T`The two area ratios are equal, so the two ratios of sides are equal.`, on: ["apq"], hot: ["apq", "pqb", "pqc"] });
    close(L, result, ["l"], null, v.lettered && v.as);
    L.check("first areas", area(pa, pp, pq) / area(pp, pq, pb), dist(pa, pp) / dist(pp, pb));
    L.check("second areas", area(pa, pp, pq) / area(pp, pq, pc), dist(pa, pq) / dist(pq, pc));
    L.check("equal areas", area(pp, pq, pb), area(pp, pq, pc));
    L.check("same ratio", dist(pa, pp) / dist(pp, pb), dist(pa, pq) / dist(pq, pc));
    L.check("height one", angleAt(hq, pq, pa), 90); L.check("height two", angleAt(hp, pp, pc), 90);
  }
});

/* ---------- its converse ---------- */
def({
  id: "thm-bpt-converse", chapter, name: T`Converse of the basic proportionality theorem (proof)`,
  fields: SIDE_LINE(),
  build(L, v) {
    const { a: A, b: B, c: C, p: P, q: Q } = v, tri = A + B + C, R = Q + "′";
    const AP = A + P, PB = P + B, AQ = A + Q, QC = Q + C, BC = B + C, AR = A + R, RC = R + C, PQ = P + Q, AC = A + C;
    const k = 0.52, pa = [2.3, 4.4], pb = [0, 0], pc = [6, 0], pp = lerp(pa, pb, k), pr = lerp(pa, pc, k), pq = lerp(pa, pc, 0.74);
    /* we do not yet know that the line is parallel, so it is first drawn leaning */
    L.notToScale = true;
    L.seg("AB", pa, pb, { c: "blue" }); L.seg("BC", pb, pc, { c: "blue" }); L.seg("CA", pc, pa, { c: "blue" });
    L.seg("PQ", pp, pq, { c: "gold" });
    L.seg("PR", pp, pr, { c: "mint", hidden: true });
    L.seg("PQnew", pp, pr, { c: "gold", hidden: true });
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(P, pp); L.pt(Q, pq);
    L.pt(R, pr, { hidden: true });
    const result = [`line ${PQ} ∥ seg ${BC}`];
    open(L, {
      statement: T`Prove the converse of the basic proportionality theorem: if a line divides two sides of a triangle in the same ratio, then it is parallel to the third side.`,
      chips: [T`Basic proportionality theorem`],
      given: [`Δ${tri}, ${A}-${P}-${B}, ${A}-${Q}-${C}`, `${AP}/${PB} = ${AQ}/${QC}`], why: T`The line ${PQ} cuts the two sides in the same ratio. We do not yet know whether it is parallel to ${BC}.`,
      claim: result, hot: ["PQ", "BC"]
    });
    L.beat({ head: T`Construction`, title: T`Draw a parallel line through ${P}`, m: [T`Draw seg ${P + R} ∥ seg ${BC}`, `${A}-${R}-${C}`], w: T`${R} is where the parallel through ${P} meets ${AC}. It may or may not be the point ${Q}.`, on: ["PR", "p" + R], hot: ["PR"] });
    L.beat({ head: T`Proof`, title: T`Use the basic proportionality theorem`, m: `${AP}/${PB} = ${AR}/${RC} … (1)`, r: BPT(), w: T`${P + R} is parallel to ${BC}.`, hot: ["PR", "BC"] });
    L.beat({ title: T`Compare with what is given`, m: [`${AP}/${PB} = ${AQ}/${QC} … (2)`, `∴ ${AR}/${RC} = ${AQ}/${QC}`], r: T`from (1) and (2)`, w: T`Both are equal to the same ratio.`, hot: ["PQ", "PR"] });
    L.beat({ title: T`Add 1 to both sides`, m: [`${AR}/${RC} + 1 = ${AQ}/${QC} + 1`, `${AC}/${RC} = ${AC}/${QC}`, `∴ ${RC} = ${QC}`], w: T`${AR} + ${RC} = ${AC} and ${AQ} + ${QC} = ${AC}.`, hot: ["CA"] });
    const d = sub(pr, pq);
    L.beat({ title: T`${R} and ${Q} are the same point`, key: true, m: [T`${R} and ${Q} are the same point`, `∴ ${result[0]}`], w: T`Two points of side ${AC} at the same distance from ${C} are one point. So line ${PQ} is the parallel line.`, off: ["PQ", "PR", "p" + R], on: ["PQnew"], move: { ["p" + Q]: d }, settle: true, hot: ["PQnew", "BC"] });
    close(L, result, ["PQnew", "BC"]);
    L.check("parallel", pr[1], pp[1]);
    L.check("given ratio", dist(pa, pp) / dist(pp, pb), dist(pa, pr) / dist(pr, pc));
  }
});

/* ---------- the angle bisector theorem ---------- */
def({
  id: "thm-bisector", chapter, name: T`Theorem of an angle bisector (proof)`,
  fields: corners([["c", T`Corner whose angle is bisected`, "C"], ["a", T`1st end of the opposite side`, "A"], ["b", T`2nd end of the opposite side`, "B"], ["e", T`Where the bisector meets that side`, "E"], ["d", T`Point made by the construction`, "D"]]),
  build(L, v) {
    const { a: A, b: B, c: C, e: E, d: D } = v, tri = A + B + C, AE = A + E, EB = E + B, CA = C + A, CB = C + B, CE = C + E, CD = C + D, AD = A + D, BC = B + C, BD = B + D, AC = A + C;
    const pa = [0, 0], pb = [6, 0], pc = [2.2, 2.6], ca = dist(pc, pa), cb = dist(pc, pb);
    const pe = lerp(pa, pb, ca / (ca + cb)), pd = add(pc, mul(unit(sub(pc, pa)), cb));
    L.poly("abd", [pa, pb, pd], { c: "blue", hidden: true }); L.poly("cbd", [pc, pb, pd], { c: "gold", hidden: true });
    L.seg("AB", pa, pb, { c: "blue" }); L.seg("BC", pb, pc, { c: "blue" }); L.seg("CA", pc, pa, { c: "blue" });
    L.seg("CE", pc, pe, { c: "gold" });
    L.seg("CD", pc, pd, { c: "mint", hidden: true }); L.seg("BD", pb, pd, { c: "mint", hidden: true });
    L.ang("h1", pc, pa, pe, "1", { c: "gold", radius: 0.55 }); L.ang("h2", pc, pe, pb, "2", { c: "gold", radius: 0.7 });
    L.ang("d3", pd, pc, pb, "3", { c: "coral", hidden: true }); L.ang("b4", pb, pc, pd, "4", { c: "coral", hidden: true });
    L.tick("t1", pc, pb, 2, { hidden: true }); L.tick("t2", pc, pd, 2, { hidden: true });
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(E, pe); L.pt(D, pd, { hidden: true });
    const result = [`${AE}/${EB} = ${CA}/${CB}`];
    open(L, {
      statement: v.lettered ? T`In Δ${v.tri}, ray ${CE} bisects ∠${A + C + B} and ${A}-${E}-${B}. Prove that ${v.as}.`
        : T`Prove the theorem of an angle bisector: the bisector of an angle of a triangle divides the side opposite to it in the ratio of the other two sides.`,
      chips: [T`Basic proportionality theorem`],
      given: [`Δ${tri}, ${A}-${E}-${B}`, `∠${A + C + E} ≅ ∠${E + C + B}`], why: T`Ray ${CE} bisects ∠${A + C + B}. The two halves are marked 1 and 2.`,
      claim: result, hot: ["h1", "h2"]
    });
    L.beat({ head: T`Construction`, title: T`Draw a parallel through ${B}`, m: [T`Draw line ${BD} ∥ ray ${CE}`, T`Extend ${AC} to meet it at ${D}`], w: T`Now ${CE} is parallel to one side of the larger triangle ${A + B + D}.`, on: ["CD", "BD", "p" + D, "d3", "b4"], hot: ["CD", "BD"] });
    L.beat({ head: T`Proof`, title: T`Corresponding angles`, m: `∠${A + C + E} ≅ ∠${C + D + B}, ∠1 ≅ ∠3 … (1)`, r: T`corresponding angles; ${CE} ∥ ${BD}, transversal ${AD}`, w: T`The line ${AD} crosses the two parallel lines.`, hot: ["h1", "d3"] });
    L.beat({ title: T`Alternate angles`, m: `∠${E + C + B} ≅ ∠${C + B + D}, ∠2 ≅ ∠4 … (2)`, r: T`alternate angles; ${CE} ∥ ${BD}, transversal ${BC}`, w: T`The line ${BC} also crosses the two parallel lines.`, hot: ["h2", "b4"] });
    L.beat({ title: T`Two sides are equal`, m: [`∠1 ≅ ∠2`, `∴ ∠3 ≅ ∠4`, `∴ ${CD} = ${CB} … (3)`], r: T`from (1), (2) and the given; sides opposite to equal angles`, w: T`In Δ${C + B + D} two angles are equal, so it is isosceles.`, on: ["cbd", "t1", "t2"], hot: ["cbd", "d3", "b4"] });
    L.beat({ title: T`Basic proportionality theorem in Δ${A + B + D}`, m: `${AE}/${EB} = ${AC}/${CD} … (4)`, r: BPT(), w: T`Seg ${CE} is parallel to side ${BD}.`, off: ["cbd"], on: ["abd"], hot: ["CE", "BD"] });
    L.beat({ title: T`Put ${CB} in place of ${CD}`, key: true, m: result, r: T`from (3) and (4)`, w: T`This is the ratio of the other two sides.`, off: ["abd"], hot: ["CE"] });
    close(L, result, ["CE"], null, v.lettered && v.as);
    L.check("bisector", angleAt(pc, pa, pe), angleAt(pc, pe, pb));
    L.check("corresponding", angleAt(pc, pa, pe), angleAt(pd, pc, pb));
    L.check("alternate", angleAt(pc, pe, pb), angleAt(pb, pc, pd));
    L.check("equal sides", dist(pc, pd), dist(pc, pb));
    L.check("ratio", dist(pa, pe) / dist(pe, pb), ca / cb);
  }
});

/* ---------- three parallel lines and two transversals ---------- */
def({
  id: "thm-parallel-lines", chapter, name: T`Property of three parallel lines and their transversals (proof)`,
  fields: corners([["a", T`1st line, 1st transversal`, "A"], ["b", T`2nd line, 1st transversal`, "B"], ["c", T`3rd line, 1st transversal`, "C"], ["p", T`1st line, 2nd transversal`, "P"], ["q", T`2nd line, 2nd transversal`, "Q"], ["r", T`3rd line, 2nd transversal`, "R"], ["d", T`Point made by the construction`, "D"]]),
  build(L, v) {
    const { a: A, b: B, c: C, p: P, q: Q, r: R, d: D } = v, AB = A + B, BC = B + C, PQ = P + Q, QR = Q + R, PD = P + D, DC = D + C, PC = P + C, AP = A + P, BD = B + D, CR = C + R, DQ = D + Q;
    const top = 4.2, middle = 2.4, low = 0;
    const onT1 = y => [1.9 - 0.33 * y, y], onT2 = y => [4.3 + 0.36 * y, y];
    const pa = onT1(top), pb = onT1(middle), pc = onT1(low), pp = onT2(top), pq = onT2(middle), pr = onT2(low);
    const pd = cut(pp, pc, pb, pq);
    L.poly("acp", [pa, pc, pp], { c: "mint", hidden: true }); L.poly("cpr", [pc, pp, pr], { c: "gold", hidden: true });
    for (const [id, y] of [["l", top], ["m", middle], ["n", low]]) { L.seg(id, [0, y], [6.6, y], { c: "blue" }); L.txt("n" + id, [6.9, y], id, { c: "blue" }); }
    L.seg("t1", onT1(top + 0.6), onT1(low - 0.6), { c: "gold" }); L.seg("t2", onT2(top + 0.6), onT2(low - 0.6), { c: "gold" });
    L.seg("PC", pp, pc, { c: "coral", hidden: true });
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(P, pp); L.pt(Q, pq); L.pt(R, pr); L.pt(D, pd, { hidden: true });
    const result = [`${AB}/${BC} = ${PQ}/${QR}`];
    open(L, {
      statement: T`Prove that the ratio of the intercepts made on a transversal by three parallel lines is equal to the ratio of the corresponding intercepts made on any other transversal.`,
      chips: [T`Basic proportionality theorem`],
      given: [`line l ∥ line m ∥ line n`, `${A}-${B}-${C}, ${P}-${Q}-${R}`], why: T`Two transversals cut the three lines at ${A}, ${B}, ${C} and at ${P}, ${Q}, ${R}.`,
      claim: result, hot: ["l", "m", "n"]
    });
    L.beat({ head: T`Construction`, title: T`Join ${PC}`, m: T`Draw seg ${PC}; it meets line m at ${D}`, w: T`The segment splits the figure into two triangles.`, on: ["PC", "p" + D], hot: ["PC"] });
    L.beat({ head: T`Proof`, title: T`In Δ${A + C + P}`, m: [`seg ${BD} ∥ seg ${AP}`, `∴ ${AB}/${BC} = ${PD}/${DC} … (1)`], r: BPT(), w: T`Line m is parallel to line l.`, on: ["acp"], hot: ["acp", "m", "l"] });
    L.beat({ title: T`In Δ${C + P + R}`, m: [`seg ${DQ} ∥ seg ${CR}`, `∴ ${PD}/${DC} = ${PQ}/${QR} … (2)`], r: BPT(), w: T`Line m is parallel to line n.`, off: ["acp"], on: ["cpr"], hot: ["cpr", "m", "n"] });
    L.beat({ title: T`Put (1) and (2) together`, key: true, m: result, r: T`from (1) and (2)`, w: T`Both ratios are equal to ${PD}/${DC}.`, off: ["cpr"], hot: ["t1", "t2"] });
    close(L, result, ["t1", "t2"]);
    L.check("first", dist(pa, pb) / dist(pb, pc), dist(pp, pd) / dist(pd, pc));
    L.check("second", dist(pp, pd) / dist(pd, pc), dist(pp, pq) / dist(pq, pr));
    L.check("same ratio", dist(pa, pb) / dist(pb, pc), dist(pp, pq) / dist(pq, pr));
  }
});

/* ---------- areas of similar triangles ---------- */
def({
  id: "thm-areas", chapter, name: T`Theorem of areas of similar triangles (proof)`,
  fields: corners([["a", T`Top corner of the 1st triangle`, "A"], ["b", T`2nd corner of the 1st triangle`, "B"], ["c", T`3rd corner of the 1st triangle`, "C"], ["p", T`Top corner of the 2nd triangle`, "P"], ["q", T`2nd corner of the 2nd triangle`, "Q"], ["r", T`3rd corner of the 2nd triangle`, "R"], ["d", T`Foot of the 1st height`, "D"], ["s", T`Foot of the 2nd height`, "S"]]),
  build(L, v) {
    const { a: A, b: B, c: C, p: P, q: Q, r: R, d: D, s: Sn } = v, one = A + B + C, two = P + Q + R;
    const AB = A + B, BC = B + C, AC = A + C, PQ = P + Q, QR = Q + R, PR = P + R, AD = A + D, PS = P + Sn, k = 0.7;
    const pa = [1.5, 3.6], pb = [0, 0], pc = [4.6, 0], pd = [1.5, 0];
    const shift = p => add(mul(p, k), [5.6, 0]), pp = shift(pa), pq = shift(pb), pr = shift(pc), ps = shift(pd);
    L.poly("abd", [pa, pb, pd], { c: "mint", hidden: true }); L.poly("pqs", [pp, pq, ps], { c: "mint", hidden: true });
    L.seg("AB", pa, pb, { c: "blue" }); L.seg("BC", pb, pc, { c: "blue" }); L.seg("CA", pc, pa, { c: "blue" });
    L.seg("PQ", pp, pq, { c: "gold" }); L.seg("QR", pq, pr, { c: "gold" }); L.seg("RP", pr, pp, { c: "gold" });
    L.seg("AD", pa, pd, { c: "mint", hidden: true }); L.seg("PS", pp, ps, { c: "mint", hidden: true });
    L.right("rD", pd, pa, pc, { hidden: true }); L.right("rS", ps, pp, pr, { hidden: true });
    L.ang("angB", pb, pc, pa, "", { c: "coral", hidden: true }); L.ang("angQ", pq, pr, pp, "", { c: "coral", hidden: true });
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(P, pp); L.pt(Q, pq); L.pt(R, pr); L.pt(D, pd, { hidden: true }); L.pt(Sn, ps, { hidden: true });
    const result = [`A(Δ${one})/A(Δ${two}) = ${AB}²/${PQ}² = ${BC}²/${QR}² = ${AC}²/${PR}²`];
    const lines = [`A(Δ${one})/A(Δ${two}) = ${AB}²/${PQ}²`, `= ${BC}²/${QR}² = ${AC}²/${PR}²`];
    open(L, {
      statement: v.lettered ? T`Δ${one} ~ Δ${two}. Prove that A(Δ${one})/A(Δ${two}) = ${v.first[0]}²/${v.first[1]}².`
        : T`Prove that the ratio of the areas of two similar triangles is equal to the ratio of the squares of their corresponding sides.`,
      chips: [T`AA test of similarity`],
      given: [`Δ${one} ~ Δ${two}`], why: T`The two triangles are similar, so their angles are equal and their sides are in proportion.`,
      claim: lines, hot: ["AB", "PQ"]
    });
    L.beat({ head: T`Construction`, title: T`Draw the two heights`, m: [`seg ${AD} ⊥ seg ${BC}`, `seg ${PS} ⊥ seg ${QR}`], w: T`The heights let us write the two areas.`, on: ["AD", "PS", "rD", "rS", "p" + D, "p" + Sn], hot: ["AD", "PS"] });
    L.beat({ head: T`Proof`, title: T`The ratio of the areas`, m: [`A(Δ${one})/A(Δ${two}) = (${BC} × ${AD})/(${QR} × ${PS})`, `= ${BC}/${QR} × ${AD}/${PS} … (1)`], r: T`ratio of areas = ratio of the products of base and height`, w: T`The area of a triangle is half of base times height, and the halves cancel.`, hot: ["BC", "QR", "AD", "PS"] });
    L.beat({ title: T`Compare Δ${A + B + D} and Δ${P + Q + Sn}`, m: [`∠${B} ≅ ∠${Q}, ∠${A + D + B} ≅ ∠${P + Sn + Q} = 90°`, `∴ Δ${A + B + D} ~ Δ${P + Q + Sn}`], r: T`AA test of similarity`, w: T`∠${B} and ∠${Q} are corresponding angles of the similar triangles.`, on: ["abd", "pqs", "angB", "angQ"], hot: ["abd", "pqs"] });
    L.beat({ title: T`The heights are in the ratio of the sides`, m: `${AD}/${PS} = ${AB}/${PQ} … (2)`, r: T`c.s.s.t.`, w: T`Corresponding sides of similar triangles are in proportion.`, hot: ["AD", "PS", "AB", "PQ"] });
    L.beat({ title: T`The sides of the given triangles`, m: [`${AB}/${PQ} = ${BC}/${QR} = ${AC}/${PR} … (3)`, `∴ ${AD}/${PS} = ${BC}/${QR} … (4)`], r: T`c.s.s.t.; from (2) and (3)`, w: T`So the heights are in the same ratio as the bases.`, off: ["abd", "pqs", "angB", "angQ"], hot: ["AB", "BC", "CA", "PQ", "QR", "RP"] });
    L.beat({ title: T`Put (4) in (1)`, key: true, m: [`A(Δ${one})/A(Δ${two}) = ${BC}/${QR} × ${BC}/${QR}`, `= ${BC}²/${QR}²`], r: T`from (1) and (4)`, w: T`By (3), the squares of the other pairs of sides are in this same ratio.`, hot: ["BC", "QR"] });
    close(L, result, ["AB", "BC", "CA", "PQ", "QR", "RP"], lines);
    L.check("ratio of areas", area(pa, pb, pc) / area(pp, pq, pr), (dist(pa, pb) / dist(pp, pq)) ** 2);
    L.check("ratio of heights", dist(pa, pd) / dist(pp, ps), dist(pa, pb) / dist(pp, pq));
    L.check("equal angles", angleAt(pb, pa, pc), angleAt(pq, pp, pr));
    L.check("right angle", angleAt(pd, pa, pc), 90);
  }
});
/* the textbook's proof questions of this chapter use the same beginning and ending */
K.simProof = { open, close, corners };
})(this);
