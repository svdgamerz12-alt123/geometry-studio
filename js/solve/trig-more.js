/* Trigonometry, the harder kinds: a condition is given about the angle, and the heights problems
   that need two right angled triangles. Lengths stay exactly a + b√3. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const K = node ? require("./core.js") : g.Solve, T = (node ? require("../i18n.js") : g.I18N).T;
const H = node ? require("./trig-heights.js") : g.TrigHeights;
const { def, F, S } = K;
const { num, near, gcd } = K.m;
const { n, value, add, sub, mul, div, text, shown, approx, given, TAN, TAN_TEXT, SIN, ANGLES, read, done, picture, ground, scaleTo, over, untidy, decimal } = H;
const chapter = "trigonometry";

/* ---------- a condition about the angle ---------- */
const PAIRS = { tan: "cot", sin: "cosec", cos: "sec" };
const POW = { 1: "", 2: "²", 3: "³", 4: "⁴" };
/* the triangle with hypotenuse 1, only to show which angle is meant */
function unit(L, th) {
  const a = [0, 0], b = [3.2, 0], c = [3.2, 2.4];
  L.seg("cos", a, b, { c: "mint" }); L.seg("sin", b, c, { c: "gold" }); L.seg("hyp", a, c, { c: "blue" });
  L.right("r", b, a, c); L.ang("th", a, b, c, th, { c: "coral", radius: 0.7 });
  L.len("lc", a, b, `cos ${th}`, { c: "mint", side: 1 }); L.len("ls", b, c, `sin ${th}`, { c: "gold", side: 1 }); L.len("lh", a, c, "1", { c: "blue", side: -1 });
}
const frac = (p, q) => { const k = gcd(p, q) || 1, a = p / k, b = q / k; return b === 1 ? String(a).replace("-", "−") : b === -1 ? String(-a).replace("-", "−") : `${(a < 0) !== (b < 0) ? "−" : ""}${Math.abs(a)}/${Math.abs(b)}`; };
def({
  id: "trig-given", chapter, name: T`A condition about the angle is given`,
  fields: [
    S("kind", T`Given`, "one", [["one", "sin θ + sin²θ = 1"], ["onec", "cos θ + cos²θ = 1"], ["tan", "tan θ + cot θ = k"], ["sin", "sin θ + cosec θ = k"], ["cos", "cos θ + sec θ = k"], ["sum", "sin θ + cos θ = k"], ["diff", "sin θ − cos θ = k"], ["secant", "sec θ + tan θ = p"], ["cosecant", "cosec θ + cot θ = p"]]),
    F("k", T`Value of k or p`, 2, { show: v => !/^one/.test(v.kind) }),
    S("find", T`Find`, "auto", [["auto", T`Choose for me`], ["sq", "A² + B²"], ["cube", "A³ + B³"], ["fourth", "A⁴ + B⁴"], ["tancot", "tan θ + cot θ"], ["sc", "sin θ · cos θ"], ["seccosec", "sec θ + cosec θ"], ["cubes", "sin³θ + cos³θ"], ["sin", "sin θ"], ["cos", "cos θ"], ["tan", "tan θ"]])
  ],
  build(L, v) {
    const th = v.th || "θ", kind = v.kind, proving = !!v.prove;
    const f = (name, p = 1) => `${name}${POW[p]}${p > 1 ? "" : " "}${th}`;
    const finish = (title, result) => {
      if (proving) { L.answerHead = T`Proved`; L.answers.push(result); L.beat({ kind: "answer", tag: T`Proved`, head: T`Hence proved`, title: T`Hence proved`, m: [result], key: true, w: T`Hence the result is proved.`, hot: ["th"] }); }
      else { L.answers.push(result); done(L, ["th"]); }
    };
    const start = (cond, wanted) => {
      unit(L, th);
      L.question = [T`If ${cond}, ${proving ? T`prove that` : T`find`} ${wanted}.`];
      L.chips = [`sin²${th} + cos²${th} = 1`];
      L.beat({ kind: "given", title: T`Read the question`, m: [cond], w: T`This condition is true for the angle of the question.`, hot: ["th"] });
    };
    if (kind === "one" || kind === "onec") {
      const a = kind === "one" ? "sin" : "cos", b = a === "sin" ? "cos" : "sin";
      const cond = `${f(a)} + ${f(a, 2)} = 1`, result = `${f(b, 2)} + ${f(b, 4)} = 1`;
      start(cond, proving ? result : `${f(b, 2)} + ${f(b, 4)}`);
      L.beat({ title: T`Rearrange the condition`, key: true, m: [`${f(a)} = 1 − ${f(a, 2)}`, `${f(a)} = ${f(b, 2)}`], w: T`Because sin²θ + cos²θ = 1.`, hot: ["ls", "lc"] });
      L.beat({ title: T`Put it into the other expression`, key: true, m: [`${f(b, 2)} + ${f(b, 4)} = ${f(b, 2)} + (${f(b, 2)})²`, `= ${f(a)} + ${f(a, 2)}`, `= 1`], w: T`Replace ${f(b, 2)} by ${f(a)}.`, hot: ["hyp"] });
      finish("", result);
      return;
    }
    const k = +v.k;
    if (!Number.isFinite(k)) L.cannot(T`This question cannot be solved with these values.`);
    if (PAIRS[kind]) {
      const a = kind, b = PAIRS[kind], p = { sq: 2, cube: 3, fourth: 4, auto: 2 }[v.find || "auto"];
      if (!p) L.cannot(T`This is not one of the values that follow from the condition.`);
      if (!Number.isInteger(k) || Math.abs(k) > 50) L.cannot(T`Use a whole number for k.`);
      if (k < 2) L.wrong(T`${a} θ + ${b} θ is at least 2 for an acute angle, so this condition is not possible.`);
      const out = p === 2 ? k * k - 2 : p === 3 ? k ** 3 - 3 * k : (k * k - 2) ** 2 - 2;
      const cond = `${f(a)} + ${f(b)} = ${k}`, want = `${f(a, p)} + ${f(b, p)}`;
      start(cond, proving ? `${want} = ${out}` : want);
      L.beat({ title: T`Use that the two are reciprocals`, m: `${f(a)} × ${f(b)} = 1`, w: T`${b} is 1 divided by ${a}.`, hot: ["th"] });
      if (p === 2 || p === 4) L.beat({ title: T`Square both sides`, key: true, m: [`(${f(a)} + ${f(b)})² = ${k}²`, `${f(a, 2)} + ${f(b, 2)} + 2 × 1 = ${k * k}`, `${f(a, 2)} + ${f(b, 2)} = ${k * k - 2}`], w: T`The middle term is twice the product, which is 2.`, hot: ["hyp"] });
      if (p === 4) L.beat({ title: T`Square again`, key: true, m: [`(${f(a, 2)} + ${f(b, 2)})² = ${k * k - 2}²`, `${f(a, 4)} + ${f(b, 4)} + 2 = ${(k * k - 2) ** 2}`, `${f(a, 4)} + ${f(b, 4)} = ${out}`], w: T`The product of the squares is also 1.`, hot: ["hyp"] });
      if (p === 3) L.beat({ title: T`Cube both sides`, key: true, m: [`(${f(a)} + ${f(b)})³ = ${k}³`, `${f(a, 3)} + ${f(b, 3)} + 3 × 1 × ${k} = ${k ** 3}`, `${f(a, 3)} + ${f(b, 3)} = ${out}`], w: T`(x + y)³ = x³ + y³ + 3xy(x + y).`, hot: ["hyp"] });
      finish("", `${want} = ${out}`);
      return;
    }
    if (kind === "sum" || kind === "diff") {
      /* k may be a square root, kept by its square */
      const root = v.text && /^√(\d+)$/.exec(v.text.k || ""), sq = root ? +root[1] : k * k, shownK = root ? `√${sq}` : num(k);
      if (!near(sq * 1000, Math.round(sq * 1000), 1e-9)) L.cannot(T`This question cannot be solved with these values.`);
      const twice = kind === "sum" ? sq - 1 : 1 - sq;
      let top = Math.round(twice * 1000), bottom = 2000;
      const product = frac(top, bottom), want = v.find === "auto" || !v.find ? "tancot" : v.find;
      const sign = kind === "sum" ? "+" : "−";
      const cond = `${f("sin")} ${sign} ${f("cos")} = ${shownK}`;
      const names = { tancot: `${f("tan")} + ${f("cot")}`, sc: `${f("sin")} · ${f("cos")}`, seccosec: `${f("sec")} + ${f("cosec")}`, cubes: `${f("sin", 3)} + ${f("cos", 3)}` };
      if (!names[want] || (kind === "diff" && (want === "seccosec" || want === "cubes")) || (root && (want === "seccosec" || want === "cubes"))) L.cannot(T`This is not one of the values that follow from the condition.`);
      if (!top && want !== "sc") L.cannot(T`This question cannot be solved with these values.`);
      let out;
      if (want === "sc") out = product;
      else if (want === "tancot") out = frac(bottom, top);
      else if (want === "seccosec") out = frac(Math.round(k * 1000) * bottom, top * 1000);
      else out = frac(Math.round(k * 1000) * (bottom - top), 1000 * bottom);
      start(cond, proving ? `${names[want]} = ${out}` : names[want]);
      L.beat({ title: T`Square both sides`, key: true, m: [`(${f("sin")} ${sign} ${f("cos")})² = ${num(sq)}`, `${f("sin", 2)} + ${f("cos", 2)} ${sign} 2 ${f("sin")} · ${f("cos")} = ${num(sq)}`, `1 ${sign} 2 ${f("sin")} · ${f("cos")} = ${num(sq)}`, `${f("sin")} · ${f("cos")} = ${product}`], w: T`Because sin²θ + cos²θ = 1.`, hot: ["ls", "lc"] });
      if (want === "tancot") L.beat({ title: T`Write tan and cot with sin and cos`, key: true, m: [`${names[want]} = ${f("sin")}/${f("cos")} + ${f("cos")}/${f("sin")}`, `= (${f("sin", 2)} + ${f("cos", 2)})/(${f("sin")} · ${f("cos")})`, `= 1/(${f("sin")} · ${f("cos")}) = ${out}`], w: T`Take a common denominator.`, hot: ["hyp"] });
      if (want === "seccosec") L.beat({ title: T`Write sec and cosec with sin and cos`, key: true, m: [`${names[want]} = 1/${f("cos")} + 1/${f("sin")}`, `= (${f("sin")} + ${f("cos")})/(${f("sin")} · ${f("cos")})`, `= ${shownK} ÷ (${product}) = ${out}`], w: T`Take a common denominator.`, hot: ["hyp"] });
      if (want === "cubes") L.beat({ title: T`Use a³ + b³`, key: true, m: [`${names[want]} = (${f("sin")} + ${f("cos")})(${f("sin", 2)} − ${f("sin")} · ${f("cos")} + ${f("cos", 2)})`, `= ${shownK} × (1 − ${product})`, `= ${out}`], w: T`a³ + b³ = (a + b)(a² − ab + b²).`, hot: ["hyp"] });
      if (kind === "sum" && (sq > 2 + 1e-9 || sq < 1)) L.beat({ kind: "extra", title: T`A note about this question`, m: `${f("sin")} + ${f("cos")} ≤ √2`, w: T`No real angle gives this value, so the question is solved by algebra only, as the textbook intends.`, hot: ["th"] });
      finish("", `${names[want]} = ${out}`);
      return;
    }
    /* sec θ + tan θ = p, or cosec θ + cot θ = p */
    const letter = v.letter || null, first = kind === "secant" ? "sec" : "cosec", second = kind === "secant" ? "tan" : "cot";
    if (!letter && !(k > 1)) L.wrong(T`${first} θ + ${second} θ is more than 1 for an acute angle.`);
    let top = 1000 * 1000, P = letter || num(k);
    const pp = letter ? null : Math.round(k * 1000), q = 1000;
    const values = letter
      ? { [first]: `(${P}² + 1)/(2${P})`, [second]: `(${P}² − 1)/(2${P})`, slope: `(${P}² − 1)/(${P}² + 1)`, other: `2${P}/(${P}² + 1)` }
      : { [first]: frac(pp * pp + q * q, 2 * pp * q), [second]: frac(pp * pp - q * q, 2 * pp * q), slope: frac(pp * pp - q * q, pp * pp + q * q), other: frac(2 * pp * q, pp * pp + q * q) };
    const all = kind === "secant"
      ? { sec: values.sec, tan: values.tan, sin: values.slope, cos: values.other }
      : { cosec: values.cosec, cot: values.cot, cos: values.slope, sin: values.other, tan: letter ? `2${P}/(${P}² − 1)` : frac(2 * pp * q, pp * pp - q * q) };
    const want = v.find === "auto" || !v.find ? (kind === "secant" ? "sin" : "cos") : v.find;
    if (!all[want]) L.cannot(T`This is not one of the values that follow from the condition.`);
    const cond = `${f(first)} + ${f(second)} = ${P}`;
    start(cond, proving ? `${f(want)} = ${all[want]}` : f(want));
    L.beat({ title: T`Use the identity`, key: true, m: [`${f(first, 2)} − ${f(second, 2)} = 1`, `(${f(first)} − ${f(second)})(${f(first)} + ${f(second)}) = 1`, `${f(first)} − ${f(second)} = 1/${P}`], w: kind === "secant" ? T`Because 1 + tan²θ = sec²θ.` : T`Because 1 + cot²θ = cosec²θ.`, hot: ["th"] });
    L.beat({ title: T`Add and subtract the two equations`, key: true, m: [`2 ${f(first)} = ${P} + 1/${P}`, `${f(first)} = ${all[first]}`, `2 ${f(second)} = ${P} − 1/${P}`, `${f(second)} = ${all[second]}`], w: T`One sum and one difference give both ratios.`, hot: ["hyp"] });
    if (want !== first && want !== second) {
      const how = kind === "secant" ? (want === "sin" ? `${f("sin")} = ${f("tan")}/${f("sec")}` : `${f("cos")} = 1/${f("sec")}`) : want === "cos" ? `${f("cos")} = ${f("cot")}/${f("cosec")}` : want === "sin" ? `${f("sin")} = 1/${f("cosec")}` : `${f("tan")} = 1/${f("cot")}`;
      L.beat({ title: T`Find ${f(want)}`, key: true, m: [how, `${f(want)} = ${all[want]}`], w: T`Divide one ratio by the other.`, hot: ["ls", "lc"] });
    }
    finish("", `${f(want)} = ${all[want]}`);
  }
});

