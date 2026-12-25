/* Similarity chapter, parallel lines and angle bisectors: the basic proportionality theorem and
   its converse, the angle bisector theorem, parallel lines cutting two transversals, shadows,
   diagonals of a trapezium and the bisectors of a triangle. Figures are drawn from the numbers. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const K = node ? require("./core.js") : g.Solve, T = (node ? require("../i18n.js") : g.I18N).T;
const { def, F, S, Nm } = K;
const { num, round, near, sg, ratio, frac, surd } = K.m;
const { add, sub, mul, dist, unit, mid, lerp, polar, angleAt, cut, triangle } = K.v;
const chapter = "similarity";

const val = (v, k) => (v.text && v.text[k]) || num(v[k]);
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const answerBeat = (L, hot) => L.beat({ kind: "answer", head: T`Answer`, title: T`Answers`, m: [...L.answers], key: true, w: T`These are the final answers.`, hot });
/* "5" for a whole number or a short decimal, otherwise "≈ 93.33" after the sign */
const eq = x => `${sg(x)} ${num(x)}`;
const colon = (a, b) => ratio(a, b).map(num).join(" : ");

/* a triangle A on top, B and C below, for a line parallel to BC: the two sides drawn in proportion */
function cone(ab, ac, tall = 4.6) {
  const k = clamp(ac / ab, 0.5, 2), s = tall / Math.max(1, k);
  const A = [0, 0], B = polar(A, s, 242), C = polar(A, s * k, 304);
  return { A, B, C, odd: !near(k, ac / ab) };
}

/* ---------- basic proportionality theorem: find a part ---------- */
const PAIRS = { "ad-db": ["ad", "db"], "ad-ab": ["ad", "ab"], "db-ab": ["db", "ab"] };
def({
  id: "bpt", chapter, name: T`A line parallel to one side: find a length`,
  fields: [
    S("pair", T`Given on the first side`, "ad-db", [["ad-db", "{a}{d}, {d}{b}"], ["ad-ab", "{a}{d}, {a}{b}"], ["db-ab", "{d}{b}, {a}{b}"]]),
    F("x1", T`First of these two lengths`, 3), F("x2", T`Second of these two lengths`, 2),
    S("known", T`Given on the other side`, "ae", [["ae", "{a}{e}"], ["ec", "{e}{c}"], ["ac", "{a}{c}"]]),
    F("y", T`Its length`, 6),
    S("find", T`Find`, "ec", [["ae", "{a}{e}"], ["ec", "{e}{c}"], ["ac", "{a}{c}"]]),
    Nm("a", T`Top corner`, "A"), Nm("b", T`1st end of the base`, "B"), Nm("c", T`2nd end of the base`, "C"), Nm("d", T`Point on the 1st side`, "D"), Nm("e", T`Point on the 2nd side`, "E")
  ],
  build(L, v) {
    const { a: A, b: B, c: C, d: D, e: E, pair, known, find } = v;
    const name = { ad: A + D, db: D + B, ab: A + B, ae: A + E, ec: E + C, ac: A + C };
    if (known === find) L.wrong(T`${name[find]} is already given.`);
    const [k1, k2] = PAIRS[pair], side = { [k1]: v.x1, [k2]: v.x2 };
    if (pair === "ad-db") side.ab = v.x1 + v.x2;
    else {
      const part = k1, other = part === "ad" ? "db" : "ad";
      if (!(side.ab - side[part] > 1e-9)) L.wrong(T`${name[part]} must be shorter than ${name.ab}.`);
      side[other] = side.ab - side[part];
    }
    const r = side.ad / side.ab, two = {};
    two.ac = known === "ac" ? v.y : known === "ae" ? v.y / r : v.y / (1 - r);
    two.ae = two.ac * r; two.ec = two.ac - two.ae;
    const tri = cone(side.ab, two.ac), shown = clamp(r, 0.2, 0.8);
    L.notToScale = tri.odd || !near(shown, r);
    const pa = tri.A, pb = tri.B, pc = tri.C, pd = lerp(pa, pb, shown), pe = lerp(pa, pc, shown);
    L.poly("small", [pa, pd, pe], { c: "mint", hidden: true });
    L.seg("AB", pa, pb); L.seg("AC", pa, pc); L.seg("BC", pb, pc); L.seg("DE", pd, pe, { c: "mint" });
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(D, pd); L.pt(E, pe);
    const at = { ad: [pa, pd, pc], db: [pd, pb, pc], ab: [pa, pb, pc], ae: [pa, pe, pb], ec: [pe, pc, pb], ac: [pa, pc, pb] };
    const given = pair === "ad-db" ? ["ad", "db"] : [k1, k2];
    const marks = [];
    for (const key of [...given, known]) {
      const [p, q, away] = at[key];
      marks.push(L.len("l" + key, p, q, key === known ? val(v, "y") : val(v, key === k1 ? "x1" : "x2"), { c: "gold", away }));
    }
    const [fp, fq, fa] = at[find];
    L.len("lq", fp, fq, "?", { c: "coral", away: fa });
    L.len("lx", fp, fq, num(two[find]), { c: "mint", away: fa, hidden: true });
    const givens = [`${name[k1]} = ${val(v, "x1")}`, `${name[k2]} = ${val(v, "x2")}`, `${name[known]} = ${val(v, "y")}`].join(", ");
    L.question = [T`In Δ${A + B + C}, seg ${D + E} ∥ seg ${B + C}, ${A}–${D}–${B} and ${A}–${E}–${C}.`, T`If ${givens}, find ${name[find]}.`];
    L.chips = [T`Basic proportionality theorem`];
    L.beat({ kind: "given", title: T`Read the question`, m: [`seg ${D + E} ∥ seg ${B + C}`, givens], w: T`${D + E} is parallel to the side ${B + C}.`, hot: ["DE", "BC"] });
    /* work along the first side in whole or in part, to match what is used on the second */
    const usesWhole = known === "ac" || find === "ac";
    const usesAd = known === "ae" || find === "ae", usesDb = known === "ec" || find === "ec";
    const first = usesWhole ? (usesAd ? "ad" : "db") : "ad";
    const need = usesWhole ? [first, "ab"] : ["ad", "db"];
    const missing = need.filter(key => !given.includes(key));
    for (const key of missing) {
      const m = key === "ab" ? [`${name.ab} = ${name.ad} + ${name.db}`, `= ${val(v, "x1")} + ${val(v, "x2")} = ${num(side.ab)}`]
        : [`${name[key]} = ${name.ab} − ${name[key === "ad" ? "db" : "ad"]}`, `= ${num(side.ab)} − ${num(side[key === "ad" ? "db" : "ad"])} = ${num(side[key])}`];
      L.beat({ title: T`Find ${name[key]}`, m, w: T`The two parts make up the whole side.`, hot: ["AB"] });
    }
    const other = { ad: "ae", db: "ec", ab: "ac" };
    const [n1, n2] = need, m1 = other[n1], m2 = other[n2];
    L.beat({ kind: "theorem", title: usesWhole ? T`Basic proportionality theorem, with the whole side` : T`Basic proportionality theorem`, key: true,
      m: `${name[n1]}/${name[n2]} = ${name[m1]}/${name[m2]}`, r: usesWhole ? T`basic proportionality theorem (by componendo)` : T`basic proportionality theorem`,
      w: T`A line parallel to one side divides the other two sides in the same ratio.`, hot: ["DE"] });
    const s1 = num(side[n1]), s2 = num(side[n2]);
    const isTop = find === m1, other2 = isTop ? m2 : m1, o = val(v, "y");
    L.beat({ title: T`Put in the values`, m: [
      isTop ? `${s1}/${s2} = ${name[find]}/${o}` : `${s1}/${s2} = ${o}/${name[find]}`,
      isTop ? `${name[find]} = (${o} × ${s1})/${s2}` : `${name[find]} = (${o} × ${s2})/${s1}`,
      `${name[find]} ${eq(two[find])}`
    ], w: T`Cross multiply to find the one that is asked.`, on: ["lx"], off: ["lq"], hot: ["lx"] });
    L.answers.push(`${name[find]} ${eq(two[find])} cm`);
    answerBeat(L, ["lx"]);
    if (other2 !== known) L.cannot(T`These lengths do not fit together on this figure.`);
    if (!L.notToScale) { L.check("first side", dist(pa, pd) / dist(pd, pb), side.ad / side.db); L.check("second side", dist(pa, pe) / dist(pe, pc), two.ae / two.ec); }
    L.check("same ratio", side.ad * two.ec, side.db * two.ae);
  }
});

