/* Questions of each chapter as they are written in books and exams. Each must give exactly these answers,
   or be refused (never solved wrongly). */
const R = require("../js/solve/read.js"), K = require("../js/solve/core.js");
for (const f of ["circle", "similarity", "pythagoras", "coordinate", "proof", "theorem", "read-circle", "read-similarity", "read-pythagoras", "read-coordinate", "read-proof"]) require(`../js/solve/${f}.js`);
const ok = [
  /* theorems, multiple choice and the rest of the chapter */
  ["Identify, with reason, which of the following are Pythagorean triplets. (1) (3, 5, 4) (2) (4, 9, 12) (3) (5, 12, 13) (4) (24, 70, 74) (5) (10, 24, 27) (6) (11, 60, 61)", "(1) (3, 5, 4): a Pythagorean triplet|(2) (4, 9, 12): not a Pythagorean triplet|(4) (24, 70, 74): a Pythagorean triplet|(5) (10, 24, 27): not|(6) (11, 60, 61): a Pythagorean triplet"],
  ["In a right angled triangle, if the sum of the squares of the sides making the right angle is 169, what is the length of the hypotenuse? (A) 15 (B) 13 (C) 5 (D) 12", "AC = 13 units|Correct option: (B) 13"],
  ["In ΔABC, AB = 6√3 cm, AC = 12 cm and BC = 6 cm. Find the measure of ∠A.", "∠A = 30°"],
  ["Find the height of an equilateral triangle having side 2a.", "AD = √3 a"],
  ["In a trapezium ABCD, seg AB ∥ seg DC, seg BD ⊥ seg AD and seg AC ⊥ seg BC. If AD = 15, BC = 15 and AB = 25, find A(□ABCD).", "A(□ABCD) = 192 sq. units"],
  ["State and prove Pythagoras theorem.", "AC² = AB² + BC²"],
  ["State and prove the converse of Pythagoras theorem.", "∠ABC = 90°"],
  ["State and prove Apollonius theorem.", "AB² + AC² = 2AM² + 2BM²"],
  ["In a right angled triangle, if the altitude is drawn to the hypotenuse, prove that the two triangles formed are similar to the original triangle and to each other.", "ΔADB ~ ΔABC|ΔBDC ~ ΔABC|ΔADB ~ ΔBDC"],
  ["Prove the theorem of geometric mean.", "BD² = AD × DC"],
  ["State and prove the 30°-60°-90° triangle theorem.", "AB = ½ AC|BC = (√3/2) AC"],
  ["State and prove the 45°-45°-90° triangle theorem.", "AB = BC = (1/√2) AC"],
  ["Prove that three times the square of the side of an equilateral triangle is equal to four times the square of its altitude.", "3AB² = 4AD²"],
  ["Find the diagonal of a rectangle whose area is 192 sq. cm and length is 16 cm.", "AC = 20 cm"],
  ["Find the diagonal of a rectangle whose length is 16 cm and area is 192 sq.cm.", "AC = 20 cm"],
  ["A side of an isosceles right angled triangle is x. Find its hypotenuse.", "AC = √2 x"],
  ["Find the diagonal of a square of side 3x.", "AC = 3√2 x"],
  ["Find the altitude of an equilateral triangle having side 5a.", "AD = 5√3 a/2"],
  ["Out of the following which is the Pythagorean triplet? (A) (1,5,10) (B) (3,4,5) (C) (2,2,2) (D) (5,5,2)", "(B) (3,4,5)"],
  ["Out of the dates given below which date constitutes a Pythagorean triplet? (A) 15/08/17 (B) 16/08/16 (C) 3/5/17 (D) 4/9/15", "(A) 15/08/17"],
  ["In a right angled triangle, if sum of the squares of the sides making right angle is 169 then what is the length of the hypotenuse?", "AC = 13 units"],
  ["If a, b, c are sides of a triangle and a² + b² = c², name the type of triangle. (A) Obtuse angled triangle (B) Acute angled triangle (C) Right angled triangle (D) Equilateral triangle", "right angled triangle|Correct option: (C) Right angled triangle"],
  ["Find perimeter of a square if its diagonal is 10√2 cm. (A) 10 cm (B) 40√2 cm (C) 20 cm (D) 40 cm", "Correct option: (D) 40 cm"],
  ["Altitude on the hypotenuse of a right angled triangle divides it in two parts of lengths 4 cm and 9 cm. Find the length of the altitude. (A) 9 cm (B) 4 cm (C) 6 cm (D) 2√6 cm", "Correct option: (C) 6 cm"],
  ["Height and base of a right angled triangle are 24 cm and 18 cm find the length of its hypotenuse (A) 24 cm (B) 30 cm (C) 15 cm (D) 18 cm", "Correct option: (B) 30 cm"],
  ["In Δ ABC, AB = 6√3 cm, AC = 12 cm, BC = 6 cm. Find measure of ∠A. (A) 30° (B) 60° (C) 90° (D) 45°", "∠A = 30°|Correct option: (A) 30°"],
  ["Height and base of a right angled triangle are 24 cm and 18 cm find the length of its hypotenuse (A) 24 cm (B) 31 cm (C) 15 cm (D) 18 cm", "None of the four options matches"],
  ["In ΔABC, AB = 5, BC = 5 and CA = 5. Find ∠B.", "∠B = 60°"],
  ["In ΔPQR, PQ = 5, QR = 5√2 and PR = 5. Find ∠Q.", "∠Q = 45°"],
  ["For finding AB and BC with the help of information given in the figure 2.20, complete following activity. AB = BC, ∠ABC = 90°, AC = √8", "AB = BC = 2 units"],
  ["In ΔPQR, ∠Q = 90°, PQ = QR and PR = 10. Find PQ and QR.", "PQ = QR = 5√2"],
  ["Prove that in a right angled triangle, the square of the hypotenuse is equal to the sum of the squares of the remaining two sides.", "AC² = AB² + BC²"],
  ["Prove Pythagoras theorem using similar triangles.", "AC² = AB² + BC²"],
  ["In a right angled triangle ABC, right angled at B, prove that AB² = AC² − BC².", "AB² = AC² − BC²"],
  ["Prove that in a triangle if the square of one side is equal to the sum of the squares of the remaining two sides, then the triangle is a right angled triangle.", "∠ABC = 90°"],
  ["In ΔPQR, M is the midpoint of side QR. Prove that PQ² + PR² = 2PM² + 2QM².", "PQ² + PR² = 2PM² + 2QM²"],
  ["In ΔPQR, ∠Q = 90°, seg QS ⊥ hypotenuse PR. Prove that QS² = PS × SR.", "QS² = PS × SR"],
  ["In ΔPQR, ∠PQR = 90°, seg QS ⊥ seg PR. Prove that ΔPSQ ~ ΔQSR.", "ΔPSQ ~ ΔQSR"],
  ["If the acute angles of a right angled triangle are 30° and 60°, prove that the side opposite 30° is half of the hypotenuse and the side opposite 60° is √3/2 times the hypotenuse.", "AB = ½ AC"],
  ["Prove that if the angles of a triangle are 45°, 45° and 90°, then each of the perpendicular sides is 1/√2 times the hypotenuse.", "AB = BC = (1/√2) AC"],
  ["In an equilateral triangle ABC, AD is an altitude. Prove that 3AB² = 4AD².", "3AB² = 4AD²"],
  /* Pythagoras theorem */
  ["Is (7, 24, 25) a Pythagorean triplet?", "Yes, (7, 24, 25) is a Pythagorean triplet."],
  ["Identify, with reason, whether (4, 9, 12) is a Pythagorean triplet.", "No, (4, 9, 12) is not a Pythagorean triplet."],
  ["In figure 2.17, ∠MNP = 90°, seg NQ ⊥ seg MP, MQ = 9, QP = 4, find NQ.", "NQ = 6 units"],
  ["In figure 2.18, ∠QPR = 90°, seg PM ⊥ seg QR and Q-M-R, PM = 10, QM = 8, find QR.", "MR = 12.5 units | QR = 20.5 units"],
  ["Find the side and perimeter of a square whose diagonal is 10 cm.", "AB = 5√2 cm ≈ 7.05 cm | Perimeter = 20√2 cm ≈ 28.2 cm"],
  ["In figure 2.21, ∠DFE = 90°, FG ⊥ ED, If GD = 8, FG = 12, find (1) EG (2) FD and (3) EF", "GE = 18 units | DF = 4√13 ≈ 14.42 units | FE = 6√13 ≈ 21.63 units"],
  ["Find the diagonal of a rectangle whose length is 35 cm and breadth is 12 cm.", "AC = 37 cm"],
  ["Walls of two buildings on either side of a street are parallel to each other. A ladder 5.8 m long is placed on the street such that its top just reaches the window of a building at the height of 4 m. On turning the ladder over to the other side of the street, its top touches the window of the other building at a height 4.2 m. Find the width of the street.", "Width of the street = 8.2 m"],
  ["In ΔPQR, point S is the midpoint of side QR. If PQ = 11, PR = 17, PS = 13, find QR.", "QR = 12 units"],
  ["In ΔABC, AB = 10, AC = 7, BC = 9, then find the length of the median drawn from point C to side AB.", "CM = 2√10 ≈ 6.32 units"],
  ["In ΔABC, point M is the midpoint of side BC. If AB² + AC² = 290 cm², AM = 8 cm, find BC.", "BC = 18 cm"],
  ["In ΔABC, seg AP is a median. If BC = 18, AB² + AC² = 260, find AP.", "AP = 7 units"],
  ["Altitude on the hypotenuse of a right angled triangle divides it in two parts of lengths 4 cm and 9 cm. Find the length of the altitude.", "BD = 6 cm"],
  ["Height and base of a right angled triangle are 24 cm and 18 cm find the length of its hypotenuse.", "AC = 30 cm"],
  ["Find perimeter of a square if its diagonal is 10√2 cm.", "AB = 10 cm | Perimeter = 40 cm"],
  ["Do sides 7 cm, 24 cm, 25 cm form a right angled triangle? Give reason.", "Yes, it is a right angled triangle, with ∠B = 90°."],
  ["Find the length of a diagonal of a rectangle having sides 11 cm and 60 cm.", "AC = 61 cm"],
  ["Find the length of the hypotenuse of a right angled triangle if remaining sides are 9 cm and 12 cm.", "AC = 15 cm"],
  ["In ΔPQR, PQ = √8, QR = √5, PR = √3. Is ΔPQR a right angled triangle? If yes, which angle is of 90°?", "Yes, it is a right angled triangle, with ∠R = 90°."],
  ["In ΔRST, ∠S = 90°, ∠T = 30°, RT = 12 cm then find RS and ST.", "TS = 6√3 cm ≈ 10.38 cm | SR = 6 cm"],
  ["Find the side and perimeter of an equilateral triangle whose altitude is √3 cm.", "Side = 2 cm | Perimeter = 6 cm"],
  ["Find the height of an equilateral triangle having side 8 cm.", "AD = 4√3 cm ≈ 6.92 cm"],
  ["In ΔPQR, ∠Q = 90°, PQ = 5, QR = 12, find PR.", "PR = 13 units"],
  ["In ΔABC, ∠B = 90°, ∠A = ∠C = 45°, AC = 5√2, find AB and BC.", "AB = BC = 5 units"],
  ["In ΔLMN, ∠L = 60°, ∠M = 90°, LN = 20 cm. Find LM and MN.", "NM = 10√3 cm ≈ 17.3 cm | ML = 10 cm"],
  ["A man walks 7 km towards east and then 24 km towards north. How far is he from the starting point?", "AC = 25 km"],
  ["A ladder 10 m long is placed against a wall. It reaches a window 8 m above the ground. Find the distance of its foot from the wall.", "BC = 6 m"],
  ["A ladder 25 m long reaches a window 24 m high on one side of a wall. How far is the foot of the ladder from the wall?", "BC = 7 m"],
  ["The diagonals of a rhombus are 16 cm and 30 cm. Find its side and perimeter.", "Side = 17 cm | Perimeter = 68 cm"],
  ["One of the diagonals of a rhombus is 12 cm and its side is 10 cm. Find the other diagonal and the area.", "BD = 16 cm | Area = 96 cm²"],
  ["In ΔABC, ∠ABC = 90°, AB = 6 cm and AC = 10 cm. Find BC.", "BC = 8 cm"],
  ["In right angled triangle ΔXYZ, ∠Y = 90°. XY = 9, YZ = 40. Find the hypotenuse.", "XZ = 41 units"],
  ["The length of the hypotenuse of a right angled triangle is 13 cm and one side is 5 cm. Find the other side.", "BC = 12 cm"],
  ["In ΔPQR, seg PM is a median, PM = 9 and PQ² + PR² = 290. Find QR.", "QR = 16 units"],
  ["Find the altitude of an equilateral triangle of side 10 cm.", "AD = 5√3 cm ≈ 8.65 cm"],
  ["In ΔABC, AB = 6 cm, BC = 8 cm, ∠B = 90°. Find AC.", "AC = 10 cm"],
  ["In ΔPQR, ∠Q = 90°, PQ = 5 and QR = 12. Find PR.", "PR = 13 units"],
  ["In ΔPQR, PQ = √8, QR = √5 and PR = √3. Is ΔPQR a right angled triangle? If yes, which angle is of 90°?", "Yes, it is a right angled triangle, with ∠R = 90°."],
  ["In ΔRST, ∠S = 90°, ∠T = 30° and RT = 12 cm. Find RS and ST.", "TS = 6√3 cm ≈ 10.38 cm | SR = 6 cm"],
  ["In ΔABC, ∠B = 90°, ∠A = 45° and AC = 5√2 cm. Find AB and BC.", "AB = BC = 5 cm"],
  ["In ΔMNP, ∠MNP = 90°, seg NQ ⊥ seg MP, MQ = 9 and QP = 4. Find NQ.", "NQ = 6 units"],
  ["In ΔDFE, ∠DFE = 90°, FG ⊥ ED, GD = 8 and FG = 12. Find EG, FD and EF.", "GE = 18 units | DF = 4√13 ≈ 14.42 units | FE = 6√13 ≈ 21.63 units"],
  ["In ΔPQR, point S is the midpoint of side QR. If PQ = 11, PR = 17 and PS = 13, find QR.", "QR = 12 units"],
  ["In ΔABC, seg AP is a median. If BC = 18 and AB² + AC² = 260, find AP.", "AP = 7 units"],
  ["A ladder 5.8 m long is placed in a street and its top reaches a window 4 m high on one side. It is turned to the other side of the street, with its foot at the same place, and reaches a window 4.2 m high. Find the width of the street.", "Width of the street = 8.2 m"],
  ["Pranali and Prasad started walking to the East and to the North respectively, from the same point and at the same speed. After 2 hours distance between them was 15√2 km. Find their speed per hour.", "Speed of each = 7.5 km per hour"],
  ["Two boys start from a point, walking east and north with the same speed. After 3 hours they are 12√2 km apart. Find the speed of each boy.", "Speed of each = 4 km per hour"],
  ["Two friends start from the same point, one walking east at 3 km/hr and the other north at 4 km/hr. Find the distance between them after 2 hours.", "AB = 10 km"],
  ["Two cars started from the same place, one towards north at a speed of 60 km per hour and the other towards east at 80 km per hour. How far apart are they after 3 hours?", "AB = 300 km"],
  ["Sum of the squares of adjacent sides of a parallelogram is 130 sq.cm and length of one of its diagonals is 14 cm. Find the length of the other diagonal.", "BD = 8 cm"],
  ["In parallelogram ABCD, AB² + AD² = 130 cm² and BD = 14 cm. Find AC.", "AC = 8 cm"],
  ["Adjacent sides of a parallelogram are 11 cm and 17 cm. If the length of one of its diagonals is 26 cm, find the length of the other diagonal.", "BD = 12 cm"],
  ["ΔABC is an equilateral triangle. Point P is on base BC such that PC = 1/3 BC. If AB = 6 cm, find AP.", "AP = 2√7 ≈ 5.29 cm"],
  ["△ABC is an equilateral triangle. P is a point on side BC such that BP = 2 cm. If AB = 6 cm, find AP.", "AP = 2√7 ≈ 5.29 cm"],
  ["ΔPQR is an equilateral triangle with side 12 cm. Point S is on side QR such that QS = ⅓ QR. Find PS.", "PS = 4√7 ≈ 10.58 cm"],
  ["In an isosceles triangle, length of the congruent sides is 13 cm and its base is 10 cm. Find the distance between the vertex opposite the base and the centroid.", "AG = 8 cm"],
  ["In an isosceles triangle ABC, AB = AC = 13 cm and BC = 10 cm. If G is the centroid, find AG.", "AG = 8 cm"],
  ["In ΔPQR, PQ = 17, PR = 17 and QR = 16. It is an isosceles triangle with centroid G. Find the distance of the centroid from the base.", "GD = 5 units"],
  ["7*. ΔABC is an equilateral triangle. Point P is on base BC such that PC = 1/3 BC, if AB = 6 cm find AP.", "AP = 2√7 ≈ 5.29 cm"],
  /* Circle */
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
,
  /* coordinate geometry */
  ["Find the distance between the points A(2, 3) and B(4, 1).", "d(A, B) = 2√2"],
  ["The distance between points A(1, 15) and B(k, 7) is 10 units. Find k.", "k = 7, k = −5"],
  ["Find the coordinates of the midpoint of seg joining A(22, 20) and B(0, 16).", "M(11, 18)"],
  ["Find the coordinates of point P which divides seg AB in the ratio 2 : 3, where A(−2, 5) and B(8, −10).", "P(2, −1)"],
  ["In what ratio does point P(−1, 6) divide the seg joining A(−3, 10) and B(6, −8)?", "AP : PB = 2 : 7"],
  ["Find the ratio in which the X-axis divides the segment joining A(1, −5) and B(−4, 5).", "AP : PB = 1 : 1 | P(−1.5, 0)"],
  ["Find the coordinates of the points of trisection of seg AB, where A(2, −2) and B(−7, 4).", "P(−1, 0) | Q(−4, 2)"],
  ["Find the coordinates of the centroid of ΔABC whose vertices are A(−7, 6), B(2, −2) and C(8, 5).", "G(1, 3)"],
  ["The origin is the centroid of ΔABC with vertices A(h, −6), B(2, 3) and C(4, k). Find h and k.", "h = −6 | k = 3"],
  ["Find the lengths of the medians of a triangle whose vertices are A(−1, 1), B(5, −3) and C(3, 5).", "AD = 5 | BE = 2√13 | CF = √37"],
  ["Find a point on X-axis which is equidistant from A(−3, 4) and B(1, −4).", "P(−1, 0)"],
  ["Find the centre of the circle passing through the points A(6, −6), B(3, −7) and C(3, 3). Also find its radius.", "O(3, −2) | r = 5"],
  ["Find the slope of the line passing through the points A(2, 3) and B(4, 7).", "slope of AB: 2"],
  ["Find the slope of the line which makes an angle of 45° with the positive X-axis.", "m: 1"],
  ["Show that line AB is parallel to line CD, where A(1, 1), B(3, 3), C(2, 5) and D(4, 7).", "Yes, line AB is parallel to line CD."],
  ["Find k, if the slope of the line passing through the points A(k, 2) and B(4, 5) is 3/2.", "k = 2"],
  ["Determine whether the points A(1, −3), B(2, −5) and C(−4, 7) are collinear.", "The points A, B and C are collinear."],
  ["Show that the points P(−2, 2), Q(2, 2) and R(2, 7) are the vertices of a right angled triangle.", "ΔPQR is a right angled triangle."],
  ["Show that points P(2, −2), Q(7, 3), R(11, −1) and S(6, −6) are vertices of a parallelogram.", "□PQRS is a parallelogram."],
  ["If A(−7, 6), B(2, −2) and C(8, 5) are the vertices of a parallelogram ABCD, find the coordinates of D.", "D(−1, 13)"],
  ["Find the distance between the following points: R(0, −3), S(0, 5/2).", "d(R, S) = 5.5"],
  ["Find the distance of point P(3, 4) from the origin.", "d(P, O) = 5"],
  ["M is the midpoint of seg AB. If A(3, 5) and B(7, 9), find M.", "M(5, 7)"],
  ["A(3, 5) and B(7, 9) are end points of a diameter of a circle with centre C. Find C.", "C(5, 7)"],
  ["Find the coordinates of the other end of the diameter if one end is A(2, 3) and the centre is P(−2, 5).", "B(−6, 7)"],
  ["Point A divides seg PQ in the ratio 2 : 3, where P(−2, 5) and Q(8, −10). Find A.", "A(2, −1)"],
  ["Find the point which divides the join of B(8, −10) and A(−2, 5) in the ratio 2 : 3.", "P(4, −4)"],
  ["Find the point P which divides seg BA in the ratio 2 : 3, where A(−2, 5) and B(8, −10).", "P(4, −4)"],
  ["In what ratio does the point P(2, −1) divide the segment joining B(8, −10) and A(−2, 5)?", "BP : PA = 3 : 2"],
  ["If point P(4, 6) lies on seg AB with A(2, 3) and B(8, 12), find AP : PB.", "AP : PB = 1 : 2"],
  ["If the points (k, −1), (2, 1) and (4, 5) are collinear, find k.", "k = 1"],
  ["Find x if the distance between the points (x, 2) and (3, 4) is 8.", "x = 3 + 2√15, x = 3 − 2√15"],
  ["Which point on the X axis is equidistant from (2, −5) and (−2, 9)?", "P(−7, 0)"],
  ["Show that the points A(1, 2), B(1, 6) and C(1 + 2√3, 4) are vertices of an equilateral triangle.", "ΔABC is an equilateral triangle."],
  ["A(5, 4), B(−3, −2) and C(1, −8) are the vertices of ΔABC. Find the length of median AD.", "AD = 3√13"],
  /* textbook proofs */
  ["Prove that the sum of the squares of the diagonals of a parallelogram is equal to the sum of the squares of its sides.", "AC² + BD² = AB² + BC² + CD² + AD²"],
  ["In ΔABC, ∠BAC = 90°, seg BL and seg CM are medians of ΔABC. Prove that 4(BL² + CM²) = 5BC².", "4(BL² + CM²) = 5BC²"],
  ["In ΔABC, seg AD ⊥ seg BC and DB = 3CD. Prove that 2AB² = 2AC² + BC².", "2AB² = 2AC² + BC²"],
  ["ΔPQR is an equilateral triangle. Point S is on seg QR such that QS = 1/3 QR. Prove that 9PS² = 7PQ².", "9PS² = 7PQ²"],
  ["In ΔPQR, ∠PRQ = 90° and M is the midpoint of side QR. Prove that PQ² = 4PM² − 3PR².", "PQ² = 4PM² − 3PR²"],
  ["In ΔPQR, seg PS is a median and seg PT ⊥ seg QR. Prove that PR² = PS² + QR × ST + (QR/2)² and PQ² = PS² − QR × ST + (QR/2)².", "PR² = PS² + QR × ST + (QR/2)² | PQ² = PS² − QR × ST + (QR/2)²"],
  ["Point T is in the interior of rectangle PQRS. Prove that TS² + TQ² = TP² + TR².", "TS² + TQ² = TP² + TR²"],
  ["In figure 2.22, M is the midpoint of QR. ∠PRQ = 90°. Prove that PQ² = 4PM² – 3PR².", "PQ² = 4PM² − 3PR²"],
  ["In the figure M-Q-S-R-N, PQ = PR = QR = a and MQ = RN = a. Prove that PM = PN = √3 a.", "PM = PN = √3 a"],
  ["Prove that the sum of the squares of the diagonals of a parallelogram is equd 1 to the sum of the squares of its sides.", "AC² + BD² = AB² + BC² + CD² + AD²"],
  ["Prove that the sum of the squares of the sides of a rhombus is equal to the sum of the squares of its diagonals.", "AC² + BD² = AB² + BC² + CD² + AD²"],
  ["ABCD is a parallelogram. Prove that AC² + BD² = 2(AB² + BC²).", "AC² + BD² = 2(AB² + BC²)"],
  ["In ΔABC, ∠BAC = 90° seg BL and seg CM are medians of ΔABC. Then prove that: 4(BL² + CM²) = 5 BC²", "4(BL² + CM²) = 5 BC²"],
  ["In ΔPQR, seg QL and seg RM are medians, ∠QPR = 90°. Prove that 5QR² = 4(QL² + RM²).", "5QR² = 4(QL² + RM²)"],
  ["In ΔABC, seg AD ⊥ seg BC DB = 3CD. Prove that : 2AB² = 2AC² + BC²", "2AB² = 2AC² + BC²"],
  ["In ΔXYZ, seg XW ⊥ seg YZ and YW = 3ZW. Show that 2XY² = 2XZ² + YZ².", "2XY² = 2XZ² + YZ²"],
  ["In the figure 2.35, ΔPQR is an equilateral triangle. Point S is on seg QR such that QS = 1/3 QR. Prove that : 9PS² = 7PQ²", "9PS² = 7PQ²"],
  ["In the given figure seg PS is the median of ΔPQR and PT ⊥ QR. Prove that, (1) PR² = PS² + QR × ST + (QR/2)² (ii) PQ² = PS² − QR × ST + (QR/2)²", "PR² = PS² + QR × ST + (QR/2)² | PQ² = PS² − QR × ST + (QR/2)²"],
  ["In the figure, point T is in the interior of rectangle PQRS. Prove that, TS² + TQ² = TP² + TR². (As shown in the figure, draw seg AB ∥ side SR and A-T-B)", "TS² + TQ² = TP² + TR²"]
];
/* these must NOT be solved */
const no = [
  "State and prove Pythagoras theorem. Hence find AC if AB = 3 and BC = 4.",
  "Prove the converse of Apollonius theorem.",
  "In ΔABC, ∠B = 90°. Prove that AB² = AC² + BC².",
  "In ΔABC, ∠B = 90°, seg BD ⊥ seg AC. Prove that ΔABD ~ ΔABC.",
  "Using Pythagoras theorem, prove that 4(BL² + CM²) = 5BC².",
  "In trapezium ABCD, seg AB ∥ seg DC, seg BD ⊥ seg AD, seg AC ⊥ seg BC. If AD = 15, BC = 14 and AB = 25, find A(□ABCD).",
  "In ΔABC, AB = 5, BC = 6, AC = 7. Find ∠A.",
  "Find the diagonal of a rectangle whose area is 192 sq. cm, length is 16 cm and breadth is 10 cm.",
  "Find the area of an equilateral triangle having side 2a.",
  "Which of these is a Pythagorean triplet? (A) (1,2,3) (B) (3,4,5) (C) (5,12,13) (D) (2,3,4)",
  "Show that the point (0, 9) is equidistant from the points (−4, 1) and (4, 1).",
  "Is the point (0, 9) equidistant from the points (−4, 1) and (4, 1)?",
  "Show that (0, 4) is the centre of the circle passing through (−4, 1) and (4, 1).",
  "Find the radius of the circle passing through (−4, 1) and (4, 1).",
  "A circle passes through the points (2, 3) and (4, 5). Find the radius.",
  "The centre of a circle is (3, −2). It passes through A(6, −6) and B(3, −7). Find the radius.",
  "P(2, −1) divides seg AB with A(−2, 5) and B(8, −10). Find the ratio PB : PA.",
  "Point P divides seg AB such that PB : PA = 2 : 3, where A(−2, 5) and B(8, −10). Find P.",
  "Point P(3, 3) divides seg AB. If A(1, 1) and B(9, 9), then find AP : AB.",
  "Point P divides seg AB with A(2, 3), B(8, 9) such that AP : AB = 1 : 3. Find P.",
  "Point P is on seg AB such that AP = 2 PB, where A(1, 2) and B(7, 8). Find P.",
  "Find the area of the triangle with vertices A(0, 0), B(4, 0) and C(0, 3).",
  "What is the slope of a line perpendicular to the line joining A(1, 2) and B(3, 8)?",
  "Find the distance of the point P(3, 4) from the X-axis.",
  "Find the points on the X-axis which are at a distance of 5 units from A(3, 4).",
  "Find the distance between the centroid and the origin of the triangle with vertices A(3, 3), B(6, 0) and C(0, 0).",
  "ΔABC is an equilateral triangle. Point P is on base BC such that PC = 1/3 BC. If AB = 6 cm, find AP and the area of ΔABC.",
  "In an isosceles triangle the equal sides are 13 cm and the base is 10 cm. Find the distance between the centroid and the circumcentre.",
  "Pranali and Prasad started walking to the East and to the North respectively, at different speeds. After 2 hours distance between them was 10 km. Find their speed per hour.",
  "ΔABC is an equilateral triangle. Point P is on BC produced such that PC = 1/3 BC. If AB = 6 cm, find AP.",
  "Two boys start from a point, one walking east and the other south with the same speed. After 3 hours they are 12 km apart. Find the speed of each.",
  "Sum of the squares of adjacent sides of a parallelogram is 130 sq.cm and length of one of its diagonals is 14 cm. Find the area of the parallelogram.",
  "In an isosceles triangle, the base is 13 cm and each of the equal sides is 6 cm. Find the distance between the vertex opposite the base and the centroid.",
  "In ΔABC, AB = 6 cm, BC = 8 cm. Find AC.",
  "In ΔABC, ∠B = 90°, AB = 6 cm, BC = 8 cm. Find the area of the triangle.",
  "In ΔABC, ∠B = 90°, AB = 6 cm, BC = 8 cm. Find AC and ∠A.",
  "In ΔABC, ∠B = 90°, AB = 6 cm, BC = 8 cm. Find AC and the median BM.",
  "In ΔABC, ∠B = 90°, AB = 10 cm, AC = 6 cm. Find BC.",
  "A man walks 10 m south and then 24 m west. How far is he from the starting point?",
  "A ladder 10 m long makes an angle of 60° with the ground. Find the height it reaches.",
  /* proofs: statements that are not true, and proofs that are not covered */
  "In ΔABC, ∠BAC = 90°, seg BL and seg CM are medians. Prove that 4(BL² + CM²) = 3BC².",
  "In ΔABC, seg AD ⊥ seg BC and DB = 3CD. Prove that AB² = 2AC² + BC².",
  "ΔPQR is an equilateral triangle. S is on QR with QS = 1/3 QR. Prove that 9PS² = 8PQ².",
  "M is the midpoint of side QR and ∠PRQ = 90°. Prove that PQ² = 3PM² − 4PR².",
  "Point T is inside rectangle PQRS. Prove that TS² + TP² = TQ² + TR².",
  "Prove that the sum of the squares of the diagonals of a parallelogram is twice the sum of the squares of its sides.",
  "Prove that the sum of the squares of the diagonals of a parallelogram is equal to the sum of the squares of its diagonals.",
  "From the information given in the figure 2.31, prove that PM = PN = √3 × a.",
  "M-Q-R-N, PQ = PR = QR = MQ = RN = a. Prove that PM = PN = 2a.",
  "Prove that the diagonals of a parallelogram bisect each other.",
  "In ΔABC, seg AD ⊥ seg BC, DB = 3CD and CD = 4. Find BC.",
  "Find the side of a rhombus whose diagonals are 16 cm and 30 cm and one angle is 60°.",
  "In ΔPQR, ∠Q = 90°, PQ = 5, QR = 12, PR = 14. Find PR.",
  "In ΔMNP, ∠N = 90°, seg NQ ⊥ seg MP, MQ = 9, find NQ.",
  "A ladder 5.8 m long is placed in a street and reaches a window at a height of 4 m. It is turned to the other side of the street. Find the width of the street.",
  "In ΔABC, AB = 5, AC = 6, AM is a median. Find BC.",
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
  "From point P, tangents PA and PB are drawn to a circle of radius 6 cm with OP = 12 cm. Find ∠AOB.",
  "PA and PB are tangents. If ∠APB = 80°, find ∠AOB."
];
function SIMILAR_CASES() {
  const q1 = "In figure 1.55, ∠ABC=75°, ∠EDC=75° state which two triangles are similar and by which test? Also write the similarity of these two triangles by a proper one to one correspondence.";
  const q2 = "Are the triangles in figure 1.56 similar? If yes, by which test?";
  return [
    ["1. " + q1, [ONE, TWO], "ΔABC ~ ΔEDC; AA test; A ↔ E, B ↔ D, C ↔ C"],
    [q1.replace("figure 1.55", "figurel.55"), [ONE, TWO], "ΔABC ~ ΔEDC"],
    ["2. " + q2, [ONE, TWO], "ΔPQR ~ ΔLMN; SSS test; P ↔ L, Q ↔ M, R ↔ N"],
    [q2.replace("figure 1.56 ", "the figure "), [TWO], "ΔPQR ~ ΔLMN; SSS test"],
    /* refused: no figure, the wrong figure number, two figures and no number, or words that disagree with the figure */
    [q2, [], null], [q2.replace("1.56", "1.57"), [ONE, TWO], null], ["Are the triangles in the figure similar?", [ONE, TWO], null],
    [q2 + " ∠PQR = 40°", [ONE, TWO], null], [q1.replace("∠ABC=75°", "∠ABC=65°"), [ONE, TWO], null],
    ["In figure 1.55, is ΔABC similar to ΔEDC? Find AB.", [ONE, TWO], null]
  ];
}
const SIMILAR = [
  ["In the figure, D is on side AC and E is on side BC. ∠ABC = 75° and ∠EDC = 75°. Which two triangles are similar, and by which test?"],
  ["In ΔPQR and ΔLMN, PQ = 6, QR = 8, PR = 10, LM = 3, MN = 4 and LN = 5. Are the two triangles similar? By which test?"],
  ["From the information given in the figure 2.31, prove that PM = PN = √3 × a."]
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
for (const [id, q, figures] of ready) {
  const r = R.read(q, figures);
  if (r.status !== "ok" || r.id !== id || !ok.concat(SIMILAR).some(c => c[0] === q)) { bad++; console.log("FAIL ready problem:", id, r.status, r.id, q); }
}
/* similarity, with the diagrams as they are read from a photo of the textbook page */
const figure = (no, points, lines, lengths = [], angles = [], right = []) => ({ no, points, lines, lengths, angles, right });
const ONE = figure("1.55", { D: [334, 207], A: [0, 0], C: [514, 319], B: [52, 484], E: [276, 404] }, [["A", "D", "C"], ["B", "E", "C"], ["A", "B"], ["E", "D"]], [], [["B", "A", "C", 75], ["D", "C", "E", 75]]);
const TWO = figure("1.56", { P: [0, 0], R: [493, 374], Q: [-17, 358], M: [628, 381], N: [866, 393], L: [630, 206] }, [["P", "R"], ["Q", "R"], ["Q", "P"], ["L", "N"], ["M", "N"], ["M", "L"]],
  [["Q", "P", 6, "6"], ["Q", "R", 8, "8"], ["P", "R", 10, "10"], ["M", "L", 3, "3"], ["M", "N", 4, "4"], ["L", "N", 5, "5"]]);
for (const [q, figures, want] of SIMILAR_CASES()) {
  const r = R.read(q, figures);
  const got = r.status === "ok" ? K.run(r.id, r.values) : null, text = got ? (got.lesson ? got.lesson.answers.join(" | ") : got.error) : r.status;
  if (want === null ? got && got.lesson : !want.split(";").every(w => text.includes(w.trim()))) { bad++; console.log("SIMILARITY:", q, "\n   got", text, "\n   want", want); }
  /* the diagram it says it used is the one the question names, for the screen to show */
  if (r.status === "ok" && r.id === "similar-figure") {
    const named = figures.findIndex(f => /1\.5[56]/.test(q) && q.includes(f.no)), expect = named < 0 ? 0 : named;
    if (r.figure !== expect) { bad++; console.log("SIMILARITY figure:", q, "took", r.figure, "want", expect); }
  }
}
/* a proof that needs its figure: with the diagram read from the textbook page it is proved; a figure
   drawn to other proportions is not */
const apexAt = m => figure("2.31", { M: [m, 40], Q: [215, 43], S: [306, 47], R: [397, 52], N: [586, 62], P: [303, 194] }, [["M", "Q", "S", "R", "N"], ["P", "N"], ["M", "P"], ["Q", "P"], ["P", "R"], ["P", "S"]]);
const apexQ = "8. From the information given in the figure 2.31, prove that PM=PN= √3 × a";
const proved = R.read(apexQ, [apexAt(36)]);
if (proved.status !== "ok" || proved.id !== "proof-apex" || proved.figure !== 0) { bad++; console.log("PROOF figure:", proved.status, proved.message); }
if (R.read(apexQ, [apexAt(-150)]).status === "ok") { bad++; console.log("PROOF figure of other proportions was accepted"); }
for (const t of K.TYPES) if (!ready.some(([id]) => id === t.id)) { bad++; console.log("FAIL no ready problem for", t.id); }
console.log(ok.length, "to solve,", no.length, "to refuse,", bad, "problems");
process.exit(bad ? 1 : 0);
