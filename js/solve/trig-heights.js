/* Heights and distances. The angles are 30°, 45° or 60°, so every length is exactly a + b√3. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const K = node ? require("./core.js") : g.Solve, T = (node ? require("../i18n.js") : g.I18N).T;
const { def, F, S } = K;
const { num, near, round, gcd } = K.m;
const chapter = "trigonometry";

/* ---------- numbers a + b√3 ---------- */
const R3 = Math.sqrt(3);
const n = (a, b = 0) => ({ a, b });
const value = x => x.a + x.b * R3;
const add = (x, y) => n(x.a + y.a, x.b + y.b), sub = (x, y) => n(x.a - y.a, x.b - y.b);
const mul = (x, y) => n(x.a * y.a + 3 * x.b * y.b, x.a * y.b + x.b * y.a);
const div = (x, y) => { const d = y.a * y.a - 3 * y.b * y.b, p = mul(x, n(y.a, -y.b)); return n(p.a / d, p.b / d); };
/* one coefficient as [top, bottom] */
function parts(v) { for (let q = 1; q <= 600; q++) { const p = v * q; if (Math.abs(p - Math.round(p)) < 1e-9 * Math.max(1, Math.abs(p))) { const d = gcd(Math.round(p), q) || 1; return [Math.round(p) / d, q / d]; } } return null; }
function text(x) {
  const A = parts(x.a), B = parts(x.b);
  if (!A || !B || (A[1] > 6 && A[0]) || B[1] > 6) return num(value(x));
  const root = (p, q) => (Math.abs(p) === 1 ? "" : Math.abs(p)) + "√3" + (q === 1 ? "" : "/" + q);
  const whole = (p, q) => q === 1 ? String(Math.abs(p)) : q === 3 || q === 6 ? `${Math.abs(p)}/${q}` : String(num(Math.abs(p) / q));
  if (!B[0]) return (A[0] < 0 ? "−" : "") + whole(...A);
  if (!A[0]) return (B[0] < 0 ? "−" : "") + root(...B);
  if (A[0] < 0 && B[0] > 0) return `${root(...B)} − ${whole(...A)}`;
  return `${A[0] < 0 ? "−" : ""}${whole(...A)} ${B[0] < 0 ? "−" : "+"} ${root(...B)}`;
}
const exactly = x => Math.abs(x.b) < 1e-9 && Math.abs(x.a - round(x.a)) < 1e-9;
const over = t => t.includes("/") ? `(${t})` : t;
/* "20√3 ≈ 34.6", with the book's √3 = 1.73 */
const approx = x => round(x.a + x.b * 1.73);
const untidy = x => Math.abs(x.b) > 1e-9 && !text(x).includes("√");
const decimal = (x, unit = "m") => `${K.m.ROUNDED}${num(value(x))} ${unit}`;
const shown = (x, unit = "m") => exactly(x) ? `${text(x)} ${unit}` : untidy(x) ? decimal(x, unit) : `${text(x)} ${unit} ≈ ${num(approx(x))} ${unit}`;
/* a typed length: 80, 10√3 */
function given(v, k) { const t = v.text && v.text[k], m = t && /^(\d+(?:\.\d+)?)?√3$/.exec(t); return m ? n(0, m[1] ? +m[1] : 1) : n(v[k]); }
const TAN = { 30: n(0, 1 / 3), 45: n(1), 60: n(0, 1) }, TAN_TEXT = { 30: "1/√3", 45: "1", 60: "√3" };
const SIN = { 30: n(.5), 60: n(0, .5) }, SIN_TEXT = { 30: "1/2", 45: "1/√2", 60: "√3/2" }, COS_TEXT = { 30: "√3/2", 45: "1/√2", 60: "1/2" };
const ANGLES = [["30", "30°"], ["45", "45°"], ["60", "60°"]];
const read = (L, m, w, hot) => L.beat({ kind: "given", title: T`Read the question`, m, w, hot: hot || [] });
const done = (L, hot) => L.beat({ kind: "answer", head: T`Answer`, title: T`Answers`, m: [...L.answers], key: true, w: T`These are the final answers.`, hot: hot || [] });
const picture = (L, title, m, w, on) => L.beat({ head: T`Picture`, kind: "helper", title, m, w, on: on || [], hot: on || [] });
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
/* a small upright thing: the ground line under a figure */
const ground = (L, x0, x1) => L.seg("g", [x0, 0], [x1, 0], { c: "helper" });
/* figures are drawn to fit a box 6 wide and 4 high, keeping the angles true */
const scaleTo = (w, h) => Math.min(6 / w, 4.2 / h);
/* √2 lengths only arise with a 45° slant */
const slant45 = x => ({ text: (text(x) === "1" ? "" : text(x)) + "√2", approx: round(value(x) * 1.41) });

