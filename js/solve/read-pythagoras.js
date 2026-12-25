/* Reading rules for the Pythagoras theorem chapter. Each rule returns null when the question is not
   its kind, { id, values, notes } when every part is understood, or a status when it must not guess. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const R = node ? require("./read.js") : g.SolveReader, T = (node ? require("../i18n.js") : g.I18N).T;
const { unsure, spare, numbers, value, V, UNIT: U } = R;
const unclear = () => unsure(T`I cannot tell surely what this question asks me to find. Check the wording, or use Presets.`);
const missing = () => unsure(T`The question does not give enough to find what it asks, or I could not read all of it.`);
const tooMany = () => unsure(T`This question gives more lengths than this kind of question needs, so I have not solved it.`);
const beyond = () => ({ status: "unsupported", message: T`I cannot find all the parts this question asks for yet, so I have not solved it.` });

const SEG = /(?<![A-Za-z])([A-Z]{2})(?![A-Za-z])/;
const TRI = /Δ\s*([A-Z]{3})(?![A-Za-z])/;
const two = `(${V})${U}\\s*(?:and|,|&)\\s*(${V})${U}`;
const HYPOTENUSE = "hypotenuse\\s*(?:of\\s+(?:a\\s+|the\\s+)?right[\\s-]*(?:angled\\s+)?(?:triangle|Δ)\\s*(?:[A-Z]{3}\\s*)?)?(?:is|=|of)\\s*V";
/* "in figure 2.17" names the picture, it is not a number of the question */
const figureName = q => q.take(/\bfig(?:ure)?\.?\s*\d+(?:\.\d+)?/i, () => {});
/* a length written with a letter, "2a" or "5x", is algebra, which these rules do not do */
const symbolic = q => q.has(/\d\s*[abxy](?![A-Za-z])/);
const is = (s, a, b) => s === a + b || s === b + a;
const same = (x, y) => [...x].sort().join("") === [...y].sort().join("");
/* keep one value per quantity */
function put(q, box, key, v) {
  if (!v) return;
  if (box[key] && Math.abs(box[key].x - v.x) > 1e-9) q.odd = T`The question gives two different values for the same thing.`;
  box[key] = v;
}
/* what is asked, sorted into the listed kinds; null when something else is asked too */
function asks(q, list) {
  const w = q.want(list);
  return w.clean ? w.found.filter(f => f.key !== "noise") : null;
}
const extraOf = keys => keys.has("per") && keys.has("area") ? "both" : keys.has("per") ? "per" : keys.has("area") ? "area" : "none";
const lettersOf = (q, shape) => {
  const m = q.match(/□\s*([A-Z]{4})(?![A-Za-z])/) || q.match(new RegExp(`(?:${shape})\\s+([A-Z]{4})(?![A-Za-z])`, "i"));
  return m && new Set(m[1]).size === 4 ? m[1] : "ABCD";
};

/* ---------- ladders ---------- */
const LADDER = ["ladder\\s+(?:is\\s+)?V\\s+(?:long|in\\s+length)", "V\\s+long\\s+ladder", "(?:length\\s+of\\s+(?:the\\s+|a\\s+)?ladder|ladder\\s+of\\s+length)\\s*(?:is|=|of)?\\s*V", "ladder\\s+(?:of|measuring)\\s+V"];
const HEIGHT = `(?:height\\s+(?:of\\s+)?)(${V})${U}(?:\\s+(?:from|above)\\s+(?:the\\s+)?ground)?|(${V})${U}\\s+(?:high|above\\s+(?:the\\s+)?ground|from\\s+(?:the\\s+)?ground)`;

function street(q) {
  if (!q.has(/ladder/i) || !q.has(/other\s+side|both\s+(?:the\s+)?sides|opposite\s+side/i)) return null;
  const len = q.stated(...LADDER), hs = [];
  q.take(new RegExp(HEIGHT, "i"), m => { hs.push(value(m[1] || m[2])); });
  if (!len || hs.length !== 2) return missing();
  const w = asks(q, [["width", /width(?:\s+of\s+(?:the\s+)?street)?/i], ["noise", /street/i]]);
  if (!w || (!w.length && !q.has(/how\s+wide/i))) return unclear();
  return { id: "street", values: numbers({ len, h1: hs[0], h2: hs[1] }) };
}

function ladder(q) {
  if (!q.has(/ladder/i)) return null;
  if (q.has(/street|slid|slips|shift|\bmove[sd]?\b|∠|\bangles?\b|°/i) || symbolic(q)) return beyond();
  const box = {};
  put(q, box, "ac", q.stated(...LADDER));
  const WALL = "(?:(?:foot|base)\\s+of\\s+(?:the\\s+)?)?wall";
  put(q, box, "bc", q.stated(
    `V\\s+(?:away\\s+)?from\\s+(?:the\\s+|a\\s+)?${WALL}`,
    `distance\\s+(?:of\\s+(?:its|the)\\s+foot\\s+)?(?:of\\s+the\\s+ladder\\s+)?from\\s+(?:the\\s+|a\\s+)?${WALL}\\s+(?:is|=)\\s*V`));
  const hs = [];
  q.take(new RegExp(HEIGHT, "i"), m => { hs.push(value(m[1] || m[2])); });
  for (const h of hs) put(q, box, "ab", h);
  const w = asks(q, [
    ["ab", /height(?:\s+(?:up\s*to|upto)\s+which\s+(?:it|the\s+ladder)\s+(?:reaches|will\s+reach))?(?:\s+of\s+(?:the\s+)?(?:window|top))?(?:\s+(?:from|above)\s+(?:the\s+)?ground)?/i],
    ["bc", /(?:distance\s+(?:of|between)\s+)?(?:its\s+|the\s+)?(?:foot|base)(?:\s+of\s+(?:the\s+)?ladder)?(?:\s+(?:from|and)\s+(?:the\s+)?(?:(?:foot|base)\s+of\s+(?:the\s+)?)?wall)?/i],
    ["bc", /distance\s+from\s+(?:the\s+)?wall/i],
    ["ac", /(?:length\s+of\s+)?(?:the\s+)?ladder/i],
    ["noise", /\b(?:wall|window|how)\b/i]]);
  if (!w) return unclear();
  const keys = new Set(w.map(f => f.key));
  if (q.has(/how\s+high/i)) keys.add("ab");
  if (q.has(/how\s+far/i) && q.has(/foot|base/i)) keys.add("bc");
  if (keys.size !== 1) return unclear();
  const find = [...keys][0], known = Object.keys(box);
  if (box[find]) return unclear();
  if (known.length !== 2) return known.length < 2 ? missing() : tooMany();
  return { id: "pyth-side", values: Object.assign(numbers(box), { story: "ladder", find }) };
}

/* ---------- walking east and north ---------- */
function walk(q) {
  if (!q.has(/\b(?:east|west|north|south)/i) || !q.has(/\b(?:walk(?:s|ed|ing)?|go(?:es)?|went|travel(?:s|led|ed)?|dr(?:ive|ives|ove)|moves?|moved|cycle[sd]?|r(?:ide|ides|ode)|start(?:s|ed)?)\b/i)) return null;
  if (q.has(/minutes?|seconds?|\bwest|\bsouth|∠|°/i)) return beyond();
  if (q.has(/speed|per\s+hour|\bhours?\b|km\s*\/\s*h/i)) return walkSpeed(q);
  const legs = {}, D = "(east|north)(?:wards?)?";
  const leg = (d, v) => { d = d.toLowerCase(); if (legs[d]) q.odd = T`The question gives two different values for the same thing.`; legs[d] = value(v); };
  q.take(new RegExp(`(${V})${U}\\s+(?:due\\s+|(?:to(?:wards?)?|in)\\s+(?:the\\s+)?)?${D}(?:\\s+direction)?(?![A-Za-z])`, "i"), m => leg(m[2], m[1]));
  q.take(new RegExp(`(?:due\\s+|towards?\\s+(?:the\\s+)?|to\\s+the\\s+)${D}(?:\\s+direction)?\\s+(?:for\\s+|by\\s+|a\\s+distance\\s+of\\s+)?(${V})${U}`, "i"), m => leg(m[1], m[2]));
  const START = "(?:the\\s+|his\\s+|her\\s+)?(?:starting|initial|original)\\s+(?:point|position|place)";
  const far = q.stated(`V\\s+(?:away\\s+)?from\\s+${START}`, `distance\\s+from\\s+${START}\\s+is\\s*V`);
  if (!q.has(/east/i) || !q.has(/north/i)) return beyond();
  const w = asks(q, [
    ["far", new RegExp(`(?:shortest\\s+)?(?:distance\\s+)?(?:(?:is|of)\\s+)?(?:(?:he|she|him|her|the\\s+man)\\s+)?from\\s+${START}`, "i")],
    ["leg", /(?:(?:distance\s+)?did\s+(?:he|she)\s+(?:walk|go|travel)|distance\s+(?:he|she)\s+(?:walked|went|travelled))\s*(?:towards?\s+|to\s+)?(?:the\s+)?(east|north)/i],
    ["noise", /\b(?:his|her|shortest|distance|how|he|she)\b/i]]);
  if (!w || new Set(w.map(f => f.key)).size !== 1) return unclear();
  const box = {};
  if (legs.east) box.bc = legs.east;
  if (legs.north) box.ab = legs.north;
  if (far) box.ac = far;
  const find = w[0].key === "far" ? "ac" : w[0].g[0].toLowerCase() === "east" ? "bc" : "ab";
  if (box[find]) return unclear();
  if (Object.keys(box).length !== 2) return missing();
  return { id: "pyth-side", values: Object.assign(numbers(box), { story: "walk", find }) };
}

