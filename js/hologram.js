/* Hologram draw-along: the app's animation of the figure on the screen is played on the live camera picture,
   over the student's own paper, step by step, and it moves on once the pencil lines appear.
   The figure, its wording, the instruments and the voice all come from the app; js/trace.js measures. */
(function (g) {
"use strict";
const Trace = g.Trace, I = g.I18N, T = I.T;
const make = (tag, props, ...inside) => { const el = Object.assign(document.createElement(tag), props); el.append(...inside); return el; };
const touch = () => matchMedia("(pointer: coarse)").matches;

let root = null, cv, x, video, sheet, sx, proc, pc, small, sc, ui = {};
let app = null, L = null, timer = 0, wake = null, audio = null, frame = 0;
const lens = { track: null, focus: [], torch: false, on: false }; // what the camera in use can do

/* ---------- the screen, built the first time it is wanted ---------- */
function build() {
  const button = (name, cls) => ui[name] = make("button", { type: "button", id: "holo-" + name, className: cls || "" });
  ui.bar = make("div", { className: "holo-top" }, button("advanced", "holo-glass"), button("light", "holo-glass"), button("turn", "holo-glass"), button("voice", "holo-glass"), button("close", "holo-glass"));
  cv = make("canvas", { id: "holo-cv" });
  cv.setAttribute("role", "img");
  ui.toast = make("div", { id: "holo-toast", className: "holo-glass", hidden: true });
  ui.toast.setAttribute("role", "status");
  ui.chip = make("p", { id: "holo-title" });
  ui.text = make("p", { id: "holo-text" });
  ui.meter = make("div", { id: "holo-meter" }, make("i"));
  const row = (name, ...inside) => ui[name] = make("div", { className: "holo-btns" }, ...inside);
  ui.panel = make("div", { className: "holo-panel holo-glass" }, make("div", { className: "holo-head" }, ui.chip, button("realign"), button("hide")), ui.text, ui.meter,
    row("moves", button("prev"), button("replay"), button("next", "main")),
    row("places", button("move"), button("lock", "main")),
    row("fails", button("preview", "main"), button("leave")));
  /* the camera's own picture fills the screen, as sharp as the camera gives it; the hologram is drawn over it */
  video = make("video", { id: "holo-video", playsInline: true, muted: true, autoplay: true });
  video.setAttribute("playsinline", "");
  ui.solid = make("div", { id: "holo-solid" }); // the 3D picture goes in here, between the camera's and the labels
  ui.hud = make("div", { className: "holo-hud" }, ui.toast, ui.bar, ui.panel, button("show", "holo-glass")); // everything that is read: it can be turned as one
  ui.hide.innerHTML = eye(true); ui.show.innerHTML = eye(false);
  root = make("div", { id: "holo-view", hidden: true }, video, ui.solid, cv, ui.hud);
  document.body.append(root);
  x = cv.getContext("2d");
  sheet = document.createElement("canvas"); sx = sheet.getContext("2d");
  proc = document.createElement("canvas"); pc = proc.getContext("2d", { willReadFrequently: true });
  small = document.createElement("canvas"); sc = small.getContext("2d", { willReadFrequently: true });

  ui.close.textContent = "✕";
  ui.close.onclick = ui.leave.onclick = close;
  ui.hide.onclick = () => bare(true);
  ui.show.onclick = () => bare(false);
  ui.voice.onclick = () => {
    app.setVoice(!app.voiceOn()); voiceButton();
    if (!app.voiceOn()) app.hush(); else if (L && L.phase === "trace") speakStep();
  };
  ui.preview.onclick = preview;
  ui.lock.onclick = lock;
  ui.turn.onclick = () => {
    const held = onDrawing();
    viewTurn(); // what the hologram on a drawing is measured from, before the screen turns
    swivel(() => { app.setTurn((angle() + 90) % 360); turned(); measure(); });
    if (!held) turnFigure(); // not on a drawing: it is a picture like the words, and always turns with them
  };
  /* the phone turned its own screen: the words take their new places and come up softly */
  if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener("change", () => {
    if (!L || root.hidden) return;
    ui.hud.style.opacity = 0; // until the new shape of the screen is known
    setTimeout(() => { ui.hud.style.opacity = ""; if (!L) return; measure(); if (!calm() && ui.hud.animate) ui.hud.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: "ease-out" }); }, 160);
  });
  ui.move.onclick = () => {
    freed(!L.free);
    if (!L.free || L.phase !== "place") return;
    const V = view(), out = L.rings.some(r => { const p = toCanvas(V, r); return !(p[0] > 24 && p[0] < V.W - 24 && p[1] > 24 && p[1] < V.H - 24); });
    if (out) { if (L.ar && L.ar.K) L.ar.K.drop(); setT(fit(V)); L.T0 = L.T; if (L.ar) L.ar.T = null; } // brought back where the fingers can reach it
  };
  ui.realign.onclick = () => {
    L.back = L.i; L.moved = false; L.seekFrom = performance.now() + 900; // looked for again at once; a finger on a ring takes over
    if (L.ar && L.ar.K) { L.ar.K.forget(); L.ar.T = null; }
    if (L.ar && L.ar.me.state !== "held") afresh(view(), true);
    place(); freed(true);
  };
  ui.advanced.onclick = () => { const on = !L.advanced; app.setAdvanced(on); advanced(on); };
  ui.light.onclick = () => { lens.on = !lens.on; ui.light.setAttribute("aria-pressed", lens.on); setLens(); };
  ui.next.onclick = () => { if (L.phase === "done") return close(); advance(false); };
  ui.prev.onclick = () => {
    if (L.i <= 0) return;
    L.drawn = L.drawn.filter(k => !L.plan.steps.slice(L.i - 1).some(s => s.strokes.includes(k)));
    go(L.i - 1);
    known();
  };
  ui.replay.onclick = () => { L.since = performance.now(); speakStep(); };
  touching();
}
/* the fixed words, put on again at every opening as the language may have changed */
function words() {
  cv.setAttribute("aria-label", T`Camera view with the drawing guide`);
  ui.close.setAttribute("aria-label", T`Close`); ui.leave.textContent = T`Close`;
  ui.advanced.textContent = T`Advanced 3D`; ui.realign.textContent = T`Realign`; ui.prev.textContent = T`Back`; ui.replay.textContent = T`Replay`;
  ui.lock.textContent = T`Fix it on my drawing`; ui.move.textContent = "✋ " + T`Move`; ui.light.textContent = "🔦"; ui.light.setAttribute("aria-label", T`Light`);
  ui.turn.textContent = "⟳"; ui.turn.setAttribute("aria-label", T`Turn the screen`);
  ui.hide.setAttribute("aria-label", T`Hide the controls`); ui.show.setAttribute("aria-label", T`Show the controls`);
  ui.preview.textContent = T`Watch without camera`;
}
function voiceButton() {
  const on = app.voiceOn();
  ui.voice.textContent = on ? "🔊" : "🔇";
  ui.voice.setAttribute("aria-label", on ? T`🔊 Voice on` : T`🔇 Voice off`);
  ui.voice.setAttribute("aria-pressed", on);
}

/* ---------- the screen turned a quarter at a time ---------- */
/* A phone lying over the paper does not turn its screen by itself: this turns every word, letter and button, while the camera
   picture and the hologram stay where they are on the paper */
const angle = () => app && app.turn() || 0;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const SWING = 420; // how long a turn takes, in milliseconds
let settled = null; // ends the turn that is under way
/* The words and buttons swing round to their new places. The old layout and the new one turn as one, the first fading out
   as the second fades in, so nothing jumps. `change` makes the turn itself */
function swivel(change) {
  if (settled) settled();
  if (calm() || !ui.hud.animate) return change();
  const from = angle(), old = ui.hud.cloneNode(true);
  old.classList.add("ghost"); old.inert = true; old.setAttribute("aria-hidden", "true");
  root.classList.add("swinging");
  change();
  root.append(old);
  const to = from + 90, at = (a, size) => `rotate(${a}deg) scale(${size})`, how = { duration: SWING, easing: "cubic-bezier(.45,0,.2,1)" };
  const going = old.animate([{ transform: at(from, 1), opacity: 1 }, { transform: at(from + 45, 0.8), opacity: 0.25, offset: 0.5 }, { transform: at(to, 1), opacity: 0 }], Object.assign({ fill: "forwards" }, how));
  const coming = ui.hud.animate([{ transform: at(from, 1), opacity: 0 }, { transform: at(from + 45, 0.8), opacity: 0.45, offset: 0.5 }, { transform: at(to, 1), opacity: 1 }], how);
  L.swing = performance.now(); // the letters on the paper turn with them
  const mine = settled = () => { if (settled !== mine) return; settled = null; going.cancel(); coming.cancel(); old.remove(); root.classList.remove("swinging"); if (L) L.swing = 0; };
  coming.onfinish = mine;
}
/* the angle the letters stand at just now */
const lettering = () => { if (!L.swing) return angle(); const k = (performance.now() - L.swing) / SWING; return k >= 1 ? angle() : angle() - 90 * (1 - soft(k)); };
/* a hologram that is turned or given new room swings there instead of jumping, unless something else moves it first */
function glide(from, to) {
  const b = L.box, mid = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2], lesson = L, phase = L.phase, began = performance.now(), way = U => Math.atan2(U.im, U.re);
  const a = from.map(mid), z = to.map(mid);
  let by = way(to) - way(from), mine = from;
  by -= 2 * Math.PI * Math.floor((by + Math.PI / 2) / (2 * Math.PI)); // round the way the screen turns
  const move = () => {
    if (L !== lesson || L.phase !== phase || L.drag || L.T !== mine) return;
    const k = calm() ? 1 : soft((performance.now() - began) / SWING), turn = way(from) + by * k, size = mix(from.s, to.s, k), c = [mix(a[0], z[0], k), mix(a[1], z[1], k)];
    setT(Trace.transform(mid, [mid[0] + 1, mid[1]], c, [c[0] + size * Math.cos(turn), c[1] + size * Math.sin(turn)]));
    mine = L.T0 = L.T;
    if (k < 1) requestAnimationFrame(move);
  };
  move();
}
/* is the hologram on the student's own drawing? */
const onDrawing = () => !!L && !L.demo && L.phase !== "place" && L.found;
/* a quarter turn of a hologram that is not on a drawing */
function turnFigure() {
  if (!L.T || L.phase === "wait" || L.phase === "fail") return;
  const V = view(), b = L.box, mid = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
  L.clean = null; L.small = null; L.seen = null; L.ok = 0;
  /* one that the app placed is placed anew, the new way up; one that the fingers placed turns where it is */
  const to = L.demo || (L.phase === "place" && !L.moved && L.source) ? fit(V) : Trace.nudge(L.T, 0, 0, Math.PI / 2, 1, L.T.map(mid));
  glide(L.T, to);
}
/* With the setting on, a hologram that is on a drawing goes on turning with the words: by as much as they have turned since
   it was laid there. Only the picture turns; the measuring stays on the drawing */
