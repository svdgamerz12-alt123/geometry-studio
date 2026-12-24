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
  q.take(/(?<![A-Za-z])([A-Z]{2})\s*(?:∥|\|\||‖|\/\/|is\s+parallel\s+to)\s*([A-Z]{2})(?![A-Za-z])/, m => { out.push([...m[1], ...m[2]]); });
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
R.RULES.push(similar);
})(this);
