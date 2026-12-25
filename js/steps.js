/* Questions that match none of the book types are followed instruction by instruction.
   Every instruction must match one exact pattern, with every number and point in it used.
   If one instruction matches none, nothing is drawn: the reader never guesses. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const Geo = node ? require("./geometry.js") : g.Geo;
const C = node ? require("./constructions.js") : g.Constructions;
const I = node ? require("./i18n.js") : g.I18N;
const T = I.T, K = C.kit;
const { V, RAD, add, sub, mul, dot, cross, len, dist, unit, ang, polar, mid, perp, fmt, clamp, toward, foot, lineDist, angleAt, lineLine, lineCircle, circleCircle } = Geo;

/* a question that is impossible ("wrong"), or one the app is not sure of ("ask") */
function stop(kind, message) { const e = new Error(message); e.stop = kind; return e; }
const wrong = m => stop("wrong", m), unsure = m => stop("ask", m);

/* ---------- reading ---------- */
const VERB = "(?:Draw|Construct|Take|Mark|Join|Bisect|Measure|Name|From|With|Through|At|Let|Extend|Produce|Locate|Find|Divide|Taking|In)";
/* marks and spellings made uniform; the words are left as typed so a sentence can be quoted back */
function plain(text) {
  return String(text)
    .replace(/[\u00ad\u200b-\u200f\u2060\ufeff]/g, "") // unseen characters that come with pasted text
    .replace(/[\u00a0\u2009\u202f\t]/g, " ")
    .replace(/["'‘’“”`]\s*([A-Z])\s*["'‘’“”`]/g, "$1")
    .replace(/[△▲∆]/g, "Δ").replace(/(?:\bm\s*)?[∠∡]\s*/g, "∠")
    .replace(/[º˚]/g, "°")
    .replace(/\b[Ss]eg\.\s*/g, "seg ")
    .replace(new RegExp("\\s*\\n\\s*(?=" + VERB + "\\b)", "g"), ". ")
    .replace(/\s+/g, " ").trim();
}
function sentences(text) {
  return plain(text).split(/(?<![\d])\.(?=\s|$|[A-Z][a-z])|(?<=\d)\.(?=\s+[A-Za-z(]|$)|[;?!।]/)
    .map(s => s.replace(/^\s*(?:Q\.?\s*\d+\s*[.):]?|\(?[ivx]{1,4}\)|\(?\d{1,2}\)|\([a-h]\)|[a-h]\))\s*/, "").trim()).filter(s => /[A-Za-z0-9]/.test(s));
}
const TOOLS = "(?:only )?(?:a |the )?(?:ruler|scale) and (?:a |the )?compass(?:es)?(?: only)?";
function tidy(sentence) {
  return sentence
    .replace(/\b(?:[Aa]ngle)\s+(?=[A-Z]{1,3}\b)/g, "∠")
    .replace(/\b[Tt]riangle\s+(?=[A-Z]{3}\b)/g, "Δ").replace(/Δ\s+/g, "Δ")
    .replace(/\s*(?:°|\b[Dd]egrees?\b)/g, "°")
    .replace(/\b(?:cms|[Cc]entimet(?:er|re)s?)\b/g, "cm").replace(/(\d)\s*cm\b/gi, "$1 cm")
    .replace(/\b[Ll]ine[- ]?[Ss]egments?\b|\b[Ss]egments?\b|\b[Ss]eg\b/g, "seg")
    .replace(/\b([Cc])enter/g, "$1entre")
    .replace(/⊥(?:er)?/g, " perpendicular ").replace(/∥|\|\|/g, " parallel to ")
    .replace(/(?<![A-Za-z])l\s*\(\s*(?:seg )?([A-Z]{2})\s*\)/g, "$1")
    .replace(/\b[A-Z][a-z]+\b/g, w => w.toLowerCase())
    .replace(/\bA(?= (?:circle|line|seg|point|tangent|chord|perpendicular|ray|square|rectangle|rhombus|parallelogram|quadrilateral|diameter|radius|right|equilateral|isosceles|pair|median|altitude)\b)/g, "a")
    .replace(/,? without (?:using )?(?:a |the )?protractor,?/gi, "")
    .replace(/\s+/g, " ").trim()
    .replace(new RegExp("^(?:by |with the help of |using |use )" + TOOLS + ",? "), "")
    .replace(new RegExp(",? (?:by using|with the help of|using) " + TOOLS + "$"), "");
}
const LEAD = /^(?:(?:and|then|now|also|next|after that|afterwards|finally|first|firstly|secondly|further|please|hence),? )+/;

const MACRO = {
  P: n => `(?<${n}>[A-Z])`,
  E: n => `(?:(?:seg|side|chord|base|hypotenuse|diagonal|line) )?(?<${n}>[A-Z]{2})`,
  S: n => `(?:(?:seg|side) )?(?<${n}>[A-Z]{2})`,
  L: n => `(?:(?:seg|side|line|ray|chord|hypotenuse|base|diagonal|diameter|radius) )*(?<${n}>[A-Z]{2}|[lmnpqt](?![A-Za-z]))`,
  n: n => `(?<${n}>\\d+(?:\\.\\d+)?)(?: ?cm)?`,
  d: n => `(?<${n}>\\d+(?:\\.\\d+)?)°`
};
const DRAW = "(?:draw|construct|make|drop)", TAKE = "(?:take|mark|plot|locate)", A = "(?:(?:a|an|the|another|one|its|any) )?";
const MEET = "(?:,? (?:(?:which|to) )?(?:meets?|meeting|intersects?|intersecting|cuts?|cutting) (?:(?:it|{L:ml}) )?(?:at|in) (?:(?:the|a) )?(?:point )?{P:mp}|,? (?:and )?(?:name|call) (?:the |its )?foot(?: of (?:the )?perpendicular)?(?: as)? {P:fp})?";
const RULES = [];
function rule(pattern, make) {
  const source = pattern.replace(/\{MEET\}/g, MEET).replace(/\{DRAW\}/g, DRAW).replace(/\{TAKE\}/g, TAKE).replace(/\{A\}/g, A).replace(/\{([PSELnd]):(\w+)\}/g, (_, m, n) => MACRO[m](n));
  RULES.push([new RegExp("^" + source + "$"), make]);
}
const num = x => Number(x);
const listOf = s => s.split(/, and |, ?| and /).map(x => x.trim()).filter(Boolean);
const meet = q => ({ mp: q.mp || q.fp, ml: q.ml });

/* ----- circles ----- */
const circle = q => ({ k: "circle", o: q.o || q.o2, r: num(q.r) });
rule("{DRAW} {A}circle(?: (?:with|of|having))? (?:a )?(?:centre {P:o},? (?:and )?(?:with |of )?(?:a )?)?radius(?: of)?(?: =)? {n:r}(?:,? (?:and )?(?:with )?centre {P:o2})?", circle);
rule("(?:with|taking) (?:{P:o} as (?:the )?centre|centre {P:o2}),? (?:and )?(?:with )?(?:a )?radius(?: of)?(?: =)? {n:r},? {DRAW} {A}circle", circle);
rule("(?:with|taking) (?:{P:o} as (?:the )?centre|centre {P:o2}),? {DRAW} {A}circle(?: (?:of|with))? radius(?: of)?(?: =)? {n:r}", circle);
rule("{DRAW} {A}circle(?: (?:of|with|having))? diameter(?: of)?(?: =)? {n:dia}(?:,? (?:and )?(?:with )?centre {P:o})?", q => ({ k: "circle", o: q.o, r: num(q.dia) / 2, dia: num(q.dia) }));
rule("{DRAW} {A}circle (?:with|on|taking) {S:ab} as (?:a |its |the )?diameter", q => ({ k: "onDiameter", ab: q.ab }));
rule("{DRAW} {A}circle (?:of|with) (?:a )?diameter {S:ab}(?: (?:=|of length) {n:d})?", q => ({ k: "onDiameter", ab: q.ab, d: q.d && num(q.d) }));
const CROSSES = "(?:,? (?:(?:which|to) )?(?:meets?|meeting|intersects?|intersecting|cuts?|cutting) (?:the )?(?:(?:first|given|original|previous|other) )?circle (?:at|in) (?:(?:the )?(?:points? )?)?(?<a>[A-Z]),? and (?<b>[A-Z]))?";
const crossed = (op, q) => q.a ? [op, { k: "circlesMeet", a: q.a, b: q.b }] : op;
rule(`{DRAW} {A}circle (?:with )?centre {P:o},? (?:and )?(?:passing through (?:the )?(?:point )?{P:p}|radius (?:equal to )?{S:rs})${CROSSES}`, q => crossed({ k: "circleThrough", o: q.o, p: q.p, rs: q.rs }, q));
rule(`(?:with|taking) (?:centre {P:o}|{P:o2} as (?:the )?centre),? (?:and )?(?:with )?(?:radius (?:equal to )?{S:rs}|{S:rs2} as (?:the )?radius),? {DRAW} {A}circle${CROSSES}`, q => crossed({ k: "circleThrough", o: q.o || q.o2, rs: q.rs || q.rs2 }, q));
rule("(?:name|call|mark|denote|label) (?:(?:the|their) )?(?:two )?points? (?:of intersection|where (?:they|the (?:two )?circles) (?:meet|intersect|cross))(?: of (?:the |these )?(?:two )?circles)?(?: (?:as|by))? {P:a},? and {P:b}", q => ({ k: "circlesMeet", a: q.a, b: q.b }));
rule("(?:let )?(?:the (?:two )?circles|they) (?:meet|intersect|cut|cross)(?: each other)? (?:at|in) (?:(?:the )?points? )?{P:a},? and {P:b}", q => ({ k: "circlesMeet", a: q.a, b: q.b }));
rule("{DRAW} another(?: circle)?(?: with)? centre {P:o},? (?:and )?(?:(?:with )?(?:a )?)?radius(?: =)? {n:r}", circle);
rule("another(?: circle)?(?: with)? centre {P:o},? (?:and )?(?:(?:with )?(?:a )?)?radius(?: =)? {n:r}", circle);
const twoCircles = q => q.o1 === q.o2 || !([q.o1, q.o2].includes(q.ab[0]) && [q.o1, q.o2].includes(q.ab[1]) && q.ab[0] !== q.ab[1]) ? null
  : [{ k: "segment", ab: q.ab, d: num(q.d) }, { k: "circle", o: q.o1, r: num(q.r1) }, { k: "circle", o: q.o2, r: num(q.r2) }];
const APART = ",? (?:(?:such that|so that|where|with) )?(?:(?:seg )?(?<ab>[A-Z]{2}) ?=|(?:the )?(?:distance between (?:the|their) centres(?: is)?(?: =)?)) ?{n:d}";
rule(`{DRAW} two circles with centres {P:o1} and {P:o2},? (?:and )?(?:with )?radii {n:r1} and {n:r2}(?: respectively)?${APART.replace("(?<ab>[A-Z]{2}) ?=|", "(?<ab>[A-Z]{2}) ?=|")}`, q => twoCircles(Object.assign({}, q, { ab: q.ab || q.o1 + q.o2 })));
rule(`{DRAW} two circles (?:of|with|having) radii {n:r1} and {n:r2}(?: respectively)?,? (?:and )?(?:with )?centres {P:o1} and {P:o2}(?: respectively)?${APART}`, q => twoCircles(Object.assign({}, q, { ab: q.ab || q.o1 + q.o2 })));
const circle3 = q => ({ k: "circle3", t: q.a + q.b + q.c });
rule("{DRAW} {A}circle (?:passing )?through (?:the )?(?:points )?{P:a}, ?{P:b},? (?:and )?{P:c}", circle3);
rule("(?:a|the) circle (?:passing )?through (?:the )?(?:points )?{P:a}, ?{P:b},? (?:and )?{P:c} is drawn", circle3);
rule("{DRAW} {A}circle (?:passing through|through|which passes through) (?:the )?(?:point )?{P:p},? (?:and )?(?:touching|which touches|that touches|and touches|touches) (?:the )?{L:line} at (?:the )?(?:point )?{P:at}", q => ({ k: "circleTouch", p: q.p, line: q.line, at: q.at }));
rule("{DRAW} {A}circle (?:touching|which touches) (?:the )?{L:line} at (?:the )?(?:point )?{P:at},? (?:and )?(?:passing|which passes|passes) through (?:the )?(?:point )?{P:p}", q => ({ k: "circleTouch", p: q.p, line: q.line, at: q.at }));

/* "seg MP intersects the circle at Q" */
const CUTTER = "(?:(?<k>seg|side|line|ray) )?(?<ab>[A-Z]{2})";
const CUTS = "(?:meets?|meeting|intersects?|intersecting|cuts?|cutting)";
const AT = "(?:at|in) (?:(?:the )?points? )?{P:p}(?:,? and {P:p2})?";
const cutsAt = q => ({ k: "meetsCircle", ab: q.ab, kind: q.k === "ray" || q.k === "line" ? q.k : "seg", p: q.p, p2: q.p2 });
rule(`(?:let )?${CUTTER} ${CUTS} (?:the |this )?circle ${AT}`, cutsAt);
rule(`(?:let )?(?:the |this )?circle ${CUTS} ${CUTTER} ${AT}`, cutsAt);
rule(`{TAKE} {A}point {P:p} where ${CUTTER} ${CUTS} (?:the |this )?circle`, cutsAt);
rule(`{DRAW} {A}circle(?: (?:with|of|having))? (?:a )?centre {P:o},? (?:and )?(?:with |of )?(?:a )?radius(?: of)?(?: =)? {n:r},? (?:which )?(?:${CUTS}) ${CUTTER} ${AT}`, q => [circle(q), cutsAt(q)]);

/* ----- points ----- */
const CENTREREF = "(?:(?:the |its )?centre(?: {P:cx})?(?: of (?:the |this )?circle)?|{P:c})";
const OUTSIDE = "(?:(?:lying )?(?:outside|in the exterior of|in exterior of) (?:of )?(?:the |this |a )?circle)";
const outside = q => ({ k: "away", p: q.p, d: num(q.d), from: q.c || q.cx, outside: true });
rule(`{TAKE} {A}point {P:p} (?:${OUTSIDE},? )?(?:which is )?(?:at )?(?:a )?distance(?: of)? {n:d} (?:away )?from ${CENTREREF}`, outside);
rule(`{TAKE} {A}point {P:p} (?:which is )?{n:d} (?:away )?from ${CENTREREF}`, outside);
rule(`{TAKE} {A}point {P:p}(?: ${OUTSIDE})?,? (?:such that|so that) (?:d ?\\( ?{P:x}, ?{P:y} ?\\)|(?:(?:the )?length of )?(?:seg )?(?<xy>[A-Z]{2})) ?(?:=|is) ?{n:d}`, q => {
  const xy = q.xy || q.x + q.y;
  return xy.includes(q.p) && xy[0] !== xy[1] ? { k: "away", p: q.p, d: num(q.d), from: xy.replace(q.p, "") } : null;
});
rule("{TAKE} (?:(?:a|any|one) )?point {P:p} (?:anywhere )?on (?:the |this )?circle(?: with centre {P:c})?", q => ({ k: "onCircle", p: q.p, c: q.c }));
rule("{TAKE} any point on (?:the |this )?circle,? (?:and )?(?:name|call) it (?:as )?{P:p}", q => ({ k: "onCircle", p: q.p }));
rule("{TAKE} (?:(?:a|any|one) )?point {P:p} (?:anywhere )?on it", q => ({ k: "onIt", p: q.p }));
const onAt = (q, from, d) => from && from !== q.p ? { k: "onAt", p: q.p, line: q.line, from, d: num(d) } : null;
rule("{TAKE} {A}point {P:p} on {L:line},? (?:such that|so that|where) (?<xy>[A-Z]{2}) ?(?:=|is) ?{n:d}", q => q.xy.includes(q.p) ? onAt(q, q.xy.replace(q.p, ""), q.d) : null);
rule("{TAKE} {A}point {P:p} on {L:line},? at (?:a )?distance(?: of)? {n:d} from (?:the )?(?:(?:point|end) )?{P:from}", q => onAt(q, q.from, q.d));
rule("{TAKE} {A}point {P:p} on (?:this|the|that) (?<w>perpendicular bisector|perpendicular|bisector|tangent|parallel)(?: line)?,? (?:(?:such that|so that) (?<xy>[A-Z]{2}) ?(?:=|is) ?{n:d}|at (?:a )?distance(?: of)? {n:d2} from {P:from})", q => {
  const from = q.from || (q.xy.includes(q.p) ? q.xy.replace(q.p, "") : "");
  return from && from !== q.p ? { k: "onLast", p: q.p, what: q.w, from, d: num(q.d || q.d2) } : null;
});
rule("{TAKE} (?:(?:a|any) )?point {P:p} on {L:line}", q => ({ k: "onAny", p: q.p, line: q.line }));
rule("{TAKE} {A}point {P:p} (?:outside|not on|which is not on|away from) (?:the )?line(?: (?<l>[lmnpqt]))?(?:,? at (?:a )?distance(?: of)? {n:d} from (?:it|(?:the )?line(?: [lmnpqt])?))?", q => ({ k: "offLine", p: q.p, l: q.l, d: q.d && num(q.d) }));
rule("{TAKE} {A}point {P:p} at (?:a )?distance(?: of)? {n:d} from (?:the )?line (?<l>[lmnpqt])", q => ({ k: "offLine", p: q.p, l: q.l, d: num(q.d) }));
const midpoint = q => ({ k: "midpoint", ab: q.ab, m: q.m });
rule("(?:{TAKE}|find|name) (?:the )?mid-?point {P:m} of {E:ab}", midpoint);
rule("(?:{TAKE}|find) (?:the )?mid-?point of {E:ab}(?:,? (?:and )?(?:name|call) (?:it )?(?:as )?{P:m})?", midpoint);
rule("(?:let )?{P:m} (?:be|is) the mid-?point of {E:ab}", midpoint);
rule("bisect {E:ab} at {P:m}", midpoint);
rule("(?:extend|produce) {S:ab} (?:(?:up ?)?(?:to|till) (?:(?:a|the) )?(?:point )?{P:c}),? (?:such that|so that) (?<xy>[A-Z]{2}) ?= ?(?:{n:d}|(?<uv>[A-Z]{2}))", q => ({ k: "extend", ab: q.ab, c: q.c, xy: q.xy, d: q.d && num(q.d), uv: q.uv }));
rule("(?:extend|produce) {S:ab}(?: beyond {P:b})? by {n:d}(?: (?:up )?to (?:the )?(?:point )?{P:c})?", q => q.b && q.b !== q.ab[1] ? null : ({ k: "extend", ab: q.ab, c: q.c, xy: q.ab[1] + (q.c || "?"), d: num(q.d) }));

/* ----- segments and lines ----- */
const segment = q => ({ k: "segment", ab: q.ab, d: num(q.d) });
rule("{DRAW} {A}(?:straight )?(?:line )?{S:ab} ?(?:=|of (?:length |measure )?(?:of )?) ?{n:d}(?: long)?", segment);
rule("{DRAW} {A}(?:straight )?(?:line )?seg {S:ab} {n:d}(?: long)?", segment);
rule("{DRAW} {A}(?:straight )?(?:line )?seg (?:of (?:length |measure )?)?{n:d}(?: long)?(?:,? (?:and )?(?:name|call) it (?:as )?{S:ab})?", segment);
rule("join (?:the )?(?:points )?{P:a} (?:to|and|with) {P:b}", q => ({ k: "join", pairs: [q.a + q.b] }));
rule("{DRAW} (?<list>(?:the )?(?:seg|side)s? [A-Z]{2}(?:(?:, and |, ?| and )(?:(?:the )?(?:seg|side) )?[A-Z]{2})*)", q => ({ k: "join", pairs: listOf(q.list).map(x => x.slice(-2)) }));
rule("join {P:a} (?:to|and|with) (?:the )?mid-?point (?:{P:m} )?of {S:bc}", q => ({ k: "joinMid", a: q.a, m: q.m, bc: q.bc }));
rule("join (?<list>(?:(?:seg|side) )?[A-Z]{2}(?:(?:, and |, ?| and )(?:(?:seg|side) )?[A-Z]{2})*)", q => ({ k: "join", pairs: listOf(q.list).map(x => x.slice(-2)) }));
rule("{DRAW} {A}(?:straight )?line (?<l>[lmnpqt])", q => ({ k: "line", l: q.l }));

/* ----- chords, diameters, radii ----- */
const IN = "(?: (?:of|in) (?:(?:the|this) )?circle| (?:of|in) it| in this)?";
rule(`{DRAW} {A}chord {S:ab}${IN}(?:,? (?:(?:of length|of|with length|=) )?{n:d}(?: long)?)?${IN}`, q => ({ k: "chord", ab: q.ab, d: q.d && num(q.d) }));
rule(`{DRAW} {A}chord(?: of(?: length)?)? {n:d}(?: long)?${IN}(?:,? (?:and )?(?:name|call) it (?:as )?{S:ab})?`, q => ({ k: "chord", ab: q.ab, d: num(q.d) }));
rule(`{DRAW} {A}diameter {S:ab}${IN}`, q => ({ k: "diameter", ab: q.ab }));
rule(`{DRAW} {A}radius {S:ab}${IN}`, q => ({ k: "radius", ab: q.ab }));
rule(`{DRAW} (?:two )?(?:mutually )?perpendicular diameters {S:ab} and {S:cd}${IN}`, q => ({ k: "crossDiameters", ab: q.ab, cd: q.cd }));
rule(`{DRAW} (?:two )?diameters {S:ab} and {S:cd}${IN},? (?:which are )?(?:at right angles|perpendicular) to each other`, q => ({ k: "crossDiameters", ab: q.ab, cd: q.cd }));

/* ----- perpendiculars and parallels ----- */
const perpOp = q => Object.assign({ k: "perp", p: q.p, line: q.line }, meet(q));
const ON = "(?:to|on|on to|onto|upon)";
rule(`(?:seg )?(?<s>[A-Z]{2}) is (?:the )?(?:perpendicular|altitude) (?:drawn )?from {P:v} ${ON} {E:ab}`, q => q.s[0] === q.v ? { k: "perp", p: q.v, line: q.ab, mp: q.s[1] } : null);
rule(`(?:from|through|at) (?:the )?(?:point )?{P:p},? {DRAW} {A}(?:line )?perpendicular (?:line )?${ON} {L:line}{MEET}`, perpOp);
rule(`{DRAW} {A}(?:line )?perpendicular (?:line )?(?:from|through) (?:the )?(?:point )?{P:p} ${ON} {L:line}{MEET}`, perpOp);
rule(`{DRAW} {A}(?:line )?perpendicular (?:line )?${ON} {L:line},? (?:at|through|from) (?:(?:its )?(?:one )?end )?(?:the )?(?:point )?{P:p}{MEET}`, perpOp);
rule(`{DRAW} {A}line (?:passing )?(?:through|from) {P:p},? (?:which is |and )?perpendicular to {L:line}{MEET}`, perpOp);
const parallelOp = q => Object.assign({ k: "parallel", p: q.p, line: q.line, name: q.nm }, meet(q));
rule("(?:through|from) (?:the )?(?:point )?{P:p},? {DRAW} {A}(?:line (?:(?<nm>[lmnpqt]) )?)?(?:which is )?parallel to {L:line}{MEET}", parallelOp);
rule("{DRAW} {A}(?:line (?:(?<nm>[lmnpqt]) )?)?(?:passing )?(?:through|from) (?:the )?(?:point )?{P:p},? (?:which is |and )?parallel to {L:line}{MEET}", parallelOp);
rule("{DRAW} {A}(?:line (?:(?<nm>[lmnpqt]) )?)?parallel to {L:line},? (?:which )?(?:passing |passes )?through (?:the )?(?:point )?{P:p}{MEET}", parallelOp);
rule("{DRAW} (?:(?:a|the|its) )?perpendicular bisector(?: of (?:{E:ab}|(?:it|the seg|the chord)))?(?: of (?:Δ[A-Z]{3}|the triangle))?{MEET}", q => Object.assign({ k: "perpBisector", ab: q.ab }, meet(q)));
rule("{DRAW} (?:the )?perpendicular bisectors of (?:(?<list>(?:(?:seg|side|chord) )?[A-Z]{2}(?:(?:, and |, ?| and )(?:(?:seg|side|chord) )?[A-Z]{2})+)|(?:all )?(?:(?:the|its) )?(?:three )?sides(?: of (?:Δ(?<t>[A-Z]{3})|the triangle|it))?)", q => ({ k: "perpBisectors", list: q.list && listOf(q.list).map(x => x.slice(-2)), t: q.t }));
rule("bisect {E:ab}{MEET}", q => Object.assign({ k: "perpBisector", ab: q.ab }, meet(q)));
rule("bisect (?:it|the seg|the angle){MEET}", q => Object.assign({ k: "bisectIt" }, meet(q)));

/* ----- angles ----- */
rule("{DRAW} {A}(?:angle )?∠(?<x>[A-Z]{3}) ?(?:=|of measure|of|measuring)? ?{d:t}", q => ({ k: "angle", x: q.x, t: num(q.t) }));
rule("{DRAW} {A}angle (?:of |measuring )?{d:t}(?:,? (?:and )?(?:name|call) it (?:as )?∠?(?<x>[A-Z]{3}))?", q => ({ k: "angle", x: q.x, t: num(q.t) }));
rule("{DRAW} {A}{d:t} angle(?: ∠?(?<x>[A-Z]{3}))?", q => ({ k: "angle", x: q.x, t: num(q.t) }));
rule("{DRAW} {A}ray (?<ray>[A-Z]{2}),? (?:such that|so that|making|to make) ∠(?<x>[A-Z]{3}) ?(?:=|is|of)? ?{d:t}", q => q.x[1] === q.ray[0] && (q.x[0] === q.ray[1] || q.x[2] === q.ray[1]) ? { k: "angle", x: q.x, t: num(q.t), ray: q.ray[1] } : null);
rule("at (?:the )?(?:point )?{P:v},? {DRAW} {A}(?:angle )?∠(?<x>[A-Z]{3}) ?(?:=|of|measuring)? ?{d:t}", q => q.x[1] === q.v ? { k: "angle", x: q.x, t: num(q.t) } : null);
rule("at (?:the )?(?:point )?{P:v},? {DRAW} {A}angle (?:of |measuring )?{d:t}", q => ({ k: "angleAt", v: q.v, t: num(q.t) }));
rule("at (?:the )?(?:point )?{P:v},? {DRAW} {A}{d:t} angle", q => ({ k: "angleAt", v: q.v, t: num(q.t) }));
rule("{DRAW} {A}(?:angle (?:of |measuring )?)?{d:t}(?: angle)? at (?:the )?(?:point )?{P:v}", q => ({ k: "angleAt", v: q.v, t: num(q.t) }));
const rayWith = q => {
  const v = q.ray[0], arm = q.arm.replace(v, "");
  return arm.length === 1 && q.arm.includes(v) && (!q.v || q.v === v) && arm !== q.ray[1] ? { k: "angle", x: q.ray[1] + v + arm, t: num(q.t), ray: q.ray[1] } : null;
};
rule("(?:at (?:the )?(?:point )?{P:v},? )?{DRAW} {A}ray (?<ray>[A-Z]{2}),? (?:(?:which )?(?:making|makes)|to make|such that it makes) (?:(?:an )?angle (?:of |measuring )?)?{d:t}(?: angle)? with (?:(?:seg|side|line|ray) )?(?<arm>[A-Z]{2})", rayWith);
const onRay = q => ({ k: "onRay", ab: q.ab, ray: q.ray, d: num(q.d) });
rule("(?:cut off|mark off|cut|mark) (?:(?:seg|length) )?(?<ab>[A-Z]{2}) ?(?:=|of length) ?{n:d} (?:on|from|along) (?:(?:the|this|that) )?ray(?: (?<ray>[A-Z]{2}))?", onRay);
rule("{TAKE} {A}point (?<p>[A-Z]) on (?:the|this|that) ray,? (?:such that|so that|where) (?<ab>[A-Z]{2}) ?(?:=|is) ?{n:d}", q => q.ab[1] === q.p ? onRay(q) : null);
const arcOnto = q => q.line.includes(q.p) && q.line.length === 2 ? null : ({ k: "onAt", p: q.p, line: q.line, from: q.from || q.from2, d: num(q.d || q.d2) });
rule("(?:with|taking) (?:{P:from} as (?:the )?centre|centre {P:from2}),? (?:and )?(?:(?:with )?(?:a )?radius(?: of)?(?: =)? {n:d}|{n:d2} as (?:the )?radius),? {DRAW} {A}arc (?:(?:which|to) )?(?:cuts?|cutting|intersects?|intersecting) (?:(?:the|this) )?{L:line} (?:at|in) (?:(?:the|a) )?(?:point )?{P:p}", arcOnto);
rule("{DRAW} (?:(?:the )?ray )(?<ab>[A-Z]{2})", q => ({ k: "ray", ab: q.ab }));
/* "draw the bisector BD of ∠ABC" */
const namedRay = q => q.e[0] === q.x[1] && !q.x.includes(q.e[1]) ? { k: "bisectAngle", x: q.x, end: q.e[1] } : null;
rule("{DRAW} (?:(?:the|a|an) )?(?:(?:angle )?bisector|ray) (?<e>[A-Z]{2}),? (?:(?:of|as (?:the )?(?:angle )?bisector of|(?:the )?(?:angle )?bisector of|bisecting|which bisects) )∠(?<x>[A-Z]{3})", namedRay);
rule("bisect ∠(?<x>[A-Z]{3}) (?:by|with) (?:(?:the|a) )?ray (?<e>[A-Z]{2})", namedRay);
/* "perpendiculars from P to AB and BC" */
rule("{DRAW} (?:(?:the|two) )?perpendiculars from (?:the )?(?:point )?{P:p} (?:to|on) (?:(?:the )?(?:(?:segs?|sides?|lines?|rays?|arms?) )?)?(?<l1>[A-Z]{2}) and (?:(?:seg|side|line|ray) )?(?<l2>[A-Z]{2})(?:,? (?:(?:which )?meet(?:ing|s)?|(?:and )?name (?:the )?feet(?: of (?:the )?perpendiculars)?(?: as)?) (?:(?:them|the arms) )?(?:at )?{P:m1} and {P:m2}(?: respectively)?)?",
  q => [{ k: "perp", p: q.p, line: q.l1, mp: q.m1 }, { k: "perp", p: q.p, line: q.l2, mp: q.m2 }]);
const bisectOp = q => Object.assign({ k: "bisectAngle", x: q.x || q.x2 }, meet(q));
rule("(?:{DRAW} (?:(?:the|its|a|an) )?(?:angle )?bisector of ∠(?<x>[A-Z]{3}|[A-Z])|bisect ∠(?<x2>[A-Z]{3}|[A-Z])){MEET}", bisectOp);
/* "... the bisectors of ∠B and ∠C meeting at I" */
const TOGETHER = ",? (?:(?:which|to) )?(?:meets?|meeting|intersects?|intersecting)(?: (?:each other|one another))? (?:at|in) (?:(?:the|a) )?(?:point )?{P:x}";
rule(`{DRAW} (?:the )?(?:angle )?bisectors of (?<list>∠(?:[A-Z]{3}|[A-Z])(?:(?:, and |, ?| and )∠(?:[A-Z]{3}|[A-Z]))+)${TOGETHER}`,
  q => [{ k: "bisectAngles", list: listOf(q.list).map(x => x.slice(1)) }, { k: "name", what: "meet", x: q.x }]);
rule(`{DRAW} (?:the )?perpendicular bisectors of (?<list>(?:(?:seg|side|chord) )?[A-Z]{2}(?:(?:, and |, ?| and )(?:(?:seg|side|chord) )?[A-Z]{2})+)${TOGETHER}`,
  q => [{ k: "perpBisectors", list: listOf(q.list).map(x => x.slice(-2)) }, { k: "name", what: "meet", x: q.x }]);
const BISECTOR = "(?:(?:the )?(?:angle )?bisector of (?:the )?∠(?<y>[A-Z]{3}|[A-Z])|(?:the )?(?:first|other|previous|earlier) (?:angle )?bisector|it)";
rule(`(?:{DRAW} (?:(?:the|its|a|an) )?(?:angle )?bisector of ∠(?<x>[A-Z]{3}|[A-Z])|bisect ∠(?<x2>[A-Z]{3}|[A-Z])),? (?:and )?(?:(?:which|to) )?(?:meets?|meeting|intersects?|intersecting|cuts?|cutting) ${BISECTOR} (?:at|in) (?:(?:the|a) )?(?:point )?{P:mp}`,
  q => ({ k: "bisectAngle", x: q.x || q.x2, other: q.y ? (q.y.length === 3 ? q.y[1] : q.y) : "", meets: q.mp }));
rule("{DRAW} (?:(?:the|its|a) )?(?:angle )?bisector of the angle{MEET}", q => Object.assign({ k: "bisectIt", angle: true }, meet(q)));
rule("{DRAW} (?:the )?(?:angle )?bisectors of (?:(?<list>∠(?:[A-Z]{3}|[A-Z])(?:(?:, and |, ?| and )∠(?:[A-Z]{3}|[A-Z]))+)|(?:all )?(?:(?:the|its) )?(?:three )?angles(?: of (?:Δ(?<t>[A-Z]{3})|the triangle|it))?)", q => ({ k: "bisectAngles", list: q.list && listOf(q.list).map(x => x.slice(1)), t: q.t }));

/* ----- triangles and quadrilaterals ----- */
/* "AB = 5 cm, ∠B = 60° and BC = 6 cm": every item must be understood */
function measures(data, names) {
  const sides = [], angles = [], extra = {};
  for (const item of listOf(data)) {
    let m;
    if ((m = item.match(/^(?:(?:seg|sides?|base|hypotenuse|diagonals?) )*([A-Z]{2}) ?(?:=|is|of length|of) ?(\d+(?:\.\d+)?)(?: ?cm)?$/))) sides.push([m[1], num(m[2])]);
    else if ((m = item.match(/^((?:[A-Z]{2} ?= ?){2,})(\d+(?:\.\d+)?)(?: ?cm)?$/))) for (const s of m[1].match(/[A-Z]{2}/g)) sides.push([s, num(m[2])]);
    else if ((m = item.match(/^∠([A-Z]{3}|[A-Z]) ?(?:=|is) ?(\d+(?:\.\d+)?)°$/))) angles.push([m[1], num(m[2])]);
    else if ((m = item.match(/^∠([A-Z]{3}|[A-Z]) (?:is )?(?:a )?right angle$/) || item.match(/^right[- ]angled at ([A-Z])$/))) angles.push([m[1], 90]);
    else if (names.length === 4 && (m = item.match(/^(?:(?:each )?side (?:of )?(?:length )?(?:= )?|all sides (?:= )?)(\d+(?:\.\d+)?)(?: ?cm)?(?: each)?$/))) extra.side = num(m[1]);
    else return null;
  }
  const every = [...sides.map(s => s[0]), ...angles.map(a => a[0])];
  if (!every.every(s => [...s].every(c => names.includes(c)) && new Set(s).size === s.length)) return null;
  return { sides, angles, extra };
}
const TRI = "(?:(?:right[- ]angled|right|acute[- ]angled|obtuse[- ]angled|isosceles|scalene|equilateral) )?(?:(?:a )?triangle )?";
const WHERE = "(?:in which|such that|with|where|having|if|given that|given|in such a way that|whose)";
const triangleOp = q => { const m = measures(q.data, q.t); return m && { k: "triangle", t: q.t, m }; };
rule(`{DRAW} {A}${TRI}Δ(?<t>[A-Z]{3}),? ${WHERE} (?<data>.+)`, triangleOp);
rule("in Δ(?<t>[A-Z]{3}),? (?<data>.+)", triangleOp);
rule(`(?:let )?Δ?(?<t>[A-Z]{3}) (?:be|is) (?:(?:a|an) )?(?:(?:right(?:[- ]angled)?|isosceles|scalene|acute[- ]angled|obtuse[- ]angled) )?(?:triangle )?${WHERE} (?<data>.+)`, triangleOp);
rule(`(?:{DRAW} {A}${TRI})?Δ(?<t>[A-Z]{3}) ?\\((?<data>[^()]+)\\)`, triangleOp);
rule(`{DRAW} {A}right[- ]angled Δ(?<t>[A-Z]{3}),? (?<data>.+)`, triangleOp);
rule("{DRAW} {A}(?:triangle )?Δ(?<t>[A-Z]{3})", q => ({ k: "triangle", t: q.t, m: { sides: [], angles: [], extra: {} } }));
rule("{DRAW} {A}equilateral (?:triangle |Δ(?<t>[A-Z]{3}) )?(?:of|with|having|whose) (?:each )?side(?: is)?(?: of)?(?: length)?(?: =)? {n:s}", q => ({ k: "equilateral", t: q.t, s: num(q.s) }));
const SHAPE = "(?<kind>quadrilateral|rectangle|square|rhombus|parallelogram)";
rule(`{DRAW} {A}${SHAPE} (?<q>[A-Z]{4}),? ${WHERE} (?<data>.+)`, q => { const m = measures(q.data, q.q); return m && { k: "quad", kind: q.kind, q: q.q, m }; });
rule("{DRAW} {A}square (?:(?<q>[A-Z]{4}) )?(?:of|with|having|whose) (?:each )?side(?: is)?(?: of)?(?: length)?(?: =)? {n:s}", q => ({ k: "quad", kind: "square", q: q.q, m: { sides: [], angles: [], extra: { side: num(q.s) } } }));
rule("{DRAW} {A}square (?:(?<q>[A-Z]{4}) )?(?:of|with|having|whose) (?:(?:a|each) )?diagonal(?: is)?(?: of)?(?: length)?(?: =)? {n:s}", q => ({ k: "quad", kind: "square", q: q.q, m: { sides: [], angles: [], extra: { diagonal: num(q.s) } } }));
rule("{DRAW} {A}rectangle (?:(?<q>[A-Z]{4}) )?(?:of|with|having|whose) (?:adjacent )?sides(?: of length| of)? {n:a} and {n:b}", q => ({ k: "quad", kind: "rectangle", q: q.q, m: { sides: [], angles: [], extra: { a: num(q.a), b: num(q.b) } } }));
rule("{DRAW} {A}rhombus (?:(?<q>[A-Z]{4}) )?(?:of|with|having|whose) diagonals(?: of length| of| are)? {n:a} and {n:b}", q => ({ k: "quad", kind: "rhombus", q: q.q, m: { sides: [], angles: [], extra: { p: num(q.a), q: num(q.b) } } }));

/* ----- circles of a triangle, medians, altitudes ----- */
rule("{DRAW} (?:(?:its|the|a|an) )?(?<w>circum-?circle|circumscribed circle|in-?circle|inscribed circle)(?: (?:of|for|to|in) (?:(?:the|this) )?(?:Δ(?<t>[A-Z]{3})|triangle|it))?", q => ({ k: /^circum/.test(q.w) ? "circum" : "incircle", t: q.t }));
rule("{DRAW} (?:(?:the|its) )?(?:both )?(?:the )?(?:circum-?circle and (?:the )?in-?circle|in-?circle and (?:the )?circum-?circle)(?: of (?:Δ(?<t>[A-Z]{3})|the triangle|it))?", q => ({ k: "both", t: q.t }));
rule("{DRAW} (?:two )?radii {S:r1} and {S:r2},? (?:such that|so that|making|to make) ∠(?<x>[A-Z]{3}) ?(?:=|is) ?{d:t}", q => {
  const o = q.x[1];
  return [q.r1, q.r2].every(r => r.includes(o)) && [q.r1, q.r2].map(r => r.replace(o, "")).sort().join() === [q.x[0], q.x[2]].sort().join() ? { k: "radiiAt", x: q.x, t: num(q.t) } : null;
});
rule("{TAKE} {A}point {P:p},? (?:such that|so that) {S:s1} ?= ?{n:d1},? and {S:s2} ?= ?{n:d2}", q => {
  const from = s => s.includes(q.p) ? s.replace(q.p, "") : "", a = from(q.s1), b = from(q.s2);
  return a && b && a !== b ? { k: "twoArcs", p: q.p, a, b, r1: num(q.d1), r2: num(q.d2) } : null;
});
rule("{DRAW} {A}chord {S:ab}(?: (?:of length|of|with length|=) ?{n:d})? in {A}circle (?:of|with|having) radius (?:of )?{n:r}", q => ({ k: "circleChord", ab: q.ab, d: q.d && num(q.d), r: num(q.r) }));
rule("circumscribe a circle (?:about|around|to) (?:Δ(?<t>[A-Z]{3})|the triangle|it)", q => ({ k: "circum", t: q.t }));
rule("inscribe a circle (?:in|inside) (?:Δ(?<t>[A-Z]{3})|the triangle|it)", q => ({ k: "incircle", t: q.t }));
const cevian = k => q => ({ k, s: q.s, t: q.t, p: q.p, line: q.line });
for (const [word, k] of [["median", "median"], ["altitude", "altitude"]]) {
  rule(`{DRAW} (?:(?:the|its|a|an) )?${word} (?<s>[A-Z]{2})(?: of (?:Δ(?<t>[A-Z]{3})|the triangle))?`, cevian(k));
  rule(`{DRAW} (?:all )?(?:(?:the|its) )?(?:three )?${word}s(?: of (?:Δ(?<t>[A-Z]{3})|the triangle|it))?`, cevian(k + "s"));
}

for (const word of ["median", "altitude"]) {
  rule(`{DRAW} (?:(?:the|its|a|an) )?${word} from (?:the )?(?:vertex |corner |point )?{P:v}(?: (?:to|on) {L:line})?(?:,? (?:(?:which|to) )?(?:meets?|meeting) (?:(?:it|{L:ml}) )?(?:at|in) (?:point )?{P:mp})?`, q => ({ k: "from", word, v: q.v, line: q.line || q.ml, m: q.mp }));
}
rule("(?:measure|write|find)(?:,? and (?:write|record|note))?(?: down)? (?:the )?(?:(?:length|measure|value) of (?:the |its )?)?(?<r>in-?radius|circum-?radius|radius(?: of (?:the )?(?:in-?circle|circum-?circle|circle))?)", q => ({ k: "measureRadius", r: q.r }));

/* ----- tangents ----- */
const POINTS = "(?<pts>[A-Z](?:(?:, and |, ?| and )[A-Z])*)";
const TO = "(?: (?:to|of) (?:(?:the|this) )?circle(?: (?:with )?(?:centre )?{P:o1})?)?";
const MANY = "(?:(?:a|the|two|pair of|a pair of) )*";
rule(`{DRAW} ${MANY}tangents?${TO} (?:at|on) (?:(?:the )?points? )?${POINTS}(?: (?:on|of|to) (?:the )?circle)?`, q => ({ k: "tangentAt", pts: listOf(q.pts), o: q.o1 }));
rule(`{DRAW} ${MANY}tangents?${TO} (?:from|through) (?:(?:the )?(?:(?:external|exterior|outside) )?points? )?${POINTS}(?: to (?:(?:the|this) )?circle(?: (?:with )?centre {P:o2})?)?`, q => ({ k: "tangentFrom", pts: listOf(q.pts), o: q.o1 || q.o2 }));
rule(`from (?:the )?(?:point )?{P:p},? {DRAW} ${MANY}tangents?${TO}`, q => ({ k: "tangentFrom", pts: [q.p], o: q.o1 }));
rule(`{DRAW} ${MANY}tangents?${TO} (?:at|on) (?:(?:the )?points? )?{P:a},? and {P:b},? (?:(?:which|to) )?(?:meets?|meeting|intersects?|intersecting)(?: (?:each other|one another))? (?:at|in) (?:(?:the )?(?:point )?)?{P:mp}`, q => ({ k: "tangentsMeet", a: q.a, b: q.b, mp: q.mp, o: q.o1 }));
rule("(?:measure|write|find)(?:,? and (?:write|record|note))?(?: down)? (?:the )?(?:(?:length|measure|value) of (?:the )?)?distance of (?:(?:the|this) )?chord(?: {S:ab})? from (?:the )?(?:centre(?: {P:o})?|(?:point )?{P:o2})(?: of (?:the )?circle)?", q => ({ k: "chordDistance", ab: q.ab, o: q.o || q.o2 }));
rule(`at (?:the )?(?:point )?{P:p},? {DRAW} ${MANY}tangent${TO}`, q => ({ k: "tangentAt", pts: [q.p], o: q.o1 }));
rule(`{DRAW} ${MANY}tangents? to each (?:circle )?from the centre of the other(?: circle)?`, () => ({ k: "tangentsEach" }));

/* two parallel tangents touch the circle at the two ends of a diameter */
const parallels = () => ({ k: "parallelTangents" });
rule("{DRAW} (?:(?:a )?pair of |two )?parallel tangents(?: (?:to|of) (?:it|(?:(?:the|this|a) )?circle(?: of radius {n:r})?))?", q => q.r ? [{ k: "circle", r: num(q.r) }, { k: "parallelTangents" }] : parallels());
rule("{DRAW} (?:two )?tangents(?: (?:to|of) (?:it|(?:(?:the|this) )?circle))?,? (?:(?:such that|so that) they are |which are |that are )?parallel to each other", parallels);

/* ----- arcs from both ends, points inside an angle, a chord touching an inner circle ----- */
const twin = q => [q.a, q.b].includes(q.c) || [q.a, q.b].includes(q.d) || q.c === q.d || q.a === q.b ? null : { k: "twinArcs", a: q.a, b: q.b, r: num(q.r), c: q.c, d: q.d };
const TWINEND = ",? (?:(?:which )?(?:intersect(?:s|ing)?|cut(?:s|ting)?|meet(?:s|ing)?))(?: (?:each other|one another))? (?:at|in) (?:(?:the )?(?:points? )?)?{P:c},? and {P:d}";
rule(`(?:with|taking) (?:(?:points )?{P:a} and {P:b} as (?:the )?centres?|centres {P:a2} and {P:b2}),? (?:and )?(?:with )?(?:a )?radius(?: of)?(?: =)? {n:r},? {DRAW} (?:two )?arcs(?: on (?:both|each|either) sides? of (?:seg )?[A-Z]{2})?${TWINEND}`,
  q => twin(Object.assign({}, q, { a: q.a || q.a2, b: q.b || q.b2 })));
rule("{TAKE} {A}point {P:p} (?:in|inside|in the interior of|inside the interior of|in interior of) (?:(?:the|this) )?(?:angle|∠(?<x>[A-Z]{3}))", q => ({ k: "inAngle", p: q.p, x: q.x }));
const arms = q => ({ k: "perpArms", p: q.p, x: q.x, m: q.m, n: q.n });
rule("{DRAW} (?:(?:the|two) )?perpendiculars from (?:the )?(?:point )?{P:p} (?:to|on) (?:(?:the|both|its) )?(?:two )?(?:arms|sides)(?: of (?:(?:the|this) )?(?:angle|∠(?<x>[A-Z]{3})|it))?(?:,? (?:(?:which )?meet(?:ing)? (?:them )?at|(?:and )?name (?:the )?feet(?: as)?) {P:m} and {P:n}(?: respectively)?)?", arms);
const rings = q => [{ k: "circle", o: q.o, r: num(q.a) }, { k: "circle", o: q.o || "O", r: num(q.b) }];
rule("{DRAW} (?:two )?concentric circles(?: (?:with )?(?:(?:the )?(?:common )?centre {P:o},? )?)?(?:(?:of|with|having) )?(?:radius|radii) {n:a} and {n:b}(?: respectively)?(?:,? (?:(?:and|with) )?(?:the )?(?:common )?centre {P:o2})?", q => rings({ o: q.o || q.o2 || "O", a: q.a, b: q.b }));
rule("{DRAW} {A}chord(?: {S:ab})? of (?:the )?(?:bigger|larger|outer|big) circle(?: {S:ab2})?,? (?:(?:which|that|such that it) )?(?:touches|touching) (?:the )?(?:smaller|inner|small) circle(?: (?:at|in) (?:(?:the )?point )?{P:m})?", q => ({ k: "touchChord", ab: q.ab || q.ab2, m: q.m }));

/* ----- dividing, measuring, naming ----- */
const WORDS = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9 };
rule("divide (?:{E:ab}|(?:it|the seg)) (?:internally )?in (?:the )?ratio(?: of)? (?<m>\\d+) ?: ?(?<n>\\d+)(?:,? at (?:(?:the )?point )?{P:p})?", q => ({ k: "divide", ab: q.ab, m: num(q.m), n: num(q.n), p: q.p }));
rule("divide (?:{E:ab}|(?:it|the seg)) into (?<k>\\d+|two|three|four|five|six|seven|eight|nine) equal parts", q => ({ k: "parts", ab: q.ab, n: WORDS[q.k] || num(q.k) }));
rule("{TAKE} {A}point {P:p} on {S:ab},? (?:such that|so that) (?<s1>[A-Z]{2}) ?: ?(?<s2>[A-Z]{2}) ?= ?(?<m>\\d+) ?: ?(?<n>\\d+)", q => q.s1 === q.ab[0] + q.p && q.s2 === q.p + q.ab[1] ? { k: "divide", ab: q.ab, m: num(q.m), n: num(q.n), p: q.p } : null);
rule("(?:measure|write|find)(?:,? and (?:write|record|note))?(?: down)? (?:(?:the )?(?:(?:length|measure|value)s? of )?)?(?<list>(?:(?:seg )?[A-Z]{2}|∠(?:[A-Z]{3}|[A-Z]))(?:(?:, and |, ?| and )(?:(?:seg )?[A-Z]{2}|∠(?:[A-Z]{3}|[A-Z])))*)", q => ({ k: "measure", list: listOf(q.list).map(x => x.replace(/^seg /, "")) }));
rule("(?:measure|write)(?:,? and (?:write|record|note))?(?: down)? (?:it|(?:its|the|their) (?:length|measure)s?)", () => ({ k: "measureLast" }));
rule("(?:measure|write)(?:,? and (?:write|record|note))?(?: down)? (?:(?:the )?(?:lengths? of )?)?(?:the |these |both )?(?:two )?parts", () => ({ k: "measureParts" }));
rule("what is the (?:length|measure) of (?<list>(?:(?:seg )?[A-Z]{2}|∠(?:[A-Z]{3}|[A-Z])))", q => ({ k: "measure", list: [q.list.replace(/^seg /, "")] }));
rule("(?:name|call|denote|label) (?:(?:the|their) )?(?:point of (?:intersection|concurrence|concurrency)|intersection point|point of their intersection)(?: of (?:the |these |those )?[a-z ]+?)?(?: (?:as|by))? {P:x}", q => ({ k: "name", what: "meet", x: q.x }));
rule("(?:name|call) it (?:as )?{P:x}", q => ({ k: "name", what: "it", x: q.x }));
rule("(?:let )?(?:them|these(?: (?:lines|bisectors|medians|altitudes|perpendiculars))?|the (?:two )?(?:lines|bisectors|medians|altitudes|perpendiculars)) (?:meet|intersect)(?: each other)? (?:at|in) (?:(?:the )?point )?{P:x}", q => ({ k: "name", what: "meet", x: q.x }));
rule("(?:name|locate|mark|find|denote) (?:(?:its|the) )?(?<w>incentre|circumcentre|centre)(?: (?:as|by))? {P:x}", q => ({ k: "name", what: q.w, x: q.x }));
rule("(?:name|mark) (?:the |its )?foot(?: of (?:the )?perpendicular)?(?: (?:as|by))? {P:x}", q => ({ k: "name", what: "foot", x: q.x }));
rule("(?:name|call|mark) (?:the )?points? of (?:contact|tangency)(?: (?:as|by))? {P:a} and {P:b}", q => ({ k: "name", what: "contact", x: q.a + q.b }));
rule("(?:let )?{L:l1} and {L:l2} (?:meet|intersect)(?: each other)? (?:at|in) (?:(?:the )?point )?{P:x}", q => ({ k: "cross", l1: q.l1, l2: q.l2, x: q.x }));
rule("(?:let )?{L:l1} (?:meets?|intersects?|cuts?) {L:l2} (?:at|in) (?:(?:the )?point )?{P:x}", q => ({ k: "cross", l1: q.l1, l2: q.l2, x: q.x }));

