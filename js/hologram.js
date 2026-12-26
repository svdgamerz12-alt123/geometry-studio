/* Hologram draw-along: the app's animation of the figure on the screen is played on the live camera picture,
   over the student's own paper, step by step, and it moves on once the pencil lines appear.
   The figure, its wording, the instruments and the voice all come from the app; js/trace.js measures. */
(function (g) {
"use strict";
const Trace = g.Trace, I = g.I18N, T = I.T;
const make = (tag, props, ...inside) => { const el = Object.assign(document.createElement(tag), props); el.append(...inside); return el; };
const touch = () => matchMedia("(pointer: coarse)").matches;

let root = null, cv, x, video, sheet, sx, proc, pc, ui = {};
let app = null, L = null, timer = 0, wake = null, audio = null, frame = 0;
const lens = { track: null, focus: [], torch: false, on: false }; // what the camera in use can do

/* ---------- the screen, built the first time it is wanted ---------- */
function build() {
  const button = (name, cls) => ui[name] = make("button", { type: "button", id: "holo-" + name, className: cls || "" });
  ui.bar = make("div", { className: "holo-top" }, button("realign", "holo-glass"), button("light", "holo-glass"), button("voice", "holo-glass"), button("close", "holo-glass"));
  cv = make("canvas", { id: "holo-cv" });
  cv.setAttribute("role", "img");
  ui.toast = make("div", { id: "holo-toast", className: "holo-glass", hidden: true });
  ui.toast.setAttribute("role", "status");
  ui.chip = make("p", { id: "holo-title" });
  ui.text = make("p", { id: "holo-text" });
  ui.meter = make("div", { id: "holo-meter" }, make("i"));
  const row = (name, ...inside) => ui[name] = make("div", { className: "holo-btns" }, ...inside);
  ui.panel = make("div", { className: "holo-panel holo-glass" }, ui.chip, ui.text, ui.meter,
    row("moves", button("prev"), button("replay"), button("next", "main")),
    row("places", button("lock", "main")),
    row("fails", button("preview", "main"), button("leave")));
  /* the camera's own picture fills the screen, as sharp as the camera gives it; the hologram is drawn over it */
  video = make("video", { id: "holo-video", playsInline: true, muted: true, autoplay: true });
  video.setAttribute("playsinline", "");
  root = make("div", { id: "holo-view", hidden: true }, video, cv, ui.toast, ui.bar, ui.panel);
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
  ui.lock.onclick = lock;
  ui.realign.onclick = () => { L.back = L.i; place(); };
  ui.light.onclick = () => { lens.on = !lens.on; ui.light.setAttribute("aria-pressed", lens.on); setLens(); };
  ui.next.onclick = () => { if (L.phase === "done") return close(); advance(false); };
  ui.prev.onclick = () => {
    if (L.i <= 0) return;
    L.drawn = L.drawn.filter(k => !L.plan.steps.slice(L.i - 1).some(s => s.strokes.includes(k)));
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
  ui.lock.textContent = T`Fix it on my drawing`; ui.light.textContent = "🔦"; ui.light.setAttribute("aria-label", T`Light`);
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
/* the camera picture covers the whole screen, cut at the edges if it has another shape */
function view() {
  const W = root.clientWidth, H = root.clientHeight, dpr = Math.min(2.5, g.devicePixelRatio || 1);
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const [w, h] = sizeOf(L.source);
  if (!w) return { W, H, k: 1, fw: W, fh: H, dpr, ox: 0, oy: 0 };
  const s = Math.min(1, 1280 / Math.max(w, h)), fw = w * s, fh = h * s, k = Math.max(W / fw, H / fh);
  return { W, H, k, fw, fh, dpr, ox: (W - fw * k) / 2, oy: (H - fh * k) / 2 };
}
const toCanvas = (V, f) => [V.ox + f[0] * V.k, V.oy + f[1] * V.k];
const toFrame = (V, p) => [(p[0] - V.ox) / V.k, (p[1] - V.oy) / V.k];
/* the part of the screen that the buttons and the words leave free, with some space for labels and the ruler */
function room(V) {
  const at = root.getBoundingClientRect(), bar = ui.bar.getBoundingClientRect(), words_ = ui.panel.getBoundingClientRect();
  const beside = words_.left - at.left > V.W * 0.4;
  return { x0: 34, x1: (beside ? words_.left - at.left : V.W) - 34, y0: bar.bottom - at.top + 40, y1: (beside ? V.H - 8 : words_.bottom - at.top - L.tall) - 60 };
}
/* how tall the words get at the longest step, so that the figure is placed clear of all of them */
function measure() {
  const was = [ui.chip.textContent, ui.text.textContent, ui.meter.hidden];
  L.tall = 0; ui.meter.hidden = false;
  for (const [title, text] of [[T`Place the hologram`, placeText()], ...L.plan.steps.map((s, i) => [stepTitle(i), stepText(i)])]) {
    ui.chip.textContent = title; ui.text.textContent = text;
    L.tall = Math.max(L.tall, ui.panel.offsetHeight);
  }
  [ui.chip.textContent, ui.text.textContent, ui.meter.hidden] = was;
}
/* the whole figure, as large as the free part allows */
function fit(V) {
  const b = L.box, r = room(V), k = Math.max(8, Math.min((r.x1 - r.x0) / Math.max(1, b.x1 - b.x0), (r.y1 - r.y0) / Math.max(1, b.y1 - b.y0), 80));
  const mid = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2], c = toFrame(V, [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2]);
  return Trace.transform(mid, [mid[0] + 1, mid[1]], c, [c[0] + k / V.k, c[1]]);
}
const corners = pad => { const b = L.box; return [[b.x0 - pad, b.y0 - pad], [b.x1 + pad, b.y0 - pad], [b.x1 + pad, b.y1 + pad], [b.x0 - pad, b.y1 + pad]]; };
/* will every step of the figure be in sight? */
function inSight(V) {
  const r = room(V);
  return corners(0).every(p => { const q = toCanvas(V, L.T.map(p)); return q[0] > r.x0 - 30 && q[0] < r.x1 + 30 && q[1] > r.y0 - 36 && q[1] < r.y1 + 56; });
}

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
  kit.compass({ c: gvec(c), r, a, o: Math.max(0, o), lab: q.st.tags.some(t => t.text === k.lab) ? "" : k.lab });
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
  app.lend(sx, { at: p => at([p.x, p.y]), scale: Tm.s * V.k, centre: gvec(L.plan.centre), look: app.look, width: V.W, height: V.H },
    kit => act(kit, L.play, t, at, Math.atan2(Tm.im, Tm.re)));
  x.globalAlpha = 0.8; x.drawImage(sheet, 0, 0, V.W, V.H); x.globalAlpha = 1;
}
function ghost(V, Tm, now) {
  const placing = L.phase === "place", again = placing && L.drawn.length > 0;
  const cur = again ? [] : placing ? firstSteps() : [step()], past = again ? L.plan.steps.slice(0, L.back || 0) : placing ? [] : L.plan.steps.slice(0, L.i);
  const P = p => toCanvas(V, Tm.map(p));
  if (L.demo) pencilled(V, Tm, past, now);
  /* what is already on the paper: very faint, so that a slip in the line-up can be noticed */
  past.forEach(s => s.strokes.forEach(k => path(along(V, Tm, k, 1), again ? "rgba(80,225,255,.75)" : "rgba(150,215,255,.28)", again ? 2 : 1.5)));
  const t = ((now - L.since) / 1000) % L.play.length;
  L.play.seq.forEach(q => {
    if (!q.stroke) return;
    path(along(V, Tm, q.stroke, 1), "rgba(60,215,255,.42)", 5);
    const f = done(q, t);
    if (f > 0) path(along(V, Tm, q.stroke, f), "rgba(80,225,255,.95)", 2.6, "#35d9ff");
  });
  /* the pencil lines already recognised turn green */
  if (L.seen) L.seen.strokes.forEach(o => o.stroke.samples.forEach((q, j) => {
    if (!o.marks[j] || !q.fresh) return;
    const p = P(q.p); x.beginPath(); x.arc(p[0], p[1], 2.2, 0, 7); x.fillStyle = "#46e39a"; x.fill();
  }));
  instruments(V, Tm, t);
  cur.filter(s => !s.pros.length).flatMap(s => s.angles).forEach(a => { // the protractor writes its own angle
    const u = q => { const d = Math.hypot(q[0] - a.v[0], q[1] - a.v[1]) || 1; return [(q[0] - a.v[0]) / d, (q[1] - a.v[1]) / d]; };
    const p = u(a.p), q = u(a.q), m = [p[0] + q[0], p[1] + q[1]], d = Math.hypot(m[0], m[1]) || 1;
    write(a.text, P([a.v[0] + 1.3 * m[0] / d, a.v[1] + 1.3 * m[1] / d]), "#ffd66e");
  });
  /* lengths are written on the figure's side of the line; the ruler lies on the other */
  const inside = P(L.plan.centre);
  cur.flatMap(s => s.tags).forEach(t_ => {
    const a = P(t_.p), b = P(t_.q), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    let n = [-(b[1] - a[1]) / d, (b[0] - a[0]) / d];
    if (n[0] * (inside[0] - m[0]) + n[1] * (inside[1] - m[1]) < 0) n = [-n[0], -n[1]];
    const off = 10 + Math.abs(n[0]) * 18;
    write(t_.text, [m[0] + n[0] * off, m[1] + n[1] * off], "#ffd66e");
  });
  past.concat(cur).forEach(s => s.points.forEach(q => {
    const p = P(q.p), here = cur.includes(s);
    x.beginPath(); x.arc(p[0], p[1], here ? 6 : 3, 0, 7); x.strokeStyle = here ? "#ffd66e" : "rgba(190,225,255,.7)"; x.lineWidth = 2; x.stroke();
    const ringed = placing && [L.plan.anchor.a.label, L.plan.anchor.b.label].includes(q.label); // the ring carries the name
    if (q.label && !ringed) write(q.label, [p[0] + 13, p[1] - 12], here ? "#ffd66e" : "rgba(220,240,255,.85)", here ? 17 : 13);
  }));
}
/* the frame round the whole figure: it shows how much of the paper the drawing needs */
function brackets(V, Tm) {
  const c = corners(0.5).map(p => toCanvas(V, Tm.map(p))), colour = inSight(V) ? "rgba(120,235,255,.75)" : "#ffb04a";
  c.forEach((p, i) => [c[(i + 1) % 4], c[(i + 3) % 4]].forEach(q => {
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, u = Math.min(22, d / 3) / d;
    path([p, [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]], colour, 2.5);
  }));
}
/* the two rings that hold the hologram: they are put on two points of the student's drawing */
function rings(V, now) {
  const a = L.plan.anchor, beat = 1.5 * Math.sin(now / 260);
  [a.a, a.b].forEach((q, i) => {
    const p = toCanvas(V, L.rings[i]), held = L.drag && L.drag.ring === i;
    x.beginPath(); x.arc(p[0], p[1], 15 + (held ? 0 : beat), 0, 7); x.fillStyle = "rgba(255,205,90,.16)"; x.fill();
    x.strokeStyle = "#ffd66e"; x.lineWidth = 3; x.stroke();
    write(q.label, [p[0] + (p[0] > V.W - 44 ? -24 : 24), p[1] - 20], "#ffd66e", 18);
  });
}
/* a magnified piece of the camera picture under the ring being moved */
function loupe(V) {
  const at = L.rings[L.drag.ring], finger = L.drag.at, r = 58, top = ui.bar.offsetHeight + 8;
  const cx = finger[0] < V.W / 2 ? V.W - r - 10 : r + 10, cy = top + r, k = Math.max(V.k * 2.6, 1.4), n = sizeOf(L.source)[0] / V.fw;
  x.save(); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.clip(); x.fillStyle = "#222"; x.fill();
  x.drawImage(L.source, (at[0] - r / k) * n, (at[1] - r / k) * n, 2 * r / k * n, 2 * r / k * n, cx - r, cy - r, 2 * r, 2 * r);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) path([[cx + 18 * dx, cy + 18 * dy], [cx + 3 * dx, cy + 3 * dy]], "#ff5a4f", 1.3);
  x.restore();
  x.beginPath(); x.arc(cx, cy, r, 0, 7); x.strokeStyle = "#fff"; x.lineWidth = 3; x.stroke();
}
function render(now) {
  if (!L) return;
  frame = requestAnimationFrame(render);
  if (L.phase === "wait" || L.phase === "fail") return;
  const V = view(), shape = [V.fw, V.fh].join(), size = [V.W, V.H, shape].join();
  if (size !== L.size) resized(V, shape !== L.shape);
  L.size = size; L.shape = shape;
  x.clearRect(0, 0, V.W, V.H);
  if (L.demo) { x.fillStyle = PAPER; x.fillRect(0, 0, V.W, V.H); }
  ghost(V, L.T, now);
  if (L.phase === "place") {
    brackets(V, L.T); rings(V, now);
    if (L.drag && L.drag.ring >= 0) loupe(V);
  }
  if (L.focus && now - L.focus.since < 900) {
    const [a, b] = L.focus.at, r = 34 - 10 * Math.min(1, (now - L.focus.since) / 250);
    x.strokeStyle = "#ffd66e"; x.lineWidth = 2; x.strokeRect(a - r, b - r, 2 * r, 2 * r);
  }
  if (L.demo) demoNext(now);
}
/* the phone was turned, or the camera changed the shape of its picture */
function resized(V, picture) {
  measure();
  if (L.demo) { L.T = fit(V); return; }
  if (L.phase === "place") { if (picture || !L.moved) { L.moved = false; setT(fit(V)); } return; }
  if (picture && L.shape) { L.back = L.i; L.T = fit(V); place(); }
}

/* ---------- moving through the lesson ---------- */
function toast(text, good, stay, long) {
  const t = ui.toast; t.textContent = text; t.hidden = !text; t.classList.toggle("good", !!good);
  clearTimeout(t.timer); if (text && !stay) t.timer = setTimeout(() => { t.hidden = true; }, long || 2000);
}
function panel(phase) {
  L.phase = phase;
  ui.places.hidden = phase !== "place";
  ui.moves.hidden = phase !== "trace" && phase !== "done";
  ui.fails.hidden = phase !== "fail";
  ui.meter.hidden = phase !== "trace";
  ui.realign.hidden = L.demo || (phase !== "trace" && phase !== "done");
  ui.light.hidden = L.demo || !lens.torch || phase === "wait" || phase === "fail";
}
const firstSteps = () => L.plan.steps.slice(0, L.plan.anchor.upTo + 1);
const ringText = () => T`Drag the gold rings onto ${L.plan.anchor.a.label} and ${L.plan.anchor.b.label} of your drawing.`;
const placeText = () => [...(L.drawn.length ? [] : [T`Draw this first:`, ...firstSteps().map(s => s.text)]), ringText()].join(" ");
function setT(t) { const a = L.plan.anchor; L.T = t; L.rings = [t.map(a.a.p), t.map(a.b.p)]; }
/* the hologram is on the camera picture from the start: the first lines are acted out there, and it can be
   moved about, turned and resized until it lies on the student's own first lines */
function place() {
  panel("place"); toast("");
  L.since = performance.now(); L.drag = null; L.seen = null;
  L.play = script(L.drawn.length ? [] : firstSteps());
  if (L.T) setT(L.T);
  ui.chip.textContent = T`Place the hologram`;
  ui.text.textContent = placeText();
  const first = L.drawn.length ? 0 : L.plan.anchor.upTo + 1;
  speak(() => [...(first ? [T`Draw this first:`, ...Array.from({ length: first }, (_, i) => app.line(i))] : []), ringText()].join(" "));
}
function lock() {
  const P = grab();
  if (!P) return toast(T`The camera is still starting.`);
  const a = L.plan.anchor, [ra, rb] = L.rings, tau = Trace.threshold(P), rough = Trace.transform(a.a.p, a.b.p, ra, rb);
  const drawn = L.drawn.length ? L.drawn : firstSteps().flatMap(s => s.strokes);
  /* sit the picture exactly on the pencil lines already there */
  const best = Trace.refine(P, rough, drawn, tau, [[a.a.p, ra], [a.b.p, rb]], Math.max(8, 0.15 * rough.s));
  const found = Trace.fitScore(P, best, drawn, tau, Math.round(0.15 * best.s)).on > 0.6;
  setT(found ? best : rough);
  L.T0 = L.T; L.clean = P;
  if (found && !L.drawn.length) L.drawn = drawn.slice();
  const to = Math.min(Math.max(a.upTo + 1, L.back || 0), L.plan.steps.length - 1);
  L.back = null;
  go(to);
  if (!found) toast(T`No drawn line was found under the hologram. Draw it, then tap Realign.`, false, false, 5000);
  else if (!inSight(view())) toast(T`The whole figure does not fit in view. Raise the phone or move the paper, then tap Realign.`, false, false, 5000);
}
const checkable = s => s.strokes.some(k => k.samples.filter(q => q.fresh).length >= 4);
const stepTitle = i => i === L.plan.steps.length - 1 ? L.plan.steps[i].title : T`Step ${i + 1} of ${L.plan.steps.length - 1}` + " · " + L.plan.steps[i].title;
const stepText = i => L.plan.steps[i].text + (L.demo || i === L.plan.steps.length - 1 || checkable(L.plan.steps[i]) ? "" : " " + T`There is no new line to check here: tap Next step.`);
function go(i) {
  L.i = i; L.since = performance.now(); L.ok = 0; L.seen = null; L.waited = 0; L.lost = 0; L.far = []; L.ready = 0;
  L.play = script([L.plan.steps[i]]);
  const last = i === L.plan.steps.length - 1;
  panel(last ? "done" : "trace");
  ui.chip.textContent = stepTitle(i);
  ui.text.textContent = stepText(i); ui.text.scrollTop = 0;
  ui.meter.hidden = last || !checkable(step());
  ui.meter.firstElementChild.style.width = "0";
  ui.prev.disabled = i === 0;
  ui.next.textContent = last ? T`Done` : T`Next step`;
  speakStep();
  toast("");
  if (last) { chime(); toast("✓ " + T`Construction complete`, true, false, 4000); }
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
  if (!L || L.phase !== "trace" || L.demo || document.hidden) return;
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
    L.clean = Trace.paper(L.clean, P); // the empty paper, kept fresh as the light changes
    advance(true);
  }
}

