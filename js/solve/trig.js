/* Trigonometry: ratios and identities, proved and worked out with exact algebra. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const K = node ? require("./core.js") : g.Solve, T = (node ? require("../i18n.js") : g.I18N).T;
const M = node ? require("./trig-math.js") : g.TrigMath;
const { def, F, S } = K;
const { num, near, surd, gcd } = K.m;
const { polar } = K.v;
const chapter = "trigonometry";

const read = (L, m, w, hot) => L.beat({ kind: "given", title: T`Read the question`, m, w, hot: hot || [] });
const done = (L, hot) => L.beat({ kind: "answer", head: T`Answer`, title: T`Answers`, m: [...L.answers], key: true, w: T`These are the final answers.`, hot: hot || [] });
function close(L, result, hot) {
  L.answers.push(...result);
  L.beat({ kind: "answer", tag: T`Proved`, head: T`Hence proved`, title: T`Hence proved`, m: [...result], key: true, w: T`Hence the identity is proved.`, hot: hot || [] });
}
/* the triangle whose longest side is 1: the other two sides are then sin and cos */
function unitTriangle(L, th) {
  const a = [0, 0], b = [Math.cos(0.65) * 4, 0], c = [b[0], Math.sin(0.65) * 4];
  L.poly("t", [a, b, c], { c: "blue", hidden: true });
  L.seg("cos", a, b, { c: "mint" }); L.seg("sin", b, c, { c: "gold" }); L.seg("hyp", a, c, { c: "blue" });
  L.right("r", b, a, c); L.ang("th", a, b, c, th, { c: "coral", radius: 0.7 });
  L.len("lc", a, b, `cos ${th}`, { c: "mint", side: 1 }); L.len("ls", b, c, `sin ${th}`, { c: "gold", side: 1 }); L.len("lh", a, c, "1", { c: "blue", side: -1 });
}

/* ---------- prove an identity ---------- */
/* do two lines differ by algebra alone, or was sin² + cos² = 1 needed? */
const algebraOnly = (a, b) => {
  try {
    const x = M.ratio(M.toSinCos(M.parse(a).e)), y = M.ratio(M.toSinCos(M.parse(b).e));
    return M.plainSame(M.mulP(x.n, y.d), M.mulP(y.n, x.d));
  } catch (e) { return false; }
};
const hasDiv = e => !!e && e.k !== "fn" && e.k !== "num" && (e.k === "div" || (e.k === "add" ? e.terms.some(t => hasDiv(t.e)) : hasDiv(e.a) || hasDiv(e.b) || hasDiv(e.e)));
const addsFractions = e => !!e && e.k !== "fn" && e.k !== "num" && (e.k === "add" ? e.terms.some(t => hasDiv(t.e) || addsFractions(t.e)) : addsFractions(e.a) || addsFractions(e.b) || addsFractions(e.e));

