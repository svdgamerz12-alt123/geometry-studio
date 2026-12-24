/* The Problem solver's own presets: ready problems of the textbook and board kind, by chapter.
   Each is read by the same reader as a typed question (test/solve-read.js checks every answer). */
(function (g) {
"use strict";
/* a third part is the diagram a problem comes with, as it would be read from a photo */
const PRESETS = {
  similarity: [
    ["similar-figure", "In the figure, D is on side AC and E is on side BC. ∠ABC = 75° and ∠EDC = 75°. Which two triangles are similar, and by which test?",
      [{ no: null, points: { A: [0, 0], B: [52, 484], C: [514, 319], D: [334, 207], E: [276, 404] }, lines: [["A", "D", "C"], ["B", "E", "C"], ["A", "B"], ["D", "E"]], lengths: [], angles: [["B", "A", "C", 75], ["D", "E", "C", 75]], right: [] }]],
    ["similar-sides", "In ΔPQR and ΔLMN, PQ = 6, QR = 8, PR = 10, LM = 3, MN = 4 and LN = 5. Are the two triangles similar? By which test?"]
  ],
  pythagoras: [
    ["pyth-side", "In ΔPQR, ∠Q = 90°, PQ = 5 and QR = 12. Find PR."],
    ["pyth-side", "A ladder 10 m long is placed against a wall. It reaches a window 8 m above the ground. Find the distance of its foot from the wall."],
    ["pyth-check", "In ΔPQR, PQ = √8, QR = √5 and PR = √3. Is ΔPQR a right angled triangle? If yes, which angle is of 90°?"],
    ["pyth-check", "Is (7, 24, 25) a Pythagorean triplet?"],
    ["angle-30", "In ΔRST, ∠S = 90°, ∠T = 30° and RT = 12 cm. Find RS and ST."],
    ["angle-45", "In ΔABC, ∠B = 90°, ∠A = 45° and AC = 5√2 cm. Find AB and BC."],
    ["geo-mean", "In ΔMNP, ∠MNP = 90°, seg NQ ⊥ seg MP, MQ = 9 and QP = 4. Find NQ."],
    ["geo-mean", "In ΔDFE, ∠DFE = 90°, FG ⊥ ED, GD = 8 and FG = 12. Find EG, FD and EF."],
    ["apollonius", "In ΔPQR, point S is the midpoint of side QR. If PQ = 11, PR = 17 and PS = 13, find QR."],
    ["apollonius", "In ΔABC, seg AP is a median. If BC = 18 and AB² + AC² = 260, find AP."],
    ["diagonal", "Find the diagonal of a rectangle whose length is 35 cm and breadth is 12 cm."],
    ["diagonal", "Find the side and perimeter of a square whose diagonal is 10 cm."],
    ["pyth-walk", "Pranali and Prasad started walking to the East and to the North respectively, from the same point and at the same speed. After 2 hours distance between them was 15√2 km. Find their speed per hour."],
    ["parallelogram", "Sum of the squares of adjacent sides of a parallelogram is 130 sq.cm and length of one of its diagonals is 14 cm. Find the length of the other diagonal."],
    ["equi-point", "ΔABC is an equilateral triangle. Point P is on base BC such that PC = 1/3 BC. If AB = 6 cm, find AP."],
    ["iso-centroid", "In an isosceles triangle, length of the congruent sides is 13 cm and its base is 10 cm. Find the distance between the vertex opposite the base and the centroid."],
    ["rhombus", "The diagonals of a rhombus are 16 cm and 30 cm. Find its side and perimeter."],
    ["equilateral", "Find the side and perimeter of an equilateral triangle whose altitude is √3 cm."],
    ["street", "A ladder 5.8 m long is placed in a street and its top reaches a window 4 m high on one side. It is turned to the other side of the street, with its foot at the same place, and reaches a window 4.2 m high. Find the width of the street."]
  ],
  circle: [
    ["tan-point", "From a point P, tangents PA and PB are drawn to a circle with centre O and radius 6 cm. OP = 12 cm. Find PA, ∠APB and the area enclosed by PA, PB and arc AB."],
    ["tan-point", "Seg PA is a tangent segment from P to a circle with centre O. If OA = 7 cm and PA = 24 cm, find OP."],
    ["touching", "Two circles of radii 5 cm and 3 cm touch each other externally. Find the distance between their centres."],
    ["touching", "Two circles touch internally. The radius of the bigger circle is 8 cm and the distance between their centres is 3 cm. Find the radius of the smaller circle."],
    ["three-touching", "Three circles with centres A, B and C touch each other externally. AB = 7 cm, BC = 9 cm, CA = 8 cm. Find the radius of each circle."],
    ["chord-distance", "The radius of a circle is 5 cm and the length of a chord is 8 cm. Find the distance of the chord from the centre."],
    ["chord-distance", "A chord of length 16 cm is 6 cm away from the centre. Find the radius of the circle."],
    ["arc-angle", "In a circle with centre O, m(arc AB) = 80°. Find ∠AOB and ∠ACB."],
    ["arc-angle", "In a circle with centre O, ∠ACB = 35°. Find m(arc AB)."],
    ["cyclic", "□ABCD is a cyclic quadrilateral. If ∠A = 75°, find ∠C."],
    ["cyclic-x", "In cyclic quadrilateral MRPN, ∠R = (5x – 13)° and ∠N = (4x + 4)°. Find the measures of ∠R and ∠N."],
    ["tan-chord", "Line AT is a tangent at point A to a circle. AB is a chord and ∠TAB = 58°. C is a point on the other arc. Find m(arc AB) and ∠ACB."],
    ["chords", "Chords AB and CD of a circle intersect at point P inside the circle. If PA = 6, PB = 4, PC = 3, find PD."],
    ["secants", "Secants PAB and PCD of a circle intersect outside the circle at P. If PA = 4, PB = 12 and PC = 3, find PD."],
    ["tan-secant", "Ray PT is a tangent at T and line PAB is a secant. If PA = 4 and PB = 9, find PT."],
    ["angle-arcs", "Chords AB and CD intersect inside the circle at E. m(arc AC) = 40°, m(arc BD) = 100°. Find ∠AEC."],
    ["angle-arcs", "Secants PAB and PCD intersect outside at P. m(arc BD) = 110°, m(arc AC) = 30°. Find ∠APC."]
  ]
};
if (typeof module === "object" && module.exports) module.exports = PRESETS;
else g.SolvePresets = PRESETS;
})(typeof window !== "undefined" ? window : globalThis);