/* ---------- two right angled triangles ---------- */
const answer = (L, label, x, unit = "m") => L.answers.push(`${label} = ${shown(x, unit)}`);
const find = (L, title, m, w, hot, on) => L.beat({ title, key: true, m, w, hot, on: on || [] });
const cot = d => div(n(1), TAN[d]);
const wrap = x => /[+−]/.test(text(x)) ? `(${text(x)})` : text(x);
const AF = (k, def_, label) => S(k, label, def_, ANGLES);

/* a flagstaff (or any second thing) standing on top of a tower */
def({
  id: "ht-flag", chapter, name: T`A flag on a tower`,
  fields: [AF("a", "30", T`Angle to the top of the tower`), AF("b", "45", T`Angle to the top of the flag`), S("known", T`Known`, "dist", [["dist", T`Distance along the ground`], ["tower", T`Height of the tower`], ["flag", T`Height of the flag`]]), F("x", T`Known length (m)`, 30), S("on", T`The flag stands on`, "tower", [["tower", T`Tower`], ["building", T`Building`]])],
  build(L, v) {
    const a = +v.a, b = +v.b, x = given(v, "x"), house = v.on === "building";
    const under = house ? T`Height of the building` : T`Height of the tower`, away = house ? T`Distance from the building` : T`Distance from the tower`;
    if (b <= a) L.wrong(T`The angle to the top of the flag must be the larger one.`);
    const D = v.known === "dist" ? x : v.known === "tower" ? div(x, TAN[a]) : div(x, sub(TAN[b], TAN[a]));
    const tower = mul(D, TAN[a]), top = mul(D, TAN[b]), flag = sub(top, tower);
    const s = scaleTo(value(D), value(top)), B = [0, 0], A = [0, value(tower) * s], P = [0, value(top) * s], C = [value(D) * s, 0];
    ground(L, -0.5, C[0] + 0.5);
    L.seg("AB", B, A, { c: "gold" }); L.seg("AP", A, P, { c: "coral" }); L.seg("CA", C, A, { c: "blue", dash: true }); L.seg("CP", C, P, { c: "violet", dash: true });
    L.right("rB", B, A, C); L.ang("aa", C, B, A, `${a}°`, { c: "blue", radius: 0.9 }); L.ang("ab", C, B, P, `${b}°`, { c: "violet", radius: 0.5 });
    L.pt("A", A); L.pt("B", B); L.pt("C", C); L.pt("P", P);
    L.len("ld", B, C, v.known === "dist" ? `${text(D)} m` : "?", { c: "mint", side: 1 });
    L.len("lt", B, A, v.known === "tower" ? `${text(tower)} m` : "?", { c: "gold", side: -1 });
    L.len("lf", A, P, v.known === "flag" ? `${text(flag)} m` : "?", { c: "coral", side: -1 });
    const what = { dist: `BC = ${text(D)} m`, tower: `AB = ${text(tower)} m`, flag: `AP = ${text(flag)} m` }[v.known];
    L.question = [house ? T`A flag AP stands on a building AB. From a point C on the ground the angles of elevation of the top of the building and of the flag are ${a}° and ${b}°.` : T`A flag AP stands on a tower AB. From a point C on the ground the angles of elevation of the top of the tower and of the flag are ${a}° and ${b}°.`, `${what}.`];
    L.chips = [T`Trigonometric ratios`];
    read(L, [what, `∠ACB = ${a}°, ∠PCB = ${b}°`], T`Both lines of sight start at C.`, ["CA", "CP"]);
    if (v.known === "tower") find(L, away, [`tan ${a}° = AB/BC`, `${TAN_TEXT[a]} = ${text(tower)}/BC`, `BC = ${shown(D)}`], T`Use the lower triangle.`, ["CA", "AB"]);
    if (v.known === "flag") find(L, away, [`AP = PB − AB = BC × (tan ${b}° − tan ${a}°)`, `${text(flag)} = BC × (${TAN_TEXT[b]} − ${TAN_TEXT[a]})`, `BC = ${shown(D)}`], T`The flag is the difference of the two heights.`, ["AP", "CA", "CP"]);
    if (v.known !== "tower") find(L, under, [`tan ${a}° = AB/BC`, `AB = ${wrap(D)} × ${TAN_TEXT[a]} = ${shown(tower)}`], T`Use the lower triangle.`, ["AB", "CA"]);
    if (v.known !== "flag") {
      find(L, T`Height up to the top of the flag`, [`tan ${b}° = PB/BC`, `PB = ${wrap(D)} × ${TAN_TEXT[b]} = ${shown(top)}`], T`Use the upper line of sight.`, ["CP"]);
      find(L, T`Height of the flag`, [`AP = PB − AB`, `= ${text(top)} − ${wrap(tower)}`, `AP = ${shown(flag)}`], house ? T`Take away the height of the building.` : T`Take away the height of the tower.`, ["AP"]);
    }
    if (v.known !== "dist") answer(L, away, D);
    if (v.known !== "tower") answer(L, under, tower);
    if (v.known !== "flag") answer(L, T`Height of the flag`, flag);
    done(L, ["AP"]);
    L.check("lower", Math.atan(value(tower) / value(D)) * 180 / Math.PI, a); L.check("upper", Math.atan(value(top) / value(D)) * 180 / Math.PI, b);
  }
});

