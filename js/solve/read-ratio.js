/* Reading rules for parallel lines and angle bisectors in the Similarity chapter. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const R = node ? require("./read.js") : g.SolveReader, T = (node ? require("../i18n.js") : g.I18N).T;
const { unsure, numbers, value, V } = R;
const unclear = () => unsure(T`I cannot tell surely what this question asks me to find. Check the wording, or use Presets.`);
const missing = () => unsure(T`The question does not give enough to find what it asks, or I could not read all of it.`);
const sorted = s => [...s].sort().join("");
const sameSet = (a, b) => sorted(a) === sorted(b);
const SEG = /(?<![A-Za-z])([A-Z]{2})(?![A-Za-z])/;
const VAR = /(?<![A-Za-z])x(?![A-Za-z])/;
const triNames = q => [...new Set([...q.s.matchAll(/Δ\s*([A-Z]{3})(?![A-Za-z])/g)].map(m => m[1]))];
const takeFigureNumber = q => q.take(/fig(?:ure)?\.?\s*(?:no\.?\s*)?\d+(?:\.\d+)?/i, () => true);
const PAR = /(?<![A-Za-z])([A-Z]{2})\s*(?:is\s+)?parallel\s+(?:to\s+)?(?:line\s+|ray\s+)?([A-Z]{2})(?![A-Za-z])/;
const parallelMarks = q => [...q.s.matchAll(new RegExp(PAR.source, "g"))];
const takeParallel = q => q.take(PAR, () => true);
/* "A-D-B" says which point is in the middle */
function betweens(q) {
  const out = [];
  q.take(/(?<![A-Za-z])([A-Z])\s*-\s*([A-Z])\s*-\s*([A-Z])(?![A-Za-z])/, m => { out.push([m[1], m[2], m[3]]); });
  return out;
}
/* a length from the text, or else from the diagram of the photo */
function known(q, a, b) {
  const typed = q.seg(a, b);
  if (typed) return typed;
  for (let i = 0; i < (q.figures || []).length; i++) {
    const hit = (q.figures[i].lengths || []).find(l => sameSet(l[0] + l[1], a + b));
    if (hit) { q.shown = i; return { x: hit[2], text: hit[3] || null }; }
  }
  return null;
}

/* ---------- a line across a triangle, parallel to its third side ---------- */
/* the apex, and on each side a point of the line (m) and the end of the base (e) */
function layouts(tri, pairs) {
  const out = [];
  for (const [line, base] of pairs) {
    if (![...base].every(c => tri.includes(c)) || [...line].some(c => tri.includes(c))) continue;
    const top = [...tri].find(c => !base.includes(c));
    const inOrder = tri.indexOf(base[0]) < tri.indexOf(base[1]);
    for (const m of [line, line[1] + line[0]]) out.push({ top, sides: [{ m: m[0], e: base[0] }, { m: m[1], e: base[1] }], usual: inOrder && m === line });
  }
  return out;
}
/* which side and which part of it a two-letter length is */
function roleOf(lay, seg) {
  for (let i = 0; i < 2; i++) {
    const { m, e } = lay.sides[i];
    if (sameSet(seg, lay.top + m)) return [i, "top"];
    if (sameSet(seg, m + e)) return [i, "bottom"];
    if (sameSet(seg, lay.top + e)) return [i, "whole"];
  }
  return null;
}
const ORDER = ["top", "bottom", "whole"];
/* "A-D-C, B-E-C and DE ∥ AB" names the triangle without saying its name */
function triangles(q) {
  const named = triNames(q), marks = parallelMarks(q);
  if (named.length || marks.length !== 1) return named;
  const [, x, y] = marks[0];
  const middles = [...q.s.matchAll(/(?<![A-Za-z])([A-Z])\s*-\s*([A-Z])\s*-\s*([A-Z])(?![A-Za-z])/g)].map(m => ({ m: m[2], ends: m[1] + m[3] }));
  for (const [line, base] of [[x, y], [y, x]]) {
    const [p, r] = [...line].map(c => middles.find(k => k.m === c));
    if (!p || !r) continue;
    const top = [...p.ends].find(c => r.ends.includes(c));
    if (top && sameSet(base, p.ends.replace(top, "") + r.ends.replace(top, "")) && !base.includes(top)) return [[...top + base].sort().join("")];
  }
  return [];
}
/* every length in the question must have one place on the two sides */
function place(q, names, known_) {
  const tri = known_ ? [known_] : triangles(q), marks = parallelMarks(q);
  if (tri.length !== 1 || marks.length !== 1) return null;
  const [, x, y] = marks[0];
  const middles = betweens(q);
  let fits = layouts(tri[0], [[x, y], [y, x]]).filter(lay => names.every(n => roleOf(lay, n)));
  fits = fits.filter(lay => middles.every(([a, mid, b]) => lay.sides.some(s => mid === s.m && sameSet(a + b, lay.top + s.e))));
  /* when the lengths fit both ways, only the usual writing is taken: "DE ∥ BC" in ΔABC has D on AB and E on AC */
  if (fits.length > 1) fits = fits.filter(lay => lay.usual);
  return fits.length === 1 ? fits[0] : null;
}