/* ----- sentences that ask for nothing to be drawn ----- */
const none = () => ({ k: "nothing" });
rule("(?:clearly )?show (?:all )?(?:the )?(?:construction )?(?:arcs|lines|marks)(?:(?:, and |, ?| and )(?:(?:auxiliary|construction|geometrical) )?(?:lines|arcs|labels|marks))*(?: clearly)?", none);
rule("(?:do not|don't|dont) (?:erase|rub(?: out)?) (?:the |any )?(?:construction )?(?:arcs|lines|marks)(?: of (?:the )?construction)?", none);
rule("(?:use|using) " + TOOLS, none);
rule("(?:write|state)(?: down)? (?:the )?steps of (?:the )?construction", none);
rule("(?:justify|give (?:the |a )?justification (?:for|of)) (?:your |the |this )?construction", none);
rule("(?:draw )?(?:a )?rough (?:figure|sketch|diagram)(?: first)?", none);
rule("(?:write|state) your (?:observation|conclusion)s?(?: about [a-z ]+)?", none);
rule("what do you (?:observe|notice)", none);
rule("(?:state|write) (?:down )?(?:the )?relation(?:ship)? (?:between|of) [^0-9=]*", none);
/* a question to think about ("Are they parallel?") draws nothing, as long as it has no number and no instruction in it */
rule("(?:are|is|do|does|what|why|how)\\b(?![^0-9]*\\b(?:draw|construct|join|bisect|mark|take|measure|extend|produce|divide)\\b)[^0-9=]*", none);

