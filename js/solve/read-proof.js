/* Reading rules for the proof questions. A rule first recognises the figure the question sets up,
   then tests the statement to be proved on many figures of that kind. A statement that is not true
   is called wrong; a statement the rule cannot test is left alone. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const R = node ? require("./read.js") : g.SolveReader, T = (node ? require("../i18n.js") : g.I18N).T;
const { unsure, spare } = R;

const PROVE = /\b(?:prove|show|verify)\b(?:\s+that)?\s*:?/i;
const wrong = () => ({ status: "wrong", message: T`The statement to be proved is not true for this figure. Check the question.` });
const beyond = () => ({ status: "unsupported", message: T`I cannot prove this one surely yet. Check the wording, or choose the proof under Presets.` });

/* ---------- reading the statement ---------- */
const TOKEN = /\s*(?:([A-Z]{2})(?![A-Z])|(\d+(?:\.\d+)?)|(√)|(\^\s*2)|([()])|([-+\/])|([x*·])|(a)(?![A-Za-z]))/y;
/* one side of an equation as a function of the lengths */
function parse(text) {
  const tokens = [];
  const src = text.trim();
  TOKEN.lastIndex = 0;
  while (TOKEN.lastIndex < src.length) {
    const m = TOKEN.exec(src);
    if (!m) return null;
    const kind = ["seg", "num", "root", "sq", "par", "op", "times", "a"][m.slice(1).findIndex(x => x !== undefined)];
    tokens.push([kind, m.slice(1).find(x => x !== undefined)]);
  }
  let i = 0;
  const segs = new Set();
  let letter = false;
  const peek = () => tokens[i] || ["end", ""];
  const is = (kind, value) => peek()[0] === kind && (value === undefined || peek()[1] === value);
  function primary() {
    const [kind, v] = peek();
    i++;
    if (kind === "num") return () => +v;
    if (kind === "seg") { segs.add(v); return env => env.len(v); }
    if (kind === "a") { letter = true; return env => env.a; }
    if (kind === "root") { const f = primary(); return env => Math.sqrt(f(env)); }
    if (kind === "par" && v === "(") {
      const f = sum();
      if (!is("par", ")")) throw new Error("bracket");
      i++; return f;
    }
    throw new Error("term");
  }
  function factor() {
    let f = primary();
    while (is("sq")) { i++; const g_ = f; f = env => g_(env) ** 2; }
    return f;
  }
  function term() {
    let f = factor();
    for (;;) {
      const g_ = f;
      if (is("times")) { i++; const h = factor(); f = env => g_(env) * h(env); }
      else if (is("op", "/")) { i++; const h = factor(); f = env => g_(env) / h(env); }
      else if (is("num") || is("seg") || is("a") || is("root") || is("par", "(")) { const h = factor(); f = env => g_(env) * h(env); }
      else return f;
    }
  }
  function sum() {
    let f = term();
    while (is("op", "+") || is("op", "-")) {
      const sign = tokens[i++][1] === "+" ? 1 : -1, g_ = f, h = term();
      f = env => g_(env) + sign * h(env);
    }
    return f;
  }
  try {
    const f = sum();
    return i === tokens.length ? { f, segs, letter } : null;
  } catch (e) { return null; }
}
const pretty = s => s.replace(/\^\s*2/g, "²").replace(/\s*[x*·]\s*/g, " × ").replace(/\s*=\s*/g, " = ").replace(/\s*\+\s*/g, " + ").replace(/\s*-\s*/g, " − ").replace(/√\s*/g, "√").replace(/\(\s+/g, "(").replace(/\s+\)/g, ")").replace(/\s+/g, " ").trim();

/* the equations after "prove that"; null when there are none that can all be read */
function statement(q) {
  const m = PROVE.exec(q.s);
  if (!m) return null;
  const from = m.index + m[0].length;
  /* a hint in brackets is not part of the statement; it is blanked, so that positions stay */
  const blank = x => " ".repeat(x.length);
  const rest = q.s.slice(from).replace(/[(\[]\s*(?:hint|as\s+shown|draw|note)\b[^\])]*[\])]/gi, blank).replace(/\bhint\b[\s\S]*$/i, blank);
  /* "… in parallelogram ABCD", "…, where …": what follows the statement is still to be read */
  const cut = rest.search(/(?<![A-Za-z])(?:if|where|when|in|for|given)(?![A-Za-z])/i);
  const to = cut < 0 ? q.s.length : from + cut, text = cut < 0 ? rest : rest.slice(0, cut);
  /* two results may stand side by side: their "(1)" and "(ii)" are already gone from the words */
  const parts = text.split(/\(\s*(?:\d|[ivx]{1,3})\s*\)|(?<![A-Z(])\b(?:ii|iii|iv)\s*\)|;|,|\band\b|\.(?!\d)|\n|(?<=\^2|\))\s+(?=[A-Z]{2}\s*\^\s*2\s*=)/i).map(x => x.trim()).filter(Boolean);
  const eqs = [], segs = new Set();
  let letter = false;
  for (const part of parts) {
    const sides = part.split("=").map(x => x.trim());
    if (sides.length < 2 || sides.some(x => !x)) return null;
    const read = sides.map(parse);
    if (read.some(x => !x)) return null;
    for (const s of read) { for (const n of s.segs) segs.add([...n].sort().join("")); letter = letter || s.letter; }
    eqs.push({ text: pretty(part), sides: read.map(x => x.f) });
  }
  return eqs.length ? { eqs, segs, letter, from, to } : null;
}
/* true when every equation holds on this figure */
function holds(st, points, a) {
  const env = { a, len: n => points[n[0]] && points[n[1]] ? Math.hypot(points[n[0]][0] - points[n[1]][0], points[n[0]][1] - points[n[1]][1]) : NaN };
  return st.eqs.every(e => {
    const v = e.sides.map(f => f(env));
    return v.every(x => Number.isFinite(x) && Math.abs(x - v[0]) <= 1e-7 * Math.max(1, Math.abs(v[0])));
  });
}
/* a fixed run of numbers between 0 and 1, so that a question is always judged the same way */
const dice = () => { let s = 7; return () => (s = (s * 48271) % 2147483647) / 2147483647; };
const always = (st, figure, n = 12) => { const roll = dice(); for (let i = 0; i < n; i++) { const { points, a } = figure(roll); if (!holds(st, points, a)) return false; } return true; };
/* the statement uses exactly these lengths */
const uses = (st, names) => st.segs.size === new Set(names.map(n => [...n].sort().join(""))).size && names.every(n => st.segs.has([...n].sort().join("")));
const within = (st, names) => [...st.segs].every(s => names.some(n => [...n].sort().join("") === s));
const other = (pair, x) => pair[0] === x ? pair[1] : pair[0];
const common = (x, y) => [...x].find(c_ => y.includes(c_));
const distinct = s => new Set(s).size === s.length;
/* what was used of the words */
const used = (q, st) => { q.used.push([st.from, st.to]); };
const figureName = q => q.take(/\bfig(?:ure)?\.?\s*\d+(?:\.\d+)?/i, () => {});
const claims = st => st.eqs.map(e => e.text);
const TRI = /Δ\s*([A-Z]{3})(?![A-Za-z])/;
/* the letter of the right angle, when the question gives one */
function rightAngle(q) {
  const found = q.angles.filter(a => !a.expr && a.x === 90);
  const m = q.match(/right[\s-]*angle[d]?\s+(?:is\s+)?at\s+(?:the\s+)?(?:vertex\s+|point\s+)?([A-Z])(?![A-Za-z])/);
  const names = new Set([...found.map(a => a.name.length === 3 ? a.name[1] : a.name), ...(m ? [m[1]] : [])]);
  if (names.size !== 1) return null;
  for (const a of found) a.ok = true;
  if (m) q.take(/right[\s-]*angle[d]?\s+(?:is\s+)?at\s+(?:the\s+)?(?:vertex\s+|point\s+)?[A-Z](?![A-Za-z])/i, () => {});
  return [...names][0];
}

