/* More kinds of questions in every chapter: similar triangles compared by sides, perimeters, altitudes,
   medians and areas; rectangles, poles and isosceles triangles; tangents and chords; area of a
   triangle from its vertices; finding an angle; and a few solids. Figures are drawn from the numbers. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const K = node ? require("./core.js") : g.Solve, T = (node ? require("../i18n.js") : g.I18N).T;
const { def, F, S, Nm, PI } = K;
const { num, sg, near, round, surd, rootOf, gcd, ratio, exact4, fine } = K.m;
const { add, sub, mul, dist, unit, mid, polar, dirOf, foot } = K.v;

const eq = x => `${sg(x)} ${num(x)}`;
const given = (L, m, w, hot) => L.beat({ kind: "given", title: T`Read the question`, m, w, hot: hot || [] });
const step = (L, title, m, w, hot, key) => L.beat({ title, m, w, hot: hot || [], ...(key ? { key: true } : {}) });
const done = L => L.beat({ kind: "answer", head: T`Answer`, title: T`Answers`, m: [...L.answers], key: true, w: T`These are the final answers.` });
const piOf = (L, v, ...lengths) => K.m.pi(v.pi, ...lengths);
/* every drawing is brought to about the same size on the screen */
const fit = (size, ...list) => size / Math.max(...list, 1e-9);
/* the third corner of a triangle standing on (0,0)-(c,0) with sides b from the left and a from the right */
function apex(a, b, c) {
  const x = (b * b + c * c - a * a) / (2 * c);
  return [x, Math.sqrt(Math.max(0, b * b - x * x))];
}
function triangle(L, tag, at, names, pts, o) {
  const [A, B, C] = pts.map(p => add(at, p));
  L.seg(tag + "1", A, B, o); L.seg(tag + "2", B, C, o); L.seg(tag + "3", C, A, o);
  const c = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3];
  [A, B, C].forEach((p, i) => L.pt(names[i], p, { dot: false, away: c }));
  return [A, B, C];
}
/* "√75 = 5√3" as the last value of a side, or the plain number */
const side = (square, u) => rootOf(square, u);

/* ---------- similar triangles: one pair of parts gives another ---------- */
const PARTS = [["side", T`Corresponding side`], ["perimeter", T`Perimeter`], ["altitude", T`Corresponding altitude`], ["median", T`Corresponding median`], ["area", T`Area`]];
const word = p => ({ side: T`side`, perimeter: T`perimeter`, altitude: T`altitude`, median: T`median`, area: T`area` })[p];
def({
  id: "x-sim-scale", chapter: "similarity", name: T`Similar triangles: find a side, perimeter, altitude or area`,
  fields: [
    Nm("one", T`First triangle`, "ABC"), Nm("two", T`Second triangle`, "DEF"),
    S("from", T`Given for both triangles`, "side", PARTS),
    F("p1", T`Its value in the first`, 4), F("p2", T`Its value in the second`, 6),
    S("ask", T`Given for one, asked for the other`, "perimeter", PARTS),
    S("which", T`The given value belongs to`, "first", [["first", T`First triangle`], ["second", T`Second triangle`]]),
    F("known", T`Its value`, 18)
  ],
  build(L, v) {
    const one = v.one, two = v.two, p1 = +v.p1, p2 = +v.p2, known = +v.known, from = v.from, ask = v.ask;
    const first = v.which !== "second", have = first ? one : two, want = first ? two : one;
    const k = from === "area" ? Math.sqrt(p1 / p2) : p1 / p2;             /* first ÷ second, lengths */
    const factor = ask === "area" ? k * k : k;
    const answer = first ? known / factor : known * factor;
    const unitOf = p => p === "area" ? "cm²" : "cm";
    const s = fit(3.2, 1, k, 1 / k), big = Math.min(2.6, Math.max(0.4, k));
    const base = [[0, 2.2], [-0.9, 0], [2.1, 0]];
    const f1 = s * big / Math.max(big, 1) * 0.9, f2 = s / Math.max(big, 1) * 0.9;
    triangle(L, "a", [0, 0], one.split(""), base.map(p => mul(p, f1)), { c: "blue" });
    triangle(L, "b", [2.1 * f1 + 0.9 * f2 + 1.1, 0], two.split(""), base.map(p => mul(p, f2)), { c: "mint" });
    L.notToScale = true;
    const d = (p, t) => p === "area" ? `A(Δ${t})` : `${word(p)} (Δ${t})`;
    L.question = [`Δ${one} ~ Δ${two}. ${d(from, one)} = ${num(p1)} ${unitOf(from)}, ${d(from, two)} = ${num(p2)} ${unitOf(from)}, ${d(ask, have)} = ${num(known)} ${unitOf(ask)}.`, `${T`Find`}: ${d(ask, want)}.`];
    L.chips = [T`Similar triangles`];
    given(L, [`Δ${one} ~ Δ${two}`, `${d(from, one)} = ${num(p1)}`, `${d(from, two)} = ${num(p2)}`, `${d(ask, have)} = ${num(known)}`], T`In similar triangles every pair of matching lengths has the same ratio.`, ["a1", "a2", "a3", "b1", "b2", "b3"]);
    const sideRatio = `${T`ratio of corresponding sides`}`;
    if (from === "area") step(L, T`The ratio of the sides`, [`A(Δ${one}) / A(Δ${two}) = (${sideRatio})²`, `(${sideRatio})² = ${num(p1)}/${num(p2)}`, `${sideRatio} = √(${num(p1)}/${num(p2)}) ${eq(k)}`], T`The ratio of the areas is the square of the ratio of the sides.`, ["a1", "b1"]);
    else step(L, T`The ratio of the sides`, [`${sideRatio} = ${d(from, one)} / ${d(from, two)}`, `= ${num(p1)}/${num(p2)}`, `${eq(k)}`], from === "side" ? T`Δ${one} ~ Δ${two}, so corresponding sides are in proportion.` : T`In similar triangles, perimeters, altitudes and medians are in the same ratio as the sides.`, ["a2", "b2"]);
    const [n1, n2] = ratio(p1, p2), base_ = from === "area" ? `√(${num(p1)}/${num(p2)})` : n1 !== undefined ? `${num(n1)}/${num(n2)}` : `${num(p1)}/${num(p2)}`;
    step(L, T`Use the ratio`, ask === "area"
      ? [`A(Δ${one}) / A(Δ${two}) = (${base_})²`, first ? `${num(known)} / A(Δ${two}) = ${num(k * k)}` : `A(Δ${one}) / ${num(known)} = ${num(k * k)}`, `A(Δ${want}) ${eq(answer)} cm²`]
      : [`${d(ask, one)} / ${d(ask, two)} = ${base_}`, first ? `${num(known)} / ${d(ask, two)} = ${base_}` : `${d(ask, one)} / ${num(known)} = ${base_}`, `${d(ask, want)} ${eq(answer)} cm`],
      ask === "area" ? T`Square the ratio of the sides to compare the areas.` : T`The same ratio holds for this pair too.`, first ? ["b1", "b2", "b3"] : ["a1", "a2", "a3"], true);
    L.answers.push(`${d(ask, want)} ${eq(answer)} ${unitOf(ask)}`);
    L.check("ratio", ask === "area" ? (first ? known / answer : answer / known) : (first ? known / answer : answer / known), ask === "area" ? k * k : k, 1e-9);
    done(L);
  }
});

def({
  id: "x-sim-ratios", chapter: "similarity", name: T`Similar triangles: ratios of perimeters and areas`,
  fields: [Nm("one", T`First triangle`, "ABC"), Nm("two", T`Second triangle`, "DEF"), S("from", T`Given ratio of`, "median", PARTS.slice(0, 4)), F("m", T`First term`, 3), F("n", T`Second term`, 4)],
  build(L, v) {
    const [m, n] = ratio(+v.m, +v.n), one = v.one, two = v.two;
    const base = [[0, 2.2], [-0.9, 0], [2.1, 0]], k = Math.min(1.5, Math.max(0.6, m / n));
    triangle(L, "a", [0, 0], one.split(""), base.map(p => mul(p, k)), { c: "blue" });
    triangle(L, "b", [2.1 * k + 2, 0], two.split(""), base, { c: "mint" });
    L.notToScale = true;
    L.question = [`${T`Two similar triangles`} Δ${one}, Δ${two}. ${T`Ratio of corresponding ${word(v.from)}s`} = ${num(m)} : ${num(n)}.`, `${T`Find`}: ${T`the ratio of their perimeters and of their areas`}.`];
    L.chips = [T`Similar triangles`];
    given(L, [`Δ${one} ~ Δ${two}`, `${T`Ratio of corresponding ${word(v.from)}s`} = ${num(m)} : ${num(n)}`], T`In similar triangles sides, altitudes and medians are all in one ratio.`, ["a2", "b2"]);
    step(L, T`Ratio of the sides`, [`${T`ratio of corresponding sides`} = ${num(m)} : ${num(n)}`], T`Corresponding sides, altitudes and medians of similar triangles are proportional.`, ["a1", "b1"]);
    step(L, T`Perimeters`, [`${T`ratio of perimeters`} = ${num(m)} : ${num(n)}`], T`Each side is in this ratio, so the sum of the sides is too.`, ["a1", "a2", "a3", "b1", "b2", "b3"], true);
    step(L, T`Areas`, [`${T`ratio of areas`} = ${num(m)}² : ${num(n)}²`, `= ${num(m * m)} : ${num(n * n)}`], T`Areas are in the ratio of the squares of the sides.`, ["a2", "b2"], true);
    L.answers.push(`${T`Ratio of perimeters`} = ${num(m)} : ${num(n)}`, `${T`Ratio of areas`} = ${num(m * m)} : ${num(n * n)}`);
    done(L);
  }
});

