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
    case "tangent-outside": return `${type} ${r(v.r)} ${r(v.d)} ${v.extra} ${v.centre}${v.point} ${v.join || "no"} ${v.join === "yes" ? v.ends || "AB" : v.ends || ""} ${v.via || ""}`;
    case "tangent-centre": return `${type} ${r(v.r)} ${v.centre}${v.point}`;
    case "tangent-nocentre": return `${type} ${r(v.r)} ${v.names[0]}`;
    case "tangent-angle": return `${type} ${r(v.r)} ${r(v.angle)} ${v.point || v.ends ? (v.point || "P") + (v.ends || "AB") : ""}`;
    case "tangent-ends": return `${type} ${r(v.r)} ${v.by} ${v.by === "diameter" ? "" : r(v.by === "chord" ? v.chord : v.arc)} ${v.ends} ${v.by === "chord" ? v.method || "centre" : ""} ${v.by === "diameter" ? "" : v.meet || ""}`;
    case "tri-sss": case "tri-sas": case "tri-asa": return `${type} ${tri(t(type), v.name)}`;
    case "tri-rhs": return `${type} ${v.name} ${r(v.h)} ${r(v.a)}`;
    case "tri-sum": return `${type} ${v.name} ${r(v.a)} ${r(v.angB)} ${r(v.s)}`;
    case "tri-diff": return `${type} ${v.name} ${r(v.a)} ${r(v.angB)} ${r(v.k)} ${v.which}`;
    case "tri-perimeter": return `${type} ${v.name} ${r(v.p)} ${r(v.angB)} ${r(v.angC)}`;
    case "circumcircle": case "incircle": return `${type} ${tri(v, v.name)} ${v.centre || ""}`;
    case "circum-tangents": return `${type} ${tri(v, v.name)} ${[...v.at].map(i => v.name[+i]).sort().join("")} ${v.at.length === 2 ? v.meet || "" : ""} ${v.centre || ""}`;
    case "incircle-tangents": return `${type} ${tri(v, v.name)} ${[...v.to].map(i => v.name[+i]).sort().join("")} ${r(v.op)} ${v.side} ${v.names}`;
    case "both-circles": return `${type} ${tri(v, v.name)} ${v.names} ${v.ratio || "yes"}`;
    case "circle-line": return `${type} ${r(v.a)} ${r(v.angle)} ${v.names} ${v.centre || "O"}`;
    case "circle-point-line": return `${type} ${r(v.r)} ${r(v.h)} ${v.line} ${v.point} ${v.centre || "O"}`;
    case "square-around": return `${type} ${r(v.r)} ${v.names} ${v.centre}`;
    case "tangent-two": return `${type} ${r(v.r)} ${r(v.d)} ${r(v.e)} ${v.centre} ${v.points}`;
    case "diameter-circle": return `${type} ${r(v.a)} ${v.name} ${v.point}`;
    case "perp-at-point": return `${type} ${r(v.a)} ${r(v.x)} ${v.name} ${v.point}`;
    case "similar-common": return `${type} ${tri(v, v.name)} ${v.name[1]} ${[...v.fresh].map((c, i) => c + ">" + v.name[i * 2]).sort().join(" ")} ${v.m / v.n}`;
    case "similar-separate": return `${type} ${tri(v, v.name)} ${[...v.name].map((c, i) => c + v.other[i]).sort().join(" ")} ${v.m / v.n}`;
    case "perp-bisector": return `${type} ${r(v.a)} ${v.name}`;
    case "angle-bisector": return `${type} ${r(v.angle)} ${v.name}`;
    case "divide": return `${type} ${r(v.a)} ${v.m / v.n} ${v.name} ${v.point || ""}`;
    case "tangent-length": return `${type} ${r(v.r)} ${v.by} ${r(v.by === "root" ? v.n : v.l)} ${v.two} ${v.centre}${v.point} ${(v.ends || "AB").slice(0, v.two === "yes" ? 2 : 1)}`;
    case "tangent-concentric": return `${type} ${r(v.r)} ${r(v.big)} ${v.two} ${v.centre}${v.point} ${(v.ends || "BC").slice(0, v.two === "yes" ? 2 : 1)}`;
    case "median": case "altitude": return `${type} ${tri(v, v.name)} ${[...v.from].map(i => v.name[+i]).sort().join("")}`;
    case "divide-equal": return `${type} ${r(v.a)} ${v.parts} ${v.name}`;
    /* a type with no rule here would compare as equal to anything */
    default: throw new Error("test/same.js has no rule for " + type);
  }
}
module.exports = { key };