/* from the top (or a window) of one building: the top of another is above, its foot is below */
def({
  id: "ht-across", chapter, name: T`Top above and foot below, seen from a building`,
  fields: [F("h", T`Height of the observer (m)`, 10), AF("up", "60", T`Angle of elevation of the top`), AF("low", "45", T`Angle of depression of the foot`)],
  build(L, v) {
    const h = given(v, "h"), up = +v.up, low = +v.low, D = div(h, TAN[low]), rise = mul(D, TAN[up]), total = add(h, rise);
    const s = scaleTo(value(D), value(total)), B = [0, 0], A = [0, value(h) * s], C = [value(D) * s, value(total) * s], Dp = [value(D) * s, 0], E = [value(D) * s, value(h) * s];
    ground(L, -0.5, Dp[0] + 0.5);
    L.seg("AB", B, A, { c: "gold" }); L.seg("CD", Dp, C, { c: "blue" }); L.seg("BD", B, Dp, { c: "mint" });
    L.seg("AE", A, E, { c: "helper", dash: true }); L.seg("AC", A, C, { c: "coral", dash: true }); L.seg("AD", A, Dp, { c: "violet", dash: true });
    L.right("rE", E, A, C); L.ang("au", A, E, C, `${up}°`, { c: "coral", radius: 0.7 }); L.ang("al", A, E, Dp, `${low}°`, { c: "violet", radius: 0.5 });
    L.ang("aD", Dp, B, A, `${low}°`, { c: "violet", radius: 0.5, hidden: true });
    L.pt("A", A); L.pt("B", B); L.pt("C", C); L.pt("D", Dp); L.pt("E", E);
    L.len("lh", B, A, `${text(h)} m`, { c: "gold", side: -1 }); L.len("ld", B, Dp, "?", { c: "mint", side: 1 }); L.len("lr", E, C, "?", { c: "blue", side: 1 });
    L.question = [T`From a point A, ${text(h)} m above the ground, the angle of elevation of the top C of a tower CD is ${up}° and the angle of depression of its foot D is ${low}°.`, T`Find the height of the tower and its distance from AB.`];
    L.chips = [T`Trigonometric ratios`];
    read(L, [`AB = ${text(h)} m`, `∠CAE = ${up}°, ∠EAD = ${low}°`], T`AE is the level line from A.`, ["AE", "AC", "AD"]);
    picture(L, T`Angle of depression`, T`∠ADB = ∠EAD = ${low}°`, T`AE is parallel to BD, so the alternate angles are equal.`, ["AE", "AD", "aD"]);
    find(L, T`Distance from the building`, [`tan ${low}° = AB/BD`, `${TAN_TEXT[low]} = ${text(h)}/BD`, `BD = ${shown(D)}`], T`Use the lower triangle.`, ["AB", "BD", "AD"]);
    find(L, T`The part above the level line`, [`AE = BD = ${text(D)} m`, `tan ${up}° = CE/AE`, `CE = ${shown(rise)}`], T`Use the upper triangle.`, ["AE", "AC"]);
    find(L, T`Height of the tower`, [`CD = CE + ED`, `= ${text(rise)} + ${text(h)}`, `CD = ${shown(total)}`], T`ED is as high as the point A.`, ["CD"]);
    answer(L, T`Height of the tower`, total); answer(L, T`Distance from the building`, D);
    done(L, ["CD"]);
    L.check("up", Math.atan(value(rise) / value(D)) * 180 / Math.PI, up); L.check("low", Math.atan(value(h) / value(D)) * 180 / Math.PI, low);
  }
});

