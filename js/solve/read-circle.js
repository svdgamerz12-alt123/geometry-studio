/* Reading rules for the Circle chapter. Each rule returns null when the question is not its kind,
   { id, values, notes } when every part is understood, or a status when it must not guess. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const R = node ? require("./read.js") : g.SolveReader, T = (node ? require("../i18n.js") : g.I18N).T;
const { unsure, spare, numbers } = R;
const unclear = () => unsure(T`I cannot tell surely what this question asks me to find. Check the wording, or use Presets.`);
const missing = () => unsure(T`The question does not give enough to find what it asks, or I could not read all of it.`);
const tooMany = () => unsure(T`This question gives more lengths than this kind of question needs, so I have not solved it.`);
const beyond = () => ({ status: "unsupported", message: T`I cannot find all the parts this question asks for yet, so I have not solved it.` });
const centreOf = q => { const m = q.match(/centre\s+(?:is\s+|at\s+|as\s+)?([A-Z])(?![A-Za-z])/) || q.match(/(?<![A-Za-z])([A-Z])\s+is\s+(?:the\s+)?centre/); return m ? m[1] : null; };
const SEG = /(?<![A-Za-z])([A-Z]{2})(?![A-Za-z])/, ARC = /⌒([A-Z]{2,3})/, ANG = /∠\s*([A-Z]{1,3})/;
const other = (pair, x) => pair[0] === x ? pair[1] : pair[1] === x ? pair[0] : null;
/* the radius, stated as a radius or as a diameter */
function radius(q, notes) {
  const d = q.stated("diameter\\s*(?:of\\s+(?:the|a|this)\\s+circle\\s*)?(?:is|=|of)?\\s*V", "(?:of|with|having)\\s+(?:a\\s+)?V\\s+diameter");
  const r = q.stated("radius\\s*(?:of\\s+(?:the|a|this)\\s+circle\\s*)?(?:with\\s+centre\\s+[A-Z]\\s*)?(?:is|=|of)?\\s*V", "(?:of|with|having)\\s+(?:a\\s+)?V\\s+radius", "(?<![A-Za-z])r\\s*=\\s*V");
  if (!d) return r;
  const half = { x: d.x / 2, text: null };
  if (d.text) q.odd = T`I cannot halve this diameter exactly. Type the radius instead.`;
  if (r && Math.abs(r.x - half.x) > 1e-9) q.odd = T`The radius and the diameter in this question do not agree.`;
  notes.push(T`The diameter is ${d.x} cm, so the radius is ${half.x} cm.`);
  return half;
}
/* keep one value per quantity */
function put(q, box, key, v) {
  if (!v) return;
  if (box[key] && Math.abs(box[key].x - v.x) > 1e-9) q.odd = T`The question gives two different values for the same thing.`;
  box[key] = v;
}

/* ---------- a tangent and a secant ---------- */
function tanSecant(q) {
  if (!q.has(/tangent/i) || !q.has(/secant|[A-Z]\s*-\s*[A-Z]\s*-\s*[A-Z]/i)) return null;
  const line = q.match(/(?:secant|line|ray)\s+(?:segment\s+)?([A-Z])([A-Z])([A-Z])(?![A-Za-z])/i) || q.match(/(?<![A-Za-z])([A-Z])\s*-\s*([A-Z])\s*-\s*([A-Z])(?![A-Za-z])/) || q.match(/(?<![A-Za-z])([A-Z])([A-Z])([A-Z])\s+is\s+(?:a\s+)?secant/);
  const touch = q.match(/tangent\s+(?:segment\s+|ray\s+|line\s+)?([A-Z])([A-Z])(?![A-Za-z])/i) || q.match(/(?<![A-Za-z])([A-Z])([A-Z])\s+(?:is\s+)?(?:a\s+)?(?:the\s+)?tangent/);
  if (!touch) return null;
  const [P, Tn] = [touch[1], touch[2]];
  let A, B;
  if (line && line[1] === P) [A, B] = [line[2], line[3]];
  else {
    const m = q.match(/(?:at|through|in)\s+(?:the\s+)?(?:points?\s+)?([A-Z])\s+and\s+(?:then\s+(?:at\s+)?)?([A-Z])(?![A-Za-z])/);
    if (!m) return unsure(T`Name the secant, for example "secant ${P}AB".`);
    [A, B] = [m[1], m[2]];
  }
  const box = {};
  put(q, box, "pt", q.seg(P, Tn)); put(q, box, "pa", q.seg(P, A)); put(q, box, "pb", q.seg(P, B));
  const w = q.want([["seg", SEG], ["tan", /(?:length\s+of\s+)?(?:the\s+)?tangent(?:\s+segment)?/i]]);
  if (!w.clean || !w.found.length) return unclear();
  const keys = w.found.map(f => f.key === "tan" ? "pt" : [["pt", P + Tn], ["pa", P + A], ["pb", P + B]].find(([, n]) => n === f.g[0] || n === f.g[0][1] + f.g[0][0])?.[0]);
  if (keys.some(k => !k) || new Set(keys).size !== 1) return beyond();
  const find = keys[0];
  if (box[find]) return unclear();
  if (Object.keys(box).length < 2) return missing();
  return { id: "tan-secant", values: Object.assign(numbers(box), { find, p: P, t: Tn, a: A, b: B }) };
}