function viewTurn() {
  if (!onDrawing()) { L.base = null; return 0; }
  if (L.base === null) L.base = angle();
  return app.spin() ? lettering() - L.base : 0;
}
/* every word and button out of the way of the drawing, but for one that brings them back */
function bare(on) {
  ui.hud.classList.toggle("bare", on); ui.show.hidden = !on;
  if (!calm() && ui.hud.animate) ui.hud.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: "ease-out" });
}
const eye = struck => '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/>' + (struck ? '<path d="M4 20 20 4"/>' : "") + "</svg>";
function turned() {
  const a = angle(), side = a % 180 !== 0, W = root.clientWidth, H = root.clientHeight, w = side ? H : W, h = side ? W : H;
  ui.hud.style.cssText = a ? `left:${(W - w) / 2}px;top:${(H - h) / 2}px;width:${w}px;height:${h}px;right:auto;bottom:auto;transform:rotate(${a}deg)` : "";
  ui.hud.classList.toggle("wide", w > h && h <= 600);
  for (const n of [90, 180, 270]) ui.hud.classList.toggle("t" + n, a === n);
}

/* ---------- finding the student's drawing ---------- */
/* js/find.js looks for it beside the page (js/find-worker.js), so the camera picture never waits; js/hold.js stays on it */
let finder = null, answer_ = null, asked = 0, focusing = 0;
function ask(I, o, answer) {
  if (!finder) try {
    finder = new Worker("js/find-worker.js");
    finder.onmessage = e => { if (e.data.id !== asked) return; const f = answer_; answer_ = null; if (f) f(e.data.a); }; // an answer to an earlier question is dropped
    finder.onerror = () => { forgetFinder(true); };
  } catch (e) { return setTimeout(() => answer(null), 500); }
  answer_ = answer; finder.postMessage({ id: ++asked, I, o });
}
function forgetFinder(tell) {
  const f = answer_; answer_ = null;
  if (finder) { finder.terminate(); finder = null; }
  if (tell && f) setTimeout(() => f(null), 1000);
}
const baseStrokes = () => firstSteps().flatMap(s => s.strokes);
const figureStrokes = () => L.plan.steps.flatMap(s => s.strokes);
/* what is on the paper by now, as far as it is known */
function known() { if (L && L.ar && L.ar.K) L.ar.K.drawn(L.drawn.length ? L.drawn : baseStrokes(), baseStrokes()); }
/* the bend of the student's own drawing and page: what is still to be drawn is bent the same way, so that it fits on to it */
function warp(p) {
  const K = L.ar && L.ar.K;
  if (!K || !K.T || !K.bend.any) return p;
  const b = K.bend.at(p[0], -p[1]);
  return [p[0] + b.x, p[1] - b.y];
}
/* Advanced 3D: the drawing was found, or found again, and the hologram goes on to it */
function taken() {
  const A = L.ar, a = L.plan.anchor, away = A.trouble === "lost" || L.phase === "place";
  A.T = A.K.T; L.T = L.T0 = A.T; L.rings = [A.T.map(a.a.p), A.T.map(a.b.p)];
  L.clean = null; L.small = null; L.seen = null; L.ok = 0; L.lost = 0; A.trouble = ""; A.fine = performance.now(); cv.style.opacity = "";
  setArea(L.T);
  if (L.phase === "place") return arrived();
  L.found = true;
  if (away) toast("✓ " + T`Found your drawing`, true);
}
/* the drawing is found while the hologram was still being placed: on to the step that is due */
function arrived() {
  if (!L.drawn.length) L.drawn = baseStrokes();
  L.found = true;
  const to = Math.min(Math.max(L.plan.anchor.upTo + 1, L.back || 0), L.plan.steps.length - 1);
  L.back = null; freed(false); known(); go(to);
  if (!L.ar && !inSight(view())) return toast(T`The whole figure does not fit in view. Raise the phone or move the paper, then tap Realign.`, false, false, 5000);
  toast("✓ " + T`Found your drawing`, true);
}
/* ---------- the student's own triangle ---------- */
/* Where the first thing to draw is one straight line, that line cannot be told from a ruled one. A triangle can: it is
   looked for by its three corners (Find.triangle). Gives the question's triangle on the first line, { want: [B, C, A] with
   y down, A: its letter }, or null if the figure has none */