/* the same two walkers, timed: find their speed, or how far apart they are */
function walkSpeed(q) {
  if (!q.has(/east/i) || !q.has(/north/i)) return beyond();
  const times = [];
  q.take(/(?<![\d./])(\d+(?:\.\d+)?)\s*(?:hours?\b|hrs?\b\.?)/i, m => { times.push(+m[1]); });
  if (times.length !== 1) return beyond();
  const t = times[0], SPEED = `(${V})\\s*(?:km\\s*(?:\\/|per)\\s*h(?:ou)?r?\\b\\.?|kmph\\b)`, going = {};
  const RATE = `(?:at|with)\\s+(?:(?:a|the|an)\\s+)?(?:(?:uniform\\s+|average\\s+)?speed\\s+(?:of\\s+)?)?${SPEED}`;
  const go = (d, v) => { d = d.toLowerCase(); if (going[d]) q.odd = T`The question gives two different values for the same thing.`; going[d] = value(v); };
  q.take(new RegExp(`(east|north)(?:wards?)?(?:\\s+direction)?\\s+${RATE}`, "i"), m => go(m[1], m[2]));
  q.take(new RegExp(`${RATE}\\s+(?:towards?\\s+|to\\s+|in\\s+|due\\s+)?(?:the\\s+)?(east|north)`, "i"), m => go(m[2], m[1]));
  /* "speeds of 8 km/hr and 15 km/hr respectively" go with the directions in the order these are named */
  q.take(new RegExp(`${SPEED}\\s*(?:and|,)\\s*${SPEED}`, "i"), m => {
    if (!q.has(/respectively/i)) return false;
    const [one, two] = q.raw.search(/east/i) < q.raw.search(/north/i) ? ["east", "north"] : ["north", "east"];
    go(one, m[1]); go(two, m[2]);
  });
  const speeds = Object.keys(going).length;
  const apart = q.stated(`distance\\s+between\\s+(?:them|the\\s+[a-z]{2,8})(?:\\s+(?:was|is|will\\s+be|becomes|became))?\\s*V`, `(?:they\\s+are|are\\s+they)\\s+V\\s+apart`);
  const w = asks(q, [
    ["speed", /(?:their\s+|the\s+|his\s+|her\s+)?speed(?:\s+of\s+(?:each(?:\s+(?:of\s+them|one|person|man|boy|girl|friend|car|cyclist|walker))?|them|the\s+two))?(?:\s+(?:in\s+)?(?:km\s*(?:\/|per)\s*h(?:ou)?r|per\s+hour))?/i],
    ["far", /(?:shortest\s+)?distance\s+between\s+(?:them|the\s+two)(?:\s+after\s+(?:these\s+|those\s+)?(?:hours?)?)?/i],
    ["noise", /\b(?:per\s+hour|after|how|far\s+apart|apart|they)\b/i]]);
  const keys = new Set((w || []).map(f => f.key).filter(k => k !== "noise"));
  if (q.has(/how\s+far\s+apart/i)) keys.add("far");
  if (keys.size !== 1) return unclear();
  if (keys.has("speed")) {
    if (!q.has(/(?:same|equal)\s+(?:uniform\s+)?speeds?/i) || speeds || !apart) return beyond();
    return { id: "pyth-walk", values: Object.assign(numbers({ d: apart }), { find: "speed", t }) };
  }
  if (speeds !== 2 || apart) return beyond();
  return { id: "pyth-walk", values: Object.assign(numbers({ v1: going.east, v2: going.north }), { find: "distance", t }) };
}

/* ---------- diagonals of a parallelogram ---------- */
function parallelogram(q) {
  const SQUARES = /(?<![A-Za-z])([A-Z])([A-Z])\s*\^\s*2\s*\+\s*([A-Z])([A-Z])\s*\^\s*2\s*=/;
  if (!q.has(/parallelogram|▱/i) || !(q.has(SQUARES) || (q.has(/diagonals?/i) && q.has(/sum\s+of\s+(?:the\s+)?squares|adjacent\s+sides/i)))) return null;
  if (q.has(/∠|\bangles?\b|°|area|perimeter|circle|mid[\s-]?point/i) || symbolic(q)) return beyond();
  const names = lettersOf(q, "parallelogram"), [A, B, C, D] = names, box = {};
  const SQ = "(?:\\s*(?:sq\\.?\\s*(?:units?|cm|m)\\b\\.?|(?:cm|m)\\s*\\^\\s*2|(?:cm|m)\\s+sq(?:uare)?\\b\\.?))?";
  q.take(new RegExp(`sum\\s+of\\s+(?:the\\s+)?squares\\s+of\\s+(?:its\\s+|the\\s+|two\\s+|any\\s+two\\s+)?adjacent\\s+sides(?:\\s+of\\s+(?:a\\s+|the\\s+)?parallelogram(?:\\s+[A-Z]{4})?)?\\s*(?:is|=)\\s*(${V})${SQ}`, "i"), m => { put(q, box, "s", value(m[1])); });
  q.take(new RegExp(`adjacent\\s+sides(?:\\s+of\\s+(?:a\\s+|the\\s+)?parallelogram(?:\\s+[A-Z]{4})?)?\\s*(?:are|measure|=|of\\s+lengths?)\\s*${two}`, "i"), m => { put(q, box, "p", value(m[1])); put(q, box, "q", value(m[2])); });
  let wrongPair = false;
  q.take(new RegExp(`${SQUARES.source}\\s*(${V})(?:\\s*(?:cm|m)\\s*\\^\\s*2)?`), m => {
    const [a, b] = [m[1] + m[2], m[3] + m[4]], sides = [[A, B], [B, C], [C, D], [D, A]];
    /* two sides that meet at a corner: one of each pair of opposite sides */
    const at = x => sides.findIndex(([u, v]) => is(x, u, v));
    if (at(a) < 0 || at(b) < 0 || (at(a) + at(b)) % 2 !== 1) wrongPair = true;
    else put(q, box, "s", value(m[5]));
  });
  if (wrongPair) return unclear();
  put(q, box, "p", q.seg(A, B)); put(q, box, "q", q.seg(A, D));
  put(q, box, "p", q.seg(C, D)); put(q, box, "q", q.seg(B, C));
  put(q, box, "e", q.stated("(?:one\\s+of\\s+(?:its\\s+|the\\s+)?diagonals|one\\s+(?:of\\s+(?:its\\s+|the\\s+)?)?diagonal|(?<!other\\s)(?:a|the)\\s+diagonal)(?:\\s+of\\s+(?:a\\s+|the\\s+)?parallelogram(?:\\s+[A-Z]{4})?)?\\s*(?:is|=|of\\s+length|measures)\\s*V"));
  const ac = q.seg(A, C), bd = q.seg(B, D);
  const which = bd && !ac && !box.e ? "bd" : "ac";
  if (which === "bd") put(q, box, "e", bd);
  else { put(q, box, "e", ac); if (bd) return tooMany(); }
  const w = asks(q, [["diag", /(?:length\s+of\s+)?(?:the\s+|its\s+)?(?:other|second)\s+diagonal(?:\s+[A-Z]{2}\b)?/i], ["seg", SEG], ["noise", /(?:of\s+)?(?:a\s+|the\s+)?parallelogram(?:\s+[A-Z]{4}\b)?|□\s*[A-Z]{4}/i]]);
  if (!w || !w.length) return unclear();
  const other = which === "ac" ? [B, D] : [A, C];
  if (w.some(f => f.key === "seg" && !is(f.g[0], other[0], other[1]))) return beyond();
  if (!box.e || (!box.s && !(box.p && box.q))) return missing();
  if (box.s && (box.p || box.q)) return tooMany();
  const [o] = spare([names], "O");
  return { id: "parallelogram", values: Object.assign(numbers(box.s ? { s: box.s, e: box.e } : { p: box.p, q: box.q, e: box.e }), { given: box.s ? "squares" : "sides", which, a: A, b: B, c: C, d: D, o }) };
}