/* ---------- basic proportionality theorem: the parts written with x ---------- */
def({
  id: "bpt-x", chapter, name: T`A line parallel to one side: lengths given with x`,
  fields: [
    F("p1", T`{a}{d}: number of x`, 1, { signed: true }), F("q1", T`{a}{d}: number added`, 0, { signed: true }),
    F("p2", T`{d}{b}: number of x`, 1, { signed: true }), F("q2", T`{d}{b}: number added`, -2, { signed: true }),
    F("p3", T`{a}{e}: number of x`, 1, { signed: true }), F("q3", T`{a}{e}: number added`, 2, { signed: true }),
    F("p4", T`{e}{c}: number of x`, 1, { signed: true }), F("q4", T`{e}{c}: number added`, -1, { signed: true }),
    Nm("a", T`Top corner`, "A"), Nm("b", T`1st end of the base`, "B"), Nm("c", T`2nd end of the base`, "C"), Nm("d", T`Point on the 1st side`, "D"), Nm("e", T`Point on the 2nd side`, "E")
  ],
  build(L, v) {
    const { a: A, b: B, c: C, d: D, e: E } = v, keys = ["ad", "db", "ae", "ec"], name = { ad: A + D, db: D + B, ae: A + E, ec: E + C };
    const e = [[v.p1, v.q1], [v.p2, v.q2], [v.p3, v.q3], [v.p4, v.q4]], text = e.map(([a, b]) => linear(a, b));
    const [[a1, b1], [a2, b2], [a3, b3], [a4, b4]] = e;
    /* AD × EC = DB × AE */
    const qa = a1 * a4 - a2 * a3, qb = a1 * b4 + b1 * a4 - a2 * b3 - b2 * a3, qc = b1 * b4 - b2 * b3;
    const fits = [...new Set(rootsOf(L, qa, qb, qc).map(x => Math.round(x * 1e9) / 1e9))].filter(x => x > 0 && e.every(([a, b]) => a * x + b > 1e-9));
    if (!fits.length) L.wrong(T`No value of x makes all these lengths positive with the line parallel.`);
    if (fits.length > 1) L.cannot(T`Two different values of x fit these lengths, so the question does not fix one.`);
    const x = fits[0], [ad, db, ae, ec] = e.map(([a, b]) => a * x + b), r = ad / (ad + db);
    const tri = cone(ad + db, ae + ec), shown = clamp(r, 0.2, 0.8);
    L.notToScale = tri.odd || !near(shown, r);
    const pa = tri.A, pb = tri.B, pc = tri.C, pd = lerp(pa, pb, shown), pe = lerp(pa, pc, shown);
    L.seg("AB", pa, pb); L.seg("AC", pa, pc); L.seg("BC", pb, pc); L.seg("DE", pd, pe, { c: "mint" });
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(D, pd); L.pt(E, pe);
    const spots = [["ad", pa, pd, pc], ["db", pd, pb, pc], ["ae", pa, pe, pb], ["ec", pe, pc, pb]];
    spots.forEach(([key, s, t, away], i) => {
      L.len("l" + key, s, t, text[i], { c: "gold", away });
      if (e[i][0] !== 0) L.len("x" + key, s, t, num([ad, db, ae, ec][i]), { c: "mint", away, hidden: true });
    });
    const givens = keys.map((k, i) => `${name[k]} = ${text[i]}`).join(", ");
    L.question = [T`In Δ${A + B + C}, seg ${D + E} ∥ seg ${B + C}, ${A}–${D}–${B} and ${A}–${E}–${C}.`, T`If ${givens}, find x.`];
    L.chips = [T`Basic proportionality theorem`];
    L.beat({ kind: "given", title: T`Read the question`, m: [`seg ${D + E} ∥ seg ${B + C}`, givens], w: T`Each length is written using x.`, hot: ["DE", "BC"] });
    L.beat({ kind: "theorem", title: T`Basic proportionality theorem`, key: true, m: `${name.ad}/${name.db} = ${name.ae}/${name.ec}`, r: T`basic proportionality theorem`, w: T`A line parallel to one side divides the other two sides in the same ratio.`, hot: ["DE"] });
    L.beat({ title: T`Put in the expressions`, m: [`${wrap(text[0])}/${wrap(text[1])} = ${wrap(text[2])}/${wrap(text[3])}`, `${wrap(text[0])} × ${wrap(text[3])} = ${wrap(text[2])} × ${wrap(text[1])}`], w: T`Cross multiply.`, hot: ["lad", "ldb", "lae", "lec"] });
    const rows = [`${expand(e[0], e[3])} = ${expand(e[2], e[1])}`];
    if (Math.abs(qa) > 1e-12) rows.push(`${quadratic(qa, qb, qc)} = 0`);
    else if (Math.abs(qb - 1) > 1e-12) rows.push(`${quadratic(0, qb, 0)} = ${num(-qc)}`); // the x² terms cancel
    rows.push(`x ${eq(x)}`);
    const moving = keys.filter((k, i) => e[i][0] !== 0);
    L.beat({ title: T`Solve for x`, key: true, m: rows, w: T`Only the value that keeps every length positive is taken.`, on: moving.map(k => "x" + k), off: moving.map(k => "l" + k), hot: keys.map((k, i) => (e[i][0] !== 0 ? "x" : "l") + k) });
    L.answers.push(`x ${eq(x)}`);
    answerBeat(L, ["DE"]);
    if (!L.notToScale) L.check("first side", dist(pa, pd) / dist(pd, pb), ad / db);
    L.check("same ratio", ad * ec, db * ae, 1e-6 * Math.max(1, ad * ec));
  }
});