const FIND_PART = { top: "ae", bottom: "ec", whole: "ac" };
function parallelLength(q) {
  if (!q.has(/parallel/i) || q.has(/\barea|similar|~|□|trapezium|quadrilateral|bisect|\bprove|whether/i)) return null;
  if (triangles(q).length !== 1 || parallelMarks(q).length !== 1 || !q.targets) return null;
  let xSeg = null;
  q.take(/(?<![A-Za-z])([A-Z]{2})\s*=\s*x(?![A-Za-z0-9])(?!\s*[+-])/, m => { xSeg = m[1]; });
  const want = q.want([["seg", SEG], ["var", VAR]]);
  if (!want.clean || want.found.length !== 1) return null;
  const asked = want.has("var") ? xSeg : want.all("seg")[0].g[0];
  if (!asked) return null;
  const base = parallelMarks(q)[0].slice(1);
  /* the line itself or the base is asked: that is the other kind of question */
  if (base.some(s => sameSet(s, asked))) return null;
  const given = q.lengths.map(l => l.name).filter((n, i, all) => all.findIndex(m => sameSet(m, n)) === i);
  const lay = place(q, [...given, asked]);
  if (!lay) return null;
  /* lengths that only the diagram has */
  for (const s of lay.sides) for (const [a, b] of [[lay.top, s.m], [s.m, s.e], [lay.top, s.e]]) {
    if (!sameSet(a + b, asked) && !given.some(n => sameSet(n, a + b))) { const l = known(q, a, b); if (l) given.push(a + b); }
  }
  const [askSide, askPart] = roleOf(lay, asked), first = 1 - askSide;
  const sides = [0, 1].map(i => {
    const got = {};
    for (const n of given) { const [side, part] = roleOf(lay, n); if (side === i) got[part] = known(q, n[0], n[1]); }
    return got;
  });
  const two = ORDER.filter(k => sides[first][k]), one = ORDER.filter(k => sides[askSide][k]);
  if (two.length !== 2 || one.length !== 1 || sides[askSide][askPart]) return missing();
  takeParallel(q); takeFigureNumber(q);
  const pair = { top: "ad", bottom: "db", whole: "ab" };
  const s1 = lay.sides[first], s2 = lay.sides[askSide];
  return { id: "bpt", values: Object.assign(numbers({ x1: sides[first][two[0]], x2: sides[first][two[1]], y: sides[askSide][one[0]] }),
    { pair: `${pair[two[0]]}-${pair[two[1]]}`, known: FIND_PART[one[0]], find: FIND_PART[askPart], a: lay.top, b: s1.e, c: s2.e, d: s1.m, e: s2.m }) };
}

/* "AD = x, DB = x - 2, AE = x + 2, EC = x - 1" with DE ∥ BC */
function parallelWithX(q) {
  if (!q.has(/parallel/i) || q.has(/\barea|similar|~|□|trapezium|quadrilateral|bisect|\bprove/i) || !q.has(WITH_X)) return null;
  if (triangles(q).length !== 1 || parallelMarks(q).length !== 1 || !q.targets) return null;
  const all = [...q.s.matchAll(new RegExp(WITH_X.source, "g"))], names = all.map(m => m[1]);
  /* a single plain "CE = x" is an ordinary unknown length */
  if (all.length === 1 && !all[0][2] && !all[0][4]) return null;
  const given = [...names, ...q.lengths.map(l => l.name)].filter((n, i, all) => all.findIndex(m => sameSet(m, n)) === i);
  const lay = place(q, given);
  if (!lay || given.some(n => roleOf(lay, n)[1] === "whole")) return null;
  const parts = [[0, "top"], [0, "bottom"], [1, "top"], [1, "bottom"]], got = [];
  let odd = false;
  const slot = name => { const [side, part] = roleOf(lay, name); return parts.findIndex(([i, p]) => i === side && p === part); };
  q.take(WITH_X, m => {
    const k = slot(m[1]);
    if (k < 0 || got[k]) { odd = true; return false; }
    got[k] = [m[2] ? +m[2] : 1, m[4] ? (m[3] === "-" ? -1 : 1) * +m[4] : 0];
  });
  for (const l of q.lengths) { const k = slot(l.name); if (k >= 0 && !got[k]) { got[k] = [0, l.x]; l.ok = true; } }
  const want = q.want([["var", VAR]]);
  if (odd || !want.clean || !want.has("var")) return unclear();
  if ([0, 1, 2, 3].some(k => !got[k])) return missing();
  takeParallel(q); takeFigureNumber(q);
  const [[p1, q1], [p2, q2], [p3, q3], [p4, q4]] = got, [s, t] = lay.sides;
  return { id: "bpt-x", values: { p1, q1, p2, q2, p3, q3, p4, q4, a: lay.top, b: s.e, c: t.e, d: s.m, e: t.m, text: {} } };
}

