/* Throws scrambled and broken questions at the reader. It must never crash, and anything it
   accepts must still build. Run with: node test/fuzz.js [tries] */
"use strict";
const { read } = require("../js/reader.js");
const { TYPES, run, defaults } = require("../js/constructions.js");
const { randomValues } = require("./random.js");

let seed = 7;
const rnd = n => (seed = (seed * 48271) % 2147483647) % n;
const pick = list => list[rnd(list.length)];
const bits = ["Construct", "Draw", "a circle", "of radius", "diameter", "with centre O", "point P", "tangents", "tangent", "from the centre",
  "at a distance", "without using the centre", "chord AB", "arc AB", "angle between", "ΔABC", "ΔPQR", "~", "similar", "in which", "such that",
  "AB =", "BC =", "CA =", "∠B =", "∠C =", "AB + AC =", "AB - AC =", "perimeter", "hypotenuse", "right angled at B", "incircle", "circumcircle",
  "equilateral", "isosceles", "perpendicular bisector", "bisect", "divide seg AB", "in the ratio", "3 : 5", "AB/PQ = 4/7", "sides", "and", ",", ".",
  "cm", "°", "0", "-3", "1", "4.5", "6", "7", "9", "60", "90", "120", "180", "200", "1000",
  "त्रिज्या", "स्पर्श रेषा", "त्रिकोण", "वर्तुळ", "வட்டம்", "தொடுகோடு", "త్రిభుజం", "ಅಂತರ್ವೃತ್ತ", "પરિમિતિ", "বিন্দু"];
/* real questions with pieces cut out, swapped or added */
const real = [];
for (const type of TYPES) for (let i = 0; i < 40; i++) { const out = run(type.id, i ? randomValues(type) : defaults(type)); if (!out.error) real.push(out.text); }

const tries = Number(process.argv[2] || 30000), seen = {};
let crashes = 0, broken = 0;
for (let i = 0; i < tries; i++) {
  let text;
  if (i % 2) text = Array.from({ length: 2 + rnd(16) }, () => pick(bits)).join(" ");
  else {
    const words = pick(real).split(" ");
    for (let k = rnd(3) + 1; k; k--) {
      const at = rnd(words.length), op = rnd(4);
      if (op === 0) words.splice(at, 1 + rnd(3));
      if (op === 1) words.splice(at, 0, pick(bits));
      if (op === 2) words[at] = pick(bits);
      if (op === 3) words.push(...pick(real).split(" ").slice(0, rnd(8)));
    }
    text = words.join(" ");
  }
  try {
    const got = read(text);
    seen[got.status] = (seen[got.status] || 0) + 1;
    if (got.status === "ok" && run(got.type, got.values).error) { if (broken++ < 5) console.log("ACCEPTED BUT CANNOT BUILD:", text); }
    if (got.status !== "ok" && !got.message) { if (broken++ < 5) console.log("NO MESSAGE:", text); }
  } catch (e) { if (crashes++ < 5) console.log("CRASH:", text, "\n     ", e.message); }
}
console.log(`${tries} scrambled questions: ${crashes} crashes, ${broken} bad answers.`, JSON.stringify(seen));
process.exit(crashes || broken ? 1 : 0);
