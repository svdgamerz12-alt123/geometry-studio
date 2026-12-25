/* Proof questions of the textbook: what is given, what is to be proved, then each statement with its
   reason. Every statement is also measured on the drawn figure (L.check) before it is shown. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const K = node ? require("./core.js") : g.Solve, T = (node ? require("../i18n.js") : g.I18N).T;
const { def, F, S, Nm } = K;
const { dist, mid } = K.v;
const chapter = "pythagoras";
const PY = () => T`Pythagoras theorem`;
const APO = () => T`Apollonius theorem`;

const d2 = (p, q) => dist(p, q) ** 2;
/* "2AB²", but "AB²" for one */
const c = (n, text) => (n === 1 ? "" : n) + text;
const tight = list => list.join(";").replace(/[\s×]/g, "");

/* the question, "Given" and "To prove"; returns the statements as the question writes them */
function open(L, v, o) {
  const say = v.as && v.as.length ? v.as : o.claim;
  L.question = [...o.question.map(x => x + "."), T`Prove that ${say.join(T` and `)}.`];
  L.chips = o.chips;
  L.answerHead = T`Proved`;
  L.beat({ kind: "given", title: T`Read the question`, m: o.given, w: o.why, hot: o.hot });
  L.beat({ kind: "given", head: T`To prove`, title: T`To prove`, m: say, w: T`This is what we have to show.`, hot: o.asked });
  return say;
}
/* the last lines. "say" may be written another way than the result (it was checked to mean the same) */
function close(L, say, result, hot, why) {
  if (tight(say) !== tight(result)) L.beat({ title: T`As the question writes it`, m: say.map(x => `∴ ${x}`), r: why, w: T`This is the same statement, written the way the question writes it.`, hot });
  L.answers.push(...say);
  L.beat({ kind: "answer", tag: T`Proved`, head: T`Hence proved`, title: T`Hence proved`, m: [...say], key: true, w: T`Hence the statement is proved.`, hot });
}

/* ---------- PM = PN = √3 a, on the line M-Q-S-R-N with the equilateral ΔPQR ---------- */
def({
  id: "proof-apex", chapter, name: T`Proof: PM = PN = √3 a (two equal slant lines)`,
  fields: [Nm("p", T`Top point`, "P"), Nm("m", T`Left end of the line`, "M"), Nm("q", T`Next point`, "Q"), Nm("s", T`Foot of the perpendicular`, "S"), Nm("r", T`Next point`, "R"), Nm("n", T`Right end of the line`, "N")],
  build(L, v) {
    const { p: P, m: M, q: Q, s: Sn, r: R, n: N } = v, a = 2.2;
    const PM = P + M, PN = P + N, PQ = P + Q, PR = P + R, MQ = M + Q, QR = Q + R, RN = R + N, PS = P + Sn;
    const pm = [0, 0], pq = [a, 0], ps = [1.5 * a, 0], pr = [2 * a, 0], pn = [3 * a, 0], pp = [1.5 * a, Math.sqrt(3) / 2 * a];
    L.poly("t1", [pp, pm, pr], { c: "mint", hidden: true }); L.poly("t2", [pp, pq, pn], { c: "mint", hidden: true });
    L.seg("MN", pm, pn, { c: "blue" }); L.seg("PQ", pp, pq, { c: "blue" }); L.seg("PR", pp, pr, { c: "blue" }); L.seg("PS", pp, ps, { c: "blue" });
    L.seg("PM", pp, pm, { c: "mint" }); L.seg("PN", pp, pn, { c: "mint" });
    L.right("rt", ps, pp, pr);
    L.len("a1", pm, pq, "a", { c: "gold", away: pp }); L.len("a2", pq, pr, "a", { c: "gold", away: pp }); L.len("a3", pr, pn, "a", { c: "gold", away: pp });
    L.len("a4", pp, pq, "a", { c: "gold", away: ps }); L.len("a5", pp, pr, "a", { c: "gold", away: ps });
    L.len("f1", pp, pm, "√3 a", { c: "mint", away: pq, hidden: true }); L.len("f2", pp, pn, "√3 a", { c: "mint", away: pr, hidden: true });
    L.pt(M, pm); L.pt(Q, pq); L.pt(Sn, ps); L.pt(R, pr); L.pt(N, pn); L.pt(P, pp);
    const result = [`${PM} = ${PN} = √3 a`];
    const say = open(L, v, {
      question: [T`In the figure, ${M}-${Q}-${Sn}-${R}-${N}, ${PQ} = ${PR} = ${QR} = a, ${MQ} = ${RN} = a and seg ${PS} ⊥ seg ${QR}`],
      claim: result, chips: [APO()],
      given: [`${PQ} = ${PR} = ${QR} = a`, `${MQ} = ${RN} = a`], why: T`${P + Q + R} is an equilateral triangle of side a, and the line goes on by a on each side.`,
      hot: ["a1", "a2", "a3", "a4", "a5"], asked: ["PM", "PN"]
    });
    L.beat({ head: T`Proof`, title: T`${Q} is a midpoint`, m: [`${MQ} = ${QR} = a`, T`∴ ${Q} is the midpoint of seg ${M + R}`], w: T`${Q} cuts ${M + R} into two equal parts, so ${PQ} is a median of triangle ${P + M + R}.`, on: ["t1"], hot: ["a1", "a2", "PQ"] });
    L.beat({ title: T`Apollonius theorem in Δ${P + M + R}`, m: `${PM}² + ${PR}² = 2${PQ}² + 2${MQ}²`, r: APO(), w: T`The squares of the two sides equal twice the square of the median plus twice the square of half the third side.`, hot: ["PM", "PR", "PQ"] });
    L.beat({ title: T`Find ${PM}`, key: true, m: [`${PM}² + a² = 2a² + 2a²`, `${PM}² = 4a² − a² = 3a²`, `∴ ${PM} = √3 a … (1)`], w: T`Put a for each known side and take the square root.`, on: ["f1"], hot: ["PM", "f1"] });
    L.beat({ title: T`Now triangle ${P + Q + N}`, m: [`${QR} = ${RN} = a`, T`∴ ${R} is the midpoint of seg ${Q + N}`, `${PN}² + ${PQ}² = 2${PR}² + 2${RN}²`], r: APO(), w: T`In the same way ${PR} is a median of triangle ${P + Q + N}.`, off: ["t1"], on: ["t2"], hot: ["PN", "PQ", "PR"] });
    L.beat({ title: T`Find ${PN}`, key: true, m: [`${PN}² + a² = 2a² + 2a²`, `${PN}² = 3a²`, `∴ ${PN} = √3 a … (2)`], w: T`The same numbers give the same length.`, on: ["f2"], hot: ["PN", "f2"] });
    L.beat({ title: T`Put (1) and (2) together`, m: [T`From (1) and (2):`, result[0]], w: T`Both lengths are √3 times a.`, off: ["t2"], hot: ["PM", "PN"] });
    close(L, say, result, ["PM", "PN"]);
    L.check("PM", dist(pp, pm), Math.sqrt(3) * a); L.check("PN", dist(pp, pn), Math.sqrt(3) * a);
    L.check("Apollonius", d2(pp, pm) + d2(pp, pr), 2 * d2(pp, pq) + 2 * d2(pq, pm));
    for (const [x, y] of [[pm, pq], [pq, pr], [pr, pn], [pp, pq], [pp, pr]]) L.check("a", dist(x, y), a);
  }
});

