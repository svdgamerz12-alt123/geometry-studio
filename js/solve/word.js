/* Word problems that need their own working: lamp posts and walking shadows, broken trees, wires,
   two journeys at right angles, wheels, fields and paths, wells, bricks, coins, tents, water flowing
   through pipes, rivers, cliffs and shadows that grow. Figures are drawn from the numbers. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const K = node ? require("./core.js") : g.Solve, T = (node ? require("../i18n.js") : g.I18N).T;
if (node) require("./mensuration.js");
const { def, F, S, PI } = K;
const { num, sg, near, round, rootOf, exact4, fine, long, ratio } = K.m;
const { add, mul, polar } = K.v;

const eq = x => `${sg(x)} ${num(x)}`;
/* a value the books give to three places, such as 1.125 m or 0.067 cm */
const three = x => { const t = Math.round(x * 1000) / 1000, exact = near(x, t, 1e-9); return { sg: exact ? "=" : "≈", text: String(t) }; };
const eq3 = x => `${three(x).sg} ${three(x).text}`;
/* a radius is half a diameter, so 1.75 gives 0.875: show it in full */
const exact = x => String(Math.round(x * 1e5) / 1e5);
const eq5 = x => `${near(x, Math.round(x * 1e5) / 1e5, 1e-9) ? "=" : "≈"} ${exact(x)}`;
const given = (L, m, w, hot) => L.beat({ kind: "given", title: T`Read the question`, m, w, hot: hot || [] });
const step = (L, title, m, w, hot, key) => L.beat({ title, m, w, hot: hot || [], ...(key ? { key: true } : {}) });
const done = L => L.beat({ kind: "answer", head: T`Answer`, title: T`Answers`, m: [...L.answers], key: true, w: T`These are the final answers.` });
const fit = (size, ...list) => size / Math.max(...list, 1e-9);
const piFor = v => K.m.pi(v.pi === "3.14" ? "3.14" : "22/7");
const ground = (L, x0, x1) => L.seg("g", [x0, 0], [x1, 0], { c: "helper" });
/* seconds as minutes and seconds */
const clock = s => {
  const m = Math.floor(s / 60 + 1e-9), r = round(s - m * 60);
  if (!m) return T`${num(r)} seconds`;
  if (r < 0.005) return m === 1 ? T`1 minute` : T`${num(m)} minutes`;
  return m === 1 ? T`1 minute ${num(r)} seconds` : T`${num(m)} minutes ${num(r)} seconds`;
};
const WAYS = [["east", T`East`], ["west", T`West`], ["north", T`North`], ["south", T`South`]];
const WAY = { east: [1, 0], west: [-1, 0], north: [0, 1], south: [0, -1] };
const wayName = k => ({ east: T`East`, west: T`West`, north: T`North`, south: T`South` })[k];

/* ---------- similar triangles: a lamp post and a person ---------- */
/* A lamp top, B its foot, D head, C the person's feet, E the tip of the shadow */
function lamp(L, H, h, d, s, label) {
  const k = fit(5, d + s, H * 1.2), A = [0, H * k], B = [0, 0], C = [d * k, 0], D = [d * k, h * k], E = [(d + s) * k, 0];
  L.seg("ab", B, A, { c: "blue" }); L.seg("cd", C, D, { c: "mint" }); L.seg("be", B, E); L.seg("ae", A, E, { c: "gold" });
  L.right("rb", B, A, E); L.right("rc", C, D, E);
  for (const [n, p, a] of [["A", A, E], ["B", B, A], ["C", C, D], ["D", D, C], ["E", E, A]]) L.pt(n, p, { away: a });
  L.len("lH", B, A, label.H, { side: 1 }); L.len("lh", C, D, label.h, { side: 1 }); L.len("ld", B, C, label.d, { side: -1 }); L.len("ls", C, E, label.s, { side: -1 });
}
def({
  id: "wp-lamp-far", chapter: "similarity", name: T`Lamp post: how far the person stands`,
  fields: [F("H", T`Height of the lamp (m)`, 6), F("h", T`Height of the person (m)`, 1.5), F("s", T`Length of the shadow (m)`, 3)],
  build(L, v) {
    const H = +v.H, h = +v.h, s = +v.s;
    if (h >= H) L.wrong(T`The lamp must be higher than the person.`);
    const all = H * s / h, d = all - s;
    lamp(L, H, h, d, s, { H: `${num(H)} m`, h: `${num(h)} m`, d: "x", s: `${num(s)} m` });
    L.question = [T`A lamp is ${num(H)} m above the ground.`, T`A person ${num(h)} m tall casts a shadow of ${num(s)} m.`, T`How far is the person from the foot of the lamp post?`];
    L.chips = [T`Similar triangles`];
    given(L, [`AB = ${num(H)} m`, `DC = ${num(h)} m`, `CE = ${num(s)} m`, `BC = x`], T`AB is the lamp post, DC the person and CE the shadow.`, ["ab", "cd"]);
    step(L, T`The two triangles are similar`, [`∠B = ∠C = 90°`, `∠E ≅ ∠E`, `∴ ΔABE ~ ΔDCE`], T`Both are upright on the same ground (AA test).`, ["ae"]);
    step(L, T`Corresponding sides`, [`AB/DC = BE/CE`, `${num(H)}/${num(h)} = (x + ${num(s)})/${num(s)}`, `x + ${num(s)} ${eq(all)}`, `x ${eq(d)} m`], T`Put the lengths in and solve for x.`, ["ld"], true);
    L.answers.push(`${T`Distance from the lamp post`} ${eq(d)} m`);
    L.check("ratio", H / h, (d + s) / s, 1e-9);
    done(L);
  }
});
def({
  id: "wp-lamp-walk", chapter: "similarity", name: T`Walking away from a lamp post: length of the shadow`,
  fields: [F("H", T`Height of the lamp (m)`, 3.6), F("h", T`Height of the person (m)`, 0.9), F("v", T`Walking speed (m per second)`, 1.2), F("t", T`Time (seconds)`, 4)],
  build(L, v) {
    const H = +v.H, h = +v.h, speed = +v.v, t = +v.t;
    if (h >= H) L.wrong(T`The lamp must be higher than the person.`);
    const d = speed * t, s = h * d / (H - h);
    lamp(L, H, h, d, s, { H: `${num(H)} m`, h: `${num(h)} m`, d: `${num(d)} m`, s: "x" });
    L.question = [T`A lamp is ${num(H)} m above the ground.`, T`A person ${num(h)} m tall walks away from it at ${num(speed)} m per second.`, T`Find the length of the shadow after ${num(t)} seconds.`];
    L.chips = [T`Similar triangles`];
    given(L, [`AB = ${num(H)} m`, `DC = ${num(h)} m`, `CE = x`], T`AB is the lamp post, DC the person and CE the shadow.`, ["ab", "cd"]);
    step(L, T`The distance walked`, [`BC = ${num(speed)} × ${num(t)}`, `BC ${eq(d)} m`], T`Distance = speed × time.`, ["ld"]);
    step(L, T`The two triangles are similar`, [`∠B = ∠C = 90°`, `∠E ≅ ∠E`, `∴ ΔABE ~ ΔDCE`], T`Both are upright on the same ground (AA test).`, ["ae"]);
    step(L, T`Corresponding sides`, [`AB/DC = BE/CE`, `${num(H)}/${num(h)} = (${num(d)} + x)/x`, `${num(H / h)}x = ${num(d)} + x`, `x ${eq(s)} m`], T`Put the lengths in and solve for x.`, ["ls"], true);
    L.answers.push(`${T`Length of the shadow`} ${eq(s)} m`);
    L.check("ratio", H / h, (d + s) / s, 1e-9);
    done(L);
  }
});

