/* The theorems of the Pythagoras chapter, proved the way the textbook proves them: given, to prove,
   construction, then each statement with its reason. Each statement is measured on the figure too. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const K = node ? require("./core.js") : g.Solve, T = (node ? require("../i18n.js") : g.I18N).T;
const { def, Nm } = K;
const { dist, mid, angleAt } = K.v;
const chapter = "pythagoras";
const d2 = (p, q) => dist(p, q) ** 2;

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
const corners = (...list) => list.map(([k, label, letter]) => Nm(k, label, letter));
const RIGHT = () => corners(["a", T`First end of the hypotenuse`, "A"], ["b", T`Corner with the right angle`, "B"], ["c", T`Other end of the hypotenuse`, "C"], ["d", T`Foot of the perpendicular`, "D"]);

/* a right angled triangle standing on its hypotenuse, sides 3.9, 5.2, 6.5 */
function onHypotenuse(L, v) {
  const { a: A, b: B, c: C, d: D } = v, pa = [0, 0], pc = [6.5, 0], pd = [2.34, 0], pb = [2.34, 3.12];
  L.poly("t1", [pa, pd, pb], { c: "mint", hidden: true }); L.poly("t2", [pb, pd, pc], { c: "gold", hidden: true }); L.poly("t3", [pa, pb, pc], { c: "blue", hidden: true });
  L.seg("AB", pa, pb, { c: "blue" }); L.seg("BC", pb, pc, { c: "blue" }); L.seg("AC", pa, pc, { c: "blue" });
  L.seg("BD", pb, pd, { c: "mint", hidden: true });
  L.right("rB", pb, pa, pc); L.right("rD", pd, pb, pc, { hidden: true });
  L.ang("angA", pa, pc, pb, "", { c: "gold", hidden: true }); L.ang("angC", pc, pb, pa, "", { c: "coral", hidden: true });
  L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(D, pd, { hidden: true });
  return { pa, pb, pc, pd };
}

/* ---------- similarity of the two smaller triangles ---------- */
def({
  id: "thm-similar", chapter, name: T`Theorem: altitude on the hypotenuse gives similar triangles (proof)`,
  fields: RIGHT(),
  build(L, v) {
    const { a: A, b: B, c: C, d: D } = v, whole = A + B + C, one = A + D + B, two = B + D + C;
    const { pa, pb, pc, pd } = onHypotenuse(L, v);
    const result = [`Δ${one} ~ Δ${whole}`, `Δ${two} ~ Δ${whole}`, `Δ${one} ~ Δ${two}`];
    open(L, {
      statement: T`In Δ${whole}, ∠${whole} = 90° and seg ${B + D} is the altitude on the hypotenuse ${A + C}. Prove that the two triangles formed are similar to Δ${whole} and to each other.`,
      chips: [T`AA test of similarity`],
      given: [`∠${whole} = 90°`, `seg ${B + D} ⊥ seg ${A + C}`, `${A}-${D}-${C}`], why: T`${B + D} is drawn from the right angle to the hypotenuse.`,
      claim: result, hot: ["rB"]
    });
    L.beat({ head: T`Proof`, title: T`The altitude`, m: `∠${A + D + B} = ∠${B + D + C} = 90°`, w: T`${B + D} is perpendicular to ${A + C}.`, on: ["BD", "rD", "p" + D], hot: ["BD", "rD"] });
    L.beat({ title: T`Compare Δ${one} and Δ${whole}`, m: [`∠${D + A + B} ≅ ∠${B + A + C}`, `∠${A + D + B} ≅ ∠${A + B + C}`, `∴ Δ${one} ~ Δ${whole} … (1)`], r: T`AA test of similarity`, w: T`The angle at ${A} is common, and both have a right angle.`, on: ["t1", "angA"], hot: ["angA", "rD", "rB"] });
    L.beat({ title: T`Compare Δ${two} and Δ${whole}`, m: [`∠${D + C + B} ≅ ∠${A + C + B}`, `∠${B + D + C} ≅ ∠${A + B + C}`, `∴ Δ${two} ~ Δ${whole} … (2)`], r: T`AA test of similarity`, w: T`The angle at ${C} is common, and both have a right angle.`, off: ["t1", "angA"], on: ["t2", "angC"], hot: ["angC", "rD", "rB"] });
    L.beat({ title: T`Compare the two small triangles`, key: true, m: [T`From (1) and (2):`, result[2]], w: T`Two triangles similar to the same triangle are similar to each other.`, off: ["angC"], on: ["t1"], hot: ["t1", "t2"] });
    close(L, result, ["t1", "t2"]);
    for (const [x, y, z, p, q, r] of [[pa, pd, pb, pa, pb, pc], [pb, pd, pc, pa, pb, pc], [pa, pd, pb, pb, pd, pc]]) {
      L.check("first angle", angleAt(x, y, z), angleAt(p, q, r)); L.check("second angle", angleAt(y, x, z), angleAt(q, p, r));
    }
  }
});