/* ---------- is the line parallel? ---------- */
const SPLIT = [["am-mb", "{a}{d}, {d}{b}"], ["am-ab", "{a}{d}, {a}{b}"], ["mb-ab", "{d}{b}, {a}{b}"]];
function split(L, kind, x1, x2, names) {
  if (kind === "am-mb") return { am: x1, mb: x2, ab: x1 + x2 };
  if (!(x2 - x1 > 1e-9)) L.wrong(T`${names[kind === "am-ab" ? "am" : "mb"]} must be shorter than ${names.ab}.`);
  return kind === "am-ab" ? { am: x1, mb: x2 - x1, ab: x2 } : { am: x2 - x1, mb: x1, ab: x2 };
}
def({
  id: "bpt-converse", chapter, name: T`Is the line parallel to the side?`,
  fields: [
    S("g1", T`Given on the first side`, "am-ab", SPLIT), F("x1", T`First of these two lengths`, 15), F("x2", T`Second of these two lengths`, 25),
    S("g2", T`Given on the other side`, "mb-ab", [["am-mb", "{a}{e}, {e}{c}"], ["am-ab", "{a}{e}, {a}{c}"], ["mb-ab", "{e}{c}, {a}{c}"]]),
    F("y1", T`First of these two lengths`, 8), F("y2", T`Second of these two lengths`, 20),
    Nm("a", T`Top corner`, "P"), Nm("b", T`1st end of the base`, "Q"), Nm("c", T`2nd end of the base`, "R"), Nm("d", T`Point on the 1st side`, "M"), Nm("e", T`Point on the 2nd side`, "N")
  ],
  build(L, v) {
    const { a: A, b: B, c: C, d: D, e: E } = v;
    const n1 = { am: A + D, mb: D + B, ab: A + B }, n2 = { am: A + E, mb: E + C, ab: A + C };
    const one = split(L, v.g1, v.x1, v.x2, n1), two = split(L, v.g2, v.y1, v.y2, n2);
    const r1 = one.am / one.ab, r2 = two.am / two.ab;
    const same = Math.abs(one.am * two.mb - one.mb * two.am) <= 1e-9 * one.am * two.mb;
    let s1 = clamp(r1, 0.22, 0.78), s2 = clamp(r2, 0.22, 0.78);
    /* a small difference must still be seen */
    if (!same && Math.abs(s1 - s2) < 0.09) { const m = clamp((s1 + s2) / 2, 0.27, 0.73), way = r1 > r2 ? 1 : -1; s1 = m + way * 0.05; s2 = m - way * 0.05; }
    const tri = cone(one.ab, two.ab);
    L.notToScale = tri.odd || !near(s1, r1) || !near(s2, r2);
    const pa = tri.A, pb = tri.B, pc = tri.C, pd = lerp(pa, pb, s1), pe = lerp(pa, pc, s2);
    L.seg("AB", pa, pb); L.seg("AC", pa, pc); L.seg("BC", pb, pc); L.seg("DE", pd, pe, { c: "mint" });
    if (!same) L.seg("H", pd, lerp(pa, pc, s1), { c: "helper", dash: true, hidden: true });
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(D, pd); L.pt(E, pe);
    const keys1 = v.g1.split("-"), keys2 = v.g2.split("-");
    const at1 = { am: [pa, pd, pc], mb: [pd, pb, pc], ab: [pa, pb, pc] }, at2 = { am: [pa, pe, pb], mb: [pe, pc, pb], ab: [pa, pc, pb] };
    keys1.forEach((k, i) => { const [p, q, away] = at1[k]; L.len("la" + i, p, q, val(v, "x" + (i + 1)), { c: "gold", away }); });
    keys2.forEach((k, i) => { const [p, q, away] = at2[k]; L.len("lb" + i, p, q, val(v, "y" + (i + 1)), { c: "gold", away }); });
    const givens = [...keys1.map((k, i) => `${n1[k]} = ${val(v, "x" + (i + 1))}`), ...keys2.map((k, i) => `${n2[k]} = ${val(v, "y" + (i + 1))}`)].join(", ");
    L.question = [T`In Δ${A + B + C}, ${A}–${D}–${B}, ${A}–${E}–${C} and ${givens}.`, T`State whether seg ${D + E} ∥ seg ${B + C}, giving a reason.`];
    L.chips = [T`Converse of basic proportionality theorem`];
    L.beat({ kind: "given", title: T`Read the question`, m: [givens], w: T`We must check whether ${D + E} is parallel to ${B + C}.`, hot: ["DE", "BC"] });
    for (const [kind, s, n, keys, x, y] of [[v.g1, one, n1, keys1, "x", v.x1], [v.g2, two, n2, keys2, "y", v.y1]]) {
      if (kind === "am-mb") continue;
      const missing = kind === "am-ab" ? "mb" : "am", known = kind === "am-ab" ? "am" : "mb";
      L.beat({ title: T`Find ${n[missing]}`, m: [`${n[missing]} = ${n.ab} − ${n[known]}`, `= ${num(s.ab)} − ${num(s[known])} = ${num(s[missing])}`], w: T`The two parts make up the whole side.` });
    }
    L.beat({ title: T`The ratio on the first side`, m: [`${n1.am}/${n1.mb} = ${num(one.am)}/${num(one.mb)}`, `= ${frac(one.am, one.mb)}`], w: T`Divide one part by the other.`, hot: ["AB"] });
    L.beat({ title: T`The ratio on the other side`, m: [`${n2.am}/${n2.mb} = ${num(two.am)}/${num(two.mb)}`, `= ${frac(two.am, two.mb)}`], w: T`Do the same on the second side.`, hot: ["AC"] });
    if (same) {
      L.beat({ kind: "theorem", title: T`The ratios are equal`, key: true, m: [`${n1.am}/${n1.mb} = ${n2.am}/${n2.mb}`, `∴ seg ${D + E} ∥ seg ${B + C}`], r: T`converse of basic proportionality theorem`, w: T`A line that divides two sides in the same ratio is parallel to the third side.`, hot: ["DE", "BC"] });
      L.answers.push(T`Yes, seg ${D + E} ∥ seg ${B + C}.`);
    } else {
      L.beat({ kind: "theorem", title: T`The ratios are not equal`, key: true, m: [`${n1.am}/${n1.mb} ≠ ${n2.am}/${n2.mb}`, `∴ seg ${D + E} ∦ seg ${B + C}`], r: T`basic proportionality theorem`, w: T`If the line were parallel, the two ratios would be equal.`, on: ["H"], hot: ["DE", "H"] });
      L.answers.push(T`No, seg ${D + E} is not parallel to seg ${B + C}.`);
    }
    answerBeat(L, ["DE"]);
    if (same && !L.notToScale) L.check("parallel", pd[1] - pe[1], (pb[1] - pc[1]) * s1, 1e-6);
  }
});

