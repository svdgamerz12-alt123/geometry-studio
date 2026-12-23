/* End to end: read a question, draw it, then measure the drawn points against what the question says.
   Run with: node test/meaning.js */
"use strict";
const { read } = require("../js/reader.js");
const { run } = require("../js/constructions.js");

const T1 = "In ΔABC, AB = 5.5 cm, BC = 6 cm, CA = 4.5 cm.";
const ASK = null;
/* [question, facts that must hold in the figure]  -  null means the app must ask instead of drawing */
const cases = [
  ["Draw a circle with centre M and radius 2.7 cm. Take a point P such that length of seg PM is 7.5 cm. Draw tangents to the circle from point P. Also, draw a circle that touches the original circle and both tangents.", ["PM=7.5", "MA=2.7", "MB=2.7", "∠MAP=90", "∠MBP=90"]],
  ["Draw a circle with radius 4.1 cm. Draw tangents to the circle from a point at a distance 7.3 cm from its centre.", ["OP=7.3", "OA=4.1", "OB=4.1", "∠OAP=90", "∠OBP=90", "OM=3.65"]],
  ["Draw a circle of diameter 6 cm. From point P at a distance of 7 cm from the centre draw two tangents.", ["OA=3", "OP=7", "∠OAP=90"]],
  ["Draw a circle of radius 3.5 cm. Draw tangents to it such that the angle between them is 70°.", ["∠APB=70", "OA=3.5", "∠OAP=90", "∠OBP=90"]],
  ["Draw a circle of radius 3 cm. Draw a chord AB of length 4.5 cm. Draw tangents to the circle at A and B.", ["OA=3", "OB=3", "AB=4.5"]],
  ["Draw a circle of radius 3 cm. Draw diameter MN. Draw tangents at M and N.", ["MN=6", "OM=3"]],
  ["Draw a circle of radius 3 cm. Arc AB measures 100°. Draw tangents at points A and B.", ["∠AOB=100", "OA=3"]],
  ["Construct ΔDEF with DE = 5 cm, EF = 6 cm and FD = 7 cm.", ["DE=5", "EF=6", "FD=7"]],
  ["Construct ΔKLM in which KL = 6 cm, ∠L = 50° and LM = 5.5 cm.", ["KL=6", "LM=5.5", "∠KLM=50"]],
  ["Construct ΔPQR in which QR = 6.5 cm, ∠Q = 40° and ∠R = 70°.", ["QR=6.5", "∠PQR=40", "∠PRQ=70"]],
  ["Construct ΔPQR in which PQ = 5 cm, ∠Q = 40° and ∠R = 70°.", ["PQ=5", "∠PQR=40", "∠PRQ=70"]],
  ["Construct ΔABC right angled at B with AC = 10 cm and BC = 6 cm.", ["AC=10", "BC=6", "∠ABC=90"]],
  ["Construct ΔABC right angled at A with BC = 10 cm, AB = 8 cm.", ["BC=10", "AB=8", "∠BAC=90"]],
  ["Construct ΔPQR in which QR = 5 cm, PR = 7 cm and ∠Q = 90°.", ["QR=5", "PR=7", "∠PQR=90"]],
  ["Construct ΔXYZ with YZ = 6 cm, ∠Y = 60°, XY + XZ = 9 cm.", ["YZ=6", "∠XYZ=60", "XY+XZ=9"]],
  ["Construct ΔXYZ with YZ = 6 cm, ∠Z = 60°, XY + XZ = 9 cm.", ["YZ=6", "∠XZY=60", "XY+XZ=9"]],
  ["Construct ΔXYZ with YZ = 6 cm, ∠Y = 45°, XZ - XY = 2 cm.", ["XZ-XY=2", "∠XYZ=45", "YZ=6"]],
  ["Construct ΔXYZ with YZ = 6 cm, ∠Y = 45°, XY - XZ = 2 cm.", ["XY-XZ=2", "∠XYZ=45", "YZ=6"]],
  ["Construct ΔXYZ with YZ = 6 cm, ∠Z = 45°, XZ - XY = 2 cm.", ["XZ-XY=2", "∠XZY=45", "YZ=6"]],
  ["Construct ΔXYZ with YZ = 6 cm, ∠Z = 45°, XY - XZ = 2 cm.", ["XY-XZ=2", "∠XZY=45", "YZ=6"]],
  ["Construct ΔPQR in which ∠Q = 70°, ∠R = 80° and PQ + QR + PR = 9.5 cm.", ["PQ+QR+PR=9.5", "∠PQR=70", "∠PRQ=80"]],
  ["Construct ΔPQR in which ∠R = 40°, ∠Q = 80° and perimeter 11 cm.", ["PQ+QR+PR=11", "∠PQR=80", "∠PRQ=40"]],
  ["Construct ΔPQR with perimeter 11 cm, ∠P = 70° and ∠Q = 50°.", ["PQ+QR+PR=11", "∠QPR=70", "∠PQR=50"]],
  ["Construct an equilateral triangle ABC of side 5 cm.", ["AB=5", "BC=5", "CA=5"]],
  ["Construct an isosceles triangle ABC with AB = AC = 6 cm and BC = 4 cm.", ["AB=6", "AC=6", "BC=4"]],
  ["Construct the circumcircle of ΔABC with AB = 6 cm, BC = 5 cm, CA = 4 cm.", ["AB=6", "BC=5", "CA=4", "OA-OB=0", "OB-OC=0"]],
  ["Construct ΔABC with AB = 6 cm, ∠B = 60°, BC = 5 cm and draw its incircle.", ["AB=6", "BC=5", "∠ABC=60", "∠IBA=30", "∠IAB-∠IAC=0"]],
  ["Draw ∠PQR = 115° and bisect it.", ["∠PQR=115"]],
  ["Draw seg AB = 7.3 cm and draw its perpendicular bisector.", ["AB=7.3"]],
  /* dividing a segment: the first part must be at the right end */
  ["Draw seg AB = 7.6 cm and divide it in the ratio 3 : 2.", ["AP/PB=3/2", "AB=7.6"]],
  ["Draw seg AB = 7.6 cm and divide BA in the ratio 3 : 2.", ["BP/PA=3/2"]],
  ["Draw seg AB = 7.6 cm. Divide it in the ratio 5 : 8 from the end B.", ["BP/PA=5/8"]],
  ["Draw seg AB = 7.6 cm. Locate point C on it such that AC : CB = 3 : 2.", ["AC/CB=3/2"]],
  ["Draw seg AB = 7.6 cm. Divide it at C such that BC : CA = 3 : 2.", ["BC/CA=3/2"]],
  ["Draw seg AB = 9 cm. Take point P on it such that AP = 2/3 AB.", ["AP/PB=2/1"]],
  ["Draw seg AB = 9 cm and divide it such that AP : AB = 2 : 3.", ["AP/PB=2/1"]],
  ["Draw seg AB = 9 cm and divide it externally in the ratio 3 : 2.", ASK],
  /* similar triangles: which one is bigger */
  [`ΔABC ~ ΔLMN. ${T1} Construct ΔABC and ΔLMN such that BC/MN = 5/4.`, ["BC/MN=5/4", "AB/LM=5/4", "CA/NL=5/4", "AB=5.5"]],
  [`ΔABC ~ ΔLMN. ${T1} Construct ΔABC and ΔLMN such that MN/BC = 5/4.`, ["MN/BC=5/4", "LM/AB=5/4"]],
  [`ΔABC ~ ΔLMN. ${T1} Construct ΔABC and ΔLMN such that MN : BC = 4 : 5.`, ["MN/BC=4/5"]],
  [`ΔABC ~ ΔXYZ. ${T1} Construct ΔXYZ such that the ratio of sides of ΔXYZ to ΔABC is 3 : 5.`, ["XY/AB=3/5", "YZ/BC=3/5"]],
  [`ΔABC ~ ΔXYZ. ${T1} Construct ΔXYZ such that the ratio of sides of ΔABC to ΔXYZ is 3 : 5.`, ["AB/XY=3/5", "BC/YZ=3/5"]],
  [`ΔPQR ~ ΔABC. ${T1} The ratio of their corresponding sides is 3 : 4. Construct ΔPQR.`, ["PQ/AB=3/4", "QR/BC=3/4"]],
  [`ΔABC ~ ΔPQR. ${T1} The ratio of their corresponding sides is 3 : 4. Construct ΔPQR.`, ASK],
  [`ΔABC ~ ΔPQR. ${T1} Each side of ΔPQR is 3/4 of the corresponding side of ΔABC.`, ["PQ/AB=3/4", "RP/CA=3/4"]],
  [`ΔABC ~ ΔPQR. ${T1} Each side of ΔABC is 5/3 of the corresponding side of ΔPQR.`, ASK],
  [`ΔABC ~ ΔPQR. ${T1} The ratio of AB to PQ is 3 : 4.`, ["AB/PQ=3/4", "BC/QR=3/4"]],
  [`ΔABC ~ ΔPQR. ${T1} PQ = 3/4 AB.`, ["PQ/AB=3/4"]],
  ["ΔSHR ~ ΔSVU. In ΔSHR, SH = 4.5 cm, HR = 5.2 cm, SR = 5.8 cm and SH/SV = 3/5. Construct ΔSVU.", ["SH/SV=3/5", "SR/SU=3/5", "HR/VU=3/5", "SH=4.5"]],
  ["ΔSHR ~ ΔSVU. In ΔSHR, SH = 4.5 cm, HR = 5.2 cm, SR = 5.8 cm and SV/SH = 3/5. Construct ΔSVU.", ["SV/SH=3/5", "VU/HR=3/5"]],
  ["ΔAMT ~ ΔAHE. In ΔAMT, AM = 6.3 cm, ∠TAM = 50°, AT = 5.6 cm. AM/AH = 7/5. Construct ΔAHE.", ["AM/AH=7/5", "AT/AE=7/5", "MT/HE=7/5", "∠TAM=50"]],
  /* other languages */
  ["ΔABC में AB = 5 सेमी, BC = 6 सेमी, CA = 4 सेमी। ΔABC के समरूप ΔPQR की रचना कीजिए जिसकी प्रत्येक भुजा ΔABC की संगत भुजा की 3/4 हो।", ["PQ/AB=3/4", "AB=5"]],
  ["ΔABC व ΔPQR च्या संगत बाजूंचे गुणोत्तर 3 : 4 आहे. ΔABC मध्ये AB = 5 सेमी, BC = 6 सेमी, CA = 4 सेमी. ΔABC ~ ΔPQR तर ΔPQR काढा.", ["AB/PQ=3/4"]]
];

