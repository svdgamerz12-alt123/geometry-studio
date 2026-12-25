/* Whole questions, read the same way the app reads them: wordings that were once refused.
   Each must be understood and drawn, with every measurement right, in every language.
   Run with: node test/ask.js */
"use strict";
const I = require("../js/i18n.js");
const R = require("../js/reader.js");
const Steps = require("../js/steps.js");
const C = require("../js/constructions.js");
const LANGS = Object.keys(I.NAMES);
for (const l of LANGS) if (l !== "en") require(`../js/lang/${l}.js`);

const questions = [
  "Draw segment BC of length 6.5 cm. Draw ray BD such that angle DBC = 60°. Mark point D on ray BD such that BD = 9.5 cm. Draw segment DC. Draw the perpendicular bisector of segment DC intersecting ray BD at point A. Draw segment AC. Draw the angle bisector of angle B. Draw the angle bisector of angle C intersecting the angle bisector of angle B at point I. Draw a perpendicular from point I to segment BC meeting it at point M. Draw a circle with centre I and radius IM.",
  "\u200bDraw segment BC = 6.5 cm. Draw ray BD such that angle DBC = 60°. Take point D on ray BD such that BD = 9.5 cm. Join D and C. Draw the perpendicular bisector of segment DC intersecting ray BD at point A. Join A and C. Draw the angle bisector of angle B. Draw the angle bisector of angle C meeting the bisector of angle B at point I. Draw a perpendicular from point I to segment BC meeting it at point M. Draw a circle with centre I and radius IM.",
  "\u200bDraw a circle of radius 4 cm with centre O, take a point P on the circle, and draw a tangent to the circle at point P without using the centre.",
  "Draw segment BC = 6 cm. Draw ray BD such that angle DBC = 50°. Take point D on ray BD such that BD = 10 cm. Draw seg DC. Draw the perpendicular bisector of seg DC intersecting ray BD at point A. Draw seg AC. Bisect angle B and angle C.",
  "Draw seg BC = 6 cm, seg AB = 5 cm and seg AC = 4 cm. Draw the bisectors of angle B and angle C meeting at point I. Draw a perpendicular from I to BC meeting it at M. Draw a circle with centre I and radius IM.",
  "Construct ΔABC with AB = 5 cm, BC = 6 cm, CA = 4 cm. Draw the angle bisectors of ∠B and ∠C intersecting at point I. Draw a perpendicular from point I to side BC meeting it at point M. With I as centre and IM as radius draw a circle.",
  "Construct ΔABC with AB = 5 cm, BC = 6 cm, CA = 4 cm. Draw the perpendicular bisectors of side AB and side BC which meet at point O. Draw a circle with centre O and radius OA.",
  "Draw a line segment BC of length 7 cm. At point B construct an angle of 60°. Cut off BD = 10 cm on the ray. Join DC. Draw the perpendicular bisector of DC meeting BD at A. Join AC.",
  "Draw seg AB of length 7 cm. At A draw a ray AX making an angle of 45° with AB. Mark point C on ray AX such that AC = 5 cm. Join B and C.",
  "Draw segment PQ = 6 cm. Draw ray PX such that ∠XPQ = 60°. With P as centre and radius 5 cm draw an arc cutting ray PX at R. Join QR.",
  "Draw a circle with centre O and radius 3.5 cm. Take a point P on it. Draw ray OP. Draw a line perpendicular to ray OP at point P.",
  "Draw a circle of radius 3 cm. Take any point P outside the circle at a distance of 7 cm from the centre O. Draw segment OP. Draw the perpendicular bisector of OP which intersects OP at M. With M as centre and radius OM draw a circle which intersects the first circle at A and B. Join PA and PB.",
  "Draw a triangle ABC with BC = 6 cm, ∠B = 60° and AB = 5 cm. Draw the median AD and the altitude AE.",
  "Draw seg XY = 8 cm. Draw its perpendicular bisector which cuts XY at M. Draw a circle with XY as diameter.",
  "Draw an angle ABC of measure 80°. Draw the bisector BD of angle ABC. Take point P on ray BD such that BP = 4 cm. Draw perpendiculars from P to AB and BC.",
  "Draw a circle of radius 4 cm with centre O. Draw chord AB of length 6 cm. Draw the perpendicular from O to chord AB meeting it at M.",
  "Draw a circle of radius 3.4 cm. Draw any chord MN of length 5.7 cm in it. Draw tangents at points M and N without using centre.",
  "Draw a tangent to a circle of radius 3 cm at any point M on it without using the centre.",
  "Take a circle with centre P and radius 3.2 cm, take any point M on it and draw a tangent at M without using centre.",
  "Draw a circle of radius 2.6 cm. Draw tangent to the circle from any point on the circle using tangent chord theorem.",
  "Draw two circles with centres A and B and radii 4 cm and 3 cm respectively such that AB = 9 cm.",
  "Draw seg AB = 6 cm. Draw a circle with centre A and radius 4 cm and another with centre B and radius 3.5 cm. Name the points of intersection P and Q. Join PQ.",
  "Draw seg AB of length 8 cm. Draw its perpendicular bisector. Take point P on the bisector at a distance of 5 cm from A. Join PA and PB.",
  "Construct ΔPQR such that QR = 6 cm, ∠Q = 50° and ∠R = 60°. Draw the circumcircle of ΔPQR.",
  "Construct ΔLMN with LM = 5.5 cm, MN = 6 cm and ∠M = 70°. Draw the incircle of the triangle and measure its radius.",
  "Draw a circle with centre O and radius 3 cm. Draw a diameter AB. Draw tangents to the circle at A and B. What do you observe?",
  "Draw a circle of radius 3.5 cm. Take a point P at a distance of 7.5 cm from the centre. Draw tangents to the circle from P and measure their lengths.",
  "ΔABC ~ ΔPQR. In ΔABC, AB = 4 cm, BC = 5 cm, AC = 6 cm and AB : PQ = 2 : 3. Construct ΔPQR.",
  "Draw a line segment of length 7.6 cm and divide it in the ratio 5 : 8. Measure the two parts.",
  "Draw an angle of 120° and bisect it.",
  "Draw a right angled triangle with hypotenuse 6 cm and one side 4 cm. Draw its circumcircle.",
  "Construct an equilateral triangle of side 6 cm and draw its incircle and circumcircle.",
  "Construct a parallelogram ABCD with AB = 5 cm, BC = 4 cm and diagonal AC = 7 cm.",
  "Draw seg AB = 6 cm. With A and B as centres and radius 4 cm draw arcs intersecting each other at C and D. Join CD.",
  "Draw a circle of radius 4 cm. Draw two radii OA and OB such that ∠AOB = 100°. Draw tangents at A and B which intersect at P. Measure ∠APB.",
  "Draw a chord AB of length 6 cm in a circle of radius 4 cm. Draw tangents at A and B.",
  "Draw seg MN = 8 cm. Take point P on seg MN such that MP = 3 cm. Draw a perpendicular to seg MN at point P.",
  "Draw a circle with centre O and radius 3 cm. Draw chord AB. Draw the perpendicular bisector of chord AB. Does it pass through the centre?",
  "Construct ΔABC in which BC = 6.4 cm, ∠B = 45° and AB - AC = 2.5 cm.",
  "Construct ΔXYZ such that XY + YZ + XZ = 11 cm, ∠Y = 70° and ∠Z = 60°.",
  "Draw a triangle ABC with sides 5 cm, 6 cm and 7 cm. Draw all its medians and name their point of concurrence G.",
  "Draw ∠PQR = 75°. Take a point S in the interior of the angle and draw perpendiculars from S to the arms of the angle.",
  "Draw a line l. Take a point P outside the line. Draw a line through P parallel to line l.",
  "Draw a circle of radius 2.8 cm. Draw two tangents to it which are perpendicular to each other.",
  "Draw a circle of radius 3 cm and draw two tangents to it such that they are parallel to each other.",
  "Draw two concentric circles of radii 3 cm and 5 cm. Draw a chord of the bigger circle which touches the smaller circle.",
  "Draw two parallel tangents to a circle of radius 3.5 cm.",
  "Construct a right angled triangle whose hypotenuse is 7 cm and one side is 5 cm.",
  "Draw a circle with centre M and radius 3 cm. Take a point P such that MP = 6 cm. Seg MP intersects the circle at Q. Draw a perpendicular to seg MP at Q.",
  "Draw seg MP = 7 cm. Draw a circle with centre M and radius 3 cm intersecting seg MP at Q. Draw a line perpendicular to seg MP at Q. State the relation between the line and the circle.",
  "Draw a circle with centre M and radius 3 cm. Draw seg MP = 6.4 cm. Let the circle intersect seg MP at Q. Draw a line through Q perpendicular to seg MP.",
  "Draw seg MP = 8 cm. Draw a circle with centre M and radius 3.5 cm. Take point Q where seg MP cuts the circle. Draw a perpendicular to seg MP at point Q."
];

