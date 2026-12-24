/* The step-by-step mode builds any question from its own instructions. For every case this checks
   that it is drawn (or refused) as expected, that each measurement holds, that no number in the
   question is ignored, and that nothing is left in English in the other languages.
   Run with: node test/steps.js */
"use strict";
const I = require("../js/i18n.js");
const C = require("../js/constructions.js");
const Steps = require("../js/steps.js");
const LANGS = Object.keys(I.NAMES);
for (const l of LANGS) if (l !== "en") require(`../js/lang/${l}.js`);

/* question, what must happen, the answer it must state */
const cases = [
  ["ΔABC (AB=5, BC=6, CA=7). Draw a line through A parallel to BC.","ok",""],
  ["Construct ΔABC with AB = 5 cm, BC = 6 cm and CA = 7 cm. Draw a line through A parallel to BC.","ok",""],
  ["Construct ΔABC with AB = 5 cm, BC = 6 cm, CA = 7 cm. Bisect ∠B.","ok",""],
  ["Construct ΔABC with AB = 5 cm, BC = 6 cm, CA = 7 cm. Draw the perpendicular bisector of BC.","ok",""],
  ["Construct ΔABC with AB = 5 cm, BC = 6 cm, CA = 7 cm. Join A to the midpoint of BC.","ok",""],
  ["Construct ΔABC with AB = 5 cm, BC = 6 cm, CA = 7 cm. Extend BC to D such that CD = 3 cm. Join AD.","ok",""],
  ["Draw seg AB = 8 cm. Mark the midpoint M of AB. Draw a perpendicular to AB at M.","ok",""],
  ["Construct a square ABCD of side 5 cm.","ok",""],
  ["Construct a rectangle PQRS with PQ = 6 cm and QR = 4 cm.","ok",""],
  ["Construct a quadrilateral ABCD with AB = 4 cm, BC = 5 cm, CD = 4.5 cm, DA = 3.5 cm and AC = 6 cm.","ok",""],
  ["Construct a rhombus ABCD with diagonals AC = 8 cm and BD = 6 cm.","ok",""],
  ["Construct a parallelogram ABCD with AB = 6 cm, BC = 4 cm and ∠B = 60°.","ok",""],
  ["Draw a line segment AB of length 8 cm. Taking A as centre, draw a circle of radius 4 cm and taking B as centre, draw another circle of radius 3 cm. Construct tangents to each circle from the centre of the other circle.","ok","BQ = BR ≈ 6.93 cm, AE = AF ≈ 7.42 cm"],
  ["Draw a circle of radius 4 cm. Draw a chord AB of length 5 cm. Draw a perpendicular from O to AB.","ok","OD ≈ 3.12 cm"],
  ["Draw a circle with centre O and radius 3.5 cm. Draw two diameters AB and CD perpendicular to each other. Join AC, CB, BD and DA.","ok",""],
  ["Draw a circle of radius 3 cm. Take a point P on the circle. Draw a tangent at P. Take a point Q on the circle. Draw a tangent at Q.","ok",""],
  ["Construct a right angled triangle ABC in which AB = 6 cm, BC = 8 cm and ∠B = 90°. Draw the altitude from B to AC. Draw the circumcircle of ΔABC.","ok","BN ≈ 4.8 cm, OA ≈ 5 cm"],
  ["Draw line l. Take a point P outside line l at a distance of 4 cm from it. Through P draw a line parallel to line l.","ok",""],
  ["Draw seg PQ = 9 cm. Divide it into 3 equal parts.","ok",""],
  ["Draw ∠ABC = 80°. Bisect it. Measure ∠ABC.","ok","∠ABC = 80°"],
  ["Draw ΔPQR in which PQ = 5 cm, ∠Q = 70° and ∠R = 50°. Draw the incircle of ΔPQR. Measure and write the inradius.","ok","ID ≈ 1.58 cm, radius ≈ 1.58 cm"],
  ["Construct an equilateral triangle of side 6 cm. Draw all its medians. Name the point of concurrence G.","ok","AP ≈ 5.2 cm, BQ ≈ 5.2 cm, CR ≈ 5.2 cm"],
  ["Draw a circle of radius 2.5 cm. Take point P such that OP = 6 cm. Draw tangents to the circle from P. Join OP. Measure the length of PA.","ok","PA = PB ≈ 5.45 cm"],
  ["Construct ΔABC with AB = 5 cm, BC = 6 cm and AC = 7 cm. Draw the angle bisectors of all the angles. Name the point of concurrence I. From I draw a perpendicular to BC meeting it at D.","ok","ID ≈ 1.63 cm"],
  ["Let ABC be a right triangle in which AB = 6 cm, BC = 8 cm and ∠B = 90°. BD is the perpendicular from B on AC. The circle through B, C, D is drawn. Construct the tangents from A to this circle.","ok","BD ≈ 4.8 cm, OB ≈ 4 cm, AQ = AB ≈ 6 cm"],
  ["Construct an isosceles triangle ABC in which AB = AC = 5 cm and BC = 6 cm. Draw its incircle. From I draw a perpendicular to AB.","ok","ID ≈ 1.5 cm, IN ≈ 1.5 cm"],
  ["Draw seg AB = 7.6 cm and divide it in the ratio 5:8. Measure the two parts.","ok","AP : PB = 5 : 8, AP ≈ 2.92 cm, PB ≈ 4.68 cm"],
  ["Draw a circle with centre P and radius 3 cm. Draw chord AB of length 4 cm. Draw perpendicular bisector of chord AB. Does it pass through P?","ok",""],
  ["Construct ∠XYZ = 120° without using a protractor and bisect it.","ok",""],
  ["Construct a quadrilateral ABCD in which AB = 5 cm, BC = 4 cm, ∠B = 80°, ∠A = 100° and AD = 3 cm.","ok",""],
  ["Construct a quadrilateral PQRS with PQ = 5 cm, QR = 4 cm, ∠P = 70°, ∠Q = 110° and ∠R = 80°.","ok",""],
  ["Construct a trapezium ABCD in which AB is parallel to CD.","ask",""],
  ["Draw seg AB of length 6 cm. Draw ray AC such that ∠BAC = 50°. Draw a circle passing through B and touching ray AC at A.","ok","OA ≈ 3.92 cm"],
  ["Draw a circle of radius 3.2 cm. Take a point M at a distance of 5.5 cm from the centre. Draw tangents to the circle from M.","ok","MA = MB ≈ 4.47 cm"],
  ["Draw a circle of radius 3 cm. Draw a diameter PQ. Draw tangents at P and Q. Are they parallel?","ok",""],
  ["Construct ΔLMN with LM = 6 cm, MN = 6 cm, LN = 6 cm. Draw the perpendicular bisectors of all the sides. Name their point of intersection O. With O as centre and radius OL draw a circle.","ok",""],
  ["Draw a line segment PQ = 10 cm. Take a point R on PQ such that PR = 4 cm. Draw a perpendicular to PQ at R. Take a point S on this perpendicular such that RS = 3 cm. Join PS and QS.","ok",""],
  ["Construct a triangle ABC with BC = 7 cm, ∠B = 45° and ∠A = 105°. Draw the median AM. Draw the altitude AD.","ok","AM ≈ 2.73 cm, AD ≈ 2.56 cm"],
  ["Draw seg AB = 6 cm. Take a point P such that PA = 4 cm and PB = 5 cm.","ok",""],
  ["Draw a circle with centre O and radius 3.5 cm. Draw two radii OA and OB such that ∠AOB = 120°. Draw tangents at A and B meeting at P.","ok","PA = PB ≈ 6.06 cm"],
  ["Construct an equilateral triangle of side 5.5 cm. Construct its circumcircle and incircle. What do you observe?","ok","OA ≈ 3.18 cm, ID ≈ 1.59 cm"],
  ["Draw a chord AB of length 6 cm in a circle of radius 5 cm. Draw tangents at A and B. Measure the distance of the chord from the centre.","ok","OM ≈ 4 cm"],
  ["Draw seg AB of length 6 cm. Draw its perpendicular bisector.","ok",""],
  ["Draw a circle with centre O and radius 3 cm. Draw two radii OA and OB such that ∠AOB = 90°. Join AB.","ok",""],
  ["Draw a circle of radius 3 cm. Draw a chord AB of length 7 cm.","wrong",""],
  ["Draw a circle of radius 3 cm. Take a point P such that OP = 2 cm. Draw tangents to the circle from P.","wrong",""],
  ["Construct triangle ABC with AB = 2 cm, BC = 3 cm and CA = 9 cm. Draw its incircle.","wrong",""],
  ["Construct triangle ABC with AB = 5 cm, ∠A = 100° and ∠B = 90°. Draw its circumcircle.","wrong",""],
  ["Draw seg AB = 6 cm. Take a point P on AB such that AP = 8 cm.","wrong",""],
  ["Draw seg AB = 6 cm. Take a point P such that PA = 2 cm and PB = 3 cm.","wrong",""],
  ["Draw seg AB = 6 cm. Draw a line through A parallel to AB.","ask",""],
  ["Draw a circle of radius 3 cm. Take a point P on the circle. Draw tangents to the circle from P. Draw the incircle of ΔPQR.","ask",""],
  ["Construct a triangle ABC in which AB = 5 cm and BC = 6 cm. Draw the circumcircle.","ask",""],
  ["Construct a square ABCD of side 4 cm and a regular hexagon on side AB.","ask",""],
  ["Draw seg AB of length 6 cm. Draw its perpendicular bisector. Draw an ellipse with AB as the major axis.","ask",""],
  ["Construct triangle ABC with AB = 5 cm, BC = 6 cm, CA = 7 cm. Draw a similar triangle with scale factor 3/4.","ask",""],
  ["Draw a circle of radius 4 cm. Draw two tangents to it which are inclined to each other at 60°.","ask",""],
  ["Draw seg AB = 8 cm and divide it in the ratio 3:2. Draw a circle with AP as diameter.","ok","AP : PB = 3 : 2"],
  ["Construct a parallelogram ABCD with AB = 6 cm, BC = 4 cm and AC = 12 cm.","ask",""],
  ["Draw seg AB = 6 cm. Draw ∠ABC = 40°. Take point D on BC such that BD = 4 cm. Join AD.","ok",""],
  ["Draw an angle of 70°. Bisect it. Take a point on the bisector.","ask",""],
  ["Draw a line l. Take a point P at a distance of 3 cm from line l. Through P draw a line m parallel to line l.","ok",""],
  ["Draw a circle of radius 3 cm and another of radius 2 cm with centres 7 cm apart. Draw common tangents to the two circles.","ask",""],
  ["Draw segment PQ = 9 cm. Mark point R on PQ such that PR : RQ = 2 : 1.","ok","PR : RQ = 2 : 1"],
  ["Draw ΔABC with AB = 6 cm, BC = 7 cm, AC = 5 cm. Draw the angle bisector of ∠A meeting BC at D. Measure BD and DC.","ok","BD ≈ 3.82 cm, DC ≈ 3.18 cm"],
  ["Draw segment BC of length 6.5 cm. Draw ray BD such that angle DBC = 60°. Mark point D on ray BD such that BD = 9.5 cm. Draw segment DC. Draw the perpendicular bisector of segment DC intersecting ray BD at point A. Draw segment AC. Draw the angle bisector of angle B. Draw the angle bisector of angle C intersecting the angle bisector of angle B at point I. Draw a perpendicular from point I to segment BC meeting it at point M. Draw a circle with centre I and radius IM.", "ok", "IM ≈ 1.35 cm"],
  ["​Draw segment BC = 6.5 cm. Draw ray BD such that angle DBC = 60°. Take point D on ray BD such that BD = 9.5 cm. Join D and C. Draw the perpendicular bisector of segment DC intersecting ray BD at point A. Join A and C. Draw the angle bisector of angle B. Draw the angle bisector of angle C meeting the bisector of angle B at point I. Draw a perpendicular from point I to segment BC meeting it at point M. Draw a circle with centre I and radius IM.", "ok", "IM ≈ 1.35 cm"],
  ["Draw segment BC = 6 cm. Draw ray BD such that angle DBC = 50°. Take point D on ray BD such that BD = 10 cm. Draw seg DC. Draw the perpendicular bisector of seg DC intersecting ray BD at point A. Draw seg AC. Bisect angle B and angle C.","ok",""],
  ["Draw seg BC = 6 cm, seg AB = 5 cm and seg AC = 4 cm. Draw the bisectors of angle B and angle C meeting at point I. Draw a perpendicular from I to BC meeting it at M. Draw a circle with centre I and radius IM.","ok","IM ≈ 1.32 cm"],
  ["Construct ΔABC with AB = 5 cm, BC = 6 cm, CA = 4 cm. Draw the angle bisectors of ∠B and ∠C intersecting at point I. Draw a perpendicular from point I to side BC meeting it at point M. With I as centre and IM as radius draw a circle.","ok","IM ≈ 1.32 cm"],
  ["Construct ΔABC with AB = 5 cm, BC = 6 cm, CA = 4 cm. Draw the perpendicular bisectors of side AB and side BC which meet at point O. Draw a circle with centre O and radius OA.","ok",""],
  ["Draw a line segment BC of length 7 cm. At point B construct an angle of 60°. Cut off BD = 10 cm on the ray. Join DC. Draw the perpendicular bisector of DC meeting BD at A. Join AC.","ok",""],
  ["Draw seg AB of length 7 cm. At A draw a ray AX making an angle of 45° with AB. Mark point C on ray AX such that AC = 5 cm. Join B and C.","ok",""],
  ["Draw segment PQ = 6 cm. Draw ray PX such that ∠XPQ = 60°. With P as centre and radius 5 cm draw an arc cutting ray PX at R. Join QR.","ok",""],
  ["Draw a circle with centre O and radius 3.5 cm. Take a point P on it. Draw ray OP. Draw a line perpendicular to ray OP at point P.","ok",""],
  ["Draw a circle of radius 3 cm. Take any point P outside the circle at a distance of 7 cm from the centre O. Draw segment OP. Draw the perpendicular bisector of OP which intersects OP at M. With M as centre and radius OM draw a circle which intersects the first circle at A and B. Join PA and PB.","ok",""],
  ["Draw a triangle ABC with BC = 6 cm, ∠B = 60° and AB = 5 cm. Draw the median AD and the altitude AE.","ok","AD ≈ 4.36 cm, AE ≈ 4.33 cm"],
  ["Draw seg XY = 8 cm. Draw its perpendicular bisector which cuts XY at M. Draw a circle with XY as diameter.","ok",""],
  ["Draw an angle ABC of measure 80°. Draw the bisector BD of angle ABC. Take point P on ray BD such that BP = 4 cm. Draw perpendiculars from P to AB and BC.","ok","PN ≈ 2.57 cm, PE ≈ 2.57 cm"],
  ["Draw a circle of radius 4 cm with centre O. Draw chord AB of length 6 cm. Draw the perpendicular from O to chord AB meeting it at M.","ok","OM ≈ 2.65 cm"],
  ["Draw two circles with centres A and B and radii 4 cm and 3 cm respectively such that AB = 9 cm.","ok",""],
  ["Draw seg AB = 6 cm. Draw a circle with centre A and radius 4 cm and another with centre B and radius 3.5 cm. Name the points of intersection P and Q. Join PQ.","ok",""],
];