/* ---------- PM = PN = √3 a ---------- */
const APEX_LINES = /(?<![A-Za-z])([A-Z])\s*-\s*([A-Z])(?:\s*-\s*([A-Z]))?\s*-\s*([A-Z])\s*-\s*([A-Z])(?![A-Za-z])/;
function fromFigure(q, P, M, N) {
  const figures = q.figures || [];
  const no = /\bfig(?:ure)?\.?\s*(\d+(?:\.\d+)?)/i.exec(q.s);
  let fig = no ? figures.find(f => f.no === no[1]) : null;
  if (!fig && figures.length === 1) fig = figures[0];
  if (!fig || !fig.points[P] || !fig.points[M] || !fig.points[N]) return null;
  const line = fig.lines.find(l => l.includes(M) && l.includes(N) && !l.includes(P));
  if (!line) return null;
  let path = line.slice(line.indexOf(M), line.indexOf(N) + 1);
  if (line.indexOf(M) > line.indexOf(N)) path = line.slice(line.indexOf(N), line.indexOf(M) + 1).reverse();
  const inner = path.slice(1, -1).filter(n => !n.startsWith("?"));
  if (inner.length !== 3 && inner.length !== 2) return null;
  const Q = inner[0], Rn = inner[inner.length - 1], S = inner.length === 3 ? inner[1] : null;
  const joined = n => fig.lines.some(l => l.includes(P) && l.includes(n));
  if (!joined(M) || !joined(N) || !joined(Q) || !joined(Rn)) return null;
  const d = (x, y) => Math.hypot(fig.points[x][0] - fig.points[y][0], fig.points[x][1] - fig.points[y][1]);
  const all = [d(M, Q), d(Q, Rn), d(Rn, N), d(P, Q), d(P, Rn)], mean = all.reduce((x, y) => x + y) / all.length;
  if (all.some(x => Math.abs(x - mean) > 0.14 * mean)) return null;
  q.shown = figures.indexOf(fig);
  return { Q, R: Rn, S };
}
function fromWords(q, P, M, N) {
  let chain = null;
  q.take(APEX_LINES, m => {
    const path = m.slice(1).filter(Boolean);
    if (path[0] === N && path[path.length - 1] === M) path.reverse();
    if (path[0] !== M || path[path.length - 1] !== N) return false;
    chain = path;
  });
  if (!chain) return null;
  const Q = chain[1], Rn = chain[chain.length - 2], S = chain.length === 5 ? chain[2] : null;
  const equal = new Set();
  const key = n => [...n].sort().join("");
  q.take(/((?:(?<![A-Za-z])[A-Z]{2}\s*=\s*)+)a(?![A-Za-z])/, m => { for (const n of m[1].match(/[A-Z]{2}/g)) equal.add(key(n)); });
  q.take(/(?:equilateral\s+(?:triangle\s+|Δ\s*)([A-Z]{3})|Δ\s*([A-Z]{3})\s+is\s+(?:an\s+)?equilateral(?:\s+triangle)?)(?:\s+(?:of|with|whose)\s+(?:each\s+)?sides?\s*(?:is\s+|=\s*)?a(?![A-Za-z]))?/i, m => {
    const t = m[1] || m[2];
    if ([P, Q, Rn].every(c_ => t.includes(c_))) for (const n of [P + Q, P + Rn, Q + Rn]) equal.add(key(n));
  });
  return [M + Q, Rn + N, Q + Rn, P + Q, P + Rn].every(n => equal.has(key(n))) ? { Q, R: Rn, S } : null;
}
function apex(q) {
  if (!q.has(PROVE)) return null;
  const st = statement(q);
  if (!st || !st.letter || st.segs.size !== 2) return null;
  const [x, y] = [...st.segs], P = common(x, y);
  if (!P) return null;
  let M = other(x, P), N = other(y, P);
  /* "PM = PN" names M first */
  const first = q.s.slice(st.from).match(/[A-Z]{2}/g) || [];
  if (first[0] && !first[0].includes(M)) [M, N] = [N, M];
  used(q, st);
  figureName(q);
  const shape = fromWords(q, P, M, N) || fromFigure(q, P, M, N);
  if (!shape) return unsure(T`This question needs the markings of its figure. Add the photo with the figure, or type them, for example: ${M}-Q-R-${N}, PQ = PR = QR = ${M}Q = R${N} = a.`);
  const { Q, R: Rn } = shape, S = shape.S || spare([P + M + Q + Rn + N], "S")[0];
  const points = { [M]: [0, 0], [Q]: [1, 0], [Rn]: [2, 0], [N]: [3, 0], [S]: [1.5, 0], [P]: [1.5, Math.sqrt(3) / 2] };
  if (!holds(st, points, 1)) return wrong();
  return { id: "proof-apex", values: { p: P, m: M, q: Q, s: S, r: Rn, n: N, as: claims(st) }, notes: q.shown === undefined ? [] : [T`Taken from the figure: ${M + Q} = ${Q + Rn} = ${Rn + N} = ${P + Q} = ${P + Rn} = a.`] };
}

/* ---------- squares of the diagonals and of the sides ---------- */
function parallelogram(q) {
  if (!q.has(PROVE) || !q.has(/parallelogram|rhombus|▱/i)) return null;
  const shape = q.has(/rhombus/i) && !q.has(/parallelogram|▱/i) ? "rhombus" : "parallelogram";
  const named = q.match(/□\s*([A-Z]{4})(?![A-Za-z])/) || q.match(/(?:[Pp]arallelogram|[Rr]hombus)\s+([A-Z]{4})(?![A-Za-z])/);
  const name = named && distinct(named[1]) ? named[1] : "ABCD";
  const [A, B, C, D] = name;
  const words = /sum\s+of\s+(?:the\s+)?squares?\s+of\s+(?:the\s+|its\s+|all\s+)?(?:(?:two|four|the)\s+)?(diagonals|sides)(\s+of\s+(?:a\s+|the\s+|an\s+)?(?:parallelogram|rhombus)(?:\s+[A-Z]{4})?)?\s*(?:is\s+|are\s+)?(?:equal|equals|equ[a-z]{0,2}(?:\s*1)?)(?:\s+to)?\s+(?:the\s+)?sum\s+of\s+(?:the\s+)?squares?\s+of\s+(?:its\s+|the\s+|all\s+)?(?:(?:two|four|the)\s+)?(diagonals|sides)(?:\s+of\s+(?:a\s+|the\s+|an\s+)?(?:parallelogram|rhombus)(?:\s+[A-Z]{4})?)?/i;
  const m = words.exec(q.s);
  let say = null;
  if (m) {
    if (m[1].toLowerCase() === m[3].toLowerCase() || /\b(?:find|calculate|twice|half|double)\b/i.test(q.s)) return beyond();
    q.used.push([m.index, m.index + m[0].length]);
  } else {
    const st = statement(q);
    if (!st || st.letter || !(uses(st, [A + B, B + C, C + D, A + D, A + C, B + D]) || uses(st, [A + B, B + C, A + C, B + D]))) return null;
    const figure = roll => {
      const w = 2 + 3 * roll(), x = 0.3 + 2 * roll(), h = 1 + 3 * roll(), s = Math.hypot(x, h);
      const side = shape === "rhombus" ? s : w;
      return { points: { [B]: [0, 0], [C]: [side, 0], [A]: [x, h], [D]: [x + side, h] }, a: 1 };
    };
    if (!always(st, figure)) return wrong();
    used(q, st);
    say = claims(st);
    q.take(/(?:in|for)\s+(?:a\s+|the\s+)?(?:parallelogram|rhombus)(?:\s+[A-Z]{4})?/i, () => {});
  }
  const values = { shape, a: A, b: B, c: C, d: D, o: spare([name], "O")[0] };
  if (say) values.as = say;
  return { id: "proof-parallelogram", values };
}