/* ---------- a point on a side of an equilateral triangle ---------- */
function equiPoint(q) {
  if (!q.has(/equilateral/i)) return null;
  const on = q.match(/(?:[Pp]oint\s+)([A-Z])(?![A-Za-z])\s*,?\s*(?:is\s+|lies\s+)?(?:taken\s+)?on\s+(?:the\s+)?(?:base\s+|side\s+)?(?:seg\s+)?([A-Z])([A-Z])(?![A-Za-z])/)
    || q.match(/(?<![A-Za-z])([A-Z])\s+is\s+(?:a\s+|the\s+)?point\s+on\s+(?:the\s+)?(?:base\s+|side\s+)?(?:seg\s+)?([A-Z])([A-Z])(?![A-Za-z])/);
  if (!on) return null;
  if (q.has(/median|altitude|centroid|circle|∠|\bangles?\b|°|area|perimeter|parallel|produced/i) || symbolic(q)) return beyond();
  const [, P, Y, Z] = on, tri = q.match(TRI), names = tri ? tri[1] : [...new Set("ABC")].join("");
  if (new Set(names).size !== 3 || Y === Z || !names.includes(Y) || !names.includes(Z) || names.includes(P)) return unclear();
  const A = [...names].find(c => c !== Y && c !== Z), box = {};
  put(q, box, "a", q.stated("(?<![A-Za-z])side\\s*(?:of\\s+(?:the\\s+|an\\s+)?(?:equilateral\\s+)?(?:triangle|Δ\\s*[A-Z]{3})\\s*)?(?:is|=|of)?\\s*V", "(?:triangle|Δ\\s*[A-Z]{3})\\s*(?:of|with|having)\\s+(?:a\\s+|each\\s+)?side\\s*V"));
  for (const [x, y] of [[A, Y], [Y, Z], [Z, A]]) put(q, box, "a", q.seg(x, y));
  /* "PC = 1/3 BC", "BP is one third of BC", or the length of PC */
  const WORDS = { "one half": [1, 2], half: [1, 2], "one third": [1, 3], "one fourth": [1, 4], "one quarter": [1, 4], "two thirds": [2, 3] };
  const parts = [], whole = `(?:${Y}${Z}|${Z}${Y})`;
  q.take(new RegExp(`(?<![A-Za-z])([A-Z]{2})\\s*(?:=|is)\\s*\\(?\\s*(\\d+)\\s*\\/\\s*(\\d+)\\s*\\)?\\s*(?:of\\s+|x\\s+)?${whole}(?![A-Za-z])`), m => { parts.push([m[1], +m[2], +m[3]]); });
  q.take(new RegExp(`(?<![A-Za-z])([A-Z]{2})\\s*(?:=|is)\\s*(one[\\s-]half|half|one[\\s-]third|one[\\s-]fourth|one[\\s-]quarter|two[\\s-]thirds)\\s+(?:of\\s+)?${whole}(?![A-Za-z])`), m => { const f = WORDS[m[2].toLowerCase().replace("-", " ")]; parts.push([m[1], f[0], f[1]]); });
  const lengths = [q.seg(P, Y), q.seg(P, Z)];
  const w = asks(q, [["seg", SEG], ["noise", /(?:of\s+)?(?:an\s+|the\s+)?equilateral(?:\s+(?:triangle|Δ))?(?:\s*[A-Z]{3}\b)?|Δ\s*[A-Z]{3}/i]]);
  if (!w || !w.length || w.some(f => f.key === "seg" && !is(f.g[0], A, P))) return beyond();
  if (!box.a || parts.length + lengths.filter(Boolean).length !== 1) return box.a && !parts.length && !lengths.some(Boolean) ? missing() : box.a ? tooMany() : missing();
  const given = parts.length ? parts[0][0] : lengths[0] ? P + Y : P + Z;
  const end = is(given, P, Y) ? Y : is(given, P, Z) ? Z : null;
  if (!end) return beyond();
  const other = end === Y ? Z : Y, values = { a1: A, b: other, c: end, p: P, d: spare([names + P], "D")[0], from: "c" };
  if (parts.length) Object.assign(values, numbers({ a: box.a }), { how: "part", m: parts[0][1], n: parts[0][2] });
  else Object.assign(values, numbers({ a: box.a, x: lengths.find(Boolean) }), { how: "length" });
  return { id: "equi-point", values };
}

/* ---------- the centroid of an isosceles triangle ---------- */
function isoCentroid(q) {
  if (!q.has(/isosceles/i) || !q.has(/centroid/i)) return null;
  if (q.has(/∠|\bangles?\b|°|circle|area|perimeter/i) || symbolic(q)) return beyond();
  const tri = q.match(TRI), named = tri ? tri[1] : "ABC";
  if (new Set(named).size !== 3) return unclear();
  const box = {}, lengths = {};
  const TRIANGLE = "(?:\\s+of\\s+(?:an\\s+|the\\s+)?(?:isosceles\\s+)?(?:triangle|Δ\\s*[A-Z]{3}))?";
  put(q, box, "s", q.stated(`(?:length\\s+of\\s+)?(?:each\\s+of\\s+)?(?:the\\s+|its\\s+)?(?:two\\s+)?(?:congruent|equal)\\s+sides?${TRIANGLE}\\s*(?:is|are|=|measures?)?\\s*(?:each\\s+)?V`));
  put(q, box, "w", q.stated(`(?<![A-Za-z])base${TRIANGLE}\\s*(?:is|=|of|measures)\\s*V`));
  const [X, Y, Z] = named;
  for (const [x, y] of [[X, Y], [Y, Z], [Z, X]]) { const l = q.seg(x, y); if (l) lengths[x + y] = l; }
  const both = q.match(/(?<![A-Za-z])([A-Z])([A-Z])\s*=\s*([A-Z])([A-Z])\s*=\s*\d/);
  if (both) {
    const key = (a, b) => [[X, Y], [Y, Z], [Z, X]].map(([x, y]) => x + y).find(n => is(n, a, b));
    const one = key(both[1], both[2]), other = key(both[3], both[4]);
    if (!one || !other || one === other || !lengths[other] || lengths[one]) return unclear();
    lengths[one] = lengths[other];
  }
  let A = X, B = Y, C = Z;
  const sides = Object.entries(lengths);
  if (sides.length) {
    if (sides.length !== 3 || box.s || box.w) return tooMany();
    const odd = sides.find(([, l]) => sides.filter(([, m]) => Math.abs(m.x - l.x) < 1e-9).length === 1);
    if (!odd) return beyond();
    [B, C] = odd[0];
    A = [...named].find(c => c !== B && c !== C);
    box.w = odd[1]; box.s = sides.find(([n]) => n !== odd[0])[1];
  }
  if (!box.s || !box.w) return missing();
  const at = q.match(/(?<![A-Za-z])([A-Z])\s+(?:is\s+)?(?:the\s+|its\s+)?centroid|centroid\s+(?:is\s+)?([A-Z])(?![A-Za-z])/);
  const [D] = spare([named], "D"), G = at ? at[1] || at[2] : spare([named + D], "G")[0];
  const TOP = "(?:(?:the\\s+)?(?:vertex|corner)\\s+opposite\\s+(?:to\\s+)?(?:the\\s+)?base|(?:the\\s+)?opposite\\s+(?:vertex|corner))", CEN = "(?:the\\s+)?centroid(?:\\s+[A-Z](?![A-Za-z]))?";
  const w = asks(q, [
    ["ag", new RegExp(`(?:the\\s+)?distance\\s+(?:between\\s+${TOP}\\s+and\\s+${CEN}|between\\s+${CEN}\\s+and\\s+${TOP}|(?:of\\s+)?${CEN}\\s+from\\s+${TOP}|(?:of\\s+)?${TOP}\\s+from\\s+${CEN}|from\\s+${TOP}\\s+to\\s+${CEN})`, "i")],
    ["gd", new RegExp(`(?:the\\s+)?distance\\s+(?:of\\s+${CEN}\\s+from|between\\s+${CEN}\\s+and|between\\s+(?:the\\s+)?base\\s+and\\s+(?=${CEN}))\\s*(?:the\\s+)?(?:base)?(?:\\s+[A-Z]{2}\\b)?`, "i")],
    ["seg", SEG], ["noise", /Δ\s*[A-Z]{3}|\btriangle\b/i]]);
  if (!w || !w.length) return unclear();
  const keys = new Set(w.filter(f => f.key !== "noise").map(f => f.key !== "seg" ? f.key : is(f.g[0], A, G) ? "ag" : is(f.g[0], G, D) ? "gd" : "?"));
  if (keys.size !== 1 || keys.has("?")) return beyond();
  return { id: "iso-centroid", values: Object.assign(numbers(box), { find: [...keys][0], a: A, b: B, c: C, d: D, g: G }) };
}

