/* Hologram draw-along: the camera watches the student's own paper, the figure on the screen is acted out
   over it step by step with the app's instruments, and it moves on once the pencil lines appear.
   The figure, its wording, the instruments and the voice all come from the app; js/trace.js measures. */
(function (g) {
"use strict";
const Trace = g.Trace, I = g.I18N, T = I.T;
const make = (tag, props, ...inside) => { const el = Object.assign(document.createElement(tag), props); el.append(...inside); return el; };
const touch = () => matchMedia("(pointer: coarse)").matches;

let root = null, cv, x, video, sheet, sx, proc, pc, ui = {};
let app = null, L = null, timer = 0, wake = null, audio = null, frame = 0;

/* ---------- the screen, built the first time it is wanted ---------- */
function build() {
  const button = (name, cls) => ui[name] = make("button", { type: "button", id: "holo-" + name, className: cls || "" });
  const bar = make("div", { className: "holo-top" }, ui.chip = make("div", { className: "holo-chip holo-glass" }),
    button("voice", "holo-glass"), button("realign", "holo-glass"), button("close", "holo-glass"));
  cv = make("canvas", { id: "holo-cv" });
  cv.setAttribute("role", "img");
  ui.toast = make("div", { id: "holo-toast", className: "holo-glass", hidden: true });
  ui.toast.setAttribute("role", "status");
  ui.mini = make("canvas", { id: "holo-mini" });
  ui.text = make("p", { id: "holo-text" });
  ui.meter = make("div", { id: "holo-meter" }, make("i"));
  const row = (name, ...inside) => ui[name] = make("div", { className: "holo-btns" }, ...inside);
  const panel = make("div", { className: "holo-panel holo-glass" }, ui.mini, ui.text, ui.meter,
    row("moves", button("prev"), button("replay"), button("next", "main")),
    row("setups", button("drawn", "main")),
    row("taps", button("retap")),
    row("fails", button("preview", "main"), button("leave")));
  video = make("video", { id: "holo-video", playsInline: true, muted: true, autoplay: true });
  video.setAttribute("playsinline", "");
  root = make("div", { id: "holo-view", hidden: true }, bar, make("div", { className: "holo-stage" }, cv, ui.toast), panel, video);
  document.body.append(root);
  x = cv.getContext("2d");
  sheet = document.createElement("canvas"); sx = sheet.getContext("2d");
  proc = document.createElement("canvas"); pc = proc.getContext("2d", { willReadFrequently: true });

  ui.close.textContent = "✕";
  ui.close.onclick = ui.leave.onclick = close;
  ui.voice.onclick = () => {
    app.setVoice(!app.voiceOn()); voiceButton();
    if (!app.voiceOn()) app.hush(); else if (L && L.phase === "trace") speakStep();
  };
  ui.preview.onclick = preview;
  ui.drawn.onclick = tapping;
  ui.retap.onclick = () => { L.taps = []; L.drag = null; askTap(); };
  ui.realign.onclick = () => { L.back = L.i; tapping(); };
  ui.next.onclick = () => { if (L.phase === "done") return close(); advance(false); };
  ui.prev.onclick = () => {
    if (L.i <= 0) return;
    L.drawn = L.drawn.filter(k => !L.plan.steps.slice(L.i - 1).some(s => s.strokes.includes(k)));
    if (L.demo) demoErase(L.i - 1);
    go(L.i - 1);
  };
  ui.replay.onclick = () => { L.since = performance.now(); speakStep(); };
  touching();
}
/* the fixed words, put on again at every opening as the language may have changed */
function words() {
  cv.setAttribute("aria-label", T`Camera view with the drawing guide`);
  ui.close.setAttribute("aria-label", T`Close`); ui.leave.textContent = T`Close`;
  ui.realign.textContent = T`Realign`; ui.prev.textContent = T`Back`; ui.replay.textContent = T`Replay`;
  ui.drawn.textContent = T`I've drawn it`; ui.retap.textContent = T`Start these taps again`;
  ui.preview.textContent = T`Watch without camera`;
}
function voiceButton() {
  const on = app.voiceOn();
  ui.voice.textContent = on ? "🔊" : "🔇";
  ui.voice.setAttribute("aria-label", on ? T`🔊 Voice on` : T`🔇 Voice off`);
  ui.voice.setAttribute("aria-pressed", on);
}

/* ---------- voice and chime ---------- */
const speak = words_ => { try { app.speak(words_); } catch (e) { /* no voice: the words are on the screen */ } };
/* step i as the voice says it: in the voice's own language */
const line = i => (i < L.plan.steps.length - 1 ? T`Step ${i + 1}.` + " " : "") + app.line(i);
const speakStep = () => { const i = L.i; speak(() => line(i)); };
function chime() {
  if (!audio || !app.voiceOn()) return;
  [660, 990].forEach((f, i) => {
    const o = audio.createOscillator(), v = audio.createGain(), t = audio.currentTime + i * 0.11;
    o.frequency.value = f; v.gain.setValueAtTime(0.12, t); v.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    o.connect(v); v.connect(audio.destination); o.start(t); o.stop(t + 0.26);
  });
}

/* ---------- where things are ---------- */
const step = () => L.plan.steps[L.i];
const sizeOf = src => src ? [src.videoWidth || src.width || 0, src.videoHeight || src.height || 0] : [0, 0];
/* the present camera picture, sized for measuring: all positions below are in these pixels */
function grab() {
  const [w, h] = sizeOf(L.source);
  if (!w) return null;
  const k = Math.min(1, 1280 / Math.max(w, h)), W = Math.round(w * k), H = Math.round(h * k);
  if (proc.width !== W || proc.height !== H) { proc.width = W; proc.height = H; }
  pc.drawImage(L.source, 0, 0, W, H);
  return Trace.grey(pc.getImageData(0, 0, W, H).data, W, H);
}
function view() {
  const b = cv.getBoundingClientRect(), dpr = Math.min(2, g.devicePixelRatio || 1);
  if (cv.width !== Math.round(b.width * dpr) || cv.height !== Math.round(b.height * dpr)) { cv.width = Math.round(b.width * dpr); cv.height = Math.round(b.height * dpr); }
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const [w, h] = sizeOf(L.source), s = Math.min(1, 1280 / Math.max(w || 1, h || 1)), fw = (w || 9) * s, fh = (h || 16) * s;
  const k = Math.min(b.width / fw, b.height / fh);
  return { W: b.width, H: b.height, k, fw, fh, dpr, ox: (b.width - fw * k) / 2, oy: (b.height - fh * k) / 2 };
}
const toCanvas = (V, f) => [V.ox + f[0] * V.k, V.oy + f[1] * V.k];
const toFrame = (V, p) => [(p[0] - V.ox) / V.k, (p[1] - V.oy) / V.k];

/* ---------- what happens while a step is shown ---------- */
const soft = k => { k = Math.max(0, Math.min(1, k)); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
const mix = (a, b, k) => a + (b - a) * k;
const gvec = p => g.Geo.V(p[0], p[1]);
const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.02;
/* the instruments come in, do their work and make way for the next, one after another */
function script(steps) {
  const seq = [];
  steps.forEach(st => {
    st.pros.forEach(pro => seq.push({ st, pro, come: 0, work: 2.3, stay: 0.2 }));
    st.strokes.forEach(stroke => seq.push({ st, stroke, come: stroke.k === "arc" ? 0.8 : 0.6, work: Math.max(0.9, Math.min(2.6, Trace.lengthOf(stroke) / 4)), stay: 0.3 }));
  });
  let at = 0;
  seq.forEach(q => { q.from = at; at += q.come + q.work + q.stay; });
  return { seq, length: at + 1.4 };
}
/* how much of a stroke the pencil has drawn at time t */
const done = (q, t) => soft((t - q.from - q.come) / q.work);
/* the compass, ruler, protractor and pencil of the app, doing what the script says at time t */
function act(kit, play, t, place, turn) {
  const i = play.seq.findIndex(q => t >= q.from && t < q.from + q.come + q.work + q.stay);
  if (i < 0) return;
  const q = play.seq[i], local = t - q.from, all = q.come + q.work + q.stay;
  if (q.pro) return kit.protractor({ v: gvec(q.pro.v), a0: q.pro.a0 - turn, deg: q.pro.deg, sign: q.pro.sign, t0: 0, d: all }, local);
  const k = q.stroke;
  if (k.k === "line") {
    const r = q.st.rulers.find(r => (near(r.p, k.p) && near(r.q, k.q)) || (near(r.p, k.q) && near(r.q, k.p)));
    const p = r ? r.p : k.p, to = r ? r.q : k.q;
    kit.ruler({ p: gvec(p), q: gvec(to), value: r ? r.value : Trace.dist(k.p, k.q), plain: !r, t0: 0, d: all }, local);
    if (local >= q.come && local < q.come + q.work) kit.pencil(place(Trace.at(k, done(q, t)).p));
    return;
  }
  const before = i && play.seq[i - 1].stroke, next = play.seq[i + 1];
  let c = k.c, r = k.r, a = mix(k.a0, k.a1, done(q, t)), o = 1;
  if (local < q.come) {
    const m = soft(local / q.come);
    if (before && before.k === "arc") { // carried over from the last arc, opening as it goes
      const round = ((k.a0 - before.a1) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
      c = [mix(before.c[0], k.c[0], m), mix(before.c[1], k.c[1], m)]; r = mix(before.r, k.r, m); a = before.a1 + round * m;
    } else { r = k.r * (0.3 + 0.7 * m); o = Math.min(1, local / 0.3); }
  } else if (local > q.come + q.work && !(next && next.stroke && next.stroke.k === "arc")) o = 1 - (local - q.come - q.work) / q.stay;
  kit.compass({ c: gvec(c), r, a, o: Math.max(0, o), lab: k.lab });
}

/* ---------- drawing the guide over the camera picture ---------- */
function path(points, colour, width, glow) {
  x.beginPath(); points.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]));
  x.strokeStyle = colour; x.lineWidth = width; x.lineCap = "round"; x.lineJoin = "round";
  x.shadowColor = glow || "transparent"; x.shadowBlur = glow ? 10 : 0; x.stroke();
  x.shadowBlur = 0;
}
function write(text, p, colour, size = 14) {
  x.font = `700 ${size}px system-ui,sans-serif`; x.textAlign = "center"; x.textBaseline = "middle";
  x.lineWidth = 4; x.lineJoin = "round"; x.strokeStyle = "rgba(3,12,26,.75)"; x.strokeText(text, p[0], p[1]); x.fillStyle = colour; x.fillText(text, p[0], p[1]);
}
const along = (V, Tm, s, to, n = 48) => Array.from({ length: n + 1 }, (_, i) => toCanvas(V, Tm.map(Trace.at(s, to * i / n).p)));
/* the instruments go on a see-through sheet of their own, so the paper stays in view beneath them */
function instruments(V, Tm, t) {
  if (sheet.width !== cv.width || sheet.height !== cv.height) { sheet.width = cv.width; sheet.height = cv.height; }
  sx.setTransform(1, 0, 0, 1, 0, 0); sx.clearRect(0, 0, sheet.width, sheet.height); sx.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
  const at = p => { const c = toCanvas(V, Tm.map(p)); return { x: c[0], y: c[1] }; };
  app.lend(sx, { at: p => at([p.x, p.y]), scale: Tm.s * V.k, centre: gvec(L.plan.centre), look: app.looks.camera, width: V.W, height: V.H },
    kit => act(kit, L.play, t, at, Math.atan2(Tm.im, Tm.re)));
  x.globalAlpha = 0.78; x.drawImage(sheet, 0, 0, V.W, V.H); x.globalAlpha = 1;
}
function ghost(V, Tm, now) {
  const cur = step(), P = p => toCanvas(V, Tm.map(p));
  /* what is already on the paper: very faint, so that a slip in the line-up can be noticed */
  L.plan.steps.slice(0, L.i).forEach(s => s.strokes.forEach(k => path(along(V, Tm, k, 1), "rgba(150,215,255,.28)", 1.5)));
  const t = ((now - L.since) / 1000) % L.play.length;
  L.play.seq.forEach(q => {
    if (!q.stroke) return;
    path(along(V, Tm, q.stroke, 1), "rgba(80,225,255,.26)", 5);
    const f = done(q, t);
    if (f > 0) path(along(V, Tm, q.stroke, f), "rgba(80,225,255,.95)", 2.6, "#35d9ff");
  });
  /* the pencil lines already recognised turn green */
  if (L.seen) L.seen.strokes.forEach(o => o.stroke.samples.forEach((q, j) => {
    if (!o.marks[j] || !q.fresh) return;
    const p = P(q.p); x.beginPath(); x.arc(p[0], p[1], 2.2, 0, 7); x.fillStyle = "#46e39a"; x.fill();
  }));
  instruments(V, Tm, t);
  if (!cur.pros.length) cur.angles.forEach(a => { // the protractor writes its own angle
    const u = q => { const d = Math.hypot(q[0] - a.v[0], q[1] - a.v[1]) || 1; return [(q[0] - a.v[0]) / d, (q[1] - a.v[1]) / d]; };
    const p = u(a.p), q = u(a.q), m = [p[0] + q[0], p[1] + q[1]], d = Math.hypot(m[0], m[1]) || 1;
    write(a.text, P([a.v[0] + 1.3 * m[0] / d, a.v[1] + 1.3 * m[1] / d]), "#ffd66e");
  });
  /* lengths are written on the figure's side of the line; the ruler lies on the other */
  const inside = P(L.plan.centre);
  cur.tags.forEach(t_ => {
    const a = P(t_.p), b = P(t_.q), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    let n = [-(b[1] - a[1]) / d, (b[0] - a[0]) / d];
    if (n[0] * (inside[0] - m[0]) + n[1] * (inside[1] - m[1]) < 0) n = [-n[0], -n[1]];
    const off = 10 + Math.abs(n[0]) * 18;
    write(t_.text, [m[0] + n[0] * off, m[1] + n[1] * off], "#ffd66e");
  });
  L.plan.steps.slice(0, L.i + 1).forEach((s, i) => s.points.forEach(q => {
    const p = P(q.p), here = i === L.i;
    x.beginPath(); x.arc(p[0], p[1], here ? 6 : 3, 0, 7); x.strokeStyle = here ? "#ffd66e" : "rgba(190,225,255,.7)"; x.lineWidth = 2; x.stroke();
    if (q.label) write(q.label, [p[0] + 13, p[1] - 12], here ? "#ffd66e" : "rgba(220,240,255,.85)", here ? 17 : 13);
  }));
}
function dot(V, f, label) {
  const p = toCanvas(V, f);
  x.beginPath(); x.arc(p[0], p[1], 8, 0, 7); x.strokeStyle = "#ffd66e"; x.lineWidth = 2.5; x.stroke();
  x.beginPath(); x.arc(p[0], p[1], 1.8, 0, 7); x.fillStyle = "#ffd66e"; x.fill();
  write(label, [p[0] + 15, p[1] - 14], "#ffd66e", 17);
}
function loupe(V, at, finger) {
  const r = 60, cx = finger[0] < V.W / 2 ? V.W - r - 10 : r + 10, cy = r + 12, k = Math.max(V.k * 3.2, 1.4);
  x.save(); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.clip(); x.fillStyle = "#222"; x.fill();
  x.drawImage(L.frozen, at[0] - r / k, at[1] - r / k, 2 * r / k, 2 * r / k, cx - r, cy - r, 2 * r, 2 * r);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) path([[cx + 18 * dx, cy + 18 * dy], [cx + 3 * dx, cy + 3 * dy]], "#ff5a4f", 1.3);
  x.restore();
  x.beginPath(); x.arc(cx, cy, r, 0, 7); x.strokeStyle = "#fff"; x.lineWidth = 3; x.stroke();
}
/* ---------- the moving picture of what to draw first ---------- */
function mini(now) {
  const c = ui.mini, m = c.getContext("2d"), b = c.getBoundingClientRect(), dpr = g.devicePixelRatio || 1;
  if (!b.width) return;
  if (c.width !== Math.round(b.width * dpr) || c.height !== Math.round(b.height * dpr)) { c.width = Math.round(b.width * dpr); c.height = Math.round(b.height * dpr); }
  /* drawn as if at least 230 tall and then shrunk, so that the instruments keep their proportion and fit */
  const z = Math.min(1, b.height / 230), wide = b.width / z, high = b.height / z;
  m.setTransform(dpr * z, 0, 0, dpr * z, 0, 0); m.clearRect(0, 0, wide, high);
  const steps = L.plan.steps.slice(0, L.plan.anchor.upTo + 1), strokes = steps.flatMap(s => s.strokes), points = steps.flatMap(s => s.points);
  const all = strokes.flatMap(s => [0, .25, .5, .75, 1].map(f => Trace.at(s, f).p)).concat(points.map(p => p.p));
  const xs = all.map(p => p[0]), ys = all.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const tall = (y1 - y0) > 0.1, top = tall ? 56 : 44, bottom = tall ? 56 : 70;
  const k = Math.min((wide - 60) / ((x1 - x0) || 1), (high - top - bottom) / ((y1 - y0) || 1), 45);
  const P = p => [wide / 2 + (p[0] - (x0 + x1) / 2) * k, top + (high - top - bottom) / 2 - (p[1] - (y0 + y1) / 2) * k];
  if (!L.first) L.first = script(steps);
  const t = ((now - L.since) / 1000) % L.first.length;
  m.lineCap = "round";
  L.first.seq.forEach(q => {
    if (!q.stroke) return;
    const f = done(q, t);
    if (!f) return;
    m.strokeStyle = "#f6cf6f"; m.lineWidth = 2.6; m.beginPath();
    for (let i = 0; i <= 60; i++) { const p = P(Trace.at(q.stroke, f * i / 60).p); i ? m.lineTo(...p) : m.moveTo(...p); }
    m.stroke();
  });
  m.font = "600 15px system-ui,sans-serif"; m.textAlign = "center"; m.textBaseline = "middle";
  points.forEach(q => { const p = P(q.p); m.fillStyle = "#f6cf6f"; m.beginPath(); m.arc(p[0], p[1], 3.5, 0, 7); m.fill(); if (q.label) m.fillText(q.label, p[0] + 11, p[1] - 11); });
  const at = p => { const q = P(p); return { x: q[0], y: q[1] }; };
  app.lend(m, { at: p => at([p.x, p.y]), scale: k, centre: gvec(L.plan.centre), look: app.looks.mini, width: wide, height: high },
    kit => act(kit, L.first, t, at, 0));
  m.globalAlpha = 1;
}
function render(now) {
  if (!L) return;
  frame = requestAnimationFrame(render);
  if (L.phase === "wait" || L.phase === "fail") return;
  if (L.demo) demoDraw(now);
  const V = view();
  x.clearRect(0, 0, V.W, V.H);
  const pictured = L.phase === "tap" ? L.frozen : L.source;
  if (sizeOf(L.source)[0]) x.drawImage(pictured, V.ox, V.oy, V.fw * V.k, V.fh * V.k);
  if (L.phase === "setup") mini(now);
  if (L.phase === "trace" || L.phase === "done") ghost(V, L.T, now);
  if (L.phase === "tap") {
    const a = L.plan.anchor;
    L.taps.forEach((f, i) => dot(V, f, i ? a.b.label : a.a.label));
    if (L.drag) { dot(V, L.drag.at, ""); loupe(V, L.drag.at, L.drag.finger); }
  }
}

