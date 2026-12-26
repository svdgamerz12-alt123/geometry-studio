/* Pythagoras theorem chapter: a side of a right angled triangle, the converse, 30°-60°-90° and
   45°-45°-90° triangles, the geometric mean, Apollonius, and the theorem inside squares,
   rectangles, rhombuses, equilateral triangles and ladder problems. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const K = node ? require("./core.js") : g.Solve, T = (node ? require("../i18n.js") : g.I18N).T;
const { def, F, S, Nm } = K;
const { num, round, near, exact2, rootOf, ratio, BOOK, fine } = K.m;
const { add, sub, mul, dist, unit, mid, polar, angleAt, triangle } = K.v;
const chapter = "pythagoras";

/* "7²", but "(4√3)²" */
const sq2 = t => /[√/]/.test(t) ? `(${t})²` : `${t}²`;
/* a square, keeping its decimals */
const n4 = x => String(round(x, 4));
const cm = s => T`${s} cm`;
/* the text of a given value: a surd typed in the question stays a surd */
const val = (v, k) => (v.text && v.text[k]) || (v.worked === k ? K.m.fine(v[k]) : num(v[k]));
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

/* ---------- exact lengths: c√r ÷ d ---------- */
function reduce(c, r) {
  for (let k = Math.floor(Math.sqrt(r)); k > 1; k--) if (r % (k * k) === 0) return [c * k, r / (k * k)];
  return [c, r];
}
/* a given value as [c, r] */
function surdOf(v, k) {
  const m = /^([\d.]*)√(\d+)$/.exec((v.text && v.text[k]) || "");
  return m ? reduce(m[1] ? +m[1] : 1, +m[2]) : [v[k], 1];
}
/* multiplied by √m */
const times = ([c, r], m) => r % m === 0 ? [c * m, r / m] : [c, r * m];
/* written the way a book writes it: 7, 7√3, 5√3/3, 25/3; "book" is the decimal the sums use */
function form([c, r], d = 1) {
  [c, r] = reduce(c, r);
  const x = c * Math.sqrt(r) / d, root = r === 1 ? "" : "√" + r;
  let text = null;
  if (exact2(c / d)) text = (root && near(c / d, 1) ? "" : num(c / d)) + root;
  else if (exact2(c)) { const [p, q] = ratio(c, d); text = `${root && p === 1 ? "" : p}${root}/${q}`; }
  const book = BOOK[r] ? round(c * BOOK[r] / d) : round(x);
  /* approx: the value cannot be written exactly, so it is only ever shown with ≈ */
  const approx = text === null, plain = !approx && r === 1 && exact2(c / d);
  return { c, r, d, x, book, plain, approx, text: approx ? num(x) : text };
}
/* "AB = 7√3 cm ≈ 12.11 cm", or just "AB = 7 cm" */
const full = (name, s, u = "cm") => s.approx ? `${name} ≈ ${s.text} ${u}` : s.plain ? `${name} = ${s.text} ${u}` : `${name} = ${s.text} ${u} ≈ ${num(s.book)} ${u}`;
/* the same as written lines */
const steps = (name, s, u = "cm") => s.approx ? [`${name} ≈ ${s.text} ${u}`] : s.plain ? [`${name} = ${s.text} ${u}`] : [`${name} = ${s.text} ${u}`, `≈ ${num(s.book)} ${u}`];
/* "= 40√2 cm" lines that follow a line of working */
const after = (s, u = "cm") => steps("", s, u).map(line => line.trim());
/* c × √n, from the exact number rather than a rounded half: 2√2.36 is 3.07, not 2 × 1.54 */
function multiple(c, n) {
  const r = rootOf(round(n, 8));
  if (r.s.exact) return form([round(c * r.value, 4), 1]);
  if (Number.isInteger(r.s.rest)) return form([c * r.s.k, r.s.rest]);
  const x = c * Math.sqrt(n);
  if (exact2(x)) return form([x, 1]);
  return { x, book: round(x), plain: false, approx: true, text: num(x) };
}
/* the square root of a number of the question, floating point noise removed */
const root = (n, u = "cm") => rootOf(round(n, 8), u);
const answerBeat = (L, hot) => L.beat({ kind: "answer", head: T`Answer`, title: T`Answers`, m: [...L.answers], key: true, w: T`These are the final answers.`, hot });
/* a right angled triangle drawn with its right angle at B, legs up and along */
function corner(up, along) {
  const k = up / along, shown = clamp(k, 0.4, 1.8), w = shown > 1 ? 6 / shown : 6;
  return { A: [0, w * shown], B: [0, 0], C: [w, 0], odd: !near(shown, k) };
}

/* ---------- a side of a right angled triangle ---------- */
def({
  id: "pyth-side", chapter, name: T`Find a side of a right angled triangle`,
  fields: [
    S("story", T`Kind`, "plain", [["plain", T`Right angled triangle`], ["walk", T`Walking towards east and north`], ["ladder", T`Ladder against a wall`]]),
    S("find", T`Find`, "ac", [["ac", T`The slant side`], ["ab", T`The upright side`], ["bc", T`The base`]]),
    F("ab", T`Upright side`, 5, { show: v => v.find !== "ab" }),
    F("bc", T`Base`, 12, { show: v => v.find !== "bc" }),
    F("ac", T`Slant side`, 13, { show: v => v.find !== "ac" }),
    Nm("abc", T`Letters (right angle in the middle)`, "ABC")
  ],
  build(L, v) {
    const [A, B, C] = v.abc, AB = A + B, BC = B + C, AC = A + C, tri = A + B + C, { story, find } = v;
    if (story !== "plain" && !v.u) v.u = "m";
    const a = find === "ab" ? null : v.ab, b = find === "bc" ? null : v.bc, h = find === "ac" ? null : v.ac;
    if (find !== "ac" && !(h > (find === "ab" ? b : a))) L.wrong(T`The slant side is the longest side, so it must be longer than the other side.`);
    const n = find === "ac" ? a * a + b * b : h * h - (find === "ab" ? b * b : a * a);
    const r = root(n), x = Math.sqrt(n);
    const aa = find === "ab" ? x : a, bb = find === "bc" ? x : b, hh = find === "ac" ? x : h;
    const unk = { ac: AC, ab: AB, bc: BC }[find];
    const found = r.s.exact ? num(r.value) : r.s.rest < 1e4 && r.s.text.length < 9 ? r.s.text : num(r.value);

    const fig = corner(aa, bb);
    let { A: pa, B: pb, C: pc } = fig;
    /* a walk goes east first and then north, so the start is on the left */
    if (story === "walk") { const w = pc[0], t = pa[1]; pc = [0, 0]; pb = [w, 0]; pa = [w, t]; }
    L.notToScale = fig.odd;
    L.poly("tri", [pa, pb, pc], { c: "blue" });
    if (story === "ladder") {
      L.seg("wall", [0, -0.01], [0, pa[1] * 1.22], { c: "faint" });
      L.seg("ground", [-pc[0] * 0.18, 0], [pc[0] * 1.2, 0], { c: "faint" });
    }
    const ends = { AB: [pa, pb, pc], BC: [pb, pc, pa], AC: [pc, pa, pb] };
    L.seg("AB", pa, pb); L.seg("BC", pb, pc); L.seg("AC", pa, pc);
    L.right("rB", pb, pa, pc);
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc);
    const given = [];
    for (const [key, name] of [["ab", "AB"], ["bc", "BC"], ["ac", "AC"]]) {
      const [p, q, away] = ends[name], named = { AB, BC, AC }[name];
      if (find === key) {
        L.len("l" + name, p, q, "?", { c: "mint", away });
        L.len("found", p, q, cm(found), { c: "mint", away, hidden: true });
      } else {
        L.len("l" + name, p, q, cm(val(v, key)), { c: "gold", away });
        given.push([named, val(v, key), key]);
      }
      const sqv = find === key ? "?" : n4(v[key] * v[key]), colour = { AB: "mint", BC: "gold", AC: "coral" }[name];
      L.square("sq" + name, p, q, away, `${named}² = ${sqv}`, { c: colour, hidden: true, full: true });
      if (find === key) L.square("sq2", p, q, away, `${named}² = ${n4(n)}`, { c: colour, hidden: true, full: true });
    }
    const unknownName = { ac: "AC", ab: "AB", bc: "BC" }[find];

    const east = find === "bc" ? null : val(v, "bc"), north = find === "ab" ? null : val(v, "ab"), far = find === "ac" ? null : val(v, "ac");
    if (story === "walk") L.question = find === "ac" ? [T`A man walks ${east} cm towards east and then ${north} cm towards north.`, T`Find his distance from the starting point.`]
      : find === "ab" ? [T`A man walks ${east} cm towards east and then towards north. He is then ${far} cm from the starting point.`, T`How far did he walk towards north?`]
      : [T`A man walks towards east and then ${north} cm towards north. He is then ${far} cm from the starting point.`, T`How far did he walk towards east?`];
    else if (story === "ladder") L.question = find === "ac" ? [T`The foot of a ladder is ${east} cm from a wall. The ladder reaches a window ${north} cm above the ground.`, T`Find the length of the ladder.`]
      : find === "ab" ? [T`A ladder ${far} cm long is placed against a wall. Its foot is ${east} cm from the wall.`, T`Find the height up to which it reaches.`]
      : [T`A ladder ${far} cm long reaches a window ${north} cm above the ground.`, T`Find the distance of its foot from the wall.`];
    else L.question = [T`In Δ${tri}, ∠${tri} = 90°.`, T`${given[0][0]} = ${given[0][1]} cm and ${given[1][0]} = ${given[1][1]} cm.`, T`Find ${unk}.`];
    L.chips = [T`Pythagoras theorem`];

    const why = story === "walk" ? T`He starts at ${C}, turns at ${B} and reaches ${A}. East and north are at right angles.`
      : story === "ladder" ? T`The wall is upright and the ground is flat, so they meet at 90° at ${B}. The ladder is ${AC}.`
      : T`∠${tri} is 90°, so ${AC} is the hypotenuse.`;
    L.beat({ kind: "given", title: T`Read the question`, m: [...given.map(x => `${x[0]} = ${x[1]} cm`), `∠${tri} = 90°`], w: why, hot: ["rB"] });
    L.beat({ kind: "theorem", title: T`Use Pythagoras theorem in Δ${tri}`, m: `${AC}² = ${AB}² + ${BC}²`, r: T`Pythagoras theorem`, w: T`The square on the hypotenuse is equal to the squares on the other two sides together.`, on: ["sqAB", "sqBC", "sqAC"], hot: ["AC", "AB", "BC"] });
    const lines = find === "ac" ? [`${AC}² = ${sq2(val(v, "ab"))} + ${sq2(val(v, "bc"))}`, `${AC}² = ${n4(a * a)} + ${n4(b * b)} = ${n4(n)}`]
      : (() => {
        const known = find === "ab" ? "bc" : "ab";
        return [`${sq2(val(v, "ac"))} = ${find === "ab" ? `${AB}² + ${sq2(val(v, known))}` : `${sq2(val(v, known))} + ${BC}²`}`,
          `${unk}² = ${sq2(val(v, "ac"))} − ${sq2(val(v, known))}`,
          `${unk}² = ${n4(h * h)} − ${n4(v[known] * v[known])} = ${n4(n)}`];
      })();
    L.beat({ title: T`Put in the lengths`, m: lines, w: T`Keep the unknown length alone on one side, then work out the squares.`, on: ["sq2"], off: ["sq" + unknownName], hot: [unknownName] });
    L.beat({ title: T`Take the square root`, key: true, m: r.lines.map((l, i) => i ? l : `${unk} = ${l}`), w: T`A length is positive, so we take the positive square root.` + (r.book ? " " + T`We take √${r.book} = ${BOOK[r.book]}.` : ""), on: ["found"], off: ["l" + unknownName, "sqAB", "sqBC", "sqAC", "sq2"], hot: ["found", unknownName] });
    L.answers.push(`${unk} = ${r.short}`);
    answerBeat(L, ["found"]);
    L.check("hypotenuse", Math.hypot(aa, bb), hh);
    L.check("right angle", angleAt([0, 0], [0, aa], [bb, 0]), 90);
  }
});

/* ---------- is it a right angled triangle / a Pythagorean triplet ---------- */
def({
  id: "pyth-check", chapter, name: T`Check for a right angle or a triplet`,
  fields: [
    S("mode", T`Check`, "triangle", [["triangle", T`Sides of a triangle`], ["triplet", T`Pythagorean triplet`]]),
    F("x", T`First number`, 7), F("y", T`Second number`, 24), F("z", T`Third number`, 25),
    Nm("abc", T`Letters of the triangle`, "ABC")
  ],
  build(L, v) {
    const [A, B, C] = v.abc, triplet = v.mode === "triplet";
    if (triplet && ![v.x, v.y, v.z].every(Number.isInteger)) L.cannot(T`A Pythagorean triplet is made of whole numbers. For other lengths choose "Sides of a triangle".`);
    const sq = k => { const [c, r] = surdOf(v, k); return c * c * r; };
    const sides = [{ n: A + B, k: "x", opp: C }, { n: B + C, k: "y", opp: A }, { n: C + A, k: "z", opp: B }];
    const [s1, s2, big] = [...sides].sort((p, q) => v[p.k] - v[q.k]);
    if (!(v[s1.k] + v[s2.k] > v[big.k] * (1 + 1e-12))) L.cannot(T`These lengths cannot form a triangle, because the two shorter ones together are not longer than the third.`);
    const sum = sq(s1.k) + sq(s2.k), top = sq(big.k), yes = Math.abs(sum - top) <= 1e-9 * top;
    const k = 6 / v[big.k], t = triangle(v.y * k, v.z * k, v.x * k), P = { [A]: t.A, [B]: t.B, [C]: t.C };
    const ends = s => [P[s.n[0]], P[s.n[1]], P[s.opp]];
    L.poly("tri", [t.A, t.B, t.C], { c: "blue" });
    for (const s of sides) {
      const [p, q, away] = ends(s);
      L.seg(s.n, p, q);
      L.len("l" + s.n, p, q, triplet ? val(v, s.k) : cm(val(v, s.k)), { c: "gold", away });
      L.square("sq" + s.n, p, q, away, `${sq2(val(v, s.k))} = ${n4(sq(s.k))}`, { c: s === big ? "coral" : s === s1 ? "mint" : "gold", hidden: true, full: true });
    }
    const corners = [A, B, C].filter(x => x !== big.opp);
    if (yes) L.right("rt", P[big.opp], P[corners[0]], P[corners[1]], { hidden: true });
    L.pt(A, t.A); L.pt(B, t.B); L.pt(C, t.C);

    const numbers = `(${val(v, "x")}, ${val(v, "y")}, ${val(v, "z")})`;
    L.question = triplet ? [T`Is ${numbers} a Pythagorean triplet?`]
      : [T`The sides of Δ${v.abc} are ${A + B} = ${val(v, "x")} cm, ${B + C} = ${val(v, "y")} cm and ${C + A} = ${val(v, "z")} cm.`, T`Is it a right angled triangle?`];
    L.chips = [T`Converse of Pythagoras theorem`];
    const u = triplet ? "" : " cm";
    L.beat({ kind: "given", title: T`Read the question`, m: sides.map(s => `${s.n} = ${val(v, s.k)}${u}`), w: T`The longest side is ${big.n}. If there is a right angle, it can only face this side.`, hot: [big.n] });
    L.beat({ title: T`Add the squares of the two shorter sides`, m: [`${s1.n}² + ${s2.n}² = ${sq2(val(v, s1.k))} + ${sq2(val(v, s2.k))}`, `= ${n4(sq(s1.k))} + ${n4(sq(s2.k))} = ${n4(sum)}`], w: T`Square each of the two shorter sides and add.`, on: ["sq" + s1.n, "sq" + s2.n], hot: [s1.n, s2.n] });
    L.beat({ title: T`Square the longest side`, m: `${big.n}² = ${sq2(val(v, big.k))} = ${n4(top)}`, w: T`Now square the longest side on its own.`, on: ["sq" + big.n], hot: [big.n] });
    if (yes) L.beat({ kind: "theorem", title: T`The two results are equal`, key: true, m: [`${s1.n}² + ${s2.n}² = ${big.n}²`, `∴ ∠${big.opp} = 90°`], r: T`converse of Pythagoras theorem`, w: T`When the two smaller squares together equal the largest one, the angle facing the longest side is a right angle.`, on: ["rt"], hot: ["rt", big.n] });
    else L.beat({ kind: "theorem", title: T`The two results are not equal`, key: true, m: `${n4(sum)} ≠ ${n4(top)}`, r: T`Pythagoras theorem`, w: T`In a right angled triangle these two would be equal. They are not, so no angle is 90°.`, hot: [big.n] });
    L.answers.push(triplet ? yes ? T`Yes, ${numbers} is a Pythagorean triplet.` : T`No, ${numbers} is not a Pythagorean triplet.`
      : yes ? T`Yes, it is a right angled triangle, with ∠${big.opp} = 90°.` : T`No, it is not a right angled triangle.`);
    answerBeat(L, yes ? ["rt"] : [big.n]);
    /* the same verdict read from the drawn triangle */
    const angle = angleAt(P[big.opp], P[corners[0]], P[corners[1]]);
    if (yes) L.check("right angle", angle, 90, 1e-6);
    else L.check("not a right angle", (sum > top) === (angle < 90) ? 1 : 0, 1);
    L.check("side", dist(P[A], P[B]), v.x * k);
  }
});