/* ---------- one right angled triangle ---------- */
def({
  id: "ht-one", chapter, name: T`Heights and distances: one angle`,
  fields: [
    S("find", T`Find`, "height", [["height", T`The height`], ["dist", T`The distance along the ground`], ["line", T`The slant length`], ["angle", T`The angle`]]),
    S("known", T`Also known`, "dist", [["dist", T`Distance along the ground`], ["height", T`Height`], ["line", T`Slant length`]]),
    S("angle", T`Angle`, "45", ANGLES, { show: v => v.find !== "angle" }),
    F("x", T`Known length (m)`, 80),
    F("y", T`Second length (m)`, 40, { show: v => v.find === "angle" })
  ],
  build(L, v) {
    const angle = v.find === "angle", look = v.look === "down" ? "down" : "up";
    const x = given(v, "x"), name = { height: "AB", dist: "BC", line: "AC" };
    let deg = +v.angle, len = {};
    if (angle) {
      const k2 = v.known2 || (v.known === "height" ? "line" : "height");
      if (k2 === v.known) L.cannot(T`Two different lengths are needed to find the angle.`);
      len[v.known] = x; len[k2] = given(v, "y");
      const h = len.height && value(len.height), d = len.dist && value(len.dist), l = len.line && value(len.line);
      if (l !== undefined && (h >= l || d >= l)) L.wrong(T`The slant length must be the longest side.`);
      const got = h !== undefined && d !== undefined ? Math.atan(h / d) : h !== undefined ? Math.asin(h / l) : Math.acos(d / l);
      deg = [30, 45, 60].find(a => near(got * 180 / Math.PI, a, 1e-6));
      if (!deg) L.cannot(T`The angle is not 30°, 45° or 60°, so it needs trigonometry tables.`);
    } else len[v.known] = x;
    if (!angle && v.find === v.known) L.cannot(T`Choose a different quantity to find.`);
    const t = TAN[deg], ratioFor = { "height,dist": "tan", "dist,height": "tan", "height,line": "sin", "line,height": "sin", "dist,line": "cos", "line,dist": "cos" };
    /* the three sides */
    let H = len.height, D = len.dist, hyp = len.line;
    let hypText = null;
    if (!H) H = D ? mul(D, t) : deg === 45 ? n(value(hyp) / Math.SQRT2) : mul(hyp, SIN[deg]);
    if (!D) D = len.height ? div(H, t) : deg === 45 ? H : mul(hyp, SIN[90 - deg]);
    if (!hyp) { if (deg === 45) hypText = slant45(H); else hyp = div(H, SIN[deg]); }
    const h = value(H), d = value(D), s = scaleTo(d, h);
    const B = [0, 0], A = [0, h * s], C = [d * s, 0];
    ground(L, -0.4, d * s + 0.6);
    L.seg("AB", B, A, { c: "gold" }); L.seg("BC", B, C, { c: "mint" }); L.seg("AC", A, C, { c: "blue", dash: look === "up" });
    if (look === "down") { L.seg("hz", A, [d * s, h * s], { c: "helper", dash: true, hidden: true }); L.ang("aA", A, [d * s, h * s], C, `${deg}°`, { c: "coral", radius: 0.8, hidden: true }); }
    L.right("rB", B, A, C); L.ang("aC", C, B, A, angle ? "?" : `${deg}°`, { c: "coral", radius: 0.55, hidden: look === "down" });
    if (angle) L.ang("aC2", C, B, A, `${deg}°`, { c: "coral", radius: 0.55, hidden: true });
    L.pt("A", A); L.pt("B", B); L.pt("C", C);
    const label = { height: ["lh", B, A, "gold", -1], dist: ["ld", B, C, "mint", 1], line: ["ll", A, C, "blue", -1] };
    const lengthText = k => k === "line" && hypText ? hypText.text + " m" : text({ height: H, dist: D, line: hyp }[k]) + " m";
    for (const k of Object.keys(label)) { const [id, p, q, c, side] = label[k]; L.len(id, p, q, len[k] ? lengthText(k) : "?", { c, side, hidden: !len[k] }); if (!len[k]) L.len(id + "2", p, q, lengthText(k), { c, side, hidden: true }); }
    const what = { height: T`the height AB`, dist: T`the distance BC`, line: T`the length AC`, angle: T`the angle at C` };
    const facts = Object.keys(len).map(k => `${name[k]} = ${lengthText(k)}`);
    if (!angle) facts.push(look === "down" ? T`angle of depression = ${deg}°` : T`angle of elevation = ${deg}°`);
    L.question = [T`In the right angled triangle ABC, AB is upright and BC is level.`, facts.join(", "), T`Find ${what[v.find]}.`];
    L.chips = [T`Trigonometric ratios`];
    read(L, v.note ? [v.note, ...facts.slice(1)] : v.turn ? [...facts, v.turn] : facts, T`AB is the upright height, BC the level distance and AC the line of sight or the slant.`, ["AB", "BC", "AC"]);
    if (look === "down") picture(L, T`Angle of depression`, T`angle of depression at A = ∠C = ${deg}°`, T`The level line at A is parallel to BC, so the alternate angles are equal.`, ["hz", "aA", "aC"]);
    const known = Object.keys(len), want = v.find;
    if (angle) {
      const r = ratioFor[known.join(",")], sides = { tan: ["height", "dist"], sin: ["height", "line"], cos: ["dist", "line"] }[r];
      L.beat({ title: T`Use ${r} of the angle`, key: true, m: [`${r} C = ${name[sides[0]]}/${name[sides[1]]} = ${text(len[sides[0]])}/${text(len[sides[1]])}`, `${r} C = ${{ tan: TAN_TEXT, sin: SIN_TEXT, cos: COS_TEXT }[r][deg]}`, `∴ ∠C = ${deg}°`], w: T`Compare with the values of the standard angles.`, on: ["aC2"], off: ["aC"], hot: [sides[0] === "height" ? "AB" : "BC", "aC"] });
      L.answers.push(`∠C = ${deg}°`);
    } else {
      const r = ratioFor[`${want},${v.known}`], sides = { tan: ["height", "dist"], sin: ["height", "line"], cos: ["dist", "line"] }[r];
      const val = { tan: TAN_TEXT, sin: SIN_TEXT, cos: COS_TEXT }[r][deg];
      const found = want === "line" ? (hypText ? `${hypText.text} m ≈ ${num(hypText.approx)} m` : shown(hyp)) : shown({ height: H, dist: D }[want]);
      const top = sides[0] === want;
      const solve = top ? `${name[want]} = ${name[sides[1]]} × ${val}` : `${name[want]} = ${name[sides[0]]} ÷ ${over(val)}`;
      L.beat({ title: T`Choose the ratio`, m: [`${r} C = ${name[sides[0]]}/${name[sides[1]]}`, `${r} ${deg}° = ${val}`], w: T`Pick the ratio that joins the known side and the wanted side.`, hot: [sides[0] === "height" ? "AB" : sides[0] === "dist" ? "BC" : "AC", "aC"] });
      const id = label[want][0] + "2";
      L.beat({ title: T`Find ${what[want]}`, key: true, m: [`${val} = ${name[sides[0]]}/${name[sides[1]]}`, solve, `${name[want]} = ${found}`], w: T`Put in the known length and work it out.`, on: [id], off: [label[want][0]], hot: [id] });
      L.answers.push(`${cap(what[want])} = ${found}`);
      const eye = v.eye ? given(v, "eye") : null;
      if (eye && want === "height") { const total = add(H, eye); L.beat({ title: T`Add the height of the eyes`, key: true, m: `${T`total height`} = ${text(H)} + ${text(eye)} = ${shown(total)}`, w: T`The angle is measured from the observer's eye level.`, hot: ["AB"] }); L.answers[L.answers.length - 1] = `${T`total height`} = ${shown(total)}`; }
    }
    done(L, ["AC"]);
    L.check("angle", Math.atan(h / d) * 180 / Math.PI, deg);
  }
});