/* ---------- moving through the lesson ---------- */
function toast(text, good, stay) {
  const t = ui.toast; t.textContent = text; t.hidden = !text; t.classList.toggle("good", !!good);
  clearTimeout(t.timer); if (text && !stay) t.timer = setTimeout(() => { t.hidden = true; }, 2000);
}
function panel(phase) {
  L.phase = phase;
  ui.mini.hidden = ui.setups.hidden = phase !== "setup";
  ui.taps.hidden = phase !== "tap";
  ui.moves.hidden = phase !== "trace" && phase !== "done";
  ui.fails.hidden = phase !== "fail";
  ui.meter.hidden = phase !== "trace";
  ui.realign.hidden = L.demo || phase !== "trace";
}
const firstSteps = () => L.plan.steps.slice(0, L.plan.anchor.upTo + 1);
function setup() {
  panel("setup");
  L.since = performance.now();
  ui.chip.textContent = T`Before we start`;
  ui.text.textContent = [T`Rest your phone flat above the paper, high enough to draw under it.`, T`Draw this first:`, ...firstSteps().map(s => s.text), T`Then move your hand and tools off the paper.`].join(" ");
  const n = L.plan.anchor.upTo + 1;
  speak(() => [T`Draw this first:`, ...Array.from({ length: n }, (_, i) => app.line(i))].join(" "));
}
function tapping() {
  const picture = grab();
  if (!picture) return toast(T`The camera is still starting.`);
  L.frozen = document.createElement("canvas"); L.frozen.width = proc.width; L.frozen.height = proc.height;
  L.frozen.getContext("2d").drawImage(proc, 0, 0);
  L.still = picture; L.taps = []; L.drag = null;
  toast("");
  panel("tap"); askTap();
}
function askTap() {
  const a = L.plan.anchor, name = L.taps.length ? a.b.label : a.a.label;
  ui.chip.textContent = T`Line it up: ${L.taps.length + 1} of 2`;
  ui.text.textContent = T`Press on point ${name} of your drawing, slide until the cross is on it, then lift.`;
  speak(() => T`Tap point ${name}`);
}
function align() {
  const a = L.plan.anchor, [ta, tb] = L.taps;
  if (Math.hypot(ta[0] - tb[0], ta[1] - tb[1]) < 40) { toast(T`Those two taps are too close together.`); L.taps = []; return askTap(); }
  const P = L.still, tau = Trace.threshold(P), rough = Trace.transform(a.a.p, a.b.p, ta, tb);
  const first = Math.max(a.upTo + 1, L.back != null ? L.back : 0);
  /* sit the picture exactly on the pencil lines already there */
  const drawn = L.drawn.length ? L.drawn : firstSteps().flatMap(s => s.strokes);
  L.T = Trace.refine(P, rough, drawn, tau, [[a.a.p, ta], [a.b.p, tb]]);
  if (!L.drawn.length) L.drawn = drawn.slice();
  L.T0 = L.T; L.clean = P; L.back = null;
  go(Math.min(first, L.plan.steps.length - 1));
}
const checkable = s => s.strokes.some(k => k.samples.filter(q => q.fresh).length >= 4);
function go(i) {
  L.i = i; L.since = performance.now(); L.ok = 0; L.seen = null; L.waited = 0; L.lost = 0; L.pencil = null;
  L.play = script([L.plan.steps[i]]);
  const s = step(), total = L.plan.steps.length - 1, last = i === total, auto = checkable(s);
  panel(last ? "done" : "trace");
  ui.chip.textContent = last ? s.title : T`Step ${i + 1} of ${total}` + " · " + s.title;
  ui.text.textContent = s.text + (auto || last ? "" : " " + T`There is no new line to check here: tap Next step.`);
  ui.meter.hidden = !auto || last;
  ui.meter.firstElementChild.style.width = "0";
  ui.prev.disabled = i === 0;
  ui.next.textContent = last ? T`Done` : T`Next step`;
  speakStep();
  toast("");
  if (last) { chime(); toast("✓ " + T`Construction complete`, true, true); }
}
function advance(auto) {
  if (auto) chime();
  if (L.i < L.plan.steps.length - 1) go(L.i + 1);
  if (auto && L.phase !== "done") toast("✓ " + T`Drawn`, true);
}