/* ---------- 30°-60°-90° ---------- */
def({
  id: "angle-30", chapter, name: T`30°-60°-90° triangle`,
  fields: [
    S("given", T`Which side is given`, "hyp", [["hyp", T`The hypotenuse`], ["short", T`The side facing 30°`], ["long", T`The side facing 60°`]]),
    F("x", T`Its length (cm)`, 14),
    Nm("abc", T`Letters (30°, 90° and 60° corners)`, "ABC")
  ],
  build(L, v) {
    const [A, B, C] = v.abc, AB = A + B, BC = B + C, AC = A + C, tri = A + B + C;
    const q = surdOf(v, "x"), twice = [2 * q[0], q[1]], how = v.given;
    const short = how === "hyp" ? form(q, 2) : how === "short" ? form(q) : form(times(q, 3), 3);
    const long = how === "hyp" ? form(times(q, 3), 2) : how === "short" ? form(times(q, 3)) : form(q);
    const hyp = how === "hyp" ? form(q) : how === "short" ? form(twice) : form(times(twice, 3), 3);
    const k = 6 / long.x, pa = [0, long.x * k], pb = [0, 0], pc = [short.x * k, 0];
    const known = { hyp: AC, short: BC, long: AB }[how], x = val(v, "x");
    L.poly("tri", [pa, pb, pc], { c: "blue" });
    L.seg("AB", pa, pb); L.seg("BC", pb, pc); L.seg("AC", pa, pc);
    L.right("rB", pb, pa, pc);
    L.ang("a30", pa, pb, pc, "30°", { c: "gold", radius: 1.1 });
    L.ang("a60", pc, pa, pb, "60°", { c: "mint", radius: 0.55, hidden: true });
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc);
    for (const [name, p, r, away, s] of [["AB", pa, pb, pc, long], ["BC", pb, pc, pa, short], ["AC", pc, pa, pb, hyp]]) {
      const named = { AB, BC, AC }[name];
      if (named === known) L.len("l" + name, p, r, cm(x), { c: "gold", away });
      else {
        L.len("l" + name, p, r, "?", { c: "mint", away });
        L.len("f" + name, p, r, cm(s.text), { c: "mint", away, hidden: true });
      }
    }
    const want = [AB, BC, AC].filter(n => n !== known);
    L.question = [T`In Δ${tri}, ∠${B} = 90°, ∠${A} = 30° and ${known} = ${x} cm.`, T`Find ${want[0]} and ${want[1]}.`];
    L.chips = [T`30°-60°-90° theorem`];
    L.beat({ kind: "given", title: T`Read the question`, m: [`∠${B} = 90°`, `∠${A} = 30°`, `${known} = ${x} cm`], w: T`The right angle is at ${B}, so ${AC} is the hypotenuse.`, hot: [known === AB ? "AB" : known === BC ? "BC" : "AC"] });
    L.beat({ title: T`Find the third angle`, m: `∠${C} = 180° − 90° − 30° = 60°`, r: T`angle sum of a triangle`, w: T`The three angles of a triangle add up to 180°.`, on: ["a60"], hot: ["a60"] });
    L.beat({ kind: "theorem", title: T`The 30°-60°-90° theorem`, m: [`${BC} = ½ ${AC}`, `${AB} = (√3/2) ${AC}`], r: T`30°-60°-90° theorem`, w: T`The side facing 30° is half the hypotenuse. The side facing 60° is √3 by 2 times the hypotenuse.`, hot: ["BC", "AB", "AC"] });
    const beat = (name, part, sum, why) => L.beat({ title: T`Find ${name}`, key: true, m: [...sum, ...steps(name, part)], w: why, on: ["f" + { [AB]: "AB", [BC]: "BC", [AC]: "AC" }[name]], off: ["l" + { [AB]: "AB", [BC]: "BC", [AC]: "AC" }[name]], hot: ["f" + { [AB]: "AB", [BC]: "BC", [AC]: "AC" }[name]] });
    if (how === "hyp") {
      beat(BC, short, [`${BC} = ½ × ${x}`], T`Half of the hypotenuse.`);
      beat(AB, long, [`${AB} = (√3/2) × ${x}`], T`Multiply the hypotenuse by √3 and divide by 2.`);
    } else if (how === "short") {
      beat(AC, hyp, [`${BC} = ½ ${AC}`, `${AC} = 2 × ${x}`], T`The hypotenuse is twice the side facing 30°.`);
      beat(AB, long, [`${AB} = (√3/2) × ${hyp.text}`], T`Multiply the hypotenuse by √3 and divide by 2.`);
    } else {
      beat(AC, hyp, [`${AB} = (√3/2) ${AC}`, `${AC} = 2 × ${x} ÷ √3`], T`Turn the rule round to get the hypotenuse.`);
      beat(BC, short, [`${BC} = ½ × ${hyp.text}`], T`Half of the hypotenuse.`);
    }
    for (const n of want) L.answers.push(full(n, { [AB]: long, [BC]: short, [AC]: hyp }[n]));
    answerBeat(L, ["fAB", "fBC", "fAC"].filter(id => L.ids.has(id)));
    L.check("hypotenuse", Math.hypot(short.x, long.x), hyp.x);
    L.check("angle", angleAt([0, long.x], [0, 0], [short.x, 0]), 30);
  }
});

/* ---------- 45°-45°-90° ---------- */
def({
  id: "angle-45", chapter, name: T`45°-45°-90° triangle`,
  fields: [
    S("given", T`Which side is given`, "hyp", [["hyp", T`The hypotenuse`], ["leg", T`One of the equal sides`]]),
    F("x", T`Its length (cm)`, 8),
    Nm("abc", T`Letters (right angle in the middle)`, "ABC")
  ],
  build(L, v) {
    const [A, B, C] = v.abc, AB = A + B, BC = B + C, AC = A + C, tri = A + B + C;
    const q = surdOf(v, "x"), x = val(v, "x"), byHyp = v.given === "hyp";
    const leg = byHyp ? form(times(q, 2), 2) : form(q), hyp = byHyp ? form(q) : form(times(q, 2));
    const pa = [0, 4.6], pb = [0, 0], pc = [4.6, 0];
    L.poly("tri", [pa, pb, pc], { c: "blue" });
    L.seg("AB", pa, pb); L.seg("BC", pb, pc); L.seg("AC", pa, pc);
    L.right("rB", pb, pa, pc);
    L.ang("a1", pa, pb, pc, "45°", { c: "gold", radius: 0.9 });
    L.ang("a2", pc, pa, pb, "45°", { c: "gold", radius: 0.9, hidden: true });
    L.tick("t1", pa, pb, 1); L.tick("t2", pb, pc, 1);
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc);
    if (byHyp) {
      L.len("lAC", pc, pa, cm(x), { c: "gold", away: pb });
      L.len("lAB", pa, pb, "?", { c: "mint", away: pc }); L.len("fAB", pa, pb, cm(leg.text), { c: "mint", away: pc, hidden: true });
      L.len("lBC", pb, pc, "?", { c: "mint", away: pa }); L.len("fBC", pb, pc, cm(leg.text), { c: "mint", away: pa, hidden: true });
    } else {
      L.len("lAB", pa, pb, cm(x), { c: "gold", away: pc });
      L.len("lBC", pb, pc, "?", { c: "mint", away: pa }); L.len("fBC", pb, pc, cm(leg.text), { c: "mint", away: pa, hidden: true });
      L.len("lAC", pc, pa, "?", { c: "mint", away: pb }); L.len("fAC", pc, pa, cm(hyp.text), { c: "mint", away: pb, hidden: true });
    }
    L.question = byHyp ? [T`In Δ${tri}, ∠${B} = 90°, ∠${A} = 45° and ${AC} = ${x} cm.`, T`Find ${AB} and ${BC}.`]
      : [T`In Δ${tri}, ∠${B} = 90°, ∠${A} = 45° and ${AB} = ${x} cm.`, T`Find ${BC} and ${AC}.`];
    L.chips = [T`45°-45°-90° theorem`];
    L.beat({ kind: "given", title: T`Read the question`, m: [`∠${B} = 90°`, `∠${A} = 45°`, `${byHyp ? AC : AB} = ${x} cm`], w: T`The right angle is at ${B}, so ${AC} is the hypotenuse.`, hot: [byHyp ? "AC" : "AB"] });
    L.beat({ title: T`Find the third angle`, m: [`∠${C} = 180° − 90° − 45° = 45°`, `∴ ${AB} = ${BC}`], r: T`angle sum of a triangle`, w: T`Two angles are equal, so the sides facing them are equal too.`, on: ["a2"], hot: ["a1", "a2", "AB", "BC"] });
    L.beat({ kind: "theorem", title: T`The 45°-45°-90° theorem`, m: `${AB} = ${BC} = (1/√2) ${AC}`, r: T`45°-45°-90° theorem`, w: T`Each of the equal sides is the hypotenuse divided by √2.`, hot: ["AB", "BC", "AC"] });
    if (byHyp) {
      L.beat({ title: T`Find ${AB} and ${BC}`, key: true, m: [`${AB} = ${BC} = ${x} ÷ √2`, ...steps(AB, leg)], w: T`Divide the hypotenuse by √2.`, on: ["fAB", "fBC"], off: ["lAB", "lBC"], hot: ["fAB", "fBC"] });
      L.answers.push(full(`${AB} = ${BC}`, leg));
    } else {
      L.beat({ title: T`The other short side`, m: `${BC} = ${AB} = ${x} cm`, w: T`It is equal to the side given.`, on: ["fBC"], off: ["lBC"], hot: ["fBC"] });
      L.beat({ title: T`Find ${AC}`, key: true, m: [`${AC} = √2 × ${x}`, ...steps(AC, hyp)], w: T`The hypotenuse is √2 times a short side.`, on: ["fAC"], off: ["lAC"], hot: ["fAC"] });
      L.answers.push(full(BC, leg), full(AC, hyp));
    }
    answerBeat(L, byHyp ? ["fAB", "fBC"] : ["fBC", "fAC"]);
    L.check("hypotenuse", Math.hypot(leg.x, leg.x), hyp.x);
    L.check("angle", angleAt(pa, pb, pc), 45);
  }
});

/* ---------- the altitude on the hypotenuse ---------- */
def({
  id: "geo-mean", chapter, name: T`Altitude on the hypotenuse (geometric mean)`,
  fields: [
    S("given", T`What is given`, "parts", [["parts", T`The two parts of the hypotenuse`], ["alt", T`The altitude and one part`]]),
    F("p", T`First part {a}{d}`, 4, {}), F("q", T`Second part {d}{c}`, 9, { show: v => v.given === "parts" }),
    F("h", T`Altitude {b}{d}`, 6, { show: v => v.given === "alt" }),
    S("extra", T`Also find`, "none", [["none", T`Nothing more`], ["legs", T`The two other sides`], ["whole", T`The whole hypotenuse`], ["all", T`The other sides and the hypotenuse`]]),
    Nm("a", T`First end of the hypotenuse`, "A"), Nm("b", T`Right angle corner`, "B"), Nm("c", T`Other end of the hypotenuse`, "C"), Nm("d", T`Foot of the altitude`, "D")
  ],
  build(L, v) {
    const A = v.a, B = v.b, C = v.c, D = v.d, AD = A + D, DC = D + C, BD = B + D, AB = A + B, BC = B + C, AC = A + C, tri = A + B + C;
    const byParts = v.given === "parts", p = v.p;
    const q = byParts ? v.q : v.h * v.h / p, h = byParts ? Math.sqrt(p * q) : v.h;
    const legs = v.extra === "legs" || v.extra === "all", whole = v.extra === "whole" || v.extra === "all";
    const share = p / (p + q), shown = clamp(share, 0.2, 0.8), W = 8;
    L.notToScale = !near(share, shown);
    const pa = [0, 0], pd = [shown * W, 0], pc = [W, 0], pb = [shown * W, Math.sqrt(shown * (1 - shown)) * W];
    L.poly("triA", [pa, pd, pb], { c: "mint", hidden: true });
    L.poly("triC", [pd, pc, pb], { c: "gold", hidden: true });
    L.seg("AC", pa, pc); L.seg("AB", pa, pb); L.seg("BC", pb, pc); L.seg("BD", pb, pd);
    L.right("rB", pb, pa, pc); L.right("rD", pd, pb, pc);
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(D, pd);
    const r = byParts ? root(p * q) : null, other = byParts ? null : form([round(v.h * v.h, 8), 1], p);
    const found = byParts ? (r.s.exact ? num(r.value) : r.s.text.length < 9 ? r.s.text : num(r.value)) : other.text;
    L.len("lp", pa, pd, cm(val(v, "p")), { c: "gold", away: pb });
    if (byParts) {
      L.len("lq", pd, pc, cm(val(v, "q")), { c: "gold", away: pb });
      L.len("lx", pb, pd, "?", { c: "mint", away: pa }); L.len("found", pb, pd, cm(found), { c: "mint", away: pa, hidden: true });
    } else {
      L.len("lh", pb, pd, cm(val(v, "h")), { c: "gold", away: pa });
      L.len("lx", pd, pc, "?", { c: "mint", away: pb }); L.len("found", pd, pc, cm(found), { c: "mint", away: pb, hidden: true });
    }
    L.question = [T`In Δ${tri}, ∠${tri} = 90° and seg ${BD} ⊥ hypotenuse ${AC}.`,
      byParts ? T`${AD} = ${val(v, "p")} cm and ${DC} = ${val(v, "q")} cm.` : T`${AD} = ${val(v, "p")} cm and ${BD} = ${val(v, "h")} cm.`,
      T`Find ${[byParts ? BD : DC, ...(legs ? [AB, BC] : []), ...(whole ? [AC] : [])].join(", ")}.`];
    L.chips = [T`Theorem of geometric mean`, ...(legs ? [T`Pythagoras theorem`] : [])];
    L.beat({ kind: "given", title: T`Read the question`, m: byParts ? [`${AD} = ${val(v, "p")} cm`, `${DC} = ${val(v, "q")} cm`] : [`${AD} = ${val(v, "p")} cm`, `${BD} = ${val(v, "h")} cm`], w: T`${BD} is drawn from the right angle, perpendicular to the hypotenuse ${AC}.`, hot: ["BD", "rD"] });
    L.beat({ kind: "theorem", title: T`Theorem of geometric mean`, m: `${BD}² = ${AD} × ${DC}`, r: T`theorem of geometric mean`, w: T`The altitude makes two small triangles that are similar to each other, so the altitude is the geometric mean of the two parts.`, on: ["triA", "triC"], hot: ["triA", "triC", "BD"] });
    if (byParts) {
      L.beat({ title: T`Put in the lengths`, m: [`${BD}² = ${val(v, "p")} × ${val(v, "q")}`, `${BD}² = ${n4(p * q)}`], w: T`Multiply the two parts of the hypotenuse.`, off: ["triA", "triC"], hot: ["AC"] });
      L.beat({ title: T`Take the square root`, key: true, m: r.lines.map((l, i) => i ? l : `${BD} = ${l}`), w: T`A length is positive, so we take the positive square root.` + (r.book ? " " + T`We take √${r.book} = ${BOOK[r.book]}.` : ""), on: ["found"], off: ["lx"], hot: ["found", "BD"] });
      L.answers.push(`${BD} = ${r.short}`);
    } else {
      L.beat({ title: T`Put in the lengths`, m: [`${sq2(val(v, "h"))} = ${val(v, "p")} × ${DC}`, `${DC} = ${n4(v.h * v.h)} ÷ ${val(v, "p")}`], w: T`Keep the unknown part alone on one side.`, off: ["triA", "triC"], hot: ["AC"] });
      L.beat({ title: T`Find ${DC}`, key: true, m: steps(DC, other), w: T`Divide the square of the altitude by the known part.`, on: ["found"], off: ["lx"], hot: ["found"] });
      L.answers.push(full(DC, other));
    }
    /* the whole hypotenuse is the two parts together */
    const total = p + q, exact = byParts || !other.approx && other.r === 1 && exact2(total);
    if (whole) {
      L.beat({ head: T`Find ${AC}`, title: T`Add the two parts`, key: true, m: [`${AC} = ${AD} + ${DC}`, `${AC} = ${val(v, "p")} + ${byParts ? val(v, "q") : other.text}`, `${AC} ${exact ? "=" : "≈"} ${num(total)} cm`], w: T`The foot of the altitude lies on the hypotenuse.`, hot: ["AC"] });
    }
    if (legs) for (const [name, part, partName, poly, id, p1, p2, away] of [[AB, p, AD, "triA", "AB", pa, pb, pc], [BC, q, DC, "triC", "BC", pb, pc, pa]]) {
      /* a leg of a small right angled triangle: its part of the hypotenuse and the altitude */
      /* a part that only has a rounded decimal gives a rounded side */
      const clean = exact2(part), square = round(part * part + h * h, 8), s = clean ? root(square) : null, x = Math.sqrt(part * part + h * h);
      const short = !clean ? num(x) : s.s.exact ? num(s.value) : s.s.text.length < 9 ? s.s.text : num(s.value), is = clean ? "=" : "≈";
      L.len("f" + id, p1, p2, cm(short), { c: "mint", away, hidden: true });
      L.beat({ head: T`Find ${name}`, title: T`Use Pythagoras theorem`, m: [`${name}² = ${partName}² + ${BD}²`, `${name}² ${is} ${n4(part * part)} + ${n4(h * h)} ${is} ${n4(square)}`], r: T`Pythagoras theorem`, w: T`This side is the hypotenuse of a small right angled triangle.`, on: [poly], hot: [poly, id] });
      L.beat({ title: T`Take the square root`, key: true, m: clean ? s.lines.map((l, i) => i ? l : `${name} = ${l}`) : `${name} ≈ ${num(x)} cm`, w: T`A length is positive, so we take the positive square root.`, on: ["f" + id], off: [poly], hot: ["f" + id] });
      L.answers.push(clean ? `${name} = ${s.short}` : `${name} ≈ ${num(x)} cm`);
      L.check(name, dist([p, h], id === "AB" ? [0, 0] : [p + q, 0]), Math.sqrt(part * part + h * h), 1e-6);
    }
    if (whole) L.answers.push(`${AC} ${exact ? "=" : "≈"} ${num(total)} cm`);
    answerBeat(L, ["found"]);
    L.check("right angle", angleAt([p, h], [0, 0], [p + q, 0]), 90);
    L.check("altitude", h * h, p * q);
  }
});

