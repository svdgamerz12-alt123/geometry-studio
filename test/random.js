/* repeatable random inputs for the tests */
"use strict";
const { defaults } = require("../js/constructions.js");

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
  if (type.id === "tangent-ends") v.chord = rnd() < 0.15 ? Math.round(v.r * 20) / 10 : between(v.r * 0.4, v.r * 1.9);
  if (v.mode === "rhs") v.h = between(v.a * 1.1, v.a * 2.5);
  if (type.id === "incircle-tangents") v.op = between(0.5, 9);
  if (type.id === "circle-point-line") v.h = rnd() < 0.15 ? Math.round(v.r * 20) / 10 : between(v.r * 0.2, v.r * 1.98);
  if (type.id === "tangent-two") { v.d = between(v.r * 1.1, v.r * 4); v.e = between(v.r * 1.1, v.r * 4); }
  if (type.id === "perp-at-point") v.x = between(0.3, v.a - 0.3);
  /* optional letters are sometimes asked for */
  if (v.meet !== undefined && rnd() < 0.5) v.meet = "T";
  if (v.via !== undefined && rnd() < 0.3) v.via = "H";
  if (type.id === "tangent-outside" && rnd() < 0.4) v.ends = rnd() < 0.5 ? "AB" : "QR";
  if (type.id === "tangent-angle" && rnd() < 0.4) { v.ends = "AB"; v.point = "P"; }
  if (type.id === "divide" && rnd() < 0.4) v.point = "P";
  if (["circumcircle", "incircle", "circum-tangents", "circle-line", "circle-point-line", "square-around"].includes(type.id) && rnd() < 0.3) v.centre = "K";
  return v;
}

module.exports = { randomValues };
