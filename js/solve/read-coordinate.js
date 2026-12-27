/* Reads coordinate geometry questions: points written as A(2, −3), a ratio, a distance or a slope,
   and words that say what is asked. Anything it is not sure of is left unanswered. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const R = node ? require("./read.js") : g.SolveReader;
const K = node ? require("./core.js") : g.Solve, T = (node ? require("../i18n.js") : g.I18N).T;
const { unsure } = R;

/* 3, 2.5, 7/3, √3, 2√5/3, 1 + 2√3 and single letters for unknowns */
const NUMBER = "(?:(?:\\d+(?:\\.\\d+)?\\s*)?√\\s*\\d+|\\d+(?:\\.\\d+)?)(?:\\s*\\/\\s*(?:√\\s*\\d+|\\d+(?:\\.\\d+)?))?";
const TERM = "(?:-\\s*)?" + NUMBER + "(?:\\s*[+-]\\s*" + NUMBER + ")?";
const COORD = "(?:" + TERM + "|-?\\s*[a-z](?![A-Za-z0-9]))";
const PAIR = "(?:(?<![A-Za-z])([A-Z])(?![A-Za-z])(?:\\s+is\\s+(?:the\\s+point\\s+)?|\\s*[=:≡]\\s*|\\s*))?\\(\\s*(" + COORD + ")\\s*,\\s*(" + COORD + ")\\s*\\)";

function coordinate(raw) {
  const s = raw.replace(/\s+/g, "");
  if (/^[a-z]$/.test(s)) return { sym: s };
  const terms = s.match(/[+-]?[^+-]+/g);
  if (!terms || terms.join("") !== s) return null;
  let x = 0, keep = false;
  const parts = [];
  for (const t of terms) {
    const m = /^([+-]?)(\d+(?:\.\d+)?)?(?:√(\d+))?(?:\/(√\d+|\d+(?:\.\d+)?))?$/.exec(t);
    if (!m || !(m[2] || m[3])) return null;
    const under = m[4] ? (m[4][0] === "√" ? Math.sqrt(+m[4].slice(1)) : +m[4]) : 1;
    if (!under) return null;
    x += (m[1] === "-" ? -1 : 1) * (m[2] ? +m[2] : 1) * (m[3] ? Math.sqrt(+m[3]) : 1) / under;
    keep = keep || !!m[3] || !!m[4];
    parts.push({ minus: m[1] === "-", body: (m[2] || "") + (m[3] ? "√" + m[3] : "") + (m[4] ? "/" + m[4] : "") });
  }
  return { x, text: keep ? parts.map((p, i) => (i ? (p.minus ? " − " : " + ") : p.minus ? "−" : "") + p.body).join("") : null };
}

/* the points of the question, in the order written; the numbers in them are then used up */
function points(q) {
  const all = new RegExp(PAIR, "g"), s = q.open(), list = [];
  let m;
  while ((m = all.exec(s))) {
    const x = coordinate(m[2]), y = coordinate(m[3]);
    if (!x || !y) continue;
    list.push({ name: m[1] || null, x, y, at: m.index, end: m.index + m[0].length });
  }
  for (const p of list) q.used.push([p.at, p.end]);
  return list;
}
const sameAs = (a, b) => a.sym ? a.sym === b.sym : b.x !== undefined && Math.abs(a.x - b.x) < 1e-9;
const symbols = list => list.flatMap(p => [p.x.sym, p.y.sym]).filter(Boolean);
const two = n => ({ two: 2, three: 3, four: 4, five: 5, six: 6 }[n.toLowerCase()] || +n);