const problems = [];
const fail = (what, q) => problems.push(what + "\n     " + q);
const num = v => typeof v === "number" ? v.toFixed(4) : v && v.x !== undefined ? v.x.toFixed(4) + "," + v.y.toFixed(4) : v;
/* everything on the page, or null if nothing is drawn */
const shape = q => {
  const r = Steps.read(q);
  if (r.status !== "ok") return null;
  const out = C.run("steps", r.values);
  return out.error ? null : JSON.stringify(out.scene.els.map(e => [e.k, e.p, e.q, e.c, e.r, e.text, e.lab].map(num)));
};
let figures = 0, changed = 0, sentences = 0;
for (const [q, status, answer] of cases) {
  const r = Steps.read(q);
  if (r.status !== status) { fail(`expected ${status}, got ${r.status}: ${r.message || ""}`, q); continue; }
  if (status !== "ok") {
    for (const lang of LANGS.slice(1)) {
      const m = I.use(lang, () => Steps.read(q).message).replace(/“[^”]*”/, "").replace(/\bcm\b/g, "");
      if (/[a-z]{2,}/.test(m)) fail(`${lang}: English in the reason: ${m}`, q);
    }
    continue;
  }
  const out = C.run("steps", r.values);
  if (out.error) { fail("not built: " + out.error, q); continue; }
  figures++;
  const s = out.scene;
  if (s.checks.some(c => !c.ok)) fail("a measurement is off", q);
  if (s.audit().length) fail("inspection: " + s.audit().join("; "), q);
  if (answer && s.answer !== answer) fail(`answer ${s.answer}, expected ${answer}`, q);
  const tags = s.els.filter(e => e.k === "tag").map(e => [num(e.p), num(e.q)].sort().join("|"));
  if (new Set(tags).size !== tags.length) fail("a length is written twice", q);
  /* every number in the question matters: change it and the figure changes or is refused */
  const base = shape(q);
  for (const m of q.matchAll(/\d+(?:\.\d+)?/g)) for (const factor of [1.13, 0.87]) {
    const n = +m[0], ratio = /[:\/]\s*$/.test(q.slice(0, m.index)) || /^\s*[:\/]/.test(q.slice(m.index + m[0].length));
    const other = ratio ? n + 1 : +(n * factor).toFixed(n >= 20 ? 0 : 2);
    changed++;
    if (shape(q.slice(0, m.index) + other + q.slice(m.index + m[0].length)) === base) fail(`the number ${m[0]} is ignored`, q);
  }
  for (const lang of LANGS.slice(1)) I.use(lang, () => {
    const t = C.run("steps", r.values);
    if (t.error) return fail(`${lang}: not built: ${t.error}`, q);
    if (t.scene.steps.length !== s.steps.length) fail(`${lang}: steps differ`, q);
    const words = [t.scene.answer, ...t.scene.why, ...t.scene.checks.map(c => c.label)];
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
console.log(`${cases.length} step-by-step questions: ${figures} drawn, ${changed} altered numbers, ${sentences} translated steps checked, ${problems.length} problems.`);
process.exit(problems.length ? 1 : 0);
