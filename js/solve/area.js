/* Similarity chapter, ratios of areas: two triangles by base and height, a base cut at a point,
   two heights of one triangle, triangles on one base or between parallels, and the theorem of
   areas of similar triangles. Every figure is drawn from the numbers and then measured. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const K = node ? require("./core.js") : g.Solve, I = node ? require("../i18n.js") : g.I18N, T = I.T;
const { def, F, S, Nm } = K;
const { num, round, near, sg, ratio, frac, surd } = K.m;
const { add, sub, mul, dist, unit, mid, lerp, angleAt, foot } = K.v;
const chapter = "similarity";

const val = (v, k) => (v.text && v.text[k]) || num(v[k]);
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
/* "3 : 4" */
const colon = (a, b) => ratio(a, b).map(num).join(" : ");
/* "A(Δ1)/A(Δ2) = 3/4" */
const over = (a, b) => `A(Δ${a})/A(Δ${b})`;
const area = p => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
const answerBeat = (L, hot) => L.beat({ kind: "answer", head: T`Answer`, title: T`Answers`, m: [...L.answers], key: true, w: T`These are the final answers.`, hot });
/* two numbers drawn so that the larger is "size" long and the smaller never too small to see */
function pair(a, b, size, least = 0.45) {
  const big = Math.max(a, b), k = size / big;
  const out = [a, b].map(x => Math.max(x * k, size * least));
  return { a: out[0], b: out[1], odd: !near(out[0] / out[1], a / b) };
}

/* ---------- two triangles, each with a base and a height ---------- */
def({
  id: "ratio-areas", chapter, name: T`Ratio of areas of two triangles (bases and heights)`,
  fields: [F("b1", T`Base of the first triangle`, 9), F("h1", T`Height of the first triangle`, 5), F("b2", T`Base of the second triangle`, 10), F("h2", T`Height of the second triangle`, 6),
    Nm("one", T`First triangle`, "ABC"), Nm("two", T`Second triangle`, "PQR")],
  build(L, v) {
    const { one, two } = v, p1 = v.b1 * v.h1, p2 = v.b2 * v.h2;
    const wide = pair(v.b1, v.b2, 4, 0.4), tall = pair(v.h1, v.h2, 3.4, 0.35);
    L.notToScale = wide.odd || tall.odd;
    const make = (names, x, b, h) => {
      const B = [x, 0], C = [x + b, 0], A = [x + b * 0.34, h], D = [A[0], 0];
      const [a, bb, c] = [...names];
      L.poly("t" + names, [A, B, C], { c: x ? "violet" : "blue" });
      L.seg("h" + names, A, D, { c: "helper", dash: true }); L.right("r" + names, D, A, C);
      L.pt(a, A); L.pt(bb, B); L.pt(c, C);
      return { A, B, C, D };
    };
    const P = make(one, 0, wide.a, tall.a), Q = make(two, wide.a + 1.6, wide.b, tall.b);
    L.len("lb1", P.B, P.C, val(v, "b1"), { c: "gold", away: P.A }); L.len("lh1", P.A, P.D, val(v, "h1"), { c: "gold", away: P.B });
    L.len("lb2", Q.B, Q.C, val(v, "b2"), { c: "gold", away: Q.A }); L.len("lh2", Q.A, Q.D, val(v, "h2"), { c: "gold", away: Q.B });
    L.question = [T`The base of a triangle is ${val(v, "b1")} and its height is ${val(v, "h1")}. The base of another triangle is ${val(v, "b2")} and its height is ${val(v, "h2")}.`, T`Find the ratio of the areas of these triangles.`];
    L.chips = [T`Ratio of areas of two triangles`];
    L.beat({ kind: "given", title: T`Read the question`, m: [T`Δ${one}: base ${val(v, "b1")}, height ${val(v, "h1")}`, T`Δ${two}: base ${val(v, "b2")}, height ${val(v, "h2")}`], w: T`Call the two triangles Δ${one} and Δ${two}.`, hot: ["t" + one, "t" + two] });
    L.beat({ kind: "theorem", title: T`The property of areas`, key: true, m: `${over(one, two)} = (b₁ × h₁)/(b₂ × h₂)`, r: T`area = ½ × base × height`, w: T`The ½ cancels, so the areas are in the ratio of the products of base and height.`, hot: ["lb1", "lh1", "lb2", "lh2"] });
    L.beat({ title: T`Put in the values`, m: [`${over(one, two)} = (${val(v, "b1")} × ${val(v, "h1")})/(${val(v, "b2")} × ${val(v, "h2")})`, `= ${num(p1)}/${num(p2)}`, `= ${frac(p1, p2)}`], w: T`Multiply each base by its height, then simplify.`, hot: ["lb1", "lh1", "lb2", "lh2"] });
    L.answers.push(`${over(one, two)} = ${frac(p1, p2)}`, `A(Δ${one}) : A(Δ${two}) = ${colon(p1, p2)}`);
    answerBeat(L, ["t" + one, "t" + two]);
    if (!L.notToScale) L.check("areas", area([P.A, P.B, P.C]) / area([Q.A, Q.B, Q.C]), p1 / p2);
  }
});

