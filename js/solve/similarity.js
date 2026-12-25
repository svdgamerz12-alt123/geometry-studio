/* Similarity of triangles: finds which two triangles of a figure are similar, by which test (AA,
   SSS or SAS), and writes the one to one correspondence. The figure is the one read from the
   photo or typed by the student: points, the straight lines through them, lengths and angles. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const K = node ? require("./core.js") : g.Solve, T = (node ? require("../i18n.js") : g.I18N).T;
const { def, F, Nm } = K;
const { num, ratio, frac } = K.m;
const chapter = "similarity";
const same = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));
const PERMS = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
const cyclic = [[0, 1, 2], [1, 2, 0], [2, 0, 1]];

/* ---------- what the figure says ---------- */
function facts(L, fig) {
  const names = Object.keys(fig.points), lines = fig.lines.map(l => l.slice());
  const lineOf = (a, b) => lines.findIndex(l => l.includes(a) && l.includes(b));
  /* the way from v towards a: which line, and which way along it */
  const ray = (v, a) => { const i = lineOf(v, a); return i < 0 ? null : { line: i, way: Math.sign(lines[i].indexOf(a) - lines[i].indexOf(v)) }; };
  const key = (v, r, s) => v + "|" + [r, s].map(x => x.line + (x.way > 0 ? "+" : "-")).sort().join(",");
  const clash = () => L.wrong(T`The figure and the question do not agree with each other. Check what was read from the figure.`);

  /* lengths: of single pieces, and of whole sides made of them */
  const piece = new Map();
  const put = (a, b, x, text) => {
    const k = [a, b].sort().join(" ");
    if (piece.has(k) && !same(piece.get(k).x, x)) clash();
    piece.set(k, { x, text: text || num(x) });
  };
  for (const [a, b, x, text] of fig.lengths || []) {
    if (lineOf(a, b) < 0) L.cannot(T`A length is given for ${a + b}, but the figure has no such segment. Check what was read.`);
    if (!(x > 0)) L.wrong(T`A length must be more than zero.`);
    put(a, b, x, text);
  }
  const length = (a, b) => {
    const whole = piece.get([a, b].sort().join(" "));
    const l = lines[lineOf(a, b)], i = l.indexOf(a), j = l.indexOf(b), part = l.slice(Math.min(i, j), Math.max(i, j) + 1);
    let sum = 0, parts = [];
    for (let k = 0; k + 1 < part.length; k++) {
      const s = piece.get([part[k], part[k + 1]].sort().join(" "));
      if (!s) { sum = null; break; }
      sum += s.x; parts.push(s.text);
    }
    if (whole && sum !== null && part.length > 2 && !same(whole.x, sum)) clash();
    if (whole) return whole;
    return sum === null || part.length < 2 ? null : { x: sum, text: num(sum), parts };
  };

  /* angles that are known: as given, their vertically opposite and their linear pair angles */
  const known = new Map();
  const note = (v, r, s, x, why, given) => {
    const k = key(v, r, s), old = known.get(k);
    if (old) { if (!same(old.x, x, 1e-6)) clash(); if (given && !old.given) known.set(k, { x, why, given }); return false; }
    known.set(k, { x, why, given }); return true;
  };
  const back = r => ({ line: r.line, way: -r.way });
  const exists = (v, r) => lines[r.line][lines[r.line].indexOf(v) + r.way] !== undefined;
  const given = [];
  const giveAngle = (v, a, c, x, why) => {
    const r = ray(v, a), s = ray(v, c);
    if (!r || !s || (r.line === s.line)) L.cannot(T`An angle is given at ${v}, but the figure has no such angle. Check what was read.`);
    if (!(x > 0 && x < 180)) L.wrong(T`An angle of a figure must be between 0° and 180°.`);
    /* said both in the question and on the figure, it is one fact */
    if (note(v, r, s, x, why, true)) given.push({ v, a, c, x, why });
  };
  for (const [v, a, c, x] of fig.angles || []) giveAngle(v, a, c, x, "given");
  for (const [v, a, c] of fig.right || []) giveAngle(v, a, c, 90, "right");
  for (const [k, info] of [...known]) {
    const [v, pair] = k.split("|"), [r, s] = pair.split(",").map(t => ({ line: +t.slice(0, -1), way: t.endsWith("+") ? 1 : -1 }));
    if (exists(v, back(r)) && exists(v, back(s))) note(v, back(r), back(s), info.x, "opposite");
    if (exists(v, back(r))) note(v, back(r), s, 180 - info.x, "linear");
    if (exists(v, back(s))) note(v, r, back(s), 180 - info.x, "linear");
  }

  /* lines stated to be parallel */
  const parallel = new Set();
  for (const [a, b, c, d] of fig.parallel || []) {
    const i = lineOf(a, b), j = lineOf(c, d);
    if (i < 0 || j < 0 || i === j) L.cannot(T`The parallel lines named in the question are not both in the figure. Check what was read.`);
    parallel.add(i + " " + j); parallel.add(j + " " + i);
  }
  /* which way a ray points, +1 or −1 along the direction of its line's group */
  const heading = r => {
    const l = lines[r.line], p = fig.points[l[0]], q = fig.points[l[l.length - 1]];
    return [(q[0] - p[0]) * r.way, (q[1] - p[1]) * r.way];
  };
  const alongside = (r, s) => {
    if (r.line !== s.line && !parallel.has(r.line + " " + s.line)) return 0;
    const u = heading(r), v = heading(s);
    return Math.sign(u[0] * v[0] + u[1] * v[1]);
  };

  /* are the angle at v (towards a, b) and the angle at w (towards c, d) equal, and why? */
  const equal = (v, a, b, w, c, d) => {
    const r1 = ray(v, a), r2 = ray(v, b), s1 = ray(w, c), s2 = ray(w, d);
    const one = known.get(key(v, r1, r2)), two = known.get(key(w, s1, s2));
    if (v === w && key(v, r1, r2) === key(w, s1, s2)) return { why: "common" };
    if (one && two) return same(one.x, two.x, 1e-6) ? { why: "known", x: one.x, one, two } : null;
    if (v === w && key(v, back(r1), back(r2)) === key(w, s1, s2)) return { why: "opposite" };
    if (parallel.size) for (const [p, q] of [[s1, s2], [s2, s1]]) {
      const m = alongside(r1, p), n = alongside(r2, q);
      if (m && n && m === n) return { why: v === w ? "common" : "parallel", x: one ? one.x : two ? two.x : undefined };
    }
    return null;
  };
  return { names, lines, lineOf, length, equal, given, known, ray, key };
}

