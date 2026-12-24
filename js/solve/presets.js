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
    ["street", "A ladder 5.8 m long is placed in a street and its top reaches a window 4 m high on one side. It is turned to the other side of the street, with its foot at the same place, and reaches a window 4.2 m high. Find the width of the street."],
    ["proof-apex", "From the information given in the figure 2.31, prove that PM = PN = √3 × a.",
      [{ no: "2.31", points: { M: [0, 0], Q: [180, 0], S: [270, 0], R: [360, 0], N: [540, 0], P: [270, 156] }, lines: [["M", "Q", "S", "R", "N"], ["P", "M"], ["P", "Q"], ["P", "S"], ["P", "R"], ["P", "N"]], lengths: [], angles: [], right: [] }]],
    ["proof-parallelogram", "Prove that the sum of the squares of the diagonals of a parallelogram is equal to the sum of the squares of its sides."],
    ["proof-medians", "In ΔABC, ∠BAC = 90°, seg BL and seg CM are medians of ΔABC. Prove that 4(BL² + CM²) = 5BC²."],
    ["proof-foot", "In ΔABC, seg AD ⊥ seg BC and DB = 3CD. Prove that 2AB² = 2AC² + BC²."],
    ["proof-third", "ΔPQR is an equilateral triangle. Point S is on seg QR such that QS = 1/3 QR. Prove that 9PS² = 7PQ²."],
    ["proof-midleg", "In ΔPQR, ∠PRQ = 90° and M is the midpoint of side QR. Prove that PQ² = 4PM² − 3PR²."],
    ["proof-median-foot", "In ΔPQR, seg PS is a median and seg PT ⊥ seg QR. Prove that PR² = PS² + QR × ST + (QR/2)² and PQ² = PS² − QR × ST + (QR/2)²."],
    ["proof-rectangle", "Point T is in the interior of rectangle PQRS. Prove that TS² + TQ² = TP² + TR²."],
    ["triplet-list", "Identify, with reason, which of the following are Pythagorean triplets. (1) (3, 5, 4) (2) (4, 9, 12) (3) (5, 12, 13) (4) (24, 70, 74) (5) (10, 24, 27) (6) (11, 60, 61)"],
    ["hyp-sum", "In a right angled triangle, if the sum of the squares of the sides making the right angle is 169, what is the length of the hypotenuse? (A) 15 (B) 13 (C) 5 (D) 12"],
    ["angle-sides", "In ΔABC, AB = 6√3 cm, AC = 12 cm and BC = 6 cm. Find the measure of ∠A."],
    ["side-letter", "Find the height of an equilateral triangle having side 2a."],
    ["trapezium-diag", "In a trapezium ABCD, seg AB ∥ seg DC, seg BD ⊥ seg AD and seg AC ⊥ seg BC. If AD = 15, BC = 15 and AB = 25, find A(□ABCD)."],
    ["thm-pythagoras", "State and prove Pythagoras theorem."],
    ["thm-converse", "State and prove the converse of Pythagoras theorem."],
    ["thm-apollonius", "State and prove Apollonius theorem."],
    ["thm-similar", "In a right angled triangle, if the altitude is drawn to the hypotenuse, prove that the two triangles formed are similar to the original triangle and to each other."],
    ["thm-geomean", "Prove the theorem of geometric mean."],
    ["thm-30", "State and prove the 30°-60°-90° triangle theorem."],
    ["thm-45", "State and prove the 45°-45°-90° triangle theorem."],
    ["thm-equilateral", "Prove that three times the square of the side of an equilateral triangle is equal to four times the square of its altitude."]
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
  ],
  coordinate: [
    ["distance", "Find the distance between the points A(2, 3) and B(4, 1)."],
    ["distance-k", "The distance between points A(1, 15) and B(k, 7) is 10 units. Find k."],
    ["midpoint", "Find the coordinates of the midpoint of seg joining A(22, 20) and B(0, 16)."],
    ["section", "Find the coordinates of point P which divides seg AB in the ratio 2 : 3, where A(−2, 5) and B(8, −10)."],
    ["ratio", "In what ratio does point P(−1, 6) divide the seg joining A(−3, 10) and B(6, −8)?"],
    ["axis-ratio", "Find the ratio in which the X-axis divides the segment joining A(1, −5) and B(−4, 5)."],
    ["equal-parts", "Find the coordinates of the points of trisection of seg AB, where A(2, −2) and B(−7, 4)."],
    ["centroid", "Find the coordinates of the centroid of ΔABC whose vertices are A(−7, 6), B(2, −2) and C(8, 5)."],
    ["centroid-k", "The origin is the centroid of ΔABC with vertices A(h, −6), B(2, 3) and C(4, k). Find h and k."],
    ["medians", "Find the lengths of the medians of a triangle whose vertices are A(−1, 1), B(5, −3) and C(3, 5)."],
    ["equidistant", "Find a point on X-axis which is equidistant from A(−3, 4) and B(1, −4)."],
    ["circumcentre", "Find the centre of the circle passing through the points A(6, −6), B(3, −7) and C(3, 3). Also find its radius."],
    ["slope", "Find the slope of the line passing through the points A(2, 3) and B(4, 7)."],
    ["slope-angle", "Find the slope of the line which makes an angle of 45° with the positive X-axis."],
    ["parallel-lines", "Show that line AB is parallel to line CD, where A(1, 1), B(3, 3), C(2, 5) and D(4, 7)."],
    ["slope-k", "Find k, if the slope of the line passing through the points A(k, 2) and B(4, 5) is 3/2."],
    ["collinear", "Determine whether the points A(1, −3), B(2, −5) and C(−4, 7) are collinear."],
    ["triangle-type", "Show that the points P(−2, 2), Q(2, 2) and R(2, 7) are the vertices of a right angled triangle."],
    ["quad-type", "Show that points P(2, −2), Q(7, 3), R(11, −1) and S(6, −6) are vertices of a parallelogram."],
    ["fourth-vertex", "If A(−7, 6), B(2, −2) and C(8, 5) are the vertices of a parallelogram ABCD, find the coordinates of D."]
  ]
};
if (typeof module === "object" && module.exports) module.exports = PRESETS;
else g.SolvePresets = PRESETS;
})(typeof window !== "undefined" ? window : globalThis);
