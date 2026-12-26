/* Plays a recorded Scene on a canvas: moving camera, ruler, compass, protractor and pencil. */
(function (g) {
"use strict";
const { V, TAU, RAD, sub, dist, ang, polar, clamp } = g.Geo;
/* "edge" gives a soft fall-off towards the sides, "dots" a dotted grid, "glow" a halo round the main lines */
const THEMES = {
  premium: { ink: "#f5f7ff", gold: "#f6cf6f", coral: "#ff8270", build: "#8aa6ff", build2: "#9cc8ff", aux: "#94a3d4", mint: "#5ae6bb", violet: "#c9adff", paper: "#0e1630", edge: "#080d1d", metal: "#cfd8ee", tool: "#1d2a52", toolLine: "#9cb6f0", toolInk: "#dbe6ff", glow: 0.17, dots: true },
  "premium-paper": { ink: "#141c36", gold: "#9a6200", coral: "#d23d29", build: "#3b55c4", build2: "#2f49b0", aux: "#6b75a0", mint: "#07805b", violet: "#6a3fc4", paper: "#fffdf8", edge: "#f3ecdd", metal: "#4b5674", tool: "#eef1ff", toolLine: "#6d84d6", toolInk: "#26305c", glow: 0.09, dots: true },
  dark: { glow: 0.14, ink: "#e9eef8", gold: "#f4c95d", coral: "#ff7d6b", build: "#7aa0e6", build2: "#8fc2ff", aux: "#8a9ccc", mint: "#4fe3b2", violet: "#c3a6ff", paper: "#0e192e", metal: "#c5d0e6", tool: "#1d3054", toolLine: "#8fb0e8", toolInk: "#cfdcf5" },
  paper: { ink: "#17223b", gold: "#a96d00", coral: "#cf3d2a", build: "#3b64bd", build2: "#2f55a8", aux: "#6b7799", mint: "#08815c", violet: "#6a3fc4", paper: "#ffffff", metal: "#4d5a78", tool: "#e8eefb", toolLine: "#5c7ec4", toolInk: "#26365c" }
};
const ST = {
  given: { c: "gold", w: 2.8, glow: 1 }, ink: { c: "ink", w: 1.9 }, thin: { c: "gold", w: 1.2, dash: [5, 5] },
  build: { c: "build", w: 1.5 }, build2: { c: "build2", w: 1.5 }, aux: { c: "aux", w: 1.5, dash: [7, 6] },
  tan: { c: "coral", w: 2.6, glow: 1 }, ans: { c: "mint", w: 3, glow: 1 }, bonus: { c: "violet", w: 2.6, glow: 1, dash: [9, 5] }
};
/* how strongly each kind of mark stays visible once its step is over */
const DIM = { given: 1, result: 1, point: 1, keep: 1, aid: 1, helper: 0.45, build: 0.3, aux: 0.4, mark: 0.6, tag: 0, temp: 0 };
const ease = k => { k = clamp(k); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
const lerp = (a, b, k) => a + (b - a) * k;
const lerpV = (a, b, k) => V(lerp(a.x, b.x, k), lerp(a.y, b.y, k));
const lerpA = (a, b, k) => a + ((((b - a) % TAU) + TAU + Math.PI) % TAU - Math.PI) * k;

function segDist(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, k = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1));
  return Math.hypot(p.x - a.x - k * dx, p.y - a.y - k * dy);
}
const isCircle = e => e.k === "arc" && Math.abs(Math.abs(e.a1 - e.a0) - TAU) < 1e-6;
function pointsOf(e) {
  if (e.k === "pt") return [e.p];
  if (e.k === "line" || e.k === "ruler") return [e.p, e.q];
  if (e.k === "arc") return Array.from({ length: 17 }, (_, i) => polar(e.c, e.r, e.a0 + (e.a1 - e.a0) * i / 16));
  if (e.k === "pro") return [e.v];
  return [];
}
function bbox(points) {
  if (!points.length) return null;
  const xs = points.map(p => p.x), ys = points.map(p => p.y);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
}
/* put each letter in the widest empty angle around its point */
function placeLabels(els, centre) {
  const pts = els.filter(e => e.k === "pt"), lines = els.filter(e => e.k === "line" && e.role !== "temp");
  const circles = els.filter(isCircle);
  for (const e of pts) {
    const p = e.p, used = [];
    for (const l of lines) if (segDist(p, l.p, l.q) < 1e-6) {
      if (dist(p, l.p) > 1e-4) used.push(ang(sub(l.p, p)));
      if (dist(p, l.q) > 1e-4) used.push(ang(sub(l.q, p)));
    }
    for (const c of circles) if (Math.abs(dist(p, c.c) - c.r) < 1e-6) { const a = ang(sub(p, c.c)); used.push(a + Math.PI / 2, a - Math.PI / 2); }
    for (const o of pts) { const d = dist(p, o.p); if (d > 1e-6 && d < 0.45) used.push(ang(sub(o.p, p))); }
    const away = dist(p, centre) > 1e-6 ? ang(sub(p, centre)) : -Math.PI / 2;
    if (!used.length) { e.dirA = e.dirA0 = away; e.lr = 1; continue; }
    const a = used.map(x => ((x % TAU) + TAU) % TAU).sort((x, y) => x - y);
    let best = -Infinity;
    a.forEach((from, i) => {
      const gap = (i + 1 < a.length ? a[i + 1] : a[0] + TAU) - from, m = from + gap / 2, score = gap + 0.35 * Math.cos(m - away);
      if (score > best) { best = score; e.dirA = m; }
    });
    e.dirA0 = e.dirA; e.lr = 1;
  }
}
/* slide each measurement along its segment until it is clear of points, lines, circles and other measurements */
function placeTags(els, need) {
  const pts = els.filter(e => e.k === "pt"), lines = els.filter(e => e.k === "line" && e.role !== "temp"), circles = els.filter(isCircle);
  const placed = [];
  for (const e of els) {
    if (e.k !== "tag") continue;
    const others = lines.filter(l => !(segDist(e.p, l.p, l.q) < 1e-6 && segDist(e.q, l.p, l.q) < 1e-6));
    let best = -1, spot = e.p;
    for (const f of [0.5, 0.68, 0.32, 0.8, 0.2, 0.9]) {
      const q = lerpV(e.p, e.q, f);
      const room = Math.min(need, ...pts.map(o => dist(q, o.p)), ...others.map(l => segDist(q, l.p, l.q) * 1.6),
        ...circles.map(c => Math.abs(dist(q, c.c) - c.r) * 1.6), ...placed.map(o => dist(q, o)));
      if (room > best + 1e-9) { best = room; e.f = f; spot = q; }
    }
    placed.push(spot);
    e.side = e.out = 1; e.room = e.f;
  }
}
/* a length whose segment has other lettered points on it says which segment it means: "BC = 6 cm" */
function nameTags(els) {
  const pts = els.filter(e => e.k === "pt" && e.label);
  for (const e of els) {
    if (e.k !== "tag") continue;
    e.shown = e.text;
    const a = pts.find(o => dist(o.p, e.p) < 1e-6), b = pts.find(o => dist(o.p, e.q) < 1e-6);
    if (!a || !b || !/^(≈ )?√?[\d.]+ cm$/.test(e.text)) continue;
    if (pts.some(o => segDist(o.p, e.p, e.q) < 1e-6 && dist(o.p, e.p) > 1e-4 && dist(o.p, e.q) > 1e-4))
      e.shown = [a.label, b.label].sort().join("") + (e.text[0] === "≈" ? " " : " = ") + e.text;
  }
}
/* keep an angle's number off the line that bisects it */
function placeAngles(els) {
  const lines = els.filter(e => e.k === "line" && e.role !== "temp");
  for (const e of els) {
    if (e.k !== "ang") continue;
    const a0 = ang(sub(e.p, e.v)), d = ((ang(sub(e.q, e.v)) - a0 + Math.PI * 3) % TAU) - Math.PI, m = polar(e.v, 0.6, a0 + d / 2);
    e.f = e.f0 = lines.some(l => segDist(e.v, l.p, l.q) < 1e-6 && segDist(m, l.p, l.q) < 0.05) ? 0.78 : 0.5;
    e.rs = 1;
  }
}

/* where a measurement is written, in screen pixels: beside its segment, on the side chosen for it */
function tagSpot(e, A, B, m, wide, big) {
  const l = Math.hypot(B.x - A.x, B.y - A.y) || 1, nx = -(B.y - A.y) / l, ny = (B.x - A.x) / l;
  const off = (9 * big + Math.abs(nx) * wide / 2 + Math.abs(ny) * 5) * e.side * e.out;
  return V(m.x + nx * off, m.y + ny * off);
}
/* does the segment a-b pass through the box [x0, y0, x1, y1]? */
function crosses(a, b, box) {
  let t0 = 0, t1 = 1;
  for (const [p, q] of [[a.x - b.x, a.x - box[0]], [b.x - a.x, box[2] - a.x], [a.y - b.y, a.y - box[1]], [b.y - a.y, box[3] - a.y]]) {
    if (p === 0) { if (q < 0) return false; } else if (p < 0) t0 = Math.max(t0, q / p); else t1 = Math.min(t1, q / p);
  }
  return t0 <= t1;
}
/* does the circle of radius r around c pass through the box? */
function cuts(c, r, box) {
  const near = Math.hypot(Math.max(box[0] - c.x, 0, c.x - box[2]), Math.max(box[1] - c.y, 0, c.y - box[3]));
  const far = Math.hypot(Math.max(c.x - box[0], box[2] - c.x), Math.max(c.y - box[1], box[3] - c.y));
  return near < r && r < far;
}
/* where an angle's number is written */
function angleSpot(e, v, big) {
  const a0 = ang(sub(e.p, e.v)), d = ((ang(sub(e.q, e.v)) - a0 + Math.PI * 3) % TAU) - Math.PI;
  const m = a0 + d * e.f, r = (Math.abs(d) < 0.7 ? 50 : 39) * big * e.rs;
  return V(v.x + r * Math.cos(m), v.y - r * Math.sin(m));
}
/* At the size the finished figure is shown, move every piece of writing to a clear place:
   first the point names, then the angles, then the lengths. */
function settle(els, view, big, centre, upto, width, from = 0) {
  const s = view.s, P = p => V(view.W / 2 + (p.x - view.x) * s, view.H / 2 - (p.y - view.y) * s), box = (c, w, h) => [c.x - w / 2, c.y - h / 2, c.x + w / 2, c.y + h / 2];
  const over = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  const shown = els.filter(e => e.step <= upto);
  const lines = shown.filter(e => e.k === "line" && e.role !== "temp" && e.role !== "helper").map(l => [P(l.p), P(l.q)]);
  const rounds = shown.filter(e => isCircle(e) && e.role !== "temp" && e.role !== "helper").map(c => [P(c.c), c.r * s]);
  const taken = shown.filter(e => e.k === "pt").map(e => box(P(e.p), 9 * big, 9 * big));
  /* writing on top of writing cannot be read, so it costs far more than writing across a line (text has an outline) */
  /* writing that falls outside the drawing would be pushed back on top of something else */
  const outside = a => Math.max(0, -a[0], a[2] - view.W) + Math.max(0, -a[1], a[3] - view.H);
  const cost = area => (outside(area) > 0 ? 400 + outside(area) * 40 : 0) + taken.reduce((sum, t) => { const o = over(area, t); return sum + (o > 2 ? 400 + o * 20 : 0); }, 0)
    + lines.filter(l => crosses(l[0], l[1], area)).length * 120 + rounds.filter(c => cuts(c[0], c[1], area)).length * 60;
  /* try every choice, keep the cheapest, then treat its space as used */
  const todo = [], choose = (e, choices, apply, areaOf) => {
    if (e.step < from) taken.push(areaOf()); /* already placed: it only takes up room */
    else todo.push([choices, apply, areaOf]);
  };
  const place = ([choices, apply, areaOf]) => {
    let best = Infinity, pick = null;
    for (const c of choices) {
      apply(c);
      const total = cost(areaOf()) + c.extra;
      if (total < best) { best = total; pick = c; }
    }
    apply(pick); taken.push(areaOf());
  };
  for (const e of shown) {
    if (e.k !== "pt" || !e.label) continue;
    const q = P(e.p), w = width(e.label, "name"), usual = e.dirA0, turns = [0, 30, -30, 60, -60, 90, -90, 135, -135, 180], choices = [];
    for (const [i, r] of [1, 1.35, 1.75].entries()) for (const t of turns) choices.push({ a: usual + t * RAD, r, extra: Math.abs(t) * 0.5 + i * 45 });
    choose(e, choices, c => { e.dirA = c.a; e.lr = c.r; }, () => box(V(q.x + 17 * big * e.lr * Math.cos(e.dirA), q.y - 17 * big * e.lr * Math.sin(e.dirA)), w, 14 * big));
  }
  for (const e of shown) {
    if (e.k !== "ang") continue;
    const v = P(e.v), w = width(e.text, "value"), usual = e.f0, choices = [];
    /* the number must stay beside its own arc: better across a line than far from the angle */
    [1, 1.3, 0.78, 1.6].forEach((rs, i) => [usual, 0.5, 0.3, 0.7, 0.16, 0.84].forEach((f, j) => choices.push({ f, rs, extra: [0, 50, 40, 190][i] + j * 8 })));
    choose(e, choices, c => { e.f = c.f; e.rs = c.rs; }, () => box(angleSpot(e, v, big), w + 2, 12 * big));
  }
  for (const e of shown) {
    if (e.k !== "tag") continue;
    const w = width(e.shown, "value"), A = P(e.p), B = P(e.q), c = P(e.from || centre), m = P(lerpV(e.p, e.q, 0.5)), choices = [];
    /* the usual side is away from the middle of the figure; side is +1 or -1 about the direction p to q */
    const usual = -(B.y - A.y) * (m.x - c.x) + (B.x - A.x) * (m.y - c.y) < 0 ? -1 : 1;
    [1, 1.7, 2.4, 3.4].forEach((out, n) => [e.room, 0.5, 0.68, 0.32, 0.8, 0.2, 0.9].forEach((f, i) => [usual, -usual].forEach(side => choices.push({ f, side, out, extra: n * 90 + i * 6 + (side !== usual ? 40 : 0) }))));
    choose(e, choices, k => { e.f = k.f; e.side = k.side; e.out = k.out; }, () => box(tagSpot(e, A, B, P(lerpV(e.p, e.q, e.f)), w, big), w + 4, 14 * big));
  }
  todo.forEach(place);
}

/* hooks.onChange(info) after every frame; hooks.busy() true while the voice is still speaking */
g.Player = function (cv, hooks) {
  let x = cv.getContext("2d"); // lent to another canvas by lend()
  const still = g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let scene = null, els = [], steps = [], arcs = [], cams = [], centre = V(0, 0), END = 0, posterT = 0;
  let W = 0, H = 0, head = 0, foot = 0, aside = 0, cam = { x: 0, y: 0, s: 40 }, COL = THEMES.dark, big = 1;
  let t = 0, playing = false, started = false, stopAt = null, speed = 1, last = null;

  const mono = (n = 12.5, w = 500) => `${w} ${n * big}px "IBM Plex Mono",monospace`;
  const letter = () => `600 ${16 * big}px "IBM Plex Sans",sans-serif`;
  /* step by step insets: each step's title and words take what they need, and the figure glides into the rest */
  let boxes = null, easing = false;
  function setRoom(time) {
    easing = false;
    if (!boxes) return;
    if (!started) { [head, foot] = boxes.idle; return; }
    const i = stepAt(time), k = still || !playing ? 1 : ease((time - steps[i].t) / 0.6), from = i ? [boxes.heads[i - 1], boxes.foots[i - 1]] : boxes.idle;
    head = lerp(from[0], boxes.heads[i], k); foot = lerp(from[1], boxes.foots[i], k); easing = k < 1;
  }
  /* leave room for the big Play button while it is showing */
  const reserve = () => started || clear() < 300 ? 0 : 54;
  /* full screen keeps strips at the top and bottom for the title and the subtitles: the figure stays between them */
  const clear = () => H - head - foot;
  const across = () => W - aside; // a panel may stand on the right
  let S = p => V(across() / 2 + (p.x - cam.x) * cam.s, head + (clear() - reserve()) / 2 - (p.y - cam.y) * cam.s);
  const stepAt = time => { let i = 0; while (i + 1 < steps.length && steps[i + 1].t <= time) i++; return i; };
  /* the clear space left and right of the figure, for letters: less on a narrow screen */
  const margin = () => (across() < 520 ? 52 : 76) * big;
  const fit = c => Math.max(1, Math.min((across() - margin()) / c.w, (clear() - reserve() - Math.min(84 * big, clear() * 0.2)) / c.h, 130));

  function prepare() {
    els = scene.els; steps = scene.steps; arcs = els.filter(e => e.k === "arc");
    END = scene.T + 0.5;
    posterT = (steps[scene.done + 1] ? steps[scene.done + 1].t : END) - 0.02;
    /* framing is based on the answer only, so a bonus never shrinks the earlier steps */
    const core = els.filter(e => e.step <= scene.done);
    const all = bbox(core.flatMap(pointsOf)), pts = core.filter(e => e.k === "pt").map(e => e.p);
    centre = pts.length ? V(pts.reduce((s, p) => s + p.x, 0) / pts.length, pts.reduce((s, p) => s + p.y, 0) / pts.length) : V(all.cx, all.cy);
    const gw = Math.max(all.w, 1), gh = Math.max(all.h, 1);
    placeLabels(els, centre); nameTags(els); placeTags(els, 0.13 * Math.max(gw, gh)); placeAngles(els);
    frames();
  }
  /* what each step's camera looks at. Close in on the step's own work; but beside glass panels
     take in everything drawn so far, so that no part of the figure is pushed under them */
  function frames() {
    const all = bbox(els.filter(e => e.step <= scene.done).flatMap(pointsOf));
    const gw = Math.max(all.w, 1), gh = Math.max(all.h, 1), whole = boxes ? boxes.whole : head || foot || aside;
    cams = [];
    steps.forEach((s, i) => {
      const set = els.filter(e => whole || s.focus === "all" ? e.step <= i : e.step === i);
      const points = set.flatMap(pointsOf);
      for (const e of set) if (e.k === "pro" && e.step === i) for (const q of [0.5, 1]) points.push(polar(e.v, 0.24 * Math.max(gw, gh), e.a0 + e.sign * Math.PI * q));
      const b = bbox(points);
      if (!b) { cams.push(cams[i - 1] || all); return; }
      b.w = Math.max(b.w, 2.6, 0.5 * gw); b.h = Math.max(b.h, 2.2, 0.5 * gh);
      cams.push(b);
    });
  }
  function setCam(time) {
    const i = stepAt(time), b = cams[i], a = i ? cams[i - 1] : b;
    const k = still ? 1 : ease((time - steps[i].t) / 1.6), sa = fit(a), sb = fit(b);
    const drift = still ? 1 : 1 + 0.025 * clamp((time - steps[i].t - 1.6) / 8);
    cam = { x: lerp(a.cx, b.cx, k), y: lerp(a.cy, b.cy, k), s: sa * Math.pow(sb / sa, k) * drift };
  }
  function alpha(e, time) {
    const next = steps[e.step + 1];
    if (!next || time < next.t) return 1;
    const end = steps[scene.done], k = clamp((time - next.t) / 0.8);
    let a = lerp(1, DIM[e.role], k);
    if (end && time >= end.t) {
      const m = clamp((time - end.t) / 0.8);
      if (e.role === "build") a = lerp(a, 0.42, m);
      if (e.role === "aid") a = lerp(a, 0.6, m);
      if (e.role === "helper") a = lerp(a, 0, m);
    }
    return a;
  }

  const seg = (a, b) => { x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.stroke(); };
  function stroke(st, a, path) {
    const w = st.w * (1 + (big - 1) * 0.8);
    x.lineCap = "round"; x.strokeStyle = COL[st.c]; x.setLineDash(st.dash || []);
    if (st.glow && COL.glow) { x.globalAlpha = a * COL.glow; x.lineWidth = w * 4; x.beginPath(); path(); x.stroke(); }
    x.globalAlpha = a; x.lineWidth = w; x.beginPath(); path(); x.stroke(); x.setLineDash([]);
  }
  function text(str, px, py, color, a, font) {
    x.globalAlpha = a; x.font = font; x.textAlign = "center"; x.textBaseline = "middle";
    const hw = x.measureText(str).width / 2 + 4; px = clamp(px, hw, Math.max(hw, across() - hw)); py = clamp(py, head + 9, H - foot - 9);
    x.lineWidth = 4; x.lineJoin = "round"; x.strokeStyle = COL.paper; x.strokeText(str, px, py); x.fillStyle = color; x.fillText(str, px, py);
  }
  const seen = q => q.x > -2 && q.x < W + 2 && q.y > -2 && q.y < H + 2;
  function backdrop() {
    if (!COL.edge) return COL.paper;
    const shade = x.createRadialGradient(W / 2, H * 0.44, 0, W / 2, H * 0.44, Math.max(W, H) * 0.72);
    shade.addColorStop(0, COL.paper); shade.addColorStop(1, COL.edge);
    return shade;
  }
  function grid() {
    let gap = 1; while (gap * cam.s < 18) gap *= 2;
    const x0 = cam.x - W / 2 / cam.s, x1 = cam.x + W / cam.s, y0 = cam.y - H / cam.s, y1 = cam.y + H / cam.s;
    if (COL.dots) {
      x.fillStyle = COL.build; x.globalAlpha = 0.3;
      for (let i = Math.ceil(x0 / gap) * gap; i <= x1; i += gap) for (let j = Math.ceil(y0 / gap) * gap; j <= y1; j += gap) { const a = S(V(i, j)); x.fillRect(a.x - 1, a.y - 1, 2, 2); }
      x.globalAlpha = 1;
      return;
    }
    x.lineWidth = 1; x.strokeStyle = COL.build; x.globalAlpha = 0.09;
    for (let i = Math.ceil(x0 / gap) * gap; i <= x1; i += gap) { const a = S(V(i, 0)); seg(V(a.x, 0), V(a.x, H)); }
    for (let j = Math.ceil(y0 / gap) * gap; j <= y1; j += gap) { const a = S(V(0, j)); seg(V(0, a.y), V(W, a.y)); }
    x.globalAlpha = 1;
  }
  function pencil(tip) {
    x.save(); x.translate(tip.x, tip.y); x.rotate(-0.95); x.globalAlpha = 0.95;
    x.fillStyle = "#e8cfa4"; x.beginPath(); x.moveTo(0, 0); x.lineTo(13, -4.5); x.lineTo(13, 4.5); x.fill();
    x.fillStyle = "#1b2438"; x.beginPath(); x.moveTo(0, 0); x.lineTo(4, -1.4); x.lineTo(4, 1.4); x.fill();
    x.fillStyle = "#f4c95d"; x.fillRect(13, -4.5, 36, 9); x.fillStyle = "#c9d2e6"; x.fillRect(49, -4.5, 5, 9); x.fillStyle = "#ff9d92"; x.fillRect(54, -4.5, 7, 9);
    x.restore();
  }
  function ruler(e, time) {
    const k = (time - e.t0) / e.d; if (k < 0 || k > 1) return;
    const a = Math.min(1, k * e.d / 0.4, (1 - k) * e.d / 0.4), o = S(e.p), q = S(e.q), s = cam.s;
    const an = Math.atan2(q.y - o.y, q.x - o.x), c = S(centre);
    /* the spare bit past the measured length is cut short rather than run off the screen */
    const room = Math.min(Math.cos(an) > 0.01 ? (across() - 6 - o.x) / Math.cos(an) : Infinity, Math.cos(an) < -0.01 ? (6 - o.x) / Math.cos(an) : Infinity);
    const L = Math.max(e.value * s + 8, Math.min((e.value + 0.45) * s, room));
    /* lie on the side away from the figure */
    let side = (-(Math.sin(an)) * (c.x - o.x) + Math.cos(an) * (c.y - o.y)) > 1 ? -1 : 1;
    if (Math.abs(an) > Math.PI / 2) side = -side;
    const at = (u, v) => V(o.x + Math.cos(an) * u - Math.sin(an) * v * side, o.y + Math.sin(an) * u + Math.cos(an) * v * side);
    const poly = list => { x.beginPath(); list.forEach((p, i) => i ? x.lineTo(p.x, p.y) : x.moveTo(p.x, p.y)); x.closePath(); };
    x.globalAlpha = a * 0.92; x.fillStyle = COL.tool; x.strokeStyle = COL.toolLine; x.lineWidth = 1;
    poly([at(-9, 2), at(L, 2), at(L, 36), at(-9, 36)]); x.fill(); x.stroke();
    x.strokeStyle = COL.toolInk;
    const fine = s * 0.1 >= 3;
    for (let i = 0; i <= Math.round((e.value + 0.4) * 10) && i * s / 10 <= L - 3; i++) {
      if (!fine && i % (s >= 8 ? 5 : 10)) continue;
      x.globalAlpha = a; seg(at(i * s / 10, 2), at(i * s / 10, 2 + (i % 10 === 0 ? 11 : i % 5 === 0 ? 8 : 5)));
    }
    const every = s >= 14 * big ? 1 : s >= 7 * big ? 2 : 5;
    for (let i = 0; i <= Math.floor(e.value + 0.4) && i * s <= L - 3; i += every) { const p = at(i * s, 24); text(String(i), p.x, p.y, COL.toolInk, a, mono(10)); }
    if (e.plain) return; // a ruler that only joins two points has no measured length to point out
    x.globalAlpha = a; x.fillStyle = COL.gold; poly([at(e.value * s, 3), at(e.value * s - 6, -9), at(e.value * s + 6, -9)]); x.fill();
    const lab = at(e.value * s / 2, 52); text(Math.round(e.value * 100) / 100 + " cm", lab.x, lab.y, COL.gold, a, mono(13, 600));
  }
  function protractor(e, time) {
    const k = (time - e.t0) / e.d; if (k < 0 || k > 1) return;
    const a = Math.min(1, k * e.d / 0.4, (1 - k) * e.d / 0.5), v = S(e.v), R = clamp(0.25 * Math.min(W, H), 66, 140);
    const at = (deg, r) => { const th = e.a0 + e.sign * deg * RAD; return V(v.x + r * Math.cos(th), v.y - r * Math.sin(th)); };
    x.globalAlpha = a * 0.3; x.fillStyle = COL.toolLine; x.beginPath(); x.moveTo(v.x, v.y);
    for (let d = 0; d <= 180; d += 5) { const p = at(d, R); x.lineTo(p.x, p.y); }
    x.closePath(); x.fill();
    x.strokeStyle = COL.toolInk; x.lineWidth = 1; x.globalAlpha = a * 0.9;
    x.beginPath(); for (let d = 0; d <= 180; d += 5) { const p = at(d, R); d ? x.lineTo(p.x, p.y) : x.moveTo(p.x, p.y); } x.stroke();
    seg(at(0, R), at(180, R));
    for (let d = 0; d <= 180; d += 5) seg(at(d, R), at(d, R - (d % 30 === 0 ? 11 : d % 10 === 0 ? 8 : 4)));
    for (let d = 0; d <= 180; d += 30) { const p = at(d, R - 20); text(String(d), p.x, p.y, COL.toolInk, a * 0.9, mono(9)); }
    const sweep = e.deg * ease(k * e.d / 1.5);
    x.globalAlpha = a; x.strokeStyle = COL.gold; x.lineWidth = 2; seg(v, at(sweep, R + 12));
    const p = at(sweep, R + 24); text(Math.round(sweep * 10) / 10 + "°", p.x, p.y, COL.gold, a, mono(13, 600));
  }
  function compassState(time) {
    for (let i = 0; i < arcs.length; i++) {
      const e = arcs[i], s0 = e.t0 - e.pre, end = e.t0 + e.d, n = arcs[i + 1], prev = arcs[i - 1];
      if (time < s0) return null;
      if (time < e.t0) {
        const k = ease((time - s0) / e.pre);
        if (prev && s0 - (prev.t0 + prev.d) < 0.05) return { c: lerpV(prev.c, e.c, k), r: lerp(prev.r, e.r, k), a: lerpA(prev.a1, e.a0, k), o: 1, lab: e.lab };
        return { c: e.c, r: e.r * (0.3 + 0.7 * k), a: e.a0, o: clamp((time - s0) / 0.3), lab: e.lab };
      }
      if (time <= end) return { c: e.c, r: e.r, a: lerp(e.a0, e.a1, ease((time - e.t0) / e.d)), o: 1, lab: e.lab };
      if (!(n && n.t0 - n.pre - end < 0.05) && time < end + 0.55) return { c: e.c, r: e.r, a: e.a1, o: 1 - (time - end) / 0.55 };
    }
    return null;
  }
  function compass(st) {
    if (!st) return;
    const c = S(st.c), tip = S(polar(st.c, st.r, st.a));
    const dx = tip.x - c.x, dy = tip.y - c.y, dd = Math.hypot(dx, dy) || 1, L = Math.max(72, dd * 0.66), hh = Math.sqrt(L * L - dd * dd / 4);
    const nx = dy / dd, ny = -dx / dd, top = V((c.x + tip.x) / 2 + nx * hh, (c.y + tip.y) / 2 + ny * hh);
    x.globalAlpha = st.o * 0.55; x.strokeStyle = COL.ink; x.lineWidth = 1; x.setLineDash([3, 5]); seg(c, tip); x.setLineDash([]);
    x.lineCap = "round"; x.globalAlpha = st.o * 0.82;
    x.strokeStyle = COL.metal; x.lineWidth = 4.5; const nk = lerpV(top, c, 0.86); seg(top, nk); x.lineWidth = 1.6; seg(nk, c);
    const pk = lerpV(top, tip, 0.74), pe = lerpV(top, tip, 0.92);
    x.lineWidth = 4.5; seg(top, pk); x.strokeStyle = COL.gold; x.lineWidth = 7; seg(pk, pe); x.lineWidth = 2; seg(pe, tip);
    x.strokeStyle = COL.metal; x.lineWidth = 5; seg(top, V(top.x + nx * 18, top.y + ny * 18));
    x.fillStyle = COL.ink; x.beginPath(); x.arc(top.x, top.y, 7, 0, TAU); x.fill();
    x.fillStyle = COL.paper; x.beginPath(); x.arc(top.x, top.y, 2.5, 0, TAU); x.fill();
    x.fillStyle = COL.gold; x.globalAlpha = st.o; x.beginPath(); x.arc(tip.x, tip.y, 2.8, 0, TAU); x.fill();
    if (st.lab) text(st.lab, (c.x + tip.x) / 2 - nx * 13, (c.y + tip.y) / 2 - ny * 13, COL.ink, st.o, mono(12));
  }
  function mark(e, p, a) {
    if (e.k === "pt") {
      const q = S(e.p); if (!seen(q)) return;
      x.globalAlpha = a * p; x.fillStyle = COL[e.st]; x.beginPath(); x.arc(q.x, q.y, 3.6 * big * (1 + 0.8 * (1 - p)), 0, TAU); x.fill();
      if (e.label) text(e.label, q.x + 17 * big * e.lr * Math.cos(e.dirA), q.y - 17 * big * e.lr * Math.sin(e.dirA), COL[e.st], a * p, letter());
    } else if (e.k === "tag") {
      const m = S(lerpV(e.p, e.q, e.f)); if (!seen(m)) return;
      x.font = mono();
      const at = tagSpot(e, S(e.p), S(e.q), m, x.measureText(e.shown).width, big);
      text(e.shown, at.x, at.y, COL[e.st], a * p, mono());
    } else if (e.k === "ra") {
      const v = S(e.v), P = S(e.p), Q = S(e.q), m = 10 * p * big;
      const u = V((P.x - v.x) / Math.hypot(P.x - v.x, P.y - v.y), (P.y - v.y) / Math.hypot(P.x - v.x, P.y - v.y));
      const w = V((Q.x - v.x) / Math.hypot(Q.x - v.x, Q.y - v.y), (Q.y - v.y) / Math.hypot(Q.x - v.x, Q.y - v.y));
      x.globalAlpha = a; x.strokeStyle = COL.ink; x.lineWidth = 1.4; x.beginPath();
      x.moveTo(v.x + u.x * m, v.y + u.y * m); x.lineTo(v.x + (u.x + w.x) * m, v.y + (u.y + w.y) * m); x.lineTo(v.x + w.x * m, v.y + w.y * m); x.stroke();
    } else if (e.k === "ang") {
      const v = S(e.v); if (!seen(v)) return;
      const a0 = ang(sub(e.p, e.v)), d = ((ang(sub(e.q, e.v)) - a0 + Math.PI * 3) % TAU) - Math.PI;
      x.globalAlpha = a * p; x.strokeStyle = COL.gold; x.lineWidth = 1.5; x.beginPath(); x.arc(v.x, v.y, 21 * big, -a0, -(a0 + d), d > 0); x.stroke();
      const at = angleSpot(e, v, big);
      text(e.text, at.x, at.y, COL.gold, a * p, mono());
    } else if (e.k === "ping" && p < 1) {
      const q = S(e.p); x.strokeStyle = COL[e.st]; x.lineWidth = 2;
      for (const off of [0, 0.3]) { const k = (p - off) / 0.7; if (k < 0 || k > 1) continue; x.globalAlpha = 1 - k; x.beginPath(); x.arc(q.x, q.y, 4 + 24 * k, 0, TAU); x.stroke(); }
    }
  }
  /* where each piece of writing goes, kept apart for the answer view and for a bonus view */
  const LAID = ["dirA", "lr", "f", "side", "out", "rs"];
  let answerLay = null, bonusLay = null, laid = null;
  const keepLay = () => els.map(e => LAID.map(k => e[k]));
  function useLay(lay) {
    if (!lay || lay === laid) return;
    els.forEach((e, i) => { if (e.k === "pt" || e.k === "ang" || e.k === "tag") LAID.forEach((k, j) => { e[k] = lay[i][j]; }); });
    laid = lay;
  }
  /* laid out for the smaller of the two sizes a finished figure is shown at (with the Play button showing) */
  function layout() {
    if (!W || !H || !scene) return;
    const done = Math.min(scene.done, steps.length - 1), last = steps.length - 1;
    if (!cams[done]) return;
    const width = (str, kind) => { x.font = kind === "name" ? letter() : mono(); return x.measureText(str).width; };
    /* how much height step i's figure has */
    const free = i => boxes ? H - boxes.heads[i] - boxes.foots[i] : clear();
    const view = (c, i = done) => { const all = free(i), room = all - (all < 300 ? 0 : 54); return { s: Math.max(1, Math.min((across() - margin()) / c.w, (room - Math.min(84 * big, all * 0.2)) / c.h, 130)), x: c.cx, y: c.cy, W: across(), H: room }; };
    settle(els, view(cams[done]), big, centre, done, width);
    answerLay = keepLay(); bonusLay = null;
    /* a bonus is drawn on a different view, so everything is placed again for that view */
    if (last > done && cams[last]) { settle(els, view(cams[last], last), big, centre, last, width); bonusLay = keepLay(); }
    laid = null; useLay(answerLay);
  }
  function draw() {
    if (!W || !H || !scene) return;
    setRoom(t); setCam(t);
    useLay(stepAt(t) > scene.done && bonusLay || answerLay);
    x.globalAlpha = 1; x.fillStyle = backdrop(); x.fillRect(0, 0, W, H); grid();
    const later = [];
    for (const e of els) {
      if (t < e.t0 || e.k === "ruler" || e.k === "pro") continue;
      const p = clamp((t - e.t0) / e.d), a = alpha(e, t);
      if (e.k === "arc") {
        const cur = lerp(e.a0, e.a1, ease(p)), c = S(e.c), R = e.r * cam.s;
        stroke(ST[e.st], a, () => Math.abs(cur - e.a0) > TAU - 1e-4 ? x.arc(c.x, c.y, R, 0, TAU) : x.arc(c.x, c.y, R, -e.a0, -cur, e.a1 > e.a0));
      } else if (e.k === "line") {
        const from = S(e.p), to = S(lerpV(e.p, e.q, ease(p)));
        stroke(ST[e.st], a, () => { x.moveTo(from.x, from.y); x.lineTo(to.x, to.y); });
        if (e.pencil && p < 1) later.push(() => pencil(to));
      } else if (e.k === "disc") {
        const c = S(e.c); x.globalAlpha = 0.12 * p * a; x.fillStyle = COL.mint; x.beginPath(); x.arc(c.x, c.y, e.r * cam.s, 0, TAU); x.fill();
      } else later.push(() => mark(e, p, a));
    }
    for (const e of els) if (e.k === "ruler") ruler(e, t);
    later.forEach(f => f());
    for (const e of els) if (e.k === "pro") protractor(e, t);
    compass(compassState(t));
    const note = started && steps[stepAt(t)].note;
    if (note && note.kind === "bonus") text(g.I18N.t("BONUS · NOT IN THE QUESTION"), across() / 2, H - foot - 16, COL.violet, 1, mono(13, 600));
    x.globalAlpha = 1;
  }

  /* the camera guide borrows the ruler, compass, protractor and pencil: the same drawing code on its own
     canvas, placed by its own mapping; everything is handed back before this returns */
  function lend(canvas2d, o, use) {
    const kept = [x, S, cam, centre, COL, W, H, head, foot, aside, big];
    x = canvas2d; S = o.at; cam = { x: 0, y: 0, s: o.scale }; centre = o.centre; COL = THEMES[o.look] || THEMES.dark; W = o.width; H = o.height; head = foot = aside = 0; big = 1;
    try { use({ pencil, ruler, protractor, compass }); } finally { [x, S, cam, centre, COL, W, H, head, foot, aside, big] = kept; }
  }

  const info = () => ({ t, started, playing, END, speed, step: scene ? stepAt(t) : 0, foot: boxes ? Math.round(foot) : null, easing });
  const render = () => { draw(); hooks.onChange(info()); };
  const endOf = i => i + 1 < steps.length ? steps[i + 1].t - 0.01 : END;
  function begin() { if (!started) { started = true; t = 0; } }
  function go(i) { i = clamp(i, 0, steps.length - 1); t = steps[i].t; stopAt = endOf(i); playing = true; render(); }
  function size() {
    const b = cv.getBoundingClientRect(), dpr = Math.min(2.5, g.devicePixelRatio || 1);
    W = b.width; H = b.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); x.setTransform(dpr, 0, 0, dpr, 0, 0); layout(); draw();
  }
  function loop(ts) {
    if (playing && last !== null) {
      const boundary = endOf(stepAt(t));
      let nt = t + Math.min(0.1, (ts - last) / 1000) * speed;
      /* do not move on to the next step while the voice is still explaining this one */
      if (nt >= boundary && hooks.busy()) nt = Math.max(t, boundary - 0.001);
      t = nt;
      if (stopAt !== null && t >= stopAt && !hooks.busy()) { t = stopAt; playing = false; }
      if (t >= END) { t = END; playing = false; }
      render();
    }
    last = ts; g.requestAnimationFrame(loop);
  }
  new ResizeObserver(size).observe(cv);
  g.requestAnimationFrame(loop);
  /* a lettering that arrives late changes the widths the labels were placed by */
  if (g.document.fonts) { g.document.fonts.ready.then(draw); if (g.document.fonts.addEventListener) g.document.fonts.addEventListener("loadingdone", () => { layout(); draw(); }); }

  return {
    redraw: render, lend,
    load(next, opt = {}) {
      scene = next; if (boxes && boxes.heads.length !== next.steps.length) { boxes = null; head = foot = 0; } prepare(); stopAt = null;
      started = !!opt.play || opt.t !== undefined; playing = !!opt.play;
      t = opt.t !== undefined ? Math.min(opt.t, END) : opt.play ? 0 : posterT;
      size(); render();
    },
    toggle() {
      if (!started) { begin(); playing = true; } else { if (t >= END - 0.03) t = 0; playing = !playing; }
      stopAt = null; render();
    },
    next() { if (!started) { begin(); go(0); } else go(stepAt(t) + 1); },
    back() { if (!started) { begin(); go(0); } else go(stepAt(t) - 1); },
    seek(v) { started = true; playing = false; stopAt = null; t = clamp(v, 0, END); render(); },
    setSpeed(v) { speed = v; },
    /* heads and foots: what the title and the words of each step take from the top and bottom; idle before playing.
       whole: keep everything drawn so far in view (beside glass, so that nothing slides under it) */
    setStepInsets(heads, foots, idle, whole) {
      const same = boxes && !aside && JSON.stringify([boxes.heads, boxes.foots, boxes.idle, boxes.whole]) === JSON.stringify([heads, foots, idle, !!whole]);
      if (same) return;
      boxes = { heads, foots, idle, whole: !!whole }; aside = 0; head = idle[0]; foot = idle[1];
      if (scene) frames();
      layout(); render();
    },
    setInsets(a, b, c = 0) {
      if (!boxes && a === head && b === foot && c === aside) return;
      boxes = null; head = a; foot = b; aside = c;
      if (scene) frames();
      layout(); draw();
    },
    setLook(theme, scale) { COL = THEMES[theme] || THEMES.dark; big = scale; layout(); draw(); },
    info
  };
};
})(this);