/* ---------- the top of a second building seen from the top of the first ---------- */
def({
  id: "ht-buildings", chapter, name: T`Two buildings on opposite sides of a road`,
  fields: [F("w", T`Width of the road (m)`, 12), F("h", T`Height of the first building (m)`, 10), S("angle", T`Angle of elevation`, "60", ANGLES)],
  build(L, v) {
    const w = given(v, "w"), h1 = given(v, "h"), deg = +v.angle, rise = mul(w, TAN[deg]), h2 = add(h1, rise);
    const s = scaleTo(value(w), value(h2)), x = value(w) * s, y1 = value(h1) * s, y2 = value(h2) * s;
    ground(L, -0.6, x + 0.6);
    L.seg("AB", [0, 0], [0, y1], { c: "gold" }); L.seg("CD", [x, 0], [x, y2], { c: "blue" }); L.seg("BD", [0, 0], [x, 0], { c: "mint" });
    L.seg("AE", [0, y1], [x, y1], { c: "helper", dash: true, hidden: true }); L.seg("AC", [0, y1], [x, y2], { c: "coral", dash: true });
    L.ang("aA", [0, y1], [x, y1], [x, y2], `${deg}°`, { c: "coral", radius: 0.6 }); L.right("rE", [x, y1], [0, y1], [x, y2], { hidden: true });
    L.pt("A", [0, y1]); L.pt("B", [0, 0]); L.pt("C", [x, y2]); L.pt("D", [x, 0]); L.pt("E", [x, y1], { hidden: true });
    L.len("lw", [0, 0], [x, 0], `${text(w)} m`, { c: "mint", side: 1 }); L.len("lh", [0, 0], [0, y1], `${text(h1)} m`, { c: "gold", side: -1 });
    L.len("lr", [x, y1], [x, y2], `${text(rise)} m`, { c: "blue", side: 1, hidden: true });
    L.question = [T`Two buildings stand on opposite sides of a road ${text(w)} m wide. From the top of the first, ${text(h1)} m high, the angle of elevation of the top of the second is ${deg}°.`, T`Find the height of the second building.`];
    L.chips = [T`Trigonometric ratios`];
    read(L, [`BD = ${text(w)} m, AB = ${text(h1)} m`, T`angle of elevation = ${deg}°`], T`AB is the first building and CD the second.`, ["AB", "CD", "BD"]);
    picture(L, T`Draw a level line`, [`seg AE ⊥ seg CD`, `AE = BD = ${text(w)} m, ED = AB = ${text(h1)} m`], T`ABDE is a rectangle, so its opposite sides are equal.`, ["AE", "rE", "pE"]);
    L.beat({ title: T`In the right angled triangle AEC`, m: [`tan ${deg}° = CE/AE`, `${TAN_TEXT[deg]} = CE/${text(w)}`, `CE = ${shown(rise)}`], w: T`tan is the opposite side over the adjacent side.`, on: ["lr"], hot: ["AC", "lr"] });
    L.beat({ title: T`Add the lower part`, key: true, m: [`CD = CE + ED`, `= ${text(rise)} + ${text(h1)}`, `CD = ${shown(h2)}`], w: T`The second building is the two parts together.`, hot: ["CD"] });
    L.answers.push(T`Height of the second building` + ` = ${shown(h2)}`);
    done(L, ["CD"]);
    L.check("angle", Math.atan((value(h2) - value(h1)) / value(w)) * 180 / Math.PI, deg);
  }
});

