/* Reading rules for the rest of the Circle chapter. These are tried before the older rules, so each one
   returns null unless the question clearly is its own kind. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const R = node ? require("./read.js") : g.SolveReader, T = (node ? require("../i18n.js") : g.I18N).T;
const { unsure, spare, numbers } = R;
const unclear = () => unsure(T`I cannot tell surely what this question asks me to find. Check the wording, or use Presets.`);
const missing = () => unsure(T`The question does not give enough to find what it asks, or I could not read all of it.`);
const beyond = () => ({ status: "unsupported", message: T`I cannot find all the parts this question asks for yet, so I have not solved it.` });
const SEG = /(?<![A-Za-z])([A-Z]{2})(?![A-Za-z])/, ARC = /⌒([A-Z]{2,3})/, ANG = /∠\s*([A-Z]{1,3})/;
const centreOf = q => { const m = q.match(/centre\s+(?:is\s+|at\s+|as\s+)?([A-Z])(?![A-Za-z])/) || q.match(/(?<![A-Za-z])([A-Z])\s+is\s+(?:the\s+)?centre/); return m ? m[1] : null; };
const other = (pair, x) => pair[0] === x ? pair[1] : pair[1] === x ? pair[0] : null;
const same = (s, x, y) => s === x + y || s === y + x;
const radiusOf = q => q.stated("radius\\s*(?:of\\s+(?:the|a|this)\\s+circle\\s*)?(?:with\\s+centre\\s+[A-Z]\\s*)?(?:is|=|of)?\\s*V", "(?:of|with|having)\\s+(?:a\\s+)?V\\s+radius", "(?<![A-Za-z])r\\s*=\\s*V");
const two = () => `(${R.V})${R.UNIT}\\s*(?:and|,|&)\\s*(${R.V})${R.UNIT}`;
function radii(q) {
  let out = null;
  for (const source of [`radii\\s*(?:of\\s+(?:the\\s+|these\\s+|two\\s+)*circles\\s*)?(?:are\\s+|of\\s+|=\\s*|measuring\\s+)?${two()}`, `radius\\s+(?:of\\s+)?${two()}`])
    q.take(new RegExp(source, "i"), m => { out = [R.value(m[1]), R.value(m[2])]; });
  return out;
}
/* every three-point line written P-A-B */
const triples = q => [...q.s.matchAll(/(?<![A-Za-z])([A-Z])\s*-\s*([A-Z])\s*-\s*([A-Z])(?![A-Za-z])/g)].map(m => m.slice(1));
const ok = list => list.forEach(x => { x.ok = true; });

/* ---------- one tangent with the radius to its contact ---------- */
function radiusTangent(q) {
  if (!q.has(/tangent/i) || q.has(/secant|chord|common\s+tangent|tangents|two\s+circles|circles\s+with|from\s+(?:a\s+|an\s+)?(?:external\s+|exterior\s+|outside\s+)?(?:point\b)/i)) return null;
  const at = q.match(/tangent(?:\s+segment|\s+line)?\s+(?:[A-Z]{2}\s+)?(?:at|touching\s+(?:the\s+circle\s+)?at)\s+(?:the\s+)?(?:point\s+)?([A-Z])(?![A-Za-z])/) || q.match(/touch(?:es|ing)\s+(?:the\s+circle\s+)?at\s+(?:the\s+)?(?:point\s+)?([A-Z])(?![A-Za-z])/) || q.match(/point\s+of\s+contact\s+(?:is\s+)?([A-Z])(?![A-Za-z])/);
  const line = q.match(/(?<![A-Za-z])([A-Z])([A-Z])\s+is\s+(?:a\s+|the\s+)?tangent/) || q.match(/tangent\s+(?:segment\s+|line\s+)?([A-Z])([A-Z])(?![A-Za-z])/);
  if (!at || !line) return null;
  const A = at[1], P = other([line[1], line[2]], A), O = centreOf(q);
  if (!P || !O || new Set([O, A, P]).size !== 3) return null;
  const box = { r: radiusOf(q) || q.seg(O, A), t: q.seg(A, P), d: q.seg(O, P) };
  const known = Object.keys(box).filter(k => box[k]);
  if (known.length !== 2) return null;
  const w = q.want([
    ["dist", /(?:the\s+)?distance\s+(?:of\s+(?:the\s+)?(?:point\s+|centre\s+)?[A-Z]\s+)?from\s+(?:the\s+)?(?:line|tangent)(?:\s+[A-Z]{2})?/i],
    ["ang", ANG], ["r", /radius(?:\s+of\s+(?:the\s+)?circle)?/i], ["t", /(?:length\s+of\s+)?(?:the\s+)?tangent(?:\s+segment)?/i], ["seg", SEG], ["why", /why/i]]);
  if (!w.clean || !w.found.length) return unclear();
  for (const f of w.all("ang")) {
    const n = f.g[0], fits = n.length === 1 ? [O, A, P].includes(n) : n.length === 3 && [...n].sort().join("") === [O, A, P].sort().join("");
    if (!fits) return beyond();
  }
  if (w.all("seg").some(f => !same(f.g[0], O, A) && !same(f.g[0], O, P) && !same(f.g[0], A, P))) return beyond();
  const given = !box.d ? "rt" : !box.t ? "rd" : "dt";
  return { id: "radius-tangent", values: Object.assign(numbers(box), { given, o: O, a: A, p: P }) };
}

/* ---------- two parallel tangents ---------- */
function parallelTangents(q) {
  if (!q.has(/parallel\s+tangents|tangents?\s+(?:which\s+)?(?:are\s+)?parallel\s+to\s+each\s+other/i) || !q.has(/distance/i)) return null;
  const r = radiusOf(q);
  if (!r) return missing();
  return { id: "parallel-tangents", values: numbers({ r }) };
}

