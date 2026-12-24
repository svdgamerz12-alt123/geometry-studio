/* Reading rules for the ratios of areas in the Similarity chapter. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const R = node ? require("./read.js") : g.SolveReader, T = (node ? require("../i18n.js") : g.I18N).T;
const { unsure, numbers, value, V } = R;
const unclear = () => unsure(T`I cannot tell surely what this question asks me to find. Check the wording, or use Presets.`);
const missing = () => unsure(T`The question does not give enough to find what it asks, or I could not read all of it.`);
const sorted = s => [...s].sort().join("");
const sameSet = (a, b) => sorted(a) === sorted(b);
const RATIO = `(${V})\\s*:\\s*(${V})`;
const RATIO_OR = `(${V})\\s*(?::|\\/)\\s*(${V})`;
const AREA_OF = "(?:A|ar(?:ea)?)\\s*\\(\\s*[Δ□]?\\s*([A-Z]{3,4})\\s*\\)";
const ofAreas = q => q.has(/\barea|(?<![A-Za-z])(?:A|ar)\s*\(\s*[Δ□]/i);
/* "A(ΔABC)/A(ΔPQR)" or "A(ΔABC) : A(ΔPQR)", wherever they are asked */
function askedRatios(q) {
  const out = [];
  q.take(new RegExp(`${AREA_OF}\\s*(?:\\/|:)\\s*${AREA_OF}(?:\\s*=\\s*\\?)?`), m => { out.push([m[1], m[2]]); });
  return out;
}
/* "seg PS ⊥ seg RQ" */
function perpendiculars(q) {
  const out = [];
  q.take(/(?<![A-Za-z])([A-Z])([A-Z])\s*⊥\s*([A-Z])([A-Z])(?![A-Za-z])/, m => { out.push([[m[1], m[2]], [m[3], m[4]]]); });
  return out;
}
/* "B-D-C": the point in the middle */
function betweens(q) {
  const out = [];
  q.take(/(?<![A-Za-z])([A-Z])\s*-\s*([A-Z])\s*-\s*([A-Z])(?![A-Za-z])/, m => { out.push([m[1], m[2], m[3]]); });
  return out;
}
/* after the parts that were understood are taken out, nothing else may be asked */
function onlyAsks(q, ...patterns) {
  return q.want([...patterns, ["word", /\b(?:ratios?|areas?|triangles?|two|given|following|corresponding)\b|\b[Δ□]\b|=\s*\?/i]]).clean;
}
const triNames = q => [...new Set([...q.s.matchAll(/Δ\s*([A-Z]{3})(?![A-Za-z])/g)].map(m => m[1]))];
const length = (q, a, b) => q.seg(a, b);
const isFigure = q => q.has(/\bfig(?:ure)?\b|आकृति/i);
const takeFigureNumber = q => q.take(/fig(?:ure)?\.?\s*(?:no\.?\s*)?\d+(?:\.\d+)?/i, () => true);

/* ---------- base × height against base × height ---------- */
function basesAndHeights(q) {
  if (!ofAreas(q) || !q.has(/ratio/i) || !q.has(/\bbase\b/i) || !q.has(/\bheight\b/i) || q.has(/equal|same\s+(?:base|height)|similar|~/i)) return null;
  const bases = [], heights = [];
  q.take(new RegExp(`\\bbase(?:\\s+of\\s+(?:a|an|the|one|another|the\\s+other|the\\s+first|the\\s+second|other|first|second)?\\s*(?:triangle)?)?\\s*(?:is|=|of|length)?\\s*(${V})${R.UNIT}`, "i"), m => { bases.push(value(m[1])); });
  q.take(new RegExp(`\\b(?:(?:corresponding\\s+)?height|altitude)\\s*(?:is|=|of)?\\s*(${V})${R.UNIT}`, "i"), m => { heights.push(value(m[1])); });
  if (bases.length !== 2 || heights.length !== 2) return missing();
  askedRatios(q);
  if (!onlyAsks(q)) return unclear();
  return { id: "ratio-areas", values: numbers({ b1: bases[0], h1: heights[0], b2: bases[1], h2: heights[1] }) };
}