/* ---------- angle bisector theorem ---------- */
/* A, B, C from the three sides, drawn about six wide */
function byThree(ab, ac, bc) {
  const k = 5.6 / Math.max(ab, ac, bc), t = triangle(bc * k, ac * k, ab * k);
  return { A: t.A, B: t.B, C: t.C, k };
}
const NOT_A_TRIANGLE = () => T`These lengths cannot make a triangle.`;
const possible = (a, b, c) => a + b - c > 1e-9 && b + c - a > 1e-9 && c + a - b > 1e-9;
function bisected(L, v, p, names) {
  const { a: A, b: B, c: C, d: D } = names, { A: pa, B: pb, C: pc } = p, pd = lerp(pb, pc, p.bd / p.bc);
  L.seg("AB", pa, pb); L.seg("AC", pa, pc); L.seg("BC", pb, pc); L.seg("AD", pa, pd, { c: "mint" });
  L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(D, pd);
  return pd;
}
const equalMarks = (L, pa, pb, pc, pd) => { L.ang("g1", pa, pb, pd, "", { c: "coral", r: 0.55 }); L.ang("g2", pa, pd, pc, "", { c: "coral", r: 0.68 }); };
def({
  id: "bisector", chapter, name: T`Angle bisector theorem: find a length`,
  fields: [
    S("find", T`Find`, "dc", [["dc", "{d}{c}"], ["bd", "{b}{d}"], ["ab", "{a}{b}"], ["ac", "{a}{c}"], ["parts", "{b}{d}, {d}{c}"]]),
    F("ab", T`Length {a}{b}`, 5, { show: v => v.find !== "ab" }), F("ac", T`Length {a}{c}`, 7, { show: v => v.find !== "ac" }),
    S("have", T`Lengths given on {b}{c}`, "both", [["both", "{b}{d}, {d}{c}"], ["bd", "{b}{d}, {b}{c}"], ["dc", "{d}{c}, {b}{c}"]], { show: v => v.find === "ab" || v.find === "ac" }),
    F("bd", T`Length {b}{d}`, 2.5, { show: v => v.find !== "bd" && v.find !== "parts" && !((v.find === "ab" || v.find === "ac") && v.have === "dc") }), F("dc", T`Length {d}{c}`, 3.5, { show: v => v.find !== "dc" && v.find !== "parts" && !((v.find === "ab" || v.find === "ac") && v.have === "bd") }),
    F("bc", T`Length {b}{c}`, 6, { show: v => v.find === "parts" || ((v.find === "ab" || v.find === "ac") && v.have !== "both") }),
    Nm("a", T`Corner that is bisected`, "M"), Nm("b", T`1st end of the opposite side`, "N"), Nm("c", T`2nd end of the opposite side`, "P"), Nm("d", T`Point where the bisector meets it`, "Q")
  ],
  build(L, v) {
    const { a: A, b: B, c: C, d: D, find } = v;
    const name = { ab: A + B, ac: A + C, bd: B + D, dc: D + C, bc: B + C };
    let ab = v.ab, ac = v.ac, bd = v.bd, dc = v.dc;
    /* one part of the third side may come from the whole side and the other part */
    const have = find === "ab" || find === "ac" ? v.have : "both", other = have === "bd" ? "dc" : "bd";
    if (have !== "both") {
      if (!(v.bc - v[have] > 1e-9)) L.wrong(T`${name[have]} must be shorter than ${name.bc}.`);
      if (have === "bd") dc = v.bc - bd; else bd = v.bc - dc;
    }
    const shown = k => (have !== "both" && k === other ? num(k === "bd" ? bd : dc) : val(v, k));
    if (find === "dc") dc = bd * ac / ab;
    if (find === "bd") bd = dc * ab / ac;
    if (find === "ab") ab = ac * bd / dc;
    if (find === "ac") ac = ab * dc / bd;
    if (find === "parts") { bd = v.bc * ab / (ab + ac); dc = v.bc - bd; }
    const bc = bd + dc;
    if (!possible(ab, ac, bc)) L.wrong(NOT_A_TRIANGLE());
    const p = Object.assign(byThree(ab, ac, bc), { bd, bc });
    const pd = bisected(L, v, p, v), { A: pa, B: pb, C: pc } = p;
    equalMarks(L, pa, pb, pc, pd);
    const at = { ab: [pa, pb, pc], ac: [pa, pc, pb], bd: [pb, pd, pa], dc: [pd, pc, pa], bc: [pb, pc, pa] };
    const x = { ab, ac, bd, dc, bc };
    const given = find === "parts" ? ["ab", "ac", "bc"] : have !== "both" ? [find === "ab" ? "ac" : "ab", have, "bc"] : ["ab", "ac", "bd", "dc"].filter(k => k !== find);
    for (const key of given) { const [s, t, away] = at[key]; L.len("l" + key, s, t, val(v, key), { c: "gold", away }); }
    const wanted = find === "parts" ? ["bd", "dc"] : [find];
    for (const key of wanted) {
      const [s, t, away] = at[key];
      L.len("q" + key, s, t, "?", { c: "coral", away });
      L.len("x" + key, s, t, num(x[key]), { c: "mint", away, hidden: true });
    }
    const givens = given.map(k => `${name[k]} = ${val(v, k)}`).join(", ");
    L.question = [T`In Δ${A + B + C}, seg ${A + D} bisects ∠${B + A + C} and ${B}–${D}–${C}.`, T`If ${givens}, find ${wanted.map(k => name[k]).join(", ")}.`];
    L.chips = [T`Theorem of an angle bisector of a triangle`];
    L.beat({ kind: "given", title: T`Read the question`, m: [`∠${B + A + D} ≅ ∠${D + A + C}`, givens], w: T`${A + D} cuts the angle at ${A} into two equal angles.`, hot: ["AD", "g1", "g2"] });
    if (have !== "both") L.beat({ title: T`Find ${name[other]}`, m: [`${name[other]} = ${name.bc} − ${name[have]}`, `= ${val(v, "bc")} − ${val(v, have)} ${eq(other === "bd" ? bd : dc)}`], w: T`The two parts make up the whole third side.`, hot: ["BC"] });
    L.beat({ kind: "theorem", title: T`Theorem of an angle bisector`, key: true, m: `${name.bd}/${name.dc} = ${name.ab}/${name.ac}`, r: T`theorem of an angle bisector of a triangle`, w: T`The bisector divides the opposite side in the ratio of the other two sides.`, hot: ["AD", "BC"] });
    if (find === "parts") {
      L.beat({ title: T`Put in the values`, m: [`${name.bd}/${name.dc} = ${val(v, "ab")}/${val(v, "ac")}`, `${name.bd} = ${val(v, "ab")}k, ${name.dc} = ${val(v, "ac")}k`], w: T`Write the two parts with the same letter k.`, hot: ["lab", "lac"] });
      L.beat({ title: T`Use the whole side`, m: [`${val(v, "ab")}k + ${val(v, "ac")}k = ${val(v, "bc")}`, `${num(ab + ac)}k = ${val(v, "bc")}`, `k ${eq(v.bc / (ab + ac))}`], w: T`The two parts add up to the third side.`, hot: ["lbc"] });
      L.beat({ title: T`Find the two parts`, key: true, m: [`${name.bd} ${eq(bd)}`, `${name.dc} ${eq(dc)}`], w: T`Multiply k back into each part.`, on: ["xbd", "xdc"], off: ["qbd", "qdc"], hot: ["xbd", "xdc"] });
    } else {
      const top = find === "bd" || find === "dc";
      const rows = top
        ? (find === "dc" ? [`${val(v, "bd")}/${name.dc} = ${val(v, "ab")}/${val(v, "ac")}`, `${name.dc} = (${val(v, "bd")} × ${val(v, "ac")})/${val(v, "ab")}`] : [`${name.bd}/${val(v, "dc")} = ${val(v, "ab")}/${val(v, "ac")}`, `${name.bd} = (${val(v, "dc")} × ${val(v, "ab")})/${val(v, "ac")}`])
        : (find === "ab" ? [`${shown("bd")}/${shown("dc")} = ${name.ab}/${val(v, "ac")}`, `${name.ab} = (${val(v, "ac")} × ${shown("bd")})/${shown("dc")}`] : [`${shown("bd")}/${shown("dc")} = ${val(v, "ab")}/${name.ac}`, `${name.ac} = (${val(v, "ab")} × ${shown("dc")})/${shown("bd")}`]);
      L.beat({ title: T`Put in the values`, m: [...rows, `${name[find]} ${eq(x[find])}`], w: T`Cross multiply to find the one that is asked.`, on: ["x" + find], off: ["q" + find], hot: ["x" + find] });
    }
    for (const key of wanted) L.answers.push(`${name[key]} ${eq(x[key])} cm`);
    answerBeat(L, wanted.map(k => "x" + k));
    L.check("bisects", angleAt(pa, pb, pd), angleAt(pa, pd, pc), 1e-6);
    L.check("side ratio", dist(pb, pd) / dist(pd, pc), dist(pa, pb) / dist(pa, pc));
  }
});
def({
  id: "bisector-check", chapter, name: T`Is the ray a bisector of the angle?`,
  fields: [F("ab", T`Length {a}{b}`, 10), F("ac", T`Length {a}{c}`, 7), F("bd", T`Length {b}{d}`, 6), F("dc", T`Length {d}{c}`, 4),
    Nm("a", T`Corner`, "P"), Nm("b", T`1st end of the opposite side`, "Q"), Nm("c", T`2nd end of the opposite side`, "R"), Nm("d", T`Point on that side`, "M")],
  build(L, v) {
    const { a: A, b: B, c: C, d: D, ab, ac, bd, dc } = v, name = { ab: A + B, ac: A + C, bd: B + D, dc: D + C };
    const bc = bd + dc;
    if (!possible(ab, ac, bc)) L.wrong(NOT_A_TRIANGLE());
    const p = Object.assign(byThree(ab, ac, bc), { bd, bc });
    const pd = bisected(L, v, p, v), { A: pa, B: pb, C: pc } = p;
    const same = Math.abs(bd * ac - dc * ab) <= 1e-9 * bd * ac;
    for (const [key, s, t, away] of [["ab", pa, pb, pc], ["ac", pa, pc, pb], ["bd", pb, pd, pa], ["dc", pd, pc, pa]]) L.len("l" + key, s, t, val(v, key), { c: "gold", away });
    const givens = ["ab", "ac", "bd", "dc"].map(k => `${name[k]} = ${val(v, k)}`).join(", ");
    L.question = [T`In Δ${A + B + C}, ${B}–${D}–${C}, ${givens}.`, T`Is ray ${A + D} the bisector of ∠${B + A + C}?`];
    L.chips = [T`Converse of the theorem of an angle bisector`];
    L.beat({ kind: "given", title: T`Read the question`, m: [givens], w: T`We must check whether ${A + D} halves the angle at ${A}.`, hot: ["AD"] });
    L.beat({ title: T`Ratio of the parts of the side`, m: [`${name.bd}/${name.dc} = ${val(v, "bd")}/${val(v, "dc")}`, `= ${frac(bd, dc)}`], w: T`The parts of the third side.`, hot: ["lbd", "ldc"] });
    L.beat({ title: T`Ratio of the other two sides`, m: [`${name.ab}/${name.ac} = ${val(v, "ab")}/${val(v, "ac")}`, `= ${frac(ab, ac)}`], w: T`The two sides of the angle.`, hot: ["lab", "lac"] });
    if (same) {
      L.beat({ kind: "theorem", title: T`The ratios are equal`, key: true, m: [`${name.bd}/${name.dc} = ${name.ab}/${name.ac}`, `∴ ray ${A + D} bisects ∠${B + A + C}`], r: T`converse of the theorem of an angle bisector`, w: T`Equal ratios mean the two angles at the corner are equal.`, hot: ["AD"] });
      equalMarks(L, pa, pb, pc, pd);
      L.answers.push(T`Yes, ray ${A + D} is the bisector of ∠${B + A + C}.`);
    } else {
      L.beat({ kind: "theorem", title: T`The ratios are not equal`, key: true, m: [`${name.bd}/${name.dc} ≠ ${name.ab}/${name.ac}`, T`∴ ray ${A + D} is not the bisector`], r: T`theorem of an angle bisector of a triangle`, w: T`A bisector would make the two ratios equal.`, hot: ["AD"] });
      L.answers.push(T`No, ray ${A + D} is not the bisector of ∠${B + A + C}.`);
    }
    answerBeat(L, ["AD"]);
    if (same) L.check("bisects", angleAt(pa, pb, pd), angleAt(pa, pd, pc), 1e-6);
  }
});

/* "x", "x + 5", "2x − 3", "7" */
const linear = (a, b) => (a === 0 ? num(b) : `${a === 1 ? "" : a === -1 ? "−" : num(a)}x${b > 0 ? ` + ${num(b)}` : b < 0 ? ` − ${num(-b)}` : ""}`);
const wrap = s => (/[ +−]/.test(s.slice(1)) ? `(${s})` : s);
/* a x² + b x + c written out */
const quadratic = (a, b, c) => [[a, "x²"], [b, "x"], [c, ""]].filter(([k]) => Math.abs(k) > 1e-12)
  .map(([k, s], i) => `${i ? (k < 0 ? "− " : "+ ") : k < 0 ? "−" : ""}${s && Math.abs(k) === 1 ? "" : num(Math.abs(k))}${s}`).join(" ") || "0";