/* ---------- watching the paper ---------- */
/* a small copy of the picture, to tell whether a hand is moving */
function thumb(P) {
  const w = P.w >> 3, h = P.h >> 3, out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let c = 0; c < w; c++) {
    let sum = 0;
    for (let j = 1; j < 8; j += 3) for (let i = 1; i < 8; i += 3) sum += P.d[(y * 8 + j) * P.w + c * 8 + i];
    out[y * w + c] = sum / 9;
  }
  return out;
}
function watch() {
  if (!L || L.phase !== "trace" || document.hidden) return;
  if (L.demo && !(L.pencil && L.pencil.done)) return;
  const P = grab();
  if (!P) return;
  const small = thumb(P), was = L.small;
  L.small = small;
  if (!was || was.length !== small.length) return;
  let moved = 0;
  for (let i = 0; i < small.length; i++) if (Math.abs(small[i] - was[i]) > 14) moved++;
  if (moved / small.length > 0.006) { L.ok = 0; return; } // a hand is busy
  const tau = Trace.threshold(P), s = step(), before = L.plan.steps.slice(0, L.i).flatMap(k => k.strokes);
  /* did the phone or the paper get bumped? A student's lines are not perfect: 2.5 mm is allowed for */
  if (L.drawn.length) {
    const near_ = Math.round(0.25 * L.T.s), fit = Trace.fitScore(P, L.T, L.drawn, tau, near_);
    if (fit.on < 0.6) {
      const better = Trace.refine(P, L.T, L.drawn, tau, [], 45);
      if (Trace.fitScore(P, better, L.drawn, tau, near_).on > 0.8) { L.T = L.T0 = better; if (L.lost > 5) toast(""); L.lost = 0; return; }
      if (++L.lost > 5) toast(T`Phone or paper moved? Tap Realign.`, false, true);
    } else {
      if (L.lost > 5) toast("");
      L.lost = 0;
      /* small touch-ups, always from the last good line-up so that they cannot add up */
      const a = L.plan.anchor;
      L.T = Trace.refine(P, L.T0, L.drawn, tau, [a.a.p, a.b.p].map(p => [p, L.T0.map(p)]));
    }
  }
  if (!checkable(s)) return;
  const got = Trace.seen(P, L.T, s, tau);
  L.seen = got;
  ui.meter.firstElementChild.style.width = Math.round(100 * got.share) + "%";
  if (!got.done) { L.ok = 0; return; }
  /* the hand and tools must be out of the way: the paper beside the new lines looks empty again */
  const all = before.concat(s.strokes), clear = !L.clean || Trace.disturbed(L.clean, P, Trace.besides(L.T, s, all)) < 0.045;
  if (!clear) {
    L.ok = 0;
    if (++L.waited === 4) toast(T`Looks drawn. Move your hand and tools away, or tap Next step.`);
    return;
  }
  if (++L.ok >= 2) {
    got.strokes.forEach(o => { if (o.need >= 4) L.drawn.push(o.stroke); });
    L.clean = L.clean ? Trace.paper(L.clean, P) : P; // the empty paper, kept fresh as the light changes
    advance(true);
  }
}