/* one instruction, or several joined by "and", "then" or commas */
function clause(text, memo) {
  const s = text.replace(LEAD, "").replace(/^[\s,:]+|[\s,:]+$/g, "");
  if (!s) return [];
  if (memo.has(s)) return memo.get(s);
  memo.set(s, null);
  let found = null;
  for (const [re, make] of RULES) {
    const m = re.exec(s);
    if (m) { const op = make(m.groups || {}); if (op) { found = [].concat(op); break; } }
  }
  if (!found) {
    const cut = /,? (?:and also|and then|and|then) |, /g; let m;
    while (!found && (m = cut.exec(s))) {
      const first = s.slice(0, m.index), rest = s.slice(m.index + m[0].length), verb = (first.match(/^(?:draw|construct|bisect|join|mark|measure)\b/) || [])[0];
      const a = clause(first, memo);
      /* "bisect angle B and angle C", "draw the median AD and the altitude AE": the verb is said once */
      const b = a && (clause(rest, memo) || verb && /^(?:(?:the|a|an|its) |seg |side |∠)/.test(rest) && clause(verb + " " + rest, memo));
      if (a && b) found = a.concat(b);
      cut.lastIndex = m.index + 1;
    }
  }
  memo.set(s, found);
  return found;
}
/* the instructions of a question, or the first sentence that is not one */
function parse(text) {
  if (String(text).length > 1500) return { bad: String(text).slice(0, 60) + "…" };
  const ops = [], memo = new Map();
  for (const sentence of sentences(text)) {
    const found = clause(tidy(sentence), memo);
    if (!found) return { bad: sentence };
    ops.push(...found);
  }
  return { ops: ops.filter(o => o.k !== "nothing"), noProtractor: /without (?:using )?(?:a |the )?protractor|do not use (?:a |the )?protractor/i.test(text) };
}
const badSentence = bad => T`I could not follow this instruction: “${bad.length > 110 ? bad.slice(0, 110) + "…" : bad}”. So nothing is drawn. Write one action in each sentence, with the points named.`;

/* instructions that only make sense together */
function together(ops, text) {
  const free = [..."XYZUVW"].find(c => !String(text).includes(c)) || "K";
  /* three lengths between three points are a triangle, not three separate segments */
  for (let i = 0; i + 2 < ops.length; i++) {
    const three = ops.slice(i, i + 3);
    if (!three.every(o => o.k === "segment" && o.ab)) continue;
    const t = [...new Set(three.map(o => o.ab).join(""))], sides = new Set(three.map(o => [...o.ab].sort().join("")));
    if (t.length !== 3 || sides.size !== 3 || ops.slice(0, i).some(o => [o.ab, o.t, o.q].some(n => n && t.some(c => n.includes(c))))) continue;
    ops.splice(i, 3, { k: "triangle", t: t.sort().join(""), m: { sides: three.map(o => [o.ab, o.d]), angles: [], extra: {} } });
  }
  /* "at B draw an angle of 60°. Cut off BD = 10 cm on the ray" */
  ops.forEach((o, i) => {
    if (o.k !== "angleAt") return;
    const before = ops.slice(0, i).reverse().map(p => p.k === "segment" || p.k === "chord" ? p.ab : p.k === "triangle" ? p.t : "").find(n => n && n.includes(o.v));
    const arm = before && [...before].find(c => c !== o.v);
    if (!arm) return;
    const next = ops[i + 1], end = next && next.k === "onRay" && next.ab[0] === o.v ? next.ab[1] : free;
    ops[i] = { k: "angle", x: end + o.v + arm, t: o.t, ray: end };
  });
  return ops.map(o => {
    if (o.k !== "onRay") return o;
    const [from, p] = o.ab, line = o.ray || o.ab;
    return { k: "onAt", p, line, from, d: o.d };
  });
}
/* a name given in a later instruction belongs to the figure made just before it */
function names(ops) {
  const out = [];
  for (const op of ops) {
    const prev = out[out.length - 1];
    if (op.k === "name" && prev) {
      if ((op.what === "incentre" && prev.k === "incircle" || op.what === "circumcentre" && prev.k === "circum" || (op.what === "centre" || op.what === "it") && ["incircle", "circum", "circle3"].includes(prev.k)) && !prev.name) { prev.name = op.x; continue; }
      if ((op.what === "it" && prev.k === "midpoint" && !prev.m)) { prev.m = op.x; continue; }
      if ((op.what === "foot" || op.what === "it") && prev.k === "perp" && !prev.mp) { prev.mp = op.x; continue; }
      if (op.what === "contact" && (prev.k === "tangentFrom") && prev.pts.length === 1) { prev.ends = op.x; continue; }
    }
    out.push(op);
  }
  return out;
}

/* ---------- drawing ---------- */
const SIDES = q => [...q].map((c, i) => [c, q[(i + 1) % q.length]]);
const rot = (u, a) => V(u.x * Math.cos(a) - u.y * Math.sin(a), u.x * Math.sin(a) + u.y * Math.cos(a));
const same = (a, b) => dist(a, b) < 1e-6;
const cm = x => fmt(x) + " cm";
const exact = x => Math.abs(x * 100 - Math.round(x * 100)) < 1e-6;
const about = x => (exact(x) ? "= " : "≈ ") + fmt(x);

/* the points an instruction puts on the page itself */
function creates(o) {
  switch (o.k) {
    case "circle": return o.o || "";
    case "circle3": case "circum": case "incircle": return o.name || "";
    case "away": case "onCircle": case "onAt": case "onAny": case "offLine": return o.p;
    case "midpoint": case "joinMid": return o.m || "";
    case "onIt": case "inAngle": return o.p;
    case "twinArcs": return o.c + o.d;
    case "perpArms": return (o.m || "") + (o.n || "");
    case "touchChord": return (o.ab || "") + (o.m || "");
    case "extend": return o.c || "";
    case "segment": case "chord": case "diameter": return o.ab || "";
    case "crossDiameters": return o.ab + o.cd;
    case "triangle": return o.m.sides.length || o.m.angles.length ? o.t : "";
    case "equilateral": return o.t || "";
    case "quad": return o.q || "";
    case "angle": return o.x || "";
    case "median": case "altitude": return o.s[1];
    case "from": case "parallel": return (o.m || "") + (o.mp || "");
    case "perp": return (o.mp || "") + (o.fp || "");
    case "perpBisector": case "bisectAngle": case "bisectIt": return o.mp || o.meets || o.end || "";
    case "circlesMeet": return o.a + o.b;
    case "meetsCircle": return o.p + (o.p2 || "");
    case "divide": return o.p || "";
    case "cross": case "name": return o.x;
    default: return "";
  }
}
function World(S, text, noProtractor, ops) {
  const pts = {}, lines = [], circles = [], named = {}, results = [], name = K.namer(String(text).replace(/\b[A-Z][a-z]+\b/g, " ").match(/[A-Z]/g) || []);
  const made = ops.map(creates).join(""), taken = new Set();
  const w = { S, pts, lines, circles, named, results, name, noProtractor, tris: [], rayEnds: new Set(), pending: new Set(), ops, lastParts: [], lastSeg: null, lastSegs: [], lastAngle: null, lastIt: null, answers: [] };

  w.has = x => Object.prototype.hasOwnProperty.call(pts, x);
  /* the customary letter (O for a centre, D for a foot...) unless the question places another point of that name;
     a later instruction such as "Join OP" then finds it under the letter a student would use */
  w.usual = (...wish) => {
    for (const c of wish) if (!made.includes(c) && !taken.has(c) && !w.has(c)) { taken.add(c); return c; }
    return name(...wish);
  };
  w.pt = x => { if (!w.has(x)) throw unsure(T`Point ${x} has not been placed by any instruction before this.`); return pts[x]; };
  w.fresh = x => { if (w.has(x)) throw unsure(T`Point ${x} is used for two different things.`); return x; };
  w.put = (x, p, o) => {
    w.fresh(x);
    for (const [other, q] of Object.entries(pts)) if (dist(p, q) < 0.05) throw unsure(T`Points ${other} and ${x} would fall on the same place.`);
    pts[x] = p; S.point(x, p, o);
  };
  /* everything drawn so far, for choosing where something new can go */
  w.box = () => {
    const all = [...Object.values(pts), ...circles.flatMap(c => [add(c.O, V(c.r, c.r)), sub(c.O, V(c.r, c.r))])];
    return all.length ? { x0: Math.min(...all.map(p => p.x)), x1: Math.max(...all.map(p => p.x)), y0: Math.min(...all.map(p => p.y)), y1: Math.max(...all.map(p => p.y)) } : null;
  };
  w.spot = width => { const b = w.box(); return b ? V(b.x1 + Math.max(2, width * 0.3), (b.y0 + b.y1) / 2) : V(0, 0); };
  /* of several places that satisfy the question, the one farthest from what is already there */
  w.clear = candidates => {
    const room = p => Math.min(99, ...Object.values(pts).map(q => dist(p, q)), ...lines.map(l => { const t = dot(sub(p, l.o), l.u); return t > l.lo - 0.5 && t < l.hi + 0.5 ? Math.abs(cross(l.u, sub(p, l.o))) + 0.4 : 99; }));
    let best = candidates[0], most = -1;
    for (const p of candidates) { const r = room(p); if (r > most + 0.25) { best = p; most = r; } }
    return best;
  };
  /* the drawn straight line through p and q, if there is one */
  w.along = (p, q) => lines.find(l => Math.abs(cross(l.u, sub(p, l.o))) < 1e-6 && Math.abs(cross(l.u, sub(q, l.o))) < 1e-6);
  w.cover = (l, p, margin) => {
    const t = dot(sub(p, l.o), l.u), m = margin || 0, at = x => add(l.o, mul(l.u, x));
    if (t < l.lo - 1e-9) { S.line(at(l.lo), at(t - m), { role: "aid", st: "build2", d: 0.5 }); l.lo = t - m; }
    if (t > l.hi + 1e-9) { S.line(at(l.hi), at(t + m), { role: "aid", st: "build2", d: 0.5 }); l.hi = t + m; }
  };
  w.stroke = (p, q, o) => {
    S.line(p, q, o);
    const l = { o: p, u: unit(sub(q, p)), lo: 0, hi: dist(p, q) };
    lines.push(l); return l;
  };
  /* make sure the stretch from p to q is on the page */
  w.join = (p, q, o) => {
    const l = w.along(p, q);
    if (!l) return w.stroke(p, q, o);
    const [a, b] = [dot(sub(p, l.o), l.u), dot(sub(q, l.o), l.u)].sort((x, y) => x - y);
    if (b < l.lo - 1e-9 || a > l.hi + 1e-9) return w.stroke(p, q, o);
    if (o && o.again) S.line(p, q, o);
    w.cover(l, p); w.cover(l, q);
    return l;
  };
  /* "seg AB", "line AB" or "line l" */
  w.line = ref => {
    if (ref.length === 1) {
      if (!named[ref]) throw unsure(T`Line ${ref} has not been drawn by any instruction before this.`);
      return { l: named[ref], label: ref };
    }
    const p = w.pt(ref[0]), q = w.pt(ref[1]);
    return { l: w.join(p, q), label: ref, p, q };
  };
  w.circle = o => {
    if (o) { const c = circles.find(x => x.o === o); if (!c) throw unsure(T`No such circle has been drawn before this instruction.`); return c; }
    if (!circles.length) throw unsure(T`No such circle has been drawn before this instruction.`);
    if (circles.length > 1) throw unsure(T`There are two circles here. Name the centre of the one you mean.`);
    return circles[0];
  };
  w.tri = t => {
    const found = t || w.tris[w.tris.length - 1];
    if (!found) throw unsure(T`No triangle has been drawn before this instruction.`);
    [...found].forEach(w.pt);
    const [a, b, c] = [...found].map(x => pts[x]);
    if (Math.abs(cross(sub(b, a), sub(c, a))) < 0.2) throw wrong(T`${found[0]}, ${found[1]} and ${found[2]} are in one line, so they do not make a triangle.`);
    return found;
  };
  return w;
}