/* ---------- equal heights or equal bases ---------- */
def({
  id: "ratio-equal", chapter, name: T`Triangles with equal heights or equal bases`,
  fields: [
    S("same", T`The two triangles have`, "height", [["height", T`equal heights`], ["base", T`equal bases`]]),
    S("find", T`Find`, "other", [["other", T`the other triangle's base or height`], ["ratio", T`the ratio of their areas`]]),
    F("p", T`Area ratio: first part`, 2, { show: v => v.find === "other" }), F("q", T`Area ratio: second part`, 3, { show: v => v.find === "other" }),
    F("x", T`Base or height of the first triangle`, 6), F("y", T`Base or height of the second triangle`, 9, { show: v => v.find === "ratio" }),
    Nm("one", T`First triangle`, "ABC"), Nm("two", T`Second triangle`, "PQR")
  ],
  build(L, v) {
    const heights = v.same === "height", { one, two } = v, word = heights ? T`base` : T`height`, shared = heights ? T`height` : T`base`;
    const x = v.x, y = v.find === "ratio" ? v.y : v.x * v.q / v.p;
    const vary = pair(x, y, heights ? 4.2 : 3.6, 0.35);
    L.notToScale = vary.odd;
    const make = (names, at, b, h) => {
      const B = [at, 0], C = [at + b, 0], A = [at + b * 0.34, h], D = [A[0], 0];
      L.poly("t" + names, [A, B, C], { c: at ? "violet" : "blue" });
      L.seg("h" + names, A, D, { c: "helper", dash: true }); L.right("r" + names, D, A, C);
      [...names].forEach((n, i) => L.pt(n, [A, B, C][i]));
      return { A, B, C, D };
    };
    const P = heights ? make(one, 0, vary.a, 3.2) : make(one, 0, 3.6, vary.a);
    const Q = heights ? make(two, vary.a + 1.6, vary.b, 3.2) : make(two, 5.4, 3.6, vary.b);
    const ends = t => heights ? [t.B, t.C] : [t.A, t.D];
    L.len("l1", ...ends(P), val(v, "x"), { c: "gold", away: heights ? P.A : P.B });
    L.len("l2", ...ends(Q), v.find === "ratio" ? val(v, "y") : "?", { c: v.find === "ratio" ? "gold" : "coral", away: heights ? Q.A : Q.B });
    L.len("l3", ...ends(Q), num(y), { c: "mint", away: heights ? Q.A : Q.B, hidden: true });
    const ratioText = v.find === "other" ? `${val(v, "p")} : ${val(v, "q")}` : "";
    L.question = v.find === "other"
      ? [T`The ratio of the areas of two triangles with equal ${shared}s is ${ratioText}.`, heights ? T`If the base of the first triangle is ${val(v, "x")}, find the corresponding base of the second triangle.` : T`If the height of the first triangle is ${val(v, "x")}, find the corresponding height of the second triangle.`]
      : [heights ? T`Two triangles have equal heights. Their bases are ${val(v, "x")} and ${val(v, "y")}.` : T`Two triangles have equal bases. Their heights are ${val(v, "x")} and ${val(v, "y")}.`, T`Find the ratio of their areas.`];
    L.chips = [T`Ratio of areas of two triangles`];
    L.beat({ kind: "given", title: T`Read the question`, m: v.find === "other" ? [`${over(one, two)} = ${val(v, "p")}/${val(v, "q")}`, T`${word} of Δ${one} = ${val(v, "x")}`] : [T`${word} of Δ${one} = ${val(v, "x")}`, T`${word} of Δ${two} = ${val(v, "y")}`], w: T`Both triangles have the same ${shared}.`, hot: ["t" + one, "t" + two] });
    const rule = heights ? `${over(one, two)} = b₁/b₂` : `${over(one, two)} = h₁/h₂`;
    L.beat({ kind: "theorem", title: heights ? T`Equal heights: areas go as the bases` : T`Equal bases: areas go as the heights`, key: true, m: rule, r: heights ? T`triangles with equal heights` : T`triangles with equal bases`, w: T`In area = ½ × base × height, the part that is the same cancels out.`, hot: ["h" + one, "h" + two] });
    if (v.find === "other") {
      L.beat({ title: T`Put in the values`, m: [`${val(v, "p")}/${val(v, "q")} = ${val(v, "x")}/?`, `? = (${val(v, "x")} × ${val(v, "q")})/${val(v, "p")}`, `? ${sg(y)} ${num(y)}`], w: T`Cross multiply to find the missing one.`, on: ["l3"], off: ["l2"], hot: ["l3"] });
      L.answers.push(heights ? T`Base of the second triangle ${sg(y)} ${num(y)} cm` : T`Height of the second triangle ${sg(y)} ${num(y)} cm`);
    } else {
      L.beat({ title: T`Put in the values`, m: [`${over(one, two)} = ${val(v, "x")}/${val(v, "y")}`, `= ${frac(v.x, v.y)}`], w: T`Simplify the fraction.`, hot: ["l1", "l2"] });
      L.answers.push(`${over(one, two)} = ${frac(v.x, v.y)}`, `A(Δ${one}) : A(Δ${two}) = ${colon(v.x, v.y)}`);
    }
    answerBeat(L, ["t" + one, "t" + two]);
    const got = area([P.A, P.B, P.C]) / area([Q.A, Q.B, Q.C]);
    if (!L.notToScale) L.check("areas", got, v.find === "other" ? v.p / v.q : v.x / v.y);
  }
});

/* ---------- a point on one side ---------- */
def({
  id: "split-base", chapter, name: T`A point on the base: ratios of the areas`,
  fields: [
    S("known", T`Lengths given`, "bc", [["bc", "{b}{d} + {b}{c}"], ["dc", "{b}{d} + {d}{c}"]]),
    F("bd", T`Length {b}{d}`, 7), F("bc", T`Length {b}{c}`, 20, { show: v => v.known === "bc" }), F("dc", T`Length {d}{c}`, 13, { show: v => v.known === "dc" }),
    Nm("a", T`Top corner`, "A"), Nm("b", T`1st end of the base`, "B"), Nm("c", T`2nd end of the base`, "C"), Nm("d", T`Point on the base`, "D")
  ],
  build(L, v) {
    const { a: A, b: B, c: C, d: D } = v;
    const bd = v.bd, bc = v.known === "bc" ? v.bc : v.bd + v.dc, dc = bc - bd;
    if (!(dc > 1e-9)) L.wrong(T`${B}${D} must be shorter than ${B}${C}, because ${D} lies between ${B} and ${C}.`);
    const k = clamp(bd / bc, 0.15, 0.85);
    L.notToScale = !near(k, bd / bc);
    /* A stands well to one side of D, so that the height and AD are two clearly different lines */
    const pb = [0, 0], pc = [7, 0], pd = [7 * k, 0], pa = [pd[0] + (k < 0.5 ? 1.8 : -1.8), 4], ph = [pa[0], 0];
    const abd = A + B + D, adc = A + D + C, abc = A + B + C;
    L.poly("t1", [pa, pb, pd], { c: "mint", hidden: true }); L.poly("t2", [pa, pd, pc], { c: "gold", hidden: true }); L.poly("t3", [pa, pb, pc], { c: "blue" });
    L.seg("AB", pa, pb); L.seg("AC", pa, pc); L.seg("BC", pb, pc); L.seg("AD", pa, pd, { c: "mint" });
    L.seg("H", pa, ph, { c: "helper", dash: true, hidden: true }); L.right("rH", ph, pa, pc, { hidden: true });
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(D, pd);
    L.len("lbd", pb, pd, val(v, "bd"), { c: "gold", away: pa });
    L.len("ldc", pd, pc, v.known === "dc" ? val(v, "dc") : num(dc), { c: v.known === "dc" ? "gold" : "mint", away: pa, hidden: v.known !== "dc" });
    const given = v.known === "bc" ? `${B}${D} = ${val(v, "bd")}, ${B}${C} = ${val(v, "bc")}` : `${B}${D} = ${val(v, "bd")}, ${D}${C} = ${val(v, "dc")}`;
    L.question = [T`In Δ${abc}, ${B}–${D}–${C} and ${given}.`, T`Find ${over(abd, adc)}, ${over(abd, abc)} and ${over(adc, abc)}.`];
    L.chips = [T`Triangles with equal heights`];
    L.beat({ kind: "given", title: T`Read the question`, m: [`${B}–${D}–${C}`, given], w: T`${D} is a point on side ${B}${C}.`, hot: ["AD", "BC"] });
    L.beat({ title: v.known === "bc" ? T`Find ${D}${C}` : T`Find ${B}${C}`, m: v.known === "bc" ? [`${D}${C} = ${B}${C} − ${B}${D}`, `= ${val(v, "bc")} − ${val(v, "bd")} = ${num(dc)}`] : [`${B}${C} = ${B}${D} + ${D}${C}`, `= ${val(v, "bd")} + ${val(v, "dc")} = ${num(bc)}`], w: T`The two parts make up the whole side.`, on: ["ldc"], hot: ["lbd", "ldc"] });
    L.beat({ kind: "theorem", title: T`One height for all three`, key: true, m: T`Δ${abd}, Δ${adc} and Δ${abc} have the same height from ${A}.`, r: T`triangles with equal heights`, w: T`So their areas are in the ratio of their bases.`, on: ["H", "rH"], hot: ["H"] });
    for (const [t1, t2, n1, n2, x, y, hot] of [[abd, adc, B + D, D + C, bd, dc, ["t1", "t2"]], [abd, abc, B + D, B + C, bd, bc, ["t1", "t3"]], [adc, abc, D + C, B + C, dc, bc, ["t2", "t3"]]]) {
      L.beat({ title: T`Compare Δ${t1} and Δ${t2}`, m: [`${over(t1, t2)} = ${n1}/${n2}`, `= ${num(x)}/${num(y)} = ${frac(x, y)}`], w: T`Ratio of the areas = ratio of the bases.`, on: hot, off: ["t1", "t2"].filter(t => !hot.includes(t)), hot });
      L.answers.push(`${over(t1, t2)} = ${frac(x, y)}`);
    }
    answerBeat(L, ["t3"]);
    if (!L.notToScale) L.check("areas", area([pa, pb, pd]) / area([pa, pd, pc]), bd / dc);
  }
});