/* ---------- geometric mean ---------- */
def({
  id: "thm-geomean", chapter, name: T`Theorem of geometric mean (proof)`,
  fields: RIGHT(),
  build(L, v) {
    const { a: A, b: B, c: C, d: D } = v, whole = A + B + C, one = A + D + B, two = B + D + C, BD = B + D, AD = A + D, DC = D + C;
    const { pa, pb, pc, pd } = onHypotenuse(L, v);
    const result = [`${BD}² = ${AD} × ${DC}`];
    open(L, {
      statement: T`Prove the theorem of geometric mean: in a right angled triangle, the perpendicular to the hypotenuse from the opposite vertex is the geometric mean of the two segments of the hypotenuse.`,
      chips: [T`Similar triangles`],
      given: [`∠${whole} = 90°`, `seg ${BD} ⊥ seg ${A + C}`, `${A}-${D}-${C}`], why: T`${BD} is drawn from the right angle to the hypotenuse.`,
      claim: result, hot: ["rB"]
    });
    L.beat({ head: T`Proof`, title: T`The altitude`, m: `∠${A + D + B} = ∠${B + D + C} = 90° … (1)`, w: T`${BD} is perpendicular to ${A + C}.`, on: ["BD", "rD", "p" + D], hot: ["BD", "rD"] });
    L.beat({ title: T`Find an equal pair of angles`, m: [`∠${A + B + D} = 90° − ∠${A}`, `∠${B + C + D} = 90° − ∠${A}`, `∴ ∠${A + B + D} ≅ ∠${B + C + D} … (2)`], r: T`Sum of the angles of a triangle is 180°`, w: T`Use the angle sum in Δ${one} and in Δ${whole}.`, on: ["angC"], hot: ["angC"] });
    L.beat({ title: T`The two small triangles`, m: `Δ${one} ~ Δ${two}`, r: T`AA test of similarity, from (1) and (2)`, w: T`Two angles of one triangle are equal to two angles of the other.`, off: ["angC"], on: ["t1", "t2"], hot: ["t1", "t2"] });
    L.beat({ title: T`Corresponding sides are in proportion`, m: `${AD}/${BD} = ${B + D}/${DC}`, r: T`c.s.s.t.`, w: T`Corresponding sides of similar triangles are in the same ratio.`, hot: ["BD", "AC"] });
    L.beat({ title: T`Cross multiply`, key: true, m: [result[0], T`∴ ${BD} is the geometric mean of ${AD} and ${DC}`], w: T`The altitude multiplied by itself equals the product of the two parts.`, off: ["t1", "t2"], hot: ["BD"] });
    close(L, result, ["BD"]);
    L.check("geometric mean", d2(pb, pd), dist(pa, pd) * dist(pd, pc));
    L.check("equal angles", angleAt(pb, pa, pd), angleAt(pc, pb, pd));
  }
});