def({
  id: "x-sim-third", chapter: "similarity", name: T`Similar triangles: find an angle`,
  fields: [Nm("one", T`First triangle`, "PQR"), Nm("two", T`Second triangle`, "XYZ"),
    S("i", T`First angle given`, "0", [["0", "∠ 1"], ["1", "∠ 2"], ["2", "∠ 3"]]), F("a", T`Its measure (°)`, 50),
    S("j", T`Second angle given`, "1", [["0", "∠ 1"], ["1", "∠ 2"], ["2", "∠ 3"]]), F("b", T`Its measure (°)`, 60)],
  build(L, v) {
    const i = +v.i, j = +v.j, a = +v.a, b = +v.b, k = 3 - i - j;
    if (i === j) L.wrong(T`Give two different angles.`);
    if (a + b >= 180) L.wrong(T`Two angles of a triangle add up to less than 180°.`);
    const c = 180 - a - b, angles = [];
    angles[i] = a; angles[j] = b; angles[k] = c;
    const [A0, A1, A2] = angles, rad = Math.PI / 180;
    const len01 = 3, len02 = len01 * Math.sin(A1 * rad) / Math.sin(A2 * rad);
    const raw = [[0, 0], [len01, 0], [len02 * Math.cos(A0 * rad), len02 * Math.sin(A0 * rad)]];
    const wide = Math.max(...raw.map(p => p[0])) - Math.min(...raw.map(p => p[0])), tall = raw[2][1];
    const s = fit(3, wide, tall), pts = raw.map(p => mul(p, s));
    const x0 = -Math.min(...pts.map(p => p[0]));
    const P = triangle(L, "a", [x0, 0], v.one.split(""), pts, { c: "blue" });
    const Q = triangle(L, "b", [x0 + wide * s + 1.2, 0], v.two.split(""), pts.map(p => mul(p, 0.75)), { c: "mint" });
    const corner = (id, t, n, text) => L.ang(id, t[n], t[(n + 1) % 3], t[(n + 2) % 3], text);
    corner("g1", P, i, `${num(a)}°`); corner("g2", P, j, `${num(b)}°`); corner("g3", Q, k, "?");
    const one = v.one, two = v.two;
    L.question = [`Δ${one} ~ Δ${two}, ∠${one[i]} = ${num(a)}°, ∠${one[j]} = ${num(b)}°.`, `${T`Find`}: ∠${two[k]}.`];
    L.chips = [T`Similar triangles`];
    given(L, [`Δ${one} ~ Δ${two}`, `∠${one[i]} = ${num(a)}°`, `∠${one[j]} = ${num(b)}°`], T`The order of the letters shows which corners match.`, ["a1", "b1"]);
    step(L, T`The third angle`, [`∠${one[i]} + ∠${one[j]} + ∠${one[k]} = 180°`, `∠${one[k]} = 180° − ${num(a)}° − ${num(b)}°`, `= ${num(c)}°`], T`The angles of a triangle add up to 180°.`, ["a1", "a2", "a3"]);
    step(L, T`The matching angle`, [`∠${two[k]} = ∠${one[k]} = ${num(c)}°`], T`Corresponding angles of similar triangles are congruent.`, ["b1", "b2", "b3"], true);
    L.answers.push(`∠${two[k]} = ${num(c)}°`);
    done(L);
  }
});

/* a line DE across a triangle, parallel to BC, at the fraction t of the way down */
function parallelCut(L, t, names, labels) {
  const [a, b, c, d, e] = names, A = [1.4, 3.4], B = [0, 0], C = [4.6, 0];
  const k = Math.min(0.82, Math.max(0.18, t)), D = add(A, mul(sub(B, A), k)), E = add(A, mul(sub(C, A), k));
  L.seg("ab", A, B); L.seg("bc", B, C); L.seg("ca", C, A); L.seg("de", D, E, { c: "coral" });
  const o = [2, 1.2];
  [[a, A], [b, B], [c, C], [d, D], [e, E]].forEach(([n, p]) => L.pt(n, p, { away: o }));
  L.notToScale = Math.abs(k - t) > 1e-9;
  return { A, B, C, D, E };
}
def({
  id: "x-sim-line", chapter: "similarity", name: T`Line parallel to the base: find its length`,
  fields: [F("ad", T`Upper part of the first side`, 3), F("db", T`Lower part of the first side`, 2), F("bc", T`Base`, 10),
    Nm("a", T`Top corner`, "A"), Nm("b", T`1st end of the base`, "B"), Nm("c", T`2nd end of the base`, "C"), Nm("d", T`Point on the 1st side`, "D"), Nm("e", T`Point on the 2nd side`, "E")],
  build(L, v) {
    const { a: A, b: B, c: C, d: D, e: E } = v, ad = +v.ad, db = +v.db, bc = +v.bc, de = bc * ad / (ad + db);
    const p = parallelCut(L, ad / (ad + db), [A, B, C, D, E]);
    L.len("l1", p.A, p.D, num(ad), { side: 1 }); L.len("l2", p.D, p.B, num(db), { side: 1 }); L.len("lb", p.B, p.C, num(bc), { side: 1 });
    L.question = [`Δ${A}${B}${C}: ${D}${E} ∥ ${B}${C}, ${A}${D} = ${num(ad)}, ${D}${B} = ${num(db)}, ${B}${C} = ${num(bc)}.`, `${T`Find`}: ${D}${E}.`];
    L.chips = [T`Similar triangles`];
    given(L, [`${D}${E} ∥ ${B}${C}`, `${A}${D} = ${num(ad)}`, `${D}${B} = ${num(db)}`, `${B}${C} = ${num(bc)}`], T`The line is parallel to the base.`, ["de", "bc"]);
    step(L, T`The two triangles are similar`, [`∠${A}${D}${E} ≅ ∠${A}${B}${C}`, `∠${D}${A}${E} ≅ ∠${B}${A}${C}`, `∴ Δ${A}${D}${E} ~ Δ${A}${B}${C}`], T`Corresponding angles are congruent and ∠${A} is common (AA test).`, ["de", "bc"]);
    step(L, T`Corresponding sides`, [`${D}${E}/${B}${C} = ${A}${D}/${A}${B}`, `${A}${B} = ${num(ad)} + ${num(db)} = ${num(ad + db)}`, `${D}${E}/${num(bc)} = ${num(ad)}/${num(ad + db)}`, `${D}${E} ${eq(de)}`], T`Use the whole side ${A}${B}, not only the lower part.`, ["de"], true);
    L.answers.push(`${D}${E} ${eq(de)} cm`);
    L.check("DE", de / bc, ad / (ad + db), 1e-9);
    done(L);
  }
});
def({
  id: "x-midsegment", chapter: "similarity", name: T`Line joining the midpoints of two sides`,
  fields: [F("bc", T`Third side`, 14), Nm("a", T`Top corner`, "A"), Nm("b", T`1st end of the base`, "B"), Nm("c", T`2nd end of the base`, "C"), Nm("d", T`Point on the 1st side`, "D"), Nm("e", T`Point on the 2nd side`, "E")],
  build(L, v) {
    const { a: A, b: B, c: C, d: D, e: E } = v, bc = +v.bc;
    const p = parallelCut(L, 0.5, [A, B, C, D, E]);
    L.tick("t1", p.A, p.D, 1); L.tick("t2", p.D, p.B, 1); L.tick("t3", p.A, p.E, 2); L.tick("t4", p.E, p.C, 2);
    L.len("lb", p.B, p.C, num(bc), { side: 1 });
    L.question = [`Δ${A}${B}${C}: ${D}, ${E} ${T`are the midpoints of`} ${A}${B}, ${A}${C}. ${B}${C} = ${num(bc)}.`, `${T`Find`}: ${D}${E}.`];
    L.chips = [T`Midpoint theorem`];
    given(L, [`${A}${D} = ${D}${B}`, `${A}${E} = ${E}${C}`, `${B}${C} = ${num(bc)}`], T`D and E are midpoints.`, ["de", "bc"]);
    step(L, T`The midpoint theorem`, [`${D}${E} ∥ ${B}${C}`, `${D}${E} = ½ ${B}${C}`], T`The segment joining the midpoints of two sides is parallel to the third side and half of it.`, ["de"]);
    step(L, T`Length`, [`${D}${E} = ½ × ${num(bc)}`, `= ${num(bc / 2)}`], T`Half of the third side.`, ["de"], true);
    L.answers.push(`${D}${E} = ${num(bc / 2)} cm`);
    done(L);
  }
});
def({
  id: "x-sim-cut", chapter: "similarity", name: T`Line parallel to the base: ratio of areas`,
  fields: [F("m", T`Upper part`, 2), F("n", T`Lower part`, 3), Nm("a", T`Top corner`, "A"), Nm("b", T`1st end of the base`, "B"), Nm("c", T`2nd end of the base`, "C"), Nm("p", T`Point on the 1st side`, "P"), Nm("q", T`Point on the 2nd side`, "Q")],
  build(L, v) {
    const { a: A, b: B, c: C, p: P, q: Q } = v, [m, n] = ratio(+v.m, +v.n), t = m + n;
    const p = parallelCut(L, m / t, [A, B, C, P, Q]);
    L.len("l1", p.A, p.D, num(m), { side: 1 }); L.len("l2", p.D, p.B, num(n), { side: 1 });
    L.question = [`Δ${A}${B}${C}: ${P}${Q} ∥ ${B}${C}, ${A}${P} : ${P}${B} = ${num(m)} : ${num(n)}.`, `${T`Find`}: A(Δ${A}${P}${Q}) : A(Δ${A}${B}${C}).`];
    L.chips = [T`Similar triangles`];
    given(L, [`${P}${Q} ∥ ${B}${C}`, `${A}${P} : ${P}${B} = ${num(m)} : ${num(n)}`], T`The line is parallel to the base.`, ["de", "bc"]);
    step(L, T`The two triangles are similar`, [`Δ${A}${P}${Q} ~ Δ${A}${B}${C}`], T`Corresponding angles are congruent and ∠${A} is common (AA test).`, ["de"]);
    step(L, T`Ratio of the sides`, [`${A}${P}/${A}${B} = ${num(m)}/(${num(m)} + ${num(n)})`, `= ${num(m)}/${num(t)}`], T`Compare with the whole side ${A}${B}.`, ["ab"]);
    step(L, T`Ratio of the areas`, [`A(Δ${A}${P}${Q})/A(Δ${A}${B}${C}) = (${A}${P}/${A}${B})²`, `= (${num(m)}/${num(t)})²`, `= ${num(m * m)}/${num(t * t)}`], T`Theorem of areas of similar triangles.`, ["de", "ab", "ca"], true);
    L.answers.push(`A(Δ${A}${P}${Q}) : A(Δ${A}${B}${C}) = ${num(m * m)} : ${num(t * t)}`);
    done(L);
  }
});

