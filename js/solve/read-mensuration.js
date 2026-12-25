/* Reading rules for Mensuration. Each rule takes a question only when every solid, every number and
   everything asked in it has been understood; anything else is refused rather than guessed. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const R = node ? require("./read.js") : g.SolveReader, I = node ? require("../i18n.js") : g.I18N, T = I.T;
const { unsure, value, V } = R;
const beyond = () => ({ status: "unsupported", message: T`I cannot find all the parts this question asks for yet, so I have not solved it.` });
const missing = () => unsure(T`The question does not give enough to find what it asks, or I could not read all of it.`);

const SOLID = /\b(cuboid(?:al)?|cubical|cube(?:s)?|cylind(?:er|rical)s?|con(?:e|es|ical)|spher(?:e|es|ical)|balls?|marbles?|hemispher(?:e|es|ical)|frustum|bucket|laddoos?|coins?|solid)\b/i;
const KIND = [["hemisphere", /hemi-?spher(?:e|es|ical)(?:\s+(?:bowl|bucket|pot|vessel|tank))?/], ["cylinder", /cylind(?:er|rical)s?(?:\s+(?:bucket|pot|vessel|tank|can|drum))?|\bcoins?\b/], ["frustum", /frustum(?:\s+of\s+(?:a\s+|the\s+)?(?:right\s+)?(?:circular\s+)?cone)?|bucket/], ["cone", /\bcon(?:e|es|ical)\b/], ["sphere", /\bspher(?:e|es|ical)\b|\bballs?\b|\bmarbles?\b|\bladdoos?\b/], ["cuboid", /\bcuboid(?:al)?\b|\brectangular\s+(?:block|box|tank|piece|solid)\b|\bbrick\b/], ["cube", /\bcub(?:e|es|ical)\b/]];
/* where each solid is first named, hemisphere before sphere */
function shapesIn(s) {
  let t = s.toLowerCase();
  const out = [];
  for (const [kind, re] of KIND) {
    const all = new RegExp(re.source, "g");
    let m;
    while ((m = all.exec(t))) out.push({ kind, at: m.index, end: m.index + m[0].length, word: m[0] });
    t = t.replace(all, w => " ".repeat(w.length));
  }
  return out.sort((a, b) => a.at - b.at);
}

/* words that may stand between a measurement's name and its number */
const OF = "(?:\\s+of\\s+(?:(?:the|a|an|its|each|one|this|that)\\s+)?(?:(?:solid|given|circular|metallic|metal|conical|cylindrical|spherical|hemispherical|right|small(?:er)?|big(?:ger)?|large(?:r)?|new)\\s+)*(?:base|cylinder|cone|sphere|hemisphere|ball|marble|cube|cuboid|frustum|bucket|circle|sector|tank|vessel|pot|glass|drum|tent|toy|pipe|roller|jug|part|bowl|container|can|heap|capsule|water)?)?";
const IS = "\\s*(?:is|are|=|:|being|as|measures|of)?\\s*";
const LEN = `(${V})\\s*(?:cm|mm|m(?![a-z²³^])|met(?:re|er)s?\\b|centimet(?:re|er)s?\\b)?\\.?`;