/* ---------- rhombus ---------- */
function rhombus(q) {
  if (!q.has(/rhombus/i)) return null;
  if (q.has(/∠|\bangles?\b|°/i) || symbolic(q)) return beyond();
  let names = lettersOf(q, "rhombus");
  const [A, B, C, D] = names, box = {};
  q.take(new RegExp(`diagonals(?:\\s+of\\s+(?:a\\s+|the\\s+)?rhombus(?:\\s+[A-Z]{4})?)?\\s*(?:are\\s+|measure\\s+|of\\s+lengths?\\s+|=\\s*)?${two}`, "i"), m => { put(q, box, "p", value(m[1])); put(q, box, "q", value(m[2])); });
  put(q, box, "s", q.stated("(?<![A-Za-z])side\\s*(?:of\\s+(?:the\\s+|a\\s+)?rhombus\\s*(?:[A-Z]{4}\\s*)?)?(?:is|=|of)?\\s*V", "rhombus\\s*(?:[A-Z]{4}\\s*)?(?:of|with|having)\\s+side\\s*V"));
  put(q, box, "per", q.stated("perimeter\\s*(?:of\\s+(?:the\\s+|a\\s+|its\\s+)?rhombus\\s*(?:[A-Z]{4}\\s*)?)?(?:is|=|of)?\\s*V"));
  put(q, box, "p", q.stated("(?:one\\s+(?:of\\s+(?:its\\s+|the\\s+)?)?)?diagonals?(?:\\s+of\\s+(?:a\\s+|the\\s+)?rhombus(?:\\s+[A-Z]{4})?)?\\s*(?:is|=|of(?:\\s+length)?|measures)\\s*V"));
  for (const [x, y] of [[A, B], [B, C], [C, D], [D, A]]) put(q, box, "s", q.seg(x, y));
  const ac = q.seg(A, C), bd = q.seg(B, D);
  put(q, box, "p", ac);
  if (bd) {
    if (box.p) put(q, box, "q", bd);
    else { put(q, box, "p", bd); names = B + C + D + A; }
  }
  const w = asks(q, [["diag", /(?:length\s+of\s+)?(?:the\s+|its\s+)?(?:other\s+|second\s+)?diagonal(?:\s+[A-Z]{2}\b)?/i], ["side", /(?:length\s+of\s+)?(?:the\s+|its\s+|each\s+|a\s+)?side/i], ["per", /perimeter/i], ["area", /area/i], ["seg", SEG], ["noise", /(?:of\s+)?(?:a\s+|the\s+)?rhombus(?:\s+[A-Z]{4}\b)?|□\s*[A-Z]{4}|\b(?:whose|with|having)\b/i]]);
  if (!w || !w.length) return unclear();
  const keys = new Set(w.map(f => f.key !== "seg" ? f.key : [[A, B], [B, C], [C, D], [D, A]].some(([x, y]) => is(f.g[0], x, y)) ? "side" : is(f.g[0], A, C) || is(f.g[0], B, D) ? "diag" : "?"));
  if (keys.has("?")) return beyond();
  const extra = extraOf(keys);
  if (box.p && box.q) {
    if (box.s || box.per) return tooMany();
    if (keys.has("diag")) return unclear();
    return { id: "rhombus", values: Object.assign(numbers({ p: box.p, q: box.q }), { find: "side", extra, abcd: names }) };
  }
  if (!box.p || !(box.s || box.per)) return missing();
  if (box.s && box.per) return tooMany();
  if (!keys.has("diag") && !keys.has("area")) return unclear();
  const from = box.s ? "side" : "per";
  return { id: "rhombus", values: Object.assign(numbers({ p: box.p, s: box.s, per: box.per }), { find: "diag", from, extra, abcd: names }) };
}

/* ---------- diagonal of a rectangle or a square ---------- */
function diagonal(q) {
  if (!q.has(/\b(?:rectangle|rectangular|square\b(?!\s*(?:of|root)))/i) || !q.has(/diagonal/i) || q.has(/rhombus|parallelogram|trapezium/i)) return null;
  if (q.has(/∠|\bangles?\b|°/i) || symbolic(q)) return beyond();
  const square = !q.has(/rectang/i);
  if (!square && q.has(/\bsquare\s+(?:[A-Z]{4}|of\s+side)/)) return beyond();
  let names = lettersOf(q, "rectangle|square");
  const [A, B, C, D] = names, box = {};
  put(q, box, "d", q.stated("diagonal\\s*(?:of\\s+(?:the\\s+|a\\s+|its\\s+)?(?:rectangle|square)\\s*(?:[A-Z]{4}\\s*)?)?(?:is|=|of(?:\\s+length)?|measures|measuring)?\\s*V"));
  put(q, box, "d", q.seg(A, C)); put(q, box, "d", q.seg(B, D));
  if (square) {
    put(q, box, "a", q.stated("(?<![A-Za-z])side\\s*(?:of\\s+(?:the\\s+|a\\s+)?square\\s*(?:[A-Z]{4}\\s*)?)?(?:is|=|of)?\\s*V", "square\\s*(?:[A-Z]{4}\\s*)?(?:of|with|having)\\s+side\\s*V"));
    for (const [x, y] of [[A, B], [B, C], [C, D], [D, A]]) put(q, box, "a", q.seg(x, y));
  } else {
    const pair = (m) => { put(q, box, "l", value(m[1])); put(q, box, "b", value(m[2])); };
    q.take(new RegExp(`length\\s+and\\s+(?:the\\s+)?(?:breadth|width)[^0-9√.]{0,40}?${two}`, "i"), pair);
    q.take(new RegExp(`(?:adjacent\\s+)?sides(?:\\s+of\\s+lengths?)?\\s*(?:are\\s+|=\\s*|of\\s+)?${two}`, "i"), pair);
    put(q, box, "l", q.stated("length\\s*(?:of\\s+(?:the\\s+|a\\s+)?rectangle\\s*(?:[A-Z]{4}\\s*)?)?(?:is|=|of)\\s*V", "one\\s+side\\s*(?:is|=|of)?\\s*V"));
    put(q, box, "b", q.stated("(?:breadth|width)\\s*(?:is|=|of)?\\s*V"));
    put(q, box, "l", q.seg(B, C)); put(q, box, "l", q.seg(D, A));
    put(q, box, "b", q.seg(A, B)); put(q, box, "b", q.seg(C, D));
  }
  let area = null;
  if (!square) q.take(new RegExp(`area\\s*(?:of\\s+(?:the\\s+|a\\s+)?rectangle\\s*(?:[A-Z]{4}\\s*)?)?(?:is|=|of)\\s*(${V})\\s*(?:sq\\.?\\s*(?:units?|cm|m)\\b\\.?|(?:cm|m)\\s*\\^\\s*2|(?:cm|m)\\s+sq(?:uare)?\\b\\.?)?`, "i"), m => { area = value(m[1]); });
  const w = asks(q, [
    ["diag", /(?:length\s+of\s+)?(?:a\s+|the\s+|its\s+|each\s+)?diagonal(?:\s+(?!of)[A-Z]{2}\b)?/i],
    ["per", /perimeter/i], ["area", /area/i],
    ["b", /(?:its\s+|the\s+)?(?:breadth|width)/i],
    ["side", /(?:length\s+of\s+)?(?:its\s+|the\s+|each\s+|a\s+)?(?:other\s+)?side/i],
    ["noise", /(?:of\s+)?(?:a\s+|the\s+)?(?:rectangle|square)(?:\s+[A-Z]{4}\b)?|□\s*[A-Z]{4}|\b(?:whose|with|having|if|diagonal)\b/i],
    ["seg", SEG]]);
  if (!w || !w.length) return unclear();
  const sides = [[A, B], [B, C], [C, D], [D, A]];
  const keys = new Set(w.map(f => f.key !== "seg" ? f.key : sides.some(([x, y]) => is(f.g[0], x, y)) ? (square ? "side" : is(f.g[0], A, B) || is(f.g[0], C, D) ? "b" : "l") : is(f.g[0], A, C) || is(f.g[0], B, D) ? "diag" : "?"));
  if (keys.has("?")) return beyond();
  const extra = extraOf(keys), wantsSide = ["side", "b", "l"].some(k => keys.has(k));
  if (square) {
    if (box.a && box.d) return tooMany();
    if (!box.a && !box.d) return missing();
    if (box.a ? wantsSide : keys.has("diag")) return unclear();
    return { id: "diagonal", values: Object.assign(numbers(box), { shape: "square", find: box.a ? "diag" : "side", extra, abcd: names }) };
  }
  if (area) {
    if (box.d || (box.l && box.b)) return tooMany();
    if (!(box.l || box.b)) return missing();
    if (keys.size !== 1 || !keys.has("diag")) return beyond();
    if (box.b) { names = C + B + A + D; box.l = box.b; delete box.b; }
    return { id: "diagonal", values: Object.assign(numbers({ l: box.l, s: area }), { shape: "rect", find: "area", extra: "none", abcd: names }) };
  }
  if (box.l && box.b) {
    if (box.d) return tooMany();
    if (wantsSide) return unclear();
    return { id: "diagonal", values: Object.assign(numbers(box), { shape: "rect", find: "diag", extra, abcd: names }) };
  }
  if (!box.d || !(box.l || box.b)) return missing();
  if (keys.has("diag") || (keys.has("b") && box.b)) return unclear();
  /* the solver takes the known side as BC: turn the letters round if it is AB */
  if (box.b) { names = C + B + A + D; box.l = box.b; delete box.b; }
  return { id: "diagonal", values: Object.assign(numbers(box), { shape: "rect", find: "side", extra, abcd: names }) };
}

