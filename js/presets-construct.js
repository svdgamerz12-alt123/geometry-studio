/* More ready constructions, worded as they are asked in papers. Each is read by the same reader as a
   typed question (test/questions.js checks that every one is drawn). */
(function (g) {
"use strict";
const MORE = [
  "Draw a circle of radius 3.5 cm. Draw tangents to it at two points which subtend an angle of 120° at the centre.",
  "Draw a circle of radius 4 cm and draw two tangents to it which are perpendicular to each other.",
  "Draw a circle of diameter 8 cm and construct tangents to it from a point 3 cm outside the circle.",
  "Construct an equilateral triangle of side 6 cm and draw its circumcircle.",
  "Construct a right angled triangle whose perpendicular sides are 6 cm and 8 cm, and draw its incircle.",
  "Draw a tangent at any point P on a circle of radius 3.2 cm without using its centre.",
  "Draw a circle with centre P and radius 3 cm. Draw a diameter and construct tangents at its end points.",
  "Draw a circle of radius 4 cm. Draw a chord of length 6 cm and construct tangents at its end points.",
  "Construct ΔPQR with PQ = 6 cm, ∠Q = 90° and QR = 8 cm, and draw its circumcircle.",
  "Draw two tangents to a circle of radius 3 cm such that the angle between them is 60°.",
  "Construct an isosceles triangle ABC with base BC = 6 cm and AB = AC = 5 cm. Draw its incircle.",
  "Construct ΔLMN with LM = 6 cm, MN = 7 cm, LN = 5 cm. Then construct ΔPQR such that ΔPQR ~ ΔLMN and PQ : LM = 3 : 4.",
  "Draw an equilateral triangle ABC with side 5 cm and construct its incircle.",
  "Draw a circle of radius 3.4 cm and take a point P on it. Draw a tangent to the circle at point P using the centre.",
  "Draw a circle of radius 3 cm. Take a point P at a distance of 5 cm from the centre and draw a tangent from P to the circle.",
  "Construct ΔABC with BC = 6 cm, ∠B = 45° and ∠C = 60°, and draw its circumcircle."
];
if (typeof module === "object" && module.exports) module.exports = MORE;
else g.ConstructPresets = MORE;
})(typeof window !== "undefined" ? window : globalThis);
