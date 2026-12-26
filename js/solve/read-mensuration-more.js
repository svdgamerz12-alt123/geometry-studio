/* Reading rules for the further kinds of Mensuration. They run before the others and take a question
   only when every number in it and everything it asks has been understood. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const R = node ? require("./read.js") : g.SolveReader;
const { value, V } = R;
const K = node ? require("./core.js") : g.Solve, T = (node ? require("../i18n.js") : g.I18N).T;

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


/* ---------- the remaining textbook kinds ---------- */
const NUM = "(\\d+(?:\\.\\d+)?)";
const CM = { mm: 0.1, cm: 1, m: 100 };
const all = q => { q.used.push([0, q.s.length]); for (const f of [...q.lengths, ...q.angles, ...q.arcs]) f.ok = true; };
const flat = q => String(q.s).replace(/\s+/g, " ");
/* every number of the question, after the value of π has been set aside */
/* (not q.open(): lengths and arcs already noted by the reader are numbers of the question too) */
const numbersIn = q => (flat(q).replace(/(?:π|\bpi\b)\s*(?:=|as|is)\s*(?:22\s*\/\s*7|3\.14\d*)/gi, " ").replace(/√\s*[23]\s*(?:=|as|is)\s*1\.\d+/g, " ").replace(/\^\s*\d/g, " ").replace(/\(\s*(?:[1-9]|i{1,3}|iv)\s*\)/g, " ").replace(/1000\s*(?:cm\^3|cm³)|1\s*lit(?:re|er)/gi, " ").match(/\d+(?:\.\d+)?/g) || []).map(Number);
const got = (q, re) => { const m = re.exec(flat(q)); return m ? m.slice(1) : null; };
const give = (q, id, values, note) => { all(q); if (note) q.notes.push(note); return { id, values: Object.assign(values, q.pi === "3.14" || q.pi === "22/7" ? { pi: q.pi } : {}) }; };
const FIGURE = () => T`The question depends on its figure, so it is read as the textbook's figure. Check that yours is the same.`;