/* each top is seen from the foot of the other */
def({
  id: "ht-mutual", chapter, name: T`Two towers seen from each other's feet`,
  fields: [F("h", T`Height of the first tower (m)`, 50), AF("a", "60", T`Angle to the first top, from the other foot`), AF("b", "30", T`Angle to the second top, from the first foot`), S("pair", T`The two things`, "towers", [["towers", T`Two towers`], ["tb", T`Tower, then building`], ["bt", T`Building, then tower`], ["buildings", T`Two buildings`]])],
  build(L, v) {
    const h = given(v, "h"), a = +v.a, b = +v.b, D = div(h, TAN[a]), other = mul(D, TAN[b]);
    const pair = v.pair || "towers", second = pair === "tb" ? T`Height of the building` : pair === "bt" ? T`Height of the tower` : pair === "buildings" ? T`Height of the second building` : T`Height of the second tower`;
    const s = scaleTo(value(D), Math.max(value(h), value(other))), B = [0, 0], A = [0, value(h) * s], Dp = [value(D) * s, 0], C = [value(D) * s, value(other) * s];
    ground(L, -0.5, Dp[0] + 0.5);
    L.seg("AB", B, A, { c: "gold" }); L.seg("CD", Dp, C, { c: "blue" }); L.seg("BD", B, Dp, { c: "mint" }); L.seg("DA", Dp, A, { c: "coral", dash: true }); L.seg("BC", B, C, { c: "violet", dash: true });
    L.right("rB", B, A, Dp); L.right("rD", Dp, B, C); L.ang("aD", Dp, B, A, `${a}°`, { c: "coral", radius: 0.6 }); L.ang("aB", B, Dp, C, `${b}°`, { c: "violet", radius: 0.7 });
    L.pt("A", A); L.pt("B", B); L.pt("C", C); L.pt("D", Dp);
    L.len("lh", B, A, `${text(h)} m`, { c: "gold", side: -1 }); L.len("ld", B, Dp, "?", { c: "mint", side: 1 }); L.len("lo", Dp, C, "?", { c: "blue", side: 1 });
    const stand = pair === "tb" ? T`AB is a tower and CD is a building on level ground.` : pair === "bt" ? T`AB is a building and CD is a tower on level ground.` : pair === "buildings" ? T`AB and CD are two buildings on level ground.` : T`AB and CD are two towers on level ground.`;
    L.question = [`${stand} ${T`The angle of elevation of A from D is ${a}°, and that of C from B is ${b}°. AB = ${text(h)} m.`}`, T`Find the height of CD.`];
    L.chips = [T`Trigonometric ratios`];
    read(L, [`AB = ${text(h)} m`, `∠ADB = ${a}°, ∠CBD = ${b}°`], T`Both triangles stand on the same ground line BD.`, ["AB", "DA", "BC"]);
    find(L, T`Distance between them`, [`tan ${a}° = AB/BD`, `${TAN_TEXT[a]} = ${text(h)}/BD`, `BD = ${shown(D)}`], T`Use the triangle with the known height.`, ["AB", "BD", "DA"]);
    find(L, second, [`tan ${b}° = CD/BD`, `CD = ${wrap(D)} × ${TAN_TEXT[b]}`, `CD = ${shown(other)}`], T`Use the other triangle.`, ["CD", "BC"]);
    answer(L, second, other); answer(L, T`Distance between them`, D);
    done(L, ["CD"]);
    L.check("a", Math.atan(value(h) / value(D)) * 180 / Math.PI, a); L.check("b", Math.atan(value(other) / value(D)) * 180 / Math.PI, b);
  }
});