/* ---------- equal heights or equal bases ---------- */
function equalPart(q) {
  if (!ofAreas(q) || !q.has(/(?:equal|same)\s+(?:base|height|altitude)s?|(?:base|height)s?\s+(?:are|is)\s+(?:equal|same)/i) || q.has(/similar|~/i)) return null;
  const heights = q.has(/(?:equal|same)\s+(?:height|altitude)|(?:height|altitude)s?\s+(?:are|is)\s+(?:equal|same)/i);
  const same = heights ? "height" : "base", other = heights ? "base" : "(?:height|altitude)";
  let ratios = null;
  q.take(new RegExp(RATIO), m => { ratios = [value(m[1]), value(m[2])]; });
  if (ratios) {
    let given = null, whose = null;
    q.take(new RegExp(`\\b(?:corresponding\\s+)?${other}\\s+of\\s+(?:the\\s+)?(smaller|bigger|larger|greater|first|second)\\s+(?:one\\s+|triangle\\s+)?(?:is|=)?\\s*(${V})${R.UNIT}`, "i"), m => { whose = m[1].toLowerCase(); given = value(m[2]); });
    if (!given) return missing();
    let [p, k] = ratios;
    const smallerFirst = p.x <= k.x;
    if ((whose === "smaller" && !smallerFirst) || (/bigger|larger|greater/.test(whose) && smallerFirst) || whose === "second") [p, k] = [k, p];
    if (!q.has(new RegExp(`(?:corresponding\\s+)?${other}\\s+of\\s+(?:the\\s+)?(?:other|bigger|larger|greater|smaller|first|second)`, "i"))) return unclear();
    if (!onlyAsks(q, ["other", /(?:the\s+)?(?:corresponding\s+)?(?:base|height|altitude)\s+of\s+(?:the\s+)?(?:other|bigger|larger|greater|smaller|first|second)(?:\s+(?:triangle|one))?/i])) return unclear();
    return { id: "ratio-equal", values: Object.assign(numbers({ p, q: k, x: given }), { same, find: "other" }) };
  }
  if (!q.has(/ratio/i)) return null;
  let pair = null;
  q.take(new RegExp(`\\b${other}(?:s)?\\s*(?:are|is|=|of)?\\s*(${V})${R.UNIT}\\s*(?:and|,)\\s*(${V})${R.UNIT}`, "i"), m => { pair = [value(m[1]), value(m[2])]; });
  if (!pair) return missing();
  askedRatios(q);
  if (!onlyAsks(q)) return unclear();
  return { id: "ratio-equal", values: Object.assign(numbers({ x: pair[0], y: pair[1] }), { same, find: "ratio" }) };
}

/* ---------- a point on one side of a triangle ---------- */
function splitBase(q) {
  if (!ofAreas(q) || q.has(/⊥|perpendicular|similar|~|parallel|∥/i)) return null;
  const marks = betweens(q), tris = triNames(q);
  if (marks.length !== 1) return null;
  const [B, D, C] = marks[0], whole = tris.find(t => t.includes(B) && t.includes(C) && !t.includes(D));
  if (!whole) return unclear();
  const A = [...whole].find(c => c !== B && c !== C);
  const bd = length(q, B, D), dc = length(q, D, C), bc = length(q, B, C);
  const allowed = [A + B + D, A + D + C, A + B + C];
  const asked = askedRatios(q);
  if (!asked.length && !q.has(/ratio/i)) return unclear();
  if (asked.some(([x, y]) => !allowed.some(t => sameSet(t, x)) || !allowed.some(t => sameSet(t, y)))) return unclear();
  if (!onlyAsks(q)) return unclear();
  if (!bd || (!bc && !dc)) return missing();
  if (bd && bc && dc && Math.abs(bd.x + dc.x - bc.x) > 1e-9) return { status: "wrong", message: T`${B}${D} + ${D}${C} is not equal to ${B}${C}, but ${D} lies between ${B} and ${C}.` };
  return { id: "split-base", values: Object.assign(numbers(bc ? { bd, bc } : { bd, dc }), { known: bc ? "bc" : "dc", a: A, b: B, c: C, d: D }) };
}