/* ---------- equilateral triangle ---------- */
function equilateral(q) {
  if (!q.has(/equilateral/i) || !q.has(/altitude|height/i)) return null;
  if (q.has(/median|centroid|circle|point|∠|\bangles?\b|°/i) || symbolic(q)) return beyond();
  const tri = q.match(TRI), names = tri ? tri[1] : "ABC";
  if (new Set(names).size !== 3) return unclear();
  const [A, B, C] = names, D = spare([names], "D")[0], box = {};
  const WHAT = "(?:equilateral\\s+)?(?:triangle|Δ\\s*[A-Z]{3})";
  put(q, box, "h", q.stated(`(?:altitude|height)\\s*(?:[A-Z]{2}\\s*)?(?:of\\s+(?:the\\s+|an\\s+)?${WHAT}\\s*)?(?:is|=|of)\\s*V`));
  put(q, box, "a", q.stated(`(?<![A-Za-z])side\\s*(?:of\\s+(?:the\\s+|an\\s+)?${WHAT}\\s*)?(?:is|=|of)?\\s*V`, `${WHAT}\\s*(?:of|with|having)\\s+(?:a\\s+|each\\s+)?side\\s*V`));
  for (const [x, y] of [[A, B], [B, C], [C, A]]) put(q, box, "a", q.seg(x, y));
  put(q, box, "h", q.seg(A, D));
  const w = asks(q, [
    ["alt", /(?:length\s+of\s+)?(?:its\s+|the\s+|an\s+|each\s+)?(?:altitude|height)(?:\s+[A-Z]{2}\b)?/i],
    ["side", /(?:length\s+of\s+)?(?:its\s+|the\s+|a\s+|each\s+)?side/i], ["per", /perimeter/i], ["area", /area/i],
    ["noise", /(?:of\s+)?(?:an\s+|the\s+)?equilateral(?:\s+(?:triangle|Δ))?(?:\s*[A-Z]{3}\b)?|Δ\s*[A-Z]{3}|\b(?:whose|with|having|triangle)\b/i], ["seg", SEG]]);
  if (!w || !w.length) return unclear();
  const keys = new Set(w.map(f => f.key !== "seg" ? f.key : is(f.g[0], A, D) ? "alt" : [[A, B], [B, C], [C, A]].some(([x, y]) => is(f.g[0], x, y)) ? "side" : "?"));
  if (keys.has("?")) return beyond();
  if (box.a && box.h) return tooMany();
  if (!box.a && !box.h) return missing();
  if (box.a ? keys.has("side") : keys.has("alt")) return unclear();
  return { id: "equilateral", values: Object.assign(numbers(box), { find: box.a ? "alt" : "side", extra: extraOf(keys), abc: names, d: D }) };
}

/* the corner with the right angle, from "∠ABC = 90°", "∠B = 90°" or "right angled at B" */
function rightCorner(q) {
  const at = q.match(/right[\s-]*angle(?:d)?\s+at\s+(?:the\s+)?(?:vertex\s+|point\s+)?([A-Z])(?![A-Za-z])/i);
  let corner = at ? at[1] : null, ends = null;
  for (const a of q.angles) {
    if (a.expr || a.x !== 90) continue;
    const c = a.name.length === 3 ? a.name[1] : a.name.length === 1 ? a.name : null;
    if (!c || (corner && corner !== c)) return { bad: true };
    corner = c; a.ok = true;
    if (a.name.length === 3) ends = a.name[0] + a.name[2];
  }
  return { corner, ends };
}

/* ---------- the altitude on the hypotenuse ---------- */
function altitude(q) {
  if (!q.has(/⊥|⟂|perpendicular|altitude/i) || !q.has(/hypotenuse|right|∠\s*[A-Z]{1,3}\s*=\s*90/i)) return null;
  if (q.has(/equilateral|median|circle|tangent|chord|rhombus|rectangle|square|ladder|isosceles/i)) return null;
  if (symbolic(q) || q.angles.some(a => a.expr || a.x !== 90)) return beyond();
  const r = rightCorner(q);
  if (r.bad) return unclear();
  const tri = q.match(TRI);
  const perp = q.match(/(?<![A-Za-z])([A-Z])([A-Z])\s*(?:⊥|⟂|(?:is\s+)?(?:drawn\s+)?perpendicular\s+(?:to|on)|is\s+(?:the\s+|an\s+)?altitude\s+(?:to|on|drawn\s+to))\s*(?:the\s+)?(?:hypotenuse\s+|base\s+)?([A-Z])([A-Z])(?![A-Za-z])/);
  let B = r.corner, A = null, C = null, D = null;
  if (perp) {
    let down = perp[1] + perp[2], on = perp[3] + perp[4];
    if (B && !down.includes(B)) [down, on] = [on, down];
    if (!B) B = down[0];
    if (!down.includes(B) || on.includes(B)) return unclear();
    D = down[0] === B ? down[1] : down[0];
    [A, C] = on;
    if (r.ends && !same(r.ends, on)) return unclear();
  } else if (B || tri || q.has(/[A-Z]{2}\s*(?:⊥|⟂)|perpendicular\s+[A-Z]{2}/)) {
    return unsure(T`Name the altitude and the hypotenuse, for example "seg BD ⊥ hypotenuse AC".`);
  }
  [A, B, C, D] = [A, B, C, D].every(Boolean) ? [A, B, C, D] : ["A", "B", "C", "D"];
  if (new Set([A, B, C, D]).size !== 4 || (tri && !same(tri[1], A + B + C))) return unclear();
  const box = {};
  q.take(new RegExp(`(?:parts|segments)(?:\\s+of)?(?:\\s+lengths?)?\\s*${two}`, "i"), m => { put(q, box, "ad", value(m[1])); put(q, box, "dc", value(m[2])); });
  put(q, box, "bd", q.stated("altitude\\s*(?:[A-Z]{2}\\s*)?(?:is|=|of)\\s*V"));
  put(q, box, "ad", q.seg(A, D)); put(q, box, "dc", q.seg(D, C)); put(q, box, "bd", q.seg(B, D));
  const w = asks(q, [
    ["bd", /(?:length\s+of\s+)?(?:the\s+)?altitude(?:\s+(?!on|to)[A-Z]{2}\b)?(?:\s+(?:on|to)\s+(?:the\s+)?hypotenuse)?/i],
    ["ac", /(?:length\s+of\s+)?(?:the\s+)?hypotenuse(?:\s+[A-Z]{2}\b)?/i],
    ["noise", /Δ\s*[A-Z]{3}/i], ["seg", SEG]]);
  if (!w || !w.length) return unclear();
  const nameOf = s => is(s, B, D) ? "bd" : is(s, A, D) ? "ad" : is(s, D, C) ? "dc" : is(s, A, C) ? "ac" : is(s, A, B) ? "ab" : is(s, B, C) ? "bc" : "?";
  const keys = new Set(w.map(f => f.key !== "seg" ? f.key : nameOf(f.g[0])));
  if (keys.has("?") || [...keys].some(k => box[k])) return beyond();
  const names = { a: A, b: B, c: C, d: D };
  const extra = () => {
    const legs = keys.has("ab") || keys.has("bc"), whole = keys.has("ac");
    return legs && whole ? "all" : legs ? "legs" : whole ? "whole" : "none";
  };
  if (box.ad && box.dc) {
    if (box.bd) return tooMany();
    if (keys.has("ad") || keys.has("dc")) return unclear();
    return { id: "geo-mean", values: Object.assign(numbers({ p: box.ad, q: box.dc }), names, { given: "parts", extra: extra() }) };
  }
  if (!box.bd || !(box.ad || box.dc)) return missing();
  /* the solver takes the known part as AD: the ends of the hypotenuse swap if it is DC */
  if (box.dc) { names.a = C; names.c = A; }
  return { id: "geo-mean", values: Object.assign(numbers({ p: box.ad || box.dc, h: box.bd }), names, { given: "alt", extra: extra() }) };
}