/* two equal poles on the two sides of a road */
def({
  id: "ht-pillars", chapter, name: T`Two equal poles across a road`,
  fields: [F("w", T`Width of the road (m)`, 80), AF("a", "60", T`First angle of elevation`), AF("b", "30", T`Second angle of elevation`)],
  build(L, v) {
    const w = given(v, "w"), a = +v.a, b = +v.b, sum = add(cot(a), cot(b)), h = div(w, sum), d1 = mul(h, cot(a)), d2 = mul(h, cot(b));
    const s = scaleTo(value(w), value(h)), B = [0, 0], A = [0, value(h) * s], P = [value(d1) * s, 0], Dp = [value(w) * s, 0], C = [value(w) * s, value(h) * s];
    ground(L, -0.5, Dp[0] + 0.5);
    L.seg("AB", B, A, { c: "gold" }); L.seg("CD", Dp, C, { c: "blue" }); L.seg("BD", B, Dp, { c: "mint" }); L.seg("PA", P, A, { c: "coral", dash: true }); L.seg("PC", P, C, { c: "violet", dash: true });
    L.right("rB", B, A, Dp); L.right("rD", Dp, B, C); L.ang("aP", P, B, A, `${a}°`, { c: "coral", radius: 0.45 }); L.ang("bP", P, Dp, C, `${b}°`, { c: "violet", radius: 0.65 });
    L.pt("A", A); L.pt("B", B); L.pt("C", C); L.pt("D", Dp); L.pt("P", P);
    L.len("lw", B, Dp, `${text(w)} m`, { c: "mint", side: 1 }); L.len("lh", B, A, "h", { c: "gold", side: -1 });
    L.question = [T`Two poles AB and CD of equal height stand on the two sides of a road ${text(w)} m wide. From a point P on the road the angles of elevation of their tops are ${a}° and ${b}°.`, T`Find the height of the poles and the place of P.`];
    L.chips = [T`Trigonometric ratios`];
    read(L, [`BD = ${text(w)} m, AB = CD = h`, `∠APB = ${a}°, ∠CPD = ${b}°`], T`P is between the two poles.`, ["AB", "CD", "BD"]);
    find(L, T`The two distances`, [`BP = h ÷ tan ${a}° = h ÷ ${over(TAN_TEXT[a])}`, `PD = h ÷ tan ${b}° = h ÷ ${over(TAN_TEXT[b])}`], T`Write both distances with h.`, ["PA", "PC"]);
    find(L, T`Join them`, [`BP + PD = ${text(w)}`, `${wrap(sum)} h = ${text(w)}`, `h = ${shown(h)}`], T`The two distances make the whole road.`, ["BD"]);
    find(L, T`Place of the point`, [`BP = ${shown(d1)}`, `PD = ${shown(d2)}`], T`Put h back.`, ["BD"]);
    answer(L, T`Height of each pole`, h); answer(L, "BP", d1); answer(L, "PD", d2);
    done(L, ["AB", "CD"]);
    L.check("a", Math.atan(value(h) / value(d1)) * 180 / Math.PI, a); L.check("b", Math.atan(value(h) / value(d2)) * 180 / Math.PI, b); L.check("road", value(d1) + value(d2), value(w));
  }
});