/* ---------- a plain page, for watching without a camera ---------- */
const PAPER = "#e9e7e0";
/* the pencil lines appear as the instruments draw them, and stay */
function pencilled(V, Tm, past, now) {
  const t = (now - L.since) / 1000, pencil = "#3d3d44";
  past.forEach(s => s.strokes.forEach(k => path(along(V, Tm, k, 1), pencil, 2)));
  L.play.seq.filter(q => q.stroke).forEach((q, j) => {
    L.far[j] = Math.max(L.far[j] || 0, done(q, t));
    if (L.far[j] > 0) path(along(V, Tm, q.stroke, L.far[j]), pencil, 2);
  });
}
/* on to the next step once this one is drawn and has been spoken */
function demoNext(now) {
  if (L.phase !== "trace") return;
  const work = L.play.seq.filter(q => q.stroke).length, drawn = L.far.reduce((t, f) => t + f, 0);
  if (work) ui.meter.firstElementChild.style.width = Math.round(100 * drawn / work) + "%";
  if (drawn < work || (now - L.since) / 1000 < Math.max(2.5, L.play.length - 1) || app.busy()) { L.ready = 0; return; }
  if (!L.ready) L.ready = now;
  else if (now - L.ready > 700) advance(work > 0);
}
function preview() {
  L.demo = true; L.source = null; L.size = "";
  panel("trace"); measure();
  L.T = fit(view());
  go(0);
}

