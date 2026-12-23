/* Accuracy test: every question type with thousands of random values.
   Run with: node test/verify.js */
"use strict";
const { TYPES, run, defaults } = require("../js/constructions.js");

const { randomValues } = require("./random.js");

let failed = 0, total = 0, checks = 0;
for (const type of TYPES) {
  let built = 0, refused = 0;
  const problems = [];
  const sample = [defaults(type)];
  for (let i = 0; i < 4000 && sample.length < 1501; i++) sample.push(randomValues(type));
  sample.forEach((v, i) => {
    const out = run(type.id, v);
    if (out.error) {
      if (out.scene || out.gaps || out.error.startsWith("These values cannot") || i === 0) problems.push([v, out.error]);
      else refused++;
      return;
    }
    built++;
    checks += out.scene.checks.length;
    const finite = out.scene.els.every(e => [e.p, e.q, e.c, e.v].every(p => !p || (Number.isFinite(p.x) && Number.isFinite(p.y))) && Number.isFinite(e.t0));
    if (!finite) problems.push([v, "non-finite coordinate"]);
    if (!out.scene.checks.length) problems.push([v, "no accuracy check"]);
  });
  total += built;
  failed += problems.length;
  console.log(`${problems.length ? "FAIL" : "ok  "} ${type.id.padEnd(18)} built ${String(built).padStart(4)}, refused as impossible ${refused}`);
  for (const [v, why] of problems.slice(0, 3)) console.log("     ", why, JSON.stringify(v));
}
console.log(`\n${total} figures built, ${checks} measurements checked, ${failed} problems.`);
process.exit(failed ? 1 : 0);