/* something flying at a steady height */
def({
  id: "ht-plane", chapter, name: T`A flying object seen at two angles`,
  fields: [F("h", T`Height (m)`, 3000), AF("a", "60", T`First angle of elevation`), AF("b", "30", T`Later angle of elevation`), F("t", T`Time taken (seconds)`, 30)],
  build(L, v) {
    const h = given(v, "h"), a = +v.a, b = +v.b, t = +v.t;
    if (a <= b) L.wrong(T`The object is moving away, so the later angle must be smaller.`);
    const near_ = mul(h, cot(a)), far = mul(h, cot(b)), gone = sub(far, near_);
    const s = scaleTo(value(far), value(h)), O = [0, 0], P = [value(near_) * s, value(h) * s], Q = [value(far) * s, value(h) * s], M = [P[0], 0], N = [Q[0], 0];
    ground(L, -0.4, N[0] + 0.5);
    L.seg("PQ", P, Q, { c: "gold" }); L.seg("PM", M, P, { c: "helper" }); L.seg("QN", N, Q, { c: "helper" }); L.seg("OP", O, P, { c: "coral", dash: true }); L.seg("OQ", O, Q, { c: "violet", dash: true });
    L.right("rM", M, O, P); L.right("rN", N, O, Q); L.ang("aa", O, M, P, `${a}°`, { c: "coral", radius: 0.5 }); L.ang("ab", O, M, Q, `${b}°`, { c: "violet", radius: 0.9 });
    L.pt("O", O); L.pt("P", P); L.pt("Q", Q); L.pt("M", M); L.pt("N", N);
    L.len("lh", M, P, `${text(h)} m`, { c: "gold", side: -1 }); L.len("lg", P, Q, "?", { c: "gold", side: -1 });
    L.question = [T`An aeroplane flying level at a height of ${text(h)} m is seen from O at an angle of elevation of ${a}°, and ${num(t)} seconds later at ${b}°.`, T`Find its speed.`];
    L.chips = [T`Trigonometric ratios`];
    read(L, [`PM = QN = ${text(h)} m`, `∠POM = ${a}°, ∠QON = ${b}°`, `${T`time`} = ${num(t)} s`], T`It flies from P to Q at the same height.`, ["OP", "OQ", "PQ"]);
    find(L, T`Distances along the ground`, [`OM = PM ÷ tan ${a}° = ${shown(near_)}`, `ON = QN ÷ tan ${b}° = ${shown(far)}`], T`Each position gives a right angled triangle.`, ["OP", "OQ"]);
    find(L, T`Distance flown`, [`PQ = ON − OM`, `= ${text(far)} − ${wrap(near_)}`, `PQ = ${shown(gone)}`], T`PQ is as long as MN.`, ["PQ"]);
    const speed = div(gone, n(t)), kmh = mul(speed, n(3.6));
    find(L, T`Speed`, [`${T`speed`} = ${T`distance`} ÷ ${T`time`}`, `= ${wrap(gone)} ÷ ${num(t)} = ${shown(speed, "m/s")}`, `${untidy(speed) ? K.m.fine(value(speed)) : wrap(speed)} × 3.6 = ${shown(kmh, "km/h")}`], T`1 m/s is 3.6 km/h.`, ["PQ"]);
    answer(L, T`Speed`, speed, "m/s"); answer(L, T`Speed`, kmh, "km/h");
    done(L, ["PQ"]);
    L.check("a", Math.atan(value(h) / value(near_)) * 180 / Math.PI, a); L.check("b", Math.atan(value(h) / value(far)) * 180 / Math.PI, b);
  }
});