/* read the measurements written between two places of the question */
function measures(q, from, to) {
  const got = {}, clash = [];
  const put = (k, x) => { if (got[k] !== undefined && Math.abs(got[k] - x) > 1e-9) clash.push(k); got[k] = x; };
  const take = (re, fn) => q.take(new RegExp(re, "i"), m => { if (m.index < from || m.index >= to) return false; return fn(m); });
  const x = raw => value(raw).x;
  /* both ends of a frustum */
  take(`\\bradii\\b[^0-9.]{0,60}?${LEN}\\s*(?:and|,|&)\\s*${LEN}`, m => { put("r", x(m[1])); put("r2", x(m[2])); });
  take(`\\bdiameters\\b[^0-9.]{0,60}?${LEN}\\s*(?:and|,|&)\\s*${LEN}`, m => { put("r", x(m[1]) / 2); put("r2", x(m[2]) / 2); });
  take(`\\bcircumferences\\b[^0-9.]{0,60}?${LEN}\\s*(?:and|,|&)\\s*${LEN}`, m => { put("c", x(m[1])); put("c2", x(m[2])); });
  take(`\\bdimensions\\b[^0-9]{0,40}?${LEN}\\s*(?:,|x)\\s*${LEN}\\s*(?:,|x|and)\\s*${LEN}`, m => { put("l", x(m[1])); put("b", x(m[2])); put("h", x(m[3])); });
  /* the flat circular base given by its area */
  take(`\\b(?:area\\s+of\\s+(?:its\\s+|the\\s+)?(?:plane\\s+|circular\\s+)?base|base\\s+(?:of|has)\\s+(?:a\\s+)?(?:surface\\s+)?area)(?:\\s+of(?:\\s+(?:a|the)\\s+(?:solid\\s+)?(?:cone|cylinder|hemisphere))?)?\\s*(?:is|=|of|:)?\\s*(\\d+(?:\\.\\d+)?)(?:\\s*(?:sq\\.?|square)?\\s*(?:cm|mm|m)?(?:\\^2)?\\b\\.?)?`, m => put("base", +m[1]));
  /* 44 cm x 21 cm x 12 cm */
  take(`${LEN}\\s*x\\s*${LEN}\\s*x\\s*${LEN}`, m => { put("l", x(m[1])); put("b", x(m[2])); put("h", x(m[3])); });
  take(`\\blength\\s*,\\s*(?:breadth|width)\\s*(?:,|and)\\s*height\\b[^0-9]{0,40}?${LEN}\\s*,\\s*${LEN}\\s*(?:,|and)\\s*${LEN}`, m => { put("l", x(m[1])); put("b", x(m[2])); put("h", x(m[3])); });
  take(`\\b(?:slant\\s+height|slanting\\s+height)${OF}${IS}${LEN}`, m => put("s", x(m[1])));
  take(`\\btotal\\s+length${OF}${IS}${LEN}`, m => put("total", x(m[1])));
  take(`\\b(?:(?:perpendicular|vertical|total)\\s+)?height${OF}${IS}${LEN}`, m => put(/total/i.test(m[0]) ? "total" : "h", x(m[1])));
  take(`\\bradius${OF}${IS}${LEN}`, m => put("r", x(m[1])));
  take(`\\bdiameter${OF}${IS}${LEN}`, m => put("r", x(m[1]) / 2));
  take(`\\bcircumference${OF}${IS}${LEN}`, m => put("c", x(m[1])));
  take(`\\b(?:length|long)${OF}${IS}${LEN}`, m => put("l", x(m[1])));
  take(`\\b(?:breadth|width)${OF}${IS}${LEN}`, m => put("b", x(m[1])));
  take(`\\b(?:depth|thickness|thick)${OF}${IS}${LEN}`, m => put("h", x(m[1])));
  take(`\\b(?:side|edge)s?${OF}${IS}${LEN}`, m => put("a", x(m[1])));
  /* "14 cm high", "of radius 3 cm" said the other way round */
  take(`${LEN}\\s+(?:in\\s+)?(high|height|deep|thick|long|wide|broad|radius|diameter)\\b`, m => {
    const w = m[2].toLowerCase(), k = /high|height|deep|thick/.test(w) ? "h" : w === "long" ? "l" : /wide|broad/.test(w) ? "b" : "r";
    put(k, w === "diameter" ? x(m[1]) / 2 : x(m[1]));
  });
  take(`\\bcube\\s+of\\s+${LEN}`, m => put("a", x(m[1])));
  if (clash.length) q.odd = T`The question gives two different values for the same thing.`;
  return got;
}
/* "r" and "h" of one shape from what was read; null when something does not belong to it */
const BELONGS = { cuboid: ["l", "b", "h"], cube: ["a"], cylinder: ["r", "h", "c", "l"], cone: ["r", "h", "s", "c"], sphere: ["r", "c"], hemisphere: ["r", "c"], frustum: ["r", "r2", "h", "s", "c", "c2"] };
function shaped(q, shape, got) {
  const d = Object.assign({}, got), pi = q.pi === "3.14" ? 3.14 : 22 / 7;
  if (d.base !== undefined) {
    if (d.r !== undefined || !["cone", "cylinder", "hemisphere"].includes(shape)) return null;
    d.r = Math.sqrt(d.base / pi); if (Math.abs(d.r * 10 - Math.round(d.r * 10)) < 1e-7) d.r = Math.round(d.r * 10) / 10; delete d.base;
  }
  if (Object.keys(d).some(k => !BELONGS[shape].includes(k))) return null;
  if (shape === "cylinder" && d.l !== undefined) { if (d.h !== undefined) return null; d.h = d.l; delete d.l; }
  for (const [c, r] of [["c", "r"], ["c2", "r2"]]) if (d[c] !== undefined) { if (d[r] !== undefined) return null; d[r] = d[c] / (2 * pi); if (Math.abs(d[r] * 10 - Math.round(d[r] * 10)) < 1e-7) d[r] = Math.round(d[r] * 10) / 10; delete d[c]; }
  return d;
}