/* (a x + b)(c x + d) multiplied out */
const expand = ([a, b], [c, d]) => quadratic(a * c, a * d + b * c, b * d);
const rootsOf = (L, a, b, c) => {
  if (Math.abs(a) < 1e-12) { if (Math.abs(b) < 1e-12) L.cannot(T`These expressions do not fix one value of x.`); return [-c / b]; }
  const d = b * b - 4 * a * c;
  if (d < -1e-9) return [];
  const root = Math.sqrt(Math.max(0, d));
  return [(-b + root) / (2 * a), (-b - root) / (2 * a)];
};
def({
  id: "bisector-x", chapter, name: T`Angle bisector: lengths given with x`,
  fields: [
    F("p1", T`{a}{b}: number of x`, 1, { signed: true }), F("q1", T`{a}{b}: number added`, 0, { signed: true }),
    F("p2", T`{a}{c}: number of x`, 1, { signed: true }), F("q2", T`{a}{c}: number added`, 5, { signed: true }),
    F("p3", T`{b}{d}: number of x`, 1, { signed: true }), F("q3", T`{b}{d}: number added`, -2, { signed: true }),
    F("p4", T`{d}{c}: number of x`, 1, { signed: true }), F("q4", T`{d}{c}: number added`, 2, { signed: true }),
    Nm("a", T`Corner that is bisected`, "B"), Nm("b", T`1st end of the opposite side`, "A"), Nm("c", T`2nd end of the opposite side`, "C"), Nm("d", T`Point where the bisector meets it`, "D")
  ],
  build(L, v) {
    const { a: A, b: B, c: C, d: D } = v, keys = ["ab", "ac", "bd", "dc"], name = { ab: A + B, ac: A + C, bd: B + D, dc: D + C };
    const e = [[v.p1, v.q1], [v.p2, v.q2], [v.p3, v.q3], [v.p4, v.q4]], text = e.map(([a, b]) => linear(a, b));
    const [[a1, b1], [a2, b2], [a3, b3], [a4, b4]] = e;
    /* BD × AC = DC × AB */
    const qa = a3 * a2 - a4 * a1, qb = a3 * b2 + b3 * a2 - a4 * b1 - b4 * a1, qc = b3 * b2 - b4 * b1;
    const roots = rootsOf(L, qa, qb, qc);
    const fits = [...new Set(roots.map(x => Math.round(x * 1e9) / 1e9))].filter(x => {
      const l = e.map(([a, b]) => a * x + b);
      return x > 0 && l.every(y => y > 1e-9) && possible(l[0], l[1], l[2] + l[3]);
    });
    if (!fits.length) L.wrong(T`No value of x makes these lengths fit a triangle with this bisector.`);
    if (fits.length > 1) L.cannot(T`Two different values of x fit these lengths, so the question does not fix one.`);
    const x = fits[0], [ab, ac, bd, dc] = e.map(([a, b]) => a * x + b), bc = bd + dc;
    const p = Object.assign(byThree(ab, ac, bc), { bd, bc });
    const pd = bisected(L, v, p, v), { A: pa, B: pb, C: pc } = p;
    equalMarks(L, pa, pb, pc, pd);
    const spots = [["ab", pa, pb, pc], ["ac", pa, pc, pb], ["bd", pb, pd, pa], ["dc", pd, pc, pa]];
    spots.forEach(([key, s, t, away], i) => {
      L.len("l" + key, s, t, text[i], { c: "gold", away });
      if (e[i][0] !== 0) L.len("x" + key, s, t, num([ab, ac, bd, dc][i]), { c: "mint", away, hidden: true });
    });
    const givens = keys.map((k, i) => `${name[k]} = ${text[i]}`).join(", ");
    L.question = [T`In Δ${A + B + C}, seg ${A + D} bisects ∠${B + A + C}, ${B}–${D}–${C}.`, T`If ${givens}, find x.`];
    L.chips = [T`Theorem of an angle bisector of a triangle`];
    L.beat({ kind: "given", title: T`Read the question`, m: [givens], w: T`Each length is written using x.`, hot: ["AD"] });
    L.beat({ kind: "theorem", title: T`Theorem of an angle bisector`, key: true, m: `${name.bd}/${name.dc} = ${name.ab}/${name.ac}`, r: T`theorem of an angle bisector of a triangle`, w: T`The bisector divides the opposite side in the ratio of the other two sides.`, hot: ["AD", "BC"] });
    L.beat({ title: T`Put in the expressions`, m: [`${wrap(text[2])}/${wrap(text[3])} = ${wrap(text[0])}/${wrap(text[1])}`, `${wrap(text[2])} × ${wrap(text[1])} = ${wrap(text[0])} × ${wrap(text[3])}`], w: T`Cross multiply.`, hot: ["lab", "lac", "lbd", "ldc"] });
    const rows = [`${expand(e[2], e[1])} = ${expand(e[0], e[3])}`];
    if (Math.abs(qa) > 1e-12) rows.push(`${quadratic(qa, qb, qc)} = 0`);
    else if (Math.abs(qb - 1) > 1e-12) rows.push(`${quadratic(0, qb, 0)} = ${num(-qc)}`); // the x² terms cancel
    rows.push(`x ${eq(x)}`);
    L.beat({ title: T`Solve for x`, key: true, m: rows, w: T`Only the value that keeps every length positive is taken.`, on: keys.filter((k, i) => e[i][0] !== 0).map(k => "x" + k), off: keys.filter((k, i) => e[i][0] !== 0).map(k => "l" + k), hot: keys.map((k, i) => (e[i][0] !== 0 ? "x" : "l") + k) });
    L.answers.push(`x ${eq(x)}`);
    answerBeat(L, ["AD"]);
    L.check("bisects", angleAt(pa, pb, pd), angleAt(pa, pd, pc), 1e-6);
    L.check("root", bd * ac, dc * ab, 1e-6 * Math.max(1, bd * ac));
  }
});

