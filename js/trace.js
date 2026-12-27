/* The camera guide's measuring, free of any screen code: what to draw at each step of a figure, where it
   lies on the paper as the camera sees it, and whether the pencil line has appeared there. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;

const TAU = Math.PI * 2;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const xy = p => [p.x, p.y];

/* ---------- strokes, in the figure's own centimetres ---------- */
const lengthOf = s => s.k === "line" ? dist(s.p, s.q) : s.r * Math.abs(s.a1 - s.a0);
/* the place and the sideways direction a fraction f along a stroke */
function at(s, f) {
  if (s.k === "line") {
    const dx = s.q[0] - s.p[0], dy = s.q[1] - s.p[1], L = Math.hypot(dx, dy);
    return { p: [s.p[0] + dx * f, s.p[1] + dy * f], n: [-dy / L, dx / L] };
  }
  const a = s.a0 + (s.a1 - s.a0) * f;
  return { p: [s.c[0] + s.r * Math.cos(a), s.c[1] + s.r * Math.sin(a)], n: [Math.cos(a), Math.sin(a)] };
}
function distTo(p, s) {
  if (s.k === "line") {
    const dx = s.q[0] - s.p[0], dy = s.q[1] - s.p[1], t = Math.max(0, Math.min(1, ((p[0] - s.p[0]) * dx + (p[1] - s.p[1]) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(p[0] - s.p[0] - t * dx, p[1] - s.p[1] - t * dy);
  }
  const lo = Math.min(s.a0, s.a1), sweep = Math.abs(s.a1 - s.a0), turn = ((Math.atan2(p[1] - s.c[1], p[0] - s.c[0]) - lo) % TAU + TAU) % TAU;
  if (turn <= sweep || sweep >= TAU - 1e-9) return Math.abs(dist(p, s.c) - s.r);
  return Math.min(dist(p, at(s, 0).p), dist(p, at(s, 1).p));
}
/* would the pencil of stroke e be taken for a line through q running across q.n? Only if it lies close and runs much the same
   way: a line that crosses cannot run along for long */
function alongside(q, e) {
  if (distTo(q.p, e) >= 0.4) return false;
  let n;
  if (e.k === "line") { const d = dist(e.p, e.q) || 1; n = [-(e.q[1] - e.p[1]) / d, (e.q[0] - e.p[0]) / d]; }
  else { const d = dist(q.p, e.c) || 1; n = [(q.p[0] - e.c[0]) / d, (q.p[1] - e.c[1]) / d]; }
  return Math.abs(n[0] * q.n[0] + n[1] * q.n[1]) > 0.9; // within 25 degrees
}
function samplesOf(s, earlier) {
  const n = Math.max(6, Math.round(lengthOf(s) / 0.1)), out = [];
  for (let i = 0; i <= n; i++) {
    const q = at(s, 0.02 + 0.96 * i / n);
    q.fresh = !earlier.some(e => alongside(q, e));   // not already pencil from an earlier step
    out.push(q);
  }
  return out;
}

/* ---------- the lesson ---------- */
/* the steps of a built figure (its Scene), as far as the answer: what the pencil adds at each */
function plan(scene) {
  const earlier = [];
  const steps = scene.steps.slice(0, scene.done + 1).map((st, i) => {
    const step = { title: st.title, text: st.text, strokes: [], points: [], rulers: [], pros: [], tags: [], angles: [] };
    for (const e of scene.els) {
      if (e.step !== i) continue;
      if (e.k === "line" && e.pencil !== false && e.role !== "temp") step.strokes.push({ k: "line", p: xy(e.p), q: xy(e.q), role: e.role });
      else if (e.k === "arc" && e.role !== "temp") step.strokes.push({ k: "arc", c: xy(e.c), r: e.r, a0: e.a0, a1: e.a1, role: e.role, lab: e.lab });
      else if (e.k === "pt") step.points.push({ label: e.label, p: xy(e.p) });
      else if (e.k === "ruler") step.rulers.push({ p: xy(e.p), q: xy(e.q), value: e.value });
      else if (e.k === "pro") step.pros.push({ v: xy(e.v), a0: e.a0, deg: e.deg, sign: e.sign });
      else if (e.k === "tag" && e.role !== "temp") step.tags.push({ p: xy(e.p), q: xy(e.q), text: e.text });
      else if (e.k === "ang") step.angles.push({ v: xy(e.v), p: xy(e.p), q: xy(e.q), text: e.text });
    }
    step.strokes = step.strokes.filter(s => lengthOf(s) > 0.3);
    step.strokes.forEach(s => s.samples = samplesOf(s, earlier));
    earlier.push(...step.strokes);
    return step;
  });
  const points = steps.flatMap(s => s.points.map(q => q.p));
  const centre = [0, 1].map(j => points.reduce((t, p) => t + p[j], 0) / (points.length || 1)); // rulers lie on the side away from this
  return { steps, anchor: anchorOf(steps), centre };
}
/* the two points the student taps to line the picture up: the first pair whose distance was measured
   with the ruler (else any two well apart) */
function anchorOf(steps) {
  const given = steps.flatMap(s => s.rulers.flatMap(r => [r.value, 2 * r.value]));
  const pts = [];
  steps.forEach((s, i) => s.points.forEach(p => { if (p.label && !pts.some(q => q.label === p.label)) pts.push({ label: p.label, p: p.p, step: i }); }));
  const pairs = [];
  for (let j = 1; j < pts.length; j++) for (let i = 0; i < j; i++) if (dist(pts[i].p, pts[j].p) >= 1.5) pairs.push({ a: pts[i], b: pts[j], upTo: Math.max(pts[i].step, pts[j].step), known: given.some(v => Math.abs(v - dist(pts[i].p, pts[j].p)) < 1e-3) });
  if (!pairs.length) return null;
  /* earliest first; among those, the two farthest apart line the picture up most truly */
  const early = (x, y) => x.upTo - y.upTo || dist(y.a.p, y.b.p) - dist(x.a.p, x.b.p);
  const known = pairs.filter(p => p.known).sort(early)[0], any = pairs.slice().sort(early)[0];
  /* a measured length is worth one extra step of drawing first */
  return known && known.upTo <= any.upTo + 1 ? known : any;
}

/* ---------- where the figure lies in the camera picture ---------- */
/* a turn, a size and a shift (the camera looks down, so the y axis flips) */
function transform(a, b, ta, tb) {
  const zx = b[0] - a[0], zy = -(b[1] - a[1]), wx = tb[0] - ta[0], wy = tb[1] - ta[1], d = zx * zx + zy * zy;
  const re = (wx * zx + wy * zy) / d, im = (wy * zx - wx * zy) / d;
  return make(re, im, ta[0] - (re * a[0] - im * -a[1]), ta[1] - (im * a[0] + re * -a[1]));
}
function make(re, im, tx, ty) {
  const s = Math.hypot(re, im);
  return {
    re, im, tx, ty, s,
    map: p => [re * p[0] + im * p[1] + tx, im * p[0] - re * p[1] + ty],
    normal: n => [(re * n[0] + im * n[1]) / s, (im * n[0] - re * n[1]) / s]
  };
}
/* the same transform, shifted, turned and resized about a point */
function nudge(T, dx, dy, turn, grow, about) {
  const c = Math.cos(turn) * grow, n = Math.sin(turn) * grow, x = T.tx - about[0], y = T.ty - about[1];
  return make(T.re * c - T.im * n, T.im * c + T.re * n, about[0] + c * x - n * y + dx, about[1] + n * x + c * y + dy);
}

/* ---------- looking for pencil ---------- */
/* grey picture, softened a little so that grain does not look like lines */
/* The lines of a notebook are printed in colour, blue or red, and pencil is grey: it takes away all colours alike. So each dot
   is measured by the colour that is left most of, as against the paper: there printed lines nearly vanish, and pencil stays dark.
   `tone`: what the colours are to be multiplied by for the paper to look white, whatever the light in the room */
function tone(rgba) {
  const seen = [], step = 4 * Math.max(1, Math.floor(rgba.length / 4 / 1500));
  for (let j = 0; j + 2 < rgba.length; j += step) seen.push([rgba[j], rgba[j + 1], rgba[j + 2]]);
  seen.sort((a, b) => b[1] - a[1]); // the paper is the light part of the picture
  const half = seen.slice(Math.floor(seen.length * 0.1), Math.max(1, Math.floor(seen.length * 0.5))), mid = c => half.map(p => p[c]).sort((a, b) => a - b)[half.length >> 1] || 1, m = [mid(0), mid(1), mid(2)], to = Math.min(...m) * 1.08;
  return m[1] < 40 ? [1, 1, 1] : m.map(v => Math.max(0.6, Math.min(1.25, to / v)));
}
/* `plain`: by brightness alone */
function grey(rgba, w, h, plain) {
  const a = new Uint8Array(w * h), b = new Uint8Array(w * h);
  if (plain) for (let i = 0, j = 0; i < a.length; i++, j += 4) a[i] = (rgba[j] * 77 + rgba[j + 1] * 150 + rgba[j + 2] * 29) >> 8;
  else { const [p, q, r] = tone(rgba); for (let i = 0, j = 0; i < a.length; i++, j += 4) { const x = rgba[j] * p, y = rgba[j + 1] * q, z = rgba[j + 2] * r, m = x > y ? (x > z ? x : z) : y > z ? y : z; a[i] = m > 255 ? 255 : m; } }
  b.set(a);
  for (let y = 1; y < h - 1; y++) for (let x = 1, i = y * w + 1; x < w - 1; x++, i++)
    b[i] = (4 * a[i] + 2 * (a[i - 1] + a[i + 1] + a[i - w] + a[i + w]) + a[i - w - 1] + a[i - w + 1] + a[i + w - 1] + a[i + w + 1]) >> 4;
  return { d: b, w, h };
}
const pick = (I, x, y) => { const u = x + 0.5 | 0, v = y + 0.5 | 0; return u >= 0 && v >= 0 && u < I.w && v < I.h ? I.d[v * I.w + u] : -1; };
function threshold(I) {
  const diffs = [];
  for (let y = 7; y < I.h - 7; y += 11) for (let x = 7; x < I.w - 7; x += 11) diffs.push(Math.abs(I.d[y * I.w + x] - I.d[y * I.w + x + 3]));
  diffs.sort((a, b) => a - b);
  return Math.max(11, 4.5 * (diffs[diffs.length >> 1] || 1));
}
/* the strongest thin dark line crossing one sample place: how dark, and how far to the side */
function ridge(I, u, v, nx, ny, reach, gap) {
  let best = -1, where = 0;
  for (let t = -reach; t <= reach; t++) {
    const m = pick(I, u + nx * t, v + ny * t), l = pick(I, u + nx * (t - gap), v + ny * (t - gap)), r = pick(I, u + nx * (t + gap), v + ny * (t + gap));
    if (m < 0 || l < 0 || r < 0) continue;
    const c = Math.min(l, r) - m;
    if (c > best) { best = c; where = t; }
  }
  return { c: best, t: where };
}
/* every thin dark line that crosses one sample place: its distance to the side */
function crossings(I, u, v, nx, ny, reach, gap, tau) {
  const c = [];
  for (let t = -reach; t <= reach; t++) {
    const m = pick(I, u + nx * t, v + ny * t), l = pick(I, u + nx * (t - gap), v + ny * (t - gap)), r = pick(I, u + nx * (t + gap), v + ny * (t + gap));
    c.push(m < 0 || l < 0 || r < 0 ? -1 : Math.min(l, r) - m);
  }
  return c.map((v_, i) => v_ > tau && v_ >= (c[i - 1] ?? -1) && v_ > (c[i + 1] ?? -1) ? i - reach : null).filter(t => t !== null);
}
/* which samples of a stroke have pencil under them. A line must run along the stroke for five places
   in a row without drifting sideways much, so that another line merely crossing it does not count. */
function inked(I, T, stroke, tau, slack = 0.3) {
  const reach = Math.max(3, Math.round(slack * T.s)), gap = Math.max(3, Math.round(0.12 * T.s));
  const hop = Math.max(2, 0.07 * T.s), drift = Math.max(3, 0.13 * T.s);
  const hit = stroke.samples.map(q => { const p = T.map(q.p), n = T.normal(q.n); return crossings(I, p[0], p[1], n[0], n[1], reach, gap, tau); });
  const out = new Array(hit.length).fill(false);
  for (let s = 0; s + 5 <= hit.length; s++) for (const first of hit[s]) {
    let last = first, found = 1, missed = 0, j = s + 1;
    for (; j < hit.length && found < 5; j++) {
      let next = null;
      for (const t of hit[j]) if (Math.abs(t - last) <= hop * (1 + missed) && Math.abs(t - first) <= drift && (next === null || Math.abs(t - last) < Math.abs(next - last))) next = t;
      if (next !== null) { last = next; found++; } else if (++missed > 1) break;   // one gap: where two arcs cross
    }
    if (found === 5) { out.fill(true, s, j); break; }
  }
  return out;
}
/* A compass arc that only serves to find where a line goes is not asked for, once that line can be judged: each student opens
   the compass as they like (any radius over half bisects), and the line is what counts */
function opening(step, s) {
  if (s.k !== "arc" || s.role !== "build") return false;
  return step.strokes.slice(step.strokes.indexOf(s) + 1).some(k => k.k === "line" && k.samples.filter(q => q.fresh).length >= 6);
}
/* how much of each new stroke of a step is now on the paper */
function seen(I, T, step, tau) {
  const strokes = step.strokes.map(s => {
    const marks = inked(I, T, s, tau);
    let need = 0, got = 0;
    s.samples.forEach((q, i) => { if (q.fresh) { need++; if (marks[i]) got++; } });
    return { stroke: s, marks, need, share: need ? got / need : 1, want: s.k === "line" ? 0.55 : 0.5 };
  });
  const asked = strokes.filter(x => !opening(step, x.stroke));
  let real = asked.filter(x => x.need >= 6);   // a tiny leftover piece is too little to judge by
  if (!real.length) real = asked.filter(x => x.need >= 4);
  return {
    strokes, auto: real.length > 0,
    done: real.length > 0 && real.every(x => x.share >= x.want),
    share: real.length ? real.reduce((t, x) => t + Math.min(1, x.share / x.want), 0) / real.length : 0
  };
}
/* Is it paper that lies under the hologram? Paper is plain: cut into little squares, nearly all of them are one shade but for
   a thin line or two. A bedsheet, a carpet or a table full of things is not, and its patterns can pass for pencil.
   `lines`: all the strokes of the figure; the squares they cross are left out */
function papery(I, T, lines) {
  const pts = lines.flatMap(s => [0, 0.25, 0.5, 0.75, 1].map(f => at(s, f).p)), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), v = new Array(64);
  let squares = 0, plain = 0;
  for (let y = Math.min(...ys) - 1.5; y <= Math.max(...ys) + 1.5; y += 0.6) for (let x = Math.min(...xs) - 1.5; x <= Math.max(...xs) + 1.5; x += 0.6) {
    if (lines.some(s => distTo([x, y], s) < 0.45)) continue;
    let n = 0;
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const c = T.map([x + (i - 3.5) * 0.075, y + (j - 3.5) * 0.075]), d = pick(I, c[0], c[1]); if (d >= 0) v[n++] = d; }
    if (n < 64) continue; // partly outside the picture
    const mid = v.slice().sort((a, b) => a - b)[32];
    let odd = 0;
    for (const d of v) if (d - mid > 14 || mid - d > 14) odd++;
    squares++; if (odd < 13) plain++;
  }
  return squares < 12 || plain >= 0.5 * squares;
}
/* Are the hand and the instruments out of the way? The paper beside the new strokes must look as it
   did when the step began (a ruler or a hand changes it). */
function besides(T, step, all) {
  const out = [];
  for (const s of step.strokes) for (let i = 0; i < s.samples.length; i += 2) {
    const q = s.samples[i];
    for (const off of [-1.3, -0.7, 0.7, 1.3]) {
      const p = [q.p[0] + q.n[0] * off, q.p[1] + q.n[1] * off];
      if (!all.some(e => distTo(p, e) < 0.4)) out.push(T.map(p));
    }
  }
  return out;
}
/* the empty paper, kept up to date: the brighter of two pictures at every place, so that a hand or a tool
   caught in one of them is dropped once it has gone */
function paper(a, b) {
  if (a.w !== b.w || a.h !== b.h) return b;
  const d = a.d.slice();
  for (let i = 0; i < d.length; i++) if (b.d[i] > d[i]) d[i] = b.d[i];
  return { d, w: a.w, h: a.h };
}
/* the share of places beside the new lines where something now lies: darker than the empty paper was */
function disturbed(before, now, places) {
  const d = [];
  for (const [x, y] of places) { const a = pick(before, x, y), b = pick(now, x, y); if (a >= 0 && b >= 0) d.push(b - a); }
  if (!d.length) return 0;
  const light = d.slice().sort((a, b) => a - b)[d.length >> 1];   // the lamp or the camera brightening
  return d.filter(v => light - v > 24).length / d.length;
}

/* ---------- keeping the picture on the drawing ---------- */
function fitScore(I, T, strokes, tau, reach = 2) {
  let total = 0, n = 0, on = 0;
  const gap = Math.max(3, Math.round(0.12 * T.s));
  for (const s of strokes) for (let i = 0; i < s.samples.length; i += s.skip || 1) {
    const q = s.samples[i], p = T.map(q.p), m = T.normal(q.n), r = ridge(I, p[0], p[1], m[0], m[1], reach, gap);
    total += Math.max(0, Math.min(r.c, 3 * tau)) / (3 * tau); n++; if (r.c > tau) on++;
  }
  return { score: n ? total / n : 0, on: n ? on / n : 0 };
}
/* slide, turn and resize until the finished strokes sit on their pencil lines; `hold` are places
   (tapped or remembered) the picture should not wander far from */
function refine(I, T, strokes, tau, hold, wide) {
  if (!strokes.length) return T;
  const about = hold.length ? hold[0][1] : T.map(strokes[0].samples[0].p);
  const many = strokes.reduce((t, s) => t + s.samples.length, 0), skip = Math.max(1, Math.round(many / 260));
  const list = strokes.map(s => ({ samples: s.samples, skip }));
  const value = U => fitScore(I, U, list, tau).score - hold.reduce((t, [p, q]) => t + (dist(U.map(p), q) / (0.9 * U.s)) ** 2, 0);
  let best = T, top = value(T);
  if (wide) for (let dx = -3; dx <= 3; dx++) for (let dy = -3; dy <= 3; dy++) {
    const U = nudge(T, dx * wide / 3, dy * wide / 3, 0, 1, about), v = value(U);
    if (v > top) { top = v; best = U; }
  }
  for (let step = 8; step >= 0.5; step /= 2) {
    const turn = step * 0.0045, grow = step * 0.0035;
    for (let pass = 0; pass < 6; pass++) {
      let moved = false;
      for (const [dx, dy, a, k] of [[step, 0, 0, 1], [-step, 0, 0, 1], [0, step, 0, 1], [0, -step, 0, 1], [0, 0, turn, 1], [0, 0, -turn, 1], [0, 0, 0, 1 + grow], [0, 0, 0, 1 - grow]]) {
        const U = nudge(best, dx, dy, a, k, about), v = value(U);
        if (v > top + 1e-4) { top = v; best = U; moved = true; }
      }
      if (!moved) break;
    }
  }
  return best;
}

/* where a drawn line really stops, near the end it should have (end 0 or 1): the student's own point, as a place
   in the picture. null if it runs on, or stops short, by more than `reach` centimetres */
function endOf(I, T, stroke, end, tau, reach = 0.5) {
  if (stroke.k !== "line") return null;
  const p = end ? stroke.q : stroke.p, o = end ? stroke.p : stroke.q, d = dist(p, o) || 1, u = [(p[0] - o[0]) / d, (p[1] - o[1]) / d], n = T.normal([-u[1], u[0]]), gap = Math.max(3, Math.round(0.12 * T.s));
  let last = null, bare = 0;
  for (let t = -reach - 0.1; t <= reach + 0.35; t += 0.02) {
    const q = T.map([p[0] + u[0] * t, p[1] + u[1] * t]), r = ridge(I, q[0], q[1], n[0], n[1], 2, gap);
    if (r.c > 0.8 * tau) { if (bare > 9 && last !== null) break; last = t; bare = 0; } else bare++;
  }
  return last === null || last < -reach || last > reach ? null : T.map([p[0] + u[0] * last, p[1] + u[1] * last]);
}
const api = { plan, transform, nudge, grey, tone, threshold, inked, seen, papery, besides, paper, disturbed, fitScore, refine, endOf, at, lengthOf, distTo, dist };
if (node) module.exports = api; else g.Trace = api;
})(this);