/* ---------- what is asked ---------- */
const ASKS = [
  ["volume", /\bvolumes?\b/], ["csa", /\b(?:curved|lateral)\s+surface\s+areas?\b|\b(?:vertical\s+surface\s+area|area\s+of\s+(?:the\s+)?four\s+walls)\b/], ["tsa", /\btotal\s+surface\s+areas?\b/],
  ["surface", /\bsurface\s+areas?\b/], ["slant", /\bslant(?:ing)?\s+height\b/], ["capacity", /\bcapacity\b|\bhow\s+(?:much|many\s+lit(?:re|er)s(?:\s+of)?)\b(?:\s+(?:water|milk|oil|liquid))?|\b(?:water|milk|oil)\b[^.?]{0,30}\b(?:contain|hold)\b|\bin\s+lit(?:re|er)s\b/],
  ["sheet", /\b(?:area\s+of\s+(?:the\s+)?(?:\w+\s+)?(?:sheet|tin|metal|cloth|canvas|plastic)|(?:sheet|tin|metal|cloth|canvas|plastic)\s+(?:\w+\s+){0,2}(?:required|needed|used))\b/], ["cost", /\bcost\b|\bexpenditure\b/],
  ["number", /\bhow\s+many\b|\bnumber\s+of\b/], ["radius", /\bradius\b/], ["height", /\b(?:height|depth|length)\b/], ["side", /\b(?:side|edge)\b/]
];
/* the clauses that ask something */
function asking(q) {
  const s = q.open(), out = [];
  const re = /\b(?:find(?:\s+out)?|calculate|determine|what\s+(?:is|are|will\s+be|would\s+be)|how\s+(?:much|many))\b/gi;
  let m;
  while ((m = re.exec(s))) {
    const rest = s.slice(m.index);
    const end = rest.search(/\.(?!\d)|\?|$/);
    out.push(rest.slice(0, end));
    re.lastIndex = m.index + Math.max(end, 1);
  }
  return out.join(" ; ").toLowerCase();
}
function wanted(text) {
  let s = text;
  const found = new Set();
  for (const [key, re] of ASKS) s = s.replace(new RegExp(re.source, "g"), () => { found.add(key); return " "; });
  return found;
}
/* words that change what has to be worked out; none of the solvers below handles them */
const CHANGED = /\b(?:hollow|cavity|scooped|cut\s+(?:out|off|from)|remaining|left\s+(?:over|out)|wasted?|ratio|percent|%|doubled?|tripled?|halved|increase[sd]?|decrease[sd]?|inner|outer|internal|external|rotations?|revolutions?|immersed|dropped|rises?|flow(?:s|ing)?|per\s+(?:second|minute|hour)|pipe)\b/i;

/* ---------- solids ---------- */
const RECAST = /\b(?:melted|melting|recast|re-cast|remou?ld(?:ed)?|reshaped|drawn\s+into|poured|pouring|emptied|transferred|made\s+(?:in)?to|converted\s+into|formed\s+(?:in)?to|moulded\s+into)\b|\bare\s+made\s+(?:by\s+melting|from|out\s+of)\b/i;
const NOUN = { cuboid: "cuboid", cube: "cube", cylinder: "cylinder", cone: "cone", sphere: "sphere", hemisphere: "hemisphere", frustum: "frustum of a cone" };
const clean = q => q.take(/\b(?:fig(?:ure)?\.?\s*(?:no\.?\s*)?\d+(?:\.\d+)?)/i, () => true);
const onlyNumbers = d => Object.values(d).every(x => x > 0);
const piValue = q => ({ pi: q.pi });