/* ---------- two heights of one triangle ---------- */
def({
  id: "two-heights", chapter, name: T`Two heights of a triangle`,
  fields: [
    S("find", T`Find`, "h2", [["h2", "{v}{t}"], ["h1", "{u}{s}"], ["a", "{v}{w}"], ["b", "{u}{w}"]]),
    S("by", T`Method`, "area", [["area", T`area of the triangle`], ["similar", T`similar triangles (proof)`]]),
    F("a", T`Length {v}{w}`, 6, { show: v => v.find !== "a" }), F("h1", T`Height {u}{s}`, 6, { show: v => v.find !== "h1" }),
    F("b", T`Length {u}{w}`, 12, { show: v => v.find !== "b" }), F("h2", T`Height {v}{t}`, 3, { show: v => v.find !== "h2" }),
    Nm("u", T`Corner of the first height`, "P"), Nm("v", T`Corner of the second height`, "Q"), Nm("w", T`Third corner`, "R"), Nm("s", T`Foot of the first height`, "S"), Nm("t", T`Foot of the second height`, "T")
  ],
  build(L, v) {
    const { u: U, v: V, w: W, s: S_, t: Tn, find } = v;
    const names = { a: V + W, h1: U + S_, b: U + W, h2: V + Tn };
    const x = { a: v.a, h1: v.h1, b: v.b, h2: v.h2 };
    x[find] = find === "h2" ? x.a * x.h1 / x.b : find === "h1" ? x.b * x.h2 / x.a : find === "a" ? x.b * x.h2 / x.h1 : x.a * x.h1 / x.h2;
    const { a, h1, b, h2 } = x, sinW = h1 / b;
    if (sinW > 1 + 1e-9) L.wrong(T`A height cannot be longer than the side it falls from: ${names.h1} must not be more than ${names.b}.`);
    if (h2 / a > 1 + 1e-9) L.wrong(T`A height cannot be longer than the side it falls from: ${names.h2} must not be more than ${names.a}.`);
    /* W at the start, V along the base, U above */
    const angle = Math.asin(Math.min(1, sinW)), shownA = clamp(a / b, 0.5, 1.8), k = 6 / Math.max(1, shownA);
    L.notToScale = !near(shownA, a / b);
    const pw = [0, 0], pv = [shownA * k, 0], pu = [k * Math.cos(angle), k * Math.sin(angle)];
    const ps = foot(pu, pw, pv), pt = foot(pv, pw, pu);
    const big = U + V + W;
    const past = (p, q, r) => ((p[0] - q[0]) * (r[0] - q[0]) + (p[1] - q[1]) * (r[1] - q[1])) / ((r[0] - q[0]) ** 2 + (r[1] - q[1]) ** 2);
    const ks = past(ps, pw, pv), kt = past(pt, pw, pu);
    L.poly("shape", [pu, pv, pw], { c: "blue" });
    L.seg("UV", pu, pv); L.seg("VW", pv, pw); L.seg("WU", pw, pu);
    if (ks > 1.001) L.seg("ex1", pv, ps, { c: "helper", dash: true }); if (ks < -0.001) L.seg("ex1", pw, ps, { c: "helper", dash: true });
    if (kt > 1.001) L.seg("ex2", pu, pt, { c: "helper", dash: true }); if (kt < -0.001) L.seg("ex2", pw, pt, { c: "helper", dash: true });
    L.seg("US", pu, ps, { c: "mint" }); L.seg("VT", pv, pt, { c: "gold" });
    if (!near(angle, Math.PI / 2, 1e-6)) { L.right("rs", ps, pu, pv); L.right("rt", pt, pv, pu); } else L.right("rs", pw, pu, pv);
    L.pt(U, pu); L.pt(V, pv); L.pt(W, pw);
    if (dist(ps, pw) > 1e-6) L.pt(S_, ps); if (dist(pt, pw) > 1e-6) L.pt(Tn, pt);
    const spots = { a: [pv, pw, pu], h1: [pu, ps, pw], b: [pw, pu, pv], h2: [pv, pt, pw] };
    for (const key of ["a", "h1", "b", "h2"]) {
      const [p, q, away] = spots[key];
      if (key === find) { L.len("l" + key, p, q, "?", { c: "coral", away }); L.len("lx", p, q, num(x[key]), { c: "mint", away, hidden: true }); }
      else L.len("l" + key, p, q, val(v, key), { c: "gold", away });
    }
    const givens = ["a", "h1", "b", "h2"].filter(key => key !== find).map(key => `${names[key]} = ${val(v, key)}`).join(", ");
    L.question = [T`In Δ${big}, seg ${names.h1} ⊥ seg ${names.a} and seg ${names.h2} ⊥ seg ${names.b}.`, v.by === "similar" ? T`Prove that Δ${W + S_ + U} ~ Δ${W + Tn + V}. If ${givens}, find ${names[find]}.` : T`If ${givens}, find ${names[find]}.`];
    L.beat({ kind: "given", title: T`Read the question`, m: [`seg ${names.h1} ⊥ seg ${names.a}`, `seg ${names.h2} ⊥ seg ${names.b}`, givens], w: T`Two heights of the same triangle.`, hot: ["US", "VT"] });
    const top = { h2: ["a", "h1", "b"], h1: ["b", "h2", "a"], a: ["b", "h2", "h1"], b: ["a", "h1", "h2"] }[find];
    if (v.by === "similar") {
      const one = W + S_ + U, two = W + Tn + V;
      if (near(angle, Math.PI / 2, 1e-6)) L.cannot(T`Here the two heights fall on the corner ${W} itself, so there are no two small triangles to compare. Choose the area method.`);
      L.chips = [T`AA test of similarity`];
      L.poly("s1", [pw, ps, pu], { c: "mint", hidden: true }); L.poly("s2", [pw, pt, pv], { c: "gold", hidden: true });
      L.ang("w", pw, pv, pu, "", { c: "coral", hidden: true });
      L.beat({ title: T`Compare Δ${one} and Δ${two}`, m: [`∠${W + S_ + U} ≅ ∠${W + Tn + V}`, `∠${S_ + W + U} ≅ ∠${Tn + W + V}`], r: T`each 90°, common angle`, w: T`Each has a right angle, and both use the angle at ${W}.`, on: ["s1", "s2", "w"], hot: ["w"] });
      L.beat({ kind: "theorem", title: T`So the triangles are similar`, key: true, m: `Δ${one} ~ Δ${two}`, r: T`AA test of similarity`, w: T`Two pairs of equal angles are enough to make two triangles similar.`, hot: ["s1", "s2"] });
      L.beat({ title: T`Corresponding sides`, m: `${names.h1}/${names.h2} = ${names.b}/${names.a}`, r: T`corresponding sides of similar triangles`, w: T`${U}${S_} matches ${V}${Tn}, and ${W}${U} matches ${W}${V}.`, hot: ["US", "VT", "WU", "VW"] });
      L.answers.push(`Δ${one} ~ Δ${two}`);
    } else {
      L.chips = [T`Area of a triangle`];
      L.beat({ kind: "theorem", title: T`One area, found in two ways`, key: true, m: [`A(Δ${big}) = ½ × ${names.a} × ${names.h1}`, `A(Δ${big}) = ½ × ${names.b} × ${names.h2}`, `∴ ${names.a} × ${names.h1} = ${names.b} × ${names.h2}`], w: T`Either side may be taken as the base, with its own height.`, on: ["rs"], hot: ["US", "VT"] });
    }
    L.beat({ title: T`Put in the values`, key: true, m: [`${names[find]} = (${val(v, top[0])} × ${val(v, top[1])}) ÷ ${val(v, top[2])}`, `${sg(x[find])} ${num(x[find])}`], w: T`Divide to find the one that is asked.`, on: ["lx"], off: ["l" + find], hot: ["lx"] });
    L.answers.push(`${names[find]} ${sg(x[find])} ${num(x[find])} cm`);
    answerBeat(L, ["lx"]);
    if (!L.notToScale) { L.check("first height", dist(pu, ps) * b / k, h1); L.check("second height", dist(pv, pt) * b / k, h2); }
    L.check("same area", a * h1, b * h2);
  }
});

