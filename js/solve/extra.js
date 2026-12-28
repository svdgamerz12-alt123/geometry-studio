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
const piOf = (L, v) => K.m.pi(v.pi === "3.14" ? "3.14" : "22/7");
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
    const squares = from === "area" ? [p1, p2] : [p1 * p1, p2 * p2], k2 = squares.every(Number.isInteger) ? K.m.frac(...squares) : num(k * k);
    const [n1, n2] = ratio(p1, p2), base_ = from === "area" ? `√(${num(p1)}/${num(p2)})` : n1 !== undefined ? `${num(n1)}/${num(n2)}` : `${num(p1)}/${num(p2)}`;
    step(L, T`Use the ratio`, ask === "area"
      ? [`A(Δ${one}) / A(Δ${two}) = (${base_})²`, first ? `${num(known)} / A(Δ${two}) = ${k2}` : `A(Δ${one}) / ${num(known)} = ${k2}`, `A(Δ${want}) ${eq(answer)} cm²`]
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
  fields: [F("ad", T`Upper part of the first side`, 3), F("db", T`Lower part of the first side`, 2), S("find", T`Find`, "de", [["de", "{d}{e}"], ["bc", "{b}{c}"]]), F("bc", T`Base`, 10, { show: v => v.find !== "bc" }), F("de", T`Length {d}{e}`, 6, { show: v => v.find === "bc" }),
    Nm("a", T`Top corner`, "A"), Nm("b", T`1st end of the base`, "B"), Nm("c", T`2nd end of the base`, "C"), Nm("d", T`Point on the 1st side`, "D"), Nm("e", T`Point on the 2nd side`, "E")],
  build(L, v) {
    const { a: A, b: B, c: C, d: D, e: E } = v, base = v.find === "bc", ad = +v.ad, db = +v.db, bc = base ? +v.de * (ad + db) / ad : +v.bc, de = base ? +v.de : bc * ad / (ad + db);
    const p = parallelCut(L, ad / (ad + db), [A, B, C, D, E]), known = base ? `${D}${E} = ${num(de)}` : `${B}${C} = ${num(bc)}`, goal = base ? B + C : D + E;
    L.len("l1", p.A, p.D, num(ad), { side: 1 }); L.len("l2", p.D, p.B, num(db), { side: 1 }); if (base) L.len("lb", p.D, p.E, num(de), { side: 1 }); else L.len("lb", p.B, p.C, num(bc), { side: 1 });
    L.question = [`Δ${A}${B}${C}: ${D}${E} ∥ ${B}${C}, ${A}${D} = ${num(ad)}, ${D}${B} = ${num(db)}, ${known}.`, `${T`Find`}: ${goal}.`];
    L.chips = [T`Similar triangles`];
    given(L, [`${D}${E} ∥ ${B}${C}`, `${A}${D} = ${num(ad)}`, `${D}${B} = ${num(db)}`, known], T`The line is parallel to the base.`, ["de", "bc"]);
    step(L, T`The two triangles are similar`, [`∠${A}${D}${E} ≅ ∠${A}${B}${C}`, `∠${D}${A}${E} ≅ ∠${B}${A}${C}`, `∴ Δ${A}${D}${E} ~ Δ${A}${B}${C}`], T`Corresponding angles are congruent and ∠${A} is common (AA test).`, ["de", "bc"]);
    step(L, T`Corresponding sides`, [`${D}${E}/${B}${C} = ${A}${D}/${A}${B}`, `${A}${B} = ${num(ad)} + ${num(db)} = ${num(ad + db)}`, ...(base ? [`${num(de)}/${B}${C} = ${num(ad)}/${num(ad + db)}`, `${B}${C} = (${num(de)} × ${num(ad + db)})/${num(ad)}`, `${B}${C} ${eq(bc)}`] : [`${D}${E}/${num(bc)} = ${num(ad)}/${num(ad + db)}`, `${D}${E} ${eq(de)}`])], T`Use the whole side ${A}${B}, not only the lower part.`, [base ? "bc" : "de"], true);
    L.answers.push(`${goal} ${eq(base ? bc : de)} cm`);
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
  fields: [Nm("ab", T`Diameter`, "AB"), Nm("c", T`Third point on the circle`, "C"), S("at", T`Angle given at`, "0", [["0", T`1st end of the diameter`], ["1", T`2nd end of the diameter`]]), F("a", T`Its measure (°)`, 35), S("find", T`Find`, "other", [["other", T`The other acute angle`], ["right", T`The angle at the point on the circle`]])],
  build(L, v) {
    const [A, B] = v.ab, C = v.c, right = v.find === "right", at = +v.at, a = +v.a, R = 2.2;
    if (a >= 90) L.wrong(T`This angle must be less than 90°.`);
    const angA = at === 0 ? a : 90 - a, P = [-R, 0], Q = [R, 0], X = polar([0, 0], R, 2 * angA);
    L.circle("c", [0, 0], R, { c: "blue" }); L.seg("ab", P, Q, { c: "mint" }); L.seg("ac", P, X); L.seg("bc", Q, X); L.right("r", X, P, Q);
    if (at === 0) L.ang("given", P, Q, X, `${num(a)}°`); else L.ang("given", Q, P, X, `${num(a)}°`);
    L.pt(A, P, { away: [0, 0] }); L.pt(B, Q, { away: [0, 0] }); L.pt(C, X, { away: [0, 0] });
    const g1 = at === 0 ? `∠${C}${A}${B}` : `∠${C}${B}${A}`, g2 = at === 0 ? `∠${C}${B}${A}` : `∠${C}${A}${B}`, ans = 90 - a;
    L.question = [`${A}${B} ${T`is a diameter and`} ${C} ${T`is a point on the circle`}. ${g1} = ${num(a)}°.`, `${T`Find`}: ${right ? `∠${A}${C}${B}` : g2}.`];
    L.chips = [T`Angle in a semicircle`];
    given(L, [`${A}${B} ${T`is a diameter`}`, `${g1} = ${num(a)}°`], T`${C} lies on the circle.`, ["ab"]);
    step(L, T`Angle in a semicircle`, [`∠${A}${C}${B} = 90°`], T`An angle inscribed in a semicircle is a right angle.`, ["ac", "bc", "r"], right);
    if (right) { L.answers.push(`∠${A}${C}${B} = 90°`); return done(L); }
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

/* ---------- questions with parts (a), (b), (c) ---------- */
/* v.parts, from the question: [[what, "(a)"], ...] in its own order. The label goes in front of the step and the answer */
const partsOf = (v, all) => { const list = (Array.isArray(v.parts) ? v.parts : []).filter(p => all.includes(p[0])); return list.length ? list : all.map(k => [k, ""]); };
const tagged = (tag, text) => (tag ? tag + " " : "") + text;

/* two segments AF and BE cross at D; AB ∥ EF, and often a third line CD ∥ both */
const says = (v, k, x) => (v.text && v.text[k]) || num(x);
def({
  id: "x-crossing", chapter: "similarity", name: T`Two crossing segments and parallel lines`,
  fields: [
    S("find", T`Find`, "far", [["far", "{d}{e}"], ["near", "{b}{d}"], ["ab", "{a}{b}"], ["ef", "{e}{f}"], ["cd", "{c}{d}"]]),
    F("ab", T`Length {a}{b}`, 6, { show: v => v.find !== "ab" }), F("ef", T`Length {e}{f}`, 10, { show: v => v.find !== "ef" }),
    F("near", T`Length {b}{d}`, 4, { show: v => v.find !== "near" && v.find !== "cd" }), F("far", T`Length {d}{e}`, 6, { show: v => v.find !== "far" && v.find !== "cd" }),
    S("third", T`A third parallel line {c}{d}`, "yes", [["yes", T`Yes`], ["also", T`Yes, find its length too`], ["no", T`No`]], { show: v => v.find !== "cd" }),
    Nm("a", T`1st end of the first segment`, "A"), Nm("b", T`2nd end of the first segment`, "B"), Nm("c", T`Point under the crossing`, "C", { show: v => v.third !== "no" }), Nm("d", T`Where they cross`, "D"), Nm("e", T`1st end of the second segment`, "E"), Nm("f", T`2nd end of the second segment`, "F")
  ],
  build(L, v) {
    const { a: A, b: B, c: C, d: D, e: E, f: Fn, find } = v, only = find === "cd", third = only || v.third !== "no", mid = only || v.third === "also";
    let ab = +v.ab, ef = +v.ef, near_ = +v.near, far = +v.far;
    if (only) { near_ = ab; far = ef; }
    else if (find === "far") far = near_ * ef / ab; else if (find === "near") near_ = far * ab / ef; else if (find === "ab") ab = ef * near_ / far; else ef = ab * far / near_;
    const cd = ab * ef / (ab + ef);
    /* drawn to scale where a figure like the book's allows it: AB leans by "lean" on the base AE, and BE has its true length */
    const be = near_ + far;
    let base = null, lean = 78;
    for (const t of [78, 68, 58, 48, 90, 100, 112]) {
      const c = Math.cos(t * Math.PI / 180), under = be * be - ab * ab * (1 - c * c), w = under > 0 ? ab * c + Math.sqrt(under) : -1;
      if (w > 0.35 * Math.max(ab, ef) && w < 6 * Math.max(ab, ef) && Math.max(ab, ef) < 7 * Math.min(ab, ef)) { base = w; lean = t; break; }
    }
    L.notToScale = base === null;
    const k0 = L.notToScale ? { ab: 2, ef: 2 * Math.min(2.4, Math.max(0.45, ef / ab)), w: 4.6 } : { ab, ef, w: base }, up = polar([0, 0], 1, lean);
    const z = fit(5.6, k0.w + Math.max(0, up[0] * k0.ef), 1.35 * k0.ef * up[1], 1.35 * k0.ab * up[1]);
    const pa = [0, 0], pe = [k0.w * z, 0], pb = mul(up, k0.ab * z), pf = add(pe, mul(up, k0.ef * z)), pd = K.v.cut(pa, pf, pb, pe), pc = K.v.cut(pd, add(pd, up), pa, pe);
    L.poly("far", [pd, pf, pe], { c: "mint", hidden: true }); L.poly("near", [pd, pa, pb], { c: "blue", hidden: true });
    if (mid) { L.poly("left", [pe, pa, pb], { c: "blue", hidden: true }); L.poly("right", [pa, pe, pf], { c: "mint", hidden: true }); }
    L.seg("AE", pa, pe, { thin: true }); L.seg("AB", pa, pb, { c: "blue" }); L.seg("EF", pe, pf, { c: "mint" }); L.seg("AF", pa, pf); L.seg("BE", pb, pe);
    if (third) L.seg("CD", pc, pd, { c: "gold" });
    const inside = [pd[0], pd[1] - 0.6];
    L.pt(A, pa, { away: inside }); L.pt(B, pb, { away: inside }); L.pt(E, pe, { away: inside }); L.pt(Fn, pf, { away: inside }); L.pt(D, pd, { toward: [pd[0], pd[1] + 1] }); if (third) L.pt(C, pc, { away: pd });
    const small = s => /^[a-z]$/.test(s || "") ? s : "", letters = { [find]: small(v.letter), cd: small(only ? v.letter : v.letter2) };
    const at = { ab: [pa, pb, pe, A + B, ab], ef: [pe, pf, pa, E + Fn, ef], near: [pb, pd, pa, B + D, near_], far: [pd, pe, pa, D + E, far], cd: [pc, pd, pa, C + D, cd] };
    const sought = [...(only ? [] : [find]), ...(mid ? ["cd"] : [])], shown = ["ab", "ef", ...(only ? [] : ["near", "far"]), ...(mid ? ["cd"] : [])], unknown = k => letters[k] || at[k][3];
    for (const k of shown) { const [p, q, away, , x] = at[k]; if (sought.includes(k)) { L.len("q" + k, p, q, letters[k] || "?", { c: "coral", away }); L.len("l" + k, p, q, num(x), { c: "coral", away, hidden: true }); } else L.len("l" + k, p, q, says(v, k, x), { c: "gold", away }); }
    /* the triangles as the question names them, if it does: they must match corner by corner */
    const twin = { [D]: D, [A]: Fn, [Fn]: A, [B]: E, [E]: B };
    let t1 = v.t1 || D + Fn + E, t2 = v.t2 || D + A + B;
    if ([...t1].map(c => twin[c]).join("") !== t2) L.wrong(T`Δ${t1} ~ Δ${t2} is not right for this figure. The corners must match: Δ${t1} ~ Δ${[...t1].map(c => twin[c] || c).join("")}.`);
    const sides = [[0, 1], [1, 2], [0, 2]].map(([i, j]) => [t1[i] + t1[j], t2[i] + t2[j]]), upper = t1.includes(Fn);
    const givens = shown.filter(k => !sought.includes(k)).map(k => `${at[k][3]} = ${says(v, k, at[k][4])} cm`), rows = `${A + B} ∥ ${third ? C + D + " ∥ " : ""}${E + Fn}`;
    const unknowns = sought.filter(k => letters[k]).map(k => `${at[k][3]} = ${letters[k]} cm`);
    const labelled = Array.isArray(v.parts) && v.parts.length > 0, parts = partsOf(v, ["similar", "ratio", "value", "cd"]).filter(p => (p[0] !== "value" || !only) && (p[0] !== "cd" || mid)), tag = k => (parts.find(p => p[0] === k) || [])[1] || "", asked = k => parts.some(p => p[0] === k);
    const line = k => k === "similar" ? T`Show that Δ${t1} ~ Δ${t2}.` : k === "ratio" ? T`Write the ratio of the corresponding sides of Δ${t1} and Δ${t2}.` : T`Find ${unknown(k === "cd" ? "cd" : find)}.`;
    L.question = [T`In the figure, ${rows}. Segments ${A + Fn} and ${B + E} intersect at ${D}.`, [...givens, ...unknowns].join(", ") + ".", ...parts.filter(p => labelled || p[0] === "value" || p[0] === "cd").map(([k, t]) => tagged(t, line(k)))];
    L.chips = [T`AA test of similarity`];
    given(L, [rows, ...givens, ...unknowns], T`${A + Fn} and ${B + E} cross each other at ${D}.`, ["AB", "EF"]);
    if (!only) {
      const pairs = [[Fn + D + E, A + D + B], [D + Fn + E, D + A + B]].map(p => upper ? p : [p[1], p[0]]);
      L.beat({ title: tagged(tag("similar"), T`In Δ${t1} and Δ${t2}`), m: pairs.map(([p, q]) => `∠${p} ≅ ∠${q}`), r: T`vertically opposite angles; alternate angles, ${E + Fn} ∥ ${A + B}`, w: T`The two triangles have two equal angles.`, on: ["far", "near"], hot: ["far", "near"] });
      L.beat({ kind: "theorem", key: true, title: tagged(tag("similar"), T`So the triangles are similar`), m: [`Δ${t1} ~ Δ${t2}`], r: T`AA test of similarity`, w: T`Two pairs of equal angles are enough.`, hot: ["far", "near"] });
      L.beat({ key: true, title: tagged(tag("ratio"), T`The ratio of the corresponding sides`), m: [sides.map(([p, q]) => `${p}/${q}`).join(" = ")], r: T`corresponding sides of similar triangles`, w: T`Corresponding sides are in the same ratio.`, hot: ["far", "near"] });
    }
    const worthOf = {}, worth = (k, n, d) => { const x = at[k][4], whole = Number.isInteger(n) && Number.isInteger(d) && !Number.isInteger(x) ? K.m.frac(n, d) : null; worthOf[k] = exact4(x) || !whole ? eq(x) : `= ${whole} ≈ ${num(x)}`; return [`${unknown(k)} ${worthOf[k]}`]; };
    if (!only && (asked("value") || !labelled)) {
      const s_ = k => k === find ? unknown(k) : says(v, k, at[k][4]), [n1, n2, n3] = { far: ["ef", "near", "ab"], near: ["far", "ab", "ef"], ab: ["ef", "near", "far"], ef: ["ab", "far", "near"] }[find];
      L.beat({ title: tagged(tag("value"), T`Put in the values`), m: [`${E + Fn}/${A + B} = ${D + E}/${D + B}`, `${s_("ef")}/${s_("ab")} = ${s_("far")}/${s_("near")}`, `${unknown(find)} = (${s_(n1)} × ${s_(n2)})/${s_(n3)}`, ...worth(find, v.text && (v.text[n1] || v.text[n2] || v.text[n3]) ? NaN : at[n1][4] * at[n2][4], at[n3][4])], w: T`Cross multiply.`, on: ["l" + find], off: ["q" + find], hot: ["l" + find], key: true });
    }
    if (mid) {
      L.beat({ title: tagged(tag("cd"), T`In Δ${A + B + E}, ${C + D} ∥ ${A + B}`), m: [`Δ${E + C + D} ~ Δ${E + A + B}`, `${C + D}/${A + B} = ${E + C}/${E + A} …(1)`], r: T`AA test of similarity`, w: T`A line parallel to one side cuts off a similar triangle.`, on: ["left"], off: ["far", "near"], hot: ["left"] });
      L.beat({ title: tagged(tag("cd"), T`In Δ${A + E + Fn}, ${C + D} ∥ ${E + Fn}`), m: [`Δ${A + C + D} ~ Δ${A + E + Fn}`, `${C + D}/${E + Fn} = ${A + C}/${A + E} …(2)`], r: T`AA test of similarity`, w: T`The same from the other side.`, on: ["right"], off: ["left"], hot: ["right"] });
      const [p, q] = [says(v, "ab", ab), says(v, "ef", ef)], plain = !(v.text && (v.text.ab || v.text.ef)), n = unknown("cd");
      L.beat({ key: true, title: tagged(tag("cd"), T`Add (1) and (2)`), m: [`${C + D}/${A + B} + ${C + D}/${E + Fn} = (${E + C} + ${A + C})/${A + E} = 1`, `${n}/${p} + ${n}/${q} = 1`, `${n} = (${p} × ${q})/(${p} + ${q})`, ...worth("cd", plain ? ab * ef : NaN, ab + ef)], w: T`${A + C} and ${C + E} together make ${A + E}.`, on: ["lcd"], off: ["qcd", "right"], hot: ["lcd"] });
      L.check("middle line", cd / ab + cd / ef, 1, 1e-9);
      if (!L.notToScale) L.check("middle line drawn", dist(pc, pd) / dist(pa, pb), cd / ab, 1e-6);
    }
    for (const [k, t] of parts) {
      if (!labelled && k !== "value" && k !== "cd") continue;
      const u = k === "cd" ? "cd" : find;
      L.answers.push(tagged(t, k === "similar" ? `Δ${t1} ~ Δ${t2}` : k === "ratio" ? sides.map(([p, q]) => `${p}/${q}`).join(" = ") : `${letters[u] ? letters[u] + " = " : ""}${at[u][3]} ${worthOf[u] || eq(at[u][4])} cm`));
    }
    L.check("ratio", far / near_, ef / ab, 1e-9);
    if (!L.notToScale) L.check("crossing", dist(pd, pe) / dist(pd, pb), ef / ab, 1e-6);
    L.beat({ kind: "answer", head: T`Answer`, title: T`Answers`, m: [...L.answers], key: true, w: T`These are the final answers.` });
  }
});

/* a cone and a cylinder with the same base and the same height, often one inside the other */
def({
  id: "x-cone-inside", chapter: "mensuration", name: T`A cone inside a cylinder of the same base and height`,
  fields: [
    S("form", T`Given`, "letter", [["letter", T`The radius is r, the height is some times r`], ["ratio", T`Ratio of the radius to the height`], ["number", T`The radius and the height`]]),
    F("k", T`Height ÷ radius`, 2, { show: v => v.form === "letter" }),
    F("p", T`First part of the ratio`, 3, { show: v => v.form === "ratio" }), F("q", T`Second part of the ratio`, 4, { show: v => v.form === "ratio" }),
    F("r", T`Radius (cm)`, 7, { show: v => v.form === "number" }), F("h", T`Height (cm)`, 24, { show: v => v.form === "number" }),
    S("ask", T`Find`, "all", [["all", T`All of these`], ["volume", T`Ratio of the volumes`], ["slant", T`Slant height of the cone`], ["curved", T`Ratio of the curved surface areas`]])
  ],
  build(L, v) {
    /* every length is a number of "u": cm, r, or the x of the ratio */
    const form = v.form === "number" || v.form === "ratio" ? v.form : "letter", u = { letter: "r", ratio: "x", number: "" }[form];
    const r = form === "letter" ? 1 : form === "ratio" ? +v.p : +v.r, h = form === "letter" ? +v.k : form === "ratio" ? +v.q : +v.h;
    const root = surd(r * r + h * h), cm = form === "number" ? " cm" : "", of = (n, t) => n === 1 && t ? t : num(n) + t, slant = root.exact ? of(root.k, u) : root.text + (u ? " " + u : "");
    const ask = v.ask || "all", parts = partsOf(v, ask === "all" ? ["volume", "slant", "curved"] : [ask]);
    const s = Math.min(1.7 / r, 3.6 / h), R = Math.max(0.6, r * s), H = Math.max(1.2, h * s), flat = 0.28;
    L.notToScale = Math.abs(R - r * s) > 1e-9 || Math.abs(H - h * s) > 1e-9;
    L.ellipse("bottom", [0, 0], R, R * flat, { back: true, c: "blue" }); L.ellipse("top", [0, H], R, R * flat, { c: "blue" });
    L.seg("w1", [-R, 0], [-R, H], { c: "blue" }); L.seg("w2", [R, 0], [R, H], { c: "blue" });
    L.seg("s1", [-R, 0], [0, H], { c: "coral" }); L.seg("s2", [R, 0], [0, H], { c: "coral" });
    L.seg("ht", [0, 0], [0, H], { c: "gold", dash: true }); L.seg("rad", [0, 0], [R, 0], { c: "mint" }); L.right("sq", [0, 0], [R, 0], [0, H]);
    L.len("lr", [0, 0], [R, 0], of(r, u), { c: "mint", side: 1 }); L.len("lh", [0, 0], [0, H], of(h, u), { c: "gold", side: 1 }); L.len("ll", [R, 0], [0, H], "l", { c: "coral", side: -1 });
    /* turned round: the cone first */
    const turned = Array.isArray(v.turned) ? v.turned : [], colon = (what, a, b) => turned.includes(what) ? `${b} : ${a}` : `${a} : ${b}`;
    const want = { volume: turned.includes("volume") ? T`Ratio of the volume of the cone to the volume of the cylinder` : T`Ratio of the volume of the cylinder to the volume of the cone`, slant: T`Slant height of the cone`, curved: turned.includes("curved") ? T`Ratio of the curved surface area of the cone to that of the cylinder` : T`Ratio of the curved surface area of the cylinder to that of the cone` };
    L.question = [T`A cone is placed inside a cylinder. Both have the same base and the same height.`, form === "letter" ? T`The radius of the base is r and the height is ${of(h, u)}.` : form === "ratio" ? T`The ratio of the radius to the height is ${num(r)} : ${num(h)}.` : T`The radius of the base is ${num(r)} cm and the height is ${num(h)} cm.`, `${T`Find`}:`, ...parts.map(([p, t]) => tagged(t, want[p]) + ".")];
    L.chips = [T`Cone`, T`Cylinder`];
    given(L, [form === "letter" ? `${T`Radius`} = r` : `r = ${of(r, u)}${cm}`, `h = ${of(h, u)}${cm}`], T`The cone and the cylinder have the same radius and the same height.`, ["rad", "ht"]);
    let known = false;
    const slantStep = tag => { known = true;
      const w = u ? u + "²" : "", sq = (n, t) => u ? (n === 1 ? t + "²" : `(${of(n, t)})²`) : `${num(n)}²`;
      step(L, tagged(tag, T`Slant height of the cone`), [`l² = r² + h²`, `= ${sq(r, u)} + ${sq(h, u)}`, `= ${of(round(r * r, 6), w)} + ${of(round(h * h, 6), w)} = ${of(round(r * r + h * h, 6), w)}`, `l = ${slant}${cm}`, ...(root.exact || u ? [] : [`l ≈ ${num(Math.hypot(r, h))} cm`])], T`The radius, the height and the slant height make a right angled triangle.`, ["rad", "ht", "s2"], true); };
    for (const [what, tag] of parts) {
      if (what === "volume") {
        step(L, tagged(tag, T`Ratio of the volumes`), [`${T`Volume of the cylinder`} = πr²h`, `${T`Volume of the cone`} = 1/3 πr²h`, `πr²h ÷ (1/3 πr²h) = 3/1`], T`πr²h is on both sides, so it cancels.`, ["w1", "w2", "s1", "s2"], true);
        L.answers.push(tagged(tag, `${turned.includes(what) ? T`Volumes, cone : cylinder` : T`Volumes, cylinder : cone`} = ${colon(what, "3", "1")}`));
        L.check("volumes", Math.PI * r * r * h / (Math.PI * r * r * h / 3), 3, 1e-9);
      } else if (what === "slant") {
        if (!known) slantStep(tag);
        L.answers.push(tagged(tag, `${T`Slant height`} l = ${slant}${u ? "" : " cm" + (root.exact ? "" : ` ≈ ${num(Math.hypot(r, h))} cm`)}`));
        L.check("slant", root.exact ? root.k : root.k * Math.sqrt(root.rest), Math.hypot(r, h), 1e-6);
      } else {
        if (!known) slantStep("");
        /* 2πrh : πrl = 2h : l, then in whole numbers and with the root only once */
        const first = `${num(2 * h)}${u} : ${slant}`;
        let left = "", right = "";
        for (const z of [1, 2, 4, 5, 10, 20]) {
          const up = surd((r * r + h * h) * z * z), [p, q] = ratio(2 * h * z, up.k);
          if (!Number.isInteger(p) || !Number.isInteger(q) || !Number.isInteger(up.exact ? 1 : up.rest) || Math.abs(p * up.k - q * 2 * h * z) > 1e-9 * p * up.k) continue;
          const times = (n, k) => n === 1 ? `√${k}` : `${num(n)}√${k}`;
          [left, right] = up.exact ? [num(p), num(q)] : p % up.rest === 0 ? [times(p / up.rest, up.rest), num(q)] : [num(p), times(q, up.rest)];
          L.check("curved", p / (q * (up.exact ? 1 : Math.sqrt(up.rest))), 2 * h / Math.hypot(r, h), 1e-6);
          break;
        }
        if (!left) [left, right] = [num(2 * h), root.text];
        step(L, tagged(tag, T`Ratio of the curved surface areas`), [`${T`Curved surface area of the cylinder`} = 2πrh`, `${T`Curved surface area of the cone`} = πrl`, `2πrh : πrl = 2h : l`, `= ${first}`, ...(first === `${left} : ${right}` ? [] : [`= ${left} : ${right}`])], T`πr is in both areas, so it cancels.`, ["w1", "w2", "s1", "s2"], true);
        L.answers.push(tagged(tag, `${turned.includes(what) ? T`Curved surface areas, cone : cylinder` : T`Curved surface areas, cylinder : cone`} = ${colon(what, left, right)}`));
      }
    }
    done(L);
  }
});

/* ---------- short questions that are often one part of a longer one ---------- */
/* a right angled triangle from two of its sides */
const RATIOS = { sin: ["opp", "hyp"], cos: ["adj", "hyp"], tan: ["opp", "adj"], cosec: ["hyp", "opp"], sec: ["hyp", "adj"], cot: ["adj", "opp"] };
/* A at the left foot, B the right angle, C above it */
function rightTriangle(L, [A, B, C], ab, bc) {
  const s = Math.min(4.2 / ab, 3.4 / bc), w = Math.max(1.1, ab * s), h = Math.max(1.1, bc * s);
  L.notToScale = Math.abs(w - ab * s) > 1e-9 || Math.abs(h - bc * s) > 1e-9;
  const a = [0, 0], b = [w, 0], c = [w, h], o = [w * 2 / 3, h / 3];
  L.seg("AB", a, b, { c: "blue" }); L.seg("BC", b, c, { c: "mint" }); L.seg("AC", a, c, { c: "coral" }); L.right("r", b, a, c);
  for (const [n, p_] of [[A, a], [B, b], [C, c]]) L.pt(n, p_, { away: o });
  return { a, b, c, o };
}
/* the two sides given and the third: legs AB, BC and hypotenuse AC, each with its square and how it is written */
function threeSides(L, v, [A, B, C]) {
  const have = v.have || "legs", p = +v.p, q = +v.q;
  if (have !== "legs" && p <= q) L.wrong(T`The hypotenuse is the longest side, so it must be longer than the other side.`);
  const sq = have === "legs" ? { AB: p * p, BC: q * q, AC: p * p + q * q } : have === "hyp-ab" ? { AC: p * p, AB: q * q, BC: p * p - q * q } : { AC: p * p, BC: q * q, AB: p * p - q * q };
  const missing = have === "legs" ? "AC" : have === "hyp-ab" ? "BC" : "AB", name = { AB: A + B, BC: B + C, AC: A + C }, out = {};
  for (const k in sq) { const w = surd(round(sq[k], 6)); out[k] = { x: Math.sqrt(sq[k]), text: w.exact ? num(w.k) : w.text, s: w }; }
  const work = missing === "AC" ? [`${name.AC}² = ${name.AB}² + ${name.BC}²`, `= ${num(out.AB.x)}² + ${num(out.BC.x)}² = ${num(sq.AC)}`, `${name.AC} = ${out.AC.text}`]
    : [`${name[missing]}² = ${name.AC}² − ${name[missing === "BC" ? "AB" : "BC"]}²`, `= ${num(p)}² − ${num(q)}² = ${num(sq[missing])}`, `${name[missing]} = ${out[missing].text}`];
  return { out, missing, name, work, givens: ["AB", "BC", "AC"].filter(k => k !== missing).map(k => `${name[k]} = ${num(out[k].x)} cm`) };
}
/* one side over another, with whole numbers in lowest terms: 5/13, 2/√5, √3/2 */
const over = (x, under) => under && !x.s.exact && x.s.k !== 1 ? `(${x.text})` : x.text;
function share(x, y) {
  const [a, b] = [x.s, y.s], rx = a.exact ? 1 : a.rest, ry = b.exact ? 1 : b.rest;
  if (![rx, ry].every(Number.isInteger)) return `${over(x)}/${over(y, true)}`;
  const [p, q] = ratio(a.k, b.k), g_ = gcd(rx, ry), u = rx / g_, w = ry / g_, top = u === 1 ? num(p) : (p === 1 ? "" : num(p)) + "√" + u, low = w === 1 ? num(q) : (q === 1 ? "" : num(q)) + "√" + w;
  return low === "1" ? top : `${top}/${w !== 1 && q !== 1 ? `(${low})` : low}`;
}
const HAVE = () => S("have", T`Given`, "legs", [["legs", T`Both sides making the right angle`], ["hyp-ab", T`Hypotenuse and the side between the 1st and 2nd letters`], ["hyp-bc", T`Hypotenuse and the side between the 2nd and 3rd letters`]]);
def({
  id: "x-right-ratio", chapter: "trigonometry", name: T`Ratios from two sides of a right angled triangle`,
  fields: [Nm("names", T`Triangle (the right angle at the 2nd letter)`, "PQR"), HAVE(), F("p", T`1st given side (the hypotenuse, if given)`, 12), F("q", T`2nd given side`, 5),
    S("one", T`Find`, "sin", Object.keys(RATIOS).map(k => [k, k])), S("at", T`Of the angle`, "0", [["0", T`1st corner`], ["2", T`3rd corner`]])],
  build(L, v) {
    const [A, B, C] = v.names, want = (Array.isArray(v.wants) && v.wants.length ? v.wants : [[v.one, +v.at]]);
    if (!want.every(([f, at]) => RATIOS[f] && (at === 0 || at === 2))) L.cannot(T`This question cannot be solved with these values.`);
    const { out, missing, name, work, givens } = threeSides(L, v, v.names), P = rightTriangle(L, v.names, out.AB.x, out.BC.x);
    for (const [k, x, y] of [["AB", "a", "b"], ["BC", "b", "c"], ["AC", "a", "c"]]) if (k !== missing) L.len("l" + k, P[x], P[y], num(out[k].x), { away: P.o }); else L.len("l" + k, P[x], P[y], out[k].text, { away: P.o, c: "gold", hidden: true });
    for (const at of new Set(want.map(w => w[1]))) L.ang("g" + at, at ? P.c : P.a, P.b, at ? P.a : P.c, "", { c: "violet" });
    const letter = at => v.names[at];
    L.question = [T`In Δ${v.names}, ∠${B} = 90°, ${givens.join(", ")}.`, `${T`Find`}: ${want.map(([f, at]) => `${f} ${letter(at)}`).join(", ")}.`];
    L.chips = [T`Trigonometric ratios`];
    given(L, [`∠${B} = 90°`, ...givens], T`The side opposite the right angle is the hypotenuse.`, ["AC"]);
    const sideOf = (role, at) => role === "hyp" ? "AC" : (role === "opp") === (at === 0) ? "BC" : "AB", needs = want.some(([f, at]) => RATIOS[f].some(role => sideOf(role, at) === missing));
    if (needs) L.beat({ title: T`Find the third side`, m: work, r: T`Pythagoras theorem`, w: T`The ratio needs all the sides it uses.`, hot: [missing], on: ["l" + missing], key: true });
    for (const [f, at] of want) {
      const [n, d] = RATIOS[f].map(role => sideOf(role, at)), words = { opp: T`opposite side`, adj: T`adjacent side`, hyp: T`hypotenuse` };
      const x = out[n], y = out[d], value = share(x, y);
      step(L, `${f} ${letter(at)}`, [`${f} ${letter(at)} = ${words[RATIOS[f][0]]}/${words[RATIOS[f][1]]}`, `= ${name[n]}/${name[d]}`, `= ${over(x)}/${over(y, true)}`, ...(value === `${over(x)}/${over(y, true)}` ? [] : [`= ${value}`])], T`The sides are named from the angle ${letter(at)}.`, [n, d, "g" + at], true);
      L.answers.push(`${f} ${letter(at)} = ${value}`);
      const th = at ? Math.atan2(out.AB.x, out.BC.x) : Math.atan2(out.BC.x, out.AB.x);
      L.check(f, x.x / y.x, { sin: Math.sin(th), cos: Math.cos(th), tan: Math.tan(th), cosec: 1 / Math.sin(th), sec: 1 / Math.cos(th), cot: 1 / Math.tan(th) }[f], 1e-9);
    }
    L.check("right angle", out.AB.x ** 2 + out.BC.x ** 2, out.AC.x ** 2, 1e-6);
    done(L);
  }
});
def({
  id: "x-right-size", chapter: "pythagoras", name: T`Area and perimeter of a right angled triangle`,
  fields: [Nm("names", T`Triangle (the right angle at the 2nd letter)`, "ABC"), HAVE(), F("p", T`1st given side (the hypotenuse, if given)`, 9), F("q", T`2nd given side`, 12), S("find", T`Find`, "both", [["area", T`Area`], ["perimeter", T`Perimeter`], ["both", T`Both`]])],
  build(L, v) {
    const { out, missing, name, work, givens } = threeSides(L, v, v.names), P = rightTriangle(L, v.names, out.AB.x, out.BC.x), [, B] = v.names, find = v.find || "both", all = v.three;
    for (const [k, x, y] of [["AB", "a", "b"], ["BC", "b", "c"], ["AC", "a", "c"]]) if (k !== missing || all) L.len("l" + k, P[x], P[y], num(out[k].x), { away: P.o }); else L.len("l" + k, P[x], P[y], out[k].text, { away: P.o, c: "gold", hidden: true });
    const facts = all ? ["AB", "BC", "AC"].map(k => `${name[k]} = ${num(out[k].x)} cm`) : givens;
    L.question = [all ? T`The sides of a triangle are ${["AB", "BC", "AC"].map(k => num(out[k].x) + " cm").join(", ")}.` : T`In Δ${v.names}, ∠${B} = 90°, ${givens.join(", ")}.`, `${T`Find`}: ${find === "area" ? T`its area` : find === "perimeter" ? T`its perimeter` : T`its area and perimeter`}.`];
    L.chips = [all ? T`Converse of Pythagoras theorem` : T`Pythagoras theorem`];
    given(L, all ? facts : [`∠${B} = 90°`, ...facts], all ? T`First see whether the triangle is right angled.` : T`The two sides at the right angle are the base and the height.`, ["AB", "BC"]);
    if (all) L.beat({ title: T`The triangle is right angled`, m: [`${num(out.AC.x)}² = ${num(out.AC.x ** 2)}`, `${num(out.AB.x)}² + ${num(out.BC.x)}² = ${num(out.AB.x ** 2)} + ${num(out.BC.x ** 2)} = ${num(out.AB.x ** 2 + out.BC.x ** 2)}`, `∴ ∠${B} = 90°`], r: T`Converse of Pythagoras theorem`, w: T`The square of the longest side equals the sum of the squares of the other two.`, hot: ["AC"], key: true });
    else if (find !== "area" || missing !== "AC") L.beat({ title: T`Find the third side`, m: work.map((l, i) => i === work.length - 1 ? l + " cm" : l), r: T`Pythagoras theorem`, w: T`Two sides of a right angled triangle give the third.`, hot: [missing], on: ["l" + missing], key: true });
    if (find !== "perimeter") {
      const area = out.AB.x * out.BC.x / 2;
      step(L, T`Area`, [`= 1/2 × ${name.AB} × ${name.BC}`, `= 1/2 × ${out.AB.text} × ${out.BC.text}`, `${eq(area)} cm²`], T`Half of base multiplied by height.`, ["AB", "BC"], true);
      L.answers.push(`${T`Area`} ${eq(area)} cm²`);
    }
    if (find !== "area") {
      const sum = out.AB.x + out.BC.x + out.AC.x;
      step(L, T`Perimeter`, [`= ${name.AB} + ${name.BC} + ${name.AC}`, `= ${out.AB.text} + ${out.BC.text} + ${out.AC.text}`, `${eq(sum)} cm`], T`Add the three sides.`, ["AB", "BC", "AC"], true);
      L.answers.push(`${T`Perimeter`} ${eq(sum)} cm`);
    }
    L.check("right angle", out.AB.x ** 2 + out.BC.x ** 2, out.AC.x ** 2, 1e-6);
    done(L);
  }
});
/* ΔABC ~ ΔPQR: one pair of matching sides and one more side */
def({
  id: "x-sim-one", chapter: "similarity", name: T`Similar triangles: one pair of sides gives another side`,
  fields: [Nm("one", T`First triangle`, "ABC"), Nm("two", T`Second triangle`, "PQR"), F("a", T`1st side of the first`, 4), F("d", T`1st side of the second`, 6),
    S("which", T`The other pair`, "1", [["1", T`2nd sides`], ["2", T`3rd sides`]]), S("side", T`The given one belongs to`, "first", [["first", T`First triangle`], ["second", T`Second triangle`]]), F("b", T`Its length`, 8)],
  build(L, v) {
    const [A, B, C] = v.one, [P, Q, R] = v.two, a = +v.a, d = +v.d, b = +v.b, second = v.which === "2", first = v.side !== "second", start = +v.start || 0;
    /* the pairs of sides, from the one that is given for both */
    const pairs = [[A + B, P + Q], [B + C, Q + R], [A + C, P + R]], base = pairs[start], other = pairs[(start + (second ? 2 : 1)) % 3];
    const have = first ? other[0] : other[1], want = first ? other[1] : other[0], x = first ? b * d / a : b * a / d;
    const k = Math.min(2.2, Math.max(0.5, d / a)), s = 2.7 / Math.max(1, k), shape = [[0, 0], [2, 0], [0.7, 1.35]], m = p => [p[0] * s * 0.95, p[1] * s * 0.95];
    const one = triangle(L, "a", [0, 0], [A, B, C], shape.map(m), { c: "blue" }), two = triangle(L, "b", [2 * s + 1.1, 0], [P, Q, R], shape.map(p => mul(m(p), k)), { c: "mint" });
    L.notToScale = true;
    const spot = (t, i) => [t[i], t[(i + 1) % 3], t[(i + 2) % 3]], place = (id, t, i, text, o) => { const [p, q, away] = spot(t, i); L.len(id, p, q, text, Object.assign({ away }, o)); };
    const i1 = start, i2 = (start + (second ? 2 : 1)) % 3, order = [0, 1, 2];
    place("l1", one, order[i1], num(a)); place("l2", two, order[i1], num(d)); place("l3", first ? one : two, order[i2], num(b)); place("q", first ? two : one, order[i2], "?", { c: "coral" }); place("x", first ? two : one, order[i2], num(x), { c: "coral", hidden: true });
    const facts = [`${base[0]} = ${num(a)} cm`, `${base[1]} = ${num(d)} cm`, `${have} = ${num(b)} cm`];
    L.question = [`Δ${v.one} ~ Δ${v.two}. ${facts.join(", ")}.`, T`Find ${want}.`];
    L.chips = [T`Similar triangles`];
    given(L, [`Δ${v.one} ~ Δ${v.two}`, ...facts], T`The order of the letters shows which sides match.`, []);
    L.beat({ title: T`Corresponding sides are proportional`, m: [pairs.map(([p, q]) => `${p}/${q}`).join(" = ")], r: T`corresponding sides of similar triangles`, w: T`This one ratio works for all three pairs.`, hot: [] });
    const [top, low] = first ? [num(b), want] : [want, num(b)];
    L.beat({ title: T`Put in the values`, m: [`${base[0]}/${base[1]} = ${other[0]}/${other[1]}`, `${num(a)}/${num(d)} = ${top}/${low}`, first ? `${want} = (${num(b)} × ${num(d)})/${num(a)}` : `${want} = (${num(a)} × ${num(b)})/${num(d)}`, `${want} ${eq(x)}`], w: T`Cross multiply.`, on: ["x"], off: ["q"], hot: ["x"], key: true });
    L.answers.push(`${want} ${eq(x)} cm`);
    L.check("ratio", first ? b / x : x / b, a / d, 1e-9);
    done(L);
  }
});
/* ΔABC ~ ΔPQR: the sides that match */
def({
  id: "x-sim-pairs", chapter: "similarity", name: T`Similar triangles: ratio of the corresponding sides`,
  fields: [Nm("one", T`First triangle`, "ABC"), Nm("two", T`Second triangle`, "PQR"), S("known", T`One pair of sides is known`, "yes", [["yes", T`Yes`], ["no", T`No`]]),
    F("a", T`1st side of the first`, 4, { show: v => v.known === "yes" }), F("d", T`1st side of the second`, 6, { show: v => v.known === "yes" })],
  build(L, v) {
    const [A, B, C] = v.one, [P, Q, R] = v.two, known = v.known === "yes", a = +v.a, d = +v.d, start = +v.start || 0, k = known ? Math.min(2.2, Math.max(0.5, d / a)) : 1.4, s = 2.7 / Math.max(1, k);
    const shape = [[0, 0], [2, 0], [0.7, 1.35]].map(p => mul(p, s * 0.95)), pairs = [[A + B, P + Q], [B + C, Q + R], [A + C, P + R]];
    const one = triangle(L, "a", [0, 0], [A, B, C], shape, { c: "blue" }), two = triangle(L, "b", [2 * s + 1.1, 0], [P, Q, R], shape.map(p => mul(p, k)), { c: "mint" });
    L.notToScale = true;
    if (known) { const put = (id, t, x) => L.len(id, t[start], t[(start + 1) % 3], num(x), { away: t[(start + 2) % 3] }); put("l1", one, a); put("l2", two, d); }
    const facts = known ? [`${pairs[start][0]} = ${num(a)} cm`, `${pairs[start][1]} = ${num(d)} cm`] : [], line = pairs.map(([p, q]) => `${p}/${q}`).join(" = ");
    L.question = [`Δ${v.one} ~ Δ${v.two}.${facts.length ? " " + facts.join(", ") + "." : ""}`, T`Write the ratio of the corresponding sides of Δ${v.one} and Δ${v.two}.`];
    L.chips = [T`Similar triangles`];
    given(L, [`Δ${v.one} ~ Δ${v.two}`, ...facts], T`The order of the letters shows which sides match.`, []);
    ["1", "2", "3"].forEach((n, i) => L.beat({ title: `${pairs[i][0]}, ${pairs[i][1]}`, m: [`${pairs[i][0]} ↔ ${pairs[i][1]}`], w: T`Match ${pairs[i][0]} with ${pairs[i][1]}.`, hot: ["a" + n, "b" + n] }));
    L.beat({ title: T`The ratio of the corresponding sides`, m: [line, ...(known ? [`= ${num(a)}/${num(d)}${K.m.frac(a, d) === `${num(a)}/${num(d)}` ? "" : ` = ${K.m.frac(a, d)}`}`] : [])], r: T`corresponding sides of similar triangles`, w: T`Corresponding sides are in the same ratio.`, hot: [], key: true });
    L.answers.push(line + (known ? ` = ${K.m.frac(a, d)}` : ""));
    done(L);
  }
});
/* D between A and B: the ratio of two of the three lengths */
def({
  id: "x-part-ratio", chapter: "similarity", name: T`Ratio of the parts of a segment`,
  fields: [Nm("a", T`1st end`, "A"), Nm("d", T`Point between`, "D"), Nm("b", T`2nd end`, "B"), F("ad", T`Length {a}{d}`, 3), F("db", T`Length {d}{b}`, 2),
    S("ask", T`Find`, "ad:ab", ["ad:ab", "db:ab", "ad:db", "db:ad", "ab:ad", "ab:db"].map(k => [k, k.split(":").map(z => `{${z[0]}}{${z[1]}}`).join(" : ")]))],
  build(L, v) {
    const { a: A, b: B, d: D } = v, whole_ = v.gave === "ab", ad = +v.ad, db = +v.db, ab = ad + db, s = 6 / ab, m = Math.min(5, Math.max(1, ad * s));
    L.notToScale = Math.abs(m - ad * s) > 1e-9;
    L.seg("ad", [0, 0], [m, 0], { c: "blue" }); L.seg("db", [m, 0], [6, 0], { c: "mint" }); L.pt(A, [0, 0], { away: [0, -1] }); L.pt(D, [m, 0], { away: [m, -1] }); L.pt(B, [6, 0], { away: [6, -1] });
    const x = { ad: [A + D, ad], db: [D + B, db], ab: [A + B, ab] }, known = Array.isArray(v.known) ? v.known : ["ad", "db"], third = ["ad", "db", "ab"].find(k => !known.includes(k)), [p, q] = v.ask.split(":").map(k => x[k]);
    L.len("l1", [0, 0], [m, 0], num(ad), { side: 1, hidden: third === "ad" }); L.len("l2", [m, 0], [6, 0], num(db), { side: 1, hidden: third === "db" });
    const facts = known.map(k => `${x[k][0]} = ${num(x[k][1])} cm`);
    L.question = [`${A}-${D}-${B}, ${facts.join(", ")}.`, T`Find ${p[0]} : ${q[0]}.`];
    L.chips = [T`Ratio`];
    given(L, [`${A}-${D}-${B}`, ...facts], T`${D} is between ${A} and ${B}.`, ["ad", "db"]);
    if (v.ask.split(":").includes(third)) L.beat({ title: x[third][0], m: third === "ab" ? [`${A}${B} = ${A}${D} + ${D}${B}`, `= ${num(ad)} + ${num(db)} = ${num(ab)} cm`] : [`${x[third][0]} = ${A}${B} − ${x[third === "ad" ? "db" : "ad"][0]}`, `= ${num(ab)} − ${num(x[third === "ad" ? "db" : "ad"][1])} = ${num(x[third][1])} cm`], w: T`The two parts together make the whole segment.`, hot: ["ad", "db"], on: third === "ab" ? [] : [third === "ad" ? "l1" : "l2"] });
    const [n, d] = ratio(p[1], q[1]);
    step(L, `${p[0]} : ${q[0]}`, [`${p[0]}/${q[0]} = ${num(p[1])}/${num(q[1])}`, ...(num(n) === num(p[1]) ? [] : [`= ${num(n)}/${num(d)}`]), `${p[0]} : ${q[0]} = ${num(n)} : ${num(d)}`], T`Write the ratio in its simplest form.`, ["ad", "db"], true);
    L.answers.push(`${p[0]} : ${q[0]} = ${num(n)} : ${num(d)}`);
    L.check("ratio", n / d, p[1] / q[1], 1e-9);
    done(L);
  }
});
/* the angle between a radius and the tangent at its end */
def({
  id: "x-tangent-right", chapter: "circle", name: T`Angle between a tangent and the radius`,
  fields: [Nm("o", T`Centre`, "O"), Nm("t", T`Point of contact`, "Q"), Nm("p", T`Another point on the tangent`, "P")],
  build(L, v) {
    const { o: O, t: Q, p: P } = v, r = 1.7, q = [r, 0], p_ = [r, 3.4];
    L.circle("c", [0, 0], r, { c: "blue" }); L.seg("tan", [r, -1.2], [r, 3.9], { c: "mint" }); L.seg("rad", [0, 0], q, { c: "gold" }); L.seg("op", [0, 0], p_, { thin: true }); L.right("sq", q, [0, 0], p_, { hidden: true });
    L.pt(O, [0, 0], { away: [1, 0.6] }); L.pt(Q, q, { away: [0, 0.6] }); L.pt(P, p_, { away: [0, 3] });
    L.question = [T`Line ${P}${Q} is a tangent to the circle with centre ${O} at the point ${Q}.`, T`Find ∠${O}${Q}${P}.`];
    L.chips = [T`Tangent theorem`];
    given(L, [T`${P}${Q} is a tangent at ${Q}`, T`${O}${Q} is a radius`], T`The radius is drawn to the point of contact.`, ["tan", "rad"]);
    L.beat({ title: T`The angle`, m: [`${O}${Q} ⊥ ${P}${Q}`, `∴ ∠${O}${Q}${P} = 90°`], r: T`Tangent theorem`, w: T`A tangent is perpendicular to the radius at the point of contact.`, on: ["sq"], hot: ["sq", "rad", "tan"], key: true });
    L.answers.push(`∠${O}${Q}${P} = 90°`);
    done(L);
  }
});
/* area of a triangle from its base and height */
def({
  id: "x-base-height", chapter: "similarity", name: T`Area of a triangle from its base and height`,
  fields: [Nm("names", T`Triangle (the height falls from the 1st letter)`, "ABC"), Nm("d", T`Foot of the height`, "D"), F("b", T`Base (cm)`, 12), F("h", T`Height (cm)`, 8)],
  build(L, v) {
    const [A, B, C] = v.names, D = v.d, b = +v.b, h = +v.h, s = Math.min(4.6 / b, 3.4 / h), w = Math.max(1.4, b * s), t = Math.max(1.2, h * s), a = [w * 0.38, t], d = [w * 0.38, 0];
    L.notToScale = Math.abs(w - b * s) > 1e-9 || Math.abs(t - h * s) > 1e-9;
    triangle(L, "t", [0, 0], [B, C, A], [[0, 0], [w, 0], a], { c: "blue" });
    L.seg("h", a, d, { c: "coral" }); L.right("r", d, [w, 0], a); L.pt(D, d, { away: a }); L.len("lh", d, a, num(h), { c: "coral", side: 1 }); L.len("lb", [0, 0], [w, 0], num(b), { away: a, far: true });
    L.question = [T`In Δ${v.names}, ${A}${D} ⊥ ${B}${C}, ${B}${C} = ${num(b)} cm and ${A}${D} = ${num(h)} cm.`, T`Find A(Δ${v.names}).`];
    L.chips = [T`Area of a triangle`];
    given(L, [`${A}${D} ⊥ ${B}${C}`, `${B}${C} = ${num(b)} cm`, `${A}${D} = ${num(h)} cm`], T`${A}${D} is the height on the base ${B}${C}.`, ["h"]);
    step(L, T`Area`, [`A(Δ${v.names}) = 1/2 × ${B}${C} × ${A}${D}`, `= 1/2 × ${num(b)} × ${num(h)}`, `${eq(b * h / 2)} cm²`], T`Half of base multiplied by height.`, ["t1", "h"], true);
    L.answers.push(`A(Δ${v.names}) ${eq(b * h / 2)} cm²`);
    done(L);
  }
});
/* a cylinder or a cone known by the circumference of its base */
def({
  id: "x-round-base", chapter: "mensuration", name: T`Cylinder or cone from the circumference of its base`,
  fields: [S("shape", T`Solid`, "cylinder", [["cylinder", T`Cylinder`], ["cone", T`Cone`]]), F("c", T`Circumference of the base (cm)`, 132), F("h", T`Height (cm)`, 25),
    S("find", T`Find`, "volume", [["radius", T`Radius`], ["volume", T`Volume`], ["curved", T`Curved surface area`], ["total", T`Total surface area`]]), PI()],
  build(L, v) {
    const cone = v.shape === "cone", c = +v.c, h = +v.h, find = v.find, p = piOf(L, v, c / (2 * 22 / 7)), r = c / (2 * p.v), l = Math.hypot(r, h);
    const s = Math.min(1.8 / r, 3.4 / h), R = Math.max(0.7, r * s), H = Math.max(1.1, h * s), flat = 0.28;
    L.notToScale = Math.abs(R - r * s) > 1e-9 || Math.abs(H - h * s) > 1e-9;
    L.ellipse("base", [0, 0], R, R * flat, { back: true, c: "gold" });
    if (cone) { L.seg("w1", [-R, 0], [0, H], { c: "blue" }); L.seg("w2", [R, 0], [0, H], { c: "blue" }); }
    else { L.ellipse("top", [0, H], R, R * flat, { c: "blue" }); L.seg("w1", [-R, 0], [-R, H], { c: "blue" }); L.seg("w2", [R, 0], [R, H], { c: "blue" }); }
    L.seg("ht", [0, 0], [0, H], { c: "coral", dash: true }); L.seg("rad", [0, 0], [R, 0], { c: "mint" });
    L.len("lh", [0, 0], [0, H], num(h), { c: "coral", side: -1 }); L.len("lr", [0, 0], [R, 0], "r", { c: "mint", side: 1 }); L.len("lx", [0, 0], [R, 0], num(r), { c: "mint", side: 1, hidden: true });
    const ask = { radius: T`radius of the base`, volume: T`volume`, curved: T`curved surface area`, total: T`total surface area` }[find], solid = cone ? T`Cone` : T`Cylinder`;
    L.question = [`${solid}: ${T`circumference of the base`} = ${num(c)} cm, ${T`height`} = ${num(h)} cm.`, `${T`Find`}: ${ask}.`, `π = ${p.text}`];
    L.chips = [solid];
    given(L, [`2πr = ${num(c)} cm`, `h = ${num(h)} cm`, `π = ${p.text}`], T`The circumference of the base gives the radius.`, ["base"]);
    L.beat({ title: T`Radius of the base`, m: [`2πr = ${num(c)}`, `r = ${num(c)} ÷ (2 × ${p.text})`, `r ${exact4(r) ? "=" : "≈"} ${fine(r)} cm`], w: T`Circumference of a circle is 2πr.`, on: ["lx"], off: ["lr"], hot: ["rad"], key: true });
    const put = (title, m, x, u, hot, w) => { step(L, title, [...m, `${eq(x)} ${u}`], w, hot, true); L.answers.push(`${title} ${eq(x)} ${u}`); };
    if (find === "radius") L.answers.push(`r ${eq(r)} cm`);
    if (cone && (find === "curved" || find === "total")) step(L, T`Slant height of the cone`, [`l² = r² + h²`, `= ${fine(r)}² + ${num(h)}² = ${num(r * r + h * h)}`, `l ${eq(l)} cm`], T`The radius, the height and the slant height make a right angled triangle.`, ["ht", "rad", "w2"], true);
    if (find === "volume") put(T`Volume`, cone ? [`= 1/3 πr²h`, `= 1/3 × ${p.text} × ${fine(r)}² × ${num(h)}`] : [`= πr²h`, `= ${p.text} × ${fine(r)}² × ${num(h)}`], p.v * r * r * h / (cone ? 3 : 1), "cm³", ["w1", "w2"], T`Area of the base times the height.`);
    if (find === "curved") put(T`Curved surface area`, cone ? [`= πrl`, `= ${p.text} × ${fine(r)} × ${num(l)}`] : [`= 2πrh`, `= ${num(c)} × ${num(h)}`], cone ? p.v * r * l : c * h, "cm²", ["w1", "w2"], T`Use the formula which has the radius in it.`);
    if (find === "total") put(T`Total surface area`, cone ? [`= πr(l + r)`, `= ${p.text} × ${fine(r)} × (${num(l)} + ${fine(r)})`] : [`= 2πr(r + h)`, `= ${num(c)} × (${fine(r)} + ${num(h)})`], cone ? p.v * r * (l + r) : c * (r + h), "cm²", ["w1", "w2", "base"], T`Use the formula which has the radius in it.`);
    L.check("circumference", 2 * p.v * r, c, 1e-9);
    done(L);
  }
});
/* DE ∥ BC: the small triangle is similar to the whole one */
def({
  id: "x-line-similar", chapter: "similarity", name: T`Line parallel to a side: show that the triangles are similar`,
  fields: [Nm("a", T`Top corner`, "A"), Nm("b", T`1st end of the base`, "B"), Nm("c", T`2nd end of the base`, "C"), Nm("d", T`Point on the 1st side`, "D"), Nm("e", T`Point on the 2nd side`, "E"), S("sides", T`Also write the ratio of the sides`, "yes", [["yes", T`Yes`], ["no", T`No`]])],
  build(L, v) {
    const { a: A, b: B, c: C, d: D, e: E } = v, t1 = A + D + E, t2 = A + B + C, n = { [A]: A, [D]: B, [E]: C };
    parallelCut(L, 0.55, [A, B, C, D, E]);
    const s1 = v.t1 || t1, s2 = v.t2 || t2, right = [...s1].map(z => n[z]).join("");
    if (!(right === s2 || [...s2].map(z => n[z]).join("") === s1)) L.wrong(T`Δ${s1} ~ Δ${s2} is not right for this figure. The corners must match: Δ${s1} ~ Δ${right.length === 3 ? right : t2}.`);
    L.question = [T`In Δ${t2}, ${D}${E} ∥ ${B}${C}.`, T`Show that Δ${s1} ~ Δ${s2}.`];
    L.chips = [T`AA test of similarity`];
    given(L, [`${D}${E} ∥ ${B}${C}`], T`The line is parallel to the base.`, ["de", "bc"]);
    L.beat({ title: T`In Δ${t1} and Δ${t2}`, m: [`∠${A}${D}${E} ≅ ∠${A}${B}${C}`], r: T`corresponding angles, ${D}${E} ∥ ${B}${C}`, w: T`The side ${A}${B} is the transversal.`, hot: ["de", "bc"] });
    L.beat({ title: T`In Δ${t1} and Δ${t2}`, m: [`∠${D}${A}${E} ≅ ∠${B}${A}${C}`], r: T`common angle`, w: T`Both triangles have the corner ${A}.`, hot: [] });
    L.beat({ kind: "theorem", key: true, title: T`So the triangles are similar`, m: [`Δ${s1} ~ Δ${s2}`], r: T`AA test of similarity`, w: T`Two pairs of equal angles are enough.`, hot: ["de", "bc"] });
    L.answers.push(`Δ${s1} ~ Δ${s2}`);
    if (v.sides !== "no") {
      const line = [[0, 1], [1, 2], [0, 2]].map(([i, j]) => `${s1[i]}${s1[j]}/${s2[i]}${s2[j]}`).join(" = ");
      L.beat({ key: true, title: T`The ratio of the corresponding sides`, m: [line], r: T`corresponding sides of similar triangles`, w: T`Corresponding sides are in the same ratio.`, hot: ["de", "bc"] });
      L.answers.push(line);
    }
    done(L);
  }
});
})(this);