/* ---------- a tree broken by the wind ---------- */
def({
  id: "ht-tree", chapter, name: T`A broken tree`,
  fields: [F("d", T`Distance from the foot to the top on the ground (m)`, 20), S("angle", T`Angle with the ground`, "60", ANGLES)],
  build(L, v) {
    const d = given(v, "d"), deg = +v.angle, stand = mul(d, TAN[deg]);
    const fallen = deg === 45 ? null : div(stand, SIN[deg]), sl = deg === 45 ? slant45(d) : null;
    const total = fallen ? add(stand, fallen) : null;
    const h = value(stand), w = value(d), len = fallen ? value(fallen) : w * Math.SQRT2;
    const s = scaleTo(w, h + len * 0.8), B = [0, 0], A = [0, h * s], C = [w * s, 0], top = [0, (h + len) * s];
    ground(L, -0.6, w * s + 0.6);
    L.seg("was", A, top, { c: "helper", dash: true }); L.seg("AB", B, A, { c: "gold" }); L.seg("AC", A, C, { c: "coral" }); L.seg("BC", B, C, { c: "mint" });
    L.right("rB", B, A, C); L.ang("aC", C, B, A, `${deg}°`, { c: "coral", radius: 0.55 });
    L.pt("A", A); L.pt("B", B); L.pt("C", C);
    L.len("ld", B, C, `${text(d)} m`, { c: "mint", side: 1 });
    const acText = fallen ? text(fallen) : sl.text;
    L.len("lh", B, A, `${text(stand)} m`, { c: "gold", side: 1, hidden: true }); L.len("ll", A, C, `${acText} m`, { c: "coral", side: 1, hidden: true });
    L.question = [T`A tree breaks in a storm and its top touches the ground ${text(d)} m from its foot, making an angle of ${deg}° with the ground.`, T`Find the height of the tree.`];
    L.chips = [T`Trigonometric ratios`];
    read(L, [`BC = ${text(d)} m, ∠C = ${deg}°`], T`AB is the part still standing and AC is the broken part, lying from A to the ground.`, ["AB", "AC", "BC"]);
    L.beat({ title: T`The standing part`, m: [`tan ${deg}° = AB/BC`, `${TAN_TEXT[deg]} = AB/${text(d)}`, `AB = ${shown(stand)}`], w: T`tan joins the height and the level distance.`, on: ["lh"], hot: ["AB", "lh"] });
    L.beat({ title: T`The broken part`, m: [`cos ${deg}° = BC/AC`, `${COS_TEXT[deg]} = ${text(d)}/AC`, `AC = ${fallen ? shown(fallen) : `${sl.text} m ≈ ${num(sl.approx)} m`}`], w: T`cos joins the level distance and the slant.`, on: ["ll"], hot: ["AC", "ll"] });
    const sum = total ? shown(total) : `(${text(stand)} + ${sl.text}) m ≈ ${num(round(value(stand) + sl.approx))} m`;
    L.beat({ title: T`Height of the tree`, key: true, m: [`${T`height`} = AB + AC`, `= ${text(stand)} + ${acText}`, `= ${sum}`], w: T`Before it broke, the tree was the two parts in one straight line.`, hot: ["AB", "AC", "was"] });
    L.answers.push(T`Height of the tree` + ` = ${sum}`);
    done(L, ["was"]);
    L.check("angle", Math.atan(h / w) * 180 / Math.PI, deg);
  }
});

