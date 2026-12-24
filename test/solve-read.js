/* Circle questions as they are written in books and exams. Each must give exactly these answers,
   or be refused (never solved wrongly). */
const R = require("../js/solve/read.js"), K = require("../js/solve/core.js");
require("../js/solve/circle.js"); require("../js/solve/read-circle.js");
const ok = [
  ["From a point P, tangents PA and PB are drawn to a circle with centre O and radius 6 cm. OP = 12 cm. Find PA, ∠APB and the area enclosed by PA, PB and arc AB.", "PA = 6√3 ≈ 10.38 cm | ∠APB = 60° | Area = 24.6 cm²"],
  ["A circle has a radius of 5 cm. Find the length of the tangent segment drawn to it from a point 13 cm away from the centre.", "PA = 12 cm"],
  ["Q.1) Find the length of the tangent from a point at a distance of 10 cm from the centre of a circle of radius 6 cm.", "PA = 8 cm"],
  ["Seg PA is a tangent segment from P to a circle with centre O. If OA = 7 cm and PA = 24 cm, find OP.", "OP = 25 cm"],
  ["The length of a tangent from a point A at distance 5 cm from the centre of the circle is 4 cm. Find the radius of the circle.", "= 3 cm"],
  ["Two circles of radii 5 cm and 3 cm touch each other externally. Find the distance between their centres.", "AB = 8 cm"],
  ["If two circles with radii 5.5 cm and 4.2 cm touch each other internally, find the distance between their centres.", "AB = 1.3 cm"],
  ["Two circles with centres A and B touch each other externally at T. AB = 9 cm and the radius of circle with centre A is 4 cm. Find the radius of the circle with centre B.", "radius = 5 cm"],
  ["Two circles touch internally. The radius of the bigger circle is 8 cm and the distance between their centres is 3 cm. Find the radius of the smaller circle.", "radius = 5 cm"],
  ["Three circles with centres A, B and C touch each other externally. AB = 7 cm, BC = 9 cm, CA = 8 cm. Find the radius of each circle.", "3|4|5"],
  ["The radius of a circle is 5 cm and the length of a chord is 8 cm. Find the distance of the chord from the centre.", "3 cm"],
  ["Find the length of a chord which is at a distance of 3 cm from the centre of a circle of radius 5 cm.", "AB = 8 cm"],
  ["Diameter of a circle is 26 cm and length of a chord of the circle is 24 cm. Find the distance of the chord from the centre.", "5 cm"],
  ["A chord of length 16 cm is 6 cm away from the centre. Find the radius of the circle.", "10 cm"],
  ["In a circle with centre O, m(arc AB) = 80°. Find ∠AOB and ∠ACB.", "280|∠AOB = 80°|∠ACB = 40°"],
  ["In a circle with centre O, ∠AOB = 100°. Find m(arc AB) and m(arc ACB).", "100°|260°"],
  ["In a circle with centre O, ∠ACB = 35°. Find m(arc AB).", "70°"],
  ["□ABCD is a cyclic quadrilateral. If ∠A = 75°, find ∠C.", "∠C = 105°"],
  ["In cyclic quadrilateral MRPN, ∠R = (5x – 13)° and ∠N = (4x + 4)°. Find the measures of ∠R and ∠N.", "x = 21|∠R = 92°|∠N = 88°"],
  ["ABCD is a cyclic quadrilateral. ∠DAB = 100°. Find ∠BCD.", "80°"],
  ["Line AT is a tangent at point A to a circle. AB is a chord and ∠TAB = 58°. C is a point on the other arc. Find m(arc AB) and ∠ACB.", "116°|58°"],
  ["AB is a chord of a circle and line AT is tangent at A. If m(arc AB) = 120°, find ∠TAB.", "60°"],
  ["Chords AB and CD of a circle intersect at point P inside the circle. If PA = 6, PB = 4, PC = 3, find PD.", "PD = 8 units"],
  ["Chords MN and RS intersect each other at point D. If RD = 15, DS = 4, MD = 8, find DN.", "DN = 7.5 units"],
  ["Secants PAB and PCD of a circle intersect outside the circle at P. If PA = 4, PB = 12 and PC = 3, find PD.", "PD = 16 units"],
  ["Ray PT is a tangent at T and line PAB is a secant. If PA = 4 and PB = 9, find PT.", "PT = 6 units"],
  ["PT is a tangent segment and PAB is a secant. PT = 12, PA = 8. Find PB.", "PB = 18 units"],
  ["Chords AB and CD intersect inside the circle at E. m(arc AC) = 40°, m(arc BD) = 100°. Find ∠AEC.", "∠AEC = 70°"],
  ["Secants PAB and PCD intersect outside at P. m(arc BD) = 110°, m(arc AC) = 30°. Find ∠APC.", "∠APC = 40°"],
  ["Chords AB and CD intersect at E inside a circle. If ∠AEC = 70° and m(arc AC) = 40°, find m(arc BD).", "100°"],
  ["Point P is at a distance of 17 cm from the centre of a circle of radius 8 cm. Find the length of the tangent segment from P.", "15 cm"],
  ["Radius of a circle with centre O is 4√3 cm and OP = 8√3 cm. Seg PA and seg PB are tangent segments. Find PA and ∠APB.", "PA = 12 cm|∠APB = 60°"],
  ["In the circle with centre O, radius = 7 cm, tangent segments PA and PB are drawn from P such that OP = 14 cm. Find the angle between the tangents. (π = 22/7, √3 = 1.73)", "60°"],
  ["The radius of a circle is 5 m and the length of a chord is 8 m. Find the distance of the chord from the centre.", "3 m"],
  ["A circle has a radius of 5 mm. Find the length of the tangent segment drawn to it from a point 13 mm away from the centre.", "PA = 12 mm"]
];
/* these must NOT be solved */
const no = [
  "A circle has a radius of 5 cm. Find the length of the tangent segment drawn to it from a point 13 m away from the centre.",
  "Construct a circle of radius 3 cm and draw a tangent to it from a point 7 cm from the centre.",
  "Prove that tangent segments drawn from an external point to a circle are congruent.",
  "In the adjoining figure, find x.",
  "Two circles of radii 5 cm and 3 cm touch each other. Find the distance between their centres.",
  "Two circles of radii 5 cm and 3 cm touch each other externally and internally. Find the distance between their centres in each case.",
  "Two circles touch internally. Distance between centres is 3 cm and radius of one circle is 8 cm. Find the radius of the other circle.",
  "Chords AB and CD intersect at P. PA = 6, PB = 4, CD = 11. Find PC.",
  "A circle has radius 5 cm. A chord is 8 cm long. Find the area of the minor segment.",
  "From a point P 10 cm from the centre of a circle of radius 6 cm, tangents PA and PB are drawn. Find the perimeter of quadrilateral OAPB.",
  "Find the length of the tangent from a point 3 cm from the centre of a circle of radius 5 cm.",
  "A chord of length 12 cm is in a circle of radius 5 cm. Find its distance from the centre.",
  "□ABCD is cyclic. ∠A = 75°. Find ∠B.",
  "Two chords AB and CD of length 8 cm and 6 cm are on the same side of the centre of a circle of radius 5 cm. Find the distance between them.",
  "In ΔABC, AB = 6 cm, BC = 8 cm, ∠B = 90°. Find AC.",
  "From point P, tangents PA and PB are drawn to a circle of radius 6 cm with OP = 12 cm. Find ∠AOB.",
  "PA and PB are tangents. If ∠APB = 80°, find ∠AOB."
];
let bad = 0;
for (const [q, want] of ok) {
  const r = R.read(q);
  if (r.status !== "ok") { bad++; console.log("NOT SOLVED:", q, "\n   ", r.status, r.message); continue; }
  const got = K.run(r.id, r.values).lesson.answers.join(" | ");
  if (!want.split("|").every(w => got.includes(w.trim()))) { bad++; console.log("WRONG:", q, "\n   got", got, "\n   want", want); }
}
for (const q of no) {
  const r = R.read(q);
  if (r.status === "ok") { bad++; console.log("SHOULD BE REFUSED:", q, "\n   ", r.id, K.run(r.id, r.values).lesson.answers.join(" | ")); }
  else if (process.env.SHOW) console.log("refused:", r.status, "|", r.message, "|", q.slice(0, 50));
}
/* every ready problem on the Presets tab is one of the verified questions above, and is its own kind */
const PRESETS = require("../js/solve/presets.js");
const ready = Object.values(PRESETS).flat();
for (const [id, q] of ready) {
  const r = R.read(q);
  if (r.status !== "ok" || r.id !== id || !ok.some(c => c[0] === q)) { bad++; console.log("FAIL ready problem:", id, r.status, r.id, q); }
}
for (const t of K.TYPES) if (!ready.some(([id]) => id === t.id)) { bad++; console.log("FAIL no ready problem for", t.id); }
console.log(ok.length, "to solve,", no.length, "to refuse,", bad, "problems");
process.exit(bad ? 1 : 0);