/* ---------- Pythagoras theorem ---------- */
def({
  id: "wp-broken", chapter: "pythagoras", name: T`A broken tree: its full height`,
  fields: [F("h", T`Height where it broke (m)`, 5), F("d", T`Distance of the top from the foot (m)`, 12)],
  build(L, v) {
    const h = +v.h, d = +v.d, sq = h * h + d * d, c = Math.sqrt(sq), r = rootOf(sq, "m"), total = h + c;
    const k = Math.min(fit(5, d), fit(4.2, h + c)), B = [0, 0], A = [0, h * k], C = [d * k, 0];
    ground(L, -0.5, d * k + 0.6);
    L.seg("was", A, [0, (h + c) * k], { c: "helper", dash: true }); L.seg("ab", B, A, { c: "mint" }); L.seg("ac", A, C, { c: "coral" }); L.seg("bc", B, C); L.right("rb", B, A, C);
    L.pt("A", A, { away: C }); L.pt("B", B, { away: A }); L.pt("C", C, { away: A });
    L.len("lh", B, A, `${num(h)} m`, { side: 1 }); L.len("ld", B, C, `${num(d)} m`, { side: -1 });
    L.question = [T`A tree broke at a height of ${num(h)} m from the ground.`, T`Its top touches the ground ${num(d)} m from the foot of the tree.`, T`Find the original height of the tree.`];
    L.chips = [T`Pythagoras theorem`];
    given(L, [`AB = ${num(h)} m`, `BC = ${num(d)} m`, `∠B = 90°`], T`AB is what still stands and AC is the broken part.`, ["ab", "bc"]);
    step(L, T`Pythagoras theorem`, [`AC² = AB² + BC²`, `AC² = ${num(h * h)} + ${num(d * d)} = ${num(sq)}`, ...r.lines.map((l, i) => i ? l : `AC = ${l}`)], T`In right angled ΔABC.`, ["ac"], true);
    step(L, T`The original height`, [`${T`Height`} = AB + AC`, `${sg(total)} ${num(h)} + ${num(c)}`, `${eq(total)} m`], T`The broken part was standing straight on top before it broke.`, ["was"], true);
    L.answers.push(`${T`Original height of the tree`} ${eq(total)} m`);
    L.check("pythagoras", h * h + d * d, c * c, 1e-9);
    done(L);
  }
});
def({
  id: "wp-upright", chapter: "pythagoras", name: T`A wire from a pole to the ground`,
  fields: [F("a", T`Height of the pole (m)`, 18), F("c", T`Length of the wire (m)`, 24)],
  build(L, v) {
    const a = +v.a, c = +v.c;
    if (c <= a) L.wrong(T`The wire must be longer than the pole is high.`);
    const sq = c * c - a * a, d = Math.sqrt(sq), r = rootOf(sq, "m");
    const k = Math.min(fit(5, d), fit(4, a)), B = [0, 0], A = [0, a * k], C = [d * k, 0];
    ground(L, -0.5, d * k + 0.6);
    L.seg("ab", B, A, { c: "blue" }); L.seg("ac", A, C, { c: "gold" }); L.seg("bc", B, C, { c: "mint" }); L.right("rb", B, A, C);
    L.pt("A", A, { away: C }); L.pt("B", B, { away: A }); L.pt("C", C, { away: A });
    L.len("la", B, A, `${num(a)} m`, { side: 1 }); L.len("lc", A, C, `${num(c)} m`, { side: -1 });
    L.question = [T`A wire ${num(c)} m long is tied to the top of an upright pole ${num(a)} m high.`, T`How far from the foot of the pole is the other end fixed when the wire is tight?`];
    L.chips = [T`Pythagoras theorem`];
    given(L, [`AB = ${num(a)} m`, `AC = ${num(c)} m`, `∠B = 90°`], T`AB is the pole and AC the tight wire.`, ["ab", "ac"]);
    step(L, T`Pythagoras theorem`, [`AC² = AB² + BC²`, `BC² = ${num(c * c)} − ${num(a * a)} = ${num(sq)}`, ...r.lines.map((l, i) => i ? l : `BC = ${l}`)], T`In right angled ΔABC.`, ["bc"], true);
    L.answers.push(`${T`Distance from the foot of the pole`} = ${r.short}`);
    L.check("pythagoras", a * a + d * d, c * c, 1e-9);
    done(L);
  }
});
/* two legs at a right angle, from one point: walked one after the other, or left together */
function journeys(L, a, b, da, db, unit, part) {
  const u = WAY[da], w = WAY[db], k = fit(4.2, a, b);
  const O = [0, 0], X = mul(u, a * k), Y = part ? mul(w, b * k) : add(X, mul(w, b * k));
  const sq = a * a + b * b, d = Math.sqrt(sq), r = rootOf(sq, unit);
  L.seg("a", O, X, { c: "blue" }); L.seg("b", part ? O : X, Y, { c: "mint" }); L.seg("d", part ? X : O, Y, { c: "coral", dash: true });
  if (part) L.right("r", O, X, Y); else L.right("r", X, O, Y);
  const c = mul(add(add(O, X), Y), 1 / 3);
  L.pt("A", O, { away: c }); L.pt("B", X, { away: c }); L.pt("C", Y, { away: c });
  L.len("la", O, X, `${num(a)} ${unit}`, { side: 1 }); L.len("lb", part ? O : X, Y, `${num(b)} ${unit}`, { side: -1 });
  return { sq, d, r, X, Y };
}
function perpendicular(L, da, db) {
  if (WAY[da][0] * WAY[db][0] + WAY[da][1] * WAY[db][1] !== 0) L.cannot(T`The two directions must be at a right angle, such as east and north.`);
}
def({
  id: "wp-legs", chapter: "pythagoras", name: T`Distance after two journeys at right angles`,
  fields: [S("mode", T`The journeys`, "walk", [["walk", T`One after the other`], ["part", T`Two leaving the same place`]]), F("a", T`First distance`, 10), S("da", T`First direction`, "west", WAYS), F("b", T`Second distance`, 24), S("db", T`Second direction`, "north", WAYS), S("unit", T`Unit`, "m", [["m", "m"], ["km", "km"]])],
  build(L, v) {
    const a = +v.a, b = +v.b, part = v.mode === "part", unit = v.unit === "km" ? "km" : "m";
    perpendicular(L, v.da, v.db);
    const j = journeys(L, a, b, v.da, v.db, unit, part);
    L.question = part
      ? [T`Two travellers leave the same place.`, T`One goes ${num(a)} ${unit} ${wayName(v.da)} and the other ${num(b)} ${unit} ${wayName(v.db)}.`, T`How far apart are they?`]
      : [T`A person goes ${num(a)} ${unit} ${wayName(v.da)} and then ${num(b)} ${unit} ${wayName(v.db)}.`, T`Find the distance from the starting point.`];
    L.chips = [T`Pythagoras theorem`];
    given(L, part ? [`AB = ${num(a)} ${unit} (${wayName(v.da)})`, `AC = ${num(b)} ${unit} (${wayName(v.db)})`, `∠A = 90°`] : [`AB = ${num(a)} ${unit} (${wayName(v.da)})`, `BC = ${num(b)} ${unit} (${wayName(v.db)})`, `∠B = 90°`], T`The two directions are at a right angle.`, ["a", "b"]);
    const [s, far] = part ? ["BC", "AB² + AC²"] : ["AC", "AB² + BC²"];
    step(L, T`Pythagoras theorem`, [`${s}² = ${far}`, `${s}² = ${num(a * a)} + ${num(b * b)} = ${num(j.sq)}`, ...j.r.lines.map((l, i) => i ? l : `${s} = ${l}`)], T`The distance asked for is the hypotenuse.`, ["d"], true);
    L.answers.push(`${part ? T`Distance between them` : T`Distance from the start`} = ${j.r.short}`);
    L.check("pythagoras", a * a + b * b, j.d * j.d, 1e-9);
    done(L);
  }
});
def({
  id: "wp-speeds", chapter: "pythagoras", name: T`Two planes or vehicles leaving at right angles`,
  fields: [F("v1", T`First speed (km per hour)`, 1000), S("da", T`First direction`, "north", WAYS), F("v2", T`Second speed (km per hour)`, 1200), S("db", T`Second direction`, "west", WAYS), F("t", T`Time (hours)`, 1.5)],
  build(L, v) {
    const v1 = +v.v1, v2 = +v.v2, t = +v.t, a = v1 * t, b = v2 * t;
    perpendicular(L, v.da, v.db);
    const j = journeys(L, a, b, v.da, v.db, "km", true);
    L.question = [T`Two leave the same place at the same time.`, T`One goes ${wayName(v.da)} at ${num(v1)} km per hour and the other ${wayName(v.db)} at ${num(v2)} km per hour.`, T`How far apart are they after ${num(t)} hours?`];
    L.chips = [T`Pythagoras theorem`];
    given(L, [`v₁ = ${num(v1)} km/h (${wayName(v.da)})`, `v₂ = ${num(v2)} km/h (${wayName(v.db)})`, `t = ${num(t)} h`], T`The two directions are at a right angle.`, []);
    step(L, T`Distances covered`, [`AB = ${num(v1)} × ${num(t)} = ${num(a)} km`, `AC = ${num(v2)} × ${num(t)} = ${num(b)} km`], T`Distance = speed × time.`, ["a", "b"]);
    step(L, T`Pythagoras theorem`, [`BC² = AB² + AC²`, `BC² = ${num(a * a)} + ${num(b * b)} = ${num(j.sq)}`, ...j.r.lines.map((l, i) => i ? l : `BC = ${l}`)], T`In right angled ΔABC, ∠A = 90°.`, ["d"], true);
    L.answers.push(`${T`Distance between them`} = ${j.r.short}`);
    L.check("pythagoras", a * a + b * b, j.d * j.d, 1e-9);
    done(L);
  }
});
def({
  id: "wp-saved", chapter: "pythagoras", name: T`Walking across a rectangle: distance saved`,
  fields: [F("l", T`Length of the field (m)`, 40), F("b", T`Breadth of the field (m)`, 9)],
  build(L, v) {
    const l = +v.l, b = +v.b, sq = l * l + b * b, d = Math.sqrt(sq), r = rootOf(sq, "m"), saved = l + b - d;
    const k = Math.min(fit(5.2, l), fit(3.6, b)), A = [0, 0], B = [l * k, 0], C = [l * k, b * k], D = [0, b * k];
    L.seg("ab", A, B, { c: "blue" }); L.seg("bc", B, C, { c: "blue" }); L.seg("cd", C, D); L.seg("da", D, A); L.seg("ac", A, C, { c: "coral" }); L.right("rb", B, A, C);
    const o = [l * k / 2, b * k / 2];
    for (const [n, p] of [["A", A], ["B", B], ["C", C], ["D", D]]) L.pt(n, p, { away: o });
    L.len("ll", A, B, `${num(l)} m`, { side: -1 }); L.len("lb", B, C, `${num(b)} m`, { side: -1 });
    L.question = [T`A rectangular field is ${num(l)} m long and ${num(b)} m wide.`, T`Someone walks along its diagonal instead of along two sides.`, T`How much distance is saved?`];
    L.chips = [T`Pythagoras theorem`];
    given(L, [`AB = ${num(l)} m`, `BC = ${num(b)} m`, `∠B = 90°`], T`The two sides are the long way and AC is the short way.`, ["ab", "bc"]);
    step(L, T`The diagonal`, [`AC² = AB² + BC²`, `AC² = ${num(l * l)} + ${num(b * b)} = ${num(sq)}`, ...r.lines.map((x, i) => i ? x : `AC = ${x}`)], T`In right angled ΔABC.`, ["ac"], true);
    step(L, T`The distance saved`, [`(AB + BC) − AC`, `${sg(saved)} (${num(l)} + ${num(b)}) − ${num(d)}`, `${eq(saved)} m`], T`Take the short way from the long way.`, ["ab", "bc", "ac"], true);
    L.answers.push(`${T`Distance saved`} ${eq(saved)} m`);
    done(L);
  }
});