/* ---------- common tangent of two touching circles ---------- */
function commonTangent(q) {
  if (!q.has(/common\s+tangent/i) || q.has(/how\s+many|number\s+of/i)) return null;
  if (!q.has(/externally/i) || q.has(/internally/i)) return beyond();
  const c = q.match(/centres\s+(?:are\s+)?([A-Z])\s*(?:and|,|&)\s*([A-Z])(?![A-Za-z])/);
  const e = q.match(/externally\s+(?:at|in)\s+(?:the\s+)?(?:point\s+)?([A-Z])(?![A-Za-z])/);
  const cd = q.match(/circles?\s+(?:at|in)\s+(?:the\s+)?(?:points?\s+)?([A-Z])\s+and\s+([A-Z])(?![A-Za-z])/) || q.match(/tangent\s+([A-Z])([A-Z])(?![A-Za-z])/);
  const [A, B] = c ? [c[1], c[2]] : ["A", "B"];
  const [C, D] = cd ? [cd[1], cd[2]] : spare([A, B, e ? e[1] : ""], "C", "D");
  const E = e ? e[1] : spare([A, B, C, D], "E")[0];
  const M = spare([A, B, C, D, E], "M")[0];
  if (new Set([A, B, C, D, E]).size !== 5) return unclear();
  const rr = radii(q);
  if (!rr) return missing();
  const w = q.want([["len", /(?:length\s+of\s+)?(?:the\s+)?common\s+tangent(?:\s+segment)?/i], ["seg", SEG]]);
  if (!w.clean || !w.found.length) return unclear();
  if (w.all("seg").some(f => !same(f.g[0], C, D))) return beyond();
  return { id: "common-tangent", values: Object.assign(numbers({ r1: rr[0], r2: rr[1] }), { a: A, b: B, c: C, d: D, e: E, m: M }) };
}

/* ---------- a line through the point of contact of two circles ---------- */
function touchLine(q) {
  if (!q.has(/circles/i) || !q.has(/touch/i) || !q.has(/line[^.]*?(?:through|passing)/i) || !q.angles.length) return null;
  if (q.has(/internally/i)) return beyond();
  const c = q.match(/centres\s+([A-Z])\s*(?:and|,|&)\s*([A-Z])(?![A-Za-z])/);
  const t = q.match(/touch(?:es|ing)?[^.]*?(?:at|in)\s+(?:the\s+)?(?:point\s+)?([A-Z])(?![A-Za-z])/);
  const ab = q.match(/circles\s+(?:at|in)\s+(?:the\s+)?(?:points?\s+)?([A-Z])\s+and\s+([A-Z])(?![A-Za-z])/);
  if (!c || !t || !ab) return null;
  let [P, Q] = [c[1], c[2]], [A, B] = [ab[1], ab[2]];
  const Rn = t[1];
  if (new Set([P, Q, Rn, A, B]).size !== 5) return unclear();
  if (q.angles.length !== 1 || q.angles[0].expr) return beyond();
  const a = q.angles[0], at = (name, centre, end) => name.length === 3 && ((name[1] === end && same(name[0] + name[2], centre, Rn)) || (name[1] === Rn && same(name[0] + name[2], centre, end)));
  if (at(a.name, Q, B)) { [P, Q] = [Q, P]; [A, B] = [B, A]; } else if (!at(a.name, P, A)) return beyond();
  a.ok = true;
  const w = q.want([["ang", ANG]]);
  if (!w.clean || !w.found.length) return unclear();
  if (w.found.some(f => !(f.g[0].length === 3 && f.g[0][1] === Q && same(f.g[0][0] + f.g[0][2], Rn, B)))) return beyond();
  return { id: "touch-line", values: Object.assign(numbers({ x: a }), { p: P, q: Q, r: Rn, a: A, b: B }) };
}

/* ---------- arcs that make the circle ---------- */
function arcSum(q) {
  if (q.arcs.length !== 1 || q.arcs[0].name.length !== 3 || q.angles.length !== 1 || q.angles[0].expr) return null;
  const C = centreOf(q), ang = q.angles[0], arc = q.arcs[0];
  if (!C || ang.name.length !== 3 || ang.name[1] !== C) return null;
  const ends = [ang.name[0], ang.name[2]], big = [arc.name[0], arc.name[2]], Fn = ends.find(x => big.includes(x));
  if (!Fn) return null;
  const E = other(ends, Fn), D = other(big, Fn), Gn = arc.name[1];
  if (!E || !D || new Set([C, D, E, Fn, Gn]).size !== 5) return null;
  const w = q.want([["arc", ARC]]);
  if (!w.clean || !w.found.length) return unclear();
  if (w.found.some(f => { const n = f.g[0]; return !(same(n, D, E) || (n.length === 3 && n[1] === E && same(n[0] + n[2], D, Fn))); })) return beyond();
  ang.ok = arc.ok = true;
  return { id: "arc-sum", values: Object.assign(numbers({ z: ang, y: arc }), { c: C, d: D, e: E, f: Fn, g: Gn }) };
}