/* ---------- Pythagoras theorem ---------- */
def({
  id: "thm-pythagoras", chapter, name: T`Theorem of Pythagoras (proof)`,
  fields: RIGHT(),
  build(L, v) {
    const { a: A, b: B, c: C, d: D } = v, whole = A + B + C, one = A + D + B, two = B + D + C;
    const AB = A + B, BC = B + C, AC = A + C, AD = A + D, DC = D + C, BD = B + D;
    const { pa, pb, pc, pd } = onHypotenuse(L, v);
    const result = [`${AC}² = ${AB}² + ${BC}²`];
    open(L, {
      statement: T`Prove the theorem of Pythagoras: in a right angled triangle, the square of the hypotenuse is equal to the sum of the squares of the other two sides.`,
      chips: [T`Similar triangles`],
      given: [`∠${whole} = 90°`], why: T`${AC} is the hypotenuse of Δ${whole}.`,
      claim: result, hot: ["rB", "AB", "BC", "AC"]
    });
    L.beat({ head: T`Construction`, kind: "helper", title: T`Draw the altitude`, m: `seg ${BD} ⊥ seg ${AC}, ${A}-${D}-${C}`, w: T`Draw a perpendicular from the right angle to the hypotenuse.`, on: ["BD", "rD", "p" + D], hot: ["BD", "rD"] });
    L.beat({ head: T`Proof`, title: T`First pair of similar triangles`, m: `Δ${whole} ~ Δ${one}`, r: T`Theorem of similarity of right angled triangles`, w: T`The altitude on the hypotenuse gives a triangle similar to the whole triangle.`, on: ["t1"], hot: ["t1"] });
    L.beat({ title: T`Corresponding sides`, m: [`${AB}/${AD} = ${AC}/${AB}`, `∴ ${AB}² = ${AD} × ${AC} … (1)`], r: T`c.s.s.t.`, w: T`Cross multiply the two equal ratios.`, hot: ["AB", "AC"] });
    L.beat({ title: T`Second pair of similar triangles`, m: [`Δ${whole} ~ Δ${two}`, `${BC}/${DC} = ${AC}/${BC}`, `∴ ${BC}² = ${DC} × ${AC} … (2)`], r: T`Theorem of similarity of right angled triangles`, w: T`Do the same for the other small triangle.`, off: ["t1"], on: ["t2"], hot: ["BC", "AC"] });
    L.beat({ title: T`Add (1) and (2)`, m: [`${AB}² + ${BC}² = ${AD} × ${AC} + ${DC} × ${AC}`, `= ${AC} (${AD} + ${DC})`], w: T`${AC} is common to both terms.`, off: ["t2"], hot: ["AB", "BC"] });
    L.beat({ title: T`The two parts make the hypotenuse`, key: true, m: [`= ${AC} × ${AC}   (∵ ${A}-${D}-${C})`, `= ${AC}²`], w: T`${AD} and ${DC} together are ${AC}.`, hot: ["AC"] });
    /* the question may write the same result another way round (it was checked to mean the same) */
    const written = v.as && v.as.length ? v.as : result, tight = list => list.join(";").replace(/[\s×]/g, "");
    if (tight(written) !== tight(result)) {
      L.question = [T`In Δ${whole}, ∠${whole} = 90°. Prove that ${written.join(T` and `)}.`];
      L.beat({ title: T`As the question writes it`, m: [result[0], `∴ ${written[0]}`], w: T`This is the same statement, written the way the question writes it.`, hot: ["AB", "BC", "AC"] });
    }
    close(L, written, ["AB", "BC", "AC"]);
    L.check("Pythagoras", d2(pa, pc), d2(pa, pb) + d2(pb, pc));
    L.check("first", d2(pa, pb), dist(pa, pd) * dist(pa, pc));
    L.check("second", d2(pb, pc), dist(pd, pc) * dist(pa, pc));
  }
});