/* ---------- moving the hologram with the fingers ---------- */
function touching() {
  const fingers = new Map();
  const local = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  const hold = (V, list) => { const a = L.plan.anchor; L.moved = true; L.rings = list; L.T = Trace.transform(a.a.p, a.b.p, list[0], list[1]); };
  cv.addEventListener("pointerdown", e => {
    if (!L || L.demo || !L.source) return;
    e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (err) { /* a touch still works without it */ }
    const s = local(e);
    fingers.set(e.pointerId, { at: s, from: s, since: performance.now(), far: 0 });
    if (L.phase !== "place") return;
    if (fingers.size > 1) { L.drag = null; return; }
    const V = view(), d = L.rings.map(r => { const p = toCanvas(V, r); return Math.hypot(p[0] - s[0], p[1] - s[1]); }), i = d[0] <= d[1] ? 0 : 1;
    L.drag = { ring: d[i] < 46 ? i : -1, at: s, since: performance.now() };
  });
  cv.addEventListener("pointermove", e => {
    const f = fingers.get(e.pointerId);
    if (!L || !f) return;
    const s = local(e), was = f.at, V = view();
    f.at = s; f.far = Math.max(f.far, Math.hypot(s[0] - f.from[0], s[1] - f.from[1]));
    if (L.phase !== "place") return;
    const on = L.rings.map(r => toCanvas(V, r)), back = list => hold(V, list.map(p => toFrame(V, p)));
    if (fingers.size > 1) { // two fingers: move, turn and resize the whole hologram
      const other = [...fingers.entries()].find(([id]) => id !== e.pointerId)[1].at;
      const a = [was[0] - other[0], was[1] - other[1]], b = [s[0] - other[0], s[1] - other[1]], n = a[0] * a[0] + a[1] * a[1];
      if (n < 400 || Math.hypot(b[0], b[1]) < 20) return;
      const re = (b[0] * a[0] + b[1] * a[1]) / n, im = (b[1] * a[0] - b[0] * a[1]) / n;
      return back(on.map(p => { const c = [p[0] - other[0], p[1] - other[1]]; return [other[0] + re * c[0] - im * c[1], other[1] + re * c[1] + im * c[0]]; }));
    }
    const d = L.drag;
    if (!d) return;
    const now = performance.now(), dx = s[0] - was[0], dy = s[1] - was[1];
    if (d.ring < 0) { if (f.far > 8) back(on.map(p => [p[0] + dx, p[1] + dy])); return; }
    /* a quick finger carries the ring along; a slow one moves it finely, for the last millimetre */
    const speed = Math.hypot(dx, dy) / Math.max(1, now - d.since), gain = Math.max(0.35, Math.min(1, speed / 0.25));
    d.since = now; d.at = s;
    const next = on.map((p, i) => i === d.ring ? [Math.max(4, Math.min(V.W - 4, p[0] + dx * gain)), Math.max(4, Math.min(V.H - 4, p[1] + dy * gain))] : p);
    if (Math.hypot(next[0][0] - next[1][0], next[0][1] - next[1][1]) > 40) back(next);
  });
  const up = e => {
    const f = fingers.get(e.pointerId);
    fingers.delete(e.pointerId);
    if (!L || !f) return;
    L.drag = null;
    if (e.type === "pointerup" && !fingers.size && f.far < 8 && performance.now() - f.since < 400) focusAt(view(), f.at);
  };
  cv.addEventListener("pointerup", up);
  cv.addEventListener("pointercancel", up);
}