/* ---------- angle between a tangent and a chord ---------- */
function tanChord(q) {
  if (!q.has(/tangent/i) || !q.has(/chord/i) || q.has(/secant/i)) return null;
  const chord = q.match(/chord\s+([A-Z])([A-Z])(?![A-Za-z])/i) || q.match(/(?<![A-Za-z])([A-Z])([A-Z])\s+is\s+(?:a\s+|the\s+)?chord/);
  if (!chord) return null;
  const at = q.match(/(?:tangent|touches?)\s+(?:[^.]*?\s)?at\s+(?:the\s+)?(?:point\s+)?([A-Z])(?![A-Za-z])/i) || q.match(/point\s+of\s+contact\s+(?:is\s+)?([A-Z])(?![A-Za-z])/i);
  const A = at && chord[0].includes(at[1]) ? at[1] : chord[1], B = other([chord[1], chord[2]], A);
  if (!B) return unclear();
  let C = null, Tn = null, given = null, x = null;
  const arc = q.arcs.find(a => a.name.length === 2 && other([...a.name], A) === B);
  if (arc) { arc.ok = true; given = "arc"; x = arc; }
  for (const a of q.angles) {
    if (a.expr || a.name.length !== 3 || a.name[1] !== A) continue;
    const t = other([a.name[0], a.name[2]], B);
    if (!t) continue;
    if (given) return tooMany();
    a.ok = true; given = "angle"; x = a; Tn = t;
  }
  if (!given) return missing();
  const w = q.want([["arc", ARC], ["ang", ANG]]);
  if (!w.clean || !w.found.length) return unclear();
  for (const f of w.found) {
    const n = f.g[0];
    if (f.key === "arc") {
      if (given === "arc" || n.length !== 2 || other([...n], A) !== B) return beyond();
    } else if (n.length === 3 && n[1] === A && other([n[0], n[2]], B) && given === "arc") Tn = other([n[0], n[2]], B);
    else if (n.length === 3 && other([n[0], n[2]], A) === B && n[1] !== A) C = n[1];
    else return beyond();
  }
  const line = q.match(/(?:line|tangent)\s+([A-Z])([A-Z])(?![A-Za-z])/i);
  if (!Tn && line) Tn = other([line[1], line[2]], A);
  const [c, t] = spare([A, B, C || "", Tn || ""], "C", "T");
  const notes = given === "arc" ? [T`The angle meant is the one which has arc ${A + B} inside it.`] : [];
  return { id: "tan-chord", values: Object.assign(numbers({ x }), { given, a: A, b: B, c: C || c, t: Tn || t }), notes };
}