/* ---------- a lamp post, a person and the shadow ---------- */
def({
  id: "x-lamp", chapter: "similarity", name: T`A person's shadow from a lamp post`,
  fields: [F("h", T`Height of the person (m)`, 1.6), F("d", T`Distance from the post (m)`, 8), F("s", T`Length of the shadow (m)`, 2)],
  build(L, v) {
    const h = +v.h, d = +v.d, s = +v.s, H = h * (d + s) / s;
    const k = Math.min(fit(4.6, d + s), fit(3.4, H)), P = [0, 0], Q = [0, H * k], M = [d * k, 0], N = [d * k, h * k], E = [(d + s) * k, 0];
    L.seg("post", P, Q, { c: "blue" }); L.seg("man", M, N, { c: "mint" }); L.seg("ground", P, E); L.seg("ray", Q, E, { c: "gold" });
    for (const [n, p] of [["A", Q], ["B", P], ["D", N], ["C", M], ["E", E]]) L.pt(n, p, { away: [d * k * 0.6, H * k * 0.4] });
    L.len("lh", M, N, `${num(h)} m`, { side: 1 }); L.len("ld", P, M, `${num(d)} m`, { side: 1 }); L.len("ls", M, E, `${num(s)} m`, { side: 1 });
    L.question = [`${T`A person`} ${num(h)} m ${T`tall stands`} ${num(d)} m ${T`away from a lamp post. The shadow is`} ${num(s)} m.`, `${T`Find the height of the lamp post.`}`];
    L.chips = [T`Shadows`];
    given(L, [`CD = ${num(h)} m`, `BC = ${num(d)} m`, `CE = ${num(s)} m`], T`AB is the lamp post and CD is the person. The ray from the lamp ends the shadow at E.`, ["man", "post"]);
    step(L, T`The two triangles are similar`, [`∠ABE = ∠DCE = 90°`, `∠AEB ≅ ∠DEC`, `∴ ΔABE ~ ΔDCE`], T`Both stand upright and the angle at E is common (AA test).`, ["ray", "ground"]);
    step(L, T`Corresponding sides`, [`AB/DC = BE/CE`, `BE = ${num(d)} + ${num(s)} = ${num(d + s)} m`, `AB/${num(h)} = ${num(d + s)}/${num(s)}`, `AB ${eq(H)} m`], T`The whole base BE goes from the post to the end of the shadow.`, ["post"], true);
    L.answers.push(`${T`Height of the lamp post`} ${eq(H)} m`);
    L.check("height", H / h, (d + s) / s, 1e-9);
    done(L);
  }
});
def({
  id: "x-shade", chapter: "similarity", name: T`Two shadows at the same time`,
  fields: [F("h", T`Height of the first object`, 6), F("s", T`Its shadow`, 4), F("S", T`Shadow of the second object`, 30), S("u", T`Unit`, "ft", [["ft", "ft"], ["m", "m"], ["cm", "cm"]])],
  build(L, v) {
    const h = +v.h, s = +v.s, big = +v.S, H = h * big / s, u = v.u === "cm" ? "cm " : v.u;
    const k = Math.min(fit(2.6, s, big), fit(3, h, H)), j = Math.max(k, 0.4 * H * k / h), x = s * j + 1.4;
    L.notToScale = j > k * 1.001;
    L.seg("m", [0, 0], [0, h * j], { c: "mint" }); L.seg("ms", [0, 0], [s * j, 0]); L.seg("mr", [0, h * j], [s * j, 0], { c: "gold" });
    L.seg("p", [x, 0], [x, H * k], { c: "blue" }); L.seg("ps", [x, 0], [x + big * k, 0]); L.seg("pr", [x, H * k], [x + big * k, 0], { c: "gold" });
    L.len("lh", [0, 0], [0, h * j], `${num(h)} ${u.trim()}`, { side: 1 }); L.len("ls", [0, 0], [s * j, 0], `${num(s)} ${u.trim()}`, { side: -1 }); L.len("lb", [x, 0], [x + big * k, 0], `${num(big)} ${u.trim()}`, { side: -1 });
    for (const [n, p, a] of [["A", [0, h * j], [s * j / 2, 0]], ["B", [0, 0], [s * j / 2, h * j]], ["C", [s * j, 0], [0, h * j]], ["P", [x, H * k], [x + big * k / 2, 0]], ["Q", [x, 0], [x + big * k / 2, H * k]], ["R", [x + big * k, 0], [x, H * k]]]) L.pt(n, p, { away: a });
    L.question = [`${T`An object`} ${num(h)} ${u} ${T`high casts a shadow`} ${num(s)} ${u}. ${T`At the same time another casts a shadow`} ${num(big)} ${u}.`, T`Find the height of the second object.`];
    L.chips = [T`Shadows`];
    given(L, [`AB = ${num(h)} ${u}`, `BC = ${num(s)} ${u}`, `QR = ${num(big)} ${u}`], T`At one time of the day the sun's rays make the same angle with the ground.`, ["m", "ms"]);
    step(L, T`The two triangles are similar`, [`∠B = ∠Q = 90°`, `∠C ≅ ∠R`, `∴ ΔABC ~ ΔPQR`], T`The sun's rays are parallel (AA test).`, ["mr", "pr"]);
    step(L, T`Corresponding sides`, [`PQ/AB = QR/BC`, `PQ/${num(h)} = ${num(big)}/${num(s)}`, `PQ ${eq(H)} ${u}`], T`Height and shadow are in the same ratio for both.`, ["p"], true);
    L.answers.push(`${T`Height`} ${eq(H)} ${u.trim()}`);
    L.check("ratio", H / big, h / s, 1e-9);
    done(L);
  }
});
def({
  id: "x-sim-sides", chapter: "similarity", name: T`Similar triangles: find the other two sides`,
  fields: [Nm("one", T`First triangle`, "ABC"), Nm("two", T`Second triangle`, "PQR"), F("a", T`1st side of the first`, 6), F("b", T`2nd side of the first`, 8), F("c", T`3rd side of the first`, 10), F("d", T`1st side of the second`, 9)],
  build(L, v) {
    const [A, B, C] = v.one, [P, Q, R] = v.two, a = +v.a, b = +v.b, c = +v.c, d = +v.d, k = d / a, e = b * k, f = c * k;
    if (!(a + b > c && b + c > a && c + a > b)) L.wrong(T`These three lengths cannot make a triangle.`);
    const s = fit(3, a, b, c, d, e, f);
    const t1 = [[0, 0], [a * s, 0], apex(b * s, c * s, a * s)];
    const p3 = apex(b * s, c * s, a * s);
    const small = [[0, 0], [a * s, 0], p3], shift = Math.max(a * s, p3[0]) - Math.min(0, p3[0]) + 1;
    const one = triangle(L, "a", [-Math.min(0, p3[0]), 0], [A, B, C], [small[0], small[1], small[2]], { c: "blue" });
    const two = triangle(L, "b", [shift - Math.min(0, p3[0]) + 0.5, 0], [P, Q, R], t1.map(p => mul(p, k)), { c: "mint" });
    [a, b, c].forEach((x, i) => L.len("l" + i, one[i], one[(i + 1) % 3], num(x), { side: -1 }));
    L.len("lp", two[0], two[1], num(d), { side: -1 });
    L.question = [`Δ${A}${B}${C} ~ Δ${P}${Q}${R}, ${A}${B} = ${num(a)}, ${B}${C} = ${num(b)}, ${C}${A} = ${num(c)}, ${P}${Q} = ${num(d)}.`, `${T`Find`}: ${Q}${R}, ${P}${R}.`];
    L.chips = [T`Similar triangles`];
    given(L, [`Δ${A}${B}${C} ~ Δ${P}${Q}${R}`, `${A}${B} = ${num(a)}`, `${B}${C} = ${num(b)}`, `${C}${A} = ${num(c)}`, `${P}${Q} = ${num(d)}`], T`The order of the letters shows which sides match.`, ["a1", "b1"]);
    step(L, T`Corresponding sides are proportional`, [`${P}${Q}/${A}${B} = ${Q}${R}/${B}${C} = ${P}${R}/${C}${A}`, `${P}${Q}/${A}${B} = ${num(d)}/${num(a)} ${eq(k)}`], T`This one ratio works for all three pairs.`, ["a1", "b1"]);
    step(L, `${Q}${R}`, [`${Q}${R}/${num(b)} = ${num(d)}/${num(a)}`, `${Q}${R} ${eq(e)}`], T`Match ${Q}${R} with ${B}${C}.`, ["a2", "b2"], true);
    step(L, `${P}${R}`, [`${P}${R}/${num(c)} = ${num(d)}/${num(a)}`, `${P}${R} ${eq(f)}`], T`Match ${P}${R} with ${C}${A}.`, ["a3", "b3"], true);
    L.answers.push(`${Q}${R} ${eq(e)} cm`, `${P}${R} ${eq(f)} cm`);
    done(L);
  }
});