/* ---------- diagonals and sides of a parallelogram or a rhombus ---------- */
def({
  id: "proof-parallelogram", chapter, name: T`Proof: squares of the diagonals and of the sides of a parallelogram`,
  fields: [S("shape", T`Shape`, "parallelogram", [["parallelogram", T`Parallelogram`], ["rhombus", T`Rhombus`]]), Nm("a", T`First corner`, "A"), Nm("b", T`Second corner`, "B"), Nm("c", T`Third corner`, "C"), Nm("d", T`Fourth corner`, "D"), Nm("o", T`Where the diagonals meet`, "O")],
  build(L, v) {
    const { a: A, b: B, c: C, d: D, o: O } = v, rhombus = v.shape === "rhombus";
    const AB = A + B, BC = B + C, CD = C + D, AD = A + D, AC = A + C, BD = B + D, AO = A + O, OC = O + C, BO = B + O, OD = O + D, DO = D + O, name = A + B + C + D;
    const pb = [0, 0], pc = rhombus ? [4.6, 0] : [5.4, 0], pa = rhombus ? [4.6 * Math.cos(66 * Math.PI / 180), 4.6 * Math.sin(66 * Math.PI / 180)] : [1.5, 3.4], pd = [pa[0] + pc[0], pa[1]], po = mid(pa, pc);
    L.poly("t1", [pa, pb, pc], { c: "mint", hidden: true }); L.poly("t2", [pa, pd, pc], { c: "mint", hidden: true });
    L.seg("AB", pa, pb, { c: "blue" }); L.seg("BC", pb, pc, { c: "blue" }); L.seg("CD", pc, pd, { c: "blue" }); L.seg("DA", pd, pa, { c: "blue" });
    L.seg("AC", pa, pc, { c: "mint" }); L.seg("BD", pb, pd, { c: "mint" });
    L.tick("k1", pa, po, 1, { hidden: true }); L.tick("k2", po, pc, 1, { hidden: true }); L.tick("k3", pb, po, 2, { hidden: true }); L.tick("k4", po, pd, 2, { hidden: true });
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(D, pd); L.pt(O, po, { hidden: true });
    const result = [`${AC}² + ${BD}² = ${AB}² + ${BC}² + ${CD}² + ${AD}²`];
    const say = open(L, v, {
      question: [rhombus ? T`□${name} is a rhombus` : T`□${name} is a parallelogram`],
      claim: result, chips: [APO()],
      given: [rhombus ? T`□${name} is a rhombus` : T`□${name} is a parallelogram`], why: rhombus ? T`A rhombus is also a parallelogram.` : T`${AC} and ${BD} are its diagonals.`,
      hot: ["AB", "BC", "CD", "DA"], asked: ["AC", "BD"]
    });
    L.beat({ head: T`Construction`, kind: "helper", title: T`Name the meeting point`, m: T`Let seg ${AC} and seg ${BD} meet at ${O}`, w: T`We give a name to the point where the two diagonals cross.`, on: ["p" + O], hot: ["p" + O] });
    L.beat({ head: T`Proof`, title: T`Diagonals bisect each other`, m: [`${AO} = ${OC} = ½ ${AC}`, `${BO} = ${OD} = ½ ${BD}`], r: rhombus ? T`Diagonals of a rhombus bisect each other` : T`Diagonals of a parallelogram bisect each other`, w: T`${O} is the midpoint of both diagonals.`, on: ["k1", "k2", "k3", "k4"], hot: ["k1", "k2", "k3", "k4"] });
    L.beat({ title: T`Apollonius theorem in Δ${A + B + C}`, m: `${AB}² + ${BC}² = 2${BO}² + 2${AO}² … (1)`, r: APO(), w: T`${BO} is a median of triangle ${A + B + C}.`, on: ["t1"], hot: ["AB", "BC"] });
    L.beat({ title: T`Apollonius theorem in Δ${A + D + C}`, m: `${AD}² + ${CD}² = 2${DO}² + 2${AO}² … (2)`, r: APO(), w: T`${DO} is a median of triangle ${A + D + C}.`, off: ["t1"], on: ["t2"], hot: ["DA", "CD"] });
    L.beat({ title: T`Add (1) and (2)`, m: [`${AB}² + ${BC}² + ${CD}² + ${AD}² = 2${BO}² + 2${DO}² + 4${AO}²`, `= 4${BO}² + 4${AO}²   (∵ ${DO} = ${BO})`], w: T`The two half diagonals from ${O} on ${BD} are equal.`, off: ["t2"], hot: ["AB", "BC", "CD", "DA"] });
    L.beat({ title: T`Make whole diagonals`, key: true, m: [`= (2${BO})² + (2${AO})²`, `= ${BD}² + ${AC}²`], w: T`Twice half a diagonal is the whole diagonal.`, hot: ["AC", "BD"] });
    const two = !say.join().includes(CD);
    close(L, say, result, ["AC", "BD"], two ? T`${CD} = ${AB} and ${AD} = ${BC}, opposite sides` : "");
    L.check("sum of squares", d2(pa, pc) + d2(pb, pd), d2(pa, pb) + d2(pb, pc) + d2(pc, pd) + d2(pa, pd));
    L.check("Apollonius 1", d2(pa, pb) + d2(pb, pc), 2 * d2(pb, po) + 2 * d2(pa, po));
    L.check("Apollonius 2", d2(pa, pd) + d2(pc, pd), 2 * d2(pd, po) + 2 * d2(pa, po));
    L.check("opposite sides", dist(pa, pb), dist(pc, pd));
    if (rhombus) L.check("rhombus", dist(pa, pb), dist(pb, pc));
  }
});

