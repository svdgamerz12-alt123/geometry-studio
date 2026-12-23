/* Plays a recorded Scene on a canvas: moving camera, ruler, compass, protractor and pencil. */
(function (g) {
"use strict";
const { V, TAU, RAD, sub, dist, ang, polar, clamp } = g.Geo;
const THEMES = {
  dark: { ink: "#e9eef8", gold: "#f4c95d", coral: "#ff7d6b", build: "#7aa0e6", build2: "#8fc2ff", aux: "#8a9ccc", mint: "#4fe3b2", violet: "#c3a6ff", paper: "#0e192e", metal: "#c5d0e6", tool: "#1d3054", toolLine: "#8fb0e8", toolInk: "#cfdcf5" },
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
    if (!used.length) { e.dirA = away; continue; }
    const a = used.map(x => ((x % TAU) + TAU) % TAU).sort((x, y) => x - y);
    let best = -Infinity;
    a.forEach((from, i) => {
      const gap = (i + 1 < a.length ? a[i + 1] : a[0] + TAU) - from, m = from + gap / 2, score = gap + 0.35 * Math.cos(m - away);
      if (score > best) { best = score; e.dirA = m; }
    });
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
    e.ends = pts.filter(o => dist(o.p, e.p) < 1e-6 || dist(o.p, e.q) < 1e-6).map(o => o.dirA);
  }
}
/* keep an angle's number off the line that bisects it */
function placeAngles(els) {
  const lines = els.filter(e => e.k === "line" && e.role !== "temp");
  for (const e of els) {
    if (e.k !== "ang") continue;
    const a0 = ang(sub(e.p, e.v)), d = ((ang(sub(e.q, e.v)) - a0 + Math.PI * 3) % TAU) - Math.PI, m = polar(e.v, 0.6, a0 + d / 2);
    e.f = lines.some(l => segDist(e.v, l.p, l.q) < 1e-6 && segDist(m, l.p, l.q) < 0.05) ? 0.78 : 0.5;
  }
}

/* hooks.onChange(info) after every frame; hooks.busy() true while the voice is still speaking */
g.Player = function (cv, hooks) {
  const x = cv.getContext("2d");
  const still = g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let scene = null, els = [], steps = [], arcs = [], cams = [], centre = V(0, 0), END = 0, posterT = 0;
  let W = 0, H = 0, cam = { x: 0, y: 0, s: 40 }, COL = THEMES.dark, big = 1;
  let t = 0, playing = false, started = false, stopAt = null, speed = 1, last = null;

  const mono = (n = 12.5, w = 500) => `${w} ${n * big}px "IBM Plex Mono",monospace`;
  const letter = () => `600 ${16 * big}px "IBM Plex Sans",sans-serif`;
  /* leave room for the big Play button while it is showing */
  const reserve = () => started || H < 300 ? 0 : 54;
  const S = p => V(W / 2 + (p.x - cam.x) * cam.s, (H - reserve()) / 2 - (p.y - cam.y) * cam.s);
  const stepAt = time => { let i = 0; while (i + 1 < steps.length && steps[i + 1].t <= time) i++; return i; };
  const fit = c => Math.max(1, Math.min((W - 76 * big) / c.w, (H - reserve() - Math.min(84 * big, H * 0.2)) / c.h, 130));

  function prepare() {
    els = scene.els; steps = scene.steps; arcs = els.filter(e => e.k === "arc");
    END = scene.T + 0.5;
    posterT = (steps[scene.done + 1] ? steps[scene.done + 1].t : END) - 0.02;
    /* framing is based on the answer only, so a bonus never shrinks the earlier steps */
    const core = els.filter(e => e.step <= scene.done);
    const all = bbox(core.flatMap(pointsOf)), pts = core.filter(e => e.k === "pt").map(e => e.p);
    centre = pts.length ? V(pts.reduce((s, p) => s + p.x, 0) / pts.length, pts.reduce((s, p) => s + p.y, 0) / pts.length) : V(all.cx, all.cy);
    const gw = Math.max(all.w, 1), gh = Math.max(all.h, 1);
    placeLabels(els, centre); placeTags(els, 0.13 * Math.max(gw, gh)); placeAngles(els);
    cams = [];
    steps.forEach((s, i) => {
      const set = els.filter(e => s.focus === "all" ? e.step <= i : e.step === i);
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
    if (st.glow && COL === THEMES.dark) { x.globalAlpha = a * 0.14; x.lineWidth = w * 4; x.beginPath(); path(); x.stroke(); }
    x.globalAlpha = a; x.lineWidth = w; x.beginPath(); path(); x.stroke(); x.setLineDash([]);
  }
  function text(str, px, py, color, a, font) {
    x.globalAlpha = a; x.font = font; x.textAlign = "center"; x.textBaseline = "middle";
    const hw = x.measureText(str).width / 2 + 4; px = clamp(px, hw, Math.max(hw, W - hw)); py = clamp(py, 9, H - 9);
    x.lineWidth = 4; x.lineJoin = "round"; x.strokeStyle = COL.paper; x.strokeText(str, px, py); x.fillStyle = color; x.fillText(str, px, py);
  }
  const seen = q => q.x > -2 && q.x < W + 2 && q.y > -2 && q.y < H + 2;
  function grid() {
    let gap = 1; while (gap * cam.s < 18) gap *= 2;
    const x0 = cam.x - W / 2 / cam.s, x1 = cam.x + W / 2 / cam.s, y0 = cam.y - H / cam.s, y1 = cam.y + H / cam.s;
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
    const a = Math.min(1, k * e.d / 0.4, (1 - k) * e.d / 0.4), o = S(e.p), q = S(e.q), s = cam.s, L = (e.value + 0.45) * s;
    const an = Math.atan2(q.y - o.y, q.x - o.x), c = S(centre);
    /* lie on the side away from the figure */
    let side = (-(Math.sin(an)) * (c.x - o.x) + Math.cos(an) * (c.y - o.y)) > 1 ? -1 : 1;
    if (Math.abs(an) > Math.PI / 2) side = -side;
    const at = (u, v) => V(o.x + Math.cos(an) * u - Math.sin(an) * v * side, o.y + Math.sin(an) * u + Math.cos(an) * v * side);
    const poly = list => { x.beginPath(); list.forEach((p, i) => i ? x.lineTo(p.x, p.y) : x.moveTo(p.x, p.y)); x.closePath(); };
    x.globalAlpha = a * 0.92; x.fillStyle = COL.tool; x.strokeStyle = COL.toolLine; x.lineWidth = 1;
    poly([at(-9, 2), at(L, 2), at(L, 36), at(-9, 36)]); x.fill(); x.stroke();
    x.strokeStyle = COL.toolInk;
    const fine = s * 0.1 >= 3;
    for (let i = 0; i <= Math.round((e.value + 0.4) * 10); i++) {
      if (!fine && i % (s >= 8 ? 5 : 10)) continue;
      x.globalAlpha = a; seg(at(i * s / 10, 2), at(i * s / 10, 2 + (i % 10 === 0 ? 11 : i % 5 === 0 ? 8 : 5)));
    }
    const every = s >= 14 * big ? 1 : s >= 7 * big ? 2 : 5;
    for (let i = 0; i <= Math.floor(e.value + 0.4); i += every) { const p = at(i * s, 24); text(String(i), p.x, p.y, COL.toolInk, a, mono(10)); }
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
      if (e.label) text(e.label, q.x + 17 * big * Math.cos(e.dirA), q.y - 17 * big * Math.sin(e.dirA), COL[e.st], a * p, letter());
    } else if (e.k === "tag") {
      const m = S(lerpV(e.p, e.q, e.f)), c = S(e.from || centre); if (!seen(m)) return;
      const A = S(e.p), B = S(e.q), l = Math.hypot(B.x - A.x, B.y - A.y) || 1;
      let nx = -(B.y - A.y) / l, ny = (B.x - A.x) / l;
      if (nx * (m.x - c.x) + ny * (m.y - c.y) < 0) { nx = -nx; ny = -ny; }
      x.font = mono(); const wide = x.measureText(e.text).width;
      let off = 9 * big + Math.abs(nx) * wide / 2 + Math.abs(ny) * 5;
      if (wide + 14 > l && e.ends.length === 2) { /* the number is longer than its segment: go to the side without letters */
        if (e.ends.reduce((s, d) => s + Math.cos(d) * nx - Math.sin(d) * ny, 0) > 0) { nx = -nx; ny = -ny; }
        off += 20 * big;
      }
      text(e.text, m.x + nx * off, m.y + ny * off, COL[e.st], a * p, mono());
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
      const m = a0 + d * e.f, r = (Math.abs(d) < 0.7 ? 50 : 39) * big;
      text(e.text, v.x + r * Math.cos(m), v.y - r * Math.sin(m), COL.gold, a * p, mono());
    } else if (e.k === "ping" && p < 1) {
      const q = S(e.p); x.strokeStyle = COL[e.st]; x.lineWidth = 2;
      for (const off of [0, 0.3]) { const k = (p - off) / 0.7; if (k < 0 || k > 1) continue; x.globalAlpha = 1 - k; x.beginPath(); x.arc(q.x, q.y, 4 + 24 * k, 0, TAU); x.stroke(); }
    }
  }
  function draw() {
    if (!W || !H || !scene) return;
    setCam(t);
    x.globalAlpha = 1; x.fillStyle = COL.paper; x.fillRect(0, 0, W, H); grid();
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
    if (note && note.kind === "bonus") text("BONUS · NOT IN THE QUESTION", W / 2, H - 16, COL.violet, 1, mono(13, 600));
    x.globalAlpha = 1;
  }

  const info = () => ({ t, started, playing, END, speed, step: scene ? stepAt(t) : 0 });
  const render = () => { draw(); hooks.onChange(info()); };
  const endOf = i => i + 1 < steps.length ? steps[i + 1].t - 0.01 : END;
  function begin() { if (!started) { started = true; t = 0; } }
  function go(i) { i = clamp(i, 0, steps.length - 1); t = steps[i].t; stopAt = endOf(i); playing = true; render(); }
  function size() {
    const b = cv.getBoundingClientRect(), dpr = Math.min(2.5, g.devicePixelRatio || 1);
    W = b.width; H = b.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); x.setTransform(dpr, 0, 0, dpr, 0, 0); draw();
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
  if (g.document.fonts && g.document.fonts.ready) g.document.fonts.ready.then(draw);

  return {
    load(next, opt = {}) {
      scene = next; prepare(); stopAt = null;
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
    setLook(theme, scale) { COL = THEMES[theme] || THEMES.dark; big = scale; draw(); },
    info
  };
};
})(this);