/* ---------- Pythagoras ---------- */
def({
  id: "x-rect", chapter: "pythagoras", name: T`Rectangle from its diagonal and one side`,
  fields: [F("d", T`Diagonal`, 17), F("a", T`One side`, 8), S("find", T`Find`, "perimeter", [["side", T`Other side`], ["perimeter", T`Perimeter`], ["area", T`Area`], ["both", T`Perimeter and area`]]), Nm("names", T`Corners`, "ABCD")],
  build(L, v) {
    const d = +v.d, a = +v.a, [A, B, C, D] = v.names;
    if (a >= d) L.wrong(T`A side of a rectangle is shorter than its diagonal.`);
    const sq = d * d - a * a, b = Math.sqrt(sq), r = side(sq, "cm"), bv = r.value, s = fit(4, a, b);
    const p = [[0, 0], [a * s, 0], [a * s, b * s], [0, b * s]];
    L.seg("ab", p[0], p[1], { c: "blue" }); L.seg("bc", p[1], p[2], { c: "mint" }); L.seg("cd", p[2], p[3], { c: "blue" }); L.seg("da", p[3], p[0], { c: "mint" }); L.seg("ac", p[0], p[2], { c: "coral" });
    L.right("r", p[1], p[0], p[2]);
    [A, B, C, D].forEach((n, i) => L.pt(n, p[i], { away: [a * s / 2, b * s / 2] }));
    L.len("la", p[0], p[1], num(a), { side: 1 }); L.len("ld", p[0], p[2], num(d), { side: -1 });
    const find = v.find || "perimeter";
    L.question = [`${T`Rectangle`} ${A}${B}${C}${D}: ${T`diagonal`} = ${num(d)} cm, ${A}${B} = ${num(a)} cm.`, `${T`Find`}: ${find === "side" ? B + C : find === "perimeter" ? T`its perimeter` : find === "area" ? T`its area` : T`its perimeter and area`}.`];
    L.chips = [T`Pythagoras theorem`];
    given(L, [`${A}${C} = ${num(d)} cm`, `${A}${B} = ${num(a)} cm`, `∠${B} = 90°`], T`Every angle of a rectangle is a right angle.`, ["ac", "ab"]);
    step(L, T`The other side`, [`${A}${C}² = ${A}${B}² + ${B}${C}²`, `${num(d)}² = ${num(a)}² + ${B}${C}²`, `${B}${C}² = ${num(d * d)} − ${num(a * a)} = ${num(sq)}`, ...r.lines.map((l, i) => i ? l : `${B}${C} = ${l}`)], T`Pythagoras theorem in right angled Δ${A}${B}${C}.`, ["bc"], true);
    L.check("pythagoras", a * a + b * b, d * d, 1e-9);
    if (find === "side") L.answers.push(`${B}${C} = ${r.short}`);
    if (find === "perimeter" || find === "both") {
      step(L, T`Perimeter`, [`= 2 (${A}${B} + ${B}${C})`, `= 2 × (${num(a)} + ${num(bv)})`, `= ${num(2 * (a + bv))} cm`], T`Twice the sum of the two sides.`, ["ab", "bc"], true);
      L.answers.push(`${T`Perimeter`} ${eq(2 * (a + bv))} cm`);
    }
    if (find === "area" || find === "both") {
      step(L, T`Area`, [`= ${A}${B} × ${B}${C}`, `= ${num(a)} × ${num(bv)}`, `= ${num(a * bv)} cm²`], T`Length multiplied by breadth.`, ["ab", "bc"], true);
      L.answers.push(`${T`Area`} ${eq(a * bv)} cm²`);
    }
    done(L);
  }
});
def({
  id: "x-isos", chapter: "pythagoras", name: T`Height and area of an isosceles triangle`,
  fields: [F("a", T`Each equal side`, 13), F("b", T`Base`, 10), S("find", T`Find`, "both", [["height", T`Height`], ["area", T`Area`], ["both", T`Both`]])],
  build(L, v) {
    const a = +v.a, b = +v.b;
    if (b >= 2 * a) L.wrong(T`The base must be shorter than the two equal sides together.`);
    const sq = a * a - b * b / 4, h = Math.sqrt(sq), r = side(sq, "cm"), hv = r.value, s = fit(3.6, b, h);
    const B = [0, 0], C = [b * s, 0], A = [b * s / 2, h * s], D = [b * s / 2, 0], o = [b * s / 2, h * s / 3];
    L.seg("ab", A, B, { c: "blue" }); L.seg("ac", A, C, { c: "blue" }); L.seg("bc", B, C); L.seg("ad", A, D, { c: "coral" }); L.right("r", D, A, C);
    for (const [n, p] of [["A", A], ["B", B], ["C", C], ["D", D]]) L.pt(n, p, { away: o });
    L.len("l1", A, B, num(a), { side: -1 }); L.len("l2", B, C, num(b), { side: 1 });
    const find = v.find || "both";
    L.question = [`${T`Isosceles triangle`} ABC: AB = AC = ${num(a)} cm, BC = ${num(b)} cm.`, `${T`Find`}: ${find === "height" ? T`its height` : find === "area" ? T`its area` : T`its height and area`}.`];
    L.chips = [T`Pythagoras theorem`];
    given(L, [`AB = AC = ${num(a)} cm`, `BC = ${num(b)} cm`], T`Draw AD ⊥ BC.`, ["ad"]);
    step(L, T`The foot of the height`, [`BD = DC = ½ BC`, `= ${num(b / 2)} cm`], T`In an isosceles triangle the altitude to the base also bisects the base.`, ["bc", "ad"]);
    step(L, T`The height`, [`AB² = AD² + BD²`, `${num(a)}² = AD² + ${num(b / 2)}²`, `AD² = ${num(a * a)} − ${num(b * b / 4)} = ${num(sq)}`, ...r.lines.map((l, i) => i ? l : `AD = ${l}`)], T`Pythagoras theorem in right angled ΔADB.`, ["ad"], true);
    L.check("height", h * h + b * b / 4, a * a, 1e-9);
    if (find !== "area") L.answers.push(`${T`Height`} AD = ${r.short}`);
    if (find !== "height") {
      step(L, T`Area`, [`= ½ × BC × AD`, `= ½ × ${num(b)} × ${num(hv)}`, `${eq(b * hv / 2)} cm²`], T`Half of base multiplied by height.`, ["ab", "ac", "bc"], true);
      L.answers.push(`${T`Area`} ${eq(b * hv / 2)} cm²`);
    }
    done(L);
  }
});
def({
  id: "x-poles", chapter: "pythagoras", name: T`Distance between the tops of two poles`,
  fields: [F("a", T`Height of the first pole (m)`, 6), F("b", T`Height of the second pole (m)`, 11), F("d", T`Distance between their feet (m)`, 12)],
  build(L, v) {
    const a = +v.a, b = +v.b, d = +v.d, low = Math.min(a, b), high = Math.max(a, b), up = high - low;
    const sq = d * d + up * up, t = Math.sqrt(sq), r = side(sq, "m"), s = fit(4, d, high);
    const P = [0, 0], A = [0, a * s], Q = [d * s, 0], B = [d * s, b * s];
    const lowTop = a <= b ? A : B, highTop = a <= b ? B : A, E = [highTop[0], low * s], o = [d * s / 2, high * s / 2];
    L.seg("p1", P, A, { c: "blue" }); L.seg("p2", Q, B, { c: "mint" }); L.seg("g", P, Q); L.seg("tops", A, B, { c: "coral" });
    if (up > 1e-9) { L.seg("h", lowTop, E, { dash: true }); L.right("r", E, lowTop, highTop); L.pt("E", E, { away: o }); }
    for (const [n, p] of [["A", A], ["B", B], ["P", P], ["Q", Q]]) L.pt(n, p, { away: o });
    L.len("la", P, A, `${num(a)} m`, { side: 1 }); L.len("lb", Q, B, `${num(b)} m`, { side: -1 }); L.len("ld", P, Q, `${num(d)} m`, { side: 1 });
    L.question = [`${T`Two poles of heights`} ${num(a)} m, ${num(b)} m. ${T`Distance between their feet`} = ${num(d)} m.`, T`Find the distance between their tops.`];
    L.chips = [T`Pythagoras theorem`];
    given(L, [`AP = ${num(a)} m`, `BQ = ${num(b)} m`, `PQ = ${num(d)} m`], T`Both poles stand upright on level ground.`, ["p1", "p2"]);
    if (up > 1e-9) {
      step(L, T`A right angled triangle`, [`${a <= b ? "AE" : "BE"} = PQ = ${num(d)} m`, `${a <= b ? "BE" : "AE"} = ${num(high)} − ${num(low)} = ${num(up)} m`], T`Draw a level line from the top of the shorter pole.`, ["h"]);
      step(L, T`Distance between the tops`, [`AB² = ${num(d)}² + ${num(up)}²`, `= ${num(d * d)} + ${num(up * up)} = ${num(sq)}`, ...r.lines.map((l, i) => i ? l : `AB = ${l}`)], T`Pythagoras theorem.`, ["tops"], true);
      L.answers.push(`AB = ${r.short.replace(/cm/, "m")}`);
    } else {
      step(L, T`Distance between the tops`, [`AB = PQ = ${num(d)} m`], T`The poles are equally high, so APQB is a rectangle.`, ["tops"], true);
      L.answers.push(`AB = ${num(d)} m`);
    }
    L.check("tops", t, dist(A, B) / s, 1e-9);
    done(L);
  }
});
def({
  id: "x-equi-side", chapter: "pythagoras", name: T`Side of an equilateral triangle from its height`,
  fields: [F("h", T`Height (cm)`, 6), F("k", T`Times √ (1 if none)`, 1)],
  build(L, v) {
    const h = +v.h * Math.sqrt(+v.k || 1), k = +v.k || 1, shown = k === 1 ? num(+v.h) : (+v.h === 1 ? "" : num(+v.h)) + "√" + num(k);
    const a = 2 * h / Math.sqrt(3), sq = a * a, r = side(Math.abs(sq - Math.round(sq)) < 1e-9 ? Math.round(sq) : sq, "cm"), s = fit(3.6, a, h);
    const B = [0, 0], C = [a * s, 0], A = [a * s / 2, h * s], D = [a * s / 2, 0], o = [a * s / 2, h * s / 3];
    L.seg("ab", A, B, { c: "blue" }); L.seg("ac", A, C, { c: "blue" }); L.seg("bc", B, C, { c: "blue" }); L.seg("ad", A, D, { c: "coral" }); L.right("r", D, A, C);
    for (const [n, p] of [["A", A], ["B", B], ["C", C], ["D", D]]) L.pt(n, p, { away: o });
    L.len("lh", A, D, shown, { side: 1 });
    L.question = [`${T`An equilateral triangle has height`} ${shown} cm.`, T`Find the length of its side.`];
    L.chips = [T`Equilateral triangle`];
    given(L, [`AD = ${shown} cm`, `AB = BC = CA = x`], T`Let each side be x.`, ["ad"]);
    step(L, T`Half the side`, [`BD = x/2`], T`The altitude of an equilateral triangle bisects the opposite side.`, ["bc"]);
    step(L, T`Pythagoras theorem`, [`x² = AD² + (x/2)²`, `x² − x²/4 = ${k === 1 ? num(+v.h) + "²" : "(" + shown + ")²"}`, `3x²/4 = ${num(h * h)}`, `x² = ${num(sq)}`, ...r.lines.map((l, i) => i ? l : `x = ${l}`)], T`In right angled ΔADB.`, ["ab", "ad"], true);
    L.answers.push(`${T`Side`} = ${r.short}`);
    L.check("height", a * Math.sqrt(3) / 2, h, 1e-9);
    done(L);
  }
});
def({
  id: "x-consec", chapter: "pythagoras", name: T`Sides x, x + a, x + b of a right triangle`,
  fields: [F("a", T`Second side is x plus`, 7), F("b", T`Hypotenuse is x plus`, 8)],
  build(L, v) {
    const a = +v.a, b = +v.b;
    if (b <= a) L.wrong(T`The hypotenuse must be the longest side.`);
    const p = 2 * (a - b), q = a * a - b * b, D = p * p - 4 * q, x1 = (-p + Math.sqrt(D)) / 2, x2 = (-p - Math.sqrt(D)) / 2;
    const roots = [x1, x2].filter(x => x > 1e-9);
    if (roots.length !== 1) L.cannot(T`This question cannot be solved with these values.`);
    const x = roots[0], other = x1 === x ? x2 : x1, s = fit(3.6, x, x + a);
    const B = [0, 0], C = [x * s, 0], A = [0, (x + a) * s], o = [x * s / 3, (x + a) * s / 3];
    L.seg("bc", B, C, { c: "blue" }); L.seg("ab", A, B, { c: "mint" }); L.seg("ac", A, C, { c: "coral" }); L.right("r", B, A, C);
    for (const [n, pt] of [["A", A], ["B", B], ["C", C]]) L.pt(n, pt, { away: o });
    L.len("l1", B, C, "x", { side: 1 }); L.len("l2", A, B, `x + ${num(a)}`, { side: -1 }); L.len("l3", A, C, `x + ${num(b)}`, { side: 1 });
    const sgn = n => n < 0 ? `− ${num(-n)}` : `+ ${num(n)}`;
    L.question = [`${T`The sides of a right angled triangle are`} x, x + ${num(a)}, x + ${num(b)}; ${T`the hypotenuse is`} x + ${num(b)}.`, T`Find the value of x.`];
    L.chips = [T`Pythagoras theorem`];
    given(L, [`BC = x`, `AB = x + ${num(a)}`, `AC = x + ${num(b)}`], T`The longest side is the hypotenuse.`, ["ac"]);
    step(L, T`Pythagoras theorem`, [`(x + ${num(b)})² = x² + (x + ${num(a)})²`, `x² + ${num(2 * b)}x + ${num(b * b)} = 2x² + ${num(2 * a)}x + ${num(a * a)}`, `x² ${sgn(p)}x ${sgn(q)} = 0`], T`Expand and take everything to one side.`, ["ab", "bc", "ac"]);
    step(L, T`Solve the equation`, [`x = ${num(x)} ${T`or`} x = ${num(other)}`, `x ${eq(x)}`], T`A length cannot be zero or negative, so take the positive value.`, ["bc"], true);
    L.answers.push(`x ${eq(x)}`);
    L.check("sides", x * x + (x + a) ** 2, (x + b) ** 2, 1e-9);
    done(L);
  }
});
def({
  id: "x-long-leg", chapter: "pythagoras", name: T`30°-60°-90° triangle from the longer side`,
  fields: [F("p", T`Longer leg (side opposite 60°)`, 9)],
  build(L, v) {
    const p = +v.p, short = p / Math.sqrt(3), hyp = 2 * short, s = fit(3.8, p, short);
    const rs = side(p * p / 3, "cm"), rh = side(4 * p * p / 3, "cm");
    const B = [0, 0], C = [p * s, 0], A = [0, short * s], o = [p * s / 3, short * s / 3];
    L.seg("bc", B, C, { c: "blue" }); L.seg("ab", A, B, { c: "mint" }); L.seg("ac", A, C, { c: "coral" }); L.right("r", B, A, C);
    for (const [n, pt] of [["A", A], ["B", B], ["C", C]]) L.pt(n, pt, { away: o });
    L.ang("a60", A, B, C, "60°"); L.ang("a30", C, A, B, "30°"); L.len("l1", B, C, num(p), { side: 1 });
    L.question = [`30°-60°-90°: ${T`the longer leg is`} ${num(p)} cm.`, T`Find the hypotenuse and the shorter leg.`];
    L.chips = [T`30°-60°-90° theorem`];
    given(L, [`∠B = 90°, ∠A = 60°, ∠C = 30°`, `BC = ${num(p)} cm`], T`The longer leg lies opposite the 60° angle.`, ["bc"]);
    step(L, T`The theorem`, [`BC = (√3/2) × AC`, `AB = ½ AC`], T`Side opposite 60° is √3/2 times the hypotenuse; side opposite 30° is half of it.`, ["ac"]);
    step(L, T`Hypotenuse`, [`${num(p)} = (√3/2) × AC`, `AC = ${num(2 * p)}/√3`, ...rh.lines.map((l, i) => i ? l : `AC = ${l}`)], T`Make AC the subject.`, ["ac"], true);
    step(L, T`Shorter leg`, [`AB = ½ × AC`, ...rs.lines.map((l, i) => i ? l : `AB = ${l}`)], T`Half of the hypotenuse.`, ["ab"], true);
    L.answers.push(`${T`Hypotenuse`} AC = ${rh.short}`, `${T`Shorter leg`} AB = ${rs.short}`);
    L.check("pythagoras", short * short + p * p, hyp * hyp, 1e-9);
    done(L);
  }
});
def({
  id: "x-inside-rect", chapter: "pythagoras", name: T`A point inside a rectangle`,
  fields: [F("a", "PA", 3), F("b", "PB", 4), F("c", "PC", 5)],
  build(L, v) {
    const a = +v.a, b = +v.b, c = +v.c, sq = a * a + c * c - b * b;
    if (!(sq > 1e-9)) L.wrong(T`No rectangle has a point at these distances.`);
    const d = Math.sqrt(sq), r = side(sq, "cm");
    /* a rectangle that really has these distances: P at (x, y) from corner A */
    let found = null;
    for (let w = Math.max(a, b, c, d) * 0.8; w < a + b + c + d + 1 && !found; w += Math.max(a, b, c, d) / 40) {
      const x = (a * a - b * b + w * w) / (2 * w), y2 = a * a - x * x;
      if (x <= 1e-6 || x >= w - 1e-6 || y2 <= 1e-9) continue;
      const y = Math.sqrt(y2), h2 = c * c - (w - x) * (w - x);
      if (h2 <= 0) continue;
      const h = y + Math.sqrt(h2);
      if (h - y > 1e-6) found = { w, h, x, y };
    }
    const f = found || { w: 4, h: 3, x: 1.5, y: 1.2 };
    L.notToScale = !found;
    const s = fit(4, f.w, f.h), A = [0, 0], B = [f.w * s, 0], C = [f.w * s, f.h * s], D = [0, f.h * s], P = [f.x * s, f.y * s], o = [f.w * s / 2, f.h * s / 2];
    L.seg("ab", A, B); L.seg("bc", B, C); L.seg("cd", C, D); L.seg("da", D, A);
    L.seg("pa", P, A, { c: "blue" }); L.seg("pb", P, B, { c: "mint" }); L.seg("pc", P, C, { c: "gold" }); L.seg("pd", P, D, { c: "coral" });
    for (const [n, pt] of [["A", A], ["B", B], ["C", C], ["D", D]]) L.pt(n, pt, { away: o });
    L.pt("P", P);
    L.len("la", P, A, num(a), { side: 1 }); L.len("lb", P, B, num(b), { side: 1 }); L.len("lc", P, C, num(c), { side: 1 });
    L.question = [`${T`P is a point inside rectangle ABCD`}: PA = ${num(a)}, PB = ${num(b)}, PC = ${num(c)}.`, `${T`Find`}: PD.`];
    L.chips = [T`Pythagoras theorem`];
    given(L, [`PA = ${num(a)}`, `PB = ${num(b)}`, `PC = ${num(c)}`], T`Draw lines through P parallel to the sides of the rectangle.`, ["pa", "pb", "pc"]);
    step(L, T`A property of the point`, [`PA² + PC² = PB² + PD²`], T`Writing each distance by Pythagoras theorem, both sides are made of the same four squares.`, ["pa", "pc", "pb", "pd"]);
    step(L, T`Find PD`, [`${num(a)}² + ${num(c)}² = ${num(b)}² + PD²`, `PD² = ${num(a * a)} + ${num(c * c)} − ${num(b * b)} = ${num(sq)}`, ...r.lines.map((l, i) => i ? l : `PD = ${l}`)], T`Put the three distances in.`, ["pd"], true);
    L.answers.push(`PD = ${r.short}`);
    done(L);
  }
});