/* give unnamed points the letters the question uses for them, else spare ones */
function nameAll(q, list) {
  const free = list.filter(p => !p.name);
  if (!free.length) return true;
  const taken = list.filter(p => p.name).map(p => p.name);
  let letters = null;
  const figure = q.match(/(?:Δ|□|\b(?:parallelogram|rectangle|rhombus|square|trapezium)\s+)\s*([A-Z]{3,4})\b/);
  const row = q.match(/\b([A-Z])\s*,\s*([A-Z])\s*(?:,\s*([A-Z])\s*)?(?:,\s*([A-Z])\s*)?(?:and|&)\s+([A-Z])\b(?!\s*\()/) || q.match(/\b(?:points?|co-?ordinates\s+of)\s+(?:points?\s+)?([A-Z])\s+and\s+(?:point\s+)?([A-Z])\b(?!\s*\()/);
  const seg = q.match(/\b(?:joining|segment|seg|line|d\()\s*([A-Z])([A-Z])\b/i);
  for (const found of [figure && [...figure[1]], row && row.slice(1).filter(Boolean), seg && [seg[1], seg[2]]]) {
    if (!found) continue;
    const rest = found.filter(c => !taken.includes(c));
    if (rest.length === free.length && new Set(found).size === found.length) { letters = rest; break; }
  }
  /* "… are (2, −3) and (−2, 0) respectively" says which is which: guessing letters would swap points */
  if (!letters && /respectively/i.test(q.s)) return false;
  if (!letters) letters = R.spare(taken, ...["A", "B", "C", "D", "E", "F"].slice(0, free.length));
  free.forEach((p, i) => { p.name = letters[i]; p.given = false; });
  return true;
}

/* put the points into the fields x1, y1 … of a type; letters name them */
function into(values, list, keys = ["a", "b", "c", "d"]) {
  list.forEach((p, i) => {
    values[keys[i]] = p.name;
    for (const c of ["x", "y"]) {
      const v = p[c];
      if (v.sym) { values.sym = v.sym; continue; }
      values[c + (i + 1)] = v.x;
      if (v.text) (values.text = values.text || {})[c + (i + 1)] = v.text;
    }
  });
  values.text = values.text || {};
  return values;
}
/* a point that is not one of the numbered ones (xp, yp …) */
function other(values, p, key, tail) {
  values[key] = p.name;
  values.text = values.text || {};
  for (const c of ["x", "y"]) {
    const v = p[c];
    if (v.sym) { values.sym = v.sym; continue; }
    values[c + tail] = v.x;
    if (v.text) values.text[c + tail] = v.text;
  }
  return values;
}

/* words that ask for something the solver does not do with coordinates */
const NOT_DONE = /\barea\b|\bperimeter\b|\bequation\s+of\b|perpendicular|bisector|in-?cent(?:re|er)|ortho-?cent(?:re|er)|reflect|\bimage\b|angle\s+between|externally|point\s+of\s+intersection|intersect/i;
const ASKS = { mid: /mid[- ]?point|middle point/i, centroid: /centroid/i, median: /median/i, slope: /slope/i, distance: /distance/i, ratio: /\bratio\b/i, radius: /radius/i };
const ALLOWS = { "centroid-k": ["centroid"], distance: ["distance", "radius"], "distance-k": ["distance"], midpoint: ["mid", "radius"], centroid: ["centroid"], medians: ["median"], circumcentre: ["radius"], slope: ["slope"], ratio: ["ratio"], "axis-ratio": ["ratio"], "slope-k": ["slope"], "parallel-lines": ["slope"], collinear: ["slope", "distance"], "triangle-type": ["distance"], "quad-type": ["slope", "distance"], equidistant: ["distance"], section: ["ratio"], "equal-parts": [], "fourth-vertex": [] };

/* "slope of a line making 30° with the X-axis" and the other way round */
function inclination(q) {
  const s = q.s;
  if (!/slope|inclination|gradient/i.test(s) || !/x[\s-]*ax[ie]s|y[\s-]*ax[ie]s|inclination|angle|°/i.test(s)) return null;
  const axis = /parallel\s+to\s+(?:the\s+)?([xy])[\s-]*ax[ie]s/i.exec(s);
  if (axis) return { id: "slope-angle", values: { find: "m", angle: axis[1].toLowerCase() === "x" ? 0 : 90, text: {} } };
  const angles = [];
  q.take(/(\d+(?:\.\d+)?)\s*°/, m => { angles.push(+m[1]); });
  if (!angles.length) q.take(/(?:angle|inclination)\s+(?:of|is|=)\s*(\d+(?:\.\d+)?)/i, m => { angles.push(+m[1]); });
  for (const a of q.angles) if (!a.expr) { a.ok = true; angles.push(a.x); }
  if (angles.length > 1) return unsure(T`Ask about one angle at a time.`);
  if (angles.length === 1) return { id: "slope-angle", values: { find: "m", angle: angles[0], text: {} } };
  let m = null;
  q.take(new RegExp("(?:slope|gradient)\\b[^.\\d√-]*?(" + TERM + ")", "i"), found => { m = coordinate(found[1]); });
  if (!m) return unsure(T`Give the angle with the positive X-axis, or the slope.`);
  return { id: "slope-angle", values: { find: "angle", m: m.x, text: m.text ? { m: m.text } : {} } };
}

/* "A(a, 0), B(0, a)": every coordinate is a number times one letter */
function lettered(q) {
  const s = q.s;
  if (!/\bdistances?\b|how\s+far|\blength\b/i.test(s) || /(?:\bis|=)\s*\d/i.test(s)) return null;
  const all = /(?<![A-Za-z])([A-Z])(?![A-Za-z])\s*\(\s*(-?\s*\d*(?:\.\d+)?\s*[a-z]|0)\s*,\s*(-?\s*\d*(?:\.\d+)?\s*[a-z]|0)\s*\)/g;
  const list = [...q.open().matchAll(all)];
  if (list.length !== 2 || (q.open().match(/\(\s*[^()]*,[^()]*\)/g) || []).length !== 2) return null;
  const letters = new Set(), values = { text: {} };
  const amount = t => {
    const m = /^(-?)(\d*(?:\.\d+)?)([a-z])?$/.exec(t.replace(/\s+/g, ""));
    if (m[3]) letters.add(m[3]);
    return m[3] ? (m[1] ? -1 : 1) * (m[2] ? +m[2] : 1) : 0;
  };
  list.forEach((m, i) => { values["ab"[i]] = m[1]; values["x" + (i + 1)] = amount(m[2]); values["y" + (i + 1)] = amount(m[3]); });
  if (letters.size !== 1 || !"abkmp".includes([...letters][0])) return null;
  values.letter = [...letters][0];
  for (const m of list) q.used.push([m.index, m.index + m[0].length]);
  return { id: "distance-letter", values };
}

/* a question answered by picking one of four points */
function picked(q) {
  const options = q.options;
  if (!options || options.length !== 4) return null;
  const pair = new RegExp("^\\s*\\(\\s*(" + COORD + ")\\s*,\\s*(" + COORD + ")\\s*\\)\\s*[.,;]?\\s*$");
  const values = { text: {} };
  for (let i = 0; i < 4; i++) {
    const m = pair.exec(options[i]), x = m && coordinate(m[1]), y = m && coordinate(m[2]);
    if (!x || !y || x.sym || y.sym) return null;
    values["px" + (i + 1)] = x.x; values["py" + (i + 1)] = y.x;
    if (x.text) values.text["px" + (i + 1)] = x.text;
    if (y.text) values.text["py" + (i + 1)] = y.text;
  }
  const s = q.s;
  const par = /\b([A-Z])([A-Z])\s+is\s+parallel\s+to\s+(?:the\s+)?([XY])[\s-]*ax[ie]s/i.exec(s);
  if (par) {
    const all = [...q.open().matchAll(new RegExp(PAIR, "g"))];
    const given = all.length === 1 ? all[0] : new RegExp("\\b([A-Z])\\s+(?:are|is)\\s*\\(\\s*(" + COORD + ")\\s*,\\s*(" + COORD + ")\\s*\\)").exec(q.open());
    if (!given) return null;
    const x = coordinate(given[2]), y = coordinate(given[3]);
    const named = q.match(/point\s+([A-Z])\s+(?:are|is)\b/), a = given[1] || (named && named[1]) || par[1];
    if (!x || !y || x.sym || y.sym || (a !== par[1] && a !== par[2])) return null;
    q.used.push([given.index, given.index + given[0].length]);
    Object.assign(values, { cond: par[3].toUpperCase() === "Y" ? "parY" : "parX", a, b: a === par[1] ? par[2] : par[1], x1: x.x, y1: y.x });
    q.chosen = true;
    return { id: "pick-point", values };
  }
  const side = /(right|left)\s+(?:side\s+)?of\s+(?:the\s+)?origin\b[^.?]*?x[\s-]*ax[ie]s|(above|below)\s+(?:the\s+)?origin\b[^.?]*?y[\s-]*ax[ie]s/i.exec(s);
  if (!side || new RegExp(PAIR).test(q.open())) return null;
  values.cond = (side[1] || side[2]).toLowerCase();
  q.chosen = true;
  return { id: "pick-point", values };
}

/* "divided … at P, Q, R and S such that A-P-Q-R-S-B. If Q(…) and S(…) are given" */
function fromTwo(q) {
  const s = q.s;
  if (!/(?:equal|congruent)\s+parts/i.test(s)) return null;
  /* the order of the points: written as a chain, or as "seg AB … at P, Q, R and S" */
  let chain = /(?<![A-Za-z])[A-Z](?:\s*-\s*[A-Z]){3,6}(?![A-Za-z])/.exec(s), names = chain && chain[0].split("-").map(c => c.trim());
  if (!chain) {
    const ends = /(?<![A-Za-z])([A-Z])([A-Z])\s+is\s+divided|(?:[Ss]egment|[Ss]eg|[Dd]ivides?)\s+([A-Z])([A-Z])\b/.exec(s);
    chain = /\bat\s+(?:the\s+)?(?:points?\s+)?([A-Z](?:\s*,\s*[A-Z])*\s*(?:and|&)\s*[A-Z])(?![A-Za-z(])/.exec(s);
    if (!ends || !chain) return null;
    names = [ends[1] || ends[3], ...chain[1].split(/\s*(?:,|and|&)\s*/), ends[2] || ends[4]];
  }
  const n = names.length - 1;
  const said = /(\d+|two|three|four|five|six)\s+(?:equal|congruent)\s+parts/i.exec(s);
  if (new Set(names).size !== n + 1 || (said && two(said[1]) !== n)) return null;
  const found = [...q.open().matchAll(new RegExp(PAIR, "g"))];
  if (found.length !== 2) return null;
  const [p, r] = found.map(m => ({ name: m[1], x: coordinate(m[2]), y: coordinate(m[3]), at: m.index, end: m.index + m[0].length }));
  const i = names.indexOf(p.name), j = names.indexOf(r.name);
  /* with both ends given it is the ordinary division */
  if (i < 0 || j < 0 || i === j || (Math.min(i, j) === 0 && Math.max(i, j) === n) || [p.x, p.y, r.x, r.y].some(c => !c || c.sym)) return null;
  for (const o of [p, r]) q.used.push([o.at, o.end]);
  q.used.push([chain.index, chain.index + chain[0].length]);
  const values = { parts: n, i, j, x1: p.x.x, y1: p.y.x, x2: r.x.x, y2: r.y.x, names, text: {} };
  for (const [k, c] of [["x1", p.x], ["y1", p.y], ["x2", r.x], ["y2", r.y]]) if (c.text) values.text[k] = c.text;
  return { id: "parts-from-two", values };
}

/* "slope of each side", "slopes of the diagonals" */
function slopesAll(q) {
  const s = q.s;
  const diag = /slopes?\s+of\s+(?:the\s+|both\s+(?:the\s+)?)?diagonals/i.test(s), sides = /slopes?\s+of\s+(?:each|all|every|the)\s+(?:of\s+the\s+|the\s+)?(?:three\s+|four\s+)?sides?\b/i.test(s);
  if (!diag && !sides) return null;
  const list = points(q);
  if (!nameAll(q, list) || symbols(list).length || new Set(list.map(p => p.name)).size !== list.length) return null;
  if (diag ? list.length !== 4 : list.length !== 3 && list.length !== 4) return null;
  const figure = q.match(/(?:Δ|□|\b(?:triangle|parallelogram|rectangle|rhombus|square|trapezium|quadrilateral)\s+)\s*([A-Z]{3,4})\b/);
  let ordered = list;
  if (figure && figure[1].length === list.length && [...figure[1]].every(c => list.some(p => p.name === c))) ordered = [...figure[1]].map(c => list.find(p => p.name === c));
  return { id: "slopes-all", values: into({ kind: diag ? "diagonals" : list.length === 3 ? "sides3" : "sides4" }, ordered) };
}

/* "find the slopes of these lines: 45°, 60°, 90°" */
function manyAngles(q) {
  const s = q.s;
  if (!/slopes?\b/i.test(s) || !/angle|inclination/i.test(s) || new RegExp(PAIR).test(q.open())) return null;
  const found = [...q.open().matchAll(/(\d+(?:\.\d+)?)\s*°/g)];
  const list = found.length ? found.map(m => +m[1]) : q.angles.filter(a => !a.expr).map(a => a.x);
  if (list.length < 2 || list.length > 3 || list.some(a => !(a >= 0 && a < 180))) return null;
  for (const m of found) q.used.push([m.index, m.index + m[0].length]);
  for (const a of q.angles) a.ok = true;
  /* "(1) 45° (2) 60°": the item numbers are not part of the question */
  for (const m of q.open().matchAll(/\(\s*(?:[1-3]|i{1,3})\s*\)/g)) q.used.push([m.index, m.index + m[0].length]);
  return { id: "slope-angles", values: { count: String(list.length), a1: list[0], a2: list[1], a3: list[2] === undefined ? 90 : list[2], text: {} } };
}

function read(q) {
  const s = q.s;
  const special = picked(q) || lettered(q) || fromTwo(q) || slopesAll(q) || manyAngles(q);
  if (special) return special;
  if (!new RegExp(PAIR).test(q.open())) return inclination(q);
  const list = points(q);
  if (/\borigin\b/i.test(s) && !list.some(p => p.name === "O" || p.x.x === 0 && p.y.x === 0)) list.push({ name: "O", x: { x: 0 }, y: { x: 0 }, at: s.search(/\borigin\b/i), end: 0, origin: true });
  if (!nameAll(q, list)) return unsure(T`I could not match the points to what is asked. Check the wording, or use Presets.`);
  /* the same point written twice counts once; one letter for two different points is a mistake */
  const pts = [];
  for (const p of list) {
    const old = pts.find(o => o.name === p.name);
    if (!old) pts.push(p);
    else if (!sameAs(old.x, p.x) || !sameAs(old.y, p.y)) return unsure(T`The question uses the letter ${p.name} for two different points.`);
  }
  /* "the slope of AB", "the distance between A and B": they must be points that are given, and the others are not needed */
  let direct = false;
  const about = q.targets, meant = [...about.matchAll(/(?<![A-Za-z∠Δ□⌒])([A-Z])([A-Z])(?![A-Za-z(])/g), ...about.matchAll(/\b(?:between|joining|from)\s+(?:the\s+)?(?:points?\s+)?([A-Z])\s+(?:and|to)\s+(?:the\s+)?(?:point\s+)?([A-Z])(?![A-Za-z(])/g)].map(m => [m[1], m[2]].sort().join(""));
  if (new Set(meant).size === 1 && /slope|gradient|distance|length|mid[- ]?point|how\s+far|\bfar\b|^\s*(?:the\s+)?(?:seg\s+)?[A-Z]{2}\s*$/i.test(about) && !/ratio|centroid|median|collinear|vert(?:ex|ices)|\btype\b/i.test(about)) {
    const [u, w] = meant[0], both = pts.filter(p => p.name === u || p.name === w);
    if (pts.length === 2 && both.length < 2) return unsure(T`I could not match the points to what is asked. Check the wording, or use Presets.`);
    if (pts.length > 2 && both.length === 2 && !symbols(pts).length) { pts.splice(0, pts.length, ...both); direct = !/mid/i.test(about); }
  }
  if (NOT_DONE.test(s)) return { status: "unsupported", message: T`The solver does not work this out from coordinates yet: it finds distances, types of figures, dividing points, centroids and slopes.` };

  const proof = /\b(?:prove|show\s+that|verify)\b|सिद्ध|साबित/i.test(s);
  const help = () => unsure(T`I could not match the points to what is asked. Check the wording, or use Presets.`);
  /* "B(r, s)" is a point to be found, not a given one */
  const open_ = pts.filter(p => p.x.sym && p.y.sym);
  if (open_.length > 1) return help();
  const wanted = open_[0] || null;
  if (wanted) pts.splice(pts.indexOf(wanted), 1);
  const nameFor = fallback => wanted ? wanted.name : fallback;
  const n = pts.length, syms = symbols(pts);
  if (syms.length > 2 || syms.length === 2 && syms[0] === syms[1]) return unsure(T`The unknown letter appears in more than one place, which is not covered yet.`);
  const axisX = /\bx[\s-]*ax[ie]s\b/i.test(s), axisY = /\by[\s-]*ax[ie]s\b/i.test(s);
  const slopeWord = /\bslopes?\b|gradient/i.test(s);
  const oneUnknown = () => syms.length === 1;
  const done = (id, values, notes) => {
    const asked = q.targets;
    for (const [key, re] of Object.entries(ASKS)) if (re.test(asked) && !(ALLOWS[id] || []).includes(key)) return unsure(T`This question asks more than one thing. Ask one part at a time.`);
    /* "find PB : PA" or "AP : AB" is another ratio than the AP : PB that is worked out here */
    const pair = (two_, x, y) => two_ === x + y || two_ === y + x;
    for (const m of s.matchAll(/\b([A-Z]{2})\s*[:\/]\s*([A-Z]{2})\b/g)) {
      if (!["section", "ratio", "axis-ratio"].includes(id) || !pair(m[1], values.a, values.p) || !pair(m[2], values.p, values.b)) return help();
    }
    const full = Object.assign({ text: {} }, values);
    if (wanted) {
      /* the point written with letters must be the one that comes out */
      const got = K.run(id, Object.assign(K.defaults(K.byId(id)), full));
      if (got.error) return { id, values: full, notes };
      const found = got.lesson.answers.map(a => /^([A-Z])\((.+), (.+)\)$/.exec(a)).find(a => a && a[1] === wanted.name);
      if (!found) return help();
      notes = [...(notes || []), `${wanted.x.sym} = ${found[2]}, ${wanted.y.sym} = ${found[3]}`];
    }
    return { id, values: full, notes };
  };
  /* which coordinate of which numbered point is unknown */
  const unknownAt = list_ => { for (let i = 0; i < list_.length; i++) for (const c of ["x", "y"]) if (list_[i][c].sym) return c + (i + 1); return null; };
  /* the point written next to a word, such as "centroid" */
  const beside = re => {
    const m = re.exec(s);
    if (!m) return null;
    const near = pts.filter(p => !p.origin).map(p => ({ p, gap: p.at >= m.index ? p.at - (m.index + m[0].length) : m.index - p.end })).filter(x => x.gap >= 0 && x.gap <= 28);
    near.sort((a, b) => a.gap - b.gap);
    return near.length ? near[0].p : null;
  };

  /* a ratio "2 : 3" */
  let ratio = null;
  q.take(/(\d+(?:\.\d+)?)\s*:\s*(\d+(?:\.\d+)?)/, m => { ratio = [+m[1], +m[2]]; });

  /* two of the given points are enough */
  if (direct && !proof) return done(slopeWord ? "slope" : "distance", into({}, pts));

  /* ---- collinear ---- */
  if (/collinear|(?:on|in)\s+(?:one|a|the\s+same)\s+(?:straight\s+)?line\b/i.test(s)) {
    if (n !== 3) return help();
    if (syms.length) {
      if (!oneUnknown()) return help();
      return done("slope-k", into({ cond: "collinear", unknown: unknownAt(pts) }, pts));
    }
    const negative = /\bnot\s+(?:be\s+)?collinear|non[\s-]*collinear/i.test(s);
    return done("collinear", into({ method: slopeWord ? "slope" : "distance", claim: proof && !negative ? "yes" : "ask" }, pts));
  }

  /* ---- equidistant ---- */
  if (/equi[\s-]*distant|same\s+distance|equal(?:ly)?\s+distan(?:t|ces?)/i.test(s)) {
    /* "P(x, 0)" names the point that is asked for */
    const onAxis = pts.find(p => p.x.sym && p.y.x === 0 || p.y.sym && p.x.x === 0);
    const rest = pts.filter(p => p !== onAxis);
    const ux = axisX || !!(onAxis && onAxis.x.sym), uy = axisY || !!(onAxis && onAxis.y.sym);
    if (ux || uy) {
      if (ux && uy || rest.length !== 2 || symbols(rest).length) return help();
      const named = q.match(/\bpoint\s+([A-Z])\b(?!\s*\()/);
      const name = onAxis ? onAxis.name : named && !rest.some(p => p.name === named[1]) ? named[1] : R.spare(rest.map(p => p.name), "P")[0];
      return done("equidistant", into({ axis: ux ? "x" : "y", p: name }, rest));
    }
    /* "find the point equidistant from A, B and C": all three come after the word. "Show that P is
       equidistant from A and B" is another question, and is not taken for this one */
    const from = s.search(/equi[\s-]*distant|same\s+distance|equal(?:ly)?\s+distan/i), after = s.slice(from);
    const all = rest.every(p => p.at > from || p.given !== false && new RegExp("\\b" + p.name + "\\b").test(after));
    if (rest.length === 3 && !syms.length && !proof && all) return done("circumcentre", into({ p: nameFor(R.spare(pts.map(p => p.name), "O")[0]) }, pts));
    return help();
  }

  /* ---- centre of a circle given by its diameter, and midpoints ---- */
  const parts = /trisect|(\d+|two|three|four|five|six)\s+(?:equal|congruent)\s+parts/i.exec(s);
  const middle = /mid[\s-]*points?\b|middle\s+point|\bdiameter\b/i.test(s);
  if (middle && !parts && !/\bratio\b/i.test(s) && !/\bmedians?\b|centroid/i.test(s)) {
    /* "M is the midpoint", "centre C": the letter says which point is the middle one */
    const namedMid = q.match(/\b([A-Z])\s*(?:\([^)]*\)\s*)?is\s+(?:the\s+)?(?:mid[\s-]*point|middle\s+point|cent(?:re|er))/) || q.match(/(?:[Mm]id[\s-]*point|[Cc]ent(?:re|er))\s+(?:is\s+)?([A-Z])\b/);
    const named_ = namedMid && pts.find(p => p.name === namedMid[1]);
    const asked = q.targets, wantsMiddle = !!namedMid && !named_ || /mid[\s-]*point|middle|cent(?:re|er)/i.test(asked) && !/\b(?:other\s+end|end[\s-]*points?\s+[A-Z])\b/i.test(asked);
    const given = named_ || beside(/mid[\s-]*point|middle\s+point|cent(?:re|er)/i);
    if (wantsMiddle) {
      if (n !== 2 || syms.length) return help();
      const name = q.match(/(?:mid[\s-]*point|cent(?:re|er))\s+(?:is\s+)?([A-Z])\b(?!\s*\()/);
      const free = nameFor(namedMid && !pts.some(p => p.name === namedMid[1]) ? namedMid[1] : name && !pts.some(p => p.name === name[1]) ? name[1] : R.spare(pts.map(p => p.name), "M")[0]);
      return done("midpoint", into({ find: "mid", m: free }, pts));
    }
    if (n === 2 && !syms.length) {
      if (!given) return help();
      const end = pts.find(p => p !== given);
      const seg = q.match(/\b(?:seg|segment|of|diameter)\s+([A-Z])([A-Z])\b/);
      const asks = /\bfind\b[^.]*?\b([A-Z])\b(?!\s*\()/.exec(asked ? "find " + asked : s);
      const second = nameFor(seg ? (seg[1] === end.name ? seg[2] : seg[1]) : asks && asks[1] !== end.name && asks[1] !== given.name ? asks[1] : R.spare([end.name, given.name], "B")[0]);
      const values = into({ find: "end", b: second }, [end]);
      return done("midpoint", other(values, given, "m", "m"));
    }
    /* "P(2, p) is the midpoint of A(…) and B(…). Find p." */
    if (n === 3 && oneUnknown() && given) {
      const ends = pts.filter(p => p !== given), sym = syms[0];
      if (given.x.sym || given.y.sym) {
        const c = given.x.sym ? "y" : "x", half = (ends[0][c].x + ends[1][c].x) / 2;
        if (Math.abs(half - given[c].x) > 1e-9) return { status: "wrong", message: T`${given.name} is not the midpoint: the known coordinate does not match.` };
        const d = given.x.sym ? "x" : "y";
        return done("midpoint", into({ find: "mid", m: given.name }, ends), [`${sym} = ${+((ends[0][d].x + ends[1][d].x) / 2).toFixed(4)}`]);
      }
      const hidden = ends.find(p => p.x.sym || p.y.sym), known = ends.find(p => p !== hidden);
      if (!hidden) return help();
      const c = hidden.x.sym ? "y" : "x", d = hidden.x.sym ? "x" : "y";
      if (Math.abs(2 * given[c].x - known[c].x - hidden[c].x) > 1e-9) return { status: "wrong", message: T`${given.name} is not the midpoint: the known coordinate does not match.` };
      const values = into({ find: "end", b: hidden.name }, [known]);
      return done("midpoint", other(values, given, "m", "m"), [`${sym} = ${+(2 * given[d].x - known[d].x).toFixed(4)}`]);
    }
    return help();
  }

  /* ---- equal parts ---- */
  if (parts) {
    const count = parts[1] ? two(parts[1]) : 3;
    q.take(/(\d+)\s+(?:equal|congruent)\s+parts/i);
    if (n !== 2 || syms.length || count < 2 || count > 6) return help();
    const whole = q.match(/(?<![A-Za-z])([A-Z])([A-Z])\s+is\s+divided|(?:[Ss]egment|[Ss]eg|[Dd]ivides?)\s+([A-Z])([A-Z])\b/), ab = whole && [whole[1] || whole[3], whole[2] || whole[4]];
    if (ab && pts.some(p => p.given !== false) && !pts.every(p => ab.includes(p.name))) return help();
    const named = q.match(/\bpoints?\s+([A-Z])\s*(?:,|and)\s/);
    const first = named && !pts.some(p => p.name === named[1]) ? named[1] : "P";
    return done("equal-parts", into({ parts: count, p: first }, pts));
  }

  /* ---- centre of the circle through three points ---- */
  const circle = /circum[\s-]*(?:cent|radius|circle)|cent(?:re|er)\s+(?:and\s+radius\s+)?of\s+(?:the\s+|a\s+)?circle|circle\s+(?:which\s+|that\s+)?(?:is\s+)?(?:passing|passes|drawn)\s+through|passes\s+through\s+the\s+points/i.test(s);
  /* a centre that is already written with its coordinates */
  const isCentre = p => /cent(?:re|er)(?:\s+of\s+(?:the\s+|a\s+|this\s+)?circle)?\s*(?:is\s+|at\s+|=\s*)?(?:the\s+)?(?:point\s+)?(?:[A-Z]\s*)?$/i.test(s.slice(0, p.at)) || p.end > 0 && /^\s*(?:is\s+|as\s+)?(?:the\s+|a\s+|its\s+)?cent(?:re|er)/i.test(s.slice(p.end));
  const centre = circle ? pts.find(isCentre) : null;
  if (circle && n === 3) {
    if (syms.length || proof || centre) return help();
    const named = q.match(/cent(?:re|er)\s+(?:is\s+)?([A-Z])\b(?!\s*\()/);
    const name = nameFor(named && !pts.some(p => p.name === named[1]) ? named[1] : R.spare(pts.map(p => p.name), "O")[0]);
    return done("circumcentre", into({ p: name }, pts));
  }
  /* two points give a radius only when one of them is the centre */
  if (circle && n === 2 && !syms.length) return centre && !proof && /radius/i.test(q.targets) ? done("distance", into({}, pts)) : help();

  /* ---- centroid ---- */
  if (/centroid/i.test(s)) {
    const asked = q.targets;
    const named = q.match(/centroid\s+([A-Z])\b(?!\s*\()/);
    const G = pts.find(p => p.origin) || pts.find(p => p.name === "G") || beside(/centroid/i);
    /* all three corners given: the centroid is what is asked */
    if (n === 3 && !syms.length && (/centroid/i.test(asked) || !G)) {
      const name = nameFor(named && !pts.some(p => p.name === named[1]) ? named[1] : R.spare(pts.map(p => p.name), "G")[0]);
      return done("centroid", into({ find: "g", g: name }, pts));
    }
    if (!G) return help();
    const ends = pts.filter(p => p !== G);
    /* corners with unknown coordinates: "A(h, −6) … Find h and k" */
    if (ends.length === 3 && (syms.length || G.origin)) {
      if (wanted) return help();
      if (G.x.sym || G.y.sym) {
        if (syms.length !== 1 || symbols(ends).length) return help();
        const c = G.x.sym ? "y" : "x", d = G.x.sym ? "x" : "y";
        const third = list_ => (list_[0][d].x + list_[1][d].x + list_[2][d].x) / 3;
        if (Math.abs((ends[0][c].x + ends[1][c].x + ends[2][c].x) / 3 - G[c].x) > 1e-9) return { status: "wrong", message: T`${G.name} is not the centroid: the known coordinate does not match.` };
        return done("centroid", into({ find: "g", g: G.name }, ends), [`${G[d].sym} = ${+third(ends).toFixed(4)}`]);
      }
      const at = c => { const i = ends.findIndex(p => p[c].sym); return i < 0 ? "none" : c + (i + 1); };
      if (ends.filter(p => p.x.sym).length > 1 || ends.filter(p => p.y.sym).length > 1) return help();
      const values = into({ ux: at("x"), uy: at("y") }, ends);
      delete values.sym;
      for (const p of ends) { if (p.x.sym) values.sx = p.x.sym; if (p.y.sym) values.sy = p.y.sym; }
      return done("centroid-k", other(values, G, "g", "g"));
    }
    if (ends.length !== 2 || syms.length) return help();
    const figure = q.match(/Δ\s*([A-Z]{3})\b/);
    const third = figure ? [...figure[1]].find(c => !ends.some(p => p.name === c)) : null;
    const asks = q.match(/(?:vertex|point|[Ff]ind)\s+([A-Z])\b(?!\s*\()/);
    const name = nameFor(third || (asks && !pts.some(p => p.name === asks[1]) ? asks[1] : R.spare(pts.map(p => p.name), "C")[0]));
    const values = into({ find: "c", c: name }, ends);
    return done("centroid", other(values, G, "g", "g"));
  }

  /* ---- medians ---- */
  if (/\bmedians?\b/i.test(s)) {
    if (n !== 3 || syms.length || !/length|long/i.test(s)) return help();
    const one = q.match(/\bmedian\s+([A-Z])([A-Z])\b/);
    const from = one ? pts.findIndex(p => p.name === one[1]) : -1;
    if (one && (from < 0 || pts.some(p => p.name === one[2]))) return help();
    return done("medians", into(one ? { which: String(from + 1), m: one[2] } : { which: "all" }, pts));
  }

  /* ---- ratios ---- */
  if (/\bratio\b|\bdivid(?:es?|ing|ed)\b/i.test(s) || /\b[A-Z]{2}\s*:\s*[A-Z]{2}\b/.test(s) || ratio) {
    if (ratio && !(ratio[0] > 0 && ratio[1] > 0)) return unsure(T`Both parts of the ratio must be more than 0.`);
    if (axisX || axisY) {
      if (ratio || n !== 2 || syms.length || axisX && axisY) return help();
      const named = q.match(/\bpoint\s+([A-Z])\b(?!\s*\()/);
      const name = named && !pts.some(p => p.name === named[1]) ? named[1] : R.spare(pts.map(p => p.name), "P")[0];
      return done("axis-ratio", into({ axis: axisX ? "x" : "y", p: name }, pts));
    }
    const join = /\bjoin(?:ing|\s+of)?\b|\bformed\s+by\b/i.exec(s);
    const seg = q.match(/\bdivid(?:es|e|ing|ed)\s+(?:the\s+)?(?:line\s+)?(?:segment\s+|seg\s+)?([A-Z])([A-Z])\b/) || q.match(/\b(?:segment|seg|line)\s+([A-Z])([A-Z])\b/);
    let endNames = seg ? [seg[1], seg[2]] : null;
    if (!endNames && join) { const after = pts.filter(p => p.at > join.index); if (after.length === 2) endNames = after.map(p => p.name); }
    if (!endNames) { const words = q.match(/\bjoin(?:ing)?\s+(?:of\s+)?(?:the\s+)?(?:points?\s+)?([A-Z])\s+and\s+([A-Z])\b/); if (words) endNames = [words[1], words[2]]; }
    const dividing = q.match(/\bpoint\s+([A-Z])\b/) || q.match(/\b([A-Z])\s*(?:\([^)]*\)\s*)?(?:which\s+)?divides\b/);

    if (ratio && n === 2) {
      if (syms.length) return help();
      const byName = endNames ? pts.filter(p => !endNames.includes(p.name)) : [];
      if (!byName.length) {
        /* both points are the ends; the order of the segment's name says which is first */
        const ordered = endNames && seg ? endNames.map(c => pts.find(p => p.name === c)) : pts;
        if (ordered.some(p => !p)) return help();
        const name = nameFor(dividing && !pts.some(p => p.name === dividing[1]) ? dividing[1] : R.spare(pts.map(p => p.name), "P")[0]);
        return done("section", into({ find: "p", m: ratio[0], n: ratio[1], p: name }, ordered));
      }
      if (byName.length !== 1) return help();
      const P = byName[0], end = pts.find(p => p !== P), first = end.name === endNames[0], second = endNames[first ? 1 : 0];
      if (end.name !== endNames[0] && end.name !== endNames[1] || wanted && wanted.name !== second) return help();
      const values = { find: first ? "b" : "a", m: ratio[0], n: ratio[1], [first ? "b" : "a"]: second };
      values[first ? "a" : "b"] = end.name; values.text = {};
      for (const c of ["x", "y"]) { const v = end[c]; values[c + (first ? 1 : 2)] = v.x; if (v.text) values.text[c + (first ? 1 : 2)] = v.text; }
      return done("section", other(values, P, "p", "p"));
    }
    if (ratio) return help();
    if (n !== 3) return help();
    /* which of the three points divides the segment through the other two */
    let P = null;
    if (endNames) { const rest = pts.filter(p => !endNames.includes(p.name)); if (rest.length === 1) P = rest[0]; }
    if (!P && join) { const before = pts.filter(p => p.at < join.index); if (before.length === 1) P = before[0]; }
    if (!P && dividing) P = pts.find(p => p.name === dividing[1]);
    if (!P) return help();
    let ends = pts.filter(p => p !== P);
    if (endNames && seg) { const ordered = endNames.map(c => ends.find(p => p.name === c)); if (ordered.every(Boolean)) ends = ordered; }
    if (symbols(ends).length || syms.length > 1) return help();
    const values = into({ unknown: P.x.sym ? "x" : P.y.sym ? "y" : "none" }, ends);
    return done("ratio", other(values, P, "p", "p"));
  }

  /* ---- quadrilaterals ---- */
  const quadWord = /parallelogram|rectangle|rhombus|square(?!d|s?\s+root|s?\s+of)|quadrilateral|trapezium|□|fourth\s+vertex/i.test(s);
  if (quadWord) {
    const figure = q.match(/(?:□|\b(?:parallelogram|rectangle|rhombus|square|trapezium|quadrilateral)\s+)\s*([A-Z]{4})\b/);
    const names = figure ? [...figure[1]] : null;
    if (n === 3 && /parallelogram|fourth/i.test(s)) {
      if (syms.length) return help();
      if (!/parallelogram/i.test(s)) return help();
      if (/\bpossible\b/i.test(s)) {
        const asks = q.match(/(?:fourth\s+vertex|vertex)\s+([A-Z])\b(?!\s*\()/);
        return done("fourth-any", into({ d: asks && !pts.some(p => p.name === asks[1]) ? asks[1] : R.spare(pts.map(p => p.name), "D")[0] }, pts));
      }
      let ordered = pts, fourth;
      const missing = names ? names.filter(c => !pts.some(p => p.name === c)) : [];
      if (names && missing.length === 1) {
        const i = names.indexOf(missing[0]);
        ordered = [1, 2, 3].map(k => pts.find(p => p.name === names[(i + k) % 4]));
        fourth = missing[0];
      } else {
        const asks = q.match(/(?:fourth\s+vertex|vertex|point|[Ff]ind)\s+([A-Z])\b(?!\s*\()/);
        fourth = nameFor(asks && !pts.some(p => p.name === asks[1]) ? asks[1] : R.spare(pts.map(p => p.name), "D")[0]);
      }
      const notes = names && missing.length === 1 ? [] : [T`The three points are taken as ${ordered[0].name}, ${ordered[1].name}, ${ordered[2].name} in order, with ${fourth} after them.`];
      return done("fourth-vertex", into({ d: fourth }, ordered), notes);
    }
    if (n !== 4 || syms.length) return help();
    let ordered = pts;
    if (names && names.every(c => pts.some(p => p.name === c))) ordered = names.map(c => pts.find(p => p.name === c));
    const claim = !proof ? "ask" : /\bsquare\b/i.test(s) ? "square" : /rhombus/i.test(s) ? "rhombus" : /rectangle/i.test(s) ? "rectangle" : /parallelogram/i.test(s) ? "parallelogram" : /trapezium/i.test(s) ? "trapezium" : "ask";
    if (/length|diagonals?\b/i.test(q.targets)) return unsure(T`This question asks more than one thing. Ask one part at a time.`);
    return done("quad-type", into({ claim, method: slopeWord ? "slope" : "distance" }, ordered));
  }

  /* ---- parallel lines ---- */
  if (/\bparallel\b(?!ogram)/i.test(s) && n === 4) {
    const lines_ = q.match(/\b(?:line|seg)?\s*([A-Z]{2})\b[^.]*?parallel\s+(?:to\s+)?(?:the\s+)?(?:line|seg)?\s*([A-Z]{2})\b/);
    let ordered = pts;
    if (lines_) { const o = [...lines_[1], ...lines_[2]].map(c => pts.find(p => p.name === c)); if (o.every(Boolean) && new Set(o).size === 4) ordered = o; }
    if (syms.length) {
      if (!oneUnknown()) return help();
      return done("slope-k", into({ cond: "parallel", unknown: unknownAt(ordered) }, ordered));
    }
    return done("parallel-lines", into({ claim: proof ? "yes" : "ask" }, ordered));
  }

  /* ---- triangles ---- */
  if (n === 3 && !syms.length && !proof && /can\b[^?]*?\bform(?:s|ed)?\s+(?:a\s+)?triangle|is\s+a\s+triangle\s+formed|do\s+(?:they|these)\b[^?]*?form\s+a\s+triangle/i.test(s)) {
    const [a, b, c] = pts, area = (b.x.x - a.x.x) * (c.y.x - a.y.x) - (b.y.x - a.y.x) * (c.x.x - a.x.x);
    const size = Math.hypot(b.x.x - a.x.x, b.y.x - a.y.x) * Math.hypot(c.x.x - a.x.x, c.y.x - a.y.x);
    if (Math.abs(area) <= 1e-9 * Math.max(1e-9, size)) return done("collinear", into({ method: "distance", claim: "ask", triangle: true }, pts));
    return done("triangle-type", into({ claim: "ask" }, pts));
  }
  if (n === 3 && /equilateral|isosceles|scalene|right[\s-]*angled|right\s+triangle|(?:type|kind)\s+of\s+(?:the\s+)?(?:triangle|Δ)|which\s+type|(?:vertices|sides?)\s+of\s+(?:a\s+|an\s+|the\s+)?(?:triangle|Δ)/i.test(s)) {
    if (syms.length) return help();
    const right = /right/i.test(s), iso = /isosceles/i.test(s);
    const claim = !proof ? "ask" : right && iso ? "right-isosceles" : /equilateral/i.test(s) ? "equilateral" : right ? "right" : iso ? "isosceles" : /scalene/i.test(s) ? "scalene" : "ask";
    return done("triangle-type", into({ claim }, pts));
  }

  /* ---- slopes ---- */
  if (slopeWord) {
    if (n !== 2) return help();
    if (syms.length) {
      let m = null;
      q.take(new RegExp("(?:slope|gradient)\\b[^.\\d√-]*?(" + TERM + ")", "i"), found => { m = coordinate(found[1]); });
      if (!m || !oneUnknown()) return help();
      const values = into({ cond: "slope", unknown: unknownAt(pts), m: m.x }, pts);
      if (m.text) values.text.m = m.text;
      return done("slope-k", values);
    }
    return done("slope", into({}, pts));
  }

  /* ---- distances ---- */
  if (/distance|how\s+far|\bfar\b|\blength\b|\bradius\b|\bfind\s+(?:seg\s+)?[A-Z]{2}\b/i.test(s)) {
    if (n !== 2) return n > 2 ? unsure(T`Ask for one distance at a time.`) : help();
    if (syms.length) {
      if (!oneUnknown()) return help();
      let d = null;
      q.take(new RegExp("(?:distance\\b[^=]*?\\bis|distance\\b[^=]*?=|\\bis|=)\\s*(" + NUMBER + ")(?:\\s*units?)?", "i"), found => { const v = coordinate(found[1]); if (v) d = v; });
      const byName = q.lengths.find(l => l.name === pts[0].name + pts[1].name || l.name === pts[1].name + pts[0].name);
      if (byName) { byName.ok = true; d = { x: byName.x, text: byName.text }; }
      if (!d) return help();
      const ordered = pts[0].x.sym || pts[0].y.sym ? [pts[1], pts[0]] : pts;
      const values = into({ unknown: ordered[1].x.sym ? "x2" : "y2", d: d.x }, ordered);
      if (d.text) values.text.d = d.text;
      return done("distance-k", values);
    }
    return done("distance", into({}, pts));
  }
  return { status: "unsupported", message: T`I cannot tell what is asked about these points. Check the wording, or choose the kind of question under Presets.` };
}
read.proofs = true;
/* first, so that "circle through three points" or "right angled triangle" with coordinates comes here */
R.RULES.unshift(read);
})(this);