function solids(q) {
  const s = q.s;
  if (!SOLID.test(s) || /\bsector\b|\bsegment\b|\barc\b|\btrapezium|parallel|angle of (?:elevation|depression)|∠|Δ|□/i.test(s)) return null;
  const named = shapesIn(s);
  if (!named.length) return null;
  clean(q);
  q.take(/\b1\s*lit(?:re|er)\s*=\s*1000\s*(?:cm\^3|cc\b|cubic\s+(?:cm|centimet(?:re|er)s?))\.?/i, () => true);
  if (CHANGED.test(s)) return beyond();
  if (RECAST.test(s)) return recast(q, named);
  const kinds = [...new Set(named.map(n => n.kind))];
  if (kinds.length > 1) return joined(q, kinds);
  const shape = kinds[0];
  /* "a sheet of cloth", "a toy": nothing else to read, but the lid matters */
  const open = /\bopen(?:\s+at\s+(?:the\s+)?top)?\b|without\s+(?:a\s+)?(?:lid|top|cover)/i.test(s);
  if (/\b(?:closed\s+at\s+one|open\s+at\s+both)\b/i.test(s)) return beyond();
  /* the rate and the number of things */
  let rate = 0;
  q.take(/(?:at\s+(?:the\s+)?(?:rate\s+of\s+)?|rate\s+(?:of\s+\w+\s+)?is\s+)(?:rs\.?|₹|rupees)\s*(\d+(?:\.\d+)?)\s*(?:per|a|\/)\s*(sq\.?\s*(?:cm|m)\b|(?:cm|m)\^2|square\s+(?:centi)?met(?:re|er)|lit(?:re|er))/i, m => {
    const per = /lit/i.test(m[2]) ? "litre" : /c\s*m|centi/i.test(m[2]) ? "cm" : "m";
    if (per === "litre" || (per !== q.units && q.units !== "none")) q.odd = T`The rate is given for a different unit from the measurements. Change them to one unit and ask again.`;
    rate = +m[1];
  });
  if (q.odd) return unsure(q.odd);
  const got = measures(q, 0, s.length);
  /* a volume or an area that is already known */
  let known = null;
  q.take(new RegExp(`\\b(volume|curved\\s+surface\\s+area|lateral\\s+surface\\s+area|total\\s+surface\\s+area|surface\\s+area)(?:${OF})*\\s*(?:is|=|:)?\\s*(\\d+(?:\\.\\d+)?)(?:\\s*(?:sq\\.?|cu\\.?|cubic|square)?\\s*(?:cm|mm|m)?(?:\\^[23])?\\b\\.?)?`, "i"), m => {
    if (known) q.odd = T`The question gives two different values for the same thing.`;
    known = { by: /volume/i.test(m[1]) ? "volume" : /curved|lateral/i.test(m[1]) ? "csa" : /total/i.test(m[1]) || shape === "sphere" ? "tsa" : "plain", q: +m[2] };
  });
  if (q.odd) return unsure(q.odd);
  const d = shaped(q, shape, got);
  if (!d) return got.total !== undefined ? beyond() : unsure(T`Some measurement in this question does not belong to a ${I.t(NOUN[shape])}, so I have not solved it.`);
  const text = asking(q), want = wanted(text);
  if (!want.size) return missing();
  let from = null;
  if (known && ["sphere", "hemisphere", "cube", "cylinder", "cone"].includes(shape) && known.by !== "plain") {
    const round_one = shape === "sphere" || shape === "hemisphere", lack = DIM[shape].filter(k => d[k] === undefined);
    let x = null;
    if (round_one || shape === "cube") x = lack[0] || null;
    else if (lack.length === 1) x = lack[0];
    else if (shape === "cone" && known.by === "csa" && d.s !== undefined && d.r === undefined && d.h === undefined) x = "r";
    const asked = { r: "radius", h: "height", a: "side" }[x];
    /* asked only for that measurement: men-reverse; asked for something more: work it out, then go on */
    const more = [...want].some(k => k !== asked);
    if (x && (more || (shape === "cone" && known.by === "csa" && d.s !== undefined))) from = x;
  }
  if (known && !from) {
    if (known.by === "plain") return unsure(T`Does this mean the curved surface area or the total surface area?`);
    const need = DIM[shape], lack = need.filter(k => d[k] === undefined && !(k === "h" && d.s !== undefined));
    let x = null;
    if (shape === "cube" || shape === "sphere" || shape === "hemisphere") x = d[need[0]] === undefined ? need[0] : null;
    else if (shape === "cuboid") x = lack.length === 1 && lack[0] === "h" ? "h" : null;
    else if (shape === "cylinder") x = lack.length === 1 ? lack[0] : null;
    else if (shape === "cone") x = want.has("slant") && d.r !== undefined && known.by !== "volume" ? "s" : lack.length === 1 ? lack[0] : null;
    else if (shape === "frustum") x = want.has("slant") && known.by === "csa" && d.r !== undefined && d.r2 !== undefined && d.h === undefined && d.s === undefined ? "s" : null;
    if (!x) return lack.length || shape === "frustum" ? missing() : beyond();
    const asked = { r: "radius", h: "height", a: "side", s: "slant" }[x];
    if ([...want].some(k => k !== asked && !(k === "height" && x === "h"))) return beyond();
    const values = { shape, by: known.by, q: known.q, x, r: d.r || 1, r2: d.r2 || 1, h: d.h || 1, l: d.l || 1, b: d.b || 1, ...piValue(q) };
    if (shape === "cone" && known.by === "csa" && x === "r") values.s = d.s;
    else if (d.s !== undefined) return beyond();
    return { id: "men-reverse", values };
  }
  if (want.has("number") || (from !== "a" && want.has("side")) || (from !== "r" && want.has("radius"))) return beyond();
  if (!onlyNumbers(d)) return missing();
  const values = { shape, open: false, ...piValue(q) };
  let miss = null;
  if (from) { values.miss = miss = from; values[from] = 1; values.by = known.by; values.q = known.q; }
  for (const k of DIM[shape]) {
    if (k === from || (from === "r" && d.s !== undefined && k === "h")) continue;
    if (d[k] !== undefined) values[k] = d[k];
    else if (d.s !== undefined && !miss && (k === "h" || (k === "r" && shape === "cone"))) miss = k;
    else return missing();
  }
  if (miss) { values.miss = miss; values[miss] = 1; }
  if (d.s !== undefined) values.slant = d.s;
  const find = [];
  if (want.has("volume")) find.push("volume");
  if (want.has("slant")) find.push("slant");
  if (want.has("height")) { if (miss !== "h" && !(from === "r" && d.s !== undefined)) return beyond(); find.push("height"); }
  if (want.has("radius")) find.push("radius");
  if (want.has("side")) find.push("side");
  if (want.has("csa")) find.push("csa");
  if (want.has("tsa")) find.push("tsa");
  if (want.has("surface")) {
    if (want.has("csa") || want.has("tsa")) return beyond();
    if (shape === "sphere") find.push("tsa");
    else if (/\b(?:sheet|cloth|paint|tin|canvas)\b/i.test(s)) return unsure(T`Which surface is meant: the curved surface area or the total surface area?`);
    else find.push("tsa");
  }
  if (want.has("capacity")) { if (!["cylinder", "cone", "sphere", "hemisphere", "frustum", "cuboid", "cube"].includes(shape)) return beyond(); if (/lit(?:re|er)/i.test(s)) values.litres = true; else { if (!find.includes("volume")) find.push("volume"); if (/\bcapacity\b/i.test(s) && q.units === "cm") values.litres = true; } }
  if (want.has("sheet")) {
    if (!open || !["cylinder", "frustum", "cone"].includes(shape) || shape === "cone" || find.includes("tsa")) return beyond();
    values.open = true;
  } else if (open && (find.includes("tsa"))) return beyond();
  if (want.has("cost")) {
    if (!rate) return missing();
    values.rate = rate;
    values.on = values.open ? "open" : /\bcurved|lateral\b/i.test(s) ? "csa" : /\btotal\b/i.test(s) || shape === "sphere" ? "tsa" : null;
    if (!values.on) return unsure(T`Which surface is the cost for: the curved surface area or the total surface area?`);
    if (values.on !== "open" && !find.includes(values.on)) find.push(values.on);
  } else if (rate) return beyond();
  if (!find.length && !values.open && !values.litres) return missing();
  values.find = find.join(",") || "none";
  return { id: "men-solid", values };
}
const DIM = { cuboid: ["l", "b", "h"], cube: ["a"], cylinder: ["r", "h"], cone: ["r", "h"], sphere: ["r"], hemisphere: ["r"], frustum: ["r", "r2", "h"] };