/* ---------- circle ---------- */
def({
  id: "x-two-tangents", chapter: "circle", name: T`Angle between two tangents and the angle at the centre`,
  fields: [S("know", T`Given`, "p", [["p", "∠APB"], ["o", "∠AOB"]]), F("a", T`Its measure (°)`, 70)],
  build(L, v) {
    const a = +v.a, know = v.know;
    if (a >= 180) L.wrong(T`This angle must be less than 180°.`);
    const APB = know === "p" ? a : 180 - a, AOB = 180 - APB, R = 1.6, half = AOB / 2;
    const O = [0, 0], A = polar(O, R, half), B = polar(O, R, -half), P = [Math.min(R / Math.cos(half * Math.PI / 180), 4.6), 0];
    const far = R / Math.cos(half * Math.PI / 180) > 4.6;
    L.notToScale = far;
    L.circle("c", O, R, { c: "blue" }); L.seg("oa", O, A); L.seg("ob", O, B); L.seg("pa", P, A, { c: "coral" }); L.seg("pb", P, B, { c: "coral" });
    L.right("ra", A, O, P); L.right("rb", B, O, P);
    if (know === "p") L.ang("given", P, A, B, `${num(a)}°`); else L.ang("given", O, A, B, `${num(a)}°`);
    L.pt("O", O, { away: P }); L.pt("A", A, { away: O }); L.pt("B", B, { away: O }); L.pt("P", P, { away: O });
    const ask = know === "p" ? "∠AOB" : "∠APB", have = know === "p" ? "∠APB" : "∠AOB", ans = 180 - a;
    L.question = [`PA, PB ${T`are tangents from P to a circle with centre O`}. ${have} = ${num(a)}°.`, `${T`Find`}: ${ask}.`];
    L.chips = [T`Tangent theorem`];
    given(L, [`PA, PB ${T`are tangents`}`, `${have} = ${num(a)}°`], T`A and B are the points of contact.`, ["pa", "pb"]);
    step(L, T`Radius and tangent`, [`∠OAP = 90°`, `∠OBP = 90°`], T`A tangent is perpendicular to the radius at the point of contact.`, ["oa", "ob", "ra", "rb"]);
    step(L, T`Angles of quadrilateral OAPB`, [`∠AOB + ∠OAP + ∠APB + ∠OBP = 360°`, `∠AOB + ∠APB = 180°`, `${ask} = 180° − ${num(a)}°`, `= ${num(ans)}°`], T`The angles of a quadrilateral add up to 360°.`, ["oa", "ob", "pa", "pb"], true);
    L.answers.push(`${ask} = ${num(ans)}°`);
    done(L);
  }
});
def({
  id: "x-semicircle", chapter: "circle", name: T`Angle in a semicircle: find the other angle`,
  fields: [Nm("ab", T`Diameter`, "AB"), Nm("c", T`Third point on the circle`, "C"), S("at", T`Angle given at`, "0", [["0", T`1st end of the diameter`], ["1", T`2nd end of the diameter`]]), F("a", T`Its measure (°)`, 35)],
  build(L, v) {
    const [A, B] = v.ab, C = v.c, at = +v.at, a = +v.a, R = 2.2;
    if (a >= 90) L.wrong(T`This angle must be less than 90°.`);
    const angA = at === 0 ? a : 90 - a, P = [-R, 0], Q = [R, 0], X = polar([0, 0], R, 2 * angA);
    L.circle("c", [0, 0], R, { c: "blue" }); L.seg("ab", P, Q, { c: "mint" }); L.seg("ac", P, X); L.seg("bc", Q, X); L.right("r", X, P, Q);
    if (at === 0) L.ang("given", P, Q, X, `${num(a)}°`); else L.ang("given", Q, P, X, `${num(a)}°`);
    L.pt(A, P, { away: [0, 0] }); L.pt(B, Q, { away: [0, 0] }); L.pt(C, X, { away: [0, 0] });
    const g1 = at === 0 ? `∠${C}${A}${B}` : `∠${C}${B}${A}`, g2 = at === 0 ? `∠${C}${B}${A}` : `∠${C}${A}${B}`, ans = 90 - a;
    L.question = [`${A}${B} ${T`is a diameter and`} ${C} ${T`is a point on the circle`}. ${g1} = ${num(a)}°.`, `${T`Find`}: ${g2}.`];
    L.chips = [T`Angle in a semicircle`];
    given(L, [`${A}${B} ${T`is a diameter`}`, `${g1} = ${num(a)}°`], T`C lies on the circle.`, ["ab"]);
    step(L, T`Angle in a semicircle`, [`∠${A}${C}${B} = 90°`], T`An angle inscribed in a semicircle is a right angle.`, ["ac", "bc", "r"]);
    step(L, T`The third angle`, [`${g1} + ${g2} + ∠${A}${C}${B} = 180°`, `${g2} = 180° − 90° − ${num(a)}°`, `= ${num(ans)}°`], T`The angles of a triangle add up to 180°.`, ["ac", "bc", "ab"], true);
    L.answers.push(`${g2} = ${num(ans)}°`);
    done(L);
  }
});
def({
  id: "x-concentric", chapter: "circle", name: T`Chord of the bigger circle touching the smaller one`,
  fields: [F("R", T`Bigger radius`, 13), F("r", T`Smaller radius`, 5)],
  build(L, v) {
    const R = +v.R, r = +v.r;
    if (r >= R) L.wrong(T`The smaller radius must be less than the bigger one.`);
    const sq = R * R - r * r, h = Math.sqrt(sq), root = side(sq, "cm"), s = 2.4 / R;
    const O = [0, 0], M = [0, -r * s], A = [-h * s, -r * s], B = [h * s, -r * s];
    L.circle("c1", O, R * s, { c: "blue" }); L.circle("c2", O, r * s, { c: "mint" }); L.seg("ab", A, B, { c: "coral" }); L.seg("om", O, M); L.seg("oa", O, A); L.right("rm", M, O, B);
    L.pt("O", O, { away: M }); L.pt("A", A, { away: O }); L.pt("B", B, { away: O }); L.pt("M", M, { away: O });
    L.len("l1", O, M, num(r), { side: 1 }); L.len("l2", A, O, num(R), { side: 1 });
    L.question = [`${T`Two concentric circles have radii`} ${num(R)} cm, ${num(r)} cm.`, T`Find the length of the chord of the bigger circle which touches the smaller circle.`];
    L.chips = [T`Tangent theorem`];
    given(L, [`OA = ${num(R)} cm`, `OM = ${num(r)} cm`], T`Chord AB of the bigger circle touches the smaller circle at M.`, ["ab"]);
    step(L, T`Radius and tangent`, [`∠OMA = 90°`], T`A tangent is perpendicular to the radius at the point of contact.`, ["om", "rm"]);
    step(L, T`Half the chord`, [`OA² = OM² + AM²`, `AM² = ${num(R * R)} − ${num(r * r)} = ${num(sq)}`, ...root.lines.map((l, i) => i ? l : `AM = ${l}`)], T`Pythagoras theorem in right angled ΔOMA.`, ["oa", "om"]);
    step(L, T`The chord`, [`AB = 2 AM`, `= 2 × ${num(root.value)}`, `${eq(2 * root.value)} cm`], T`The perpendicular from the centre bisects a chord.`, ["ab"], true);
    L.answers.push(`AB ${eq(2 * root.value)} cm`);
    L.check("half", h * h + r * r, R * R, 1e-9);
    done(L);
  }
});
def({
  id: "x-incircle-right", chapter: "circle", name: T`Radius of the circle inside a right triangle`,
  fields: [F("a", T`First side`, 8), F("b", T`Second side`, 15), F("c", T`Third side`, 17)],
  build(L, v) {
    const [p, q, h] = [+v.a, +v.b, +v.c].sort((x, y) => x - y);
    if (!near(p * p + q * q, h * h, 1e-9)) L.wrong(T`These sides do not make a right angled triangle.`);
    const r = (p + q - h) / 2, s = fit(4, p, q);
    const B = [0, 0], C = [q * s, 0], A = [0, p * s], O = [r * s, r * s];
    L.seg("ab", A, B, { c: "blue" }); L.seg("bc", B, C, { c: "blue" }); L.seg("ac", C, A, { c: "blue" }); L.right("rb", B, A, C);
    L.circle("c", O, r * s, { c: "mint" }); L.seg("od", O, [r * s, 0], { c: "coral" }); L.seg("oe", O, [0, r * s], { c: "coral" });
    for (const [n, pt] of [["A", A], ["B", B], ["C", C]]) L.pt(n, pt, { away: O });
    L.pt("O", O);
    L.len("l1", A, B, num(p), { side: -1 }); L.len("l2", B, C, num(q), { side: 1 }); L.len("l3", A, C, num(h), { side: 1 });
    L.question = [`${T`The sides of a right angled triangle are`} ${num(p)} cm, ${num(q)} cm, ${num(h)} cm.`, T`Find the radius of its incircle.`];
    L.chips = [T`Incircle`];
    given(L, [`AB = ${num(p)}, BC = ${num(q)}, AC = ${num(h)}`], T`Check which angle is the right angle.`, ["ac"]);
    step(L, T`The right angle`, [`${num(p)}² + ${num(q)}² = ${num(p * p + q * q)}`, `${num(h)}² = ${num(h * h)}`, `∠B = 90°`], T`Converse of Pythagoras theorem.`, ["rb"]);
    step(L, T`Tangent segments`, [`AB + BC − AC = 2r`], T`The two tangent segments from each corner are equal; at B each of them equals the radius.`, ["od", "oe"]);
    step(L, T`The radius`, [`r = (${num(p)} + ${num(q)} − ${num(h)}) ÷ 2`, `${eq(r)} cm`], T`Put the three sides in.`, ["c"], true);
    L.answers.push(`${T`Radius`} ${eq(r)} cm`);
    L.check("area", r * (p + q + h) / 2, p * q / 2, 1e-9);
    done(L);
  }
});
def({
  id: "x-tangential", chapter: "circle", name: T`Quadrilateral around a circle: find the fourth side`,
  fields: [F("a", "AB", 6), F("b", "BC", 7), F("c", "CD", 4)],
  build(L, v) {
    const a = +v.a, b = +v.b, c = +v.c, d = a + c - b;
    if (!(d > 0)) L.wrong(T`No quadrilateral around a circle has these sides.`);
    /* a drawing with the circle inside: tangent lengths from the four corners */
    let t = Math.min(a, b, c, d) * 0.45, tA = Math.min(a, d) * 0.5;
    const tB = a - tA, tC = b - tB, tD = c - tC;
    const ok = tB > 0 && tC > 0 && tD > 0, lens = ok ? [tA, tB, tC, tD] : [1, 1.2, 0.9, 1.1];
    let lo = 1e-3, hi = 100;
    for (let i = 0; i < 80; i++) { t = (lo + hi) / 2; const turn = lens.reduce((sum, x) => sum + 2 * Math.atan(t / x), 0); if (turn > 2 * Math.PI) hi = t; else lo = t; }
    const R = t, s = 2 / Math.max(R, 1e-9) * 0.8;
    let angle = -90 - Math.atan(lens[0] / R) * 180 / Math.PI;
    const corners = lens.map(x => { const half = Math.atan(x / R) * 180 / Math.PI, p = polar([0, 0], Math.hypot(R, x) * s, angle); angle += half; const next = lens[(lens.indexOf(x) + 1) % 4]; angle += Math.atan(next / R) * 180 / Math.PI; return p; });
    L.notToScale = true;
    L.circle("c", [0, 0], R * s, { c: "mint" });
    ["ab", "bc", "cd", "da"].forEach((id, i) => L.seg(id, corners[i], corners[(i + 1) % 4], { c: i === 3 ? "coral" : "blue" }));
    ["A", "B", "C", "D"].forEach((n, i) => L.pt(n, corners[i], { away: [0, 0] }));
    [a, b, c].forEach((x, i) => L.len("l" + i, corners[i], corners[i + 1], num(x), { side: -1 }));
    L.question = [`${T`Quadrilateral ABCD is drawn around a circle`}: AB = ${num(a)}, BC = ${num(b)}, CD = ${num(c)}.`, `${T`Find`}: AD.`];
    L.chips = [T`Tangent segments`];
    given(L, [`AB = ${num(a)}`, `BC = ${num(b)}`, `CD = ${num(c)}`], T`All four sides touch the circle.`, ["ab", "bc", "cd"]);
    step(L, T`Tangent segments`, [`AB + CD = BC + AD`], T`Tangent segments drawn from an outside point are congruent; adding them for the four corners gives this.`, ["ab", "cd"]);
    step(L, T`The fourth side`, [`${num(a)} + ${num(c)} = ${num(b)} + AD`, `AD = ${num(a + c)} − ${num(b)}`, `= ${num(d)}`], T`Put the three sides in.`, ["da"], true);
    L.answers.push(`AD = ${num(d)} cm`);
    done(L);
  }
});
def({
  id: "x-diameter-chord", chapter: "circle", name: T`Diameter and a chord: find the third side`,
  fields: [Nm("ab", T`Diameter`, "AB"), Nm("c", T`Third point on the circle`, "C"), F("d", T`Length of the diameter`, 10), F("a", T`Length of the chord from one end`, 8), S("end", T`That chord starts at`, "0", [["0", T`1st end of the diameter`], ["1", T`2nd end of the diameter`]])],
  build(L, v) {
    const [A, B] = v.ab, C = v.c, d = +v.d, a = +v.a, first = v.end !== "1", R = 2.2;
    if (a >= d) L.wrong(T`A chord cannot be longer than the diameter.`);
    const sq = d * d - a * a, b = Math.sqrt(sq), root = side(sq, "cm");
    const from = first ? [-R, 0] : [R, 0], other = first ? [R, 0] : [-R, 0];
    const half = Math.acos(a / d) * 180 / Math.PI, X = polar([0, 0], R, first ? 2 * half : 180 - 2 * half);
    const P = [-R, 0], Q = [R, 0];
    L.circle("c", [0, 0], R, { c: "blue" }); L.seg("ab", P, Q, { c: "mint" }); L.seg("k", from, X); L.seg("u", other, X, { c: "coral" }); L.right("r", X, P, Q);
    L.pt(A, P, { away: [0, 0] }); L.pt(B, Q, { away: [0, 0] }); L.pt(C, X, { away: [0, 0] });
    L.len("lk", from, X, num(a), { side: first ? 1 : -1 }); L.len("ld", P, Q, num(d), { side: -1 });
    const known = (first ? A : B) + C, ask = (first ? B : A) + C;
    L.question = [`${T`Diameter`} ${A}${B} = ${num(d)} cm, ${T`chord`} ${known} = ${num(a)} cm.`, `${T`Find`}: ${ask}.`];
    L.chips = [T`Angle in a semicircle`];
    given(L, [`${A}${B} = ${num(d)} cm`, `${known} = ${num(a)} cm`], T`${C} is on the circle.`, ["ab", "k"]);
    step(L, T`Angle in a semicircle`, [`∠${A}${C}${B} = 90°`], T`An angle inscribed in a semicircle is a right angle.`, ["r"]);
    step(L, T`Pythagoras theorem`, [`${A}${B}² = ${known}² + ${ask}²`, `${ask}² = ${num(d * d)} − ${num(a * a)} = ${num(sq)}`, ...root.lines.map((l, i) => i ? l : `${ask} = ${l}`)], T`In right angled Δ${A}${C}${B}.`, ["u"], true);
    L.answers.push(`${ask} = ${root.short}`);
    L.check("pythagoras", a * a + b * b, d * d, 1e-9);
    done(L);
  }
});