/* ---------- the two medians to the legs of a right angled triangle ---------- */
def({
  id: "proof-medians", chapter, name: T`Proof: 4(BL² + CM²) = 5 BC² for the medians of a right angled triangle`,
  fields: [Nm("a", T`Corner with the right angle`, "A"), Nm("b", T`Second corner`, "B"), Nm("c", T`Third corner`, "C"), Nm("l", T`Midpoint opposite the second corner`, "L"), Nm("m", T`Midpoint opposite the third corner`, "M")],
  build(L, v) {
    const { a: A, b: B, c: C, l: Ln, m: M } = v;
    const AB = A + B, AC = A + C, BC = B + C, BL = B + Ln, CM = C + M, AL = A + Ln, AM = A + M, tri = A + B + C;
    const pc = [0, 0], pa = [5.6, 0], pb = [5.6, 4.2], pl = mid(pa, pc), pm = mid(pa, pb);
    L.poly("t1", [pb, pa, pl], { c: "mint", hidden: true }); L.poly("t2", [pc, pa, pm], { c: "mint", hidden: true });
    L.seg("AB", pa, pb, { c: "blue" }); L.seg("AC", pa, pc, { c: "blue" }); L.seg("BC", pb, pc, { c: "blue" });
    L.seg("BL", pb, pl, { c: "mint" }); L.seg("CM", pc, pm, { c: "mint" });
    L.right("rt", pa, pb, pc);
    L.tick("k1", pc, pl, 1); L.tick("k2", pl, pa, 1); L.tick("k3", pa, pm, 2); L.tick("k4", pm, pb, 2);
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(Ln, pl); L.pt(M, pm);
    const result = [`4(${BL}² + ${CM}²) = 5${BC}²`];
    const say = open(L, v, {
      question: [T`In Δ${tri}, ∠${B + A + C} = 90°, seg ${BL} and seg ${CM} are medians`],
      claim: result, chips: [PY()],
      given: [`∠${B + A + C} = 90°`, T`seg ${BL} and seg ${CM} are medians`], why: T`A median joins a corner to the midpoint of the opposite side.`,
      hot: ["rt", "BL", "CM"], asked: ["BL", "CM", "BC"]
    });
    L.beat({ head: T`Proof`, title: T`What the medians cut`, m: [`${AL} = ½ ${AC}`, `${AM} = ½ ${AB}`], r: T`${Ln} and ${M} are midpoints`, w: T`${Ln} is the midpoint of ${AC} and ${M} is the midpoint of ${AB}.`, hot: ["k1", "k2", "k3", "k4"] });
    L.beat({ title: T`Right angled triangle ${B + A + Ln}`, m: [`${BL}² = ${AB}² + ${AL}²`, `= ${AB}² + (${AC}/2)²`, `= ${AB}² + ${AC}²/4`, `∴ 4${BL}² = 4${AB}² + ${AC}² … (1)`], r: PY(), w: T`Use the Pythagoras theorem, then multiply by 4 to remove the fraction.`, on: ["t1"], hot: ["BL", "AB"] });
    L.beat({ title: T`Right angled triangle ${C + A + M}`, m: [`${CM}² = ${AC}² + ${AM}²`, `= ${AC}² + (${AB}/2)²`, `= ${AC}² + ${AB}²/4`, `∴ 4${CM}² = 4${AC}² + ${AB}² … (2)`], r: PY(), w: T`The same for the other median.`, off: ["t1"], on: ["t2"], hot: ["CM", "AC"] });
    L.beat({ title: T`Add (1) and (2)`, m: [`4${BL}² + 4${CM}² = 5${AB}² + 5${AC}²`, `4(${BL}² + ${CM}²) = 5(${AB}² + ${AC}²) … (3)`], w: T`Take out the common numbers.`, off: ["t2"], hot: ["BL", "CM"] });
    L.beat({ title: T`Right angled triangle ${tri}`, m: `${AB}² + ${AC}² = ${BC}²`, r: PY(), w: T`In the big triangle the right angle is at ${A}, so ${BC} is the hypotenuse.`, hot: ["AB", "AC", "BC"] });
    L.beat({ title: T`Put this in (3)`, key: true, m: `∴ ${result[0]}`, w: T`Replace the sum of the two squares by the square of the hypotenuse.`, hot: ["BL", "CM", "BC"] });
    close(L, say, result, ["BL", "CM", "BC"]);
    L.check("medians", 4 * (d2(pb, pl) + d2(pc, pm)), 5 * d2(pb, pc));
    L.check("first", 4 * d2(pb, pl), 4 * d2(pa, pb) + d2(pa, pc));
    L.check("second", 4 * d2(pc, pm), 4 * d2(pa, pc) + d2(pa, pb));
  }
});