/* ---------- Apollonius theorem ---------- */
def({
  id: "apollonius", chapter, name: T`Median of a triangle (Apollonius theorem)`,
  fields: [
    S("find", T`Find`, "am", [["am", T`The median`], ["bc", T`The side the median cuts`], ["side", T`One of the other sides`], ["amsum", T`The median, from the sum of squares`], ["bcsum", T`The base, from the sum of squares`]]),
    F("ab", T`Side {a}{b}`, 11, { show: v => v.find === "am" || v.find === "bc" || v.find === "side" }),
    F("ac", T`Side {a}{c}`, 17, { show: v => v.find === "am" || v.find === "bc" }),
    F("bc", T`Side {b}{c}`, 12, { show: v => v.find === "am" || v.find === "side" || v.find === "amsum" }),
    F("am", T`Median {a}{m}`, 13, { show: v => v.find === "bc" || v.find === "side" || v.find === "bcsum" }),
    F("s", T`{a}{b}² + {a}{c}²`, 290, { show: v => v.find === "amsum" || v.find === "bcsum", max: 1000000 }),
    Nm("a", T`Corner the median starts from`, "A"), Nm("b", T`Second corner`, "B"), Nm("c", T`Third corner`, "C"), Nm("m", T`Midpoint`, "M")
  ],
  build(L, v) {
    const A = v.a, B = v.b, C = v.c, M = v.m, AB = A + B, AC = A + C, BC = B + C, AM = A + M, BM = B + M, tri = A + B + C, { find } = v;
    const sum = find === "amsum" || find === "bcsum";
    let { ab, ac, bc, am, s } = v, half2, am2, ac2;
    const bad = () => L.wrong(T`No triangle can have these measurements.`);
    if (find === "am") { s = ab * ab + ac * ac; half2 = bc * bc / 4; am2 = s / 2 - half2; if (!(am2 > 0)) bad(); am = Math.sqrt(am2); }
    else if (find === "bc") { s = ab * ab + ac * ac; am2 = am * am; half2 = s / 2 - am2; if (!(half2 > 0)) bad(); bc = 2 * Math.sqrt(half2); }
    else if (find === "side") { half2 = bc * bc / 4; am2 = am * am; ac2 = 2 * am2 + 2 * half2 - ab * ab; if (!(ac2 > 0)) bad(); ac = Math.sqrt(ac2); }
    else if (find === "amsum") { half2 = bc * bc / 4; am2 = (s - 2 * half2) / 2; if (!(am2 > 0)) bad(); am = Math.sqrt(am2); }
    else { am2 = am * am; half2 = (s - 2 * am2) / 2; if (!(half2 > 0)) bad(); bc = 2 * Math.sqrt(half2); }
    if (!sum && !(ab + ac > bc * (1 + 1e-12) && ab + bc > ac * (1 + 1e-12) && ac + bc > ab * (1 + 1e-12))) bad();

    /* the figure: the true shape when the sides are known; otherwise any triangle with this median */
    let pa, pb, pc;
    if (sum) {
      const half = Math.sqrt(half2), k = 6 / Math.max(2 * half, am), tip = polar([0, 0], am * k, 68);
      pa = tip; pb = [-half * k, 0]; pc = [half * k, 0];
    } else { const k = 6 / Math.max(ab, ac, bc), t = triangle(bc * k, ac * k, ab * k); pa = t.A; pb = t.B; pc = t.C; }
    const pm = mid(pb, pc);
    L.poly("tri", [pa, pb, pc], { c: "blue" });
    L.seg("AB", pa, pb); L.seg("BC", pb, pc); L.seg("AC", pa, pc); L.seg("AM", pa, pm, { c: "mint" });
    L.tick("t1", pb, pm, 2); L.tick("t2", pm, pc, 2);
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(M, pm);
    const unk = { am: AM, bc: BC, side: AC, amsum: AM, bcsum: BC }[find];
    const unkSeg = { am: ["AM", pa, pm, pc], bc: ["BC", pb, pc, pa], side: ["AC", pc, pa, pb], amsum: ["AM", pa, pm, pc], bcsum: ["BC", pb, pc, pa] }[find];
    const showKnown = (key, p, q, away) => L.len("l" + key, p, q, cm(val(v, key)), { c: "gold", away });
    if (find === "am" || find === "bc" || find === "side") showKnown("ab", pa, pb, pc);
    if (find === "am" || find === "bc") showKnown("ac", pc, pa, pb);
    if (find === "am" || find === "side" || find === "amsum") showKnown("bc", pb, pc, pa);
    if (find === "bc" || find === "side" || find === "bcsum") showKnown("am", pa, pm, pc);
    L.len("lx", unkSeg[1], unkSeg[2], "?", { c: "mint", away: unkSeg[3] });

    const sumName = `${AB}² + ${AC}²`, sumText = find === "amsum" || find === "bcsum" ? val(v, "s") : n4(s);
    const given = find === "am" ? [`${AB} = ${val(v, "ab")} cm`, `${AC} = ${val(v, "ac")} cm`, `${BC} = ${val(v, "bc")} cm`]
      : find === "bc" ? [`${AB} = ${val(v, "ab")} cm`, `${AC} = ${val(v, "ac")} cm`, `${AM} = ${val(v, "am")} cm`]
      : find === "side" ? [`${AB} = ${val(v, "ab")} cm`, `${BC} = ${val(v, "bc")} cm`, `${AM} = ${val(v, "am")} cm`]
      : [`${sumName} = ${sumText}`, find === "amsum" ? `${BC} = ${val(v, "bc")} cm` : `${AM} = ${val(v, "am")} cm`];
    L.question = [T`In Δ${tri}, seg ${AM} is a median.`, ...given.map(x => x + "."), T`Find ${unk}.`];
    L.chips = [T`Apollonius theorem`];
    L.beat({ kind: "given", title: T`Read the question`, m: given, w: T`${AM} is a median, so ${M} is the midpoint of ${BC}.`, hot: ["AM", "t1", "t2"] });
    L.beat({ kind: "theorem", title: T`Apollonius theorem`, m: `${sumName} = 2${AM}² + 2${BM}²`, r: T`Apollonius theorem`, w: T`The squares of the two sides together equal twice the square of the median plus twice the square of half the third side.`, hot: ["AB", "AC", "AM"] });
    const halfText = find === "bc" || find === "bcsum" ? null : form(surdOf(v, "bc"), 2);
    if (halfText) L.beat({ title: T`Half of ${BC}`, m: [`${BM} = ½ ${BC} = ½ × ${val(v, "bc")}`, ...steps(BM, halfText)], w: T`The median cuts the side into two equal parts.`, hot: ["BC"] });
    let r, lines, answer;
    if (find === "am" || find === "amsum") {
      lines = [`${find === "am" ? `${sq2(val(v, "ab"))} + ${sq2(val(v, "ac"))}` : sumText} = 2${AM}² + 2 × ${sq2(halfText.text)}`, `${n4(s)} = 2${AM}² + ${n4(2 * half2)}`, `2${AM}² = ${n4(s)} − ${n4(2 * half2)} = ${n4(2 * am2)}`, `${AM}² = ${n4(am2)}`];
      r = root(am2);
    } else if (find === "side") {
      lines = [`${sq2(val(v, "ab"))} + ${AC}² = 2 × ${sq2(val(v, "am"))} + 2 × ${sq2(halfText.text)}`, `${n4(ab * ab)} + ${AC}² = ${n4(2 * am2)} + ${n4(2 * half2)}`, `${AC}² = ${n4(2 * am2 + 2 * half2)} − ${n4(ab * ab)} = ${n4(ac2)}`];
      r = root(ac2);
    } else {
      lines = [`${find === "bc" ? `${sq2(val(v, "ab"))} + ${sq2(val(v, "ac"))}` : sumText} = 2 × ${sq2(val(v, "am"))} + 2${BM}²`, `${n4(s)} = ${n4(2 * am2)} + 2${BM}²`, `2${BM}² = ${n4(s)} − ${n4(2 * am2)} = ${n4(2 * half2)}`, `${BM}² = ${n4(half2)}`];
      r = root(half2);
    }
    L.beat({ title: T`Put in the values`, m: lines, w: T`Put in what is known and keep the unknown square alone.`, hot: [unkSeg[0]] });
    if (find === "bc" || find === "bcsum") {
      const whole = multiple(2, half2);
      L.beat({ title: T`Take the square root`, m: r.lines.map((l, i) => i ? l : `${BM} = ${l}`), w: T`A length is positive, so we take the positive square root.`, hot: ["BC"] });
      L.beat({ title: T`Find ${BC}`, key: true, m: [`${BC} = 2 × ${BM}`, ...steps(BC, whole)], w: T`The whole side is twice the half.`, hot: ["BC"], on: [], off: ["lx"] });
      answer = full(BC, whole);
      L.len("found", pb, pc, cm(whole.text), { c: "mint", away: pa, hidden: true });
      L.check("whole side", whole.x, bc, 1e-6);
    } else {
      L.beat({ title: T`Take the square root`, key: true, m: r.lines.map((l, i) => i ? l : `${unk} = ${l}`), w: T`A length is positive, so we take the positive square root.` + (r.book ? " " + T`We take √${r.book} = ${BOOK[r.book]}.` : ""), hot: [unkSeg[0]] });
      answer = `${unk} = ${r.short}`;
      const short = r.s.exact ? num(r.value) : r.s.text.length < 9 ? r.s.text : num(r.value);
      L.len("found", unkSeg[1], unkSeg[2], cm(short), { c: "mint", away: unkSeg[3], hidden: true });
    }
    const last = L.beats[L.beats.length - 1];
    last.on = ["found"]; last.off = ["lx"]; last.hot = ["found", unkSeg[0]];
    L.answers.push(answer);
    answerBeat(L, ["found"]);
    /* the theorem checked on the drawn triangle */
    const d2 = (p, q) => dist(p, q) ** 2;
    L.check("Apollonius", d2(pa, pb) + d2(pa, pc), 2 * d2(pa, pm) + 2 * d2(pb, pm), 1e-6);
    if (!sum) L.check("median", dist(pa, pm) * Math.max(ab, ac, bc) / 6, am);
  }
});