/* every triangle of the figure: three points joined in pairs and not in one line */
function triangles(f) {
  const out = [], n = f.names.slice().sort();
  for (let i = 0; i < n.length; i++) for (let j = i + 1; j < n.length; j++) for (let k = j + 1; k < n.length; k++) {
    const [a, b, c] = [n[i], n[j], n[k]], x = f.lineOf(a, b), y = f.lineOf(b, c), z = f.lineOf(c, a);
    if (x >= 0 && y >= 0 && z >= 0 && x !== y) out.push([a, b, c]);
  }
  return out;
}
const area = (P, [a, b, c]) => Math.abs((P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[c][0] - P[a][0]) * (P[b][1] - P[a][1])) / 2;
const corner = (P, t, i) => {
  const v = P[t[i]], a = P[t[(i + 1) % 3]], b = P[t[(i + 2) % 3]];
  const u = [a[0] - v[0], a[1] - v[1]], w = [b[0] - v[0], b[1] - v[1]];
  return Math.acos(Math.max(-1, Math.min(1, (u[0] * w[0] + u[1] * w[1]) / (Math.hypot(...u) * Math.hypot(...w))))) * 180 / Math.PI;
};

/* what is given about one triangle must be possible: lengths and angles together */
function agrees(L, f, t) {
  const wrong = () => L.wrong(T`The lengths and angles given for Δ${t.join("")} cannot all be true. Check the question and the figure.`);
  const at = i => [t[i], t[(i + 1) % 3], t[(i + 2) % 3]];
  const angle = [0, 1, 2].map(i => { const [v, a, b] = at(i), k = f.known.get(f.key(v, f.ray(v, a), f.ray(v, b))); return k ? k.x : null; });
  const given = angle.filter(x => x !== null), sum = given.reduce((a, x) => a + x, 0);
  if (given.length === 3 ? !same(sum, 180, 1e-6) : sum >= 180) wrong();
  const sides = [[0, 1], [1, 2], [2, 0]].map(([i, j]) => f.length(t[i], t[j]));
  if (!sides.every(Boolean)) return;
  const len = sides.map(s => s.x), [p, q, r] = len; /* corners 0–1, 1–2, 2–0 */
  if (!(p + q > r * (1 + 1e-12) && q + r > p * (1 + 1e-12) && r + p > q * (1 + 1e-12))) wrong();
  angle.forEach((x, i) => {
    if (x === null) return;
    /* the two sides that meet at corner i, and the side facing it */
    const a = len[i], b = len[(i + 2) % 3], c = len[(i + 1) % 3];
    const real = Math.acos(Math.max(-1, Math.min(1, (a * a + b * b - c * c) / (2 * a * b)))) * 180 / Math.PI;
    if (Math.abs(real - x) > 1) wrong();
  });
}

