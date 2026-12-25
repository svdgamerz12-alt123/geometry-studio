/* Reading rules for the further kinds in extra.js. Each rule takes its data out of the question and
   then every word left over must be one it expects: a word it does not know ("twice", "external",
   "not") makes it stand aside, so a different question is never answered. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const R = node ? require("./read.js") : g.SolveReader;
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
  const ad = q.length(a, D), db = q.length(D, b), bc = q.length(b, c);
  if (!ad || !db || !bc || q.length(D, E) || q.lengths.length !== 3) return null;
  const m = one(q, new RegExp(`(?:find|calculate|determine)\\s+(?:the\\s+)?(?:length\\s+of\\s+)?(?:${D}${E}|${E}${D})(?![A-Za-z])`, "i"));
  if (!m) return null;
  q.take(PARALLEL, () => true); q.take(BETWEEN, () => true); q.take(/Δ\s*[A-Z]{3}/, () => true);
  q.take(new RegExp(`(?<![A-Za-z])[A-Z]{2}\\s*=\\s*(?:${V})${UNIT}`), () => true);
  if (!tidy(q, "seg triangle parallel line", [a + b + c + D + E])) return null;
  return { id: "x-sim-line", values: { ad: ad.x, db: db.x, bc: bc.x, a, b, c, d: D, e: E } };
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
  const m = one(q, /([A-Z]{2})\s+is\s+(?:a|the)\s+diameter\s+of\s+(?:a|the)\s+circle(?:\s+with\s+centre\s+O)?\s*(?:,|and)?\s*(?:point\s+)?([A-Z])\s+is\s+(?:a\s+point\s+)?on\s+the\s+circle/i);
  if (!m) return null;
  const [A, B] = m[1], C = m[2], n = q.angles[0].name;
  if (new Set([A, B, C]).size !== 3) return null;
  const corner = n.length === 3 && [...n].sort().join("") === [A, B, C].sort().join("") ? n[1] : null;
  if (corner !== A && corner !== B) return null;
  const other = corner === A ? B : A;
  if (!one(q, new RegExp(`(?:find|calculate|what\\s+is)\\s+(?:the\\s+)?(?:measure\\s+of\\s+)?∠\\s*(?:[${A}${C}]${other}[${A}${B}${C}]|${other})(?![A-Za-z])`, "i"))) return null;
  q.take(/∠\s*[A-Z]{3}\s*=\s*\d+(?:\.\d+)?\s*°?/, () => true);
  if (!tidy(q, "circle centre point diameter on", [])) return null;
  return { id: "x-semicircle", values: { ab: A + B, c: C, at: corner === A ? "0" : "1", a: q.angles[0].x } };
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

R.PHRASES.push(
  [/\blength\s+of\s+an\s+arc\b/gi, "length of the arc"],
  [/\b(?:the\s+)?arc\s+length\s+of\b/gi, "the length of the arc of"],
  [/\bwhose\s+(?:corresponding\s+)?chord\s+subtends\s+(?:a\s+right\s+angle|an\s+angle\s+of\s+90\s*°)\s+at\s+the\s+cent(?:re|er)\b/gi, "with central angle 90°"],
  [/\bwhose\s+(?:corresponding\s+)?chord\s+subtends\s+an\s+angle\s+of\s+(\d+(?:\.\d+)?)\s*°\s+at\s+the\s+cent(?:re|er)\b/gi, "with central angle $1°"],
  [/\bradius\s+of\s+the\s+base\s+of\s+(a|the)\s+(cone|cylinder)\b/gi, "radius of $1 $2"],
  [/\bspherical\s+balls\b/gi, "balls"],
  [/\ban\s+arc\s+(?:of\s+a\s+circle\s+)?subtends\s+an\s+angle\s+of\s+(\d{1,2}|1[0-7]\d)\s*°\s+at\s+the\s+cent(?:re|er)(?:\s+of\s+(?:a|the)\s+circle)?\s*\.\s*(?:what\s+(?:is\s+the\s+)?(?:measure\s+of\s+the\s+)?angle|find\s+the\s+angle)\s+(?:does\s+it\s+subtend|will\s+it\s+subtend|subtended\s+by\s+it|it\s+subtends)\s+at\s+(?:a|any)\s+point\s+on\s+the\s+remaining\s+part\s+of\s+the\s+circle\s*[?.]?/gi, "In a circle, m(arc PQ) = $1°. Point R is on the major arc. Find ∠PRQ."],
  [/\b(?:work\s+out|compute|obtain)\b/gi, "find"]
);

R.RULES.unshift(scale, third, lineLength, midsegment, areaCut, lamp, shade, otherSides, rect, isosceles, poles, equiSide, consecutive, longLeg, insideRect, twoTangents, semicircle, concentric, incircle, tangential, diameterChord, triangleArea, whichAngle, sunAngle, wireCircle, clock, cubes);
})(this);