/* ---------- converse of Pythagoras theorem ---------- */
def({
  id: "thm-converse", chapter, name: T`Converse of Pythagoras theorem (proof)`,
  fields: [...corners(["a", T`First corner`, "A"], ["b", T`Corner with the right angle`, "B"], ["c", T`Third corner`, "C"], ["p", T`First corner of the helper triangle`, "P"], ["q", T`Right angle of the helper triangle`, "Q"], ["r", T`Third corner of the helper triangle`, "R"]),
    K.S("ask", T`Question`, "prove", [["prove", T`Prove the theorem`], ["name", T`Name the type of triangle`]])],
  build(L, v) {
    const { a: A, b: B, c: C, p: P, q: Q, r: R } = v, one = A + B + C, two = P + Q + R, named = v.ask === "name";
    const AB = A + B, BC = B + C, AC = A + C, PQ = P + Q, QR = Q + R, PR = P + R;
    const pb = [0, 0], pa = [0, 3], pc = [4, 0], shift = 6, pq = [shift, 0], pp = [shift, 3], pr = [shift + 4, 0];
    L.poly("t1", [pa, pb, pc], { c: "blue" }); L.poly("t2", [pp, pq, pr], { c: "mint", hidden: true });
    L.seg("AB", pa, pb); L.seg("BC", pb, pc); L.seg("AC", pa, pc);
    L.seg("PQ", pp, pq, { c: "mint", hidden: true }); L.seg("QR", pq, pr, { c: "mint", hidden: true }); L.seg("PR", pp, pr, { c: "mint", hidden: true });
    L.right("rQ", pq, pp, pr, { hidden: true }); L.right("rB", pb, pa, pc, { hidden: true });
    L.tick("k1", pa, pb, 1, { hidden: true }); L.tick("k2", pp, pq, 1, { hidden: true }); L.tick("k3", pb, pc, 2, { hidden: true }); L.tick("k4", pq, pr, 2, { hidden: true }); L.tick("k5", pa, pc, 3, { hidden: true }); L.tick("k6", pp, pr, 3, { hidden: true });
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(P, pp, { hidden: true }); L.pt(Q, pq, { hidden: true }); L.pt(R, pr, { hidden: true });
    const result = [`∠${one} = 90°`];
    open(L, {
      statement: named ? T`In Δ${one}, the square of one side is equal to the sum of the squares of the other two sides: ${AC}² = ${AB}² + ${BC}². Name the type of the triangle.`
        : T`Prove the converse of Pythagoras theorem: if the square of one side of a triangle is equal to the sum of the squares of the other two sides, then the triangle is a right angled triangle.`,
      chips: [T`SSS test of congruence`],
      given: [`${AC}² = ${AB}² + ${BC}²`], why: T`${AC} is the longest side.`,
      claim: result, hot: ["AB", "BC", "AC"]
    });
    L.beat({ head: T`Construction`, kind: "helper", title: T`Draw a right angled triangle`, m: [`${PQ} = ${AB}, ${QR} = ${BC}`, `∠${two} = 90°`], w: T`We draw a second triangle with the same two sides and a right angle between them.`, on: ["t2", "PQ", "QR", "PR", "rQ", "p" + P, "p" + Q, "p" + R, "k1", "k2", "k3", "k4"], hot: ["rQ", "PQ", "QR"] });
    L.beat({ head: T`Proof`, title: T`Pythagoras theorem in Δ${two}`, m: [`${PR}² = ${PQ}² + ${QR}²`, `= ${AB}² + ${BC}²`, `= ${AC}²`, `∴ ${PR} = ${AC}`], r: T`Pythagoras theorem and the given`, w: T`So the third sides are also equal.`, on: ["k5", "k6"], hot: ["PR", "AC"] });
    L.beat({ title: T`The two triangles are congruent`, m: [`${AB} ≅ ${PQ}`, `${BC} ≅ ${QR}`, `${AC} ≅ ${PR}`, `∴ Δ${one} ≅ Δ${two}`], r: T`SSS test`, w: T`All three sides match.`, hot: ["k1", "k2", "k3", "k4", "k5", "k6"] });
    L.beat({ title: T`Corresponding angles`, key: true, m: [`∠${one} = ∠${two}`, `∴ ∠${one} = 90°`], r: T`Corresponding angles of congruent triangles`, w: T`The angle at ${B} equals the right angle at ${Q}.`, on: ["rB"], hot: ["rB", "rQ"] });
    if (named) {
      L.answers.push(T`It is a right angled triangle, with ∠${one} = 90°.`);
      L.beat({ kind: "answer", head: T`Answer`, title: T`Answers`, m: [...L.answers], key: true, w: T`These are the final answers.`, hot: ["rB"] });
    } else close(L, result, ["rB"]);
    L.check("given", d2(pa, pc), d2(pa, pb) + d2(pb, pc)); L.check("third side", dist(pp, pr), dist(pa, pc)); L.check("right angle", angleAt(pb, pa, pc), 90);
  }
});

