/* Reading rules for the further kinds of Mensuration. They run before the others and take a question
   only when every number in it and everything it asks has been understood. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const R = node ? require("./read.js") : g.SolveReader;
const { value, V } = R;

const UNITS = { mm: 0.1, cm: 1, m: 100 };
const U = "(mm|cm|m(?![a-z²³^]))";
const LEN = `(${V})\\s*${U}?`;
const low = q => String(q.s);
/* what the question asks, from the asking word to the end */
const asked = s => (/(?:\b(?:find(?:\s+out)?|calculate|determine|what|how)\b)[^]*$/i.exec(s) || [""])[0].toLowerCase();
/* a rule that does not take the question must leave it as it found it */
const guard = rule => Object.assign(q => { const n = q.used.length, out = rule(q); if (!out) q.used.length = n; return out; }, { mixed: rule.mixed });
const piStated = q => q.pi === "3.14" ? { pi: "3.14" } : {};
/* "inner radius 5 cm", "external diameter is 12 cm": the radius in cm, taken once */
function radius(q, words) {
  let out = null, clash = false;
  q.take(new RegExp(`\\b(?:${words})\\s+(radius|diameter)(?:\\s+of\\s+(?:a|the|this)\\s+(?:(?:hollow|metal|metallic|solid|spherical|cylindrical|iron|steel)\\s+)*(?:base|pipe|solid|metal|sphere|cylinder|wire))*\\s*(?:is|=|of|:)?\\s*${LEN}`, "i"), m => {
    const x = value(m[2]).x * UNITS[(m[3] || "cm").toLowerCase()] / (m[1].toLowerCase() === "diameter" ? 2 : 1);
    if (out !== null && Math.abs(out - x) > 1e-9) clash = true;
    out = x;
  });
  return clash ? NaN : out;
}
function length(q, names) {
  let out = null;
  const x = m => value(m[1]).x * UNITS[(m[2] || "cm").toLowerCase()];
  q.take(new RegExp(`\\b(?:${names})(?:\\s+of\\s+(?:a|the|this)\\s+(?:pipe|cylinder|solid))?\\s*(?:is|=|of|:)?\\s*${LEN}`, "i"), m => { out = x(m); });
  if (out === null) q.take(new RegExp(`${LEN}\\s+(?:long|high|in\\s+(?:length|height))\\b`, "i"), m => { out = x(m); });
  return out;
}

function hollow(q) {
  const s = low(q);
  if (!/\bhollow\b|\bpipe\b/i.test(s) || /melt|recast|flow|water|cost|weigh|density|rate/i.test(s)) return null;
  const sphere = /\bspher/i.test(s), cyl = /cylind|pipe|tube/i.test(s);
  if (sphere === cyl) return null;
  let Ro = radius(q, "outer|external|outside");
  let ri = radius(q, "inner|internal|inside");
  let t = null;
  q.take(new RegExp(`\\bthickness(?:\\s+of\\s+(?:the\\s+)?(?:metal|pipe|sphere|cylinder|material))?\\s*(?:is|=|of|:)?\\s*${LEN}`, "i"), m => { t = value(m[1]).x * UNITS[(m[2] || "cm").toLowerCase()]; });
  if (t !== null) { if (Ro === null && ri !== null) Ro = ri + t; else if (ri === null && Ro !== null) ri = Ro - t; else return null; }
  const h = cyl ? length(q, "length|height") : 1;
  if (!(Ro > 0) || !(ri > 0) || !(h > 0)) return null;
  const want = asked(s);
  const vol = /volume|how\s+much\s+(?:metal|iron|material)/.test(want), area = /total\s+surface\s+area/.test(want);
  if ((!vol && !area) || /curved|cost|mass|ratio|number|how\s+many/.test(want)) return null;
  return { id: "men-hollow", values: Object.assign({ shape: cyl ? "cylinder" : "sphere", R: Ro, r: ri, h: cyl ? h : 14, find: vol && area ? "both" : vol ? "volume" : "tsa", u: "cm" }, piStated(q)) };
}