/* ---------- parallel lines cutting two transversals ---------- */
def({
  id: "intercepts", chapter, name: T`Parallel lines cutting two transversals`,
  fields: [
    S("n", T`Number of parallel lines`, "3", [["3", "3"], ["4", "4"]]),
    S("perp", T`What is given about the lines`, "no", [["no", T`they are parallel`], ["yes", T`each is perpendicular to the first line`]]),
    F("a", T`1st part on the first line`, 15), F("b", T`2nd part on the first line`, 12), F("c", T`3rd part on the first line`, 8, { show: v => v.n === "4" }),
    S("known", T`Given on the second line`, "1", [["total", T`the whole length`], ["0", T`the 1st part`], ["1", T`the 2nd part`], ["2", T`the 3rd part`]]),
    F("g", T`Its length`, 14),
    S("total", T`Also find the whole second line`, "no", [["no", T`no`], ["yes", T`yes`]]),
    Nm("p1", T`1st point, first line`, "A"), Nm("p2", T`2nd point, first line`, "P"), Nm("p3", T`3rd point, first line`, "D"), Nm("p4", T`4th point, first line`, "E", { show: v => v.n === "4" }),
    Nm("q1", T`1st point, second line`, "B"), Nm("q2", T`2nd point, second line`, "Q"), Nm("q3", T`3rd point, second line`, "C"), Nm("q4", T`4th point, second line`, "F", { show: v => v.n === "4" })
  ],
  build(L, v) {
    const n = +v.n, parts = n === 4 ? [v.a, v.b, v.c] : [v.a, v.b];
    const P = [v.p1, v.p2, v.p3, v.p4].slice(0, n), Q = [v.q1, v.q2, v.q3, v.q4].slice(0, n);
    if (v.known === "2" && n === 3) L.wrong(T`With three parallel lines there are only two parts.`);
    const total = parts.reduce((s, x) => s + x, 0), k = v.known === "total" ? v.g / total : v.g / parts[+v.known];
    const other = parts.map(x => x * k), whole2 = total * k;
    const perp = v.perp === "yes";
    if (perp && k < 1 - 1e-9) L.wrong(T`${Q[0] + Q[n - 1]} cannot be shorter than ${P[0] + P[n - 1]}.`);
    /* the lines are horizontal; a longer transversal leans more */
    const shownK = perp ? clamp(k, 1, 1.55) : clamp(k, 0.65, 1.55), heights = [0];
    const tall = 4.4;
    for (const x of parts) heights.push(heights[heights.length - 1] + Math.max(x / total, 0.14));
    const sum = heights[heights.length - 1], ys = heights.map(h => tall * (1 - h / sum));
    const even = parts.every((x, i) => near((heights[i + 1] - heights[i]) / sum, x / total));
    L.notToScale = !even || !near(shownK, k);
    const s1 = perp ? 1 : 0.98 * Math.min(1, shownK), s2 = s1 / shownK, lean = s => Math.sqrt(Math.max(0, 1 - s * s)) / s;
    const t1 = lean(s1) * tall, t2 = lean(s2) * tall;
    const x1 = y => t1 * (y / tall), x2 = y => 3 + t1 + t2 * (1 - y / tall);
    const A = ys.map(y => [x1(y), y]), B = ys.map(y => [x2(y), y]);
    ys.forEach((y, i) => { L.seg("h" + i, [A[i][0] - 0.7, y], [B[i][0] + 0.7, y], { c: "blue" }); });
    L.seg("T1", A[0], A[n - 1]); L.seg("T2", B[0], B[n - 1]);
    for (let i = 0; i < n; i++) { L.pt(P[i], A[i]); L.pt(Q[i], B[i]); }
    if (perp) A.forEach((p, i) => L.right("r" + i, p, A[i ? i - 1 : 1], B[i]));
    const n1 = parts.map((_, i) => P[i] + P[i + 1]), n2 = parts.map((_, i) => Q[i] + Q[i + 1]), all1 = P[0] + P[n - 1], all2 = Q[0] + Q[n - 1];
    const keys = ["a", "b", "c"];
    parts.forEach((_, i) => L.len("l" + i, A[i], A[i + 1], val(v, keys[i]), { c: "gold", away: B[i] }));
    const unknown = [];
    parts.forEach((_, i) => {
      if (v.known !== "total" && +v.known === i) return L.len("m" + i, B[i], B[i + 1], val(v, "g"), { c: "gold", away: A[i] });
      unknown.push(i);
      L.len("q" + i, B[i], B[i + 1], "?", { c: "coral", away: A[i] });
      L.len("x" + i, B[i], B[i + 1], num(other[i]), { c: "mint", away: A[i], hidden: true });
    });
    const lines = P.map((p, i) => p + Q[i]).join(" ∥ ");
    const givens = [...parts.map((_, i) => `${n1[i]} = ${val(v, keys[i])}`), v.known === "total" ? `${all2} = ${val(v, "g")}` : `${n2[+v.known]} = ${val(v, "g")}`].join(", ");
    const whole = v.total === "yes" && v.known !== "total";
    const wanted = [...unknown.map(i => n2[i]), ...(whole ? [all2] : [])].join(", ");
    const each = P.map((p, i) => p + Q[i]).join(", ");
    L.question = [perp ? T`In the figure, ${each} are perpendicular to line ${all1}.` : T`In the figure, line ${lines}.`, T`If ${givens}, find ${wanted}.`];
    L.chips = [T`Property of three parallel lines and their transversals`];
    L.beat({ kind: "given", title: T`Read the question`, m: [`${lines}`, givens], w: T`The parallel lines cut both slanting lines.`, hot: ys.map((_, i) => "h" + i) });
    if (perp) L.beat({ title: T`Lines perpendicular to one line are parallel`, m: [`${lines}`], r: T`each makes 90° with line ${all1}`, w: T`So parallel lines cut the two lines ${all1} and ${all2}.`, hot: ys.map((_, i) => "h" + i) });
    L.beat({ kind: "theorem", title: T`Parallel lines cut transversals in the same ratio`, key: true, m: n1.map((s, i) => `${s}/${n2[i]}`).join(" = ") + (v.known === "total" ? ` = ${all1}/${all2}` : ""), r: T`property of parallel lines and transversals`, w: T`Each part on one line matches the part between the same two parallels on the other.`, hot: ["T1", "T2"] });
    const base1 = v.known === "total" ? total : parts[+v.known], base2 = v.g;
    if (v.known === "total") {
      L.beat({ title: T`The whole length`, m: [`${all1} = ${parts.map((_, i) => val(v, keys[i])).join(" + ")} = ${num(total)}`], w: T`Add the parts on the first line.`, hot: ["T1"] });
    }
    for (const i of unknown) {
      L.beat({ title: T`Find ${n2[i]}`, m: [`${val(v, keys[i])}/${n2[i]} = ${num(base1)}/${num(base2)}`, `${n2[i]} = (${val(v, keys[i])} × ${num(base2)})/${num(base1)}`, `${n2[i]} ${eq(other[i])}`], w: T`Cross multiply.`, on: ["x" + i], off: ["q" + i], hot: ["x" + i] });
      L.answers.push(`${n2[i]} ${eq(other[i])} cm`);
    }
    if (whole) {
      L.beat({ title: T`Find ${all2}`, m: [`${all2} = ${n2.join(" + ")}`, `= ${other.map(num).join(" + ")}`, `${all2} ${eq(whole2)}`], w: T`Add the parts of the second line.`, hot: ["T2"] });
      L.answers.push(`${all2} ${eq(whole2)} cm`);
    }
    answerBeat(L, unknown.map(i => "x" + i));
    if (!L.notToScale) parts.forEach((x, i) => L.check("part " + (i + 1), dist(B[i], B[i + 1]) / dist(A[i], A[i + 1]), k));
    L.check("whole", other.reduce((s, x) => s + x, 0), whole2);
  }
});

/* ---------- shadows ---------- */
def({
  id: "shadows", chapter, name: T`Heights and shadows at the same time`,
  fields: [F("h1", T`Height of the first object`, 8), F("s1", T`Its shadow`, 4), S("find", T`Find for the second object`, "h", [["h", T`its height`], ["s", T`its shadow`]]),
    F("h2", T`Height of the second object`, 12, { show: v => v.find === "s" }), F("s2", T`Shadow of the second object`, 6, { show: v => v.find === "h" })],
  build(L, v) {
    const k = v.h1 / v.s1, h2 = v.find === "h" ? v.s2 * k : v.h2, s2 = v.find === "s" ? v.h2 / k : v.s2;
    const shownK = clamp(k, 0.5, 2.4), big = Math.max(v.h1, h2), H = [v.h1, h2].map(h => 3.6 * Math.max(h / big, 0.4)), W = H.map(h => h / shownK);
    L.notToScale = !near(shownK, k) || !near(H[0] / H[1], v.h1 / h2);
    const base = [0, W[0] + 1.6], pts = [0, 1].map(i => ({ foot: [base[i], 0], top: [base[i], H[i]], tip: [base[i] + W[i], 0] }));
    const names = [["P", "Q", "R"], ["A", "B", "C"]];
    pts.forEach((p, i) => {
      const [a, b, c] = names[i];
      L.poly("t" + i, [p.top, p.foot, p.tip], { c: i ? "violet" : "blue", hidden: true });
      L.seg("pole" + i, p.foot, p.top, { c: "gold" }); L.seg("shade" + i, p.foot, p.tip); L.seg("ray" + i, p.top, p.tip, { c: "helper", dash: true });
      L.right("r" + i, p.foot, p.top, p.tip);
      L.pt(a, p.top); L.pt(b, p.foot); L.pt(c, p.tip);
      L.ang("s" + i, p.tip, p.foot, p.top, "", { c: "coral", hidden: true });
    });
    const known = v.find === "h" ? "s2" : "h2";
    L.len("lh1", pts[0].foot, pts[0].top, val(v, "h1"), { c: "gold", away: pts[0].tip }); L.len("ls1", pts[0].foot, pts[0].tip, val(v, "s1"), { c: "gold", away: pts[0].top });
    const seg = i => (i === "h" ? [pts[1].foot, pts[1].top, pts[1].tip] : [pts[1].foot, pts[1].tip, pts[1].top]);
    const [kp, kq, ka] = seg(v.find === "h" ? "s" : "h"), [fp, fq, fa] = seg(v.find);
    L.len("lk", kp, kq, val(v, known), { c: "gold", away: ka });
    L.len("lq", fp, fq, "?", { c: "coral", away: fa });
    L.len("lx", fp, fq, num(v.find === "h" ? h2 : s2), { c: "mint", away: fa, hidden: true });
    L.question = v.find === "h"
      ? [T`A vertical pole ${val(v, "h1")} m high casts a shadow ${val(v, "s1")} m long.`, T`At the same time a tower casts a shadow ${val(v, "s2")} m long. Find the height of the tower.`]
      : [T`A vertical pole ${val(v, "h1")} m high casts a shadow ${val(v, "s1")} m long.`, T`At the same time, find the length of the shadow of a pole ${val(v, "h2")} m high.`];
    L.chips = [T`AA test of similarity`];
    L.beat({ kind: "given", title: T`Draw both objects`, m: [`PQ = ${val(v, "h1")} m, QR = ${val(v, "s1")} m`, v.find === "h" ? `BC = ${val(v, "s2")} m, AB = ?` : `AB = ${val(v, "h2")} m, BC = ?`], w: T`P Q is the first object and Q R its shadow. A B is the second, with shadow B C.`, hot: ["pole0", "pole1"] });
    L.beat({ title: T`The sun's rays make equal angles`, m: [`∠PQR ≅ ∠ABC`, `∠PRQ ≅ ∠ACB`], r: T`each 90°; the sun's rays are parallel`, w: T`At the same time the sun makes the same angle with the ground.`, on: ["s0", "s1", "t0", "t1"], hot: ["ray0", "ray1", "s0", "s1"] });
    L.beat({ kind: "theorem", title: T`So the triangles are similar`, key: true, m: [`ΔPQR ~ ΔABC`, `PQ/AB = QR/BC`], r: T`AA test; corresponding sides of similar triangles`, w: T`Heights are in the same ratio as shadows.`, hot: ["t0", "t1"] });
    const rows = v.find === "h" ? [`${val(v, "h1")}/AB = ${val(v, "s1")}/${val(v, "s2")}`, `AB = (${val(v, "h1")} × ${val(v, "s2")})/${val(v, "s1")}`, `AB ${eq(h2)} m`] : [`${val(v, "h1")}/${val(v, "h2")} = ${val(v, "s1")}/BC`, `BC = (${val(v, "s1")} × ${val(v, "h2")})/${val(v, "h1")}`, `BC ${eq(s2)} m`];
    L.beat({ title: T`Put in the values`, m: rows, w: T`Cross multiply.`, on: ["lx"], off: ["lq"], hot: ["lx"] });
    L.answers.push(v.find === "h" ? T`Height ${sg(h2)} ${num(h2)} m` : T`Shadow ${sg(s2)} ${num(s2)} m`);
    answerBeat(L, ["lx"]);
    if (!L.notToScale) L.check("similar", dist(pts[0].foot, pts[0].top) / dist(pts[1].foot, pts[1].top), dist(pts[0].foot, pts[0].tip) / dist(pts[1].foot, pts[1].tip));
    L.check("sun", angleAt(pts[0].tip, pts[0].foot, pts[0].top), angleAt(pts[1].tip, pts[1].foot, pts[1].top), 1e-6);
  }
});