/* ---------- the perpendicular that cuts the base in the ratio k : 1 ---------- */
def({
  id: "proof-foot", chapter, name: T`Proof: perpendicular AD with DB = 3 CD`,
  fields: [Nm("a", T`Top corner`, "A"), Nm("b", T`Second corner`, "B"), Nm("c", T`Third corner`, "C"), Nm("d", T`Foot of the perpendicular`, "D"), F("k", T`{d}{b} is how many times {c}{d}`, 3, { type: "whole", max: 9 })],
  build(L, v) {
    const { a: A, b: B, c: C, d: D, k } = v;
    if (k < 2) L.cannot(T`Give a number from 2 to 9.`);
    const AB = A + B, AC = A + C, BC = B + C, AD = A + D, BD = B + D, CD = C + D, DB = D + B, tri = A + B + C;
    /* (k+1) AB² = (k+1) AC² + (k−1) BC², with the common 2 taken out */
    const h = (k + 1) % 2 ? 1 : 2, p = (k + 1) / h, q = (k - 1) / h, n = k + 1;
    const pc = [0, 0], pb = [6, 0], pd = [6 / n, 0], pa = [6 / n, 3.6];
    L.poly("t1", [pa, pd, pb], { c: "mint", hidden: true }); L.poly("t2", [pa, pd, pc], { c: "mint", hidden: true });
    L.seg("BC", pb, pc, { c: "blue" }); L.seg("AB", pa, pb, { c: "mint" }); L.seg("AC", pa, pc, { c: "mint" }); L.seg("AD", pa, pd, { c: "blue" });
    L.right("rt", pd, pa, pb);
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(D, pd);
    const result = [`${c(p, AB)}² = ${c(p, AC)}² + ${c(q, BC)}²`];
    const say = open(L, v, {
      question: [T`In Δ${tri}, seg ${AD} ⊥ seg ${BC}, ${DB} = ${k}${CD}`],
      claim: result, chips: [PY()],
      given: [`${AD} ⊥ ${BC}`, `${DB} = ${k}${CD}`], why: T`${D} is on ${BC}, and ${DB} is ${k} times ${CD}.`,
      hot: ["rt", "AD", "BC"], asked: ["AB", "AC", "BC"]
    });
    L.beat({ head: T`Proof`, title: T`Write both parts using ${BC}`, m: [`${BC} = ${BD} + ${CD}   (${B}-${D}-${C})`, `= ${k}${CD} + ${CD} = ${n}${CD}`, `∴ ${CD} = ${BC}/${n}`, `${BD} = ${k}${BC}/${n}`], w: T`${D} lies between ${B} and ${C}, so the two parts make up ${BC}.`, hot: ["BC"] });
    L.beat({ title: T`Right angled triangle ${A + D + B}`, m: `${AB}² = ${AD}² + ${BD}² … (1)`, r: PY(), w: T`The right angle is at ${D}.`, on: ["t1"], hot: ["AB", "AD"] });
    L.beat({ title: T`Right angled triangle ${A + D + C}`, m: `${AC}² = ${AD}² + ${CD}² … (2)`, r: PY(), w: T`The right angle is at ${D} here too.`, off: ["t1"], on: ["t2"], hot: ["AC", "AD"] });
    L.beat({ title: T`Subtract (2) from (1)`, m: [`${AB}² − ${AC}² = ${BD}² − ${CD}²`, `= (${k}${BC}/${n})² − (${BC}/${n})²`, `= ${k * k}${BC}²/${n * n} − ${BC}²/${n * n}`, `= ${c(q, BC)}²/${p}`], w: T`${AD}² is in both, so it goes away.`, off: ["t2"], hot: ["AB", "AC", "BC"] });
    L.beat({ title: T`Remove the fraction`, key: true, m: [`${c(p, AB)}² − ${c(p, AC)}² = ${c(q, BC)}²`, `∴ ${result[0]}`], w: T`Multiply both sides by ${p}.`, hot: ["AB", "AC", "BC"] });
    close(L, say, result, ["AB", "AC", "BC"]);
    L.check("result", p * d2(pa, pb), p * d2(pa, pc) + q * d2(pb, pc));
    L.check("ratio", dist(pd, pb), k * dist(pc, pd));
  }
});

