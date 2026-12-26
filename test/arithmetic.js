/* Does every calculation written in the steps come out as written? Each numeric line of every
   preset, and of many random values of every solver, is worked out again and compared: "=" must be
   exact, "≈" must be right to the figures shown. */
"use strict";
const R = require("../js/solve/read.js"), K = require("../js/solve/core.js");
for (const f of ["circle", "circle2", "theorem-circle", "similarity", "pythagoras", "coordinate", "proof", "theorem", "theorem-sim", "proof-sim", "proof-circle", "area", "ratio", "trig", "trig-heights", "trig-more", "read-circle", "read-circle2", "read-similarity", "read-area", "read-ratio", "read-pythagoras", "read-coordinate", "read-proof", "read-proof-circle", "read-trig", "mensuration", "mensuration-more", "extra", "word", "read-mensuration", "read-mensuration-more", "read-extra", "read-word"]) require(`../js/solve/${f}.js`);
const PRESETS = require("../js/solve/presets.js");

const UNIT = /(sq\.?\s*units|cubic units|units|litres|litre|cm³|cm²|m³|m²|mm²|mm³|km\/h|km\/hr|m\/s|(?<![a-z])(?:cm|mm|km|m|g|kg|s)(?![A-Za-z(₁²³])|seconds|second|minutes|minute|hours|revolutions|bricks|coins|cones|balls|spheres)/g;
const unitsIn = s => (s.match(UNIT) || []).join(",").replace(/\s|\./g, "");
const PI = [22 / 7, 3.14, Math.PI];
const ROOTS = [null, { 2: 1.41, 3: 1.73 }, { 2: 1.414, 3: 1.732 }];
function value(src, pi, roots) {
  let s = src.replace(/Rs\.?|₹/g, "").replace(UNIT, "").replace(/\s+/g, "").replace(/,(?=\d{3}\b)/g, "");
  s = s.replace(/[.;]$/, "");
  s = s.replace(/(sin|cos|tan|cosec|sec|cot)([²³]?)(\d+(?:\.\d+)?)°/g, (_, f, p, a) => {
    const r = a * Math.PI / 180, v = { sin: Math.sin(r), cos: Math.cos(r), tan: Math.tan(r), cosec: 1 / Math.sin(r), sec: 1 / Math.cos(r), cot: 1 / Math.tan(r) }[f];
    return `(${p === "²" ? v * v : p === "³" ? v * v * v : v})`;
  });
  s = s.replace(/°/g, "");
  s = s.replace(/^(?:₹|Rs\.?)/, "");
  if (!/^[0-9.e+\-−×÷*\/()√²³π½⅓⅔¼¾\[\]{}]+$/.test(s) || !/[0-9π½⅓⅔¼¾]/.test(s)) return null;
  s = s.replace(/[\[{]/g, "(").replace(/[\]}]/g, ")").replace(/−/g, "-").replace(/×/g, "*").replace(/÷/g, "/")
    .replace(/½/g, "(1/2)").replace(/⅓/g, "(1/3)").replace(/⅔/g, "(2/3)").replace(/¼/g, "(1/4)").replace(/¾/g, "(3/4)");
  s = s.replace(/π/g, "(P)");
  s = s.replace(/√(\d+(\.\d+)?)/g, "R($1)").replace(/√\(/g, "R(");
  s = s.replace(/²/g, "**2").replace(/³/g, "**3");
  s = s.replace(/([0-9)])(?=R\(|\(P\))/g, "$1*").replace(/\)(?=[0-9(R])/g, ")*").replace(/([0-9])(?=\()/g, "$1*");
  s = s.replace(/(^|[(+\-*\/])-(\d+(\.\d+)?)\*\*/g, "$1-($2)**");
  const R = x => (roots && roots[x]) || Math.sqrt(x);
  try { const v = Function("R", "P", `"use strict";return (${s})`)(R, pi); return Number.isFinite(v) ? v : null; } catch (e) { return null; }
}
let compared = 0;
function lineProblems(lines) {
  const out = [];
  let carry = null;
  for (const line of lines) {
    const parts = String(line).split(/\s*(=|≈)\s*/);
    for (let i = 1; i < parts.length; i += 2) {
      let left = parts[i - 1], right = parts[i + 1];
      const op = parts[i];
      if (i === 1 && left.replace(/[∴⇒\s]/g, "") === "") left = carry;
      if (left === null) continue;
      /* "sin 20° = 0.342" is a value the question gives */
      if (i === 1 && /^\s*(sin|cos|tan)\s*\d+(\.\d+)?°\s*$/.test(left)) continue;
      left = left.replace(/^.*[∴⇒:]\s*/, "");
      right = right.replace(/\s{2,}.*$/, "").replace(/\s*\((?=[^)]*[A-Za-z]{3})[^)]*\)\s*$/, "");
      const u1 = unitsIn(left), u2 = unitsIn(right);
      if (u1 && u2 && u1 !== u2) continue;
      let good = false, seen = null;
      for (const pi of PI) for (const roots of ROOTS) {
        const a = value(left, pi, roots), b = value(right, pi, roots);
        if (a === null || b === null) continue;
        seen = seen || [a, b];
        const tol = op === "=" ? 1e-9 * Math.max(1, Math.abs(a)) + 1e-9 : Math.max(0.0101, 0.006 * Math.max(Math.abs(a), Math.abs(b)));
        if (Math.abs(a - b) <= tol) good = true;
      }
      if (seen) compared++;
      if (seen && !good) out.push(`${left} ${op} ${right}   [${+seen[0].toFixed(4)} vs ${+seen[1].toFixed(4)}]   in: ${line}`);
    }
    carry = parts.length > 1 ? parts[parts.length - 1] : String(line);
  }
  return out;
}

const bad = [], see = (name, lesson) => lesson.beats.forEach(b => lineProblems(b.m || []).forEach(p => bad.push(name + ": " + p)));
let presets = 0, lessons = 0;
for (const [chapter, list] of Object.entries(PRESETS)) for (const [id, text, figure] of list) {
  const got = R.read(text, figure), out = got.status === "ok" && K.run(got.id, got.values);
  if (!out || out.error) { bad.push(`preset ${chapter}/${id} is not solved: ${text}`); continue; }
  presets++; see(`preset ${id}`, out.lesson);
}
let seed = 7;
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const pick = a => a[Math.floor(rnd() * a.length)];
const number = () => pick([() => 1 + Math.floor(rnd() * 20), () => Math.round(rnd() * 500) / 10, () => 30 * (1 + Math.floor(rnd() * 11)), () => pick([3, 4, 5, 6, 8, 10, 12, 13, 24, 25, 7, 14, 21])])();
for (const t of K.TYPES) for (let n = 0; n < 150; n++) {
  const v = K.defaults(t);
  for (const f of t.fields) {
    if (f.type === "select") v[f.k] = pick(f.options)[0];
    else if (f.type === "number") v[f.k] = n < 2 ? f.def : f.signed ? Math.floor(rnd() * 41) - 20 : number();
    else if (f.type === "whole") v[f.k] = n < 2 ? f.def : 1 + Math.floor(rnd() * Math.min(f.max || 30, 30));
  }
  const out = K.run(t.id, v);
  if (out.error) continue;
  lessons++; see(t.id + " " + JSON.stringify(v), out.lesson);
}
bad.slice(0, 20).forEach(x => console.log(x));
console.log(`${presets} presets, ${lessons} random lessons, ${compared} calculations worked again, ${bad.length} wrong`);
process.exit(bad.length ? 1 : 0);