/* ---------- a line parallel to the base: the small triangle is similar ---------- */
def({
  id: "parallel-sides", chapter, name: T`A line parallel to the base: find its length or the base`,
  fields: [
    F("m", T`Part of the side below the line`, 3), F("n", T`Part of the side next to the corner`, 2),
    S("find", T`Find`, "base", [["base", "{a}{c}"], ["line", "{x}{y}"]]),
    F("len", T`Length of the other one`, 9),
    Nm("a", T`1st end of the base`, "A"), Nm("b", T`Top corner`, "B"), Nm("c", T`2nd end of the base`, "C"), Nm("x", T`Point on the 1st side`, "X"), Nm("y", T`Point on the 2nd side`, "Y")
  ],
  build(L, v) {
    const { a: A, b: B, c: C, x: X, y: Y, m, n, find } = v;
    const r = n / (m + n), base = find === "base" ? v.len / r : v.len, line = base * r;
    const shown = clamp(r, 0.25, 0.75);
    L.notToScale = !near(shown, r);
    const pb = [2.3, 4.5], pa = [0, 0], pc = [6.2, 0], px = lerp(pb, pa, shown), py = lerp(pb, pc, shown);
    L.poly("small", [pb, px, py], { c: "mint", hidden: true }); L.poly("whole", [pb, pa, pc], { c: "blue", hidden: true });
    L.seg("AB", pa, pb); L.seg("BC", pb, pc); L.seg("AC", pa, pc); L.seg("XY", px, py, { c: "mint" });
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(X, px); L.pt(Y, py);
    L.len("lm", px, pa, val(v, "m") + "k", { c: "gold", away: pc }); L.len("ln", pb, px, (v.n === 1 ? "" : val(v, "n")) + "k", { c: "gold", away: pc });
    const [gp, gq, ga] = find === "base" ? [px, py, pb] : [pa, pc, pb], [fp, fq, fa] = find === "base" ? [pa, pc, pb] : [px, py, pb];
    const known = find === "base" ? X + Y : A + C, wanted = find === "base" ? A + C : X + Y, answer = find === "base" ? base : line;
    L.len("lk", gp, gq, val(v, "len"), { c: "gold", away: ga });
    L.len("lq", fp, fq, "?", { c: "coral", away: fa });
    L.len("lx", fp, fq, num(answer), { c: "mint", away: fa, hidden: true });
    const split = `${A + X}/${X + B} = ${val(v, "m")}/${val(v, "n")}`;
    L.question = [T`In Δ${A + B + C}, ${A}–${X}–${B}, ${B}–${Y}–${C} and seg ${X + Y} ∥ seg ${A + C}.`, T`If ${split} and ${known} = ${val(v, "len")}, find ${wanted}.`];
    L.chips = [T`AA test of similarity`];
    L.beat({ kind: "given", title: T`Read the question`, m: [`seg ${X + Y} ∥ seg ${A + C}`, split, `${known} = ${val(v, "len")}`], w: T`${X + Y} is parallel to the base.`, hot: ["XY", "AC"] });
    L.beat({ title: T`Compare Δ${B + A + C} and Δ${B + X + Y}`, m: [`∠${B + A + C} ≅ ∠${B + X + Y}`, `∠${A + B + C} ≅ ∠${X + B + Y}`], r: T`corresponding angles; common angle`, w: T`The small triangle has the same angles as the big one.`, on: ["small", "whole"], hot: ["small"] });
    L.beat({ kind: "theorem", title: T`So the triangles are similar`, key: true, m: [`Δ${B + A + C} ~ Δ${B + X + Y}`, `${B + A}/${B + X} = ${A + C}/${X + Y}`], r: T`AA test; corresponding sides of similar triangles`, w: T`Corresponding sides are in the same ratio.`, hot: ["small", "whole"] });
    L.beat({ title: T`The ratio of the sides`, m: [`${A + X} = ${val(v, "m")}k, ${X + B} = ${v.n === 1 ? "" : val(v, "n")}k`, `${B + A} = ${num(m + n)}k`, `${B + A}/${B + X} = ${frac(m + n, n)}`], w: T`Add the two parts to get the whole side.`, hot: ["lm", "ln"] });
    L.beat({ title: T`Put in the values`, m: find === "base" ? [`${frac(m + n, n)} = ${A + C}/${val(v, "len")}`, `${A + C} = ${val(v, "len")} × ${frac(m + n, n)}`, `${A + C} ${eq(base)}`] : [`${frac(m + n, n)} = ${val(v, "len")}/${X + Y}`, `${X + Y} = ${val(v, "len")} × ${frac(n, m + n)}`, `${X + Y} ${eq(line)}`], w: T`Cross multiply.`, on: ["lx"], off: ["lq"], hot: ["lx"] });
    L.answers.push(`${wanted} ${eq(answer)} cm`);
    answerBeat(L, ["lx"]);
    if (!L.notToScale) L.check("ratio", dist(px, py) / dist(pa, pc), r);
  }
});

