/* Reading rules for the Similarity chapter: "which two triangles are similar, and by which test?"
   The figure comes from the photo; facts written in the question are added to it. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const R = node ? require("./read.js") : g.SolveReader, T = (node ? require("../i18n.js") : g.I18N).T;
const { unsure, numbers } = R;
const ASKS = /which\s+(?:two\s+)?(?:pairs?\s+of\s+)?triangles|(?:are|is)\s+[^?]{0,90}(?:similar|~)|similarity\s+(?:of|between)|by\s+which\s+test|which\s+test|test\s+of\s+similarity|whether[^?]{0,90}similar/i;

/* the number of the figure the question speaks of; "figurel.55" is "figure 1.55" misread */
function figureNumber(q) {
  let no = null;
  q.take(/fig(?:ure)?\.?\s*([lI|])(\.\d+)/i, m => { no = "1" + m[2]; });
  q.take(/(?:fig(?:ure)?\.?|आकृति)\s*\.?\s*((?:\d+\.)?\d+)/i, m => { no = m[1]; });
  return no;
}
function parallels(q) {
  const out = [];
  q.take(/(?<![A-Za-z])([A-Z]{2})\s*(?:∥|\|\||‖|\/\/|(?:is\s+)?parallel\s+to)\s*([A-Z]{2})(?![A-Za-z])/, m => { out.push([...m[1], ...m[2]]); });
  return out;
}
/* two triangles named in the words, with all their sides given there */
function bySides(q) {
  const names = [...new Set([...q.s.matchAll(/Δ\s*([A-Z]{3})(?![A-Za-z])/g)].map(m => m[1]))];
  if (names.length !== 2) return null;
  const sides = names.map(([a, b, c]) => [q.seg(a, b), q.seg(b, c), q.seg(c, a)]);
  if (!sides.flat().every(Boolean)) return null;
  const [a, b, c] = sides[0], [d, e, f] = sides[1];
  return { id: "similar-sides", values: Object.assign(numbers({ a, b, c, d, e, f }), { one: names[0], two: names[1] }) };
}