/* ---------- two angles to the same top ---------- */
def({
  id: "ht-two", chapter, name: T`Heights and distances: two angles`,
  fields: [
    S("where", T`The two points are`, "same", [["same", T`On the same side`], ["opposite", T`On opposite sides`]]),
    S("a", T`Smaller or first angle`, "30", ANGLES), S("b", T`Larger or second angle`, "60", ANGLES),
    S("known", T`Known`, "between", [["between", T`Distance between the points`], ["height", T`Height`]]),
    F("x", T`Known length (m)`, 40)
  ],
  build(L, v) {
    const same = v.where !== "opposite";
    let a = +v.a, b = +v.b;
    if (same) { if (a === b) L.cannot(T`The two angles must be different.`); if (a > b) [a, b] = [b, a]; }
    const x = given(v, "x"), cotA = div(n(1), TAN[a]), cotB = div(n(1), TAN[b]);
    const factor = same ? sub(cotA, cotB) : add(cotA, cotB);
    const H = v.known === "height" ? x : div(x, factor), between = v.known === "height" ? mul(x, factor) : x;
    const near_ = mul(H, cotB), far = mul(H, cotA);
    const h = value(H), dn = value(near_), df = value(far), width = same ? df : df + dn, s = scaleTo(width, h);
    const B = [0, 0], A = [0, h * s], Cp = same ? [df * s, 0] : [-df * s, 0], Dp = [dn * s, 0];
    ground(L, Math.min(0, Cp[0]) - 0.5, Math.max(Cp[0], Dp[0]) + 0.5);
    L.seg("AB", B, A, { c: "gold" }); L.seg("AC", A, Cp, { c: "blue", dash: true }); L.seg("AD", A, Dp, { c: "coral", dash: true });
    L.right("rB", B, A, Dp); L.ang("aC", Cp, B, A, `${a}°`, { c: "blue", radius: 0.6 }); L.ang("aD", Dp, B, A, `${b}°`, { c: "coral", radius: 0.45 });
    L.pt("A", A); L.pt("B", B); L.pt("C", Cp); L.pt("D", Dp);
    L.len("lh", B, A, v.known === "height" ? `${text(H)} m` : "h", { c: "gold", side: same ? -1 : 1 });
    if (v.known !== "height") L.len("lh2", B, A, `${text(H)} m`, { c: "gold", side: same ? -1 : 1, hidden: true });
    L.len("lx", same ? Dp : Cp, same ? Cp : Dp, v.known === "height" ? "?" : `${text(x)} m`, { c: "mint", side: 1 });
    L.question = [same ? T`From two points C and D on the same side of a tower AB, the angles of elevation of its top are ${a}° and ${b}°.` : T`From two points C and D on opposite sides of a tower AB, the angles of elevation of its top are ${a}° and ${b}°.`,
      v.known === "height" ? T`The tower is ${text(H)} m high. Find CD.` : T`CD = ${text(x)} m. Find the height of the tower.`];
    L.chips = [T`Trigonometric ratios`];
    read(L, [`∠C = ${a}°, ∠D = ${b}°`, v.known === "height" ? `AB = ${text(H)} m` : `CD = ${text(x)} m`], T`Both lines of sight go to the top A.`, ["AC", "AD"]);
    const hh = v.known === "height" ? text(H) : "h", wrap = t => /[+−\/]/.test(t) ? `(${t})` : t;
    L.beat({ title: T`Triangle ABC`, m: [`tan ${a}° = AB/BC`, `BC = ${hh} ÷ ${over(TAN_TEXT[a])}${v.known === "height" ? ` = ${text(far)}` : ` = ${text(mul(n(1), cotA))} h`}`], w: T`Write the level distance with the height.`, hot: ["AB", "AC", "aC"] });
    L.beat({ title: T`Triangle ABD`, m: [`tan ${b}° = AB/BD`, `BD = ${hh} ÷ ${over(TAN_TEXT[b])}${v.known === "height" ? ` = ${text(near_)}` : ` = ${text(cotB)} h`}`], w: T`Do the same from the other point.`, hot: ["AB", "AD", "aD"] });
    const join = same ? "CD = BC − BD" : "CD = BC + BD";
    if (v.known === "height") {
      L.beat({ title: T`Distance between the points`, key: true, m: [join, `= ${wrap(text(far))} ${same ? "−" : "+"} ${wrap(text(near_))}`, `CD = ${shown(between)}`], w: same ? T`The points are on the same side, so subtract.` : T`The points are on opposite sides, so add.`, hot: ["lx"] });
      L.answers.push(`CD = ${shown(between)}`);
    } else {
      L.beat({ title: T`Join the two`, key: true, m: [join, `${text(x)} = ${text(factor)} h`, `h = ${text(x)} ÷ ${wrap(text(factor))}`, `h = ${shown(H)}`], w: same ? T`The points are on the same side, so subtract.` : T`The points are on opposite sides, so add.`, on: ["lh2"], off: ["lh"], hot: ["AB"] });
      L.answers.push(T`Height of the tower` + ` = ${shown(H)}`);
    }
    done(L, ["AB"]);
    L.check("first", Math.atan(h / df) * 180 / Math.PI, a); L.check("second", Math.atan(h / dn) * 180 / Math.PI, b);
    L.check("between", same ? df - dn : df + dn, value(between));
  }
});
/* ---------- a sine that the question gives: a ladder on a van, a plane coming down ---------- */
const sineCheck = (L, deg, sine) => {
  if (!(deg > 0 && deg < 90)) L.cannot(T`The angle must be between 0° and 90°.`);
  /* the given value must be that angle's sine, to the places the question gives */
  if (Math.abs(Math.sin(deg * Math.PI / 180) - sine) > 0.006) L.wrong(T`sin ${deg}° is about ${num(Math.sin(deg * Math.PI / 180))}, not ${num(sine)}. Check the question.`);
};
def({
  id: "ht-ladder", chapter, name: T`A ladder on a platform`,
  fields: [F("l", T`Length of the ladder (m)`, 20), F("p", T`Height of the platform (m)`, 2), F("angle", T`Angle with the horizontal (°)`, 70, { max: 89 }), F("sine", T`Value of the sine of the angle`, 0.94, { max: 1 })],
  build(L, v) {
    const l = v.l, p = v.p, deg = v.angle, sine = v.sine;
    sineCheck(L, deg, sine);
    const rise = round(l * sine), total = round(p + rise), rad = deg * Math.PI / 180;
    const run = l * Math.cos(rad), up = l * Math.sin(rad), s = scaleTo(run, up + p), P = [0, p * s], Q = [run * s, (p + up) * s], R = [run * s, p * s], G = [0, 0];
    ground(L, -0.6, run * s + 0.8);
    L.seg("AG", G, P, { c: "gold" }); L.seg("AC", P, Q, { c: "coral" }); L.seg("AB", P, R, { c: "mint" }); L.seg("BC", R, Q, { c: "blue" });
    L.seg("BD", R, [run * s, 0], { c: "helper", dash: true });
    L.right("rB", R, P, Q); L.ang("aA", P, R, Q, `${num(deg)}°`, { c: "coral", radius: 0.55 });
    L.pt("A", P); L.pt("B", R); L.pt("C", Q); L.pt("D", [run * s, 0]); L.pt("E", G);
    L.len("ll", P, Q, `${num(l)} m`, { c: "coral", side: -1 }); L.len("lp", G, P, `${num(p)} m`, { c: "gold", side: -1 });
    L.len("lr", R, Q, `${num(rise)} m`, { c: "blue", side: 1, hidden: true });
    L.question = [T`A ladder ${num(l)} m long stands on a platform ${num(p)} m above the ground and is raised at ${num(deg)}° to the horizontal.`, T`Find the maximum height from the ground up to which it can reach. (sin ${num(deg)}° = ${num(sine)})`];
    L.chips = [T`Trigonometric ratios`];
    read(L, [`AC = ${num(l)} m, AE = ${num(p)} m`, `∠A = ${num(deg)}°, sin ${num(deg)}° = ${num(sine)}`], T`AC is the ladder, AB is level and AE is the height of the platform.`, ["AC", "AB", "AG"]);
    L.beat({ title: T`In the right angled triangle ABC`, m: [`sin ${num(deg)}° = BC/AC`, `${num(sine)} = BC/${num(l)}`, `BC = ${num(l)} × ${num(sine)} = ${num(rise)} m`], w: T`sin is the opposite side over the hypotenuse.`, on: ["lr"], hot: ["BC", "lr"] });
    L.beat({ title: T`Add the height of the platform`, key: true, m: [`CD = BC + BD`, `= ${num(rise)} + ${num(p)}`, `CD = ${num(total)} m`], w: T`BD is as high as the platform.`, hot: ["BC", "BD"] });
    L.answers.push(T`Maximum height` + ` = ${num(total)} m`);
    done(L, ["BC"]);
    L.check("angle", Math.atan2(up, run) * 180 / Math.PI, deg);
  }
});
def({
  id: "ht-descent", chapter, name: T`A plane coming down to land`,
  fields: [F("speed", T`Average speed (km per hour)`, 200), F("t", T`Time to reach the ground (seconds)`, 54), F("angle", T`Angle of depression (°)`, 20, { max: 89 }), F("sine", T`Value of the sine of the angle`, 0.342, { max: 1 })],
  build(L, v) {
    const speed = v.speed, t = v.t, deg = v.angle, sine = v.sine;
    sineCheck(L, deg, sine);
    const path = round(speed * t / 3.6), h = round(path * sine), rad = deg * Math.PI / 180;
    const run = Math.cos(rad), up = Math.sin(rad), s = scaleTo(run, Math.max(up, run * 0.35)), A = [0, up * s], C = [run * s, 0], B = [0, 0];
    ground(L, -0.6, run * s + 0.6);
    L.seg("AB", B, A, { c: "gold" }); L.seg("BC", B, C, { c: "mint" }); L.seg("AC", A, C, { c: "coral" });
    L.seg("hz", A, [run * s, up * s], { c: "helper", dash: true });
    L.right("rB", B, A, C); L.ang("aA", A, [run * s, up * s], C, `${num(deg)}°`, { c: "coral", radius: 0.8 }); L.ang("aC", C, B, A, `${num(deg)}°`, { c: "coral", radius: 0.8, hidden: true });
    L.pt("A", A); L.pt("B", B); L.pt("C", C);
    L.len("ll", A, C, "?", { c: "coral", side: -1 }); L.len("ll2", A, C, `${num(path)} m`, { c: "coral", side: -1, hidden: true });
    L.len("lh", B, A, "h", { c: "gold", side: -1 }); L.len("lh2", B, A, `${num(h)} m`, { c: "gold", side: -1, hidden: true });
    L.question = [T`While landing, a plane makes an angle of depression of ${num(deg)}°. Its average speed is ${num(speed)} km per hour and it reaches the ground after ${num(t)} seconds.`, T`Find the height at which it was when it started landing. (sin ${num(deg)}° = ${num(sine)})`];
    L.chips = [T`Trigonometric ratios`];
    read(L, [`${num(speed)} km/h, ${num(t)} s`, `sin ${num(deg)}° = ${num(sine)}`], T`The plane starts at A and touches the ground at C.`, ["AC", "AB"]);
    L.beat({ title: T`Distance travelled by the plane`, m: [`AC = ${T`speed × time`}`, `= ${num(speed)} × 1000/3600 × ${num(t)}`, `AC = ${num(path)} m`], w: T`Change kilometres per hour to metres per second first.`, on: ["ll2"], off: ["ll"], hot: ["AC", "ll2"] });
    picture(L, T`Angle of depression`, `∠C = ${num(deg)}°`, T`The level line at A is parallel to BC, so the alternate angles are equal.`, ["hz", "aA", "aC"]);
    L.beat({ title: T`In the right angled triangle ABC`, key: true, m: [`sin ${num(deg)}° = AB/AC`, `${num(sine)} = h/${num(path)}`, `h = ${num(path)} × ${num(sine)} = ${num(h)} m`], w: T`sin is the opposite side over the hypotenuse.`, on: ["lh2"], off: ["lh"], hot: ["AB", "lh2"] });
    L.answers.push(T`Height` + ` = ${num(h)} m`);
    done(L, ["AB"]);
    L.check("angle", Math.atan2(up, run) * 180 / Math.PI, deg);
  }
});