/* "angle B" in a figure built from segments: the two sides the question itself drew from B */
function armsAt(w, v, op) {
  if (!w.has(v)) return "";
  const at = w.ops.indexOf(op), before = at < 0 ? w.ops : w.ops.slice(0, at);
  const sides = o => o.k === "segment" || o.k === "chord" || o.k === "diameter" ? [o.ab] : o.k === "join" ? o.pairs
    : o.k === "angle" && o.x ? [o.x[1] + o.x[0], o.x[1] + o.x[2]] : o.k === "triangle" && o.t ? SIDES(o.t).map(([a, b]) => a + b) : [];
  const drawn = before.flatMap(sides).filter(s => s && s.length === 2 && w.has(s[0]) && w.has(s[1]));
  /* a segment drawn only to be bisected (like DC in the base-angle-sum construction) is a helper, not a side */
  const key = s => [...s].sort().join(""), helpers = new Set(before.filter(o => o.k === "perpBisector" && o.ab).map(o => key(o.ab)));
  const P = w.pts[v];
  for (const list of [drawn, drawn.filter(s => !helpers.has(key(s)))]) {
    const arms = [];
    const arm = (y, open) => {
      const u = unit(sub(w.pts[y], P));
      let found = arms.find(m => dot(m.u, u) > 1 - 1e-9);
      if (!found && open) arms.push(found = { u, points: [] });
      if (found && !found.points.includes(y)) found.points.push(y);
    };
    for (const s of list) if (s.includes(v)) arm(s[0] === v ? s[1] : s[0], true);
    /* a point marked on a side lies on the same arm */
    for (const s of list) for (const y of s) if (y !== v) arm(y);
    if (arms.length !== 2) continue;
    const [m, n] = arms, linked = (y, other) => list.some(s => s.includes(y) && other.points.some(z => z !== y && s.includes(z)));
    const pick = (one, two) => one.points.slice().sort().find(y => linked(y, two)) || one.points[0];
    const ends = [pick(m, n), pick(n, m)].sort();
    return ends[0] + v + ends[1];
  }
  return "";
}

/* two places (loci) fix a point: an arc (centre, radius) or a ray (start, direction) */
function solve(a, b) {
  try {
    if (a.kind === "arc" && b.kind === "arc") return circleCircle(a.c, a.r, b.c, b.r);
    if (a.kind === "arc") return solve(b, a);
    const far = add(a.v, a.u);
    if (b.kind === "arc") {
      const pair = lineCircle(a.v, far, b.c, b.r).filter(p => dot(sub(p, a.v), a.u) > 1e-6);
      return pair.length === 2 && same(pair[0], pair[1]) ? [pair[0]] : pair;
    }
    const x = lineLine(a.v, far, b.v, add(b.v, b.u));
    return dot(sub(x, a.v), a.u) > 1e-6 && dot(sub(x, b.v), b.u) > 1e-6 ? [x] : [];
  } catch (e) { return []; }
}

/* 30°, 45°, 60°, 90° and 120° by compass, on the arm from corner B (named b) to the point named c */
const BY_COMPASS = [30, 45, 60, 90, 120];
function compassRay(w, B, C0, b, c, deg, turn, reach) {
  const S = w.S, u = unit(sub(C0, B)), r = clamp(0.3 * reach, 0.8, 2.2), at = d => add(B, mul(rot(u, turn * d * RAD), r));
  const base = w.join(B, C0), end = add(B, mul(rot(u, turn * deg * RAD), reach));
  if (deg === 90 || deg === 45) {
    w.cover(base, sub(B, mul(u, r)), 0.2); w.cover(base, add(B, mul(u, r * 1.3)));
    const up = K.perpAt(S, B, u, r, turn);
    if (deg === 45) {
      const tip = add(B, mul(rot(u, turn * Math.PI / 2), reach));
      w.stroke(B, tip, { role: "aid", st: "build2" });
      K.bisectAngle(S, B, C0, up, r);
    }
  } else {
    w.cover(base, add(B, mul(u, r * 1.3)));
    const P = at(0), Q = at(60);
    S.arcBetween(B, P, at(deg === 120 ? 120 : 60));
    S.cut(P, Q);
    if (deg === 120) S.cut(Q, at(120));
    if (deg === 30) { w.stroke(B, add(B, mul(rot(u, turn * 60 * RAD), reach)), { role: "aid", st: "build2" }); K.bisectAngle(S, B, C0, Q, r); }
  }
  w.stroke(B, end, { d: 1.1 });
  return end;
}
const compassText = (b, c, deg) => deg === 90 ? T`Construct the perpendicular to line ${b}${c} at ${b}.`
  : deg === 45 ? T`Construct the perpendicular to line ${b}${c} at ${b}, then bisect the right angle to get 45°.`
  : deg === 60 ? T`With ${b} as centre draw an arc cutting ${b}${c}. With the same radius, cut this arc from that point. The ray from ${b} through the cut makes 60° with ${b}${c}.`
  : deg === 120 ? T`With ${b} as centre draw an arc cutting ${b}${c}. With the same radius, step along this arc twice. The ray from ${b} through the second cut makes 120° with ${b}${c}.`
  : T`With the compass construct 60° at ${b} on ${b}${c}, then bisect it to get 30°.`;
const noCompass = deg => unsure(T`The question says not to use a protractor, and the app cannot construct ${fmt(deg)}° with the compass yet.`);

/* a triangle or quadrilateral from its measurements, corners named anticlockwise */
function figure(w, q, sides, angles, equal) {
  const S = w.S, n = q.length, pts = w.pts, size = new Map();
  const key = s => [...s].sort().join("");
  const side = (s, x) => {
    const k = key(s);
    if (size.has(k) && Math.abs(size.get(k) - x) > 1e-9) throw wrong(T`Two different lengths are given for seg ${s}.`);
    if (x < 0.3 || x > 40) throw unsure(T`A length of ${fmt(x)} cm cannot be drawn clearly. Use lengths from 0.3 cm to 40 cm.`);
    size.set(k, x);
  };
  for (const [s, x] of sides) side(s, x);
  const marks = angles.map(([name, deg]) => {
    const v = name.length === 3 ? name[1] : name, i = q.indexOf(v);
    const arms = name.length === 3 ? [name[0], name[2]] : [q[(i + 1) % n], q[(i + n - 1) % n]];
    if (deg < 5 || deg > 170) throw unsure(T`An angle of ${fmt(deg)}° cannot be drawn clearly here.`);
    return { v, arms, deg };
  });
  /* two angles of a triangle give the third */
  if (n === 3 && marks.length >= 2) {
    const total = marks[0].deg + marks[1].deg;
    if (total >= 180) throw wrong(I.t("No triangle exists: the two angles already add to 180° or more."));
    const third = [...q].find(c => c !== marks[0].v && c !== marks[1].v);
    const at = marks.find(m => m.v === third);
    if (at && Math.abs(at.deg - (180 - total)) > 1e-9) throw wrong(T`The three angles of a triangle must add to 180°.`);
    if (!at) { const i = q.indexOf(third); marks.push({ v: third, arms: [q[(i + 1) % 3], q[(i + 2) % 3]], deg: 180 - total, found: [marks[0], marks[1]] }); }
  }
  const length = (a, b) => w.has(a) && w.has(b) ? dist(pts[a], pts[b]) : size.get(key(a + b));
  /* a measurement between corners that are on the page already has to agree with what is drawn */
  for (const [k, x] of size) if (w.has(k[0]) && w.has(k[1]) && Math.abs(dist(pts[k[0]], pts[k[1]]) - x) > 1e-6) throw wrong(T`The length given for ${k} does not match the figure already drawn.`);
  for (const m of marks) if ([m.v, ...m.arms].every(w.has) && Math.abs(angleAt(pts[m.v], pts[m.arms[0]], pts[m.arms[1]]) - m.deg) > 1e-6) throw wrong(T`The angle given for ∠${m.arms[0] + m.v + m.arms[1]} does not match the figure already drawn.`);
  for (const [s, t] of equal) if ([s[0], s[1], t[0], t[1]].every(w.has) && Math.abs(dist(pts[s[0]], pts[s[1]]) - dist(pts[t[0]], pts[t[1]])) > 1e-6) throw wrong(T`Seg ${s} and seg ${t} are not equal in the figure already drawn.`);
  /* sides that must be equal take the length of the one already known */
  const settle = () => { for (const [s, t] of equal) for (const [from, to] of [[s, t], [t, s]]) { const x = length(from[0], from[1]); if (x !== undefined && !size.has(key(to))) size.set(key(to), x); } };
  settle();
  const note = [];
  const angleSums = () => {
    for (const m of marks) if (m.found) note.push([T`The three angles of a triangle add up to 180°:`, [`∠${m.v} = 180° − ∠${m.found[0].v} − ∠${m.found[1].v} = 180° − ${fmt(m.found[0].deg)}° − ${fmt(m.found[1].deg)}° = ${fmt(m.deg)}°`]]);
  };
  angleSums();
  const placed = () => [...q].filter(w.has);
  /* the base: a side with a known length, preferably one with given angles at its ends */
  if (placed().length < 2) {
    const score = ([a, b]) => length(a, b) === undefined ? -1 : marks.filter(m => !m.found && (m.v === a || m.v === b)).length * 2 + (a === q[n === 3 ? 1 : 0] ? 1 : 0);
    let pairs = SIDES(q), best = pairs.slice().sort((x, y) => score(y) - score(x))[0];
    if (score(best) < 0) {
      pairs = [];
      for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) pairs.push([q[i], q[j]]);
      best = pairs.find(([a, b]) => length(a, b) !== undefined);
      if (!best) throw unsure(T`There are not enough measurements to fix the figure.`);
    }
    const [a, b] = best;
    if (w.has(a) || w.has(b)) {
      const [known, other] = w.has(a) ? [a, b] : [b, a], x = length(a, b);
      const to = w.clear([0, 180, 90, 270].map(d => polar(pts[known], x, d * RAD)));
      S.step(T`Draw seg ${known}${other}`, T`Draw seg ${known}${other} = ${fmt(x)} cm.`, "new");
      S.measure(pts[known], to); w.put(other, to); w.join(pts[known], to);
    } else {
      const x = length(a, b), p = w.spot(x), r = add(p, V(x, 0));
      S.step(T`Draw seg ${a}${b}`, T`Draw seg ${a}${b} = ${fmt(x)} cm.`, "new");
      w.put(a, p); S.measure(p, r); w.put(b, r); w.join(p, r);
    }
  }
  const order = v => { const i = q.indexOf(v); return c => (q.indexOf(c) - i + n) % n; };
  /* all corners turn the same way (anticlockwise), so the sides never cross */
  const convex = () => {
    const ring = [...q].filter(w.has).map(c => pts[c]);
    return ring.length < 3 || ring.every((p, i) => cross(sub(ring[(i + 1) % ring.length], p), sub(ring[(i + 2) % ring.length], ring[(i + 1) % ring.length])) > 1e-6);
  };
  const agrees = x => {
    for (const c of q) if (c !== x && w.has(c) && size.has(key(c + x)) && Math.abs(dist(pts[c], pts[x]) - size.get(key(c + x))) > 1e-6) return false;
    for (const m of marks) if ([m.v, ...m.arms].includes(x) && [m.v, ...m.arms].every(w.has) && Math.abs(angleAt(pts[m.v], pts[m.arms[0]], pts[m.arms[1]]) - m.deg) > 1e-6) return false;
    return convex();
  };
  settle();
  while (placed().length < n) {
    let done = false;
    for (const x of q) {
      if (done || w.has(x)) continue;
      const arcs = [], rays = [], half = [];
      for (const c of q) if (c !== x && w.has(c) && size.has(key(c + x))) arcs.push({ kind: "arc", c: pts[c], r: size.get(key(c + x)), from: c });
      for (const m of marks) {
        if (m.v !== x && w.has(m.v) && m.arms.includes(x)) {
          const other = m.arms.find(c => c !== x);
          if (!w.has(other)) continue;
          const turn = order(m.v)(other) < order(m.v)(x) ? 1 : -1;
          rays.push({ kind: "ray", v: pts[m.v], u: rot(unit(sub(pts[other], pts[m.v])), turn * m.deg * RAD), from: m.v, arm: other, deg: m.deg, turn });
        } else if (m.v === x && m.deg === 90 && m.arms.every(w.has)) half.push({ kind: "arc", c: mid(pts[m.arms[0]], pts[m.arms[1]]), r: dist(pts[m.arms[0]], pts[m.arms[1]]) / 2, semi: m.arms });
      }
      const all = [...rays, ...arcs, ...half], use = arcs.length >= 2 ? arcs.slice(0, 2) : all.slice(0, 2);
      if (use.length < 2) continue;
      const found = solve(use[0], use[1]).filter(p => !Object.values(pts).some(o => same(o, p)));
      const fits = found.filter(p => { pts[x] = p; const ok = agrees(x); delete pts[x]; return ok; });
      if (fits.length > 1) throw unsure(T`Two different figures fit these measurements, so the question does not fix which one to draw.`);
      if (!fits.length) {
        if (n === 3 && arcs.length >= 2) throw wrong(I.t("No triangle exists: any two sides together must be longer than the third."));
        if (n === 4) throw unsure(T`The app cannot make a quadrilateral ${q} with all its corners bulging outwards from these measurements, so check them.`);
        throw wrong(T`These measurements cannot make this figure: the construction lines do not meet.`);
      }
      const p = fits[0], text = [];
      if (use.some(l => l.semi)) throw unsure(T`There are not enough measurements to fix the figure.`);
      for (const l of use) text.push(l.kind === "arc" ? T`With ${l.from} as centre and radius ${fmt(l.r)} cm, draw an arc.`
        : l.deg === 90 || w.noProtractor && BY_COMPASS.includes(l.deg) ? compassText(l.from, l.arm, l.deg) : T`At ${l.from} draw a ray making ${fmt(l.deg)}° with ${l.from}${l.arm}.`);
      S.step(T`Locate point ${x}`, text.join(" ") + " " + T`Name the point where they intersect as ${x}.`, "all");
      for (const l of use.slice().sort((a, b) => (a.kind === "ray" ? 0 : 1) - (b.kind === "ray" ? 0 : 1))) {
        if (l.kind === "arc") { S.cut(l.c, p, { lab: cm(l.r), d: 1 }); continue; }
        const reach = dist(l.v, p) * 1.15 + 0.4, end = add(l.v, mul(l.u, reach));
        if (l.deg === 90 || w.noProtractor) {
          if (!BY_COMPASS.includes(l.deg)) throw noCompass(l.deg);
          compassRay(w, l.v, pts[l.arm], l.from, l.arm, l.deg, l.turn, reach);
          if (l.deg === 90) S.right(l.v, pts[l.arm], end);
        } else {
          S.angleRay(l.v, pts[l.arm], l.deg, l.turn, reach);
          w.lines.push({ o: l.v, u: l.u, lo: 0, hi: reach });
        }
      }
      w.put(x, p); settle(); done = true;
    }
    if (!done) throw unsure(T`There are not enough measurements to fix the figure.`);
  }
  if (!convex()) throw unsure(T`The app cannot make a quadrilateral ${q} with all its corners bulging outwards from these measurements, so check them.`);
  const corner = i => angleAt(pts[q[i]], pts[q[(i + 1) % n]], pts[q[(i + n - 1) % n]]);
  for (let i = 0; i < n; i++) if (corner(i) < 5) throw unsure(T`This part of the figure cannot be drawn clearly with these values.`);
  const joins = SIDES(q);
  S.step(T`Join the sides`, joins.map(([a, b]) => T`Join seg ${a}${b}.`).join(" "), "all");
  const centre = mul([...q].reduce((s, c) => add(s, pts[c]), V(0, 0)), 1 / n);
  for (const [a, b] of joins) {
    w.join(pts[a], pts[b], { again: true, d: 0.6 }); S.need(pts[a], pts[b]);
    if (size.has(key(a + b)) && !S.tagged(pts[a], pts[b])) S.tag(pts[a], pts[b], cm(size.get(key(a + b))), { keep: true, from: centre });
  }
  for (const [why, sums] of note) S.calc(why, ...sums);
  for (const [k, x] of size) S.check(`${k} (cm)`, dist(pts[k[0]], pts[k[1]]), x);
  for (const m of marks) S.check(`∠${m.arms[0]}${m.v}${m.arms[1]}`, angleAt(pts[m.v], pts[m.arms[0]], pts[m.arms[1]]), m.deg, "°");
  return { size, marks };
}

