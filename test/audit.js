/* Independent inspection of the drawings: run with  node test/audit.js [samples per type] */
"use strict";
const { TYPES, run, defaults } = require("../js/constructions.js");
const { randomValues } = require("./random.js");
const per = Number(process.argv[2] || 1500);
let figures = 0, bad = 0;
for (const type of TYPES) {
  const found = new Map();
  let built = 0;
  for (let i = 0, tries = 0; built < per && tries < per * 4; tries++) {
    const v = i++ === 0 ? defaults(type) : randomValues(type);
    const out = run(type.id, v);
    if (out.error) continue;
    built++;
    for (const problem of out.scene.audit()) { const key = problem.replace(/[0-9.]+/g, "#"); if (!found.has(key)) found.set(key, [0, problem, v]); found.get(key)[0]++; }
  }
  figures += built;
  console.log(`${found.size ? "FAIL" : "ok  "} ${type.id.padEnd(18)} ${built} drawings inspected`);
  for (const [, [n, problem, v]] of found) { bad += n; console.log(`      ${n}× ${problem}  e.g. ${JSON.stringify(v)}`); }
}
console.log(`\n${figures} drawings inspected, ${bad} problems.`);
process.exit(bad ? 1 : 0);