/* ---------- a pretend page, for watching without a camera ---------- */
const PAPER = "#e9e7e0";
function demoPage(plan) {
  const c = document.createElement("canvas"); c.width = 800; c.height = 1100;
  const all = plan.steps.flatMap(s => s.strokes.flatMap(k => [0, .2, .4, .6, .8, 1].map(f => Trace.at(k, f).p)));
  const xs = all.map(p => p[0]), ys = all.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const s = Math.min(660 / (x1 - x0), 900 / (y1 - y0), 80), mid = [(x0 + x1) / 2, (y0 + y1) / 2];
  const Tm = Trace.transform(mid, [mid[0] + 1, mid[1]], [400, 560], [400 + s, 560]);
  const d = c.getContext("2d"); d.fillStyle = PAPER; d.fillRect(0, 0, 800, 1100);
  return { c, d, T: Tm };
}
function pencilLine(d, Tm, stroke, from, to) {
  const n = Math.max(2, Math.ceil((to - from) * 80));
  d.strokeStyle = "#3d3d44"; d.lineWidth = 2.6; d.lineCap = "round"; d.beginPath();
  for (let i = 0; i <= n; i++) { const p = Tm.map(Trace.at(stroke, from + (to - from) * i / n).p); i ? d.lineTo(...p) : d.moveTo(...p); }
  d.stroke();
}
/* the pencil line appears as the instruments draw it */
function demoDraw(now) {
  if (L.phase !== "trace") return;
  if (!L.pencil) L.pencil = { f: [], done: false };
  const p = L.pencil, t = (now - L.since) / 1000, work = L.play.seq.filter(q => q.stroke);
  if (p.done) return;
  work.forEach((q, j) => {
    const from = p.f[j] || 0, to = done(q, t);
    if (to > from) { pencilLine(L.page.d, L.T, q.stroke, from, to); p.f[j] = to; }
  });
  p.done = work.every((q, j) => p.f[j] >= 1);
}
/* going back also rubs out */
function demoErase(from) {
  L.page.d.fillStyle = PAPER; L.page.d.fillRect(0, 0, 800, 1100);
  L.plan.steps.slice(0, from).forEach(s => s.strokes.forEach(k => pencilLine(L.page.d, L.T, k, 0, 1)));
}
function preview() {
  L.demo = true;
  L.page = demoPage(L.plan);
  L.source = L.page.c; L.T = L.T0 = L.page.T;
  go(0);
}