/* one triangle compared with another in one order of its corners */
function compare(f, one, two) {
  const angleAt = (t, i) => [t[i], t[(i + 1) % 3], t[(i + 2) % 3]];
  const equal = [0, 1, 2].map(i => f.equal(...angleAt(one, i), ...angleAt(two, i)));
  const sides = [[0, 1], [1, 2], [2, 0]].map(([i, j]) => {
    const p = f.length(one[i], one[j]), q = f.length(two[i], two[j]);
    return p && q ? { i, j, p, q, k: p.x / q.x } : null;
  });
  const AA = equal.filter(Boolean).length >= 2;
  const SSS = sides.every(Boolean) && sides.every(s => same(s.p.x * sides[0].q.x, sides[0].p.x * s.q.x));
  let SAS = null;
  for (let i = 0; i < 3 && !SAS; i++) {
    /* the two sides that meet at corner i */
    const a = sides[i], b = sides[(i + 2) % 3];
    if (equal[i] && a && b && same(a.p.x * b.q.x, b.p.x * a.q.x)) SAS = { at: i, a, b };
  }
  return { equal, sides, AA, SSS, SAS };
}

/* the figure drawn about eight units across */
function scaled(points) {
  const all = Object.values(points), xs = all.map(p => p[0]), ys = all.map(p => p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), k = 8 / Math.max(Math.max(...xs) - x0, Math.max(...ys) - y0, 1e-9);
  const out = {};
  for (const n in points) out[n] = [(points[n][0] - x0) * k, (points[n][1] - y0) * k];
  return out;
}

function solve(L, fig, v) {
  if (!fig || !fig.points || Object.keys(fig.points).length < 3 || !(fig.lines || []).length) L.cannot(T`This question needs its figure. Add a photo that shows the figure.`);
  const f = facts(L, fig), P = scaled(fig.points), list = triangles(f);
  if (list.length < 2) L.cannot(T`I can find only ${list.length} triangle in this figure. Check what was read from the figure.`);
  list.forEach(t => agrees(L, f, t));
  const name = t => t.join("");
  /* the triangles the question names, if it names them */
  const asked = v.only ? v.only.map(t => [...t].sort().join("")) : null;
  const found = [], told = [];
  for (let i = 0; i < list.length; i++) for (let j = 0; j < list.length; j++) {
    if (i === j) continue;
    let one = list[i], two = list[j];
    /* the larger triangle is written first, as books do */
    const bigger = area(P, one) - area(P, two);
    if (bigger < -1e-6 || (Math.abs(bigger) <= 1e-6 && name(one) > name(two))) continue;
    if (asked && !(asked.includes(name(one)) && asked.includes(name(two)))) continue;
    let best = null;
    for (const perm of PERMS) {
      const other = perm.map(k => two[k]), c = compare(f, one, other);
      const test = c.AA ? "AA" : c.SSS ? "SSS" : c.SAS ? "SAS" : null;
      if (!test) continue;
      /* when two orders both pass, the one that fits the drawing is meant */
      const off = [0, 1, 2].reduce((s, k) => s + Math.abs(corner(P, one, k) - corner(P, other, k)), 0);
      const rank = (test === "AA" ? 0 : test === "SSS" ? 1 : 2) * 1000 + off;
      if (!best || rank < best.rank) best = { one, two: other, c, test, rank, off };
    }
    if (best) found.push(best);
    told.push([one, two]);
  }
  return { f, P, list, found, told, name };
}

/* ---------- the figure ---------- */
function draw(L, f, P, fig) {
  const done = new Set();
  f.lines.forEach((l, i) => L.seg("g" + i, P[l[0]], P[l[l.length - 1]]));
  for (const n of f.names) L.pt(n, P[n]);
  const centre = f.names.reduce((a, n) => [a[0] + P[n][0] / f.names.length, a[1] + P[n][1] / f.names.length], [0, 0]);
  for (const [a, b, x, text] of fig.lengths || []) {
    const id = "len" + [a, b].sort().join("");
    if (done.has(id)) continue;
    done.add(id);
    /* the number goes outside the figure, or outside its own triangle */
    const third = f.names.find(n => n !== a && n !== b && f.lineOf(n, a) >= 0 && f.lineOf(n, b) >= 0);
    L.len(id, P[a], P[b], text || num(x), { c: "gold", away: third ? P[third] : centre });
  }
  f.given.forEach((q, i) => {
    const id = "a" + i, arm = Math.min(Math.hypot(P[q.a][0] - P[q.v][0], P[q.a][1] - P[q.v][1]), Math.hypot(P[q.c][0] - P[q.v][0], P[q.c][1] - P[q.v][1]));
    if (q.why === "right") L.right(id, P[q.v], P[q.a], P[q.c]);
    else L.ang(id, P[q.v], P[q.a], P[q.c], num(q.x) + "°", { c: "gold", radius: Math.min(0.75, arm * 0.3) });
    q.id = id;
  });
}
/* a mark for the angle of a triangle, used while it is being talked about */
function mark(L, P, id, t, i, colour, label) {
  const v = P[t[i]], a = P[t[(i + 1) % 3]], b = P[t[(i + 2) % 3]];
  const arm = Math.min(Math.hypot(a[0] - v[0], a[1] - v[1]), Math.hypot(b[0] - v[0], b[1] - v[1]));
  if (!L.ids.has(id)) L.ang(id, v, a, b, label || "", { c: colour, radius: Math.min(1, arm * 0.42), hidden: true });
  return id;
}