/* ---------- squares and rectangles ---------- */
def({
  id: "diagonal", chapter, name: T`Diagonal of a rectangle or a square`,
  fields: [
    S("shape", T`Shape`, "rect", [["rect", T`Rectangle`], ["square", T`Square`]]),
    S("find", T`Find`, "diag", [["diag", T`The diagonal`], ["side", T`A side`], ["area", T`The diagonal, from one side and the area`]]),
    F("l", T`Length`, 35, { show: v => v.shape === "rect" }),
    F("s", T`Area`, 192, { show: v => v.shape === "rect" && v.find === "area" }),
    F("b", T`Breadth`, 12, { show: v => v.shape === "rect" && v.find === "diag" }),
    F("d", T`Diagonal`, 10, { show: v => v.find === "side" }),
    F("a", T`Side`, 10, { show: v => v.shape === "square" && v.find === "diag" }),
    S("extra", T`Also find`, "none", [["none", T`Nothing more`], ["per", T`Perimeter`], ["area", T`Area`], ["both", T`Perimeter and area`]]),
    Nm("abcd", T`Letters of the four corners`, "ABCD")
  ],
  build(L, v) {
    const byArea = v.find === "area" && v.shape === "rect";
    if (byArea) {
      /* the area gives the other side first */
      v.b = round(v.s / v.l, 8); v.worked = "b";
      v.find = "diag";
    }
    const [A, B, C, D] = v.abcd, quad = v.abcd, AB = A + B, BC = B + C, AC = A + C, square = v.shape === "square", byDiag = v.find === "side";
    const per = v.extra === "per" || v.extra === "both", area = v.extra === "area" || v.extra === "both";
    let base, up, diag, r = null, side = null;
    if (square) {
      if (byDiag) { side = form(times(surdOf(v, "d"), 2), 2); base = up = side.x; diag = v.d; }
      else { side = form(surdOf(v, "a")); base = up = v.a; r = form(times(surdOf(v, "a"), 2)); diag = r.x; }
    } else if (byDiag) {
      if (!(v.d > v.l)) L.wrong(T`The diagonal is the longest line in a rectangle, so it must be longer than the side.`);
      r = root(v.d * v.d - v.l * v.l); base = v.l; up = Math.sqrt(v.d * v.d - v.l * v.l); diag = v.d;
    } else { r = root(v.l * v.l + v.b * v.b); base = v.l; up = v.b; diag = Math.sqrt(v.l * v.l + v.b * v.b); }
    const k = up / base, shown = clamp(k, 0.38, 1.4), W = shown > 1 ? 6 / shown : 6, H = W * shown;
    L.notToScale = !near(k, shown);
    const pa = [0, H], pb = [0, 0], pc = [W, 0], pd = [W, H];
    L.poly("triangle", [pa, pb, pc], { c: "blue", hidden: true });
    L.seg("AB", pa, pb); L.seg("BC", pb, pc); L.seg("CD", pc, pd); L.seg("DA", pd, pa);
    L.seg("AC", pa, pc, { c: "mint" });
    L.right("rB", pb, pa, pc);
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(D, pd);
    const unit_ = square ? (byDiag ? side : r) : null;
    const foundText = square ? unit_.text : r.s.exact ? num(r.value) : r.s.text.length < 9 ? r.s.text : num(r.value);
    if (byDiag) {
      L.len("ld", pc, pa, cm(val(v, "d")), { c: "gold", away: pb });
      if (!square) L.len("ll", pb, pc, cm(val(v, "l")), { c: "gold", away: pa });
      L.len("lx", pa, pb, "?", { c: "mint", away: pc });
      L.len("found", pa, pb, cm(foundText), { c: "mint", away: pc, hidden: true });
    } else {
      L.len("ll", pb, pc, cm(val(v, square ? "a" : "l")), { c: "gold", away: pa });
      L.len("lb", pa, pb, cm(val(v, square ? "a" : "b")), { c: "gold", away: pc });
      L.len("lx", pc, pa, "?", { c: "mint", away: pb });
      L.len("found", pc, pa, cm(foundText), { c: "mint", away: pb, hidden: true });
    }
    const want = byDiag ? (square ? T`the side` : T`the other side`) : T`the diagonal`;
    const head = square ? (byDiag ? T`The diagonal of square ${quad} is ${val(v, "d")} cm.` : T`The side of square ${quad} is ${val(v, "a")} cm.`)
      : byDiag ? T`In rectangle ${quad}, one side is ${val(v, "l")} cm and the diagonal is ${val(v, "d")} cm.` : T`The length and breadth of rectangle ${quad} are ${val(v, "l")} cm and ${val(v, "b")} cm.`;
    const also = per && area ? T`Also find its perimeter and area.` : per ? T`Also find its perimeter.` : area ? T`Also find its area.` : "";
    L.question = [byArea ? T`In rectangle ${quad}, one side is ${val(v, "l")} cm and the area is ${val(v, "s")} cm².` : head, T`Find ${want}.`, ...(also ? [also] : [])];
    L.chips = [T`Pythagoras theorem`];
    if (byArea) L.beat({ title: T`Find the breadth from the area`, key: true, m: [`${T`Area`} = ${BC} × ${AB}`, `${val(v, "s")} = ${val(v, "l")} × ${AB}`, `${AB} = ${val(v, "s")}/${val(v, "l")} ${exact2(v.s / v.l) ? "=" : "≈"} ${fine(v.b)} cm`], w: T`The area of a rectangle is length multiplied by breadth.`, hot: ["AB", "BC"] });
    L.beat({ kind: "given", title: T`Read the question`, m: square ? [byDiag ? `${AC} = ${val(v, "d")} cm` : `${AB} = ${BC} = ${val(v, "a")} cm`] : byDiag ? [`${BC} = ${val(v, "l")} cm`, `${AC} = ${val(v, "d")} cm`] : [`${BC} = ${val(v, "l")} cm`, `${AB} = ${val(v, "b")} cm`], w: square ? T`A square has all sides equal and every corner is 90°.` : T`A rectangle has every corner equal to 90°.`, hot: ["rB"] });
    L.beat({ kind: "theorem", title: T`Use Pythagoras theorem in Δ${A + B + C}`, m: `${AC}² = ${AB}² + ${BC}²`, r: T`Pythagoras theorem`, w: T`The diagonal is the hypotenuse of a right angled triangle.`, on: ["triangle"], hot: ["triangle", "AC"] });
    const unknown = byDiag ? (square ? T`Side` : AB) : AC;
    let lines, final;
    if (square) {
      lines = byDiag ? [`${sq2(val(v, "d"))} = 2 × ${AB}²`, ...steps(AB, side)] : [`${AC}² = 2 × ${sq2(val(v, "a"))}`, ...steps(AC, r)];
      L.beat({ title: byDiag ? T`Find the side` : T`Find the diagonal`, key: true, m: lines, w: byDiag ? T`The two sides are equal, so the side is the diagonal divided by √2.` : T`The diagonal of a square is √2 times its side.`, on: ["found"], off: ["lx", "triangle"], hot: ["found"] });
      final = byDiag ? full(AB, side) : full(AC, r);
    } else {
      lines = byDiag ? [`${AB}² = ${sq2(val(v, "d"))} − ${sq2(val(v, "l"))}`, `${AB}² = ${n4(v.d * v.d)} − ${n4(v.l * v.l)} = ${n4(v.d * v.d - v.l * v.l)}`]
        : [`${AC}² = ${sq2(val(v, "b"))} + ${sq2(val(v, "l"))}`, `${AC}² = ${n4(v.b * v.b)} + ${n4(v.l * v.l)} = ${n4(v.l * v.l + v.b * v.b)}`];
      L.beat({ title: T`Put in the lengths`, m: lines, w: T`Keep the unknown length alone on one side, then work out the squares.`, off: ["triangle"], hot: ["AC"] });
      L.beat({ title: T`Take the square root`, key: true, m: r.lines.map((l, i) => i ? l : `${unknown} = ${l}`), w: T`A length is positive, so we take the positive square root.`, on: ["found"], off: ["lx"], hot: ["found"] });
      final = `${unknown} = ${r.short}`;
    }
    L.answers.push(final);
    if (per) {
      if (square) {
        const p = form([4 * side.c, side.r], side.d);
        L.beat({ title: T`Find the perimeter`, key: true, m: [`${T`Perimeter`} = 4 × ${side.text}`, ...after(p)], w: T`Add the four equal sides.`, hot: ["AB", "BC", "CD", "DA"] });
        L.answers.push(full(T`Perimeter`, p));
      } else {
        const exact = !byDiag || r.s.exact;
        const total = round(2 * (v.l + (byDiag ? up : v.b)));
        const lineA = `${T`Perimeter`} = 2 × (${val(v, "l")} + ${byDiag ? (r.s.exact ? num(r.value) : r.s.text) : val(v, "b")})`;
        L.beat({ title: T`Find the perimeter`, key: true, m: [lineA, `${exact ? "=" : "≈"} ${num(total)} cm`], w: T`Twice the length and the breadth together.`, hot: ["AB", "BC", "CD", "DA"] });
        L.answers.push(`${T`Perimeter`} ${exact ? "=" : "≈"} ${num(total)} cm`);
      }
    }
    if (area) {
      if (square) {
        const q = round(side.c * side.c * side.r / (side.d * side.d), 4);
        L.beat({ title: T`Find the area`, key: true, m: [`${T`Area`} = ${sq2(side.text)}`, `= ${n4(q)} cm²`], w: T`Side multiplied by side.`, hot: ["AB", "BC"] });
        L.answers.push(`${T`Area`} = ${n4(q)} cm²`);
      } else {
        const exact = !byDiag || r.s.exact, value = round(v.l * (byDiag ? up : v.b));
        L.beat({ title: T`Find the area`, key: true, m: [`${T`Area`} = ${val(v, "l")} × ${byDiag ? (r.s.exact ? num(r.value) : r.s.text) : val(v, "b")}`, `${exact ? "=" : "≈"} ${num(value)} cm²`], w: T`Length multiplied by breadth.`, hot: ["AB", "BC"] });
        L.answers.push(`${T`Area`} ${exact ? "=" : "≈"} ${num(value)} cm²`);
      }
    }
    answerBeat(L, ["found"]);
    L.check("diagonal", Math.hypot(base, up), diag);
  }
});

/* ---------- rhombus ---------- */
def({
  id: "rhombus", chapter, name: T`Sides and diagonals of a rhombus`,
  fields: [
    S("find", T`Find`, "side", [["side", T`The side`], ["diag", T`The other diagonal`]]),
    F("p", T`First diagonal`, 30), F("q", T`Second diagonal`, 16, { show: v => v.find === "side" }),
    S("from", T`Also given`, "side", [["side", T`Side`], ["per", T`Perimeter`]], { show: v => v.find === "diag" }),
    F("s", T`Side`, 17, { show: v => v.find === "diag" && v.from === "side" }),
    F("per", T`Perimeter`, 68, { show: v => v.find === "diag" && v.from === "per" }),
    S("extra", T`Also find`, "per", [["none", T`Nothing more`], ["per", T`Perimeter`], ["area", T`Area`], ["both", T`Perimeter and area`]]),
    Nm("abcd", T`Letters of the four corners`, "ABCD"), Nm("o", T`Point where the diagonals cross`, "O")
  ],
  build(L, v) {
    const [A, B, C, D] = v.abcd, O = v.o, AB = A + B, AC = A + C, BD = B + D, AO = A + O, BO = B + O, byDiag = v.find === "diag";
    const h1 = v.p / 2, s0 = byDiag ? (v.from === "per" ? v.per / 4 : v.s) : null;
    if (byDiag && !(s0 > h1)) L.wrong(T`Half a diagonal is shorter than the side, so these measurements are not possible.`);
    const n = byDiag ? s0 * s0 - h1 * h1 : h1 * h1 + (v.q / 2) * (v.q / 2);
    const h2 = byDiag ? Math.sqrt(n) : v.q / 2, s = byDiag ? s0 : Math.sqrt(n), r = root(n);
    const per = v.extra === "per" && !(byDiag && v.from === "per") || v.extra === "both" && !(byDiag && v.from === "per"), area = v.extra === "area" || v.extra === "both";
    const k = h2 / h1, shown = clamp(k, 0.45, 1.6), w = shown > 1 ? 3.6 / shown : 3.6, hh = w * shown;
    L.notToScale = !near(k, shown);
    const pa = [-w, 0], pb = [0, -hh], pc = [w, 0], pd = [0, hh], po = [0, 0];
    L.poly("triangle", [pa, po, pb], { c: "mint", hidden: true });
    L.seg("AB", pa, pb); L.seg("BC", pb, pc); L.seg("CD", pc, pd); L.seg("DA", pd, pa);
    L.seg("AC", pa, pc, { c: "gold" }); L.seg("BD", pb, pd, { c: "gold" });
    L.right("rO", po, pa, pb, { hidden: true });
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(D, pd); L.pt(O, po);
    const short = x => x.s.exact ? num(x.value) : x.s.text.length < 9 ? x.s.text : num(x.value);
    const second = byDiag ? multiple(2, n) : null;
    L.len("lp", pa, pc, `${AC} = ${val(v, "p")}`, { c: "gold", side: 1 });
    if (byDiag) {
      if (v.from === "side") L.len("ls", pa, pd, cm(val(v, "s")), { c: "gold", away: po });
      L.len("lx", pb, pd, `${BD} = ?`, { c: "mint", side: -1 });
      L.len("found", pb, pd, `${BD} = ${second.text}`, { c: "mint", side: -1, hidden: true });
    } else {
      L.len("lq", pb, pd, `${BD} = ${val(v, "q")}`, { c: "gold", side: -1 });
      L.len("lx", pa, pb, "?", { c: "mint", away: po });
      L.len("found", pa, pb, cm(short(r)), { c: "mint", away: po, hidden: true });
    }
    const givenB = byDiag ? (v.from === "per" ? T`Its perimeter is ${val(v, "per")} cm.` : T`Its side is ${val(v, "s")} cm.`) : null;
    const asks = [byDiag ? T`Find the other diagonal.` : T`Find the side.`, ...(per && area ? [T`Also find its perimeter and area.`] : per ? [T`Also find its perimeter.`] : area ? [T`Also find its area.`] : [])];
    L.question = byDiag ? [T`In rhombus ${v.abcd}, diagonal ${AC} = ${val(v, "p")} cm.`, givenB, ...asks]
      : [T`The diagonals of rhombus ${v.abcd} are ${AC} = ${val(v, "p")} cm and ${BD} = ${val(v, "q")} cm.`, ...asks];
    L.chips = [T`Diagonals of a rhombus`, T`Pythagoras theorem`];
    L.beat({ kind: "given", title: T`Read the question`, m: byDiag ? [`${AC} = ${val(v, "p")} cm`, v.from === "per" ? `${T`Perimeter`} = ${val(v, "per")} cm` : `${AB} = ${val(v, "s")} cm`] : [`${AC} = ${val(v, "p")} cm`, `${BD} = ${val(v, "q")} cm`], w: T`All four sides of a rhombus are equal.`, hot: ["AC", "BD"] });
    if (byDiag && v.from === "per") L.beat({ title: T`Find the side`, m: [`${AB} = ${val(v, "per")} ÷ 4`, `${AB} = ${num(s0)} cm`], w: T`The perimeter is four equal sides.`, hot: ["AB", "BC", "CD", "DA"] });
    L.beat({ kind: "theorem", title: T`The diagonals cut each other at 90°`, m: byDiag ? [`∠${A + O + B} = 90°`, `${AO} = ½ ${AC} = ${n4(h1)} cm`] : [`∠${A + O + B} = 90°`, `${AO} = ½ ${AC} = ${n4(h1)} cm`, `${BO} = ½ ${BD} = ${n4(h2)} cm`], r: T`diagonals of a rhombus bisect each other at right angles`, w: T`The two diagonals cut each other into halves and meet at a right angle.`, on: ["rO", "triangle"], hot: ["rO"] });
    if (byDiag) {
      L.beat({ title: T`Use Pythagoras theorem in Δ${A + O + B}`, m: [`${AB}² = ${AO}² + ${BO}²`, `${BO}² = ${n4(s0 * s0)} − ${n4(h1 * h1)} = ${n4(n)}`, ...r.lines.map((l, i) => i ? l : `${BO} = ${l}`)], r: T`Pythagoras theorem`, w: T`The side is the hypotenuse of this small triangle.`, hot: ["triangle"] });
      L.beat({ title: T`Find ${BD}`, key: true, m: [`${BD} = 2 × ${BO}`, ...steps(BD, second)], w: T`The whole diagonal is twice its half.`, on: ["found"], off: ["lx", "triangle"], hot: ["found", "BD"] });
      L.answers.push(full(BD, second));
    } else {
      L.beat({ title: T`Use Pythagoras theorem in Δ${A + O + B}`, m: [`${AB}² = ${AO}² + ${BO}²`, `${AB}² = ${n4(h1 * h1)} + ${n4(h2 * h2)} = ${n4(n)}`], r: T`Pythagoras theorem`, w: T`The side is the hypotenuse of this small triangle.`, hot: ["triangle", "AB"] });
      L.beat({ title: T`Take the square root`, key: true, m: r.lines.map((l, i) => i ? l : `${AB} = ${l}`), w: T`A length is positive, so we take the positive square root.`, on: ["found"], off: ["lx", "triangle"], hot: ["found", "AB"] });
      L.answers.push(`${T`Side`} = ${r.short}`);
    }
    if (per) {
      const p = byDiag ? form([4 * s0, 1]) : multiple(4, n);
      L.beat({ title: T`Find the perimeter`, key: true, m: [`${T`Perimeter`} = 4 × ${byDiag ? num(s0) : r.s.exact ? num(r.value) : r.s.text}`, ...after(p)], w: T`Add the four equal sides.`, hot: ["AB", "BC", "CD", "DA"] });
      L.answers.push(full(T`Perimeter`, p));
    }
    if (area) {
      const exact = !byDiag || r.s.exact, value = round(v.p * (byDiag ? second.x : v.q) / 2);
      L.beat({ title: T`Find the area`, key: true, m: [`${T`Area`} = ½ × ${AC} × ${BD}`, `= ½ × ${val(v, "p")} × ${byDiag ? second.text : val(v, "q")}`, `${exact ? "=" : "≈"} ${num(value)} cm²`], r: T`area of a rhombus`, w: T`Half the product of the two diagonals.`, hot: ["AC", "BD"] });
      L.answers.push(`${T`Area`} ${exact ? "=" : "≈"} ${num(value)} cm²`);
    }
    answerBeat(L, ["found"]);
    L.check("side", Math.hypot(h1, h2), s);
    L.check("right angle", angleAt(po, pa, pb), 90);
  }
});