/* ---------- two triangles on one base ---------- */
def({
  id: "common-base", chapter, name: T`Two triangles on the same base`,
  fields: [
    S("place", T`The perpendiculars stand`, "ends", [["ends", T`at the two ends of the base`], ["apart", T`on opposite sides of the base`]]),
    S("find", T`Find`, "ratio", [["ratio", T`the ratio of the areas`], ["h2", T`the second height`]]),
    F("h1", T`First height`, 4), F("h2", T`Second height`, 8, { show: v => v.find === "ratio" }),
    F("s1", T`Area of the first triangle`, 100, { show: v => v.find === "h2" }), F("s2", T`Area of the second triangle`, 110, { show: v => v.find === "h2" }),
    Nm("x", T`1st end of the base`, "A"), Nm("y", T`2nd end of the base`, "B"), Nm("p", T`Top of the first triangle`, "C"), Nm("r", T`Top of the second triangle`, "D"),
    Nm("m", T`Foot of the first height`, "M", { show: v => v.place === "apart" }), Nm("n", T`Foot of the second height`, "N", { show: v => v.place === "apart" })
  ],
  build(L, v) {
    const { x: X, y: Y, p: P, r: R, m: M, n: N, place, find } = v, ends = place === "ends";
    const h1 = v.h1, h2 = find === "ratio" ? v.h2 : v.h1 * v.s2 / v.s1;
    const tall = pair(h1, h2, 3.4, 0.3);
    L.notToScale = tall.odd;
    const px = [0, 0], py = [6, 0];
    /* ends: heights at X (second) and Y (first), as in "BC ⊥ AB, AD ⊥ AB" */
    const pp = ends ? [6, tall.a] : [2, tall.a], pr = ends ? [0, tall.b] : [4, -tall.b];
    const pm = ends ? py : [pp[0], 0], pn = ends ? px : [pr[0], 0];
    const one = X + Y + P, two = X + Y + R;
    L.poly("t1", [px, py, pp], { c: "blue" }); L.poly("t2", [px, py, pr], { c: "violet" });
    L.seg("XY", px, py); L.seg("h1", pp, pm, { c: "gold" }); L.seg("h2", pr, pn, { c: "gold" });
    L.right("r1", pm, pp, ends ? px : py); L.right("r2", pn, pr, ends ? py : px);
    L.pt(X, px); L.pt(Y, py); L.pt(P, pp); L.pt(R, pr);
    if (!ends) { L.pt(M, pm); L.pt(N, pn); }
    const n1 = ends ? Y + P : P + M, n2 = ends ? X + R : R + N;
    L.len("l1", pp, pm, val(v, "h1"), { c: "gold", away: ends ? px : py });
    L.len("l2", pr, pn, find === "ratio" ? val(v, "h2") : "?", { c: find === "ratio" ? "gold" : "coral", away: ends ? py : px });
    L.len("l3", pr, pn, num(h2), { c: "mint", away: ends ? py : px, hidden: true });
    const stand = T`seg ${n1} ⊥ seg ${X + Y} and seg ${n2} ⊥ seg ${X + Y}`;
    L.question = find === "ratio"
      ? [T`In the figure, ${stand}. ${n1} = ${val(v, "h1")} and ${n2} = ${val(v, "h2")}.`, T`Find ${over(one, two)}.`]
      : [T`In the figure, ${stand}. ${n1} = ${val(v, "h1")}, A(Δ${one}) = ${val(v, "s1")} and A(Δ${two}) = ${val(v, "s2")}.`, T`Find ${n2}.`];
    L.chips = [T`Triangles with equal bases`];
    L.beat({ kind: "given", title: T`Read the question`, m: find === "ratio" ? [`${n1} = ${val(v, "h1")}`, `${n2} = ${val(v, "h2")}`] : [`${n1} = ${val(v, "h1")}`, `A(Δ${one}) = ${val(v, "s1")}`, `A(Δ${two}) = ${val(v, "s2")}`], w: T`Δ${one} and Δ${two} stand on the same base ${X + Y}.`, hot: ["XY"] });
    L.beat({ kind: "theorem", title: T`Same base: areas go as the heights`, key: true, m: `${over(one, two)} = ${n1}/${n2}`, r: T`triangles with equal bases`, w: T`The base ${X + Y} cancels from the two areas.`, hot: ["h1", "h2", "XY"] });
    if (find === "ratio") {
      L.beat({ title: T`Put in the values`, m: [`${over(one, two)} = ${val(v, "h1")}/${val(v, "h2")}`, `= ${frac(h1, h2)}`], w: T`Simplify the fraction.`, hot: ["l1", "l2"] });
      L.answers.push(`${over(one, two)} = ${frac(h1, h2)}`);
    } else {
      L.beat({ title: T`Put in the values`, m: [`${val(v, "s1")}/${val(v, "s2")} = ${val(v, "h1")}/${n2}`, `${n2} = (${val(v, "h1")} × ${val(v, "s2")})/${val(v, "s1")}`, `${n2} ${sg(h2)} ${num(h2)}`], w: T`Cross multiply to find the missing height.`, on: ["l3"], off: ["l2"], hot: ["l3"] });
      L.answers.push(`${n2} ${sg(h2)} ${num(h2)} cm`);
    }
    answerBeat(L, ["t1", "t2"]);
    if (!L.notToScale) L.check("areas", area([px, py, pp]) / area([px, py, pr]), h1 / h2);
  }
});