/* ---------- the instructions ---------- */
const OPS = {
  circle(w, o) {
    const S = w.S, r = o.r, name = o.o || w.usual("O", "M", "P"), known = !!o.o && w.has(name);
    if (r < 0.5 || r > 20) throw unsure(T`A radius of ${fmt(r)} cm cannot be drawn clearly. Use a radius from 0.5 cm to 20 cm.`);
    if (w.circles.some(c => c.o === name && Math.abs(c.r - r) < 1e-6)) return;
    const O = known ? w.pts[name] : add(w.spot(2 * r), V(w.box() ? r : 0, 0));
    S.step(T`Draw the circle`, T`Draw a circle with centre ${name} and radius ${fmt(r)} cm.`, w.circles.length || known ? "all" : "new");
    if (!known) w.put(name, O);
    S.givenCircle(O, r, 1.96); S.needCircle(O, r);
    if (o.dia) S.calc(T`The radius is half of the diameter:`, T`Radius = diameter ÷ 2 = ${fmt(o.dia)} ÷ 2 = ${fmt(r)} cm.`);
    w.circles.push({ o: name, O, r }); w.lastIt = "circle";
  },
  onDiameter(w, o) {
    const S = w.S, [a, b] = o.ab;
    if (!(w.has(a) && w.has(b))) {
      if (o.d === undefined || o.d === null) throw unsure(T`Give the length of the diameter ${o.ab}, or draw seg ${o.ab} first.`);
      OPS.segment(w, { ab: o.ab, d: o.d });
    } else if (o.d && Math.abs(dist(w.pts[a], w.pts[b]) - o.d) > 1e-6) throw wrong(T`The length given for ${o.ab} does not match the figure already drawn.`);
    const P = w.pts[a], Q = w.pts[b], r = dist(P, Q) / 2;
    /* the midpoint may already be marked and named */
    const there = Object.keys(w.pts).find(k => dist(w.pts[k], mid(P, Q)) < 0.05), name = there || w.usual("O", "M");
    w.join(P, Q);
    let O = there && w.pts[there];
    if (!there) {
      S.step(T`Bisect seg ${a}${b}`, T`Draw the perpendicular bisector of seg ${a}${b}. Name the midpoint ${name}.`, "all");
      O = K.perpBisector(S, P, Q).M; w.put(name, O);
    }
    S.step(T`Draw the circle`, T`With ${name} as centre and radius ${name}${a}, draw the circle with seg ${a}${b} as diameter.`, "all");
    S.circle(O, r, { from: ang(sub(P, O)), st: "ans", role: "result", lab: `${name}${a}` }); S.needCircle(O, r);
    S.calc(T`The radius is half of the diameter:`, `${name}${a} = ${a}${b} ÷ 2 ${about(r)} cm`);
    w.circles.push({ o: name, O, r }); w.lastIt = "circle";
  },
  angleAt(w, o) { throw unsure(T`Place point ${o.v}, the corner of the angle, first.`); },
  parallelTangents(w) {
    const c = w.circle(), a = w.usual("A", "P"), b = w.usual("B", "Q");
    OPS.diameter(w, { ab: a + b });
    OPS.tangentAt(w, { pts: [a, b], o: c.o });
  },
  twinArcs(w, o) {
    const S = w.S, A = w.pt(o.a), B = w.pt(o.b);
    const cuts = solve({ kind: "arc", c: A, r: o.r }, { kind: "arc", c: B, r: o.r });
    if (cuts.length < 2 || dist(cuts[0], cuts[1]) < 0.3) throw wrong(T`These measurements cannot make this figure: the construction lines do not meet.`);
    cuts.sort((m, n) => n.y - m.y || n.x - m.x);
    S.step(T`Points ${o.c} and ${o.d}`, T`With ${o.a} and ${o.b} as centres and radius ${fmt(o.r)} cm, draw arcs on both sides of seg ${o.a}${o.b}. Name the points where they intersect as ${o.c} and ${o.d}.`, "all");
    for (const [name, X] of [[o.c, cuts[0]], [o.d, cuts[1]]]) {
      S.cut(A, X, { lab: cm(o.r) }); S.cut(B, X);
      w.put(name, X); S.check(`${o.a}${name} = ${o.b}${name} (cm)`, dist(A, X), dist(B, X));
    }
  },
  inAngle(w, o) {
    const S = w.S, x = o.x || (w.lastAngle && w.lastAngle.x);
    if (!x) throw unsure(T`Say more clearly which point, line, angle or circle is meant.`);
    const [a, b, c] = x, Ap = w.pt(a), B = w.pt(b), Cp = w.pt(c), u = unit(sub(Ap, B)), v = unit(sub(Cp, B)), p = w.fresh(o.p);
    /* a little off the bisector, so that it does not look like a special point */
    const dir = unit(add(mul(u, 0.62), mul(v, 0.38))), X = add(B, mul(dir, clamp(0.6 * Math.min(dist(B, Ap), dist(B, Cp)), 1.5, 5)));
    S.step(T`Take point ${p}`, T`Take any point ${p} in the interior of ∠${x}.`, "all");
    w.put(p, X); w.inside = x;
  },
  perpArms(w, o) {
    const x = o.x || w.inside || (w.lastAngle && w.lastAngle.x);
    if (!x) throw unsure(T`Say more clearly which point, line, angle or circle is meant.`);
    const [a, b, c] = x, m = o.m || w.usual("M", "D"), n = o.n || w.usual("N", "E");
    OPS.perp(w, { p: o.p, line: b + a, mp: m });
    OPS.perp(w, { p: o.p, line: b + c, mp: n });
  },
  touchChord(w, o) {
    const S = w.S, [c, d] = w.circles.slice(-2);
    if (!d || !same(c.O, d.O)) throw unsure(T`Say more clearly which point, line, angle or circle is meant.`);
    const [small, big] = c.r < d.r ? [c, d] : [d, c], m = o.m || w.usual("M", "P"), ab = o.ab || w.usual("A", "P") + w.usual("B", "Q"), [a, b] = ab;
    const O = small.O, M = add(O, V(0, -small.r)), half = Math.sqrt(big.r * big.r - small.r * small.r), P = add(M, V(-half, 0)), Q = add(M, V(half, 0));
    S.step(T`Take point ${m}`, T`Take any point ${m} on the smaller circle and draw radius ${small.o}${m}.`, "all");
    w.join(O, M, { st: "thin", role: "aux", pencil: false, d: 0.5 }); w.put(m, M);
    S.step(T`Draw chord ${a}${b}`, T`Construct the perpendicular to ray ${small.o}${m} at ${m}, intersecting the bigger circle at ${a} and ${b}. Seg ${a}${b} is the required chord.`, "all");
    K.perpAt(S, M, V(0, -1), clamp(0.35 * small.r, 0.6, 1.8), 1);
    w.stroke(P, Q, { st: "tan", role: "result", d: 1.4 }); w.put(a, P); w.put(b, Q); S.right(M, O, Q); S.need(P, Q);
    S.calc(T`The chord touches the smaller circle, so it is perpendicular to the radius and is bisected there:`,
      `${a}${b} = 2 × √(${fmt(big.r)}² − ${fmt(small.r)}²) ${about(2 * half)} cm`);
    S.check(`d(${small.o}, ${ab}) (cm)`, dist(O, M), small.r); S.check(`${small.o}${a} (cm)`, dist(O, P), big.r);
    w.answers.push(`${a}${b} ≈ ${fmt(2 * half)} cm`); w.lastSeg = ab; w.lastSegs = [ab]; w.lastIt = "seg";
  },
  onIt(w, o) { // "it" is the circle or the segment just drawn
    if (w.lastIt === "circle") return OPS.onCircle(w, { p: o.p });
    if (w.lastIt === "seg" && w.lastSeg) return OPS.onAny(w, { p: o.p, line: w.lastSeg });
    throw unsure(T`Say more clearly which point, line, angle or circle is meant.`);
  },
  meetsCircle(w, o) {
    const S = w.S, [a, b] = o.ab, A = w.pt(a), B = w.pt(b), u = unit(sub(B, A)), len = dist(A, B);
    if (!w.circles.length) throw unsure(T`No such circle has been drawn before this instruction.`);
    const along = X => dot(sub(X, A), u);
    const onIt = X => { const s = along(X); return o.kind === "line" || (s > -1e-6 && (o.kind === "ray" || s < len + 1e-6)); };
    /* the newest circle that it really meets */
    let c, found = [];
    for (let i = w.circles.length - 1; i >= 0 && !found.length; i--) { c = w.circles[i]; found = lineCircle(A, B, c.O, c.r).filter(onIt); }
    if (found.length === 2 && dist(found[0], found[1]) < 1e-6) found.pop();
    if (!found.length) throw wrong(T`These measurements cannot make this figure: the construction lines do not meet.`);
    found.sort((m, n) => along(m) - along(n));
    const names = o.p2 ? [o.p, o.p2] : [o.p];
    /* one name for two meeting points does not say which is meant */
    if (names.length !== found.length) throw unsure(T`Say more clearly which point, line, angle or circle is meant.`);
    names.forEach((q, i) => {
      const X = found[i];
      if (w.has(q)) { if (dist(w.pts[q], X) > 1e-6) throw wrong(T`These measurements cannot make this figure: the construction lines do not meet.`); return; }
      S.step(T`Take point ${q}`, o.kind === "ray" ? T`Name the point where ray ${a}${b} intersects the circle as ${q}.` : o.kind === "line" ? T`Name the point where line ${a}${b} intersects the circle as ${q}.` : T`Name the point where seg ${a}${b} intersects the circle as ${q}.`, "all");
      w.join(A, B, { again: true }); w.put(q, X);
      S.check(`${c.o}${q} (cm)`, dist(c.O, X), c.r);
    });
  },
  circlesMeet(w, o) {
    const S = w.S, [c, d] = w.circles.slice(-2), a = o.a, b = o.b;
    if (!d) throw unsure(T`No such circle has been drawn before this instruction.`);
    const found = solve({ kind: "arc", c: c.O, r: c.r }, { kind: "arc", c: d.O, r: d.r });
    if (found.length < 2 || dist(found[0], found[1]) < 0.3) throw wrong(T`These measurements cannot make this figure: the construction lines do not meet.`);
    found.sort((p, q) => q.y - p.y || p.x - q.x);
    S.step(T`Points ${a} and ${b}`, T`The two circles intersect at two points. Name them ${a} and ${b}.`, "all");
    w.put(a, found[0]); w.put(b, found[1]);
  },
  ray(w, o) {
    const S = w.S, [a, b] = o.ab, P = w.pt(a), Q = w.pt(b), tip = add(Q, mul(unit(sub(Q, P)), clamp(0.45 * dist(P, Q), 1.2, 3)));
    S.step(T`Draw ray ${a}${b}`, T`Draw ray ${a}${b} and extend it beyond ${b}.`, "all");
    w.join(P, tip, { again: true }); S.need(P, tip);
    w.lastSeg = o.ab; w.lastSegs = [o.ab]; w.lastIt = "seg";
  },
  circleThrough(w, o) {
    const S = w.S, O = w.pt(o.o), p = o.p;
    let r, label;
    if (p) { r = dist(O, w.pt(p)); label = o.o + p; }
    else { r = dist(w.pt(o.rs[0]), w.pt(o.rs[1])); label = o.rs; }
    if (r < 0.3) throw unsure(T`This part of the figure cannot be drawn clearly with these values.`);
    S.step(T`Draw the circle`, T`With ${o.o} as centre and radius equal to seg ${label}, draw the circle.`, "all");
    S.circle(O, r, { from: p ? ang(sub(w.pts[p], O)) : 0, st: "ans", role: "result", lab: label }); S.needCircle(O, r); S.wait(1);
    w.circles.push({ o: o.o, O, r }); w.lastIt = "circle";
  },
  circle3(w, o) {
    const S = w.S, t = w.tri(o.t), tri = { A: w.pts[t[0]], B: w.pts[t[1]], C: w.pts[t[2]] }, name = o.name || w.usual("O", "P", "Q");
    w.join(tri.A, tri.B); w.join(tri.B, tri.C);
    w.fresh(name);
    const { O, r } = K.circumPart(S, tri, t, name);
    w.pts[name] = O; w.circles.push({ o: name, O, r, kind: "circum" }); w.lastIt = "circle";
    S.check(`${name}${t[0]} = ${name}${t[1]} (cm)`, dist(O, tri.A), dist(O, tri.B)); S.check(`${name}${t[0]} = ${name}${t[2]} (cm)`, dist(O, tri.A), dist(O, tri.C));
    w.answers.push(`${name}${t[0]} ≈ ${fmt(r)} cm`);
  },
  circum(w, o) { OPS.circle3(w, { t: w.tri(o.t), name: o.name }); },
  incircle(w, o) {
    const S = w.S, t = w.tri(o.t), tri = { A: w.pts[t[0]], B: w.pts[t[1]], C: w.pts[t[2]] }, name = o.name || w.usual("I", "O"), d = w.usual("D", "N", "F");
    for (const [a, b] of SIDES(t)) w.join(w.pts[a], w.pts[b]);
    w.fresh(name);
    const { I: centre, r, D } = K.incirclePart(S, tri, t, name, d);
    w.pts[name] = centre; w.pts[d] = D; w.circles.push({ o: name, O: centre, r, kind: "in" }); w.lastIt = "circle";
    for (const [a, b] of SIDES(t)) S.check(`d(${name}, ${a}${b}) (cm)`, lineDist(centre, w.pts[a], w.pts[b]), r);
    w.answers.push(`${name}${d} ≈ ${fmt(r)} cm`);
  },
  away(w, o) {
    const S = w.S, p = o.p;
    const from = o.from || w.circle().o, Q = w.pt(from), c = w.circles.find(x => x.o === from);
    if (o.outside && c && o.d <= c.r + 1e-9) throw wrong(o.d < c.r - 1e-9 ? T`${p} would be inside the circle, not outside it.` : T`${p} would be on the circle, not outside it.`);
    if (w.has(p)) { if (Math.abs(dist(Q, w.pts[p]) - o.d) > 1e-6) throw wrong(T`The length given for ${from + p} does not match the figure already drawn.`); return; }
    if (o.d < 0.3 || o.d > 30) throw unsure(T`A length of ${fmt(o.d)} cm cannot be drawn clearly. Use lengths from 0.3 cm to 40 cm.`);
    const to = w.clear([0, 180, 90, 270, 45, 135].map(x => polar(Q, o.d, x * RAD)));
    S.step(T`Take point ${p}`, T`Draw seg ${from}${p} = ${fmt(o.d)} cm.`, "all");
    S.measure(Q, to); w.put(p, to); w.join(Q, to); S.need(Q, to);
    S.check(`${from}${p} (cm)`, dist(Q, to), o.d); w.lastSegs = [from + p]; w.lastIt = "seg"; w.lastSeg = from + p;
  },
  both(w, o) { OPS.circum(w, { t: o.t }); OPS.incircle(w, { t: o.t }); },
  circleChord(w, o) { OPS.circle(w, { r: o.r }); OPS.chord(w, { ab: o.ab, d: o.d }); },
  radiiAt(w, o) {
    const S = w.S, [a, b, c] = o.x, circle = w.circle(), O = circle.O, r = circle.r, t = o.t;
    if (b !== circle.o) throw unsure(T`A radius must start at the centre ${circle.o}.`);
    if (a === c) throw unsure(T`Each point named here needs its own letter.`);
    if (t < 5 || t > 175) throw unsure(T`An angle of ${fmt(t)}° cannot be drawn clearly here.`);
    const onIt = p => { if (Math.abs(dist(O, w.pts[p]) - r) > 1e-6) throw wrong(T`Point ${p} is not on the circle.`); };
    if (!w.has(a) && !w.has(c)) OPS.onCircle(w, { p: a });
    const [known, other] = w.has(a) ? [a, c] : [c, a];
    onIt(known); w.join(O, w.pts[known]); S.need(O, w.pts[known]);
    if (w.has(other)) {
      onIt(other); w.join(O, w.pts[other]); S.need(O, w.pts[other]);
    } else {
      const compass = t === 90 || w.noProtractor;
      if (compass && !BY_COMPASS.includes(t)) throw noCompass(t);
      const sign = known === a ? -1 : 1;
      S.step(T`Draw ∠${a}${b}${c} = ${fmt(t)}°`, (compass ? compassText(b, known, t) : T`At ${b} draw a ray making ${fmt(t)}° with ${b}${known}.`) + " " + T`Name the point where the ray cuts the circle as ${other}.`, "all");
      const reach = r + 0.7, end = compass ? compassRay(w, O, w.pts[known], b, known, t, sign, reach) : S.angleRay(O, w.pts[known], t, sign, reach);
      if (!compass) w.lines.push({ o: O, u: unit(sub(end, O)), lo: 0, hi: reach });
      w.put(other, add(O, mul(unit(sub(end, O)), r)));
      S.angleMark(O, w.pts[a], w.pts[c], fmt(t) + "°"); S.need(O, w.pts[other]);
    }
    S.check(`∠${o.x}`, angleAt(O, w.pts[a], w.pts[c]), t, "°");
    S.check(`${b}${a} (cm)`, dist(O, w.pts[a]), r); S.check(`${b}${c} (cm)`, dist(O, w.pts[c]), r);
    w.lastIt = "angle"; w.lastAngle = { x: o.x, t };
  },
  twoArcs(w, o) {
    const S = w.S, p = w.fresh(o.p), A = w.pt(o.a), B = w.pt(o.b), d = dist(A, B);
    for (const r of [o.r1, o.r2]) if (r < 0.3 || r > 30) throw unsure(T`A length of ${fmt(r)} cm cannot be drawn clearly. Use lengths from 0.3 cm to 40 cm.`);
    if (o.r1 + o.r2 < d + 0.05 || Math.abs(o.r1 - o.r2) > d - 0.05) throw wrong(T`No point has these two distances: the two arcs do not meet.`);
    const [X1, Y1] = circleCircle(A, o.r1, B, o.r2), P = w.clear([X1.y > Y1.y ? X1 : Y1, X1.y > Y1.y ? Y1 : X1]);
    S.step(T`Locate point ${p}`, T`With ${o.a} as centre and radius ${fmt(o.r1)} cm, draw an arc.` + " " + T`With ${o.b} as centre and radius ${fmt(o.r2)} cm, draw an arc.` + " " + T`Name the point where they intersect as ${p}.`, "all");
    S.cut(A, P, { lab: cm(o.r1), d: 1 }); S.cut(B, P, { lab: cm(o.r2), d: 1 }); w.put(p, P);
    S.check(`${o.a}${p} (cm)`, dist(A, P), o.r1); S.check(`${o.b}${p} (cm)`, dist(B, P), o.r2);
  },
  onCircle(w, o) {
    const S = w.S, c = w.circle(o.c), p = o.p;
    if (w.has(p)) { if (Math.abs(dist(c.O, w.pts[p]) - c.r) > 1e-6) throw wrong(T`Point ${p} is not on the circle.`); return; }
    const at = w.clear([130, 50, 230, 310, 90, 180, 0, 270].map(x => polar(c.O, c.r, x * RAD)));
    S.step(T`Take point ${p}`, T`Take any point ${p} on the circle and draw radius ${c.o}${p}.`, "all");
    w.join(c.O, at, { st: "thin", role: "aux", pencil: false, d: 0.5 }); w.put(p, at); S.check(`${c.o}${p} (cm)`, dist(c.O, at), c.r);
  },
  onAt(w, o) {
    const S = w.S, p = o.p, { l, label } = w.line(o.line), Q = w.pt(o.from);
    if (w.pending.has(p)) { // the ray drawn before was waiting for this point
      const P = w.pts[p];
      if (Math.abs(dist(Q, P) - o.d) > 1e-6 || Math.abs(cross(l.u, sub(P, l.o))) > 1e-6) throw unsure(T`The question does not fix where point ${p} should be, so say it more clearly.`);
      for (const [other, q] of Object.entries(w.pts)) if (other !== p && dist(P, q) < 0.05) throw unsure(T`Points ${other} and ${p} would fall on the same place.`);
      w.pending.delete(p);
      S.step(T`Mark point ${p}`, T`With ${o.from} as centre and radius ${fmt(o.d)} cm, draw an arc intersecting the ray. Name the point of intersection as ${p}.`, "all");
      S.cut(Q, P, { lab: cm(o.d) }); S.point(p, P); S.tag(Q, P, cm(o.d), { keep: true }); S.need(Q, P);
      S.check(`${o.from}${p} (cm)`, dist(Q, P), o.d);
      return;
    }
    if (Math.abs(cross(l.u, sub(Q, l.o))) > 1e-6) throw unsure(T`The question does not fix where point ${p} should be, so say it more clearly.`);
    let dir = l.u;
    if (label.length === 2) {
      if (o.from === label[0]) dir = unit(sub(w.pts[label[1]], Q));
      else if (o.from === label[1]) dir = unit(sub(w.pts[label[0]], Q));
      else throw unsure(T`The question does not fix where point ${p} should be, so say it more clearly.`);
      const ray = w.rayEnds.has(o.from === label[0] ? label[1] : label[0]);
      if (!ray && o.d >= dist(w.pts[label[0]], w.pts[label[1]]) - 1e-9) throw wrong(T`${p} cannot lie inside seg ${label}: the given length is not less than the whole segment.`);
    }
    if (o.d < 0.3 || o.d > 30) throw unsure(T`A length of ${fmt(o.d)} cm cannot be drawn clearly. Use lengths from 0.3 cm to 40 cm.`);
    const P = add(Q, mul(dir, o.d));
    const along = T`With ${o.from} as centre and radius ${fmt(o.d)} cm, draw an arc intersecting the ray. Name the point of intersection as ${p}.`;
    S.step(T`Mark point ${p}`, label.length === 2 && w.rayEnds.has(o.from === label[0] ? label[1] : label[0]) ? along : label.length === 2 ? T`With ${o.from} as centre and radius ${fmt(o.d)} cm, draw an arc intersecting seg ${label[0]}${label[1]} at ${p}.` : T`With ${o.from} as centre and radius ${fmt(o.d)} cm, draw an arc intersecting line ${label} at ${p}.`, "all");
    w.cover(l, P, 0.3); S.cut(Q, P, { lab: cm(o.d) }); w.put(p, P); S.tag(Q, P, cm(o.d), { keep: true }); S.need(Q, P);
    S.check(`${o.from}${p} (cm)`, dist(Q, P), o.d);
  },
  onLast(w, o) {
    const S = w.S, p = o.p, Q = w.pt(o.from);
    const last = w.results.filter(r => r.kind === o.what).pop() || (o.what === "bisector" ? w.results.filter(r => r.kind === "perpendicular bisector").pop() : null);
    if (!last) throw unsure(T`The question does not fix where point ${p} should be, so say it more clearly.`);
    if (last.kind === "perpendicular bisector" && Math.abs(cross(last.u, sub(Q, last.o))) > 1e-6) {
      /* an arc from the point cuts the perpendicular bisector; the two choices are mirror images */
      const cuts = lineCircle(last.o, add(last.o, last.u), Q, o.d);
      if (cuts.length < 2 || dist(cuts[0], cuts[1]) < 0.2) throw wrong(T`These measurements cannot make this figure: the construction lines do not meet.`);
      cuts.sort((m, n) => n.y - m.y || n.x - m.x);
      const X = cuts[0];
      S.step(T`Mark point ${p}`, T`With ${o.from} as centre and radius ${fmt(o.d)} cm, draw an arc cutting the line. Name the point of intersection as ${p}.`, "all");
      w.cover(last.line || w.join(last.o, X), X, 0.4); S.cut(Q, X, { lab: cm(o.d) }); w.put(p, X);
      S.check(`${o.from}${p} (cm)`, dist(Q, X), o.d);
      return;
    }
    if (Math.abs(cross(last.u, sub(Q, last.o))) > 1e-6 || !same(Q, last.o)) throw unsure(T`The question does not fix where point ${p} should be, so say it more clearly.`);
    if (o.d < 0.3 || o.d > 30) throw unsure(T`A length of ${fmt(o.d)} cm cannot be drawn clearly. Use lengths from 0.3 cm to 40 cm.`);
    const P = add(Q, mul(last.u, o.d));
    S.step(T`Mark point ${p}`, T`With ${o.from} as centre and radius ${fmt(o.d)} cm, draw an arc cutting the line. Name the point of intersection as ${p}.`, "all");
    w.cover(w.join(Q, add(Q, mul(last.u, 0.5))), P, 0.4); S.cut(Q, P, { lab: cm(o.d) }); w.put(p, P); S.tag(Q, P, cm(o.d), { keep: true }); S.need(Q, P);
    S.check(`${o.from}${p} (cm)`, dist(Q, P), o.d);
  },
  onAny(w, o) {
    const S = w.S, p = o.p, { l, label, p: P, q: Q } = w.line(o.line);
    if (w.has(p)) { if (Math.abs(cross(l.u, sub(w.pts[p], l.o))) > 1e-6) throw wrong(T`Point ${p} is not on ${label}.`); return; }
    const from = P || add(l.o, mul(l.u, l.lo)), to = Q || add(l.o, mul(l.u, l.hi));
    const X = w.clear([0.38, 0.62, 0.3, 0.7, 0.5].map(k => add(from, mul(sub(to, from), k))));
    S.step(T`Take point ${p}`, label.length === 2 ? T`Take any point ${p} on seg ${label[0]}${label[1]}.` : T`Take any point ${p} on line ${label}.`, "all");
    S.cut(from, X); w.put(p, X);
  },
  offLine(w, o) {
    const S = w.S, p = w.fresh(o.p);
    const id = o.l || Object.keys(w.named).pop() || "l";
    if (!w.named[id]) OPS.line(w, { l: id });
    const l = w.named[id], h = o.d || 3, start = add(l.o, mul(l.u, l.lo)), F = add(l.o, mul(l.u, l.lo + 0.55 * (l.hi - l.lo)));
    if (o.d && (o.d < 0.5 || o.d > 20)) throw unsure(T`A length of ${fmt(o.d)} cm cannot be drawn clearly. Use lengths from 0.3 cm to 40 cm.`);
    const n = perp(l.u), P = add(F, mul(n, h));
    if (o.d) {
      S.step(T`Take point ${p}`, T`Construct a perpendicular to line ${id} and mark point ${p} on it, ${fmt(h)} cm from the line.`, "all");
      S.cut(start, F);
      K.perpAt(S, F, l.u, Math.min(1.5, 0.18 * (l.hi - l.lo)), 1);
      S.line(F, add(P, mul(n, 0.8)), { role: "aid", st: "build2" }); S.right(F, add(F, l.u), P);
      S.cut(F, P, { lab: cm(h) }); w.put(p, P); S.tag(F, P, cm(h), { keep: true });
      S.check(`d(${p}, ${id}) (cm)`, Math.abs(cross(l.u, sub(P, l.o))), h);
    } else {
      S.step(T`Take point ${p}`, T`Take any point ${p} outside line ${id}.`, "all");
      S.cut(start, P); S.cut(add(l.o, mul(l.u, l.hi)), P); w.put(p, P);
    }
  },
  midpoint(w, o) {
    const S = w.S, [a, b] = o.ab, P = w.pt(a), Q = w.pt(b), m = o.m || w.usual("M", "N", "E");
    if (dist(P, Q) < 0.6) throw unsure(T`This part of the figure cannot be drawn clearly with these values.`);
    w.join(P, Q);
    S.step(T`Midpoint of side ${a}${b}`, T`Draw the perpendicular bisector of seg ${a}${b}. It intersects seg ${a}${b} at its midpoint ${m}.`, "all");
    const { M } = K.perpBisector(S, P, Q); w.put(m, M);
    S.check(`${a}${m} = ${m}${b} (cm)`, dist(P, M), dist(M, Q));
    S.calc(T`The bisector divides the segment into two equal halves:`, `${a}${m} = ${m}${b} = ${a}${b} ÷ 2 ${about(dist(P, Q) / 2)} cm`);
  },
  extend(w, o) {
    const S = w.S, [a, b] = o.ab, P = w.pt(a), Q = w.pt(b), c = o.c || w.name("C", "D", "E"), x = o.xy.replace("?", c).replace(c, "");
    if (!o.xy.replace("?", c).includes(c) || x.length !== 1) throw unsure(T`The question does not fix where point ${c} should be, so say it more clearly.`);
    const X = w.pt(x), u = unit(sub(Q, P));
    if (Math.abs(cross(u, sub(X, P))) > 1e-6) throw unsure(T`The question does not fix where point ${c} should be, so say it more clearly.`);
    const d = o.uv ? dist(w.pt(o.uv[0]), w.pt(o.uv[1])) : o.d, E = add(X, mul(u, d));
    if (dot(sub(E, Q), u) < 1e-6) throw wrong(T`The question does not fix where point ${c} should be, so say it more clearly.`);
    if (d > 30) throw unsure(T`A length of ${fmt(d)} cm cannot be drawn clearly. Use lengths from 0.3 cm to 40 cm.`);
    S.step(T`Extend seg ${a}${b}`, T`Extend seg ${a}${b} beyond ${b}. With ${x} as centre and radius ${fmt(d)} cm, draw an arc intersecting it at ${c}.`, "all");
    w.cover(w.join(P, Q), E, 0.4); S.cut(X, E, { lab: cm(d) }); w.put(c, E); S.tag(X, E, cm(d), { keep: true }); S.need(X, E);
    S.check(`${x}${c} (cm)`, dist(X, E), d);
  },
  segment(w, o) {
    const S = w.S, ab = o.ab || w.name("A", "P") + w.name("B", "Q"), [a, b] = ab, d = o.d;
    if (a === b) throw unsure(T`Each point named here needs its own letter.`);
    if (d < 0.5 || d > 30) throw unsure(T`A length of ${fmt(d)} cm cannot be drawn clearly. Use lengths from 0.3 cm to 40 cm.`);
    if (w.has(a) && w.has(b)) {
      if (Math.abs(dist(w.pts[a], w.pts[b]) - d) > 1e-6) throw wrong(T`The length given for ${ab} does not match the figure already drawn.`);
      return OPS.join(w, { pairs: [ab] });
    }
    S.step(T`Draw seg ${a}${b}`, T`Draw seg ${a}${b} = ${fmt(d)} cm.`, w.box() ? "all" : "new");
    let P, Q;
    if (w.has(a)) { P = w.pts[a]; Q = w.clear([0, 180, 90, 270, 35, 145, 325, 215].map(x => polar(P, d, x * RAD))); S.measure(P, Q); w.put(b, Q); }
    else if (w.has(b)) { Q = w.pts[b]; P = w.clear([180, 0, 90, 270, 145, 35, 215, 325].map(x => polar(Q, d, x * RAD))); w.put(a, P); S.measure(P, Q); }
    else { P = w.spot(d); Q = add(P, V(d, 0)); w.put(a, P); S.measure(P, Q); w.put(b, Q); }
    w.join(P, Q); S.need(P, Q); S.check(`${a}${b} (cm)`, dist(P, Q), d);
    w.lastSeg = ab; w.lastSegs = [ab]; w.lastIt = "seg";
  },
  join(w, o) {
    const S = w.S;
    for (const ab of o.pairs) {
      const P = w.pt(ab[0]), Q = w.pt(ab[1]);
      if (ab[0] === ab[1]) throw unsure(T`Each point named here needs its own letter.`);
      S.step(T`Join ${ab[0]}${ab[1]}`, T`Join seg ${ab[0]}${ab[1]}.`, "all");
      w.join(P, Q, { again: true }); S.need(P, Q);
    }
    w.lastSeg = o.pairs[o.pairs.length - 1]; w.lastSegs = o.pairs.slice(); w.lastIt = "seg";
  },
  joinMid(w, o) {
    const m = o.m || w.usual("M", "N", "E");
    OPS.midpoint(w, { ab: o.bc, m });
    OPS.join(w, { pairs: [o.a + m] });
  },
  line(w, o) {
    const S = w.S;
    if (w.named[o.l]) return;
    const b = w.box(), wide = b ? Math.max(10, b.x1 - b.x0 + 4) : 10, start = b ? V((b.x0 + b.x1) / 2 - wide / 2, b.y0 - 2) : V(0, 0), end = add(start, V(wide, 0));
    S.step(T`Draw line ${o.l}`, T`Draw line ${o.l}.`, b ? "all" : "new");
    w.named[o.l] = w.stroke(start, end); S.tag(add(start, V(wide * 0.86, 0)), end, o.l, { keep: true });
  },
  chord(w, o) {
    const S = w.S, c = w.circle(), ab = o.ab || w.name("A", "P") + w.name("B", "Q"), [a, b] = ab;
    const onIt = x => { if (Math.abs(dist(c.O, w.pts[x]) - c.r) > 1e-6) throw wrong(T`Point ${x} is not on the circle.`); };
    if (a === b) throw unsure(T`Each point named here needs its own letter.`);
    if (o.d > 2 * c.r + 1e-9) throw wrong(I.t("A chord cannot be longer than the diameter of the circle."));
    if (o.d && o.d < 0.3) throw unsure(T`A length of ${fmt(o.d)} cm cannot be drawn clearly. Use lengths from 0.3 cm to 40 cm.`);
    if (w.has(a) && w.has(b)) {
      onIt(a); onIt(b);
      if (o.d && Math.abs(dist(w.pts[a], w.pts[b]) - o.d) > 1e-6) throw wrong(T`The length given for ${ab} does not match the figure already drawn.`);
      w.lastChord = ab; return OPS.join(w, { pairs: [ab] });
    }
    if (w.has(a) || w.has(b)) onIt(w.has(a) ? a : b);
    const d = o.d || 1.5 * c.r, turn = 2 * Math.asin(Math.min(1, d / (2 * c.r)));
    const [known, other] = w.has(b) ? [b, a] : [a, b];
    const first = w.has(known) ? w.pts[known] : polar(c.O, c.r, -Math.PI / 2 - turn / 2);
    const second = w.has(known) ? w.clear([1, -1].map(k => polar(c.O, c.r, ang(sub(first, c.O)) + k * turn))) : polar(c.O, c.r, -Math.PI / 2 + turn / 2);
    S.step(T`Draw chord ${a}${b}`, T`Take point ${known} on the circle. With centre ${known} and radius ${fmt(d)} cm cut the circle at ${other}. Join ${a}${b}.`, "all");
    if (!w.has(known)) { w.join(c.O, first, { st: "thin", role: "aux", pencil: false, d: 0.5 }); w.put(known, first); }
    S.cut(first, second, { lab: cm(d) }); w.put(other, second); w.join(first, second); S.need(first, second); S.tag(first, second, o.d ? cm(d) : `≈ ${cm(d)}`, { keep: true, from: c.O });
    S.check(`${a}${b} (cm)`, dist(w.pts[a], w.pts[b]), d); S.check(`${c.o}${other} (cm)`, dist(c.O, second), c.r);
    w.lastSeg = w.lastChord = ab; w.lastSegs = [ab]; w.lastIt = "seg";
  },
  diameter(w, o) {
    const S = w.S, c = w.circle(), [a, b] = o.ab;
    let u = V(1, 0);
    if (w.has(a)) { if (Math.abs(dist(c.O, w.pts[a]) - c.r) > 1e-6) throw wrong(T`Point ${a} is not on the circle.`); u = unit(sub(c.O, w.pts[a])); }
    else if (w.has(b)) { if (Math.abs(dist(c.O, w.pts[b]) - c.r) > 1e-6) throw wrong(T`Point ${b} is not on the circle.`); u = unit(sub(w.pts[b], c.O)); }
    const P = sub(c.O, mul(u, c.r)), Q = add(c.O, mul(u, c.r));
    if (w.has(a) && w.has(b) && !same(w.pts[b], Q)) throw wrong(T`${o.ab} is not a diameter of this circle.`);
    S.step(T`Draw diameter ${a}${b}`, T`Draw a line through the centre ${c.o}. It cuts the circle at ${a} and ${b}, so ${a}${b} is a diameter.`, "all");
    w.join(P, Q, { again: true }); if (!w.has(a)) w.put(a, P); if (!w.has(b)) w.put(b, Q); S.need(P, Q);
    S.check(`${a}${b} (cm)`, dist(P, Q), 2 * c.r);
    w.lastSeg = o.ab; w.lastSegs = [o.ab]; w.lastIt = "seg";
  },
  crossDiameters(w, o) {
    const S = w.S, c = w.circle(), [a, b] = o.ab, [x, y] = o.cd;
    OPS.diameter(w, { ab: o.ab });
    w.fresh(x); w.fresh(y);
    const u = unit(sub(w.pts[b], w.pts[a])), n = perp(u), X = add(c.O, mul(n, c.r)), Y = sub(c.O, mul(n, c.r));
    S.step(T`Perpendicular diameter ${x}${y}`, T`Draw the perpendicular bisector of seg ${a}${b}. It passes through ${c.o} and intersects the circle at ${x} and ${y}.`, "all");
    K.perpBisector(S, w.pts[a], w.pts[b], [X, Y]); w.lines.push({ o: Y, u: n, lo: 0, hi: 2 * c.r });
    w.put(x, X); w.put(y, Y); S.need(X, Y); S.right(c.O, w.pts[b], X);
    S.check(`∠${b}${c.o}${x}`, angleAt(c.O, w.pts[b], X), 90, "°");
  },
  radius(w, o) {
    const S = w.S, c = w.circle(), p = o.ab.replace(c.o, "");
    if (p.length !== 1) throw unsure(T`A radius must start at the centre ${c.o}.`);
    if (!w.has(p)) return OPS.onCircle(w, { p });
    if (Math.abs(dist(c.O, w.pts[p]) - c.r) > 1e-6) throw wrong(T`Point ${p} is not on the circle.`);
    OPS.join(w, { pairs: [c.o + p] });
  },
  perp(w, o) {
    const S = w.S, p = o.p, P = w.pt(p), target = w.line(o.line), l = target.l, label = target.label;
    const h = Math.abs(cross(l.u, sub(P, l.o))), named = o.mp, onLine = o.ml && o.ml !== o.line && o.ml.split("").reverse().join("") !== o.line;
    const other = onLine ? w.line(o.ml) : null;
    const ends = label.length === 2 ? [target.p, target.q] : [add(l.o, mul(l.u, l.lo)), add(l.o, mul(l.u, l.hi))];
    let from, to;
    if (h < 1e-6) {
      const u = l.u, reachable = Math.max(dist(ends[0], P), dist(ends[1], P)), s = clamp(0.3 * reachable, 0.6, 2);
      const sideOf = Object.values(w.pts).reduce((sum, q) => sum + Math.sign(Math.round(cross(u, sub(q, P)) * 1e6)), 0) < 0 ? -1 : 1;
      const c = w.circles.find(c => w.pts[c.o] && Math.abs(dist(c.O, P) - c.r) < 1e-6 && Math.abs(cross(u, sub(c.O, l.o))) < 1e-6);
      if (c) S.step(T`Tangent at ${p}`, T`Construct the perpendicular to ray ${c.o}${p} at ${p}. This line is the tangent at ${p}.`, "all");
      else S.step(T`Perpendicular at ${p}`, label.length === 2 ? T`Construct the perpendicular to line ${label[0]}${label[1]} at ${p}.` : T`Construct the perpendicular to line ${label} at ${p}.`, "all");
      w.cover(l, sub(P, mul(u, s)), 0.2); w.cover(l, add(P, mul(u, s)), 0.2);
      K.perpAt(S, P, u, s, sideOf);
      const n = mul(perp(u), sideOf);
      from = P;
      to = add(P, mul(n, clamp(0.6 * reachable, 2.5, 8)));
      if (other) { const X = lineLine(P, to, other.p || other.l.o, other.q || add(other.l.o, other.l.u)); if (dot(sub(X, P), n) < 0) from = X; else to = add(X, mul(n, 0.6)); if (from !== P) to = add(P, mul(n, 1.2)); }
      w.stroke(from, to, { st: "ans", role: "result", d: 1.2 }); S.right(P, add(P, u), add(P, n)); S.need(from, to);
      S.check(`∠(⟂, ${label})`, angleAt(P, add(P, u), add(P, n)), 90, "°");
      if (!other && named) throw unsure(T`Say more clearly which point, line, angle or circle is meant.`);
    } else {
      if (h < 0.4) throw unsure(T`This part of the figure cannot be drawn clearly with these values.`);
      const F = foot(P, ends[0], ends[1]);
      const already = Object.keys(w.pts).find(x => same(w.pts[x], F));
      if (already) {
        if (named && named !== already) throw unsure(T`The foot of this perpendicular is the point ${already}, so it cannot be named ${named}.`);
        S.step(T`Perpendicular from ${p}`, T`Seg ${p}${already} is itself the perpendicular from ${p}, because it already meets ${label} at a right angle.`, "all");
        w.join(P, F, { again: true }); S.right(F, add(F, l.u), P); S.need(P, F); to = F; from = P;
      } else {
        const d = !other && named ? w.fresh(named) : w.usual("D", "N", "E", "F");
        S.step(T`Perpendicular from ${p}`, label.length === 2 ? T`From ${p} draw a perpendicular to seg ${label[0]}${label[1]}. Name the foot of the perpendicular as ${d}.` : T`From ${p} draw a perpendicular to line ${label}. Name the foot of the perpendicular as ${d}.`, "all");
        const D = K.footPerp(S, P, ends[0], ends[1], d);
        w.pts[d] = D; w.lines.push({ o: P, u: unit(sub(D, P)), lo: 0, hi: h });
        const t = [D, ...lineCircle(ends[0], ends[1], P, 1.4 * h)].map(q => dot(sub(q, l.o), l.u));
        l.lo = Math.min(l.lo, ...t); l.hi = Math.max(l.hi, ...t);
        from = P; to = D; S.need(P, D);
        w.answers.push(`${p}${d} ≈ ${fmt(h)} cm`); w.lastSegs = [p + d]; w.lastSeg = p + d; w.lastIt = "seg";
      }
      S.check(`∠(⟂, ${label})`, angleAt(F, add(F, l.u), P), 90, "°");
    }
    w.results.push({ kind: "perpendicular", o: from, u: unit(sub(to, from)) });
    if (other && named) {
      const X = lineLine(from, to, other.p || other.l.o, other.q || add(other.l.o, other.l.u));
      S.step(T`Point ${named}`, T`Extend the lines until they intersect. Name the point of intersection as ${named}.`, "all");
      w.cover(other.l, X, 0.3);
      const line = w.along(from, to); if (line) w.cover(line, X, 0.3); else w.join(from, X);
      w.put(named, X);
    }
  },
  parallel(w, o) {
    const S = w.S, p = o.p, P = w.pt(p), target = w.line(o.line), l = target.l, label = target.label;
    const h = Math.abs(cross(l.u, sub(P, l.o)));
    if (h < 0.4) throw unsure(T`Point ${p} is on ${label} or too close to it, so a separate parallel line cannot be drawn through it.`);
    const u = l.u.x < 0 || (l.u.x === 0 && l.u.y < 0) ? mul(l.u, -1) : l.u, F = foot(P, l.o, add(l.o, l.u));
    const Q = sub(F, mul(u, h / Math.tan(62 * RAD))), out = add(P, mul(unit(sub(P, Q)), clamp(0.45 * h, 1, 2.5)));
    const gap = clamp(0.38 * dist(Q, P), 0.5, 2), Y = add(Q, mul(u, gap * 1.6));
    S.step(T`Parallel through ${p}`, label.length === 2 ? T`Through ${p} draw a line parallel to seg ${label[0]}${label[1]} by copying the angle.` : T`Through ${p} draw a line parallel to line ${label} by copying the angle.`, "all");
    w.cover(l, Q, 0.2); w.cover(l, Y, 0.2);
    w.stroke(Q, out, { role: "aid", st: "build2" });
    const J = K.copyAngle(S, Q, Y, P, P, out, add(P, u), gap);
    const reach = clamp(dist(P, J) * 2.2, 3, 9), from = sub(P, mul(u, reach * 0.55)), to = add(P, mul(u, reach));
    const made = w.stroke(from, to, { st: "ans", role: "result", d: 1.2 }); S.need(from, to);
    if (o.name) { w.named[o.name] = made; S.tag(add(P, mul(u, reach * 0.8)), to, o.name, { keep: true }); }
    S.check(`d(J, ${label}) = d(${p}, ${label}) (cm)`, Math.abs(cross(l.u, sub(J, l.o))), h);
    w.results.push({ kind: "parallel", o: P, u });
    S.why.push(T`The copied angle and the first angle are equal corresponding angles, so the two lines are parallel.`);
    if (o.mp) {
      if (!o.ml) throw unsure(T`Say more clearly which point, line, angle or circle is meant.`);
      const other = w.line(o.ml), X = lineLine(from, to, other.p || other.l.o, other.q || add(other.l.o, other.l.u));
      S.step(T`Point ${o.mp}`, T`Extend the lines until they intersect. Name the point of intersection as ${o.mp}.`, "all");
      w.cover(made, X, 0.3); w.cover(other.l, X, 0.3); w.put(o.mp, X);
    }
  },
  perpBisector(w, o) {
    const S = w.S, ab = o.ab || w.lastSeg;
    if (!ab) throw unsure(T`Say more clearly which point, line, angle or circle is meant.`);
    const [a, b] = ab, P = w.pt(a), Q = w.pt(b);
    if (dist(P, Q) < 0.6) throw unsure(T`This part of the figure cannot be drawn clearly with these values.`);
    w.join(P, Q);
    const other = o.ml && o.ml !== ab ? w.line(o.ml) : null;
    let X = null;
    const M0 = mid(P, Q), n = perp(unit(sub(Q, P)));
    const itself = o.mp && !other && (!o.ml || o.ml === ab); // "... which cuts XY at M": the midpoint
    if (o.mp) {
      if (!other && !itself) throw unsure(T`Say more clearly which point, line, angle or circle is meant.`);
      X = itself ? M0 : lineLine(M0, add(M0, n), other.p || other.l.o, other.q || add(other.l.o, other.l.u));
    }
    const onto = X && !itself ? o.ml : "";
    S.step(T`Bisect seg ${a}${b}`, onto ? T`Draw the perpendicular bisector of seg ${a}${b}. It intersects line ${onto} at ${o.mp}.`
      : itself ? T`Draw the perpendicular bisector of seg ${a}${b}. It intersects seg ${a}${b} at its midpoint ${o.mp}.` : T`Draw the perpendicular bisector of seg ${a}${b}.`, "all");
    const made = K.perpBisector(S, P, Q, X ? [X] : []), M = made.M, reach = 0.66 * dist(P, Q) * 0.75;
    const line = { o: M, u: made.u, lo: -reach, hi: reach };
    if (X) { const t = dot(sub(X, M), made.u); line.lo = Math.min(line.lo, t); line.hi = Math.max(line.hi, t); }
    w.lines.push(line); w.results.push({ kind: "perpendicular bisector", o: M, u: made.u, line });
    S.right(M, Q, add(M, made.u)); S.need(add(M, mul(made.u, -reach * 0.6)), add(M, mul(made.u, reach * 0.6)));
    S.check(`∠(⟂, ${ab})`, angleAt(M, Q, add(M, made.u)), 90, "°");
    if (X) { if (other) w.cover(other.l, X, 0.3); w.put(o.mp, X); }
  },
  perpBisectors(w, o) {
    const list = o.list || SIDES(w.tri(o.t)).map(([a, b]) => a + b);
    for (const ab of list) OPS.perpBisector(w, { ab });
  },
  angle(w, o) {
    const S = w.S, x = o.x || w.usual("A", "P") + w.usual("B", "Q") + w.usual("C", "R"), [a, b, c] = x, t = o.t;
    if (new Set(x).size !== 3) throw unsure(T`Each point named here needs its own letter.`);
    if (t < 5 || t > 175) throw unsure(T`An angle of ${fmt(t)}° cannot be drawn clearly here.`);
    if (w.has(a) && w.has(b) && w.has(c)) {
      if (Math.abs(angleAt(w.pts[b], w.pts[a], w.pts[c]) - t) > 1e-6) throw wrong(T`The angle given for ∠${x} does not match the figure already drawn.`);
    } else {
      if (w.noProtractor && !BY_COMPASS.includes(t)) throw noCompass(t);
      if (!w.has(b)) {
        if (w.has(a) || w.has(c)) throw unsure(T`Place point ${b}, the corner of the angle, first.`);
        const B = w.spot(8), far = o.ray === c ? a : c;
        S.step(T`Draw seg ${b}${far}`, T`Draw seg ${b}${far} = ${fmt(6)} cm.`, w.box() ? "all" : "new");
        w.put(b, B); const E = add(B, V(6, 0)); w.stroke(B, E); w.put(far, E);
      }
      const B = w.pts[b];
      const [known, fresh] = w.has(c) && w.has(a) ? [null, null] : w.has(c) ? [c, a] : w.has(a) ? [a, c] : [null, null];
      if (!known) throw unsure(T`Draw one arm of ∠${x} first.`);
      /* a later instruction may mark this very point at a given distance along the ray: "take point D on ray BD with BD = 9.5 cm" */
      const later = w.ops.find(q => q.k === "onAt" && q.p === fresh && q.from === b), mark = later && later.d >= 0.3 && later.d <= 30 ? later.d : 0;
      const K0 = w.pts[known], u = unit(sub(K0, B)), reach = mark ? Math.max(mark + 1.2, 4) : clamp(1.3 * dist(B, K0), 4, 10) + 0.37;
      let sign = known === c ? 1 : -1;
      const others = Object.entries(w.pts).filter(([name]) => name !== b && name !== known).reduce((s, [, q]) => s + Math.sign(Math.round(cross(u, sub(q, B)) * 1e6)), 0);
      if (others) sign = others > 0 ? 1 : -1;
      const base = w.join(B, K0);
      const compass = t === 90 || w.noProtractor;
      S.step(T`Draw ∠${a}${b}${c} = ${fmt(t)}°`, compass ? compassText(b, known, t) : T`At ${b} draw a ray making ${fmt(t)}° with ${b}${known}.`, "all");
      let E;
      if (compass) {
        E = compassRay(w, B, K0, b, known, t, sign, reach);
        if (t === 90) S.right(B, K0, E);
        S.angleMark(B, K0, E, fmt(t) + "°");
      } else {
        w.cover(base, K0);
        E = S.angleRay(B, K0, t, sign, reach);
        w.lines.push({ o: B, u: unit(sub(E, B)), lo: 0, hi: reach });
      }
      if (mark) { w.pts[fresh] = add(B, mul(unit(sub(E, B)), mark)); w.pending.add(fresh); } // named when it is marked
      else { w.put(fresh, E); w.rayEnds.add(fresh); }
    }
    const B = w.pts[b];
    w.join(B, w.pts[a]); w.join(B, w.pts[c]); S.need(B, w.pts[a]); S.need(B, w.pts[c]);
    S.check(`∠${x}`, angleAt(B, w.pts[a], w.pts[c]), t, "°");
    w.lastAngle = { x, t }; w.lastIt = "angle";
  },
  bisectAngle(w, o) {
    const S = w.S;
    let x = o.x;
    if (x.length === 1) {
      const tri = w.tris.filter(t => t.includes(x));
      if (w.lastAngle && w.lastAngle.x[1] === x && !tri.length) x = w.lastAngle.x;
      else if (tri.length === 1 && !(w.lastAngle && w.lastAngle.x[1] === x)) { const rest = [...tri[0]].filter(c => c !== x); x = rest[0] + x + rest[1]; }
      else if (!tri.length && armsAt(w, x, o)) x = armsAt(w, x, o);
      else throw unsure(T`Name the angle with three letters, for example ∠ABC.`);
    }
    const [a, b, c] = x, Ap = w.pt(a), B = w.pt(b), Cp = w.pt(c), deg = angleAt(B, Ap, Cp);
    if (deg < 8 || deg > 172) throw unsure(T`This part of the figure cannot be drawn clearly with these values.`);
    w.join(B, Ap); w.join(B, Cp);
    const gap = clamp(0.45 * Math.min(dist(B, Ap), dist(B, Cp)), 0.5, 3);
    const dir = unit(add(unit(sub(Ap, B)), unit(sub(Cp, B))));
    let meets = null;
    try { meets = lineLine(B, add(B, dir), Ap, Cp); } catch (e) { meets = null; }
    const other = o.ml ? w.line(o.ml) : null;
    let end = add(B, mul(dir, meets ? dist(B, meets) * 1.12 : gap * 2.6));
    if (o.mp) {
      const X = other ? lineLine(B, add(B, dir), other.p || other.l.o, other.q || add(other.l.o, other.l.u)) : meets;
      if (dot(sub(X, B), dir) < 1e-6) throw wrong(T`The bisector of ∠${x} does not meet ${o.ml}.`);
      end = add(B, mul(dir, dist(B, X) * 1.1));
    }
    S.step(T`Bisect ∠${b}`, T`Draw the bisector of ∠${a}${b}${c}.`, "all");
    const K0 = K.bisectAngle(S, B, Cp, Ap, gap);
    w.stroke(B, end, { st: "ans", role: "result", d: 1.2 }); S.need(B, end);
    const given = w.lastAngle && (w.lastAngle.x === x || w.lastAngle.x === c + b + a) ? w.lastAngle.t : null;
    if (given !== null) S.calc(T`The bisector divides the angle into two equal angles:`, `½ × ∠${x} = ½ × ${fmt(given)}° ${about(given / 2)}°`);
    S.check(`½∠${x} (1)`, angleAt(B, Cp, K0), deg / 2, "°"); S.check(`½∠${x} (2)`, angleAt(B, K0, Ap), deg / 2, "°");
    w.results.push({ kind: "bisector", o: B, u: dir, at: b });
    if (o.end) { w.put(o.end, end); w.rayEnds.add(o.end); }
    if (o.meets) {
      /* where it crosses a bisector drawn before */
      const first = w.results.slice(0, -1).filter(r => r.kind === "bisector" && (!o.other || r.at === o.other) && r.at !== b).pop();
      if (!first) throw unsure(T`Say more clearly which point, line, angle or circle is meant.`);
      let X;
      try { X = lineLine(B, end, first.o, add(first.o, first.u)); }
      catch (e) { throw wrong(T`These two lines are parallel, or nearly so, and do not meet on the page.`); }
      if (dot(sub(X, B), dir) < 1e-6 || dot(sub(X, first.o), first.u) < 1e-6 || dist(X, B) > 60) throw wrong(T`These two lines are parallel, or nearly so, and do not meet on the page.`);
      S.step(T`Point ${o.meets}`, T`Name the point where they intersect as ${o.meets}.`, "all");
      w.cover(w.join(B, end), X, 0.3); w.cover(w.join(first.o, add(first.o, mul(first.u, 0.5))), X, 0.3);
      if (w.has(o.meets)) { if (!same(w.pts[o.meets], X)) throw wrong(T`Point ${o.meets} is not where these two lines meet.`); }
      else w.put(o.meets, X);
    }
    if (o.mp) {
      const X = other ? lineLine(B, end, other.p || other.l.o, other.q || add(other.l.o, other.l.u)) : meets;
      if (other) w.cover(other.l, X, 0.3); else w.join(Ap, Cp);
      w.put(o.mp, X);
    }
  },
  bisectAngles(w, o) {
    const list = o.list || (() => { const t = w.tri(o.t); return [...t]; })();
    const last = w.lastAngle;
    w.lastAngle = null;
    for (const x of list) OPS.bisectAngle(w, { x });
    w.lastAngle = last;
  },
  bisectIt(w, o) {
    if (w.lastIt === "angle" && w.lastAngle) return OPS.bisectAngle(w, { x: w.lastAngle.x, mp: o.mp, ml: o.ml });
    if (w.lastIt === "seg" && !o.angle) return OPS.perpBisector(w, { ab: w.lastSeg, mp: o.mp, ml: o.ml });
    throw unsure(T`Say more clearly which point, line, angle or circle is meant.`);
  },
  triangle(w, o) {
    const t = o.t, m = o.m;
    if (new Set(t).size !== 3) throw unsure(T`Each point named here needs its own letter.`);
    if (!m.sides.length && !m.angles.length) {
      if (![...t].every(w.has)) throw unsure(T`There are not enough measurements to fix the figure.`);
      w.tri(t); OPS.join(w, { pairs: SIDES(t).map(([a, b]) => a + b) });
    } else {
      /* a right angle with the hypotenuse and a side: the usual check that the hypotenuse is the longer one */
      for (const [name, deg] of m.angles) if (deg === 90) {
        const v = name.length === 3 ? name[1] : name, hyp = m.sides.find(([s]) => !s.includes(v));
        if (hyp) for (const [s, x] of m.sides) if (s.includes(v) && x >= hyp[1] - 1e-9) throw wrong(I.t("No triangle exists: the hypotenuse must be longer than the side."));
      }
      figure(w, t, m.sides, m.angles, []);
    }
    w.tris.push(t); w.lastIt = "triangle";
  },
  equilateral(w, o) {
    const t = o.t || w.name("A", "P") + w.name("B", "Q") + w.name("C", "R");
    figure(w, t, SIDES(t).map(([a, b]) => [a + b, o.s]), [], []);
    w.tris.push(t); w.lastIt = "triangle";
  },
  quad(w, o) {
    const S = w.S, q = o.q || [w.name("A", "P"), w.name("B", "Q"), w.name("C", "R"), w.name("D", "S")].join(""), [a, b, c, d] = q;
    if (new Set(q).size !== 4) throw unsure(T`Each point named here needs its own letter.`);
    const kind = o.kind, m = o.m, x = m.extra, sides = m.sides.slice(), angles = m.angles.slice(), equal = [];
    const has = s => sides.some(([k]) => k === s || k === s[1] + s[0]);
    const ring = SIDES(q).map(([p, r]) => p + r);
    if (kind === "square" || kind === "rhombus") {
      const given = x.side || (sides.find(([s]) => ring.includes(s) || ring.includes(s[1] + s[0])) || [])[1];
      if (given) for (const s of ring) sides.push([s, given]);
    }
    if (kind === "rectangle" && x.a) { sides.push([a + b, x.a], [b + c, x.b]); }
    if (kind === "square" || kind === "rectangle") {
      if (angles.some(([, deg]) => deg !== 90)) throw wrong(kind === "square" ? T`Every angle of a square is 90°.` : T`Every angle of a rectangle is 90°.`);
      if (!angles.length) angles.push([b, 90]);
      if (!angles.some(([n]) => n === a)) angles.push([a, 90]);
    }
    if (kind === "rectangle" || kind === "parallelogram") equal.push([a + b, c + d], [b + c, d + a]);
    if (kind === "parallelogram" && angles.length === 1) {
      const [n, deg] = angles[0], v = n.length === 3 ? n[1] : n, i = q.indexOf(v);
      if (n.length === 1 || [n[0], n[2]].sort().join("") === [q[(i + 1) % 4], q[(i + 3) % 4]].sort().join("")) angles.push([q[(i + 1) % 4], 180 - deg]);
    }
    /* both diagonals of a rhombus or square bisect each other at right angles */
    const diag = s => (m.sides.find(([k]) => k === s || k === s[1] + s[0]) || [])[1];
    const p = x.p || x.diagonal || diag(a + c), r = x.q || x.diagonal || diag(b + d);
    if ((kind === "rhombus" || kind === "square") && p && r && !x.side) {
      if (m.angles.length || m.sides.some(([k]) => ring.includes(k))) throw unsure(T`These measurements are more than are needed, so check the question.`);
      if (p < 0.6 || r < 0.6 || p > 30 || r > 30) throw unsure(T`A length of ${fmt(p)} cm cannot be drawn clearly. Use lengths from 0.3 cm to 40 cm.`);
      OPS.segment(w, { ab: a + c, d: p });
      const A0 = w.pts[a], C0 = w.pts[c], n = perp(unit(sub(C0, A0))), M = mid(A0, C0), B = sub(M, mul(n, r / 2)), D = add(M, mul(n, r / 2)), o0 = w.name("O", "M");
      S.step(T`Bisect seg ${a}${c}`, T`Draw the perpendicular bisector of seg ${a}${c}. Name the midpoint ${o0}.`, "all");
      K.perpBisector(S, A0, C0, [B, D]); w.put(o0, M);
      S.step(T`Locate point ${b}`, T`With ${o0} as centre and radius ${fmt(r / 2)} cm, draw arcs intersecting the bisector on both sides. Name the points ${b} and ${d}.`, "all");
      S.cut(M, B, { lab: cm(r / 2) }); w.put(b, B); S.cut(M, D, { lab: cm(r / 2) }); w.put(d, D);
      S.calc(T`The diagonals bisect each other at right angles, so each half of ${b}${d} is:`, `${o0}${b} = ${o0}${d} = ${b}${d} ÷ 2 = ${fmt(r)} ÷ 2 ${about(r / 2)} cm`);
      S.step(T`Join the sides`, SIDES(q).map(([p1, p2]) => T`Join seg ${p1}${p2}.`).join(" "), "all");
      for (const [p1, p2] of SIDES(q)) { w.join(w.pts[p1], w.pts[p2], { again: true, d: 0.6 }); S.need(w.pts[p1], w.pts[p2]); }
      S.check(`${a}${c} (cm)`, dist(A0, C0), p); S.check(`${b}${d} (cm)`, dist(B, D), r); S.check(`${a}${b} = ${b}${c} (cm)`, dist(A0, B), dist(B, C0)); S.check(`${c}${d} = ${d}${a} (cm)`, dist(C0, D), dist(D, A0));
    } else {
      if (kind === "rhombus" || kind === "square") equal.push([a + b, b + c], [a + b, c + d], [a + b, d + a]);
      if (kind === "square" && x.diagonal) throw unsure(T`These measurements are more than are needed, so check the question.`);
      figure(w, q, sides, angles, equal);
      const P = w.pts;
      for (const [s, t] of equal) S.check(`${s} = ${t} (cm)`, dist(P[s[0]], P[s[1]]), dist(P[t[0]], P[t[1]]));
      if (kind === "square" || kind === "rectangle") for (let i = 0; i < 4; i++) S.check(`∠${q[i]}`, angleAt(P[q[i]], P[q[(i + 1) % 4]], P[q[(i + 3) % 4]]), 90, "°");
    }
    w.lastIt = "quad";
  },
  median(w, o) {
    const t = w.tri(o.t), [v, m] = o.s;
    if (!t.includes(v) || t.includes(m)) throw unsure(T`A median or altitude has to go from a corner of the triangle to the opposite side.`);
    const bc = [...t].filter(c => c !== v).join("");
    OPS.midpoint(w, { ab: bc, m });
    OPS.join(w, { pairs: [v + m] });
    w.results.push({ kind: "median", o: w.pts[v], u: unit(sub(w.pts[m], w.pts[v])) });
    w.answers.push(`${v}${m} ≈ ${fmt(dist(w.pts[v], w.pts[m]))} cm`);
  },
  medians(w, o) {
    const t = w.tri(o.t);
    for (const v of t) OPS.median(w, { t, s: v + w.name("P", "Q", "R", "M", "N") });
  },
  altitude(w, o) {
    const t = w.tri(o.t), [v, d] = o.s;
    if (!t.includes(v) || t.includes(d)) throw unsure(T`A median or altitude has to go from a corner of the triangle to the opposite side.`);
    const bc = [...t].filter(c => c !== v).join("");
    OPS.perp(w, { p: v, line: bc, mp: d });
  },
  altitudes(w, o) {
    const t = w.tri(o.t);
    for (const v of t) OPS.perp(w, { p: v, line: [...t].filter(c => c !== v).join("") });
  },
  from(w, o) {
    const t = w.tri(), v = o.v;
    if (!t.includes(v)) throw unsure(T`Say more clearly which point, line, angle or circle is meant.`);
    const bc = [...t].filter(c => c !== v).join("");
    if (o.line && [...o.line].sort().join("") !== [...bc].sort().join("")) throw unsure(T`A median or altitude has to go from a corner of the triangle to the opposite side.`);
    const made = o.m && !w.has(o.m) ? o.m : null;
    if (o.m && !made) throw unsure(T`Point ${o.m} is used for two different things.`);
    const d = made || (o.word === "median" ? w.usual("D", "M", "E") : w.usual("D", "E", "F"));
    if (o.word === "median") OPS.median(w, { t, s: v + d });
    else OPS.perp(w, { p: v, line: bc, mp: made });
  },
  measureRadius(w, o) {
    const S = w.S, wanted = /in-?/.test(o.r) && !/circum/.test(o.r) ? "in" : /circum/.test(o.r) ? "circum" : null;
    const list = w.circles.filter(c => !wanted || c.kind === wanted);
    if (list.length !== 1) throw unsure(T`Say more clearly which point, line, angle or circle is meant.`);
    const c = list[0];
    S.step(T`Measure and check`, T`Measure and write: ${T`radius`}.`, "all");
    S.calc(K.WHY.measured(), `${T`radius`} ${about(c.r)} cm`);
    w.answers.push(`${T`radius`} ${about(c.r)} cm`);
  },
  circleTouch(w, o) {
    const S = w.S, target = w.line(o.line), l = target.l, label = target.label, A0 = w.pt(o.at), P = w.pt(o.p);
    if (Math.abs(cross(l.u, sub(A0, l.o))) > 1e-6) throw wrong(T`Point ${o.at} is not on ${label}.`);
    const h = Math.abs(cross(l.u, sub(P, l.o)));
    if (h < 0.3) throw wrong(T`${o.p} is on ${label}, so no circle through it can touch ${label} at another point.`);
    const n = perp(l.u), side = cross(l.u, sub(P, l.o)) > 0 ? 1 : -1, up = mul(n, side);
    const M = mid(A0, P), across = perp(unit(sub(P, A0))), O = lineLine(A0, add(A0, up), M, add(M, across)), r = dist(O, A0);
    if (r > 20) throw unsure(T`This part of the figure cannot be drawn clearly with these values.`);
    const name = w.usual("O", "M"), s = clamp(0.3 * r, 0.6, 1.8);
    S.step(T`Perpendicular at ${o.at}`, T`Construct the perpendicular to line ${label} at ${o.at}. The centre must lie on it, because a tangent is perpendicular to the radius.`, "all");
    w.cover(l, sub(A0, mul(l.u, s)), 0.2); w.cover(l, add(A0, mul(l.u, s)), 0.2);
    K.perpAt(S, A0, l.u, s, side);
    w.stroke(A0, add(A0, mul(up, r * 1.15)), { role: "aid", st: "build2" }); S.right(A0, add(A0, l.u), add(A0, up));
    w.join(A0, P, { role: "aid", st: "build2" });
    S.step(T`Locate the centre`, T`Draw the perpendicular bisector of seg ${o.at}${o.p}. It cuts the perpendicular at ${name}, the centre.`, "all");
    K.perpBisector(S, A0, P, [O]); w.put(name, O);
    S.step(T`Draw the circle`, T`With centre ${name} and radius ${name}${o.at}, draw the circle. It passes through ${o.p} and touches line ${label} at ${o.at}.`, "all");
    S.circle(O, r, { from: ang(sub(A0, O)), st: "ans", role: "result", lab: `${name}${o.at}` }); S.needCircle(O, r); S.wait(1);
    S.check(`${name}${o.at} = ${name}${o.p} (cm)`, dist(O, A0), dist(O, P)); S.check(`∠(${name}${o.at}, ${label})`, angleAt(A0, O, add(A0, l.u)), 90, "°");
    w.circles.push({ o: name, O, r }); w.lastIt = "circle";
    w.answers.push(`${name}${o.at} ≈ ${fmt(r)} cm`);
  },
  tangentAt(w, o) {
    const S = w.S;
    for (const p of o.pts) {
      const P = w.pt(p);
      let c = o.o ? w.circle(o.o) : null;
      if (!c) { const on = w.circles.filter(x => Math.abs(dist(x.O, P) - x.r) < 1e-6); c = on.length === 1 ? on[0] : w.circle(); }
      if (Math.abs(dist(c.O, P) - c.r) > 1e-6) throw wrong(T`Point ${p} is not on the circle.`);
      const u = unit(sub(P, c.O)), s = clamp(0.35 * c.r, 0.6, 1.8), n = perp(u), reach = clamp(1.3 * c.r, 2.5, 8);
      S.step(T`Tangent at ${p}`, T`Construct the perpendicular to ray ${c.o}${p} at ${p}. This line is the tangent at ${p}.`, "all");
      w.cover(w.join(c.O, P, { st: "thin", role: "aux", d: 0.5 }), add(P, mul(u, s)), 0.2);
      K.perpAt(S, P, u, s, 1);
      const from = sub(P, mul(n, reach)), to = add(P, mul(n, reach));
      w.stroke(from, to, { st: "tan", role: "result", d: 1.4 }); S.right(P, c.O, to); S.need(from, to);
      S.check(`∠${c.o}${p}`, angleAt(P, c.O, to), 90, "°");
      w.results.push({ kind: "tangent", o: P, u: n });
    }
  },
  tangentsMeet(w, o) {
    const S = w.S, start = w.results.length;
    OPS.tangentAt(w, { pts: [o.a, o.b], o: o.o });
    const [s, t] = w.results.slice(start);
    if (!t || Math.abs(cross(s.u, t.u)) < 0.05) throw wrong(T`These two lines are parallel, or nearly so, and do not meet on the page.`);
    const P = lineLine(s.o, add(s.o, s.u), t.o, add(t.o, t.u));
    if (dist(P, s.o) > 25) throw unsure(T`This part of the figure cannot be drawn clearly with these values.`);
    S.step(T`Mark point ${o.mp}`, T`Extend the two tangents until they meet. Name the point of intersection as ${o.mp}.`, "all");
    w.join(s.o, P); w.join(t.o, P); w.put(o.mp, P); S.need(s.o, P); S.need(t.o, P);
    S.check(`${o.mp}${o.a} = ${o.mp}${o.b} (cm)`, dist(P, s.o), dist(P, t.o));
    w.lastSegs = [o.mp + o.a, o.mp + o.b]; w.lastSeg = o.mp + o.a; w.lastIt = "seg";
    w.answers.push(`${o.mp}${o.a} = ${o.mp}${o.b} ≈ ${fmt(dist(P, s.o))} cm`);
  },
  chordDistance(w, o) {
    const ab = o.ab || w.lastChord, c = w.circle(o.o);
    if (!ab) throw unsure(T`Say more clearly which point, line, angle or circle is meant.`);
    w.pt(ab[0]); w.pt(ab[1]);
    const P = w.pts[ab[0]], Q = w.pts[ab[1]], M = mid(P, Q);
    if (Math.abs(dist(c.O, P) - c.r) > 1e-6 || Math.abs(dist(c.O, Q) - c.r) > 1e-6) throw wrong(T`Seg ${ab} is not a chord of this circle.`);
    if (dist(c.O, M) < 0.05) { w.answers.push(T`The chord passes through the centre, so its distance from the centre is 0 cm.`); return; }
    const foot = Object.keys(w.pts).find(k => same(w.pts[k], M));
    const name = foot || w.usual("M", "N", "D");
    if (!foot) OPS.perp(w, { p: c.o, line: ab, mp: name });
    OPS.measure(w, { list: [c.o + name] });
    const half = dist(P, Q) / 2;
    w.S.calc(T`The perpendicular from the centre bisects the chord, so by Pythagoras' theorem:`, `${c.o}${name} = √(${fmt(c.r)}² − ${fmt(half)}²) ${about(Math.sqrt(c.r * c.r - half * half))} cm`);
  },
  tangentFrom(w, o) {
    const S = w.S;
    for (const p of o.pts) {
      const P = w.pt(p), c = o.o ? w.circle(o.o) : w.circle(), d = dist(c.O, P);
      if (Math.abs(d - c.r) < 1e-6) { OPS.tangentAt(w, { pts: [p], o: c.o }); continue; }
      if (d < c.r) throw wrong(I.t("No tangent can be drawn from a point inside a circle."));
      if (d < 1.08 * c.r) throw unsure(T`The point is too close to the circle to draw clearly: make the distance at least 1.08 × the radius.`);
      /* a point of contact may be one that is on the figure already, as when a side touches the circle */
      const [X1, Y1] = circleCircle(c.O, c.r, mid(c.O, P), d / 2), first = Math.abs(X1.y - Y1.y) > 1e-6 ? X1.y > Y1.y : X1.x < Y1.x;
      const touch = first ? [X1, Y1] : [Y1, X1], there = touch.map(q => Object.keys(w.pts).find(k => same(w.pts[k], q)));
      const ends = o.ends || "";
      for (const i of [0, 1]) if (ends[i] && there[i] && ends[i] !== there[i]) throw unsure(T`Point ${there[i]} is used for two different things.`);
      const a = there[0] || (ends[0] ? w.fresh(ends[0]) : w.usual("A", "Q", "E")), b = there[1] || (ends[1] ? w.fresh(ends[1]) : w.usual("B", "R", "F")), m = w.name("M", "N", "H");
      w.join(c.O, P);
      const { Ap, Bp, Ae, Be } = K.tangentsFrom(S, c.O, c.r, P, { m: c.o, p, o: m, a, b });
      w.pts[m] = mid(c.O, P); w.pts[a] = Ap; w.pts[b] = Bp;
      w.lines.push({ o: P, u: unit(sub(Ae, P)), lo: 0, hi: dist(P, Ae) }, { o: P, u: unit(sub(Be, P)), lo: 0, hi: dist(P, Be) });
      K.tangentLength(S, { m: c.o, p, a }, d, c.r);
      S.check(`∠${c.o}${a}${p}`, angleAt(Ap, c.O, P), 90, "°"); S.check(`∠${c.o}${b}${p}`, angleAt(Bp, c.O, P), 90, "°");
      S.check(`${c.o}${a} (cm)`, dist(c.O, Ap), c.r); S.check(`${p}${a} (cm)`, dist(P, Ap), Math.sqrt(d * d - c.r * c.r));
      w.answers.push(`${p}${a} = ${p}${b} ≈ ${fmt(Math.sqrt(d * d - c.r * c.r))} cm`);
      w.lastSegs = [p + a, p + b]; w.lastSeg = p + a; w.lastIt = "seg";
    }
  },
  tangentsEach(w) {
    if (w.circles.length !== 2) throw unsure(T`This needs exactly two circles.`);
    const [x, y] = w.circles;
    OPS.tangentFrom(w, { pts: [y.o], o: x.o });
    OPS.tangentFrom(w, { pts: [x.o], o: y.o });
  },
  divide(w, o) {
    const S = w.S, ab = o.ab || w.lastSeg;
    if (!ab) throw unsure(T`Say more clearly which point, line, angle or circle is meant.`);
    const [a, b] = ab, X = w.pt(a), Y = w.pt(b), k = o.m + o.n, L = dist(X, Y);
    if (o.m < 1 || o.n < 1 || k > 15) throw unsure(T`The app cannot divide a segment into this many parts.`);
    const p = o.p ? w.fresh(o.p) : w.usual("P", "Q", "E"), u = clamp(L * 1.05 / k, 0.45, 2.5), turn = ang(sub(Y, X)) - 46 * RAD;
    w.join(X, Y);
    S.step(T`Mark ${k} equal parts`, T`Draw a ray from ${a} making an acute angle with seg ${a}${b}. With the compass mark ${k} equal parts on it.`, "all");
    S.calc(T`The ratio ${o.m} : ${o.n} makes ${k} equal parts in all:`, `${a}${p} = ${o.m}/${k} × ${fmt(L)} ${about(L * o.m / k)} cm`, `${p}${b} = ${o.n}/${k} × ${fmt(L)} ${about(L * o.n / k)} cm`);
    const marks = K.equalParts(S, X, turn, u, k, a), last = marks[k], at = marks[o.m];
    S.step(T`Join the last point`, T`Join seg ${K.subName(a, k)}${b}.`, "all"); S.line(last, Y, { role: "aid", st: "build2" });
    S.step(T`Draw the parallel`, T`Through ${K.subName(a, o.m)} draw a line parallel to seg ${K.subName(a, k)}${b}, intersecting seg ${a}${b} at ${p}.`, "all");
    const gap = 0.45 * Math.min(dist(last, X), dist(last, Y), dist(at, X));
    const J = K.copyAngle(S, last, X, Y, at, X, Y, gap), P = lineLine(at, J, X, Y);
    S.line(at, toward(at, P, dist(at, P) * 1.1), { st: "ans", role: "result" }); w.put(p, P, { st: "mint" }); S.need(X, Y); S.need(at, P);
    S.check(`${a}${p} ÷ ${p}${b}`, dist(X, P) / dist(P, Y), o.m / o.n);
    w.answers.push(`${a}${p} : ${p}${b} = ${o.m} : ${o.n}`);
    w.lastParts = [a + p, p + b];
  },
  parts(w, o) {
    const S = w.S, ab = o.ab || w.lastSeg;
    if (!ab) throw unsure(T`Say more clearly which point, line, angle or circle is meant.`);
    const [a, b] = ab, k = o.n;
    if (k === 2) return OPS.midpoint(w, { ab });
    if (k < 2 || k > 9) throw unsure(T`The app cannot divide a segment into this many parts.`);
    const X = w.pt(a), Y = w.pt(b), L = dist(X, Y), u = clamp(L * 1.05 / k, 0.45, 2.5), turn = ang(sub(Y, X)) - 46 * RAD;
    w.join(X, Y);
    S.step(T`Mark ${k} equal parts`, T`Draw a ray from ${a} making an acute angle with seg ${a}${b}. With the compass mark ${k} equal parts on it.`, "all");
    S.calc(T`Each of the ${k} equal parts of seg ${a}${b} is:`, `${a}${b} ÷ ${k} = ${fmt(L)} ÷ ${k} ${about(L / k)} cm`);
    const marks = K.equalParts(S, X, turn, u, k, a), last = marks[k];
    S.step(T`Join the last point`, T`Join seg ${K.subName(a, k)}${b}.`, "all"); S.line(last, Y, { role: "aid", st: "build2" });
    const gap = 0.4 * Math.min(dist(last, X), dist(last, Y), u * 2.2);
    for (let i = 1; i < k; i++) {
      const p = w.name("P", "Q", "R", "E", "F", "G", "H", "J"), at = marks[i];
      S.step(T`Draw the parallel`, T`Through ${K.subName(a, i)} draw a line parallel to seg ${K.subName(a, k)}${b}, intersecting seg ${a}${b} at ${p}.`, "all");
      const J = K.copyAngle(S, last, X, Y, at, X, Y, gap), P = lineLine(at, J, X, Y);
      S.line(at, toward(at, P, dist(at, P) * 1.1), { st: "ans", role: "result" }); w.put(p, P, { st: "mint" });
      S.check(`${a}${p} (cm)`, dist(X, P), L * i / k);
    }
  },
  measure(w, o) {
    const S = w.S, told = [];
    S.step(T`Measure and check`, T`Measure and write: ${o.list.join(", ")}.`, "all");
    for (const item of o.list) {
      if (item[0] === "∠") {
        let x = item.slice(1);
        if (x.length === 1) {
          const tri = w.tris.filter(t => t.includes(x));
          if (tri.length !== 1) throw unsure(T`Name the angle with three letters, for example ∠ABC.`);
          const rest = [...tri[0]].filter(c => c !== x); x = rest[0] + x + rest[1];
        }
        const [a, b, c] = x, B = w.pt(b), Ap = w.pt(a), Cp = w.pt(c), deg = angleAt(B, Ap, Cp);
        w.join(B, Ap); w.join(B, Cp);
        S.angleMark(B, Ap, Cp, `${exact(deg) ? "" : "≈ "}${fmt(deg)}°`);
        told.push(`∠${x} ${about(deg)}°`);
      } else {
        const P = w.pt(item[0]), Q = w.pt(item[1]), d = dist(P, Q);
        w.join(P, Q);
        if (!S.tagged(P, Q)) S.tag(P, Q, `${exact(d) ? "" : "≈ "}${cm(d)}`, { st: "mint", keep: true });
        told.push(`${item} ${about(d)} cm`);
      }
    }
    S.calc(K.WHY.measured(), ...told);
    w.answers.push(...told);
  },
  measureLast(w) {
    const list = w.lastIt === "angle" && w.lastAngle ? ["∠" + w.lastAngle.x] : w.lastSegs.slice();
    if (!list.length) throw unsure(T`Say more clearly which point, line, angle or circle is meant.`);
    OPS.measure(w, { list });
  },
  measureParts(w) {
    if (!w.lastParts.length) throw unsure(T`Say more clearly which point, line, angle or circle is meant.`);
    OPS.measure(w, { list: w.lastParts });
  },
  cross(w, o) {
    const S = w.S, a = w.line(o.l1), b = w.line(o.l2);
    let X;
    try { X = lineLine(a.p || a.l.o, a.q || add(a.l.o, a.l.u), b.p || b.l.o, b.q || add(b.l.o, b.l.u)); }
    catch (e) { throw wrong(T`These two lines are parallel, or nearly so, and do not meet on the page.`); }
    if (dist(X, a.p || a.l.o) > 60) throw unsure(T`This part of the figure cannot be drawn clearly with these values.`);
    if (w.has(o.x)) { if (!same(w.pts[o.x], X)) throw wrong(T`Point ${o.x} is not where these two lines meet.`); return; }
    S.step(T`Point ${o.x}`, T`Extend the lines until they intersect. Name the point of intersection as ${o.x}.`, "all");
    w.cover(a.l, X, 0.3); w.cover(b.l, X, 0.3); w.put(o.x, X);
  },
  name(w, o) {
    const S = w.S;
    if (o.what !== "meet" && o.what !== "it") throw unsure(T`Say more clearly which point, line, angle or circle is meant.`);
    if (w.results.length < 2) throw unsure(T`Point ${o.x} is not where these two lines meet.`);
    const [a, b] = w.results.slice(-2);
    let X;
    try { X = lineLine(a.o, add(a.o, a.u), b.o, add(b.o, b.u)); }
    catch (e) { throw wrong(T`These two lines are parallel, or nearly so, and do not meet on the page.`); }
    if (dist(X, a.o) > 60) throw unsure(T`This part of the figure cannot be drawn clearly with these values.`);
    const third = w.results[w.results.length - 3];
    S.step(T`Point ${o.x}`, T`Name the point where they intersect as ${o.x}.`, "all");
    for (const r of [a, b]) { const l = w.lines.find(k => Math.abs(cross(k.u, r.u)) < 1e-6 && Math.abs(cross(k.u, sub(r.o, k.o))) < 1e-6); if (l) w.cover(l, X, 0.3); else w.join(r.o, X); }
    w.put(o.x, X);
    if (third && Math.abs(cross(third.u, sub(X, third.o))) < 1e-6) S.check(`${o.x} (3)`, Math.abs(cross(third.u, sub(X, third.o))), 0);
  }
};