/* ---------- a sharp picture ---------- */
function setLens(extra) {
  const set = Object.assign({}, lens.torch ? { torch: lens.on } : {}, extra);
  if (lens.track && Object.keys(set).length) lens.track.applyConstraints({ advanced: [set] }).catch(() => {});
}
/* a tap on the picture focuses there, on the phones that allow it; then the camera keeps its own focus again */
function focusAt(V, p) {
  if (!lens.focus.includes("single-shot")) return;
  const f = toFrame(V, p);
  L.focus = { at: p, since: performance.now() };
  setLens({ focusMode: "single-shot", pointsOfInterest: [{ x: f[0] / V.fw, y: f[1] / V.fh }] });
  clearTimeout(lens.timer);
  if (lens.focus.includes("continuous")) lens.timer = setTimeout(() => setLens({ focusMode: "continuous" }), 4000);
}
/* Android names its back cameras "camera2 0, facing back"; number 0 is the main one. The others are wide or
   zoom lenses, and many of those cannot focus on a page close by. "" if the names are not known (yet) */
async function mainLens() {
  const list = await navigator.mediaDevices.enumerateDevices().catch(() => []);
  const backs = list.map(d => ({ id: d.deviceId, n: d.kind === "videoinput" && /camera2? (\d+), facing back/i.exec(d.label) })).filter(d => d.n && d.id);
  backs.sort((a, b) => a.n[1] - b.n[1]);
  return backs.length > 1 ? backs[0].id : "";
}
async function openCamera() {
  const ask = which => navigator.mediaDevices.getUserMedia({ audio: false, video: Object.assign({ width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } }, which) });
  const back = { facingMode: { ideal: "environment" } }, known = await mainLens();
  let stream = await (known ? ask({ deviceId: { exact: known } }).catch(e => { if (e.name === "NotAllowedError") throw e; return ask(back); }) : ask(back));
  /* the names are only told once the camera is allowed */
  const main = known ? "" : await mainLens(), now = stream.getVideoTracks()[0].getSettings().deviceId;
  if (main && now && main !== now) { stopCamera(stream); stream = await ask({ deviceId: { exact: main } }).catch(() => ask(back)); }
  return stream;
}
/* what this camera can do; it is told to keep focusing by itself */
function useLens(track) {
  const can = track.getCapabilities ? track.getCapabilities() : {};
  Object.assign(lens, { track, focus: can.focusMode || [], torch: !!can.torch, on: false });
  ui.light.setAttribute("aria-pressed", false);
  if (lens.focus.includes("continuous")) setLens({ focusMode: "continuous" });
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
  cv.width = cv.height = 0;
}
/* called from the switch's own tap: the camera, the voice and the chime all need that.
   `hooks` are the app's figure (scene), instruments (lend, look) and voice; closed() is told at the end */