/* ---------- angle made by two chords or two secants ---------- */
function twoLines(q) {
  let m = q.match(/(?:secants?|lines?|rays?)\s+([A-Z])([A-Z])([A-Z])\s*(?:and|,)\s*(?:secant\s+|line\s+|ray\s+)?([A-Z])([A-Z])([A-Z])(?![A-Za-z])/i);
  if (!m) {
    const all = [...q.s.matchAll(/(?<![A-Za-z])([A-Z])\s*-\s*([A-Z])\s*-\s*([A-Z])(?![A-Za-z])/g)];
    if (all.length === 2) m = [null, ...all[0].slice(1), ...all[1].slice(1)];
  }
  if (m) return m[1] === m[4] ? { p: m[1], a: m[2], b: m[3], c: m[5], d: m[6], secant: true } : null;
  const c = q.match(/(?:chords?|secants?)\s+([A-Z])([A-Z])\s*(?:and|,|&)\s*(?:chord\s+|secant\s+)?([A-Z])([A-Z])(?![A-Za-z])/i);
  if (!c) return null;
  const at = q.match(/(?:intersect|cross|meet|cut)[^.]*?(?:at|in)\s+(?:the\s+)?(?:point\s+)?([A-Z])(?![A-Za-z])/i) || q.match(/(?:point\s+of\s+intersection)\s+(?:is\s+)?([A-Z])(?![A-Za-z])/i);
  return { a: c[1], b: c[2], c: c[3], d: c[4], p: at ? at[1] : null };
}
const OUTSIDE = /outside|exterior|externally|secants?/i;
function angleArcs(q) {
  if (!q.arcs.length || !q.has(/chords?|secants?/i) || !q.has(/inter|cross|meet|cut/i)) return null;
  const n = twoLines(q);
  if (!n) return unsure(T`Name both lines, for example "chords AB and CD intersect at E".`);
  const out = OUTSIDE.test(q.s), { a, b } = n;
  let { c, d } = n, P = n.p || spare([a, b, c, d], "P")[0];
  if (new Set([a, b, c, d, P]).size !== 5) return unclear();
  const is = (arc, x, y) => arc.name === x + y || arc.name === y + x;
  if (q.arcs.some(x => x.name.length !== 2)) return beyond();
  const w = q.want([["arc", ARC], ["ang", ANG], ["between", /angle\s+between\s+(?:the\s+)?(?:two\s+)?(?:chords|secants|them|lines)/i]]);
  if (!w.clean || !w.found.length) return unclear();
  const names = [...w.all("arc").map(f => f.g[0]), ...q.arcs.map(x => x.name)];
  /* which way round the arcs are named: AC with BD, or AD with BC */
  if (names.some(x => is({ name: x }, a, d) || is({ name: x }, b, c))) [c, d] = [d, c];
  const AC = q.arcs.find(x => is(x, a, c)), BD = q.arcs.find(x => is(x, b, d));
  const angles = q.angles.filter(x => !x.expr);
  const at = name => name.length === 1 ? name === P : name[1] === P && ((other([a, b], name[0]) && other([c, d], name[2])) || (other([a, b], name[2]) && other([c, d], name[0])));
  const good = name => at(name) && (name.length === 1 || out || (name.includes(a) && name.includes(c)) || (name.includes(b) && name.includes(d)));
  if (w.all("ang").some(f => !good(f.g[0]))) return beyond();
  const values = { where: out ? "out" : "in", a, b, c, d, p: P };
  if (w.has("arc")) {
    const given = angles.find(x => good(x.name));
    if (!given || w.has("ang") || w.has("between")) return beyond();
    given.ok = true;
    let known = AC || BD;
    if (!known) return missing();
    if (known === BD && !AC) {
      if (out) return beyond();
      Object.assign(values, { a: b, b: a, c: d, d: c });
    }
    if (w.all("arc").some(f => is({ name: f.g[0] }, ...[...known.name]))) return unclear();
    if (w.all("arc").some(f => !(known === AC ? is({ name: f.g[0] }, b, d) : is({ name: f.g[0] }, a, c)))) return beyond();
    known.ok = true;
    return { id: "angle-arcs", values: Object.assign(values, { find: "arc", x: known.x, z: given.x, text: {} }) };
  }
  if (!AC || !BD) return missing();
  AC.ok = BD.ok = true;
  let x = AC, y = BD;
  const notes = [];
  if (out && !n.secant && x.x > y.x) { [x, y] = [y, x]; Object.assign(values, { a: b, b: a, c: d, d: c }); }
  /* the angle keeps the name the question gave it */
  const asked = w.all("ang").map(f => f.g[0]).find(n => n.length === 3);
  return { id: "angle-arcs", values: Object.assign(values, { find: "angle", x: x.x, y: y.x, text: {}, as: asked || "" }), notes };
}

/* ---------- chords crossing inside, or secants from outside ---------- */
function products(q) {
  if (!q.has(/chords?|secants?|[A-Z]\s*-\s*[A-Z]\s*-\s*[A-Z]/i) || !q.has(/inter|cross|meet|cut|secant/i) || q.has(/tangent/i) || q.arcs.length || q.angles.length) return null;
  const n = twoLines(q);
  if (!n) return q.lengths.length ? unsure(T`Name both lines, for example "chords AB and CD intersect at E".`) : null;
  const out = n.secant || OUTSIDE.test(q.s), { a, b, c, d } = n;
  const P = n.p || (q.lengths.map(l => l.name).join("").split("").find(x => ![a, b, c, d].includes(x)));
  if (!P || new Set([a, b, c, d, P]).size !== 5) return unclear();
  const box = {};
  for (const [k, x] of [["pa", a], ["pb", b], ["pc", c], ["pd", d]]) put(q, box, k, q.seg(P, x));
  const w = q.want([["seg", SEG]]);
  if (!w.clean || !w.found.length) return unclear();
  const keys = w.found.map(f => ({ [a]: "pa", [b]: "pb", [c]: "pc", [d]: "pd" })[other([...f.g[0]], P)]);
  if (keys.some(k => !k) || new Set(keys).size !== 1) return beyond();
  let find = keys[0];
  if (box[find]) return unclear();
  if (Object.keys(box).length < 3) return missing();
  const names = { p: P, a, b, c, d };
  const values = numbers(box);
  if (out) {
    /* the nearer point is the one at the smaller distance from P; the product is the same either way */
    const got = k => k === find ? values[{ pa: "pc", pb: "pc", pc: "pa", pd: "pa" }[k]] * values[{ pa: "pd", pb: "pd", pc: "pb", pd: "pb" }[k]] / values[{ pa: "pb", pb: "pa", pc: "pd", pd: "pc" }[k]] : values[k];
    for (const [near, far, x, y] of [["pa", "pb", "a", "b"], ["pc", "pd", "c", "d"]]) {
      if (got(near) <= got(far)) continue;
      [names[x], names[y]] = [names[y], names[x]];
      const nv = values[near], fv = values[far], nt = values.text[near], ft = values.text[far];
      values[near] = fv; values[far] = nv; values.text[near] = ft; values.text[far] = nt;
      find = find === near ? far : find === far ? near : find;
    }
  }
  return { id: out ? "secants" : "chords", values: Object.assign(values, names, { find }) };
}