/* ---------- a point of trisection on a side of an equilateral triangle ---------- */
def({
  id: "proof-third", chapter, name: T`Proof: 9 PS² = 7 PQ² in an equilateral triangle`,
  fields: [Nm("p", T`Top corner`, "P"), Nm("q", T`Second corner`, "Q"), Nm("r", T`Third corner`, "R"), Nm("s", T`Point on the base`, "S"), Nm("t", T`Foot of the perpendicular`, "T"), F("n", T`{q}{s} is one part in how many of {q}{r}`, 3, { type: "whole", max: 9 })],
  build(L, v) {
    const { p: P, q: Q, r: R, s: Sn, t: Tn, n } = v;
    if (n < 3) L.cannot(T`Give a number from 3 to 9.`);
    const PQ = P + Q, QR = Q + R, PR = P + R, PS = P + Sn, PT = P + Tn, QS = Q + Sn, QT = Q + Tn, ST = Sn + Tn, tri = P + Q + R;
    const s = 6, pq = [0, 0], pr = [s, 0], pp = [s / 2, s * Math.sqrt(3) / 2], ps = [s / n, 0], pt = [s / 2, 0];
    const top = n * n - n + 1, sq = n * n, part = n - 2, den = 2 * n;
    L.poly("t1", [pp, pt, ps], { c: "mint", hidden: true });
    L.seg("PQ", pp, pq, { c: "blue" }); L.seg("QR", pq, pr, { c: "blue" }); L.seg("PR", pp, pr, { c: "blue" }); L.seg("PS", pp, ps, { c: "mint" });
    L.seg("PT", pp, pt, { c: "helper", hidden: true }); L.right("rt", pt, pp, pr, { hidden: true });
    L.ang("q60", pq, pr, pp, "60°", { c: "gold", radius: 0.7, hidden: true });
    L.pt(P, pp); L.pt(Q, pq); L.pt(R, pr); L.pt(Sn, ps); L.pt(Tn, pt, { hidden: true });
    const result = [`${c(sq, PS)}² = ${c(top, PQ)}²`];
    const say = open(L, v, {
      question: [T`Δ${tri} is an equilateral triangle. Point ${Sn} is on seg ${QR} such that ${QS} = 1/${n} ${QR}`],
      claim: result, chips: [T`30°-60°-90° triangle`, PY()],
      given: [`${PQ} = ${QR} = ${PR}`, `${QS} = ${QR}/${n}`], why: T`All three sides are equal. Call each side a.`,
      hot: ["PQ", "QR", "PR"], asked: ["PS", "PQ"]
    });
    L.beat({ head: T`Construction`, kind: "helper", title: T`Draw a perpendicular`, m: T`Draw seg ${PT} ⊥ seg ${QR}, ${Q}-${Sn}-${Tn}-${R}`, w: T`This line is not in the question. It makes right angled triangles for us.`, on: ["PT", "rt", "p" + Tn], hot: ["PT"] });
    L.beat({ head: T`Proof`, title: T`Triangle ${P + Q + Tn}`, m: [`∠${Q} = 60°, ∠${P + Tn + Q} = 90°`, `∠${Q + P + Tn} = 30°`, `${QT} = ½ ${PQ} = a/2`, `${PT} = √3/2 ${PQ} = √3a/2`], r: T`30°-60°-90° theorem`, w: T`Every angle of an equilateral triangle is 60°, and the side opposite 30° is half the hypotenuse.`, on: ["q60"], hot: ["PQ", "PT", "q60"] });
    L.beat({ title: T`Find ${ST}`, m: [`${QS} = ${QR}/${n} = a/${n}`, `${ST} = ${QT} − ${QS}`, `= a/2 − a/${n} = ${c(part, "a")}/${den}`], w: T`${Sn} is between ${Q} and ${Tn}.`, off: ["q60"], hot: ["QR"] });
    L.beat({ title: T`Right angled triangle ${P + Tn + Sn}`, m: [`${PS}² = ${PT}² + ${ST}²`, `= 3a²/4 + ${c(part * part, "a")}²/${den * den}`, `= ${3 * sq + part * part}a²/${den * den}`, `= ${c(top, "a")}²/${sq}`], r: PY(), w: T`Add the two fractions and reduce.`, on: ["t1"], hot: ["PS", "PT"] });
    L.beat({ title: T`Put a = ${PQ}`, key: true, m: [`${c(sq, PS)}² = ${c(top, "a")}²`, `∴ ${result[0]}   (∵ ${PQ} = a)`], w: T`Multiply both sides by ${sq}.`, off: ["t1"], hot: ["PS", "PQ"] });
    close(L, say, result, ["PS", "PQ"]);
    L.check("result", sq * d2(pp, ps), top * d2(pp, pq));
    L.check("part", dist(pq, ps), dist(pq, pr) / n);
    L.check("PS", d2(pp, ps), d2(pp, pt) + d2(ps, pt));
  }
});

/* ---------- the side facing an acute or an obtuse angle ---------- */
def({
  id: "proof-facing-side", chapter, name: T`Proof: the side facing an acute or obtuse angle`,
  fields: [S("kind", T`The angle at {c}`, "acute", [["acute", T`acute`], ["obtuse", T`obtuse`]]), Nm("a", T`Top corner`, "A"), Nm("b", T`Second corner`, "B"), Nm("c", T`Third corner`, "C"), Nm("d", T`Foot of the perpendicular`, "D")],
  build(L, v) {
    const { a: A, b: B, c: C, d: D } = v, wide = v.kind === "obtuse";
    const AB = A + B, AC = A + C, BC = B + C, AD = A + D, BD = B + D, CD = C + D, DC = D + C, tri = A + B + C;
    const pb = [0, 0], pc = [wide ? 4.2 : 6, 0], pd = [wide ? 5.9 : 4.1, 0], pa = [pd[0], 3.6];
    const sign = wide ? "+" : "−", last = wide ? CD : DC;
    L.poly("t1", [pa, pd, pb], { c: "mint", hidden: true }); L.poly("t2", [pa, pd, pc], { c: "gold", hidden: true });
    L.seg("BC", pb, pc, { c: "blue" }); L.seg("AB", pa, pb, { c: "mint" }); L.seg("AC", pa, pc, { c: "mint" }); L.seg("AD", pa, pd, { c: "blue" });
    if (wide) L.seg("CD", pc, pd, { c: "helper", dash: true });
    L.right("rt", pd, pa, pb);
    L.ang("angC", pc, pa, pb, "", { c: "coral" });
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(D, pd);
    const result = [`${AB}² = ${BC}² + ${AC}² ${sign} 2${BC} × ${last}`];
    const say = open(L, v, {
      question: [wide ? T`In Δ${tri}, ∠${A + C + B} is an obtuse angle and seg ${AD} ⊥ seg ${BC}` : T`In Δ${tri}, ∠${C} is an acute angle and seg ${AD} ⊥ seg ${BC}`],
      claim: result, chips: [PY()],
      given: [`${AD} ⊥ ${BC}`, wide ? `${B}-${C}-${D}` : `${B}-${D}-${C}`], why: wide ? T`The angle at ${C} is obtuse, so ${D} falls on ${BC} produced.` : T`The angle at ${C} is acute, so ${D} lies on ${BC}.`,
      hot: ["rt", "AD", "BC"], asked: ["AB", "AC", "BC"]
    });
    L.beat({ head: T`Proof`, title: T`Right angled triangle ${A + D + B}`, m: `${AB}² = ${AD}² + ${BD}² … (1)`, r: PY(), w: T`The right angle is at ${D}.`, on: ["t1"], hot: ["AB", "AD"] });
    L.beat({ title: T`Right angled triangle ${A + D + C}`, m: [`${AC}² = ${AD}² + ${last}²`, `∴ ${AD}² = ${AC}² − ${last}² … (2)`], r: PY(), w: T`The right angle is at ${D} here too.`, off: ["t1"], on: ["t2"], hot: ["AC", "AD"] });
    L.beat({ title: T`Write ${BD}`, m: wide ? `${BD} = ${BC} + ${CD}` : `${BD} = ${BC} − ${DC}`, w: wide ? T`${C} lies between ${B} and ${D}.` : T`${D} lies between ${B} and ${C}.`, off: ["t2"], hot: ["BC"] });
    L.beat({ title: T`Put these in (1)`, key: true, m: [`${AB}² = ${AC}² − ${last}² + (${BC} ${sign} ${last})²`, `= ${AC}² − ${last}² + ${BC}² ${sign} 2${BC} × ${last} + ${last}²`, `∴ ${result[0]}`], w: T`${last}² is added and taken away, so it goes.`, hot: ["AB", "AC", "BC"] });
    close(L, say, result, ["AB", "AC", "BC"]);
    const cd = dist(pc, pd);
    L.check("result", d2(pa, pb), d2(pb, pc) + d2(pa, pc) + (wide ? 2 : -2) * dist(pb, pc) * cd);
    L.check("foot", dist(pb, pd), dist(pb, pc) + (wide ? cd : -cd));
  }
});