/* the angle of triangle t at its corner i, the arms in the order of the triangle's name: ∠ACB */
const def3 = (t, i) => { const [a, b] = [0, 1, 2].filter(k => k !== i); return "∠" + t[a] + t[i] + t[b]; };
const side = (t, s) => t[Math.min(s.i, s.j)] + t[Math.max(s.i, s.j)];
function write(L, got, fig) {
  const { f, P, found, told, list } = got;
  draw(L, f, P, fig);
  list.forEach(t => L.poly("t" + t.join(""), t.map(n => P[n]), { c: "blue", hidden: true }));
  const sided = [...new Map((fig.lengths || []).map(l => [[l[0], l[1]].sort().join(""), l])).values()];
  const givenLines = [
    ...f.given.map(q => `∠${q.a}${q.v}${q.c} = ${num(q.x)}°`),
    ...sided.map(([a, b, x, text]) => `${a}${b} = ${text || num(x)}`),
    ...(fig.parallel || []).map(([a, b, c, d]) => `${a}${b} ∥ ${c}${d}`)
  ];
  const onLine = f.lines.filter(l => l.length > 2).flatMap(l => l.slice(1, -1).map(n => T`${n} is on side ${l[0] + l[l.length - 1]}`));
  L.question = [
    ...(onLine.length ? [T`In the figure, ${onLine.join(", ")}.`] : [T`Look at the figure.`]),
    ...(givenLines.length ? [givenLines.join(", ") + "."] : []),
    T`Which two triangles are similar, and by which test?`
  ];

  if (!found.length) return notSimilar(L, got, givenLines);
  /* one pair for each two triangles, the surest first */
  const pairs = found.sort((a, b) => a.rank - b.rank);
  const shown = pairs.slice(0, 3);
  L.chips = [...new Set(shown.map(p => T`${p.test} test of similarity`))];
  L.beat({ kind: "given", title: T`Read the figure`, m: givenLines.length ? givenLines : onLine, w: T`Write down what the figure and the question give.`, hot: f.given.map(q => q.id).concat((fig.lengths || []).map(([a, b]) => "len" + [a, b].sort().join(""))) });

  shown.forEach((pair, n) => {
    const { one, two, c, test } = pair, a = one.join(""), b = two.join("");
    const tA = "t" + [...one].sort().join(""), tB = "t" + [...two].sort().join("");
    L.beat({ ...(shown.length > 1 && { head: T`Pair ${n + 1}` }), title: T`Take Δ${a} and Δ${b}`, m: T`In Δ${a} and Δ${b}`, w: T`These are the two triangles to compare.`, on: [tA, tB], hot: [tA, tB] });
    if (test === "AA") {
      const two_ = [0, 1, 2].filter(i => c.equal[i]).sort((i, j) => ({ known: 0, parallel: 1, opposite: 2, common: 3 })[c.equal[i].why] - ({ known: 0, parallel: 1, opposite: 2, common: 3 })[c.equal[j].why]).slice(0, 2);
      two_.forEach((i, k) => {
        const e = c.equal[i], colour = k ? "coral" : "mint";
        const first = def3(one, i), second = def3(two, i);
        const m1 = mark(L, P, `m${n}a${i}`, one, i, colour), m2 = mark(L, P, `m${n}b${i}`, two, i, colour);
        const how = info => info.why === "right" ? T`right angle` : info.why === "opposite" ? T`vertically opposite to the given angle` : info.why === "linear" ? T`forms a straight angle with the given angle` : T`given`;
        const reason = e.why === "common" ? T`common angle` : e.why === "opposite" ? T`vertically opposite angles` : e.why === "parallel" ? T`corresponding or alternate angles of parallel lines`
          : how(e.one) === how(e.two) ? T`each ${num(e.x)}°, ${how(e.one)}` : T`each ${num(e.x)}°`;
        const why = e.why === "common" ? T`Both triangles use the very same angle at ${one[i]}.` : e.why === "known" ? T`The two angles have the same measure.` : e.why === "opposite" ? T`Two lines crossing make equal opposite angles.` : T`Parallel lines cut by another line make equal angles.`;
        L.beat({ title: k ? T`The second pair of equal angles` : T`The first pair of equal angles`, m: `${first} ≅ ${second}`, r: reason, w: why, on: [m1, m2], hot: [m1, m2] });
      });
    } else if (test === "SSS") {
      const written = c.sides.map(s => ({ s, name1: side(one, s), name2: side(two, s) }));
      written.forEach(({ s, name1, name2 }, k) => {
        const hot = [[one[s.i], one[s.j]], [two[s.i], two[s.j]]].map(([x, y]) => "len" + [x, y].sort().join("")).filter(id => L.ids.has(id));
        const sum = [s.p, s.q].map((side, z) => side.parts ? [`${z ? name2 : name1} = ${side.parts.join(" + ")} = ${side.text}`] : []).flat();
        L.beat({ title: k ? T`Next pair of sides` : T`Compare the corresponding sides`, m: [...sum, `${name1}/${name2} = ${s.p.text}/${s.q.text} = ${frac(s.p.x, s.q.x)}`], w: T`Divide a side of the first triangle by the matching side of the second.`, hot });
      });
      L.beat({ title: T`All three ratios are equal`, m: written.map(w => `${w.name1}/${w.name2}`).join(" = ") + ` = ${frac(c.sides[0].p.x, c.sides[0].q.x)}`, w: T`So the corresponding sides are in proportion.`, on: [tA, tB], hot: [tA, tB] });
    } else {
      const { at, a: s1, b: s2 } = c.SAS, i = at, e = c.equal[i];
      for (const s of [s2, s1]) {
        const name1 = side(one, s), name2 = side(two, s);
        const hot = [[one[s.i], one[s.j]], [two[s.i], two[s.j]]].map(([x, y]) => "len" + [x, y].sort().join("")).filter(id => L.ids.has(id));
        L.beat({ title: T`Compare two pairs of sides`, m: `${name1}/${name2} = ${s.p.text}/${s.q.text} = ${frac(s.p.x, s.q.x)}`, w: T`Divide a side of the first triangle by the matching side of the second.`, hot });
      }
      const m1 = mark(L, P, `m${n}a${i}`, one, i, "mint"), m2 = mark(L, P, `m${n}b${i}`, two, i, "mint");
      L.beat({ title: T`The angle between those sides`, m: `${def3(one, i)} ≅ ${def3(two, i)}`, r: e.why === "common" ? T`common angle` : e.why === "opposite" ? T`vertically opposite angles` : e.why === "known" ? T`each ${num(e.x)}°` : T`angles of parallel lines`, w: T`The equal angle lies between the two sides compared.`, on: [m1, m2], hot: [m1, m2] });
    }
    L.beat({ kind: "theorem", title: T`So the triangles are similar`, key: true, m: `Δ${a} ~ Δ${b}`, r: T`${test} test of similarity`, w: test === "AA" ? T`Two pairs of equal angles are enough to make two triangles similar.` : test === "SSS" ? T`Three pairs of sides in proportion make two triangles similar.` : T`Two pairs of sides in proportion, with the angle between them equal, make two triangles similar.`, hot: [tA, tB] });
    L.beat({ title: T`One to one correspondence`, key: true, m: [0, 1, 2].map(i => `${one[i]} ↔ ${two[i]}`).join(", "), w: T`Each letter of the first triangle matches the letter in the same place of the second.`, hot: ["p" + one[0], "p" + two[0]] });
    L.answers.push(`Δ${a} ~ Δ${b}`, T`${test} test of similarity`, [0, 1, 2].map(i => `${one[i]} ↔ ${two[i]}`).join(", "));
  });
  L.beat({ kind: "answer", head: T`Answer`, title: T`Answers`, m: [...L.answers], key: true, w: T`These are the final answers.`, hot: ["t" + [...shown[0].one].sort().join(""), "t" + [...shown[0].two].sort().join("")] });
  /* the drawing must agree with what was found: matching corners look alike */
  if (!fig.notToScale) for (const p of shown) L.check("shape", p.off < 40 ? 1 : 0, 1);
}