/* ---------- circles on the ground ---------- */
const GIVEN = [["r", T`Radius`], ["d", T`Diameter`], ["C", T`Circumference`]];
def({
  id: "wp-field", chapter: "mensuration", name: T`Circular field: cost of fencing or ploughing`,
  fields: [S("what", T`The work`, "fence", [["fence", T`Fencing (around the edge)`], ["plough", T`Ploughing (the whole ground)`]]), S("know", T`Given`, "r", GIVEN), F("x", T`Its length (m)`, 14), F("rate", T`Rate in Rs. (per metre or per sq.m)`, 25), PI()],
  build(L, v) {
    const x = +v.x, rate = +v.rate, know = v.know, fence = v.what !== "plough";
    const pi = v.pi && v.pi !== "auto" ? piFor(v) : piFor({ pi: "auto" }, x, x / 2, x / 44 * 7);
    const r = know === "r" ? x : know === "d" ? x / 2 : x / (2 * pi.v), C = 2 * pi.v * r, A = pi.v * r * r, amount = fence ? C : A, cost = amount * rate;
    L.circle("c", [0, 0], 2.2, { c: "gold" }); L.seg("r", [0, 0], [2.2, 0], { c: "mint" }); L.pt("O", [0, 0]);
    L.len("lr", [0, 0], [2.2, 0], know === "r" ? `${num(x)} m` : "r", { side: 1 });
    L.question = [T`A circular field has ${{ r: T`radius`, d: T`diameter`, C: T`circumference` }[know]} ${num(x)} m.`, fence ? T`Find the cost of fencing it at Rs. ${num(rate)} per metre.` : T`Find the cost of ploughing it at Rs. ${num(rate)} per sq.m.`];
    L.chips = [fence ? T`Circumference` : T`Area of a circle`];
    given(L, [`${know === "r" ? "r" : know === "d" ? "d" : "C"} = ${num(x)} m`, `${T`Rate`} = Rs. ${num(rate)}`, `π = ${pi.text}`], fence ? T`A fence goes round the edge, so the circumference is needed.` : T`Ploughing covers the ground, so the area is needed.`, ["c"]);
    if (know !== "r") step(L, T`The radius`, know === "d" ? [`r = ${num(x)} ÷ 2 ${eq(r)} m`] : [`2πr = ${num(x)}`, `r = ${num(x)} ÷ (2 × ${pi.text})`, `r ${exact4(r) ? "=" : "≈"} ${fine(r)} m`], know === "d" ? T`The radius is half the diameter.` : T`Circumference = 2πr.`, ["r"]);
    if (fence) step(L, T`Length of the fence`, [`2πr = 2 × ${pi.text} × ${fine(r)}`, `${eq(C)} m`], T`The fence is as long as the circumference.`, ["c"], true);
    else step(L, T`Area of the field`, [`πr² = ${pi.text} × ${fine(r)}²`, `${eq(A)} m²`], T`The whole circle is ploughed.`, ["c"], true);
    step(L, T`The cost`, [`${T`Cost`} = ${fine(amount)} × ${num(rate)}`, `${sg(cost)} Rs. ${num(cost)}`], T`Multiply by the rate.`, ["c"], true);
    L.answers.push(`${T`Cost`} ${sg(cost)} Rs. ${num(cost)}`);
    done(L);
  }
});
def({
  id: "wp-wheel", chapter: "mensuration", name: T`Wheel: number of revolutions`,
  fields: [S("know", T`Given`, "d", [["r", T`Radius`], ["d", T`Diameter`]]), F("x", T`Its length (cm)`, 70), F("D", T`Distance to cover (m)`, 2200), PI()],
  build(L, v) {
    const x = +v.x, D = +v.D, know = v.know;
    const pi = piFor(v, x, x / 2), r = know === "r" ? x : x / 2, C = 2 * pi.v * r, n = D * 100 / C;
    L.circle("c", [0, 2], 2, { c: "blue" }); ground(L, -3, 3);
    for (let i = 0; i < 4; i++) L.seg("s" + i, [0, 2], polar([0, 2], 2, 90 * i), { c: i === 0 || (i === 2 && know !== "r") ? "mint" : "helper" });
    L.pt("O", [0, 2]);
    if (know === "r") L.len("lr", [0, 2], polar([0, 2], 2, 0), `${num(x)} cm`, { side: 1 });
    else L.len("lr", polar([0, 2], 2, 180), polar([0, 2], 2, 0), `${num(x)} cm`, { side: 1 });
    L.question = [T`A wheel has ${know === "r" ? T`radius` : T`diameter`} ${num(x)} cm.`, T`How many revolutions does it make to cover ${num(D)} m?`];
    L.chips = [T`Circumference`];
    given(L, [`${know === "r" ? "r" : "d"} = ${num(x)} cm`, `${T`Distance`} = ${num(D)} m = ${num(D * 100)} cm`, `π = ${pi.text}`], T`Both lengths are put in the same unit.`, ["c"]);
    step(L, T`One revolution`, [`${T`Circumference`} = ${know === "r" ? "2πr" : "πd"}`, `= ${know === "r" ? "2 × " + pi.text : pi.text} × ${num(x)}`, `${eq(C)} cm`], T`In one revolution the wheel moves ahead by its circumference.`, ["c"], true);
    step(L, T`Number of revolutions`, [`n = ${T`Distance`} ÷ ${T`Circumference`}`, `n = ${num(D * 100)} ÷ ${num(C)}`, `n ${near(n, Math.round(n), 1e-7) ? "= " + Math.round(n) : eq(n)}`], T`Count how many circumferences make the whole distance.`, ["c"], true);
    L.answers.push(`${T`Number of revolutions`} ${near(n, Math.round(n), 1e-7) ? "= " + Math.round(n) : eq(n)}`);
    done(L);
  }
});
def({
  id: "wp-path", chapter: "mensuration", name: T`Path around a circular pool or garden`,
  fields: [S("know", T`Given`, "d", [["r", T`Radius`], ["d", T`Diameter`]]), F("x", T`Its length (m)`, 14), F("w", T`Width of the path (m)`, 3.5), PI()],
  build(L, v) {
    const x = +v.x, w = +v.w, r = v.know === "r" ? x : x / 2, R = r + w, pi = piFor(v, r, w, R);
    const area = pi.v * (R * R - r * r), k = fit(2.4, R);
    L.circle("in", [0, 0], r * k, { c: "blue" }); L.circle("out", [0, 0], R * k, { c: "gold" });
    L.seg("r", [0, 0], [r * k, 0], { c: "mint" }); L.seg("w", [r * k, 0], [R * k, 0], { c: "coral" }); L.pt("O", [0, 0]);
    L.len("lr", [0, 0], [r * k, 0], `${exact(r)} m`, { side: 1 }); L.len("lw", [r * k, 0], [R * k, 0], `${exact(w)} m`, { side: -1 });
    L.question = [T`A circle of ${v.know === "r" ? T`radius` : T`diameter`} ${num(x)} m has a path ${exact(w)} m wide around it.`, T`Find the area of the path.`];
    L.chips = [T`Area of a circle`];
    given(L, [`r = ${exact(r)} m`, `${T`width`} = ${exact(w)} m`, `π = ${pi.text}`], T`The path is the ring between the two circles.`, ["in", "w"]);
    step(L, T`The outer radius`, [`R = ${exact(r)} + ${exact(w)} = ${exact(R)} m`], T`The path adds its width to the radius.`, ["out"]);
    step(L, T`Area of the path`, [`A = π(R² − r²)`, `= ${pi.text} × (${num(R * R)} − ${num(r * r)})`, `= ${pi.text} × ${num(R * R - r * r)}`, `${eq(area)} m²`], T`Take the inner circle away from the outer one.`, ["out", "in"], true);
    L.answers.push(`${T`Area of the path`} ${eq(area)} m²`);
    done(L);
  }
});
def({
  id: "wp-graze", chapter: "mensuration", name: T`Animal tied at a corner: area it can graze`,
  fields: [F("a", T`Side of the square field (m)`, 15), F("r", T`Length of the rope (m)`, 7), PI()],
  build(L, v) {
    const a = +v.a, r = +v.r;
    if (r > a) L.cannot(T`A rope longer than the side reaches past the next corner, which is not covered here.`);
    const pi = piFor(v, r), area = pi.v * r * r / 4, k = fit(4, a), s = a * k;
    L.sector("g", [0, 0], r * k, 0, 90, { c: "mint" });
    L.seg("ab", [0, 0], [s, 0]); L.seg("bc", [s, 0], [s, s]); L.seg("cd", [s, s], [0, s]); L.seg("da", [0, s], [0, 0]);
    L.pt("P", [0, 0], { away: [s, s] });
    L.len("la", [0, s], [s, s], `${num(a)} m`, { side: 1 }); L.len("lr", [0, 0], [r * k, 0], `${num(r)} m`, { side: -1 });
    L.question = [T`A field is a square of side ${num(a)} m.`, T`An animal is tied at one corner by a rope ${num(r)} m long.`, T`Find the area of the field it can graze.`];
    L.chips = [T`Area of a sector`];
    given(L, [`${T`side`} = ${num(a)} m`, `r = ${num(r)} m`, `π = ${pi.text}`], T`The corner of a square is 90°, so the animal covers a quarter circle.`, ["g"]);
    step(L, T`Area of the quarter circle`, [`A = θ/360 × πr²`, `= 90/360 × ${pi.text} × ${num(r)}²`, `${eq(area)} m²`], T`A sector with angle 90°.`, ["g"], true);
    L.answers.push(`${T`Area it can graze`} ${eq(area)} m²`);
    done(L);
  }
});