/* "state whether line NM is parallel to side RQ" */
function parallelCheck(q) {
  if (!q.has(/parallel/i) || q.has(/\barea|similar|~|□|trapezium|quadrilateral|bisect|\bfind\b|\bprove/i)) return null;
  if (!q.has(/\bwhether\b|\bstate\b|\bdecide\b|\bcheck\b|\bexamine\b|(?:^|[.?]\s*)(?:is|are)\b/i)) return null;
  const given = q.lengths.map(l => l.name).filter((n, i, all) => all.findIndex(m => sameSet(m, n)) === i);
  const lay = place(q, given);
  if (!lay || q.targets) return null;
  /* name the sides in the order the triangle is named */
  const tri = triangles(q)[0];
  if (tri.indexOf(lay.sides[0].e) > tri.indexOf(lay.sides[1].e)) lay.sides.reverse();
  const sides = [0, 1].map(i => {
    const got = {};
    for (const n of given) { const [side, part] = roleOf(lay, n); if (side === i) got[part] = known(q, n[0], n[1]); }
    return got;
  });
  const have = sides.map(s => ORDER.filter(k => s[k]));
  if (have.some(h => h.length !== 2)) return missing();
  takeParallel(q); takeFigureNumber(q);
  const word = { top: "am", bottom: "mb", whole: "ab" };
  const kind = h => `${word[h[0]]}-${word[h[1]]}`;
  return { id: "bpt-converse", values: Object.assign(numbers({ x1: sides[0][have[0][0]], x2: sides[0][have[0][1]], y1: sides[1][have[1][0]], y2: sides[1][have[1][1]] }),
    { g1: kind(have[0]), g2: kind(have[1]), a: lay.top, b: lay.sides[0].e, c: lay.sides[1].e, d: lay.sides[0].m, e: lay.sides[1].m }) };
}

/* ---------- the angle bisector theorem ---------- */
const RAY = /(?<![A-Za-z])([A-Z])([A-Z])\s*(?:is\s+)?(?:(?:a|an|the)\s+)?(?:angle\s+|internal\s+)?(?:bisector\s+of|bisects)\s+(?:the\s+)?∠\s*([A-Z]{1,3})(?![A-Za-z])/;
const OF = /bisector\s+of\s+(?:the\s+)?∠\s*([A-Z]{1,3})(?:\s+(?:of|in)\s+Δ\s*[A-Z]{3})?\s+(?:meets|intersects|cuts)\s+(?:the\s+)?(?:side\s+)?([A-Z]{2})\s+(?:at|in)\s+(?:the\s+)?(?:point\s+)?([A-Z])(?![A-Za-z])/;
/* corner a, the ends b and c of the opposite side, and the point d on it */
function bisectorParts(q) {
  let corner, angle, d, sideNamed = null;
  const ray = q.match(RAY), of = q.match(OF);
  if (ray) {
    angle = ray[3]; corner = angle.length === 3 ? angle[1] : angle;
    if (angle.length === 2 || (ray[1] !== corner && ray[2] !== corner)) return null;
    d = ray[1] === corner ? ray[2] : ray[1];
  } else if (of) {
    angle = of[1]; corner = angle.length === 3 ? angle[1] : angle; sideNamed = of[2]; d = of[3];
    if (angle.length === 2) return null;
  } else return null;
  const tri = triNames(q).find(t => t.includes(corner) && !t.includes(d)) || (angle.length === 3 ? angle : null);
  if (!tri || tri.includes(d)) return null;
  const [b, c] = [...tri].filter(x => x !== corner);
  if (sideNamed && !sameSet(sideNamed, b + c)) return null;
  if (angle.length === 3 && !sameSet(angle, tri)) return null;
  return { a: corner, b, c, d };
}
const takeBisector = q => { q.take(RAY, () => true); q.take(OF, () => true); takeParallel(q); takeFigureNumber(q); };
const segmentsOf = p => ({ ab: [p.a, p.b], ac: [p.a, p.c], bd: [p.b, p.d], dc: [p.d, p.c], bc: [p.b, p.c] });
const keyOf = (p, name) => Object.entries(segmentsOf(p)).find(([, s]) => sameSet(s.join(""), name))?.[0] || null;