/* ---------- the median and Apollonius theorem ---------- */
function median(q) {
  if (!q.has(/median|mid[\s-]?point/i) || !q.has(/Δ|triangle/i)) return null;
  if (q.has(/∠|\bangles?\b|°|circle|tangent|parallel|centroid|rectangle|rhombus|⊥|perpendicular|altitude|equilateral/i)) return null;
  if (symbolic(q)) return beyond();
  const tri = q.match(TRI);
  const mm = q.match(/(?<![A-Za-z])([A-Z])\s+is\s+(?:the\s+|a\s+)?mid[\s-]?point\s+of\s+(?:the\s+)?(?:base\s+)?([A-Z])([A-Z])(?![A-Za-z])/i) || q.match(/mid[\s-]?point\s+([A-Z])\s+of\s+(?:the\s+)?(?:base\s+)?([A-Z])([A-Z])(?![A-Za-z])/i);
  const med = q.match(/(?<![A-Za-z])([A-Z])([A-Z])\s+is\s+(?:a\s+|the\s+|its\s+)?median/i) || q.match(/median\s+([A-Z])([A-Z])(?![A-Za-z])/i);
  const from = q.match(/median\s+(?:drawn\s+)?from\s+(?:the\s+)?(?:point\s+|vertex\s+)?([A-Z])\s+(?:to|on)\s+(?:the\s+)?([A-Z])([A-Z])(?![A-Za-z])/i);
  const rest = x => tri && tri[1].includes(x) ? [...tri[1]].filter(c => c !== x) : null;
  let A, B, C, M;
  if (mm) {
    [M, B, C] = mm.slice(1);
    A = med && med[2] === M ? med[1] : tri ? [...tri[1]].find(c => c !== B && c !== C) : null;
  } else if (from) {
    [A, B, C] = from.slice(1);
    M = med && med[1] === A ? med[2] : spare([A, B, C], "M")[0];
  } else if (med) {
    [A, M] = med.slice(1);
    [B, C] = rest(A) || [];
  }
  if (!A || !B || !C || !M || new Set([A, B, C, M]).size !== 4 || (tri && !same(tri[1], A + B + C))) return unsure(T`Name the triangle and its median, for example "In ΔABC, AM is a median".`);
  const box = {};
  q.take(new RegExp(`([A-Z]{2})\\^2\\s*\\+\\s*([A-Z]{2})\\^2\\s*(?:=|is)\\s*(${V})(?:\\s*(?:sq\\.?\\s*)?(?:cm|mm|m)(?:\\^2)?)?`), m => {
    if (![[m[1], m[2]], [m[2], m[1]]].some(([x, y]) => is(x, A, B) && is(y, A, C))) return false;
    put(q, box, "s", value(m[3]));
  });
  put(q, box, "am", q.stated("median\\s*(?:[A-Z]{2}\\s*)?(?:is|=|of(?:\\s+length)?)\\s*V"));
  put(q, box, "ab", q.seg(A, B)); put(q, box, "ac", q.seg(A, C)); put(q, box, "bc", q.seg(B, C)); put(q, box, "am", q.seg(A, M));
  const w = asks(q, [
    ["am", /(?:length\s+of\s+)?(?:the\s+)?median(?:\s+(?!drawn|from)[A-Z]{2}\b)?(?:\s+(?:drawn\s+)?from\s+(?:point\s+|vertex\s+)?[A-Z]\s+(?:to|on)\s+[A-Z]{2}\b)?/i],
    ["noise", /Δ\s*[A-Z]{3}/i], ["seg", SEG]]);
  if (!w || !w.length) return unclear();
  const nameOf = s => is(s, A, M) ? "am" : is(s, B, C) ? "bc" : is(s, A, C) ? "ac" : is(s, A, B) ? "ab" : "?";
  const keys = new Set(w.map(f => f.key !== "seg" ? f.key : nameOf(f.g[0])));
  if (keys.size !== 1 || keys.has("?")) return beyond();
  const lost = [...keys][0], known = Object.keys(box);
  if (box[lost]) return unclear();
  const names = { a: A, b: B, c: C, m: M };
  const out = (find, map) => ({ id: "apollonius", values: Object.assign(numbers(map), names, { find }) });
  if (box.s) {
    if (known.length === 2 && box.bc && lost === "am") return out("amsum", { s: box.s, bc: box.bc });
    if (known.length === 2 && box.am && lost === "bc") return out("bcsum", { s: box.s, am: box.am });
    return missing();
  }
  if (known.length !== 3) return known.length < 3 ? missing() : tooMany();
  if (lost === "am") return out("am", box);
  if (lost === "bc") return out("bc", box);
  if (lost === "ac") return out("side", box);
  /* the side asked for is AB: the second and third corners change places */
  names.b = C; names.c = B;
  return out("side", { ab: box.ac, bc: box.bc, am: box.am });
}

/* ---------- is it right angled / a triplet ---------- */
function check(q) {
  const triplet = q.has(/triplet/i);
  if (!triplet && !q.has(/(?:\b(?:is|are|does|do|will|whether|can)\b[^.?]{0,80}|\bform\s+(?:a\s+|the\s+)?(?:sides\s+of\s+a\s+)?)right[\s-]*(?:angled\s+)?(?:triangle|Δ)|which\s+angle\s+is/i)) return null;
  if (q.angles.length || q.has(/which\s+of|circle|ladder|median/i)) return null;
  if (symbolic(q)) return beyond();
  q.take(/which\s+angle[^.?0-9]{0,30}90\s*°?/i, () => {});
  const triples = [], grab = m => { triples.push(m.slice(1, 4).map(value)); };
  q.take(new RegExp(`\\(\\s*(${V})\\s*,\\s*(${V})\\s*,\\s*(${V})\\s*\\)`), grab);
  q.take(new RegExp(`(?:sides?\\s*(?:of\\s+(?:a\\s+triangle\\s+)?(?:lengths?\\s+)?)?(?:are\\s+)?|lengths?\\s+)(${V})${U}\\s*,\\s*(${V})${U}\\s*(?:,|and|&)\\s*(${V})${U}`, "i"), grab);
  /* "Do 7, 24 and 25 form a Pythagorean triplet?" */
  if (!triples.length && triplet) q.take(new RegExp(`(?<![A-Za-z√\\d.])(${V})${U}\\s*,\\s*(${V})${U}\\s*(?:,|and|&)\\s*(${V})${U}`, "i"), grab);
  const tri = q.match(TRI), names = tri && new Set(tri[1]).size === 3 ? tri[1] : "ABC";
  const [A, B, C] = names;
  if (!triples.length) {
    const sides = [q.seg(A, B), q.seg(B, C), q.seg(C, A)];
    if (sides.every(Boolean)) triples.push(sides);
  }
  if (triples.length !== 1) return triples.length ? beyond() : missing();
  if (q.targets && !/angle|reason|right|triplet/i.test(q.targets)) return beyond();
  const [x, y, z] = triples[0];
  return { id: "pyth-check", values: Object.assign(numbers({ x, y, z }), { mode: triplet ? "triplet" : "triangle", abc: names }) };
}