/* the lines that take one side down to its simplest form, each with the reason that really applies */
function working(side, angle) {
  const e = M.strip(side.e), lines = [], written = M.write(e), sinCos = M.usesOthers(e) ? M.write(M.toSinCos(e)) : null;
  const raw = M.ratio(M.toSinCos(e)), end = M.cancel(raw.n, raw.d, angle), result = M.fraction(end.n, end.d, angle);
  if (sinCos) lines.push({ text: sinCos, title: T`Write every ratio with sin and cos`, w: T`tan is sin over cos, cot is cos over sin, sec is 1 over cos, cosec is 1 over sin.` });
  const gone = [...new Set(end.gone.filter(x => x !== "1"))], squeeze = s => s.replace(/\s+/g, "");
  const identity = { title: T`Simplify with sin²θ + cos²θ = 1`, w: T`sin²θ is the same as 1 − cos²θ, and cos²θ is the same as 1 − sin²θ.` };
  let from = sinCos || written, first = true;
  /* one more line, with its reason: the first change of the form given, or a later one */
  const push = text => {
    if (squeeze(text) === squeeze(from)) return;
    let why = identity;
    if (algebraOnly(from, text)) {
      if (first) why = addsFractions(M.parse(from).e) ? { title: T`Make one fraction`, w: T`Take a common denominator and simplify.` } : { title: T`Make one fraction`, w: T`Multiply the tops together and the bottoms together.` };
      else if (gone.length && text === result) why = { title: T`Cancel the common factor`, w: T`The same factor is above and below: ${gone.join(", ")}.` };
      else why = { title: T`Factorise`, w: T`Take out the common factor.` };
    }
    lines.push(Object.assign({ text }, why));
    from = text; first = false;
  };
  const fourth = /^(sin|cos)⁴(\S+) − (sin|cos)⁴(\S+)$/.exec(written);
  if (/√/.test(written)) {
    lines.push({ text: `√((${result})²)`, title: T`Make a perfect square inside the root`, w: T`Multiply the top and the bottom inside the root by the same factor, then use sin²θ + cos²θ = 1.` });
    lines.push({ text: result, title: T`Take the square root`, w: T`The angle is acute, so the root is the positive one.` });
  } else if (fourth && fourth[1] !== fourth[3] && fourth[2] === fourth[4]) {
    /* a⁴ − b⁴ is opened as a difference of two squares, as the textbook does */
    const x = `${fourth[1]}²${fourth[2]}`, y = `${fourth[3]}²${fourth[4]}`;
    lines.push({ text: `(${x} − ${y})(${x} + ${y})`, title: T`Factorise`, w: T`Use a² − b² = (a − b)(a + b).` });
    lines.push({ text: `${x} − ${y}`, title: identity.title, w: T`The second bracket is equal to 1.` });
    from = `${x} − ${y}`; first = false; push(result);
  } else {
    const open = M.plain(raw.n, raw.d, angle), one = M.fraction(raw.n, raw.d, angle);
    if (open !== result && open !== written && open !== sinCos) push(open);
    if (one !== result && one !== open) push(one);
    if (written !== result) push(result);
  }
  return { written, lines, result, n: end.n, d: end.d };
}
def({
  id: "trig-identity", chapter, name: T`Prove a trigonometric identity`,
  fields: [],
  build(L, v) {
    const lhs = v.lhs || "sin θ/cos θ + cos θ/sin θ", rhs = v.rhs || "1/(sin θ · cos θ)";
    const a = M.parse(lhs), b = M.parse(rhs);
    if (!a || !b) L.cannot(T`I could not read one side of this identity. Write it with brackets, like (1 + sin θ)/cos θ.`);
    const th = a.usesAngle ? a.angle : b.angle;
    let one, two;
    try { one = working(a, th); two = working(b, th); } catch (e) { L.cannot(T`I cannot prove this identity surely yet. Check the brackets in the question.`); }
    if (!M.same(M.mulP(one.n, two.d), M.mulP(two.n, one.d))) L.wrong(T`The two sides are not equal for every angle, so this cannot be proved. Check the question and its brackets.`);
    unitTriangle(L, th);
    const result = [`${one.written} = ${two.written}`];
    L.question = [T`Prove that ${result[0]}.`];
    L.chips = [`sin²${th} + cos²${th} = 1`];
    L.answerHead = T`Proved`;
    L.beat({ kind: "given", title: T`To prove`, head: T`To prove`, m: result, w: T`We simplify the two sides until they are the same.`, hot: ["th"] });
    const sides = [[T`Left side`, "LHS", one, ["sin", "ls"]], [T`Right side`, "RHS", two, ["cos", "lc"]]];
    for (const [head, tag, side, hot] of sides) {
      L.beat({ head, title: T`Start with the ${head}`, m: `${tag} = ${side.written}`, w: T`Write this side exactly as the question gives it.`, hot });
      let before = side.written;
      for (const line of side.lines) { L.beat({ head, title: line.title, m: `= ${line.text}`, w: line.w, key: line.text === side.result, hot }); before = line.text; }
    }
    if (one.result === two.result) L.beat({ title: T`Both sides are the same`, key: true, m: [`LHS = ${one.result}`, `RHS = ${two.result}`, `∴ LHS = RHS`], w: T`Both sides come to the same expression.`, hot: ["hyp"] });
    else {
      const left = M.tidy(M.mulP(one.n, two.d), th), right = M.tidy(M.mulP(two.n, one.d), th);
      L.beat({ title: T`Cross multiply to compare`, key: true, m: [`LHS = ${one.result}, RHS = ${two.result}`, T`top of LHS × bottom of RHS = ${left}`, T`top of RHS × bottom of LHS = ${right}`, `∴ LHS = RHS`], w: T`The two products are equal once sin²θ + cos²θ = 1 is used, so the two fractions are equal.`, hot: ["hyp"] });
    }
    close(L, result, ["hyp"]);
    /* the sides as the question writes them, at two angles */
    for (const x of [0.6, 1.13]) { const p = M.evaluate(a.e, x), q = M.evaluate(b.e, x); if (Number.isFinite(p) && Number.isFinite(q)) L.check("sides at " + x, p, q); }
  }
});

