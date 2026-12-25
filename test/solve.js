/* Every solver with every choice and many random values: it must never crash, and whenever it
   gives an answer its own numeric checks must have passed. */
const K = require("../js/solve/core.js");
require("../js/solve/circle.js"); require("../js/solve/circle2.js"); require("../js/solve/theorem-circle.js"); require("../js/solve/area.js"); require("../js/solve/ratio.js");
require("../js/solve/similarity.js"); require("../js/solve/pythagoras.js"); require("../js/solve/coordinate.js"); require("../js/solve/proof.js"); require("../js/solve/theorem.js"); require("../js/solve/theorem-sim.js"); require("../js/solve/proof-sim.js"); require("../js/solve/proof-circle.js"); require("../js/solve/trig.js"); require("../js/solve/trig-heights.js"); require("../js/solve/trig-more.js"); require("../js/solve/mensuration.js"); require("../js/solve/mensuration-more.js"); require("../js/solve/extra.js"); require("../js/solve/word.js");
let seed = 7;
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const pick = a => a[Math.floor(rnd() * a.length)];
const number = () => pick([() => 1 + Math.floor(rnd() * 20), () => Math.round(rnd() * 500) / 10, () => 30 * (1 + Math.floor(rnd() * 11)), () => pick([3, 4, 5, 6, 8, 10, 12, 13, 24, 25, 7, 14, 21])])();
const oldError = console.error;
let crashes = 0, answered = 0, refused = 0, bad = 0;
process.env.SOLVE_DEBUG = "1";
console.error = e => { crashes++; if (crashes < 6) oldError(String(e && e.stack || e).split("\n").slice(0, 3).join("\n"), "\n  in", current); };
let current = "";
for (const t of K.TYPES) {
  for (let n = 0; n < 4000; n++) {
    const v = K.defaults(t);
    for (const f of t.fields) {
      if (f.type === "select") v[f.k] = pick(f.options)[0];
      else if (f.type === "number") v[f.k] = n < 2 ? f.def : f.signed ? Math.floor(rnd() * 41) - 20 : number();
      else if (f.type === "whole") v[f.k] = n < 2 ? f.def : 1 + Math.floor(rnd() * Math.min(f.max || 30, 30));
    }
    current = t.id + " " + JSON.stringify(v);
    const out = K.run(t.id, v);
    if (out.error) { refused++; if (/accuracy check/.test(out.error)) { bad++; if (bad < 6) oldError("CHECK FAILED", current, out.lesson.checks.filter(c => !c.ok)); } continue; }
    answered++;
    /* every position on the figure must be a real number (JSON hides NaN as null) */
    const holes = [];
    const walk = (x, path) => { if ((typeof x === "number" && !Number.isFinite(x)) || x === undefined) holes.push(path); else if (x && typeof x === "object") for (const k in x) walk(x[k], path + "." + k); };
    walk(out.lesson.els, "els"); walk(out.lesson.beats, "beats");
    for (const e of out.lesson.els) if (/^(circle|arc|sector|ellipse)$/.test(e.k) && !(Array.isArray(e.at) && e.at.length === 2)) holes.push(e.id + " has no centre");
    if (holes.length) { bad++; if (bad < 6) oldError("BAD FIGURE", current, holes.slice(0, 4)); }
    const text = JSON.stringify([out.lesson.answers, out.lesson.beats, out.lesson.question, out.lesson.els]);
    if (/NaN|undefined|Infinity|\[object/.test(text)) { bad++; if (bad < 6) oldError("BAD TEXT", current, text.match(/.{40}(NaN|undefined|Infinity|\[object).{40}/)?.[0]); }
  }
}
oldError(`${K.TYPES.length} types, ${answered} answered, ${refused} refused, ${crashes} crashes, ${bad} bad`);
process.exit(crashes || bad ? 1 : 0);