function points(scene) { const p = {}; for (const e of scene.els) if (e.k === "pt" && e.label && !(e.label in p)) p[e.label] = e.p; return p; }
function measure(term, P) {
  const need = c => { if (!P[c]) throw new Error(`no point ${c} in the figure`); return P[c]; };
  if (term[0] === "∠") {
    const [a, b, c] = [...term.slice(1)].map(need);
    const u = Math.atan2(a.y - b.y, a.x - b.x), v = Math.atan2(c.y - b.y, c.x - b.x);
    let d = Math.abs(u - v) * 180 / Math.PI; return d > 180 ? 360 - d : d;
  }
  const [a, b] = [...term].map(need);
  return Math.hypot(a.x - b.x, a.y - b.y);
}
function holds(fact, P) {
  const [left, right] = fact.split("="), num = t => t.includes("/") ? t.split("/")[0] / t.split("/")[1] : +t;
  let value;
  if (left.includes("/")) { const [a, b] = left.split("/"); value = measure(a, P) / measure(b, P); }
  else value = left.match(/[+-]?∠?[A-Z]+/g).reduce((sum, t) => sum + (t[0] === "-" ? -1 : 1) * measure(t.replace(/^[+-]/, ""), P), 0);
  return [Math.abs(value - num(right)) < 0.006, value];
}

let bad = 0, count = 0;
for (const [text, facts] of cases) {
  const short = text.slice(0, 100);
  let problem = null;
  try {
    const r = read(text);
    if (facts === ASK) { if (r.status === "ok") problem = `drew a figure (${JSON.stringify(r.values)}) when it should have asked`; }
    else if (r.status !== "ok") problem = `did not draw: ${r.status} ${r.message}`;
    else {
      const out = run(r.type, r.values);
      if (out.error) problem = out.error;
      else {
        const P = points(out.scene);
        for (const fact of facts) { count++; const [fine, value] = holds(fact, P); if (!fine) { problem = `${fact} is not true in the figure (measured ${value.toFixed(3)})`; break; } }
      }
    }
  } catch (e) { problem = e.message; }
  if (problem) { bad++; console.log(`FAIL ${short}\n     ${problem}`); }
}
console.log(`${cases.length - bad} of ${cases.length} questions drawn as asked (${count} facts measured on the figures).`);
process.exit(bad ? 1 : 0);