/* ---------- coordinate geometry ---------- */
const point = (x, y) => `(${num(x)}, ${num(y)})`;
/* the graph paper: whole steps that hold the points and the origin, as the other graph figures have */
function plot(L, pts) {
  const xs = pts.map(p => p[0]).concat(0), ys = pts.map(p => p[1]).concat(0);
  let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const span = Math.max(x1 - x0, y1 - y0) || 1, ten = 10 ** Math.floor(Math.log10(span / 8)), r = span / 8 / ten;
  const step = (r <= 1 ? 1 : r <= 2 ? 2 : r <= 5 ? 5 : 10) * ten, least = Math.max(span * 0.55, step * 4);
  if (x1 - x0 < least) { const m = (x0 + x1) / 2; x0 = m - least / 2; x1 = m + least / 2; }
  if (y1 - y0 < least) { const m = (y0 + y1) / 2; y0 = m - least / 2; y1 = m + least / 2; }
  x0 = Math.floor(x0 / step - 0.5) * step; x1 = Math.ceil(x1 / step + 0.5) * step;
  y0 = Math.floor(y0 / step - 0.5) * step; y1 = Math.ceil(y1 / step + 0.5) * step;
  const k = 6 / Math.max(x1 - x0, y1 - y0);
  L.axes("axes", x0, x1, y0, y1, { step, sx: k, sy: k });
  return pts.map(p => [p[0] * k, p[1] * k]);
}
def({
  id: "x-tri", chapter: "coordinate", name: T`Perimeter or area of a triangle from its vertices`,
  fields: [F("x1", "x₁", 0, { signed: true }), F("y1", "y₁", 0, { signed: true }), F("x2", "x₂", 4, { signed: true }), F("y2", "y₂", 0, { signed: true }), F("x3", "x₃", 0, { signed: true }), F("y3", "y₃", 3, { signed: true }),
    S("find", T`Find`, "perimeter", [["perimeter", T`Perimeter`], ["area", T`Area`], ["both", T`Both`]]), Nm("names", T`Vertices`, "ABC")],
  build(L, v) {
    const pts = [[+v.x1, +v.y1], [+v.x2, +v.y2], [+v.x3, +v.y3]], [A, B, C] = v.names, n = [A, B, C], find = v.find || "perimeter";
    const [[x1, y1], [x2, y2], [x3, y3]] = pts;
    const twice = x1 * (y2 - y3) + x2 * (y3 - y1) + x3 * (y1 - y2);
    if (Math.abs(twice) < 1e-9) L.wrong(T`These three points lie on one line, so they do not make a triangle.`);
    const P = plot(L, pts);
    L.seg("ab", P[0], P[1], { c: "blue" }); L.seg("bc", P[1], P[2], { c: "mint" }); L.seg("ca", P[2], P[0], { c: "coral" });
    const o = [(P[0][0] + P[1][0] + P[2][0]) / 3, (P[0][1] + P[1][1] + P[2][1]) / 3];
    n.forEach((name, i) => L.pt(name, P[i], { away: o }));
    L.question = [`${A}${point(x1, y1)}, ${B}${point(x2, y2)}, ${C}${point(x3, y3)}.`, `${T`Find`}: ${find === "perimeter" ? T`the perimeter of the triangle` : find === "area" ? T`the area of the triangle` : T`the perimeter and area of the triangle`}.`];
    L.chips = [find === "area" ? T`Area of a triangle` : T`Distance formula`];
    given(L, [`${A}${point(x1, y1)}`, `${B}${point(x2, y2)}`, `${C}${point(x3, y3)}`], T`Mark the three points and join them.`, ["ab", "bc", "ca"]);
    if (find !== "area") {
      let total = 0; const shorts = [];
      [["ab", 0, 1], ["bc", 1, 2], ["ca", 2, 0]].forEach(([id, i, j]) => {
        const dx = pts[j][0] - pts[i][0], dy = pts[j][1] - pts[i][1], sq = dx * dx + dy * dy, r = side(sq, "");
        total += r.s.exact ? r.value : Math.sqrt(sq); shorts.push(r.s.exact ? num(r.value) : r.s.text);
        step(L, `${n[i]}${n[j]}`, [`${n[i]}${n[j]} = √[(${K.m.br(pts[j][0])} − ${K.m.br(pts[i][0])})² + (${K.m.br(pts[j][1])} − ${K.m.br(pts[i][1])})²]`, `= √(${num(dx * dx)} + ${num(dy * dy)}) = √${num(sq)}`, r.s.exact ? `= ${num(r.value)}` : `${r.s.text === "√" + num(sq) ? "" : "= " + r.s.text + " "}≈ ${num(Math.sqrt(sq))}`], T`Distance formula.`, [id]);
      });
      step(L, T`Perimeter`, [`= ${A}${B} + ${B}${C} + ${C}${A}`, `= ${shorts.join(" + ")}`, `${eq(total)} ${T`units`}`], T`Add the three sides.`, ["ab", "bc", "ca"], true);
      L.answers.push(`${T`Perimeter`} ${eq(total)} ${T`units`}`);
    }
    if (find !== "perimeter") {
      const area = Math.abs(twice) / 2;
      step(L, T`Area`, [`A = ½ |x₁(y₂ − y₃) + x₂(y₃ − y₁) + x₃(y₁ − y₂)|`, `= ½ |${K.m.br(x1)}(${num(y2 - y3)}) + ${K.m.br(x2)}(${num(y3 - y1)}) + ${K.m.br(x3)}(${num(y1 - y2)})|`, `= ½ × ${num(Math.abs(twice))}`, `${eq(area)} ${T`sq. units`}`], T`The formula for the area of a triangle with given vertices.`, ["ab", "bc", "ca"], true);
      L.answers.push(`${T`Area`} ${eq(area)} ${T`sq. units`}`);
      const u = sub(P[1], P[0]), w = sub(P[2], P[0]);
      L.check("area", Math.abs(u[0] * w[1] - u[1] * w[0]), Math.abs(twice) * (dist(P[0], P[1]) / Math.hypot(x2 - x1, y2 - y1)) ** 2, 1e-7);
    }
    done(L);
  }
});