/* as in app.js, readQuestion */
function read(q) {
  const got = R.read(q);
  if (got.status === "ok") {
    if (!Steps.unused(q, got, R.read)) return got;
    const all = Steps.read(q);
    return all.status === "ok" ? all : got;
  }
  const own = Steps.read(q);
  if (own.status === "ok" || (own.followed && own.status === "wrong")) return own;
  return got;
}

const num = v => typeof v === "number" ? v.toFixed(4) : v && v.x !== undefined ? v.x.toFixed(4) + "," + v.y.toFixed(4) : v;
/* everything on the page, or null if nothing is drawn */
const shape = q => {
  const g = read(q);
  if (g.status !== "ok") return null;
  const out = C.run(g.type, g.values);
  return out.error ? null : JSON.stringify(out.scene.els.map(e => [e.k, e.p, e.q, e.c, e.r, e.text, e.lab].map(num)));
};
const problems = [];
const fail = (what, q) => problems.push(what + "\n     " + q);
let drawn = 0, sentences = 0, changed = 0;
for (const q of questions) {
  const g = read(q);
  if (g.status !== "ok") { fail(`${g.status}: ${g.message || ""}`, q); continue; }
  const out = C.run(g.type, g.values);
  if (out.error) { fail("not built: " + out.error, q); continue; }
  drawn++;
  const s = out.scene;
  for (const c of s.checks) if (!c.ok) fail("a measurement is off: " + c.label, q);
  if (s.audit && s.audit().length) fail("inspection: " + s.audit().join("; "), q);
  /* every number in the question matters: change it and the figure changes or is refused */
  const base = shape(q);
  for (const m of q.matchAll(/\d+(?:\.\d+)?/g)) for (const factor of [1.13, 0.87]) {
    const n = +m[0], ratio = /[:\/]\s*$/.test(q.slice(0, m.index)) || /^\s*[:\/]/.test(q.slice(m.index + m[0].length));
    const other = ratio ? n + 1 : +(n * factor).toFixed(n >= 20 ? 0 : 2);
    changed++;
    if (shape(q.slice(0, m.index) + other + q.slice(m.index + m[0].length)) === base) fail(`the number ${m[0]} is ignored`, q);
  }
  for (const lang of LANGS.slice(1)) I.use(lang, () => {
    const t = C.run(g.type, g.values);
    if (t.error) return fail(`${lang}: not built: ${t.error}`, q);
    if (t.scene.steps.length !== s.steps.length) fail(`${lang}: steps differ`, q);
    const words = [t.scene.answer, ...(t.scene.why || []), ...t.scene.checks.map(c => c.label)];
    for (const step of t.scene.steps) {
      words.push(step.title, step.text, step.note && step.note.text, step.note && step.note.say);
      for (const c of step.calc || []) words.push(c.head, c.why, ...c.lines);
      sentences++;
    }
    const left = words.find(x => typeof x === "string" && /[a-z]{2,}/.test(x.replace(/\bcm\b/g, "")));
    if (left) fail(`${lang}: English left: ${left}`, q);
  });
}
for (const p of problems.slice(0, 30)) console.log("FAIL " + p);
console.log(`${questions.length} whole questions: ${drawn} drawn, ${changed} altered numbers, ${sentences} translated steps checked, ${problems.length} problems.`);
process.exit(problems.length ? 1 : 0);