/* ---------- two heights of a triangle ---------- */
function twoHeights(q) {
  if (!q.has(/⊥|perpendicular|altitude/i) || q.has(/similar\s+(?:triangles?\s+)?(?:and|have)|\barea|90\s*°|right[\s-]*angle/i)) return null;
  const marks = [...q.s.matchAll(/(?<![A-Za-z])([A-Z]{2})\s*⊥\s*([A-Z]{2})(?![A-Za-z])/g)];
  if (marks.length !== 2) return null;
  const tri = triNames(q).find(t => marks.every(m => [...m[2]].every(c => t.includes(c))));
  if (!tri) return null;
  const falls = [];
  for (const m of marks) {
    const from = [...m[1]].find(c => tri.includes(c) && !m[2].includes(c)), foot = [...m[1]].find(c => c !== from);
    if (!from || tri.includes(foot)) return null;
    falls.push({ from, foot, on: m[2] });
  }
  const [one, two] = falls, U = one.from, V_ = two.from, W = [...tri].find(c => c !== U && c !== V_);
  if (U === V_ || !sameSet(one.on, V_ + W) || !sameSet(two.on, U + W)) return unclear();
  if (q.has(/\bprove|show\s+that/i) && !q.has(/\bfind\b|calculate|determine/i)) return null;
  perpendiculars(q); betweens(q);
  takeFigureNumber(q);
  const S_ = one.foot, Tn = two.foot;
  const box = { a: length(q, V_, W), h1: length(q, U, S_), b: length(q, U, W), h2: length(q, V_, Tn) };
  const wanted = q.want([["seg", /(?<![A-Za-z])([A-Z]{2})(?![A-Za-z])/]]);
  const keys = { a: [V_, W], h1: [U, S_], b: [U, W], h2: [V_, Tn] };
  const names = wanted.found.map(f => Object.keys(keys).find(k => sameSet(keys[k].join(""), f.g[0])));
  if (!names.length || names.some(k => !k) || new Set(names).size !== 1) return unclear();
  if (!q.want([["seg", /(?<![A-Za-z])[A-Z]{2}(?![A-Za-z])/]]).clean) return unclear();
  const find = names[0];
  if (box[find]) return unclear();
  if (Object.values(box).filter(Boolean).length !== 3) return missing();
  let by = "area";
  const claim = /Δ\s*([A-Z]{3})\s*~\s*Δ\s*([A-Z]{3})/.exec(q.s);
  if (claim) {
    const match = { [W]: W, [S_]: Tn, [U]: V_ };
    const [x, y] = [claim[1], claim[2]];
    const straight = [...x].every((c, i) => match[c] === y[i]), turned = [...y].every((c, i) => match[c] === x[i]);
    if (!sameSet(x, W + S_ + U) && !sameSet(x, W + Tn + V_)) return unclear();
    if (!straight && !turned) return { status: "wrong", message: T`Δ${x} ~ Δ${y} matches the wrong corners. It should be Δ${W + S_ + U} ~ Δ${W + Tn + V_}.` };
    by = "similar";
  } else if (q.has(/\bprove|show\s+that/i)) return null;
  return { id: "two-heights", values: Object.assign(numbers(box), { find, by, u: U, v: V_, w: W, s: S_, t: Tn }) };
}
twoHeights.proofs = true;