/* ---------- trigonometry: which angle has this value? ---------- */
const R3 = Math.sqrt(3), R2 = Math.SQRT2;
const TABLE = {
  sin: [[0.5, 30, "1/2"], [1 / R2, 45, "1/√2"], [R3 / 2, 60, "√3/2"], [1, 90, "1"]],
  cos: [[R3 / 2, 30, "√3/2"], [1 / R2, 45, "1/√2"], [0.5, 60, "1/2"], [1, 0, "1"]],
  tan: [[1 / R3, 30, "1/√3"], [1, 45, "1"], [R3, 60, "√3"]],
  cot: [[R3, 30, "√3"], [1, 45, "1"], [1 / R3, 60, "1/√3"]],
  sec: [[2 / R3, 30, "2/√3"], [R2, 45, "√2"], [2, 60, "2"], [1, 0, "1"]],
  cosec: [[2, 30, "2"], [R2, 45, "√2"], [2 / R3, 60, "2/√3"], [1, 90, "1"]]
};
/* a right triangle that shows the angle */
function wedge(L, angle) {
  const a = Math.min(75, Math.max(15, angle)), B = [0, 0], C = [4, 0], A = [4, 4 * Math.tan(a * Math.PI / 180)], k = Math.min(1, 3.4 / A[1]);
  const [b, c, d] = [B, C, A].map(p => mul(p, k));
  L.seg("base", b, c); L.seg("up", c, d, { c: "mint" }); L.seg("hyp", b, d, { c: "blue" }); L.right("r", c, b, d);
  L.ang("t", b, c, d, "θ");
  L.pt("A", d, { away: b }); L.pt("B", b, { away: d }); L.pt("C", c, { away: d });
  L.notToScale = a !== angle;
}
def({
  id: "x-angle", chapter: "trigonometry", name: T`Find the angle from a ratio`,
  fields: [S("f", T`Ratio`, "sec", [["sin", "sin θ"], ["cos", "cos θ"], ["tan", "tan θ"], ["cot", "cot θ"], ["sec", "sec θ"], ["cosec", "cosec θ"]]), F("k", T`Number before it`, 1), F("v", T`Right hand side`, 2), F("root", T`Times √ (1 if none)`, 1), F("under", T`Divided by`, 1), F("underRoot", T`Divided by √ (1 if none)`, 1)],
  build(L, v) {
    const f = v.f, k = +v.k || 1, top = +v.v, root = +v.root || 1, under = +v.under || 1, ur = +v.underRoot || 1;
    const value = top * Math.sqrt(root) / (k * under * Math.sqrt(ur));
    const surdText = (n, r) => r === 1 ? num(n) : (n === 1 ? "" : num(n)) + "√" + num(r);
    const rhsTop = surdText(top, root), rhsUnder = under === 1 && ur === 1 ? "" : surdText(under, ur), rhs = rhsUnder ? `${rhsTop}/${rhsUnder}` : rhsTop;
    const hit = TABLE[f].find(([x]) => near(x, value, 1e-9));
    if (!hit) {
      if (((f === "sin" || f === "cos") && value > 1) || ((f === "sec" || f === "cosec") && value < 1)) L.wrong(T`No angle has this value of ${f} θ.`);
      L.cannot(T`This is not the value of a standard angle (0°, 30°, 45°, 60°, 90°).`);
    }
    const [, angle, text] = hit, lhs = `${k === 1 ? "" : num(k) + " "}${f} θ`;
    wedge(L, angle);
    L.question = [`${lhs} = ${rhs}.`, T`Find the value of θ.`];
    L.chips = [T`Standard angles`];
    given(L, [`${lhs} = ${rhs}`], T`θ is an acute angle.`, ["hyp"]);
    if (k !== 1 || text !== rhs) step(L, T`The value of the ratio`, [`${f} θ = ${rhs}${k === 1 ? "" : " ÷ " + num(k)}`, `${f} θ = ${text}`], T`Keep the ratio alone on the left side.`, ["hyp"]);
    step(L, T`The standard angle`, [`${f} ${angle}° = ${text}`, `${f} θ = ${f} ${angle}°`, `θ = ${angle}°`], T`Compare with the table of standard angles.`, ["base", "hyp"], true);
    L.answers.push(`θ = ${angle}°`);
    const rad = angle * Math.PI / 180, now = { sin: Math.sin(rad), cos: Math.cos(rad), tan: Math.tan(rad), cot: 1 / Math.tan(rad), sec: 1 / Math.cos(rad), cosec: 1 / Math.sin(rad) }[f];
    L.check("angle", now, value, 1e-9);
    done(L);
  }
});
def({
  id: "x-sun", chapter: "trigonometry", name: T`Angle of the sun from a shadow`,
  fields: [S("k", T`The shadow compared with the height`, "r3", [["r3", T`shadow = √3 × height`], ["1", T`shadow = height`], ["inv", T`height = √3 × shadow`]])],
  build(L, v) {
    const k = v.k || "r3", angle = k === "r3" ? 30 : k === "1" ? 45 : 60;
    const h = 2.4, sh = k === "r3" ? h * R3 : k === "1" ? h : h / R3;
    const B = [0, 0], C = [sh, 0], A = [0, h];
    L.seg("base", B, C); L.seg("up", B, A, { c: "mint" }); L.seg("hyp", A, C, { c: "gold" }); L.right("r", B, A, C); L.ang("t", C, B, A, "θ");
    L.pt("A", A, { away: C }); L.pt("B", B, { away: A }); L.pt("C", C, { away: A });
    L.len("lh", B, A, k === "inv" ? "√3 s" : "h", { side: 1 }); L.len("ls", B, C, k === "r3" ? "√3 h" : k === "1" ? "h" : "s", { side: -1 });
    const words = k === "r3" ? T`The shadow of a tower is √3 times its height.` : k === "1" ? T`The shadow of a tower is equal to its height.` : T`The height of a tower is √3 times its shadow.`;
    L.question = [words, T`Find the angle of elevation of the sun.`];
    L.chips = [T`Angle of elevation`];
    given(L, [k === "r3" ? "BC = √3 × AB" : k === "1" ? "BC = AB" : "AB = √3 × BC"], T`AB is the tower, BC its shadow and θ the angle of elevation of the sun.`, ["up", "base"]);
    step(L, T`Use tan θ`, [`tan θ = AB/BC`, k === "r3" ? `tan θ = AB/(√3 AB) = 1/√3` : k === "1" ? `tan θ = AB/AB = 1` : `tan θ = √3 BC/BC = √3`], T`The two sides of the right angle are compared.`, ["up", "base"]);
    step(L, T`The angle`, [`tan ${angle}° = ${k === "r3" ? "1/√3" : k === "1" ? "1" : "√3"}`, `θ = ${angle}°`], T`From the table of standard angles.`, ["hyp"], true);
    L.answers.push(`${T`Angle of elevation of the sun`} = ${angle}°`);
    L.check("tan", h / sh, Math.tan(angle * Math.PI / 180), 1e-9);
    done(L);
  }
});