/* ---------- circles touching ---------- */
function threeTouching(q) {
  if (!q.has(/touch/i) || !q.has(/(?:three|3)\s+circles/i)) return null;
  if (q.has(/internally/i)) return beyond();
  const c = q.match(/centres\s+(?:are\s+|at\s+)?([A-Z])\s*,\s*([A-Z])\s*(?:and|,|&)\s*([A-Z])(?![A-Za-z])/);
  const [A, B, C] = c ? c.slice(1) : ["A", "B", "C"];
  const box = {};
  put(q, box, "ab", q.seg(A, B)); put(q, box, "bc", q.seg(B, C)); put(q, box, "ca", q.seg(C, A));
  let radii = null;
  q.take(new RegExp(`radii\\s*(?:are\\s+|of\\s+(?:them\\s+)?(?:are\\s+)?|=\\s*)?(${R.V})${R.UNIT}\\s*,\\s*(${R.V})${R.UNIT}\\s*(?:and|,|&)\\s*(${R.V})${R.UNIT}`, "i"), m => { radii = m.slice(1, 4).map(R.value); });
  const w = q.want([["radii", /radi(?:i|us)(?:\s+of\s+(?:each|all|every|these|three|the)(?:\s+(?:three|the))*(?:\s+circles?)?)?/i], ["sides", /sides(?:\s+of\s+(?:the\s+)?(?:Δ\s*[A-Z]{3}|triangle))?/i], ["seg", SEG]]);
  if (!w.clean || !w.found.length) return unclear();
  const n = Object.keys(box).length;
  if (n === 3 && !radii && w.has("radii") && !w.has("sides") && !w.has("seg")) return { id: "three-touching", values: Object.assign(numbers(box), { find: "radii", names: A + B + C }) };
  if (radii && !n && !w.has("radii")) return { id: "three-touching", values: Object.assign(numbers({ r1: radii[0], r2: radii[1], r3: radii[2] }), { find: "sides", names: A + B + C }) };
  return missing();
}
function touching(q) {
  if (!q.has(/touch/i) || !q.has(/circles/i) || q.has(/tangent/i) || q.has(/(?:three|3)\s+circles/i)) return null;
  const ext = q.has(/external/i), int = q.has(/internal/i);
  if (ext && int) return unsure(T`This question has both cases, externally and internally. Ask one at a time, or use Presets.`);
  if (!ext && !int) return unsure(T`Say whether the circles touch externally or internally.`);
  const c = q.match(/centres\s+(?:are\s+|at\s+)?([A-Z])\s*(?:and|,|&)\s*([A-Z])(?![A-Za-z])/);
  const t = q.match(/touch(?:es|ing)?[^.]*?(?:at|in)\s+(?:the\s+)?(?:point\s+)?([A-Z])(?![A-Za-z])/);
  const [A, B] = c ? [c[1], c[2]] : spare([t ? t[1] : ""], "A", "B"), Tn = t ? t[1] : spare([A, B], "T")[0];
  if (new Set([A, B, Tn]).size !== 3) return unclear();
  let r1 = null, r2 = null;
  const two = `(${R.V})${R.UNIT}\\s*(?:and|,|&)\\s*(${R.V})${R.UNIT}`;
  for (const source of [`radii\\s*(?:are\\s+|of\\s+|=\\s*|measuring\\s+)?${two}`, `radius\\s+(?:of\\s+)?${two}`])
    q.take(new RegExp(source, "i"), m => { r1 = R.value(m[1]); r2 = R.value(m[2]); });
  q.take(new RegExp(`centre\\s+${A}\\s*(?:and|has|with|,)?\\s*(?:a\\s+|the\\s+)?radius\\s*(?:is|=|of)?\\s*(${R.V})${R.UNIT}`, "i"), m => { r1 = R.value(m[1]); });
  r1 = r1 || q.stated(`radius\\s+of\\s+(?:the\\s+)?circle\\s+with\\s+centre\\s+${A}\\s*(?:is|=)\\s*V`);
  r2 = r2 || q.stated(`radius\\s+of\\s+(?:the\\s+)?circle\\s+with\\s+centre\\s+${B}\\s*(?:is|=)\\s*V`);
  q.take(new RegExp(`centre\\s+${B}\\s*(?:and|has|with|,)?\\s*(?:a\\s+|the\\s+)?radius\\s*(?:is|=|of)?\\s*(${R.V})${R.UNIT}`, "i"), m => { r2 = R.value(m[1]); });
  let size = null;
  q.take(new RegExp(`radius\\s+of\\s+(?:the\\s+)?(smaller|bigger|larger|greater)\\s+(?:circle\\s+|one\\s+)?(?:is|=)\\s*(${R.V})${R.UNIT}`, "i"), m => { size = /small/i.test(m[1]) ? "big" : "small"; r1 = R.value(m[2]); });
  r1 = r1 || q.stated("radius\\s+of\\s+(?:one|the\\s+first|first|1st)\\s+(?:circle\\s+|of\\s+them\\s+)?(?:is|=)?\\s*V", "radius\\s+of\\s+(?:a|one\\s+of\\s+the)\\s+circles?\\s+(?:is|=)\\s*V");
  r2 = r2 || q.stated("(?:radius\\s+of\\s+)?(?:the\\s+)?(?:other|second|2nd)\\s+(?:circle\\s+|one\\s+)?(?:(?:has\\s+(?:a\\s+)?)?radius\\s*)?(?:is|=)\\s*V");
  if (!r1 && r2) [r1, r2] = [r2, null];
  const box = {};
  put(q, box, "d", q.stated("distance\\s+between\\s+(?:their\\s+|the\\s+|two\\s+)*centres?\\s*(?:[A-Z]\\s+and\\s+[A-Z]\\s*)?(?:is|=|of)\\s*V"));
  put(q, box, "d", q.seg(A, B));
  const ra = q.seg(A, Tn), rb = q.seg(B, Tn);
  if (ra) { if (r1 && Math.abs(r1.x - ra.x) > 1e-9) return unclear(); r1 = ra; }
  if (rb) { if (r2 && Math.abs(r2.x - rb.x) > 1e-9) return unclear(); r2 = rb; }
  if (!r1) r1 = q.stated("radius\\s*(?:is|=|of)?\\s*V");
  const w = q.want([["dist", /distance\s+between\s+(?:their\s+|the\s+|these\s+|two\s+)*centres?/i], ["radius", /radius\s+of\s+(?:the\s+)?(?:other|second|2nd|smaller|bigger|larger)(?:\s+(?:one|circle))?/i], ["centred", /radius\s+of\s+(?:the\s+)?circle\s+with\s+centre\s+([A-Z])/i], ["seg", SEG]]);
  if (!w.clean || !w.found.length) return unclear();
  const wantsDistance = w.has("dist") || w.all("seg").some(f => other([...f.g[0]], A) === B);
  const wantsRadius = w.has("radius") || w.has("centred");
  if (w.all("seg").some(f => other([...f.g[0]], A) !== B)) return beyond();
  const kind = ext ? "ext" : "int";
  if (wantsDistance && !wantsRadius) {
    if (!(r1 && r2) || box.d) return missing();
    return { id: "touching", values: Object.assign(numbers({ r1, r2 }), { kind, find: "d", a: A, b: B, t: Tn }) };
  }
  if (wantsRadius && !wantsDistance) {
    if (!(r1 && box.d) || r2) return missing();
    if (w.all("centred").some(f => f.g[0] !== B)) return beyond();
    let other_ = size;
    if (!ext && !other_) {
      if (box.d.x >= r1.x) other_ = "big";
      else if (q.has(/radius\s+of\s+(?:the\s+)?smaller(?:\s+(?:one|circle))?/i)) other_ = "small";
      else if (q.has(/radius\s+of\s+(?:the\s+)?(?:bigger|larger)(?:\s+(?:one|circle))?/i)) other_ = "big";
      else return unsure(T`Touching internally, the other circle could be smaller or bigger than the first. Say which, or use Presets.`);
    }
    return { id: "touching", values: Object.assign(numbers({ r1, d: box.d }), { kind, find: "r2", other: other_ || "small", a: A, b: B, t: Tn }) };
  }
  return unclear();
}