/* ---------- a chord as long as the radius ---------- */
function chordRadius(q) {
  const m = q.match(/chord\s+([A-Z])([A-Z])\s+is\s+(?:equal\s+to|the\s+same\s+as|as\s+long\s+as)\s+(?:the\s+)?radius/) || q.match(/chord\s+([A-Z])([A-Z])\s*(?:=|≅)\s*(?:the\s+)?radius/);
  if (!m) return null;
  const O = centreOf(q) || "O", [A, B] = [m[1], m[2]];
  if (q.lengths.length || q.angles.length || q.arcs.length) return beyond();
  const w = q.want([["arc", ARC], ["ang", ANG]]);
  if (!w.clean || !w.found.length) return unclear();
  let C = null;
  for (const f of w.found) {
    const n = f.g[0];
    if (f.key === "arc" ? same(n, A, B) : n.length === 3 && n[1] === O && same(n[0] + n[2], A, B)) continue;
    const c = n.length === 3 && same(n[0] + n[2], A, B) ? n[1] : null;
    if (!c || c === O || (C && C !== c)) return beyond();
    C = c;
  }
  C = C || spare([O, A, B], "C")[0];
  return { id: "chord-radius", values: { o: O, ab: A + B, c: C } };
}

/* ---------- cyclic quadrilateral with two equal sides ---------- */
function cyclicIso(q) {
  if (!q.has(/cyclic/i)) return null;
  const eq = q.match(/(?<![A-Za-z])([A-Z]{2})\s*≅\s*(?:side\s+)?([A-Z]{2})(?![A-Za-z])/) || q.match(/(?<![A-Za-z])([A-Z]{2})\s*=\s*([A-Z]{2})(?![A-Za-z])/);
  const quad = q.match(/(?:□\s*)([A-Z]{4})(?![A-Za-z])/) || q.match(/(?<![A-Za-z])([A-Z]{4})\s+is\s+(?:a\s+)?cyclic/);
  if (!eq || !quad) return null;
  const names = quad[1], shared = [...eq[1]].find(c => eq[2].includes(c)), i = names.indexOf(shared);
  if (!shared || i < 0) return beyond();
  const Q = shared, P = names[(i + 3) % 4], Rn = names[(i + 1) % 4], Sn = names[(i + 2) % 4];
  if (!(same(eq[1], P, Q) && same(eq[2], Q, Rn)) && !(same(eq[2], P, Q) && same(eq[1], Q, Rn))) return beyond();
  if (q.angles.length !== 1 || q.angles[0].expr) return missing();
  const a = q.angles[0];
  if (!(a.name === Sn || (a.name.length === 3 && a.name[1] === Sn && same(a.name[0] + a.name[2], P, Rn)))) return beyond();
  a.ok = true;
  const w = q.want([["arc", ARC], ["ang", ANG]]);
  if (!w.clean || !w.found.length) return unclear();
  for (const f of w.found) {
    const n = f.g[0];
    const fine = f.key === "arc" ? (same(n, Q, Rn) || same(n, P, Q) || (n.length === 3 && n[1] === Q && same(n[0] + n[2], P, Rn))) : n === Q || (n.length === 3 && ((n[1] === Q && same(n[0] + n[2], P, Rn)) || (n[1] === Rn && same(n[0] + n[2], P, Q))));
    if (!fine) return beyond();
  }
  return { id: "cyclic-iso", values: Object.assign(numbers({ x: a }), { names: P + Q + Rn + Sn }) };
}

/* ---------- "how many tangents can be drawn from a point outside the circle" ---------- */
function tangentCount(q) {
  if (!q.has(/(?:how\s+many|(?:maximum\s+)?number\s+of)\s+(?:(?:the|distinct)\s+)?tangents?\b/i) || q.has(/common|construct|draw\s+tangents|radius|cm\b/i)) return null;
  const places = [["out", /outside|exterior|external/i], ["on", /(?:point|lies?)\s+on\s+(?:a|the|it)\b|\bon\s+the\s+circle/i], ["in", /inside|interior/i]].filter(([, re]) => q.has(re));
  if (places.length !== 1) return null;
  q.used.push([0, q.s.length]);
  return { id: "tangent-count", values: { at: places[0][0] } };
}

/* ---------- number of common tangents ---------- */
function commonCount(q) {
  if (!q.has(/(?:how\s+many|number\s+of)[^.?]*?common\s+tangents|(?:how\s+many|number\s+of)\s+tangents[^.?]*?common/i) && !(q.has(/common\s+tangents/i) && q.has(/how\s+many/i))) return null;
  const kinds = [["ext", /externally/i], ["int", /internally/i], ["cut", /intersect|two\s+points/i], ["sep", /disjoint|apart|do\s+not\s+(?:touch|intersect|meet)|non[- ]intersecting/i], ["in", /concentric|inside|one\s+within/i]].filter(([, re]) => q.has(re));
  if (kinds.length !== 1) return unsure(T`Say whether the circles touch externally or internally.`);
  return { id: "common-count", values: { kind: kinds[0][0] } };
}