/* ---------- diagonals of a trapezium ---------- */
def({
  id: "trapezium-diagonals", chapter, name: T`Diagonals of a trapezium`,
  fields: [
    S("diag", T`The parts given are on diagonal`, "BD", [["BD", "{b}{d}"], ["AC", "{a}{c}"]]),
    S("find", T`Find`, "top", [["top", T`the part next to {d}{c}`], ["bottom", T`the part next to {a}{b}`], ["ab", "{a}{b}"], ["dc", "{d}{c}"]]),
    F("ab", T`Length {a}{b}`, 20, { show: v => v.find !== "ab" }), F("dc", T`Length {d}{c}`, 6, { show: v => v.find !== "dc" }),
    F("bottom", T`Part of the diagonal next to {a}{b}`, 15, { show: v => v.find !== "bottom" }), F("top", T`Part of the diagonal next to {d}{c}`, 4.5, { show: v => v.find !== "top" }),
    Nm("a", T`Corner`, "A"), Nm("b", T`Corner`, "B"), Nm("c", T`Corner`, "C"), Nm("d", T`Corner`, "D"), Nm("o", T`Where the diagonals meet`, "O")
  ],
  build(L, v) {
    const { a: A, b: B, c: C, d: D, o: O, find, diag } = v;
    let { ab, dc, top, bottom } = v;
    if (find === "top") top = bottom * dc / ab;
    if (find === "bottom") bottom = top * ab / dc;
    if (find === "ab") ab = dc * bottom / top;
    if (find === "dc") dc = ab * top / bottom;
    /* AB below, DC above, parallel; the diagonals cross in the ratio AB : DC */
    const k = clamp(dc / ab, 0.3, 1.6), wb = 5.8 / Math.max(1, k), wt = wb * k, h = 3.8;
    L.notToScale = !near(k, dc / ab);
    const pa = [0, 0], pb = [wb, 0], pd = [(wb - wt) / 2 - 0.35, h], pc = [pd[0] + wt, h];
    const po = cut(pa, pc, pb, pd);
    L.poly("low", [pa, po, pb], { c: "blue", hidden: true }); L.poly("high", [pc, po, pd], { c: "mint", hidden: true });
    L.seg("AB", pa, pb); L.seg("BC", pb, pc); L.seg("CD", pc, pd); L.seg("DA", pd, pa); L.seg("AC", pa, pc, { c: "gold" }); L.seg("BD", pb, pd, { c: "gold" });
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(D, pd);
    /* the letter goes on the side away from the short part's number */
    L.pt(O, po, { toward: [po[0] + (diag === "BD" ? 1 : -1), po[1]] });
    const low = diag === "BD" ? O + B : O + A, high = diag === "BD" ? O + D : O + C;
    const lowEnd = diag === "BD" ? pb : pa, highEnd = diag === "BD" ? pd : pc;
    const at = { ab: [pa, pb, pc, A + B], dc: [pd, pc, pa, D + C], bottom: [po, lowEnd, diag === "BD" ? pa : pb, low], top: [po, highEnd, diag === "BD" ? pc : pd, high] };
    const x = { ab, dc, top, bottom };
    const given = ["ab", "dc", "bottom", "top"].filter(key => key !== find);
    /* the part next to the short side has little room, so its number stays close to its own line */
    const tight = key => key === "top" ? 0.9 : 1;
    for (const key of given) { const [s, t, away] = at[key]; L.len("l" + key, s, t, val(v, key), { c: "gold", away, off: tight(key) }); }
    const [fp, fq, fa, fname] = at[find];
    L.len("lq", fp, fq, "?", { c: "coral", away: fa, off: tight(find) });
    L.len("lx", fp, fq, num(x[find]), { c: "mint", away: fa, off: tight(find), hidden: true });
    const givens = given.map(key => `${at[key][3]} = ${val(v, key)}`).join(", ");
    L.question = [T`In trapezium ${A + B + C + D}, side ${A + B} ∥ side ${D + C}. Diagonals ${A + C} and ${B + D} intersect at ${O}.`, T`If ${givens}, find ${fname}.`];
    L.chips = [T`AA test of similarity`];
    L.beat({ kind: "given", title: T`Read the question`, m: [`${A + B} ∥ ${D + C}`, givens], w: T`The diagonals cross at ${O}.`, hot: ["AB", "CD"] });
    L.beat({ title: T`Compare Δ${A + O + B} and Δ${C + O + D}`, m: [`∠${A + O + B} ≅ ∠${C + O + D}`, `∠${O + A + B} ≅ ∠${O + C + D}`], r: T`vertically opposite angles; alternate angles`, w: T`The triangles above and below ${O} have equal angles.`, on: ["low", "high"], hot: ["low", "high"] });
    L.beat({ kind: "theorem", title: T`So the triangles are similar`, key: true, m: [`Δ${A + O + B} ~ Δ${C + O + D}`, `${O + A}/${O + C} = ${O + B}/${O + D} = ${A + B}/${D + C}`], r: T`AA test; corresponding sides of similar triangles`, w: T`Each diagonal is cut in the ratio of the parallel sides.`, hot: ["low", "high"] });
    const rows = find === "top" ? [`${val(v, "bottom")}/${high} = ${val(v, "ab")}/${val(v, "dc")}`, `${high} = (${val(v, "bottom")} × ${val(v, "dc")})/${val(v, "ab")}`]
      : find === "bottom" ? [`${low}/${val(v, "top")} = ${val(v, "ab")}/${val(v, "dc")}`, `${low} = (${val(v, "top")} × ${val(v, "ab")})/${val(v, "dc")}`]
        : find === "ab" ? [`${val(v, "bottom")}/${val(v, "top")} = ${A + B}/${val(v, "dc")}`, `${A + B} = (${val(v, "dc")} × ${val(v, "bottom")})/${val(v, "top")}`]
          : [`${val(v, "bottom")}/${val(v, "top")} = ${val(v, "ab")}/${D + C}`, `${D + C} = (${val(v, "ab")} × ${val(v, "top")})/${val(v, "bottom")}`];
    L.beat({ title: T`Put in the values`, m: [...rows, `${fname} ${eq(x[find])}`], w: T`Cross multiply.`, on: ["lx"], off: ["lq"], hot: ["lx"] });
    L.answers.push(`${fname} ${eq(x[find])} cm`);
    answerBeat(L, ["lx"]);
    if (!L.notToScale) L.check("diagonal ratio", dist(po, pb) / dist(po, pd), ab / dc);
  }
});

/* ---------- the bisectors of a triangle ---------- */
def({
  id: "incentre-ratio", chapter, name: T`Bisectors of two angles: the ratio on the third bisector`,
  fields: [F("ab", T`Length {a}{b}`, 5), F("ac", T`Length {a}{c}`, 4), F("bc", T`Length {b}{c}`, 6),
    Nm("a", T`Top corner`, "A"), Nm("b", T`1st end of the base`, "B"), Nm("c", T`2nd end of the base`, "C"), Nm("x", T`Where the bisectors meet`, "X"), Nm("y", T`Point on the base`, "Y")],
  build(L, v) {
    const { a: A, b: B, c: C, x: X, y: Y, ab, ac, bc } = v;
    if (!possible(ab, ac, bc)) L.wrong(NOT_A_TRIANGLE());
    const { A: pa, B: pb, C: pc } = byThree(ab, ac, bc);
    const by = bc * ab / (ab + ac), py = lerp(pb, pc, by / bc);
    const px = [0, 1].map(i => (bc * pa[i] + ac * pb[i] + ab * pc[i]) / (ab + ac + bc));
    L.seg("AB", pa, pb); L.seg("AC", pa, pc); L.seg("BC", pb, pc);
    L.seg("BX", pb, px, { c: "mint" }); L.seg("CX", pc, px, { c: "mint" }); L.seg("AY", pa, py, { c: "gold" });
    L.ang("b1", pb, pc, px, "", { c: "coral", r: 0.5 }); L.ang("b2", pb, px, pa, "", { c: "coral", r: 0.62 });
    L.ang("c1", pc, px, pb, "", { c: "violet", r: 0.5 }); L.ang("c2", pc, pa, px, "", { c: "violet", r: 0.62 });
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(X, px); L.pt(Y, py);
    L.len("lab", pa, pb, val(v, "ab"), { c: "gold", away: pc }); L.len("lac", pa, pc, val(v, "ac"), { c: "gold", away: pb }); L.len("lbc", pb, pc, val(v, "bc"), { c: "gold", away: pa });
    const givens = `${A + B} = ${val(v, "ab")}, ${A + C} = ${val(v, "ac")}, ${B + C} = ${val(v, "bc")}`;
    L.question = [T`In Δ${A + B + C}, the bisectors of ∠${B} and ∠${C} intersect each other at ${X}. Line ${A + X} intersects side ${B + C} at ${Y}.`, T`If ${givens}, find ${A + X}/${X + Y}.`];
    L.chips = [T`Theorem of an angle bisector of a triangle`];
    L.beat({ kind: "given", title: T`Read the question`, m: [givens, `${B + X}, ${C + X}: ${T`bisectors`}`], w: T`The two bisectors meet at ${X}.`, hot: ["BX", "CX"] });
    L.beat({ title: T`In Δ${A + B + Y}`, key: true, m: `${A + X}/${X + Y} = ${A + B}/${B + Y}`, r: T`${B + X} bisects ∠${A + B + Y}`, w: T`Use the angle bisector theorem in the triangle on the left.`, hot: ["BX", "lab"] });
    L.beat({ title: T`In Δ${A + C + Y}`, key: true, m: `${A + X}/${X + Y} = ${A + C}/${C + Y}`, r: T`${C + X} bisects ∠${A + C + Y}`, w: T`The same theorem in the triangle on the right.`, hot: ["CX", "lac"] });
    L.beat({ kind: "theorem", title: T`Add the equal ratios`, key: true, m: [`${A + X}/${X + Y} = ${A + B}/${B + Y} = ${A + C}/${C + Y}`, `= (${A + B} + ${A + C})/(${B + Y} + ${C + Y})`, `= (${A + B} + ${A + C})/${B + C}`], r: T`theorem of equal ratios`, w: T`Equal ratios stay equal when the tops and the bottoms are added.`, hot: ["AY"] });
    L.beat({ title: T`Put in the values`, m: [`${A + X}/${X + Y} = (${val(v, "ab")} + ${val(v, "ac")})/${val(v, "bc")}`, `= ${frac(ab + ac, bc)}`], w: T`Add and simplify.`, hot: ["lab", "lac", "lbc"] });
    L.answers.push(`${A + X}/${X + Y} = ${frac(ab + ac, bc)}`);
    answerBeat(L, ["AY"]);
    L.check("ratio", dist(pa, px) / dist(px, py), (ab + ac) / bc);
    L.check("bisects B", angleAt(pb, pc, px), angleAt(pb, px, pa), 1e-6);
  }
});
})(this);