function similar(q) {
  if (!q.has(/similar|~/i) || !ASKS.test(q.s)) return null;
  if (q.has(/\b(?:find|calculate|determine)\b|\barea|\bperimeter/i)) return null;
  const no = figureNumber(q), parallel = parallels(q);
  const figures = q.figures || [];
  /* a question that gives all six sides itself needs no figure */
  if (no === null) { const typed = bySides(q); if (typed) return typed; }
  if (!figures.length) {
    return unsure(T`This question needs its figure. Tap "Add a photo" and take the figure in with the question.`);
  }
  let fig = no !== null ? figures.find(f => f.no === no) : null;
  if (!fig && figures.length === 1 && (no === null || figures[0].no === null)) fig = figures[0];
  if (!fig) return unsure(no !== null ? T`I could not find figure ${no} in the photo. Take the photo again with the whole figure and its number.` : T`The photo has more than one figure and the question does not say which one. Type "in figure" and its number.`);
  q.shown = figures.indexOf(fig);
  const has = n => [...n].every(c => c in fig.points);
  const out = { points: fig.points, lines: fig.lines, lengths: fig.lengths.slice(), angles: fig.angles.slice(), right: fig.right.slice(), parallel };
  /* what the words say is added: the solver stops if it disagrees with the picture */
  const said = [];
  for (const a of q.angles) {
    if (a.expr) continue;
    let { name } = a;
    if (name.length === 1) {
      const at = fig.angles.filter(x => x[0] === name);
      if (at.length !== 1) return unsure(T`I cannot tell which angle at ${name} is meant. Write it with three letters.`);
      name = at[0][1] + name + at[0][2];
    }
    if (name.length !== 3 || !has(name)) return unsure(T`The question names ∠${a.name}, which I did not find in the figure. Check what was read.`);
    a.ok = true;
    said.push([name[1], name[0], name[2], a.x]);
  }
  out.angles = said.concat(out.angles);
  for (const l of q.lengths) {
    if (!has(l.name)) return unsure(T`The question names ${l.name}, which I did not find in the figure. Check what was read.`);
    l.ok = true;
    out.lengths.push([l.name[0], l.name[1], l.x, l.text || undefined]);
  }
  for (const p of parallel) if (!has(p.join(""))) return unsure(T`The question names ${p.join("")}, which I did not find in the figure. Check what was read.`);
  if (q.has(/∥|\|\||‖|parallel/i) && !parallel.length) return unsure(T`I could not read which lines are parallel. Write it like "DE ∥ BC".`);
  return { id: "similar-figure", values: { fig: out } };
}
/* multiple choice: "which of the following statements is true (or false)?" */
function statements(q) {
  if (!q.options) return null;
  const ask = /which\s+(?:one\s+)?(?:of\s+(?:the\s+)?)?(?:following\s+)?statements?\b[^?]*?\b(true|false|correct|incorrect|wrong)\b|which\s+(?:one\s+)?of\s+the\s+following\s+is\s+(true|false|correct|incorrect)\b/i.exec(q.s);
  if (!ask) return null;
  const word = (ask[1] || ask[2]).toLowerCase(), wanted = (word === "true" || word === "correct") && !/\bnot\s+(?:true|correct)\b/i.test(q.s);
  const done = values => { q.chosen = true; return { id: "which-statement", values: Object.assign({ said: q.options, wanted }, values) }; };
  figureNumber(q);
  /* a line parallel to one side of a triangle */
  const parallel = parallels(q);
  if (parallel.length === 1) {
    const [X, Y, B, C] = parallel[0];
    const figures = q.figures || [];
    const onSide = (p, a, b) => new RegExp(`${a}\\s*-\\s*${p}\\s*-\\s*${b}|${b}\\s*-\\s*${p}\\s*-\\s*${a}|\\b${p}\\s+(?:is\\s+|lies\\s+)?(?:a\\s+point\\s+)?on\\s+(?:side\\s+)?(?:${a}${b}|${b}${a})\\b`).test(q.s)
      || figures.some(f => f.lines.some(l => [p, a, b].every(n => l.includes(n)) && (l.indexOf(p) - l.indexOf(a)) * (l.indexOf(p) - l.indexOf(b)) < 0));
    const tops = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].filter(A => ![X, Y, B, C].includes(A) && onSide(X, A, B) && onSide(Y, A, C));
    if (tops.length !== 1) return unsure(T`Say on which sides the ends of the parallel line lie. Write it like "A-X-B and A-Y-C", or add the figure.`);
    return done({ why: "parallel", tri: tops[0] + B + C + X + Y });
  }
  const names = [...new Set([...q.s.matchAll(/Δ\s*([A-Z]{3})(?![A-Za-z])/g)].map(m => m[1]))].slice(0, 2);
  if (names.length !== 2) return null;
  const [one, two] = names;
  if (new Set([...one, ...two]).size !== 6) return unsure(T`The two triangles need six different letters.`);
  /* which corner of the second triangle each corner of the first goes with */
  const map = new Map(), given = [];
  const link = (a, b) => {
    if (!one.includes(a)) [a, b] = [b, a];
    if (!one.includes(a) || !two.includes(b) || (map.has(a) && map.get(a) !== b) || [...map].some(([x, y]) => y === b && x !== a)) return false;
    map.set(a, b);
    return true;
  };
  let why = null, bad = false;
  q.take(/([A-Z]{2})\s*\/\s*([A-Z]{2})\s*=\s*([A-Z]{2})\s*\/\s*([A-Z]{2})\s*=\s*([A-Z]{2})\s*\/\s*([A-Z]{2})/, m => {
    let pairs = [[m[1], m[2]], [m[3], m[4]], [m[5], m[6]]];
    if (![...m[1]].every(c => one.includes(c))) pairs = pairs.map(([a, b]) => [b, a]);
    const sides = new Set(pairs.map(p => [...p[0]].sort().join("")));
    if (sides.size !== 3 || !pairs.every(([a, b]) => [...a].every(c => one.includes(c)) && [...b].every(c => two.includes(c)))) { bad = true; return; }
    for (const c of one) {
      /* the corner between two sides goes with the corner between their partners */
      const [p, r] = pairs.filter(([a]) => a.includes(c)).map(([, b]) => b);
      const shared = [...p].filter(x => r.includes(x));
      if (shared.length !== 1 || !link(c, shared[0])) bad = true;
    }
    why = "sides";
    given.push(`Δ${one}, Δ${two}`, `${m[1]}/${m[2]} = ${m[3]}/${m[4]} = ${m[5]}/${m[6]}`);
  });
  let k = null, sides = null;
  if (!why) q.take(/Δ\s*([A-Z]{3})\s*(?:~|∼|is\s+similar\s+to)\s*Δ\s*([A-Z]{3})/, m => {
    const [x, y] = [m[1], m[2]];
    for (let i = 0; i < 3; i++) if (!link(x[i], y[i])) bad = true;
    why = "given";
    given.push(`Δ${x} ~ Δ${y}`);
  });
  if (!why) {
    const angles = [];
    q.take(/∠\s*([A-Z])\s*(?:≅|=)\s*∠\s*([A-Z])(?![A-Za-z])/, m => {
      angles.push(`∠${m[1]} ≅ ∠${m[2]}`);
      if (!link(m[1], m[2])) bad = true;
    });
    if (angles.length < 2 || map.size < 2) return null;
    why = "aa";
    const third = [...one].find(c => !map.has(c));
    if (third) map.set(third, [...two].find(c => ![...map.values()].includes(c)));
    given.push(`Δ${one}, Δ${two}`, ...angles);
    q.take(/(?<![A-Za-z∠Δ\/])([A-Z]{2})\s*=\s*(\d+(?:\.\d+)?)?\s*([A-Z]{2})(?![A-Za-z\/])/, m => {
      let [a, factor, b] = [m[1], m[2] ? +m[2] : 1, m[3]];
      if (![...a].every(c => one.includes(c))) [a, factor, b] = [b, 1 / factor, a];
      const partner = [...a].map(c => map.get(c)).sort().join("");
      if (![...a].every(c => one.includes(c)) || partner !== [...b].sort().join("") || !(factor > 0)) { bad = true; return; }
      k = factor; sides = [a, b];
      given.push(`${m[1]} = ${m[2] || ""}${m[3]}`);
    });
  }
  if (bad || map.size !== 3) return unsure(T`I could not match the corners of the two triangles from this question. Check the wording.`);
  return done({ one, two, map: [...one].map(c => map.get(c)).join(""), why, k, sides, given });
}
R.RULES.push(statements);
R.RULES.push(similar);
/* "ΔABC ~ ΔPQR and AB/PQ = 7/5: which is bigger" */
function biggerOne(q) {
  const asked = /bigger|larger|greater|smaller/i;
  if (!(q.has(asked) || (q.options || []).some(o => asked.test(o))) || q.has(/\bfind\b|area|perimeter|cm\b/i)) return null;
  const t = q.s.match(/Δ\s*([A-Z]{3})\s*~\s*Δ\s*([A-Z]{3})/), r = q.s.match(/(?<![A-Za-z])([A-Z]{2})\s*(?:\/|:)\s*([A-Z]{2})\s*=\s*(\d{1,3})\s*(?:\/|:)\s*(\d{1,3})(?![\d.])/);
  if (!t || !r) return null;
  const [, one, two] = t, [, x, y, p, n] = r;
  const at = (seg, name) => [...seg].every(c => name.includes(c)) ? [...seg].map(c => name.indexOf(c)).sort().join("") : null;
  let a = +p, b = +n;
  if (at(x, one) === null || at(x, one) !== at(y, two)) {
    if (at(y, one) === null || at(y, one) !== at(x, two)) return null;
    [a, b] = [b, a];
  }
  if (!(a > 0 && b > 0) || new Set(one + two).size !== 6) return null;
  q.used.push([0, q.s.length]);
  return { id: "similar-bigger", values: { one, two, p: a, q: b } };
}
R.RULES.unshift(biggerOne);
})(this);