/* ---------- 4(BL² + CM²) = 5 BC² ---------- */
function medians(q) {
  if (!q.has(PROVE) || !q.has(/medians?/i)) return null;
  const st = statement(q), tri = q.match(TRI);
  if (!st || st.letter || st.segs.size !== 3 || !tri || !distinct(tri[1])) return null;
  const names = [...tri[1]];
  const inside = s => [...s].every(c_ => names.includes(c_));
  const hyp = [...st.segs].filter(inside), meds = [...st.segs].filter(s => !inside(s));
  if (hyp.length !== 1 || meds.length !== 2) return null;
  const A = names.find(c_ => !hyp[0].includes(c_));
  const legs = meds.map(s => ({ from: [...s].find(c_ => hyp[0].includes(c_)), mid: [...s].find(c_ => !names.includes(c_)) }));
  if (legs.some(l => !l.from || !l.mid) || legs[0].from === legs[1].from || legs[0].mid === legs[1].mid) return null;
  if (rightAngle(q) !== A) return beyond();
  const order = tri[1].replace(A, "");
  const [B, C] = order, L_ = legs.find(l => l.from === B).mid, M = legs.find(l => l.from === C).mid;
  const figure = roll => {
    const c = 1 + 4 * roll(), b = 1 + 4 * roll();
    return { points: { [A]: [0, 0], [B]: [0, c], [C]: [b, 0], [L_]: [b / 2, 0], [M]: [0, c / 2] }, a: 1 };
  };
  if (!always(st, figure)) return wrong();
  used(q, st);
  figureName(q);
  return { id: "proof-medians", values: { a: A, b: B, c: C, l: L_, m: M, as: claims(st) } };
}

/* ---------- AD ⊥ BC and DB = k CD ---------- */
function footRatio(q) {
  if (!q.has(PROVE) || !q.has(/⊥|perpendicular|altitude/i)) return null;
  const st = statement(q);
  if (!st || st.letter || st.segs.size !== 3) return null;
  used(q, st);
  const parts = [];
  q.take(/(?<![A-Za-z])([A-Z]{2})\s*=\s*(\d+)\s*(?:x\s*|\*\s*|times\s+)?([A-Z]{2})(?![A-Za-z])/, m => { parts.push([m[1], +m[2], m[3]]); });
  if (parts.length !== 1) return null;
  const [big, k, small] = parts[0], D = common(big, small);
  if (!D || k < 2 || k > 9) return null;
  const B = other(big, D), C = other(small, D);
  let A = null;
  q.take(/(?<![A-Za-z])([A-Z]{2})\s*(?:⊥|is\s+perpendicular\s+to|perpendicular\s+to)\s*([A-Z]{2})(?![A-Za-z])/, m => {
    const base = [m[1], m[2]].find(s => [...s].sort().join("") === [B, C].sort().join(""));
    const up = m[1] === base ? m[2] : m[1];
    if (base && up.includes(D)) A = other(up, D);
  });
  if (!A || !distinct(A + B + C + D) || !uses(st, [A + B, A + C, B + C])) return null;
  const figure = roll => {
    const x = 0.5 + 2 * roll(), h = 0.5 + 4 * roll();
    return { points: { [C]: [0, 0], [D]: [x, 0], [B]: [(k + 1) * x, 0], [A]: [x, h] }, a: 1 };
  };
  if (!always(st, figure)) return wrong();
  figureName(q);
  q.take(new RegExp(`(?<![A-Za-z])${B}\\s*-\\s*${D}\\s*-\\s*${C}(?![A-Za-z])`), () => {});
  return { id: "proof-foot", values: { a: A, b: B, c: C, d: D, k, as: claims(st) } };
}

/* ---------- 9 PS² = 7 PQ² ---------- */
function third(q) {
  if (!q.has(PROVE) || !q.has(/equilateral/i)) return null;
  const st = statement(q);
  if (!st || st.letter || st.segs.size !== 2) return null;
  used(q, st);
  const parts = [];
  q.take(/(?<![A-Za-z])([A-Z]{2})\s*=\s*\(?\s*1\s*\/\s*(\d)\s*\)?\s*(?:of\s+|x\s*)?([A-Z]{2})(?![A-Za-z])/, m => { parts.push([m[1], +m[2], m[3]]); });
  q.take(/(?<![A-Za-z])([A-Z]{2})\s*(?:=|is)\s*one[\s-]third\s+(?:of\s+)?([A-Z]{2})(?![A-Za-z])/, m => { parts.push([m[1], 3, m[2]]); });
  if (parts.length !== 1) return null;
  const [piece, n, base] = parts[0], Q = common(piece, base);
  if (!Q || n < 3) return null;
  const S = other(piece, Q), Rn = other(base, Q), tri = q.match(TRI);
  const P = tri && [...tri[1]].find(c_ => c_ !== Q && c_ !== Rn);
  if (!P || !tri[1].includes(Q) || !tri[1].includes(Rn) || !distinct(P + Q + Rn + S)) return null;
  const sides = [P + Q, P + Rn, Q + Rn].map(s => [...s].sort().join("")), ps = [P + S].map(s => [...s].sort().join(""))[0];
  if (!st.segs.has(ps) || ![...st.segs].some(s => sides.includes(s))) return null;
  const figure = roll => {
    const a = 1 + 5 * roll();
    return { points: { [Q]: [0, 0], [Rn]: [a, 0], [P]: [a / 2, a * Math.sqrt(3) / 2], [S]: [a / n, 0] }, a: 1 };
  };
  if (!always(st, figure)) return wrong();
  figureName(q);
  return { id: "proof-third", values: { p: P, q: Q, r: Rn, s: S, t: spare([P + Q + Rn + S], "T")[0], n, as: claims(st) } };
}

/* ---------- PQ² = 4 PM² − 3 PR² ---------- */
function midLeg(q) {
  if (!q.has(PROVE) || !q.has(/mid[\s-]?point|median/i)) return null;
  const st = statement(q);
  if (!st || st.letter || st.segs.size !== 3) return null;
  let M = null, side = null;
  const mid = q.match(/(?<![A-Za-z])([A-Z])\s+is\s+(?:the\s+|a\s+)?[Mm]id[\s-]?point\s+of\s+(?:the\s+)?(?:side\s+|seg\s+)?([A-Z]{2})(?![A-Za-z])/);
  if (mid) [, M, side] = mid;
  if (!M) return null;
  const Rn = rightAngle(q);
  if (!Rn || !side.includes(Rn)) return null;
  const Qn = other(side, Rn);
  const letters = new Set([...st.segs].join(""));
  const P = [...letters].find(c_ => c_ !== Qn && c_ !== Rn && c_ !== M);
  if (!P || !distinct(P + Qn + Rn + M) || !uses(st, [P + Qn, P + M, P + Rn])) return null;
  const figure = roll => {
    const h = 1 + 4 * roll(), w = 1 + 4 * roll();
    return { points: { [Rn]: [0, 0], [Qn]: [w, 0], [P]: [0, h], [M]: [w / 2, 0] }, a: 1 };
  };
  if (!always(st, figure)) return wrong();
  used(q, st);
  figureName(q);
  return { id: "proof-midleg", values: { p: P, q: Qn, r: Rn, m: M, as: claims(st) } };
}