/* ---------- touching the two points ---------- */
const FINE = 3.2; // the cross moves this much less than the finger
function touching() {
  const local = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  cv.addEventListener("pointerdown", e => {
    if (!L || L.phase !== "tap" || L.drag) return;
    e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (err) { /* a touch still works without it */ }
    const s = local(e), at = toFrame(view(), s);
    L.drag = { id: e.pointerId, from: at, start: s, at, finger: s };
  });
  cv.addEventListener("pointermove", e => {
    const d = L && L.drag;
    if (!d || d.id !== e.pointerId) return;
    const s = local(e), k = view().k * FINE;
    d.finger = s; d.at = [d.from[0] + (s[0] - d.start[0]) / k, d.from[1] + (s[1] - d.start[1]) / k];
  });
  cv.addEventListener("pointerup", e => {
    const d = L && L.drag;
    if (!d || d.id !== e.pointerId) return;
    L.drag = null;
    if (d.at[0] < 0 || d.at[1] < 0 || d.at[0] > L.frozen.width || d.at[1] > L.frozen.height) return;
    L.taps.push(d.at);
    if (L.taps.length === 2) align(); else askTap();
  });
  cv.addEventListener("pointercancel", () => { if (L) L.drag = null; });
}
document.addEventListener("visibilitychange", () => {
  if (!L) return;
  if (document.hidden) app.hush(); else if (video.srcObject) video.play().catch(() => {});
});
document.addEventListener("keydown", e => { if (L && e.key === "Escape") close(); });