/* "AB = x, BC = x + 5, AD = x - 2, DC = x + 2" */
const WITH_X = /(?<![A-Za-z])([A-Z]{2})\s*=\s*(\d+(?:\.\d+)?)?\s*x(?![A-Za-z0-9])(?:\s*([+-])\s*(\d+(?:\.\d+)?))?/;
function bisectorWithX(q) {
  if (!q.has(/bisect/i) || q.has(/\barea|\bprove/i) || !q.has(WITH_X)) return null;
  const p = bisectorParts(q);
  if (!p) return null;
  const sides = {};
  let odd = false;
  q.take(WITH_X, m => {
    const key = keyOf(p, m[1]);
    if (!key || sides[key]) { odd = true; return false; }
    sides[key] = [m[2] ? +m[2] : 1, m[4] ? (m[3] === "-" ? -1 : 1) * +m[4] : 0];
  });
  for (const [key, s] of Object.entries(segmentsOf(p))) { const l = sides[key] ? null : q.seg(...s); if (l) sides[key] = [0, l.x]; }
  const want = q.want([["var", VAR]]);
  if (odd || !want.clean || !want.has("var")) return unclear();
  if (!["ab", "ac", "bd", "dc"].every(k => sides[k]) || sides.bc) return missing();
  takeBisector(q);
  const [p1, q1] = sides.ab, [p2, q2] = sides.ac, [p3, q3] = sides.bd, [p4, q4] = sides.dc;
  return { id: "bisector-x", values: Object.assign({ p1, q1, p2, q2, p3, q3, p4, q4, text: {} }, p) };
}

function bisectorCheck(q) {
  if (!q.has(/bisect/i) || !q.has(/(?:^|[.?]\s*)is\s+(?:ray\s+|line\s+)?[A-Z]{2}\s+(?:the|a|an)\s+(?:angle\s+)?bisector|\bwhether\b[^.?]*bisect/i)) return null;
  const m = q.match(/(?<![A-Za-z])([A-Z])([A-Z])\s+(?:(?:is\s+)?(?:the|a|an)\s+(?:angle\s+)?bisector\s+of|bisects)\s+(?:the\s+)?∠\s*([A-Z]{3})(?![A-Za-z])/);
  if (!m) return unclear();
  const [, one, two, angle] = m, corner = angle[1], d = one === corner ? two : two === corner ? one : null;
  if (!d || angle.includes(d)) return unclear();
  const [b, c] = [...angle].filter(x => x !== corner), p = { a: corner, b, c, d };
  const got = {};
  for (const key of ["ab", "ac", "bd", "dc"]) got[key] = known(q, ...segmentsOf(p)[key]);
  if (!Object.values(got).every(Boolean)) return missing();
  if (q.targets) return unclear();
  betweens(q);
  q.take(/(?<![A-Za-z])[A-Z]{2}\s+(?:(?:is\s+)?(?:the|a|an)\s+(?:angle\s+)?bisector\s+of|bisects)/, () => true);
  takeFigureNumber(q);
  return { id: "bisector-check", values: Object.assign(numbers(got), p) };
}

function bisectorLength(q) {
  if (!q.has(/bisect/i) || q.has(/\barea|\bprove|parallel|trapezium|quadrilateral|□|perpendicular\s+bisector|circle|diagonal/i) || !q.targets) return null;
  if (q.has(/bisectors\s+of\s+∠/i)) return null;
  const p = bisectorParts(q);
  if (!p) return null;
  betweens(q);
  const want = q.want([["seg", SEG]]);
  if (!want.clean || !want.found.length) return unclear();
  const asked = [...new Set(want.all("seg").map(f => keyOf(p, f.g[0])))];
  if (asked.some(k => !k)) return unclear();
  const got = {};
  for (const [key, s] of Object.entries(segmentsOf(p))) got[key] = asked.includes(key) ? null : known(q, ...s);
  const given = Object.keys(got).filter(k => got[k]);
  takeBisector(q);
  if (asked.length === 2 && sameSet(asked.join(""), "bddc")) {
    if (!(got.ab && got.ac && got.bc) || given.length !== 3) return missing();
    return { id: "bisector", values: Object.assign(numbers({ ab: got.ab, ac: got.ac, bc: got.bc }), { find: "parts" }, p) };
  }
  if (asked.length !== 1 || asked[0] === "bc") return unclear();
  const find = asked[0];
  /* a side of the angle is asked and the whole third side is given with one of its parts */
  const have = (find === "ab" || find === "ac") && got.bc && !got.bd !== !got.dc ? (got.bd ? "bd" : "dc") : "both";
  const need = have === "both" ? ["ab", "ac", "bd", "dc"].filter(k => k !== find) : [find === "ab" ? "ac" : "ab", have, "bc"];
  if (!need.every(k => got[k]) || given.length !== 3) return missing();
  return { id: "bisector", values: Object.assign(numbers(Object.fromEntries(need.map(k => [k, got[k]]))), { find, have }, p) };
}