/* ---------- between two parallels ---------- */
def({
  id: "between-parallels", chapter, name: T`Triangles between parallel lines`,
  fields: [Nm("a", T`First top corner`, "A"), Nm("d", T`Second top corner`, "D"), Nm("b", T`1st end of the base`, "B"), Nm("c", T`2nd end of the base`, "C"), Nm("p", T`Foot of the height`, "P")],
  build(L, v) {
    const { a: A, b: B, c: C, d: D, p: P } = v, one = A + B + C, two = B + C + D;
    const pb = [0, 0], pc = [6, 0], pa = [1.6, 3], pd = [5.2, 3], pp = [1.6, 0], pe = [5.2, 0];
    L.poly("t1", [pa, pb, pc], { c: "blue" }); L.poly("t2", [pd, pb, pc], { c: "violet" });
    L.seg("BC", pb, pc); L.seg("AD", [0.4, 3], [6.4, 3]); L.seg("AB", pa, pb); L.seg("AC", pa, pc); L.seg("DB", pd, pb); L.seg("DC", pd, pc);
    L.seg("AP", pa, pp, { c: "gold" }); L.right("rP", pp, pa, pc);
    L.seg("DE", pd, pe, { c: "helper", dash: true, hidden: true }); L.right("rE", pe, pd, pb, { hidden: true });
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(D, pd); L.pt(P, pp);
    L.question = [T`In the figure, seg ${A + P} ⊥ seg ${B + C} and seg ${A + D} ∥ seg ${B + C}.`, T`Find A(Δ${one}) : A(Δ${two}).`];
    L.chips = [T`Triangles with equal bases and equal heights`];
    L.beat({ kind: "given", title: T`Read the question`, m: [`seg ${A + D} ∥ seg ${B + C}`, `seg ${A + P} ⊥ seg ${B + C}`], w: T`Both triangles stand on ${B + C}, and their tops lie on a line parallel to it.`, hot: ["AD", "BC"] });
    L.beat({ kind: "helper", head: T`Why the heights are equal`, title: T`Draw the other height`, m: T`${A + P} = height from ${D}`, r: T`parallel lines are the same distance apart everywhere`, w: T`The height from ${D} to ${B + C} is as long as ${A + P}.`, on: ["DE", "rE"], hot: ["AP", "DE"] });
    L.beat({ kind: "theorem", title: T`Equal bases and equal heights`, key: true, m: [`${over(one, two)} = (${B + C} × ${A + P})/(${B + C} × ${A + P})`, `= 1/1`], w: T`The same base and the same height give the same area.`, hot: ["t1", "t2"] });
    L.answers.push(`A(Δ${one}) : A(Δ${two}) = 1 : 1`);
    answerBeat(L, ["t1", "t2"]);
    L.check("areas", area([pa, pb, pc]), area([pd, pb, pc]));
  }
});

/* ---------- the textbook figure with PQ ⊥ BC and AD ⊥ BC ---------- */
def({
  id: "ratio-chain", chapter, name: T`Ratios of areas with two perpendiculars (PQ ⊥ BC, AD ⊥ BC)`,
  fields: [Nm("a", T`Top corner`, "A"), Nm("b", T`1st end of the base`, "B"), Nm("c", T`2nd end of the base`, "C"), Nm("d", T`Foot of the long perpendicular`, "D"), Nm("p", T`Point inside`, "P"), Nm("q", T`Foot of the short perpendicular`, "Q")],
  build(L, v) {
    const { a: A, b: B, c: C, d: D, p: P, q: Q } = v;
    const pb = [0, 0], pc = [7, 0], pa = [4.6, 4.4], pd = [4.6, 0], pp = [2.4, 1.8], pq = [2.4, 0];
    L.poly("abc", [pa, pb, pc], { c: "blue", hidden: true }); L.poly("pbc", [pp, pb, pc], { c: "violet", hidden: true });
    L.poly("pqb", [pp, pq, pb], { c: "mint", hidden: true }); L.poly("adc", [pa, pd, pc], { c: "gold", hidden: true }); L.poly("pqc", [pp, pq, pc], { c: "coral", hidden: true });
    L.seg("AB", pa, pb); L.seg("AC", pa, pc); L.seg("BC", pb, pc); L.seg("PB", pp, pb); L.seg("PC", pp, pc);
    L.seg("AD", pa, pd, { c: "gold" }); L.seg("PQ", pp, pq, { c: "gold" });
    L.right("rD", pd, pa, pc); L.right("rQ", pq, pp, pc);
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(D, pd); L.pt(P, pp); L.pt(Q, pq);
    const PQB = P + Q + B, PBC = P + B + C, ABC = A + B + C, ADC = A + D + C, PQC = P + Q + C;
    L.question = [T`In the figure, seg ${P + Q} ⊥ seg ${B + C} and seg ${A + D} ⊥ seg ${B + C}.`, T`Find (1) ${over(PQB, PBC)} (2) ${over(PBC, ABC)} (3) ${over(ABC, ADC)} (4) ${over(ADC, PQC)}.`];
    L.chips = [T`Ratio of areas of two triangles`];
    L.beat({ kind: "given", title: T`Read the figure`, m: [`seg ${P + Q} ⊥ seg ${B + C}`, `seg ${A + D} ⊥ seg ${B + C}`], w: T`Two perpendiculars fall on ${B + C}.`, hot: ["AD", "PQ"] });
    const parts = [
      [PQB, PBC, `${Q + B}/${B + C}`, T`Both have the height ${P + Q} from ${P}, so compare the bases.`, ["pqb", "pbc"]],
      [PBC, ABC, `${P + Q}/${A + D}`, T`Both stand on ${B + C}, so compare the heights.`, ["pbc", "abc"]],
      [ABC, ADC, `${B + C}/${D + C}`, T`Both have the height ${A + D} from ${A}, so compare the bases.`, ["abc", "adc"]],
      [ADC, PQC, `(${D + C} × ${A + D})/(${Q + C} × ${P + Q})`, T`Neither the base nor the height is shared, so compare base × height.`, ["adc", "pqc"]]
    ];
    const all = ["abc", "pbc", "pqb", "adc", "pqc"];
    parts.forEach(([t1, t2, result, w, hot], i) => {
      L.beat({ title: T`Part ${i + 1}: Δ${t1} and Δ${t2}`, key: true, m: `${over(t1, t2)} = ${result}`, w, on: hot, off: all.filter(x => !hot.includes(x)), hot });
      L.answers.push(`${over(t1, t2)} = ${result}`);
    });
    answerBeat(L, ["AD", "PQ"]);
    const d = (p, q) => dist(p, q);
    L.check("first", area([pp, pq, pb]) / area([pp, pb, pc]), d(pq, pb) / d(pb, pc));
    L.check("second", area([pp, pb, pc]) / area([pa, pb, pc]), d(pp, pq) / d(pa, pd));
    L.check("third", area([pa, pb, pc]) / area([pa, pd, pc]), d(pb, pc) / d(pd, pc));
    L.check("fourth", area([pa, pd, pc]) / area([pp, pq, pc]), d(pd, pc) * d(pa, pd) / (d(pq, pc) * d(pp, pq)));
  }
});