/* ---------- equilateral triangle ---------- */
def({
  id: "equilateral", chapter, name: T`Altitude of an equilateral triangle`,
  fields: [
    S("find", T`Find`, "alt", [["alt", T`The altitude`], ["side", T`The side`]]),
    F("a", T`Side (cm)`, 10, { show: v => v.find === "alt" }),
    F("h", T`Altitude (cm)`, 6, { show: v => v.find === "side" }),
    S("extra", T`Also find`, "none", [["none", T`Nothing more`], ["per", T`Perimeter`], ["area", T`Area`], ["both", T`Perimeter and area`]]),
    Nm("abc", T`Letters of the triangle`, "ABC"), Nm("d", T`Foot of the altitude`, "D")
  ],
  build(L, v) {
    const [A, B, C] = v.abc, D = v.d, AB = A + B, BC = B + C, AD = A + D, BD = B + D, bySide = v.find === "alt";
    const per = v.extra === "per" || v.extra === "both", area = v.extra === "area" || v.extra === "both";
    const q = surdOf(v, bySide ? "a" : "h");
    const side = bySide ? form(q) : form(times([2 * q[0], q[1]], 3), 3);
    const alt = bySide ? form(times(q, 3), 2) : form(q);
    const W = 6, H = W * Math.sqrt(3) / 2, pa = [W / 2, H], pb = [0, 0], pc = [W, 0], pd = [W / 2, 0];
    L.poly("triangle", [pa, pb, pd], { c: "mint", hidden: true });
    L.seg("AB", pa, pb); L.seg("BC", pb, pc); L.seg("AC", pa, pc); L.seg("AD", pa, pd, { c: "mint" });
    L.right("rD", pd, pa, pb);
    L.ang("a60", pb, pc, pa, "60°", { c: "gold", radius: 0.6 });
    L.tick("t1", pa, pb, 1); L.tick("t2", pa, pc, 1); L.tick("t3", pb, pd, 2); L.tick("t4", pd, pc, 2);
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(D, pd);
    if (bySide) {
      L.len("ls", pa, pb, cm(val(v, "a")), { c: "gold", away: pc });
      L.len("lx", pa, pd, "?", { c: "mint", side: 1 }); L.len("found", pa, pd, cm(alt.text), { c: "mint", side: 1, hidden: true });
    } else {
      L.len("ls", pa, pd, cm(val(v, "h")), { c: "gold", side: 1 });
      L.len("lx", pa, pb, "?", { c: "mint", away: pc }); L.len("found", pa, pb, cm(side.text), { c: "mint", away: pc, hidden: true });
    }
    const given = bySide ? T`The side of equilateral Δ${v.abc} is ${val(v, "a")} cm.` : T`The altitude of equilateral Δ${v.abc} is ${val(v, "h")} cm.`;
    L.question = [given, bySide ? T`Find its altitude.` : T`Find its side.`, ...(per && area ? [T`Also find its perimeter and area.`] : per ? [T`Also find its perimeter.`] : area ? [T`Also find its area.`] : [])];
    L.chips = [T`30°-60°-90° theorem`];
    L.beat({ kind: "given", title: T`Read the question`, m: [bySide ? `${AB} = ${BC} = ${A + C} = ${val(v, "a")} cm` : `${AD} = ${val(v, "h")} cm`, `∠${B} = 60°`], w: T`All sides of an equilateral triangle are equal and each angle is 60°.`, hot: ["a60"] });
    L.beat({ kind: "theorem", title: T`In Δ${A + D + B}`, m: [`∠${A + D + B} = 90°, ∠${B} = 60°`, `${AD} = (√3/2) ${AB}`], r: T`30°-60°-90° theorem`, w: T`The altitude faces 60°, so it is √3 by 2 times the side.`, on: ["triangle"], hot: ["triangle", "AD"] });
    if (bySide) {
      L.beat({ title: T`Find ${AD}`, key: true, m: [`${AD} = (√3/2) × ${val(v, "a")}`, ...steps(AD, alt)], w: T`Multiply the side by √3 and divide by 2.`, on: ["found"], off: ["lx", "triangle"], hot: ["found"] });
      L.answers.push(full(AD, alt));
    } else {
      L.beat({ title: T`Find ${AB}`, key: true, m: [`${val(v, "h")} = (√3/2) ${AB}`, `${AB} = 2 × ${val(v, "h")} ÷ √3`, ...steps(AB, side)], w: T`Turn the rule round to get the side.`, on: ["found"], off: ["lx", "triangle"], hot: ["found", "AB"] });
      L.answers.push(full(T`Side`, side));
    }
    if (per) {
      const p = form([3 * side.c, side.r], side.d);
      L.beat({ title: T`Find the perimeter`, key: true, m: [`${T`Perimeter`} = 3 × ${side.text}`, ...after(p)], w: T`Add the three equal sides.`, hot: ["AB", "BC", "AC"] });
      L.answers.push(full(T`Perimeter`, p));
    }
    if (area) {
      const sq = side.c * side.c * side.r, ar = form(times([sq, 1], 3), 4 * side.d * side.d);
      L.beat({ title: T`Find the area`, key: true, m: [`${T`Area`} = (√3/4) × ${sq2(side.text)}`, ...after(ar, "cm²")], r: T`area of an equilateral triangle`, w: T`Root 3 by 4 times the square of the side.`, hot: ["AB", "BC", "AC"] });
      L.answers.push(full(T`Area`, ar, "cm²"));
    }
    answerBeat(L, ["found"]);
    L.check("altitude", Math.hypot(alt.x, side.x / 2), side.x);
  }
});

/* ---------- two people walking east and north ---------- */
def({
  id: "pyth-walk", chapter, name: T`Two walkers going east and north (speed)`,
  fields: [
    S("find", T`Find`, "speed", [["speed", T`Speed of each (same speed)`], ["distance", T`The distance between them`]]),
    F("t", T`Time (hours)`, 2),
    F("d", T`Distance between them (km)`, 10, { show: v => v.find === "speed" }),
    F("v1", T`Speed towards east (km/h)`, 8, { show: v => v.find === "distance" }),
    F("v2", T`Speed towards north (km/h)`, 15, { show: v => v.find === "distance" })
  ],
  build(L, v) {
    const bySpeed = v.find === "speed", t = v.t, tText = val(v, "t"), x = bySpeed ? v.d / Math.SQRT2 / t : null;
    const east = bySpeed ? x * t : v.v1 * t, north = bySpeed ? x * t : v.v2 * t, far = bySpeed ? v.d : Math.hypot(east, north);
    const k = 5 / Math.max(east, north), o = [0, 0], a = [east * k, 0], b = [0, north * k];
    L.poly("tri", [o, a, b], { c: "blue" });
    L.seg("OA", o, a); L.seg("OB", o, b); L.seg("AB", a, b, { c: "mint" });
    L.right("rO", o, a, b);
    L.pt("O", o); L.pt("A", a); L.pt("B", b);
    L.txt("E", [a[0], -0.55], T`East`, { c: "faint" }); L.txt("N", [-0.75, b[1]], T`North`, { c: "faint" });
    L.chips = [T`Pythagoras theorem`];
    if (bySpeed) {
      const n = v.d * v.d / 2, r = root(n, "km"), walked = r.value, speed = walked / t;
      L.len("lAB", a, b, `${val(v, "d")} km`, { c: "gold", away: o });
      L.len("lOA", o, a, `${tText}x km`, { c: "mint", away: b }); L.len("lOB", o, b, `${tText}x km`, { c: "mint", away: a });
      L.question = [T`Two people start from the same point at the same speed, one towards east and the other towards north.`, T`After ${tText} hours the distance between them is ${val(v, "d")} km.`, T`Find their speed per hour.`];
      L.beat({ kind: "given", title: T`Read the question`, m: [T`Let the speed of each be x km per hour`, `OA = OB = x × ${tText} = ${tText}x km`, `AB = ${val(v, "d")} km`], w: T`In the same time, with the same speed, both cover the same distance. East and north are at right angles.`, hot: ["rO"] });
      L.beat({ kind: "theorem", title: T`Use Pythagoras theorem in Δ${"OAB"}`, m: `AB² = OA² + OB²`, r: T`Pythagoras theorem`, w: T`The angle at O is 90°, so AB is the hypotenuse.`, hot: ["AB", "OA", "OB"] });
      L.beat({ title: T`Put in the lengths`, m: [`${sq2(val(v, "d"))} = OA² + OA²`, `${n4(v.d * v.d)} = 2 × OA²`, `OA² = ${n4(n)}`], w: T`The two sides are equal, so their squares are equal.`, hot: ["AB"] });
      L.beat({ title: T`Take the square root`, m: r.lines.map((l, i) => i ? l : `OA = ${l}`), w: T`A length is positive, so we take the positive square root.`, hot: ["OA"] });
      L.beat({ title: T`Find the speed`, key: true, m: [`x = OA ÷ ${tText}`, `x = ${num(walked)} ÷ ${tText} ${exact2(speed) ? "=" : "≈"} ${num(speed)} km/h`], w: T`Speed is the distance divided by the time.`, hot: ["OA", "OB"] });
      L.answers.push(T`Speed of each = ${num(speed)} km per hour`);
      L.check("distance", Math.hypot(speed * t, speed * t), v.d, r.s.exact || r.book === undefined ? 1e-2 : 1e-2);
    } else {
      const n = east * east + north * north, r = root(n, "km");
      L.len("lOA", o, a, `${n4(east)} km`, { c: "gold", away: b }); L.len("lOB", o, b, `${n4(north)} km`, { c: "gold", away: a });
      L.len("lx", a, b, "?", { c: "mint", away: o });
      L.len("found", a, b, `${r.s.exact ? num(r.value) : num(far)} km`, { c: "mint", away: o, hidden: true });
      L.question = [T`Two people start from the same point, one towards east at ${val(v, "v1")} km per hour and the other towards north at ${val(v, "v2")} km per hour.`, T`Find the distance between them after ${tText} hours.`];
      L.beat({ kind: "given", title: T`Distance covered by each`, m: [`OA = ${val(v, "v1")} × ${tText} = ${n4(east)} km`, `OB = ${val(v, "v2")} × ${tText} = ${n4(north)} km`], w: T`Distance is speed multiplied by time. East and north are at right angles.`, hot: ["OA", "OB"] });
      L.beat({ kind: "theorem", title: T`Use Pythagoras theorem in Δ${"OAB"}`, m: [`AB² = OA² + OB²`, `AB² = ${n4(east * east)} + ${n4(north * north)} = ${n4(n)}`], r: T`Pythagoras theorem`, w: T`The angle at O is 90°, so AB is the hypotenuse.`, hot: ["AB"] });
      L.beat({ title: T`Take the square root`, key: true, m: r.lines.map((l, i) => i ? l : `AB = ${l}`), w: T`A length is positive, so we take the positive square root.`, on: ["found"], off: ["lx"], hot: ["found"] });
      L.answers.push(`AB = ${r.short}`);
      L.check("distance", Math.hypot(east, north), far);
    }
    answerBeat(L, ["AB"]);
    L.check("right angle", angleAt(o, a, b), 90);
  }
});

/* ---------- diagonals of a parallelogram, by Apollonius ---------- */
def({
  id: "parallelogram", chapter, name: T`Diagonals of a parallelogram`,
  fields: [
    S("given", T`Given`, "squares", [["squares", T`Sum of squares of adjacent sides`], ["sides", T`Two adjacent sides`]]),
    F("s", T`{a}{b}² + {a}{d}²`, 130, { show: v => v.given === "squares", max: 1000000 }),
    F("p", T`Side {a}{b}`, 7, { show: v => v.given === "sides" }),
    F("q", T`Side {a}{d}`, 9, { show: v => v.given === "sides" }),
    S("which", T`The diagonal given is`, "ac", [["ac", "{a}{c}"], ["bd", "{b}{d}"]]),
    F("e", T`Length of that diagonal`, 14),
    Nm("a", T`First corner`, "A"), Nm("b", T`Second corner`, "B"), Nm("c", T`Third corner`, "C"), Nm("d", T`Fourth corner`, "D"), Nm("o", T`Where the diagonals meet`, "O")
  ],
  build(L, v) {
    const A = v.a, B = v.b, C = v.c, D = v.d, O = v.o, AB = A + B, AD = A + D, AC = A + C, BD = B + D, AO = A + O, BO = B + O;
    const bySides = v.given === "sides", s = bySides ? v.p * v.p + v.q * v.q : v.s, half = v.e / 2, rest = s / 2 - half * half;
    const none = () => L.wrong(T`No parallelogram can have these measurements.`);
    if (!(rest > 1e-9)) none();
    if (bySides && !(v.e < v.p + v.q - 1e-9 && v.e > Math.abs(v.p - v.q) + 1e-9)) none();
    /* the diagonals share the equation, so either of them can be the known one */
    const first = v.which !== "bd", unknown = Math.sqrt(rest), other = 2 * unknown, r = root(rest), whole = multiple(2, rest);
    const ao = first ? half : unknown, bo = first ? unknown : half;
    const K = first ? AC : BD, U = first ? BD : AC, KO = first ? AO : BO, UO = first ? BO : AO;
    /* the angle between the diagonals is fixed by the sides; with only the sum any angle will do */
    const cosine = bySides ? clamp((v.q * v.q - v.p * v.p) / (4 * ao * bo), -1, 1) : Math.cos(68 * Math.PI / 180);
    const k = 3.4 / Math.max(ao, bo), sine = Math.sqrt(1 - cosine * cosine);
    const pa = [-ao * k, 0], pc = [ao * k, 0], pb = [-bo * k * cosine, bo * k * sine], pd = [-pb[0], -pb[1]], po = [0, 0];
    L.notToScale = !bySides;
    L.poly("quad", [pa, pb, pc, pd], { c: "blue" });
    L.seg("AB", pa, pb); L.seg("BC", pb, pc); L.seg("CD", pc, pd); L.seg("DA", pd, pa);
    L.seg("AC", pa, pc, { c: first ? "gold" : "mint" }); L.seg("BD", pb, pd, { c: first ? "mint" : "gold" });
    L.tick("t1", pa, po, 1); L.tick("t2", po, pc, 1); L.tick("t3", pb, po, 2); L.tick("t4", po, pd, 2);
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(D, pd); L.pt(O, po);
    /* each diagonal is labelled beside one of its halves, clear of the crossing */
    const onAC = (id, text, o) => L.len(id, first === (id === "le") ? pa : po, first === (id === "le") ? po : pc, text, Object.assign({ away: pb }, o));
    const onBD = (id, text, o) => L.len(id, first === (id === "le") ? pb : po, first === (id === "le") ? po : pd, text, Object.assign({ away: first === (id === "le") ? pc : pa }, o));
    const known = first ? onAC : onBD, sought = first ? onBD : onAC;
    known("le", `${K} = ${val(v, "e")} cm`, { c: "gold" });
    sought("lx", `${U} = ?`, { c: "mint" });
    sought("found", `${U} = ${whole.text} cm`, { c: "mint", hidden: true });
    if (bySides) { L.len("lp", pa, pb, cm(val(v, "p")), { c: "gold", away: po }); L.len("lq", pd, pa, cm(val(v, "q")), { c: "gold", away: po }); }
    const given = bySides ? [`${AB} = ${val(v, "p")} cm`, `${AD} = ${val(v, "q")} cm`] : [`${AB}² + ${AD}² = ${val(v, "s")}`];
    L.question = [T`□${A + B + C + D} is a parallelogram.`, ...given.map(x => x + "."), T`Diagonal ${K} = ${val(v, "e")} cm.`, T`Find diagonal ${U}.`];
    L.chips = [T`Apollonius theorem`];
    L.beat({ kind: "given", title: T`Read the question`, m: [...given, `${K} = ${val(v, "e")} cm`], w: T`Let the diagonals meet at ${O}. The diagonals of a parallelogram bisect each other.`, hot: ["AC", "BD"] });
    const h = form(surdOf(v, "e"), 2), halves = [`${KO} = ½ ${K} = ${h.text} cm`, `${UO} = ½ ${U}`];
    L.beat({ title: T`The diagonals bisect each other`, m: first ? halves : halves.reverse(), r: T`property of a parallelogram`, w: T`So ${O} is the midpoint of both diagonals.`, hot: ["t1", "t2", "t3", "t4"] });
    L.beat({ kind: "theorem", title: T`In Δ${A + B + D}, seg ${AO} is a median`, m: `${AB}² + ${AD}² = 2${AO}² + 2${BO}²`, r: T`Apollonius theorem`, w: T`${O} is the midpoint of ${BD}, so ${AO} is a median of this triangle.`, hot: ["AB", "DA", "AC", "BD"] });
    const put = first ? `2 × ${sq2(h.text)} + 2${UO}²` : `2${UO}² + 2 × ${sq2(h.text)}`;
    L.beat({ title: T`Put in the values`, m: [`${n4(s)} = ${put}`, `2${UO}² = ${n4(s)} − ${n4(2 * half * half)} = ${n4(2 * rest)}`, `${UO}² = ${n4(rest)}`, ...r.lines.map((l, i) => i ? l : `${UO} = ${l}`)], w: T`Put in what is known and keep the unknown square alone.`, hot: [first ? "BD" : "AC"] });
    L.beat({ title: T`Find ${U}`, key: true, m: [`${U} = 2 × ${UO}`, ...steps(U, whole)], w: T`The whole diagonal is twice the half.`, on: ["found"], off: ["lx"], hot: ["found", first ? "BD" : "AC"] });
    L.answers.push(full(U, whole));
    answerBeat(L, ["found"]);
    const d2 = (p, q) => dist(p, q) ** 2;
    L.check("Apollonius", d2(pa, pb) + d2(pa, pd), s * k * k);
    L.check("diagonal", (first ? dist(pb, pd) : dist(pa, pc)) / k, other);
  }
});