/* ---------- the median that is also a height ---------- */
def({
  id: "proof-median-height", chapter, name: T`Proof: AB² + AC² = 2 AM² + 2 BM² when AM ⊥ BC`,
  fields: [Nm("a", T`Top corner`, "A"), Nm("b", T`Second corner`, "B"), Nm("c", T`Third corner`, "C"), Nm("m", T`Midpoint of the base`, "M")],
  build(L, v) {
    const { a: A, b: B, c: C, m: M } = v;
    const AB = A + B, AC = A + C, BC = B + C, AM = A + M, BM = B + M, MC = M + C, tri = A + B + C;
    const pb = [0, 0], pc = [6, 0], pm = [3, 0], pa = [3, 3.6];
    L.poly("t1", [pa, pm, pb], { c: "mint", hidden: true }); L.poly("t2", [pa, pm, pc], { c: "gold", hidden: true });
    L.seg("BC", pb, pc, { c: "blue" }); L.seg("AB", pa, pb, { c: "mint" }); L.seg("AC", pa, pc, { c: "mint" }); L.seg("AM", pa, pm, { c: "blue" });
    L.right("rt", pm, pa, pb); L.tick("k1", pb, pm, 1); L.tick("k2", pm, pc, 1);
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(M, pm);
    const result = [`${AB}² + ${AC}² = 2${AM}² + 2${BM}²`];
    const say = open(L, v, {
      question: [T`In Δ${tri}, ${M} is the midpoint of side ${BC} and seg ${AM} ⊥ seg ${BC}`],
      claim: result, chips: [PY()],
      given: [`${BM} = ${MC}`, `${AM} ⊥ ${BC}`], why: T`${M} cuts ${BC} into two equal parts, and ${AM} is perpendicular to it.`,
      hot: ["k1", "k2", "rt"], asked: ["AB", "AC"]
    });
    L.beat({ head: T`Proof`, title: T`Right angled triangle ${A + M + B}`, m: `${AB}² = ${AM}² + ${BM}² … (1)`, r: PY(), w: T`The right angle is at ${M}.`, on: ["t1"], hot: ["AB", "AM"] });
    L.beat({ title: T`Right angled triangle ${A + M + C}`, m: [`${AC}² = ${AM}² + ${MC}²`, `${AC}² = ${AM}² + ${BM}² … (2)`], r: PY(), w: T`${MC} is equal to ${BM}.`, off: ["t1"], on: ["t2"], hot: ["AC", "AM"] });
    L.beat({ title: T`Add (1) and (2)`, key: true, m: [`∴ ${result[0]}`], w: T`Each of the two squares appears twice.`, off: ["t2"], hot: ["AB", "AC"] });
    close(L, say, result, ["AB", "AC"]);
    L.check("result", d2(pa, pb) + d2(pa, pc), 2 * d2(pa, pm) + 2 * d2(pb, pm));
    L.check("midpoint", dist(pb, pm), dist(pm, pc));
  }
});