function circleAsked(q) {
  const s = flat(q);
  if (!/circumference/i.test(s) || /sphere|cone|cylind|frustum|wheel/i.test(s)) return null;
  const ratio = got(q, /ratio of (?:the )?circumference (?:and|to)(?: the)? area(?: of (?:a|the) circle)? is (\d+(?:\.\d+)?) ?: ?(\d+(?:\.\d+)?)/i);
  if (ratio && numbersIn(q).length === 2) return give(q, "men-circle", { have: "ratio", a: +ratio[0], b: +ratio[1] });
  if (!/find (?:the |its )?circumference/i.test(s)) return null;
  const t = got(q, /measure of (?:an |the )?arc(?: of a circle)? is (\d+(?:\.\d+)?) ?°/i), l = got(q, /(?:its |the )?length (?:of (?:the |that )?arc )?is (\d+(?:\.\d+)?) ?cm/i);
  if (t && l && numbersIn(q).length === 2) return give(q, "men-circle", { have: "arc", t: +t[0], l: +l[0] });
  return null;
}
function sameRadius(q) {
  const s = flat(q);
  if (!/\bcone\b/i.test(s) || !/cylind/i.test(s) || !/melt|recast|cast into/i.test(s) || !/same (?:base )?radius|same radius|radius as that of/i.test(s) || numbersIn(q).length !== 1) return null;
  const hc = got(q, /height of (?:the )?cylinder is (\d+(?:\.\d+)?)/i), hk = got(q, /height of (?:the )?cone is (\d+(?:\.\d+)?)/i);
  if (hc && !hk && /find (?:the )?height of (?:the )?cone/i.test(s)) return give(q, "men-same", { have: "cylinder", h: +hc[0] });
  if (hk && !hc && /find (?:the )?height of (?:the )?cylinder/i.test(s)) return give(q, "men-same", { have: "cone", h: +hk[0] });
  return null;
}
function jugs(q) {
  const s = flat(q);
  if (!/how many (?:such )?(?:jugs|glasses|cups)/i.test(s) || !/conical/i.test(s) || !/cylindrical/i.test(s)) return null;
  const part = word => { const m = new RegExp(word + "(?: water)? (?:jug|glass|cup|pot|vessel|container|tank)s? (?:has|of|with)(?: a)? radius (?:of )?" + NUM + " ?cm,? (?:and )?height (?:of )?" + NUM + " ?cm", "i").exec(s); return m && { r: +m[1], h: +m[2] }; };
  const k = part("conical"), c = part("cylindrical");
  if (!k || !c || numbersIn(q).length !== 4) return null;
  return give(q, "men-recast", { ashape: "cylinder", ar: c.r, ah: c.h, an: 1, bshape: "cone", br: k.r, bh: k.h, x: "n" });
}
function stack(q) {
  const s = flat(q);
  if (!/cone/i.test(s) || !/cylind/i.test(s) || !/(?:equal|same) base/i.test(s) || !/total height/i.test(s)) return null;
  const h = got(q, /height of (?:the )?cylinder is (\d+(?:\.\d+)?) ?cm/i), B = got(q, /area of (?:its|the) base is (\d+(?:\.\d+)?)/i), V = got(q, /volume of (?:the )?(?:solid|figure)[a-z ]*? is (\d+(?:\.\d+)?)/i);
  if (!h || !B || !V || numbersIn(q).length !== 3) return null;
  return give(q, "men-stack", { h: +h[0], B: +B[0], V: +V[0] });
}
function toyArea(q) {
  const s = flat(q);
  if (!/toy/i.test(s) || !/hemisphere/i.test(s) || !/cylind/i.test(s) || !/cone/i.test(s) || !/find (?:the )?total (?:surface )?area/i.test(s) || /volume/i.test(s)) return null;
  const r = got(q, /radius(?: of the (?:toy|hemisphere|base))? is (\d+(?:\.\d+)?) ?cm/i), hc = got(q, /height of (?:the )?cylinder is (\d+(?:\.\d+)?) ?cm/i), hk = got(q, /height of (?:the )?cone is (\d+(?:\.\d+)?) ?cm/i);
  if (!r || !hc || !hk || numbersIn(q).length !== 3) return null;
  return give(q, "men-joined", { kind: "all", r: +r[0], hc: +hc[0], hk: +hk[0], find: "area" });
}
function tablets(q) {
  const s = flat(q);
  if (!/how many (?:such )?tablets/i.test(s) || !/wrapper/i.test(s)) return null;
  const size = (re, half) => { const m = re.exec(s); return m ? +m[1] * CM[m[2].toLowerCase()] * 10 * (half ? 0.5 : 1) : null; };
  const r = size(/radius of (?:a|each) tablet is (\d+(?:\.\d+)?) ?(mm|cm)/i), t = size(/thickness is (\d+(?:\.\d+)?) ?(mm|cm)/i), D = size(/diameter of (?:the )?wrapper is (\d+(?:\.\d+)?) ?(mm|cm)/i, true), H = size(/(?:its|the) (?:height|length) is (\d+(?:\.\d+)?) ?(mm|cm)/i);
  if (![r, t, D, H].every(x => x > 0) || numbersIn(q).length !== 4) return null;
  return give(q, "men-recast", { u: "mm", ashape: "cylinder", ar: D, ah: H, an: 1, bshape: "cylinder", br: r, bh: t, x: "n", pack: true }, T`All lengths were changed to mm.`);
}
tablets.mixed = true;
function coins(q) {
  const s = flat(q);
  if (!/how many coins/i.test(s) || !/melt/i.test(s)) return null;
  const box = got(q, /(\d+(?:\.\d+)?) ?(mm|cm) ?[x×] ?(\d+(?:\.\d+)?) ?(mm|cm) ?[x×] ?(\d+(?:\.\d+)?) ?(mm|cm)/i);
  const pair = got(q, /thickness and (?:the )?diameter of (?:each|a) coin (?:was|is|were|are) (\d+(?:\.\d+)?) ?(mm|cm) and (\d+(?:\.\d+)?) ?(mm|cm)/i);
  if (!box || !pair || numbersIn(q).length !== 5) return null;
  const mm = (x, u) => +x * CM[u.toLowerCase()] * 10;
  return give(q, "men-recast", { u: "mm", ashape: "cuboid", al: mm(box[0], box[1]), ab: mm(box[2], box[3]), ah: mm(box[4], box[5]), an: 1, bshape: "cylinder", bh: mm(pair[0], pair[1]), br: mm(pair[2], pair[3]) / 2, x: "n" }, T`All lengths were changed to mm.`);
}
coins.mixed = true;
function roller(q) {
  const s = flat(q);
  if (!/roller/i.test(s) || !/rotation|revolution/i.test(s) || !/level/i.test(s)) return null;
  const size = got(q, /diameter and (?:the )?length of (?:a|the) (?:road )?roller (?:is|are) (\d+(?:\.\d+)?) ?cm and (\d+(?:\.\d+)?) ?cm/i);
  const n = got(q, /(\d+) (?:rotations|revolutions)/i), rate = got(q, /rate of (?:rs\.?|₹|rupees) ?(\d+(?:\.\d+)?) (?:per|a|\/) ?(?:sq\.? ?m|square met(?:re|er)|m²|m\^2)/i);
  if (!size || !n || numbersIn(q).length !== (rate ? 4 : 3)) return null;
  return give(q, "men-roller", { d: +size[0], len: +size[1], n: +n[0], rate: rate ? +rate[0] : 0 });
}
roller.mixed = true;
function mass(q) {
  const s = flat(q);
  if (!/hollow/i.test(s) || !/sphere/i.test(s) || !/density/i.test(s) || !/mass/i.test(s)) return null;
  const size = got(q, /diameter and (?:the )?thickness of (?:a|the) hollow (?:metal )?sphere (?:is|are) (\d+(?:\.\d+)?) ?(mm|cm|m) and (\d+(?:\.\d+)?) ?(mm|cm|m)(?![a-z])/i);
  const rho = got(q, /density of (?:the )?metal is (\d+(?:\.\d+)?) ?(?:g|gm|gram)s? ?(?:per|\/) ?(?:cm³|cm\^3|cc|cubic cm)/i);
  if (!size || !rho || numbersIn(q).length !== 3) return null;
  return give(q, "men-mass", { u: "cm", D: +size[0] * CM[size[1].toLowerCase()], t: +(+size[2] * CM[size[3].toLowerCase()]).toFixed(9), rho: +rho[0] }, T`All lengths were changed to cm.`);
}
mass.mixed = true;
function sandCone(q) {
  const s = flat(q);
  if (!/bucket/i.test(s) || !/cone/i.test(s) || !/base area|area of (?:the |its )?base/i.test(s) || !/poured/i.test(s)) return null;
  const d = got(q, /cylindrical bucket of (diameter|radius) (\d+(?:\.\d+)?) ?cm and height (\d+(?:\.\d+)?) ?cm/i), h = got(q, /height of (?:the )?cone was (\d+(?:\.\d+)?) ?cm|height of (?:the )?cone is (\d+(?:\.\d+)?) ?cm/i);
  if (!d || !h || numbersIn(q).length !== 3) return null;
  return give(q, "men-recast", { ashape: "cylinder", ar: /^d/i.test(d[0]) ? +d[1] / 2 : +d[1], ah: +d[2], an: 1, bshape: "cone", bh: +(h[0] || h[1]), x: "B" });
}
function tubeBalls(q) {
  const s = flat(q);
  if (!/balls/i.test(s) || !/tube/i.test(s) || !/melt/i.test(s) || !/how many/i.test(s)) return null;
  const b = got(q, /balls of radius (\d+(?:\.\d+)?) ?cm/i), t = got(q, /thickness of (?:the )?tube (?:was|is) (\d+(?:\.\d+)?) ?cm/i), h = got(q, /length (?:was |is )?(\d+(?:\.\d+)?) ?cm/i), R = got(q, /outer radius (?:was |is )?(\d+(?:\.\d+)?) ?cm/i);
  if (!b || !t || !h || !R || numbersIn(q).length !== 4) return null;
  return give(q, "men-tube", { b: +b[0], t: +t[0], h: +h[0], R: +R[0] });
}
function immersed(q) {
  const s = flat(q);
  if (!/cylindrical glass/i.test(s) || !/sphere/i.test(s) || !/immersed/i.test(s) || !/volume of (?:the )?water/i.test(s)) return null;
  const D = got(q, /glass of (diameter|radius) (\d+(?:\.\d+)?) ?cm/i), H = got(q, /water up ?to (?:a )?height (?:of )?(\d+(?:\.\d+)?) ?cm/i), d = got(q, /sphere of (diameter|radius) (\d+(?:\.\d+)?) ?cm/i);
  if (!D || !H || !d || numbersIn(q).length !== 3) return null;
  const rad = m => /^d/i.test(m[0]) ? +m[1] / 2 : +m[1];
  const R = rad(D), h = +H[0];
  /* the note is only for wording that leaves open when the water was measured */
  const settled = /(?:takes|raises|brings) the water up ?to/i.test(s);
  return give(q, "men-immersed", { R, H: h, r: rad(d) }, settled ? null : T`As in the textbook figure, the water level is taken with the sphere already inside. If it was measured before the sphere was put in, the water is ${K.m.num(R * R * h)}π cm³.`);
}
function arcsPair(q) {
  const s = flat(q);
  const m = /radius of (?:the )?circle is (\d+(?:\.\d+)?) ?cm and (?:m ?)?\(? ?⌒ ?([A-Z])([A-Z])([A-Z]) ?\)? ?= ?(\d+(?:\.\d+)?) ?°/i.exec(s);
  if (!m) return null;
  const [, r, a, mid, b, t] = m, sectors = [...s.matchAll(/A ?\( ?O ?- ?([A-Z])([A-Z])([A-Z]) ?\)/g)];
  /* the two arcs share their ends: one is the arc given, the other is the rest of the circle */
  if (sectors.length !== 2 || sectors.some(x => x[1] !== a || x[3] !== b) || sectors[0][2] !== mid || sectors[1][2] === mid || !/area of (?:the )?circle/i.test(s)) return null;
  return give(q, "men-sector", { have: "r,t", r: +r, t: +t, find: "circle,area,major" });
}
function perimeterArea(q) {
  const s = flat(q);
  const r = got(q, /radius of (?:the )?circle is (\d+(?:\.\d+)?) ?cm/i), P = got(q, /perimeter of (?:the )?sector [A-Z] ?- ?[A-Z]{3} is (\d+(?:\.\d+)?) ?cm/i);
  if (!r || !P || !/find A ?\( ?[A-Z] ?- ?[A-Z]{3} ?\)/i.test(s) || numbersIn(q).length !== 2) return null;
  return give(q, "men-perimeter", { r: +r[0], P: +P[0], find: "area" });
}
function twoArcs(q) {
  const s = flat(q);
  if (!/find (?:the )?lengths of (?:the )?(?:arc |⌒ ?)[A-Z]{3} and (?:arc |⌒ ?)[A-Z]{3}/i.test(s)) return null;
  const angles = got(q, /∠ ?[A-Z]{3} ?= ?∠ ?[A-Z]{3} ?= ?(\d+(?:\.\d+)?) ?°/), a = got(q, /O[A-Z] ?= ?(\d+(?:\.\d+)?) ?cm,? and O[A-Z] ?= ?(\d+(?:\.\d+)?) ?cm/);
  if (!angles || !a) return null;
  return give(q, "men-two-arcs", { a: +a[0], b: +a[1], t: +angles[0] });
}
function angleFromArea(q) {
  const s = flat(q);
  const A = got(q, /A ?\( ?[A-Z] ?- ?[A-Z]{3} ?\) ?= ?(\d+(?:\.\d+)?) ?cm/), r = got(q, /radius of (?:the )?circle is (\d+(?:\.\d+)?) ?cm/i);
  if (!A || !r || !/∠ ?[A-Z]{3}/.test(s) || !/l ?\( ?(?:arc |⌒ ?)[A-Z]{3} ?\)/i.test(s) || numbersIn(q).length !== 2) return null;
  return give(q, "men-sector", { have: "r,A", r: +r[0], A: +A[0], find: "angle,arc" });
}
function cases(q) {
  const s = flat(q);
  const m = /radius of (?:a )?sector(?: of a circle)? is (\d+(?:\.\d+)?) ?cm\. ?if (?:the )?measure of (?:the )?arc of the sector is ?\( ?1 ?\) ?(\d+) ?° ?\( ?2 ?\) ?(\d+) ?° ?(?:\( ?3 ?\))? ?(three|two|3|2) right angles/i.exec(s);
  if (!m || !/find (?:the )?area of (?:the )?sector/i.test(s)) return null;
  return give(q, "men-sectors", { r: +m[1], t1: +m[2], t2: +m[3], t3: /three|3/i.test(m[4]) ? 270 : 180 });
}
function rectangle(q) {
  const s = flat(q);
  if (!/rectangle/i.test(s) || !/areas of (?:the )?parts x, ?y and z/i.test(s)) return null;
  const a = got(q, /PQ ?= ?(\d+(?:\.\d+)?) ?cm/), b = got(q, /QR ?= ?(\d+(?:\.\d+)?) ?cm/);
  if (!a || !b || numbersIn(q).length > 2) return null;
  return give(q, "men-rectangle", { a: +a[0], b: +b[0] }, FIGURE());
}
function three(q) {
  const s = flat(q);
  if (!/equilateral/i.test(s) || !/(?:three )?sectors are drawn/i.test(s) || !/shaded/i.test(s)) return null;
  const a = got(q, /(?:[A-Z]{2} ?=|side) ?(\d+(?:\.\d+)?) ?cm/), r = got(q, /radius (\d+(?:\.\d+)?) ?cm/i);
  if (!a || !r || +r[0] * 2 !== +a[0] || numbersIn(q).length !== 2) return null;
  return give(q, "men-three", { a: +a[0], root: q.root3 ? "1.732" : "1.73" });
}
/* A is the centre, ∠ABC = 45°, so AB = AC = r and the angle at A is a right angle */
function segmentIsosceles(q) {
  const s = flat(q);
  const c = /(?<![A-Za-z])([A-Z]) is the (?:centre|center) of the circle/.exec(s);
  if (!c || !/area of (?:the )?segment/i.test(s)) return null;
  const O = c[1], a = new RegExp("∠ ?" + O + "([A-Z])([A-Z]) ?= ?45 ?°").exec(s);
  if (!a) return null;
  const r = new RegExp("(?:" + O + a[2] + "|" + O + a[1] + ") ?= ?(\\d*) ?√ ?(\\d+) ?cm").exec(s), r2 = new RegExp("(?:" + O + a[2] + "|" + O + a[1] + ") ?= ?(\\d+(?:\\.\\d+)?) ?cm").exec(s);
  if (!r && !r2) return null;
  const x = r ? (+r[1] || 1) * Math.sqrt(+r[2]) : +r2[1];
  return give(q, "men-segment", { r: x, t: "90", find: "minor", text: r ? { r: (r[1] || "") + "√" + r[2] } : {} });
}
/* "the area of the shaded region" where the figure shades the segment on the chord */
function shadedArc(q) {
  const s = flat(q);
  if (!/(?:centre|center)/i.test(s) || !/shaded/i.test(s) || /square|rectangle|triangle|sector|two circles/i.test(s)) return null;
  const note = T`The shaded part is read as the minor segment cut off by the chord, as in the textbook figure. Check that yours is the same.`;
  const radius = got(q, /(?<![A-Z])O[A-Z] ?= ?(\d+(?:\.\d+)?) ?cm/), arc = got(q, /⌒ ?[A-Z]{3} ?\)? ?= ?(\d+) ?°/i);
  if (arc && radius && /area of (?:the )?shaded/i.test(s) && numbersIn(q).length === 2) return give(q, "men-segment", { r: +radius[0], t: String(+arc[0]), find: "minor" }, note);
  const chord = got(q, /∠ ?[A-Z]O[A-Z] ?= ?(90|60) ?°/), A = got(q, /area of (?:the )?shaded (?:region|part|portion) is (\d+(?:\.\d+)?) ?cm/i);
  if (chord && A && /find (?:the )?radius/i.test(s)) return give(q, "men-segment-radius", { A: +A[0], t: chord[0] }, note);
  return null;
}
function segmentNamed(q) {
  const s = flat(q);
  const c = /(?<![A-Za-z])([A-Z]) is the (?:centre|center) of the circle/.exec(s);
  if (!c || !/area of (?:the )?segment [A-Z]{3}/.test(s)) return null;
  const t = got(q, new RegExp("∠ ?[A-Z]" + c[1] + "[A-Z] ?= ?(30|45|60|90|120|135|150) ?°")), r = got(q, new RegExp("(?<![A-Z])" + c[1] + "[A-Z] ?= ?(\\d+(?:\\.\\d+)?)"));
  if (!t || !r) return null;
  return give(q, "men-segment", { r: +r[0], t: t[0], find: "minor" });
}
function chordAway(q) {
  const s = flat(q);
  if (!/chord/i.test(s) || !/distance of (?:the )?chord/i.test(s) || !/shaded|segment/i.test(s)) return null;
  const r = got(q, /(?<![A-Z])P[A-Z] ?= ?(\d+(?:\.\d+)?) ?cm|radius (?:of (?:the )?circle )?is (\d+(?:\.\d+)?) ?cm/), d = got(q, /distance of (?:the )?chord(?: [A-Z]{2})? from (?:the )?(?:centre|center)(?: [A-Z])? is (\d+(?:\.\d+)?) ?cm/i);
  if (!r || !d) return null;
  return give(q, "men-chord", { r: +(r[0] || r[1]), d: +d[0] }, /shaded/i.test(s) ? T`The shaded part is read as the minor segment cut off by the chord, as in the textbook figure. Check that yours is the same.` : undefined);
}
function squareSector(q) {
  const s = flat(q);
  if (!/square ABCD is inscribed in the sector/i.test(s) || !/shaded/i.test(s)) return null;
  const a = got(q, /radius of (?:the )?sector C ?- ?BXD is (\d+(?:\.\d+)?) ?cm/i);
  if (!a || numbersIn(q).length !== 1) return null;
  return give(q, "men-square-sector", { a: +a[0] }, FIGURE());
}
function touching(q) {
  const s = flat(q);
  if (!/two circles/i.test(s) || !/touching(?: each other)? internally/i.test(s) || !/radii/i.test(s)) return null;
  const g = got(q, /BQ ?= ?(\d+(?:\.\d+)?)/), e = got(q, /DE ?= ?(\d+(?:\.\d+)?)/);
  if (!g || !e || numbersIn(q).length > 2) return null;
  return give(q, "men-touching", { g: +g[0], e: +e[0] }, FIGURE());
}
R.RULES.unshift(...[circleAsked, sameRadius, jugs, stack, toyArea, tablets, coins, roller, mass, sandCone, tubeBalls, immersed, arcsPair, perimeterArea, twoArcs, angleFromArea, cases, rectangle, three, segmentIsosceles, shadedArc, segmentNamed, chordAway, squareSector, touching].map(guard));
R.RULES.unshift(...[hollow, spheres, wire, ratios, perimeter].map(guard));
})(this);