/* ---------- Apollonius theorem ---------- */
def({
  id: "thm-apollonius", chapter, name: T`Apollonius theorem (proof)`,
  fields: corners(["a", T`Top corner`, "A"], ["b", T`Second corner`, "B"], ["c", T`Third corner`, "C"], ["m", T`Midpoint of the base`, "M"], ["d", T`Foot of the perpendicular`, "D"]),
  build(L, v) {
    const { a: A, b: B, c: C, m: M, d: D } = v, tri = A + B + C;
    const AB = A + B, AC = A + C, AM = A + M, BM = B + M, MC = M + C, AD = A + D, BD = B + D, DC = D + C, MD = M + D;
    const pb = [0, 0], pc = [6, 0], pm = [3, 0], pa = [4.1, 3.4], pd = [4.1, 0];
    L.poly("t1", [pa, pb, pd], { c: "mint", hidden: true }); L.poly("t2", [pa, pd, pc], { c: "gold", hidden: true });
    L.seg("AB", pa, pb, { c: "blue" }); L.seg("AC", pa, pc, { c: "blue" }); L.seg("BC", pb, pc, { c: "blue" });
    L.seg("AM", pa, pm, { c: "mint" }); L.seg("AD", pa, pd, { c: "mint", hidden: true });
    L.right("rD", pd, pa, pc, { hidden: true });
    L.tick("k1", pb, pm, 1); L.tick("k2", pm, pc, 1);
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(M, pm); L.pt(D, pd, { hidden: true });
    const result = [`${AB}² + ${AC}² = 2${AM}² + 2${BM}²`];
    open(L, {
      statement: T`Prove Apollonius theorem: in Δ${tri}, if ${M} is the midpoint of side ${B + C}, then ${result[0]}.`,
      chips: [T`Pythagoras theorem`],
      given: [`${BM} = ${MC}`], why: T`${AM} is a median of Δ${tri}.`,
      claim: result, hot: ["AM", "k1", "k2"], asked: ["AB", "AC", "AM"]
    });
    L.beat({ head: T`Construction`, kind: "helper", title: T`Draw a perpendicular`, m: `seg ${AD} ⊥ seg ${B + C}`, w: T`Draw the figure with ∠${A + M + B} obtuse, so ${D} falls between ${M} and ${C}.`, on: ["AD", "rD", "p" + D], hot: ["AD", "rD"] });
    L.beat({ head: T`Proof`, title: T`Right angled triangle ${A + D + B}`, m: [`${AB}² = ${AD}² + ${BD}²`, `= ${AD}² + (${BM} + ${MD})²`, `= ${AD}² + ${MD}² + ${BM}² + 2 × ${BM} × ${MD}`, `= ${AM}² + ${BM}² + 2 × ${BM} × ${MD} … (1)`], r: T`Pythagoras theorem`, w: T`Because ${AD}² + ${MD}² = ${AM}².`, on: ["t1"], hot: ["AB"] });
    L.beat({ title: T`Right angled triangle ${A + D + C}`, m: [`${AC}² = ${AD}² + ${DC}²`, `= ${AD}² + (${MC} − ${MD})²`, `= ${AD}² + ${MD}² + ${MC}² − 2 × ${MC} × ${MD}`, `= ${AM}² + ${BM}² − 2 × ${BM} × ${MD} … (2)`], r: T`Pythagoras theorem`, w: T`${MC} is equal to ${BM}.`, off: ["t1"], on: ["t2"], hot: ["AC"] });
    L.beat({ title: T`Add (1) and (2)`, key: true, m: [result[0]], w: T`The two terms with ${MD} cancel. If ${AM} is itself perpendicular to ${B + C}, then ${D} is ${M} and the result is the same.`, off: ["t2"], hot: ["AB", "AC", "AM"] });
    close(L, result, ["AB", "AC", "AM"]);
    L.check("Apollonius", d2(pa, pb) + d2(pa, pc), 2 * d2(pa, pm) + 2 * d2(pb, pm));
    L.check("first", d2(pa, pb), d2(pa, pm) + d2(pb, pm) + 2 * dist(pb, pm) * dist(pm, pd));
    L.check("second", d2(pa, pc), d2(pa, pm) + d2(pb, pm) - 2 * dist(pb, pm) * dist(pm, pd));
  }
});