/* ---------- tangents from an outside point ---------- */
function tanPoint(q) {
  if (!q.has(/tangent/i) || q.has(/secant|chord|common\s+tangent|touch(?:es|ing)?\s+(?:each|one\s+another|internally|externally)/i)) return null;
  if (q.has(/two\s+circles|concentric/i)) return beyond();
  const O = centreOf(q) || "O";
  const pair = q.match(/tangents?\s+(?:segments?\s+)?([A-Z])([A-Z])\s*(?:and|,|&)\s*(?:seg\s+)?([A-Z])([A-Z])(?![A-Za-z])/i) || q.match(/(?<![A-Za-z])([A-Z])([A-Z])\s*(?:and|&)\s*(?:seg\s+)?([A-Z])([A-Z])\s+are\s+(?:the\s+)?tangent/);
  const one = q.match(/tangent\s+(?:segment\s+)?([A-Z])([A-Z])(?![A-Za-z])/i) || q.match(/(?<![A-Za-z])([A-Z])([A-Z])\s+is\s+(?:a\s+|the\s+)?tangent/);
  const from = q.match(/(?:from\s+(?:a\s+|an\s+)?(?:external\s+|exterior\s+|outside\s+)?(?:point\s+)?|point\s+)([A-Z])(?![A-Za-z])/);
  const P = pair && pair[1] === pair[3] ? pair[1] : from && from[1] !== O ? from[1] : one ? one[1] : spare([O], "P")[0];
  const at = q.match(/(?:touch(?:es|ing)?[^.]*?at|points?\s+of\s+contact\s+(?:are\s+|is\s+)?)\s*(?:the\s+)?(?:points?\s+)?([A-Z])(?:\s*(?:and|,)\s*([A-Z]))?(?![A-Za-z])/i);
  let A = pair ? pair[2] : one && one[1] === P ? one[2] : at ? at[1] : null, B = pair ? pair[4] : at && at[2] ? at[2] : null;
  const letters = q.lengths.map(l => l.name);
  /* a length from P or from O also shows which letter is a point of contact */
  if (!A) { const l = letters.map(n => other([...n], P) || other([...n], O)).find(x => x && x !== O && x !== P); if (l) A = l; }
  const [a0, b0] = spare([O, P, A || "", B || ""], "A", "B");
  A = A || a0; B = B || (A !== b0 ? b0 : a0);
  if (new Set([O, P, A, B]).size !== 4) return unclear();
  const notes = [], box = {};
  put(q, box, "d", q.stated(
    "distance\\s+(?:of\\s+(?:the\\s+)?(?:point\\s+)?(?:[A-Z]\\s+)?)?from\\s+(?:the\\s+|its\\s+)?centre\\s*(?:[A-Z]\\s*)?(?:of\\s+(?:the|a)\\s+circle\\s*)?(?:is|=)\\s*V",
    "(?:at\\s+(?:a\\s+)?distance\\s+(?:of\\s+)?)?V\\s+(?:away\\s+)?from\\s+(?:the\\s+|its\\s+)?centre"));
  put(q, box, "t", q.stated("length\\s+of\\s+(?:the\\s+|a\\s+|each\\s+)?tangent(?:\\s+segment)?(?:\\s+[A-Z]{2})?(?:\\s+drawn)?(?:\\s+to\\s+(?:it|the\\s+circle))?(?:\\s+from\\s+(?:a\\s+|an\\s+)?(?:external\\s+|exterior\\s+)?(?:point\\s*)?(?:[A-Z](?![A-Za-z]))?)?\\s*(?:of\\s+(?:the\\s+|a\\s+)?circle)?\\s*(?:is|=)\\s*V", "tangent(?:\\s+segment)?(?:\\s+[A-Z]{2})?\\s+of\\s+length\\s+V", "length\\s+of\\s+(?:a\\s+|the\\s+)?tangent(?:\\s+segment)?[^.]*?\\bcircle\\s+is\\s+V"));
  put(q, box, "r", radius(q, notes));
  put(q, box, "d", q.seg(O, P));
  for (const x of [A, B]) { put(q, box, "r", q.seg(O, x)); put(q, box, "t", q.seg(P, x)); }
  const w = q.want([
    ["source", /(?:drawn\s+(?:to\s+(?:it|the\s+circle)\s+)?)?from\s+(?:a\s+|an\s+|the\s+)?(?:external\s+|exterior\s+|outside\s+)point(?:\s+[A-Z](?![A-Za-z]))?|(?:drawn\s+(?:to\s+(?:it|the\s+circle)\s+)?)?from\s+(?:a\s+|an\s+|the\s+)?point(?:\s+[A-Z](?![A-Za-z]))?|drawn\s+to\s+(?:it|the\s+circle)/i],
    ["between", /angle\s+(?:formed\s+)?between\s+(?:the\s+)?(?:two\s+)?tangents?(?:\s+segments?)?(?:\s+[A-Z]{2}\s+and\s+[A-Z]{2}\b)?/i],
    ["area", /area\s+(?:of\s+(?:the\s+)?(?:region|part|portion|shaded\s+(?:region|part))\s*)?(?:enclosed|bounded|between|included)\s+(?:by\s+|between\s+)?[^;]*?(?:⌒[A-Z]{2}|\barc\b)/i],
    ["t", /(?:length\s+of\s+)?(?:the\s+|each\s+|a\s+)?tangents?(?:\s+segments?)?(?:\s+(?:from\s+(?:the\s+)?(?:point\s+)?[A-Z]\b|drawn\s+(?:from\s+(?:the\s+)?(?:point\s+)?[A-Z]\b\s*)?(?:to\s+the\s+circle)?))?/i],
    ["r", /radius(?:\s+of\s+(?:the\s+)?circle)?/i],
    ["dia", /diameter(?:\s+of\s+(?:the\s+)?circle)?/i],
    ["d", /distance\s+(?:of\s+(?:the\s+)?(?:point\s+)?[A-Z]\s+)?from\s+(?:the\s+)?centre(?:\s+[A-Z]\b)?/i],
    ["ang", ANG], ["from", /from\s+[A-Z](?![A-Za-z])/], ["seg", SEG]]);
  if (!w.clean || !w.found.filter(f => f.key !== "source" && f.key !== "from").length) return unclear();
  let angle = w.has("between");
  for (const f of w.all("ang")) {
    const n = f.g[0];
    if (n.length === 3 && n[1] === P && (other([n[0], n[2]], A) === B)) angle = true;
    else if (n === P || (n.length === 3 && n[1] === P && [A, B].includes(other([n[0], n[2]], O)))) angle = true; // half of it, between one tangent and OP
    else return beyond();
  }
  const asked = new Set(w.found.map(f => f.key === "dia" ? "r" : f.key).filter(k => k === "t" || k === "r" || k === "d"));
  for (const f of w.all("seg")) {
    const s = f.g[0], has = (x, y) => s === x + y || s === y + x;
    asked.add(has(O, P) ? "d" : has(O, A) || has(O, B) ? "r" : has(P, A) || has(P, B) ? "t" : "?");
  }
  const area = w.has("area");
  if (q.has(/area/i) && !area) return beyond();
  const known = Object.keys(box);
  if (known.length < 2) return missing();
  if (known.length > 2) return tooMany();
  const lost = ["r", "d", "t"].find(k => !box[k]);
  if ([...asked].some(k => k !== lost)) return unclear();
  const given = { t: "rd", d: "rt", r: "dt" }[lost];
  const parts = area ? "all" : angle ? "angle" : "len";
  if (w.has("dia") && lost !== "r") return unclear();
  return { id: "tan-point", values: Object.assign(numbers(box), { given, parts, pi: q.pi, o: O, p: P, ab: A + B, dia: w.has("dia") }), notes };
}