/* ---------- solids in daily life ---------- */
def({
  id: "wp-well", chapter: "mensuration", name: T`Well dug and the earth spread around it`,
  fields: [F("d", T`Diameter of the well (m)`, 3), F("h", T`Depth of the well (m)`, 14), F("w", T`Width of the bank (m)`, 4)],
  build(L, v) {
    const d = +v.d, h = +v.h, w = +v.w, r = d / 2, R = r + w, ring = R * R - r * r, H = r * r * h / ring, k = fit(2.4, R);
    L.circle("well", [0, 0], r * k, { c: "blue" }); L.circle("bank", [0, 0], R * k, { c: "gold" });
    L.seg("r", [0, 0], [r * k, 0], { c: "mint" }); L.seg("w", [r * k, 0], [R * k, 0], { c: "coral" }); L.pt("O", [0, 0]);
    L.len("lr", [0, 0], [r * k, 0], `${exact(r)} m`, { side: 1 }); L.len("lw", [r * k, 0], [R * k, 0], `${exact(w)} m`, { side: -1 });
    L.question = [T`A well of diameter ${num(d)} m is dug ${num(h)} m deep.`, T`The earth is spread evenly around it as a circular bank ${exact(w)} m wide.`, T`Find the height of the bank.`];
    L.chips = [T`The volume does not change`];
    given(L, [`r = ${exact(r)} m`, `h = ${num(h)} m`, `R = ${exact(r)} + ${exact(w)} = ${exact(R)} m`], T`The picture is seen from above.`, ["well", "bank"]);
    step(L, T`Earth dug out`, [`V = πr²h`, `= π × ${exact(r)}² × ${num(h)}`, `= ${three(r * r * h).text}π m³`], T`The well is a cylinder.`, ["well"]);
    step(L, T`The same earth in the bank`, [`π(R² − r²)H = ${num(r * r * h)}π`, `(${num(R * R)} − ${num(r * r)})H = ${num(r * r * h)}`, `H = ${num(r * r * h)} ÷ ${num(ring)}`, `H ${eq3(H)} m`], T`The bank is a ring of height H; π cancels.`, ["bank", "w"], true);
    L.answers.push(`${T`Height of the bank`} ${eq3(H)} m`);
    L.check("volume", ring * H, r * r * h, 1e-9);
    done(L);
  }
});
def({
  id: "wp-bricks", chapter: "mensuration", name: T`Bricks needed for a wall`,
  fields: [F("L", T`Length of the wall (cm)`, 800), F("H", T`Height of the wall (cm)`, 600), F("W", T`Thickness of the wall (cm)`, 22.5), F("l", T`Length of a brick (cm)`, 25), F("b", T`Breadth of a brick (cm)`, 12.5), F("h", T`Height of a brick (cm)`, 7.5)],
  build(L, v) {
    const wall = [+v.L, +v.H, +v.W], brick = [+v.l, +v.b, +v.h], V = wall[0] * wall[1] * wall[2], one = brick[0] * brick[1] * brick[2], n = V / one;
    const zw = K.sized(L, "cuboid", { l: wall[0], h: wall[1], b: wall[2] }, [5, 2.6]), zb = K.sized(L, "cuboid", { l: brick[0], h: brick[2], b: brick[1] }, [1.8, 0.9]);
    L.notToScale = true;
    const br = K.solid(L, "b", "cuboid", zb.q, { s: zb.s, label: { l: `${num(brick[0])}`, h: `${num(brick[2])}`, b: `${num(brick[1])}` } });
    const wl = K.solid(L, "w", "cuboid", zw.q, { y: br.top + 1, s: zw.s, label: { l: `${num(wall[0])}`, h: `${num(wall[1])}`, b: `${num(wall[2])}` } });
    L.question = [T`A wall is ${num(wall[0])} cm long, ${num(wall[1])} cm high and ${num(wall[2])} cm thick.`, T`A brick is ${num(brick[0])} cm × ${num(brick[1])} cm × ${num(brick[2])} cm.`, T`How many bricks are needed?`];
    L.chips = [T`Volume of a cuboid`];
    given(L, [`${T`Wall`}: ${wall.map(num).join(" × ")} cm`, `${T`Brick`}: ${brick.map(num).join(" × ")} cm`], T`All lengths are in cm. The lower box is one brick.`, [...wl.ids, ...br.ids]);
    step(L, T`Volume of the wall`, [`= ${wall.map(num).join(" × ")}`, `= ${num(V)} cm³`], T`Length × height × thickness.`, wl.ids);
    step(L, T`Volume of one brick`, [`= ${brick.map(num).join(" × ")}`, `= ${num(one)} cm³`], T`Length × breadth × height.`, br.ids);
    step(L, T`Number of bricks`, [`n = ${num(V)} ÷ ${num(one)}`, `n ${near(n, Math.round(n), 1e-7) ? "= " + Math.round(n) : eq(n)}`], T`How many bricks fill the volume of the wall (mortar is not counted).`, [...wl.ids, ...br.ids], true);
    L.answers.push(`${T`Number of bricks`} ${near(n, Math.round(n), 1e-7) ? "= " + Math.round(n) : eq(n)}`);
    done(L);
  }
});
def({
  id: "wp-coins", chapter: "mensuration", name: T`Coins melted to form a cuboid`,
  fields: [F("d", T`Diameter of a coin (cm)`, 1.75), F("t", T`Thickness of a coin (cm)`, 0.2), F("a", T`Length of the cuboid (cm)`, 5.5), F("b", T`Breadth of the cuboid (cm)`, 10), F("c", T`Height of the cuboid (cm)`, 3.5), PI()],
  build(L, v) {
    const d = +v.d, t = +v.t, box = [+v.a, +v.b, +v.c], pi = piFor(v, d, box[2]), r = d / 2;
    const V = box[0] * box[1] * box[2], one = pi.v * r * r * t, n = V / one;
    if (!near(n, Math.round(n), 2e-3)) L.cannot(T`A whole number of coins does not come out. Check the measurements.`);
    const N = Math.round(n);
    const zb = K.sized(L, "cuboid", { l: box[0], h: box[2], b: box[1] }, [4, 2.2]);
    const coin = K.solid(L, "c", "cylinder", { r: 0.8, h: 0.25 }, { s: 1, label: { r: exact(r), h: `${exact(t)}` } });
    const cu = K.solid(L, "b", "cuboid", zb.q, { y: coin.top + 1.1, s: zb.s, label: { l: `${num(box[0])}`, h: `${num(box[2])}`, b: `${num(box[1])}` } });
    L.notToScale = true;
    L.question = [T`Coins of diameter ${exact(d)} cm and thickness ${exact(t)} cm are melted.`, T`They form a cuboid ${num(box[0])} cm × ${num(box[1])} cm × ${num(box[2])} cm.`, T`How many coins are needed?`];
    L.chips = [T`The volume does not change`];
    given(L, [`${T`Coin`}: r = ${exact(r)} cm, h = ${exact(t)} cm`, `${T`Cuboid`}: ${box.map(num).join(" × ")} cm`, `π = ${pi.text}`], T`A coin is a very short cylinder.`, [...coin.ids, ...cu.ids]);
    step(L, T`Volume of the cuboid`, [`= ${box.map(num).join(" × ")}`, `= ${num(V)} cm³`], T`Length × breadth × height.`, cu.ids);
    step(L, T`Volume of one coin`, [`πr²h = ${pi.text} × ${exact(r)}² × ${exact(t)}`, `${eq5(one)} cm³`], T`Volume of a cylinder.`, coin.ids);
    step(L, T`Number of coins`, [`n = ${num(V)} ÷ ${exact(one)}`, `n = ${N}`], T`Nothing is lost in melting.`, [...coin.ids, ...cu.ids], true);
    L.answers.push(`${T`Number of coins`} = ${N}`);
    done(L);
  }
});
def({
  id: "wp-rod", chapter: "mensuration", name: T`Rod drawn into a wire: thickness of the wire`,
  fields: [F("d", T`Diameter of the rod (cm)`, 1), F("l", T`Length of the rod (cm)`, 8), F("W", T`Length of the wire (m)`, 18)],
  build(L, v) {
    const d = +v.d, l = +v.l, W = +v.W, R = d / 2, long = W * 100, r2 = R * R * l / long, r = Math.sqrt(r2), thick = 2 * r;
    const rod = K.solid(L, "a", "cylinder", { r: 0.5, h: 1.8 }, { s: 1, x: -1.3, label: { r: `${exact(R)}`, h: `${num(l)}` } });
    const wire = K.solid(L, "b", "cylinder", { r: 0.12, h: 4 }, { s: 1, x: 1.3, label: { r: "r", h: `${num(long)}` } });
    L.notToScale = true;
    L.question = [T`A rod of diameter ${num(d)} cm and length ${num(l)} cm is drawn into a wire ${num(W)} m long.`, T`Find the thickness of the wire.`];
    L.chips = [T`The volume does not change`];
    given(L, [`${T`Rod`}: r = ${exact(R)} cm, h = ${num(l)} cm`, `${T`Wire`}: h = ${num(W)} m = ${num(long)} cm`], T`All lengths are in cm.`, [...rod.ids, ...wire.ids]);
    step(L, T`The volume stays the same`, [`πr² × ${num(long)} = π × ${exact(R)}² × ${num(l)}`, `r² = ${num(R * R * l)}/${num(long)}`, `r ${eq3(r)} cm`], T`π is on both sides, so it is cancelled.`, wire.ids, true);
    step(L, T`Thickness of the wire`, [`${T`Thickness`} = 2r`, `${eq3(thick)} cm`, `${sg(thick * 10)} ${num(thick * 10)} mm`], T`The thickness is the diameter of the wire.`, wire.ids, true);
    L.answers.push(`${T`Thickness of the wire`} ${eq3(thick)} cm (${sg(thick * 10)} ${num(thick * 10)} mm)`);
    L.check("volume", r2 * long, R * R * l, 1e-9);
    done(L);
  }
});
def({
  id: "wp-icecream", chapter: "mensuration", name: T`Cylinder of ice cream filled into cones`,
  fields: [F("D", T`Diameter of the container (cm)`, 12), F("H", T`Height of the container (cm)`, 15), F("d", T`Diameter of a cone (cm)`, 6), F("h", T`Height of a cone (cm)`, 12)],
  build(L, v) {
    const D = +v.D, H = +v.H, d = +v.d, h = +v.h, R = D / 2, r = d / 2;
    const big = R * R * H, one = r * r * h / 3 + 2 * r * r * r / 3, n = big / one;
    if (!near(n, Math.round(n), 1e-7)) L.cannot(T`A whole number of cones does not come out. Check the measurements.`);
    const N = Math.round(n), zc = K.sized(L, "cylinder", { r: R, h: H }, [2.4, 3]), zk = K.sized(L, "cone", { r, h }, [1.4, 2.6]);
    const can = K.solid(L, "a", "cylinder", zc.q, { s: zc.s, x: -1.6, label: { r: `${exact(R)}`, h: `${num(H)}` } });
    const k = K.solid(L, "c", "cone", zk.q, { s: zk.s, x: 1.6, down: true, open: true, label: { h: `${num(h)}` } });
    const cap = K.solid(L, "t", "hemisphere", { r: zk.q.r }, { s: zk.s, x: 1.6, y: zk.q.h * zk.s, label: { r: `${exact(r)}` } });
    L.notToScale = true;
    L.question = [T`A cylindrical container of diameter ${num(D)} cm and height ${num(H)} cm is full of ice cream.`, T`It is filled into cones of diameter ${num(d)} cm and height ${num(h)} cm, each with a hemisphere on top.`, T`How many cones can be filled?`];
    L.chips = [T`The volume does not change`];
    given(L, [`R = ${exact(R)} cm, H = ${num(H)} cm`, `r = ${exact(r)} cm, h = ${num(h)} cm`], T`Each filled cone is a cone with a hemisphere on it.`, [...can.ids, ...k.ids, ...cap.ids]);
    step(L, T`Ice cream in the container`, [`πR²H = π × ${exact(R)}² × ${num(H)}`, `= ${num(big)}π cm³`], T`The container is a cylinder.`, can.ids);
    /* the cone holds a third of r²h, the dome two thirds of r³: written as one fraction */
    const [top3, bottom3] = ratio(r * r * (h + 2 * r), 3), whole = exact4(one) ? long(one) : `(${top3}/${bottom3})`;
    step(L, T`Ice cream in one cone`, [`⅓πr²h + ⅔πr³ = ⅓πr²(h + 2r)`, `= ⅓ × π × ${long(r * r)} × ${long(h + 2 * r)}`, `= ${whole}π cm³`], T`Cone plus hemisphere.`, [...k.ids, ...cap.ids]);
    step(L, T`Number of cones`, [`n = ${num(big)}π ÷ ${whole}π`, `n = ${N}`], T`π cancels.`, [...k.ids, ...cap.ids], true);
    L.answers.push(`${T`Number of cones`} = ${N}`);
    done(L);
  }
});
def({
  id: "wp-tent", chapter: "mensuration", name: T`Conical tent: canvas needed or its cost`,
  fields: [F("r", T`Radius of the tent (m)`, 7), F("h", T`Height of the tent (m)`, 24), S("mode", T`Find`, "width", [["width", T`Length of canvas of a given width`], ["cost", T`Cost of the canvas`], ["area", T`Area of the canvas`]]), F("x", T`Width (m) or rate (Rs. per sq.m)`, 2, { show: v => v.mode !== "area" }), PI()],
  build(L, v) {
    const r = +v.r, h = +v.h, x = +v.x, mode = v.mode, sq = r * r + h * h, l = Math.sqrt(sq), root = rootOf(sq, "m");
    const pi = piFor(v, r), area = pi.v * r * l;
    const z = K.sized(L, "cone", { r, h }, [5, 3.6]), c = K.solid(L, "c", "cone", z.q, { s: z.s, label: { r: `${num(r)} m`, h: `${num(h)} m`, s: "l = ?" } });
    L.question = [T`A conical tent has radius ${num(r)} m and height ${num(h)} m.`, mode === "cost" ? T`Find the cost of its canvas at Rs. ${num(x)} per sq.m.` : mode === "width" ? T`Find the length of canvas ${num(x)} m wide needed to make it.` : T`Find the area of canvas needed to make it.`];
    L.chips = [T`Curved surface area of a cone`];
    given(L, [`r = ${num(r)} m`, `h = ${num(h)} m`, `π = ${pi.text}`], T`A tent has no floor of canvas, so only the curved surface is made.`, c.ids);
    step(L, T`Slant height`, [`l² = r² + h²`, `l² = ${num(r * r)} + ${num(h * h)} = ${num(sq)}`, ...root.lines.map((s, i) => i ? s : `l = ${s}`)], T`Pythagoras theorem.`, c.ids);
    step(L, T`Area of the canvas`, [`πrl = ${pi.text} × ${num(r)} × ${fine(l)}`, `${eq(area)} m²`], T`Curved surface area of a cone.`, c.ids, true);
    if (mode === "cost") { const cost = area * x; step(L, T`The cost`, [`${T`Cost`} = ${fine(area)} × ${num(x)}`, `${sg(cost)} Rs. ${num(cost)}`], T`Multiply by the rate.`, c.ids, true); L.answers.push(`${T`Cost`} ${sg(cost)} Rs. ${num(cost)}`); }
    else if (mode === "width") { const len = area / x; step(L, T`Length of the canvas`, [`${T`length`} × ${num(x)} = ${fine(area)}`, `${T`length`} ${eq(len)} m`], T`The canvas is a long rectangle with the same area.`, c.ids, true); L.answers.push(`${T`Length of canvas`} ${eq(len)} m`); }
    else L.answers.push(`${T`Area of the canvas`} ${eq(area)} m²`);
    done(L);
  }
});
def({
  id: "wp-empty", chapter: "mensuration", name: T`Time to empty a hemispherical tank`,
  fields: [F("r", T`Radius of the tank (m)`, 1.75), F("q", T`Water flowing out (litres per second)`, 7), PI()],
  build(L, v) {
    const r = +v.r, q = +v.q, pi = piFor(v, r, 2 * r), V = 2 / 3 * pi.v * r ** 3, litres = V * 1000, t = litres / q;
    const bowl = K.solid(L, "b", "hemisphere", { r: 2 }, { s: 1, bowl: true, label: { r: `${num(r)} m` } });
    L.seg("pipe", [0, 0], [0, -1], { c: "gold" });
    L.question = [T`A hemispherical tank of radius ${num(r)} m is full of water.`, T`A pipe empties it at ${num(q)} litres per second.`, T`How long will it take to empty the tank?`];
    L.chips = [T`Volume of a hemisphere`];
    given(L, [`r = ${num(r)} m`, `${T`rate`} = ${num(q)} L/s`, `π = ${pi.text}`, `1 m³ = 1000 L`], T`Find the water in the tank first.`, bowl.ids);
    step(L, T`Water in the tank`, [`V = ⅔πr³`, `= ⅔ × ${pi.text} × ${num(r)}³`, `${eq(V)} m³`, `${sg(litres)} ${num(litres)} L`], T`Volume of a hemisphere.`, bowl.ids, true);
    step(L, T`The time`, [`t = ${num(litres)} ÷ ${num(q)}`, `t ${eq(t)} s`, `≈ ${clock(t)}`], T`Divide the water by the water leaving each second.`, ["pipe"], true);
    L.answers.push(`${T`Time taken`} ${eq(t)} s (${clock(t)})`);
    done(L);
  }
});
def({
  id: "wp-flow", chapter: "mensuration", name: T`Time to fill a vessel from a pipe`,
  fields: [F("pd", T`Diameter of the pipe (cm)`, 4), F("v", T`Speed of the water (m)`, 20), S("per", T`Speed is per`, "min", [["min", T`minute`], ["sec", T`second`]]),
    S("shape", T`Vessel`, "cone", [["cone", T`Cone`], ["cyl", T`Cylinder`]]), F("vd", T`Diameter of the vessel (cm)`, 40), F("vh", T`Depth of the vessel (cm)`, 72)],
  build(L, v) {
    const pd = +v.pd, speed = +v.v, sec = v.per === "sec", cone = v.shape === "cone", vd = +v.vd, vh = +v.vh;
    const R = vd / 2, r = pd / 2, vol = R * R * vh / (cone ? 3 : 1), flow = r * r * speed * 100, t = vol / flow, seconds = sec ? t : t * 60;
    const z = K.sized(L, cone ? "cone" : "cylinder", { r: R, h: vh }, [3.6, 3]);
    const vessel = K.solid(L, "v", cone ? "cone" : "cylinder", z.q, { s: z.s, down: cone, open: cone, rim: cone, label: { r: `${exact(R)}`, h: `${num(vh)}` } });
    L.seg("p1", [-3, vessel.top + 0.9], [-0.3, vessel.top + 0.9], { c: "gold" }); L.seg("p2", [-0.3, vessel.top + 0.9], [-0.3, vessel.top + 0.2], { c: "gold" });
    L.notToScale = true;
    L.question = [T`Water flows through a pipe of diameter ${num(pd)} cm at ${num(speed)} m per ${sec ? T`second` : T`minute`}.`, cone ? T`How long will it take to fill a conical vessel of diameter ${num(vd)} cm and depth ${num(vh)} cm?` : T`How long will it take to fill a cylindrical tank of diameter ${num(vd)} cm and height ${num(vh)} cm?`];
    L.chips = [T`Volume of a cylinder`];
    given(L, [`${T`Pipe`}: r = ${exact(r)} cm`, `${T`speed`} = ${num(speed)} m/${sec ? "s" : "min"} = ${num(speed * 100)} cm/${sec ? "s" : "min"}`, `${T`Vessel`}: R = ${exact(R)} cm, h = ${num(vh)} cm`], T`All lengths are in cm.`, [...vessel.ids, "p1", "p2"]);
    step(L, T`Water needed`, cone ? [`⅓πR²h = ⅓ × π × ${exact(R)}² × ${num(vh)}`, `${exact4(vol) ? "=" : "≈"} ${fine(vol)}π cm³`] : [`πR²h = π × ${exact(R)}² × ${num(vh)}`, `${exact4(vol) ? "=" : "≈"} ${fine(vol)}π cm³`], cone ? T`Volume of a cone.` : T`Volume of a cylinder.`, vessel.ids);
    step(L, sec ? T`Water from the pipe in one second` : T`Water from the pipe in one minute`, [`πr² × ${num(speed * 100)}`, `= π × ${exact(r)}² × ${num(speed * 100)}`, `${exact4(flow) ? "=" : "≈"} ${fine(flow)}π cm³`], T`The water leaving the pipe forms a long cylinder.`, ["p1", "p2"]);
    step(L, T`The time`, [`t = ${fine(vol)}π ÷ ${fine(flow)}π`, `t ${eq(t)} ${sec ? "s" : "min"}`, ...(sec ? (t >= 60 ? [`= ${clock(seconds)}`] : []) : [`= ${clock(seconds)}`])], T`π cancels.`, vessel.ids, true);
    L.answers.push(`${T`Time taken`} = ${clock(seconds)}`);
    done(L);
  }
});
def({
  id: "wp-roll", chapter: "mensuration", name: T`Area levelled by a road roller`,
  fields: [F("d", T`Diameter of the roller (cm)`, 84), F("len", T`Length of the roller (cm)`, 120), F("n", T`Number of revolutions`, 400, { type: "whole", max: 100000 }), PI()],
  build(L, v) {
    const d = +v.d, len = +v.len, n = +v.n, pi = piFor(v, d, d / 2), one = pi.v * (d / 100) * (len / 100), area = one * n;
    const z = K.sized(L, "cylinder", { r: d / 2, h: len }, [4, 3.2]), c = K.solid(L, "c", "cylinder", z.q, { s: z.s, label: { r: `${num(d / 2)}`, h: `${num(len)}` } });
    L.question = [T`A road roller of diameter ${num(d)} cm and length ${num(len)} cm makes ${num(n)} revolutions to level a ground.`, T`Find the area of the ground.`];
    L.chips = [T`Curved surface area of a cylinder`];
    given(L, [`d = ${num(d)} cm = ${fine(d / 100)} m`, `h = ${num(len)} cm = ${fine(len / 100)} m`, `n = ${num(n)}`, `π = ${pi.text}`], T`In one revolution the roller covers its curved surface.`, c.ids);
    step(L, T`Area in one revolution`, [`πdh = ${pi.text} × ${fine(d / 100)} × ${fine(len / 100)}`, `${exact4(one) ? "=" : "≈"} ${fine(one)} m²`], T`Curved surface area of a cylinder.`, c.ids);
    step(L, T`The whole ground`, [`${fine(one)} × ${num(n)}`, `${eq(area)} m²`], T`Multiply by the number of revolutions.`, c.ids, true);
    L.answers.push(`${T`Area of the ground`} ${eq(area)} m²`);
    done(L);
  }
});
def({
  id: "wp-bucket", chapter: "mensuration", name: T`Height of a bucket from the water it holds`,
  fields: [F("V", T`Water it holds (litres)`, 28.49), F("R", T`Radius of the top (cm)`, 28), F("r", T`Radius of the bottom (cm)`, 21), PI()],
  build(L, v) {
    const V = +v.V, R = +v.R, r = +v.r, pi = piFor(v, R, r), sum = R * R + r * r + R * r, cm3 = V * 1000, h = 3 * cm3 / (pi.v * sum);
    const z = K.sized(L, "frustum", { r: R, r2: r, h }, [4, 3.4]), f = K.solid(L, "f", "frustum", z.q, { s: z.s, label: { r: `${num(R)}`, r2: `${num(r)}`, h: "h" } });
    L.question = [T`A bucket shaped like a frustum holds ${num(V)} litres of water.`, T`The radii of its top and bottom are ${num(R)} cm and ${num(r)} cm.`, T`Find its height.`];
    L.chips = [T`Volume of a frustum`];
    given(L, [`V = ${num(V)} L = ${num(cm3)} cm³`, `r₁ = ${num(R)} cm, r₂ = ${num(r)} cm`, `π = ${pi.text}`], T`1 litre = 1000 cm³.`, f.ids);
    step(L, T`Volume of a frustum`, [`V = ⅓πh(r₁² + r₂² + r₁r₂)`, `${num(cm3)} = ⅓ × ${pi.text} × h × (${num(R * R)} + ${num(r * r)} + ${num(R * r)})`, `${num(cm3)} = ⅓ × ${pi.text} × ${num(sum)} × h`], T`Put the values in the formula.`, f.ids);
    step(L, T`The height`, [`h = (3 × ${num(cm3)}) ÷ (${pi.text} × ${num(sum)})`, `h ${eq(h)} cm`], T`Solve for h.`, f.ids, true);
    L.answers.push(`${T`Height`} ${eq(h)} cm`);
    done(L);
  }
});
def({
  id: "wp-sheet", chapter: "mensuration", name: T`A sheet rolled into a cylinder`,
  fields: [F("a", T`Side that goes around (cm)`, 44), F("b", T`Side that becomes the height (cm)`, 18), PI()],
  build(L, v) {
    const a = +v.a, b = +v.b, pi = piFor(v, a / 44 * 7), r = a / (2 * pi.v), V = pi.v * r * r * b;
    const k = fit(5, a), x = -a * k / 2;
    L.seg("s1", [x, 0], [-x, 0], { c: "mint" }); L.seg("s2", [-x, 0], [-x, b * k], { c: "gold" }); L.seg("s3", [-x, b * k], [x, b * k]); L.seg("s4", [x, b * k], [x, 0]);
    L.len("la", [x, 0], [-x, 0], `${num(a)} cm`, { side: -1 }); L.len("lb", [-x, 0], [-x, b * k], `${num(b)} cm`, { side: -1 });
    const z = K.sized(L, "cylinder", { r, h: b }, [2.6, 2.2]), c = K.solid(L, "c", "cylinder", z.q, { y: b * k + 1, s: z.s, label: { r: "r", h: `${num(b)}` } });
    L.notToScale = true;
    L.question = [T`A rectangular sheet ${num(a)} cm × ${num(b)} cm is rolled along its ${num(a)} cm side into a cylinder.`, T`Find the volume of the cylinder.`];
    L.chips = [T`Volume of a cylinder`];
    given(L, [`2πr = ${num(a)} cm`, `h = ${num(b)} cm`, `π = ${pi.text}`], T`The side that goes around becomes the circumference.`, ["s1", "s2"]);
    step(L, T`The radius`, [`2 × ${pi.text} × r = ${num(a)}`, `r ${exact4(r) ? "=" : "≈"} ${fine(r)} cm`], T`Circumference = 2πr.`, c.ids);
    step(L, T`Volume of the cylinder`, [`πr²h = ${pi.text} × ${fine(r)}² × ${num(b)}`, `${eq(V)} cm³`], T`Put the radius and the height in.`, c.ids, true);
    L.answers.push(`${T`Volume`} ${eq(V)} cm³`);
    done(L);
  }
});