/* ---------- the median to a leg of a right angled triangle ---------- */
def({
  id: "proof-midleg", chapter, name: T`Proof: PQ² = 4 PM² − 3 PR²`,
  fields: [Nm("p", T`Top corner`, "P"), Nm("q", T`Second corner`, "Q"), Nm("r", T`Corner with the right angle`, "R"), Nm("m", T`Midpoint`, "M")],
  build(L, v) {
    const { p: P, q: Q, r: R, m: M } = v;
    const PQ = P + Q, PR = P + R, QR = Q + R, PM = P + M, RM = R + M;
    const pr = [0, 0], pq = [6, 0], pp = [0, 4], pm = [3, 0];
    L.poly("t1", [pp, pr, pm], { c: "mint", hidden: true });
    L.seg("PR", pp, pr, { c: "blue" }); L.seg("QR", pq, pr, { c: "blue" }); L.seg("PQ", pp, pq, { c: "mint" }); L.seg("PM", pp, pm, { c: "mint" });
    L.right("rt", pr, pp, pq);
    L.tick("k1", pr, pm, 1); L.tick("k2", pm, pq, 1);
    L.pt(P, pp); L.pt(Q, pq); L.pt(R, pr); L.pt(M, pm);
    const result = [`${PQ}² = 4${PM}² − 3${PR}²`];
    const say = open(L, v, {
      question: [T`In Δ${P + Q + R}, ∠${P + R + Q} = 90° and ${M} is the midpoint of seg ${QR}`],
      claim: result, chips: [PY()],
      given: [`∠${P + R + Q} = 90°`, `${RM} = ${M}${Q} = ½ ${QR}`], why: T`${M} is the midpoint of ${QR}.`,
      hot: ["rt", "k1", "k2"], asked: ["PQ", "PM", "PR"]
    });
    L.beat({ head: T`Proof`, title: T`Right angled triangle ${P + R + Q}`, m: `${PQ}² = ${PR}² + ${QR}² … (1)`, r: PY(), w: T`The right angle is at ${R}.`, hot: ["PQ", "PR", "QR"] });
    L.beat({ title: T`Use the midpoint`, m: [`${QR} = 2${RM}`, `∴ ${PQ}² = ${PR}² + 4${RM}² … (2)`], w: T`The whole side is twice its half.`, hot: ["k1", "k2"] });
    L.beat({ title: T`Right angled triangle ${P + R + M}`, m: [`${PM}² = ${PR}² + ${RM}²`, `∴ ${RM}² = ${PM}² − ${PR}² … (3)`], r: PY(), w: T`Keep the square of ${RM} alone.`, on: ["t1"], hot: ["PM", "PR"] });
    L.beat({ title: T`Put (3) in (2)`, key: true, m: [`${PQ}² = ${PR}² + 4(${PM}² − ${PR}²)`, `= ${PR}² + 4${PM}² − 4${PR}²`, `∴ ${result[0]}`], w: T`Open the bracket and collect the like terms.`, off: ["t1"], hot: ["PQ", "PM", "PR"] });
    close(L, say, result, ["PQ", "PM", "PR"]);
    L.check("result", d2(pp, pq), 4 * d2(pp, pm) - 3 * d2(pp, pr));
    L.check("midpoint", dist(pr, pm), dist(pm, pq));
  }
});

/* ---------- median and perpendicular from one corner ---------- */
def({
  id: "proof-median-foot", chapter, name: T`Proof: PR² = PS² + QR × ST + (QR/2)²`,
  fields: [Nm("p", T`Top corner`, "P"), Nm("q", T`Second corner`, "Q"), Nm("r", T`Third corner`, "R"), Nm("s", T`Midpoint`, "S"), Nm("t", T`Foot of the perpendicular`, "T"),
    S("which", T`Prove`, "both", [["both", T`Both results`], ["pr", T`Only for the longer side`], ["pq", T`Only for the shorter side`]]),
    S("toward", T`The foot is nearer to`, "q", [["q", T`The second corner`], ["r", T`The third corner`]])],
  build(L, v) {
    const { p: P, q: Q, r: R, s: Sn, t: Tn, which } = v, left = v.toward !== "r";
    const PS = P + Sn, PT = P + Tn, QR = Q + R, ST = Sn + Tn;
    const pq = [0, 0], pr = [7, 0], ps = [3.5, 0], pt = [left ? 2.2 : 4.8, 0], pp = [pt[0], 3.6];
    /* the vertex beyond the midpoint from the foot (longer side) and the one on the foot's side */
    const Fv = left ? R : Q, Nv = left ? Q : R, pf = left ? pr : pq, pn = left ? pq : pr, PF = P + Fv, PN = P + Nv;
    L.poly("t1", [pp, pt, pf], { c: "mint", hidden: true }); L.poly("t2", [pp, pt, pn], { c: "mint", hidden: true });
    L.seg("PF", pp, pf, { c: "mint" }); L.seg("PN", pp, pn, { c: "mint" }); L.seg("QR", pq, pr, { c: "blue" }); L.seg("PS", pp, ps, { c: "blue" }); L.seg("PT", pp, pt, { c: "blue" });
    L.right("rt", pt, pp, ps);
    L.tick("k1", pq, ps, 2); L.tick("k2", ps, pr, 2);
    L.pt(P, pp); L.pt(Q, pq); L.pt(R, pr); L.pt(Sn, ps); L.pt(Tn, pt);
    const long = `${PF}² = ${PS}² + ${QR} × ${ST} + (${QR}/2)²`, short = `${PN}² = ${PS}² − ${QR} × ${ST} + (${QR}/2)²`;
    const wantLong = which !== "pq", wantShort = which !== "pr";
    /* as the textbook orders them: the result for PR first */
    const result = (left ? [wantLong && long, wantShort && short] : [wantShort && short, wantLong && long]).filter(Boolean);
    const say = open(L, v, {
      question: [T`In Δ${P + Q + R}, seg ${PS} is a median and seg ${PT} ⊥ seg ${QR}`],
      claim: result, chips: [PY()],
      given: [T`seg ${PS} is a median`, `${PT} ⊥ ${QR}`, `${Q + Sn} = ${Sn + R} = ${QR}/2`], why: T`${Sn} is the midpoint of ${QR}, and ${Tn} lies between ${Nv} and ${Sn}.`,
      hot: ["PS", "PT", "k1", "k2"], asked: [wantLong ? "PF" : "PN", wantShort ? "PN" : "PF", "PS"]
    });
    L.beat({ head: T`Proof`, title: T`Right angled triangle ${P + Tn + Sn}`, m: `${PS}² = ${PT}² + ${ST}² … (1)`, r: PY(), w: T`The right angle is at ${Tn}.`, hot: ["PS", "PT"] });
    const longLines = () => L.beat({ title: T`Right angled triangle ${P + Tn + Fv}`, key: true, m: [`${PF}² = ${PT}² + ${Tn + Fv}²`, `= ${PT}² + (${ST} + ${Sn + Fv})²`, `= ${PT}² + ${ST}² + 2 × ${ST} × ${Sn + Fv} + ${Sn + Fv}²`, `= ${PS}² + ${QR} × ${ST} + (${QR}/2)²`], r: T`From (1), and ${Sn + Fv} = ${QR}/2`, w: T`${Tn + Fv} is ${ST} and ${Sn + Fv} together. Open the square, then use line (1).`, off: ["t2"], on: ["t1"], hot: ["PF", "PS"] });
    const shortLines = () => L.beat({ title: T`Right angled triangle ${P + Tn + Nv}`, key: true, m: [`${PN}² = ${PT}² + ${Tn + Nv}²`, `= ${PT}² + (${Sn + Nv} − ${ST})²`, `= ${PT}² + ${ST}² − 2 × ${Sn + Nv} × ${ST} + ${Sn + Nv}²`, `= ${PS}² − ${QR} × ${ST} + (${QR}/2)²`], r: T`From (1), and ${Sn + Nv} = ${QR}/2`, w: T`${Tn + Nv} is what is left of ${Sn + Nv} after taking away ${ST}.`, off: ["t1"], on: ["t2"], hot: ["PN", "PS"] });
    for (const line of result) (line === long ? longLines : shortLines)();
    close(L, say, result, ["PF", "PN"]);
    L.check("longer side", d2(pp, pf), d2(pp, ps) + dist(pq, pr) * dist(ps, pt) + d2(pq, pr) / 4);
    L.check("shorter side", d2(pp, pn), d2(pp, ps) - dist(pq, pr) * dist(ps, pt) + d2(pq, pr) / 4);
    L.check("midpoint", dist(pq, ps), dist(ps, pr));
  }
});