/* ---------- areas of similar triangles ---------- */
/* √(p/q) written as a book writes it: 4/5, 1/√2, 3√2/2 */
function rootRatio(p, q) {
  const [a, b] = ratio(p, q);
  if (!Number.isInteger(a) || !Number.isInteger(b) || a > 1e9 || b > 1e9) return num(Math.sqrt(p / q));
  const x = surd(a), y = surd(b);
  const top = x.text, bottom = y.text;
  return bottom === "1" ? top : `${top}/${bottom}`;
}
/* s × √(p/q) */
function scaledRoot(s, p, q) {
  const x = s * Math.sqrt(p / q), square = s * s * p / q;
  const whole = Math.round(square * 1e6) / 1e6;
  if (near(x, Math.round(x * 1000) / 1000, 1e-10)) return { x, text: num(x), exact: true };
  if (near(whole, Math.round(whole), 1e-9)) return { x, text: surd(Math.round(whole)).text, exact: false };
  return { x, text: num(x), exact: false };
}
const corresponding = { side: T`sides`, altitude: T`altitudes`, median: T`medians`, perimeter: T`perimeters` };
/* two similar triangles of which one is k times the other, drawn side by side; "top" is the
   letter of each name that stands at the top, where an altitude or a median starts */
function twins(L, one, two, k, equilateral, top = 0) {
  const shown = clamp(k, 0.45, 2.2), size = 3.4 / Math.max(1, shown);
  const make = (names, at, s, colour) => {
    const B = [at, 0], C = [at + 1.25 * s, 0], A = equilateral ? [at + 0.625 * s, 0.625 * Math.sqrt(3) * s] : [at + 0.4 * s, 0.95 * s];
    L.poly("t" + names, [A, B, C], { c: colour });
    const corners = [0, 1, 2].map(i => [A, B, C][(i - top + 3) % 3]);
    [...names].forEach((n, i) => L.pt(n, corners[i]));
    return { A, B, C, corners };
  };
  const P = make(one, 0, size, "blue"), Q = make(two, 1.25 * size + 1.3, size * shown, "violet");
  return { P, Q, odd: !near(shown, k) };
}
def({
  id: "area-sides", chapter, name: T`Areas of similar triangles: find the ratio of the areas`,
  fields: [
    S("what", T`Corresponding`, "side", [["side", T`sides`], ["altitude", T`altitudes`], ["median", T`medians`], ["perimeter", T`perimeters`]]),
    F("p", T`First one`, 3), F("q", T`Second one`, 5),
    S("from", T`Drawn from`, "0", [["0", T`the 1st letter`], ["1", T`the 2nd letter`], ["2", T`the 3rd letter`]], { show: v => v.what === "altitude" || v.what === "median" }),
    Nm("one", T`First triangle`, "ABC"), Nm("two", T`Second triangle`, "PQR"),
    Nm("foot1", T`Foot of the first one`, "", { show: () => false }), Nm("foot2", T`Foot of the second one`, "", { show: () => false })
  ],
  build(L, v) {
    const { one, two, p, q, what } = v, word = I.t(corresponding[what]);
    const lined = what === "altitude" || what === "median";
    const { P, Q, odd } = twins(L, one, two, q / p, false, lined ? +v.from : 0);
    L.notToScale = odd;
    const l1 = L.len("l1", P.B, P.C, val(v, "p"), { c: "gold", away: P.A, hidden: what !== "side" }), l2 = L.len("l2", Q.B, Q.C, val(v, "q"), { c: "gold", away: Q.A, hidden: what !== "side" });
    if (what === "altitude" || what === "median") {
      for (const [id, t, key, name] of [["h1", P, "p", v.foot1], ["h2", Q, "q", v.foot2]]) {
        const end = what === "altitude" ? [t.A[0], 0] : mid(t.B, t.C);
        L.seg(id, t.A, end, { c: "gold" });
        if (what === "altitude") L.right("r" + id, end, t.A, t.C);
        if (name) L.pt(name, end);
        L.len("v" + id, t.A, end, val(v, key), { c: "gold", away: t.B });
      }
    } else if (what === "perimeter") {
      for (const [id, t, key] of [["m1", P, "p"], ["m2", Q, "q"]]) L.txt(id, [(t.B[0] + t.C[0]) / 2, -0.75], T`perimeter ${val(v, key)}`, { c: "gold" });
    }
    L.question = [T`Δ${one} ~ Δ${two} and the ratio of their corresponding ${word} is ${val(v, "p")} : ${val(v, "q")}.`, T`Find the ratio of their areas.`];
    L.chips = [T`Theorem of areas of similar triangles`];
    L.beat({ kind: "given", title: T`Read the question`, m: [`Δ${one} ~ Δ${two}`, T`ratio of the ${word} = ${val(v, "p")} : ${val(v, "q")}`], w: T`The two triangles have the same shape.`, hot: ["t" + one, "t" + two] });
    L.beat({ kind: "theorem", title: T`Theorem of areas of similar triangles`, key: true, m: [`${over(one, two)} = ${T`(ratio of corresponding sides)`}²`], r: what === "side" ? T`theorem of areas of similar triangles` : T`corresponding ${word} are in the same ratio as the sides`, w: T`The areas are in the ratio of the squares of the corresponding lengths.`, hot: ["t" + one, "t" + two] });
    L.beat({ title: T`Put in the values`, m: [`${over(one, two)} = (${val(v, "p")}/${val(v, "q")})²`, `= ${num(p * p)}/${num(q * q)}`, ...(frac(p * p, q * q) !== `${num(p * p)}/${num(q * q)}` ? [`= ${frac(p * p, q * q)}`] : [])], w: T`Square both numbers.`, hot: what === "side" ? ["l1", "l2"] : ["t" + one, "t" + two] });
    L.answers.push(`${over(one, two)} = ${frac(p * p, q * q)}`, `A(Δ${one}) : A(Δ${two}) = ${colon(p * p, q * q)}`);
    answerBeat(L, ["t" + one, "t" + two]);
    if (!L.notToScale) L.check("areas", area([P.A, P.B, P.C]) / area([Q.A, Q.B, Q.C]), (p / q) ** 2);
  }
});
def({
  id: "area-find", chapter, name: T`Areas of similar triangles: find a side or an area`,
  fields: [
    S("find", T`Find`, "s2", [["s2", T`side of the second triangle`], ["s1", T`side of the first triangle`], ["a2", T`area of the second triangle`], ["a1", T`area of the first triangle`], ["sides", T`ratio of the sides`]]),
    F("a1", T`Area of the first triangle (or its part of the ratio)`, 225, { show: v => v.find !== "a1" }), F("a2", T`Area of the second triangle (or its part of the ratio)`, 81, { show: v => v.find !== "a2" }),
    F("s1", T`Side of the first triangle`, 20, { show: v => v.find !== "s1" && v.find !== "sides" }), F("s2", T`Corresponding side of the second`, 12, { show: v => v.find !== "s2" && v.find !== "sides" }),
    S("ratioOnly", T`The areas are given`, "no", [["no", T`as areas`], ["yes", T`as a ratio`]]),
    S("shape", T`The triangles are`, "any", [["any", T`any similar triangles`], ["equilateral", T`equilateral`]]),
    S("pair", T`The sides are those joining`, "01", [["01", T`the 1st and 2nd letters`], ["12", T`the 2nd and 3rd letters`], ["02", T`the 1st and 3rd letters`]]),
    Nm("one", T`First triangle`, "ABC"), Nm("two", T`Second triangle`, "PQR")
  ],
  build(L, v) {
    const { one, two, find } = v;
    const i1 = [+v.pair[0], +v.pair[1]], i2 = i1;
    const s1 = one[i1[0]] + one[i1[1]], s2 = two[i1[0]] + two[i1[1]];
    const x = { a1: v.a1, a2: v.a2, s1: v.s1, s2: v.s2 };
    if (find === "a1") x.a1 = v.a2 * (v.s1 / v.s2) ** 2;
    if (find === "a2") x.a2 = v.a1 * (v.s2 / v.s1) ** 2;
    let root = null;
    if (find === "s1") { root = scaledRoot(v.s2, v.a1, v.a2); x.s1 = root.x; }
    if (find === "s2") { root = scaledRoot(v.s1, v.a2, v.a1); x.s2 = root.x; }
    if (find === "sides") { x.s1 = Math.sqrt(v.a1); x.s2 = Math.sqrt(v.a2); }
    const { P, Q, odd } = twins(L, one, two, x.s2 / x.s1, v.shape === "equilateral");
    L.notToScale = odd;
    const ends = (t, pts, i) => [pts[["A", "B", "C"][i[0]]], pts[["A", "B", "C"][i[1]]], pts[["A", "B", "C"][3 - i[0] - i[1]]]];
    const [p1, q1, r1] = ends(one, P, i1), [p2, q2, r2] = ends(two, Q, i2);
    const areaText = k => v.ratioOnly === "yes" ? "" : ` = ${val(v, k)}`;
    const show = (id, a, b, away, key) => {
      if (find === "sides") return;
      if (find === key) { L.len(id, a, b, "?", { c: "coral", away }); L.len("lx", a, b, root ? root.text : num(x[key]), { c: "mint", away, hidden: true }); }
      else L.len(id, a, b, val(v, key), { c: "gold", away });
    };
    show("l1", p1, q1, r1, "s1"); show("l2", p2, q2, r2, "s2");
    const areasSaid = v.ratioOnly === "yes" ? `A(Δ${one}) : A(Δ${two}) = ${val(v, "a1")} : ${val(v, "a2")}` : T`A(Δ${one}) = ${val(v, "a1")} and A(Δ${two}) = ${val(v, "a2")}`;
    L.question = [
      ...(find === "a1" || find === "a2"
        ? [T`Δ${one} ~ Δ${two}, ${s1} = ${val(v, "s1")}, ${s2} = ${val(v, "s2")} and A(Δ${find === "a1" ? two : one}) = ${val(v, find === "a1" ? "a2" : "a1")}.`, T`Find A(Δ${find === "a1" ? one : two}).`]
        : find === "sides" ? [T`Δ${one} ~ Δ${two} and ${areasSaid}.`, T`Find ${s1} : ${s2}.`]
          : [T`Δ${one} ~ Δ${two}, ${areasSaid}.`, T`If ${find === "s1" ? s2 : s1} = ${val(v, find === "s1" ? "s2" : "s1")}, find ${find === "s1" ? s1 : s2}.`])
    ];
    L.chips = [T`Theorem of areas of similar triangles`];
    L.beat({ kind: "given", title: T`Read the question`, m: [`Δ${one} ~ Δ${two}`, ...L.question.slice(0, 1).map(() => find === "a1" || find === "a2" ? `${s1} = ${val(v, "s1")}, ${s2} = ${val(v, "s2")}, A(Δ${find === "a1" ? two : one}) = ${val(v, find === "a1" ? "a2" : "a1")}` : areasSaid)], w: T`${s1} and ${s2} are corresponding sides.`, hot: ["t" + one, "t" + two] });
    L.beat({ kind: "theorem", title: T`Theorem of areas of similar triangles`, key: true, m: `${over(one, two)} = ${s1}²/${s2}²`, r: T`theorem of areas of similar triangles`, w: T`The areas are in the ratio of the squares of corresponding sides.`, hot: ["t" + one, "t" + two] });
    if (find === "sides") {
      L.beat({ title: T`Put in the values`, m: [`${s1}²/${s2}² = ${val(v, "a1")}/${val(v, "a2")}`, ...(frac(v.a1, v.a2) !== `${val(v, "a1")}/${val(v, "a2")}` ? [`= ${frac(v.a1, v.a2)}`] : []), `${s1}/${s2} = ${rootRatio(v.a1, v.a2)}`], w: T`Take the square root of both sides.`, hot: ["t" + one, "t" + two] });
      L.answers.push(`${s1}/${s2} = ${rootRatio(v.a1, v.a2)}`);
    } else if (find === "s1" || find === "s2") {
      const known = find === "s1" ? s2 : s1, unknown = find === "s1" ? s1 : s2, value = val(v, find === "s1" ? "s2" : "s1");
      const [up, down] = find === "s1" ? [v.a1, v.a2] : [v.a2, v.a1];
      L.beat({ title: T`Put in the values`, m: [`${unknown}²/${known}² = ${num(up)}/${num(down)}`, `${unknown}/${known} = ${rootRatio(up, down)}`, `${unknown} = ${value} × ${rootRatio(up, down)}`, `${unknown} ${root.exact || !/^[\d.]+$/.test(root.text) ? "=" : "≈"} ${root.text}`], w: T`Take the square root, then multiply by the known side.`, on: ["lx"], off: ["l" + find.slice(1)], hot: ["lx"] });
      L.answers.push(`${unknown} ${root.exact || !/^[\d.]+$/.test(root.text) ? "=" : "≈"} ${root.text} cm`);
    } else {
      const unknown = find === "a1" ? one : two, knownKey = find === "a1" ? "a2" : "a1";
      const [up, down] = find === "a1" ? [v.s1, v.s2] : [v.s2, v.s1];
      L.beat({ title: T`Put in the values`, m: [`A(Δ${unknown}) = ${val(v, knownKey)} × (${num(up)}/${num(down)})²`, `= ${val(v, knownKey)} × ${frac(up * up, down * down)}`, `${sg(x[find])} ${num(x[find])}`], w: T`Multiply the known area by the square of the ratio of the sides.`, hot: ["l1", "l2"] });
      L.answers.push(`A(Δ${unknown}) ${sg(x[find])} ${num(x[find])} cm²`);
    }
    answerBeat(L, ["t" + one, "t" + two]);
    if (!L.notToScale) L.check("areas", area([P.A, P.B, P.C]) / area([Q.A, Q.B, Q.C]), find === "sides" || root ? v.a1 / v.a2 : (x.s1 / x.s2) ** 2);
  }
});