/* ---------- heights and distances ---------- */
const R3 = Math.sqrt(3), ANGLES = [["30", "30°"], ["45", "45°"], ["60", "60°"]];
const SIN_TEXT = { 30: "1/2", 45: "1/√2", 60: "√3/2" }, TAN_TEXT = { 30: "1/√3", 45: "1", 60: "√3" };
const rad = a => a * Math.PI / 180;
/* a number with a part in √3: a + b√3 */
const n3 = (a, b = 0) => ({ a, b });
const val = x => x.a + x.b * R3;
function frac(x) {
  for (let den = 1; den <= 6; den++) if (near(x * den, Math.round(x * den), 1e-9)) return den === 1 ? num(x) : `${num(Math.round(x * den))}/${den}`;
  return num(x);
}
function root3(b) {
  for (let den = 1; den <= 6; den++) if (near(b * den, Math.round(b * den), 1e-9)) { const n = Math.round(b * den); return `${n === 1 ? "" : n === -1 ? "−" : num(n)}√3${den === 1 ? "" : "/" + den}`; }
  return `${num(b)}√3`;
}
const text3 = x => near(x.b, 0, 1e-12) ? frac(x.a) : near(x.a, 0, 1e-12) ? root3(x.b)
  : x.a < 0 && x.b > 0 ? `${root3(x.b)} − ${frac(-x.a)}` : `${frac(x.a)} ${x.b < 0 ? "−" : "+"} ${root3(Math.abs(x.b))}`;