/* ---------- bisectors of two angles of a triangle ---------- */
function incentre(q) {
  if (!q.has(/bisectors/i) || q.has(/\barea|\bprove|parallel/i)) return null;
  const tri = triNames(q)[0];
  const meet = q.match(/bisectors\s+of\s+∠\s*([A-Z])\s*(?:and|,)\s*∠\s*([A-Z])\s+(?:intersect|meet)s?\s+(?:each\s+other\s+)?(?:at|in)\s+(?:the\s+)?(?:point\s+)?([A-Z])(?![A-Za-z])/i);
  if (!tri || !meet) return null;
  const [, b, c, x] = meet, a = [...tri].find(k => k !== b && k !== c);
  const cross = q.match(/(?<![A-Za-z])([A-Z]{2})\s+(?:intersects|meets|cuts)\s+(?:the\s+)?(?:side\s+)?([A-Z]{2})\s+(?:at|in)\s+(?:the\s+)?(?:point\s+)?([A-Z])(?![A-Za-z])/);
  if (!a || !tri.includes(b) || !tri.includes(c) || !cross || !sameSet(cross[1], a + x) || !sameSet(cross[2], b + c)) return unclear();
  const y = cross[3];
  const asked = q.match(/(?:find|calculate|determine)[^.?]*?(?<![A-Za-z])([A-Z]{2})\s*(?:\/|:)\s*([A-Z]{2})(?![A-Za-z])/i) || q.match(/(?<![A-Za-z])([A-Z]{2})\s*(?:\/|:)\s*([A-Z]{2})\s*=\s*\?/);
  if (!asked || !sameSet(asked[1], a + x) || !sameSet(asked[2], x + y)) return unclear();
  const got = { ab: known(q, a, b), ac: known(q, a, c), bc: known(q, b, c) };
  if (!Object.values(got).every(Boolean)) return missing();
  takeFigureNumber(q);
  return { id: "incentre-ratio", values: Object.assign(numbers(got), { a, b, c, x, y }) };
}

/* ---------- parallel lines cutting two transversals ---------- */
const CHAIN = /(?<![A-Za-z])[A-Z]{2}(?:\s*(?:is\s+)?parallel\s+(?:to\s+)?(?:line\s+|ray\s+)?[A-Z]{2}){2,3}(?![A-Za-z])/;
/* "PA, QB, RC and SD are perpendicular to line AD" */
const UPRIGHT = /(?<![A-Za-z])([A-Z]{2}(?:\s*,\s*[A-Z]{2})*\s*,?\s*and\s+[A-Z]{2})\s+(?:are\s+)?(?:all\s+|each\s+)?(?:(?:are\s+)?perpendiculars?\s+(?:to|on)|⊥)\s*(?:the\s+)?(?:line\s+)?([A-Z]{2})(?![A-Za-z])/;
function transversals(q) {
  /* not q.match: the word "and" sits inside the list of lines */
  const upright = q.s.match(UPRIGHT);
  if (!(q.has(/parallel/i) || upright) || q.has(/\barea|similar|~|Δ|bisect|\bprove/i) || !q.targets) return null;
  const chain = upright ? [upright[1]] : q.match(CHAIN);
  if (!chain || (upright && ![3, 4].includes(chain[0].match(/[A-Z]{2}/g).length))) return null;
  const lines = chain[0].match(/[A-Z]{2}/g), n = lines.length;
  if (new Set(lines.join("")).size !== 2 * n) return unclear();
  let xSeg = null;
  q.take(/(?<![A-Za-z])([A-Z]{2})\s*=\s*x(?![A-Za-z0-9])(?!\s*[+-])/, m => { xSeg = m[1]; });
  const want = q.want([["seg", SEG], ["var", VAR]]);
  if (!want.clean || !want.found.length || (want.has("var") && !xSeg)) return unclear();
  const asked = want.found.map(f => (f.key === "var" ? xSeg : f.g[0])).filter((s, i, all) => all.findIndex(m => sameSet(m, s)) === i);
  /* "CE = x" must itself be one of the things asked */
  if (xSeg && !asked.some(s => sameSet(s, xSeg))) return unclear();
  const given = q.lengths.map(l => l.name).filter((s, i, all) => all.findIndex(m => sameSet(m, s)) === i);
  const answers = [];
  for (let turn = 0; turn < 1 << n; turn++) {
    const ends = lines.map((l, i) => turn >> i & 1 ? l[1] + l[0] : l);
    const rails = [0, 1].map(k => ends.map(e => e[k]).join(""));
    /* where a length lies: part i of a transversal, or the whole of it */
    const role = s => {
      for (let k = 0; k < 2; k++) {
        for (let i = 0; i + 1 < n; i++) if (sameSet(s, rails[k][i] + rails[k][i + 1])) return [k, i];
        if (sameSet(s, rails[k][0] + rails[k][n - 1])) return [k, "total"];
      }
      return null;
    };
    if (![...given, ...asked].every(role)) continue;
    /* the line they are perpendicular to is the one whose parts are all given */
    if (upright && !sameSet(upright[2], rails[1 - role(asked[0])[0]][0] + rails[1 - role(asked[0])[0]][n - 1])) continue;
    const askRail = role(asked[0])[0];
    if (asked.some(s => role(s)[0] !== askRail) || asked.every(s => role(s)[1] === "total")) continue;
    const first = 1 - askRail;
    const onFirst = given.filter(s => role(s)[0] === first), onSecond = given.filter(s => role(s)[0] === askRail);
    const parts = onFirst.filter(s => role(s)[1] !== "total");
    if (parts.length !== n - 1 || onFirst.length !== n - 1 || onSecond.length !== 1) continue;
    const at = Array.from({ length: n - 1 }, (_, i) => parts.find(s => role(s)[1] === i));
    const k = role(onSecond[0])[1];
    /* everything asked must be what gets answered */
    if (asked.some(s => role(s)[1] === k)) continue;
    const total = asked.some(s => role(s)[1] === "total");
    if (total && k === "total") continue;
    answers.push({ at, k: String(k), g: onSecond[0], p: rails[first], r: rails[askRail], total: total ? "yes" : "no" });
  }
  if (!answers.length) return missing();
  const shape = a => JSON.stringify([a.at.map(sorted), a.k, a.total]);
  if (new Set(answers.map(shape)).size !== 1) return unclear();
  const a = answers[0];
  q.take(upright ? UPRIGHT : CHAIN, () => true); takeFigureNumber(q);
  const part = i => q.seg(a.at[i][0], a.at[i][1]);
  return { id: "intercepts", values: Object.assign(numbers({ a: part(0), b: part(1), c: n === 4 ? part(2) : null, g: q.seg(a.g[0], a.g[1]) }),
    { perp: upright ? "yes" : "no", n: String(n), known: a.k, total: a.total, p1: a.p[0], p2: a.p[1], p3: a.p[2], p4: a.p[3] || "E", q1: a.r[0], q2: a.r[1], q3: a.r[2], q4: a.r[3] || "F" }) };
}