/* ---------- one solid made into another ---------- */
function recast(q, named) {
  const s = q.s, verb = RECAST.exec(s);
  const kinds = [...new Set(named.map(n => n.kind))];
  /* the two solids in the order they are named; "cones are made by melting a sphere" runs backwards */
  const backwards = /\bare\s+made\s+(?:by\s+melting|from|out\s+of)\b|\bis\s+made\s+(?:by\s+melting|from)\b|\bby\s+melting\b|\bmade\s+(?:from|out\s+of)\s+(?:a\s+|the\s+)?(?:melted)/i.test(s);
  let first, second;
  if (kinds.length === 1) {
    if (named.length < 2) return missing();
    first = named[0];
    second = named.find(n => n.at > verb.index && n.at > first.at);
    if (!second) return missing();
  } else if (kinds.length === 2) {
    first = named[0];
    second = named.find(n => n.kind !== first.kind);
  } else return beyond();
  /* where the second solid's own words begin: at the verb, or at the start of the sentence that names it */
  const split = verb.index > first.end && verb.index < second.at ? verb.index : second.at;
  const G1 = measures(q, 0, split), G2 = measures(q, split, s.length);
  let a = { shape: first.kind, got: G1 }, b = { shape: second.kind, got: G2 };
  if (backwards) [a, b] = [b, a];
  /* "how many" and a count given */
  let many = 0;
  q.take(/(?<![\d.])(\d+)\s+(?=(?:(?:small|solid|equal|identical|metallic|metal|spherical|conical|cylindrical|iron|steel|lead|copper|glass|wooden|silver|gold)\s+)*(?:spheres|cones|cylinders|cubes|balls|coins|marbles|hemispheres|laddoos))/i, m => { many = +m[1]; });
  const d1 = shaped(q, a.shape, a.got), d2 = shaped(q, b.shape, b.got);
  if (!d1 || !d2 || d1.s !== undefined || d2.s !== undefined) return unsure(T`I could not tell which measurement belongs to which solid, so I have not solved it.`);
  if (DIM[a.shape].some(k => d1[k] === undefined)) return missing();
  const lack = DIM[b.shape].filter(k => d2[k] === undefined), want = wanted(asking(q));
  const values = { ashape: a.shape, bshape: b.shape, an: 1, bn: 1, ...piValue(q) };
  for (const k of DIM[a.shape]) values["a" + k] = d1[k];
  for (const k of DIM[b.shape]) if (d2[k] !== undefined) values["b" + k] = d2[k];
  if (want.has("number")) {
    if (lack.length) return missing();
    if ([...want].some(k => k !== "number")) return beyond();
    values.x = "n"; values.an = many || 1;
    /* which of the two is being counted: the one written in the plural */
    const plural = n => /(?:spheres|cones|cylinders|cubes|balls|coins|marbles|hemispheres|laddoos)$/i.test(n.word);
    const source = backwards ? second : first, result = backwards ? first : second;
    if (plural(source) === plural(result)) return unsure(T`I could not tell which solid is to be counted, so I have not solved it.`);
    if (plural(source)) {
      /* "how many coins are melted to make a cylinder": the volumes are equal either way round */
      for (const k of ["shape", ...DIM[a.shape], ...DIM[b.shape]]) delete values["a" + k], delete values["b" + k];
      values.ashape = b.shape; values.bshape = a.shape; values.rev = true;
      for (const k of DIM[b.shape]) values["a" + k] = d2[k];
      for (const k of DIM[a.shape]) values["b" + k] = d1[k];
    }
  } else {
    if (lack.length !== 1) return lack.length ? missing() : beyond();
    const x = lack[0], asked = { r: "radius", h: "height", a: "side" }[x];
    if (!asked || !want.has(asked) || [...want].some(k => k !== asked)) return beyond();
    values.x = x;
    /* the count belongs to whichever solid it was written beside */
    const plural = /(?:spheres|cones|cylinders|cubes|balls|coins|marbles|hemispheres|laddoos)$/i;
    if (many) { if (plural.test(first.word) && !plural.test(second.word) && !backwards) values.an = many; else if (backwards ? plural.test(first.word) : plural.test(second.word)) values.bn = many; else values.an = many; }
  }
  return { id: "men-recast", values };
}