/* ---------- a point on the base of an equilateral triangle ---------- */
def({
  id: "equi-point", chapter, name: T`Point on a side of an equilateral triangle`,
  fields: [
    F("a", T`Side (cm)`, 6),
    S("how", T`Point given by`, "part", [["part", T`A fraction of the side`], ["length", T`A length`]]),
    F("m", T`Numerator`, 1, { show: v => v.how === "part", type: "whole" }),
    F("n", T`Denominator`, 3, { show: v => v.how === "part", type: "whole" }),
    F("x", T`Length (cm)`, 2, { show: v => v.how === "length" }),
    S("from", T`Measured from`, "c", [["c", T`The corner {c}`], ["b", T`The corner {b}`]]),
    Nm("a1", T`Top corner`, "A"), Nm("b", T`Second corner`, "B"), Nm("c", T`Third corner`, "C"), Nm("p", T`Point on the side`, "P"), Nm("d", T`Midpoint of the side`, "D")
  ],
  build(L, v) {
    const A = v.a1, B = v.b, C = v.c, P = v.p, D = v.d, BC = B + C, AP = A + P, AD = A + D, DP = D + P;
    const E = v.from === "c" ? C : B, PE = P + E, DE = D + E, a = v.a, aText = val(v, "a");
    const len = v.how === "part" ? a * v.m / v.n : v.x;
    if (!(len > 0 && len < a - 1e-9)) L.wrong(T`The point must lie inside the side, so this length must be less than the side.`);
    const gap = a / 2 - len, ad2 = 3 * a * a / 4, n = ad2 + gap * gap, r = root(n);
    const W = 6, H = W * Math.sqrt(3) / 2, pa = [W / 2, H], pb = [0, 0], pc = [W, 0], pd = [W / 2, 0];
    const px = v.from === "c" ? W - len * W / a : len * W / a, pp = [px, 0], onD = Math.abs(gap) < 1e-9;
    L.poly("tri", [pa, pb, pc], { c: "blue" });
    L.seg("AB", pa, pb); L.seg("BC", pb, pc); L.seg("AC", pa, pc);
    L.seg("AP", pa, pp, { c: "mint" });
    if (!onD) L.seg("AD", pa, pd, { c: "helper", hidden: true });
    L.right("rD", pd, pa, v.from === "c" ? pb : pc, { hidden: true });
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(P, pp);
    if (!onD) L.pt(D, pd, { hidden: true });
    L.len("ls", pa, pb, cm(aText), { c: "gold", away: pc });
    const beside = extra => Object.assign({ c: "mint", away: onD ? pb : pd }, extra);
    L.len("lx", pa, pp, `${AP} = ?`, beside());
    const short = r.s.exact ? num(r.value) : Number.isInteger(r.s.rest) && r.s.rest < 1e4 ? r.s.text : num(r.value);
    L.len("found", pa, pp, String(short).length > 5 ? cm(short) : `${AP} = ${cm(short)}`, beside({ hidden: true }));
    const partText = v.how === "part" ? `${v.m}/${v.n} ${BC}` : `${val(v, "x")} cm`, peText = cm(n4(len));
    L.question = [T`Δ${A + B + C} is an equilateral triangle with side ${aText} cm.`, T`Point ${P} is on side ${BC} such that ${PE} = ${partText}.`, T`Find ${AP}.`];
    L.chips = [T`30°-60°-90° theorem`, T`Pythagoras theorem`];
    L.beat({ kind: "given", title: T`Read the question`, m: [`${A + B} = ${BC} = ${A + C} = ${aText} cm`, v.how === "part" ? `${PE} = ${v.m}/${v.n} × ${aText} = ${n4(len)} cm` : `${PE} = ${peText}`], w: T`All three sides are equal and every angle is 60°.`, hot: ["AB", "BC", "AC"] });
    if (!onD) L.beat({ kind: "helper", title: T`Draw seg ${AD} ⊥ seg ${BC}`, m: [`${AD} ⊥ ${BC}`, `${B + D} = ${D + C} = ${n4(a / 2)} cm`], w: T`In an equilateral triangle the altitude also halves the side.`, on: ["AD", "rD", "p" + D], hot: ["AD"] });
    const alt = form(times(surdOf(v, "a"), 3), 2);
    L.beat({ kind: "theorem", title: T`Find the altitude`, m: [`${onD ? AP : AD} = (√3/2) × ${aText}`, ...steps(onD ? AP : AD, alt)], r: T`30°-60°-90° theorem`, w: T`The altitude faces the angle of 60°.`, hot: [onD ? "AP" : "AD"] });
    if (!onD) {
      L.beat({ title: T`Find ${DP}`, m: [len < a / 2 ? `${DP} = ${DE} − ${PE} = ${n4(a / 2)} − ${n4(len)}` : `${DP} = ${PE} − ${DE} = ${n4(len)} − ${n4(a / 2)}`, `${DP} = ${n4(Math.abs(gap))} cm`], w: T`${D} and ${P} are both on ${BC}.`, hot: ["BC"] });
      L.beat({ title: T`Use Pythagoras theorem in Δ${A + D + P}`, key: true, m: [`${AP}² = ${AD}² + ${DP}²`, `${AP}² = ${sq2(alt.text)} + ${sq2(n4(Math.abs(gap)))}`, `${AP}² = ${n4(ad2)} + ${n4(gap * gap)} = ${n4(n)}`, ...r.lines.map((l, i) => i ? l : `${AP} = ${l}`)], r: T`Pythagoras theorem`, w: T`The angle at ${D} is 90°, so ${AP} is the hypotenuse.`, on: ["found"], off: ["lx"], hot: ["found", "AP"] });
    } else {
      const last = L.beats[L.beats.length - 1]; last.on = ["found"]; last.off = ["lx"]; last.key = true;
    }
    L.answers.push(`${AP} = ${r.short}`);
    answerBeat(L, ["found"]);
    L.check("length", dist(pa, pp) * a / W, Math.sqrt(n));
    L.check("side", dist(pa, pb) * a / W, a);
  }
});

/* ---------- the centroid of an isosceles triangle ---------- */
def({
  id: "iso-centroid", chapter, name: T`Centroid of an isosceles triangle`,
  fields: [
    F("s", T`Each of the two equal sides (cm)`, 13), F("w", T`Base (cm)`, 10),
    S("find", T`Find`, "ag", [["ag", T`Distance of the centroid from the top corner`], ["gd", T`Distance of the centroid from the base`], ["ad", T`Height on the base`]]),
    Nm("a", T`Top corner`, "A"), Nm("b", T`Second corner`, "B"), Nm("c", T`Third corner`, "C"), Nm("d", T`Midpoint of the base`, "D"), Nm("g", T`Centroid`, "G")
  ],
  build(L, v) {
    const A = v.a, B = v.b, C = v.c, D = v.d, G = v.g, AB = A + B, AC = A + C, BC = B + C, AD = A + D, BD = B + D, AG = A + G, GD = G + D;
    const half = v.w / 2, n = v.s * v.s - half * half;
    if (!(n > 1e-9)) L.wrong(T`The two equal sides together must be longer than the base.`);
    const h = Math.sqrt(n), r = root(n);
    const k = 6 / Math.max(v.w, h), pa = [0, h * k], pb = [-half * k, 0], pc = [half * k, 0], pd = [0, 0], pg = [0, h * k / 3];
    L.poly("tri", [pa, pb, pc], { c: "blue" });
    L.seg("AB", pa, pb); L.seg("BC", pb, pc); L.seg("AC", pa, pc); L.seg("AD", pa, pd, { c: v.find === "ad" ? "mint" : "helper", hidden: true });
    L.right("rD", pd, pa, pc, { hidden: true });
    L.tick("t1", pa, pb, 1); L.tick("t2", pa, pc, 1); L.tick("t3", pb, pd, 2, { hidden: true }); L.tick("t4", pd, pc, 2, { hidden: true });
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(D, pd, { hidden: true }); L.pt(G, pg, { hidden: true });
    L.len("ls", pa, pb, cm(val(v, "s")), { c: "gold", away: pc });
    L.len("lw", pb, pc, `${BC} = ${val(v, "w")} cm`, { c: "gold", away: pa });
    /* the answer as an exact number: a third or two thirds of the height */
    const times3 = m => r.s.exact ? form([m * r.value, 1], 3) : Number.isInteger(r.s.rest) ? form([m * r.s.k, r.s.rest], 3) : form([m * h / 3, 1]);
    const want = v.find === "ag" ? times3(2) : v.find === "gd" ? times3(1) : null;
    L.question = [T`In Δ${A + B + C}, ${AB} = ${AC} = ${val(v, "s")} cm and ${BC} = ${val(v, "w")} cm.`, v.find === "ad" ? T`Find the height on ${BC}.` : T`${G} is the centroid of the triangle.`, ...(v.find === "ag" ? [T`Find ${AG}.`] : v.find === "gd" ? [T`Find the distance of ${G} from ${BC}.`] : [])];
    L.chips = [T`Pythagoras theorem`, ...(want ? [T`Centroid divides a median in 2 : 1`] : [])];
    L.beat({ kind: "given", title: T`Read the question`, m: [`${AB} = ${AC} = ${val(v, "s")} cm`, `${BC} = ${val(v, "w")} cm`], w: T`Two sides are equal, so the triangle is isosceles.`, hot: ["AB", "AC", "BC"] });
    L.beat({ kind: "helper", title: T`Draw seg ${AD} ⊥ seg ${BC}`, m: [`${BD} = ${D + C} = ½ × ${val(v, "w")} = ${n4(half)} cm`, T`so seg ${AD} is also a median`], w: T`In an isosceles triangle the height on the base halves the base.`, on: ["AD", "rD", "t3", "t4", "p" + D], hot: ["AD", "rD", "t3", "t4"] });
    L.beat({ kind: "theorem", title: T`Use Pythagoras theorem in Δ${A + D + B}`, key: !want, m: [`${AB}² = ${AD}² + ${BD}²`, `${sq2(val(v, "s"))} = ${AD}² + ${sq2(n4(half))}`, `${AD}² = ${n4(v.s * v.s)} − ${n4(half * half)} = ${n4(n)}`, ...r.lines.map((l, i) => i ? l : `${AD} = ${l}`)], r: T`Pythagoras theorem`, w: T`The angle at ${D} is 90°, so ${AB} is the hypotenuse.`, hot: ["AB", "AD"] });
    if (want) {
      const at = v.find === "ag" ? [pa, pg] : [pg, pd], name = v.find === "ag" ? AG : GD, part = v.find === "ag" ? "2/3" : "1/3";
      L.len("found", at[0], at[1], cm(want.text), { c: "mint", side: 1, hidden: true });
      L.beat({ title: T`Where is the centroid?`, m: [T`${G} lies on the median ${AD}`, `${AG} : ${GD} = 2 : 1`], r: T`property of the centroid`, w: T`The centroid divides every median in the ratio 2 : 1 from the corner.`, on: ["p" + G], hot: ["p" + G] });
      L.beat({ title: T`Find ${name}`, key: true, m: [`${name} = ${part} × ${AD} = ${part} × ${r.s.exact ? num(r.value) : r.s.text}`, ...steps(name, want)], w: v.find === "ag" ? T`The part from the corner is two thirds of the median.` : T`The part next to the base is one third of the median.`, on: ["found"], hot: ["found"] });
      L.answers.push(full(name, want));
      L.check("centroid", dist(at[0], at[1]) / k, want.x);
    } else {
      L.len("found", pa, pd, cm(r.s.exact ? num(r.value) : r.s.text), { c: "mint", side: 1, hidden: true });
      const last = L.beats[L.beats.length - 1]; last.on = ["found"];
      L.answers.push(`${AD} = ${r.short}`);
    }
    answerBeat(L, ["found"]);
    L.check("equal sides", dist(pa, pc) / k, v.s);
    L.check("right angle", angleAt(pd, pa, pc), 90);
  }
});