/* ---------- a chord and its distance from the centre ---------- */
function chordDistance(q) {
  if (!q.has(/chord/i) || q.has(/tangent|secant|chords|inter(?:sect)/i) || q.angles.length || q.arcs.length) return null;
  const chord = q.match(/chord\s+([A-Z])([A-Z])(?![A-Za-z])/i) || q.match(/(?<![A-Za-z])([A-Z])([A-Z])\s+is\s+(?:a\s+|the\s+)?chord/);
  const O = centreOf(q) || spare([chord ? chord[1] + chord[2] : ""], "O")[0];
  const foot = q.match(/(?:perpendicular|⊥|⟂)[^.]*?(?:at|in)\s+(?:the\s+)?(?:point\s+)?([A-Z])(?![A-Za-z])/i) || q.match(new RegExp(`(?<![A-Za-z])${O}([A-Z])\\s*(?:⊥|⟂|is\\s+perpendicular)`));
  const middle = q.match(/(?<![A-Za-z])([A-Z])\s+is\s+(?:the\s+)?mid-?point\s+of\s+(?:the\s+)?chord/);
  const [a, b] = chord ? [chord[1], chord[2]] : spare([O, foot ? foot[1] : ""], "A", "B");
  const M = middle && ![O, a, b].includes(middle[1]) ? middle[1] : foot && ![O, a, b].includes(foot[1]) ? foot[1] : spare([O, a, b], "M")[0];
  if (new Set([O, a, b, M]).size !== 4) return unclear();
  const notes = [], box = {};
  put(q, box, "h", q.stated(
    "distance\\s+(?:of\\s+(?:the\\s+|that\\s+)?(?:chord\\s*)?(?:[A-Z]{2}\\s*)?)?from\\s+(?:the\\s+)?centre(?:\\s+[A-Z](?![a-z]))?\\s*(?:of\\s+(?:the\\s+)?circle\\s*)?(?:is|=)\\s*V",
    "(?:at\\s+(?:a\\s+)?distance\\s+(?:of\\s+)?)?V\\s+(?:away\\s+)?from\\s+(?:the\\s+|its\\s+)?centre"));
  put(q, box, "h", q.seg(O, M));
  put(q, box, "r", radius(q, notes));
  put(q, box, "r", q.seg(O, a)); put(q, box, "r", q.seg(O, b));
  put(q, box, "c", q.stated("length\\s+of\\s+(?:the\\s+|a\\s+)?chord\\s*(?:[A-Z]{2}\\s*)?(?:of\\s+(?:the\\s+|a\\s+)?circle\\s*)?(?:is|=|of)\\s*V", "chord\\s*(?:[A-Z]{2}\\s*)?(?:of\\s+length|of|is|=|measuring)\\s*V", "V\\s+(?:long\\s+)?chord"));
  put(q, box, "c", q.seg(a, b));
  const w = q.want([
    ["far", /(?:is\s+)?(?:the\s+|that\s+)?chord(?:\s+[A-Z]{2}\b)?\s+from\s+(?:the\s+)?centre(?:\s+[A-Z]\b)?/i],
    ["c", /length\s+of\s+(?:the\s+|that\s+|a\s+)?chord(?:\s+[A-Z]{2}\b)?/i],
    ["h", /(?:its\s+|the\s+)?distance(?:\s+of\s+(?:the\s+|that\s+)?(?:chord\s*)?(?:[A-Z]{2}\s*)?)?(?:\s*from\s+(?:the\s+)?centre(?:\s+[A-Z]\b)?(?:\s+of\s+(?:the\s+)?circle)?)?/i],
    ["r", /radius(?:\s+of\s+(?:the\s+)?circle)?/i], ["seg", SEG]]);
  if (!w.clean || !w.found.length) return unclear();
  const asked = new Set(w.found.map(f => {
    if (f.key === "far") return "h";
    if (f.key !== "seg") return f.key;
    const s = f.g[0], has = (x, y) => s === x + y || s === y + x;
    return has(a, b) ? "c" : has(O, M) ? "h" : has(O, a) || has(O, b) ? "r" : "?";
  }));
  if (asked.size !== 1 || asked.has("?")) return beyond();
  const lost = [...asked][0];
  if (box[lost]) return unclear();
  const known = Object.keys(box);
  if (known.length < 2) return missing();
  if (known.length > 2) return tooMany();
  const find = { c: "chord", h: "dist", r: "radius" }[lost];
  return { id: "chord-distance", values: Object.assign(numbers(box), { find, o: O, ab: a + b, m: M }), notes };
}