/* ---------- two triangles on one base ---------- */
function commonBase(q) {
  if (!ofAreas(q) || q.has(/similar|~|parallel|∥/i)) return null;
  /* "∠ABC = ∠DCB = 90°": the heights stand at the two ends of the base */
  let pairs = [];
  const both = q.match(/∠\s*([A-Z]{3})\s*=\s*∠\s*([A-Z]{3})\s*=\s*90/);
  const square = q.angles.filter(a => a.name.length === 3 && Math.abs(a.x - 90) < 1e-9);
  const names = both ? [both[1], both[2]] : square.length === 2 ? square.map(a => a.name) : [];
  if (names.length) {
    pairs = names.map(n => [n[1], n[0], n[2]]);
    square.forEach(a => { a.ok = true; });
    q.take(/∠\s*[A-Z]{3}\s*=(?=\s*∠)/, () => true);
  }
  let ends = null;
  if (pairs.length) {
    /* [corner of the right angle, end of the height, other end of the base] */
    const [a, b] = pairs;
    if (a[0] === b[2] && b[0] === a[2]) ends = [[a[0], a[1]], [b[0], b[1]]];
  }
  const marks = perpendiculars(q);
  if (!ends && marks.length === 2) {
    const [[h1, b1], [h2, b2]] = marks;
    if (sameSet(b1.join(""), b2.join(""))) {
      const foot = h => h.find(c => b1.includes(c));
      if (foot(h1) && foot(h2) && foot(h1) !== foot(h2)) ends = [[foot(h1), h1.find(c => c !== foot(h1))], [foot(h2), h2.find(c => c !== foot(h2))]];
      else if (!foot(h1) !== !foot(h2)) return unclear();
      else if (!foot(h1) && !foot(h2)) ends = null;
    }
  }
  /* perpendiculars from the two apexes, feet inside the base: "PM ⊥ QS, RN ⊥ QS" */
  let apart = null;
  if (!ends && marks.length === 2 && sameSet(marks[0][1].join(""), marks[1][1].join(""))) {
    const base = marks[0][1].join("");
    if (marks.every(([h]) => h.every(c => !base.includes(c)) || h.filter(c => !base.includes(c)).length === 2)) apart = { base, falls: marks.map(m => m[0]) };
  }
  if (!ends && !apart) return null;
  const areas = {};
  q.take(new RegExp(`${AREA_OF}\\s*(?:=|is)\\s*(${V})\\s*(?:sq\\.?\\s*(?:cm|m|units?)|cm\\s*\\^\\s*2|m\\s*\\^\\s*2|units?)?`), m => { areas[sorted(m[1])] = value(m[2]); });
  const asked = askedRatios(q);
  takeFigureNumber(q);
  const lengthAsked = ["seg", /(?<![A-Za-z])[A-Z]{2}(?![A-Za-z])/];
  const tris = [...new Set([...asked.flat(), ...[...q.s.matchAll(/(?:A|ar)\s*\(\s*Δ\s*([A-Z]{3})\s*\)/g)].map(m => m[1])])];
  let X, Y, P, Rn, M, N, heights;
  if (ends) {
    const [[f1, t1], [f2, t2]] = ends;
    /* the triangle named first stands as the first one */
    const first = tris.length ? tris[0] : f2 + f1 + t1;
    const swap = !(first.includes(t1) && first.includes(f1) && first.includes(f2));
    [Y, P, X, Rn] = swap ? [f2, t2, f1, t1] : [f1, t1, f2, t2];
    if (tris.length && !tris.every(t => sameSet(t, X + Y + P) || sameSet(t, X + Y + Rn))) return unclear();
    heights = [[Y, P], [X, Rn]];
  } else {
    [X, Y] = [...apart.base];
    const [h1, h2] = apart.falls;
    const tri = h => tris.find(t => t.includes(X) && t.includes(Y) && h.some(c => t.includes(c)));
    const a = tri(h1), b = tri(h2);
    if (!a || !b || sameSet(a, b)) return unclear();
    P = h1.find(c => a.includes(c)); M = h1.find(c => c !== P); Rn = h2.find(c => b.includes(c)); N = h2.find(c => c !== Rn);
    if (tris.length && sameSet(tris[0], b)) { [P, Rn] = [Rn, P]; [M, N] = [N, M]; }
    heights = [[P, M], [Rn, N]];
  }
  const h1 = length(q, ...heights[0]), h2 = length(q, ...heights[1]);
  const place = ends ? { place: "ends" } : { place: "apart", m: M, n: N };
  const letters = { x: X, y: Y, p: P, r: Rn };
  if (!onlyAsks(q, ...(h1 && h2 ? [] : [lengthAsked]))) return unclear();
  if (!(h1 && h2)) {
    /* the only length asked must be the missing height */
    const asks = q.want([lengthAsked]).all("seg"), gap = heights[h1 ? 1 : 0].join("");
    if (asks.length !== 1 || !sameSet(q.targets.match(/(?<![A-Za-z])[A-Z]{2}(?![A-Za-z])/)[0], gap)) return unclear();
  }
  if (h1 && h2) return { id: "common-base", values: Object.assign(numbers({ h1, h2 }), { find: "ratio" }, letters, place) };
  const s1 = areas[sorted(X + Y + P)], s2 = areas[sorted(X + Y + Rn)];
  if (!s1 || !s2 || (!h1 && !h2)) return missing();
  if (h1) return { id: "common-base", values: Object.assign(numbers({ h1, s1, s2 }), { find: "h2" }, letters, place) };
  /* the second height is the one given: turn the two round */
  const turned = ends ? { x: Y, y: X, p: Rn, r: P } : { x: X, y: Y, p: Rn, r: P };
  const where = ends ? { place: "ends" } : { place: "apart", m: N, n: M };
  return { id: "common-base", values: Object.assign(numbers({ h1: h2, s1: s2, s2: s1 }), { find: "h2" }, turned, where) };
}

/* ---------- between parallels ---------- */
function betweenParallels(q) {
  if (!ofAreas(q) || !q.has(/∥|parallel/i) || q.has(/similar|~/i)) return null;
  const tris = triNames(q);
  const par = q.match(/(?<![A-Za-z])([A-Z])([A-Z])\s*(?:∥|parallel\s+to)\s*(?:seg\s+)?([A-Z])([A-Z])(?![A-Za-z])/);
  if (!par || tris.length !== 2) return null;
  const [, a, d, b, c] = par;
  const one = tris.find(t => sameSet(t, a + b + c)), two = tris.find(t => sameSet(t, d + b + c));
  if (!one || !two) return null;
  q.take(/(?<![A-Za-z])[A-Z]{2}\s*(?:∥|parallel\s+to)\s*[A-Z]{2}(?![A-Za-z])/, () => true);
  const perp = perpendiculars(q);
  askedRatios(q); takeFigureNumber(q);
  if (q.lengths.length || !onlyAsks(q)) return unclear();
  const P = perp.length && perp[0][0].find(x => x !== a) || "P";
  return { id: "between-parallels", values: { a, d, b, c, p: P } };
}