/* ---------- a ladder turned across a street ---------- */
def({
  id: "street", chapter, name: T`Ladder turned across a street (width of the street)`,
  fields: [F("len", T`Length of the ladder`, 5.8), F("h1", T`Height reached on one side`, 4), F("h2", T`Height reached on the other side`, 4.2)],
  build(L, v) {
    if (!v.u) v.u = "m";
    const { len, h1, h2 } = v;
    if (!(len > h1 && len > h2)) L.wrong(T`The ladder is the slant side, so it must be longer than each height.`);
    const d1 = Math.sqrt(len * len - h1 * h1), d2 = Math.sqrt(len * len - h2 * h2);
    const r1 = root(len * len - h1 * h1), r2 = root(len * len - h2 * h2);
    const exact = r1.s.exact && r2.s.exact && exact2(d1) && exact2(d2);
    const total = round(d1 + d2);
    const k = 7 / Math.max(d1 + d2, h1, h2), F_ = [0, 0], P = [-d1 * k, h1 * k], Q = [d2 * k, h2 * k], P0 = [-d1 * k, 0], Q0 = [d2 * k, 0];
    L.seg("wallL", P0, [-d1 * k, Math.max(h1, h2) * k * 1.18], { c: "faint" }); L.seg("wallR", Q0, [d2 * k, Math.max(h1, h2) * k * 1.18], { c: "faint" });
    L.seg("ground", P0, Q0, { c: "faint" });
    L.seg("L1", F_, P, { c: "mint" }); L.seg("L2", F_, Q, { c: "gold", hidden: true });
    L.right("r1", P0, P, F_); L.right("r2", Q0, Q, F_, { hidden: true });
    L.pt("P", P); L.pt("Q", Q); L.pt("A", P0); L.pt("B", F_); L.pt("C", Q0);
    L.len("lh1", P0, P, cm(val(v, "h1")), { c: "gold", away: F_ });
    L.len("lh2", Q0, Q, cm(val(v, "h2")), { c: "gold", away: F_, hidden: true });
    L.len("ll1", F_, P, cm(val(v, "len")), { c: "mint", away: P0 });
    L.len("ll2", F_, Q, cm(val(v, "len")), { c: "gold", away: Q0, hidden: true });
    const short = x => x.s.exact ? num(x.value) : x.s.text.length < 9 ? x.s.text : num(x.value);
    L.len("fd1", P0, F_, cm(short(r1)), { c: "mint", side: -1, hidden: true });
    L.len("fd2", F_, Q0, cm(short(r2)), { c: "mint", side: -1, hidden: true });
    L.question = [T`A ladder ${val(v, "len")} cm long is placed in a street and its top reaches a window ${val(v, "h1")} cm high on one side.`,
      T`It is turned to the other side of the street, with its foot at the same place, and reaches a window ${val(v, "h2")} cm high.`, T`Find the width of the street.`];
    L.chips = [T`Pythagoras theorem`];
    L.beat({ kind: "given", title: T`Read the question`, m: [`PB = BQ = ${val(v, "len")} cm`, `PA = ${val(v, "h1")} cm`, `QC = ${val(v, "h2")} cm`], w: T`B is the foot of the ladder. P and Q are the windows, and AC is the width of the street.`, on: ["L2", "r2", "lh2", "ll2"], hot: ["L1", "L2"] });
    for (const [title, tri, side, lad, high, r, id, hot] of [[T`In Δ${"PAB"}`, "PAB", "AB", "PB", val(v, "h1"), r1, "fd1", "L1"], [T`In Δ${"QCB"}`, "QCB", "BC", "QB", val(v, "h2"), r2, "fd2", "L2"]]) {
      const h = id === "fd1" ? h1 : h2;
      L.beat({ head: T`Find ${side}`, title, m: [`∠${tri} = 90°`, `${lad}² = ${side}² + ${tri.slice(0, 2)}²`, `${side}² = ${n4(len * len)} − ${n4(h * h)} = ${n4(len * len - h * h)}`], r: T`Pythagoras theorem`, w: T`The ladder is the hypotenuse, the wall and the ground are the other two sides.`, hot: [hot] });
      L.beat({ title: T`Take the square root`, key: true, m: r.lines.map((l, i) => i ? l : `${side} = ${l}`), w: T`A length is positive, so we take the positive square root.`, on: [id], hot: [id] });
    }
    L.beat({ head: T`Width of the street`, title: T`Add the two parts`, key: true, m: [`AC = AB + BC`, `AC = ${r1.s.exact ? num(d1) : num(r1.value)} + ${r2.s.exact ? num(d2) : num(r2.value)}`, `AC ${exact ? "=" : "≈"} ${num(total)} cm`], w: T`The street is made of the two bases together.`, hot: ["fd1", "fd2"] });
    L.answers.push(`${T`Width of the street`} ${exact ? "=" : "≈"} ${num(total)} cm`);
    answerBeat(L, ["fd1", "fd2"]);
    L.check("first ladder", Math.hypot(d1, h1), len);
    L.check("second ladder", Math.hypot(d2, h2), len);
  }
});
/* ---------- which of these are Pythagorean triplets ---------- */
const TRIPLES = [0, 1, 2, 3, 4, 5];
def({
  id: "triplet-list", chapter, name: T`Which of these are Pythagorean triplets`, hidden: true,
  fields: [
    S("ask", T`Question`, "all", [["all", T`Check each one`], ["mcq", T`Choose the triplet`], ["dates", T`Choose the date`]]),
    F("count", T`How many`, 2, { type: "whole", max: 6 }),
    ...TRIPLES.flatMap(i => ["x", "y", "z"].map((k, j) => F(k + i, T`Number`, [3, 4, 5, 5, 12, 13][(i % 2) * 3 + j], { type: "whole", show: v => i < v.count }))),
    { k: "labels", type: "text", def: "" }
  ],
  build(L, v) {
    const list = TRIPLES.slice(0, v.count).map(i => [v["x" + i], v["y" + i], v["z" + i]]);
    const mcq = v.ask !== "all", letters = "ABCDEF", labels = v.labels ? String(v.labels).split("|") : [];
    const written = i => labels[i] || `(${list[i].join(", ")})`, tag = i => mcq ? `(${letters[i]})` : `(${i + 1})`;
    L.question = [v.ask === "dates" ? T`Which of these dates gives a Pythagorean triplet?` : mcq ? T`Which of these is a Pythagorean triplet?` : T`Identify, with reason, which of these are Pythagorean triplets.`, list.map((t, i) => `${tag(i)} ${written(i)}`).join("   ")];
    L.chips = [T`Converse of Pythagoras theorem`];
    const found = [];
    list.forEach((t, i) => L.txt("t" + i, [0, -i * 1.1], `${tag(i)} ${written(i)}`, { c: "blue" }));
    /* the ticks and crosses stand in one column, clear of the longest row */
    const mark = Math.max(2.8, 0.17 * Math.max(...list.map((t, i) => `${tag(i)} ${written(i)}`.length)) + 0.7), side = mark + 0.6;
    L.seg("frame", [-side, 0.9], [side, 0.9], { c: "faint" }); L.seg("foot", [-side, -(list.length - 1) * 1.1 - 0.9], [side, -(list.length - 1) * 1.1 - 0.9], { c: "faint" });
    list.forEach((t, i) => { L.txt("y" + i, [mark, -i * 1.1], "✓", { c: "mint", hidden: true }); L.txt("n" + i, [mark, -i * 1.1], "✗", { c: "coral", hidden: true }); });
    L.beat({ kind: "given", title: T`The rule`, m: [`c² = a² + b²`], w: T`Three natural numbers make a Pythagorean triplet when the square of the biggest is equal to the sum of the squares of the other two.`, hot: ["t0"] });
    list.forEach((t, i) => {
      const [a, b, c] = [...t].sort((p, q) => p - q), sum = a * a + b * b, yes = sum === c * c;
      if (yes) found.push(i);
      L.beat({ title: T`Check ${tag(i)}`, head: `${tag(i)} (${t.join(", ")})`, m: [`${c}² = ${c * c}`, `${a}² + ${b}² = ${a * a} + ${b * b} = ${sum}`, `${c}² ${yes ? "=" : "≠"} ${a}² + ${b}²`, yes ? T`∴ (${t.join(", ")}) is a Pythagorean triplet` : T`∴ (${t.join(", ")}) is not a Pythagorean triplet`], w: v.ask === "dates" ? T`Read the date ${written(i)} as the three numbers ${t.join(", ")}.` : T`Square the biggest number and compare it with the sum of the other two squares.`, on: [(yes ? "y" : "n") + i], hot: ["t" + i] });
      L.check("triplet " + i, Math.abs(Math.hypot(a, b) - c) < 1e-9 ? 1 : 0, yes ? 1 : 0);
    });
    if (mcq) {
      if (found.length !== 1) L.cannot(found.length ? T`More than one of the choices is a Pythagorean triplet. Check the numbers.` : T`None of the choices is a Pythagorean triplet. Check the numbers.`);
      L.answers.push(`${tag(found[0])} ${written(found[0])}`);
    } else list.forEach((t, i) => L.answers.push(found.includes(i) ? T`${tag(i)} (${t.join(", ")}): a Pythagorean triplet` : T`${tag(i)} (${t.join(", ")}): not a Pythagorean triplet`));
    answerBeat(L, found.map(i => "t" + i));
  }
});

/* ---------- triplets made from two numbers: (a² + b², 2ab, a² − b²) ---------- */
def({
  id: "triplet-make", chapter, name: T`Make Pythagorean triplets from two numbers`,
  fields: [
    S("mode", T`Make`, "five", [["five", T`five triplets`], ["one", T`one triplet from my values`]]),
    F("a", T`Value of a (the bigger one)`, 2, { type: "whole", max: 50, show: v => v.mode === "one" }),
    F("b", T`Value of b`, 1, { type: "whole", max: 50, show: v => v.mode === "one" })
  ],
  build(L, v) {
    const pairs = v.mode === "one" ? [[v.a, v.b]] : [[2, 1], [3, 1], [3, 2], [4, 1], [4, 3]];
    if (v.mode === "one" && !(v.a > v.b)) L.wrong(T`a must be bigger than b.`);
    L.question = [v.mode === "one" ? T`Take a = ${v.a} and b = ${v.b}. Find the Pythagorean triplet (a² + b², 2ab, a² − b²).` : T`Give different values to a and b and obtain five Pythagorean triplets.`];
    L.chips = [T`Pythagorean triplet`];
    L.txt("rule", [0, 1.2], "(a² + b², 2ab, a² − b²)", { c: "gold" });
    L.seg("frame", [-3.2, 0.6], [3.2, 0.6], { c: "faint" }); L.seg("foot", [-3.2, -(pairs.length - 1) * 1.1 - 0.9], [3.2, -(pairs.length - 1) * 1.1 - 0.9], { c: "faint" });
    const made = pairs.map(([a, b]) => [a * a + b * b, 2 * a * b, a * a - b * b]);
    made.forEach((t, i) => L.txt("t" + i, [0, -i * 1.1], `(${t.join(", ")})`, { c: "blue", hidden: true }));
    L.beat({ kind: "theorem", title: T`The formula`, m: [`(a² + b²)² = (2ab)² + (a² − b²)²`], w: T`For natural numbers a and b with a bigger than b, these three numbers make a Pythagorean triplet.`, hot: ["rule"] });
    pairs.forEach(([a, b], i) => {
      const [h, x, y] = made[i];
      L.beat({ title: T`a = ${a}, b = ${b}`, head: T`a = ${a}, b = ${b}`, m: [`a² + b² = ${a * a} + ${b * b} = ${h}`, `2ab = 2 × ${a} × ${b} = ${x}`, `a² − b² = ${a * a} − ${b * b} = ${y}`, `${h}² = ${h * h} = ${x}² + ${y}²`], w: T`So (${made[i].join(", ")}) is a Pythagorean triplet.`, on: ["t" + i], hot: ["t" + i] });
      L.answers.push(`(${made[i].join(", ")})`);
      L.check("triplet " + i, h * h, x * x + y * y);
    });
    answerBeat(L, made.map((_, i) => "t" + i));
  }
});

/* ---------- the hypotenuse from the sum of the squares of the other two sides ---------- */
def({
  id: "hyp-sum", chapter, name: T`Hypotenuse from the sum of the squares of the sides`,
  fields: [F("s", T`Sum of the squares of the two sides`, 169), Nm("abc", T`Letters (right angle in the middle)`, "ABC")],
  build(L, v) {
    const [A, B, C] = v.abc, AB = A + B, BC = B + C, AC = A + C, tri = A + B + C, r = root(v.s), hyp = Math.sqrt(v.s);
    const pa = [0, 3.6], pb = [0, 0], pc = [4.8, 0];
    L.notToScale = true;
    L.poly("tri", [pa, pb, pc], { c: "blue" });
    L.seg("AB", pa, pb); L.seg("BC", pb, pc); L.seg("AC", pa, pc, { c: "mint" });
    L.right("rB", pb, pa, pc);
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc);
    const found = r.s.exact ? num(r.value) : r.s.text.length < 9 ? r.s.text : num(r.value);
    L.len("lx", pc, pa, "?", { c: "mint", away: pb }); L.len("found", pc, pa, cm(found), { c: "mint", away: pb, hidden: true });
    L.question = [T`In a right angled triangle, the sum of the squares of the sides making the right angle is ${val(v, "s")}.`, T`Find the length of the hypotenuse.`];
    L.chips = [T`Pythagoras theorem`];
    L.beat({ kind: "given", title: T`Read the question`, m: [`${AB}² + ${BC}² = ${val(v, "s")}`, `∠${tri} = 90°`], w: T`Call the triangle ${tri}, with the right angle at ${B}.`, hot: ["rB"] });
    L.beat({ kind: "theorem", title: T`Use Pythagoras theorem in Δ${tri}`, m: [`${AC}² = ${AB}² + ${BC}²`, `${AC}² = ${val(v, "s")}`], r: T`Pythagoras theorem`, w: T`The square of the hypotenuse is exactly that sum.`, hot: ["AC"] });
    L.beat({ title: T`Take the square root`, key: true, m: r.lines.map((l, i) => i ? l : `${AC} = ${l}`), w: T`A length is positive, so we take the positive square root.`, on: ["found"], off: ["lx"], hot: ["found"] });
    L.answers.push(`${AC} = ${r.short}`);
    answerBeat(L, ["found"]);
    L.check("hypotenuse", (r.s.exact ? r.value : hyp) ** 2, v.s, 1e-4);
  }
});

