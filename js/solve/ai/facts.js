/* What the AI sends back is only a reading of the question. Nothing in it is believed until it has
   passed these tests: the right shape, no number invented or left out, no relation that the words
   do not mention, and an answer that agrees with the one measured on the figure. */
(function (g) {
"use strict";

/* ---------- words that must be in the question before a relation is believed ---------- */
const WORDS = {
  perpendicular: /perpendicular|⊥|⟂|altitude|height|right[\s-]?(?:angle|angled|triangle)|90|rectangle|square|rhombus|tangent|touch|shortest distance|distances? (?:of|between) .{0,40}(?:from|centre|center)|\b(?:wall|ladder|tower|pole|building|ground|tree|shadow|vertical|horizontal|lamp|kite)\b|\b(?:north|south)\b[\s\S]*\b(?:east|west)\b|\b(?:east|west)\b[\s\S]*\b(?:north|south)\b|लंब|काटकोन|समकोण|आयत|वर्ग|चौरस|उंची|ऊँचाई|ऊंचाई|स्पर्श|भिंत|दीवार|शिडी|सीढ़ी|खांब|खंभा|मनोरा|मीनार|सावली|परछाई|जमीन|ज़मीन/i,
  parallel: /parallel|∥|‖|\|\||trapez|rectangle|square|rhombus|समांतर|समान्तर|आयत|वर्ग|चौरस|समलंब/i,
  tangent: /tangent|touch|circumscri|inscribed circle|incircle|in-circle|स्पर्श|अंतर्लिखित|परिगत|अंतर्वृत्त|अंतःवृत्त/i,
  similar: /similar|∼|~|समरूप/i,
  midpoint: /mid[\s-]?point|median|bisect|centre of|center of|मध्य|माध्यिका|मध्यगा|दुभाज|समद्विभाज/i,
  equal: /equal|=|≅|congruent|isosceles|equilateral|rhombus|square|parallelogram|rectangle|regular|radi|diameter|chord|tangent|median|mid|bisect|trisect|बराबर|समान|समद्विबाहु|समभुज|समबाहु|त्रिज्या|एकरूप|सर्वांगसम|चौरस|वर्ग|आयत|मध्य/i,
  ratio: /ratio|:|∶|twice|double|half|thrice|times|trisect|divides|\d\s*\/|\/|=|गुणोत्तर|अनुपात|दुप्पट|दुगुना|दोगुना|आधा|निम्मा|अर्ध|पट|गुना/i,
  circle: /circle|chord|arc|radi|cyclic|inscri|circum|incent|in-cent|diameter|secant|tangent|परिकेंद्र|अंतर्केंद्र|वर्तुळ|वृत्त|जीवा|कंस|त्रिज्या|व्यास|चक्रीय|स्पर्श|अंतर्लिखित|परिगत/i
};

/* ---------- the numbers written in a question ---------- */
function plainText(q) {
  return String(q)
    .replace(/[०-९]/g, d => "०१२३४५६७८९".indexOf(d))
    .replace(/\(\s*A\s*\)[\s\S]*\(\s*D\s*\)[\s\S]*$/, " ")             // multiple choice options
    .replace(/^\s*(?:Q(?:ue(?:stion)?)?\.?\s*)?\(?\d{1,2}\s*[).]\s+/i, " ") // question number
    .replace(/[[(]\s*\d+\s*(?:marks?|गुण|अंक)\s*[\])]/gi, " ")
    .replace(/(cm|mm|km|m|सेमी|मी)\s*\^?\s*[23](?![\d.])/gi, "$1 ")
    .replace(/\^\s*2(?![\d.])/g, " ");
}
function numbersIn(q) {
  const out = [];
  let text = plainText(q);
  text = text.replace(/(\d+(?:\.\d+)?)?\s*√\s*\(?\s*(\d+(?:\.\d+)?)\s*\)?/g, (m, a, b) => { out.push((a ? +a : 1) * Math.sqrt(+b)); return " "; });
  for (const m of text.matchAll(/\d+(?:\.\d+)?/g)) out.push(+m[0]);
  return out;
}

const same = (a, b) => Math.abs(a - b) <= 2e-3 * Math.max(1e-9, Math.abs(b));
/* can the value v be made from the numbers of the question? */
function from(v, nums) {
  if (nums.some(n => same(v, n) || same(v, n / 2) || same(v, 2 * n))) return true;
  return nums.some(a => nums.some(b => b && (same(v, a / b) || same(v, (a / b) ** 2) || same(v, Math.sqrt(a / b)))));
}

/* ---------- the shape ---------- */
class Bad extends Error {}
const need = (ok, why) => { if (!ok) throw new Bad(why); };

/* rings: the question speaks of two circles about one centre */
function convert(data, rings) {
  need(data && typeof data === "object", "shape");
  need(Array.isArray(data.points) && data.points.length >= 2 && data.points.length <= 18, "points");
  const points = data.points.map(String);
  need(points.every(p => /^[A-Z]$/.test(p)) && new Set(points).size === points.length, "points");
  const letters = (s, n) => {
    const t = String(s || "").replace(/[^A-Z]/g, "");
    need(t.length === n && new Set(t).size === n && [...t].every(p => points.includes(p)), "name " + s);
    return t;
  };
  const seg = s => letters(s, 2), tri = s => letters(s, 3);
  const two = (list, fn) => { need(Array.isArray(list) && list.length === 2, "pair"); return list.map(fn); };
  const list = (l, fn, min) => { need(Array.isArray(l) && l.length >= min && l.length <= 16, "list"); return l.map(fn); };
  const one = p => letters(p, 1);
  const num = (v, lo, hi) => { const x = typeof v === "string" ? Number(v) : v; need(typeof x === "number" && Number.isFinite(x) && x > lo && x < hi, "number " + v); return x; };

  const f = { pts: points, circle: [], lines: [], tangent: [], len: [], eq: [], ratio: [], sym: [], ang: [], angsum: [], perp: [], para: [], mid: [], similar: [], arearatio: [], draw: [], tri: [], goals: [] };
  const used = []; // [kind, fact, values that must come from the question]
  const triangles = new Set();
  need(Array.isArray(data.facts) && data.facts.length <= 60, "facts");
  data.facts.forEach((x, i) => {
    need(x && typeof x === "object", "fact");
    const note = (word, values, angle) => used.push({ i, word, values: values || [], angle });
    switch (x.type) {
      case "triangle": triangles.add(tri(x.name)); break;
      case "circle": {
        const o = one(x.centre), on = list(x.on || [], one, 0).filter(p => p !== o), r = x.radius == null ? null : num(x.radius, 0, 1e5);
        f.circle.push([o, [...new Set(on)], r]); note("circle", r == null ? [] : [r]); break;
      }
      case "line": {
        const l = list(x.points, one, 2);
        need(new Set(l).size === l.length, "line");
        f.lines.push(l);
        for (let k = 1; k + 1 < l.length; k++) f.draw.push(["between", l[k - 1], l[k], l[k + 1]]);
        break;
      }
      case "tangent": { const t = one(x.at), o = one(x.centre), q = one(x.to); need(t !== o && t !== q && o !== q, "tangent"); f.tangent.push([t, o, q]); note("tangent"); break; }
      case "length": { const v = num(x.value, 0, 1e6); f.len.push([...seg(x.segment), v]); note(null, [v]); break; }
      case "equal": f.eq.push(two(x.segments, seg)); note("equal"); break;
      case "ratio": { const v = num(x.value, 0, 1e4); f.ratio.push([...two(x.segments, seg), v]); note("ratio", [v]); break; }
      case "length_expr": {
        const times = x.times == null ? 1 : num(x.times, 0, 1e4), plus = x.plus == null ? 0 : num(x.plus, -1e5, 1e5);
        need(/^[a-z]$/.test(x.symbol), "symbol");
        f.sym.push([seg(x.segment), times, x.symbol, plus]);
        note(null, [times, Math.abs(plus)].filter(v => v && v !== 1)); break;
      }
      case "angle": { const v = num(x.value, 0, 180); f.ang.push([tri(x.angle), v]); note(null, [v], v); break; }
      case "angle_sum": { const v = num(x.value, 0, 360); f.angsum.push([...two(x.angles, tri), v]); note(null, [v], v); break; }
      case "perpendicular": f.perp.push(two(x.segments, seg)); note("perpendicular"); break;
      case "parallel": f.para.push(two(x.segments, seg)); note("parallel"); break;
      case "midpoint": { const m = one(x.point), [a, b] = seg(x.segment); need(m !== a && m !== b, "midpoint"); f.mid.push([m, a, b]); note("midpoint"); break; }
      case "similar": { const t = two(x.triangles, tri); f.similar.push(t); t.forEach(w => triangles.add(w)); note("similar"); break; }
      case "area_ratio": { const v = num(x.value, 0, 1e6), t = two(x.triangles, tri); f.arearatio.push([...t, v]); t.forEach(w => triangles.add(w)); note("similar", [v]); break; }
      case "between": { const m = one(x.point), [a, b] = two(x.ends, one); need(m !== a && m !== b, "between"); f.draw.push(["between", a, m, b]); break; }
      case "same_side": case "opposite_sides": {
        const [p, q] = two(x.points, one), [a, b] = seg(x.line);
        f.draw.push([x.type === "same_side" ? "same" : "opposite", p, q, a, b]); break;
      }
      case "order_on_circle": { const o = one(x.centre), l = list(x.points, one, 3); need(!l.includes(o), "order"); f.draw.push(["around", o, l]); break; }
      default: need(false, "unknown fact " + x.type);
    }
  });
  /* a tangent needs its circle, with the point of contact on it */
  for (const [t, o] of f.tangent) {
    if (f.circle.some(w => w[0] === o && w[1].includes(t))) continue;
    /* with two circles about one centre, a tangent to the other one is not on this one */
    const c = !rings && f.circle.find(w => w[0] === o);
    if (c) c[1].push(t); else f.circle.push([o, [t], null]);
  }
  f.circle = f.circle.filter(c => c[1].length);

  const goalValues = [];
  const terms = l => { need(Array.isArray(l) && l.length >= 1 && l.length <= 8, "terms"); return l.map(t => { need(Array.isArray(t) && t.length === 2, "term"); const c = num(t[0], -100, 100); goalValues.push(Math.abs(c)); return [c, seg(t[1])]; }); };
  need(Array.isArray(data.find) && data.find.length >= 1 && data.find.length <= 4, "find");
  for (const x of data.find) {
    need(x && typeof x === "object", "find");
    switch (x.type) {
      case "length": f.goals.push(["expr", [[1, seg(x.segment)]]]); break;
      case "total_length": f.goals.push(["expr", terms(x.terms)]); break;
      case "angle": f.goals.push(["ang", tri(x.angle)]); break;
      case "area": { const t = tri(x.triangle); triangles.add(t); f.goals.push(["area", t]); break; }
      case "ratio": f.goals.push(["lenratio", ...two(x.segments, seg)]); break;
      case "area_ratio": { const t = two(x.triangles, tri); t.forEach(w => triangles.add(w)); f.goals.push(["arearatio", ...t]); break; }
      case "prove_length": f.goals.push(["eqlen", terms(x.terms)]); break;
      case "prove_squares": f.goals.push(["eqsq", terms(x.terms)]); break;
      case "prove_angles_equal": f.goals.push(["eqang", ...two(x.angles, tri)]); break;
      case "prove_angle_sum": { const v = num(x.value, 0, 360); goalValues.push(v); f.goals.push(["sumang", ...two(x.angles, tri), v]); break; }
      case "prove_angle": { const v = num(x.value, 0, 180); goalValues.push(v); f.goals.push(["angval", tri(x.angle), v]); break; }
      default: need(false, "unknown find " + x.type);
    }
  }
  f.tri = [...triangles];
  return { f, used, goalValues };
}

/* ---------- is every value the question's own? ---------- */
/* figure: indices of facts the model says it took from the figure in the photo; the student is shown them */
function audit(question, converted, figure) {
  const { f, used, goalValues } = converted, nums = numbersIn(question), text = plainText(question);
  const problems = [];
  const implied = v => (v === 90 && WORDS.perpendicular.test(text)) || (v === 60 && /equilateral|hexagon|समभुज|समबाहु|षट/i.test(text)) || (v === 45 && /square|isosceles right|चौरस|वर्ग/i.test(text)) || (v === 180 && /straight|linear|opposite angle|cyclic|सरळ|सीधी|चक्रीय/i.test(text));
  const impliedRatio = v => (same(v, 2) || same(v, 0.5)) && /twice|double|half|bisect|mid|दुप्पट|दुगुन|दोगुन|आधा|निम्म/i.test(text) || (same(v, 3) || same(v, 1 / 3)) && /thrice|triple|one[\s-]third|trisect|तिप्पट|तिगुन|एक तृतीय/i.test(text) || same(v, 1);
  for (const u of used) {
    if (figure.has(u.i)) continue;
    if (u.word && !WORDS[u.word].test(text) && !(u.word === "ratio" && u.values.every(impliedRatio))) problems.push("unsaid " + u.word);
    for (const v of u.values) if (!from(v, nums) && !(u.angle === v && implied(v)) && !(u.word === "ratio" && impliedRatio(v))) problems.push("invented " + v);
  }
  /* and is every number of the question used somewhere? */
  const values = [...used.flatMap(u => u.values), ...goalValues];
  for (const n of nums) {
    const taken = values.some(v => from(v, [n]) || nums.some(m => m && (same(v, n / m) || same(v, m / n) || same(v, (n / m) ** 2) || same(v, (m / n) ** 2) || same(v, Math.sqrt(n / m)) || same(v, Math.sqrt(m / n)))))
      || (n === 90 && (f.perp.length || f.tangent.length));
    if (!taken) problems.push("unused " + Math.round(n * 1000) / 1000);
  }
  return problems;
}

/* the model's own answers must agree with the ones measured on the figure */
function agrees(data, converted, values) {
  const answers = Array.isArray(data.answers) ? data.answers : [];
  return converted.f.goals.every((goal, i) => {
    if (["eqlen", "eqsq", "eqang", "sumang", "angval"].includes(goal[0])) return true;
    const a = typeof answers[i] === "string" ? Number(answers[i]) : answers[i];
    return typeof a === "number" && Number.isFinite(a) && Math.abs(a - values[i]) <= Math.max(0.006, 0.005 * Math.abs(values[i]));
  });
}

/* a reading, checked: { ok, f, figure, question } or { ok: false, why, detail } */
function check(data, typed) {
  try {
    if (!data || typeof data !== "object") return { ok: false, why: "bad" };
    if (data.status === "unsupported") return { ok: false, why: "unsupported", detail: String(data.reason || "").slice(0, 200) };
    if (data.status === "wrong") return { ok: false, why: "doubt", detail: String(data.reason || "").slice(0, 200) };
    const question = String(typed || data.question || "").trim();
    if (!question) return { ok: false, why: "bad" };
    const converted = convert(data, /concentric|same cent(?:re|er)|inner circle|outer circle|एककेंद्री|संकेंद्री|सकेंद्री/i.test(question));
    const figure = new Set((Array.isArray(data.from_figure) && data.photo ? data.from_figure : []).filter(Number.isInteger));
    const problems = audit(question, converted, figure);
    if (problems.length) return { ok: false, why: "misread", detail: problems.join(", ") };
    return { ok: true, converted, f: converted.f, figure, question };
  } catch (e) {
    if (e instanceof Bad) return { ok: false, why: "bad", detail: e.message };
    throw e;
  }
}

const api = { check, convert, audit, agrees, numbersIn, plainText, WORDS };
if (typeof module === "object" && module.exports) module.exports = api; else g.AIFacts = api;
})(this);