/* ---------- 30°-60°-90° and 45°-45°-90° ---------- */
function special(q) {
  const deg = q.angles.map(a => a.x);
  /* "AB = BC" with the right angle between them: the other two angles are 45° */
  const legs = q.match(/(?<![A-Za-z√])([A-Z])([A-Z])\s*=\s*([A-Z])([A-Z])(?![A-Za-z])(?!\s*[\d√^=])/);
  const between = legs && q.angles.some(a => a.x === 90 && !a.expr && (c => c && [legs[1], legs[2]].includes(c) && [legs[3], legs[4]].includes(c))(a.name.length === 3 ? a.name[1] : a.name));
  if (!between && !deg.some(x => x === 30 || x === 45 || x === 60)) return null;
  if (q.angles.some(a => a.expr || ![30, 45, 60, 90].includes(a.x))) return null;
  if (q.has(/circle|tangent|chord|arc\b|cyclic|quadrilateral|rhombus|rectangle|square|parallel|median|bisector|ladder|⊥|perpendicular|altitude|area|perimeter/i)) return null;
  if (symbolic(q)) return beyond();
  /* "AB = BC, ∠ABC = 90°" names the triangle by its angle */
  const named = between && q.angles.find(a => a.x === 90 && a.name.length === 3);
  const tri = q.match(TRI) || (named && [null, named.name]);
  if (!tri || new Set(tri[1]).size !== 3) return missing();
  const names = tri[1], at = {};
  for (const a of q.angles) {
    const c = a.name.length === 1 && names.includes(a.name) ? a.name : a.name.length === 3 && same(a.name, names) ? a.name[1] : null;
    if (!c || (at[c] && at[c] !== a.x)) return unclear();
    at[c] = a.x; a.ok = true;
  }
  if (between) {
    const corner90 = [...names].find(c => at[c] === 90);
    if (!corner90 || ![legs[1] + legs[2], legs[3] + legs[4]].every(x => x.includes(corner90) && [...x].every(c => names.includes(c)))) return unclear();
    for (const c of names) if (c !== corner90) { if (at[c] && at[c] !== 45) return unsure(T`The angles of this triangle do not add up to 180°. Check the question.`); at[c] = 45; }
    q.take(/(?<![A-Za-z√])[A-Z]{2}\s*=\s*[A-Z]{2}(?![A-Za-z])(?!\s*[\d√^=])/, () => {});
  }
  const free = [...names].filter(c => !at[c]), sum = Object.values(at).reduce((s, x) => s + x, 0);
  if (free.length > 1) return missing();
  if (free.length) at[free[0]] = 180 - sum;
  const got = [...names].map(c => at[c]).sort((a, b) => a - b).join();
  if (got !== "30,60,90" && got !== "45,45,90") return unsure(T`The angles of this triangle do not add up to 180°. Check the question.`);
  const corner = x => [...names].find(c => at[c] === x);
  const B = corner(90), box = {};
  const sides = [[names[0], names[1]], [names[1], names[2]], [names[2], names[0]]];
  const given = sides.map(([x, y]) => ({ x, y, v: q.seg(x, y) })).filter(s => s.v);
  const hypotenuse = q.stated("hypotenuse\\s*(?:is|=|of)?\\s*V");
  const others = [...names].filter(c => c !== B);
  if (hypotenuse) given.push({ x: others[0], y: others[1], v: hypotenuse });
  if (given.length !== 1) return given.length ? tooMany() : missing();
  const side = given[0];
  const w = asks(q, [
    ["rest", /(?:the\s+)?(?:remaining|other)\s+(?:two\s+)?sides?/i],
    ["noise", /Δ\s*[A-Z]{3}/i], ["seg", SEG]]);
  if (!w || !w.length) return unclear();
  for (const f of w) if (f.key === "seg" && (!sides.some(([x, y]) => is(f.g[0], x, y)) || is(f.g[0], side.x, side.y))) return beyond();
  box.x = side.v;
  if (got === "30,60,90") {
    const A = corner(30), C = corner(60);
    const which = is(side.x + side.y, A, C) ? "hyp" : is(side.x + side.y, B, C) ? "short" : "long";
    return { id: "angle-30", values: Object.assign(numbers(box), { given: which, abc: A + B + C }) };
  }
  let [A, C] = others;
  const leg = side.x === B || side.y === B;
  if (leg && (side.x === C || side.y === C)) [A, C] = [C, A];
  return { id: "angle-45", values: Object.assign(numbers(box), { given: leg ? "leg" : "hyp", abc: A + B + C }) };
}

/* ---------- a side of a right angled triangle ---------- */
function side(q) {
  if (q.has(/circle|tangent|chord|arc\b|cyclic|⌒|rhombus|rectang|square\b(?!\s*(?:of|root))|equilateral|median|mid[\s-]?point|altitude|⊥|perpendicular(?!\s+sides)|trapezium|parallelogram|quadrilateral|isosceles|area|perimeter|similar/i)) return null;
  if (q.angles.some(a => a.expr || a.x !== 90)) return null;
  const r = rightCorner(q);
  if (r.bad) return unclear();
  if (!r.corner && !q.has(/right[\s-]*(?:angled?\s+)?(?:triangle|Δ|angle)|right[\s-]*angled|hypotenuse/i)) return null;
  if (symbolic(q)) return beyond();
  const tri = q.match(TRI), box = {};
  const w = () => asks(q, [
    ["hyp", /(?:length\s+of\s+)?(?:the\s+|its\s+)?hypotenuse(?:\s+[A-Z]{2}\b)?/i],
    ["other", /(?:length\s+of\s+)?(?:the\s+|its\s+)?(?:other|third|remaining)\s+(?:side|leg)/i],
    ["base", /(?:length\s+of\s+)?(?:the\s+|its\s+)?base/i], ["height", /(?:the\s+|its\s+)?height/i],
    ["noise", /(?:of\s+)?(?:a\s+|the\s+|this\s+)?(?:given\s+)?right[\s-]*(?:angled\s+)?(?:triangle|Δ)(?:\s*[A-Z]{3}\b)?|Δ\s*[A-Z]{3}/i], ["seg", SEG]]);
  if (r.corner) {
    const B = r.corner;
    const ends = r.ends || (tri && tri[1].includes(B) ? tri[1].replace(B, "") : null);
    if (!ends || ends.length !== 2 || new Set(ends + B).size !== 3 || (tri && !same(tri[1], ends + B))) return unsure(T`Name the triangle, for example "In ΔABC, ∠B = 90°".`);
    const [A, C] = ends;
    put(q, box, "ab", q.seg(A, B)); put(q, box, "bc", q.seg(B, C)); put(q, box, "ac", q.seg(A, C));
    put(q, box, "ac", q.stated(HYPOTENUSE));
    const got = w();
    if (!got || !got.length) return unclear();
    const keys = new Set(got.map(f => f.key === "seg" ? is(f.g[0], A, B) ? "ab" : is(f.g[0], B, C) ? "bc" : is(f.g[0], A, C) ? "ac" : "?" : f.key === "hyp" ? "ac" : f.key === "other" ? ["ab", "bc", "ac"].find(k => !box[k]) : "?"));
    if (keys.size !== 1 || keys.has("?")) return beyond();
    const find = [...keys][0];
    /* all three sides given, and they cannot make that right angle: say the question is wrong, and why */
    if (Object.keys(box).length === 3) {
      const must = box.ab.x ** 2 + box.bc.x ** 2, has = box.ac.x ** 2, two = v => Math.round(v * 100) / 100;
      if (Math.abs(must - has) > 0.01 * has) return { status: "wrong", message: T`The three sides do not fit a right angle at ${B}: ${A + C}² should be ${two(must)}, but it is ${two(has)}.` };
    }
    if (box[find]) return unclear();
    if (Object.keys(box).length !== 2) return missing();
    return { id: "pyth-side", values: Object.assign(numbers(box), { story: "plain", find, abc: A + B + C }) };
  }
  if (tri || q.lengths.length) return unsure(T`Say which angle of the triangle is the right angle, for example "∠B = 90°".`);
  q.take(new RegExp(`(?:sides?\\s+(?:containing|making|forming|of)\\s+(?:the\\s+)?right\\s+angle|(?:other|remaining|perpendicular)\\s+(?:two\\s+)?sides|height\\s+and\\s+(?:the\\s+)?base|base\\s+and\\s+(?:the\\s+)?height|\\blegs)[^0-9√.]{0,45}?${two}`, "i"), m => { put(q, box, "ab", value(m[1])); put(q, box, "bc", value(m[2])); });
  put(q, box, "ac", q.stated(HYPOTENUSE));
  if (!(box.ab && box.bc)) {
    put(q, box, "bc", q.stated("(?<![A-Za-z])base\\s*(?:is|=|of)\\s*V"));
    put(q, box, "ab", q.stated("(?<![A-Za-z])height\\s*(?:is|=|of)\\s*V"));
    const one = q.stated("(?:one\\s+(?:of\\s+(?:the|its)\\s+)?(?:sides?|legs?)|(?:the\\s+)?other\\s+side)\\s*(?:is|=|of)\\s*V");
    if (one) put(q, box, box.ab ? "bc" : "ab", one);
  }
  const got = w();
  if (!got || !got.length) return unclear();
  const keys = new Set(got.map(f => f.key === "hyp" ? "ac" : f.key === "base" ? "bc" : f.key === "height" ? "ab" : f.key === "other" ? ["ab", "bc", "ac"].find(k => !box[k]) : "?"));
  if (keys.size !== 1 || keys.has("?")) return beyond();
  const find = [...keys][0];
  if (box[find]) return unclear();
  if (Object.keys(box).length !== 2) return missing();
  return { id: "pyth-side", values: Object.assign(numbers(box), { story: "plain", find }) };
}