/* ---------- cyclic quadrilaterals ---------- */
function cyclic(q) {
  if (!q.has(/cyclic/i)) return null;
  if (q.has(/tangent|secant|exterior|⌒|diagonal|chord/i) || q.arcs.length || q.lengths.length) return beyond();
  const m = q.match(/□\s*([A-Z]{4})(?![A-Za-z])/) || q.match(/quadrilateral\s+([A-Z]{4})(?![A-Za-z])/i) || q.match(/(?<![A-Za-z])([A-Z]{4})\s+is\s+(?:a\s+)?cyclic/);
  if (!m || new Set(m[1]).size !== 4) return unsure(T`Name the quadrilateral, for example "ABCD is a cyclic quadrilateral".`);
  const names = m[1];
  const vertex = n => {
    if (n.length === 1) return names.indexOf(n);
    if (n.length !== 3) return -1;
    const i = names.indexOf(n[1]);
    if (i < 0) return -1;
    const next = names[(i + 1) % 4], prev = names[(i + 3) % 4];
    return (n[0] === next && n[2] === prev) || (n[0] === prev && n[2] === next) ? i : -1;
  };
  const given = q.angles.map(a => Object.assign(a, { i: vertex(a.name) }));
  if (!given.length) return missing();
  if (given.some(a => a.i < 0)) return beyond();
  const w = q.want([["ang", ANG], ["x", /(?<![A-Za-z])x(?![A-Za-z])/]]);
  if (!w.clean || !w.found.length) return unclear();
  const asked = w.all("ang").map(f => vertex(f.g[0]));
  if (given.length === 1 && !given[0].expr) {
    const i = given[0].i;
    if (w.has("x") || asked.some(j => j !== (i + 2) % 4)) return beyond();
    given[0].ok = true;
    return { id: "cyclic", values: Object.assign(numbers({ x: given[0] }), { names, which: String(i) }) };
  }
  if (given.length === 2 && given.every(a => a.expr)) {
    const [p, r] = given[0].i <= given[1].i ? given : [given[1], given[0]];
    if (r.i - p.i !== 2 || asked.some(j => j !== p.i && j !== r.i)) return beyond();
    p.ok = r.ok = true;
    q.used.push(...[]);
    return { id: "cyclic-x", values: { names, pair: String(p.i), a: p.a, b: p.b, c: r.a, d: r.b } };
  }
  return beyond();
}