/* ---------- 30°-60°-90° theorem ---------- */
def({
  id: "thm-30", chapter, name: T`30°-60°-90° triangle theorem (proof)`,
  fields: corners(["a", T`Corner of 60°`, "A"], ["b", T`Corner with the right angle`, "B"], ["c", T`Corner of 30°`, "C"], ["d", T`Point on the line produced`, "D"]),
  build(L, v) {
    const { a: A, b: B, c: C, d: D } = v, one = A + B + C, two = D + B + C, big = A + D + C;
    const AB = A + B, BC = B + C, AC = A + C, BD = B + D, DC = D + C, AD = A + D, h = 2.6;
    const pb = [0, 0], pa = [0, h], pc = [h * Math.sqrt(3), 0], pd = [0, -h];
    L.poly("t1", [pa, pb, pc], { c: "blue" }); L.poly("t2", [pd, pb, pc], { c: "mint", hidden: true }); L.poly("t3", [pa, pd, pc], { c: "gold", hidden: true });
    L.seg("AB", pa, pb); L.seg("BC", pb, pc); L.seg("AC", pa, pc);
    L.seg("BD", pb, pd, { c: "mint", hidden: true }); L.seg("DC", pd, pc, { c: "mint", hidden: true });
    L.right("rB", pb, pa, pc);
    L.tick("k1", pa, pb, 1, { hidden: true }); L.tick("k2", pb, pd, 1, { hidden: true });
    L.ang("angA", pa, pb, pc, "60°", { c: "gold" }); L.ang("angC", pc, pb, pa, "30°", { c: "coral" });
    L.ang("angD", pd, pb, pc, "60°", { c: "gold", hidden: true }); L.ang("angC2", pc, pd, pb, "30°", { c: "coral", hidden: true });
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(D, pd, { hidden: true });
    const result = [`${AB} = ½ ${AC}`, `${BC} = (√3/2) ${AC}`];
    open(L, {
      statement: T`Prove the 30°-60°-90° triangle theorem: in Δ${one}, ∠${B} = 90°, ∠${C} = 30° and ∠${A} = 60°. The side opposite 30° is half the hypotenuse, and the side opposite 60° is √3/2 times the hypotenuse.`,
      chips: [T`SAS test of congruence`, T`Pythagoras theorem`],
      given: [`∠${one} = 90°`, `∠${B + A + C} = 60°, ∠${B + C + A} = 30°`], why: T`${AC} is the hypotenuse.`,
      claim: result, hot: ["angA", "angC", "rB"], asked: ["AB", "BC", "AC"]
    });
    L.beat({ head: T`Construction`, kind: "helper", title: T`Double the short side`, m: [`${A}-${B}-${D}, ${BD} = ${AB}`, T`join ${DC}`], w: T`Extend ${AB} beyond ${B} by the same length.`, on: ["BD", "DC", "p" + D, "k1", "k2"], hot: ["BD", "DC"] });
    L.beat({ head: T`Proof`, title: T`Two congruent triangles`, m: [`${AB} = ${D + B}, ∠${one} = ∠${two} = 90°`, `${BC} = ${BC}`, `∴ Δ${one} ≅ Δ${two}`], r: T`SAS test`, w: T`${BC} is common to both.`, on: ["t2"], hot: ["k1", "k2", "BC"] });
    L.beat({ title: T`Matching parts`, m: [`${DC} = ${AC}`, `∠${D} = 60°, ∠${B + C + D} = 30°`, `∴ ∠${A + C + D} = 60°`], r: T`Corresponding parts of congruent triangles`, w: T`Δ${big} has two angles of 60°, so its third angle is also 60°.`, on: ["angD", "angC2"], hot: ["DC", "angD", "angC2"] });
    L.beat({ title: T`An equilateral triangle`, m: [T`Δ${big} is equilateral`, `∴ ${AD} = ${AC}`], w: T`All three angles of Δ${big} are 60°.`, off: ["t2"], on: ["t3"], hot: ["t3"] });
    L.beat({ title: T`The side opposite 30°`, key: true, m: [`${AB} = ½ ${AD}`, `∴ ${AB} = ½ ${AC} … (1)`], w: T`${B} is the midpoint of ${AD}.`, off: ["t3"], hot: ["AB", "AC"] });
    L.beat({ title: T`Pythagoras theorem in Δ${one}`, m: [`${BC}² = ${AC}² − ${AB}²`, `= ${AC}² − ${AC}²/4`, `= 3${AC}²/4`], r: T`Pythagoras theorem, and (1)`, w: T`Put half of ${AC} for ${AB}.`, hot: ["BC"] });
    L.beat({ title: T`The side opposite 60°`, key: true, m: [result[1]], w: T`Take the square root of both sides.`, hot: ["BC", "AC"] });
    close(L, result, ["AB", "BC", "AC"]);
    L.check("short side", dist(pa, pb), dist(pa, pc) / 2); L.check("long side", dist(pb, pc), Math.sqrt(3) / 2 * dist(pa, pc));
    L.check("angle", angleAt(pc, pb, pa), 30); L.check("equilateral", dist(pa, pd), dist(pd, pc));
  }
});