/* ---------- simplify an expression ---------- */
def({
  id: "trig-simplify", chapter, name: T`Simplify a trigonometric expression`,
  fields: [],
  build(L, v) {
    const e = M.parse(v.expr || "sin θ · cosec θ");
    if (!e || !e.usesAngle) L.cannot(T`I could not read this expression.`);
    const th = e.angle;
    let side;
    try { side = working(e, th); } catch (err) { L.cannot(T`I cannot simplify this surely yet. Check the brackets in the question.`); }
    unitTriangle(L, th);
    L.question = [T`Simplify ${side.written}.`];
    L.chips = [`sin²${th} + cos²${th} = 1`];
    read(L, side.written, T`Write it in sin and cos, then simplify.`, ["th"]);
    for (const line of side.lines) L.beat({ title: line.title, m: `= ${line.text}`, w: line.w, key: line.text === side.result, hot: ["hyp"] });
    /* the single ratio that the result is, when there is one */
    const short = { "1/cos": "sec", "1/sin": "cosec", "sin/cos": "tan", "cos/sin": "cot" };
    const one = /^(?:1\/(cos|sin)([²³⁴]?) ?(\S+)|(sin|cos)([²³⁴]?) ?(\S+)\/(cos|sin)([²³⁴]?) ?(\S+))$/.exec(side.result);
    let named = null;
    if (one && one[1]) named = `${short["1/" + one[1]]}${one[2]}${one[2] ? "" : " "}${one[3]}`;
    else if (one && one[4] !== one[7] && one[5] === one[8]) named = `${short[one[4] + "/" + one[7]]}${one[5]}${one[5] ? "" : " "}${one[6]}`;
    if (named) L.beat({ title: T`Write it as one ratio`, key: true, m: `${side.result} = ${named}`, w: T`tan is sin over cos, cot is cos over sin, sec is 1 over cos, cosec is 1 over sin.`, hot: ["hyp"] });
    L.answers.push(`${side.written} = ${named || side.result}`);
    done(L, ["hyp"]);
    for (const x of [0.6, 1.13]) { const p = M.evaluate(e.e, x), q = M.evaluate(M.parse(side.result).e, x); if (Number.isFinite(p) && Number.isFinite(q)) L.check("value at " + x, p, q); }
  }
});