/* no test passes: said only when the figure gives enough to be sure */
function notSimilar(L, got, givenLines) {
  const { f, P, told } = got;
  const unsure = () => L.cannot(T`The figure does not give enough to show that two of its triangles are similar. Check what was read from the figure.`);
  if (told.length !== 1) unsure();
  const [one, two] = told[0];
  const sides = t => [[0, 1], [1, 2], [2, 0]].map(([i, j]) => { const s = f.length(t[i], t[j]); return s && { ...s, name: t[i] + t[j] }; });
  const a = sides(one), b = sides(two);
  if (!a.every(Boolean) || !b.every(Boolean)) unsure();
  const x = a.slice().sort((p, q) => p.x - q.x), y = b.slice().sort((p, q) => p.x - q.x);
  if (x.every((s, i) => same(s.x * y[0].x, x[0].x * y[i].x))) unsure();
  const tA = "t" + one.join(""), tB = "t" + [...two].sort().join("");
  L.beat({ kind: "given", title: T`Read the figure`, m: givenLines, w: T`Write down what the figure and the question give.` });
  L.beat({ title: T`Compare the sides in order of size`, m: x.map((s, i) => `${s.name}/${y[i].name} = ${s.text}/${y[i].text} = ${frac(s.x, y[i].x)}`), w: T`Smallest with smallest and largest with largest is the only way they could match.`, on: [tA, tB], hot: [tA, tB] });
  L.answers.push(T`Δ${one.join("")} and Δ${two.join("")} are not similar, because their sides are not in proportion.`);
  L.beat({ kind: "answer", head: T`Answer`, title: T`Answers`, m: [...L.answers], key: true, w: T`These are the final answers.`, hot: [tA, tB] });
}