/* ---------- joined solids ---------- */
function joined(q, kinds) {
  const s = q.s, set = [...kinds].sort().join("+");
  let kind = null;
  if (set === "cone+hemisphere" && /\b(?:toy|mounted|surmounted|placed|joined|attached|on\s+(?:a|the|one))\b/i.test(s)) kind = "cone-hemi";
  else if (set === "cylinder+hemisphere" && /\b(?:both|two|each)\s+(?:of\s+(?:its\s+)?)?ends?\b|\btwo\s+hemispheres\b|\bcapsule\b/i.test(s)) kind = "capsule";
  else if (set === "cylinder+hemisphere" && /\b(?:one\s+end|surmounted|mounted)\b/i.test(s)) kind = "cyl-hemi";
  else if (set === "cone+cylinder" && /\b(?:tent|surmounted|mounted|toy)\b/i.test(s) && !/\bsame\s+(?:height|volume)/i.test(s)) kind = "tent";
  else if (set === "cone+cylinder+hemisphere" && /\b(?:toy|joined|mounted|attached)\b/i.test(s)) kind = "all";
  if (!kind) return beyond();
  /* heights named with the part they belong to */
  const got = {};
  const x = raw => value(raw).x;
  q.take(new RegExp(`\\bheight\\s+of\\s+(?:the\\s+)?(cylind\\w*|con\\w*)(?:\\s+part)?\\s*(?:is|=)?\\s*${LEN}`, "i"), m => { got[/^cyl/i.test(m[1]) ? "hc" : "hk"] = x(m[2]); });
  q.take(new RegExp(`\\b(cylind\\w*|conical)\\s+part\\s+(?:is\\s+|has\\s+(?:a\\s+)?height\\s+(?:of\\s+)?)${LEN}(?:\\s+high)?`, "i"), m => { got[/^cyl/i.test(m[1]) ? "hc" : "hk"] = x(m[2]); });
  const m = measures(q, 0, s.length);
  if (Object.keys(m).some(k => !["r", "h", "total", "c"].includes(k))) return beyond();
  const d = shaped(q, "sphere", m.r !== undefined ? { r: m.r } : m.c !== undefined ? { c: m.c } : {});
  if (!d || d.r === undefined) return missing();
  const needC = kind !== "cone-hemi", needK = ["cone-hemi", "tent", "all"].includes(kind);
  if (m.h !== undefined) {
    if (kind === "cone-hemi" && got.hk === undefined) got.hk = m.h;
    else if (kind === "capsule" || kind === "cyl-hemi") { if (got.hc !== undefined) return beyond(); got.hc = m.h; }
    else return unsure(T`I could not tell whose height this is: the cylinder's or the cone's.`);
  }
  const values = { kind, r: d.r, ...piValue(q) };
  if (needC) values.hc = got.hc; if (needK) values.hk = got.hk;
  const lack = [needC && got.hc === undefined && "hc", needK && got.hk === undefined && "hk"].filter(Boolean);
  if (m.total !== undefined) { values.total = m.total; if (lack.length > 1) return missing(); if (lack.length) { values.miss = lack[0]; values[lack[0]] = 1; } }
  else if (lack.length) return missing();
  const want = wanted(asking(q));
  if ([...want].some(k => !["volume", "surface", "tsa", "sheet"].includes(k))) return beyond();
  if (!want.size) return missing();
  const area = want.has("surface") || want.has("tsa") || want.has("sheet");
  values.find = area && want.has("volume") ? "all" : area ? "area" : "volume";
  return { id: "men-joined", values };
}