const text = v => String(v.text).replace(/\s+/g, " ").trim();
C.hidden({
  id: "steps", fields: [], text,
  check(v) {
    const got = parse(v.text || "");
    if (got.bad) return badSentence(got.bad);
    if (!got.ops.length) return T`There is no instruction to draw in this question.`;
  },
  build(S, v) {
    const got = parse(v.text), ops = names(together(got.ops, v.text)), w = World(S, v.text, got.noProtractor, ops);
    if (ops.length > 25) throw unsure(T`This question has too many instructions to draw clearly.`);
    for (const op of ops) OPS[op.k](w, op);
    if (!S.steps.length) throw unsure(T`There is no instruction to draw in this question.`);
    /* a length found while drawing and then asked for again is stated once */
    const told = new Set(), answers = w.answers.filter(x => {
      const m = x.match(/^(.*?) [≈=] ([^≈=]+)$/);
      if (!m) return true;
      const keys = m[1].split(" = ").map(l => l + "|" + m[2]), fresh = keys.some(k => !told.has(k));
      keys.forEach(k => told.add(k)); return fresh;
    });
    if (answers.length) S.answer = answers.join(", ");
  }
});

/* An instruction of the question that a reading made no use of: taking it out changes nothing.
   Only instructions that put something on the page count. "read" is the question reader. */