function triangleOf() {
  if (L.tri3 !== undefined) return L.tri3;
  const a = L.plan.anchor, seen = [];
  const through = (k, p) => { const dx = k.q[0] - k.p[0], dy = k.q[1] - k.p[1], u = Math.max(0, Math.min(1, ((p[0] - k.p[0]) * dx + (p[1] - k.p[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(k.p[0] + u * dx - p[0], k.p[1] + u * dy - p[1]) < 0.06; };
  const off = p => Math.abs((b.p[0] - a.a.p[0]) * (p[1] - a.a.p[1]) - (b.p[1] - a.a.p[1]) * (p[0] - a.a.p[0])) / Math.hypot(b.p[0] - a.a.p[0], b.p[1] - a.a.p[1]);
  const b = a.b;
  for (const s of L.plan.steps) for (const k of s.strokes) {
    if (k.k !== "line" || k.role === "build") continue;
    for (const o of seen) {
      if (!((through(k, a.a.p) && through(o, b.p)) || (through(o, a.a.p) && through(k, b.p)))) continue;
      const d = [k.q[0] - k.p[0], k.q[1] - k.p[1]], e = [o.q[0] - o.p[0], o.q[1] - o.p[1]], cross = d[0] * e[1] - d[1] * e[0];
      if (Math.abs(cross) < 1e-6) continue;
      const u = ((o.p[0] - k.p[0]) * e[1] - (o.p[1] - k.p[1]) * e[0]) / cross, X = [k.p[0] + u * d[0], k.p[1] + u * d[1]];
      if (!through(k, X) || !through(o, X) || off(X) < 0.8) continue;
      const named = L.plan.steps.flatMap(x => x.points).find(q => q.label && Math.hypot(q.p[0] - X[0], q.p[1] - X[1]) < 0.08);
      return (L.tri3 = { want: [[a.a.p[0], -a.a.p[1]], [b.p[0], -b.p[1]], [X[0], -X[1]]], A: named ? named.label : "A" });
    }
    seen.push(k);
  }
  return (L.tri3 = null);
}
/* one straight line alone, or several all running one way: nothing to know it by on a ruled page */
function aloneLine(strokes, base) {
  const shape = g.Hold.keeper({}, null); shape.figure(figureStrokes()); shape.drawn(strokes, base);
  return shape.lone || shape.model.length < 8;
}
/* Looks for that triangle and puts the hologram on its BC. `how.asked`: two taps asked for it, and `how.miss` says so when
   there is none. Unasked, two looks must agree before anything is done. Gives false if this cannot be tried at all */
function seekTriangle(how = {}) {
  const tri = g.Find && triangleOf();
  if (!tri || !sizeOf(L.source)[0]) return false;
  if (seeking || (!how.asked && performance.now() - (L.triAt || 0) < 900)) return true;
  L.triAt = performance.now();
  /* a thin line can be lost in one picture and be there in the next, or at another size: an asked look tries three */
  const tried = how.tried || 0, side = [432, 540, 360][(how.asked ? tried : (L.triN = (L.triN || 0) + 1)) % 3];
  const shot = grab(true), k = Math.min(1, side / Math.min(shot.width, shot.height)), W = Math.round(shot.width * k), H = Math.round(shot.height * k);
  if (small.width !== W || small.height !== H) { small.width = W; small.height = H; }
  sc.drawImage(proc, 0, 0, W, H);
  const I = Trace.grey(sc.getImageData(0, 0, W, H).data, W, H, true), lesson = L, phase = L.phase, n = L.plan.anchor;
  const way = L.T ? [n.a.p, n.b.p].map(p => inPicture(L.T.map(p))) : null, turn = way ? Math.atan2(way[1][1] - way[0][1], way[1][0] - way[0][0]) : undefined;
  seeking = true;
  ask(I, { want: tri.want, turn }, f => {
    seeking = false;
    if (L !== lesson || L.phase !== phase || (phase === "place" && !how.asked && (L.moved || L.drag))) return;
    const none = () => {
      if (!how.asked) { if (++L.triMiss > 2) L.tri = null; return; }
      if (tried < 2) { seeking = true; setTimeout(() => { if (L !== lesson || L.phase !== phase) return; seeking = false; seekTriangle(Object.assign({}, how, { tried: tried + 1 })); }, 180); return; }
      if (how.miss) how.miss();
    };
    if (!f) return none();
    let pts = [f.b, f.c, f.a].map(p => [(p[0] + 0.5) / k - 0.5, (p[1] + 0.5) / k - 0.5]), fit = f.fit, least = 0.67; // a leaning phone squeezes a shape too
    if (L.ar) { // the paper's own plane takes the lean out
      pts = pts.map(p => L.ar.me.unproject(p)); if (pts.some(p => !p)) return none();
      if (L.ar.me.state === "held") { fit = g.Find.alike(tri.want, ...pts); least = 0.78; }
    }
    const [b, c, a] = pts, far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), cm = far(tri.want[0], tri.want[1]);
    const drawn = [far(a, b) / far(b, c) * cm, far(a, c) / far(b, c) * cm], asked_ = [far(tri.want[2], tri.want[0]), far(tri.want[2], tri.want[1])];
    const other = fit < least && drawn.some((v, i) => Math.abs(v - asked_[i]) >= 0.7); // the triangle drawn is not the one asked for
    if (!how.asked) {
      const before = L.tri; L.tri = pts; L.triMiss = 0;
      if (!before || pts.some((p, i) => far(p, before[i]) > 0.03 * far(b, c))) return;
      if (fit < (L.ar ? 0.85 : 0.78) && !other) return; // not surely enough to act unasked
    }
    const say = () => toast(T`With ${n.a.label + n.b.label} as ${inCm(cm)}, your ${tri.A + n.a.label} looks about ${inCm(drawn[0])} and ${tri.A + n.b.label} about ${inCm(drawn[1])}. The question says ${inCm(asked_[0])} and ${inCm(asked_[1])}.`, false, false, 9000);
    /* unasked, a drawing that is not the question's is only spoken of, once */
    if (other && !how.asked) { if (!L.toldOff) { L.toldOff = true; say(); } return; }
    const now = Trace.transform(n.a.p, n.b.p, b, c);
    if (phase === "trace" && [n.a.p, n.b.p].every(p => Math.hypot(now.map(p)[0] - L.T.map(p)[0], now.map(p)[1] - L.T.map(p)[1]) < 0.15 * L.T.s)) { L.found = true; L.lost = L.blank = 0; return; } // it is there already
    setT(now);
    if (phase === "place") { L.moved = false; lock(); }
    else { L.found = true; L.T0 = L.T; L.lost = L.blank = 0; L.clean = null; L.small = null; L.seen = null; toast("✓ " + T`Found your drawing`, true); }
    if (other && L) say();
  });
  return true;
}
const inCm = v => (Math.round(v * 10) / 10) + " cm";
/* the plain hologram: the phone rests over the paper, and the drawing is looked for in the picture as it stands */
let seeking = false;
/* Plain mode: looks for the drawing in the newest picture. `how.asked`: the student asked for it, by two taps at `how.tap` */
function seekFlat(how = {}) {
  if (seeking || !g.Hold || !sizeOf(L.source)[0]) return;
  const base = baseStrokes(), strokes = L.drawn.length ? L.drawn : base, shape = g.Hold.keeper({}, null);
  shape.figure(figureStrokes()); shape.drawn(strokes, base);
  if (shape.lone || shape.model.length < 8) return seekTriangle(how); // one straight line alone could be any ruled line
  const shot = grab(true), k = Math.min(1, (how.asked ? 432 : 360) / Math.min(shot.width, shot.height)), W = Math.round(shot.width * k), H = Math.round(shot.height * k);
  if (small.width !== W || small.height !== H) { small.width = W; small.height = H; }
  sc.drawImage(proc, 0, 0, W, H);
  const I = Trace.grey(sc.getImageData(0, 0, W, H).data, W, H, true), F = 0.78 * Math.max(W, H), lesson = L, phase = L.phase, n = L.plan.anchor;
  const o = { F, up: null, model: shape.model, rest: shape.rest, first: shape.nBase, whole: phase === "place" || !!how.asked, far: [0.026 * W, 0.115 * W], turn: [0, Math.PI] };
  const tries = [];
  if (how.tap) tries.push(Object.assign({ at: [how.tap[0] * W, how.tap[1] * H, 0.4 * W] }, o));
  /* first much as it was seen last, which is many times quicker; then anywhere */
  else if (phase === "trace" && L.T) { const s = L.T.s * k; tries.push(Object.assign({}, o, { turn: [Math.atan2(L.T.im, L.T.re), 0.6], far: [0.75 * s, 1.35 * s] })); }
  tries.push(o);
  seeking = true;
  const next = () => ask(I, tries.shift(), a => {
    if (L !== lesson || L.ar || L.phase !== phase || (phase === "place" && !how.asked && (L.moved || L.drag))) { seeking = false; return; }
    const good = a && (a.sure || (how.asked && wellSeen(a)));
    if (!good && tries.length) return next();
    seeking = false;
    if (!good) { if (how.asked && !seekTriangle({ asked: true, miss: notFound })) notFound(); return; }
    const at = p => { const v = [0, 1, 2].map(i => a.R[3 * i] * p[0] - a.R[3 * i + 1] * p[1] + a.t[i]); return [(F * v[0] / v[2] + W / 2) / k - 0.5, (F * v[1] / v[2] + H / 2) / k - 0.5]; };
    const now = Trace.transform(n.a.p, n.b.p, at(n.a.p), at(n.b.p));
    if (phase === "trace") L.found = true;
    /* found where it already is, to within a millimetre and a half: nothing to do */
    if (phase === "trace" && [n.a.p, n.b.p].every(p => Math.hypot(now.map(p)[0] - L.T.map(p)[0], now.map(p)[1] - L.T.map(p)[1]) < 0.15 * L.T.s)) { if (L.lost > 5 || how.asked) toast(how.asked ? "✓ " + T`Found your drawing` : "", true); L.lost = L.blank = 0; return; }
    setT(now);
    if (phase === "place") { L.moved = false; return lock(); }
    L.T0 = L.T; L.lost = L.blank = 0; L.clean = null; L.small = null; L.seen = null; toast("✓ " + T`Found your drawing`, true);
  });
  next();
  return true;
}
/* is the picture otherwise than it was? */
function changed(a, b) {
  if (!b || a.length !== b.length) return true;
  let n = 0; for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 14) n++;
  return n / a.length > 0.003;
}
/* good enough when the student has asked and is watching: a little less than is needed to move it unasked */
const wellSeen = a => a.v > 0.7 && a.share > 0.75 && a.lead > 0.03 && a.inside > 0.95 && a.open < 0.25;
const notFound = () => toast(T`Could not see your drawing. Keep all of it in view and double tap again.`, false, false, 5000);
/* two taps on the camera picture: everything that was taken for the page is forgotten and it is looked at afresh */
function rescan(point) {
  if (L.demo || !L.source || !g.Hold) return;
  const V = view(), [w, h] = sizeOfFrame();
  const tap = [((point[0] - V.ox) / V.k - 0.5) / w, ((point[1] - V.oy) / V.k - 0.5) / h]; // where the finger is, in the camera picture
  forgetFinder(); seeking = false; // a look that is under way is given up
  L.drag = null; L.seekFrom = 0; freed(false);
  toast(T`Scanning…`, false, false, 8000);
  if (!L.ar) { if (!seekFlat({ asked: true, tap, miss: notFound })) notFound(); return; }
  const whole = () => { if (!seekTriangle({ asked: true, miss: notFound })) notFound(); };
  if (aloneLine(L.drawn.length ? L.drawn : baseStrokes(), baseStrokes())) return whole();
  const K = L.ar.K, lesson = L;
  if (!K) return notFound();
  K.forget(); L.ar.T = null;
  /* near the finger first, then anywhere */
  const look = near_ => K.seek(performance.now(), { fresh: true, any: true, tap: near_, accept: wellSeen, then: () => { if (L === lesson) toast("✓ " + T`Found your drawing`, true); }, miss: () => { if (L !== lesson || !L.ar || L.ar.K !== K) return; if (near_) setTimeout(() => L === lesson && look(null), 0); else whole(); } });
  if (!look(tap)) whole();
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
/* the frame all positions are given in: the camera picture, at most 1280 long */
const sizeOfFrame = () => { const [w, h] = sizeOf(L.source), k = Math.min(1, 1280 / Math.max(w, h)); return [w * k, h * k]; };
/* the present camera picture, sized for measuring: all positions below are in these pixels */
function grab(raw) {
  const [w, h] = sizeOf(L.source);
  if (!w) return null;
  const k = Math.min(1, 1280 / Math.max(w, h)), W = Math.round(w * k), H = Math.round(h * k);
  if (proc.width !== W || proc.height !== H) { proc.width = W; proc.height = H; }
  pc.drawImage(L.source, 0, 0, W, H);
  const shot = pc.getImageData(0, 0, W, H);
  return raw ? shot : Trace.grey(shot.data, W, H);
}
/* the camera picture covers the whole screen, cut at the edges if it has another shape */
function view() {
  const W = root.clientWidth, H = root.clientHeight, dpr = Math.min(L.ar ? [2, 1.75, 1.5][L.ar.saver] : 2.5, g.devicePixelRatio || 1);
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const [w, h] = sizeOf(L.source);
  if (!w) return { W, H, k: 1, fw: W, fh: H, dpr, ox: 0, oy: 0 };
  const s = Math.min(1, 1280 / Math.max(w, h)), fw = w * s, fh = h * s, k = Math.max(W / fw, H / fh);
  return { W, H, k, fw, fh, dpr, ox: (W - fw * k) / 2, oy: (H - fh * k) / 2 };
}
/* A place on the paper is given in the pixels of the camera picture. In Advanced 3D the paper is a plane of its own:
   there it is given in the pixels of that plane, and L.ar.me (js/track.js) knows how the camera sees it now.
   z: height above the paper, in the same measure */
const inPicture = (f, z) => L.ar ? L.ar.me.project(f, -(z || 0)) : f;
const toCanvas = (V, f, z) => { const q = inPicture(f, z); return [V.ox + (q[0] + 0.5) * V.k, V.oy + (q[1] + 0.5) * V.k]; };
function toFrame(V, p) {
  let q = [(p[0] - V.ox) / V.k - 0.5, (p[1] - V.oy) / V.k - 0.5];
  if (!L.ar) return q;
  const mid = [V.fw / 2, V.fh / 2];
  for (let i = 0; i < 12; i++) { const f = L.ar.me.unproject(q); if (f) return f; q = [(q[0] + mid[0]) / 2, (q[1] + mid[1]) / 2]; } // above the horizon there is no paper
  return mid;
}
/* the part of the screen that the buttons and the words leave free, with some space for labels and the ruler. They may stand at
   any edge, as the screen can be turned: each takes away the side that leaves the most */
function room(V) {
  let r = { x0: 0, y0: 0, x1: V.W, y1: V.H };
  const size = q => Math.max(0, q.x1 - q.x0) * Math.max(0, q.y1 - q.y0);
  for (const c of L.covered) if (c.x0 < r.x1 && c.x1 > r.x0 && c.y0 < r.y1 && c.y1 > r.y0) r = [{ x0: c.x1 }, { x1: c.x0 }, { y0: c.y1 }, { y1: c.y0 }].map(cut => Object.assign({}, r, cut)).reduce((best, q) => size(q) > size(best) ? q : best);
  return { x0: r.x0 + 34, x1: r.x1 - 34, y0: r.y0 + 40, y1: r.y1 - 60 };
}
/* how much room the words take at the longest step, so that the figure is placed clear of all of them */
function measure() {
  if (settled) settled(); // boxes are measured standing still
  turned();
  const hidden = ui.hud.classList.contains("bare"); ui.hud.classList.remove("bare");
  const was = [ui.chip.textContent, ui.text.textContent, ui.meter.hidden], at = root.getBoundingClientRect();
  const box = el => { const q = el.getBoundingClientRect(); return { x0: q.left - at.left, y0: q.top - at.top, x1: q.right - at.left, y1: q.bottom - at.top }; };
  let all = null; ui.meter.hidden = false;
  for (const [title, text] of [[T`Place the hologram`, placeText()], ...L.plan.steps.map((s, i) => [stepTitle(i), stepText(i)])]) {
    ui.chip.textContent = title; ui.text.textContent = text;
    const q = box(ui.panel);
    all = all ? { x0: Math.min(all.x0, q.x0), y0: Math.min(all.y0, q.y0), x1: Math.max(all.x1, q.x1), y1: Math.max(all.y1, q.y1) } : q;
  }
  L.covered = [box(ui.bar), all];
  [ui.chip.textContent, ui.text.textContent, ui.meter.hidden] = was;
  ui.hud.classList.toggle("bare", hidden);
}
/* the whole figure, as large as the free part allows, the same way up as the words */
function fit(V, degrees = angle()) {
  const b = L.box, r = room(V), t = degrees * Math.PI / 180, c = Math.cos(t), n = Math.sin(t), w = b.x1 - b.x0, h = b.y1 - b.y0;
  const k = Math.max(8, Math.min((r.x1 - r.x0) / Math.max(1, Math.abs(c) * w + Math.abs(n) * h), (r.y1 - r.y0) / Math.max(1, Math.abs(n) * w + Math.abs(c) * h), 80));
  const mid = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2], at = [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2];
  return Trace.transform(mid, [mid[0] + 1, mid[1]], toFrame(V, at), toFrame(V, [at[0] + k * c, at[1] + k * n]));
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
  x.save(); x.translate(p[0], p[1]); x.rotate((lettering() - (L.view || 0)) * Math.PI / 180); // readable, however the picture is turned
  x.lineWidth = 4; x.lineJoin = "round"; x.strokeStyle = "rgba(3,12,26,.75)"; x.strokeText(text, 0, 0); x.fillStyle = colour; x.fillText(text, 0, 0);
  x.restore();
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
  const P = p => toCanvas(V, Tm.map(warp(p)));
  const t = ((now - L.since) / 1000) % L.play.length;
  if (L.ar) solid(V, Tm, { cur, past, again, placing, t, now });
  else flat(V, Tm, { past, again, t, now, P });
  labels(V, { cur, past, placing, P });
}
/* the hologram lying flat over the camera picture */
function flat(V, Tm, { past, again, t, now, P }) {
  if (L.demo) pencilled(V, Tm, past, now);
  /* what is already on the paper: very faint, so that a slip in the line-up can be noticed */
  past.forEach(s => s.strokes.forEach(k => path(along(V, Tm, k, 1), again ? "rgba(80,225,255,.75)" : "rgba(150,215,255,.28)", again ? 2 : 1.5)));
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
}
/* angles, lengths and the names of points */
function labels(V, { cur, past, placing, P }) {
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
    const p = L.ar ? toCanvas(V, L.T.map(warp(q.p)), 0.2 * L.T.s) : P(q.p), here = cur.includes(s);
    if (!L.ar) { x.beginPath(); x.arc(p[0], p[1], here ? 6 : 3, 0, 7); x.strokeStyle = here ? "#ffd66e" : "rgba(190,225,255,.7)"; x.lineWidth = 2; x.stroke(); }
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
  const a = L.plan.anchor, beat = L.free ? 1.5 * Math.sin(now / 260) : 0;
  [a.a, a.b].forEach((q, i) => {
    const p = toCanvas(V, L.rings[i]), held = L.drag && L.drag.ring === i;
    x.beginPath(); x.arc(p[0], p[1], 15 + (held ? 0 : beat), 0, 7); x.fillStyle = "rgba(255,205,90,.16)"; x.fill();
    x.strokeStyle = "#ffd66e"; x.lineWidth = L.free ? 3 : 1.6; x.stroke();
    write(q.label, [p[0] + (p[0] > V.W - 44 ? -24 : 24), p[1] - 20], "#ffd66e", 18);
  });
}
/* a magnified piece of the camera picture under the ring being moved */
function loupe(V) {
  const at = inPicture(L.rings[L.drag.ring]), finger = L.drag.at, r = 58, top = ui.bar.offsetHeight + 8;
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
  /* no more pictures than are of use: the camera gives thirty a second, a phone's screen may ask for a hundred and twenty */
  if (now - (L.last || 0) < (L.ar ? (L.ar.fresh ? 12 : 30) : 14)) return;
  L.last = now;
  const began = performance.now(), V = view(), shape = [V.fw, V.fh].join(), size = [V.W, V.H, shape].join();
  if (size !== L.size) resized(V, shape !== L.shape);
  L.size = size; L.shape = shape;
  if (L.ar) keepHold(V, now);
  x.clearRect(0, 0, V.W, V.H);
  if (L.demo && !L.ar) { x.fillStyle = PAPER; x.fillRect(0, 0, V.W, V.H); }
  const spun = L.view = viewTurn(), b = L.box, about = spun && toCanvas(V, L.T.map([(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2]));
  x.save();
  if (spun) { x.translate(about[0], about[1]); x.rotate(spun * Math.PI / 180); x.translate(-about[0], -about[1]); }
  ghost(V, L.T, now);
  x.restore();
  const css = spun ? `transform:rotate(${spun}deg);transform-origin:${about[0]}px ${about[1]}px` : "";
  if (css !== ui.solid.dataset.css) ui.solid.style.cssText = ui.solid.dataset.css = css; // the 3D picture turns with it
  if (L.phase === "place") {
    brackets(V, L.T); rings(V, now);
    if (L.drag && L.drag.ring >= 0) loupe(V);
  }
  if (L.focus && now - L.focus.since < 900) {
    const [a, b] = L.focus.at, r = 34 - 10 * Math.min(1, (now - L.focus.since) / 250);
    x.strokeStyle = "#ffd66e"; x.lineWidth = 2; x.strokeRect(a - r, b - r, 2 * r, 2 * r);
  }
  if (L.demo) demoNext(now);
  if (L && L.ar) spare(now, performance.now() - began);
}
/* the phone was turned, or the camera changed the shape of its picture */
function resized(V, picture) {
  measure();
  if (L.ar) { // begun again from the new shape
    const on = L.T && !picture && L.moved;
    if (L.demo || picture) { L.ar.me = newHold(V); if (L.ar.K) { L.ar.K.swap(L.ar.me); L.ar.T = null; } }
    if (L.demo) { L.T = fit(V); return; }
    if (!on && L.phase === "place") { L.moved = false; setT(fit(V)); return; }
  }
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
  ui.advanced.hidden = phase === "wait" || phase === "fail";
  ui.hide.hidden = phase === "wait" || phase === "fail";
  if (ui.hide.hidden) bare(false);
}
const firstSteps = () => L.plan.steps.slice(0, L.plan.anchor.upTo + 1);
const ringText = () => T`Tap Move, then drag the gold rings onto ${L.plan.anchor.a.label} and ${L.plan.anchor.b.label} of your drawing.`;
const found_ = () => !aloneLine(L.drawn.length ? L.drawn : baseStrokes(), baseStrokes()) ? T`The hologram sits on your drawing by itself once it is seen.`
  : triangleOf() ? T`Once your whole triangle is drawn, the hologram sits on it by itself.` : T`One line alone looks like a ruled line, so place the hologram yourself.`;
const placeText = () => [...(L.drawn.length ? [] : [T`Draw this first:`, ...firstSteps().map(s => s.text)]), found_(), ...(app.doubleTap() ? [T`Double tap the drawing to scan again.`] : []), ringText()].join(" ");
function setT(t) { const a = L.plan.anchor; L.T = t; L.rings = [t.map(a.a.p), t.map(a.b.p)]; }
/* the hologram is on the camera picture from the start: the first lines are acted out there, and it can be
   moved about, turned and resized until it lies on the student's own first lines */
/* The hologram only follows the fingers while Move is on: an accidental touch must not spoil the alignment */
function freed(on) { L.free = on; L.drag = null; ui.move.setAttribute("aria-pressed", on); }
function place() {
  panel("place"); toast(""); freed(false); L.found = false;
  L.since = performance.now(); L.drag = null; L.seen = null;
  L.play = script(L.drawn.length ? [] : firstSteps());
  if (L.T) setT(L.T);
  ui.chip.textContent = T`Place the hologram`;
  ui.text.textContent = placeText();
  const first = L.drawn.length ? 0 : L.plan.anchor.upTo + 1;
  speak(() => [...(first ? [T`Draw this first:`, ...Array.from({ length: first }, (_, i) => app.line(i))] : []), ringText()].join(" "));
}
/* the two points are taken where the student's line really ends, not just where the rings were let go */
function ends(P, Tm, drawn, tau) {
  const a = L.plan.anchor, on = [a.a.p, a.b.p].map(p => {
    for (const k of drawn) if (k.k === "line") for (const e of [0, 1]) if (near(e ? k.q : k.p, p)) return Trace.endOf(P, Tm, k, e, tau);
    return null;
  });
  if (!on[0] && !on[1]) return Tm;
  return Trace.transform(a.a.p, a.b.p, on[0] || Tm.map(a.a.p), on[1] || Tm.map(a.b.p));
}
function lock() {
  freed(false);
  if (L.ar && L.ar.K) { L.ar.K.drop(); L.ar.T = null; }
  const frame_ = L.ar ? hold() : grab();
  if (!frame_) return toast(T`The camera is still starting.`);
  setArea(L.T);
  const { P, into, out } = sight(frame_), a = L.plan.anchor, [ra, rb] = L.rings.map(into.at), tau = Trace.threshold(P), rough = Trace.transform(a.a.p, a.b.p, ra, rb);
  const drawn = L.drawn.length ? L.drawn : firstSteps().flatMap(s => s.strokes);
  /* sit the picture exactly on the pencil lines already there */
  const best = Trace.refine(P, rough, drawn, tau, [[a.a.p, ra], [a.b.p, rb]], Math.max(8, 0.15 * rough.s));
  const found = Trace.fitScore(P, best, drawn, tau, Math.round(0.15 * best.s)).on > 0.6 && Trace.papery(P, best, L.plan.steps.flatMap(k => k.strokes));
  setT(out(found ? ends(P, best, drawn, tau) : rough));
  L.T0 = L.T; L.clean = P; L.small = null;
  if (found && !L.drawn.length) L.drawn = drawn.slice();
  if (found && L.ar && L.ar.K) { L.ar.K.put(L.T); L.ar.T = L.T; known(); } // from here on the drawing itself holds the hologram
  const to = Math.min(Math.max(a.upTo + 1, L.back || 0), L.plan.steps.length - 1);
  L.back = null; L.found = found;
  go(to);
  if (!found) toast(T`No drawn line was found under the hologram. Draw it, then tap Realign.`, false, false, 5000);
  else if (!inSight(view())) toast(T`The whole figure does not fit in view. Raise the phone or move the paper, then tap Realign.`, false, false, 5000);
}
/* the lines already drawn, looked for up to a centimetre and a half away */
function regain(P, Tm, tau) {
  const reach = Math.max(2, Math.round(0.1 * Tm.s)), many = L.drawn.reduce((t, k) => t + k.samples.length, 0), list = L.drawn.map(k => ({ samples: k.samples, skip: Math.max(1, Math.round(many / 150)) }));
  let best = Tm, top = Trace.fitScore(P, Tm, list, tau, reach).score + 0.05;
  for (let y = -1.5; y <= 1.5; y += 0.2) for (let x = -1.5; x <= 1.5; x += 0.2) {
    const U = Trace.nudge(Tm, x * Tm.s, y * Tm.s, 0, 1, [0, 0]), v = Trace.fitScore(P, U, list, tau, reach).score - 0.02 * Math.hypot(x, y);
    if (v > top) { top = v; best = U; }
  }
  return Trace.refine(P, best, L.drawn, tau, [], 0.15 * Tm.s);
}
/* A line looks the same a little further along itself, and one straight edge of the paper does too: only the two ends of the
   student's own first line tell. If both lie off by the same amount, twice running, the hologram has slid and is moved back */
function slid(P, Tm, tau) {
  const a = L.plan.anchor, k = L.drawn.find(k => k.k === "line" && [k.p, k.q].every(p => near(p, a.a.p) || near(p, a.b.p)));
  if (!k) return false;
  const [d, e] = [k.p, k.q].map((p, i) => { const on = Trace.endOf(P, Tm, k, i, tau, 1.7), m = Tm.map(p); return on && [on[0] - m[0], on[1] - m[1]]; });
  const same = d && e && Math.hypot(d[0] - e[0], d[1] - e[1]) < 0.14 * Tm.s, by = same ? [(d[0] + e[0]) / 2, (d[1] + e[1]) / 2] : [0, 0];
  L.slides = same && Math.hypot(by[0], by[1]) > 0.16 * Tm.s ? (L.slides || 0) + 1 : 0;
  if (L.slides < 2) return false;
  L.slides = 0; L.shifted = Trace.nudge(Tm, by[0], by[1], 0, 1, Tm.map(k.p));
  return true;
}
const checkable = s => s.strokes.some(k => k.samples.filter(q => q.fresh).length >= 4);
const stepTitle = i => i === L.plan.steps.length - 1 ? L.plan.steps[i].title : T`Step ${i + 1} of ${L.plan.steps.length - 1}` + " · " + L.plan.steps[i].title;
const stepText = i => L.plan.steps[i].text + (L.demo || i === L.plan.steps.length - 1 || checkable(L.plan.steps[i]) ? "" : " " + T`There is no new line to check here: tap Next step.`);
function go(i) {
  alive();
  L.i = i; L.since = performance.now(); L.ok = 0; L.seen = null; L.waited = 0; L.lost = 0; L.blank = 0; L.far = []; L.ready = 0;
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
    for (let j = 1; j < 8; j += 2) for (let i = 0; i < 8; i += 2) sum += P.d[(y * 8 + j) * P.w + c * 8 + i + (j >> 1 & 1)];
    out[y * w + c] = sum / 16;
  }
  return out;
}
function watch() {
  if (!L || L.demo || document.hidden) return;
  if (!L.ar && ((L.phase === "place" && !L.moved && !L.drag && performance.now() > L.seekFrom) || (L.phase === "trace" && L.lost > 2))) seekFlat();
  if (L.phase !== "trace") return;
  if (L.ar) { if (!L.ar.saver || (L.ar.skip = !L.ar.skip)) L.ar.wanted = true; return; } // with the next picture, once it is known where the camera was
  const P = grab();
  if (P) look(P);
}
const straight = A => { const shot = grab(true); return g.Track.above(shot, L.ar.me, A, Trace.tone(shot.data)); };
/* the paper as it is measured: the camera picture itself or, in Advanced 3D, the paper as seen from straight above */
function sight(P) {
  const move = (Tm, f) => Trace.transform([0, 0], [10, 0], f(Tm.map([0, 0])), f(Tm.map([10, 0])));
  if (!L.ar) return { P, into: Object.assign(t => t, { at: p => p }), out: t => t };
  const A = L.ar.area, at = p => [(p[0] - A.x0) * A.k, (p[1] - A.y0) * A.k], back = p => [p[0] / A.k + A.x0, p[1] / A.k + A.y0];
  return { P: solidView.quick ? solidView.above(L.ar.me, A, sizeOfFrame()[0], sizeOfFrame()[1], Trace.tone(solidView.few())) : straight(A), into: Object.assign(t => move(t, at), { at }), out: t => move(t, back) };
}
/* the part of the paper that is measured: the whole figure and a little round it, fine enough to show a pencil line */
function setArea(Tm) {
  if (!L.ar) return;
  const c = corners(1.7).map(Tm.map), xs = c.map(p => p[0]), ys = c.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
  const k = Math.min(Math.max(0.5, Math.min(2.2, 42 / Tm.s)), 900 / Math.max(w, h));
  L.ar.area = { x0, y0, k, w: Math.round(w * k), h: Math.round(h * k) };
}
function look(frame_) {
  const { P, into, out } = sight(frame_);
  const small = thumb(P), was = L.small;
  L.small = small;
  if (!was || was.length !== small.length) return;
  let moved = 0;
  for (let i = 0; i < small.length; i++) if (Math.abs(small[i] - was[i]) > 14) moved++;
  if (moved / small.length > (L.ar ? 0.012 : 0.006)) { L.ok = 0; return; } // a hand is busy
  /* The picture is still, but not as it was when the drawing was last looked for: it is looked for again. Ruled paper can
     hide a moved phone from the quick check below */
  if (!L.ar && changed(small, L.checked) && seekFlat()) L.checked = small;
  let here = into(L.T);
  const tau = Trace.threshold(P), s = step(), before = L.plan.steps.slice(0, L.i).flatMap(k => k.strokes);
  /* A bedsheet, a carpet, a cluttered table: nothing there is pencil, and nothing there is followed or counted */
  if (!Trace.papery(P, here, L.plan.steps.flatMap(k => k.strokes))) {
    L.seen = null; L.ok = 0; L.lost++; // the drawing may be elsewhere in the picture: it is looked for
    ui.meter.firstElementChild.style.width = "0";
    if (++L.blank >= 3) L.found = false;
    if (L.blank === 3) toast(T`This does not look like your paper. Point the camera at your drawing.`, false, true);
    return;
  }
  if (L.blank >= 3) toast("");
  L.blank = 0;
  /* did the phone or the paper get bumped? A student's lines are not perfect: 2.5 mm is allowed for. Where the drawing itself
     holds the hologram (Advanced 3D) there is nothing to set right here */
  if (L.drawn.length && !(L.ar && L.ar.K && L.ar.K.T)) {
    const near_ = Math.round(0.25 * here.s), fit = Trace.fitScore(P, here, L.drawn, tau, near_);
    if (fit.on < 0.6) {
      const better = L.ar ? regain(P, here, tau) : Trace.refine(P, here, L.drawn, tau, [], 45);
      if (Trace.fitScore(P, better, L.drawn, tau, near_).on > 0.8) { L.T = L.T0 = out(better); if (L.lost > 5) toast(""); L.lost = 0; return; }
      if (++L.lost > 5) { L.found = false; toast(T`Phone or paper moved? Tap Realign.`, false, true); }
    } else {
      if (L.lost > 5) toast("");
      L.lost = 0; L.found = true;
      /* small touch-ups, always from the last good line-up so that they cannot add up */
      const a = L.plan.anchor, good = into(L.T0);
      here = Trace.refine(P, good, L.drawn, tau, [a.a.p, a.b.p].map(p => [p, good.map(p)]));
      L.T = out(here);
      if (slid(P, here, tau)) { L.T = L.T0 = out(here = L.shifted); L.clean = null; L.seen = null; L.ok = 0; return; }
    }
  }
  if (!checkable(s)) return;
  const got = Trace.seen(P, here, s, tau);
  L.seen = got;
  ui.meter.firstElementChild.style.width = Math.round(100 * got.share) + "%";
  if (!L.clean && got.share < 0.1) L.clean = P;
  if (!got.done) { L.ok = 0; return; }
  /* the hand and tools must be out of the way: the paper beside the new lines looks empty again */
  const all = before.concat(s.strokes), clear = !L.clean || Trace.disturbed(L.clean, P, Trace.besides(here, s, all)) < 0.045;
  if (!clear) {
    L.ok = 0;
    if (++L.waited === 4) toast(T`Looks drawn. Move your hand and tools away, or tap Next step.`);
    return;
  }
  if (++L.ok >= 2) {
    L.found = true; // the pencil came up under the hologram
    got.strokes.forEach(o => { if (o.need >= 4 && o.share >= o.want) L.drawn.push(o.stroke); }); // only what is really there
    known();
    L.clean = L.clean ? Trace.paper(L.clean, P) : P; // the empty paper, kept fresh as the light changes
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
  if (L.ar) L.ar.me = newHold(view());
  L.T = fit(view());
  go(0);
  if (app.advanced && !L.ar) advanced(true);
}

/* ---------- moving the hologram with the fingers ---------- */
function touching() {
  const fingers = new Map();
  const local = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  const hold = (V, list) => { const a = L.plan.anchor; L.moved = true; if (L.ar && L.ar.K && L.ar.K.T) { L.ar.K.drop(); L.ar.T = null; } L.rings = list; L.T = Trace.transform(a.a.p, a.b.p, list[0], list[1]); };
  cv.addEventListener("pointerdown", e => {
    if (!L || (L.demo && !L.ar) || (!L.demo && !L.source)) return;
    e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (err) { /* a touch still works without it */ }
    const s = local(e); alive();
    fingers.set(e.pointerId, { at: s, from: s, since: performance.now(), far: 0 });
    if (L.phase !== "place" || !L.free) return;
    if (fingers.size > 1) { L.drag = null; return; }
    const V = view(), d = L.rings.map(r => { const p = toCanvas(V, r); return Math.hypot(p[0] - s[0], p[1] - s[1]); }), i = d[0] <= d[1] ? 0 : 1;
    L.drag = { ring: d[i] < 46 ? i : -1, at: s, since: performance.now() };
  });
  cv.addEventListener("pointermove", e => {
    const f = fingers.get(e.pointerId);
    if (!L || !f) return;
    const s = local(e), was = f.at, V = view();
    f.at = s; f.far = Math.max(f.far, Math.hypot(s[0] - f.from[0], s[1] - f.from[1]));
    if (L.demo) { if (L.ar) { const o = L.ar.orbit; o.round += (s[0] - was[0]) * 0.006; o.tilt = Math.max(0.05, Math.min(1.15, o.tilt - (s[1] - was[1]) * 0.005)); o.still = true; } return; }
    if (L.phase !== "place") return;
    if (!L.free) { if (f.far > 24 && !f.told) { f.told = true; toast(T`The hologram is locked. Tap Move to move it.`, false, false, 2500); } return; }
    const on = L.rings.map(r => toCanvas(V, r)), back = list => hold(V, list.map(p => toFrame(V, p)));
    const old = toFrame(V, was), now_ = toFrame(V, s);
    if (fingers.size > 1) { // two fingers: move, turn and resize the whole hologram
      const far = [...fingers.entries()].find(([id]) => id !== e.pointerId)[1].at, other = toFrame(V, far);
      const a = [old[0] - other[0], old[1] - other[1]], b = [now_[0] - other[0], now_[1] - other[1]], n = a[0] * a[0] + a[1] * a[1];
      if (Math.hypot(was[0] - far[0], was[1] - far[1]) < 20 || Math.hypot(s[0] - far[0], s[1] - far[1]) < 20 || !n) return;
      const re = (b[0] * a[0] + b[1] * a[1]) / n, im = (b[1] * a[0] - b[0] * a[1]) / n;
      return hold(V, L.rings.map(p => { const c = [p[0] - other[0], p[1] - other[1]]; return [other[0] + re * c[0] - im * c[1], other[1] + re * c[1] + im * c[0]]; }));
    }
    const d = L.drag;
    if (!d) return;
    const now = performance.now(), dx = s[0] - was[0], dy = s[1] - was[1];
    if (d.ring < 0) { if (f.far > 8) hold(V, L.rings.map(p => [p[0] + now_[0] - old[0], p[1] + now_[1] - old[1]])); return; }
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
    if (L.ar && L.phase === "place" && L.free && f.far > 8 && !fingers.size) L.ar.settle = true; // the hologram was moved: from here on it stays where it is
    L.drag = null;
    const now = performance.now();
    if (e.type !== "pointerup" || fingers.size || f.far >= 12 || now - f.since >= 400) return;
    const two = app.doubleTap(), last = L.tapped;
    if (two && last && now - last.at < 450 && Math.hypot(f.at[0] - last.p[0], f.at[1] - last.p[1]) < 60) { L.tapped = null; clearTimeout(focusing); return rescan(f.at); }
    L.tapped = { at: now, p: f.at };
    /* a single tap sharpens the picture there; with two taps in use, it waits to see whether a second one follows */
    if (L.phase !== "place") return;
    const lesson = L, spot = f.at;
    clearTimeout(focusing);
    if (two) focusing = setTimeout(() => { if (L === lesson && L.phase === "place") focusAt(view(), spot); }, 470);
    else focusAt(view(), spot);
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
  const f = [(p[0] - V.ox) / V.k, (p[1] - V.oy) / V.k];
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

/* ---------- Advanced 3D: the hologram stands on the paper while the phone moves ---------- */
let solidView = null, sensing = false, turns = []; // the last second of the motion sensor
function feel(e) {
  if (e.alpha === null && e.beta === null) return;
  const angle = screen.orientation && screen.orientation.angle !== undefined ? screen.orientation.angle : +g.orientation || 0, now = performance.now();
  turns.push({ t: Math.abs(now - e.timeStamp) < 200 ? e.timeStamp : now, angles: [e.alpha || 0, e.beta || 0, e.gamma || 0, angle] });
  if (turns.length > 80) turns.splice(0, 20);
}
function sense() {
  if (sensing || !g.DeviceOrientationEvent) return;
  sensing = true;
  g.addEventListener("deviceorientation", feel); // stays silent where it is not allowed
  if (DeviceOrientationEvent.requestPermission) try { DeviceOrientationEvent.requestPermission().then(a => { if (a !== "granted") again(); }, again); } catch (e) { again(); }
}
const again = () => { sensing = false; }; // asked once more at the next tap on Advanced 3D
/* its two parts are only fetched when they are first wanted */
const parts = {};
const part = src => parts[src] || (parts[src] = new Promise((ok, no) => { const s = make("script", { src }); s.onload = ok; s.onerror = () => { s.remove(); delete parts[src]; no(new Error(src)); }; document.head.append(s); }));
const tools = () => part("js/find.js").then(() => part("js/hold.js")); // hold.js needs find.js to be there
const newHold = V => { const me = g.Track.follower([Math.round(V.fw), Math.round(V.fh)], 0.78 * Math.max(V.fw, V.fh)); me.begin(null); return me; };
async function advanced(on) {
  const lesson = L;
  L.advanced = on;
  ui.advanced.setAttribute("aria-pressed", on);
  if (!on) { if (L.ar) letGo(); return; }
  sense();
  try {
    await tools();
    await Promise.all([part("js/track.js"), part("js/hologram3d.js")]);
    if (L !== lesson || !L.advanced || L.ar) return;
    if (!solidView) {
      const c = make("canvas");
      solidView = g.Hologram3D(c, () => { solidView = null; c.remove(); if (L && L.ar) { letGo(); L.advanced = false; ui.advanced.setAttribute("aria-pressed", false); } });
      if (!solidView) throw new Error("no webgl");
      ui.solid.replaceChildren(c);
    }
  } catch (e) {
    if (L !== lesson) return;
    L.advanced = false; ui.advanced.setAttribute("aria-pressed", false);
    return toast(T`This device cannot show the 3D hologram.`, false, false, 4000);
  }
  const V = view(), was = L.source && places(V);
  L.ar = { me: newHold(V), orbit: { round: -0.35, tilt: 0.72, still: false }, fresh: false, seen: -1, wanted: false, settle: false, area: null, saver: 0, since: performance.now(), trouble: "", told: 0, given: 0, missed: 0, judged: performance.now(), drawn: 0, busy: 0, calm: 0 };
  save(modest() ? 1 : 0);
  if (g.Hold && !L.demo) { L.ar.K = g.Hold.keeper(L.ar.me, ask); L.ar.K.around(L.box); L.ar.T = null; L.ar.K.figure(figureStrokes()); known(); }
  root.classList.add("solid");
  if (L.demo) { L.T = fit(V); return; }
  if (video.requestVideoFrameCallback) nextFrame();
  follow();
  moveTo(V, was);
  toast(T`Draw the first lines. The hologram then sits on your own drawing by itself.`, false, false, 5000);
}
/* hold on to the paper as it is seen now. The hologram stays where it is on the screen, or goes to the middle of the
   free part if it has left the screen */
function afresh(V, atOnce) {
  const A = L.ar, was = places(V), on = was.every(p => p[0] > 10 && p[1] > 10 && p[0] < V.W - 10 && p[1] < V.H - 10) && Math.hypot(was[0][0] - was[1][0], was[0][1] - was[1][1]) > 40;
  A.me = newHold(V); A.fine = A.since = performance.now(); A.trouble = ""; A.area = null; A.fed = 0;
  if (A.K) { A.K.swap(A.me); A.T = null; }
  if (atOnce) A.since -= 700;
  toast(""); cv.style.opacity = "";
  if (on) moveTo(V, was); else { L.moved = false; L.clean = null; L.small = null; L.seen = null; setT(fit(V)); L.T0 = L.T; }
}
const places = V => { const a = L.plan.anchor; return [a.a.p, a.b.p].map(p => toCanvas(V, L.T.map(p))); };
/* the hologram stays where it is seen while the way of measuring changes */
function moveTo(V, seen) {
  const a = L.plan.anchor, r = seen.map(p => toFrame(V, p));
  setT(Trace.transform(a.a.p, a.b.p, r[0], r[1]));
  L.T0 = L.T; L.clean = null; L.small = null; L.lost = 0; L.seen = null;
  setArea(L.T);
}
/* from now on the hologram belongs to the paper just as it is seen now, even when the lie of the paper is learnt better later */
function settle(V) {
  const me = L.ar.me, seen = places(V), b = L.box, mid = me.lift(L.T.map([(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2]));
  me.focus = { at: [mid[0], mid[1]], wide: Math.max(90, Math.min(320, 0.62 * Math.max(b.x1 - b.x0, b.y1 - b.y0) * L.T.s)) };
  me.pin(); moveTo(V, seen);
}
/* for fixing it: the newest picture, and the hologram settled on it; whatever there is to hold on to, it works */
function hold() {
  if (!sizeOf(L.source)[0]) return false;
  const V = view();
  follow();
  if (L.ar.me.state !== "held") { afresh(V, true); follow(); }
  settle(V);
  return true;
}
function letGo() {
  const V = view(), was = L.source && places(V);
  L.ar = null; solidView && solidView.forget();
  root.classList.remove("solid"); root.classList.toggle("lite", modest()); cv.style.opacity = "";
  toast("");
  if (L.demo) L.T = fit(V); else if (was) moveTo(V, was);
}
function nextFrame() {
  const lesson = L.ar;
  video.requestVideoFrameCallback((now, about) => { if (!L || L.ar !== lesson) return; if (lesson.fresh) lesson.missed++; lesson.fresh = true; lesson.given++; lesson.taken = about.captureTime; nextFrame(); });
}
/* The camera picture in grey and smaller, for finding the camera's place. It can be read through the graphics chip or in the
   plain way; the first pictures are read both ways, to see that they are the same and which of the two this phone does faster */
const DOTS = 288, way = { left: 5, quick: [], plain: [] }; // how many across
function copy() {
  const [w, h] = sizeOfFrame(), k = DOTS / Math.min(w, h), W = Math.round(w * k), H = Math.round(h * k), out = {};
  const time = (name, read) => { const from = performance.now(); out[name] = read(); way[name].push(performance.now() - from); };
  if (solidView.quick) time("quick", () => solidView.copy(W, H, k, w, h));
  if (!solidView.quick || way.left) time("plain", () => {
    if (small.width !== W || small.height !== H) { small.width = W; small.height = H; }
    sc.imageSmoothingQuality = "medium"; sc.drawImage(L.source, 0, 0, w * k, h * k);
    return Trace.grey(sc.getImageData(0, 0, W, H).data, W, H, true).d;
  });
  if (out.quick && out.plain) {
    let off = 0; for (let i = 7; i < W * H; i += 11) off += Math.abs(out.quick[i] - out.plain[i]);
    const best = n => Math.min(...way[n]);
    if (off * 11 / (W * H) > 9 || (!--way.left && best("quick") > best("plain") + 3)) solidView.quick = false;
  }
  return [out.quick && solidView.quick ? out.quick : out.plain || out.quick, W, H];
}
/* one new camera picture: where was the camera? */
function follow() {
  const A = L.ar, me = A.me, now = performance.now();
  if (!sizeOf(L.source)[0]) return;
  solidView.film(L.source);
  /* when it was taken: some browsers say so, else it is a little while ago. js/track.js finds out what is left of the difference */
  const t = A.taken && now - A.taken < 300 && now >= A.taken ? A.taken : now - 55;
  for (const s of turns) if (s.t > (A.fed || 0)) { A.fed = s.t; me.feel(s.t, g.Track.cameraFromAngles(...s.angles)); }
  if (me.state === "new" && !me.turnAt(t) && g.DeviceOrientationEvent && now - A.since < 700) return; // the sensor is about to say how the table lies
  const V = view(), fresh = me.state === "new" && places(V);
  me.step(...copy(), t);
  if (fresh || A.settle) { A.settle = false; if (me.state === "held") { if (fresh) moveTo(V, fresh); settle(V); } } // it takes hold: the hologram stays where it is seen
  const K = A.K;
  if (!K || L.demo) return;
  K.now = t;
  if (K.T) K.after(t);
  /* after a dozen looks with no drawing to be seen, the looking slows down, to spare the phone */
  else if (L.phase === "place" && !L.moved && !L.drag && now > L.seekFrom && me.state === "held" && t - (K.sent || 0) > (K.tries > 12 ? 900 : 0)) { if (K.lone) seekTriangle(); else K.seek(t, { fresh: true }); }
  if (K.T && K.T !== A.T) taken();
}
/* ---------- sparing the phone ---------- */
/* few cores, little memory: such a phone starts one step down */
const modest = () => (navigator.deviceMemory || 8) <= 3 || (navigator.hardwareConcurrency || 8) <= 4;
function save(level) {
  L.ar.saver = level;
  root.classList.toggle("lite", level > 0); // blurred glass over a moving picture costs a small phone the most
}
/* Every two seconds: did the work of each picture fit well inside its time? If not, everything gets a step lighter, at
   once; a phone that grows hot slows down by itself, and is relieved in the same way. A step back up is only tried after
   a long calm, and never again if it did not hold */
function spare(now, took) {
  const A = L.ar;
  if (!L.demo && A.me.state !== "held") { A.busy = A.drawn = A.given = A.missed = 0; A.judged = now; return; } // looking for the paper is dearer, and soon over
  A.busy += took; A.drawn++;
  if (now - A.judged < 2000) return;
  const each = A.busy / Math.max(1, A.drawn), rate = 1000 * A.drawn / (now - A.judged), missed = A.given ? A.missed / A.given : 0, slow = each > 17 || missed > 0.3 || (L.demo && rate < 22);
  A.each = each; A.rate = rate;
  A.calm = slow || each > 8 ? 0 : A.calm + 1;
  if (slow && A.saver < 2) { if (A.raised) A.fixed = true; save(A.saver + 1); }
  else if (A.calm >= 10 && A.saver && !A.fixed) { A.raised = true; A.calm = 0; save(A.saver - 1); }
  A.busy = A.drawn = A.given = A.missed = 0; A.judged = now;
  /* the least there can be is still too much: back to the plain hologram, which costs next to nothing */
  A.struggle = A.saver === 2 && (each > 45 || rate < 9) ? (A.struggle || 0) + 1 : 0;
  if (A.struggle >= 3) {
    app.setAdvanced(false); advanced(false);
    toast(T`This phone is too slow for Advanced 3D, so the normal hologram is shown.`, false, false, 6000);
  }
}
/* before each picture on the screen */
function keepHold(V, now) {
  const A = L.ar, me = A.me;
  if (L.demo) { // no camera: the eye goes round a sheet of paper, or follows the finger
    const o = A.orbit, mid = L.T.map([(L.box.x0 + L.box.x1) / 2, (L.box.y0 + L.box.y1) / 2]);
    if (!o.still) o.round = -0.35 + 0.3 * Math.sin((now - A.since) / 3800);
    const R = g.Track.mul(g.Track.spin([-o.tilt, 0, 0]), g.Track.spin([0, 0, o.round])), c = g.Track.turn(R, [mid[0], mid[1], 0]), at = [mid[0] - me.cx, mid[1] - me.cy, me.F], far = 1.12;
    me.pose = { R, t: [far * at[0] - c[0], far * at[1] - c[1], far * at[2] - c[2]] };
    return;
  }
  if (!video.requestVideoFrameCallback) { A.fresh = video.currentTime !== A.seen; A.seen = video.currentTime; }
  if (A.fresh && now >= (A.next || 0)) {
    A.fresh = false;
    const from = performance.now();
    follow();
    if (A.wanted && me.state === "held" && !me.weak && me.moved < 6 && L.phase === "trace") { A.wanted = false; if (!A.area) setArea(L.T); look(true); if (!L || !L.ar) return; }
    A.next = now + [0.3, 0.8, 1.6][A.saver] * (performance.now() - from); // the processor always gets time to rest, and to cool
  }
  /* until the drawing is found the hologram stays in the middle of the screen: it is not stuck to whatever lies below */
  if (A.K && !A.K.T && L.phase === "place" && !L.moved && !L.drag && me.state === "held") { setT(fit(V, lettering())); L.T0 = L.T; } // swinging round with the words
  /* say what is missing, but not at the first stumble */
  const held = A.K && A.K.T;
  const trouble = me.state === "lost" || (held && me.astray >= 8) ? "lost" : me.weak ? "weak" : "";
  if (!trouble) A.fine = now;
  /* nothing has been fixed on the paper yet, or it is about to be fixed anew: then there is nothing to look for, it just begins again */
  if (trouble === "lost" && L.phase === "place" && now - (A.fine || A.since) > 900) { afresh(V); return; }
  let shown = trouble && now - (A.fine || A.since) > (trouble === "lost" ? 700 : 2500) ? trouble : "";
  if (shown === "weak") { if (!A.told) A.told = now; if (now - A.told > 5000) shown = ""; } // said once: the motion sensor carries it meanwhile
  if (shown !== A.trouble) {
    /* a drawing out of sight is not one the hologram is on; seen again, the hologram is back where the drawing holds it */
    if (shown === "lost") { A.had = L.found; L.found = false; L.seen = null; ui.meter.firstElementChild.style.width = "0"; }
    else if (A.trouble === "lost") { if (A.had) L.found = true; if (A.T && L.phase !== "place") L.T = L.T0 = A.T; }
    A.trouble = shown;
    toast(shown === "lost" ? (held ? T`Looking for your drawing…` : T`Point the camera at your paper again.`) : shown ? T`Too little to hold on to. Keep the edges of the paper or some print in view.` : "", false, true);
  }
  cv.style.opacity = shown === "lost" ? 0.25 : "";
}
/* the lines and the instruments, standing on the paper */
function solid(V, Tm, { cur, past, again, t, now }) {
  const A = L.ar, lost = A.trouble === "lost", line = (k, to = 1) => { const n = k.k === "line" ? (A.me.bend || (A.K && A.K.bend.any) ? 16 : 6) : 40; return Array.from({ length: n + 1 }, (_, i) => warp(Trace.at(k, to * i / n).p)); };
  const back = L.demo ? Object.assign([0.13, 0.15, 0.2], { plain: true }) : [0, 0, 0];
  solidView.draw(V, A.me, Tm, back, kit => {
    const CYAN = kit.hex("#12c3ff"), DEEP = kit.hex("#009fe0"), GOLD = kit.hex("#ffc94d"), PALE = kit.hex("#bfe6ff"), INK = kit.hex("#3d3d44"), GREEN = kit.hex("#18c47a");
    if (L.demo) { // the sheet of paper itself
      const c = corners(1.5), sheet_ = z => c.map(p => [p[0], p[1], z]);
      kit.ribbon([[(c[0][0] + c[3][0]) / 2, (c[0][1] + c[3][1]) / 2], [(c[1][0] + c[2][0]) / 2, (c[1][1] + c[2][1]) / 2]], c[2][1] - c[1][1], kit.hex(PAPER), 1, false, sheet_(0)[0][2]);
      past.forEach(s => s.strokes.forEach(k => kit.ribbon(line(k), 0.05, INK, 1)));
    }
    if (lost) return;
    past.forEach(s => s.strokes.forEach(k => { if (!L.demo) kit.ribbon(line(k), again ? 0.09 : 0.05, again ? CYAN : PALE, again ? 0.85 : 0.4); }));
    const rise = Math.min(1, (now - L.since) / 700);
    L.play.seq.forEach((q, j) => {
      if (!q.stroke) return;
      const f = done(q, t), all = line(q.stroke);
      kit.ribbon(all, 0.13, DEEP, 0.42); kit.veil(all, 0.35 * rise, CYAN, 0.16);
      if (L.demo) L.far[j] = Math.max(L.far[j] || 0, f);
      if (L.demo && L.far[j] > 0) kit.ribbon(line(q.stroke, L.far[j]), 0.05, INK, 1);
      if (f > 0) { const drawn = line(q.stroke, f); kit.ribbon(drawn, 0.42, CYAN, 0.4, true); kit.ribbon(drawn, 0.075, CYAN, 1); kit.veil(drawn, 0.95, CYAN, 0.42); }
    });
    if (L.seen) L.seen.strokes.forEach(o => o.stroke.samples.forEach((q, j) => { if (o.marks[j] && q.fresh) kit.disc(warp(q.p), 0.055, GREEN, 1, 0.02); }));
    past.concat(cur).forEach(s => s.points.forEach(q => {
      const here = cur.includes(s), beat = here ? 0.04 * Math.sin(now / 260) : 0;
      const at_ = warp(q.p);
      kit.disc(at_, here ? 0.24 + beat : 0.13, here ? GOLD : PALE, here ? 0.95 : 0.7, 0.014, here ? 0.17 + beat : 0.08);
      if (here) { kit.ball([at_[0], at_[1], 0.1], 0.085, GOLD); }
    }));
    const xy = p => warp([p.x, p.y]);
    act({
      protractor: (e, time) => kit.protractor(app.lendTo, xy(e.v), e.a0, e.deg, e.sign, time, e.d),
      ruler: (e, time) => { const a = Math.max(0, Math.min(1, time / 0.4, (e.d - time) / 0.4)); kit.ruler(app.lendTo, xy(e.p), xy(e.q), e.value, L.plan.centre, a); if (!e.plain) kit.pointer(xy(e.q), a); },
      pencil: kit.pencil,
      compass: e => kit.compass(xy(e.c), e.r, e.a, e.o)
    }, L.play, t, warp, 0);
  }, A.saver);
}

/* ---------- opening and closing ---------- */
const stopCamera = stream => stream.getTracks().forEach(t => t.stop());
function failed(message) {
  panel("fail");
  ui.chip.textContent = T`Hologram draw-along`;
  ui.text.textContent = message;
  cv.width = cv.height = 0;
}
/* the screen stays on while someone is at work, and may go dark after four quiet minutes: a forgotten phone must not run hot */
const alive = () => { if (L) L.active = Date.now(); };
function stayAwake() {
  if (!L || !navigator.wakeLock || document.hidden) return;
  const needed = Date.now() - L.active < 240000;
  if (wake && wake.released) wake = null;
  if (!needed && wake) { wake.release().catch(() => {}); wake = null; }
  if (needed && !wake && !L.asking) {
    const lesson = L; L.asking = true;
    navigator.wakeLock.request("screen").then(w => { lesson.asking = false; if (L === lesson) wake = w; else w.release(); }).catch(() => { /* tried again with the next step */ setTimeout(() => { lesson.asking = false; }, 30000); });
  }
}
/* called from the button's own tap: the camera, the voice and the chime all need that.
   `hooks` are the app's figure (scene), instruments (lend, look), voice and choice of Advanced 3D; closed() is told at the end */
async function open(hooks) {
  if (L) return;
  app = hooks;
  app.lendTo = (ctx, o, use) => app.lend(ctx, Object.assign({ look: app.look }, o), use);
  if (!root) build();
  words(); voiceButton();
  try { audio = audio || new (g.AudioContext || g.webkitAudioContext)(); audio.resume(); } catch (e) { /* no chime */ }
  try { if (app.voiceOn() && g.speechSynthesis) g.speechSynthesis.speak(new SpeechSynthesisUtterance("")); } catch (e) { /* no voice */ }
  if (app.advanced) sense(); // iPhones ask about the motion sensor, and only straight after a tap
  const plan = Trace.plan(app.scene);
  const all = plan.steps.flatMap(s => s.strokes.flatMap(k => Array.from({ length: 13 }, (_, i) => Trace.at(k, i / 12).p)).concat(s.points.map(q => q.p))), xs = all.map(p => p[0]), ys = all.map(p => p[1]);
  const box = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  const lesson = L = { plan, box, source: null, demo: false, i: 0, drawn: [], far: [], lost: 0, since: performance.now(), T: null, rings: null, moved: false, back: null, covered: [], seekFrom: 0, free: false, advanced: false, ar: null, found: false, base: null, view: 0, blank: 0 };
  tools().catch(() => {}); // for finding the drawing; without it the hologram is placed by hand
  alive();
  root.hidden = false; root.classList.toggle("lite", modest()); turned();
  bare(false); ui.solid.style.cssText = ui.solid.dataset.css = "";
  document.body.classList.add("holo-on");
  if (touch()) g.FullScreen.enter(root, close); // the back gesture closes it
  toast("");
  clearInterval(timer); timer = setInterval(() => { watch(); stayAwake(); }, 420);
  cancelAnimationFrame(frame); frame = requestAnimationFrame(render);
  if (!plan.anchor) { failed(T`This figure has too little to line the camera up with.`); ui.preview.hidden = true; return; }
  ui.preview.hidden = false;
  panel("wait");
  ui.chip.textContent = T`Hologram draw-along`;
  ui.text.textContent = T`Allow the camera to continue.` + " " + T`The camera picture stays on your device. Nothing is recorded or sent.`;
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
  if (app.advanced) advanced(true);
  else toast([T`Rest your phone flat above the paper, high enough to draw under it.`, ...(lens.focus.includes("single-shot") ? [T`Tap the paper if it looks blurry.`] : [])].join(" "), false, false, 6000);
}
function close() {
  if (!L) return;
  clearInterval(timer); cancelAnimationFrame(frame);
  clearTimeout(lens.timer); lens.track = null;
  if (video.srcObject) { stopCamera(video.srcObject); video.srcObject = null; }
  if (wake) { wake.release().catch(() => {}); wake = null; }
  if (L.ar) letGo();
  forgetFinder(); seeking = false; clearTimeout(focusing);
  if (settled) settled();
  L = null;
  app.hush();
  root.hidden = true;
  document.body.classList.remove("holo-on");
  if (touch()) g.FullScreen.leave(root);
  app.closed();
}
g.Hologram = { open, close, state: () => L };
})(this);