/* with the book's √3 = 1.73 */
const book3 = x => round(x.a + x.b * 1.73);
const shown3 = (x, unit = "m") => near(x.b, 0, 1e-12) ? `${text3(x)} ${unit}` : `${text3(x)} ${unit} ≈ ${num(book3(x))} ${unit}`;
/* a typed length: 80, 10√3 */
function typed(v, k) { const t = v.text && v.text[k], m = t && /^(\d+(?:\.\d+)?)?√3$/.exec(t); return m ? n3(0, m[1] ? +m[1] : 1) : n3(+v[k]); }
def({
  id: "wp-river", chapter: "trigonometry", name: T`Width of a river from a slanting bridge`,
  fields: [F("len", T`Length of the bridge (m)`, 150), S("a", T`Angle with the bank`, "45", ANGLES)],
  build(L, v) {
    const len = +v.len, a = +v.a, w = len * Math.sin(rad(a));
    const short = a === 30 ? `${num(len / 2)} m` : a === 45 ? `${frac(len / 2)}√2 m ≈ ${num(round(len / 2 * 1.41))} m` : `${root3(len / 2)} m ≈ ${num(round(len / 2 * 1.73))} m`;
    const k = Math.min(fit(5.5, len * Math.cos(rad(a))), fit(3.6, w)), A = [0, 0], B = [len * Math.cos(rad(a)) * k, w * k], C = [B[0], 0];
    L.seg("bank1", [-0.8, 0], [B[0] + 0.8, 0], { c: "mint" }); L.seg("bank2", [-0.8, B[1]], [B[0] + 0.8, B[1]], { c: "mint" });
    L.seg("br", A, B, { c: "gold" }); L.seg("w", C, B, { c: "coral" }); L.right("rc", C, A, B); L.ang("aa", A, C, B, `${a}°`, { c: "coral" });
    L.pt("A", A, { away: B }); L.pt("B", B, { away: A }); L.pt("C", C, { away: B });
    L.len("ll", A, B, `${num(len)} m`, { side: 1 });
    L.question = [T`A bridge across a river makes an angle of ${a}° with the river bank.`, T`The length of the bridge is ${num(len)} m.`, T`Find the width of the river.`];
    L.chips = [T`Trigonometric ratios`];
    given(L, [`AB = ${num(len)} m`, `∠A = ${a}°`, `∠C = 90°`], T`AB is the bridge and BC the width of the river.`, ["br", "bank1", "bank2"]);
    step(L, T`Use sin of the angle`, [`sin ${a}° = BC/AB`, `${SIN_TEXT[a]} = BC/${num(len)}`, `BC = ${num(len)} × ${SIN_TEXT[a]}`, `BC = ${short}`], T`The width is the side opposite to the angle.`, ["w"], true);
    L.answers.push(`${T`Width of the river`} = ${short}`);
    L.check("sin", w / len, Math.sin(rad(a)), 1e-9);
    done(L);
  }
});
def({
  id: "wp-cliff", chapter: "trigonometry", name: T`Height of a tower seen from the top of a cliff`,
  fields: [F("H", T`Height of the cliff (m)`, 100), S("a", T`Angle of depression of the top of the tower`, "45", ANGLES), S("b", T`Angle of depression of the foot of the tower`, "60", ANGLES)],
  build(L, v) {
    const a = +v.a, b = +v.b, H = typed(v, "H");
    if (a >= b) L.wrong(T`The foot of the tower is seen at a bigger angle of depression than its top.`);
    /* the height between the two lines of sight: H × tan a ÷ tan b */
    const by3 = a === 30 && b === 60;
    const drop = by3 ? n3(H.a / 3, H.b / 3) : n3(H.b, H.a / 3);
    const tower = n3(H.a - drop.a, H.b - drop.b);
    const tan = x => Math.tan(rad(x)), d = val(H) / tan(b), t = val(tower), h = val(H);
    const k = Math.min(fit(5, d), fit(4, h)), A = [0, h * k], B = [0, 0], C = [d * k, 0], D = [d * k, t * k], E = [0, t * k];
    ground(L, -0.5, d * k + 0.6);
    L.seg("ab", B, A, { c: "gold" }); L.seg("cd", C, D, { c: "mint" }); L.seg("ad", A, D, { c: "blue", dash: true }); L.seg("ac", A, C, { c: "coral", dash: true });
    L.seg("hz", A, [d * k, h * k], { c: "helper", dash: true }); L.seg("ed", E, D, { c: "helper", dash: true });
    L.right("rb", B, A, C); L.right("re", E, A, D);
    for (const [n, p, o] of [["A", A, C], ["B", B, A], ["C", C, A], ["D", D, A], ["E", E, C]]) L.pt(n, p, { away: o });
    L.len("lH", B, A, `${text3(H)} m`, { side: 1 }); L.len("lt", C, D, "h", { side: -1 });
    L.question = [T`From the top of a cliff ${text3(H)} m high, the angles of depression of the top and the foot of a tower are ${a}° and ${b}°.`, T`Find the height of the tower.`];
    L.chips = [T`Angle of depression`];
    given(L, [`AB = ${text3(H)} m`, `∠ADE = ${a}°`, `∠ACB = ${b}°`], T`AB is the cliff and CD the tower. The angles of depression equal the alternate angles at D and C.`, ["ab", "cd"]);
    const dist = b === 45 ? H : b === 30 ? n3(H.b * 3, H.a) : n3(H.b, H.a / 3);
    step(L, T`The distance between them`, [`tan ${b}° = AB/BC`, `${TAN_TEXT[b]} = ${text3(H)}/BC`, `BC = ${shown3(dist)}`], T`In right angled ΔABC.`, ["ac"]);
    step(L, T`The part above the tower`, [`tan ${a}° = AE/ED, ED = BC`, `${TAN_TEXT[a]} = AE/BC`, `AE = ${shown3(drop)}`], T`In right angled ΔAED.`, ["ad"]);
    step(L, T`Height of the tower`, [`h = AB − AE`, `= ${text3(H)} − ${drop.b && drop.a ? "(" + text3(drop) + ")" : text3(drop)}`, `h = ${shown3(tower)}`], T`CD = EB, which is what is left of the cliff.`, ["cd"], true);
    L.answers.push(`${T`Height of the tower`} = ${shown3(tower)}`);
    L.check("depression", (h - t) / d, tan(a), 1e-9);
    done(L);
  }
});
def({
  id: "wp-walkup", chapter: "trigonometry", name: T`Walking towards a building: distance walked`,
  fields: [F("H", T`Height of the building (m)`, 30), F("e", T`Height of the person (m)`, 1.5), S("a", T`First angle of elevation`, "30", ANGLES), S("b", T`Second angle of elevation`, "60", ANGLES)],
  build(L, v) {
    const H = +v.H, e = +v.e, a = +v.a, b = +v.b, u = round(H - e, 6);
    if (e >= H) L.wrong(T`The building must be taller than the person.`);
    if (a >= b) L.wrong(T`The angle grows as the person walks nearer.`);
    const cot = { 30: n3(0, 1), 45: n3(1), 60: n3(0, 1 / 3) };
    const far = n3(u * cot[a].a, u * cot[a].b), near_ = n3(u * cot[b].a, u * cot[b].b), walk = n3(far.a - near_.a, far.b - near_.b);
    const x1 = val(far), x2 = val(near_), k = Math.min(fit(6, x1), fit(3.8, H));
    const A = [0, H * k], B = [0, 0], M = [0, e * k], C = [x1 * k, e * k], D = [x2 * k, e * k];
    ground(L, -0.5, x1 * k + 0.6);
    L.seg("ab", B, A, { c: "gold" }); L.seg("eye", M, C, { c: "helper", dash: true }); L.seg("ac", A, C, { c: "blue" }); L.seg("ad", A, D, { c: "coral" });
    L.seg("p1", [C[0], 0], C, { c: "mint" }); L.seg("p2", [D[0], 0], D, { c: "mint" }); L.seg("walk", D, C, { c: "mint" });
    L.right("rm", M, A, C); L.ang("aa", C, M, A, `${a}°`, { c: "coral" }); L.ang("ab2", D, M, A, `${b}°`, { c: "coral" });
    for (const [n, p, o] of [["A", A, C], ["B", B, A], ["M", M, C], ["C", C, A], ["D", D, A]]) L.pt(n, p, { away: o });
    L.len("lH", B, A, `${num(H)} m`, { side: 1 }); L.len("lx", D, C, "x", { side: -1 });
    L.question = [T`A person ${num(e)} m tall looks at the top of a building ${num(H)} m high.`, T`The angle of elevation changes from ${a}° to ${b}° as the person walks towards it.`, T`Find the distance walked.`];
    L.chips = [T`Angle of elevation`];
    given(L, [`AB = ${num(H)} m`, `MB = ${num(e)} m`, `∠ACM = ${a}°`, `∠ADM = ${b}°`], T`The angles are measured from the level of the eyes, line MC.`, ["ab", "eye"]);
    step(L, T`Height above the eyes`, [`AM = AB − MB`, `= ${num(H)} − ${num(e)} = ${num(u)} m`], T`Only the part above eye level is in the triangles.`, ["ab"]);
    step(L, T`The two distances`, [`tan ${a}° = AM/MC ⇒ MC = ${shown3(far)}`, `tan ${b}° = AM/MD ⇒ MD = ${shown3(near_)}`], T`One right angled triangle for each place.`, ["ac", "ad"]);
    step(L, T`Distance walked`, [`x = MC − MD`, `= ${text3(far)} − ${near_.a && near_.b ? "(" + text3(near_) + ")" : text3(near_)}`, `x = ${shown3(walk)}`], T`The difference of the two distances.`, ["walk"], true);
    L.answers.push(`${T`Distance walked`} = ${shown3(walk)}`);
    L.check("elevation", u / x1, Math.tan(rad(a)), 1e-9);
    done(L);
  }
});
def({
  id: "wp-longer", chapter: "trigonometry", name: T`A shadow that grows as the sun comes down`,
  fields: [F("d", T`How much longer the shadow is (m)`, 40), S("a", T`Lower sun angle`, "30", ANGLES), S("b", T`Higher sun angle`, "60", ANGLES)],
  build(L, v) {
    const a = +v.a, b = +v.b, D = typed(v, "d");
    if (a >= b) L.wrong(T`The shadow is longer when the sun is lower.`);
    /* h = d ÷ (cot a − cot b) */
    const h3 = a === 30 && b === 60 ? n3(3 * D.b / 2, D.a / 2) : a === 30 ? n3((D.a + 3 * D.b) / 2, (D.a + D.b) / 2) : n3((3 * D.a + 3 * D.b) / 2, (D.a + 3 * D.b) / 2);
    const h = val(h3), tan = x => Math.tan(rad(x)), short = h / tan(b), long = h / tan(a);
    const gap = { "30,60": "(√3 − 1/√3)", "30,45": "(√3 − 1)", "45,60": "(1 − 1/√3)" }[`${a},${b}`];
    const k = Math.min(fit(6, long), fit(3.8, h)), A = [0, h * k], B = [0, 0], C = [short * k, 0], E = [long * k, 0];
    L.seg("ab", B, A, { c: "gold" }); L.seg("bc", B, C); L.seg("ce", C, E, { c: "mint" }); L.seg("ac", A, C, { c: "coral" }); L.seg("ae", A, E, { c: "blue" });
    L.right("rb", B, A, C); L.ang("cb", C, B, A, `${b}°`, { c: "coral" }); L.ang("ea", E, B, A, `${a}°`, { c: "blue" });
    for (const [n, p, o] of [["A", A, E], ["B", B, A], ["C", C, A], ["D", E, A]]) L.pt(n, p, { away: o });
    L.len("ld", C, E, `${text3(D)} m`, { side: -1 }); L.len("lh", B, A, "h", { side: 1 });
    L.question = [T`The shadow of a tower is ${text3(D)} m longer when the sun's altitude is ${a}° than when it is ${b}°.`, T`Find the height of the tower.`];
    L.chips = [T`Angle of elevation`];
    given(L, [`CD = ${text3(D)} m`, `∠ACB = ${b}°`, `∠ADB = ${a}°`, `AB = h`], T`AB is the tower; BC is the shorter shadow and BD the longer one.`, ["ab", "ce"]);
    const over = d => TAN_TEXT[d] === "1/√3" ? "√3 h" : TAN_TEXT[d] === "1" ? "h" : `h/${TAN_TEXT[d]}`;
    step(L, T`The two shadows`, [`tan ${b}° = h/BC ⇒ BC = ${over(b)}`, `tan ${a}° = h/BD ⇒ BD = ${over(a)}`], T`One right angled triangle for each sun angle.`, ["ac", "ae"]);
    step(L, T`Their difference`, [`BD − BC = ${text3(D)}`, `h × ${gap} = ${text3(D)}`, `h = ${shown3(h3)}`], T`Solve for h.`, ["lh", "ab"], true);
    L.answers.push(`${T`Height of the tower`} = ${shown3(h3)}`);
    L.check("shadows", long - short, val(D), 1e-9);
    done(L);
  }
});
def({
  id: "wp-kite", chapter: "trigonometry", name: T`A kite: length of the string`,
  fields: [F("h", T`Height of the kite (m)`, 75), S("a", T`Angle with the ground`, "60", ANGLES)],
  build(L, v) {
    const h = typed(v, "h"), a = +v.a, high = val(h);
    const long = a === 30 ? n3(2 * h.a, 2 * h.b) : a === 60 ? n3(2 * h.b, 2 * h.a / 3) : null;
    const short = long ? shown3(long) : `${near(h.b, 0, 1e-12) ? frac(h.a) + "√2" : text3(h) + " × √2"} m ≈ ${num(round(high * 1.41))} m`;
    const d = high / Math.tan(rad(a)), k = Math.min(fit(5, d), fit(3.8, high)), A = [d * k, high * k], B = [d * k, 0], C = [0, 0];
    ground(L, -0.5, d * k + 0.8);
    L.seg("ab", B, A, { c: "mint", dash: true }); L.seg("ac", C, A, { c: "gold" }); L.seg("bc", C, B);
    L.right("rb", B, A, C); L.ang("ac2", C, B, A, `${a}°`, { c: "coral" });
    L.pt("K", A, { away: C }); L.pt("B", B, { away: A }); L.pt("C", C, { away: A });
    L.poly("kite", [[A[0], A[1] + 0.45], [A[0] + 0.3, A[1]], [A[0], A[1] - 0.3], [A[0] - 0.3, A[1]]], { c: "coral" });
    L.len("lh", B, A, `${text3(h)} m`, { side: -1 }); L.len("ls", C, A, "x", { side: 1 });
    L.question = [T`A kite is flying ${text3(h)} m above the ground.`, T`Its string is tight and makes an angle of ${a}° with the ground.`, T`Find the length of the string.`];
    L.chips = [T`Trigonometric ratios`];
    given(L, [`KB = ${text3(h)} m`, `∠C = ${a}°`, `∠B = 90°`, `CK = x`], T`CK is the string and KB the height of the kite.`, ["ac", "ab"]);
    step(L, T`Use sin of the angle`, [`sin ${a}° = KB/CK`, `${SIN_TEXT[a]} = ${text3(h)}/x`, `x = ${short}`], T`The height is the side opposite to the angle.`, ["ac"], true);
    L.answers.push(`${T`Length of the string`} = ${short}`);
    if (long) L.check("sin", high / val(long), Math.sin(rad(a)), 1e-9);
    done(L);
  }
});
})(this);
