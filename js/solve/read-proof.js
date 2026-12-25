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
let unseen = false;
function holds(st, points, a) {
  const env = { a, len: n => points[n[0]] && points[n[1]] ? Math.hypot(points[n[0]][0] - points[n[1]][0], points[n[0]][1] - points[n[1]][1]) : (unseen = true, NaN) };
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
  if (!chain) q.take(/(?<![A-Za-z])([A-Z])\s+and\s+([A-Z])\s+are\s+(?:two\s+)?(?:the\s+)?points\s+on\s+(?:seg\s+|side\s+)?([A-Z]{2})(?![A-Za-z])/, m => {
    const [, x, y, side] = m;
    if (side.split("").sort().join("") !== [M, N].sort().join("")) return false;
    /* the one that makes an equal length with M comes first */
    const first = new RegExp(`(?<![A-Za-z])(?:${M}${x}|${x}${M})\\s*=`).test(q.s) ? x : new RegExp(`(?<![A-Za-z])(?:${M}${y}|${y}${M})\\s*=`).test(q.s) ? y : null;
    if (!first) return false;
    chain = [M, first, first === x ? y : x, N];
  });
  /* "side QR is extended both ways to M and N" */
  if (!chain) q.take(/(?:side\s+|seg\s+)?(?<![A-Za-z])([A-Z])([A-Z])\s+is\s+(?:extended|produced)\s+(?:on\s+)?both\s+(?:the\s+)?(?:ways|sides|directions)\s+(?:up\s*)?to\s+(?:the\s+)?(?:points\s+)?([A-Z])\s+and\s+([A-Z])(?![A-Za-z])/, m => {
    const [, x, y, one, two] = m;
    if ([one, two].sort().join("") !== [M, N].sort().join("")) return false;
    const next = e => new RegExp(`(?<![A-Za-z])(?:${M}${e}|${e}${M})\\s*=`).test(q.s);
    const first = next(x) ? x : next(y) ? y : null;
    if (!first) return false;
    chain = [M, first, first === x ? y : x, N];
  });
  if (!chain) return null;
  const Q = chain[1], Rn = chain[chain.length - 2], S = chain.length === 5 ? chain[2] : null;
  const equal = new Set();
  const key = n => [...n].sort().join("");
  q.take(/((?:(?<![A-Za-z])[A-Z]{2}\s*=\s*)+)a(?![A-Za-z])/, m => { for (const n of m[1].match(/[A-Z]{2}/g)) equal.add(key(n)); });
  q.take(/(?:equilateral\s+(?:triangle\s+|Δ\s*)([A-Z]{3})|Δ\s*([A-Z]{3})\s+is\s+(?:an\s+)?equilateral(?:\s+triangle)?)(?:\s+(?:of|with|whose)\s+(?:each\s+)?sides?(?:\s+length)?\s*(?:is\s+|=\s*)?a(?![A-Za-z]))?/i, m => {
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

/* ---------- more proofs of the Similarity chapter ----------
   Each rule asks for every clause of its question, and then nothing but plain words may be left,
   so that a question with one more condition is never answered as if it were not there. */
const LINK = new Set("a an and the in of is are on to at it its then that prove show verify if such which also given following figure fig point points side sides seg segment line lines ray rays triangle quadrilateral trapezium parallelogram square intersect intersects intersecting other each both diagonal diagonals meet meets find where with be respectively has have as shown so hence bisector bisectors bisect bisects angle angles median interior inside joined vertex vertices corners".split(" "));
/* the first match whose names are all capital letters */
function capital(src, text) {
  const all = new RegExp(src, "gi");
  let m;
  while ((m = all.exec(text))) {
    if (m.slice(1).every(x => x === undefined || x === x.toUpperCase())) return m;
    all.lastIndex = m.index + 1;
  }
  return null;
}
/* the clauses a question must have (each once) and may have; null when one is missing */
function clauses(q, must, may = []) {
  let rest = q.s.replace(/\bfig(?:ure)?\.?\s*\d+(?:\.\d+)?/gi, " ");
  const found = [];
  for (const src of must) {
    const m = capital(src, rest);
    if (!m) return null;
    found.push(m);
    rest = rest.slice(0, m.index) + " ; " + rest.slice(m.index + m[0].length);
  }
  for (const src of may) {
    let m;
    while ((m = capital(src, rest))) rest = rest.slice(0, m.index) + " ; " + rest.slice(m.index + m[0].length);
  }
  if (/\d|=|√|∠|~|⊥|≅|□|▭|▱|Δ|\^/.test(rest)) return null;
  return (rest.match(/[A-Za-z]+/g) || []).every(w => LINK.has(w.toLowerCase())) ? found : null;
}
const N1 = "([A-Z])", N2 = "([A-Z]{2})", N3 = "([A-Z]{3})", N4 = "([A-Z]{4})";
const PAR = "(?:parallel to|parallel)";
const SQ = "(?:□|▭|▱)\\s*";
const AND = "\\s*(?:,|and)?\\s*";
const PV = "(?:prove|show|verify)(?:\\s+that)?\\s*,?\\s*";
const set = s => [...s].sort().join("");
const isSeg = (x, y) => set(x) === set(y);
/* the angle written with three letters, whichever end comes first */
const isAngle = (t, a, v, b) => t[1] === v && isSeg(t[0] + t[2], a + b);
const isTri = (t, names_) => set(t) === set(names_);
/* "ΔXYZ ~ ΔUVW" when the letters of each match in the given order of corresponding corners */
function similarAs(one, two, first, second) {
  if (!isTri(one, first) || !isTri(two, second)) return false;
  return [...one].every((c_, i) => second[first.indexOf(c_)] === two[i]);
}
/* every place the question states for a point ("B-P-C", "D is a point on side BC") agrees with the figure */
function placed(q, sides) {
  const stated = [...q.s.matchAll(/(?<![A-Za-z])([A-Z])\s*-\s*([A-Z])\s*-\s*([A-Z])(?![A-Za-z])/g)].map(m => [m[2], m[1] + m[3]])
    .concat([...q.s.matchAll(/(?<![A-Za-z])([A-Z])\s+(?:is\s+)?(?:a\s+)?(?:point\s+)?(?:is\s+)?on\s+([A-Z]{2})(?![A-Za-z])/g)].map(m => [m[1], m[2]]));
  return stated.every(([point, side]) => sides[point] && isSeg(sides[point], side));
}
/* the triangles the question names are all this one */
const oneTriangle = (q, tri) => [...q.s.matchAll(/Δ\s*([A-Z]{3})(?![A-Za-z])/g)].every(m => isTri(m[1], tri));
const tidy = q => q.take(/\bfig(?:ure)?\.?\s*\d+(?:\.\d+)?/i, () => {});
const proofOk = (q, id, values) => { tidy(q); taken(q); return { id, values }; };

function proofAltitudes(q) {
  if (!q.has(ASKED) || !q.has(/⊥|perpendicular|altitude/i)) return null;
  const perp = `${N2}\\s*(?:⊥|is\\s+perpendicular\\s+to)\\s*${N2}`;
  const pair = `${PV}Δ\\s*${N3}\\s*(?:~\\s*Δ\\s*${N3}|and\\s+Δ\\s*${N3}\\s+are\\s+similar)`;
  const more = [`[A-Z]\\s*-\\s*[A-Z]\\s*-\\s*[A-Z]`, `${N2}\\s*=\\s*\\d+(?:\\.\\d+)?(?:\\s*cm)?`, `find\\s+${N2}`];
  const f = clauses(q, [perp, perp, pair, `Δ\\s*${N3}`], more) || clauses(q, [perp, perp, pair], more);
  if (!f) return null;
  const [h1, h2, claim] = f;
  const [AP, BC] = [h1[1], h1[2]], [BQ, AC] = [h2[1], h2[2]];
  /* "BP ⊥ AC, CQ ⊥ AB": the two corners the heights start from, and the corner both sides share */
  const third = common(BC, AC), feet = [[AP, BC], [BQ, AC]].map(([h, side]) => [...h].find(c_ => !side.includes(c_)));
  const tri = f[3] ? f[3][1] : [...AP].find(c_ => AC.includes(c_)) + [...BQ].find(c_ => BC.includes(c_)) + third;
  if (tri.length !== 3 || !distinct(tri) || (!f[3] && (!third || feet.some(x => !x)))) return null;
  /* the two heights: from a corner of the triangle to the side facing it */
  const end = (h, side) => { const from = [...h].filter(c_ => tri.includes(c_) && !side.includes(c_)); return from.length === 1 && [...side].every(c_ => tri.includes(c_)) && !tri.includes(h.replace(from[0], "")) ? [from[0], h.replace(from[0], "")] : null; };
  const a = end(AP, BC), b = end(BQ, AC);
  if (!a || !b) return null;
  const [A, P] = a, [B, Qn] = b, C = [...tri].find(c_ => c_ !== A && c_ !== B);
  if (!C || A === B || P === Qn || !isSeg(BC, B + C) || !isSeg(AC, A + C) || !placed(q, { [P]: B + C, [Qn]: A + C })) return null;
  const one = claim[1], two = claim[2] || claim[3];
  if (!similarAs(one, two, C + P + A, C + Qn + B) && !similarAs(one, two, C + Qn + B, C + P + A)) return isTri(one, C + P + A) && isTri(two, C + Qn + B) || isTri(one, C + Qn + B) && isTri(two, C + P + A) ? wrong() : null;
  const values = { a: A, b: B, c: C, p: P, q: Qn, as: `Δ${one} ~ Δ${two}`, calc: "no" };
  const ap = q.seg(A, P), bq = q.seg(B, Qn), bc = q.seg(B, C);
  const asked = q.s.match(/\bfind\s+([A-Z]{2})(?![A-Za-z])/i);
  if (asked) {
    if (!isSeg(asked[1], A + C) || !ap || !bq || !bc) return unsure(T`To find ${A + C}, the question needs the lengths of ${A + P}, ${B + Qn} and ${B + C}.`);
    Object.assign(values, { calc: "yes", ap: ap.x, bq: bq.x, bc: bc.x });
  } else if (q.lengths.length) return null;
  return proofOk(q, "proof-altitudes", values);
}

function proofDiagonalsTimes(q) {
  if (!q.has(PROVE) || !q.has(/trapezium/i)) return null;
  const f = clauses(q, [`trapezium\\s+(?:${SQ})?${N4}`, `${N2}\\s*${PAR}\\s*${N2}`,
    `${N2}\\s*=\\s*(\\d+(?:\\.\\d+)?)\\s*[x*]?\\s*${N2}`, `${N2}\\s*=\\s*(\\d+(?:\\.\\d+)?)\\s*[x*]?\\s*${N2}`,
    `${PV}${N2}\\s*=\\s*(\\d+(?:\\.\\d+)?)\\s*[x*]?\\s*${N2}`],
  [`diagonals?\\s+${N2}\\s*(?:and|,)\\s*(?:diagonal\\s+)?${N2}`, `(?:at|in)\\s+(?:the\\s+)?(?:point\\s+)?[A-Z](?![A-Za-z])`]);
  if (!f) return null;
  /* the claim has the longest form, so it was matched last; the two ratios are the earlier ones */
  const name = f[0][1], par = [f[1][1], f[1][2]], r1 = f[2], r2 = f[3], claim = f[4];
  if (!distinct(name)) return null;
  const [P, Qn, R_, S_] = name;
  if (!par.every(x => isSeg(x, P + Qn) || isSeg(x, R_ + S_)) || isSeg(par[0], par[1])) return null;
  const k = +r1[2];
  if (+r2[2] !== k || !(k > 1)) return null;
  const A = common(r1[1], r1[3]), A2 = common(r2[1], r2[3]);
  if (!A || A !== A2 || name.includes(A)) return null;
  const ends = [other(r1[1], A), other(r1[3], A), other(r2[1], A), other(r2[3], A)];
  /* AR = k AP and AS = k AQ: R faces P, S faces Q */
  const [r, p, s, qq] = ends;
  if (set(r + p + s + qq) !== set(name) || !isSeg(r + p, P + R_) && !isSeg(r + p, Qn + S_)) return null;
  if (!isSeg(r + s, R_ + S_) || !isSeg(p + qq, P + Qn)) return isSeg(r + s, P + Qn) && isSeg(p + qq, R_ + S_) ? wrong() : null;
  const said = q.s.match(/diagonals?\s+([A-Z]{2})\s*(?:and|,)\s*(?:diagonal\s+)?([A-Z]{2})(?![A-Za-z])/i);
  if (said && ![said[1], said[2]].map(set).sort().every((d, i) => d === [set(P + R_), set(Qn + S_)].sort()[i])) return null;
  if ([...q.s.matchAll(/(?<![A-Za-z])(?:at|in)\s+(?:the\s+)?(?:point\s+)?([A-Z])(?![A-Za-z])/g)].some(m => m[1] !== A)) return null;
  const long = claim[1], times = +claim[2], short = claim[3];
  if (!isSeg(long, r + s) || !isSeg(short, p + qq)) return isSeg(long, p + qq) && isSeg(short, r + s) ? wrong() : null;
  if (times !== k) return wrong();
  return proofOk(q, "proof-diagonals-times", { p: p, q: qq, r: r, s: s, a: A, k, as: `${long} = ${claim[2]}${short}` });
}

function proofParallelogramLine(q) {
  if (!q.has(PROVE) || !q.has(/parallelogram/i) || !q.has(/ray/i)) return null;
  const f = clauses(q, [`(?:parallelogram\\s+(?:${SQ})?${N4}|(?:${SQ})?${N4}\\s+is\\s+a\\s+parallelogram)`,
    `point\\s+${N1}\\s+is\\s+(?:a\\s+point\\s+)?on\\s+${N2}`,
    `line\\s+${N2}\\s+(?:intersects|meets)\\s+(?:the\\s+)?ray\\s+${N2}\\s+(?:in|at)\\s+(?:the\\s+)?(?:point\\s+)?${N1}(?![A-Za-z])`,
    `${PV}${N2}\\s*[x*]\\s*${N2}\\s*=\\s*${N2}\\s*[x*]\\s*${N2}`]);
  if (!f) return null;
  const name = f[0][1] || f[0][2], E = f[1][1], side = f[1][2], line = f[2][1], ray = f[2][2], Tn = f[2][3], claim = f[3];
  if (!distinct(name + E + Tn)) return null;
  const [A, B, C, D] = name;
  /* the standard figure: E on BC, line DE meets ray AB (or the same with the letters turned over) */
  const turns = [[A, B, C, D], [C, B, A, D]];
  const hit = turns.find(([a, b, c, d]) => isSeg(side, b + c) && isSeg(line, d + E) && ray === a + b);
  if (!hit) return null;
  const [a, b, c, d] = hit;
  const points = { [a]: [0, 0], [b]: [3.6, 0], [d]: [1.3, 3.2], [c]: [4.9, 3.2] };
  const figure = roll => {
    const k = 0.2 + 0.6 * roll(), w = 2 + 3 * roll(), lean = -1 + 3 * roll(), h = 1.5 + 3 * roll();
    const pa = [0, 0], pb = [w, 0], pd = [lean, h], pc = [lean + w, h], pe = [pb[0] + (pc[0] - pb[0]) * k, pb[1] + (pc[1] - pb[1]) * k];
    const t = pd[1] / (pd[1] - pe[1]), pt = [pd[0] + (pe[0] - pd[0]) * t, 0];
    return { points: { [a]: pa, [b]: pb, [c]: pc, [d]: pd, [E]: pe, [Tn]: pt }, a: 1 };
  };
  void points;
  const st = statement(q);
  if (!st || st.letter) return null;
  if (!always(st, figure)) return wrong();
  /* only DE × BE = CE × TE, in any order of its terms */
  const pairs = [[claim[1], claim[2]], [claim[3], claim[4]]].map(p => p.map(set).sort().join("|"));
  const want = [[d + E, b + E], [c + E, Tn + E]].map(p => p.map(set).sort().join("|"));
  if (pairs.slice().sort().join(" ") !== want.slice().sort().join(" ")) return null;
  return proofOk(q, "proof-parallelogram-line", { a, b, c, d, e: E, t: Tn, as: `${claim[1]} × ${claim[2]} = ${claim[3]} × ${claim[4]}` });
}

function proofCrossing(q) {
  if (!q.has(ASKED) || !q.has(/intersect|cross/i)) return null;
  const f = clauses(q, [`${N2}\\s*(?:and|,)\\s*${N2}\\s+(?:intersect|cross)(?:s)?(?:\\s+each\\s+other)?\\s+(?:in|at)\\s+(?:the\\s+)?(?:point\\s+)?${N1}(?![A-Za-z])`,
    `${N2}\\s*\\/\\s*${N2}\\s*=\\s*${N2}\\s*\\/\\s*${N2}`, `${PV}Δ\\s*${N3}\\s*~\\s*Δ\\s*${N3}`]);
  if (!f) return null;
  const [s1, s2, P] = [f[0][1], f[0][2], f[0][3]], ratio = f[1].slice(1), claim = f[2];
  if (!distinct(s1 + s2 + P)) return null;
  if (!ratio.every(x => x.includes(P) && x[0] !== x[1])) return null;
  const [a, c, b, d] = ratio.map(x => other(x, P));
  /* a and c are the two ends of one segment, b and d of the other */
  if (!(isSeg(a + c, s1) && isSeg(b + d, s2)) && !(isSeg(a + c, s2) && isSeg(b + d, s1))) return null;
  const one = claim[1], two = claim[2], first = a + b + P, second = c + d + P;
  if (!similarAs(one, two, first, second) && !similarAs(one, two, second, first))
    return isTri(one, first) && isTri(two, second) || isTri(one, second) && isTri(two, first) ? wrong() : null;
  return proofOk(q, "proof-crossing", { a, b, c, d, p: P, as: `Δ${one} ~ Δ${two}` });
}

function proofCommonAngle(q) {
  if (!q.has(PROVE)) return null;
  const f = clauses(q, [`Δ\\s*${N3}`, `(?:point\\s+)?${N1}\\s+(?:is\\s+)?(?:a\\s+point\\s+)?on\\s+${N2}`,
    `∠\\s*${N3}\\s*(?:=|≅)\\s*∠\\s*${N3}`, `${PV}${N2}\\s*\\^\\s*2\\s*=\\s*${N2}\\s*[x*]\\s*${N2}`], [`point(?![A-Za-z])`]);
  if (!f) return null;
  const tri = f[0][1], D = f[1][1], base = f[1][2], angles = [f[2][1], f[2][2]], [sq, m1, m2] = f[3].slice(1);
  if (!distinct(tri + D) || ![...base].every(c_ => tri.includes(c_))) return null;
  const A = [...tri].find(c_ => !base.includes(c_));
  /* the angle equal to ∠BAC sits at D: ∠ADC leaves the triangle ADC similar to BAC */
  for (const [B, C] of [[base[0], base[1]], [base[1], base[0]]]) {
    const at = angles.findIndex(t => isAngle(t, B, A, C));
    if (at < 0 || !isAngle(angles[1 - at], A, D, C)) continue;
    if (!isSeg(sq, C + A) || [m1, m2].map(set).sort().join() !== [C + B, C + D].map(set).sort().join()) {
      const figure = roll => {
        const pb = [0, 0], pc = [6, 0], pa = [1 + 3 * roll(), 2 + 3 * roll()], d = Math.hypot(pa[0] - 6, pa[1]) ** 2 / 6;
        return { points: { [A]: pa, [B]: pb, [C]: pc, [D]: [6 - d, 0] }, a: 1 };
      };
      const st = statement(q);
      return st && !st.letter && !always(st, figure) ? wrong() : null;
    }
    return proofOk(q, "proof-common-angle", { a: A, b: B, c: C, d: D, as: `${sq}² = ${m1} × ${m2}` });
  }
  return null;
}

function proofEqualAngles(q) {
  if (!q.has(PROVE) || !q.has(/∠/)) return null;
  const ang = `∠\\s*${N3}\\s*(?:=|is)\\s*(\\d+(?:\\.\\d+)?)\\s*°?`;
  const may = [`[A-Z]\\s*-\\s*[A-Z]\\s*-\\s*[A-Z]`, `(?:point\\s+)?[A-Z]\\s+(?:is\\s+)?(?:a\\s+point\\s+)?on\\s+[A-Z]{2}`];
  const ratio = `${PV}${N2}\\s*\\/\\s*${N2}\\s*=\\s*${N2}\\s*\\/\\s*${N2}`;
  let f = clauses(q, [`Δ\\s*${N3}`, ang, ang, ratio], may), angles, degrees = null;
  if (f) {
    if (+f[1][2] !== +f[2][2]) return null;
    angles = [f[1][1], f[2][1]]; degrees = +f[1][2];
  } else {
    f = clauses(q, [`Δ\\s*${N3}`, `∠\\s*${N3}\\s*(?:=|≅)\\s*∠\\s*${N3}`, ratio], may);
    if (!f) return null;
    angles = [f[1][1], f[1][2]];
  }
  const tri = f[0][1], claim = f[f.length - 1].slice(1);
  if (!distinct(tri)) return null;
  for (const A of tri) for (const B of tri) {
    const C = [...tri].find(c_ => c_ !== A && c_ !== B);
    if (A === B) continue;
    for (const at of [0, 1]) {
      const onB = angles[1 - at], onP = angles[at];
      if (!isAngle(onB, A, B, C) || !distinct(onP) || !onP.includes(A)) continue;
      const P = onP[1], Qn = [...onP].find(c_ => c_ !== A && c_ !== P);
      if (tri.includes(P) || !Qn || tri.includes(Qn)) continue;
      /* P on AB and Q on AC, as far as the question says where they are */
      if (!placed(q, { [P]: A + B, [Qn]: A + C })) continue;
      if (degrees !== null && !(degrees > 0 && degrees < 180)) return { status: "wrong", message: T`An angle of a triangle must be between 0° and 180°. Check the question.` };
      const forms = [[A + P, P + B, A + Qn, Qn + C], [P + B, A + P, Qn + C, A + Qn]];
      const is = d => d.every((x, i) => isSeg(x, claim[i])) || [d[2], d[3], d[0], d[1]].every((x, i) => isSeg(x, claim[i]));
      if (!forms.some(is)) {
        const figure = roll => {
          const pa = [1 + 3 * roll(), 3 + 2 * roll()], pb = [0, 0], pc = [6, 0], k = 0.25 + 0.5 * roll();
          const pp = [pa[0] * (1 - k), pa[1] * (1 - k)], pq = [pa[0] + (pc[0] - pa[0]) * k, pa[1] * (1 - k)];
          return { points: { [A]: pa, [B]: pb, [C]: pc, [P]: pp, [Qn]: pq }, a: 1 };
        };
        const st = statement(q);
        /* ∠APQ = ∠ABC, not only a matter of names: a true ratio written another way is left alone */
        const known = [A + P, P + B, A + Qn, Qn + C, A + B, A + C, P + Qn, B + C];
        return st && !st.letter && claim.every(x => known.some(k => isSeg(k, x))) && !always(st, figure) ? wrong() : null;
      }
      const values = { a: A, b: B, c: C, p: P, q: Qn, as: `${claim[0]}/${claim[1]} = ${claim[2]}/${claim[3]}`, how: degrees === null ? "equal" : "measure" };
      if (degrees !== null) values.x = degrees;
      return proofOk(q, "proof-equal-angles", values);
    }
  }
  return null;
}

function proofInnerPoint(q) {
  if (!q.has(PROVE) || !q.has(/parallel/i)) return null;
  const par = `${N2}\\s*${PAR}\\s*${N2}`;
  const f = clauses(q, [`Δ\\s*${N3}`, par, par, `${PV}${N2}\\s*${PAR}\\s*${N2}`], [
    `[A-Z]\\s+is\\s+(?:a|any)\\s+point\\s+(?:in\\s+the\\s+interior\\s+of|inside)`, `(?:point\\s+)?[A-Z]\\s+is\\s+(?:in\\s+)?(?:the\\s+)?interior\\s+of`,
    `(?:points?\\s+)?[A-Z]\\s*,\\s*[A-Z]\\s*(?:,|and)\\s*[A-Z]\\s+(?:are\\s+)?(?:points\\s+)?(?:on|lie\\s+on)\\s+[A-Z]{2}\\s*,\\s*[A-Z]{2}\\s*(?:,|and)\\s*[A-Z]{2}(?:\\s+respectively)?`,
    `[A-Z]\\s+is\\s+joined\\s+to\\s+(?:the\\s+)?(?:vertices|corners)(?:\\s+of)?`, `(?:(?:in\\s+the\\s+)?interior\\s+of\\s+|of\\s+)?Δ\\s*[A-Z]{3}`]);
  if (!f) return null;
  const tri = f[0][1], g1 = [f[1][1], f[1][2]], g2 = [f[2][1], f[2][2]], claim = [f[3][1], f[3][2]];
  if (!oneTriangle(q, tri)) return null;
  const letters = g1.concat(g2, claim).join("");
  const inner = [...new Set(letters)].filter(c_ => !tri.includes(c_));
  if (!distinct(tri) || inner.length !== 3) return null;
  /* each given pair is one inner side and one side of the triangle */
  const split = g => { const side = g.filter(x => [...x].every(c_ => tri.includes(c_))), line = g.filter(x => [...x].every(c_ => inner.includes(c_))); return side.length === 1 && line.length === 1 ? { side: side[0], line: line[0] } : null; };
  const a = split(g1), b = split(g2), c = split(claim);
  if (!a || !b || !c || isSeg(a.side, b.side) || isSeg(a.line, b.line)) return null;
  const E = common(a.side, b.side), Qn = common(a.line, b.line);
  const D = other(a.side, E), F_ = other(b.side, E), P = other(a.line, Qn), R_ = other(b.line, Qn);
  if (!E || !Qn || !distinct(D + E + F_) || !distinct(P + Qn + R_)) return null;
  if (!isSeg(c.side, D + F_) || !isSeg(c.line, P + R_)) return isSeg(c.side, a.side) || isSeg(c.side, b.side) ? wrong() : null;
  const x = q.s.match(/(?<![A-Za-z])([A-Z])\s+is\s+(?:a|any)?\s*(?:point\s+)?(?:in\s+the\s+interior|inside|in\s+interior|joined)/) || q.s.match(/point\s+([A-Z])\s+is\s+(?:in\s+)?(?:the\s+)?interior/i);
  let X = x && !tri.includes(x[1]) && !inner.includes(x[1]) ? x[1] : null;
  /* "P, Q, R are points on XD, XE, XF": each on the segment to its own corner */
  const list = q.s.match(/(?<![A-Za-z])([A-Z])\s*,\s*([A-Z])\s*(?:,|and)\s*([A-Z])\s+(?:are\s+)?(?:points\s+)?(?:on|lie\s+on)\s+([A-Z]{2})\s*,\s*([A-Z]{2})\s*(?:,|and)\s*([A-Z]{2})/);
  if (list) {
    const corner = { [P]: D, [Qn]: E, [R_]: F_ };
    for (let i = 1; i <= 3; i++) {
      const point = list[i], side = list[i + 3], c_ = corner[point];
      const end = c_ && side.includes(c_) ? other(side, c_) : null;
      if (!end || tri.includes(end) || inner.includes(end) || (X && X !== end)) return null;
      X = end;
    }
  }
  if (!X) X = spare([tri + inner.join("")], "X")[0];
  return proofOk(q, "proof-inner-point", { d: D, e: E, f: F_, x: X, p: P, q: Qn, r: R_ });
}

function proofIsoscelesBisectors(q) {
  if (!q.has(PROVE) || !q.has(/bisect/i)) return null;
  const bis = `(?:ray\\s+)?${N2}\\s+(?:is\\s+(?:the\\s+)?bisector\\s+of|bisects)\\s+∠\\s*${N3}`;
  const f = clauses(q, [`Δ\\s*${N3}`, bis, bis, `${N2}\\s*(?:=|≅)\\s*${N2}`, `${PV}${N2}\\s*${PAR}\\s*${N2}`]);
  if (!f) return null;
  const tri = f[0][1], rays = [[f[1][1], f[1][2]], [f[2][1], f[2][2]]], eq = [f[3][1], f[3][2]], claim = [f[4][1], f[4][2]];
  if (!distinct(tri)) return null;
  const read = ([ray, angle]) => { const V = ray[0], D = ray[1]; return tri.includes(V) && !tri.includes(D) && angle[1] === V && isSeg(angle[0] + angle[2], tri.replace(V, "")) ? { V, D } : null; };
  const one = read(rays[0]), two = read(rays[1]);
  if (!one || !two || one.V === two.V || one.D === two.D) return null;
  const B = one.V, C = two.V, A = [...tri].find(c_ => c_ !== B && c_ !== C), D = one.D, E = two.D;
  const sides = eq.map(set).sort().join(), want = [A + B, A + C].map(set).sort().join();
  if (sides !== want) return null;
  if (!claim.some(x => isSeg(x, E + D)) || !claim.some(x => isSeg(x, B + C))) return null;
  return proofOk(q, "proof-isosceles-bisectors", { a: A, b: B, c: C, d: D, e: E });
}

function proofMedianBisectors(q) {
  if (!q.has(PROVE) || !q.has(/median/i) || !q.has(/bisector/i)) return null;
  const f = clauses(q, [`Δ\\s*${N3}`, `${N2}\\s+is\\s+(?:a|the)\\s+median`,
    `bisectors?\\s+of\\s+∠\\s*${N3}\\s*(?:and|,)\\s*(?:(?:the\\s+)?bisector\\s+of\\s+)?∠\\s*${N3}\\s+(?:intersects?|meets?)\\s+(?:the\\s+)?(?:sides?\\s+)?${N2}\\s*(?:and|,)\\s*(?:sides?\\s+)?${N2}\\s+(?:in|at)\\s+(?:the\\s+)?(?:points?\\s+)?${N1}\\s*(?:and|,)\\s*${N1}(?:\\s+respectively)?`,
    `${PV}${N2}\\s*${PAR}\\s*${N2}`]);
  if (!f) return null;
  const tri = f[0][1], med = f[1][1], [ang1, ang2, side1, side2, x, y] = f[2].slice(1), claim = [f[3][1], f[3][2]];
  if (!distinct(tri)) return null;
  const P = [...med].find(c_ => tri.includes(c_)), M = P && other(med, P);
  if (!P || tri.includes(M) || !distinct(tri + M + x + y)) return null;
  const [B, C] = tri.replace(P, "");
  /* the first bisector goes to the first side and point, the second to the second */
  const half = a => a[1] === M && a.includes(P) ? [...a].find(c_ => c_ !== P && c_ !== M) : null;
  const e1 = half(ang1), e2 = half(ang2);
  if (!e1 || !e2 || e1 === e2 || !(e1 === B || e1 === C) || !(e2 === B || e2 === C)) return null;
  if (!isSeg(side1, P + e1) || !isSeg(side2, P + e2)) return null;
  if (!claim.some(s => isSeg(s, x + y)) || !claim.some(s => isSeg(s, B + C))) return null;
  return proofOk(q, "proof-median-bisectors", { p: P, q: e1, r: e2, m: M, x, y });
}

function proofDiagonalsRatio(q) {
  if (!q.has(PROVE) || !q.has(/diagonal/i) || !q.has(/parallel/i)) return null;
  const f = clauses(q, [`(?:□|▭|▱|quadrilateral|trapezium)\\s*(?:□|▭)?\\s*${N4}`, `${N2}\\s*${PAR}\\s*${N2}`,
    `diagonals?\\s+${N2}\\s*(?:and|,)\\s*(?:diagonal\\s+)?${N2}\\s+(?:intersect|meet)s?(?:\\s+each\\s+other)?\\s+(?:in|at)\\s+(?:the\\s+)?(?:point\\s+)?${N1}(?![A-Za-z])`,
    `${PV}${N2}\\s*\\/\\s*${N2}\\s*=\\s*${N2}\\s*\\/\\s*${N2}`]);
  if (!f) return null;
  const name = f[0][1], par = [f[1][1], f[1][2]], P = f[2][3], diags = [f[2][1], f[2][2]], claim = f[3].slice(1);
  if (!distinct(name + P)) return null;
  const sides = [0, 1, 2, 3].map(i => name[i] + name[(i + 1) % 4]);
  const i = sides.findIndex(s => isSeg(s, par[0]));
  if (i < 0 || !isSeg(sides[(i + 2) % 4], par[1])) return null;
  if (!isSeg(diags[0], name[0] + name[2]) && !isSeg(diags[1], name[0] + name[2])) return null;
  /* AD is the first parallel side, B and C face it: A is joined to C, B to D */
  const [A, D] = par[0];
  const C = other(diags.find(d => d.includes(A)) || "", A), B = other(diags.find(d => d.includes(D)) || "", D);
  if (!C || !B || !isSeg(par[1], B + C)) return null;
  const points = { [A]: [1.2, 3.8], [D]: [4.3, 3.8], [B]: [0, 0], [C]: [6.4, 0] };
  const figure = roll => {
    const top = 1 + 3 * roll(), at = -1 + 3 * roll(), h = 2 + 3 * roll(), base = top + 0.5 + 3 * roll();
    const pa = [at, h], pd = [at + top, h], pb = [0, 0], pc = [base, 0], k = base / (base + top);
    return { points: { [A]: pa, [D]: pd, [B]: pb, [C]: pc, [P]: [pc[0] + (pa[0] - pc[0]) * k, h * k] }, a: 1 };
  };
  void points;
  const st = statement(q);
  if (!st || st.letter) return null;
  if (!always(st, figure)) return wrong();
  const forms = [[A + P, P + D, P + C, B + P], [A + P, P + C, P + D, B + P]];
  const is = d => d.every((s, k) => isSeg(s, claim[k]));
  if (!is(forms[0])) return null;
  return proofOk(q, "proof-diagonals-ratio", { a: A, b: B, c: C, d: D, p: P, as: `${claim[0]}/${claim[1]} = ${claim[2]}/${claim[3]}` });
}

function proofBisectorParallel(q) {
  if (!q.has(PROVE) || !q.has(/bisect/i) || !q.has(/parallel/i)) return null;
  const f = clauses(q, [`Δ\\s*${N3}`, `(?:ray\\s+)?${N2}\\s+(?:is\\s+(?:the\\s+)?bisector\\s+of|bisects)\\s+∠\\s*${N3}`,
    `${N2}\\s*${PAR}\\s*(?:side\\s+|seg\\s+)?${N2}`, `${PV}${N2}\\s*\\/\\s*${N2}\\s*=\\s*${N2}\\s*\\/\\s*${N2}`], [`[A-Z]\\s*-\\s*[A-Z]\\s*-\\s*[A-Z]`]);
  if (!f) return null;
  const tri = f[0][1], [ray, angle] = [f[1][1], f[1][2]], par = [f[2][1], f[2][2]], claim = f[3].slice(1);
  const V = ray[0], D = ray[1];
  if (!distinct(tri) || !tri.includes(V) || tri.includes(D) || angle[1] !== V || !isSeg(angle[0] + angle[2], tri.replace(V, ""))) return null;
  /* the line through D is parallel to one arm VY of the angle and ends at E on the other arm VX */
  const hit = par.map((line, i) => ({ line, arm: par[1 - i] })).find(p => p.line.includes(D) && !tri.includes(other(p.line, D)) && p.arm.includes(V) && tri.includes(other(p.arm, V)));
  if (!hit) return null;
  const E = other(hit.line, D), Y = other(hit.arm, V), X = [...tri].find(c_ => c_ !== V && c_ !== Y);
  if (!X || !distinct(tri + D + E) || !placed(q, { [D]: X + Y, [E]: V + X })) return null;
  const st = statement(q);
  if (!st || st.letter) return null;
  const figure = roll => {
    const x = [-1 + 6 * roll(), 2 + 3 * roll()], v = [0, 0], y = [3 + 3 * roll(), 0];
    const vx = Math.hypot(x[0], x[1]), vy = y[0], t = vx / (vx + vy);
    const d = [x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t], e = [x[0] + (v[0] - x[0]) * t, x[1] + (v[1] - x[1]) * t];
    return { points: { [X]: x, [V]: v, [Y]: y, [D]: d, [E]: e }, a: 1 };
  };
  if (!always(st, figure)) return wrong();
  /* XV/VY = XE/EV, either way up */
  const forms = [[X + V, V + Y, X + E, E + V], [V + Y, X + V, E + V, X + E]];
  const is = d => d.every((s, k) => isSeg(s, claim[k]));
  if (![...forms, ...forms.map(d => [d[2], d[3], d[0], d[1]])].some(is)) return null;
  return proofOk(q, "proof-bisector-parallel", { v: V, x: X, y: Y, d: D, e: E, as: `${claim[0]}/${claim[1]} = ${claim[2]}/${claim[3]}` });
}

/* "three parallel lines cut one transversal at A, B, C and another at P, Q, R: prove AB/BC = PQ/QR" */
function parallelLinesClaim(q) {
  if (!q.has(PROVE) || !q.has(/parallel\s+lines/i) || !q.has(/transversal/i)) return null;
  const at = "(?:at|in)\\s+(?:the\\s+)?(?:points?\\s+)?([A-Z])\\s*,\\s*([A-Z])\\s*(?:,|and)\\s*([A-Z])(?:\\s+respectively)?";
  const tr = "(?:(?:the\\s+|a\\s+)?(?:transversal|line)\\s+(?:[a-z](?:_?\\d)?\\s+)?)?";
  const m = q.s.match(new RegExp(`^\\s*(?:if\\s+)?(?:three\\s+)?parallel\\s+lines\\s+(?:[a-z]\\s*,\\s*[a-z]\\s*(?:,|and)\\s*[a-z]\\s+)?(?:cut|cuts|intersect|intersects|meet)\\s+${tr}${at}\\s+and\\s+${tr}${at}\\s*[,.]?\\s*(?:then\\s+)?(?:prove|show)(?:\\s+that)?\\s*,?\\s*([A-Z]{2})\\s*\\/\\s*([A-Z]{2})\\s*=\\s*([A-Z]{2})\\s*\\/\\s*([A-Z]{2})\\s*\\.?\\s*$`, "i"));
  /* the letters of the points are capitals */
  if (!m || !m.slice(1).every(x => x === x.toUpperCase())) return null;
  const [, a, b, c, p, r2, r, ...claim] = m;
  if (!distinct(a + b + c + p + r2 + r)) return null;
  const want = [a + b, b + c, p + r2, r2 + r];
  if (!want.every((s, k) => isSeg(s, claim[k]))) return null;
  taken(q);
  return { id: "thm-parallel-lines", values: { a, b, c, p, q: r2, r, d: spare([a + b + c + p + r2 + r], "D", "S")[0] } };
}

/* "∠C is an acute angle, AD ⊥ BC, prove AB² = BC² + AC² − 2BC × DC" (and the obtuse case) */
function facingSide(q) {
  if (!q.has(PROVE) || !q.has(/\b(?:acute|obtuse)\b/i)) return null;
  const st = statement(q);
  if (!st || st.letter || st.segs.size !== 4 || st.eqs.length !== 1 || !/^\s*\.?\s*$/.test(q.s.slice(st.to))) return null;
  const head = { s: q.s.slice(0, PROVE.exec(q.s).index) };
  const f = clauses(head, [`∠\\s*([A-Z]{1,3})\\s+is\\s+(?:an?\\s+)?(?:acute|obtuse)(?:\\s+angle)?`, `${N2}\\s*(?:⊥|is\\s+perpendicular\\s+to)\\s*${N2}`], [`Δ\\s*${N3}`, `[A-Z]\\s*-\\s*[A-Z]\\s*-\\s*[A-Z]`]);
  if (!f) return null;
  const wide = /\bobtuse\b/i.test(f[0][0]), angle = f[0][1], C = angle.length === 3 ? angle[1] : angle, AD = f[1][1], BC = f[1][2];
  if (!BC.includes(C) || AD.includes(C)) return null;
  const B = other(BC, C), D = [...AD].find(c_ => ![...BC].includes(c_)) ? common(AD, BC) || null : null;
  const tri = (q.s.match(TRI) || [])[1];
  /* the foot is the letter of the height that is not a corner of the triangle */
  const foot_ = tri ? [...AD].find(c_ => !tri.includes(c_)) : null, A = foot_ ? other(AD, foot_) : null;
  void D;
  if (!A || !tri.includes(A) || !isTri(tri, A + B + C) || !distinct(A + B + C + foot_) || (angle.length === 3 && !isAngle(angle, A, C, B))) return null;
  const figure = roll => {
    const b = 3 + 3 * roll(), h = 1 + 3 * roll(), c_ = [b, 0], d = [wide ? b + 0.4 + 2 * roll() : b * (0.15 + 0.7 * roll()), 0];
    return { points: { [B]: [0, 0], [C]: c_, [foot_]: d, [A]: [d[0], h] }, a: 1 };
  };
  if (!always(st, figure)) return wrong();
  figureName(q);
  return proofOk(q, "proof-facing-side", { kind: wide ? "obtuse" : "acute", a: A, b: B, c: C, d: foot_, as: claims(st) });
}

/* "M is the midpoint of BC, AM ⊥ BC, prove AB² + AC² = 2AM² + 2BM²" */
function medianHeight(q) {
  if (!q.has(PROVE) || !q.has(/mid[\s-]?point/i) || !q.has(/⊥|perpendicular/i)) return null;
  const st = statement(q);
  if (!st || st.letter || st.segs.size !== 4 || st.eqs.length !== 1 || !/^\s*\.?\s*$/.test(q.s.slice(st.to))) return null;
  const head = { s: q.s.slice(0, PROVE.exec(q.s).index) };
  const f = clauses(head, [`${N1}\\s+is\\s+(?:the\\s+)?mid[\\s-]?point\\s+of\\s+(?:side\\s+|seg\\s+)?${N2}`, `${N2}\\s*(?:⊥|is\\s+perpendicular\\s+to)\\s*${N2}`], [`Δ\\s*${N3}`]);
  if (!f) return null;
  const M = f[0][1], BC = f[0][2], up = f[1][1], base = f[1][2], A = up.includes(M) ? other(up, M) : null;
  if (!A || !isSeg(base, BC) || !distinct(BC + A + M)) return null;
  const [B, C] = BC;
  const figure = roll => { const w = 2 + 3 * roll(), h = 1 + 4 * roll(); return { points: { [B]: [0, 0], [C]: [2 * w, 0], [M]: [w, 0], [A]: [w, h] }, a: 1 }; };
  if (!always(st, figure)) return wrong();
  /* the same equation may be written with MC in place of BM */
  if (!st.segs.has([A, B].sort().join("")) || !st.segs.has([A, C].sort().join("")) || !st.segs.has([A, M].sort().join(""))) return null;
  figureName(q);
  return proofOk(q, "proof-median-height", { a: A, b: B, c: C, m: M, as: claims(st) });
}

function proofSquare(q) {
  if (!q.has(PROVE) || !q.has(/square/i)) return null;
  const sim = `Δ\\s*${N3}\\s*~\\s*Δ\\s*${N3}`;
  const on = `${N1}\\s+and\\s+${N1}\\s+are\\s+on\\s+(?:side\\s+)?${N2}`;
  const f = clauses(q, [`(?:(?:□|▭)\\s*${N4}\\s+is\\s+a\\s+square|(?:the\\s+)?vertices\\s+of\\s+(?:a\\s+|the\\s+)?square\\s+(?:□|▭)?\\s*${N4}\\s+are\\s+on\\s+(?:the\\s+)?sides\\s+of\\s+Δ\\s*${N3})`, `∠\\s*([A-Z]{1,3})\\s*=\\s*90\\s*°?`, PV], [sim, `${N2}\\s*\\^\\s*2\\s*=\\s*${N2}\\s*[x*]\\s*${N2}`, `\\(\\s*(?:\\d|[ivx]+)\\s*\\)`, on, `(?<![A-Za-z])${N1}\\s+(?:is\\s+)?on\\s+(?:side\\s+)?${N2}`, `Δ\\s*${N3}`]);
  if (!f) return null;
  /* "∠A = 90°" in ΔABC means the same as "∠BAC = 90°" */
  const tri_ = f[0][3] || (q.s.match(TRI) || [])[1], right = f[1][1].length === 3 ? f[1][1] : tri_ && tri_.includes(f[1][1]) ? tri_.replace(f[1][1], "").replace(/^(.)/, "$1" + f[1][1]) : "";
  if (right.length !== 3) return null;
  const sq = f[0][1] || f[0][2], A = right[1], B = right[0], C = right[2];
  if (!distinct(sq + right) || (f[0][3] && !isTri(f[0][3], right))) return null;
  /* DE lies on BC with D nearer B, F on AC and G on AB: the textbook's figure names the square DEFG */
  const [D, E, F_, G] = sq;
  /* where the question says the corners are, it must be that same figure */
  const sits = { [D]: B + C, [E]: B + C, [F_]: A + C, [G]: A + B };
  const said = [...q.s.matchAll(/(?<![A-Za-z])([A-Z])\s+and\s+([A-Z])\s+are\s+on\s+(?:side\s+)?([A-Z]{2})(?![A-Za-z])/g)].flatMap(m => [[m[1], m[3]], [m[2], m[3]]])
    .concat([...q.s.matchAll(/(?<![A-Za-z])([A-Z])\s+(?:is\s+)?on\s+(?:side\s+)?([A-Z]{2})(?![A-Za-z])/g)].map(m => [m[1], m[2]]));
  if (!said.every(([point, side]) => sits[point] && isSeg(sits[point], side))) return null;
  const claims_ = [...q.s.matchAll(/Δ\s*([A-Z]{3})\s*~\s*Δ\s*([A-Z]{3})/g)].map(m => [m[1], m[2]]);
  const prod = q.s.match(/(?<![A-Za-z])([A-Z]{2})\s*\^\s*2\s*=\s*([A-Z]{2})\s*[x*]\s*([A-Z]{2})/);
  if (!claims_.length && !prod) return null;
  const tris = [A + G + F_, D + B + G, E + F_ + C];
  for (const [one, two] of claims_) {
    const i = tris.findIndex(t => isTri(t, one)), j = tris.findIndex(t => isTri(t, two));
    if (i < 0 || j < 0 || i === j) return null;
    if (!similarAs(one, two, tris[i], tris[j])) return wrong();
  }
  if (prod && (!isSeg(prod[1], D + E) || [prod[2], prod[3]].map(set).sort().join() !== [B + D, E + C].map(set).sort().join())) return wrong();
  return proofOk(q, "proof-square", { a: A, b: B, c: C, d: D, e: E, f: F_, g: G });
}

/* ---------- the theorems of the Circle chapter, by name or in their own words ---------- */
const CIRCLE_WORDS = "circle circles tangent tangents secant secants chord chords radius arc arcs external outside exterior interior contact drawn touching touch touches intersect intersects intersecting inside centre inscribed intercepted measure half opposite cyclic quadrilateral supplementary congruent same segments product converse";
const ANY_P = "(?:state\\s+and\\s+prove|prove|proof\\s+of|give\\s+the\\s+proof\\s+of)\\s+(?:that\\s*,?\\s*)?(?:the\\s+)?(?:theorem\\s*:?\\s*)?";
const OUT_POINT = "(?:an?\\s+)?(?:external|exterior|outside)\\s+point(?:\\s+of\\s+(?:a|the)\\s+circle)?";
const CIRCLE_THEOREMS = [
  ["thm-tan-secant", ["tangent[\\s-]+secant\\s+segments?(?:\\s+theorem)", "theorem\\s+(?:of|on)\\s+(?:the\\s+)?tangent[\\s-]+secant\\s+segments?"]],
  ["thm-tan-chord", ["tangent[\\s-]+secant\\s+(?:angle\\s+)?theorem", "theorem\\s+(?:of|on)\\s+(?:the\\s+)?angle\\s+between\\s+(?:a\\s+|the\\s+)?tangent\\s+and\\s+(?:a\\s+|the\\s+)?(?:secant|chord)",
    "(?:if\\s+)?an\\s+angle\\s+(?:with|has)\\s+its\\s+vertex\\s+on\\s+(?:a|the)\\s+circle.*?(?:then\\s+)?(?:its|the)\\s+measure(?:\\s+of\\s+(?:the|that)\\s+angle)?\\s+is\\s+half\\s+(?:of\\s+)?(?:the\\s+)?measure\\s+of\\s+(?:its|the)\\s+intercepted\\s+arc"]],
  ["thm-tangent-segment", ["tangents?\\s+segments?\\s+theorem", "(?:the\\s+)?(?:lengths\\s+of\\s+(?:the\\s+)?(?:two\\s+)?)?(?:two\\s+)?tangents?(?:\\s+segments?)?(?:\\s+drawn)?(?:\\s+to\\s+a\\s+circle)?(?:\\s+drawn)?\\s+from\\s+" + OUT_POINT + "(?:\\s+to\\s+(?:a|the)\\s+circle)?\\s+are\\s+(?:congruent|equal)(?:\\s+in\\s+length)?"]],
  ["thm-tangent", ["tangent\\s+theorem", "(?:a\\s+|the\\s+)?tangent(?:\\s+(?:at|to)\\s+(?:any|a)\\s+point\\s+(?:of|on|to)\\s+(?:a|the)\\s+circle)?\\s+is\\s+perpendicular\\s+to\\s+(?:the\\s+)?radius(?:\\s+(?:at|through|drawn\\s+(?:to|through|at))\\s+(?:the\\s+|that\\s+|its\\s+)?(?:point\\s+of\\s+contact|point))?"]],
  ["thm-touching", ["theorem\\s+(?:of|on)\\s+touching\\s+circles", "(?:if\\s+)?two\\s+circles\\s+(?:are\\s+)?touch(?:ing)?\\s+(?:each\\s+other|one\\s+another),?\\s*(?:then\\s+)?(?:prove\\s+that\\s+)?(?:their|the)\\s+point\\s+of\\s+contact\\s+(?:lies|is)\\s+on\\s+the\\s+line\\s+(?:joining|passing\\s+through)\\s+(?:their|the)\\s+centres"]],
  ["thm-inscribed", ["inscribed\\s+angle\\s+theorem", "(?:the\\s+)?measure\\s+of\\s+an\\s+inscribed\\s+angle\\s+is\\s+half\\s+(?:of\\s+)?(?:the\\s+)?measure\\s+of\\s+(?:its\\s+intercepted\\s+arc|the\\s+arc\\s+intercepted\\s+by\\s+it)"]],
  ["thm-semicircle", ["(?:an?\\s+|the\\s+)?angle\\s+(?:inscribed\\s+)?in\\s+a\\s+semi[\\s-]*circle\\s+is\\s+(?:a\\s+)?right\\s+angle"]],
  ["thm-same-arc", ["(?:the\\s+)?angles\\s+inscribed\\s+in\\s+(?:the\\s+)?same\\s+(?:arc|segment)(?:\\s+of\\s+a\\s+circle)?\\s+are\\s+(?:congruent|equal)"]],
  ["thm-exterior", ["(?:an?\\s+|the\\s+)?exterior\\s+angle\\s+of\\s+a\\s+cyclic\\s+quadrilateral\\s+is\\s+(?:congruent|equal)\\s+to\\s+(?:its\\s+|the\\s+)?(?:angle\\s+opposite\\s+to\\s+its\\s+adjacent\\s+interior\\s+angle|interior\\s+opposite\\s+angle|opposite\\s+interior\\s+angle)", "corollary\\s+of\\s+(?:the\\s+)?exterior\\s+angle\\s+of\\s+a\\s+cyclic\\s+quadrilateral"]],
  ["thm-cyclic", ["(?:theorem\\s+of\\s+(?:a\\s+)?cyclic\\s+quadrilaterals?|cyclic\\s+quadrilateral\\s+theorem)", "(?:the\\s+)?opposite\\s+angles\\s+of\\s+a\\s+cyclic\\s+quadrilateral\\s+are\\s+supplementary"]],
  ["thm-chords", ["theorem\\s+of\\s+(?:the\\s+)?internal\\s+division\\s+of\\s+chords", "theorem\\s+of\\s+chords\\s+intersecting\\s+inside\\s+(?:a|the)\\s+circle"]],
  ["thm-secants", ["theorem\\s+of\\s+(?:the\\s+)?external\\s+division\\s+of\\s+chords", "theorem\\s+of\\s+chords\\s+intersecting\\s+outside\\s+(?:a|the)\\s+circle"]],
  ["thm-angle-inside", ["(?:if\\s+)?two\\s+(?:lines\\s+containing\\s+)?chords\\s+of\\s+a\\s+circle\\s+intersect(?:\\s+each\\s+other)?\\s+inside\\s+(?:a|the)\\s+circle,?\\s*(?:then\\s+)?(?:prove\\s+that\\s+)?(?:the\\s+)?measure\\s+of\\s+(?:the\\s+)?angle\\s+between\\s+them\\s+is\\s+half\\s+(?:of\\s+)?(?:the\\s+)?sum\\s+of\\s+(?:the\\s+)?measures\\s+of\\s+(?:the\\s+)?arcs\\s+intercepted\\s+by\\s+(?:the\\s+angle|it)(?:\\s+and\\s+its\\s+opposite\\s+angle)?"]],
  ["thm-angle-outside", ["(?:if\\s+)?(?:two\\s+)?(?:the\\s+)?lines\\s+containing\\s+(?:two\\s+)?(?:the\\s+)?chords\\s+of\\s+a\\s+circle\\s+intersect(?:\\s+each\\s+other)?\\s+outside\\s+(?:a|the)\\s+circle,?\\s*(?:then\\s+)?(?:prove\\s+that\\s+)?(?:the\\s+)?measure\\s+of\\s+(?:the\\s+)?angle\\s+between\\s+them\\s+is\\s+half\\s+(?:of\\s+)?(?:the\\s+)?difference\\s+(?:of|between)\\s+(?:the\\s+)?measures\\s+of\\s+(?:the\\s+)?arcs\\s+intercepted\\s+by\\s+(?:the\\s+angle|it)"]],
  ["thm-cyclic-converse", ["converse\\s+of\\s+(?:the\\s+)?(?:theorem\\s+of\\s+(?:a\\s+)?cyclic\\s+quadrilaterals?|cyclic\\s+quadrilateral\\s+theorem)", "(?:if\\s+)?(?:a\\s+pair\\s+of\\s+)?(?:the\\s+)?opposite\\s+angles\\s+of\\s+a\\s+quadrilateral\\s+(?:is|are)\\s+supplementary,?\\s*(?:then\\s+)?(?:prove\\s+that\\s+)?(?:the\\s+quadrilateral|it)\\s+is\\s+(?:a\\s+)?cyclic(?:\\s+quadrilateral)?"]],
  ["thm-concyclic", ["(?:if\\s+)?two\\s+points\\s+on\\s+a(?:\\s+given)?\\s+line\\s+subtend\\s+equal\\s+angles\\s+at\\s+two\\s+(?:distinct|different)\\s+points\\s+(?:which\\s+(?:lie|are)\\s+)?on\\s+the\\s+same\\s+side\\s+of\\s+the\\s+line,?\\s*(?:then\\s+)?(?:prove\\s+that\\s+)?(?:the\\s+)?four\\s+points\\s+are\\s+concyclic"]],
  ["thm-arcs-chords", ["(?:the\\s+)?corresponding\\s+chords\\s+of\\s+congruent\\s+arcs(?:\\s+of\\s+a\\s+circle)?\\s+are\\s+congruent", "(?:the\\s+)?chords\\s+corresponding\\s+to\\s+congruent\\s+arcs\\s+of\\s+a\\s+circle\\s+are\\s+congruent"]],
  ["thm-chords-arcs", ["(?:the\\s+)?corresponding\\s+arcs\\s+of\\s+congruent\\s+chords(?:\\s+of\\s+a\\s+circle)?\\s+are\\s+congruent", "(?:the\\s+)?arcs\\s+corresponding\\s+to\\s+congruent\\s+chords\\s+of\\s+a\\s+circle\\s+are\\s+congruent"]]
];
const circleTheorems = CIRCLE_THEOREMS.map(([id, list]) => q => named(q, id, list.map(x => re(ANY_P + x)).concat(list.map(x => re(x))), {}, CIRCLE_WORDS));

const rules = [...circleTheorems, theoremBptConverse, theoremBpt, theoremBisector, theoremParallelLines, theoremAreas, areasClaim, bptClaim, bisectorClaim, theoremConverse, theoremPythagoras, theoremApollonius, theoremGeomean, theoremSimilar, similarClaim, rightClaim, theorem30, theorem45, theoremEquilateral, apex, parallelogram, medians, footRatio, third, midLeg, medianFoot, rectangle,
  proofAltitudes, proofDiagonalsTimes, proofParallelogramLine, proofCrossing, proofCommonAngle, proofEqualAngles, proofInnerPoint, proofIsoscelesBisectors, proofMedianBisectors, proofDiagonalsRatio, proofSquare, proofBisectorParallel, parallelLinesClaim, facingSide, medianHeight];
/* a rule that did not take the question must not leave its marks on it */
R.RULES.push(...rules.map(rule => Object.assign(q => {
  const marks = q.used.length, angles = q.angles.map(a => a.ok), shown = q.shown;
  unseen = false;
  let out = rule(q);
  /* a statement about a point this rule does not know is left to the rule that does */
  if (unseen && out && out.status === "wrong") out = null;
  if (!out) { q.used.length = marks; q.angles.forEach((a, i) => { a.ok = angles[i]; }); q.shown = shown; }
  return out;
}, { proofs: true })));
/* used by the tests */
R.statement = statement;
})(this);