/* ---------- PQ ⊥ BC, AD ⊥ BC: four ratios ---------- */
function ratioChain(q) {
  if (!ofAreas(q) || !q.has(/⊥/)) return null;
  const marks = [...q.s.matchAll(/(?<![A-Za-z])([A-Z])([A-Z])\s*⊥\s*([A-Z]{2})(?![A-Za-z])/g)];
  if (marks.length !== 2 || marks[0][3] !== marks[1][3] || triNames(q).length < 4) return null;
  const [B, C] = [...marks[0][3]];
  const [first, second] = [marks[0], marks[1]];
  /* the short perpendicular is the one whose point joins both ends of the base */
  const inner = [first, second].find(m => sameSet(triNames(q)[1], m[1] + B + C));
  const outer = inner === first ? second : first;
  if (!inner) return null;
  const [P, Q] = [inner[1], inner[2]], [A, D] = [outer[1], outer[2]];
  const want = [[P + Q + B, P + B + C], [P + B + C, A + B + C], [A + B + C, A + D + C], [A + D + C, P + Q + C]];
  const asked = askedRatios(q);
  if (!asked.length || !asked.every(([x, y]) => want.some(([a, b]) => sameSet(a, x) && sameSet(b, y)))) return unclear();
  perpendiculars(q); takeFigureNumber(q);
  if (q.lengths.length || !onlyAsks(q)) return unclear();
  return { id: "ratio-chain", values: { a: A, b: B, c: C, d: D, p: P, q: Q } };
}

