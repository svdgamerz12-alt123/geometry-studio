/* Reading rules for the further kinds in extra.js. Each rule takes its data out of the question and
   then every word left over must be one it expects: a word it does not know ("twice", "external",
   "not") makes it stand aside, so a different question is never answered. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const R = node ? require("./read.js") : g.SolveReader, T = (node ? require("../i18n.js") : g.I18N).T;
const { value, V, UNIT, numbers } = R;

/* words that change nothing in a question */
const BASE = "a an the of is are be was its it their this that these those and also then if in on at to from with for find calculate determine what which how much long far will would can be given has have where such both each respectively value values length lengths measure measures cm mm m km unit units sq square respectively following side sides".split(" ");
/* every word left must be expected; names of points must be among the ones the rule read */
function tidy(q, words, names) {
  const known = new Set([...BASE, ...words.split(" ")]), letters = new Set((names || []).join(""));
  for (const w of q.open().match(/[A-Za-z]+|\d+(?:\.\d+)?|[^\sA-Za-z0-9]/g) || []) {
    if (/^\d/.test(w)) return false;
    if (!/^[A-Za-z]/.test(w)) { if (/[,.;:?!()'"\-/=&%~]/.test(w)) continue; if (/[Δ∠°²^□]/.test(w)) continue; return false; }
    if (known.has(w.toLowerCase())) continue;
    if (/^[A-Z]+$/.test(w) && [...w].every(c => letters.has(c))) continue;
    return false;
  }
  return true;
}
/* one match, taken out of the question */
function one(q, re) {
  let got = null;
  q.take(re, m => { if (got) return false; got = m; });
  return got;
}
const NUM = `(${V})`;
const x = raw => value(raw).x;
/* a rule that does not match leaves the question as it found it */
const rule = fn => Object.assign(q => {
  const n = q.used.length, ok = q.lengths.map(l => l.ok), aok = q.angles.map(a => a.ok), odd = q.odd;
  const out = fn(q);
  if (!out) { q.odd = odd; q.used.length = n; q.lengths.forEach((l, i) => l.ok = ok[i]); q.angles.forEach((a, i) => a.ok = aok[i]); return null; }
  q.lengths.forEach(l => l.ok = true); q.angles.forEach(a => a.ok = true);
  return out;
}, { mixed: false });

/* ---------- similar triangles ---------- */
const PART = { side: "side", perimeter: "perimeter", altitude: "altitude", height: "altitude", median: "median", area: "area" };
const TRIANGLE = "(?:\\s+of\\s+(?:the\\s+)?(?:Δ\\s*([A-Z]{3})|(first|1st|one|smaller|bigger|larger|greater|second|2nd|other)(?:\\s+(?:triangle|one))?))?";
function similarNames(q) {
  const m = q.match(/Δ\s*([A-Z]{3})\s*~\s*Δ\s*([A-Z]{3})/);
  return m ? [m[1], m[2]] : null;
}
/* two similar triangles compared: "areas are 49 and 121, an altitude of the smaller is 3.5, find the bigger one's" */
const scale = rule(q => {
  if (!q.has(/\bsimilar\b|~/i)) return null;
  const names = similarNames(q);
  const P = "(side|perimeter|altitude|height|median|area)";
  let from = null, p1, p2, smallFirst = false;
  /* given for both, as two numbers */
  let m = one(q, new RegExp(`(?:\\bthe\\s+)?(?:corresponding\\s+)?\\b${P}s\\s+(?:of\\s+(?:these\\s+|the\\s+)?(?:two\\s+)?(?:similar\\s+)?triangles\\s+)?(?:are|is)\\s+(?:in\\s+the\\s+ratio\\s+)?${NUM}${UNIT}(?:\\s*\\^2)?\\s*(and|:)\\s*${NUM}${UNIT}(?:\\s*\\^2)?`, "i"));
  let asRatio = false;
  if (m) { from = PART[m[1].toLowerCase()]; p1 = x(m[2]); p2 = x(m[4]); asRatio = m[3] === ":" || /ratio/i.test(m[0]); }
  else {
    m = one(q, new RegExp(`(?:two\\s+)?similar\\s+triangles\\s+have\\s+(?:their\\s+)?(?:corresponding\\s+)?${P}s\\s+${NUM}${UNIT}\\s*(?:and|:)\\s*${NUM}${UNIT}`, "i"));
    if (m) { from = PART[m[1].toLowerCase()]; p1 = x(m[2]); p2 = x(m[3]); }
  }
  /* corresponding sides in a ratio */
  if (!m) { m = one(q, new RegExp(`corresponding\\s+sides\\s+(?:of\\s+(?:two\\s+|the\\s+)?(?:similar\\s+)?triangles\\s+)?are\\s+in\\s+(?:the\\s+)?ratio\\s+${NUM}\\s*:\\s*${NUM}`, "i")); if (m) { from = "side"; p1 = x(m[1]); p2 = x(m[2]); asRatio = true; } }
  /* two equal-named segments: AB = 4, DE = 6 */
  if (!m && names) {
    const [a, b] = names, pairs = [[0, 1], [1, 2], [0, 2]];
    for (const [i, j] of pairs) {
      const l1 = q.length(a[i], a[j]), l2 = q.length(b[i], b[j]);
      if (l1 && l2) { from = "side"; p1 = l1.x; p2 = l2.x; l1.ok = l2.ok = true; m = [a[i] + a[j]];
        q.take(new RegExp(`(?<![A-Za-z])(?:${a[i]}${a[j]}|${a[j]}${a[i]}|${b[i]}${b[j]}|${b[j]}${b[i]})\\s*=\\s*(?:${V})${UNIT}`), () => true); break; }
    }
  }
  if (!from) return null;
  /* both ratios asked: "find the ratio of their perimeters and areas" */
  const both = one(q, /ratios?\s+of\s+(?:their\s+|the\s+)?(?:perimeters\s+and\s+(?:their\s+)?areas|areas\s+and\s+(?:their\s+)?perimeters)/i);
  if (both) {
    if (!asRatio || from === "area" || !tidy(q, "two similar triangles corresponding medians median altitudes altitude sides perimeters ratio", names)) return null;
    return { id: "x-sim-ratios", values: { from, m: p1, n: p2, one: names ? names[0] : "ABC", two: names ? names[1] : "DEF" } };
  }
  /* one more value for one triangle */
  const ORD = w => /^(first|1st|one|smaller)$/i.test(w) ? w : w;
  let given = one(q, new RegExp(`(?:\\b(?:an?|the|one|if)\\s+)?(?:corresponding\\s+)?\\b${P}${TRIANGLE}\\s+(?:is|=|measures)\\s+${NUM}${UNIT}(?:\\s*\\^2)?`, "i"));
  let have, tri = null, word = null, known;
  if (given) { have = PART[given[1].toLowerCase()]; tri = given[2]; word = given[3]; known = x(given[4]); }
  else {
    given = one(q, /(?<![A-Za-z])A\s*\(\s*Δ\s*([A-Z]{3})\s*\)\s*=\s*(\d+(?:\.\d+)?)\s*(?:cm\^2|sq\.?\s*cm)?/i);
    if (!given) return null;
    have = "area"; tri = given[1]; known = +given[2];
  }
  /* the one asked for: "find the corresponding altitude of the bigger triangle", "find DE" */
  let ask = null, askTri = null, askWord = null;
  let m2 = one(q, new RegExp(`(?:find|calculate|determine|what\\s+is)\\s+(?:the\\s+)?(?:length\\s+of\\s+(?:the\\s+)?)?(?:corresponding\\s+)?${P}${TRIANGLE}`, "i"));
  if (m2) { ask = PART[m2[1].toLowerCase()]; askTri = m2[2]; askWord = m2[3]; }
  if (!ask) return null;
  if (ask === "side" && from === "area" && asRatio === false && have !== "side") return null;
  /* which triangle is "first"? by name, by order, or by size */
  const bigFirst = p1 > p2;
  const which = (t, w) => {
    if (t) return names ? (t === names[0] ? "first" : t === names[1] ? "second" : null) : null;
    if (!w) return null;
    if (/^(first|1st|one)$/i.test(w)) return "first";
    if (/^(second|2nd)$/i.test(w)) return "second";
    if (/^smaller$/i.test(w)) return p1 === p2 ? null : bigFirst ? "second" : "first";
    if (/^(bigger|larger|greater)$/i.test(w)) return p1 === p2 ? null : bigFirst ? "first" : "second";
    return null;
  };
  let h = which(tri, word), a = which(askTri, askWord);
  if (askWord && /^other$/i.test(askWord) && h) a = h === "first" ? "second" : "first";
  if (!h && !tri && !word) return null;
  if (!a && !askTri && !askWord && h) a = h === "first" ? "second" : "first";
  if (!h || !a || h === a) return null;
  if (!tidy(q, "two similar triangles triangle corresponding one first second smaller bigger larger greater other perimeter perimeters altitude altitudes median medians area areas ratio side sides", names)) return null;
  return { id: "x-sim-scale", values: { from, p1, p2, ask, which: h, known, one: names ? names[0] : "ABC", two: names ? names[1] : "DEF" } };
});

const third = rule(q => {
  const names = similarNames(q);
  if (!names || q.angles.length !== 2 || q.lengths.length) return null;
  const [a, b] = names;
  const where = n => { const s = n.length === 1 ? a.indexOf(n) : n.length === 3 && [...n].every(c => a.includes(c)) ? a.indexOf(n[1]) : -1; return s; };
  const i = where(q.angles[0].name), j = where(q.angles[1].name);
  if (i < 0 || j < 0 || i === j || q.angles.some(t => t.expr)) return null;
  const k = 3 - i - j;
  const m = one(q, new RegExp(`(?:find|calculate|determine|what\\s+is)\\s+(?:the\\s+)?(?:measure\\s+of\\s+)?∠\\s*(${b[k]}|[${b}]{3})(?![A-Za-z])`, "i"));
  if (!m || (m[1].length === 3 ? m[1][1] : m[1]) !== b[k]) return null;
  q.take(/∠\s*[A-Z]{1,3}\s*=\s*\d+(?:\.\d+)?\s*°?/, () => true);
  q.take(/Δ\s*[A-Z]{3}\s*~\s*Δ\s*[A-Z]{3}/, () => true);
  if (!tidy(q, "similar triangles", [])) return null;
  return { id: "x-sim-third", values: { one: a, two: b, i: String(i), a: q.angles[0].x, j: String(j), b: q.angles[1].x } };
});

/* DE parallel to BC across triangle ABC */
function cutNames(q) {
  const tri = q.match(/Δ\s*([A-Z]{3})(?![A-Za-z])/);
  if (!tri) return null;
  const [a, b, c] = tri[1];
  const par = q.match(/(?<![A-Za-z])([A-Z]{2})\s*(?:parallel\s+to|∥)\s*([A-Z]{2})(?![A-Za-z])/);
  return { a, b, c, par };
}
const PARALLEL = /(?<![A-Za-z])[A-Z]{2}\s*(?:parallel\s+to|∥)\s*[A-Z]{2}(?![A-Za-z])/;
const BETWEEN = /(?<![A-Za-z])[A-Z]\s*-\s*[A-Z]\s*-\s*[A-Z](?![A-Za-z])/;
const lineLength = rule(q => {
  const t = cutNames(q);
  if (!t || !t.par) return null;
  const { a, b, c, par } = t, [d, e] = par[1];
  if ([...par[2]].sort().join("") !== [b, c].sort().join("") || [d, e].some(p => "".concat(a, b, c).includes(p))) return null;
  const [D, E] = [d, e];
  const ad = q.length(a, D), db = q.length(D, b), bc = q.length(b, c), de = q.length(D, E);
  if (!ad || !db || !bc === !de || q.lengths.length !== 3) return null;
  const goal = de ? b + c : D + E, m = one(q, new RegExp(`(?:find|calculate|determine)\\s+(?:the\\s+)?(?:length\\s+of\\s+)?(?:${goal}|${goal[1]}${goal[0]})(?![A-Za-z])`, "i"));
  if (!m) return null;
  q.take(PARALLEL, () => true); q.take(BETWEEN, () => true); q.take(/Δ\s*[A-Z]{3}/, () => true);
  q.take(new RegExp(`(?<![A-Za-z])[A-Z]{2}\\s*=\\s*(?:${V})${UNIT}`), () => true);
  if (!tidy(q, "seg triangle parallel line", [a + b + c + D + E])) return null;
  return { id: "x-sim-line", values: Object.assign({ ad: ad.x, db: db.x, a, b, c, d: D, e: E }, de ? { find: "bc", de: de.x } : { find: "de", bc: bc.x }) };
});
const midsegment = rule(q => {
  if (!q.has(/mid\s*-?\s*points?/i)) return null;
  const m = one(q, /Δ\s*([A-Z]{3}),?\s*(?:points?\s+)?([A-Z])\s+and\s+([A-Z])\s+are\s+(?:the\s+)?mid\s*-?\s*points?\s+of\s+(?:sides?\s+)?([A-Z]{2})\s+and\s+([A-Z]{2})(?:\s+respectively)?/i);
  if (!m) return null;
  const [a, b, c] = m[1], d = m[2], e = m[3], s1 = [...m[4]].sort().join(""), s2 = [...m[5]].sort().join("");
  const on = v => [...v].sort().join("");
  if (s1 !== on(a + b) || s2 !== on(a + c)) return null;
  const bc = q.length(b, c);
  if (!bc || q.lengths.length !== 1) return null;
  if (!one(q, new RegExp(`(?:find|calculate|determine)\\s+(?:the\\s+)?(?:length\\s+of\\s+)?(?:${d}${e}|${e}${d})(?![A-Za-z])`, "i"))) return null;
  q.take(new RegExp(`(?<![A-Za-z])[A-Z]{2}\\s*=\\s*(?:${V})${UNIT}`), () => true);
  if (!tidy(q, "seg triangle", [a + b + c + d + e])) return null;
  return { id: "x-midsegment", values: { bc: bc.x, a, b, c, d, e } };
});
const areaCut = rule(q => {
  if (!q.has(/\barea/i) || !q.has(/parallel\s+to|∥/i)) return null;
  const m = one(q, /(?:line\s+(?:drawn\s+)?)?parallel\s+to\s+([A-Z]{2})\s+(?:cuts|intersects|meets)\s+([A-Z]{2})\s+(?:at|in)\s+(?:point\s+)?([A-Z])\s+and\s+([A-Z]{2})\s+(?:at|in)\s+(?:point\s+)?([A-Z])/i);
  const tri = q.match(/Δ\s*([A-Z]{3})(?![A-Za-z])/);
  if (!m || !tri) return null;
  const [a, b, c] = tri[1], P = m[3], Q = m[5], on = v => [...v].sort().join("");
  if (on(m[1]) !== on(b + c) || on(m[2]) !== on(a + b) || on(m[4]) !== on(a + c)) return null;
  const r = one(q, new RegExp(`(?<![A-Za-z])${a}${P}\\s*:\\s*${P}${b}\\s*=\\s*${NUM}\\s*:\\s*${NUM}`));
  if (!r) return null;
  const ask = one(q, new RegExp(`ratio\\s+of\\s+(?:the\\s+)?areas?\\s+of\\s+Δ\\s*${a}${P}${Q}\\s+(?:to|and)\\s+(?:the\\s+)?(?:area\\s+of\\s+)?Δ\\s*${a}${b}${c}`, "i")) || one(q, new RegExp(`A\\s*\\(\\s*Δ\\s*${a}${P}${Q}\\s*\\)\\s*(?::|/)\\s*A\\s*\\(\\s*Δ\\s*${a}${b}${c}\\s*\\)`));
  if (!ask) return null;
  q.take(/Δ\s*[A-Z]{3}/, () => true);
  if (!tidy(q, "line triangle drawn parallel ratio area areas side", [a + b + c + P + Q])) return null;
  return { id: "x-sim-cut", values: { m: x(r[1]), n: x(r[2]), a, b, c, p: P, q: Q } };
});

/* a person, a lamp post and the person's shadow */
const lamp = rule(q => {
  if (!q.has(/lamp\s*-?\s*post|street\s*-?\s*light|lamp/i) || !q.has(/shadow/i)) return null;
  const h = one(q, new RegExp(`(?:girl|boy|man|woman|person|child|student)\\s+(?:of\\s+height\\s+)?${NUM}\\s*(?:m|metres?|meters?)\\s+(?:tall|high|in\\s+height)`, "i")) || one(q, new RegExp(`(?:girl|boy|man|woman|person|child|student)\\s+of\\s+height\\s+${NUM}\\s*(?:m|metres?|meters?)\\b`, "i"));
  const d = one(q, new RegExp(`${NUM}\\s*(?:m|metres?|meters?)\\s+(?:away\\s+)?from\\s+(?:a|the)\\s+(?:foot\\s+of\\s+(?:a|the)\\s+)?(?:lamp\\s*-?\\s*post|street\\s*-?\\s*light|lamp)`, "i"));
  const s = one(q, new RegExp(`shadow\\s+(?:is|of)\\s+(?:her\\s+|his\\s+)?${NUM}\\s*(?:m|metres?|meters?)\\b(?:\\s+long)?`, "i")) || one(q, new RegExp(`length\\s+of\\s+(?:her|his|the)\\s+shadow\\s+is\\s+${NUM}\\s*(?:m|metres?|meters?)\\b`, "i"));
  if (!h || !d || !s) return null;
  if (!one(q, /(?:find|calculate|what\s+is)\s+(?:the\s+)?height\s+of\s+(?:the\s+)?(?:lamp\s*-?\s*post|street\s*-?\s*light|lamp)/i)) return null;
  if (!tidy(q, "stands standing away her his shadow length tall girl boy man woman person child student", [])) return null;
  return { id: "x-lamp", values: { h: x(h[1]), d: x(d[1]), s: x(s[1]), u: "m" } };
});
/* "a 6 ft man casts a 4 ft shadow while a pole casts a 30 ft shadow" */
const shade = rule(q => {
  if (!q.has(/shadow/i) || q.has(/lamp|\bangle|elevation|sun's\s+rays\s+at/i)) return null;
  const U = "(ft|feet|foot|m|cm|metres?|meters?)";
  /* the first object's height and shadow are read together, so they can never be crossed with the other's */
  const own = one(q, new RegExp(`${NUM}\\s*${U}\\s+(?:tall\\s+|high\\s+)?(?:man|woman|boy|girl|person|child|stick|rod|pole|tree)\\b(?:\\s+(?:tall|high))?\\s+casts\\s+(?:a\\s+)?shadow\\s+(?:of\\s+)?${NUM}\\s*${U}(?:\\s+long)?`, "i"));
  const t = one(q, new RegExp(`(?:flag\\s*pole|flag\\s*staff|pole|tower|tree|building)\\s+casts\\s+(?:a\\s+)?shadow\\s+(?:of\\s+)?${NUM}\\s*${U}(?:\\s+long)?`, "i"));
  const h = own && [own[0], own[1], own[2]], s = own && [own[0], own[3], own[4]];
  if (!h || !s || !t) return null;
  const unit = w => /^f/i.test(w) ? "ft" : /^c/i.test(w) ? "cm" : "m";
  if (new Set([unit(h[2]), unit(s[2]), unit(t[2])]).size !== 1) return null;
  if (!one(q, /(?:find|calculate|what\s+is)\s+(?:the\s+)?height\s+of\s+(?:the\s+)?(?:flag\s*pole|flag\s*staff|pole|tower|tree|building)/i)) return null;
  if (!tidy(q, "casts shadow long same time when while", [])) return null;
  return { id: "x-shade", values: { h: x(h[1]), s: x(s[1]), S: x(t[1]), u: unit(h[2]) }, unitless: true };
});
shade.mixed = false;
const otherSides = rule(q => {
  const names = similarNames(q);
  if (!names || q.lengths.length !== 4 || q.angles.length) return null;
  const [[A, B, C], [P, Q, Rr]] = names;
  const a = q.length(A, B), b = q.length(B, C), c = q.length(C, A), d = q.length(P, Q);
  if (!a || !b || !c || !d) return null;
  const m = one(q, new RegExp(`(?:find|calculate|determine)\\s+(?:the\\s+)?(?:lengths?\\s+of\\s+)?(?:${Q}${Rr}|${Rr}${Q})\\s*(?:and|,)\\s*(?:${P}${Rr}|${Rr}${P})(?![A-Za-z])`, "i"));
  if (!m) return null;
  q.take(/Δ\s*[A-Z]{3}\s*~\s*Δ\s*[A-Z]{3}/, () => true);
  q.take(new RegExp(`(?<![A-Za-z])[A-Z]{2}\\s*=\\s*(?:${V})${UNIT}`), () => true);
  if (!tidy(q, "triangles similar", [])) return null;
  return { id: "x-sim-sides", values: { one: names[0], two: names[1], a: a.x, b: b.x, c: c.x, d: d.x } };
});

/* ---------- Pythagoras ---------- */
const rect = rule(q => {
  if (!q.has(/\brectangle\b/i) || !q.has(/diagonal/i) || q.has(/rhombus|inside|interior|circle/i)) return null;
  const d = q.stated("diagonal\\s+(?:of\\s+(?:a|the)\\s+rectangle\\s+)?(?:is|=|measures|of\\s+length)?\\s*V", "V\\s+(?:long\\s+)?diagonal");
  const a = q.stated("(?:one\\s+of\\s+(?:its|the)\\s+sides|one\\s+side|its\\s+(?:length|breadth|width)|(?:length|breadth|width))\\s+(?:is|=|measures)\\s*V");
  if (!d || !a) return null;
  let find = null;
  if (one(q, /(?:its\s+|the\s+)?perimeter\s+and\s+(?:its\s+|the\s+)?area|(?:its\s+|the\s+)?area\s+and\s+(?:its\s+|the\s+)?perimeter/i)) find = "both";
  else if (one(q, /perimeter/i)) find = "perimeter";
  else if (one(q, /\barea\b/i)) find = "area";
  else if (one(q, /(?:the\s+)?(?:other\s+side|length\s+of\s+the\s+other\s+side|breadth|width)/i)) find = "side";
  if (!find || !tidy(q, "rectangle diagonal one its other side perimeter area", [])) return null;
  return { id: "x-rect", values: { d: d.x, a: a.x, find } };
});
const isosceles = rule(q => {
  if (!q.has(/isosceles/i) || q.has(/\bright|circle|median|centroid|\bangle|∠/i)) return null;
  const a = q.stated("(?:(?:the\\s+)?(?:two\\s+)?(?:equal|congruent)\\s+sides\\s+(?:are|is|measure)\\s*(?:each\\s+)?V(?:\\s+each)?)", "each\\s+(?:of\\s+the\\s+)?(?:equal|congruent)\\s+sides\\s+(?:is|measures)\\s*V");
  const b = q.stated("base\\s+(?:is|=|measures|of\\s+length)?\\s*V");
  if (!a || !b) return null;
  let find = null;
  if (one(q, /(?:its\s+|the\s+)?(?:height|altitude)\s+and\s+(?:its\s+|the\s+)?area/i)) find = "both";
  else if (one(q, /\barea\b/i)) find = "area";
  else if (one(q, /(?:its\s+|the\s+)?(?:height|altitude)(?:\s+(?:on|to)\s+(?:the\s+)?base)?/i)) find = "height";
  if (!find || !tidy(q, "isosceles triangle equal congruent sides side base each two its height altitude area", [])) return null;
  return { id: "x-isos", values: { a: a.x, b: b.x, find } };
});
const poles = rule(q => {
  if (!q.has(/\b(?:two\s+)?(?:vertical\s+)?poles?\b/i) || !q.has(/\btops?\b/i) || q.has(/elevation|depression|\bangle|shadow|road/i)) return null;
  const m = one(q, new RegExp(`poles?\\s+of\\s+heights?\\s+${NUM}${UNIT}\\s+and\\s+${NUM}${UNIT}`, "i"));
  const d = q.stated("(?:distance\\s+between\\s+(?:their|the)\\s+(?:feet|foot|bases?)\\s+is\\s*V)", "(?:their\\s+feet\\s+are\\s*V\\s*(?:apart)?)");
  if (!m || !d || !one(q, /distance\s+between\s+(?:their|the)\s+tops/i)) return null;
  if (!tidy(q, "two vertical poles pole stand standing plane level ground between apart distance tops", [])) return null;
  return { id: "x-poles", values: { a: x(m[1]), b: x(m[2]), d: d.x } };
});
const equiSide = rule(q => {
  if (!q.has(/equilateral/i) || q.has(/circle|inscribed/i)) return null;
  const h = q.stated("(?:altitude|height)(?:\\s+of\\s+(?:an|the)\\s+equilateral\\s+triangle)?\\s+(?:is|=|measures|of)?\\s*V");
  if (!h || !one(q, /(?:find|calculate|what\s+is)\s+(?:the\s+)?(?:length\s+of\s+)?(?:its\s+|the\s+|each\s+)?side(?:\s+of\s+(?:the\s+)?triangle)?/i)) return null;
  if (!tidy(q, "an equilateral triangle altitude height side length its", [])) return null;
  const s = /^(\d+(?:\.\d+)?)?√(\d+)$/.exec(h.text || "");
  return { id: "x-equi-side", values: s ? { h: s[1] ? +s[1] : 1, k: +s[2] } : { h: h.x, k: 1 } };
});
const consecutive = rule(q => {
  if (!q.has(/right/i) || !q.has(/hypotenuse/i)) return null;
  const m = one(q, /sides\s+(?:of\s+(?:a|the)\s+right[\s-]?(?:angled\s+)?triangle\s+)?are\s+x\s*,\s*x\s*\+\s*(\d+(?:\.\d+)?)\s*(?:,|and)\s*x\s*\+\s*(\d+(?:\.\d+)?)/i);
  if (!m) return null;
  const a = +m[1], b = +m[2], big = Math.max(a, b), small = Math.min(a, b);
  const h = one(q, /(?:where|and)?\s*x\s*\+\s*(\d+(?:\.\d+)?)\s+is\s+(?:the\s+)?(?:length\s+of\s+(?:the\s+)?)?hypotenuse/i) || one(q, /(?:hypotenuse)\s+is\s+x\s*\+\s*(\d+(?:\.\d+)?)/i);
  if (!h || +h[1] !== big || a === b) return null;
  if (!one(q, /(?:find|calculate|what\s+is)\s+(?:the\s+)?(?:value\s+of\s+)?x\b/i)) return null;
  if (!tidy(q, "right angled angle triangle sides hypotenuse where x", [])) return null;
  return { id: "x-consec", values: { a: small, b: big } };
});
const longLeg = rule(q => {
  if (!q.has(/30\s*°?\s*-\s*60\s*°?\s*-\s*90/)) return null;
  one(q, /30\s*°?\s*-\s*60\s*°?\s*-\s*90\s*°?/);
  const p = q.stated("(?:longer\\s+leg(?:\\s+of\\s+(?:a|the)\\s+(?:right[\\s-]?(?:angled\\s+)?)?triangle)?|longer\\s+side\\s+of\\s+the\\s+right\\s+angle|side\\s+opposite\\s+(?:to\\s+)?(?:the\\s+)?60\\s*°(?:\\s+angle)?)\\s+(?:is|=|measures)\\s*V");
  if (!p || !one(q, /hypotenuse\s+and\s+(?:the\s+)?(?:shorter\s+(?:leg|side)|side\s+opposite\s+(?:to\s+)?(?:the\s+)?30\s*°)|(?:shorter\s+(?:leg|side))\s+and\s+(?:the\s+)?hypotenuse/i)) return null;
  if (!tidy(q, "triangle theorem hypotenuse shorter longer leg side", [])) return null;
  return { id: "x-long-leg", values: { p: p.x } };
});
const insideRect = rule(q => {
  if (!q.has(/rectangle/i) || !q.has(/(?:inside|interior)/i)) return null;
  const tri = q.match(/rectangle\s+([A-Z]{4})/i);
  if (tri && tri[1] !== "ABCD") return null;
  const a = q.length("P", "A"), b = q.length("P", "B"), c = q.length("P", "C");
  if (!a || !b || !c || q.lengths.length !== 3 || !one(q, /(?:find|calculate)\s+(?:the\s+)?(?:length\s+of\s+)?PD(?![A-Za-z])/i)) return null;
  if (!tidy(q, "point inside interior rectangle", ["ABCDP"])) return null;
  return { id: "x-inside-rect", values: { a: a.x, b: b.x, c: c.x } };
});

/* ---------- circle ---------- */
const twoTangents = rule(q => {
  if (!q.has(/tangent/i) || !q.has(/∠\s*A[OP]B/) || q.has(/chord|arc|find\s+(?:the\s+)?(?:length|radius)/i)) return null;
  if (q.lengths.length || q.angles.length !== 1) return null;
  const given = q.angles[0].name, ask = given === "APB" ? "AOB" : given === "AOB" ? "APB" : null;
  if (!ask) return null;
  if (!one(q, /(?:two\s+)?tangents?\s+PA\s+and\s+PB\s+are\s+drawn\s+(?:from\s+(?:an?\s+)?(?:external\s+)?(?:point\s+)?P\s+)?to\s+(?:a|the)\s+circle(?:\s+with\s+centre\s+O)?|PA\s+and\s+PB\s+are\s+(?:the\s+)?tangents?\s+(?:segments?\s+)?(?:drawn\s+)?(?:from\s+(?:an?\s+)?(?:external\s+)?(?:point\s+)?P\s+)?to\s+(?:a|the)\s+circle(?:\s+with\s+centre\s+O)?/i)) return null;
  if (!one(q, new RegExp(`(?:find|calculate|what\\s+is)\\s+(?:the\\s+)?(?:measure\\s+of\\s+)?∠\\s*${ask}`, "i"))) return null;
  q.take(/∠\s*[A-Z]{3}\s*=\s*\d+(?:\.\d+)?\s*°?/, () => true);
  if (!tidy(q, "circle centre external point drawn from", ["POAB"])) return null;
  return { id: "x-two-tangents", values: { know: given === "APB" ? "p" : "o", a: q.angles[0].x } };
});
const semicircle = rule(q => {
  if (!q.has(/diameter/i) || q.angles.length !== 1 || q.lengths.length || q.has(/chord|tangent|arc|bisect/i)) return null;
  let m = one(q, /([A-Z]{2})\s+is\s+(?:a|the)\s+diameter\s+of\s+(?:a|the)\s+circle(?:\s+with\s+centre\s+O)?\s*(?:,|and)?\s*(?:point\s+)?([A-Z])\s+is\s+(?:a\s+point\s+)?on\s+the\s+circle/i);
  if (!m) {
    /* the same two facts, each in its own place */
    const d = one(q, /(?<![A-Za-z])([A-Z]{2})\s+is\s+(?:a|the)\s+diameter(?:\s+of\s+(?:a|the)\s+circle)?(?:\s+with\s+centre\s+[A-Z](?![A-Za-z]))?/), p = one(q, /(?:where\s+|and\s+)?(?:point\s+)?(?<![A-Za-z])([A-Z])\s+is\s+(?:a\s+|any\s+)?(?:point\s+)?on\s+(?:the|that)\s+circle/i);
    one(q, /(?:in\s+)?a\s+circle\s+with\s+centre\s+[A-Z](?![A-Za-z])/i);
    if (d && p) m = [m, d[1], p[1]];
  }
  if (!m) return null;
  const [A, B] = m[1], C = m[2], n = q.angles[0].name;
  if (new Set([A, B, C]).size !== 3) return null;
  const corner = n.length === 3 && [...n].sort().join("") === [A, B, C].sort().join("") ? n[1] : null;
  if (corner !== A && corner !== B) return null;
  const other = corner === A ? B : A, asked = one(q, new RegExp(`(?:[Ff]ind|[Cc]alculate|[Ww]hat\\s+is)\\s+(?:the\\s+)?(?:measure\\s+of\\s+)?∠\\s*(?:[${A}${B}${C}]([${other}${C}])[${A}${B}${C}]|([${other}${C}]))(?![A-Za-z])`));
  if (!asked) return null;
  q.take(/∠\s*[A-Z]{3}\s*=\s*\d+(?:\.\d+)?\s*°?/, () => true);
  if (!tidy(q, "circle centre point diameter on", [])) return null;
  return { id: "x-semicircle", values: { ab: A + B, c: C, at: corner === A ? "0" : "1", a: q.angles[0].x, find: (asked[1] || asked[2]) === C ? "right" : "other" } };
});
const concentric = rule(q => {
  if (!q.has(/concentric/i) || !q.has(/chord/i) || !q.has(/touch|tangent/i)) return null;
  const m = one(q, new RegExp(`radii\\s+of\\s+(?:two\\s+)?concentric\\s+circles\\s+(?:with\\s+centre\\s+O\\s+)?are\\s+${NUM}${UNIT}\\s+and\\s+${NUM}${UNIT}(?:\\s+respectively)?`, "i")) || one(q, new RegExp(`concentric\\s+circles\\s+(?:of|have|with)\\s+radii\\s+${NUM}${UNIT}\\s+and\\s+${NUM}${UNIT}`, "i"));
  if (!m) return null;
  if (!one(q, /(?:find|calculate|what\s+is)\s+(?:the\s+)?length\s+of\s+(?:the\s+|a\s+)?chord\s+of\s+(?:the\s+)?(?:bigger|larger|outer)\s+circle\s+which\s+(?:touches|is\s+(?:a\s+)?tangent\s+to)\s+(?:the\s+)?(?:smaller|inner)\s+circle/i)) return null;
  if (!tidy(q, "circles circle concentric two", [])) return null;
  const a = x(m[1]), b = x(m[2]);
  return { id: "x-concentric", values: { R: Math.max(a, b), r: Math.min(a, b) } };
});
const incircle = rule(q => {
  if (!q.has(/in\s*-?\s*circle|inscribed\s+circle/i) || q.has(/equilateral|construct|draw/i)) return null;
  const m = one(q, new RegExp(`sides\\s+of\\s+(?:a|the)\\s+(?:right[\\s-]?(?:angled\\s+|angle\\s+)?)?triangle\\s+are\\s+${NUM}${UNIT}\\s*,\\s*${NUM}${UNIT}\\s*(?:,|and)\\s*${NUM}${UNIT}`, "i"));
  if (!m) return null;
  if (!one(q, /radius\s+of\s+(?:its\s+|the\s+)?(?:in\s*-?\s*circle|inscribed\s+circle)/i)) return null;
  if (!tidy(q, "triangle right angled angle radius", [])) return null;
  const [a, b, c] = [x(m[1]), x(m[2]), x(m[3])], s = [a, b, c].sort((p, r) => p - r);
  if (Math.abs(s[0] * s[0] + s[1] * s[1] - s[2] * s[2]) > 1e-7 * s[2] * s[2]) return null;
  return { id: "x-incircle-right", values: { a, b, c } };
});
const tangential = rule(q => {
  if (!q.has(/quadrilateral|□/i) || !q.has(/circumscribed|around|touch/i) || q.has(/cyclic|inscribed\s+in|∠|\bangle|prove/i)) return null;
  if (!one(q, /(?:quadrilateral\s+)?□?\s*ABCD\s+is\s+circumscribed\s+(?:about|around|to)\s+(?:a|the)\s+circle|(?:a\s+)?circle\s+touches\s+all\s+(?:the\s+)?(?:four\s+)?sides\s+of\s+(?:a\s+)?(?:quadrilateral\s+)?□?\s*ABCD|(?:all\s+)?(?:the\s+)?sides\s+of\s+(?:quadrilateral\s+)?□?\s*ABCD\s+touch\s+(?:a|the)\s+circle/i)) return null;
  const a = q.length("A", "B"), b = q.length("B", "C"), c = q.length("C", "D");
  if (!a || !b || !c || q.lengths.length !== 3 || !one(q, /(?:find|calculate)\s+(?:the\s+)?(?:length\s+of\s+)?(?:AD|DA)(?![A-Za-z])/i)) return null;
  q.take(new RegExp(`(?<![A-Za-z])[A-Z]{2}\\s*=\\s*(?:${V})${UNIT}`), () => true);
  if (!tidy(q, "quadrilateral circle", [])) return null;
  return { id: "x-tangential", values: { a: a.x, b: b.x, c: c.x } };
});
const diameterChord = rule(q => {
  if (!q.has(/diameter/i) || !q.has(/chord/i) || q.angles.length || q.has(/tangent|arc|perpendicular|distance|parallel|cent(?:re|er)\s+of\s+the\s+chord/i)) return null;
  const name = q.match(/diameter\s+([A-Z]{2})(?![A-Za-z])/i) || q.match(/(?<![A-Za-z])([A-Z]{2})\s+is\s+(?:a|the)\s+diameter/);
  const chord = q.match(/chord\s+([A-Z]{2})(?![A-Za-z])/i);
  if (!name || !chord) return null;
  const [A, B] = name[1], common = [...chord[1]].filter(p => p === A || p === B), C = [...chord[1]].find(p => p !== A && p !== B);
  if (common.length !== 1 || !C) return null;
  const other = common[0] === A ? B : A;
  const length = (nm, re) => { const l = q.length(nm[0], nm[1]); if (l) return l.x; const m = one(q, re); return m ? x(m[1]) : null; };
  const d = length(A + B, new RegExp(`diameter\\s+${A}${B}(?:\\s+of\\s+(?:a|the)\\s+circle)?\\s+is\\s+${NUM}${UNIT}`, "i"));
  const a = length(chord[1], new RegExp(`chord\\s+${chord[1]}\\s+(?:is|=|measures)\\s*${NUM}${UNIT}`, "i"));
  if (d === null || a === null) return null;
  if (!one(q, new RegExp(`(?:find|calculate|what\\s+is)\\s+(?:the\\s+)?(?:length\\s+of\\s+)?(?:chord\\s+)?(?:${other}${C}|${C}${other})(?![A-Za-z])`, "i"))) return null;
  one(q, /(?<![A-Za-z])[A-Z]{2}\s+is\s+(?:a|the)\s+diameter/);
  one(q, new RegExp(`diameter\\s+${A}${B}(?![A-Za-z])`, "i"));
  one(q, new RegExp(`chord\\s+${chord[1]}(?![A-Za-z])`, "i"));
  if (!tidy(q, "circle diameter chord", [])) return null;
  return { id: "x-diameter-chord", values: { ab: A + B, c: C, d, a, end: common[0] === A ? "0" : "1" } };
});

/* ---------- coordinate geometry: perimeter and area of a triangle ---------- */
const POINT = "(?:(?<![A-Za-z])([A-Z])\\s*)?\\(\\s*(-?\\s*\\d+(?:\\.\\d+)?)\\s*,\\s*(-?\\s*\\d+(?:\\.\\d+)?)\\s*\\)";
const triangleArea = rule(q => {
  if (!q.has(/triangle|Δ/i) || !q.has(/perimeter|\barea\b/i) || !q.has(/vertices|vertex|points|joining/i) || q.has(/centroid|slope|mid|circum|in-?centre|ratio/i)) return null;
  const re = new RegExp(POINT, "g"), pts = [];
  q.take(re, m => { pts.push({ name: m[1], x: +m[2].replace(/\s/g, ""), y: +m[3].replace(/\s/g, "") }); });
  if (pts.length !== 3) return null;
  let find = null;
  if (one(q, /(?:its\s+|the\s+)?(?:perimeter\s+and\s+(?:the\s+)?area|area\s+and\s+(?:the\s+)?perimeter)/i)) find = "both";
  else if (one(q, /perimeter/i)) find = "perimeter";
  else if (one(q, /\barea\b/i)) find = "area";
  one(q, /Δ\s*[A-Z]{3}/);
  if (!find || !tidy(q, "triangle vertices vertex points point whose formed by joining coordinates perimeter area with", pts.map(p => p.name || ""))) return null;
  const given = pts.map(p => p.name), names = given.every(Boolean) && new Set(given).size === 3 ? given.join("") : "ABC";
  return { id: "x-tri", values: { x1: pts[0].x, y1: pts[0].y, x2: pts[1].x, y2: pts[1].y, x3: pts[2].x, y3: pts[2].y, find, names } };
});

/* ---------- trigonometry ---------- */
const whichAngle = rule(q => {
  if (!q.has(/θ|theta/i) || !q.has(/find|what|value|=/i)) return null;
  const T_ = "(\\d+(?:\\.\\d+)?)?\\s*(sin|cos|tan|cot|sec|cosec)\\s*(?:θ|theta)";
  const R_ = "(\\d+(?:\\.\\d+)?)?\\s*(?:√\\s*(\\d+))?\\s*(?:\\/\\s*(\\d+(?:\\.\\d+)?)?\\s*(?:√\\s*(\\d+))?)?";
  const m = one(q, new RegExp(`${T_}\\s*=\\s*${R_}`, "i"));
  if (!m || (!m[3] && !m[4])) return null;
  const ask = one(q, /(?:find|what\s+is)\s+(?:the\s+)?(?:value\s+of\s+|measure\s+of\s+)?(?:angle\s+|∠\s*)?(?:θ|theta)(?![A-Za-z])|(?:θ|theta)\s*=\s*\?/i);
  if (!ask || !tidy(q, "if then acute angle where theta", [])) return null;
  return { id: "x-angle", values: { f: m[2].toLowerCase(), k: m[1] ? +m[1] : 1, v: m[3] ? +m[3] : 1, root: m[4] ? +m[4] : 1, under: m[5] ? +m[5] : 1, underRoot: m[6] ? +m[6] : 1 }, unitless: true };
});
const sunAngle = rule(q => {
  if (!q.has(/shadow/i) || !q.has(/angle\s+of\s+elevation/i) || q.lengths.length || q.angles.length) return null;
  const sh = "(?:the\\s+)?(?:length\\s+of\\s+(?:the\\s+)?)?shadow(?:\\s+of\\s+(?:a|the)\\s+(?:tower|pole|tree|building))?";
  const ht = "(?:the\\s+)?height(?:\\s+of\\s+(?:a|the)\\s+(?:tower|pole|tree|building))?";
  let k = null;
  if (one(q, new RegExp(`${sh}\\s+is\\s+(?:√\\s*3|root\\s*3)\\s+times\\s+(?:its\\s+height|${ht})`, "i"))) k = "r3";
  else if (one(q, new RegExp(`${ht}\\s+is\\s+(?:√\\s*3|root\\s*3)\\s+times\\s+(?:its\\s+shadow|the\\s+length\\s+of\\s+(?:its\\s+)?shadow|${sh})`, "i"))) k = "inv";
  else if (one(q, new RegExp(`${sh}\\s+is\\s+equal\\s+to\\s+(?:its\\s+height|${ht})`, "i"))) k = "1";
  if (!k || !one(q, /(?:find|what\s+is)\s+(?:the\s+)?angle\s+of\s+elevation(?:\s+of\s+(?:the\s+)?sun)?/i)) return null;
  if (!tidy(q, "tower pole tree building sun its", [])) return null;
  return { id: "x-sun", values: { k }, unitless: true };
});

/* ---------- mensuration ---------- */
const wireCircle = rule(q => {
  if (!q.has(/wire/i) || !q.has(/circle/i) || q.has(/square|rectangle|triangle|sector/i)) return null;
  const l = one(q, new RegExp(`wire\\s+(?:of\\s+length\\s+)?${NUM}\\s*(?:cm)?\\s*(?:long\\s+)?is\\s+bent\\s+(?:in)?to\\s+(?:form\\s+)?a\\s+circle`, "i"));
  if (!l || !one(q, /(?:find|calculate|what\s+is)\s+(?:the\s+)?area\s+of\s+(?:the\s+|that\s+)?circle/i)) return null;
  if (!tidy(q, "wire circle area bent formed", [])) return null;
  return { id: "x-wire-circle", values: { l: x(l[1]), pi: q.pi } };
});
const clock = rule(q => {
  if (!q.has(/minute\s+hand/i)) return null;
  const r = q.stated("minute\\s+hand(?:\\s+of\\s+(?:a|the)\\s+clock)?\\s+(?:is|=|measures|of\\s+length)\\s*V(?:\\s+long)?", "(?:length\\s+of\\s+the\\s+)?minute\\s+hand(?:\\s+of\\s+(?:a|the)\\s+clock)?\\s+is\\s*V(?:\\s+long)?");
  const t = one(q, /(?:in|during)\s+(\d+(?:\.\d+)?)\s*min(?:utes?|s)?\b/i);
  if (!r || !t || !one(q, /area\s+(?:swept|covered|traced)(?:\s+(?:out|by\s+(?:it|the\s+minute\s+hand)))?/i)) return null;
  if (!tidy(q, "clock it long minute hand by area swept", [])) return null;
  return { id: "x-clock", values: { r: r.x, t: +t[1], pi: q.pi } };
});
const cubes = rule(q => {
  if (!q.has(/cubes?/i) || !q.has(/melt/i)) return null;
  const m = one(q, new RegExp(`(?:three|3)\\s+(?:solid\\s+)?(?:metal(?:lic)?\\s+)?cubes\\s+(?:of|with|having)\\s+(?:edges?|sides?)\\s+${NUM}${UNIT}\\s*,\\s*${NUM}${UNIT}\\s*(?:,|and)\\s*${NUM}${UNIT}`, "i"));
  if (!m || !one(q, /(?:find|calculate|what\s+is)\s+(?:the\s+)?(?:length\s+of\s+)?(?:its\s+|the\s+)?(?:edge|side)(?:\s+of\s+(?:the\s+)?(?:new\s+)?cube)?/i)) return null;
  if (!tidy(q, "are melted into one single new cube solid metal together and recast", [])) return null;
  return { id: "x-cubes", values: { a: x(m[1]), b: x(m[2]), c: x(m[3]) } };
});

/* ---------- questions with parts (a), (b), (c) ---------- */
/* what each part asks, with its label: kinds = [[name, pattern], ...]. False when a part asks something else */
function partKinds(q, kinds) {
  const split = R.partsIn(q.raw);
  if (!split) return null;
  const out = [];
  for (const p of split.parts) {
    const hit = kinds.filter(([, re]) => re.test(p.text));
    if (!hit.length || hit.some(([k]) => out.some(o => o[0] === k))) return false;
    hit.forEach(([k]) => out.push([k, p.tag]));
  }
  return out;
}
/* AB ∥ CD ∥ EF with AF and BE crossing at D */
const crossing = rule(q => {
  const G = "([A-Z]{2})", NOT = "(?![A-Za-z])";
  if (!q.has(new RegExp(`(?<![A-Za-z])${G}\\s*parallel\\s+to\\s*${G}${NOT}`)) && !q.has(/(?<![A-Za-z])[A-Z]{2}\s*,\s*[A-Z]{2}\s*(?:,|and)\s*[A-Z]{2}\s+are\s+parallel/)) return null;
  let rows = [];
  const line = one(q, new RegExp(`(?<![A-Za-z])${G}\\s*(?:is\\s+)?parallel\\s+to\\s*${G}(?:\\s*(?:is\\s+)?parallel\\s+to\\s*${G})?${NOT}`));
  if (line) rows = [line[1], line[2], line[3]].filter(Boolean);
  else { const m = one(q, new RegExp(`(?<![A-Za-z])${G}\\s*,\\s*${G}\\s*(?:,|and)\\s*${G}\\s+are\\s+parallel(?:\\s+to\\s+each\\s+other)?`)); if (m) rows = [m[1], m[2], m[3]]; }
  /* "AB ∥ CD and CD ∥ EF" */
  const more = one(q, new RegExp(`(?<![A-Za-z])${G}\\s*(?:is\\s+)?parallel\\s+to\\s*${G}${NOT}`));
  if (more) { if (rows.length !== 2 || !rows.includes(more[1]) === !rows.includes(more[2])) return null; rows.push(rows.includes(more[1]) ? more[2] : more[1]); }
  if (rows.length < 2 || new Set(rows.join("")).size !== rows.length * 2) return null;
  /* where the crossing is: the words say it, the diagram shows it, or the lengths on one of the crossing lines do */
  const lines = [], put = (a, m, b) => lines.push([a, m, b]);
  q.take(/(?<![A-Za-z])([A-Z])\s*-\s*([A-Z])\s*-\s*([A-Z])(?![A-Za-z])/, m => put(m[1], m[2], m[3]));
  const meet = one(q, new RegExp(`(?:lines?\\s+|segments?\\s+|seg\\.?\\s+)?(?<![A-Za-z])${G}\\s+and\\s+(?:line\\s+|segment\\s+|seg\\.?\\s+)?${G}\\s+(?:intersect|cross|meet)(?:\\s+each\\s+other)?\\s+(?:at|in)\\s+(?:the\\s+)?(?:point\\s+)?([A-Z])${NOT}`));
  if (meet) { put(meet[1][0], meet[3], meet[1][1]); put(meet[2][0], meet[3], meet[2][1]); }
  const figures = q.figures || [], letters = q.lengths.map(l => l.name);
  q.s.replace(/(?<![A-Za-z∠Δ])([A-Z]{2})\s*=\s*([a-z])(?![A-Za-z])/g, (m, n) => { letters.push(n); });
  const other = (r, c) => r[0] === c ? r[1] : r[0], is = (n, s) => n === s || n === s[1] + s[0];
  /* the diagram of the photo must show both crossing lines */
  let seen = -1;
  for (let i = 0; i < figures.length && seen < 0; i++) {
    const f = figures[i], on = [];
    for (const l of f.lines || []) for (let k = 1; k + 1 < l.length; k++) for (let a = 0; a < k; a++) for (let b = k + 1; b < l.length; b++) on.push([l[a], l[k], l[b]]);
    for (const r of rows) for (const o of rows) if (seen < 0 && r !== o) for (const x_ of Object.keys(f.points || {})) {
      const [p1, p2] = r, hit = (a, b) => on.some(([s, m, t]) => m === x_ && (s === a && t === b || s === b && t === a));
      if (r.includes(x_) || o.includes(x_)) continue;
      for (const [u, w] of [[o[0], o[1]], [o[1], o[0]]]) if (seen < 0 && hit(p1, u) && hit(p2, w)) { seen = i; lines.length = 0; put(p1, x_, u); put(p2, x_, w); }
    }
  }
  let d = null, legs = null;
  if (lines.length >= 2) {
    const [l1, l2] = lines; if (lines.length > 2 || l1[1] !== l2[1]) return null;
    d = l1[1]; legs = [l1, l2];
  } else if (rows.length === 3 && !lines.length) {
    /* only the lettering is left to go by: A, C, E stand on the base line and D is where AF and BE cross */
    const asked = (q.targets.match(/(?<![A-Za-z∠Δ⌒□])[A-Z]{2}(?![A-Za-z])/g) || []), row = n => rows.find(r => is(n, r)), measured = [...letters, ...asked].filter(n => !row(n));
    const named = (q.s.match(/Δ\s*[A-Z]{3}(?![A-Za-z])/g) || []).map(t => t.replace(/[^A-Z]/g, "")), pair = [...new Set(named)];
    const ways = [];
    for (const m of rows) for (let bits = 0; bits < 8; bits++) {
      const [r1, r2] = rows.filter(r => r !== m), turn = (r, i) => bits >> i & 1 ? [r[1], r[0]] : [r[0], r[1]];
      const [a, b] = turn(r1, 0), [c, d_] = turn(m, 1), [e, f] = turn(r2, 2);
      if (!measured.every(n => is(n, b + d_) || is(n, d_ + e))) continue;
      const even = bits === 0 || bits === 7, cross = measured.some(n => is(n, d_ + e));
      let match = false;
      if (pair.length) {
        if (pair.length !== 2) continue;
        const twin = { [d_]: d_, [a]: f, [f]: a, [b]: e, [e]: b };
        if (!pair.every(t => t.includes(d_) && [...t].every(z => twin[z]))) continue;
        match = [...pair[0]].map(z => twin[z]).join("") === pair[1];
      }
      if (match || (even && (pair.length ? measured.length : cross || (!measured.length && bits === 0 && asked.length && asked.every(n => is(n, m)))))) ways.push({ a, b, d: d_, e, f, rank: (match ? 0 : 2) + (even ? 0 : 1) });
    }
    ways.sort((x, y) => x.rank - y.rank);
    const [way, next] = ways;
    if (!way || (next && next.rank === way.rank && next.d !== way.d)) return null;
    /* the triangles do not go with the usual lettering: only the figure can tell which lines cross */
    if (pair.length && way.rank) return { status: "ask", message: T`This question needs its figure. Add a photo of it, or type the lengths and angles shown in the figure.` };
    d = way.d; legs = [[way.a, d, way.f], [way.b, d, way.e]];
    if (!pair.length) q.notes.push(T`I took ${way.a + way.f} and ${way.b + way.e} to cross each other at ${d}.`);
  }
  if (!d) return null;
  const outer = rows.filter(r => !r.includes(d)), mid = rows.find(r => r.includes(d));
  if (outer.length !== 2) return null;
  const [l1, l2] = legs, first = outer.find(r => r.includes(l1[0]) || r.includes(l1[2])), second = outer.find(r => r !== first);
  const of = (l, r) => [l[0], l[2]].find(c => r.includes(c));
  const ends = r => [of(l1, r), of(l2, r)];
  const [u, w] = ends(first), [u2, w2] = ends(second);
  if (![u, w, u2, w2].every(Boolean) || new Set([u, w, u2, w2]).size !== 4) return null;
  /* B and E are on the line whose parts the question measures */
  const unknown = {};
  q.take(/(?<![A-Za-z∠Δ])([A-Z]{2})\s*=\s*([a-z])(?![A-Za-z])(?:\s*(?:cm|mm|km|m|units?)\b\.?)?/, m => { unknown[m[1]] = m[2]; });
  const all = [...q.lengths.map(l => l.name), ...Object.keys(unknown), ...(q.targets.match(/(?<![A-Za-z∠Δ⌒□])[A-Z]{2}(?![A-Za-z])/g) || [])];
  const leg = (p, r) => all.some(n => is(n, p + d) || is(n, d + r));
  const onW = leg(w, w2), onU = leg(u, u2);
  if (onW && onU) return null;
  const [a, b, e, f] = onU ? [w, u, u2, w2] : [u, w, w2, u2], c = mid ? other(mid, d) : R.spare([a, b, d, e, f], "C")[0];
  const at = { ab: a + b, ef: e + f, near: b + d, far: d + e, cd: c + d };
  const pick = (n, m) => { const l = q.seg(n[0], n[1]); if (l) return l; for (const fig of seen < 0 ? [] : [figures[seen]]) { const h = (fig.lengths || []).find(g => is(g[0] + g[1], n)); if (h && !Object.keys(unknown).some(z => is(z, n)) && !asksFor(n)) return { x: h[2], text: h[3] || null }; } return null; };
  const asksFor = n => (q.targets.match(/(?<![A-Za-z∠Δ⌒□])[A-Z]{2}(?![A-Za-z])/g) || []).some(z => is(z, n));
  const known = {}; for (const k in at) known[k] = pick(at[k]);
  if (known.cd && known.cd.x) return null;
  /* what is asked */
  const kinds = [["similar", /(?:show|prove)\s+that\s+(?:Δ|triangle|∆)\s*[A-Z]{3}\s*(?:~|∼|is\s+similar\s+to)/i], ["ratio", /ratios?\s+of\s+(?:the\s+)?(?:lengths?\s+of\s+)?(?:the\s+)?(?:corresponding\s+)?sides/i], ["value", /\b(?:find|calculate|determine|what\s+is)\b/i]];
  const similar = one(q, /(?:show|prove)\s+that\s+Δ\s*([A-Z]{3})\s*(?:~|is\s+similar\s+to)\s*Δ\s*([A-Z]{3})(?![A-Za-z])/i);
  const ratio = one(q, /(?:write|state|find)?\s*(?:down\s+)?(?:the\s+)?ratios?\s+of\s+(?:the\s+)?(?:lengths?\s+of\s+)?(?:the\s+)?corresponding\s+sides(?:\s+of\s+(?:(?:these|the|both)\s+(?:two\s+)?(?:similar\s+)?triangles|Δ\s*([A-Z]{3})\s+and\s+Δ\s*([A-Z]{3})(?![A-Za-z])))?/i);
  const names = similar ? [similar[1], similar[2]] : ratio && ratio[1] ? [ratio[1], ratio[2]] : null;
  if (similar && ratio && ratio[1] && (ratio[1] !== similar[1] || ratio[2] !== similar[2])) return null;
  if (names && !names.every(t => [...t].every(z => [a, b, d, e, f].includes(z)))) return null;
  const missing = ["ab", "ef", "near", "far"].filter(k => !known[k]), target = k => asksFor(at[k]) || Object.entries(unknown).some(([n, z]) => is(n, at[k]) && new RegExp(`\\b(?:find|calculate|determine)\\b[^.?]*(?<![A-Za-z])${z}(?![A-Za-z])`, "i").test(q.s));
  const cd = mid && target("cd"), sum = missing.length === 1 && target(missing[0]);
  /* nothing may be asked that is not answered, and nothing left unknown that is not asked */
  const values = Object.values(unknown), letter = k => { const hit = Object.entries(unknown).find(([n]) => is(n, at[k])); return hit ? hit[1] : ""; };
  if (Object.keys(unknown).some(n => !Object.values(at).some(s => is(n, s)))) return null;
  let parts = partKinds(q, kinds);
  if (parts === false) return null;
  const v = { a, b, c, d, e, f, third: mid ? "yes" : "no" };
  if (!sum && cd && missing.length === 2 && missing.includes("near") && missing.includes("far")) Object.assign(v, numbers({ ab: known.ab, ef: known.ef }), { find: "cd", letter: letter("cd") });
  else if (missing.length === 1 && (sum || (similar && !cd && !values.length))) Object.assign(v, numbers({ ab: known.ab, ef: known.ef, near: known.near, far: known.far }), { find: missing[0], letter: letter(missing[0]) }, cd ? { third: "also", letter2: letter("cd") } : {});
  else return null;
  if ((v.find === "cd" || cd) && (similar || ratio)) return null;
  if (names) { v.t1 = names[0]; v.t2 = names[1]; }
  if (similar || ratio || parts) {
    const does = [...(similar ? ["similar"] : []), ...(ratio ? ["ratio"] : []), ...(sum ? ["value"] : [])];
    if (parts) { if (cd || parts.length !== does.length || !does.every(k => parts.some(p => p[0] === k))) return null; }
    else parts = does.map(k => [k, ""]);
    v.parts = parts;
  }
  /* the letters that stand for the unknown lengths are words here too */
  if (!tidy(q, "figure fig given adjoining hence line lines segment segments seg intersect at point parallel by answering answer following questions question subquestions solve activity write show here below above shown using use " + values.join(" "), [a, b, c, d, e, f])) return null;
  if (seen >= 0) q.shown = seen;
  return { id: "x-crossing", values: v };
});
crossing.proofs = true;

/* a cone and a cylinder with the same base and the same height */
const coneInside = rule(q => {
  if (!q.has(/\bcone\b/i) || !q.has(/\bcylinder\b/i) || q.has(/hemisphere|sphere|cube|cuboid|melt|recast|surmounted|mounted|toy|tent|hollow|removed|scooped|drilled|remaining|carved|cut\s+out|filled|poured|empt/i)) return null;
  const inside = one(q, /(?:a\s+)?(?:right\s+circular\s+)?cone\s+is\s+(?:placed|kept|put|fitted|inscribed|drawn|fixed)(?:\s+exactly)?\s+(?:inside|in|within)\s+(?:a|the)\s+(?:right\s+circular\s+)?cylinder/i);
  const touches = one(q, /(?:the\s+)?cone\s+touches\s+(?:both\s+)?(?:the\s+)?(?:bottom|base|lower\s+(?:surface|face)|top(?:\s+surface)?|upper\s+(?:surface|face))\s+and\s+(?:the\s+)?(?:top|bottom|base|upper|lower)(?:\s+(?:surface|face|base))?s?\s+of\s+the\s+cylinder/i);
  let base = null, height = touches, m;
  const BOTH = "(?:a\\s+|the\\s+)?(?:bases?\\s+(?:and\\s+(?:the\\s+)?heights?\\s+)?of\\s+)?(?:a\\s+|the\\s+)?(?:right\\s+circular\\s+)?(?:cone|cylinder)\\s+and\\s+(?:of\\s+)?(?:a\\s+|the\\s+)?(?:right\\s+circular\\s+)?(?:cone|cylinder)";
  /* "The base of the cylinder and the cone are the same", "a cone and a cylinder have equal radii and equal heights" */
  if ((m = one(q, new RegExp(`(?:the\\s+)?(?:bases?|radi(?:us|i))(\\s+and\\s+(?:the\\s+)?heights?)?\\s+of\\s+(?:a\\s+|the\\s+)?(?:cone|cylinder)\\s+and\\s+(?:of\\s+)?(?:a\\s+|the\\s+)?(?:cone|cylinder)\\s+(?:are|is)\\s+(?:the\\s+)?(?:same|equal)`, "i")))) { base = m; height = height || m[1]; }
  const SAME = "(?:the\\s+same|same|equal)\\s+";
  if ((m = one(q, new RegExp(`(?:(?:${BOTH}|both|they|which)\\s+)?(?:have|having|with|of|on)\\s+(?:${SAME}(?:circular\\s+)?(bases?(?:\\s+radi(?:us|i))?|radi(?:us|i)(?:\\s+of\\s+(?:the\\s+)?bases?)?|heights?)\\s*(?:and|,)\\s+(?:${SAME})?(bases?|radi(?:us|i)|heights?))`, "i")))) { for (const z of [m[1], m[2]]) if (/height/i.test(z)) height = z; else base = z; }
  if (!base && (m = one(q, new RegExp(`(?:${BOTH}|both|they)\\s+have\\s+${SAME}(?:base|radius|radii)`, "i")))) base = m;
  /* a cone inscribed in a cylinder has its base and its height */
  if (inside && /inscribed/i.test(inside[0])) { base = base || inside; height = height || inside; }
  if (!base || !height) return null;
  /* the sizes */
  const WHOSE = "(?:\\s+(?:of|in)\\s+(?:the\\s+|a\\s+|each\\s+|both\\s+)?(?:base\\s+of\\s+)?(?:the\\s+)?(?:cylinder|cone|base|each|both|them)(?:\\s+and\\s+(?:the\\s+)?(?:cone|cylinder))?)?";
  const v = { form: "" };
  let r = one(q, new RegExp(`(?:the\\s+)?(?:common\\s+)?radius${WHOSE}(?:\\s+is|\\s*=)\\s*['"]?r['"]?(?![A-Za-z])(?:\\s*(?:cm|units?)\\b)?`, "i")), rn = null;
  if (!r) rn = q.stated(`(?:the\\s+)?(?:common\\s+)?radius${WHOSE}(?:\\s+is|\\s*=|\\s+of)?\\s*V`, "cylinder\\s+of\\s+radius\\s*V");
  const H = `(?:the\\s+)?(?:common\\s+)?(?:perpendicular\\s+|vertical\\s+)?height${WHOSE}(?:\\s+is|\\s*=)?\\s*`, TIMES = { twice: 2, thrice: 3, double: 2, triple: 3, two: 2, three: 3, four: 4, five: 5 };
  const h = one(q, new RegExp(`${H}(?:(twice|thrice|double|triple)|(two|three|four|five|\\d+(?:\\.\\d+)?)\\s+times|(equal\\s+to))\\s+(?:of\\s+)?(?:its|the|their)\\s+radius(?:\\s+of\\s+(?:the\\s+|its\\s+)?base)?`, "i")) || one(q, new RegExp(`${H}['"]?(\\d+(?:\\.\\d+)?)?\\s*r['"]?(?![A-Za-z])`, "i"));
  const share = one(q, new RegExp(`(?:the\\s+)?ratio\\s+of\\s+(?:the\\s+|their\\s+)?(?:common\\s+)?(radius|height)${WHOSE}\\s+(?:to|and)\\s+(?:the\\s+|its\\s+|their\\s+)?(radius|height)${WHOSE}\\s+is\\s+(\\d+(?:\\.\\d+)?)\\s*:\\s*(\\d+(?:\\.\\d+)?)`, "i")) || one(q, new RegExp(`(?:their\\s+|the\\s+)?(radius|height)\\s+and\\s+(?:their\\s+|the\\s+)?(radius|height)\\s+are\\s+in\\s+the\\s+ratio\\s+(\\d+(?:\\.\\d+)?)\\s*:\\s*(\\d+(?:\\.\\d+)?)`, "i"));
  let k = null, hn = null;
  if (h) k = h.length > 2 ? (h[3] ? 1 : TIMES[(h[1] || h[2] || "").toLowerCase()] || +h[2]) : h[1] ? +h[1] : 1;
  else hn = q.stated(`${H}(?:of\\s*)?V`, "and\\s+height\\s*V");
  if (share && (h || hn || rn || r || share[1].toLowerCase() === share[2].toLowerCase())) return null;
  if (share) { const o = /radius/i.test(share[1]); v.form = "ratio"; v.p = +share[o ? 3 : 4]; v.q = +share[o ? 4 : 3]; }
  else if (rn && (k || hn)) { v.form = "number"; v.r = rn.x; v.h = k ? k * rn.x : hn.x; if (rn.text || (hn && hn.text)) return null; }
  else if (!rn && k) { v.form = "letter"; v.k = k; }
  else if (rn || hn) return null;
  /* what is asked, and which solid is named first */
  const AREA = "(?:curved|lateral)\\s+surface\\s+areas?", first = t => /cone/i.test(t) && /cylinder/i.test(t) && t.search(/cone/i) < t.search(/cylinder/i), ask = [], turned = [];
  const kinds = [["volume", /volumes?/i], ["slant", /slant\s+height/i], ["curved", /(?:curved|lateral)\s+surface/i]];
  const PAIR = "(?:\\s+of\\s+(?:the\\s+)?(?:cone|cylinder)\\s+(?:to|and)\\s+(?:to\\s+)?(?:the\\s+)?(?:that\\s+of\\s+(?:the\\s+)?|#\\s+of\\s+(?:the\\s+)?)?(?:cone|cylinder)|\\s+of\\s+(?:these|the|both)(?:\\s+two)?\\s+solids)?";
  for (const [what, word] of [["volume", "volumes?"], ["curved", AREA]]) {
    const hit = one(q, new RegExp(`(?:find\\s+|what\\s+is\\s+)?(?:the\\s+)?ratio\\s+of\\s+(?:the\\s+|their\\s+)?${word}${PAIR.replace("#", `(?:the\\s+)?${word}`)}(?![A-Za-z])`, "i"));
    if (hit) { ask.push(what); if (first(hit[0])) turned.push(what); }
  }
  if (one(q, /(?:find\s+)?(?:the\s+)?slant\s+height(?:\s+of\s+the\s+cone)?(?:\s+in\s+terms\s+of\s+['"]?r['"]?(?![A-Za-z]))?/i)) ask.push("slant");
  if (!ask.length || (ask.some(z => z !== "volume") && !v.form)) return null;
  if (!v.form) return ask.length === 1 && tidy(q, "cone cylinder right circular solid solids figure shown as", []) ? { id: "men-ratio", values: { shape: "conecyl", turned: !turned.length } } : null;
  let parts = partKinds(q, kinds);
  if (parts === false || (parts && (parts.length !== ask.length || !ask.every(z => parts.some(p => p[0] === z))))) return null;
  if (!parts) { const place = Object.fromEntries(kinds.map(([z, re]) => [z, q.s.slice(q.s.search(/\b(?:find|calculate|determine|what)\b/i)).search(re)])); parts = ask.sort((a, b) => place[a] - place[b]).map(z => [z, ""]); }
  if (!tidy(q, "cone cylinder right circular solid solids figure shown as placed inside same equal its base top surface answer following questions question also hence solve here adjoining", [])) return null;
  return { id: "x-cone-inside", values: Object.assign(v, { parts, turned, ask: parts.length === 1 ? parts[0][0] : "all" }) };
});

/* ---------- short questions that are often one part of a longer one ---------- */
const asks = "(?:find|calculate|determine|write|what\\s+is)\\s+(?:the\\s+)?(?:values?\\s+of\\s+)?";
/* a right angled triangle with two of its sides: { names: "PQR" with the right angle at Q, have, p, q } */
function rightTwo(q) {
  const seen = [...q.s.matchAll(/Δ\s*([A-Z]{3})(?![A-Za-z])/g)].map(m => m[1]);
  if (new Set(seen.map(t => [...t].sort().join(""))).size !== 1 || q.angles.length !== 1 || q.angles[0].x !== 90) return null;
  const tri = seen[0], n = q.angles[0].name, B = n.length === 3 ? n[1] : n;
  if (n.length === 2 || !tri.includes(B) || (n.length === 3 && [...n].sort().join("") !== [...tri].sort().join(""))) return null;
  const [A, C] = n.length === 3 ? [n[0], n[2]] : [...tri].filter(z => z !== B), names = [A, C].sort((x, y) => tri.indexOf(x) - tri.indexOf(y));
  const [a, c] = names, ab = q.length(a, B), bc = q.length(B, c), ac = q.length(a, c), all = [ab, bc, ac].filter(Boolean);
  if (all.length !== q.lengths.length || all.length < 2 || all.some(l => l.text)) return null;
  if (all.length === 3 && Math.abs(ab.x ** 2 + bc.x ** 2 - ac.x ** 2) > 1e-6 * ac.x ** 2) return null;
  return Object.assign({ names: a + B + c }, ab && bc ? { have: "legs", p: ab.x, q: bc.x } : ab ? { have: "hyp-ab", p: ac.x, q: ab.x } : { have: "hyp-bc", p: ac.x, q: bc.x });
}
const takeGiven = q => {
  q.take(/(?:in\s+)?(?:a\s+)?(?:right[\s-]*angled\s+)?Δ\s*[A-Z]{3}(?![A-Za-z])/i, () => true);
  q.take(/∠\s*[A-Z]{1,3}\s*(?:=|is|measures)\s*\d+(?:\.\d+)?\s*°?/, () => true);
};
/* "In ΔPQR, ∠Q = 90°, PQ = 12, QR = 5. Find sin P and tan R." */
const rightRatio = rule(q => {
  const t = rightTwo(q);
  if (!t) return null;
  const wants = [], RATIO = "(sin|cosec|cosine|cos|sec|cot|tan|sine)\\s*∠?\\s*([A-Z])(?![A-Za-z])";
  q.take(new RegExp(RATIO), m => { wants.push([{ sine: "sin", cosine: "cos" }[m[1]] || m[1], t.names.indexOf(m[2])]); });
  if (!wants.length || wants.some(w => w[1] !== 0 && w[1] !== 2)) return null;
  if (!one(q, new RegExp(asks, "i"))) return null;
  takeGiven(q);
  if (!tidy(q, "right angled triangle trigonometric ratios", [t.names])) return null;
  return { id: "x-right-ratio", values: Object.assign(t, { wants }) };
});
/* its area or perimeter */
const rightSize = rule(q => {
  if (!q.has(/\barea\b|perimeter/i) || q.has(/similar|~|circle|ratio|parallel/i)) return null;
  let t = null;
  const three = one(q, new RegExp(`sides\\s+of\\s+(?:a|the)\\s+triangle\\s+(?:are|measure)\\s*${NUM}${UNIT}\\s*,\\s*${NUM}${UNIT}\\s*(?:,|and)\\s*${NUM}${UNIT}`, "i"));
  const legs = three ? null : one(q, new RegExp(`(?:in\\s+a\\s+right[\\s-]*angled\\s+triangle\\s*,?\\s*)?(?:if\\s+)?(?:the\\s+)?(?:lengths?\\s+of\\s+)?(?:the\\s+)?sides\\s+(?:making|forming|containing|including)\\s+(?:the\\s+)?right\\s+angle\\s+(?:in\\s+a\\s+right[\\s-]*angled\\s+triangle\\s+)?(?:are|is|measure)\\s*${NUM}${UNIT}\\s*(?:,|and)\\s*${NUM}${UNIT}(?:\\s*respectively)?`, "i"));
  if (three) {
    const [a, b, c] = [x(three[1]), x(three[2]), x(three[3])].sort((m, n) => m - n);
    if (/√/.test(three[0]) || Math.abs(a * a + b * b - c * c) > 1e-6 * c * c) return null;
    t = { names: "ABC", have: "legs", p: a, q: b, three: true };
  } else if (legs) { if (/√/.test(legs[0]) || q.lengths.length) return null; t = { names: "ABC", have: "legs", p: x(legs[1]), q: x(legs[2]) }; }
  else t = rightTwo(q);
  if (!t) return null;
  let find = null;
  if (one(q, /(?:its\s+|the\s+)?(?:perimeter\s+and\s+(?:its\s+|the\s+)?area|area\s+and\s+(?:its\s+|the\s+)?perimeter)(?:\s+of\s+(?:the\s+|this\s+)?(?:triangle|Δ\s*[A-Z]{3}))?/i)) find = "both";
  else if (one(q, /(?:its\s+|the\s+)?perimeter(?:\s+of\s+(?:the\s+|this\s+)?(?:triangle|Δ\s*[A-Z]{3}))?/i)) find = "perimeter";
  else if (one(q, /(?:its\s+|the\s+)?\barea(?:\s+of\s+(?:the\s+|this\s+)?(?:triangle|Δ\s*[A-Z]{3}))?/i)) find = "area";
  if (!find) return null;
  takeGiven(q);
  /* a side found in an earlier part */
  if (legs) q.take(/(?<![A-Za-z])[A-Z]{2}\s*=\s*\d+(?:\.\d+)?/, () => true);
  if (!tidy(q, "right angled triangle", [t.names])) return null;
  return { id: "x-right-size", values: Object.assign(t, { find }) };
});
/* "ΔABC ~ ΔPQR, AB = 4, PQ = 6, BC = 8. Find QR." */
const oneSide = rule(q => {
  const names = similarNames(q);
  if (!names || q.lengths.length !== 3 || q.angles.length) return null;
  const [s1, s2] = names, at = [[0, 1], [1, 2], [0, 2]], is = (n, t, [i, j]) => n === t[i] + t[j] || n === t[j] + t[i];
  if (new Set(s1).size !== 3 || new Set(s2).size !== 3) return null;
  const where = n => { for (let i = 0; i < 3; i++) for (const w of [0, 1]) if (is(n, names[w], at[i])) return [i, w]; return null; };
  const list = q.lengths.map(l => where(l.name)), ask = one(q, new RegExp(`${asks}(?:lengths?\\s+of\\s+)?(?:seg(?:ment)?\\s+|side\\s+)?([A-Z]{2})(?![A-Za-z])`, "i"));
  if (!ask || list.some(w => !w)) return null;
  const goal = where(ask[1]);
  if (!goal || s1.split("").some(c => s2.includes(c)) && new Set(q.lengths.map(l => l.name).concat(ask[1]).map(n => [...n].sort().join(""))).size !== 4) return null;
  const pair = [0, 1, 2].find(i => list.filter(w => w[0] === i).length === 2 && new Set(list.filter(w => w[0] === i).map(w => w[1])).size === 2), rest = list.findIndex(w => w[0] !== pair);
  if (pair === undefined || rest < 0 || list[rest][0] !== goal[0] || list[rest][1] === goal[1]) return null;
  const v = i => q.lengths[list.findIndex(w => w[0] === pair && w[1] === i)];
  if (q.lengths.some(l => l.text)) return null;
  q.take(/(?:if\s+)?Δ\s*[A-Z]{3}\s*~\s*Δ\s*[A-Z]{3}/i, () => true);
  if (!tidy(q, "triangles similar", [])) return null;
  return { id: "x-sim-one", values: { one: s1, two: s2, a: v(0).x, d: v(1).x, b: q.lengths[rest].x, side: list[rest][1] ? "second" : "first", start: pair, which: (goal[0] - pair + 3) % 3 === 2 ? "2" : "1" } };
});
/* "ΔABC ~ ΔDEF. Write the ratio of their corresponding sides." */
const sidePairs = rule(q => {
  const names = similarNames(q);
  if (!names || q.lengths.length > 2 || q.angles.length || q.lengths.some(l => l.text)) return null;
  if (!one(q, /(?:write|state|find)\s+(?:down\s+)?(?:the\s+)?ratios?\s+of\s+(?:the\s+|their\s+)?(?:lengths?\s+of\s+)?(?:the\s+|their\s+)?corresponding\s+sides(?:\s+of\s+(?:(?:these|the|both)\s+(?:two\s+)?(?:similar\s+)?triangles|Δ\s*[A-Z]{3}\s+and\s+Δ\s*[A-Z]{3}(?![A-Za-z])))?/i)) return null;
  const at = [[0, 1], [1, 2], [0, 2]], is = (n, t, [i, j]) => n === t[i] + t[j] || n === t[j] + t[i], v = {};
  if (q.lengths.length) {
    const [m, n] = q.lengths, i = at.findIndex(p => (is(m.name, names[0], p) && is((n || {}).name, names[1], p)) || (n && is(n.name, names[0], p) && is(m.name, names[1], p)));
    if (i < 0) return null;
    const first = is(m.name, names[0], at[i]) ? m : n, second = first === m ? n : m;
    Object.assign(v, { known: "yes", start: i, a: first.x, d: second.x });
  }
  q.take(/(?:if\s+)?Δ\s*[A-Z]{3}\s*~\s*Δ\s*[A-Z]{3}/i, () => true);
  if (!tidy(q, "triangles similar", [])) return null;
  return { id: "x-sim-pairs", values: Object.assign({ known: "no" }, v, { one: names[0], two: names[1] }) };
});
/* "A-D-B, AD = 3, DB = 2. Find AD : AB." */
const partRatio = rule(q => {
  const ask = one(q, new RegExp(`${asks.replace("find|calculate|determine|write|what", "[Ff]ind|[Cc]alculate|[Dd]etermine|[Ww]rite|[Ww]hat")}(?:ratio\\s+(?:of\\s+)?)?([A-Z]{2})\\s*[:/]\\s*([A-Z]{2})(?![A-Za-z])`));
  if (!ask || q.angles.length || q.lengths.length !== 2 || q.lengths.some(l => l.text) || q.has(/~|similar|circle|area|section|co-?ordinate/i)) return null;
  const rows = [];
  q.take(/(?<![A-Za-z])([A-Z])\s*-\s*([A-Z])\s*-\s*([A-Z])(?![A-Za-z])/, m => { rows.push([m[1], m[2], m[3]]); });
  const is = (n, a, b) => n === a + b || n === b + a;
  for (const [a, d, b] of rows) {
    const key = n => is(n, a, d) ? "ad" : is(n, d, b) ? "db" : is(n, a, b) ? "ab" : null, at = {}, want = [key(ask[1]), key(ask[2])];
    if (!want[0] || !want[1] || want[0] === want[1] || q.lengths.some(l => !key(l.name))) continue;
    for (const l of q.lengths) at[key(l.name)] = l.x;
    const known = Object.keys(at); if (known.length !== 2) continue;
    if (at.ad === undefined) at.ad = at.ab - at.db; if (at.db === undefined) at.db = at.ab - at.ad;
    if (!(at.ad > 0 && at.db > 0)) return null;
    q.take(/(?:in\s+)?Δ\s*[A-Z]{3}(?![A-Za-z])/i, () => true);
    if (!tidy(q, "figure triangle parallel given adjoining point points such on seg segment", [...new Set(q.s.match(/(?<![A-Za-z])[A-Z]{2,3}(?![A-Za-z])/g) || [])])) return null;
    return { id: "x-part-ratio", values: { a, d, b, ad: at.ad, db: at.db, known, ask: want.join(":") } };
  }
  return null;
});
/* "PQ is a tangent to the circle with centre O at Q. What is the measure of ∠OQP?" */
const tangentRight = rule(q => {
  const m = one(q, /(?:line\s+)?(?<![A-Za-z])([A-Z])([A-Z])\s+is\s+(?:a\s+)?tangent\s+to\s+(?:the|a)\s+circle\s+with\s+(?:the\s+)?centre\s+([A-Z])\s*(?:,|and)?\s*(?:at|touching\s+it\s+at)\s+(?:the\s+)?(?:point\s+)?([A-Z])(?![A-Za-z])/) || one(q, /circle\s+with\s+centre\s+()()([A-Z])(?:\s+is\s+\S+(?:\s*cm)?)?\s*,?\s*(?:line\s+)?([A-Z]{2})\s+is\s+(?:a\s+)?tangent\s+(?:to\s+(?:the|it)\s*(?:circle\s+)?)?at\s+(?:the\s+)?(?:point\s+)?([A-Z])(?![A-Za-z])/);
  if (!m) return null;
  const line = m[1] ? m[1] + m[2] : m[4], O = m[3], t = m[1] ? m[4] : m[5];
  if (!line.includes(t) || line.includes(O)) return null;
  const P = [...line].find(c => c !== t);
  if (!one(q, new RegExp(`(?:find|calculate|what\\s+is)\\s+(?:the\\s+)?(?:measure\\s+of\\s+)?∠\\s*(?:${O}${t}${P}|${P}${t}${O})(?![A-Za-z])`, "i"))) return null;
  /* the lengths of the figure do not change this angle */
  q.take(/(?:radius|the\s+radius)\s+of\s+(?:a|the)?\s*$/i, () => true);
  if (!tidy(q, "circle line figure given adjoining why reason", [O, t, P])) return null;
  return { id: "x-tangent-right", values: { o: O, t, p: P } };
});
/* "In ΔABC, AD ⊥ BC, BC = 12, AD = 8. Find A(ΔABC)." */
const baseHeight = rule(q => {
  if (!q.has(/A\s*\(\s*Δ|\barea\b/i) || q.angles.length || q.lengths.length !== 2 || q.has(/ratio|:|similar|~|parallel|circle|right/i)) return null;
  const seen = [...new Set([...q.s.matchAll(/Δ\s*([A-Z]{3})(?![A-Za-z])/g)].map(m => m[1]))];
  if (seen.length !== 1) return null;
  const perp = one(q, /(?:seg\s+)?(?<![A-Za-z])([A-Z])([A-Z])\s*(?:⊥|is\s+perpendicular\s+to|perpendicular\s+to)\s*(?:side\s+|seg\s+|base\s+)?([A-Z]{2})(?![A-Za-z])/);
  if (!perp) return null;
  const A = seen[0].includes(perp[1]) ? perp[1] : perp[2], D = A === perp[1] ? perp[2] : perp[1], [B, C] = perp[3];
  if ([A, B, C].sort().join("") !== [...seen[0]].sort().join("") || seen[0].includes(D)) return null;
  const b = q.seg(B, C), h = q.seg(A, D);
  if (!b || !h || b.text || h.text) return null;
  one(q, new RegExp(`(?:${B}\\s*-\\s*${D}\\s*-\\s*${C}|${C}\\s*-\\s*${D}\\s*-\\s*${B})(?![A-Za-z])`));
  if (!one(q, /(?:find|calculate|determine)\s+(?:the\s+)?(?:area\s+of\s+)?(?:A\s*\(\s*)?Δ\s*[A-Z]{3}\s*\)?/i) && !one(q, /(?:find|calculate)\s+(?:its|the)\s+area/i)) return null;
  one(q, /(?:in\s+)?Δ\s*[A-Z]{3}(?![A-Za-z])/i);
  if (!tidy(q, "triangle figure given adjoining", [])) return null;
  return { id: "x-base-height", values: { names: A + B + C, d: D, b: b.x, h: h.x } };
});
/* a cylinder or a cone from the circumference of its base */
const roundBase = rule(q => {
  const cone = q.has(/\bcone\b/i), tube = q.has(/\bcylinder\b/i);
  if (cone === tube || !q.has(/circumference|perimeter/i) || q.has(/hemisphere|sphere|cost|tank|well|melt|recast|water|litre|open|hollow|cloth|canvas|ratio|slant/i)) return null;
  const OFF = "(?:\\s+of\\s+(?:the\\s+|a\\s+)?(?:right\\s+circular\\s+)?(?:cylinder|cone))?";
  const c = q.stated(`(?:the\\s+)?(?:circumference|perimeter)\\s+of\\s+(?:the\\s+|its\\s+)?(?:circular\\s+)?base${OFF}\\s*(?:is|=|measures)\\s*V`);
  const h = q.stated(`(?:its\\s+|the\\s+)?(?:perpendicular\\s+)?height${OFF}\\s*(?:is|=|measures)?\\s*V`);
  if (!c || !h || c.text || h.text) return null;
  const WHOSE = "(?:its\\s+|the\\s+)?", kinds = [["curved", "curved\\s+surface\\s+area"], ["total", "total\\s+surface\\s+area"], ["volume", "volume"], ["radius", "radius(?:\\s+of\\s+(?:the\\s+|its\\s+)?base)?"]], found = kinds.filter(([, w]) => one(q, new RegExp(`(?:find|calculate|determine|what\\s+is)\\s+${WHOSE}${w}${OFF}`, "i")));
  if (found.length !== 1 || !tidy(q, "right circular", [])) return null;
  return { id: "x-round-base", values: { shape: cone ? "cone" : "cylinder", c: c.x, h: h.x, find: found[0][0], pi: q.pi } };
});
/* "In ΔABC, DE ∥ BC. Show that ΔADE ~ ΔABC." */
const lineSimilar = rule(q => {
  if (!q.has(/show\s+that|prove/i) || q.angles.length) return null;
  const want = one(q, /(?:show|prove)\s+that\s+Δ\s*([A-Z]{3})\s*(?:~|is\s+similar\s+to)\s*Δ\s*([A-Z]{3})(?![A-Za-z])/i), par = one(q, /(?<![A-Za-z])([A-Z]{2})\s*(?:is\s+)?parallel\s+to\s*([A-Z]{2})(?![A-Za-z])/);
  if (!want || !par) return null;
  const both = [want[1], want[2]], top = [...want[1]].filter(c => want[2].includes(c));
  if (top.length !== 1) return null;
  const A = top[0], big = both.find(t => [...par[2]].every(c => t.includes(c))) ? par[2] : par[1], line = big === par[2] ? par[1] : par[2];
  const whole_ = both.find(t => [...big].every(c => t.includes(c))), small = both.find(t => t !== whole_);
  if (!whole_ || !small || ![...line].every(c => small.includes(c)) || new Set(A + big + line).size !== 5) return null;
  /* which of the two triangles is the whole one: said by "In ΔABC" or by "A-D-B" */
  const [B, C] = big, mids = [];
  q.take(/(?<![A-Za-z])([A-Z])\s*-\s*([A-Z])\s*-\s*([A-Z])(?![A-Za-z])/, m => { mids.push([m[1], m[2], m[3]]); });
  const named = one(q, /in\s+Δ\s*([A-Z]{3})(?![A-Za-z])/i);
  let D = line[0], E = line[1];
  if (mids.length) {
    if (!mids.every(([a, m, b]) => line.includes(m) && [a, b].includes(A) && (big.includes(a) || big.includes(b)))) return null;
    const [a, m, b] = mids[0], end = a === A ? b : a, rest = [...line].find(c => c !== m);
    [D, E] = end === B ? [m, rest] : [rest, m];
  } else if (!named || [...named[1]].sort().join("") !== [...whole_].sort().join("")) return null;
  /* lengths belong to the other parts of the question; they do not change this one */
  if (q.lengths.length) return null;
  if (!tidy(q, "triangle figure given adjoining", [])) return null;
  return { id: "x-line-similar", values: { a: A, b: B, c: C, d: D, e: E, t1: want[1], t2: want[2], sides: "no" } };
});
lineSimilar.proofs = true;

R.PHRASES.push(
  /* the major arc AB is written with a third point on it */
  [/\b(?:the\s+)?(?:measure\s+of\s+)?(?:the\s+)?major\s+arc\s+([A-Z])([A-Z])(?![A-Za-z])|\bm\s*\(\s*major\s+arc\s+([A-Z])([A-Z])\s*\)/g, (m, a, b, c, d, at, all) => { const [u, w] = [a || c, b || d], z = [..."CXYZKT"].find(l => !new RegExp(`(?<![A-Za-z])[A-Z]{0,2}${l}[A-Z]{0,2}(?![A-Za-z])`).test(all)); return z ? `m(arc ${u}${z}${w})` : m; }],
  /* a rectangle cut by its diagonal is a right angled triangle */
  [/(?:□\s*|rectangle\s+|quadrilateral\s+)?(?<![A-Za-z])([A-Z])([A-Z])([A-Z])([A-Z])\s+is\s+a\s+rectangle\s*(?:with|in\s+which|,|\.|where|and|if)*\s*(?=(?:\1\2|\2\1|\2\3|\3\2)\s*=)/g, "In Δ$1$2$3, ∠$2 = 90°, "],
  /* "sec θ = 13/12. Find cos θ." */
  [/^\s*(?:given\s*(?:that)?\s*:?\s*)?((?:sin|cos|tan|cot|sec|cosec)\s*[θαA-Z]\s*=\s*[^.,;]+?)\s*[.;]\s*(?=find\b)/i, "If $1, "],
  /* DE ∥ BC with A-D-B and A-E-C is in ΔABC */
  [/^\s*(?:in\s+(?:the\s+)?(?:given\s+|adjoining\s+)?figure\s*,?\s*)?((?:seg\s+|line\s+)?([A-Z])([A-Z])\s*(?:∥|\|\|)\s*(?:side\s+|seg\s+)?([A-Z])([A-Z])\s*,\s*([A-Z])\s*[-–]\s*\2\s*[-–]\s*\4\s*(?:,|and)\s*\6\s*[-–]\s*\3\s*[-–]\s*\5)(?![A-Za-z])/i, "In Δ$6$4$5, $1"],
  [/\blength\s+of\s+an\s+arc\b/gi, "length of the arc"],
  [/\b(?:the\s+)?arc\s+length\s+of\b/gi, "the length of the arc of"],
  [/\bwhose\s+(?:corresponding\s+)?chord\s+subtends\s+(?:a\s+right\s+angle|an\s+angle\s+of\s+90\s*°)\s+at\s+the\s+cent(?:re|er)\b/gi, "with central angle 90°"],
  [/\bwhose\s+(?:corresponding\s+)?chord\s+subtends\s+an\s+angle\s+of\s+(\d+(?:\.\d+)?)\s*°\s+at\s+the\s+cent(?:re|er)\b/gi, "with central angle $1°"],
  [/\bradius\s+of\s+the\s+base\s+of\s+(a|the)\s+(cone|cylinder)\b/gi, "radius of $1 $2"],
  [/\bspherical\s+balls\b/gi, "balls"],
  [/\ban\s+arc\s+(?:of\s+a\s+circle\s+)?subtends\s+an\s+angle\s+of\s+(\d{1,2}|1[0-7]\d)\s*°\s+at\s+the\s+cent(?:re|er)(?:\s+of\s+(?:a|the)\s+circle)?\s*\.\s*(?:what\s+(?:is\s+the\s+)?(?:measure\s+of\s+the\s+)?angle|find\s+the\s+angle)\s+(?:does\s+it\s+subtend|will\s+it\s+subtend|subtended\s+by\s+it|it\s+subtends)\s+at\s+(?:a|any)\s+point\s+on\s+the\s+remaining\s+part\s+of\s+the\s+circle\s*[?.]?/gi, "In a circle, m(arc PQ) = $1°. Point R is on the major arc. Find ∠PRQ."],
  [/\b(?:work\s+out|compute|obtain)\b/gi, "find"],
  /* a tangent and a chord that are given no letters */
  [/^\s*(?:(?:in\s+a\s+circle\s*,?\s*)?(?:if\s+)?)the\s+angle\s+between\s+(?:a|the)\s+tangent\s+and\s+(?:a|the)\s+chord\s+(?:drawn\s+)?(?:through|at|from)\s+the\s+point\s+of\s+contact\s+is\s+(\d+(?:\.\d+)?)\s*(?:°|degrees?)\s*[.,]\s*(?:then\s+)?(?:what\s+is|find)\s+the\s+(?:degree\s+)?measure\s+of\s+the\s+(?:arc\s+intercepted\s+by\s+(?:the\s+|that\s+)?(?:chord|angle)|intercepted\s+arc)\s*[?.]?\s*$/i, "Line AT is a tangent at A and AB is a chord of the circle. ∠BAT = $1°. Find m(arc AB)."],
  /* "find the measure of the inscribed angle ACB" is ∠ACB */
  [/\b(?:the\s+)?(?:measure\s+of\s+)?(?:the\s+)?(?:inscribed\s+|central\s+)angle\s+([A-Z]{3})(?![A-Za-z])/gi, "∠$1"],
  /* the angle of a sector told through its arc */
  [/\bwhose\s+arc\s+(?:measures?|is\s+of\s+measure)\s+(\d+(?:\.\d+)?)\s*°/gi, "with central angle $1°"],
  [/\s*,?\s*\b(?:if|when)\s+(?:the|this)\s+arc\s+subtends\s+an\s+angle\s+of\s+(\d+(?:\.\d+)?)\s*°\s+at\s+the\s+cent(?:re|er)(?:\s+of\s+the\s+circle)?/gi, " with central angle $1°"],
  [/\b(?:which|that)\s+subtends\s+an\s+angle\s+of\s+(\d+(?:\.\d+)?)\s*°\s+at\s+the\s+cent(?:re|er)(?:\s+of\s+the\s+circle)?/gi, "with central angle $1°"],
  /* the two ends of a frustum told by their perimeters */
  [/\bperimeters\s+of\s+(?:its|the)\s+(?:two\s+)?(?:circular\s+)?(?:bases|ends|faces)\b/gi, "circumferences of its circular ends"],
  /* "coins of thickness 2 mm" cut from something measured in cm: a count does not depend on the unit */
  [/(\d+(?:\.\d+)?)\s*mm\b(?!\s*(?:\^|²|³))/g, (m, x, at, all) => /\d\s*cm\b/.test(all) && /\bhow\s+many\b|\bnumber\s+of\b/i.test(all) && !/(?:sq|square|cu|cubic)\.?\s*mm\b/i.test(all) && !/\bcoins?\b[^.?]*\bmelted\b/i.test(all.replace(/(\d)\.(\d)/g, "$1$2")) ? `${+(x / 10).toFixed(6)} cm` : m]
);

R.RULES.unshift(crossing, coneInside, rightRatio, rightSize, oneSide, sidePairs, partRatio, tangentRight, baseHeight, roundBase, lineSimilar, scale, third, lineLength, midsegment, areaCut, lamp, shade, otherSides, rect, isosceles, poles, equiSide, consecutive, longLeg, insideRect, twoTangents, semicircle, concentric, incircle, tangential, diameterChord, triangleArea, whichAngle, sunAngle, wireCircle, clock, cubes);
})(this);