/* ---------- median and perpendicular from one corner ---------- */
function medianFoot(q) {
  if (!q.has(PROVE) || !q.has(/median/i) || !q.has(/⊥|perpendicular|altitude/i)) return null;
  const st = statement(q), tri = q.match(TRI);
  if (!st || st.letter || !tri || !distinct(tri[1])) return null;
  const med = q.match(/(?<![A-Za-z])([A-Z]{2})\s+is\s+(?:a\s+|the\s+)?[Mm]edian/) || q.match(/[Mm]edian\s+([A-Z]{2})(?![A-Za-z])/);
  if (!med) return null;
  const P = [...med[1]].find(c_ => tri[1].includes(c_)), S = [...med[1]].find(c_ => !tri[1].includes(c_));
  if (!P || !S) return null;
  let [Q, Rn] = tri[1].replace(P, "");
  let Tn = null;
  q.take(/(?<![A-Za-z])([A-Z]{2})\s*(?:⊥|is\s+perpendicular\s+to|perpendicular\s+to)\s*([A-Z]{2})(?![A-Za-z])/, m => {
    const base = [m[1], m[2]].find(s => [...s].sort().join("") === [Q, Rn].sort().join(""));
    const up = m[1] === base ? m[2] : m[1];
    if (base && up.includes(P)) Tn = other(up, P);
  });
  if (!Tn || !distinct(P + Q + Rn + S + Tn)) return null;
  if (!within(st, [P + Q, P + Rn, P + S, Q + Rn, S + Tn]) || ![P + S, Q + Rn, S + Tn].every(n => st.segs.has([...n].sort().join("")))) return null;
  /* the textbook draws T between S and Q or between S and R: the statement says which */
  const figure = near => roll => {
    const half = 2 + 2 * roll(), t = half * (0.1 + 0.8 * roll()), h = 1 + 4 * roll();
    const x = near === Q ? half - t : half + t;
    return { points: { [Q]: [0, 0], [Rn]: [2 * half, 0], [S]: [half, 0], [Tn]: [x, 0], [P]: [x, h] }, a: 1 };
  };
  const near = [Q, Rn].find(n => always(st, figure(n)));
  if (!near) return wrong();
  const has = x => st.segs.has([P, x].sort().join(""));
  const far = near === Q ? Rn : Q;
  if (!has(far) && !has(near)) return null;
  used(q, st);
  figureName(q);
  const which = has(far) && has(near) ? "both" : has(far) ? "pr" : "pq";
  return { id: "proof-median-foot", values: { p: P, q: Q, r: Rn, s: S, t: Tn, which, toward: near === Q ? "q" : "r", as: claims(st) } };
}

/* ---------- a point inside a rectangle ---------- */
function rectangle(q) {
  if (!q.has(PROVE) || !q.has(/rectangle/i)) return null;
  const st = statement(q);
  if (!st || st.letter || st.segs.size !== 4) return null;
  const named = q.match(/(?:[Rr]ectangle|□)\s*([A-Z]{4})(?![A-Za-z])/);
  if (!named || !distinct(named[1])) return null;
  const name = named[1], [A, B, C, D] = name;
  const O = [...st.segs].map(s => [...s].find(c_ => !name.includes(c_))).find(Boolean);
  if (!O || !uses(st, [O + A, O + B, O + C, O + D])) return null;
  if (!q.has(/interior|inside|any\s+point|point\s+[A-Z]\s+(?:is\s+|lies\s+)?in/i)) return null;
  const figure = roll => {
    const w = 2 + 4 * roll(), h = 2 + 4 * roll();
    return { points: { [A]: [0, h], [B]: [w, h], [C]: [w, 0], [D]: [0, 0], [O]: [w * roll(), h * roll()] }, a: 1 };
  };
  if (!always(st, figure)) return wrong();
  used(q, st);
  figureName(q);
  /* the hint's line through the point: "draw seg AB ∥ side SR, A-T-B" */
  let E = null, G = null;
  q.take(new RegExp(`(?<![A-Za-z])([A-Z])\\s*-\\s*${O}\\s*-\\s*([A-Z])(?![A-Za-z])`), m => { E = m[1]; G = m[2]; });
  if (!E || !distinct(name + O + E + G)) [E, G] = spare([name + O], "A", "B");
  return { id: "proof-rectangle", values: { a: A, b: B, c: C, d: D, t: O, e: E, f: G, as: claims(st) } };
}

/* ---------- the theorems themselves ---------- */
/* the question must ask for the theorem and nothing more: after its own phrases are taken out,
   only these words and point names may remain */