/* ---------- sector and segment of a circle ---------- */
function circleParts(q) {
  const s = q.s;
  const isSegment = /\b(?:minor|major)\s+segment\b|\bsegments?\s+of\s+(?:a|the)\s+circle\b|\bcorresponding\s+(?:minor\s+|major\s+)?segment\b/i.test(s);
  const isSector = /\bsectors?\b|\blength\s+of\s+(?:the\s+|an\s+)?(?:minor\s+|major\s+)?arc\b|\barc\s+length\b|\barc\s+of\s+length\b/i.test(s);
  if (!isSegment && !isSector) return null;
  if (/tangent|cyclic|inscribed|secant|\bsimilar\b|shaded|square|triangle\s+ABC\b|\bratio\b|\bpercent|%/i.test(s)) return beyond();
  clean(q);
  const x = raw => value(raw).x;
  let r = null, t = null, l = null, A = null, clash = false, withPi = false;
  const set = (old, v) => { if (old !== null && Math.abs(old - v) > 1e-9) clash = true; return v; };
  /* the names of sectors and arcs: "sector P-ABC", "O-AXB" */
  q.take(/(?<![A-Za-z])[A-Z]\s*-\s*[A-Z]{2,3}(?![A-Za-z])/, () => true);
  q.take(new RegExp(`\\b(?:length\\s+of\\s+(?:the\\s+|an\\s+|its\\s+)?(?:minor\\s+)?arc(?:\\s+[A-Z]{2,3})?|arc\\s+length|l\\s*\\(\\s*arc\\s+[A-Z]{2,3}\\s*\\))(?:\\s+of\\s+(?:a|the|this)\\s+(?:sector|circle))?\\s*(?:is|=|:)?\\s*${LEN}`, "i"), m => { l = set(l, x(m[1])); });
  q.take(new RegExp(`\\barc\\s+of\\s+length\\s+${LEN}`, "i"), m => { l = set(l, x(m[1])); });
  q.take(new RegExp(`${LEN}\\s+(radius|diameter)\\b`, "i"), m => { r = set(r, m[2].toLowerCase() === "radius" ? x(m[1]) : x(m[1]) / 2); });
  q.take(new RegExp(`\\bradius(?:\\s+of\\s+(?:a|the|this)\\s+(?:circle|sector))*${IS}${LEN}`, "i"), m => { r = set(r, x(m[1])); });
  q.take(new RegExp(`\\bdiameter(?:\\s+of\\s+(?:a|the|this)\\s+circle)?${IS}${LEN}`, "i"), m => { r = set(r, x(m[1]) / 2); });
  q.take(/\b(?:area\s+of\s+(?:a\s+|the\s+|its\s+|this\s+)?(?:minor\s+)?sector|A\s*\(\s*[A-Z]\s*-\s*[A-Z]{2,3}\s*\))(?:\s+of\s+(?:a|the)\s+circle(?:\s+(?:of|with))?)?\s*(?:is|=|:)?\s*(\d+(?:\.\d+)?)\s*(π|pi\b)?(?:\s*(?:sq\.?|square)?\s*(?:cm|mm|m)?(?:\^2)?\b\.?)?/i, m => { A = set(A, +m[1] * (m[2] ? (q.pi === "3.14" ? 3.14 : 22 / 7) : 1)); if (m[2]) withPi = true; });
  /* the angle: of the sector, of the arc, or at the centre */
  q.take(/(?:\b(?:sector\s+angle|angle\s+of\s+(?:the\s+|a\s+)?(?:sector|arc)|measure\s+of\s+(?:the\s+|an\s+|its\s+|corresponding\s+)?(?:minor\s+)?arc(?:\s+[A-Z]{2,3})?(?:\s+of\s+(?:a|the|this)\s+circle)?|central\s+angle|angle\s+(?:subtended\s+)?at\s+(?:the\s+)?centre|θ)|(?:arc\s+)?measure)\s*(?:is|=|of|:)?\s*(\d+(?:\.\d+)?)(?!\d|\.\d|\s*(?:cm|mm|m\b|met|centim))\s*°?/i, m => { t = set(t, +m[1]); });
  q.take(/(\d+(?:\.\d+)?)\s*°\s*(?:at\s+(?:the\s+)?centre)?/i, m => { t = set(t, +m[1]); });
  for (const a of [...q.arcs, ...q.angles.filter(a => !a.expr)]) { t = set(t, a.x); a.ok = true; }
  if (clash) return unsure(T`The question gives two different values for the same thing.`);
  const text = asking(q);
  if (isSegment) {
    if (r === null || t === null || l !== null || A !== null) return missing();
    const major = /\bmajor\b/.test(text), minor = /\bminor\b/.test(text) || !major;
    let rest = text.replace(/\b(?:minor|major)?\s*segments?\b/g, " ");
    if (/\b(?:sector|arc|triangle|perimeter|chord|length|radius)\b/.test(rest) || !/\barea\b/.test(text) || !(major || minor)) return beyond();
    return { id: "men-segment", values: { r, t: String(t), find: major && minor ? "both" : major ? "major" : "minor", ...piValue(q) } };
  }
  const got = [["r", r], ["t", t], ["l", l], ["A", A]].filter(p => p[1] !== null);
  if (got.length !== 2) return got.length < 2 ? missing() : beyond();
  const have = got.map(p => p[0]).join(",");
  /* what is asked, longest names first */
  let rest = text.replace(/\b(sector|arc)\s+of\s+(?:a|the|this)\s+circle\b/g, "$1").replace(/\b(?:associated\s+with|corresponding\s+to)\s+(?:the\s+|this\s+)?(?:(?:minor\s+)?arc|sector)\b/g, " ");
  const find = [];
  for (const [key, re] of [["major", /area\s+of\s+(?:the\s+|its\s+|this\s+)?(?:corresponding\s+)?major\s+sector/], ["perimeter", /perimeter(?:\s+of\s+(?:the\s+|this\s+|a\s+)?sector)?/], ["area", /area\s+of\s+(?:the\s+|a\s+|this\s+|its\s+)?(?:(?:corresponding|minor)\s+)?sector/], ["circle", /area\s+of\s+(?:the\s+|this\s+)?circle/], ["arc", /length\s+of\s+(?:the\s+|this\s+|its\s+)?(?:(?:corresponding|minor)\s+)?arc(?:\s+of\s+(?:the\s+|this\s+|a\s+)?sector)?|arc\s+length/], ["angle", /measure\s+of\s+(?:the\s+|an\s+|its\s+|this\s+)?(?:(?:corresponding|minor)\s+)?arc|(?:sector\s+|central\s+)angle|angle\s+(?:of\s+(?:the\s+)?(?:sector|arc)|at\s+(?:the\s+)?centre)/], ["radius", /radius(?:\s+of\s+(?:the\s+|this\s+)?circle)?/], ["area", /(?:its\s+|the\s+)?area\b/]]) {
    rest = rest.replace(new RegExp(re.source, "g"), () => { if (!find.includes(key)) find.push(key); return " "; });
  }
  if (!find.length || /\b(?:sector|arc|segment|chord|triangle|perimeter|major|circle|area|length)\b/.test(rest)) return beyond();
  if (find.some(k => ({ radius: "r", angle: "t", arc: "l", area: "A" })[k] && have.split(",").includes({ radius: "r", angle: "t", arc: "l", area: "A" }[k]))) return beyond();
  return { id: "men-sector", values: Object.assign({ have, find: find.join(","), ...piValue(q) }, Object.fromEntries(got), withPi ? { withPi: true } : {}) };
}

R.RULES.unshift(circleParts, solids);
})(this);
