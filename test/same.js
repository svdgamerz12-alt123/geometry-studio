/* What a question actually fixes: the values that must survive a round trip. */
"use strict";
const r = x => Math.round(x * 100) / 100;
/* a triangle as its lengths and angles by letters, whatever order it was written in */
function tri(v, name) {
  const [a, b, c] = name, s = (x, y) => [x, y].sort().join(""), out = [v.mode || "?"];
  const mode = v.mode;
  if (mode === "sss") out.push(`${s(b, c)}=${r(v.a)}`, `${s(c, a)}=${r(v.b)}`, `${s(a, b)}=${r(v.c)}`);
  if (mode === "sas") out.push(`${s(a, b)}=${r(v.c)}`, `${s(b, c)}=${r(v.a)}`, `<${b}=${r(v.angB)}`);
  if (mode === "asa") out.push(`${s(b, c)}=${r(v.a)}`, `<${b}=${r(v.angB)}`, `<${c}=${r(v.angC)}`);
  return out.sort().join(" ");
}
function key(type, v) {
  const t = id => id.startsWith("tri-") ? Object.assign({ mode: id.slice(4) }, v) : v;
  switch (type) {
    case "tangent-outside": return `${type} ${r(v.r)} ${r(v.d)} ${v.extra} ${v.centre}${v.point}`;
    case "tangent-centre": return `${type} ${r(v.r)} ${v.centre}${v.point}`;
    case "tangent-nocentre": return `${type} ${r(v.r)} ${v.names[0]}`;
    case "tangent-angle": return `${type} ${r(v.r)} ${r(v.angle)}`;
    case "tangent-ends": return `${type} ${r(v.r)} ${v.by} ${v.by === "diameter" ? "" : r(v.by === "chord" ? v.chord : v.arc)} ${v.ends}`;
    case "tri-sss": case "tri-sas": case "tri-asa": return `${type} ${tri(t(type), v.name)}`;
    case "tri-rhs": return `${type} ${v.name} ${r(v.h)} ${r(v.a)}`;
    case "tri-sum": return `${type} ${v.name} ${r(v.a)} ${r(v.angB)} ${r(v.s)}`;
    case "tri-diff": return `${type} ${v.name} ${r(v.a)} ${r(v.angB)} ${r(v.k)} ${v.which}`;
    case "tri-perimeter": return `${type} ${v.name} ${r(v.p)} ${r(v.angB)} ${r(v.angC)}`;
    case "circumcircle": case "incircle": return `${type} ${tri(v, v.name)}`;
    case "similar-common": return `${type} ${tri(v, v.name)} ${v.name[1]} ${[...v.fresh].map((c, i) => c + ">" + v.name[i * 2]).sort().join(" ")} ${v.m / v.n}`;
    case "similar-separate": return `${type} ${tri(v, v.name)} ${[...v.name].map((c, i) => c + v.other[i]).sort().join(" ")} ${v.m / v.n}`;
    case "perp-bisector": return `${type} ${r(v.a)} ${v.name}`;
    case "angle-bisector": return `${type} ${r(v.angle)} ${v.name}`;
    case "divide": return `${type} ${r(v.a)} ${v.m / v.n} ${v.name}`;
  }
}
module.exports = { key };