const PLAIN = new Set(("a an the and also are as at be both by called can complete draw drawn each equal equals equilateral for from give given has have if in is it its let like may mid midpoint median altitude of on one or other point prove proof proved remaining respectively right angle angled show side sides square squares state sum theorem then this three times four to triangle triangles two type that the we what which with write following usual notation notations segment seg hypotenuse perpendicular vertex opposite length lengths vertices base mathematically using figure fig similar similarity concept method help").split(" "));
const names = s => { const m = s.match(TRI); return m && distinct(m[1]) ? [...m[1]] : null; };
function only(q, patterns, extra = "") {
  const more = new Set(extra.split(" "));
  let rest = q.s, found = false;
  for (const re of patterns) rest = rest.replace(new RegExp(re.source, re.flags.includes("i") ? "gi" : "g"), m => { found = true; return " "; });
  if (!found) return false;
  rest = rest.replace(/\bfig(?:ure)?\.?\s*\d+(?:\.\d+)?/gi, " ").replace(/Δ\s*[A-Z]{3}(?![A-Za-z])/g, " ").replace(/\bseg\b/gi, " ");
  if (/\d|=|√/.test(rest)) return false;
  return (rest.match(/[A-Za-z]+/g) || []).every(w => /^[A-Z]{1,4}$/.test(w) || PLAIN.has(w.toLowerCase()) || more.has(w.toLowerCase()));
}
/* the whole question has been understood */
function taken(q) {
  q.used.length = 0; q.used.push([0, q.s.length]);
  for (const f of [...q.angles, ...q.lengths, ...q.arcs]) f.ok = true;
}
const ASKED = /\b(?:prove|proof|show\s+that|verify)\b/i;
/* a theorem asked by its name or in its own words */
function named(q, id, patterns, values, extra) {
  if (!q.has(ASKED) || !only(q, patterns, extra)) return null;
  taken(q);
  return { id, values: values || {} };
}
const P_ = "(?:state\\s+and\\s+prove|prove|proof\\s+of|give\\s+the\\s+proof\\s+of)\\s+(?:that\\s+)?(?:the\\s+)?";
const SQ_OTHERS = "sum\\s+of\\s+(?:the\\s+)?squares\\s+of\\s+(?:the\\s+)?(?:(?:remaining|other)\\s+)?(?:two\\s+)?(?:(?:remaining|other)\\s+)?sides(?:\\s+(?:making|forming|containing)\\s+(?:the\\s+)?right\\s+angle)?";
const re = (s, f = "i") => new RegExp(s, f);
function theoremConverse(q) {
  const out = named(q, "thm-converse", [re(P_ + "converse\\s+of\\s+(?:the\\s+)?(?:theorem\\s+of\\s+)?pythagoras'?(?:'?s)?(?:\\s+theorem)?"),
    re("(?:in\\s+a\\s+triangle,?\\s*)?if\\s+(?:in\\s+a\\s+triangle,?\\s*)?(?:the\\s+)?square\\s+of\\s+one\\s+side(?:\\s+of\\s+a\\s+triangle)?\\s+is\\s+equal\\s+to\\s+(?:the\\s+)?" + SQ_OTHERS + ",?\\s*(?:then\\s+)?(?:the\\s+triangle|it)\\s+is\\s+(?:a\\s+)?right[\\s-]*(?:angled)?(?:\\s+triangle)?")]);
  if (out) return out;
  /* "If a, b, c are sides of a triangle and a² + b² = c², name the type of triangle" */
  const m = /(?<![A-Za-z])([a-z])\s*\^\s*2\s*\+\s*([a-z])\s*\^\s*2\s*=\s*([a-z])\s*\^\s*2/.exec(q.s);
  if (m && new Set(m.slice(1)).size === 3 && q.has(/(?:name|what(?:\s+is)?|state|which)\s+(?:is\s+)?(?:the\s+)?(?:type|kind)\s+of\s+(?:the\s+)?triangle/i) && m.slice(1).every(x => new RegExp(`(?<![A-Za-z])${x}(?![A-Za-z])`).test(q.s)) && !q.has(/\d\s*(?:cm|m)\b|[A-Z]{2}\s*=/)) {
    taken(q);
    return { id: "thm-converse", values: { ask: "name" } };
  }
  return null;
}
function theoremPythagoras(q) {
  return named(q, "thm-pythagoras", [re(P_ + "(?:theorem\\s+of\\s+pythagoras|pythagoras'?(?:'?s)?\\s+theorem)"),
    re("(?:in\\s+a\\s+right[\\s-]*angled\\s+triangle,?\\s*)?(?:the\\s+)?square\\s+of\\s+(?:the\\s+)?hypotenuse(?:\\s+of\\s+a\\s+right[\\s-]*angled\\s+triangle)?\\s+is\\s+equal\\s+to\\s+(?:the\\s+)?" + SQ_OTHERS)]);
}
function theoremApollonius(q) {
  const byName = named(q, "thm-apollonius", [re(P_ + "(?:theorem\\s+of\\s+apollonius|apollonius'?(?:'?s)?\\s+theorem)")]);
  if (byName) return byName;
  /* "In ΔABC, if M is the midpoint of side BC, then prove that AB² + AC² = 2AM² + 2BM²" */
  if (!q.has(PROVE) || q.has(/⊥|perpendicular|altitude|right|∠/i)) return null;
  const st = statement(q), tri = names(q.s);
  const mid = q.match(/(?<![A-Za-z])([A-Z])\s+is\s+(?:the\s+|a\s+)?[Mm]id[\s-]?point\s+of\s+(?:the\s+)?(?:side\s+|seg\s+)?([A-Z])([A-Z])(?![A-Za-z])/);
  if (!st || st.letter || st.segs.size !== 4 || st.eqs.length !== 1 || !tri || !mid) return null;
  const [, M, B, C] = mid, A = tri.find(c_ => c_ !== B && c_ !== C);
  if (!A || !tri.includes(B) || !tri.includes(C) || !distinct(A + B + C + M)) return null;
  const has = s => st.segs.has([...s].sort().join(""));
  if (![A + B, A + C, A + M].every(has) || !(has(B + M) || has(M + C))) return null;
  const figure = roll => {
    const w = 2 + 4 * roll(), x = -1 + 6 * roll(), h = 1 + 4 * roll();
    return { points: { [B]: [0, 0], [C]: [w, 0], [M]: [w / 2, 0], [A]: [x, h] }, a: 1 };
  };
  if (!always(st, figure)) return wrong();
  taken(q);
  return { id: "thm-apollonius", values: { a: A, b: B, c: C, m: M, d: spare([A + B + C + M], "D")[0] } };
}
/* the letters of a right angled triangle with the altitude on its hypotenuse, when the question names them */
function altitudeNames(q) {
  const tri = names(q.s), corner = rightAngle(q);
  const perp = q.match(/(?<![A-Za-z])([A-Z])([A-Z])\s*(?:⊥|is\s+perpendicular\s+to)\s*(?:seg\s+|hypotenuse\s+)?([A-Z])([A-Z])(?![A-Za-z])/) || q.match(/(?<![A-Za-z])([A-Z])([A-Z])\s+is\s+(?:the\s+|an\s+)?altitude\s+(?:on|to)\s+(?:the\s+)?(?:hypotenuse\s+)?([A-Z])([A-Z])(?![A-Za-z])/);
  if (!perp) return tri || corner ? null : {};
  let [, x, y, A, C] = perp;
  let B = corner && (x === corner || y === corner) ? corner : x;
  const D = x === B ? y : x;
  if (!distinct(A + B + C + D) || (tri && [...tri].sort().join("") !== [A, B, C].sort().join(""))) return null;
  return { a: A, b: B, c: C, d: D };
}
function theoremGeomean(q) {
  if (!q.has(ASKED)) return null;
  const phrases = [re(P_ + "(?:theorem\\s+of\\s+(?:the\\s+)?geometric\\s+mean|geometric\\s+mean\\s+theorem)"),
    re("(?:in\\s+a\\s+right[\\s-]*angled\\s+triangle,?\\s*)?(?:prove\\s+that\\s+)?(?:the\\s+)?(?:altitude|perpendicular(?:\\s+segment)?)\\s+(?:drawn\\s+)?(?:on|to)\\s+(?:the\\s+)?hypotenuse(?:\\s+from\\s+(?:the\\s+)?(?:opposite\\s+)?vertex(?:\\s+of\\s+(?:the\\s+)?right\\s+angle)?)?\\s+is\\s+(?:the\\s+)?geometric\\s+mean\\s+of\\s+(?:the\\s+)?(?:two\\s+)?(?:segments|parts)(?:\\s+(?:into|in)\\s+which\\s+(?:the\\s+)?hypotenuse\\s+is\\s+divided|\\s+of\\s+(?:the\\s+)?hypotenuse)?")];
  if (only(q, phrases)) { taken(q); return { id: "thm-geomean", values: {} }; }
  /* "∠ABC = 90°, seg BD ⊥ hypotenuse AC. Prove that BD² = AD × DC" */
  if (!q.has(PROVE) || !q.has(/⊥|perpendicular|altitude/i)) return null;
  const st = statement(q);
  if (!st || st.letter || st.segs.size !== 3 || st.eqs.length !== 1) return null;
  const n = altitudeNames(q);
  if (!n || !n.a) return null;
  if (![n.b + n.d, n.a + n.d, n.d + n.c].every(s => st.segs.has([...s].sort().join("")))) return null;
  const figure = roll => {
    const p = 1 + 3 * roll(), r = 1 + 3 * roll();
    return { points: { [n.a]: [0, 0], [n.d]: [p, 0], [n.c]: [p + r, 0], [n.b]: [p, Math.sqrt(p * r)] }, a: 1 };
  };
  if (!always(st, figure)) return wrong();
  taken(q);
  return { id: "thm-geomean", values: n };
}
/* "∠B = 90°. Prove that AC² = AB² + BC²", or the same statement rearranged */
function rightClaim(q) {
  if (!q.has(PROVE) || q.has(/median|mid[\s-]?point|⊥|perpendicular|altitude|circle|rectangle|rhombus|parallelogram|trapezium|equilateral|\bfind\b|\bhence\b/i)) return null;
  const st = statement(q);
  if (!st || st.letter || st.segs.size !== 3 || st.eqs.length !== 1) return null;
  const tri = names(q.s), letters = [...new Set([...st.segs].join(""))];
  if (letters.length !== 3 || (tri && [...tri].sort().join("") !== [...letters].sort().join(""))) return null;
  const B = rightAngle(q);
  if (!B || !letters.includes(B)) return null;
  const [A, C] = (tri || letters.slice().sort()).filter(x => x !== B);
  const figure = roll => ({ points: { [B]: [0, 0], [A]: [0, 1 + 5 * roll()], [C]: [1 + 5 * roll(), 0] }, a: 1 });
  if (!always(st, figure)) return wrong();
  used(q, st);
  return { id: "thm-pythagoras", values: { a: A, b: B, c: C, d: spare([A + B + C], "D")[0], as: claims(st) } };
}
/* "Prove that ΔADB ~ ΔABC" for the altitude on the hypotenuse */
function similarClaim(q) {
  const claimed = [...q.s.matchAll(/Δ\s*([A-Z]{3})\s*~\s*Δ\s*([A-Z]{3})/g)];
  if (!claimed.length || !q.has(PROVE) || !q.has(/⊥|perpendicular|altitude/i) || q.has(/\bfind\b|\bhence\b/i)) return null;
  const n = altitudeNames(q);
  if (!n || !n.a || /\d/.test(q.s.replace(/90\s*°/g, ""))) return null;
  const P = { [n.a]: [0, 0], [n.d]: [2.34, 0], [n.c]: [6.5, 0], [n.b]: [2.34, 3.12] };
  const at = (t, i) => { const [v, x, y] = [t[i], t[(i + 1) % 3], t[(i + 2) % 3]].map(c_ => P[c_]); return Math.atan2(Math.abs((x[0] - v[0]) * (y[1] - v[1]) - (x[1] - v[1]) * (y[0] - v[0])), (x[0] - v[0]) * (y[0] - v[0]) + (x[1] - v[1]) * (y[1] - v[1])); };
  for (const [, one, two] of claimed) {
    if (![...one + two].every(c_ => P[c_]) || !distinct(one) || !distinct(two)) return null;
    if ([0, 1, 2].some(i => Math.abs(at(one, i) - at(two, i)) > 1e-6)) return wrong();
  }
  taken(q);
  return { id: "thm-similar", values: n };
}
function theoremSimilar(q) {
  const out = named(q, "thm-similar", [re("(?:in\\s+a\\s+right[\\s-]*angled\\s+triangle,?\\s*)?(?:prove\\s+that,?\\s*)?(?:if\\s+)?(?:the\\s+)?altitude\\s+is\\s+drawn\\s+(?:on|to)\\s+(?:the\\s+)?hypotenuse,?\\s*(?:then\\s+)?(?:prove\\s+that\\s+)?(?:the\\s+)?(?:two\\s+)?(?:smaller\\s+)?triangles\\s+(?:so\\s+)?(?:formed\\s+)?are\\s+similar\\s+to\\s+(?:the\\s+)?(?:original|given|whole)\\s+triangle\\s+and(?:\\s+also)?\\s+(?:similar\\s+)?to\\s+(?:each\\s+other|one\\s+another)"),
    re(P_ + "(?:theorem\\s+of\\s+)?similarity\\s+(?:theorem\\s+)?of\\s+right[\\s-]*angled\\s+triangles(?:\\s+theorem)?")]);
  return out;
}
function theorem30(q) {
  const T30 = "30\\s*°?\\s*-\\s*60\\s*°?\\s*-\\s*90\\s*°?";
  return named(q, "thm-30", [re(P_ + T30 + "(?:\\s+triangle)?(?:'s)?\\s+theorem"),
    re("(?:if\\s+)?(?:the\\s+)?(?:acute\\s+)?angles\\s+of\\s+a\\s+(?:right[\\s-]*angled\\s+)?triangle\\s+(?:are|measure)\\s+30\\s*°\\s*(?:and|,)\\s*60\\s*°(?:\\s*(?:and|,)\\s*90\\s*°)?"),
    re("(?:then\\s+)?(?:prove\\s+that\\s+)?(?:the\\s+)?(?:length\\s+of\\s+(?:the\\s+)?)?side\\s+opposite\\s+(?:to\\s+)?(?:the\\s+)?(?:angle\\s+(?:of\\s+)?)?30\\s*°(?:\\s+angle)?\\s+is\\s+(?:half|1\\s*/\\s*2\\s*(?:of|times))(?:\\s+of)?\\s+(?:the\\s+)?hypotenuse"),
    re("(?:(?:and\\s+)?(?:the\\s+)?(?:length\\s+of\\s+(?:the\\s+)?)?side\\s+opposite\\s+(?:to\\s+)?(?:the\\s+)?(?:angle\\s+(?:of\\s+)?)?60\\s*°(?:\\s+angle)?\\s+is\\s+√\\s*3\\s*/\\s*2\\s*(?:times|of|x)\\s+(?:the\\s+)?hypotenuse)")]);
}
function theorem45(q) {
  const T45 = "45\\s*°?\\s*-\\s*45\\s*°?\\s*-\\s*90\\s*°?";
  return named(q, "thm-45", [re(P_ + T45 + "(?:\\s+triangle)?(?:'s)?\\s+theorem"),
    re("(?:prove\\s+that\\s+)?if\\s+(?:the\\s+)?(?:measures\\s+of\\s+)?(?:the\\s+)?angles\\s+of\\s+a\\s+triangle\\s+are\\s+45\\s*°\\s*,\\s*45\\s*°\\s*(?:and|,)\\s*90\\s*°,?\\s*(?:then\\s+)?(?:prove\\s+that\\s+)?(?:the\\s+length\\s+of\\s+)?each\\s+(?:of\\s+)?(?:the\\s+)?perpendicular\\s+sides?\\s+is\\s+(?:\\(\\s*)?1\\s*/\\s*√\\s*2(?:\\s*\\))?\\s*(?:times|of|x)\\s*(?:the\\s+)?hypotenuse")]);
}
function theoremEquilateral(q) {
  if (!q.has(ASKED) || !q.has(/equilateral/i)) return null;
  const phrases = [re("(?:prove\\s+that\\s+)?(?:three|3)\\s+times\\s+(?:the\\s+)?square\\s+of\\s+(?:the\\s+|a\\s+|any\\s+|one\\s+|its\\s+)?side(?:\\s+of\\s+(?:an?\\s+)?equilateral\\s+triangle)?\\s+is\\s+equal\\s+to\\s+(?:four|4)\\s+times\\s+(?:the\\s+)?square\\s+of\\s+(?:its\\s+|the\\s+|one\\s+of\\s+(?:its\\s+|the\\s+))?(?:altitudes?|height)")];
  if (only(q, phrases)) { taken(q); return { id: "thm-equilateral", values: {} }; }
  if (!q.has(PROVE)) return null;
  const st = statement(q), tri = names(q.s);
  const alt = q.match(/(?<![A-Za-z])([A-Z])([A-Z])\s+is\s+(?:an?\s+|the\s+)?altitude/) || q.match(/altitude\s+([A-Z])([A-Z])(?![A-Za-z])/) || q.match(/(?<![A-Za-z])([A-Z])([A-Z])\s*(?:⊥|is\s+perpendicular\s+to)\s*(?:side\s+|seg\s+)?[A-Z]{2}(?![A-Za-z])/);
  if (!st || st.letter || st.segs.size !== 2 || !tri || !alt) return null;
  const A = tri.includes(alt[1]) ? alt[1] : alt[2], D = A === alt[1] ? alt[2] : alt[1];
  if (!tri.includes(A) || tri.includes(D)) return null;
  const [B, C] = tri.filter(c_ => c_ !== A);
  const has = s => st.segs.has([...s].sort().join(""));
  if (!has(A + D) || ![A + B, B + C, A + C].some(has)) return null;
  const figure = roll => {
    const s = 1 + 5 * roll();
    return { points: { [B]: [0, 0], [C]: [s, 0], [D]: [s / 2, 0], [A]: [s / 2, s * Math.sqrt(3) / 2] }, a: 1 };
  };
  if (!always(st, figure)) return wrong();
  taken(q);
  return { id: "thm-equilateral", values: { a: A, b: B, c: C, d: D } };
}