function spheres(q) {
  const s = low(q);
  if (!/(?:spheres|balls|marbles)\b/i.test(s) || !/melt|recast/i.test(s) || /hollow|cone|cylind|cube|wire|how\s+many|number\s+of/i.test(s)) return null;
  if (!/\b(?:one|single|a|an|another|new|big(?:ger)?|large(?:r)?)\s+(?:(?:new|single|solid|big(?:ger)?|large(?:r)?|metallic|metal)\s+)*(?:sphere|ball)\b/i.test(s)) return null;
  const want = asked(s);
  if (!/radius|diameter/.test(want) || /volume|area/.test(want)) return null;
  let list = null;
  q.take(new RegExp(`\\b(radii|diameters|radius|diameter)\\s*(?:are|is|of|=|:)?\\s*((?:${LEN}\\s*(?:,|and|&)\\s*)+${LEN})`, "i"), m => {
    const k = /^diam/i.test(m[1]) ? 2 : 1, found = [...m[2].matchAll(new RegExp(LEN, "gi"))];
    const unit = found[found.length - 1][2] || "cm";
    list = found.map(x => value(x[1]).x * UNITS[(x[2] || unit).toLowerCase()] / k);
  });
  if (!list || list.length < 2 || list.length > 4) return null;
  if (/diameter/.test(want)) return null;
  return { id: "men-spheres", values: { a: list[0], b: list[1], c: list[2] || 0, d: list[3] || 0, u: "cm" } };
}

function wire(q) {
  const s = low(q);
  if (!/\bwire\b/i.test(s) || !/melt|drawn|recast|made\s+into/i.test(s) || /hollow|cost|weigh|rotation|wheel|bent|circle/i.test(s)) return null;
  const sphere = /\bspher|\bball\b/i.test(s), cyl = /cylind(?:er|rical)\s+(?:rod|block)|solid\s+(?:metal(?:lic)?\s+)?cylinder|metal(?:lic)?\s+cylinder|\brod\b/i.test(s);
  if (sphere === cyl) return null;
  if (!/length/.test(asked(s))) return null;
  const at = /\bwire\b/i.exec(s).index;
  const found = [];
  let h = null;
  q.take(new RegExp(`\\b(radius|diameter)(?:\\s+of\\s+(?:a|the|this)\\s+(?:(?:metal|metallic|solid|spherical|cylindrical|iron|steel|copper|lead|silver|gold)\\s+)*(?:base|solid|metal|sphere|ball|cylinder|rod|wire|cross[\\s-]*section))*\\s*(?:is|=|of|:)?\\s*${LEN}`, "i"), m => {
    found.push({ x: value(m[2]).x * UNITS[(m[3] || "cm").toLowerCase()] / (m[1].toLowerCase() === "diameter" ? 2 : 1), wire: /wire|cross/i.test(m[0]), at: m.index });
  });
  if (cyl) q.take(new RegExp(`\\b(?:height|length)\\s*(?:is|=|of|:)?\\s*${LEN}`, "i"), m => { h = value(m[1]).x * UNITS[(m[2] || "cm").toLowerCase()]; });
  if (found.length !== 2 || (cyl && !(h > 0))) return null;
  /* the wire's measurement is the one that names it, or the one written after the word "wire" */
  const [a, b] = found, ofWire = f => f.wire || f.at > at;
  if (ofWire(a) === ofWire(b)) return null;
  const w = ofWire(a) ? a : b, solid = w === a ? b : a;
  return { id: "men-wire", values: { shape: sphere ? "sphere" : "cylinder", r: solid.x, h: h || 10, d: +(2 * w.x).toFixed(10), u: "cm" } };
}
wire.mixed = hollow.mixed = spheres.mixed = true;