/* ---------- exact numbers: fractions and square roots ---------- */
/* √a / √b for whole numbers a, b, written the way the book writes it */
function rootRatio(a, b) {
  const d = gcd(a, b) || 1;
  let top = surd(a / d), bot = surd(b / d);
  const k = gcd(top.k, bot.k) || 1, x = top.k / k, y = bot.k / k;
  const part = (n, rest) => rest === 1 ? String(n) : (n === 1 ? "" : n) + "√" + rest;
  const u = part(x, top.rest), w = part(y, bot.rest);
  return w === "1" ? u : `${u}/${w}`;
}
/* a number recognised as p/q or p√m/q; null when it is neither */
function exact(x) {
  if (!Number.isFinite(x)) return null;
  for (const m of [1, 2, 3, 5, 6, 7]) for (let q = 1; q <= 400; q++) {
    const p = x * q / Math.sqrt(m), r = Math.round(p);
    if (Math.abs(p - r) < 1e-9 * Math.max(1, Math.abs(p)) && Math.abs(r) < 100000) {
      const d = gcd(r, q) || 1, top = r / d, bot = q / d;
      const head = m === 1 ? String(Math.abs(top)) : (Math.abs(top) === 1 ? "" : Math.abs(top)) + "√" + m;
      return (top < 0 ? "−" : "") + head + (bot === 1 ? "" : "/" + bot);
    }
  }
  return null;
}
/* the expression with every ratio replaced by the value given for it */
function put(e, of) {
  if (e.k === "fn") { const v = of(e); return { k: "num", v: e.p === 1 ? (/[\/−]/.test(v) ? `(${v})` : v) : `(${v})` + (e.p === 2 ? "²" : e.p === 3 ? "³" : "^" + e.p) }; }
  if (e.k === "group") return { k: "group", e: put(e.e, of) };
  if (e.k === "add") return { k: "add", terms: e.terms.map(t => ({ sign: t.sign, e: put(t.e, of) })) };
  if (e.k === "mul") return { k: "mul", a: put(e.a, of), b: put(e.b, of) };
  if (e.k === "div") return { k: "div", a: put(e.a, of), b: put(e.b, of) };
  if (e.k === "pow") return { k: "pow", e: put(e.e, of), n: e.n };
  if (e.k === "sqrt") return { k: "sqrt", e: put(e.e, of) };
  return e;
}