/* ---------- a line parallel to the base cuts off a small triangle ---------- */
def({
  id: "parallel-area", chapter, name: T`A line parallel to the base: areas of the parts`,
  fields: [
    S("find", T`Find`, "quad", [["quad", T`the quadrilateral below the line`], ["whole", T`the whole triangle`]]),
    F("small", T`Area of the small triangle`, 20), F("m", T`Ratio of the parts of a side: upper part`, 2), F("n", T`Ratio of the parts of a side: lower part`, 1),
    Nm("f", T`Top corner`, "F"), Nm("d", T`1st end of the base`, "D"), Nm("e", T`2nd end of the base`, "E"), Nm("p", T`Point on the 1st side`, "P"), Nm("q", T`Point on the 2nd side`, "Q")
  ],
  build(L, v) {
    const { f: F_, d: D, e: E, p: P, q: Q, find, small, m, n } = v;
    const k = m / (m + n), shown = clamp(k, 0.3, 0.8);
    L.notToScale = !near(k, shown);
    const pf = [2.6, 4.6], pd = [0, 0], pe = [6, 0], pp = lerp(pf, pd, shown), pq = lerp(pf, pe, shown);
    const top = P + Q + F_, whole = D + E + F_, quad = D + P + Q + E;
    const big = small / (k * k), rest = big - small;
    L.poly("tw", [pf, pd, pe], { c: "blue", hidden: true }); L.poly("ts", [pf, pp, pq], { c: "mint" }); L.poly("tq", [pd, pp, pq, pe], { c: "gold", hidden: true });
    L.seg("FD", pf, pd); L.seg("FE", pf, pe); L.seg("DE", pd, pe); L.seg("PQ", pp, pq, { c: "mint" });
    L.pt(F_, pf); L.pt(D, pd); L.pt(E, pe); L.pt(P, pp); L.pt(Q, pq);
    L.len("lfp", pf, pp, val(v, "m") + "k", { c: "gold", away: pe }); L.len("lpd", pp, pd, (v.n === 1 ? "" : val(v, "n")) + "k", { c: "gold", away: pe });
    L.question = [T`In Δ${whole}, seg ${P + Q} ∥ seg ${D + E}, A(Δ${top}) = ${val(v, "small")} and ${P + F_} : ${D + P} = ${val(v, "m")} : ${val(v, "n")}.`, find === "quad" ? T`Find A(□${quad}).` : T`Find A(Δ${whole}).`];
    L.chips = [T`Theorem of areas of similar triangles`, T`AA test of similarity`];
    L.beat({ kind: "given", title: T`Read the question`, m: [`${P + Q} ∥ ${D + E}`, `A(Δ${top}) = ${val(v, "small")}`, `${P + F_}/${D + P} = ${val(v, "m")}/${val(v, "n")}`], w: T`${P + Q} is parallel to the base.`, hot: ["PQ", "DE"] });
    L.beat({ title: T`The two triangles are similar`, m: [`∠${F_ + P + Q} ≅ ∠${F_ + D + E}`, `∠${P + F_ + Q} ≅ ∠${D + F_ + E}`, `Δ${F_ + P + Q} ~ Δ${F_ + D + E}`], r: T`corresponding angles; common angle; AA test`, w: T`A line parallel to the base makes a smaller triangle of the same shape.`, on: ["tw"], hot: ["ts", "tw"] });
    L.beat({ title: T`The ratio of the sides`, m: [`${P + F_} = ${val(v, "m")}k, ${D + P} = ${v.n === 1 ? "" : val(v, "n")}k`, `${F_ + D} = ${D + P} + ${P + F_} = ${num(m + n)}k`, `${F_ + P}/${F_ + D} = ${frac(m, m + n)}`], w: T`Write the two parts with the same letter k.`, hot: ["lfp", "lpd"] });
    L.beat({ kind: "theorem", title: T`Theorem of areas of similar triangles`, key: true, m: [`A(Δ${top})/A(Δ${whole}) = (${F_ + P}/${F_ + D})²`, `${val(v, "small")}/A(Δ${whole}) = ${frac(m * m, (m + n) * (m + n))}`, `A(Δ${whole}) ${sg(big)} ${num(big)}`], w: T`Areas of similar triangles go as the squares of their sides.`, hot: ["ts", "tw"] });
    if (find === "quad") {
      L.beat({ title: T`Take away the small triangle`, key: true, m: [`A(□${quad}) = A(Δ${whole}) − A(Δ${top})`, `= ${num(big)} − ${val(v, "small")}`, `${sg(rest)} ${num(rest)}`], w: T`The quadrilateral is what remains below the line.`, on: ["tq"], off: ["tw"], hot: ["tq"] });
      L.answers.push(`A(□${quad}) ${sg(rest)} ${num(rest)} cm²`);
    } else L.answers.push(`A(Δ${whole}) ${sg(big)} ${num(big)} cm²`);
    answerBeat(L, ["ts"]);
    if (!L.notToScale) L.check("areas", area([pf, pp, pq]) / area([pf, pd, pe]), k * k);
    L.check("parallel", (pq[1] - pp[1]), 0, 1e-6);
  }
});
})(this);