async function open(hooks) {
  if (L) return;
  app = hooks;
  if (!root) build();
  words(); voiceButton();
  try { audio = audio || new (g.AudioContext || g.webkitAudioContext)(); audio.resume(); } catch (e) { /* no chime */ }
  try { if (app.voiceOn() && g.speechSynthesis) g.speechSynthesis.speak(new SpeechSynthesisUtterance("")); } catch (e) { /* no voice */ }
  const plan = Trace.plan(app.scene);
  const all = plan.steps.flatMap(s => s.strokes.flatMap(k => Array.from({ length: 13 }, (_, i) => Trace.at(k, i / 12).p)).concat(s.points.map(q => q.p))), xs = all.map(p => p[0]), ys = all.map(p => p[1]);
  const box = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  const lesson = L = { plan, box, source: null, demo: false, i: 0, drawn: [], far: [], lost: 0, since: performance.now(), T: null, rings: null, moved: false, back: null, tall: 0 };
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
    stream = await openCamera();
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
  useLens(stream.getVideoTracks()[0]);
  measure();
  setT(fit(view()));
  place();
  toast([T`Rest your phone flat above the paper, high enough to draw under it.`, ...(lens.focus.includes("single-shot") ? [T`Tap the paper if it looks blurry.`] : [])].join(" "), false, false, 6000);
}
function close() {
  if (!L) return;
  clearInterval(timer); cancelAnimationFrame(frame);
  clearTimeout(lens.timer); lens.track = null;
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