/* ---------- one ratio given, find the others ---------- */
const NAMES = ["sin", "cos", "tan", "cot", "sec", "cosec"];
/* which two sides make each ratio: o = opposite, a = adjacent, h = hypotenuse */
const SIDES = { sin: ["o", "h"], cos: ["a", "h"], tan: ["o", "a"], cot: ["a", "o"], sec: ["h", "a"], cosec: ["h", "o"] };
const RECIPROCAL = { sin: "cosec", cosec: "sin", cos: "sec", sec: "cos", tan: "cot", cot: "tan" };
def({
  id: "trig-ratios", chapter, name: T`One ratio is given: find the others`,
  fields: [
    S("given", T`Given ratio`, "sin", NAMES.map(n => [n, n + " θ"])),
    F("p", T`Value: top number`, 7, { max: 100000 }), F("q", T`Value: bottom number`, 25, { max: 100000 })
  ],
  build(L, v) {
    const given = v.given, th = v.th || "θ", [x, y] = SIDES[given];
    const square = (value, text) => { const s = value * value, r = Math.round(s); if (Math.abs(s - r) > 1e-9 * Math.max(1, s)) L.cannot(T`Write the value as a fraction of whole numbers or square roots.`); return r; };
    const sq = {};
    sq[x] = square(v.p); sq[y] = square(v.q);
    if (!sq.h) sq.h = sq.o + sq.a; else if (!sq.o) sq.o = sq.h - sq.a; else sq.a = sq.h - sq.o;
    if (!(sq.o > 0 && sq.a > 0)) L.wrong(T`No acute angle has this value: ${given} ${th} = ${v.p}/${v.q} is not possible. Check the question.`);
    const show = n => (v.text && v.text[n]) || num(v[n]);
    const all = Object.fromEntries(NAMES.map(n => [n, rootRatio(sq[SIDES[n][0]], sq[SIDES[n][1]])]));
    const val = n => Math.sqrt(sq[SIDES[n][0]] / sq[SIDES[n][1]]);
    const stated = `${given} ${th} = ${all[given]}`;
    const asked = (v.find && v.find.length ? v.find : NAMES).filter(n => n !== given);
    const th0 = Math.atan(Math.sqrt(sq.o / sq.a)), c = [4 * Math.cos(th0), 4 * Math.sin(th0)];
    const a = [0, 0], b = [c[0], 0], side = n => surd(n).text;
    L.seg("AB", a, b, { c: "mint" }); L.seg("BC", b, c, { c: "gold" }); L.seg("AC", a, c, { c: "blue" });
    L.right("r", b, a, c); L.ang("th", a, b, c, th, { c: "coral", radius: 0.6 });
    L.len("la", a, b, side(sq.a), { c: "mint", side: 1, hidden: true }); L.len("lo", b, c, side(sq.o), { c: "gold", side: 1, hidden: true }); L.len("lh", a, c, side(sq.h), { c: "blue", side: -1, hidden: true });
    const written = `${show("p")}/${show("q")}`;
    L.question = [v.from ? T`If ${v.from} (θ acute), find ${v.expr || asked.map(n => n + " " + th).join(", ")}.` : T`If ${given} ${th} = ${written} and ${th} is acute, find ${v.expr || asked.map(n => n + " " + th).join(", ")}.`];
    L.chips = [`sin²${th} + cos²${th} = 1`, `1 + tan²${th} = sec²${th}`];
    read(L, v.from ? [v.from, `∴ ${stated}`] : stated, v.from ? T`First rearrange the equation to get one ratio.` : T`One ratio of an acute angle is given.`, ["th"]);
    const sideNames = { sin: ["lo", "lh"], cos: ["la", "lh"], tan: ["lo", "la"], cot: ["la", "lo"], sec: ["lh", "la"], cosec: ["lh", "lo"] };
    L.beat({ head: T`Picture`, kind: "helper", title: T`Draw the right angled triangle`, m: [`${T`opposite side`} = ${side(sq.o)}k, ${T`adjacent side`} = ${side(sq.a)}k`, `${T`hypotenuse`} = ${side(sq.h)}k`], w: T`The given ratio fixes two sides; Pythagoras theorem gives the third.`, on: ["la", "lo", "lh"], hot: sideNames[given] });
    /* the textbook's route: an identity first, then the reciprocals and the quotient */
    const have = { [given]: true };
    const step = (name, lines, why) => { have[name] = true; L.beat({ title: T`Find ${name} ${th}`, key: true, m: lines, w: why, hot: sideNames[name] }); };
    const sqText = n => rootRatio(sq[SIDES[n][0]] ** 2, sq[SIDES[n][1]] ** 2);
    const byIdentity = { sin: ["cos", `sin²${th} + cos²${th} = 1`, s => `cos²${th} = 1 − sin²${th} = 1 − ${s}`], cos: ["sin", `sin²${th} + cos²${th} = 1`, s => `sin²${th} = 1 − cos²${th} = 1 − ${s}`],
      tan: ["sec", `1 + tan²${th} = sec²${th}`, s => `sec²${th} = 1 + tan²${th} = 1 + ${s}`], cot: ["cosec", `1 + cot²${th} = cosec²${th}`, s => `cosec²${th} = 1 + cot²${th} = 1 + ${s}`],
      sec: ["tan", `1 + tan²${th} = sec²${th}`, s => `tan²${th} = sec²${th} − 1 = ${s} − 1`], cosec: ["cot", `1 + cot²${th} = cosec²${th}`, s => `cot²${th} = cosec²${th} − 1 = ${s} − 1`] };
    const [next, identity, line] = byIdentity[given];
    step(next, [line(sqText(given)), `= ${sqText(next)}`, `∴ ${next} ${th} = ${all[next]}`], T`Use ${identity}. The angle is acute, so take the positive root.`);
    for (let guard = 0; guard < 6; guard++) for (const n of NAMES) {
      if (have[n]) continue;
      const r = RECIPROCAL[n];
      if (have[r]) step(n, [`${n} ${th} = 1/${r} ${th}`, `∴ ${n} ${th} = ${all[n]}`], T`${n} is the reciprocal of ${r}.`);
      else if (n === "tan" && have.sin && have.cos) step(n, [`tan ${th} = sin ${th}/cos ${th}`, `= (${all.sin})/(${all.cos})`, `∴ tan ${th} = ${all.tan}`], T`tan is sin divided by cos.`);
      else if (n === "sin" && have.tan && have.cos) step(n, [`sin ${th} = tan ${th} × cos ${th}`, `= (${all.tan}) × (${all.cos})`, `∴ sin ${th} = ${all.sin}`], T`tan is sin divided by cos.`);
      else if (n === "cos" && have.cot && have.sin) step(n, [`cos ${th} = cot ${th} × sin ${th}`, `= (${all.cot}) × (${all.sin})`, `∴ cos ${th} = ${all.cos}`], T`cot is cos divided by sin.`);
    }
    if (v.expr) {
      const e = M.parse(v.expr);
      if (!e) L.cannot(T`I could not read the expression to be found.`);
      const value = M.evaluate(e.e, th0), answer = exact(value);
      if (answer === null) L.cannot(T`I cannot write this value exactly yet.`);
      L.beat({ title: T`Put in the values`, key: true, m: [`${M.write(e.e)}`, `= ${M.write(put(e.e, f => typeof f.a === "number" ? "?" : all[f.f]))}`, `= ${answer}`], w: T`Put each ratio's value into the expression and simplify.`, hot: ["AC"] });
      L.answers.push(`${M.write(e.e)} = ${answer}`);
    } else L.answers.push(...asked.map(n => `${n} ${th} = ${all[n]}`));
    done(L, ["AC"]);
    for (const n of NAMES) L.check(n, val(n), { sin: Math.sin, cos: Math.cos, tan: Math.tan, cot: t => 1 / Math.tan(t), sec: t => 1 / Math.cos(t), cosec: t => 1 / Math.sin(t) }[n](th0));
    L.check("given", val(given), v.p / v.q, 1e-6);
  }
});