/* ---------- 45°-45°-90° theorem ---------- */
def({
  id: "thm-45", chapter, name: T`45°-45°-90° triangle theorem (proof)`,
  fields: corners(["a", T`First corner of 45°`, "A"], ["b", T`Corner with the right angle`, "B"], ["c", T`Second corner of 45°`, "C"]),
  build(L, v) {
    const { a: A, b: B, c: C } = v, tri = A + B + C, AB = A + B, BC = B + C, AC = A + C, s = 4;
    const pb = [0, 0], pa = [0, s], pc = [s, 0];
    L.poly("t1", [pa, pb, pc], { c: "blue" });
    L.seg("AB", pa, pb); L.seg("BC", pb, pc); L.seg("AC", pa, pc);
    L.right("rB", pb, pa, pc);
    L.tick("k1", pa, pb, 1, { hidden: true }); L.tick("k2", pb, pc, 1, { hidden: true });
    L.ang("angA", pa, pb, pc, "45°", { c: "gold" }); L.ang("angC", pc, pb, pa, "45°", { c: "gold" });
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc);
    const result = [`${AB} = ${BC} = (1/√2) ${AC}`];
    open(L, {
      statement: T`Prove the 45°-45°-90° triangle theorem: in Δ${tri}, ∠${B} = 90° and ∠${A} = ∠${C} = 45°. Each of the perpendicular sides is 1/√2 times the hypotenuse.`,
      chips: [T`Pythagoras theorem`],
      given: [`∠${tri} = 90°`, `∠${B + A + C} = ∠${B + C + A} = 45°`], why: T`${AC} is the hypotenuse.`,
      claim: result, hot: ["angA", "angC", "rB"], asked: ["AB", "BC", "AC"]
    });
    L.beat({ head: T`Proof`, title: T`Equal angles, equal sides`, m: [`∠${A} = ∠${C}`, `∴ ${AB} = ${BC} … (1)`], r: T`Converse of the isosceles triangle theorem`, w: T`Sides facing equal angles are equal.`, on: ["k1", "k2"], hot: ["AB", "BC"] });
    L.beat({ title: T`Pythagoras theorem`, m: [`${AC}² = ${AB}² + ${BC}²`, `= 2 ${AB}²`], r: T`Pythagoras theorem, and (1)`, w: T`${BC} is the same length as ${AB}.`, hot: ["AC"] });
    L.beat({ title: T`Find the side`, key: true, m: [`${AB}² = ${AC}²/2`, `∴ ${AB} = (1/√2) ${AC}`, result[0]], w: T`Take the square root. The other side is the same.`, hot: ["AB", "BC"] });
    close(L, result, ["AB", "BC", "AC"]);
    L.check("side", dist(pa, pb), dist(pa, pc) / Math.SQRT2); L.check("isosceles", dist(pa, pb), dist(pb, pc));
  }
});