/* ---------- a figure read from a photo or described in a typed question ---------- */
/* ---------- which of two similar triangles is bigger ---------- */
def({
  id: "similar-bigger", chapter, name: T`Which of two similar triangles is bigger`,
  fields: [Nm("one", T`First triangle`, "ABC"), Nm("two", T`Second triangle`, "PQR"), F("p", T`Ratio: first number`, 7, { type: "whole", max: 1000 }), F("q", T`Ratio: second number`, 5, { type: "whole", max: 1000 })],
  build(L, v) {
    const { one, two, p, q } = v, k = q / p, big = Math.max(1, k);
    const shape = [[0, 0], [3, 0], [1, 2.2]], a = shape.map(x => [x[0] / big, x[1] / big]), b = shape.map(x => [3.6 + x[0] * k / big, x[1] * k / big]);
    for (const [id, pts, name, c] of [["t1", a, one, "blue"], ["t2", b, two, "gold"]]) {
      L.seg(id + "a", pts[0], pts[1], { c }); L.seg(id + "b", pts[1], pts[2], { c }); L.seg(id + "c", pts[2], pts[0], { c });
      pts.forEach((x, i) => L.pt(name[i], x));
    }
    const side = one[0] + one[1], other = two[0] + two[1], verdict = p === q ? T`both triangles are equal` : T`Δ${p > q ? one : two} is bigger`;
    L.question = [T`Δ${one} ~ Δ${two} and ${side}/${other} = ${p}/${q}. Which triangle is bigger?`];
    L.chips = [T`Similar triangles`];
    L.beat({ kind: "given", title: T`Read the question`, m: [`Δ${one} ~ Δ${two}`, `${side}/${other} = ${p}/${q}`], w: T`Corresponding sides of similar triangles are in one ratio.`, hot: ["t1a", "t2a"] });
    L.beat({ title: T`Compare one pair of sides`, key: true, m: [`${side} : ${other} = ${p} : ${q}`, p === q ? `${side} = ${other}` : p > q ? `${side} > ${other}` : `${side} < ${other}`], w: T`Every side of one triangle compares with its partner in the same way.`, hot: ["t1a", "t2a"] });
    L.answers.push(verdict);
    L.beat({ kind: "answer", head: T`Answer`, title: T`Answer`, m: [verdict], key: true, w: T`This is the required answer.` });
    const long_ = s => Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]);
    L.check("ratio", long_(a) * q, long_(b) * p);
  }
});

def({
  id: "similar-figure", chapter, name: T`Similar triangles in a figure`, hidden: true,
  fields: [],
  build(L, v) { write(L, solve(L, v.fig, v), v.fig); }
});

/* ---------- two triangles given by their sides ---------- */
def({
  id: "similar-sides", chapter, name: T`Are two triangles similar? (by their sides)`,
  fields: [
    Nm("one", T`First triangle`, "PQR"), F("a", T`First side of it`, 6), F("b", T`Second side of it`, 8), F("c", T`Third side of it`, 10),
    Nm("two", T`Second triangle`, "LMN"), F("d", T`First side of the other`, 3), F("e", T`Second side of the other`, 4), F("f", T`Third side of the other`, 5)
  ],
  build(L, v) {
    /* each triangle drawn true to its sides, side by side */
    const place = (names, s, shift) => {
      const [p, q, r] = names, [pq, qr, rp] = s;
      if (!(pq + qr > rp * (1 + 1e-12) && qr + rp > pq * (1 + 1e-12) && rp + pq > qr * (1 + 1e-12))) L.wrong(T`No triangle can have these measurements.`);
      const x = (pq * pq + qr * qr - rp * rp) / (2 * qr), y = Math.sqrt(Math.max(0, pq * pq - x * x));
      return { [p]: [shift + x, y], [q]: [shift, 0], [r]: [shift + qr, 0] };
    };
    const A = [...v.one], B = [...v.two];
    if (new Set([...A, ...B]).size !== 6) L.cannot(T`The two triangles need six different letters.`);
    const s = [v.a, v.b, v.c], t = [v.d, v.e, v.f];
    const first = place(A, s, 0), width = Math.max(...Object.values(first).map(p => p[0]));
    const second = place(B, t, 0), back = Math.min(...Object.values(second).map(p => p[0])), gap = Math.max(v.b, v.e) * 0.35;
    for (const n in second) second[n] = [second[n][0] - back + width + gap, second[n][1]];
    const sides = (N, x, keys) => [[N[0], N[1], x[0]], [N[1], N[2], x[1]], [N[2], N[0], x[2]]].map(([a, b, n], i) => [a, b, n, (v.text && v.text[keys[i]]) || num(n)]);
    const fig = { points: { ...first, ...second }, lines: [A, B].flatMap(([p, q, r]) => [[p, q], [q, r], [r, p]]), lengths: [...sides(A, s, "abc"), ...sides(B, t, "def")] };
    write(L, solve(L, fig, {}), fig);
  }
});