/* ---------- shadows at the same time ---------- */
/* both heights are said together, and each pole is then called the smaller or the bigger one */
function twoPoles(q) {
  const M = "\\s*(?:m\\b\\.?|metres?|meters?|cm)";
  const heights = q.s.match(new RegExp(`heights?\\s+(?:of\\s+)?(${V})(?:${M})?\\s+and\\s+(${V})${M}`, "i"));
  const small = "(?:smaller|shorter)", big = "(?:bigger|taller|longer|larger|greater)";
  const given = q.s.match(new RegExp(`shadow\\s+of\\s+(?:the\\s+)?(${small}|${big})\\s+(?:pole|one|tree|tower|building|post|stick)\\s+is\\s+(${V})${M}`, "i"));
  const asked = q.s.match(new RegExp(`(?:find|calculate|determine|what\\s+is)[^.?]*?shadow\\s+of\\s+(?:the\\s+)?(${small}|${big})`, "i"));
  if (!heights || !given || !asked) return null;
  for (const m of [heights, given]) q.take(new RegExp(m[0].replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), () => true);
  const isBig = w => new RegExp(big, "i").test(w), hs = [value(heights[1]).x, value(heights[2]).x];
  if (hs[0] === hs[1] || isBig(given[1]) === isBig(asked[1])) return unclear();
  const pick = w => (isBig(w) ? Math.max(...hs) : Math.min(...hs));
  return { id: "shadows", values: Object.assign(numbers({ h1: { x: pick(given[1]) }, s1: value(given[2]), h2: { x: pick(asked[1]) } }), { find: "s" }) };
}
/* words that turn from the first object to the second */
const HARD_CUT = /at\s+(?:the\s+)?(?:same|that)\s+(?:time|instant|moment)|\bwhile\b|\bwhereas\b|\bwhen\b|;/gi;
const OTHER_OBJECT = /[.?](?=\s+[A-Z])|(?:\band\b|,)\s+(?=(?:a|an|another|the)\s+(?:[\d.]+\s*(?:c?m|ft|met\w+)\s+(?:high\s+|tall\s+|long\s+)?)?(?:vertical\s+)?(?:flag\s*)?(?:pole|tower|building|tree|stick|post|man|woman|boy|girl))/gi;
function shadows(q) {
  if (!q.has(/shadow/i) || q.has(/\barea|ladder|\bangle\s+of\s+(?:elevation|depression)|∠|sun'?s?\s+(?:rays?\s+)?(?:make|altitude|elevation)/i)) return null;
  const two = twoPoles(q);
  if (two) return two;
  const found = [];
  const put = kind => m => { found.push({ kind, v: value(m[1]), at: m.index }); };
  const M = "\\s*(?:m\\b\\.?|metres?|meters?|cm)";
  q.take(new RegExp(`shadow\\s+(?:of\\s+(?:it\\s+|the\\s+\\w+\\s+)?)?(?:(?:is|of\\s+length|length|which\\s+is|measuring|that\\s+is)\\s+)?(${V})${M}(?:\\s+long)?`, "i"), put("s"));
  q.take(new RegExp(`(${V})${M}\\s+long\\s+shadow`, "i"), put("s"));
  q.take(new RegExp(`(?:height|length)\\s+of\\s+(?:a|an|the)\\s+(?:vertical\\s+)?(?:pole|tower|building|tree|post|stick|lamp\\s*post|flag\\s*(?:staff|pole|post))\\s+is\\s+(${V})${M}`, "i"), put("h"));
  q.take(new RegExp(`(?:pole|tower|building|tree|post|stick|lamp\\s*post|flag\\s*(?:staff|pole|post))\\s+(?:of\\s+)?(?:(?:a\\s+)?(?:height|length)\\s+(?:of\\s+)?)?(${V})${M}(?:\\s+(?:high|tall|long))?`, "i"), put("h"));
  q.take(new RegExp(`(${V})${M}\\s+(?:high|tall|long)(?!\\s+shadow)`, "i"), put("h"));
  q.take(new RegExp(`\\b(?:of\\s+)?height\\s+(?:is\\s+|of\\s+)?(${V})${M}`, "i"), put("h"));
  if (found.length !== 3) return missing();
  found.sort((a, b) => a.at - b.at);
  /* one object has both its height and its shadow. Which two numbers are its own is told by where the
     question turns from one object to the other, never by the order alone */
  const splits = re => { const cuts = [...q.s.matchAll(re)].map(m => m.index); return [0, 1].map(i => cuts.some(c => c > found[i].at && c < found[i + 1].at)); };
  let [early, late] = splits(HARD_CUT);
  if (!early && !late) [early, late] = splits(OTHER_OBJECT);
  if (early === late) return unclear();
  const first = late ? found.slice(0, 2) : found.slice(1), third = late ? found[2] : found[0];
  if (first[0].kind === first[1].kind) return unclear();
  const h1 = first.find(f => f.kind === "h").v, s1 = first.find(f => f.kind === "s").v;
  const find = third.kind === "s" ? "h" : "s";
  const asks = q.s.match(/(?:find|calculate|determine|what\s+(?:is|will\s+be)|how\s+(?:high|tall|long))[^.?]*/i);
  if (!asks) return unclear();
  const wantsShadow = /shadow/i.test(asks[0]), wantsHeight = /height|how\s+(?:high|tall)/i.test(asks[0]);
  if ((find === "s" && !wantsShadow) || (find === "h" && (!wantsHeight || wantsShadow))) return unclear();
  return { id: "shadows", values: Object.assign(numbers(find === "h" ? { h1, s1, s2: third.v } : { h1, s1, h2: third.v }), { find }) };
}

/* ---------- a line parallel to the base, the side cut in a given ratio ---------- */
function parallelSides(q) {
  if (!q.has(/parallel/i) || q.has(/\barea|similar|~|□|trapezium|quadrilateral|bisect|\bprove/i)) return null;
  if (triNames(q).length > 1 || parallelMarks(q).length !== 1 || !q.targets) return null;
  let ratio = null;
  q.take(/(?<![A-Za-z\d.])(\d+(?:\.\d+)?)\s*([A-Z]{2})\s*=\s*(\d+(?:\.\d+)?)\s*([A-Z]{2})(?![A-Za-z])/, m => { ratio = { s: m[2], x: +m[3], t: m[4], y: +m[1] }; });
  if (!ratio) q.take(/(?<![A-Za-z])([A-Z]{2})\s*(?::|\/)\s*([A-Z]{2})\s*=\s*(\d+(?:\.\d+)?)\s*(?::|\/)\s*(\d+(?:\.\d+)?)/, m => { ratio = { s: m[1], x: +m[3], t: m[2], y: +m[4] }; });
  if (!ratio) return null;
  const [, one, two] = parallelMarks(q)[0];
  const want = q.want([["seg", SEG]]);
  if (!want.clean || want.found.length !== 1) return unclear();
  const asked = want.all("seg")[0].g[0];
  /* AX and BX share the point X; the end that is not on the base is the corner of the triangle */
  let tri = triangles(q)[0];
  if (!tri) {
    const x = [...ratio.s].find(c => ratio.t.includes(c)), ends = x ? (ratio.s + ratio.t).split(x).join("") : "";
    for (const base of [one, two]) {
      const line = base === one ? two : one;
      if (ends.length === 2 && line.includes(x) && !base.includes(x) && [...ends].filter(c => base.includes(c)).length === 1) tri = [...new Set(base + ends)].join("");
    }
    if (!tri || tri.length !== 3) return null;
  }
  const lay = place(q, [ratio.s, ratio.t], tri);
  if (!lay) return unclear();
  const [i, p] = roleOf(lay, ratio.s), [j, r] = roleOf(lay, ratio.t);
  if (i !== j || p === r) return unclear();
  /* from the ratio of any two of top, bottom and whole to bottom : top */
  const size = { [p]: ratio.x, [r]: ratio.y };
  const top = size.top !== undefined ? size.top : size.whole - size.bottom, bottom = size.bottom !== undefined ? size.bottom : size.whole - size.top;
  if (!(top > 0 && bottom > 0)) return { status: "wrong", message: T`A part of a side must be shorter than the whole side.` };
  const base = [one, two].find(s => [...s].every(c => tri.includes(c))), line = base === one ? two : one;
  if (!base) return unclear();
  const find = sameSet(asked, base) ? "base" : sameSet(asked, line) ? "line" : null;
  if (!find) return null;
  const other = find === "base" ? line : base, len = q.seg(other[0], other[1]);
  if (!len) return missing();
  takeParallel(q); takeFigureNumber(q);
  const s = lay.sides[i], t = lay.sides[1 - i];
  return { id: "parallel-sides", values: Object.assign(numbers({ len }), { m: bottom, n: top, find, a: s.e, b: lay.top, c: t.e, x: s.m, y: t.m }) };
}

/* ---------- the diagonals of a trapezium ---------- */
function trapeziumDiagonals(q) {
  if (!q.has(/trapezium/i) || !q.has(/diagonal/i) || q.has(/\barea|\bprove|\bshow\b|perpendicular|⊥|90\s*°/i) || !q.targets) return null;
  const shape = q.match(/(?:trapezium|□)\s*□?\s*([A-Z]{4})(?![A-Za-z])/i), mark = parallelMarks(q)[0];
  const meet = q.match(/(?:intersect|meet)\w*\s+(?:each\s+other\s+)?(?:at|in)\s+(?:the\s+)?(?:point\s+)?([A-Z])(?![A-Za-z])/i);
  if (!shape || !mark || !meet) return null;
  const [, one, two] = mark, o = meet[1];
  let v = [...shape[1]];
  const fits = w => sameSet(one, w[0] + w[1]) && sameSet(two, w[2] + w[3]) || sameSet(two, w[0] + w[1]) && sameSet(one, w[2] + w[3]);
  if (!fits(v)) v = [v[1], v[2], v[3], v[0]];
  if (!fits(v) || v.includes(o)) return unclear();
  const [a, b, c, d] = v;
  const want = q.want([["seg", SEG]]);
  if (!want.clean || want.found.length !== 1) return unclear();
  const asked = want.all("seg")[0].g[0];
  const names = { ab: [a, b], dc: [d, c], oa: [o, a], ob: [o, b], oc: [o, c], od: [o, d] };
  const key = Object.keys(names).find(k => sameSet(names[k].join(""), asked));
  if (!key) return unclear();
  const got = {};
  for (const k in names) if (k !== key) { const l = known(q, ...names[k]); if (l) got[k] = l; }
  const onBD = ["ob", "od"].filter(k => got[k] || key === k), onAC = ["oa", "oc"].filter(k => got[k] || key === k);
  if (onBD.length && onAC.length) return unclear();
  const diag = onBD.length ? "BD" : "AC", bottomKey = diag === "BD" ? "ob" : "oa", topKey = diag === "BD" ? "od" : "oc";
  const find = key === topKey ? "top" : key === bottomKey ? "bottom" : key;
  const all = { ab: got.ab, dc: got.dc, bottom: got[bottomKey], top: got[topKey] };
  if (Object.entries(all).some(([k, l]) => k !== find && !l)) return missing();
  takeParallel(q); takeFigureNumber(q);
  return { id: "trapezium-diagonals", values: Object.assign(numbers(all), { diag, find, a, b, c, d, o }) };
}

R.RULES.push(transversals, trapeziumDiagonals, incentre, bisectorWithX, bisectorCheck, bisectorLength, shadows, parallelWithX, parallelSides, parallelCheck, parallelLength);
})(this);
