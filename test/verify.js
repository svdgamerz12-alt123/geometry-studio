/* Accuracy test: every question type with thousands of random values.
   Run with: node test/verify.js */
"use strict";
const { TYPES, run, defaults } = require("../js/constructions.js");

let seed = 12345;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const between = (lo, hi) => Math.round((lo + rnd() * (hi - lo)) * 10) / 10;

function randomValues(type) {
  const v = defaults(type);
  for (const f of type.fields) {
    if (f.type === "length") v[f.k] = between(Math.max(f.min, 1), 12);
    if (f.type === "angle") v[f.k] = Math.round(between(f.min, f.max));
    if (f.type === "whole") v[f.k] = 1 + Math.floor(rnd() * 9);
    if (f.type === "select") v[f.k] = f.options[Math.floor(rnd() * f.options.length)][0];
  }
  if (type.id === "tangent-outside") v.d = between(v.r * 1.1, v.r * 5);
  if (type.id === "tangent-nocentre") v.chord = between(v.r * 0.6, v.r * 1.85);
  if (type.id === "tri-rhs") v.h = between(v.a * 1.1, v.a * 3);
  if (type.id === "tri-sum") v.s = between(v.a * 1.15, v.a * 2.5);
  if (type.id === "tri-diff") v.k = between(0.4, v.a * 0.8);
  return v;
}

let failed = 0, total = 0, checks = 0;
for (const type of TYPES) {
  let built = 0, refused = 0;
  const problems = [];
  const sample = [defaults(type)];
  for (let i = 0; i < 4000 && sample.length < 1501; i++) sample.push(randomValues(type));
  sample.forEach((v, i) => {
    const out = run(type.id, v);
    if (out.error) {
      if (out.scene || out.error.startsWith("These values cannot") || i === 0) problems.push([v, out.error]);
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
