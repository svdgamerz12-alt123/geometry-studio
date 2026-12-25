/* The AI solver without the AI: the 30 readings in ai-cases.json must pass the checks, be solved on
   the figure and become a lesson whose every "=" line is true; spoiled readings must be refused. */
const R = "../js/solve/";
const Facts = require(R + "ai/facts.js"), E = require(R + "ai/engine.js"), Lesson = require(R + "ai/lesson.js");
const cases = require("./ai-cases.json");
let fails = 0, lines = 0;
const fail = (...a) => { fails++; console.log("FAIL", ...a); };
const copy = x => JSON.parse(JSON.stringify(x));

function value(expr, P) {
  let s = expr.trim().replace(/\s*(cm|km|mm|m)(²)?$/, "").replace(/°/g, "");
  s = s.replace(/A\(Δ([A-Z]{3})\)/g, (m, t) => `(${E.areaOf(P, t)})`)
    .replace(/∠([A-Z]{3})/g, (m, t) => `(${E.angleOf(P, t)})`)
    .replace(/(\d+(?:\.\d+)?)?√(\d+)/g, (m, a, b) => `(${a || 1}*Math.sqrt(${b}))`)
    .replace(/([A-Z]{2})²/g, (m, t) => `(${E.segLen(P, t) ** 2})`).replace(/[A-Z]{2}/g, t => `(${E.segLen(P, t)})`)
    .replace(/(\d+(?:\.\d+)?|\))²/g, "$1**2").replace(/½ ×/g, "0.5*").replace(/½/g, "0.5*").replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-")
    .replace(/(\d|\))\s+(\()/g, "$1*$2").replace(/(\d)\s*\(/g, "$1*(");
  return /^[-0-9.+*\/() eMathsqrt]+$/.test(s) ? Function("return " + s)() : null;
}
function checkLines(tag, lesson, P) {
  let lead = "";
  for (let line of lesson.beats.flatMap(b => b.m)) {
    if (/^\s*=/.test(line)) line = lead + " " + line.trim(); else lead = line.split("=")[0];
    if (/^(Find|To prove|Circle|Draw|Extend|Take)\b/.test(line) || /∥|⊥|∼|:|lie on|touches|midpoint/.test(line)) continue;
    line = line.replace(/^(∴|Hence proved:|True on every figure drawn:)\s*/, "").replace(/\s*\((angles of a triangle|angles of a quadrilateral|linear pair|AA test of similarity)\)/, "");
    if (/^[a-z] =|[0-9)][a-z]\b|= [a-z]\b/.test(line)) continue; // algebra in x
    for (const part of line.split(",").map(p => p.replace(/^\s*so /, ""))) {
      if (!/[=≈]/.test(part)) continue;
      const sides = part.split(/=|≈/).map(x => value(x, P));
      if (sides.some(x => x === null || !Number.isFinite(x))) { fail(tag, "cannot read the line", part); continue; }
      lines++;
      if (sides.some(x => Math.abs(x - sides[0]) > 0.02 * Math.max(1, Math.abs(sides[0])))) fail(tag, "wrong line", part, sides);
    }
  }
}

/* ---------- good readings ---------- */
for (const { tag, question, reading } of cases) {
  const got = Facts.check(copy(reading), question);
  if (!got.ok) { fail(tag, "refused", got.why, got.detail); continue; }
  const r = E.solve(got.f, { ms: 30000 });
  if (!r.ok) { fail(tag, "not solved", r.why); continue; }
  if (!Facts.agrees(reading, got.converted, r.values)) fail(tag, "answers differ", reading.answers, r.values);
  const out = Lesson.build(got, r);
  if (!out) { fail(tag, "lesson did not pass its own check"); continue; }
  const P = Object.assign({}, r.P);
  if (r.helper) P[r.helper.name] = r.helper.at;
  checkLines(tag, out.lesson, P);
}

/* ---------- spoiled readings must never give an answer ---------- */
function refused(tag, name, spoil) {
  const c = cases.find(x => x.tag === tag), reading = copy(c.reading);
  let question = c.question;
  question = spoil(reading, question) || question;
  const got = Facts.check(reading, question);
  if (!got.ok) return console.log("  refused", tag, name, "-", got.why, got.detail || "");
  const r = E.solve(got.f, { ms: 30000 });
  if (!r.ok) return console.log("  refused", tag, name, "- no figure:", r.why);
  if (!Facts.agrees(reading, got.converted, r.values)) return console.log("  refused", tag, name, "- the answers differ");
  fail(tag, name, "was accepted");
}
const fact = (d, type) => d.facts.find(x => x.type === type);
refused("F1", "a number read wrongly", d => { fact(d, "circle").radius = 6; });
refused("F1", "a given left out", d => { d.facts = d.facts.filter(x => x.type !== "length"); });
refused("F1", "the tangent left out", d => { d.facts = d.facts.filter(x => x.type !== "tangent"); });
refused("F1", "a wrong answer from the model", d => { d.answers = [4]; });
refused("F1", "no answer from the model", d => { d.answers = []; });
refused("F1", "a number that is not there", d => { d.facts.push({ type: "length", segment: "OM", value: 3.5 }); });
refused("F6", "a right angle nobody mentions", d => { d.facts.push({ type: "perpendicular", segments: ["AB", "AC"] }); });
refused("F10", "letters swapped", d => { const x = d.facts.find(w => w.type === "length" && w.segment === "DE"); x.segment = "DF"; });
refused("F12", "areas the wrong way round", d => { const x = fact(d, "area_ratio"); x.value = 1 / x.value; });
refused("F11", "parallel lines left out", d => { d.facts = d.facts.filter(x => x.type !== "parallel"); });
refused("F8", "a relation the question never states", d => { d.facts.push({ type: "midpoint", point: "B", segment: "AC" }); });
refused("F2", "an unknown kind of fact", d => { d.facts.push({ type: "guess", value: 1 }); });
refused("F2", "a point that was not listed", d => { d.facts.push({ type: "length", segment: "PZ", value: 10 }); });
refused("F2", "the model says the question is wrong", d => { d.status = "wrong"; });
refused("F14", "a letter term read wrongly", d => { const x = fact(d, "length_expr"); x.times = 3; });
refused("P1", "a figure the facts do not pin down", d => { d.facts = d.facts.filter(x => x.type !== "tangent"); });
refused("P7", "the angle read wrongly", d => { fact(d, "angle").value = 40; });
refused("P2", "a proof that is not true", d => { d.find = [{ type: "prove_length", terms: [[1, "BO"], [-3, "BC"]] }]; });

console.log(cases.length, "readings,", lines, "lines checked,", fails, "failures");
process.exit(fails ? 1 : 0);