/* ---------- several triplets, or one to be chosen ---------- */
const GROUP = /\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/;
const DATE = /(?<![\d\/])(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*(\d{2})(?![\d\/])/;
function triplets(q) {
  if (!q.has(/triplet/i)) return null;
  const pack = (ask, list, labels) => {
    const values = { ask, count: list.length, labels: labels ? labels.join("|") : "" };
    list.forEach((t, i) => ["x", "y", "z"].forEach((k, j) => { values[k + i] = t[j]; }));
    return { id: "triplet-list", values };
  };
  const whole = (re, text) => { const m = new RegExp(`^\\s*(?:${re.source})\\s*[.,;]?\\s*$`).exec(text); return m && m.slice(1).map(Number); };
  if (q.options) {
    const bare = q.options.map(o => whole(GROUP, o)), dated = q.options.map(o => whole(DATE, o));
    if (bare.every(Boolean)) { q.chosen = true; return pack("mcq", bare, q.options.map(o => o.replace(/[.,;]\s*$/, ""))); }
    if (dated.every(Boolean)) { q.chosen = true; return pack("dates", dated, q.options.map(o => o.replace(/[.,;]\s*$/, ""))); }
    return null;
  }
  const groups = (q.s.match(new RegExp(GROUP.source, "g")) || []).length;
  if (groups < 1 || (groups === 1 && !q.has(/which\s+of\s+the\s+following/i))) return null;
  const list = [];
  /* "(1)", "(ii)" before each triplet only number the list */
  q.take(/\(\s*(?:\d|[ivx]{1,4})\s*\)(?=\s*\()/, () => {});
  q.take(GROUP, m => { list.push(m.slice(1).map(Number)); });
  if (list.length > 6) return unsure(T`Ask at most six triplets at a time.`);
  return pack("all", list);
}

/* "give values to a and b and obtain Pythagorean triplets" */
function makeTriplet(q) {
  if (!q.has(/triplet/i)) return null;
  const given = q.s.match(/(?<![A-Za-z])a\s*=\s*(\d{1,2})\s*(?:,|and)\s*b\s*=\s*(\d{1,2})(?![\d.])/);
  const five = !given && q.has(/(?:different\s+)?values\s+(?:to|of|for)\s+a\s*(?:and|,)\s*b\b/i) && q.has(/(?<![A-Za-z\d])(?:5|five)\s+(?:different\s+)?pythagorean/i);
  if (!given && !five) return null;
  q.used.push([0, q.s.length]);
  return { id: "triplet-make", values: given ? { mode: "one", a: +given[1], b: +given[2] } : { mode: "five", a: 2, b: 1 } };
}

/* ---------- the hypotenuse from the sum of the squares ---------- */
function hypSum(q) {
  if (!q.has(/sum\s+of\s+(?:the\s+)?squares/i) || !q.has(/hypotenuse/i) || !q.has(/right/i)) return null;
  const s = q.stated("sum\\s+of\\s+(?:the\\s+)?squares\\s+of\\s+(?:the\\s+)?(?:two\\s+)?(?:remaining\\s+|other\\s+)?(?:two\\s+)?sides(?:\\s+(?:making|containing|forming)\\s+(?:the\\s+)?right\\s+angle)?(?:\\s+of\\s+(?:a\\s+|the\\s+)?right[\\s-]*angled\\s+triangle)?\\s*(?:is|=)\\s*V");
  if (!s) return null;
  const w = asks(q, [["hyp", /(?:length\s+of\s+)?(?:the\s+|its\s+)?hypotenuse/i], ["noise", /\b(?:what|then|length)\b/i]]);
  if (!w || !w.some(f => f.key === "hyp")) return unclear();
  return { id: "hyp-sum", values: numbers({ s }) };
}

/* ---------- an angle from the three sides ---------- */
function angleSides(q) {
  if (q.angles.length || !q.has(/∠/) || q.has(/median|altitude|circle|⊥|perpendicular|mid[\s-]?point|bisect|similar|parallel/i)) return null;
  const tri = q.match(TRI);
  if (!tri || new Set(tri[1]).size !== 3 || q.lengths.length !== 3) return null;
  const names = tri[1], [A, B, C] = names, box = { x: q.seg(A, B), y: q.seg(B, C), z: q.seg(C, A) };
  if (!box.x || !box.y || !box.z) return null;
  const w = asks(q, [["ang", /(?:measure\s+of\s+)?∠\s*([A-Z]{1,3})(?![A-Za-z])/], ["noise", /(?:of\s+)?Δ\s*[A-Z]{3}/i]]);
  if (!w) return unclear();
  const asked = w.filter(f => f.key === "ang");
  if (asked.length !== 1) return unclear();
  const name = asked[0].g[0], corner = name.length === 3 ? name[1] : name;
  if (name.length === 2 || !names.includes(corner) || [...name].some(c => !names.includes(c))) return unclear();
  return { id: "angle-sides", values: Object.assign(numbers(box), { at: String(names.indexOf(corner)), abc: names }) };
}

/* ---------- a side written as 2a or x ---------- */
function sideLetter(q) {
  const shape = q.has(/equilateral/i) && q.has(/height|altitude/i) ? "equi"
    : q.has(/isosceles/i) && q.has(/right/i) && q.has(/hypotenuse/i) ? "isoright"
    : q.has(/\bsquare\b/i) && q.has(/diagonal/i) && !q.has(/rectang|rhombus|sum\s+of/i) ? "square" : null;
  if (!shape || q.lengths.length || q.angles.some(a => a.expr || a.x !== 90)) return null;
  let found = null;
  for (const re of [
    /(?<![A-Za-z])side\s*(?:of\s+length\s+|of\s+|=\s*|is\s+)?(\d{1,3})\s*([abxys])(?![A-Za-z])/,
    /(?<![A-Za-z])side\s*(?:is\s+|=\s*|of\s+length\s+)()([abxys])(?![A-Za-z])(?!\s+[a-z]{2})/,
    /(?:triangle|square)\s+is\s+(\d{0,3})\s*([abxys])(?![A-Za-z])(?!\s+(?:square|right|rectangle|triangle|equilateral|isosceles))/]) {
    q.take(re, m => { if (found) return false; found = { k: m[1] ? +m[1] : 1, x: m[2] }; });
    if (found) break;
  }
  if (!found) return null;
  for (const a of q.angles) a.ok = true;
  const WANT = { equi: /(?:length\s+of\s+)?(?:its\s+|the\s+|an\s+)?(?:height|altitude)/i, isoright: /(?:length\s+of\s+)?(?:its\s+|the\s+)?hypotenuse/i, square: /(?:length\s+of\s+)?(?:its\s+|the\s+|a\s+)?diagonal/i };
  const w = asks(q, [["it", WANT[shape]], ["noise", /(?:of\s+)?(?:an?\s+|the\s+)?(?:(?:equilateral|isosceles\s+right(?:\s+angled)?|right\s+angled\s+isosceles)(?:\s+triangle)?|square)(?:\s+[A-Z]{3,4}\b)?|\b(?:having|with|whose|triangle|side)\b/i]]);
  if (!w || !w.some(f => f.key === "it")) return unclear();
  return { id: "side-letter", values: { shape, k: found.k, x: found.x } };
}

/* ---------- trapezium with diagonals perpendicular to the slant sides ---------- */
function trapezium(q) {
  if (!q.has(/trapezium/i) || !q.has(/⊥|perpendicular/i) || !q.has(/area|A\s*\(\s*□/i)) return null;
  const named = q.match(/(?:[Tt]rapezium|□)\s*([A-Z]{4})(?![A-Za-z])/);
  const name = named ? named[1] : "ABCD";
  if (new Set(name).size !== 4) return unclear();
  const [A, B, C, D] = name, pair = (s, x, y) => is(s, x, y);
  const par = q.match(/(?<![A-Za-z])([A-Z]{2})\s+parallel\s+to\s+([A-Z]{2})(?![A-Za-z])/);
  if (!par || !((pair(par[1], A, B) && pair(par[2], D, C)) || (pair(par[1], D, C) && pair(par[2], A, B)))) return beyond();
  const found = new Set();
  q.take(/(?<![A-Za-z])([A-Z]{2})\s*(?:⊥|is\s+perpendicular\s+to|perpendicular\s+to)\s*([A-Z]{2})(?![A-Za-z])/, m => {
    for (const [x, y] of [[m[1], m[2]], [m[2], m[1]]]) {
      if (pair(x, B, D) && pair(y, A, D)) found.add(1);
      if (pair(x, A, C) && pair(y, B, C)) found.add(2);
    }
  });
  if (found.size !== 2) return beyond();
  const ab = q.seg(A, B), ad = q.seg(A, D), bc = q.seg(B, C);
  if (!ab || !(ad || bc)) return missing();
  if (ad && bc && Math.abs(ad.x - bc.x) > 1e-9) return { status: "wrong", message: T`Such a trapezium cannot be drawn: with both diagonals perpendicular to the slant sides, ${A + D} and ${B + C} must be equal.` };
  const w = asks(q, [["area", /(?:the\s+)?area(?:\s+of\s+(?:the\s+)?(?:trapezium|□)(?:\s*[A-Z]{4})?)?|A\s*\(\s*□\s*[A-Z]{4}\s*\)/i], ["noise", /□\s*[A-Z]{4}|\btrapezium\b/i]]);
  if (!w || !w.some(f => f.key === "area")) return unclear();
  return { id: "trapezium-diag", values: Object.assign(numbers({ base: ab, leg: ad || bc }), { abcd: name }) };
}

R.RULES.push(...[Object.assign(makeTriplet, { proofs: true }), Object.assign(triplets, { proofs: true }), hypSum, angleSides, sideLetter, trapezium, parallelogram, equiPoint, isoCentroid, street, ladder, walk, rhombus, diagonal, equilateral, altitude, median, check, special, side]
  .map(rule => Object.assign(q => { figureName(q); return rule(q); }, { proofs: !!rule.proofs })));
})(this);