/* ---------- areas of similar triangles ---------- */
const WHAT = [["altitude", /altitudes?|heights?/i], ["median", /medians?/i], ["perimeter", /perimeters?/i]];
/* which pair of letters of a triangle's name a side is */
const pairOf = (t, s) => { const i = t.indexOf(s[0]), j = t.indexOf(s[1]); return i < 0 || j < 0 || i === j ? null : [i, j].sort().join(""); };
function similarAreas(q) {
  const equilateral = q.has(/equilateral/i) && triNames(q).length === 2;
  if (!ofAreas(q) || !(q.has(/similar|~/i) || equilateral) || q.has(/parallel|∥|which\s+test|by\s+which/i)) return null;
  const statement = /Δ\s*([A-Z]{3})\s*~\s*Δ\s*([A-Z]{3})/.exec(q.s);
  let [one, two] = statement ? [statement[1], statement[2]] : triNames(q).length === 2 ? triNames(q) : ["ABC", "PQR"];
  const named = !!statement || triNames(q).length === 2;
  if (new Set([...one, ...two]).size !== 6) return unclear();
  if (!named) q.notes.push(T`The question does not name the triangles, so they are called Δ${one} and Δ${two} here.`);
  const what = (WHAT.find(([, re]) => re.test(q.s)) || ["side"])[0];
  /* the areas: each on its own, as a ratio, or "9 × A(ΔPQR) = 16 × A(ΔLMN)" */
  const areas = {};
  let asRatio = false;
  q.take(new RegExp(`(\\d+(?:\\.\\d+)?)\\s*(?:x\\s*)?${AREA_OF}\\s*=\\s*(\\d+(?:\\.\\d+)?)\\s*(?:x\\s*)?${AREA_OF}`), m => { areas[sorted(m[2])] = value(m[3]); areas[sorted(m[4])] = value(m[1]); asRatio = true; });
  q.take(new RegExp(`${AREA_OF}\\s*(?::|\\/)\\s*${AREA_OF}\\s*(?:=|is)\\s*(${V})\\s*(?::|\\/)\\s*(${V})`), m => { areas[sorted(m[1])] = value(m[3]); areas[sorted(m[2])] = value(m[4]); asRatio = true; });
  q.take(new RegExp(`${AREA_OF}\\s*(?:=|is)\\s*(${V})\\s*(?:sq\\.?\\s*(?:cm|m|units?)\\.?|cm\\s*\\^\\s*2|m\\s*\\^\\s*2|units?)?`), m => { areas[sorted(m[1])] = value(m[2]); });
  let loose = null;
  q.take(new RegExp(`areas?\\s+of\\s+(?:two\\s+)?(?:similar\\s+)?triangles\\s+(?:are|is)\\s+(${V})\\s*(?:sq\\.?\\s*(?:cm|m|units?)\\.?|cm\\s*\\^\\s*2)?\\s*(?:and|,|\\s)\\s*(${V})\\s*(?:sq\\.?\\s*(?:cm|m|units?)\\.?|cm\\s*\\^\\s*2)?`, "i"), m => { loose = [value(m[1]), value(m[2])]; });
  const asked = askedRatios(q);
  const a1 = areas[sorted(one)] || (loose && loose[0]) || null, a2 = areas[sorted(two)] || (loose && loose[1]) || null;

  /* a ratio of corresponding lengths */
  let lengths = null;
  q.take(new RegExp(`(?<![A-Za-z])([A-Z]{2})\\s*(?::|\\/)\\s*([A-Z]{2})\\s*=\\s*${RATIO_OR}`), m => {
    lengths = { p: value(m[3]), q: value(m[4]), s1: m[1], s2: m[2] };
  });
  if (!lengths) q.take(new RegExp(`(?:ratio\\s+of\\s+(?:the\\s+)?(?:their\\s+)?(?:corresponding\\s+)?(?:sides|altitudes|heights|medians|perimeters)[^.?\\d]*?(?:is|=|are)?\\s*|(?:sides|altitudes|heights|medians|perimeters)[^.?\\d]*?(?:in\\s+(?:the\\s+)?ratio|ratio)\\s*(?:of|is)?\\s*)${RATIO}`, "i"), m => { lengths = { p: value(m[1]), q: value(m[2]) }; });
  if (!a1 && !a2) {
    if (!lengths) {
      /* two corresponding lengths given one by one */
      const given = [];
      q.take(new RegExp(`(?:altitude|height|median|side|perimeter)\\s+(?:drawn\\s+)?(?:from\\s+(?:the\\s+)?(?:point\\s+|vertex\\s+)?[A-Z]\\s+)?(?:of\\s+(?:the\\s+)?(?:first|second|smaller|bigger)?\\s*(?:triangle\\s+)?)?(?:is|=)\\s*(${V})${R.UNIT}`, "i"), m => { given.push(value(m[1])); });
      if (given.length === 2) lengths = { p: given[0], q: given[1] };
      if (!lengths) q.take(new RegExp(`(?:sides|altitudes|heights|medians|perimeters)\\s+(?:of\\s+[^.?\\d]*?)?(?:are|is)\\s+(${V})${R.UNIT}\\s*(?:and|,)\\s*(${V})${R.UNIT}`, "i"), m => { lengths = { p: value(m[1]), q: value(m[2]) }; });
    }
    /* "the medians from B and Q are 4 and 6" */
    if (!lengths) q.take(new RegExp(`(?:altitudes|heights|medians)\\s+(?:drawn\\s+)?from\\s+(?:the\\s+)?(?:(?:points|vertices)\\s+)?[A-Z]\\s+and\\s+[A-Z]\\s+(?:are|is)\\s+(${V})${R.UNIT}\\s*(?:and|,)\\s*(${V})${R.UNIT}`, "i"), m => { lengths = { p: value(m[1]), q: value(m[2]) }; });
    if (!lengths && named && what === "side") {
      /* "AB = 4 and PQ = 6" */
      const found = q.lengths.filter(l => pairOf(one, l.name));
      for (const l of found) {
        const k = pairOf(one, l.name), other = two[+k[0]] + two[+k[1]], m = length(q, ...other);
        if (m) { l.ok = true; lengths = { p: l, q: m, s1: l.name, s2: other }; break; }
      }
    }
    if (!lengths) return missing();
    const lined = what === "altitude" || what === "median";
    let from = 0, foot1 = "", foot2 = "";
    if (lined) {
      /* "the altitude drawn from T", or altitudes named by their ends: AD and PS */
      let tops = [...q.s.matchAll(/(?:altitude|height|median)\b[^.?;]{0,40}?\bfrom\s+(?:the\s+)?(?:(?:points?|vertex|vertices)\s+)?([A-Z])(?:\s+and\s+([A-Z]))?(?![A-Za-z])/g)].flatMap(m => [m[1], m[2]].filter(Boolean));
      let feet = [];
      if (lengths.s1) {
        const ends = s => [...s].filter(c => !(one + two).includes(c)), starts = s => [...s].filter(c => (one + two).includes(c));
        if (starts(lengths.s1).length !== 1 || starts(lengths.s2).length !== 1 || ends(lengths.s1).length !== 1 || ends(lengths.s2).length !== 1) return unclear();
        tops = [starts(lengths.s1)[0], starts(lengths.s2)[0]]; feet = [ends(lengths.s1)[0], ends(lengths.s2)[0]];
        if (one.includes(tops[1]) && two.includes(tops[0])) [one, two] = [two, one];
        if (!one.includes(tops[0]) || !two.includes(tops[1])) return unclear();
      }
      const places = tops.map(c => one.includes(c) ? one.indexOf(c) : two.indexOf(c));
      if (places.some(i => i < 0)) return unclear();
      if (new Set(places).size > 1) return { status: "wrong", message: T`${tops[0]} and ${tops[1]} are not corresponding corners of Δ${one} ~ Δ${two}.` };
      if (places.length) from = places[0];
      if (feet.length) [foot1, foot2] = feet;
    } else if (lengths.s1) {
      if (pairOf(one, lengths.s1) === null && pairOf(two, lengths.s1) !== null) [one, two] = [two, one];
      if (pairOf(one, lengths.s1) === null || pairOf(one, lengths.s1) !== pairOf(two, lengths.s2)) return { status: "wrong", message: T`${lengths.s1} and ${lengths.s2} are not corresponding sides of Δ${one} ~ Δ${two}.` };
    }
    if (asked.length === 1 && sameSet(asked[0][0], two) && sameSet(asked[0][1], one)) { [one, two] = [two, one]; lengths = { p: lengths.q, q: lengths.p }; }
    if (!q.has(/ratio|\barea|(?:A|ar)\s*\(/i) || !onlyAsks(q)) return unclear();
    return { id: "area-sides", values: Object.assign(numbers({ p: lengths.p, q: lengths.q }), { what, one, two, from: String(from), foot1, foot2 }) };
  }

  /* areas are given: a side, another area or the ratio of the sides is asked */
  if (lengths && !(a1 && !a2) && !(a2 && !a1)) return unclear();
  const corner = (t, s) => pairOf(t, s);
  /* every side named in the question, with the triangle it belongs to */
  const sides = q.lengths.map(l => ({ l, t: pairOf(one, l.name) ? 1 : pairOf(two, l.name) ? 2 : 0 })).filter(x => x.t);
  const wantSides = q.want([["ratio", /(?<![A-Za-z])([A-Z]{2})\s*(?::|\/)\s*([A-Z]{2})(?![A-Za-z])/], ["side", /(?<![A-Za-z])([A-Z]{2})(?![A-Za-z])/], ["corr", /(?:the\s+)?corresponding\s+side\s+of\s+(?:the\s+)?(bigger|larger|greater|smaller|other)\s+(?:triangle|one)?/i]]);
  const out = find => ({ find, one, two, ratioOnly: asRatio || (loose && !a1) ? "yes" : "no", shape: equilateral || q.has(/equilateral/i) ? "equilateral" : "any" });
  if (!onlyAsks(q, ["ratio", /(?<![A-Za-z])[A-Z]{2}\s*(?::|\/)\s*[A-Z]{2}(?![A-Za-z])/], ["corr", /(?:the\s+)?corresponding\s+side\s+of\s+(?:the\s+)?(?:bigger|larger|greater|smaller|other|first|second)(?:\s+(?:triangle|one))?/i], ["seg", /(?<![A-Za-z])[A-Z]{2}(?![A-Za-z])/], ["ar", /(?:A|ar)\s*\(\s*Δ\s*[A-Z]{3}\s*\)/], ["side", /\b(?:bigger|larger|greater|smaller|other|first|second)\b/i])) return unclear();
  if (wantSides.has("ratio")) {
    const [s1, s2] = wantSides.all("ratio")[0].g;
    if (corner(one, s1) === null && corner(two, s1) !== null) [one, two] = [two, one];
    if (corner(one, s1) === null || corner(one, s1) !== corner(two, s2)) return unclear();
    const x1 = areas[sorted(one)], x2 = areas[sorted(two)];
    if (!x1 || !x2) return missing();
    return { id: "area-find", values: Object.assign(numbers({ a1: x1, a2: x2 }), out("sides"), { pair: corner(one, s1) }) };
  }
  if (a1 && a2) {
    /* "a side of the smaller triangle is 12 cm, find the corresponding side of the bigger one" */
    let known = null;
    q.take(new RegExp(`side\\s+of\\s+(?:the\\s+)?(smaller|bigger|larger|greater|first|second)\\s+(?:triangle\\s+|one\\s+)?(?:is|=)\\s*(${V})${R.UNIT}`, "i"), m => { known = { whose: m[1].toLowerCase(), v: value(m[2]) }; });
    if (known) {
      const small = a1.x <= a2.x ? 1 : 2, t = known.whose === "first" ? 1 : known.whose === "second" ? 2 : known.whose === "smaller" ? small : 3 - small;
      if (!wantSides.has("corr") && !q.has(/corresponding\s+side/i)) return unclear();
      const find = t === 1 ? "s2" : "s1";
      return { id: "area-find", values: Object.assign(numbers(t === 1 ? { a1, a2, s1: known.v } : { a1, a2, s2: known.v }), out(find), { pair: "01" }) };
    }
    const asks = wantSides.all("side").map(f => f.g[0]);
    if (asks.length !== 1 || sides.length !== 1) return missing();
    const [{ l, t }] = sides, wanted = asks[0], wt = corner(one, wanted) ? 1 : corner(two, wanted) ? 2 : 0;
    const k = corner(t === 1 ? one : two, l.name);
    if (!wt || wt === t || corner(wt === 1 ? one : two, wanted) !== k) return { status: "wrong", message: T`${l.name} and ${wanted} are not corresponding sides of Δ${one} ~ Δ${two}.` };
    l.ok = true;
    return { id: "area-find", values: Object.assign(numbers(t === 1 ? { a1, a2, s1: l } : { a1, a2, s2: l }), out(wt === 1 ? "s1" : "s2"), { pair: k }) };
  }
  /* one area and two corresponding sides: the other area */
  const s1 = sides.find(x => x.t === 1), s2 = sides.find(x => x.t === 2);
  if (!s1 || !s2 || corner(one, s1.l.name) !== corner(two, s2.l.name)) return missing();
  s1.l.ok = s2.l.ok = true;
  return { id: "area-find", values: Object.assign(numbers({ a1, a2, s1: s1.l, s2: s2.l }), out(a1 ? "a2" : "a1"), { pair: corner(one, s1.l.name) }) };
}

/* ---------- a line parallel to the base and the areas ---------- */
function parallelArea(q) {
  if (!ofAreas(q) || !q.has(/∥|parallel/i) || !q.has(/□|quadrilateral|trapezium/i)) return null;
  const par = q.match(/(?<![A-Za-z])([A-Z])([A-Z])\s*(?:∥|parallel\s+to)\s*([A-Z])([A-Z])(?![A-Za-z])/);
  if (!par) return null;
  const [, P, Q_, D, E] = par;
  const small = q.match(/(?:A|ar)\s*\(\s*Δ\s*([A-Z]{3})\s*\)\s*=/);
  if (!small || !small[1].includes(P) || !small[1].includes(Q_)) return null;
  const F = [...small[1]].find(c => c !== P && c !== Q_);
  let area = null;
  q.take(new RegExp(`${AREA_OF}\\s*(?:=|is)\\s*(${V})\\s*(?:sq\\.?\\s*(?:cm|units?)|cm\\s*\\^\\s*2|units?)?`), m => { area = value(m[2]); });
  let parts = null;
  q.take(/(?<![A-Za-z])([A-Z]{2})\s*=\s*(\d+(?:\.\d+)?)?\s*([A-Z]{2})(?![A-Za-z])/, m => {
    const k = m[2] ? +m[2] : 1, upper = s => sameSet(s, P + F) || sameSet(s, Q_ + F), lower = s => sameSet(s, D + P) || sameSet(s, E + Q_);
    if (upper(m[1]) && lower(m[3])) parts = [k, 1];
    else if (lower(m[1]) && upper(m[3])) parts = [1, k];
    else return false;
  });
  if (!parts || !area) return missing();
  q.take(/(?<![A-Za-z])[A-Z]{2}\s*(?:∥|parallel\s+to)\s*[A-Z]{2}(?![A-Za-z])/, () => true);
  takeFigureNumber(q);
  const want = q.match(/(?:A|ar)\s*\(\s*□\s*([A-Z]{4})\s*\)(?!\s*=)/);
  if (!want || !sameSet(want[1], D + P + Q_ + E) || !onlyAsks(q, ["quad", /(?:A|ar)\s*\(\s*□\s*[A-Z]{4}\s*\)/])) return unclear();
  return { id: "parallel-area", values: Object.assign(numbers({ small: area }), { m: parts[0], n: parts[1], f: F, d: D, e: E, p: P, q: Q_, find: "quad" }) };
}

/* the other way round: the ratio of the areas is given and the ratio of the sides is asked */
function sidesFromAreas(q) {
  const given = /ratio\s+of\s+(?:the\s+)?areas\s+of\s+(?:two\s+)?similar\s+triangles\s+is\s+(\d+(?:\.\d+)?)\s*:\s*(\d+(?:\.\d+)?)(?!\.?\d)/i;
  const m = given.exec(q.s);
  if (!m || q.lengths.length || q.angles.length || q.has(/Δ|altitude|median|perimeter|height/i)) return null;
  const rest = q.s.slice(m.index + m[0].length);
  if (!/^[\s.,;]*(?:then\s+)?(?:find|what\s+is|calculate|determine)\s+(?:out\s+)?(?:the\s+)?ratio\s+of\s+(?:their\s+|the\s+)?(?:corresponding\s+)?sides\s*[.?]?\s*$/i.test(rest) || q.s.slice(0, m.index).trim()) return null;
  q.used.push([0, q.s.length]);
  return { id: "area-find", values: Object.assign(numbers({ a1: value(m[1]), a2: value(m[2]) }), { find: "sides", one: "ABC", two: "PQR", ratioOnly: "yes", shape: "any", pair: "01" }) };
}
R.RULES.unshift(sidesFromAreas);
R.RULES.push(basesAndHeights, equalPart, parallelArea, betweenParallels, ratioChain, commonBase, splitBase, similarAreas, twoHeights);
})(this);