/* ---------- values at 0°, 30°, 45°, 60°, 90° ---------- */
const TABLE = { sin: { 0: "0", 30: "1/2", 45: "1/√2", 60: "√3/2", 90: "1" }, cos: { 0: "1", 30: "√3/2", 45: "1/√2", 60: "1/2", 90: "0" }, tan: { 0: "0", 30: "1/√3", 45: "1", 60: "√3" },
  cot: { 30: "√3", 45: "1", 60: "1/√3", 90: "0" }, sec: { 0: "1", 30: "2/√3", 45: "√2", 60: "2" }, cosec: { 30: "2", 45: "√2", 60: "2/√3", 90: "1" } };
def({
  id: "trig-value", chapter, name: T`Value of an expression with standard angles`,
  fields: [],
  build(L, v) {
    const e = M.parse(v.expr || "sin² 30° + cos² 60°");
    if (!e || e.usesAngle) L.cannot(T`I could not read this expression.`);
    const used = [];
    const value = f => {
      const t = TABLE[f.f][f.a];
      if (t === undefined) L.cannot(T`${f.f} ${f.a}° is not one of the standard values (0°, 30°, 45°, 60°, 90°).`);
      if (!used.some(u => u[0] === f.f && u[1] === f.a)) used.push([f.f, f.a, t]);
      return t;
    };
    const substituted = M.write(put(e.e, value)), x = M.evaluate(e.e, 0), answer = exact(x), written = M.write(e.e);
    if (answer === null) L.cannot(T`I cannot write this value exactly yet.`);
    const first = used.length ? used[0][1] : 45, t = (first === 0 || first === 90 ? 45 : first) * Math.PI / 180;
    const a = [0, 0], c = [4 * Math.cos(t), 4 * Math.sin(t)], b = [c[0], 0];
    L.seg("AB", a, b, { c: "mint" }); L.seg("BC", b, c, { c: "gold" }); L.seg("AC", a, c, { c: "blue" });
    L.right("r", b, a, c); L.ang("th", a, b, c, `${Math.round(t * 180 / Math.PI)}°`, { c: "coral", radius: 0.7 });
    L.question = [T`Find the value of ${written}.`];
    L.chips = [T`Values of the standard angles`];
    read(L, written, T`Every angle here has a standard value.`, ["th"]);
    L.beat({ title: T`The standard values`, m: used.map(([f, a, s]) => `${f} ${a}° = ${s}`), w: T`These come from the 30°-60°-90° and 45°-45°-90° triangles.`, hot: ["BC"] });
    L.beat({ title: T`Put them in and simplify`, key: true, m: [written, `= ${substituted}`, `= ${answer}`], w: T`Replace each ratio with its value and work it out.`, hot: ["AC"] });
    L.answers.push(`${written} = ${answer}`);
    done(L, ["AC"]);
    L.check("finite", Number.isFinite(x) ? 1 : 0, 1);
  }
});