/* ---------- a point inside a rectangle ---------- */
def({
  id: "proof-rectangle", chapter, name: T`Proof: a point inside a rectangle`,
  fields: [Nm("a", T`Top left corner`, "P"), Nm("b", T`Top right corner`, "Q"), Nm("c", T`Bottom right corner`, "R"), Nm("d", T`Bottom left corner`, "S"), Nm("t", T`Point inside`, "T"), Nm("e", T`Point on the left side`, "A"), Nm("f", T`Point on the right side`, "B")],
  build(L, v) {
    const { a: A, b: B, c: C, d: D, t: O, e: E, f: G } = v;
    const pa = [0, 4], pb = [6, 4], pc = [6, 0], pd = [0, 0], po = [2.2, 1.6], pe = [0, 1.6], pg = [6, 1.6];
    const OA = O + A, OB = O + B, OC = O + C, OD = O + D, OE = O + E, OG = O + G;
    L.seg("AB", pa, pb, { c: "blue" }); L.seg("BC", pb, pc, { c: "blue" }); L.seg("CD", pc, pd, { c: "blue" }); L.seg("DA", pd, pa, { c: "blue" });
    L.seg("TA", po, pa, { c: "mint" }); L.seg("TB", po, pb, { c: "mint" }); L.seg("TC", po, pc, { c: "mint" }); L.seg("TD", po, pd, { c: "mint" });
    L.seg("EF", pe, pg, { c: "helper", hidden: true }); L.right("r1", pe, po, pa, { hidden: true }); L.right("r2", pg, po, pb, { hidden: true });
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(D, pd); L.pt(O, po); L.pt(E, pe, { hidden: true }); L.pt(G, pg, { hidden: true });
    const result = [`${OD}² + ${OB}² = ${OA}² + ${OC}²`];
    const say = open(L, v, {
      question: [T`Point ${O} is in the interior of rectangle ${A + B + C + D}`],
      claim: result, chips: [PY()],
      given: [T`□${A + B + C + D} is a rectangle`, T`${O} is a point inside it`], why: T`${O} is joined to the four corners.`,
      hot: ["AB", "BC", "CD", "DA"], asked: ["TA", "TB", "TC", "TD"]
    });
    L.beat({ head: T`Construction`, kind: "helper", title: T`Draw a line through ${O}`, m: T`Draw seg ${E + G} ∥ seg ${D + C} through ${O}, ${E}-${O}-${G}`, w: T`This line is not in the question. It is parallel to the base and meets the two upright sides.`, on: ["EF", "r1", "r2", "p" + E, "p" + G], hot: ["EF"] });
    L.beat({ head: T`Proof`, title: T`Two smaller rectangles`, m: [T`□${A + B + G + E} and □${E + G + C + D} are rectangles`, `${E + D} = ${G + C}, ${A + E} = ${B + G}`, `∠${A + E + O} = ∠${B + G + O} = 90°`], r: T`Opposite sides of a rectangle are equal`, w: T`The new line splits the rectangle into two rectangles.`, hot: ["EF"] });
    L.beat({ title: T`Two right angled triangles`, m: [`${OD}² = ${OE}² + ${E + D}² … (1)`, `${OB}² = ${OG}² + ${B + G}² … (2)`], r: PY(), w: T`Use the triangles with the two corners of one diagonal direction.`, hot: ["TD", "TB"] });
    L.beat({ title: T`The other two`, m: [`${OA}² = ${OE}² + ${A + E}² … (3)`, `${OC}² = ${OG}² + ${G + C}² … (4)`], r: PY(), w: T`Then the other two corners.`, hot: ["TA", "TC"] });
    L.beat({ title: T`Add and compare`, key: true, m: [`${OD}² + ${OB}² = ${OE}² + ${E + D}² + ${OG}² + ${B + G}²`, `= ${OE}² + ${G + C}² + ${OG}² + ${A + E}²`, `= (${OE}² + ${A + E}²) + (${OG}² + ${G + C}²)`, `= ${OA}² + ${OC}²`], r: T`${E + D} = ${G + C} and ${B + G} = ${A + E}`, w: T`Exchange the equal sides, then use lines (3) and (4).`, hot: ["TA", "TB", "TC", "TD"] });
    close(L, say, result, ["TA", "TB", "TC", "TD"]);
    L.check("result", d2(po, pd) + d2(po, pb), d2(po, pa) + d2(po, pc));
    L.check("(1)", d2(po, pd), d2(po, pe) + d2(pe, pd));
    L.check("(2)", d2(po, pb), d2(po, pg) + d2(pb, pg));
  }
});
})(this);