/* ---------- opening and closing ---------- */
const stopCamera = stream => stream.getTracks().forEach(t => t.stop());
function failed(message) {
  panel("fail");
  ui.chip.textContent = T`Hologram draw-along`;
  ui.text.textContent = message;
  x.clearRect(0, 0, cv.width, cv.height);
}
/* called from the switch's own tap: the camera, the voice and the chime all need that.
   `hooks` are the app's figure (scene), instruments (lend), looks and voice; closed() is told at the end */
async function open(hooks) {
  if (L) return;
  app = hooks;
  if (!root) build();
  words(); voiceButton();
  try { audio = audio || new (g.AudioContext || g.webkitAudioContext)(); audio.resume(); } catch (e) { /* no chime */ }
  try { if (app.voiceOn() && g.speechSynthesis) g.speechSynthesis.speak(new SpeechSynthesisUtterance("")); } catch (e) { /* no voice */ }
  const plan = Trace.plan(app.scene);
  const lesson = L = { plan, source: null, demo: false, i: 0, drawn: [], lost: 0, since: performance.now(), taps: [], back: null };
  root.hidden = false;
  document.body.classList.add("holo-on");
  if (touch()) g.FullScreen.enter(root, close); // the back gesture closes it
  toast("");
  clearInterval(timer); timer = setInterval(watch, 420);
  cancelAnimationFrame(frame); frame = requestAnimationFrame(render);
  if (!plan.anchor) { failed(T`This figure has too little to line the camera up with.`); ui.preview.hidden = true; return; }
  ui.preview.hidden = false;
  panel("wait");
  ui.chip.textContent = T`Hologram draw-along`;
  ui.text.textContent = T`Allow the camera to continue.` + " " + T`The camera picture stays on your device. Nothing is recorded or sent.`;
  if (navigator.wakeLock) navigator.wakeLock.request("screen").then(w => { if (L === lesson) wake = w; else w.release(); }).catch(() => {});
  let stream;
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error("none");
    stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
  } catch (e) {
    if (L !== lesson) return;
    failed(e && e.name === "NotFoundError" ? T`No camera was found on this device.`
      : T`The camera did not open. Allow the camera for this site in your browser's settings, then switch Hologram on again.`);
    return;
  }
  if (L !== lesson || lesson.demo) return stopCamera(stream); // closed while the camera was opening
  video.srcObject = stream;
  await video.play().catch(() => {});
  if (L !== lesson) return;
  lesson.source = video;
  setup();
}
function close() {
  if (!L) return;
  clearInterval(timer); cancelAnimationFrame(frame);
  if (video.srcObject) { stopCamera(video.srcObject); video.srcObject = null; }
  if (wake) { wake.release().catch(() => {}); wake = null; }
  L = null;
  app.hush();
  root.hidden = true;
  document.body.classList.remove("holo-on");
  if (touch()) g.FullScreen.leave(root);
  app.closed();
}
g.Hologram = { open, close, state: () => L };
})(this);
