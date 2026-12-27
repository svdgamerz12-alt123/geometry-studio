/* How the lines of a photographed page are shared out between its questions: a question keeps its own
   parts (a), (b), (c); a heading is not a question; options stay with their question. */
const fs = require("fs"), path = require("path"), P = require("../js/photo.js"), R = require("../js/solve/read.js"), K = require("../js/solve/core.js");
for (const f of ["circle", "circle2", "theorem-circle", "similarity", "pythagoras", "coordinate", "proof", "theorem", "theorem-sim", "proof-sim", "proof-circle", "area", "ratio", "trig", "trig-heights", "trig-more", "read-circle", "read-circle2", "read-similarity", "read-area", "read-ratio", "read-pythagoras", "read-coordinate", "read-proof", "read-proof-circle", "read-trig", "mensuration", "mensuration-more", "extra", "word", "read-mensuration", "read-mensuration-more", "read-extra", "read-word"]) require(`../js/solve/${f}.js`);
const judge = t => { const r = R.whole(t); return r.status === "ok" ? r.id : ""; };
/* each page: its lines, and how each question found on it must begin and end */
const PAGES = [
  ["a board question with parts, read as on a phone",
    ["Q. 5. Solve the following subquestions : (Any one)", "(1) In the figure, AB || CD || EF. If AB=6 cm, EF = 10 cm, BD=4 cm and DE=y cm", "then find the value of y by answering the following :", "(a) Show that ADFE ~ ADAB.", "(b) Write the ratio of the corresponding sides of ΔDFE and ADAB.", "(c) Hence, find the value of y.",
      "(11) As shown in the figure, a cone is placed inside a cylinder. The cone touches the base", "and the top surface of the cylinder.", "(a) Find the ratio of the volume of the cylinder to the volume of the cone.", "(b) Find the slant height of the cone in terms of ‘r’.", "(c) Find the ratio of the curved surface area of the cylinder to that of the cone."],
    [["(i) In the figure", "(c) Hence, find the value of y."], ["(ii) As shown", "to that of the cone."]]],
  ["the second number read rightly", ["(1) In ΔABC, seg DE || side BC. Answer the following.", "(a) Find AD.", "(b) Find AE.", "(ii) In a circle with centre O, chord AB = 6 cm.", "(a) Find OM.", "(b) Find the radius."], [["(i) In ΔABC", "(b) Find AE."], ["(ii) In a circle", "(b) Find the radius."]]],
  ["the page begins inside a question", ["(b) Find the radius.", "(c) Find the area of the circle.", "(ii) In ΔPQR, PQ = 4 cm. Answer the following.", "(a) Find QR.", "(b) Find PR."], [["(b) Find the radius", "(b) Find the radius."], ["(c) Find the area", "circle."], ["(ii) In ΔPQR", "(b) Find PR."]], "loose"],
  ["textbook problem set", ["1. Four alternative answers for each of the following questions are given. Choose the correct alternative.", "(1) Two circles of radii 5.5 cm and 3.3 cm respectively touch each other. What is the", "distance between their centers ?", "(A) 4.4 cm (B) 8.8 cm (C) 2.2 cm (D) 8.8 or 2.2 cm", "(2) Two circles intersect each other such that each circle passes through the centre of", "the other. If the distance between their centres is 12, what is the radius of each circle ?", "(A) 6 cm (B) 12 cm (C) 24 cm (D) can't say"], [["(1) Two circles of radii", "2.2 cm"], ["(2) Two circles intersect", "can't say"]]],
  ["options one to a line", ["7. Find the slope of the line that makes an angle of 45° with the X-axis.", "(A) 1", "(B) 0", "(C) √3", "(D) 1/√3", "8. Find the slope of the line through A(2, 3) and B(4, 7)."], [["7. Find the slope", "(D) 1/√3"], ["8. Find", "B(4, 7)."]]],
  ["small letters used for options", ["3. Out of the dates given below which date constitutes a Pythagorean triplet ?", "(a) 15/08/17 (b) 16/08/16", "(c) 3/5/17 (d) 4/9/15", "4. In ΔABC, ∠B = 90°, AB = 3, BC = 4. Find AC."], [["3. Out of the dates", "(D) 4/9/15"], ["4. In ΔABC", "Find AC."]]],
  ["a textbook question with parts, between two others", ["4. In the figure, seg RM and seg RN are tangent segments of a circle with centre O.", "Prove that seg OR bisects ∠MRN as well as ∠MON.", "5. In the figure, line l touches the circle with centre O at point P. Q is the mid point", "of radius OP. RS is a chord through Q such that chords RS || line l. If RS = 12", "find the radius of the circle.", "6. In the figure, O is the centre of the circle and AB is a diameter.", "(1) Find ∠ACB.", "(2) Find AC if AB = 10 and BC = 6."], [["4. In the figure", "∠MON."], ["5. In the figure", "of the circle."], ["6. In the figure", "BC = 6."]]],
  ["one question alone with its parts", ["In the adjoining figure the radius of a circle with centre C is 6 cm, line AB is a tangent at A.", "Answer the following questions.", "(1) What is the measure of ∠CAB ? Why ?", "(2) What is the distance of point C from line AB ? Why ?", "(3) d(A,B) = 6 cm, find d(B,C).", "(4) What is the measure of ∠ABC ? Why ?"], "whole"],
  ["an order for several small questions", ["2. Find the distance between each of the following pairs of points.", "(1) A(2, 3), B(4, 1)", "(2) P(-5, 7), Q(-1, 3)", "3. Find the coordinates of the midpoint of the segment joining A(4, 6) and B(8, 2)."], [["Find the distance between", "B(4, 1)"], ["Find the distance between", "Q(-1, 3)"], ["3. Find", "B(8, 2)."]]],
  ["parts whose heading asks nothing", ["Q. 2 (B) Solve any four of the following sub-questions :", "(i) If sin θ = 7/25, find cos θ.", "(ii) Find the slope of the line through A(-3, 5) and B(4, -7).", "(iii) In ΔLMN, l = 5, m = 13, n = 12. State whether it is a right angled triangle or not."], [["(i) If sin", "cos θ."], ["(ii) Find", "B(4, -7)."], ["(iii) In ΔLMN", "or not."]]],
  ["activities", ["Q. 3. (A) Complete the following activities. (Any one)", "(i) In ΔPQR, ray PS is the bisector of ∠QPR. PQ = 8, PR = 6, QS = 4. Find SR.", "(ii) In a cyclic □ABCD, ∠A = 80°. Find ∠C."], [["(i) In ΔPQR", "Find SR."], ["(ii) In a cyclic", "Find ∠C."]]],
  ["Marathi", ["प्र. 5. खालील उपप्रश्न सोडवा. (कोणताही एक)", "(i) आकृतीमध्ये, AB || CD || EF. जर AB = 6 सेमी, EF = 10 सेमी, तर खालील प्रश्नांची उत्तरे द्या.", "(a) ΔDFE ~ ΔDAB दाखवा.", "(b) संगत बाजूंचे गुणोत्तर लिहा.", "(ii) एक शंकू वृत्तचितीत ठेवला आहे. खालील प्रश्नांची उत्तरे द्या.", "(a) घनफळांचे गुणोत्तर काढा.", "(b) शंकूची तिरकस उंची काढा."], [["(i) आकृतीमध्ये", "लिहा."], ["(ii) एक शंकू", "काढा."]]],
  ["constructions", ["Q. 4. Attempt any one of the following :", "(i) ΔPQR ~ ΔLTR. In ΔPQR, PQ = 4.2 cm, QR = 5.4 cm, PR = 4.8 cm.", "Construct ΔPQR and ΔLTR, such that PQ/LT = 3/4.", "(ii) Draw a circle of radius 3.4 cm. Draw a tangent at point P on it."], [["(i) ΔPQR", "3/4."], ["(ii) Draw a circle", "on it."]]],
  ["plain numbers, no parts", ["1. In ΔABC, ∠B = 90°, AB = 6, BC = 8. Find AC.", "2. Find the length of the diagonal of a square of side 10 cm.", "3. A ladder 13 m long reaches a window 12 m high. Find the distance of its foot from the wall."], [["1. In", "AC."], ["2. Find", "10 cm."], ["3. A ladder", "wall."]]],
  ["parts under a starred number", ["11*. In the figure, ΔABC, points D, E on sides AB, AC with DE || BC. AD = 2, DB = 3.", "(i) Find DE : BC.", "(ii) Find A(ΔADE) : A(ΔABC).", "12. Find the sum of the angles of a triangle with sides 3, 4, 5."], [["11*. In the figure", "A(ΔABC)."], ["12. Find", "3, 4, 5."]]]
];
let bad = 0, pages = 0;
const fail = (what, got) => { bad++; console.log("✗", what, "\n   ", (Array.isArray(got) ? got : [got]).map(g => JSON.stringify(g)).join("\n    ")); };
for (const [name, lines, want] of PAGES) for (const placed of [false, true]) {
  pages++;
  const input = placed ? lines.map((text, i) => ({ text, x0: /^\((?:[a-z]|\d+)\)/.test(text) ? 60 : 20, y0: i * 50, y1: i * 50 + 34 })) : lines;
  const got = P.questions(input, judge);
  if (want === "whole") { if (got.length > 1) fail(name + ": split up", got); else if (got.length && lines.some(l => !got[0].includes(P.tidy(l).slice(0, 12)))) fail(name + ": something is missing", got); continue; }
  if (got.length !== want.length) { fail(`${name}: ${got.length} questions instead of ${want.length}`, got); continue; }
  want.forEach(([a, z], i) => { if (!P.unnumber(got[i]).startsWith(P.unnumber(a)) || !got[i].endsWith(z)) fail(name, got[i]); });
}
/* questions with parts from the other test, laid out as a page prints them: they must stay whole, and be answered as before */
const asked = [...fs.readFileSync(path.join(__dirname, "solve-read.js"), "utf8").matchAll(/^  \["((?:[^"\\]|\\.)*)", "/gm)].map(m => JSON.parse('"' + m[1] + '"'));
let laid = 0;
asked.forEach((text, n) => {
  if (!/(?<=[\s:.–-])\((?:1|i|a)\)[\s\S]*\((?:2|ii|b)\)/.test(text)) return;
  const before = R.read(text); if (before.status !== "ok") return;
  const other = asked[(n * 7 + 3) % asked.length].replace(/\s*\((?:\d|[ivx]+|[a-dA-D])\)[\s\S]*$/, ""), lines = ("7. " + text).split(/\s+(?=\((?:\d|[ivx]{1,4}|[a-h])\)\s)/);
  const got = P.questions([...lines, "8. " + other], judge); laid++;
  const mine = got.slice(0, -1), says = t => { const r = R.read(P.unnumber(t)); return r.status === "ok" ? JSON.stringify([r.id, Object.assign({}, r.values, { tags: undefined })]) : r.status; };
  if (!got.length || (mine.length === 1 ? says(mine[0]) !== JSON.stringify([before.id, Object.assign({}, before.values, { tags: undefined })]) : mine.some(t => R.read(t).status !== "ok"))) fail("laid out as a page", [text, ...got]);
});
/* lines in any order, with any marks in front: every one is shared out without a crash, and no question is lost */
let seed = 11; const rnd = n => (seed = (seed * 48271) % 2147483647) % n, warned = console.warn; let crashed = 0; console.warn = (m, e) => { crashed++; if (crashed < 4) console.log("CRASH", e && e.stack.split("\n").slice(0, 2).join(" ")); };
const MARKS = ["", "", "1. ", "2) ", "(1) ", "(2) ", "(i) ", "(ii) ", "(a) ", "(b) ", "(A) ", "Q. 3 ", "Q.4. ", "+. ", "*. ", "|. ", "(l) ", "(|) ", "JI. ", "* 5. ", "iv) ", "8*. ", "(111) ", "d) ", ". ", "a. "];
for (let n = 0; n < 4000; n++) {
  const lines = Array.from({ length: 1 + rnd(9) }, () => MARKS[rnd(MARKS.length)] + asked[rnd(asked.length)].slice(0, 20 + rnd(90)));
  const placed = rnd(2) ? lines : lines.map((text, i) => ({ text, x0: 100 + rnd(3) * 40, x1: 900, y0: 60 * i + rnd(30), y1: 60 * i + 40 }));
  const got = P.questions(placed, rnd(3) ? judge : undefined);
  if (!Array.isArray(got) || got.some(t => typeof t !== "string" || !t.trim())) fail("odd page", lines);
}
console.warn = warned; bad += crashed;
console.log(`${pages} pages and ${laid} questions with parts shared out, ${bad} problems.`);
process.exit(bad ? 1 : 0);