/* ---------- circles through each other's centres ---------- */
function circlesThrough(q) {
  if (!q.has(/each\s+(?:circle\s+)?passes\s+through\s+the\s+centre\s+of\s+the\s+other|pass(?:es)?\s+through\s+each\s+other'?s\s+centres?/i)) return null;
  const c = q.match(/centres\s+([A-Z])\s*(?:and|,|&)\s*([A-Z])(?![A-Za-z])/), [A, B] = c ? [c[1], c[2]] : ["A", "B"];
  const d = q.stated("distance\\s+between\\s+(?:their\\s+|the\\s+|two\\s+)*centres?\\s*(?:is|=|of)\\s*V") || q.seg(A, B);
  if (!d) return missing();
  const w = q.want([["r", /radius(?:\s+of\s+(?:each|every|both|the)(?:\s+of\s+the)?(?:\s+circles?)?)?|radii(?:\s+of\s+(?:the\s+)?circles)?/i]]);
  if (!w.clean || !w.found.length) return unclear();
  return { id: "circles-through", values: Object.assign(numbers({ d }), { a: A, b: B }) };
}

/* ---------- a circle inside a parallelogram ---------- */
function circleParallelogram(q) {
  if (!q.has(/parallelogram/i) || !q.has(/circle/i) || !q.has(/touch(?:es|ing)?\s+(?:all\s+)?(?:the\s+)?(?:four\s+)?sides|circumscri/i)) return null;
  const n = q.match(/parallelogram\s+([A-Z]{4})(?![A-Za-z])/i) || q.match(/(?<![A-Za-z])([A-Z]{4})\s+is\s+(?:a\s+)?parallelogram/);
  const names = n ? n[1] : "ABCD", [A, B, C, D] = names;
  const pts = q.match(/points?\s+([A-Z])\s*,\s*([A-Z])\s*,\s*([A-Z])\s*(?:,|and|&)\s*([A-Z])(?![A-Za-z])/);
  const points = pts ? pts.slice(1).join("") : spare([names], "E", "F", "G", "H").join("");
  const E = points[0];
  if (new Set(names + points).size !== 8) return unclear();
  const ae = q.seg(A, E), eb = q.seg(E, B);
  const base = { names, points };
  if (!ae && !eb) {
    if (q.lengths.length) return beyond();
    if (!q.has(/rhombus|what\s+(?:type|kind)|type\s+of\s+(?:a\s+)?parallelogram|which\s+(?:type|kind)/i)) return beyond();
    if (q.has(/prove/i) && !q.has(/rhombus/i)) return beyond();
    return { id: "circle-parallelogram", values: Object.assign(base, { find: "type" }) };
  }
  if (!ae || !eb) return missing();
  const w = q.want([["seg", SEG]]);
  if (!w.clean || !w.found.length) return unclear();
  if (w.found.some(f => !same(f.g[0], A, D) && !same(f.g[0], B, C))) return beyond();
  return { id: "circle-parallelogram", values: Object.assign(numbers({ ae, eb }), base, { find: "side" }) };
}
circleParallelogram.proofs = true;

/* ---------- "twice ∠A is thrice ∠C" ---------- */
const TIMES = { twice: 2, double: 2, thrice: 3, "two times": 2, "three times": 3, "four times": 4, "five times": 5 };
function cyclicRatio(q) {
  if (!q.has(/cyclic/i)) return null;
  const W = "(twice|double|thrice|(?:two|three|four|five|\\d+)\\s+times|\\d+)\\s*(?:the\\s+)?(?:measure\\s+of\\s+)?m?∠\\s*([A-Z])(?![A-Za-z])";
  let found = null;
  q.take(new RegExp(`${W}\\s*(?:is|=|equals|is\\s+equal\\s+to)\\s*${W}`, "i"), m => {
    const n = w => TIMES[w.toLowerCase().replace(/\s+/g, " ")] || parseInt(w, 10);
    found = { m: n(m[1]), a: m[2], n: n(m[3]), c: m[4] };
  });
  if (!found) return null;
  const quad = q.match(/(?:□\s*|quadrilateral\s+)([A-Z]{4})(?![A-Za-z])/), names = quad ? quad[1] : "ABCD";
  const i = names.indexOf(found.a);
  if (i < 0 || names[(i + 2) % 4] !== found.c) return beyond();
  const turned = names.slice(i) + names.slice(0, i);
  const w = q.want([["ang", ANG], ["both", /(?:the\s+)?(?:measures?\s+of\s+)?(?:both|these)\s+angles/i]]);
  if (!w.clean || !w.found.length) return unclear();
  const asked = new Set(w.all("ang").map(f => f.g[0]));
  if ([...asked].some(x => x !== found.a && x !== found.c)) return beyond();
  const find = w.has("both") || asked.size === 2 ? "both" : asked.has(found.c) ? "c" : "a";
  return { id: "cyclic-ratio", values: { m: found.m, n: found.n, names: turned, find, text: {} } };
}

/* ---------- two equal arcs: what triangle ---------- */
function arcsTriangle(q) {
  if (!q.has(/type|kind|which|what/i) || !q.has(/Δ|triangle/i)) return null;
  const m = q.match(/⌒([A-Z])([A-Z])\s*=\s*(?:m)?⌒([A-Z])([A-Z])\s*=\s*\d/);
  if (!m) return null;
  const B = [m[1], m[2]].find(c => c === m[3] || c === m[4]);
  if (!B) return beyond();
  const A = other([m[1], m[2]], B), C = other([m[3], m[4]], B), arc = q.arcs.find(a => same(a.name, m[3], m[4]));
  if (!arc || q.arcs.length !== 1 || q.angles.length || q.lengths.length) return beyond();
  arc.ok = true;
  return { id: "arcs-triangle", values: Object.assign(numbers({ x: arc }), { a: A, b: B, c: C }) };
}

/* ---------- an angle standing on a diameter ---------- */
function diameterPoint(q) {
  if (!q.has(/diameter/i) || !q.has(/∠/) || q.lengths.length || q.arcs.length || q.angles.length) return null;
  const d = q.match(/(?<![A-Za-z])([A-Z]{2})\s+is\s+(?:a\s+|the\s+)?diameter/) || q.match(/diameter\s+([A-Z]{2})(?![A-Za-z])/);
  const y = q.match(/[Pp]oint\s+([A-Z])\s+(?:lies|is)/) || q.match(/(?<![A-Za-z])([A-Z])\s+is\s+(?:a\s+)?point\s+(?:in|on|inside|outside)/);
  if (!d || !y || d[1].includes(y[1])) return null;
  const where = q.has(/(?:in|inside)\s+(?:its\s+|the\s+)?(?:interior|circle)|inside/i) ? "in" : q.has(/exterior|outside/i) ? "out" : q.has(/on\s+(?:the\s+|its\s+)?(?:circle|circumference)/i) ? "on" : null;
  if (!where) return missing();
  const Y = y[1], ab = d[1];
  const patterns = [["noacute", /not\s+possible\s+that[^.?]*?acute/gi], ["noright", /(?:can'?t|cannot|can\s+not)\s+be\s+(?:a\s+)?right/gi], ["unsure", /(?:can'?t|cannot|can\s+not)\s+make\s+(?:a\s+)?definite/gi], ["obtuse", /is\s+(?:an\s+)?obtuse/gi], ["acute", /(?<!that\s)∠[A-Z]{3}\s+is\s+(?:an\s+)?acute/gi], ["right", /is\s+(?:a\s+)?right\s+angle/gi]];
  const found = [];
  for (const [code, re] of patterns) for (const m of q.s.matchAll(re)) found.push([m.index, code]);
  found.sort((a, b) => a[0] - b[0]);
  const claims = found.map(f => f[1]);
  const marks = (q.raw.match(/\(\s*(?:i|ii|iii|iv|v)\s*\)/g) || []).length;
  const asks = q.has(/statements?|true|false/i);
  if (asks && (!claims.length || (marks && marks !== claims.length))) return beyond();
  if (!asks && !q.has(new RegExp(`∠\\s*[${ab}]${Y}[${ab}]`))) return beyond();
  q.used.push([0, q.s.length]); // the statements' wording holds no other facts
  const values = { where, ab, y: Y };
  if (asks) values.claims = claims;
  return { id: "diameter-point", values };
}

/* ---------- points near a tangent line ---------- */
function tangentPoints(q) {
  if (!q.has(/touch(?:es|ing)\s+(?:a|the)\s+circle/i) || !q.has(/where\s+(?:does|will|is)|how\s+many/i)) return null;
  const O = centreOf(q), at = q.match(/at\s+(?:the\s+)?(?:point\s+)?([A-Z])(?![A-Za-z])/);
  if (!O || !at) return null;
  const P = at[1], r = radiusOf(q);
  if (!r) return missing();
  const qm = q.match(/where\s+(?:does|will|is)\s+(?:the\s+)?(?:point\s+)?([A-Z])(?![A-Za-z])/), sm = q.match(/(?:locations?|positions?)\s+of\s+(?:the\s+)?(?:point\s+)?([A-Z])(?![A-Za-z])/) || q.match(/how\s+many\s+(?:such\s+)?points?\s+([A-Z])(?![A-Za-z])/);
  const Q = qm ? qm[1] : null, S = sm ? sm[1] : null;
  const dq = Q ? q.seg(O, Q) : null, ds = S ? q.seg(O, S) : null;
  if ((Q && !dq) || (S && !ds) || (!Q && !S)) return missing();
  q.seg(O, P);
  const values = Object.assign(numbers({ r, q: dq, s: ds }), { o: O, p: P, qn: Q || "Q", sn: S || "R" });
  if (!dq) values.q = 0;
  if (!ds) values.s = 0;
  return { id: "tangent-points", values };
}

/* ---------- a radius of the bigger circle touching the smaller one ---------- */
function innerRadiusTangent(q) {
  const m = q.match(/radius\s+([A-Z])([A-Z])\s+of\s+(?:the\s+)?(?:bigger|larger)\s+circle\s+touches\s+(?:the\s+)?smaller\s+circle\s+(?:at|in)\s+(?:the\s+)?(?:point\s+)?([A-Z])(?![A-Za-z])/i);
  if (!m) return null;
  if (!q.has(/internally/i)) return unsure(T`A radius of one circle can touch the other only when the circles touch internally. Check the question.`);
  const pair = q.match(/centres\s+([A-Z])\s*(?:and|,|&)\s*([A-Z])(?![A-Za-z])/);
  const centres = pair ? pair.slice(1) : [...q.s.matchAll(/centre\s+([A-Z])(?![A-Za-z])/g)].map(x => x[1]);
  const t = q.match(/internally\s+(?:at|in)\s+(?:the\s+)?(?:point\s+)?([A-Z])(?![A-Za-z])/);
  const M = centres.find(c => m[1] === c || m[2] === c), N = centres.find(c => c !== M);
  if (!M || !N || !t) return unclear();
  const Rn = other([m[1], m[2]], M), Sn = m[3], Tn = t[1];
  if (new Set([M, N, Tn, Sn, Rn]).size !== 5) return unclear();
  const rr = radii(q);
  if (!rr) return missing();
  const w = q.want([["ang", ANG], ["ratio", /(?:the\s+)?ratio(?:\s+of)?\s+[A-Z]{2}\s*:\s*[A-Z]{2}/i], ["ratio2", /[A-Z]{2}\s*:\s*[A-Z]{2}/], ["seg", SEG]]);
  if (!w.clean || !w.found.length) return unclear();
  if (w.all("seg").some(f => !same(f.g[0], M, Tn) && !same(f.g[0], M, N))) return beyond();
  if (w.all("ang").some(f => !(f.g[0] === N + Sn + M || f.g[0] === M + Sn + N))) return beyond();
  const [big, small] = rr[0].x >= rr[1].x ? rr : [rr[1], rr[0]];
  return { id: "inner-radius-tangent", values: Object.assign(numbers({ big, small }), { m: M, n: N, t: Tn, s: Sn, r: Rn }) };
}

/* ---------- chord through the midpoint of a radius ---------- */
function halfRadiusChord(q) {
  const m = q.match(/(?<![A-Za-z])([A-Z])\s+is\s+(?:the\s+)?mid-?point\s+of\s+(?:the\s+)?radius\s+([A-Z])([A-Z])(?![A-Za-z])/i);
  if (!m) return null;
  const chord = q.match(/chord\s+([A-Z])([A-Z])(?![A-Za-z])/i);
  if (!chord || !q.has(/parallel/i) || !q.has(/touch|tangent/i)) return null;
  const Q = m[1], at = q.match(/(?:touch(?:es|ing)\s+(?:a|the)\s+circle|tangent)[^.]*?at\s+(?:the\s+)?(?:point\s+)?([A-Z])(?![A-Za-z])/i);
  const P = at && m.slice(2).includes(at[1]) ? at[1] : m[3], O = other([m[2], m[3]], P);
  const c = q.seg(chord[1], chord[2]);
  if (!c) return missing();
  const w = q.want([["r", /radius(?:\s+of\s+(?:the\s+)?circle)?/i]]);
  if (!w.clean || !w.found.length) return unclear();
  return { id: "half-radius-chord", values: Object.assign(numbers({ c }), { o: O, p: P, q: Q, rs: chord[1] + chord[2] }) };
}

/* ---------- a point on a chord ---------- */
function pointOnChord(q) {
  const m = q.match(/point\s+([A-Z])\s+(?:is|lies)\s+on\s+(?:the\s+)?chord\s+([A-Z])([A-Z])(?![A-Za-z])/i) || q.match(/(?<![A-Za-z])([A-Z])\s+is\s+a\s+point\s+on\s+(?:the\s+)?chord\s+([A-Z])([A-Z])(?![A-Za-z])/i);
  if (!m) return null;
  const O = centreOf(q) || "O", [Ln, A, B] = [m[1], m[2], m[3]];
  const c = q.stated(`chord\\s+${A}${B}[^.]*?(?:has\\s+(?:a\\s+)?length|is\\s+of\\s+length|of\\s+length|has\\s+measure)\\s*(?:is\\s+|=\\s*)?V`, `length\\s+of\\s+(?:the\\s+)?chord\\s+${A}${B}\\s*(?:is|=)\\s*V`) || q.seg(A, B);
  let mm = q.seg(A, Ln), first = A, second = B;
  if (!mm) { mm = q.seg(B, Ln); first = B; second = A; }
  const h = q.seg(O, Ln);
  if (!c || !mm || !h) return missing();
  const w = q.want([["r", /radius(?:\s+of\s+(?:the\s+)?circle)?/i]]);
  if (!w.clean || !w.found.length) return unclear();
  return { id: "point-on-chord", values: Object.assign(numbers({ c, m: mm, h }), { o: O, a: first, b: second, l: Ln }) };
}

/* ---------- a tangent and a secant: angle and arcs ---------- */
function tangentAndSecant(q) {
  const touch = q.match(/(?<![A-Za-z])([A-Z])([A-Z])\s+touches\s+(?:a\s+|the\s+)?circle/) || q.match(/tangent\s+(?:segment\s+|ray\s+|line\s+)?([A-Z])([A-Z])(?![A-Za-z])/i) || q.match(/(?<![A-Za-z])([A-Z])([A-Z])\s+(?:is\s+)?(?:a\s+|the\s+)?tangent/);
  if (!touch) return null;
  const contact = q.match(/(?<![A-Za-z])([A-Z])\s+is\s+(?:a\s+|the\s+)?point\s+of\s+contact/) || q.match(/point\s+of\s+contact\s+(?:is\s+)?([A-Z])(?![A-Za-z])/) || q.match(/touch(?:es|ing)\s+(?:the\s+circle\s+)?(?:at|in)\s+(?:the\s+)?(?:point\s+)?([A-Z])(?![A-Za-z])/);
  const Tn = contact && touch.slice(1).includes(contact[1]) ? contact[1] : touch[2], P = other([touch[1], touch[2]], Tn);
  const line = triples(q).find(t => t[0] === P) || (() => { const m = q.match(/(?:secant|line|ray)\s+([A-Z])([A-Z])([A-Z])(?![A-Za-z])/i) || q.match(/(?<![A-Za-z])([A-Z])([A-Z])([A-Z])\s+is\s+(?:a\s+)?secant/); return m && m[1] === P ? m.slice(1) : null; })();
  if (!line) return null;
  return { P, Tn, A: line[1], B: line[2] };
}
function tanSecantAngle(q) {
  if (!q.has(/tangent|touches/i) || (!q.arcs.length && !q.angles.length) || q.lengths.length) return null;
  const n = tangentAndSecant(q);
  if (!n) return null;
  const { P, Tn, A, B } = n;
  const near = q.arcs.find(a => same(a.name, Tn, A)), far = q.arcs.find(a => same(a.name, Tn, B));
  const angle = q.angles.find(a => !a.expr && (a.name === P || (a.name.length === 3 && a.name[1] === P && [A, B].some(x => same(a.name[0] + a.name[2], Tn, x)))));
  const given = [near, far, angle].filter(Boolean);
  if (given.length !== 2 || q.arcs.length + q.angles.length !== 2) return beyond();
  const find = !angle ? "angle" : !near ? "near" : "far";
  const w = q.want([["arc", ARC], ["ang", ANG]]);
  if (!w.clean || !w.found.length) return unclear();
  for (const f of w.found) {
    const s = f.g[0];
    const fine = find === "angle" ? f.key === "ang" && s.includes(P) : f.key === "arc" && same(s, Tn, find === "near" ? A : B);
    if (!fine) return beyond();
  }
  ok(given);
  return { id: "tan-secant-angle", values: Object.assign(numbers({ x: near, y: far, z: angle }), { find, p: P, t: Tn, a: A, b: B }) };
}
/* lengths along a secant: the two parts from the outside point and the chord between them */
function parts(q, P, A, B) {
  const box = { near: q.seg(P, A), far: q.seg(P, B), chord: q.seg(A, B) };
  if (box.near && box.far && box.chord && Math.abs(box.far.x - box.near.x - box.chord.x) > 1e-9) q.odd = T`The lengths on the secant do not add up.`;
  return box;
}
const sum = (a, b) => ({ x: Math.round((a.x + b.x) * 1e9) / 1e9, text: null });
const minus = (a, b) => ({ x: Math.round((a.x - b.x) * 1e9) / 1e9, text: null });
function complete(box, names, notes) {
  if (!box.far && box.near && box.chord) { box.far = sum(box.near, box.chord); notes.push(`${names.far} = ${names.near} + ${names.chord} = ${box.far.x}`); }
  if (!box.near && box.far && box.chord) { box.near = minus(box.far, box.chord); notes.push(`${names.near} = ${names.far} − ${names.chord} = ${box.near.x}`); }
  if (!box.chord && box.near && box.far) box.chord = minus(box.far, box.near);
}
function tanSecantParts(q) {
  if (!q.has(/tangent|touches/i) || q.arcs.length || q.angles.length) return null;
  const n = tangentAndSecant(q);
  if (!n) return null;
  const { P, Tn, A, B } = n;
  const O = centreOf(q);
  const foot = q.match(/(?<![A-Za-z])([A-Z])([A-Z])\s*(?:⊥|⟂|is\s+perpendicular\s+to)/);
  const E = foot && O && foot[1] === O ? foot[2] : null;
  const chordAsked = q.targets.match(new RegExp(`(?<![A-Za-z])(?:${A}${B}|${B}${A})(?![A-Za-z])`));
  const asked = q.targets.match(/(?<![A-Za-z])[A-Z]{2}(?![A-Za-z])/g) || [];
  const chordGiven = q.length(A, B);
  if (!chordAsked && !chordGiven && !E && asked.length < 2) return null;
  const box = parts(q, P, A, B), t = q.seg(P, Tn), notes = [];
  const given = { near: !!box.near, far: !!box.far, chord: !!box.chord };
  complete(box, { near: P + A, far: P + B, chord: A + B }, notes);
  let find, also = [];
  if (t && box.near && !given.far && !given.chord) find = "pb";
  else if (t && box.far && !given.near && !given.chord) find = "pa";
  else if (!t && box.near && box.far) find = "pt";
  else return beyond();
  const w = q.want([["seg", SEG], ["tan", /(?:length\s+of\s+)?(?:the\s+)?tangent(?:\s+segment)?/i]]);
  if (!w.clean || !w.found.length) return unclear();
  for (const f of w.found) {
    const s = f.key === "tan" ? P + Tn : f.g[0];
    const key = same(s, P, Tn) ? "pt" : same(s, P, A) ? "pa" : same(s, P, B) ? "pb" : same(s, A, B) ? "ab" : E && (same(s, E, A) || same(s, E, B)) ? "half" : "?";
    if (key === "ab") also.push("ab");
    else if (key === "half") also.push("half");
    else if (key !== find) return beyond();
  }
  const values = Object.assign(numbers({ pt: t, pa: box.near, pb: box.far }), { find, p: P, t: Tn, a: A, b: B, also });
  if (E) { values.foot = E; values.o = O; }
  return { id: "tan-secant", values, notes };
}

/* ---------- two secants where a chord part is given or asked ---------- */
function secantParts(q) {
  if (q.arcs.length || q.angles.length || q.has(/tangent|touch/i) || q.has(/Δ|□|∥|parallel|trapezium/i) || !q.has(/circle|secant|chord/i)) return null;
  const lines = triples(q);
  if (lines.length !== 2 || lines[0][0] !== lines[1][0]) return null;
  const [[P, A, B], [, C, D]] = lines;
  if (new Set([P, A, B, C, D]).size !== 5) return unclear();
  const askedChord = [[A, B], [C, D]].some(([x, y]) => new RegExp(`(?<![A-Za-z])(?:${x}${y}|${y}${x})(?![A-Za-z])`).test(q.targets));
  if (!q.length(A, B) && !q.length(C, D) && !askedChord) return null;
  const one = parts(q, P, A, B), two_ = parts(q, P, C, D), notes = [];
  const before = [one, two_].map(b => Object.assign({}, b));
  const names = [{ near: P + A, far: P + B, chord: A + B }, { near: P + C, far: P + D, chord: C + D }];
  complete(one, names[0], notes); complete(two_, names[1], notes);
  const full = one.near && one.far ? 0 : two_.near && two_.far ? 1 : -1;
  if (full < 0) return missing();
  const known = [one, two_][full], need = [one, two_][1 - full], had = before[1 - full];
  const w = q.want([["seg", SEG]]);
  if (!w.clean || !w.found.length) return unclear();
  const [x, y] = full === 0 ? [C, D] : [A, B];
  const got = [had.near, had.far, had.chord].filter(Boolean).length;
  if (got !== 1 || had.chord) return beyond();
  const unknown = had.near ? "far" : "near", also = [];
  for (const f of w.found) {
    const s = f.g[0];
    if (same(s, x, y)) also.push(1 - full === 0 ? "ab" : "cd");
    else if (!same(s, P, unknown === "far" ? y : x)) return beyond();
  }
  const values = numbers({ pa: one.near, pb: one.far, pc: two_.near, pd: two_.far });
  const find = 1 - full === 0 ? (unknown === "far" ? "pb" : "pa") : (unknown === "far" ? "pd" : "pc");
  delete values[find];
  return { id: "secants", values: Object.assign(values, { find, p: P, a: A, b: B, c: C, d: D, also }), notes };
}

/* ---------- two equal chords and the arcs ---------- */
function equalChords(q) {
  const m = q.match(/chord\s+([A-Z])([A-Z])\s*≅\s*(?:chord\s+)?([A-Z])([A-Z])(?![A-Za-z])/i);
  if (!m) return null;
  const O = centreOf(q) || "O", [P, Q, Rn, Sn] = [m[1], m[2], m[3], m[4]];
  if (new Set([O, P, Q, Rn, Sn]).size !== 5) return null;
  const a = q.angles.find(x => !x.expr && x.name.length === 3 && x.name[1] === O && same(x.name[0] + x.name[2], P, Rn));
  const b = q.arcs.find(x => same(x.name, Rn, Sn) || same(x.name, P, Q));
  if (!a || !b || q.angles.length !== 1 || q.arcs.length !== 1) return null;
  const w = q.want([["arc", ARC]]);
  if (!w.clean || !w.found.length) return unclear();
  if (w.found.some(f => { const s = f.g[0]; return !(same(s, P, Rn) || same(s, Q, Sn) || (s.length === 3 && s[1] === Sn && same(s[0] + s[2], Q, Rn))); })) return beyond();
  a.ok = b.ok = true;
  return { id: "equal-chords", values: Object.assign(numbers({ a, b }), { o: O, p: P, q: Q, r: Rn, s: Sn }) };
}

/* ---------- chords crossing inside, with the whole length of a chord given ---------- */
function chordWhole(q) {
  if (!q.has(/chords/i) && !q.has(/chord\s+[A-Z]{2}\s+and\s+chord/i)) return null;
  if (q.arcs.length || q.angles.length || q.has(/tangent|secant|outside|exterior/i)) return null;
  const c = q.match(/chords?\s+([A-Z])([A-Z])\s*(?:and|,|&)\s*(?:chord\s+)?([A-Z])([A-Z])(?![A-Za-z])/i);
  const at = q.match(/(?:intersect|cross|meet|cut)[^.]*?(?:at|in)\s+(?:the\s+)?(?:point\s+)?([A-Z])(?![A-Za-z])/i);
  if (!c || !at) return null;
  const [A, B, C, D, P] = [c[1], c[2], c[3], c[4], at[1]];
  if (new Set([A, B, C, D, P]).size !== 5) return null;
  if (!q.length(A, B) && !q.length(C, D)) return null;
  const notes = [];
  const chord = (x, y) => {
    const box = { x: q.seg(P, x), y: q.seg(P, y), all: q.seg(x, y) }, given = !!(box.x && box.y);
    if (box.all && box.x && !box.y) { box.y = minus(box.all, box.x); notes.push(`${P + y} = ${x + y} − ${P + x} = ${box.y.x}`); }
    else if (box.all && box.y && !box.x) { box.x = minus(box.all, box.y); notes.push(`${P + x} = ${x + y} − ${P + y} = ${box.x.x}`); }
    else if (box.all && given && Math.abs(box.x.x + box.y.x - box.all.x) > 1e-9) q.odd = T`The two parts of a chord do not add up to its length.`;
    return box;
  };
  const one = chord(A, B), two_ = chord(C, D);
  const w = q.want([["seg", SEG]]);
  if (!w.clean || !w.found.length) return unclear();
  const whole = b => b.x && b.y, only = b => b.all && !b.x && !b.y;
  if ((whole(one) && only(two_)) || (whole(two_) && only(one))) {
    const first = whole(one), known = first ? one : two_, need = first ? two_ : one;
    const [a, b, x, y] = first ? [A, B, C, D] : [C, D, A, B];
    if (w.found.some(f => !same(f.g[0], P, x) && !same(f.g[0], P, y))) return beyond();
    return { id: "chord-split", values: Object.assign(numbers({ pa: known.x, pb: known.y, s: need.all }), { a, b, c: x, d: y, p: P }), notes };
  }
  const box = { pa: one.x, pb: one.y, pc: two_.x, pd: two_.y }, empty = Object.keys(box).filter(k => !box[k]);
  if (empty.length !== 1) return missing();
  const find = empty[0], end = { pa: A, pb: B, pc: C, pd: D }[find];
  if (w.found.some(f => !same(f.g[0], P, end))) return beyond();
  return { id: "chords", values: Object.assign(numbers(box), { a: A, b: B, c: C, d: D, p: P, find }), notes };
}

/* ---------- circles touching, either way ---------- */
function touchingBoth(q) {
  if (!q.has(/touch/i) || !q.has(/circles/i) || q.has(/external|internal|tangent|three|line\b/i) || !q.has(/distance\s+between\s+(?:their\s+|the\s+|two\s+)*centres/i)) return null;
  const rr = radii(q);
  if (!rr) return null;
  const c = q.match(/centres\s+(?:are\s+)?([A-Z])\s*(?:and|,|&)\s*([A-Z])(?![A-Za-z])/), [A, B] = c ? [c[1], c[2]] : ["A", "B"];
  const w = q.want([["dist", /distance\s+between\s+(?:their\s+|the\s+|these\s+|two\s+)*centres?/i]]);
  if (!w.clean || !w.found.length) return unclear();
  return { id: "touching-both", values: Object.assign(numbers({ r1: rr[0], r2: rr[1] }), { a: A, b: B }) };
}

R.RULES.unshift(innerRadiusTangent, halfRadiusChord, pointOnChord, commonCount, tangentCount, circlesThrough, circleParallelogram, commonTangent, touchLine, parallelTangents, tangentPoints, diameterPoint, arcsTriangle, cyclicRatio, cyclicIso, chordRadius, arcSum, equalChords, tanSecantAngle, tanSecantParts, secantParts, chordWhole, touchingBoth, radiusTangent);
})(this);