/* ---------- "which of the following statements is true (or false)?" ---------- */
/* What one choice says, checked against the matching of the corners. null when it cannot be read. */
function judge(v, text) {
  const s = String(text).replace(/[△∆]/g, "Δ").replace(/∼/g, "~").replace(/\b(?:seg|side)\b\.?\s*/gi, "").replace(/[.,;]\s*$/, "").trim();
  const one = [...v.one], two = [...v.map];
  let m = /^Δ?\s*([A-Z]{3})\s*~\s*Δ?\s*([A-Z]{3})$/.exec(s);
  if (m) {
    const x = [...m[1]], y = [...m[2]], inOne = n => n.every(c => one.includes(c)), inTwo = n => n.every(c => two.includes(c));
    if (new Set(x).size !== 3 || new Set(y).size !== 3) return null;
    if (inOne(x) && inTwo(y)) return { ok: x.every((c, i) => two[one.indexOf(c)] === y[i]), kind: "match" };
    if (inTwo(x) && inOne(y)) return { ok: y.every((c, i) => two[one.indexOf(c)] === x[i]), kind: "match" };
    return null;
  }
  m = /^([A-Z]{2})\s*\/\s*([A-Z]{2})\s*=\s*([A-Z]{2})\s*\/\s*([A-Z]{2})$/.exec(s);
  if (!m) return null;
  /* sides of no special shape: a statement that is true of these is true of every such pair */
  const size = [7.13, 9.41, 12.07], k = v.k ? 1 / v.k : 1.73;
  const length = n => {
    for (const [names, factor] of [[one, 1], [two, k]]) {
      const i = names.indexOf(n[0]), j = names.indexOf(n[1]);
      if (i >= 0 && j >= 0 && i !== j) return factor * size[3 - i - j];
    }
    return null;
  };
  const x = m.slice(1).map(length);
  if (x.some(n => n === null)) return null;
  return { ok: same(x[0] / x[1], x[2] / x[3]), kind: "ratio" };
}
/* the same for a line parallel to a side: X on AB, Y on AC, seg XY ∥ seg BC */
function judgeParallel(v, text) {
  const s = String(text).replace(/\b(?:seg|side)\b\.?\s*/gi, "").replace(/[.,;]\s*$/, "").trim();
  const m = /^([A-Z]{2})\s*\/\s*([A-Z]{2})\s*=\s*([A-Z]{2})\s*\/\s*([A-Z]{2})$/.exec(s);
  if (!m) return null;
  const [A, B, C, X, Y] = v.tri, t = 0.37, AB = 7.13, AC = 11.41, BC = 9.07;
  const table = [[A + B, AB], [A + C, AC], [B + C, BC], [A + X, t * AB], [X + B, (1 - t) * AB], [A + Y, t * AC], [Y + C, (1 - t) * AC], [X + Y, t * BC]];
  const length = n => { const hit = table.find(([name]) => name === n || name === n[1] + n[0]); return hit ? hit[1] : null; };
  const x = m.slice(1).map(length);
  if (x.some(n => n === null)) return null;
  return { ok: same(x[0] / x[1], x[2] / x[3]), kind: "ratio" };
}
/* "similar but not congruent" and the like */
function judgeWords(v, text) {
  const s = String(text).toLowerCase();
  const cong = v.k === 1, says = /none\b/.test(s) ? "none"
    : /not congruent (?:and|nor) not similar|neither/.test(s) ? [false, false]
      : /similar but not congruent/.test(s) ? [true, false]
        : /congruent and (?:also )?similar|similar and (?:also )?congruent/.test(s) ? [true, true]
          : /congruent but not similar/.test(s) ? [false, true] : null;
  if (says === null) return null;
  return says === "none" ? { none: true } : { ok: says[0] === true && says[1] === cong, kind: "words" };
}