const LOOKS = ["nothing", "measure", "measureLast", "measureParts", "measureRadius", "name"];
function unused(text, got, read) {
  const key = r => JSON.stringify([r.status, r.type, r.values]), same = key(got);
  const pieces = String(text).split(/(?:(?<=[.?!;])\s+|,?\s+(?:and then|and also|and|then)\s+)/i).filter(p => p.trim().length > 3);
  if (pieces.length < 2) return "";
  const known = JSON.stringify(got.values);
  return pieces.find(piece => {
    const found = parse(piece);
    const draws = found.ops && found.ops.filter(o => !LOOKS.includes(o.k));
    if (!draws || !draws.length) return false;
    /* a point the reading already carries by name has not been overlooked */
    if (draws.every(o => creates(o) && [...creates(o)].every(c => known.includes(c)))) return false;
    return key(read(String(text).replace(piece, " "))) === same;
  }) || "";
}

/* the same answer shape the question reader gives */
function read(question) {
  if (!String(question).trim()) return { status: "ask", message: "" };
  const got = parse(question);
  if (got.bad) return { status: "ask", bad: got.bad, message: badSentence(got.bad) };
  const out = C.run("steps", { text: question });
  if (out.error) return { status: out.wrong ? "wrong" : "ask", message: out.error, followed: true };
  return { status: "ok", type: "steps", values: { text: question }, question: out.text, notes: [] };
}
const api = { read, parse, unused };
if (node) module.exports = api; else g.Steps = api;
})(this);