/* ---------- the two names of the angle of sight ---------- */
def({
  id: "sight-angle", chapter, name: T`Angle of elevation or depression`,
  fields: [S("dir", T`We look`, "up", [["up", T`up, at something higher`], ["down", T`down, at something lower`]])],
  build(L, v) {
    const up = v.dir !== "down", E = [0, up ? 0 : 2.6], Q = [4, up ? 2.6 : 0], Hz = [4.6, E[1]];
    L.seg("hz", E, Hz, { c: "helper", dash: true }); L.seg("sight", E, Q, { c: "coral" });
    L.ang("a", E, Hz, Q, "θ", { c: "gold", radius: 0.9 });
    L.pt("O", E); L.pt("P", Q);
    L.question = [up ? T`When we look at a higher point, what is the angle formed with the horizontal line called?` : T`When we look at a lower point, what is the angle formed with the horizontal line called?`];
    L.chips = [T`Heights and distances`];
    read(L, [up ? T`We look up from O at P.` : T`We look down from O at P.`], T`The dashed line is level with the eye and the other line is the line of sight.`, ["hz", "sight"]);
    const term = up ? T`angle of elevation` : T`angle of depression`, english = up ? "angle of elevation" : "angle of depression";
    /* the exam's own English term stays beside a translation, so an option in English is still matched */
    const name = term === english ? term : `${term} (${english})`;
    L.beat({ title: T`Name the angle`, key: true, m: [`θ = ${name}`], w: up ? T`The line of sight is raised above the level line.` : T`The line of sight is lowered below the level line.`, hot: ["a", "sight"] });
    L.answers.push(name);
    done(L, ["a"]);
    L.check("side", Math.sign(Q[1] - E[1]), up ? 1 : -1, 0);
  }
});
const api = { n, value, add, sub, mul, div, text, shown, over, untidy, decimal, approx, given, TAN, TAN_TEXT, SIN, ANGLES, read, done, picture, ground, scaleTo };
if (node) module.exports = api; else g.TrigHeights = api;
})(this);