/* ---------- the three identities themselves ---------- */
const IDENTITY = [["trig-thm-sin", T`Proof: sin²θ + cos²θ = 1`, "sin²θ + cos²θ = 1"], ["trig-thm-tan", T`Proof: 1 + tan²θ = sec²θ`, "1 + tan²θ = sec²θ"], ["trig-thm-cot", T`Proof: 1 + cot²θ = cosec²θ`, "1 + cot²θ = cosec²θ"]];
for (const [id, name, claim] of IDENTITY) def({
  id, chapter, name, fields: [],
  build(L, v) {
    const th = v.th || "θ", t = 0.65, a = [0, 0], c = [4 * Math.cos(t), 4 * Math.sin(t)], b = [c[0], 0], result = [claim.replace(/θ/g, th)];
    L.seg("AB", b, a, { c: "mint" }); L.seg("BC", b, c, { c: "gold" }); L.seg("AC", a, c, { c: "blue" });
    L.right("r", b, a, c); L.ang("th", a, b, c, th, { c: "coral", radius: 0.7 });
    L.pt("A", c); L.pt("B", b); L.pt("C", a);
    L.question = [T`Prove that ${result[0]}.`];
    L.chips = [T`Pythagoras theorem`];
    L.answerHead = T`Proved`;
    L.beat({ kind: "given", title: T`Given`, head: T`Given`, m: [`∠ABC = 90°, ∠C = ${th}`], w: T`Take a right angled triangle with the angle ${th} at C.`, hot: ["r", "th"] });
    L.beat({ head: T`Proof`, title: T`Pythagoras theorem`, m: "AB² + BC² = AC² … (1)", r: T`Pythagoras theorem`, w: T`AC is the hypotenuse.`, hot: ["AB", "BC", "AC"] });
    const by = { "trig-thm-sin": ["AC", "AC²", [`(AB/AC)² + (BC/AC)² = 1`, `sin ${th} = AB/AC, cos ${th} = BC/AC`]], "trig-thm-tan": ["BC", "BC²", [`(AB/BC)² + 1 = (AC/BC)²`, `tan ${th} = AB/BC, sec ${th} = AC/BC`]], "trig-thm-cot": ["AB", "AB²", [`1 + (BC/AB)² = (AC/AB)²`, `cot ${th} = BC/AB, cosec ${th} = AC/AB`]] }[id];
    L.beat({ title: T`Divide (1) by ${by[1]}`, m: by[2], w: T`Dividing every term by the same number keeps the two sides equal.`, hot: [by[0]] });
    L.beat({ title: T`Write with the ratios`, key: true, m: result, w: T`Each fraction of sides is a trigonometric ratio.`, hot: ["th"] });
    close(L, result, ["th"]);
    L.check("Pythagoras", Math.sin(t) ** 2 + Math.cos(t) ** 2, 1);
  }
});
})(this);