def({
  id: "which-statement", chapter, name: T`Which statement is true? (similar triangles)`, hidden: true,
  fields: [],
  build(L, v) {
    if (!v.said) L.cannot(T`Type the question with its four options.`);
    const parallel = v.why === "parallel";
    const found = v.said.map(c => parallel ? judgeParallel(v, c) : judge(v, c) || (v.why === "aa" ? judgeWords(v, c) : null));
    if (found.some(f => !f)) L.cannot(T`I could not check one of the four options, so I have not solved it.`);
    const none = found.findIndex(f => f.none);
    if (none >= 0) found[none] = { ok: !found.some(f => f.ok), kind: "words" };
    const right = found.map((f, i) => f.ok === v.wanted ? i : -1).filter(i => i >= 0);
    if (right.length !== 1) L.cannot(T`The options do not lead to exactly one answer. Check the question and its options.`);
    const list = v.said.map((c, i) => `(${"ABCD"[i]}) ${c.trim().replace(/[.,;]$/, "")}`);
    L.notToScale = true;
    let given, matched, hot;
    if (parallel) {
      const [A, B, C, X, Y] = v.tri, a = [2.4, 4.6], b = [0, 0], c = [6.4, 0], t = 0.55;
      const x = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])], y = [a[0] + t * (c[0] - a[0]), a[1] + t * (c[1] - a[1])];
      L.seg("AB", a, b, { c: "blue" }); L.seg("BC", b, c, { c: "gold" }); L.seg("CA", c, a, { c: "blue" }); L.seg("XY", x, y, { c: "gold" });
      L.pt(A, a); L.pt(B, b); L.pt(C, c); L.pt(X, x); L.pt(Y, y);
      hot = ["XY", "BC"];
      given = [`Δ${A}${B}${C}`, `seg ${X}${Y} ∥ seg ${B}${C}`, `${A}-${X}-${B}, ${A}-${Y}-${C}`];
      matched = { title: T`Basic proportionality theorem`, m: [`${A}${X}/${X}${B} = ${A}${Y}/${Y}${C}`, `${A}${X}/${A}${B} = ${A}${Y}/${A}${C} = ${X}${Y}/${B}${C}`], r: T`a line parallel to a side divides the other two sides in the same ratio`, w: T`Because the line is parallel to the third side, these ratios are equal.` };
    } else {
      const one = [...v.one], two = [...v.map], shape = [[1.7, 4.2], [0, 0], [5.2, 0]], k = v.k === 1 ? 1 : 0.68;
      const second = shape.map(p => [6.4 + k * p[0], k * p[1]]);
      [[one, shape, "blue", "one"], [two, second, "mint", "two"]].forEach(([names, at, c, id]) => {
        [0, 1, 2].forEach(i => L.seg(id + i, at[i], at[(i + 1) % 3], { c }));
        names.forEach((n, i) => L.pt(n, at[i]));
      });
      hot = ["one0", "one1", "one2", "two0", "two1", "two2"];
      given = v.given;
      const pairs = one.map((n, i) => `${n} ↔ ${two[i]}`).join(", ");
      matched = { title: T`Match the corners`, m: [pairs, `∴ Δ${v.one} ~ Δ${v.map}`], r: v.why === "sides" ? T`SSS test of similarity` : v.why === "aa" ? T`AA test of similarity` : T`corresponding corners of similar triangles`, w: v.why === "given" ? T`The order of the letters shows which corners correspond.` : v.why === "sides" ? T`Each corner lies between two sides; match it with the corner between the two matching sides.` : T`Corners with equal angles correspond to each other.` };
    }
    L.question = given.slice();
    L.beat({ kind: "given", title: T`Read the figure`, m: given, w: T`Write down what the figure and the question give.`, hot });
    L.beat(Object.assign({ hot }, matched));
    if (v.why === "aa" && v.k) L.beat({ title: T`Compare the sizes`, m: [`${v.sides[0]}/${v.sides[1]} = ${num(v.k)}`, v.k === 1 ? `Δ${v.one} ≅ Δ${v.map}` : `${v.sides[0]} ≠ ${v.sides[1]}`], w: v.k === 1 ? T`Matching sides are equal, so the triangles are also congruent.` : T`Matching sides are not equal, so the triangles are similar but not congruent.` });
    found.forEach((f, i) => {
      L.beat({ title: T`Check option (${"ABCD"[i]})`, m: [list[i], f.ok ? T`This is true.` : T`This is false.`],
        w: f.kind === "ratio" ? (f.ok ? T`Both sides of this equation compare matching sides in the same way.` : T`The sides in this equation do not match each other, so it need not hold.`)
          : f.kind === "match" ? (f.ok ? T`The corners are written in matching order.` : T`The corners are not written in matching order.`)
            : (f.ok ? T`This agrees with what was found above.` : T`This does not agree with what was found above.`), hot });
    });
    const line = T`Correct option: ${list[right[0]]}`;
    L.answers.push(line);
    L.beat({ kind: "answer", head: T`Answer`, title: T`The correct option`, m: [line], key: true, w: v.wanted ? T`Only this statement is true.` : T`Only this statement is false.`, hot });
  }
});
})(this);