/* ---------- mensuration ---------- */
def({
  id: "x-wire-circle", chapter: "mensuration", name: T`A wire bent into a circle`,
  fields: [F("l", T`Length of the wire (cm)`, 44), PI()],
  build(L, v) {
    const l = +v.l, p = piOf(L, v, l / (2 * 22 / 7)), r = l / (2 * p.v), A = p.v * r * r;
    L.circle("c", [0, 0], 2, { c: "gold" }); L.seg("r", [0, 0], [2, 0], { c: "mint" }); L.pt("O", [0, 0]); L.len("lr", [0, 0], [2, 0], "r", { side: 1 });
    L.question = [`${T`A wire of length`} ${num(l)} cm ${T`is bent into a circle.`}`, T`Find the area of the circle.`, `π = ${p.text}`];
    L.chips = [T`Circle`];
    given(L, [`${T`Length of the wire`} = ${num(l)} cm`, `π = ${p.text}`], T`The wire becomes the circumference.`, ["c"]);
    step(L, T`The radius`, [`2πr = ${num(l)}`, `r = ${num(l)} ÷ (2 × ${p.text})`, `r ${exact4(r) ? "=" : "≈"} ${fine(r)} cm`], T`Circumference of the circle equals the length of the wire.`, ["r"]);
    step(L, T`The area`, [`A = πr²`, `= ${p.text} × ${fine(r)}²`, `${eq(A)} cm²`], T`Area of a circle.`, ["c"], true);
    L.answers.push(`${T`Area of the circle`} ${eq(A)} cm²`);
    L.check("circumference", 2 * p.v * r, l, 1e-9);
    done(L);
  }
});
def({
  id: "x-clock", chapter: "mensuration", name: T`Area swept by the minute hand`,
  fields: [F("r", T`Length of the minute hand (cm)`, 14), F("t", T`Minutes`, 15), PI()],
  build(L, v) {
    const r = +v.r, t = +v.t, p = piOf(L, v, r);
    if (t > 60) L.cannot(T`Take 60 minutes or less.`);
    const th = 6 * t, A = th / 360 * p.v * r * r;
    L.circle("c", [0, 0], 2, { c: "blue" }); L.sector("s", [0, 0], 2, 90 - th, 90, { c: "gold" });
    L.seg("h1", [0, 0], polar([0, 0], 2, 90), { c: "mint" }); L.seg("h2", [0, 0], polar([0, 0], 2, 90 - th), { c: "coral" }); L.pt("O", [0, 0], { away: [1, 1] });
    L.len("lr", [0, 0], [0, 2], num(r), { side: -1 });
    L.question = [`${T`The minute hand of a clock is`} ${num(r)} cm ${T`long.`}`, `${T`Find the area swept by it in`} ${num(t)} ${T`minutes.`}`, `π = ${p.text}`];
    L.chips = [T`Sector`];
    given(L, [`r = ${num(r)} cm`, `${T`Time`} = ${num(t)} ${T`minutes`}`, `π = ${p.text}`], T`The hand sweeps a sector of the clock face.`, ["h1"]);
    step(L, T`The angle turned`, [`θ = ${num(t)} × 6°`, `= ${num(th)}°`], T`The minute hand turns 360° in 60 minutes, that is 6° each minute.`, ["s", "h2"]);
    step(L, T`Area of the sector`, [`A = θ/360 × πr²`, `= ${num(th)}/360 × ${p.text} × ${num(r)}²`, `${eq(A)} cm²`], T`Area of a sector.`, ["s"], true);
    L.answers.push(`${T`Area swept`} ${eq(A)} cm²`);
    done(L);
  }
});
def({
  id: "x-cubes", chapter: "mensuration", name: T`Several cubes melted into one`,
  fields: [F("a", T`Edge of the 1st cube (cm)`, 3), F("b", T`Edge of the 2nd cube (cm)`, 4), F("c", T`Edge of the 3rd cube (cm)`, 5)],
  build(L, v) {
    const e = [+v.a, +v.b, +v.c], sum = e.reduce((t, x) => t + x ** 3, 0), x = Math.cbrt(sum), k = fit(1.5, x);
    let at = 0;
    const cube = (id, size, c) => { const a = size * k, p = [at, 0], d = a * 0.35;
      L.poly(id + "f", [p, [p[0] + a, 0], [p[0] + a, a], [p[0], a]], { c });
      L.seg(id + "1", [p[0], a], [p[0] + d, a + d], { c }); L.seg(id + "2", [p[0] + a, a], [p[0] + a + d, a + d], { c }); L.seg(id + "3", [p[0] + d, a + d], [p[0] + a + d, a + d], { c }); L.seg(id + "4", [p[0] + a, 0], [p[0] + a + d, d], { c }); L.seg(id + "5", [p[0] + a + d, d], [p[0] + a + d, a + d], { c });
      L.len(id + "l", p, [p[0] + a, 0], num(size), { side: 1 }); at += a + d + 0.5; };
    e.forEach((s, i) => cube("q" + i, s, ["blue", "mint", "gold"][i]));
    cube("big", x, "coral");
    L.question = [`${T`Three solid metal cubes of edges`} ${e.map(num).join(" cm, ")} cm ${T`are melted into one cube.`}`, T`Find the edge of the new cube.`];
    L.chips = [T`Volume of a cube`];
    given(L, e.map((s, i) => `a${["₁", "₂", "₃"][i]} = ${num(s)} cm`), T`The metal is only reshaped, so the volume stays the same.`, ["q0f", "q1f", "q2f"]);
    step(L, T`Total volume`, [`V = ${e.map(s => num(s) + "³").join(" + ")}`, `= ${e.map(s => num(s ** 3)).join(" + ")}`, `= ${num(sum)} cm³`], T`Volume of a cube is edge³.`, ["q0f", "q1f", "q2f"]);
    step(L, T`The new edge`, [`x³ = ${num(sum)}`, `x = ∛${num(sum)}`, `x ${eq(x)} cm`], T`The new cube holds all the metal.`, ["bigf"], true);
    L.answers.push(`${T`Edge of the new cube`} ${eq(x)} cm`);
    L.check("volume", x ** 3, sum, 1e-9);
    done(L);
  }
});
})(this);