/* a broken tree whose whole height is given */
def({
  id: "ht-tree-total", chapter, name: T`A broken tree of known height`,
  fields: [F("h", T`Height of the whole tree (m)`, 18), S("angle", T`Angle with the ground`, "30", [["30", "30°"], ["60", "60°"]])],
  build(L, v) {
    const total = given(v, "h"), deg = +v.angle, sin = SIN[deg];
    if (!sin) L.cannot(T`This question cannot be solved with these values.`);
    const stand = div(mul(total, sin), add(n(1), sin)), broken = sub(total, stand), foot = mul(stand, cot(deg));
    const s = scaleTo(value(foot), value(total)), B = [0, 0], A = [0, value(stand) * s], C = [value(foot) * s, 0], top = [0, value(total) * s];
    ground(L, -0.6, C[0] + 0.6);
    L.seg("was", A, top, { c: "helper", dash: true }); L.seg("AB", B, A, { c: "gold" }); L.seg("AC", A, C, { c: "coral" }); L.seg("BC", B, C, { c: "mint" });
    L.right("rB", B, A, C); L.ang("aC", C, B, A, `${deg}°`, { c: "coral", radius: 0.55 });
    L.pt("A", A); L.pt("B", B); L.pt("C", C);
    L.len("lh", B, A, "x", { c: "gold", side: 1 }); L.len("lt", B, top, `${text(total)} m`, { c: "blue", side: -1 });
    L.question = [T`A tree ${text(total)} m high breaks, and its top touches the ground making an angle of ${deg}° with it.`, T`At what height did it break?`];
    L.chips = [T`Trigonometric ratios`];
    read(L, [`AB = x, AC = ${text(total)} − x`, `∠C = ${deg}°`], T`AC is the broken part, so the two parts add up to the whole tree.`, ["AB", "AC"]);
    find(L, T`Use sine`, [`sin ${deg}° = AB/AC`, `${deg === 30 ? "1/2" : "√3/2"} = x/(${text(total)} − x)`, `x = ${shown(stand)}`], T`sin is the opposite side over the hypotenuse.`, ["AB", "AC", "aC"]);
    find(L, T`The broken part and the foot`, [`AC = ${text(total)} − ${wrap(stand)} = ${shown(broken)}`, `BC = AB ÷ tan ${deg}° = ${shown(foot)}`], T`The rest of the tree lies from A to the ground.`, ["AC", "BC"]);
    answer(L, T`Height at which it broke`, stand); answer(L, T`Distance of the top from the foot`, foot);
    done(L, ["AB"]);
    L.check("angle", Math.atan(value(stand) / value(foot)) * 180 / Math.PI, deg); L.check("whole", value(stand) + value(broken), value(total));
  }
});
})(this);