/* ---------- arcs, central and inscribed angles ---------- */
function arcAngle(q) {
  if (!q.has(/circle|arc|⌒|centre|inscribed/i) || q.has(/tangent|secant|chords|cyclic|inter(?:sect)|sector|area|touch/i) || q.lengths.length) return null;
  if (!q.arcs.length && !q.angles.length) return null;
  if (q.angles.some(a => a.expr) || q.arcs.length + q.angles.length !== 1) return beyond();
  const O = centreOf(q) || "O";
  const w = q.want([["arc", ARC], ["ang", ANG]]);
  if (!w.clean || !w.found.length) return unclear();
  const items = [...q.arcs.map(a => ({ kind: "arc", n: a.name, given: a })), ...q.angles.map(a => ({ kind: "ang", n: a.name, given: a })), ...w.found.map(f => ({ kind: f.key, n: f.g[0] }))];
  let ends = null, C = null;
  const same = (x, y) => (x === ends[0] && y === ends[1]) || (x === ends[1] && y === ends[0]);
  /* the ends of the arc come from any name that shows them */
  for (const it of items) if (!ends && it.n.length >= 2) ends = it.kind === "arc" ? [it.n[0], it.n[it.n.length - 1]] : it.n.length === 3 ? [it.n[0], it.n[2]] : null;
  if (!ends || ends.includes(O) || ends[0] === ends[1]) return unclear();
  for (const it of items) {
    let type = null;
    if (it.kind === "arc") {
      if (it.n.length === 2 && same(it.n[0], it.n[1])) type = "minor";
      else if (it.n.length === 3 && same(it.n[0], it.n[2]) && ![...ends, O].includes(it.n[1]) && (!C || C === it.n[1])) { type = "major"; C = it.n[1]; }
    } else if (it.n.length === 3 && same(it.n[0], it.n[2])) {
      if (it.n[1] === O) type = "central";
      else if (!ends.includes(it.n[1]) && (!C || C === it.n[1])) { type = "inscribed"; C = it.n[1]; }
    } else if (it.n.length === 1) {
      if (it.n === O) type = "central";
      else if (!ends.includes(it.n) && (!C || C === it.n)) { type = "inscribed"; C = it.n; }
    }
    if (!type) return beyond();
    it.type = type;
  }
  const given = items.find(it => it.given);
  if (items.some(it => !it.given && it.type === given.type)) return unclear();
  given.given.ok = true;
  return { id: "arc-angle", values: Object.assign(numbers({ x: given.given }), { given: given.type, o: O, ab: ends[0] + ends[1], c: C || spare([O, ...ends], "C")[0] }) };
}

R.RULES.push(tanSecant, tanChord, angleArcs, products, threeTouching, touching, tanPoint, chordDistance, cyclic, arcAngle);
})(this);