/* ---------- three times the square of the side = four times the square of the altitude ---------- */
def({
  id: "thm-equilateral", chapter, name: T`Proof: in an equilateral triangle 3 × side² = 4 × altitude²`,
  fields: corners(["a", T`Top corner`, "A"], ["b", T`Second corner`, "B"], ["c", T`Third corner`, "C"], ["d", T`Foot of the altitude`, "D"]),
  build(L, v) {
    const { a: A, b: B, c: C, d: D } = v, tri = A + B + C, one = A + D + B, two = A + D + C;
    const AB = A + B, AC = A + C, BC = B + C, AD = A + D, BD = B + D, DC = D + C, s = 5;
    const pb = [0, 0], pc = [s, 0], pa = [s / 2, s * Math.sqrt(3) / 2], pd = mid(pb, pc);
    L.poly("t1", [pa, pb, pd], { c: "mint", hidden: true }); L.poly("t2", [pa, pd, pc], { c: "gold", hidden: true });
    L.seg("AB", pa, pb, { c: "blue" }); L.seg("BC", pb, pc, { c: "blue" }); L.seg("AC", pa, pc, { c: "blue" });
    L.seg("AD", pa, pd, { c: "mint" });
    L.right("rD", pd, pa, pc);
    L.tick("k1", pb, pd, 1, { hidden: true }); L.tick("k2", pd, pc, 1, { hidden: true });
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(D, pd);
    const result = [`3${AB}² = 4${AD}²`];
    open(L, {
      statement: T`Δ${tri} is equilateral and seg ${AD} is its altitude. Prove that three times the square of a side is equal to four times the square of the altitude.`,
      chips: [T`Pythagoras theorem`],
      given: [`${AB} = ${BC} = ${AC}`, `seg ${AD} ⊥ seg ${BC}`], why: T`All sides of an equilateral triangle are equal.`,
      claim: result, hot: ["AD", "rD"], asked: ["AB", "AD"]
    });
    L.beat({ head: T`Proof`, title: T`Two congruent triangles`, m: [`${AB} = ${AC}, ${AD} = ${AD}`, `∠${A + D + B} = ∠${A + D + C} = 90°`, `∴ Δ${one} ≅ Δ${two}`], r: T`Hypotenuse-side test`, w: T`${AD} is common to both.`, on: ["t1", "t2"], hot: ["AB", "AC", "AD"] });
    L.beat({ title: T`The base is halved`, m: [`${BD} = ${DC}`, `∴ ${BD} = ½ ${BC} = ½ ${AB} … (1)`], r: T`Corresponding sides of congruent triangles`, w: T`The altitude meets the base at its midpoint.`, off: ["t2"], on: ["k1", "k2"], hot: ["k1", "k2"] });
    L.beat({ title: T`Pythagoras theorem in Δ${one}`, m: [`${AB}² = ${AD}² + ${BD}²`, `= ${AD}² + ${AB}²/4`], r: T`Pythagoras theorem, and (1)`, w: T`Put half of the side for ${BD}.`, hot: ["AB", "AD"] });
    L.beat({ title: T`Bring the sides together`, key: true, m: [`${AB}² − ${AB}²/4 = ${AD}²`, `3${AB}²/4 = ${AD}²`, `∴ ${result[0]}`], w: T`Multiply both sides by 4.`, off: ["t1"], hot: ["AB", "AD"] });
    close(L, result, ["AB", "AD"], T`Hence the statement is proved.`);
    L.check("relation", 3 * d2(pa, pb), 4 * d2(pa, pd)); L.check("half", dist(pb, pd), s / 2);
  }
});
})(this);