function ratios(q) {
  const s = low(q), want = asked(s), context = s.toLowerCase();
  if (/\bcone\b/.test(context) && /cylind/.test(context)) {
    const shared = "(?:same|equal)\\s+(?:base\\s+)?";
    const both = new RegExp(`${shared}(?:radi(?:us|i)|height)(?:\\s+(?:of\\s+)?\\d+(?:\\.\\d+)?\\s*cm)?\\s+and\\s+(?:the\\s+)?(?:(?:same|equal)\\s+)?(?:base\\s+)?(?:height|radi(?:us|i))`);
    if (!both.test(context) || !/radi/.test(context) || !/height/.test(context) || !/ratio/.test(context) || !/volume/.test(context) || /area/.test(context)) return null;
    /* a common radius and height may be given: they cancel, so the ratio does not depend on them */
    let r = 0, h = 0;
    q.take(new RegExp(`\\bradius\\s*(?:is|=|of)?\\s*${LEN}`, "i"), () => { r++; });
    q.take(new RegExp(`\\bheight\\s*(?:is|=|of)?\\s*${LEN}`, "i"), () => { h++; });
    if (r > 1 || h > 1) return null;
      return { id: "men-ratio", values: { shape: "conecyl" } };
  }
  const sphere = /sphere|ball/.test(context), cube = /\bcubes?\b/.test(context);
  if (sphere === cube || /melt|recast|cylind|cone|hemi|cuboid|\bcm\b|\bm\b/.test(context)) return null;
  const length = sphere ? "(?:radius|radii|diameter|diameters)" : "(?:side|sides|edge|edges)";
  const vol = /volume/.test(context), area = /surface\s+area/.test(context);
  let how = null, a = 2, b = 3, k = 2;
  if (new RegExp(`${length}`).test(context) && (vol || area)) {
    q.take(new RegExp(`${length}(?:(?!volume|area)[^.?]){0,40}?ratio\\s*(?:of|is|=)?\\s*(\\d+(?:\\.\\d+)?)\\s*:\\s*(\\d+(?:\\.\\d+)?)`, "i"), m => { how = "ratio"; a = +m[1]; b = +m[2]; });
    if (!how) q.take(new RegExp(`${length}[^.?]{0,40}?\\b(?:is|are)\\s+(doubled|tripled|trebled|halved)`, "i"), m => { how = "times"; k = { doubled: 2, tripled: 3, trebled: 3, halved: 0.5 }[m[1].toLowerCase()]; });
  }
  if (!how) return null;
  if (how === "ratio" && !/ratio[^.?]*(?:volume|surface\s+area)|(?:volume|surface\s+area)[^.?]*ratio/.test(want)) return null;
  return { id: "men-ratio", values: { shape: sphere ? "sphere" : "cube", how, a, b, k, find: vol && area ? "both" : vol ? "volume" : "area" } };
}

function perimeter(q) {
  const s = low(q);
  if (!/sector/i.test(s) || !/perimeter/i.test(s) || /segment|triangle|square|ratio|semi/i.test(s)) return null;
  let P = null, r = null;
  q.take(new RegExp(`\\bperimeter(?:\\s+of\\s+(?:a|the|this)\\s+sector)?(?:\\s+of\\s+(?:a|the)\\s+circle)?\\s*(?:is|=|of|:)?\\s*${LEN}`, "i"), m => { P = value(m[1]).x; });
  if (P === null) return null;
  q.take(new RegExp(`\\bradius(?:\\s+of\\s+(?:a|the|this)\\s+(?:circle|sector))*\\s*(?:is|=|of|:)?\\s*${LEN}`, "i"), m => { r = value(m[1]).x; });
  if (r === null) return null;
  const want = asked(s), area = /area/.test(want), arc = /arc/.test(want);
  if ((!area && !arc) || /angle|measure|radius|perimeter|major|area\s+of\s+(?:the\s+|this\s+)?circle/.test(want)) return null;
  return { id: "men-perimeter", values: { r, P, find: area && arc ? "all" : area ? "area" : "arc" } };
}

R.RULES.unshift(...[hollow, spheres, wire, ratios, perimeter].map(guard));
})(this);