/* ---------- the theorems of the Similarity chapter, by name, in their own words, or with letters ---------- */
const SIM_WORDS = "proportion proportionality basic converse theorem line lines parallel intersect intersects intersecting distinct points point divides divided ratio same";
const BPT_NAME = "(?:theorem\\s+of\\s+)?(?:the\\s+)?basic\\s+proportionality(?:\\s+theorem)?";
function theoremBptConverse(q) {
  return named(q, "thm-bpt-converse", [re(P_ + "(?:the\\s+)?converse\\s+of\\s+(?:the\\s+)?" + BPT_NAME),
    re("(?:prove\\s+that,?\\s*)?(?:if\\s+)?a\\s+line\\s+divides\\s+(?:any\\s+)?two\\s+sides\\s+of\\s+a\\s+triangle\\s+(?:in\\s+the\\s+same\\s+(?:ratio|proportion)|proportionally),?\\s*(?:then\\s+)?(?:prove\\s+that\\s+)?(?:the\\s+line|it)\\s+is\\s+parallel\\s+to\\s+(?:the\\s+)?third\\s+side")], {}, SIM_WORDS);
}
function theoremBpt(q) {
  return named(q, "thm-bpt", [re(P_ + BPT_NAME),
    re("(?:prove\\s+that,?\\s*)?(?:if\\s+)?a\\s+line\\s+(?:drawn\\s+)?parallel\\s+to\\s+(?:a|one)\\s+side\\s+of\\s+a\\s+triangle,?\\s*(?:and\\s+)?(?:intersects|intersecting|cuts)\\s+(?:the\\s+)?(?:remaining|other)\\s+(?:two\\s+)?sides(?:\\s+in\\s+(?:two\\s+)?distinct\\s+points)?,?\\s*(?:then\\s+)?(?:prove\\s+that\\s+)?(?:the\\s+line\\s+|it\\s+)?divides\\s+(?:those\\s+|these\\s+|the\\s+)?(?:two\\s+)?(?:other\\s+)?sides\\s+(?:in\\s+(?:the\\s+same\\s+(?:ratio|proportion)|proportion)|proportionally)")], {}, SIM_WORDS);
}
function theoremBisector(q) {
  return named(q, "thm-bisector", [re(P_ + "(?:theorem\\s+of\\s+(?:an?\\s+)?(?:interior\\s+)?angle\\s+bisectors?(?:\\s+of\\s+a\\s+triangle)?|(?:interior\\s+)?angle\\s+bisector\\s+theorem|property\\s+of\\s+(?:an?\\s+)?angle\\s+bisector(?:\\s+of\\s+a\\s+triangle)?)"),
    re("(?:prove\\s+that,?\\s*)?(?:in\\s+a\\s+triangle,?\\s*)?(?:the\\s+)?(?:angle\\s+bisector|bisector\\s+of\\s+an\\s+angle)(?:\\s+of\\s+a\\s+triangle)?\\s+divides\\s+the\\s+(?:side\\s+opposite\\s+(?:to\\s+)?(?:it|the\\s+angle)|opposite\\s+side)\\s+in\\s+the\\s+(?:same\\s+)?ratio\\s+(?:of|as)\\s+(?:the\\s+)?(?:(?:lengths?\\s+of\\s+)?(?:the\\s+)?)?(?:remaining|other)\\s+(?:two\\s+)?sides")]);
}
function theoremParallelLines(q) {
  return named(q, "thm-parallel-lines", [re(P_ + "property\\s+of\\s+(?:three\\s+)?parallel\\s+lines\\s+and\\s+(?:their\\s+|the\\s+)?transversals?"),
    re("(?:prove\\s+that,?\\s*)?(?:the\\s+)?ratio\\s+of\\s+(?:the\\s+)?intercepts\\s+made\\s+on\\s+a\\s+transversal\\s+by\\s+three\\s+parallel\\s+lines\\s+is\\s+equal\\s+to\\s+(?:the\\s+)?ratio\\s+of\\s+(?:the\\s+)?corresponding\\s+intercepts\\s+made\\s+on\\s+any\\s+other\\s+transversal(?:\\s+by\\s+the\\s+same\\s+(?:three\\s+)?(?:parallel\\s+)?lines)?")]);
}
function theoremAreas(q) {
  return named(q, "thm-areas", [re(P_ + "theorem\\s+(?:of|on)\\s+(?:the\\s+)?areas\\s+of\\s+(?:two\\s+)?similar\\s+triangles"),
    re("(?:prove\\s+that,?\\s*)?(?:when\\s+two\\s+triangles\\s+are\\s+similar,?\\s*)?(?:then\\s+)?(?:prove\\s+that\\s+)?(?:the\\s+)?ratio\\s+of\\s+(?:the\\s+)?areas\\s+of\\s+(?:those\\s+|two\\s+similar\\s+|similar\\s+|the\\s+)?(?:triangles\\s+)?is\\s+(?:equal\\s+to\\s+)?(?:the\\s+)?(?:ratio\\s+of\\s+(?:the\\s+)?)?squares\\s+of\\s+(?:their\\s+|the\\s+)?corresponding\\s+sides"),
    re("(?:prove\\s+that\\s+)?(?:the\\s+)?areas\\s+of\\s+(?:two\\s+)?similar\\s+triangles\\s+are\\s+(?:in\\s+the\\s+ratio\\s+of|proportional\\s+to)\\s+(?:the\\s+)?squares\\s+of\\s+(?:their\\s+|the\\s+)?corresponding\\s+sides")]);
}
const PARALLEL = "(?:\\|\\||∥|(?:is\\s+)?parallel\\s+to)";
const same = (x, y) => [...x].sort().join("") === [...y].sort().join("");
/* "DE ∥ BC … prove that AD/DB = AE/EC" */
function bptClaim(q) {
  if (!q.has(PROVE) || !q.has(new RegExp(PARALLEL, "i")) || q.has(/~|∠|\bbisect|\bfind\b|\bhence\b|median|mid[\s-]?point|trapezium|circle|\bA\s*\(/i)) return null;
  const st = statement(q), tri = names(q.s);
  if (!st || st.letter || st.segs.size !== 4 || st.eqs.length !== 1 || !tri) return null;
  const sides = [...q.s.slice(0, st.from).matchAll(new RegExp(`(?<![A-Za-z])([A-Z]{2})\\s*${PARALLEL}\\s*(?:the\\s+)?(?:side\\s+|seg\\s+)?([A-Z]{2})(?![A-Za-z])`, "g"))];
  let line = null, base = null;
  if (sides.length === 1) {
    const [, x, y] = sides[0];
    if ([...y].every(c_ => tri.includes(c_))) { line = [...x]; base = y; } else if ([...x].every(c_ => tri.includes(c_))) { line = [...y]; base = x; }
  } else {
    /* "line l ∥ side BC and it intersects AB and AC at P and Q" */
    const l = q.match(new RegExp(`line\\s+[a-z]\\s*${PARALLEL}\\s*(?:the\\s+)?(?:side\\s+|seg\\s+)?([A-Z]{2})(?![A-Za-z])`));
    const at = q.s.match(/(?<![A-Za-z])(?:at|in)\s+(?:the\s+)?(?:points?\s+)?([A-Z])\s*(?:and|,)\s*([A-Z])(?![A-Za-z])/);
    if (l && at) { base = l[1]; line = [at[1], at[2]]; }
  }
  if (!line || !base || !distinct(base) || ![...base].every(c_ => tri.includes(c_))) return null;
  const A = tri.find(c_ => !base.includes(c_)), [B, C] = tri.filter(c_ => c_ !== A);
  if (!A || !distinct(A + B + C + line.join(""))) return null;
  /* which of the two points is on which side: the one the statement is true for */
  const figure = (P, Q) => roll => {
    const k = 0.2 + 0.6 * roll(), top = [-1 + 6 * roll(), 2 + 3 * roll()], w = 3 + 3 * roll();
    const along = end => [top[0] + (end[0] - top[0]) * k, top[1] + (end[1] - top[1]) * k];
    return { points: { [A]: top, [B]: [0, 0], [C]: [w, 0], [P]: along([0, 0]), [Q]: along([w, 0]) }, a: 1 };
  };
  const fits = [[line[0], line[1]], [line[1], line[0]]].filter(([P, Q]) => always(st, figure(P, Q)));
  if (!fits.length) return wrong();
  const [P, Q] = fits[0];
  /* only the statement of the theorem itself (either way up) is taken as this proof */
  const direct = [[A + P, P + B, A + Q, Q + C], [P + B, A + P, Q + C, A + Q]];
  const terms = [...q.s.slice(st.from, st.to).matchAll(/[A-Z]{2}/g)].map(m => m[0]);
  const written = terms.length === 4 && direct.some(d => d.every((x, i) => same(x, terms[i])) || [d[2], d[3], d[0], d[1]].every((x, i) => same(x, terms[i])));
  if (!written) return null;
  taken(q);
  return { id: "thm-bpt", values: { a: A, b: B, c: C, p: P, q: Q, lettered: true, tri: q.s.match(TRI)[1], as: claims(st)[0] } };
}
/* "seg AD bisects ∠BAC … prove that BD/DC = AB/AC" */
function bisectorClaim(q) {
  if (!q.has(PROVE) || !q.has(/bisect/i) || q.has(/~|\bfind\b|\bhence\b|median|mid[\s-]?point|circle|perpendicular|⊥|\bA\s*\(/i)) return null;
  const st = statement(q), tri = names(q.s);
  if (!st || st.letter || st.segs.size !== 4 || st.eqs.length !== 1 || !tri) return null;
  const head = q.s.slice(0, st.from);
  const m = head.match(/(?<![A-Za-z])([A-Z])([A-Z])\s+(?:is\s+(?:the\s+|an?\s+)?(?:angle\s+)?bisector\s+of|bisects)\s+(?:the\s+)?(?:∠|angle\s+)\s*([A-Z]{1,3})(?![A-Za-z])/i);
  if (!m) return null;
  const [, V, E, angle] = m, at = angle.length === 3 ? angle[1] : angle;
  if (at !== V || !tri.includes(V) || tri.includes(E)) return null;
  const [A, B] = tri.filter(c_ => c_ !== V);
  const figure = roll => {
    const a = [0, 0], b = [3 + 3 * roll(), 0], c_ = [-1 + 6 * roll(), 1.5 + 3 * roll()];
    const va = Math.hypot(c_[0] - a[0], c_[1] - a[1]), vb = Math.hypot(c_[0] - b[0], c_[1] - b[1]);
    return { points: { [A]: a, [B]: b, [V]: c_, [E]: [b[0] * va / (va + vb), 0] }, a: 1 };
  };
  if (!always(st, figure)) return wrong();
  const terms = [...q.s.slice(st.from, st.to).matchAll(/[A-Z]{2}/g)].map(x => x[0]);
  const forms = [[A, B], [B, A]].flatMap(([x, y]) => [[x + E, E + y, V + x, V + y], [V + x, V + y, x + E, E + y]]);
  if (terms.length !== 4 || !forms.some(f => f.every((x, i) => same(x, terms[i])))) return null;
  /* the proof is written from the end the question starts with */
  const start = forms.find(f => f.every((x, i) => same(x, terms[i])))[0];
  const near = start.includes(E) ? [...start].find(c_ => c_ !== E) : [...start].find(c_ => c_ !== V);
  taken(q);
  return { id: "thm-bisector", values: { c: V, a: near, b: near === A ? B : A, e: E, d: spare([A + B + V + E], "D")[0], lettered: true, tri: tri.join(""), as: claims(st)[0] } };
}
/* "ΔABC ~ ΔPQR. Prove that A(ΔABC)/A(ΔPQR) = AB²/PQ²" */
function areasClaim(q) {
  if (!q.has(PROVE)) return null;
  const pair = q.match(/Δ\s*([A-Z]{3})\s*~\s*Δ\s*([A-Z]{3})(?![A-Za-z])/);
  const claim = q.match(/A\s*\(\s*Δ?\s*([A-Z]{3})\s*\)\s*\/\s*A\s*\(\s*Δ?\s*([A-Z]{3})\s*\)\s*=\s*([A-Z]{2})\s*\^\s*2\s*\/\s*([A-Z]{2})\s*\^\s*2((?:\s*=\s*[A-Z]{2}\s*\^\s*2\s*\/\s*[A-Z]{2}\s*\^\s*2)*)\s*\.?\s*$/);
  if (!pair || !claim || q.has(/\bfind\b|\bhence\b|median|altitude|bisector/i)) return null;
  const [, one, two] = pair;
  if (!distinct(one + two) || claim[1] !== one || claim[2] !== two) return null;
  const ratios = [[claim[3], claim[4]], ...[...claim[5].matchAll(/([A-Z]{2})\s*\^\s*2\s*\/\s*([A-Z]{2})/g)].map(m => [m[1], m[2]])];
  /* corresponding sides join the letters standing in the same places */
  const place = (s, t) => [...s].map(c_ => t.indexOf(c_)).sort().join("");
  for (const [x, y] of ratios) {
    if (![...x].every(c_ => one.includes(c_)) || ![...y].every(c_ => two.includes(c_))) return null;
    if (place(x, one) !== place(y, two)) return wrong();
  }
  taken(q);
  return { id: "thm-areas", values: { a: one[0], b: one[1], c: one[2], p: two[0], q: two[1], r: two[2], d: spare([one + two], "D", "S")[0], s: spare([one + two], "D", "S")[1], lettered: true, first: ratios[0] } };
}

const rules = [theoremBptConverse, theoremBpt, theoremBisector, theoremParallelLines, theoremAreas, areasClaim, bptClaim, bisectorClaim, theoremConverse, theoremPythagoras, theoremApollonius, theoremGeomean, theoremSimilar, similarClaim, rightClaim, theorem30, theorem45, theoremEquilateral, apex, parallelogram, medians, footRatio, third, midLeg, medianFoot, rectangle];
/* a rule that did not take the question must not leave its marks on it */
R.RULES.push(...rules.map(rule => Object.assign(q => {
  const marks = q.used.length, angles = q.angles.map(a => a.ok), shown = q.shown;
  const out = rule(q);
  if (!out) { q.used.length = marks; q.angles.forEach((a, i) => { a.ok = angles[i]; }); q.shown = shown; }
  return out;
}, { proofs: true })));
/* used by the tests */
R.statement = statement;
})(this);
