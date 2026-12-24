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

const rules = [apex, parallelogram, medians, footRatio, third, midLeg, medianFoot, rectangle];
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
