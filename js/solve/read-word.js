/* Reading rules for the word problems in word.js. Each rule takes its measurements out of the
   question with their units, and then every word left over must be one it expects: a word it does
   not know ("twice", "inside", "slant", "not") makes it stand aside, so that a different question is
   never answered. They are tried when the older rules have not solved the question. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const R = node ? require("./read.js") : g.SolveReader;
const { value, V } = R;

/* words that change nothing in a question */
const BASE = "a an the of is are be was it its their this that these those and also then if in on at to from with for by as find calculate determine what which how much many long far will would can do does has have where such both each respectively value length lengths cm mm m km metre metres meter meters centimetre centimetres kilometre kilometres unit units sq square respectively following side take takes now so".split(" ");
function tidy(q, words) {
  const known = new Set([...BASE, ...words.split(" ")]);
  for (const w of q.open().match(/[A-Za-z]+|\d+(?:\.\d+)?|[^\sA-Za-z0-9]/g) || []) {
    if (/^\d/.test(w)) return false;
    if (!/^[A-Za-z]/.test(w)) { if (/[,.;:?!()'"\-/]/.test(w)) continue; return false; }
    if (!known.has(w.toLowerCase())) return false;
  }
  return true;
}
function grab(q, source) {
  let got = null;
  q.take(new RegExp(source, "i"), m => { if (got) return false; got = m; });
  return got;
}
const N = `(${V})`;
const U = "\\s*(mm|cm|km|m|millimet(?:re|er)s?|centimet(?:re|er)s?|kilomet(?:re|er)s?|met(?:re|er)s?)(?![A-Za-z²^])\\.?";
const NU = N + U;
const IN_M = { mm: 0.001, cm: 0.01, m: 1, km: 1000 };
const unit = u => (/^(mm|milli)/i.test(u) ? "mm" : /^c/i.test(u) ? "cm" : /^k/i.test(u) ? "km" : "m");
const x = raw => value(raw).x;
/* a measurement in the unit the working uses */
const as = (n, u, want) => Math.round((x(n) * IN_M[unit(u)]) / IN_M[want] * 1e9) / 1e9;
const RS = "(?:\\bRs\\.?|₹)\\s*";
const PERSON = "(?:man|woman|boy|girl|person|child|observer|student)";
const RULES = [];
/* a rule that does not match leaves the question as it found it */
function rule(fn) {
  const run = q => {
    if (q.lengths.length || q.angles.length || q.arcs.length) return null;
    const n = q.used.length;
    const out = fn(q);
    if (!out) { q.used.length = n; return null; }
    out.values = Object.assign({ u: "cm" }, out.values); // the working writes its own units
    if (q.pi !== "auto") out.values.pi = q.pi;
    return out;
  };
  run.mixed = true; // each rule converts the units itself
  RULES.push(run);
}

/* ---------- lamp posts ---------- */
function person(q) {
  return grab(q, `\\b${PERSON}\\s+(?:of\\s+height\\s+|who\\s+is\\s+|is\\s+)?${NU}(?:\\s+(?:tall|high))?`) || grab(q, `${NU}\\s+(?:tall|high)\\s+${PERSON}\\b`);
}
function lampHeight(q) {
  return grab(q, `(?:lamp(?:\\s*-?\\s*post)?|light|bulb|pole)\\s+(?:is\\s+)?(?:fixed\\s+)?(?:on\\s+(?:a|the)\\s+(?:lamp\\s*)?(?:pole|post)\\s+)?(?:at\\s+(?:a\\s+)?height\\s+of\\s+|of\\s+height\\s+|is\\s+)?${NU}(?:\\s+(?:high|tall))?(?:\\s+above\\s+(?:the\\s+)?(?:level\\s+of\\s+(?:the\\s+)?)?(?:ground|street|road))?`)
    || grab(q, `${NU}\\s+(?:high|tall)\\s+(?:lamp(?:\\s*-?\\s*post)?|pole)`);
}
const LAMP = "lamp light bulb street pole post fixed above level road ground base foot casts cast casting shadow tall high height her his he she person man woman boy girl child observer student away stands standing is";
rule(q => {
  if (!q.has(/\b(?:lamp|bulb|light)/i) || !q.has(/shadow/i) || !q.has(/how\s+far|distance/i) || q.has(/walk/i)) return null;
  const s = grab(q, `shadow\\s+(?:of\\s+(?:length\\s+)?|is\\s+|measuring\\s+)${NU}(?:\\s+long)?`) || grab(q, `${NU}\\s+long\\s+shadow`);
  const p = s && person(q), h = p && lampHeight(q);
  if (!h || !tidy(q, LAMP + " distance between")) return null;
  const H = as(h[1], h[2], "m"), own = as(p[1], p[2], "m"), sh = as(s[1], s[2], "m");
  return H > own ? { id: "wp-lamp-far", values: { H, h: own, s: sh } } : null;
});
rule(q => {
  if (!q.has(/\b(?:lamp|bulb|light)/i) || !q.has(/shadow/i) || !q.has(/walk\w*\s+away/i) || !q.has(/(?:length\s+of\s+(?:his|her|the)\s+shadow|how\s+long\s+(?:is|will)\s+(?:his|her|the)\s+shadow)/i) || !q.has(/after/i)) return null;
  const sp = grab(q, `${N}\\s*(m|cm)\\s*(?:\\/|per\\s+)\\s*(?:s|sec|second)\\b\\.?`);
  const t = sp && grab(q, `after\\s+${N}\\s*(?:seconds|second|sec|s)\\b`);
  const p = t && person(q), h = p && lampHeight(q);
  if (!h || !tidy(q, LAMP + " walking walks speed rate second seconds after")) return null;
  const H = as(h[1], h[2], "m"), own = as(p[1], p[2], "m");
  return H > own ? { id: "wp-lamp-walk", values: { H, h: own, v: as(sp[1], sp[2], "m"), t: x(t[1]) } } : null;
});

/* ---------- Pythagoras ---------- */
rule(q => {
  if (!q.has(/\b(?:tree|pole)\b/i) || !q.has(/\b(?:broke|broken|breaks)\b/i) || q.has(/°|\bangle\b/i)) return null;
  if (!q.has(/(?:original|total|full|actual|initial)\s+(?:height|length)|height\s+of\s+the\s+(?:tree|pole)/i)) return null;
  const h = grab(q, `(?:broke|broken|breaks)\\s+(?:at\\s+)?(?:(?:a\\s+)?(?:height|point)\\s+(?:of\\s+)?)?(?:at\\s+)?${NU}\\s+(?:from|above)\\s+(?:the\\s+)?ground`);
  const d = h && (grab(q, `${NU}\\s+(?:away\\s+)?from\\s+(?:the\\s+)?(?:base|foot|bottom|root)`) || grab(q, `distance\\s+of\\s+${NU}\\s+from`));
  if (!d || !tidy(q, "tree pole vertical storm wind broke broken breaks height point above ground top end touches touched touching meets distance away base foot bottom root original total full actual initial before breaking straight upright")) return null;
  return { id: "wp-broken", values: { h: as(h[1], h[2], "m"), d: as(d[1], d[2], "m") } };
});
rule(q => {
  if (!q.has(/\bwire\b/i) || !q.has(/how\s+far|distance/i) || !q.has(/\bpole\b/i) || q.has(/°|\bangle\b/i)) return null;
  const a = grab(q, `pole\\s+(?:of\\s+height\\s+)?${NU}(?:\\s+(?:high|tall))?`) || grab(q, `${NU}\\s+(?:high|tall)\\s+(?:vertical\\s+)?pole`);
  const c = a && (grab(q, `wire\\s+(?:of\\s+length\\s+)?${NU}(?:\\s+long)?`) || grab(q, `${NU}\\s+long\\s+(?:guy\\s+)?wire`) || grab(q, `is\\s+${NU}\\s+long`));
  if (!c || !tidy(q, "guy wire attached vertical upright pole height stake other end base foot ground should driven fixed tied that taut tight top point distance between")) return null;
  const A = as(a[1], a[2], "m"), C = as(c[1], c[2], "m");
  return C > A ? { id: "wp-upright", values: { a: A, c: C } } : null;
});
const DIR = "(east|west|north|south)(?:wards?)?\\b";
const AT_RIGHT = (a, b) => /east|west/.test(a) !== /east|west/.test(b);
const GOING = "goes go went walks walk walked travels travel travelled drives drive drove sails sail sailed rides ride cycles cycle flies fly flew moves move due towards east west north south eastward westward northward southward then he she his her him they them man woman boy girl person cyclist car ship ships boat boats train bus first after again starting start starts point position place initial original distance leave leaves left same port harbour station time one other two another apart between";
rule(q => {
  if (!q.has(/\b(?:east|west|north|south)/i) || q.has(/per\s+(?:hour|h\b|second)|\/\s*h|speed|kmph/i)) return null;
  const part = q.has(/how\s+far\s+apart|distance\s+between/i);
  const walk = q.has(/\bthen\b/i) && q.has(/distance\s+from\s+(?:the\s+|his\s+|her\s+)?(?:starting|initial|original)|how\s+far\s+is\s+(?:he|she)\s+(?:now\s+)?from/i);
  if (part === walk) return null;
  if (part && !q.has(/\bsame\s+(?:time|port|point|place|harbour|station)|\bsimultaneously\b/i)) return null;
  const leg = () => grab(q, `${NU}\\s+(?:(?:due|towards(?:\\s+the)?|to(?:\\s+the)?)\\s+)?${DIR}`);
  const a = leg(), b = a && leg();
  if (!b || !tidy(q, GOING + " simultaneously")) return null;
  const da = a[3].toLowerCase(), db = b[3].toLowerCase(), u = unit(a[2]) === "km" ? "km" : "m";
  return AT_RIGHT(da, db) ? { id: "wp-legs", values: { mode: part ? "part" : "walk", a: as(a[1], a[2], u), da, b: as(b[1], b[2], u), db, unit: u } } : null;
});
rule(q => {
  if (!q.has(/\b(?:east|west|north|south)/i) || !q.has(/how\s+far\s+apart|distance\s+between/i) || !q.has(/\bsame\b/i)) return null;
  const SPEED = `${N}\\s*(?:km\\s*(?:\\/|per\\s+)\\s*(?:hr|hour|h)\\b\\.?|kmph\\b)`;
  const leg = () => {
    let m = grab(q, `\\b${DIR}\\s+(?:at\\s+(?:a\\s+|the\\s+)?(?:speed\\s+of\\s+|rate\\s+of\\s+)?|with\\s+(?:a\\s+)?speed\\s+of\\s+)${SPEED}`);
    if (m) return { dir: m[1], v: x(m[2]) };
    m = grab(q, `at\\s+(?:a\\s+speed\\s+of\\s+)?${SPEED}\\s+(?:(?:due|towards(?:\\s+the)?)\\s+)?${DIR}`);
    return m ? { dir: m[2], v: x(m[1]) } : null;
  };
  const a = leg(), b = a && leg();
  const t = b && grab(q, `after\\s+${N}\\s*(?:hours|hour|hrs|hr|h)\\b\\.?`);
  if (!t || !tidy(q, GOING + " aeroplane aeroplanes airplane airplanes plane planes airport flies fly flying speed rate km per hour hours vehicle vehicles cars trains ships")) return null;
  const da = a.dir.toLowerCase(), db = b.dir.toLowerCase();
  return AT_RIGHT(da, db) ? { id: "wp-speeds", values: { v1: a.v, da, v2: b.v, db, t: x(t[1]) } } : null;
});
rule(q => {
  if (!q.has(/\bdiagonal/i) || !q.has(/\bsave/i)) return null;
  let l, b;
  const long = grab(q, `${NU}\\s+long`), wide = long && grab(q, `${NU}\\s+(?:wide|broad)`);
  if (wide) { l = long; b = wide; }
  else {
    l = grab(q, `length\\s+(?:is\\s+|of\\s+)?${NU}`); b = l && grab(q, `(?:breadth|width)\\s+(?:is\\s+|of\\s+)?${NU}`);
    if (!b) return null;
  }
  if (!tidy(q, "boy girl man woman person student walks walk walking goes going along diagonal rectangular rectangle field ground park plot garden long wide broad length breadth width instead two sides adjacent distance saved save saves he she cross crosses crossing across one corner opposite")) return null;
  return { id: "wp-saved", values: { l: as(l[1], l[2], "m"), b: as(b[1], b[2], "m") } };
});

/* ---------- circles on the ground ---------- */
rule(q => {
  if (!q.has(/\bwheel/i) || !q.has(/revolutions?|rotations?/i) || !q.has(/how\s+many|number\s+of/i)) return null;
  const k = grab(q, `\\b(radius|diameter)\\s+(?:of\\s+(?:a\\s+|the\\s+|each\\s+)?(?:circular\\s+)?(?:car\\s+|cycle\\s+|bicycle\\s+)?wheel\\s+(?:of\\s+(?:a\\s+)?(?:car|cycle|bicycle|bus|truck|vehicle|scooter)\\s+)?)?(?:is\\s+|of\\s+)?${NU}`);
  const d = k && (grab(q, `(?:cover|covering|travel|travelling|go|run|move)(?:s)?\\s+(?:a\\s+distance\\s+of\\s+)?${NU}`) || grab(q, `distance\\s+of\\s+${NU}`));
  if (!d || !tidy(q, "number revolutions revolution rotations rotation made make makes wheel wheels car cycle bicycle bus truck vehicle scooter circular radius diameter distance cover covering travel travelling go run move complete completely order required need")) return null;
  return { id: "wp-wheel", values: { know: k[1].toLowerCase() === "radius" ? "r" : "d", x: as(k[2], k[3], "cm"), D: as(d[1], d[2], "m") } };
});
rule(q => {
  if (!q.has(/\bcost\b/i) || !q.has(/circular|circle/i) || !q.has(/fenc|plough|turf|level|pav|grass/i)) return null;
  const PLACE = "(?:garden|field|park|plot|ground|land|farm|lawn|pond)";
  let m = grab(q, `\\b(radius|diameter|circumference)\\s+of\\s+(?:a\\s+|the\\s+)?circular\\s+${PLACE}\\s+is\\s+${NU}`)
    || grab(q, `\\bcircular\\s+${PLACE}\\s+(?:of\\s+|with\\s+|has\\s+(?:a\\s+)?|having\\s+)(radius|diameter|circumference)\\s+(?:of\\s+|is\\s+)?${NU}`);
  if (!m) return null;
  const rate = grab(q, `(?:at\\s+(?:the\\s+rate\\s+of\\s+)?)?${RS}${N}\\s*(?:per|a|\\/)\\s*(sq\\.?\\s*(?:m|met(?:re|er))|square\\s+met(?:re|er)|m\\s*\\^\\s*2|metre|meter|m)(?![A-Za-z^])\\.?`);
  if (!rate) return null;
  const area = /sq|square|\^/i.test(rate[2]), fence = q.has(/fenc/i);
  if (fence === area || !tidy(q, "cost fencing fence fenced ploughing plough ploughed turfing levelling paving grass circular circle garden field park plot ground land farm lawn pond radius diameter circumference rate per metre around round it total laying")) return null;
  return { id: "wp-field", values: { what: fence ? "fence" : "plough", know: { radius: "r", diameter: "d", circumference: "C" }[m[1].toLowerCase()], x: as(m[2], m[3], "m"), rate: x(rate[1]) } };
});
rule(q => {
  if (!q.has(/circular|circle/i) || !q.has(/area\s+of\s+(?:the\s+|this\s+)?(?:path|road|track|footpath|walk\s*way)/i) || !q.has(/surround|around|round|outside/i)) return null;
  const w = grab(q, `(?:path|road|track|footpath|walk\\s*way)\\s+(?:of\\s+width\\s+|which\\s+is\\s+)?${NU}(?:\\s+(?:wide|broad))?`)
    || grab(q, `${NU}\\s+(?:wide|broad)\\s+(?:circular\\s+)?(?:path|road|track|footpath|walk\\s*way)`);
  const k = w && grab(q, `\\b(radius|diameter)\\s+(?:is\\s+|of\\s+)?${NU}`);
  if (!k || !tidy(q, "circular circle pool pond garden park field lawn ground flower bed radius diameter surrounded surrounds around round outside it path road track footpath walk way wide broad width area uniform runs built there which")) return null;
  return { id: "wp-path", values: { know: k[1].toLowerCase() === "radius" ? "r" : "d", x: as(k[2], k[3], "m"), w: as(w[1], w[2], "m") } };
});
rule(q => {
  if (!q.has(/corner/i) || !q.has(/graz/i) || !q.has(/square/i) || q.has(/\bnot\b|cannot|remain|ungrazed/i)) return null;
  const rope = grab(q, `rope\\s+(?:of\\s+length\\s+)?${NU}(?:\\s+long)?`) || grab(q, `${NU}\\s+long\\s+rope`);
  const side = rope && grab(q, `side\\s+(?:of\\s+length\\s+|is\\s+)?${NU}`);
  if (!side || !tidy(q, "horse cow goat buffalo calf animal tied tethered peg pole one corner square field ground plot grass rope long length side area part in which graze grazed grazing it")) return null;
  const a = as(side[1], side[2], "m"), r = as(rope[1], rope[2], "m");
  return r <= a ? { id: "wp-graze", values: { a, r } } : null;
});

/* ---------- round things in daily life ---------- */
const ROUND = "(?:coins?|wheels?|plates?|discs?|gears?|rings?|pulleys?)";
const ROUND_WORDS = "two small big circular coin coins wheel wheels plate plates disc discs gear gears ring rings pulley pulleys touch touches touching each one other another externally internally radii radius distance between centres centers centre center them";
rule(q => {
  if (!q.has(new RegExp(`\\b${ROUND}\\b`, "i")) || q.has(/\bcircles?\b|three|tangent/i) || !q.has(/touch/i)) return null;
  const ext = q.has(/externally/i), int = q.has(/internally/i);
  if (ext === int) return null;
  const given = grab(q, `distance\\s+between\\s+(?:their|the)\\s+cent(?:res|ers)\\s+is\\s+${NU}`);
  if (given) {
    if (!ext) return null; // touching inside, the other one could be bigger or smaller
    const one = grab(q, `radius\\s+of\\s+(?:one|the\\s+first)\\s+(?:${ROUND}\\s+)?is\\s+${NU}`);
    if (!one || !q.has(/radius\s+of\s+the\s+(?:other|second)/i) || !tidy(q, ROUND_WORDS + " first second")) return null;
    const u = unit(given[2]) === "m" ? "m" : "cm";
    const d = as(given[1], given[2], u), r1 = as(one[1], one[2], u);
    return d > r1 ? { id: "touching", values: { u, kind: "ext", find: "r2", r1, d, a: "A", b: "B", t: "T" } } : null;
  }
  let two = grab(q, `radii\\s+(?:are\\s+|of\\s+)?${NU}\\s+and\\s+${NU}`);
  if (!two) {
    const first = grab(q, `${ROUND}\\s+of\\s+radius\\s+${NU}`), second = first && grab(q, `${ROUND}\\s+of\\s+radius\\s+${NU}`);
    if (second) two = [first[0], first[1], first[2], second[1], second[2]];
  }
  if (!two || !q.has(/(?:find|what\s+is|determine)\s+(?:the\s+)?distance\s+between\s+(?:their|the)\s+cent(?:res|ers)/i) || !tidy(q, ROUND_WORDS)) return null;
  const u = unit(two[2]) === "m" ? "m" : "cm";
  const r1 = as(two[1], two[2], u), r2 = as(two[3], two[4], u);
  return { id: "touching", values: { u, kind: ext ? "ext" : "int", find: "d", r1, r2, a: "A", b: "B", t: "T" } };
});
/* three round things: named lengths are allowed here, so this one does not use rule() */
const threeRound = q => {
  if (q.angles.length || q.arcs.length || !q.has(new RegExp(`\\b(?:three|3)\\s+(?:circular\\s+)?${ROUND}\\b`, "i"))) return null;
  if (!q.has(/touch\w*\s+(?:each\s+other|one\s+another)\s+externally|externally\s+touch\w*\s+(?:each\s+other|one\s+another)/i) || !q.has(/radius\s+of\s+each|radii\s+of/i)) return null;
  const used = q.used.length;
  let ab, bc, ca, u, names = "ABC";
  const c = q.match(/cent(?:res|ers)\s+(?:are\s+|at\s+)?([A-Z])\s*,\s*([A-Z])\s*(?:and|,|&)\s*([A-Z])(?![A-Za-z])/);
  if (c) {
    names = c[1] + c[2] + c[3];
    const sides = [q.seg(c[1], c[2]), q.seg(c[2], c[3]), q.seg(c[3], c[1])];
    if (q.lengths.length !== 3 || !sides.every(Boolean)) return null;
    u = /\d\s*m(?![a-z])/i.test(q.s) && !/cm|mm/i.test(q.s) ? "m" : "cm";
    [ab, bc, ca] = sides.map(l => l.x);
    q.take(new RegExp(`(?<![A-Za-z])[A-Z]{2}\\s*=\\s*(?:${V})(?:\\s*(?:cm|m)(?![A-Za-z]))?`, "g"), () => true);
    q.take(/cent(?:res|ers)\s+(?:are\s+|at\s+)?[A-Z]\s*,\s*[A-Z]\s*(?:and|,|&)\s*[A-Z](?![A-Za-z])/, () => true);
  } else {
    if (q.lengths.length) return null;
    const m = grab(q, `distances?\\s+between\\s+(?:their|the)\\s+cent(?:res|ers)\\s+(?:are|is)\\s+${NU}\\s*,\\s*${NU}\\s*(?:and|,)\\s*${NU}`);
    if (!m) return null;
    u = unit(m[2]) === "m" ? "m" : "cm";
    [ab, bc, ca] = [as(m[1], m[2], u), as(m[3], m[4], u), as(m[5], m[6], u)];
  }
  if (!tidy(q, ROUND_WORDS + " three with if distances")) { q.used.length = used; return null; }
  return { id: "three-touching", values: { u, find: "radii", ab, bc, ca, names } };
};
threeRound.mixed = false;
RULES.push(threeRound);
/* a straight path or road across a round park is a chord of the circle */
const GROUND = "(?:park|garden|pond|field|ground|plot|lawn|pool|table|lake)";
const ACROSS = "(?:chord|path|road|bridge|walkway|walk\\s+way)";
rule(q => {
  if (!q.has(new RegExp(`circular\\s+${GROUND}`, "i")) || q.has(/tangent|through|around|surround|outside|two\s+chords|parallel|angle|area|cost/i)) return null;
  const chordWord = q.has(/\bchord\b/i), joins = q.has(/join(?:s|ing)\s+two\s+points\s+on\s+(?:its|the)\s+(?:boundary|edge|circumference)/i);
  if (!chordWord && !joins) return null;
  const k = grab(q, `\\b(radius|diameter)\\s+(?:of\\s+(?:a\\s+|the\\s+)?(?:circular\\s+)?${GROUND}\\s+)?(?:is\\s+|of\\s+)?${NU}`);
  const far = grab(q, `distance\\s+of\\s+(?:the|this)\\s+${ACROSS}\\s+from\\s+(?:the\\s+)?cent(?:re|er)(?:\\s+of\\s+the\\s+${GROUND})?\\s+is\\s+${NU}`) || grab(q, `${NU}\\s+(?:away\\s+)?from\\s+(?:the\\s+|its\\s+)?cent(?:re|er)`);
  const chord = grab(q, `${ACROSS}\\s+(?:of\\s+it\\s+)?(?:(?:which\\s+)?is\\s+|of\\s+length\\s+)?${NU}(?:\\s+long)?`) || grab(q, `${NU}\\s+long\\s+(?:straight\\s+)?${ACROSS}`) || ((chordWord || joins) ? grab(q, `is\\s+${NU}\\s+long`) : null);
  const find = q.has(new RegExp(`(?:find|what\\s+is|determine)\\s+(?:the\\s+)?(?:shortest\\s+|perpendicular\\s+)?distance\\s+of\\s+(?:the|this)\\s+${ACROSS}\\s+from\\s+(?:the\\s+|its\\s+)?cent(?:re|er)`, "i")) || q.has(/(?:find|what\s+is|determine)\s+its\s+distance\s+from\s+the\s+cent/i) ? "dist"
    : q.has(new RegExp(`(?:find|what\\s+is|determine)\\s+(?:the\\s+)?length\\s+of\\s+(?:the|this)\\s+${ACROSS}`, "i")) ? "chord"
    : q.has(new RegExp(`(?:find|what\\s+is|determine)\\s+(?:the\\s+)?radius\\s+of\\s+(?:the|this)\\s+(?:circular\\s+)?${GROUND}`, "i")) ? "radius" : null;
  if (!find || [k, chord, far].filter(Boolean).length !== 2 || (find === "dist" ? far : find === "chord" ? chord : k)) return null;
  if (!tidy(q, "circular park garden pond field ground plot lawn pool table lake straight chord path road bridge walkway walk way joining joins join two points point on boundary edge circumference radius diameter long length distance from centre center away shortest perpendicular there runs lies across built made which")) return null;
  const first = chord || k;
  const u = unit(first[first.length - 1]) === "m" ? "m" : "cm";
  const values = { u, find, o: "O", ab: "AB", m: "M" };
  if (k) values.r = as(k[2], k[3], u) / (k[1].toLowerCase() === "diameter" ? 2 : 1);
  if (chord) values.c = as(chord[1], chord[2], u);
  if (far) values.h = as(far[1], far[2], u);
  return { id: "chord-distance", values };
});

/* ---------- places on a map ---------- */
const AT = "(?:(?<![A-Za-z])([A-Z])\\s*)?\\(\\s*(-?\\s*\\d+(?:\\.\\d+)?)\\s*,\\s*(-?\\s*\\d+(?:\\.\\d+)?)\\s*\\)";
const PLACES = "house houses school schools library post office bank shop shops town towns village villages friend friends boy boys girl girls tree trees pole poles";
function places(q, count) {
  const pts = [];
  q.take(new RegExp(AT, "g"), m => { pts.push({ name: m[1], x: +m[2].replace(/\s/g, ""), y: +m[3].replace(/\s/g, "") }); });
  return pts.length === count ? pts : null;
}
const MAP_WORDS = PLACES + " two three situated located standing stands sitting seated at point points coordinates map on positions position them between their there is are built to be";
rule(q => {
  if (!q.has(/mid\s*-?\s*way|half\s*-?\s*way|exactly\s+(?:in\s+the\s+)?middle|mid\s*-?\s*point/i) || !q.has(/coordinates/i)) return null;
  const pts = places(q, 2);
  if (!pts || !tidy(q, MAP_WORDS + " midway halfway half mid middle exactly point lamp placed kept fixed")) return null;
  const given = pts.map((p, i) => p.name || "AB"[i]);
  if (new Set(given).size !== 2) return null;
  const m = [..."MNPQ"].find(c => !given.includes(c));
  return { id: "midpoint", values: { u: "none", find: "mid", a: given[0], b: given[1], m, x1: pts[0].x, y1: pts[0].y, x2: pts[1].x, y2: pts[1].y } };
});
rule(q => {
  if (!q.has(/triangle/i) || !q.has(/formed/i) || q.has(/centroid|slope|mid|circum|in-?centre|ratio|type|kind/i)) return null;
  const find = q.has(/perimeter\s+and\s+(?:the\s+)?area|area\s+and\s+(?:the\s+)?perimeter/i) ? "both" : q.has(/perimeter/i) ? "perimeter" : q.has(/\barea\b/i) ? "area" : null;
  const pts = find && places(q, 3);
  if (!pts || !tidy(q, MAP_WORDS + " triangle formed by these joining perimeter area")) return null;
  const given = pts.map(p => p.name), names = given.every(Boolean) && new Set(given).size === 3 ? given.join("") : "ABC";
  return { id: "x-tri", values: { u: "none", x1: pts[0].x, y1: pts[0].y, x2: pts[1].x, y2: pts[1].y, x3: pts[2].x, y3: pts[2].y, find, names } };
});

/* ---------- solids in daily life ---------- */
rule(q => {
  if (!q.has(/\bwell\b/i) || !q.has(/embankment|bank|platform|ring/i) || !q.has(/height\s+of\s+(?:the\s+|this\s+)?(?:embankment|bank|platform)/i)) return null;
  const k = grab(q, `\\bwell\\s+(?:of\\s+|with\\s+|having\\s+)?(diameter|radius)\\s+(?:of\\s+)?${NU}`) || grab(q, `\\b(diameter|radius)\\s+(?:of\\s+(?:a|the)\\s+(?:circular\\s+)?well\\s+)?(?:is\\s+)?${NU}`);
  const h = k && (grab(q, `${NU}\\s+deep`) || grab(q, `depth\\s+(?:of\\s+|is\\s+)?${NU}`));
  const w = h && (grab(q, `width\\s+(?:of\\s+|is\\s+)?${NU}`) || grab(q, `${NU}\\s+(?:wide|broad)`));
  if (!w || !tidy(q, "well diameter radius dug digging deep depth earth soil mud taken out removed spread spreading evenly uniformly all around round it shape circular ring width wide broad form formed make made embankment bank platform height which")) return null;
  const d = as(k[2], k[3], "m") * (k[1].toLowerCase() === "radius" ? 2 : 1);
  return { id: "wp-well", values: { d, h: as(h[1], h[2], "m"), w: as(w[1], w[2], "m") } };
});
const BY = `\\s*x\\s*`;
const MAYBE = "(?:\\s*(mm|cm|m)(?![A-Za-z]))?";
rule(q => {
  if (!q.has(/\bbricks?\b/i) || !q.has(/\bwall\b/i) || !q.has(/how\s+many|number\s+of/i)) return null;
  const b = grab(q, `bricks?\\s+(?:of\\s+(?:size|dimensions?|measurements?)\\s+|each\\s+(?:of\\s+size\\s+|measuring\\s+)|measuring\\s+|of\\s+)?${N}${MAYBE}${BY}${N}${MAYBE}${BY}${NU}`);
  if (!b) return null;
  const brick = [as(b[1], b[2] || b[6], "cm"), as(b[3], b[4] || b[6], "cm"), as(b[5], b[6], "cm")];
  let wall;
  const whole = grab(q, `wall\\s+(?:of\\s+(?:size|dimensions?)\\s+|measuring\\s+)?${N}${MAYBE}${BY}${N}${MAYBE}${BY}${NU}`);
  if (whole) wall = [as(whole[1], whole[2] || whole[6], "cm"), as(whole[3], whole[4] || whole[6], "cm"), as(whole[5], whole[6], "cm")];
  else {
    const side = (words, noun) => grab(q, `${NU}\\s+(?:${words}|in\\s+${noun})`) || grab(q, `${noun}\\s+(?:of\\s+|is\\s+)?${NU}`);
    const l = side("long", "length"), h = l && side("high|tall", "height"), t = h && side("thick|wide|broad", "(?:thickness|width|breadth)");
    if (!t) return null;
    wall = [l, h, t].map(m => as(m[1], m[2], "cm"));
  }
  if (!tidy(q, "number bricks brick size dimensions measurements each measuring needed required build built construct constructing make wall long high tall thick wide broad length height thickness width breadth there used")) return null;
  return { id: "wp-bricks", values: { L: wall[0], H: wall[1], W: wall[2], l: brick[0], b: brick[1], h: brick[2] } };
});
rule(q => {
  if (!q.has(/\bcoins?\b/i) || !q.has(/melt/i) || !q.has(/how\s+many|number\s+of/i) || !q.has(/cuboid/i)) return null;
  const d = grab(q, `diameter\\s+(?:of\\s+)?${NU}`), t = d && grab(q, `thickness\\s+(?:of\\s+)?${NU}`);
  const b = t && grab(q, `cuboid\\s+(?:of\\s+(?:dimensions?|size|measurements?)\\s+|measuring\\s+)?${N}${MAYBE}${BY}${N}${MAYBE}${BY}${NU}`);
  if (!b || !tidy(q, "number coins coin silver gold copper metal diameter thickness must should melted melting form formed make made cuboid dimensions size measurements measuring required needed obtain there")) return null;
  return { id: "wp-coins", values: { d: as(d[1], d[2], "cm"), t: as(t[1], t[2], "cm"), a: as(b[1], b[2] || b[6], "cm"), b: as(b[3], b[4] || b[6], "cm"), c: as(b[5], b[6], "cm") } };
});
rule(q => {
  if (!q.has(/\brod\b/i) || !q.has(/\bwire\b/i) || !q.has(/(?:thickness|diameter)\s+of\s+(?:the\s+|this\s+)?wire/i)) return null;
  const k = grab(q, `\\brod\\s+of\\s+(diameter|radius)\\s+${NU}`);
  const W = k && (grab(q, `wire\\s+(?:of\\s+length\\s+)${NU}`) || grab(q, `wire\\s+${NU}\\s+long`) || grab(q, `${NU}\\s+long\\s+wire`));
  const l = W && grab(q, `length\\s+(?:of\\s+)?${NU}`);
  if (!l || !tidy(q, "rod copper iron metal steel brass aluminium cylindrical diameter radius length drawn into wire uniform thickness long")) return null;
  const d = as(k[2], k[3], "cm") * (k[1].toLowerCase() === "radius" ? 2 : 1);
  return { id: "wp-rod", values: { d, l: as(l[1], l[2], "cm"), W: as(W[1], W[2], "m") } };
});
/* "diameter 12 cm and height 15 cm", in either order */
function pair(q, lead) {
  const WHAT = "(?:base\\s+)?(diameter|radius|height|depth)\\s+(?:of\\s+|is\\s+)?";
  const m = grab(q, `${lead}${WHAT}${NU}\\s+(?:and\\s+)?${WHAT}${NU}`);
  if (!m) return null;
  const got = {};
  for (const [k, n, u] of [[m[1], m[2], m[3]], [m[4], m[5], m[6]]]) {
    const key = k.toLowerCase();
    got[key === "radius" || key === "diameter" ? "d" : "h"] = as(n, u, "cm") * (key === "radius" ? 2 : 1);
  }
  return got.d && got.h ? got : null;
}
rule(q => {
  if (!q.has(/ice\s*-?\s*cream/i) || !q.has(/hemispher/i) || !q.has(/\bcones?\b/i) || !q.has(/how\s+many|number\s+of/i)) return null;
  const big = pair(q, "cylind\\w+[^.?]*?\\b"), small = big && pair(q, "cones?\\s+(?:of|having|with)\\s+");
  if (!small || !tidy(q, "container vessel box shaped like right circular cylinder cylindrical having diameter radius height depth full ice cream icecream filled filling fill into cones cone hemispherical hemisphere shape top number which can be")) return null;
  return { id: "wp-icecream", values: { D: big.d, H: big.h, d: small.d, h: small.h } };
});
rule(q => {
  if (!q.has(/bucket|cylind/i) || !q.has(/conical\s+heap/i) || !q.has(/(?:find|what\s+is)\s+(?:the\s+)?radius\s+of\s+(?:the\s+)?(?:conical\s+)?heap|find\s+the\s+radius/i)) return null;
  const tall = grab(q, `height\\s+of\\s+(?:the\\s+)?(?:conical\\s+)?heap\\s+is\\s+${NU}`) || grab(q, `heap\\s+(?:of\\s+)?height\\s+${NU}`);
  const big = tall && pair(q, "(?:bucket|cylinder)\\s+(?:of|with|having)\\s+");
  if (!big || !tidy(q, "cylindrical cylinder bucket height base radius diameter filled full sand earth grain wheat rice emptied poured ground conical heap formed forms made")) return null;
  return { id: "men-recast", values: { ashape: "cylinder", ar: big.d / 2, ah: big.h, an: 1, bshape: "cone", bh: as(tall[1], tall[2], "cm"), x: "r", bn: 1 } };
});
/* a stick measured in centimetres beside a tower's shadow in metres */
rule(q => {
  if (!q.has(/shadow/i) || !q.has(/same\s+(?:time|instant|moment)/i) || q.has(/lamp|angle|elevation/i)) return null;
  const SHADE = `casts\\s+(?:a\\s+)?shadow\\s+(?:of\\s+(?:length\\s+)?)?${NU}(?:\\s+long)?`;
  const own = grab(q, `(?:stick|rod)\\s+(?:of\\s+(?:length|height)\\s+)?${NU}(?:\\s+(?:long|tall|high))?\\s+${SHADE}`);
  const far = own && grab(q, `(?:tower|building|tree|pole|flag\\s*pole)\\s+${SHADE}`);
  if (!far || !q.has(/(?:find|determine|calculate|what\s+is)\s+(?:the\s+)?height\s+of\s+(?:the\s+)?(?:tower|building|tree|pole|flag\s*pole)/i)) return null;
  if (!tidy(q, "vertical stick rod pole long tall high casts shadow same time instant moment while when tower building tree flag height")) return null;
  const u = unit(far[2]);
  if (unit(own[2]) === u || (u !== "m" && u !== "cm")) return null; // one unit: the usual reading takes it
  return { id: "x-shade", values: { h: as(own[1], own[2], u), s: as(own[3], own[4], u), S: x(far[1]), u } };
});
rule(q => {
  if (!q.has(/\btent\b/i) || !q.has(/conic|\bcone\b/i) || !q.has(/canvas|cloth/i)) return null;
  const k = grab(q, `\\b(radius|diameter)\\s+(?:of\\s+(?:its|the)\\s+base\\s+|of\\s+(?:a\\s+|the\\s+)?(?:conical\\s+)?tent\\s+)?(?:is\\s+|of\\s+)?${NU}`);
  const h = k && (grab(q, `${NU}\\s+high`) || grab(q, `height\\s+(?:is\\s+|of\\s+)?${NU}`));
  if (!h) return null;
  const rate = grab(q, `(?:at\\s+(?:the\\s+rate\\s+of\\s+)?)?${RS}${N}\\s*(?:per|a|\\/)\\s*(?:sq\\.?\\s*(?:m|met(?:re|er))|square\\s+met(?:re|er)|m\\s*\\^\\s*2)(?![A-Za-z])\\.?`);
  const wide = grab(q, `(?:width\\s+(?:of\\s+)?${NU}|${NU}\\s+wide)`);
  const mode = rate && !wide && q.has(/\bcost\b/i) ? "cost" : wide && !rate && q.has(/length\s+of\s+(?:the\s+)?(?:canvas|cloth)|how\s+much\s+(?:length|canvas|cloth)|how\s+many\s+metres/i) ? "width"
    : !rate && !wide && q.has(/area\s+of\s+(?:the\s+)?(?:canvas|cloth)|how\s+much\s+(?:canvas|cloth)/i) ? "area" : null;
  if (!mode || !tidy(q, "conical tent cone radius diameter base height high canvas cloth cost required needed make making made rate per area length width wide used total")) return null;
  const r = as(k[2], k[3], "m") / (k[1].toLowerCase() === "diameter" ? 2 : 1);
  const extra = mode === "cost" ? x(rate[1]) : mode === "width" ? as(wide[1] || wide[3], wide[2] || wide[4], "m") : 1;
  return { id: "wp-tent", values: { r, h: as(h[1], h[2], "m"), mode, x: extra } };
});
rule(q => {
  if (!q.has(/hemispher/i) || !q.has(/empt/i) || !q.has(/time|how\s+long/i)) return null;
  const k = grab(q, `\\b(radius|diameter)\\s+(?:of\\s+|is\\s+)?${NU}`);
  const f = k && grab(q, `${N}\\s*(?:litres|litre|liters|liter|L)\\s*(?:per|\\/|a|every)\\s*(seconds|second|sec|minutes|minute|min|s)\\b\\.?`);
  if (!f || !tidy(q, "hemispherical tank vessel radius diameter full water connected pipe which empties empty emptied it rate litres litre per second minute time completely long whole")) return null;
  const r = as(k[2], k[3], "m") / (k[1].toLowerCase() === "diameter" ? 2 : 1);
  return { id: "wp-empty", values: { r, q: x(f[1]) / (/^m/i.test(f[2]) ? 60 : 1) } };
});
rule(q => {
  if (!q.has(/\bpipe\b/i) || !q.has(/\bfill(?:ed)?\b/i) || !q.has(/time|how\s+long/i) || q.has(/\bempt|litre|liter/i)) return null;
  const p = grab(q, `pipe\\s+(?:has\\s+|having\\s+|with\\s+|of\\s+)?(?:(?:an?\\s+)?(?:inner\\s+|internal\\s+)?)(diameter|radius)\\s+(?:of\\s+)?${NU}`);
  const s = p && grab(q, `(?:rate|speed)\\s+of\\s+${NU}\\s*(?:per|\\/|a)\\s*(seconds|second|sec|minutes|minute|min|s)\\b\\.?`);
  if (!s) return null;
  const v = grab(q, `(conical|cylindrical)\\s+(?:water\\s+)?(?:vessel|tank|container)\\s+(?:of\\s+|having\\s+|with\\s+|whose\\s+)?(diameter|radius)\\s+(?:of\\s+(?:the\\s+|its\\s+)?base\\s+)?(?:of\\s+|is\\s+)?${NU}\\s+(?:and\\s+)?(?:depth|height)\\s+(?:of\\s+|is\\s+)?${NU}`);
  if (!v || !tidy(q, "cylindrical conical pipe inner internal diameter radius base whose water flows flowing through it rate speed per second minute long would take fill filled fed being tank vessel container depth height time which empty into")) return null;
  const twice = m => (m.toLowerCase() === "radius" ? 2 : 1);
  return { id: "wp-flow", values: { pd: as(p[2], p[3], "cm") * twice(p[1]), v: as(s[1], s[2], "m"), per: /^m/i.test(s[3]) ? "min" : "sec", shape: /^con/i.test(v[1]) ? "cone" : "cyl", vd: as(v[3], v[4], "cm") * twice(v[2]), vh: as(v[5], v[6], "cm") } };
});
rule(q => {
  if (!q.has(/\broller\b/i) || !q.has(/area/i) || !q.has(/revolutions?|rotations?/i) || q.has(/\bcost\b/i)) return null;
  const d = grab(q, `diameter\\s+of\\s+(?:a\\s+|the\\s+)?(?:road\\s*-?\\s*)?roller\\s+is\\s+${NU}`) || grab(q, `roller\\s+(?:of\\s+|with\\s+|having\\s+)?diameter\\s+(?:of\\s+)?${NU}`);
  const len = d && (grab(q, `length\\s+(?:is\\s+|of\\s+)?${NU}`) || grab(q, `${NU}\\s+long`));
  const n = len && grab(q, `(?<![\\d.])(\\d+)\\s+(?:complete\\s+)?(?:revolutions|rotations)`);
  if (!n || !tidy(q, "road roller diameter length long it takes take makes make complete revolutions rotations level levelling playground ground field once area whole")) return null;
  return { id: "wp-roll", values: { d: as(d[1], d[2], "cm"), len: as(len[1], len[2], "cm"), n: +n[1] } };
});
rule(q => {
  if (!q.has(/bucket|frustum/i) || !q.has(/holds?|capacity/i) || !q.has(/(?:find|what\s+is)\s+(?:the\s+|its\s+)?(?:height|depth)/i)) return null;
  const V_ = grab(q, `${N}\\s*(?:litres|litre|liters|liter)\\b`);
  const rr = V_ && grab(q, `radii\\s+of\\s+(?:the\\s+|its\\s+)?(?:top\\s+and\\s+(?:the\\s+)?bottom|bottom\\s+and\\s+(?:the\\s+)?top|circular\\s+ends|two\\s+ends|ends)(?:\\s+of\\s+(?:the\\s+)?bucket)?\\s+(?:are|is)\\s+${NU}\\s+and\\s+${NU}`);
  if (!rr || !tidy(q, "bucket form shape shaped like frustum cone holds hold water litres litre capacity radii top bottom circular ends two height depth respectively which")) return null;
  const a = as(rr[1], rr[2], "cm"), b = as(rr[3], rr[4], "cm");
  return a !== b ? { id: "wp-bucket", values: { V: x(V_[1]), R: Math.max(a, b), r: Math.min(a, b) } } : null;
});
rule(q => {
  if (!q.has(/\bsheet\b/i) || !q.has(/roll/i) || !q.has(/volume\s+of\s+(?:the\s+|this\s+)?cylinder/i)) return null;
  const along = q.has(/along\s+(?:its\s+|the\s+)?length\b/i) ? 0 : q.has(/along\s+(?:its\s+|the\s+)?(?:breadth|width)\b/i) ? 1 : -1;
  const s = along >= 0 && grab(q, `sheet\\s+(?:of\\s+(?:paper|metal|tin|cardboard)\\s+)?(?:of\\s+(?:size|dimensions?)\\s+|measuring\\s+)?${N}${MAYBE}${BY}${NU}`);
  if (!s || !tidy(q, "rectangular sheet paper metal tin cardboard size dimensions measuring rolled rolling along length breadth width form formed make cylinder volume")) return null;
  const sides = [as(s[1], s[2] || s[4], "cm"), as(s[3], s[4], "cm")];
  if (sides[0] < sides[1]) return null; // "length" has to be the longer side
  return { id: "wp-sheet", values: { a: sides[along], b: sides[1 - along] } };
});

/* ---------- heights and distances ---------- */
const angleOk = a => a === "30" || a === "45" || a === "60";
rule(q => {
  if (!q.has(/\bbridge\b/i) || !q.has(/\briver\b/i) || !q.has(/width\s+of\s+(?:the\s+)?river|how\s+wide\s+is\s+(?:the\s+)?river/i)) return null;
  const a = grab(q, `angle\\s+of\\s+(\\d+)\\s*°\\s+with\\s+(?:the\\s+|one\\s+|a\\s+)?(?:river\\s*)?(?:bank|side)(?:\\s+of\\s+(?:the\\s+)?river)?`);
  const l = a && (grab(q, `length\\s+of\\s+(?:the\\s+)?bridge(?:\\s+across\\s+(?:the\\s+)?river)?\\s+is\\s+${NU}`) || grab(q, `bridge\\s+(?:of\\s+length\\s+)?${NU}(?:\\s+long)?`) || grab(q, `${NU}\\s+long\\s+bridge`));
  if (!l || !angleOk(a[1]) || !tidy(q, "bridge across river makes making angle bank width long length wide built over")) return null;
  return { id: "wp-river", values: { len: as(l[1], l[2], "m"), a: a[1] } };
});
rule(q => {
  if (!q.has(/angles?\s+of\s+depression/i) || !q.has(/\b(?:top)\b/i) || !q.has(/\b(?:foot|bottom|base)\b/i) || !q.has(/(?:find|what\s+is|determine)\s+(?:the\s+)?height\s+of\s+the\s+(?:tower|building|pole|tree|chimney)/i)) return null;
  const seen = grab(q, `angles?\\s+of\\s+depression\\s+of\\s+(?:the\\s+)?(top|foot|bottom|base)\\s+and\\s+(?:the\\s+)?(top|foot|bottom|base)`);
  if (!seen) return null;
  const h = grab(q, `${N}${U}\\s+(?:high|tall)\\s+(?:cliff|building|hill|lighthouse|light\\s+house|tower)`) || grab(q, `(?:cliff|building|hill|lighthouse|light\\s+house)\\s+(?:of\\s+height\\s+|which\\s+is\\s+)?${N}${U}(?:\\s+(?:high|tall))?`);
  const a = h && grab(q, `(?<![\\d.])(\\d+)\\s*°\\s+and\\s+(\\d+)\\s*°`);
  if (!a || unit(h[2]) !== "m" || !angleOk(a[1]) || !angleOk(a[2])) return null;
  if (!tidy(q, "angles angle depression top foot bottom base tower building pole tree chimney cliff hill lighthouse light house as seen observed from high tall height are respectively found be")) return null;
  const topFirst = /top/i.test(seen[1]);
  if (topFirst === /top/i.test(seen[2])) return null;
  const top = topFirst ? a[1] : a[2], foot = topFirst ? a[2] : a[1], v = value(h[1]);
  return +top < +foot ? { id: "wp-cliff", values: { H: v.x, a: top, b: foot, text: v.text ? { H: v.text } : {} } } : null;
});
rule(q => {
  if (!q.has(/angle\s+of\s+elevation/i) || !q.has(/walk\w*\s+towards/i) || !q.has(/distance\s+(?:he|she|the\s+\w+)?\s*walked|how\s+far\s+(?:did\s+)?(?:he|she)\s+walk|distance\s+walked/i)) return null;
  const e = person(q);
  const h = e && (grab(q, `${NU}\\s+(?:tall|high)\\s+(?:building|tower|tree|pole|chimney)`) || grab(q, `(?:building|tower|tree|pole|chimney)\\s+(?:of\\s+height\\s+|which\\s+is\\s+)?${NU}(?:\\s+(?:tall|high))?`));
  const a = h && grab(q, `from\\s+(\\d+)\\s*°\\s+to\\s+(\\d+)\\s*°`);
  if (!a || !angleOk(a[1]) || !angleOk(a[2]) || +a[1] >= +a[2]) return null;
  if (!tidy(q, "boy girl man woman person observer child student tall high stands standing some distance away building tower tree pole chimney angle elevation his her eyes eye top increases changes becomes walks walking walked towards he she did it")) return null;
  return { id: "wp-walkup", values: { H: as(h[1], h[2], "m"), e: as(e[1], e[2], "m"), a: a[1], b: a[2] } };
});
rule(q => {
  if (!q.has(/shadow/i) || !q.has(/longer/i) || !q.has(/\bsun/i) || !q.has(/(?:find|what\s+is|determine)\s+(?:the\s+)?height/i)) return null;
  const d = grab(q, `${N}\\s*(m|metres?|meters?)(?![A-Za-z])\\.?\\s+longer`);
  const a = d && grab(q, `(?:altitude|elevation)(?:\\s+of\\s+the\\s+sun)?\\s+is\\s+(\\d+)\\s*°\\s+than\\s+(?:when\\s+)?(?:it\\s+is\\s+)?(\\d+)\\s*°`);
  if (!a || !angleOk(a[1]) || !angleOk(a[2]) || +a[1] >= +a[2]) return null;
  if (!tidy(q, "shadow tower building pole tree standing stands level plane ground found be longer when sun s altitude angle elevation than height vertical")) return null;
  const v = value(d[1]);
  return { id: "wp-longer", values: { d: v.x, a: a[1], b: a[2], text: v.text ? { d: v.text } : {} } };
});
rule(q => {
  if (!q.has(/\bkite\b/i) || !q.has(/length\s+of\s+(?:the\s+)?string|how\s+long\s+is\s+(?:the\s+)?string/i)) return null;
  const h = grab(q, `(?:height\\s+of\\s+)${N}${U}(?:\\s+(?:above|from)\\s+(?:the\\s+)?ground)?`) || grab(q, `${N}${U}\\s+(?:high|above\\s+(?:the\\s+)?ground)`);
  const a = h && (grab(q, `(?:inclination|angle)(?:\\s+(?:of|made\\s+by)\\s+(?:the\\s+)?string)?\\s+with\\s+(?:the\\s+)?ground\\s+(?:level\\s+)?is\\s+(\\d+)\\s*°`)
    || grab(q, `angle\\s+of\\s+(\\d+)\\s*°\\s+with\\s+(?:the\\s+)?ground`));
  if (!a || unit(h[2]) !== "m" || !angleOk(a[1])) return null;
  if (!tidy(q, "kite flying flies height above ground level string attached it temporarily tied point inclination angle makes made length assuming there no slack tight straight")) return null;
  const v = value(h[1]);
  return { id: "wp-kite", values: { h: v.x, a: a[1], text: v.text ? { h: v.text } : {} } };
});

R.WORDS.push(...RULES);
})(this);