/* ---------- an angle of a triangle from its three sides ---------- */
def({
  id: "angle-sides", chapter, name: T`Find an angle of a triangle from its three sides`,
  fields: [
    F("x", T`First side {abc}`, 10.3923), F("y", T`Second side`, 6), F("z", T`Third side`, 12),
    S("at", T`Find the angle at`, "0", [["0", T`The first corner`], ["1", T`The second corner`], ["2", T`The third corner`]]),
    Nm("abc", T`Letters of the triangle`, "ABC")
  ],
  build(L, v) {
    const [A, B, C] = v.abc, at = +v.at, X = v.abc[at];
    const sq = k => { const [c, r] = surdOf(v, k); return c * c * r; };
    /* x = AB faces C, y = BC faces A, z = CA faces B */
    const sides = [{ n: A + B, k: "x", opp: 2 }, { n: B + C, k: "y", opp: 0 }, { n: C + A, k: "z", opp: 1 }];
    const [s1, s2, big] = [...sides].sort((p, q) => v[p.k] - v[q.k]);
    if (!(v[s1.k] + v[s2.k] > v[big.k] * (1 + 1e-12))) L.cannot(T`These lengths cannot form a triangle, because the two shorter ones together are not longer than the third.`);
    const top = sq(big.k), sum = sq(s1.k) + sq(s2.k), isRight = Math.abs(sum - top) <= 1e-4 * top;
    const facing = sides.find(s => s.opp === at), close_ = (p, q) => Math.abs(p - q) <= 1e-4 * Math.max(p, q);
    const equal = close_(sq("x"), sq("y")) && close_(sq("y"), sq("z"));
    let answer = null, why = null;
    if (equal) { answer = 60; why = "equal"; }
    else if (isRight && big.opp === at) { answer = 90; why = "right"; }
    else if (isRight && close_(4 * sq(facing.k), top)) { answer = 30; why = "half"; }
    else if (isRight && close_(4 * sq(facing.k), 3 * top)) { answer = 60; why = "root3"; }
    else if (isRight && close_(2 * sq(facing.k), top)) { answer = 45; why = "root2"; }
    if (answer === null) L.cannot(T`This angle is not one of the standard angles, so it needs trigonometry, which I cannot do here yet.`);

    const k = 6 / v[big.k], t = triangle(v.y * k, v.z * k, v.x * k), pts = [t.A, t.B, t.C];
    L.poly("tri", pts, { c: "blue" });
    for (const s of sides) {
      const p = pts[v.abc.indexOf(s.n[0])], q = pts[v.abc.indexOf(s.n[1])];
      L.seg(s.n, p, q);
      L.len("l" + s.n, p, q, cm(val(v, s.k)), { c: "gold", away: pts[s.opp] });
    }
    const others = [0, 1, 2].filter(i => i !== at);
    if (isRight) { const o = [0, 1, 2].filter(i => i !== big.opp); L.right("rt", pts[big.opp], pts[o[0]], pts[o[1]], { hidden: true }); }
    if (answer !== 90) L.ang("asked", pts[at], pts[others[0]], pts[others[1]], "?", { c: "mint" });
    if (answer !== 90) L.ang("found", pts[at], pts[others[0]], pts[others[1]], `${answer}°`, { c: "mint", hidden: true });
    L.pt(A, t.A); L.pt(B, t.B); L.pt(C, t.C);

    L.question = [T`In Δ${v.abc}, ${A + B} = ${val(v, "x")} cm, ${B + C} = ${val(v, "y")} cm and ${C + A} = ${val(v, "z")} cm.`, T`Find the measure of ∠${X}.`];
    L.chips = [T`Converse of Pythagoras theorem`];
    L.beat({ kind: "given", title: T`Read the question`, m: sides.map(s => `${s.n} = ${val(v, s.k)} cm`), w: T`Three sides are known and one angle is asked.`, hot: [big.n] });
    if (equal) {
      L.beat({ kind: "theorem", title: T`All sides are equal`, key: true, m: [`${A + B} = ${B + C} = ${C + A}`, `∴ ∠${X} = 60°`], r: T`Angles of an equilateral triangle`, w: T`Each angle of an equilateral triangle is 60°.`, on: ["found"], off: ["asked"], hot: ["found"] });
    } else {
      L.beat({ title: T`Add the squares of the two shorter sides`, m: [`${s1.n}² + ${s2.n}² = ${sq2(val(v, s1.k))} + ${sq2(val(v, s2.k))} = ${n4(sum)}`, `${big.n}² = ${sq2(val(v, big.k))} = ${n4(top)}`], w: T`Compare them with the square of the longest side.`, hot: [s1.n, s2.n] });
      L.beat({ kind: "theorem", title: T`A right angle`, key: true, m: [`${big.n}² = ${s1.n}² + ${s2.n}²`, `∴ ∠${v.abc[big.opp]} = 90°`], r: T`converse of Pythagoras theorem`, w: T`The angle facing the longest side is a right angle.`, on: ["rt"], hot: ["rt", big.n] });
      if (why === "half") L.beat({ kind: "theorem", title: T`A side is half the hypotenuse`, key: true, m: [`${facing.n} = ${val(v, facing.k)} = ½ × ${val(v, big.k)} = ½ ${big.n}`, `∴ ∠${X} = 30°`], r: T`Converse of 30°-60°-90° theorem`, w: T`The angle facing half of the hypotenuse is 30°.`, on: ["found"], off: ["asked"], hot: ["found", facing.n] });
      if (why === "root3") L.beat({ kind: "theorem", title: T`A side is √3/2 of the hypotenuse`, key: true, m: [`${facing.n} = (√3/2) ${big.n}`, `∴ ∠${X} = 60°`], r: T`30°-60°-90° theorem`, w: T`The angle facing √3/2 of the hypotenuse is 60°.`, on: ["found"], off: ["asked"], hot: ["found", facing.n] });
      if (why === "root2") L.beat({ kind: "theorem", title: T`A side is 1/√2 of the hypotenuse`, key: true, m: [`${facing.n} = (1/√2) ${big.n}`, `∴ ∠${X} = 45°`], r: T`Converse of 45°-45°-90° theorem`, w: T`The angle facing 1/√2 of the hypotenuse is 45°.`, on: ["found"], off: ["asked"], hot: ["found", facing.n] });
    }
    L.answers.push(`∠${X} = ${answer}°`);
    answerBeat(L, answer === 90 ? ["rt"] : ["found"]);
    L.check("angle", angleAt(pts[at], pts[others[0]], pts[others[1]]), answer, 0.01);
  }
});

/* ---------- an equilateral, isosceles right or square side written with a letter ---------- */
def({
  id: "side-letter", chapter, name: T`Sides written with a letter (2a, x)`,
  fields: [
    S("shape", T`Shape`, "equi", [["equi", T`Equilateral triangle: the altitude`], ["isoright", T`Isosceles right angled triangle: the hypotenuse`], ["square", T`Square: the diagonal`]]),
    F("k", T`Number before the letter`, 2, { type: "whole", max: 100 }),
    S("x", T`Letter`, "a", [["a", "a"], ["b", "b"], ["x", "x"], ["y", "y"], ["s", "s"]]),
    Nm("abc", T`Letters of the triangle or square`, "ABC")
  ],
  build(L, v) {
    const [A, B, C] = v.abc, { k, x } = v, term = n => (n === 1 ? "" : n) + x, side = term(k);
    const AB = A + B, BC = B + C, AC = A + C, tri = A + B + C;
    if (v.shape === "equi") {
      const D = [..."DEFGH"].find(c => !v.abc.includes(c));
      const AD = A + D, BD = B + D, pb = [0, 0], pc = [5, 0], pa = [2.5, 2.5 * Math.sqrt(3)], pd = [2.5, 0];
      const high = k % 2 === 0 ? `${k / 2 === 1 ? "" : k / 2}√3 ${x}` : `${k === 1 ? "" : k}√3 ${x}/2`, half = k % 2 === 0 ? term(k / 2) : `${side}/2`;
      L.poly("tri", [pa, pb, pc], { c: "blue" });
      L.seg("AB", pa, pb); L.seg("BC", pb, pc); L.seg("AC", pa, pc); L.seg("AD", pa, pd, { c: "mint" });
      L.right("rD", pd, pa, pc);
      L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(D, pd);
      L.len("l1", pa, pb, side, { c: "gold", away: pc }); L.len("l2", pa, pc, side, { c: "gold", away: pb }); L.len("lh", pa, pd, "?", { c: "mint" }); L.len("found", pa, pd, high, { c: "mint", hidden: true }); L.len("lb", pb, pd, half, { c: "gold", away: pa, hidden: true });
      L.question = [T`Find the height of an equilateral triangle of side ${side}.`];
      L.chips = [T`Pythagoras theorem`];
      L.beat({ kind: "given", title: T`Read the question`, m: [`${AB} = ${BC} = ${AC} = ${side}`, `seg ${AD} ⊥ seg ${BC}`], w: T`${AD} is the height.`, hot: ["AD", "rD"] });
      L.beat({ title: T`The height halves the base`, m: [`${BD} = ½ ${BC} = ${half}`], w: T`The altitude of an equilateral triangle meets the base at its midpoint.`, on: ["lb"], hot: ["lb"] });
      L.beat({ kind: "theorem", title: T`Use Pythagoras theorem in Δ${A + D + B}`, m: [`${AD}² = ${AB}² − ${BD}²`, `= (${side})² − (${half})²`, `= ${k % 2 === 0 ? `${k * k}${x}² − ${k === 2 ? "" : k * k / 4}${x}² = ${3 * k * k / 4}${x}²` : `${3 * k * k}${x}²/4`}`], r: T`Pythagoras theorem`, w: T`Subtract the square of the half base from the square of the side.`, hot: ["AB", "AD"] });
      L.beat({ title: T`Take the square root`, key: true, m: [`${AD} = ${high}`], w: T`A length is positive, so we take the positive square root.`, on: ["found"], off: ["lh"], hot: ["found"] });
      L.answers.push(`${AD} = ${high}`);
      answerBeat(L, ["found"]);
      L.check("height", dist(pa, pd), Math.sqrt(3) / 2 * dist(pa, pb));
      return;
    }
    const square = v.shape === "square", D = [..."DEFGH"].find(c => !v.abc.includes(c)), d = `${k === 1 ? "" : k}√2 ${x}`;
    const pa = [0, 4], pb = [0, 0], pc = [4, 0], pd = [4, 4];
    if (!square) L.poly("tri", [pa, pb, pc], { c: "blue" });
    L.seg("AB", pa, pb); L.seg("BC", pb, pc);
    if (square) { L.seg("CD", pc, pd); L.seg("DA", pd, pa); }
    L.seg("AC", pa, pc, { c: "mint" });
    L.right("rB", pb, pa, pc);
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); if (square) L.pt(D, pd);
    L.len("l1", pa, pb, side, { c: "gold", away: pc }); L.len("l2", pb, pc, side, { c: "gold", away: pa }); L.len("lx", pc, pa, "?", { c: "mint", away: pb }); L.len("found", pc, pa, d, { c: "mint", away: pb, hidden: true });
    L.question = [square ? T`Find the diagonal of a square of side ${side}.` : T`A side of an isosceles right angled triangle is ${side}. Find its hypotenuse.`];
    L.chips = [T`Pythagoras theorem`];
    L.beat({ kind: "given", title: T`Read the question`, m: [`${AB} = ${BC} = ${side}`, `∠${tri} = 90°`], w: square ? T`The diagonal and two sides make a right angled triangle.` : T`The two sides making the right angle are equal.`, hot: ["rB"] });
    L.beat({ kind: "theorem", title: T`Use Pythagoras theorem in Δ${tri}`, m: [`${AC}² = ${AB}² + ${BC}²`, `= (${side})² + (${side})²`, `= ${2 * k * k}${x}²`], r: T`Pythagoras theorem`, w: T`Add the two equal squares.`, hot: ["AB", "BC", "AC"] });
    L.beat({ title: T`Take the square root`, key: true, m: [`${AC} = ${d}`], w: T`A length is positive, so we take the positive square root.`, on: ["found"], off: ["lx"], hot: ["found"] });
    L.answers.push(`${AC} = ${d}`);
    answerBeat(L, ["found"]);
    L.check("diagonal", dist(pa, pc), Math.SQRT2 * dist(pa, pb));
  }
});

/* ---------- area of a trapezium whose diagonals are perpendicular to its legs ---------- */
def({
  id: "trapezium-diag", chapter, name: T`Area of a trapezium with diagonals perpendicular to the legs`,
  fields: [F("base", T`Longer parallel side`, 25), F("leg", T`Each slant side`, 15), Nm("abcd", T`Letters of the four corners`, "ABCD")],
  build(L, v) {
    const [A, B, C, D] = v.abcd, quad = v.abcd, AB = A + B, AD = A + D, BC = B + C, BD = B + D, DC = D + C;
    const [E, F_] = [..."EFGHJK"].filter(c => !quad.includes(c));
    const b = v.base, s = v.leg;
    if (!(2 * s * s < b * b)) L.wrong(T`With these lengths the figure cannot be a trapezium: the slant side must be shorter than ${AB} divided by √2.`);
    const diag = Math.sqrt(b * b - s * s), h = s * diag / b, cut_ = s * s / b, top = b - 2 * cut_, area = (b + top) / 2 * h;
    const nice = x => exact2(x), sign = x => nice(x) ? "=" : "≈";
    const k = 7 / b, pa = [0, 0], pb = [b * k, 0], pd = [cut_ * k, h * k], pc = [(b - cut_) * k, h * k], pe = [cut_ * k, 0], pf = [(b - cut_) * k, 0];
    L.poly("shape", [pa, pb, pc, pd], { c: "blue" }); L.poly("t1", [pa, pd, pb], { c: "mint", hidden: true });
    L.seg("AB", pa, pb); L.seg("BC", pb, pc); L.seg("CD", pc, pd); L.seg("DA", pd, pa);
    L.seg("BD", pb, pd, { c: "mint" }); L.seg("AC", pa, pc, { c: "mint" });
    L.seg("DE", pd, pe, { c: "helper", hidden: true }); L.seg("CF", pc, pf, { c: "helper", hidden: true });
    L.right("rD", pd, pa, pb); L.right("rC", pc, pa, pb);
    L.right("rE", pe, pd, pb, { hidden: true }); L.right("rF", pf, pc, pa, { hidden: true });
    L.pt(A, pa); L.pt(B, pb); L.pt(C, pc); L.pt(D, pd); L.pt(E, pe, { hidden: true }); L.pt(F_, pf, { hidden: true });
    L.len("lab", pa, pb, cm(val(v, "base")), { c: "gold", away: pd });
    L.len("lad", pa, pd, cm(val(v, "leg")), { c: "gold", away: pb }); L.len("lbc", pb, pc, cm(val(v, "leg")), { c: "gold", away: pa });
    L.len("ldc", pd, pc, cm(num(top)), { c: "mint", away: pa, hidden: true }); L.len("lh", pd, pe, cm(num(h)), { c: "mint", away: pa, hidden: true });
    L.question = [T`In trapezium ${quad}, seg ${AB} ∥ seg ${DC}, seg ${BD} ⊥ seg ${AD} and seg ${A + C} ⊥ seg ${BC}.`, T`If ${AD} = ${val(v, "leg")}, ${BC} = ${val(v, "leg")} and ${AB} = ${val(v, "base")}, find A(□${quad}).`];
    L.chips = [T`Pythagoras theorem`];
    L.beat({ kind: "given", title: T`Read the question`, m: [`${AB} ∥ ${DC}`, `∠${A + D + B} = ∠${A + C + B} = 90°`, `${AD} = ${BC} = ${val(v, "leg")} cm, ${AB} = ${val(v, "base")} cm`], w: T`The diagonals are perpendicular to the slant sides.`, hot: ["rD", "rC"] });
    L.beat({ kind: "theorem", title: T`Find the diagonal ${BD}`, m: [`${BD}² = ${AB}² − ${AD}²`, `= ${n4(b * b)} − ${n4(s * s)} = ${n4(b * b - s * s)}`, `${BD} ${sign(diag)} ${num(diag)} cm`], r: T`Pythagoras theorem`, w: T`In Δ${A + D + B} the right angle is at ${D}.`, on: ["t1"], hot: ["BD"] });
    L.beat({ head: T`Construction`, kind: "helper", title: T`Draw the heights`, m: [`seg ${D + E} ⊥ seg ${AB}, seg ${C + F_} ⊥ seg ${AB}`], w: T`Drop perpendiculars from ${D} and ${C} to the longer side.`, on: ["DE", "CF", "rE", "rF", "p" + E, "p" + F_], off: ["t1"], hot: ["DE", "CF"] });
    L.beat({ title: T`Height from the area of Δ${A + D + B}`, key: true, m: [`½ × ${AD} × ${BD} = ½ × ${AB} × ${D + E}`, `${val(v, "leg")} × ${num(diag)} = ${val(v, "base")} × ${D + E}`, `${D + E} ${sign(h)} ${num(h)} cm`], w: T`The same triangle's area, found in two ways.`, on: ["t1", "lh"], hot: ["DE"] });
    L.beat({ title: T`Find ${A + E}`, m: [`${A + E}² = ${AD}² − ${D + E}²`, `= ${n4(s * s)} − ${n4(round(h * h, 4))} = ${n4(round(cut_ * cut_, 4))}`, `${A + E} ${sign(cut_)} ${num(cut_)} cm`, `${F_ + B} ${sign(cut_)} ${num(cut_)} cm`], r: T`Pythagoras theorem`, w: T`Δ${B + C + A} is the same size as Δ${A + D + B}, so ${F_ + B} is equal to ${A + E}.`, off: ["t1"], hot: ["DA"] });
    L.beat({ title: T`Find ${DC}`, key: true, m: [`${DC} = ${E + F_}`, `= ${AB} − ${A + E} − ${F_ + B}`, `${sign(top)} ${val(v, "base")} − ${num(cut_)} − ${num(cut_)} ${sign(top)} ${num(top)} cm`], w: T`The top side is equal to the middle part of the base.`, on: ["ldc"], hot: ["CD"] });
    L.beat({ title: T`Area of the trapezium`, key: true, m: [`A(□${quad}) = ½ (${AB} + ${DC}) × ${D + E}`, `= ½ × (${val(v, "base")} + ${num(top)}) × ${num(h)}`, `${sign(area)} ${num(area)} cm²`], w: T`Half the sum of the parallel sides, multiplied by the height.`, hot: ["AB", "CD", "DE"] });
    L.answers.push(`A(□${quad}) ${sign(area)} ${num(area)} cm²`);
    answerBeat(L, ["AB", "CD"]);
    L.check("right angle", angleAt(pd, pa, pb), 90); L.check("other right angle", angleAt(pc, pa, pb), 90);
    L.check("slant", dist(pa, pd), s * k); L.check("other slant", dist(pb, pc), s * k);
    /* the area again, from the corners */
    const corners_ = [pa, pb, pc, pd], shoelace = Math.abs(corners_.reduce((t_, p, i) => { const q = corners_[(i + 1) % 4]; return t_ + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
    L.check("area", shoelace / (k * k), area);
  }
});
})(this);
