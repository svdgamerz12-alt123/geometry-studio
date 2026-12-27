/* Keeps hold of the paper while the phone moves about above it, free of any screen code.
   Many small landmarks are remembered: corners, ruled lines, print, the edge of the page, the grain of the table. Each is
   a little patch of a picture with a place of its own in space, height included, so a page may be curved and the table may
   lie lower. For every new picture the phone's motion sensor gives the first guess, every landmark is looked for where it
   should be, and the camera's place follows from all of them together. Those that disagree (a hand, a shadow, a tool) are
   left out. Lost, it recognises one of the remembered views and goes on from there.

   From time to time all remembered views and landmarks are set right together, so that small errors do not add up. Once the
   hologram is fixed, the shape of the page under it is learnt as well: a book's page is curved, and what is drawn on it bends with it.

   The surest hold is the student's own page: the lines on it, pencil and print alike, are remembered as well (`ink`), each with the way
   it runs. A thick book or a hand near the paper moves differently as the phone does, and is told apart by that; where the lines of
   the page and other things disagree, the page is right.

   Places are measured in pixels of the first picture: x to the right, y down, z away from the camera, the paper at about
   z = 0. A pose { R, t } takes a place to the camera: c = R p + t, seen at F c.x / c.z + cx. */
(function (g) {
"use strict";
const Find = typeof module === "object" && module.exports ? require("./find.js") : g.Find;
const mul = (a, b) => { const o = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return o; };
const turn = (a, v) => [a[0] * v[0] + a[1] * v[1] + a[2] * v[2], a[3] * v[0] + a[4] * v[1] + a[5] * v[2], a[6] * v[0] + a[7] * v[1] + a[8] * v[2]];
const flip = a => [a[0], a[3], a[6], a[1], a[4], a[7], a[2], a[5], a[8]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = v => { const d = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / d, v[1] / d, v[2] / d]; };
const ONE = [1, 0, 0, 0, 1, 0, 0, 0, 1];
/* the turn about w by as many radians as w is long, and back */
function spin(w) {
  const a = Math.hypot(w[0], w[1], w[2]);
  if (a < 1e-12) return ONE.slice();
  const [x, y, z] = [w[0] / a, w[1] / a, w[2] / a], c = Math.cos(a), s = Math.sin(a), k = 1 - c;
  return [c + x * x * k, x * y * k - z * s, x * z * k + y * s, y * x * k + z * s, c + y * y * k, y * z * k - x * s, z * x * k - y * s, z * y * k + x * s, c + z * z * k];
}
const angleOf = R => Math.acos(Math.max(-1, Math.min(1, (R[0] + R[4] + R[8] - 1) / 2)));
function twist(R) { const a = angleOf(R), k = a < 1e-6 ? 0.5 : a / (2 * Math.sin(a)); return [k * (R[7] - R[5]), k * (R[2] - R[6]), k * (R[3] - R[1])]; }
/* rounding must not stretch a turn as it is multiplied again and again */
function square(R) { const x = unit([R[0], R[1], R[2]]), z = unit(cross(x, [R[3], R[4], R[5]])), y = cross(z, x); return [...x, ...y, ...z]; }
const between = (a, b, k) => square(mul(spin(twist(mul(b, flip(a))).map(v => v * k)), a));

/* ---------- the motion sensor ---------- */
/* DeviceOrientation's three angles (degrees) and the turn of the screen, as the turn from the world (z up) to
   the camera behind the screen (x right, y down, z into the scene) */
function cameraFromAngles(alpha, beta, gamma, screen) {
  const r = Math.PI / 180, ca = Math.cos(alpha * r), sa = Math.sin(alpha * r), cb = Math.cos(beta * r), sb = Math.sin(beta * r), cg = Math.cos(gamma * r), sg = Math.sin(gamma * r);
  const device = [ca * cg - sa * sb * sg, -cb * sa, cg * sa * sb + ca * sg, cg * sa + ca * sb * sg, ca * cb, sa * sg - ca * cg * sb, -cb * sg, sb, cb * cg];
  const o = -(screen || 0) * r, onScreen = mul(device, [Math.cos(o), -Math.sin(o), 0, Math.sin(o), Math.cos(o), 0, 0, 0, 1]);
  return mul([1, 0, 0, 0, -1, 0, 0, 0, -1], flip(onScreen));
}

/* ---------- pictures ---------- */
/* a picture and ever smaller copies of it, with the strength of the grain in each */
function pyramid(grey, w, h, into) {
  const out = into && into.length && into[0].w === w && into[0].h === h ? into : [];
  if (!out.length) for (let l = 0, a = w, b = h; l < 4; l++, a >>= 1, b >>= 1) out.push({ w: a, h: b, d: new Uint8Array(a * b), grain: 1 });
  out[0].d.set(grey);
  for (let l = 1; l < 4; l++) {
    const A = out[l - 1], B = out[l], a = A.d, b = B.d, W = A.w;
    for (let y = 0, o = 0; y < B.h; y++) for (let x = 0, i = 2 * y * W; x < B.w; x++, i += 2, o++) b[o] = (a[i] + a[i + 1] + a[i + W] + a[i + W + 1] + 2) >> 2;
  }
  out.forEach(grainOf);
  return out;
}
const bins = new Uint32Array(128);
function grainOf(L) {
  bins.fill(0);
  let n = 0; const d = L.d, w = L.w, step = Math.max(1, Math.round(L.w * L.h / 5000));
  for (let i = w + 1; i < d.length - w - 1; i += step) { const v = Math.abs(2 * d[i] - d[i - 1] - d[i + 1]); bins[v > 127 ? 127 : v]++; n++; }
  let half = n * 0.4, v = 0; while (half > bins[v]) half -= bins[v++];
  L.grain = Math.max(0.5, (v + half / Math.max(1, bins[v])) / (0.524 * 2.449)); // 40 in a hundred lie below 0.524 sigma
}

/* a small symmetric system of equations, by Cholesky; H is N x N, row by row */
const chol = new Float64Array(64), mid = new Float64Array(8);
function solve(H, b, n, N, x) {
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
    let s = H[i * N + j];
    for (let k = 0; k < j; k++) s -= chol[i * 8 + k] * chol[j * 8 + k];
    if (i === j) { if (!(s > 1e-12)) return false; chol[i * 8 + i] = Math.sqrt(s); } else chol[i * 8 + j] = s / chol[j * 8 + j];
  }
  for (let i = 0; i < n; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= chol[i * 8 + k] * mid[k]; mid[i] = s / chol[i * 8 + i]; }
  for (let i = n - 1; i >= 0; i--) { let s = mid[i]; for (let k = i + 1; k < n; k++) s -= chol[k * 8 + i] * x[k]; x[i] = s / chol[i * 8 + i]; }
  return true;
}

/* the same for a large one; H is spoilt on the way */
function solveBig(H, b, n, x) {
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
    let s = H[i * n + j]; const a = i * n, c = j * n;
    for (let k = 0; k < j; k++) s -= H[a + k] * H[c + k];
    if (i === j) { if (!(s > 1e-9)) return false; H[a + i] = Math.sqrt(s); } else H[a + j] = s / H[c + j];
  }
  for (let i = 0; i < n; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= H[i * n + k] * x[k]; x[i] = s / H[i * n + i]; }
  for (let i = n - 1; i >= 0; i--) { let s = x[i]; for (let k = i + 1; k < n; k++) s -= H[k * n + i] * x[k]; x[i] = s / H[i * n + i]; }
  return true;
}

/* the heights of a curved page: a smooth surface of fifteen terms round its middle; far out it goes on evenly */
const N_ = 15, terms = new Float64Array(N_);
function wave(X, Y) {
  const q = Math.max(-1.5, Math.min(1.5, X)), r = Math.max(-1.5, Math.min(1.5, Y)), a = q * q, b = r * r, T = terms;
  T[0] = X; T[1] = Y; T[2] = 1; T[3] = a; T[4] = q * r; T[5] = b; T[6] = a * q; T[7] = a * r; T[8] = q * b; T[9] = b * r; T[10] = a * a; T[11] = a * q * r; T[12] = a * b; T[13] = q * r * b; T[14] = b * b;
  return T;
}
function rise(B, C, x, y) { const T = wave((x - B.x0) / B.wide, (y - B.y0) / B.wide); let z = 0; for (let i = 0; i < N_; i++) z += C[i] * T[i]; return z; }
/* its mean height, and how far each term is likely to go (parts of the width) */
const MEAN = [0, 0, 1, 1 / 3, 0, 1 / 3, 0, 0, 0, 0, 1 / 5, 0, 1 / 9, 0, 1 / 5], LIKELY = [0.07, 0.07, 0, 0.12, 0.05, 0.12, 0.08, 0.04, 0.04, 0.08, 0.07, 0.02, 0.03, 0.02, 0.07];

/* ---------- the follower ---------- */
/* size: the frame that places are given in, [w, h]; F: the camera's focal length in the same pixels */
function follower(size, F) {
  const cx = size[0] / 2 - 0.5, cy = size[1] / 2 - 0.5, FAR = F;
  const self = { size, F, cx, cy, pose: null, state: "new", quality: 0, doubt: 99, weak: false, blind: false, inkOn: 0, inkSeen: 0, astray: 0, keys: [], marks: [], ground: [0, 0, 0], focus: null, lag: 0, bend: null };
  let k0 = 0.5, f = F, ox = 0, oy = 0; // of the copy that is measured in
  let cur = null, prev = null, before = null, bad = 0, idle = 0, busy = 0, rest = 0, thirst = 0, tried = 0, clock = 0, Q = null, turns = [], lagErr = null;

  /* ---- places ---- */
  /* The paper: a level patch at first. Once the hologram is fixed (pin), it may be curved, as an open book is: its height is
     then a smooth surface round the middle of the figure, C[0] X + C[1] Y + C[2] + C[3] X^2 + ..., and a place of the paper
     is named by where it was seen from the view the hologram was fixed in, on the flat patch of that moment (`base`) */
  let bend = null;
  const plane = (x, y) => self.ground[0] * x + self.ground[1] * y + self.ground[2];
  const height = (x, y) => bend ? rise(bend, bend.C, x, y) : plane(x, y);
  /* where the straight line from o along d meets the paper, on from l; null if it does not */
  function meet(o, d, C) {
    if (!bend) { const [a, b, c] = self.ground, down = d[2] - a * d[0] - b * d[1], l = (a * o[0] + b * o[1] + c - o[2]) / down; return down > 0.05 && l > 0 && l < 6 * FAR ? l : null; }
    const [a, b, c] = self.ground, down = d[2] - a * d[0] - b * d[1]; if (!(down > 0.05)) return null;
    let l = (a * o[0] + b * o[1] + c - o[2]) / down;
    for (let i = 0; i < 3; i++) l += (rise(bend, C || bend.C, o[0] + l * d[0], o[1] + l * d[1]) - o[2] - l * d[2]) / down;
    return l > 0 && l < 6 * FAR ? l : null;
  }
  /* the place of the paper called p, in space; h: height above the paper is negative, as z points away from the camera */
  function lift(p, h = 0) {
    if (!bend) return [p[0], p[1], plane(p[0], p[1]) + h];
    const o = bend.eye, [a, b, c] = bend.base, d = [p[0] - o[0], p[1] - o[1], a * p[0] + b * p[1] + c - o[2]], l = meet(o, d) || 1;
    return [o[0] + l * d[0], o[1] + l * d[1], o[2] + l * d[2] + h];
  }
  const project = (p, h = 0, pose = self.pose) => {
    const { R, t } = pose, q = lift(p, h), Z = Math.max(1, R[6] * q[0] + R[7] * q[1] + R[8] * q[2] + t[2]);
    return [self.F * (R[0] * q[0] + R[1] * q[1] + R[2] * q[2] + t[0]) / Z + cx, self.F * (R[3] * q[0] + R[4] * q[1] + R[5] * q[2] + t[1]) / Z + cy];
  };
  /* where the ray through a place of the frame meets the paper; null above the horizon */
  const unproject = (q, pose = self.pose) => {
    const o = camOf(pose), d = turn(flip(pose.R), [(q[0] - cx) / self.F, (q[1] - cy) / self.F, 1]), l = meet(o, d); if (l === null) return null;
    const p = [o[0] + l * d[0], o[1] + l * d[1], o[2] + l * d[2]]; if (!bend) return [p[0], p[1]];
    const e = bend.eye, [a, b, c] = bend.base, v = [p[0] - e[0], p[1] - e[1], p[2] - e[2]], m = (a * e[0] + b * e[1] + c - e[2]) / (v[2] - a * v[0] - b * v[1]);
    return [e[0] + m * v[0], e[1] + m * v[1]];
  };
  /* The hologram is fixed to the paper as it is seen now: this view is remembered, and everything else is measured from it */
  let anchor = null;
  function pin() {
    if (!cur || self.state !== "held" || !self.focus) return;
    if (!self.keys.some(k => k.no === clock)) remember(before && before.look, false);
    anchor = self.keys[self.keys.length - 1];
    const [x0, y0] = self.focus.at, wide = self.focus.wide, C = new Float64Array(N_);
    C[0] = self.ground[0] * wide; C[1] = self.ground[1] * wide; C[2] = plane(x0, y0);
    bend = { eye: anchor.eye, base: self.ground.slice(), x0, y0, wide, C }; self.bend = bend;
    skin = null;
  }

  /* ---- the sensor ---- */
  function feel(t, R) { turns.push({ t, R }); if (turns.length > 90) turns.splice(0, 30); }
  function turnAt(t) {
    let i = turns.length - 1;
    if (i < 1 || t > turns[i].t + 120 || t < turns[0].t) return null;
    while (i > 0 && turns[i - 1].t > t) i--;
    const b = turns[i], a = turns[Math.max(0, i - 1)];
    return a === b || t >= b.t ? b.R : between(a.R, b.R, (t - a.t) / Math.max(1, b.t - a.t));
  }
  /* the sensor's clock and the camera's are not the same: the delay at which their turns agree best is learnt on the way */
  const LAGS = [-50, -40, -30, -20, -10, 0, 10, 20, 30, 40, 50, 60];
  function learnLag(t0, t1, seen) {
    if (angleOf(seen) < 0.004) return;
    lagErr = lagErr || LAGS.map(l => 1e-6 * l * l);
    LAGS.forEach((l, i) => { const a = turnAt(t0 + l), b = turnAt(t1 + l); if (a && b) lagErr[i] += 0.04 * (Math.min(0.03, angleOf(mul(flip(seen), mul(b, flip(a))))) - lagErr[i]); });
    let i = 0; lagErr.forEach((e, j) => { if (e < lagErr[i]) i = j; });
    self.lag += Math.max(-1, Math.min(1, LAGS[i] - self.lag));
  }

  /* the first pose: the middle of the frame stays where it is; `up` is the way up in the camera's own terms */
  function begin(up) {
    let R = ONE.slice();
    if (up && up[2] < -0.45) { // else the phone does not look down at a table: the paper is taken to face it
      const z = [-up[0], -up[1], -up[2]], x = unit([1 - z[0] * z[0], -z[0] * z[1], -z[0] * z[2]]), y = cross(z, x);
      R = [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]];
    }
    const c = turn(R, [cx, cy, 0]);
    self.pose = { R, t: [-c[0], -c[1], FAR - c[2]] };
    self.keys = []; self.marks = []; self.ground = [0, 0, 0]; self.state = "new"; self.weak = self.blind = false; anchor = bend = self.bend = skin = null; Q = null; bad = 0; before = null; ink = []; self.ink = ink; self.known = false; self.astray = self.inkOn = self.inkSeen = 0;
  }

  /* the first pose is known, as the student's drawing was found: the paper is the level z = 0 */
  let given = false;
  function start(pose, grey, w, h, t) { begin(null); self.pose = pose; given = true; step(grey, w, h, t); given = false; self.known = true; }

  const picture = () => ({ d: cur[0].d.slice(), w: cur[0].w, h: cur[0].h });

  /* ---- the page's own lines ---- */
  /* list: [{ p: a place of the paper, n: the direction across the line there, drawn: is it the student's drawing, not just the page }].
     Ruled paper is full of lines running one way that look the same one line further down. So every direction gets the same say, however
     many lines run that way, and the drawing itself has to be there: else the page is taken to be somewhere else */
  let ink = [];
  function hold(list) { ink = list.map(q => Object.assign({ P: null, Q: null, good: 2, bad: 0, ink: true, loose: 0, p: null }, { at: q.p, n: q.n, h: q.h || 0, drawn: !!q.drawn, w: 1 }));
    const way = q => Math.round(((Math.atan2(q.n[1], q.n[0]) / Math.PI) % 1 + 1) % 1 * 6) % 6, many = [0, 0, 0, 0, 0, 0]; for (const q of ink) many[way(q)]++;
    const mid = Math.max(4, ink.length / 6); for (const q of ink) q.w = Math.min(2, mid / many[way(q)]) * (q.drawn ? 2.5 : 1);
    self.ink = ink;
  }
  /* where they lie in space now */
  function layInk() { for (const q of ink) { q.p = lift(q.at); q.Q = lift([q.at[0] - 4 * q.n[1], q.at[1] + 4 * q.n[0]]); } }
  /* each of them is looked for across its own direction, up to `reach` dots away */
  function readInk(pose, reach) {
    const { R, t } = pose, I = cur[0], least = Math.max(2.5, 1.3 * I.grain); let seen = 0, on = 0; self.inkSeen = 0;
    for (const q of ink) {
      q.seen = false; if (count >= MAX + 220) break;
      const p = q.p, Z = R[6] * p[0] + R[7] * p[1] + R[8] * p[2] + t[2]; if (Z < 0.15 * FAR) continue;
      const u = f * (R[0] * p[0] + R[1] * p[1] + R[2] * p[2] + t[0]) / Z + ox, v = f * (R[3] * p[0] + R[4] * p[1] + R[5] * p[2] + t[1]) / Z + oy; if (u < 12 || v < 12 || u > I.w - 13 || v > I.h - 13) continue;
      const e = q.Q, Z2 = R[6] * e[0] + R[7] * e[1] + R[8] * e[2] + t[2]; let ny = f * (R[0] * e[0] + R[1] * e[1] + R[2] * e[2] + t[0]) / Z2 + ox - u, nx = -(f * (R[3] * e[0] + R[4] * e[1] + R[5] * e[2] + t[1]) / Z2 + oy - v); const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const m = Find.across(I, u, v, nx, ny, reach, Math.max(2, Math.min(4, 0.09 * self.cm * f / Z)), least); if (m < 0) continue; seen += q.w; self.inkSeen++; q.seen = true;
      let best = -1, low = 1e9; for (let i = 0; i < m; i++) { const c = Math.abs(Find.where[i]) / reach + (q.h ? 0.5 * Math.abs(Math.log(Find.how[i] / q.h)) : 0); if (c < low) { low = c; best = i; } }
      if (best < 0) continue; on += q.w;
      const w = Find.where[best], o = obs[count++]; o.m = q; o.dark = Find.how[best]; o.x = u + w * nx; o.y = v + w * ny; o.jx = o.jy = 0;
      const c = (q.good + 1) / (q.good + q.bad + 2) / (0.3 * 0.3); o.ra = c * nx * nx; o.rb = c * nx * ny; o.rc = c * ny * ny;
    }
    return on / Math.max(1, seen);
  }
  /* how well the page's lines lie on those of the picture as seen from `pose`: 0 .. 1. Only every `skip`th is asked */
  function inkValue(pose, reach, skip) {
    const { R, t } = pose, I = cur[0], least = Math.max(2.5, 1.3 * I.grain); let all = 0, on = 0;
    for (let i = 0; i < ink.length; i += skip) {
      const q = ink[i], p = q.p, Z = R[6] * p[0] + R[7] * p[1] + R[8] * p[2] + t[2]; if (Z < 0.15 * FAR) continue;
      const u = f * (R[0] * p[0] + R[1] * p[1] + R[2] * p[2] + t[0]) / Z + ox, v = f * (R[3] * p[0] + R[4] * p[1] + R[5] * p[2] + t[1]) / Z + oy; if (u < 12 || v < 12 || u > I.w - 13 || v > I.h - 13) continue;
      const e = q.Q, Z2 = R[6] * e[0] + R[7] * e[1] + R[8] * e[2] + t[2]; let ny = f * (R[0] * e[0] + R[1] * e[1] + R[2] * e[2] + t[0]) / Z2 + ox - u, nx = -(f * (R[3] * e[0] + R[4] * e[1] + R[5] * e[2] + t[1]) / Z2 + oy - v); const l = Math.hypot(nx, ny) || 1;
      const m = Find.across(I, u, v, nx / l, ny / l, reach, Math.max(2, Math.min(4, 0.09 * self.cm * f / Z)), least); if (m < 0) continue; all += q.w; if (m) { let r = 9; for (let j = 0; j < m; j++) r = Math.min(r, Math.abs(Find.where[j])); on += q.w * (1 - 0.4 * r / reach); }
    }
    return all > 12 ? on / all : 0;
  }
  /* The page as it would lie a little way off in any direction, as far as a ruling and a half: where does it fit best? */
  function sweep(pose) {
    const by = 0.3 * self.cm, top = [];
    for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const p = { R: pose.R, t: [pose.t[0] + x * by, pose.t[1] + y * by, pose.t[2]] }; top.push([inkValue(p, 3, 3), p, x, y]); }
    top.sort((a, b) => b[0] - a[0]); const out = [];
    for (const c of top) { if (out.length > 2 || c[0] < 0.7 * top[0][0]) break; if (!out.some(o => Math.abs(o[2] - c[2]) < 2 && Math.abs(o[3] - c[3]) < 2)) out.push(c); }
    return out.map(c => c[1]);
  }
  /* how far off a place of the paper p the nearest line running across n lies in the newest picture, in the paper's own measure; NaN: none within `reach` */
  function probe(p, n, reach) {
    const { R, t } = self.pose, at = v => { const Z = R[6] * v[0] + R[7] * v[1] + R[8] * v[2] + t[2]; return [f * (R[0] * v[0] + R[1] * v[1] + R[2] * v[2] + t[0]) / Z + ox, f * (R[3] * v[0] + R[4] * v[1] + R[5] * v[2] + t[1]) / Z + oy]; };
    const o = at(lift(p)), a = at(lift([p[0] - 5 * n[1], p[1] + 5 * n[0]])), b = at(lift([p[0] + 5 * n[0], p[1] + 5 * n[1]])), I = cur[0]; if (o[0] < 12 || o[1] < 12 || o[0] > I.w - 13 || o[1] > I.h - 13) return NaN;
    let nx = -(a[1] - o[1]), ny = a[0] - o[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; let per = ((b[0] - o[0]) * nx + (b[1] - o[1]) * ny) / 5; // dots to one of the paper's, across the line
    if (Math.abs(per) < 0.05) return NaN;
    const m = Find.across(I, o[0], o[1], nx, ny, reach * Math.abs(per), Math.max(2, Math.min(4, 0.09 * self.cm * Math.abs(per))), Math.max(2.5, 1.3 * I.grain)); let r = NaN;
    for (let i = 0; i < m; i++) if (!(Math.abs(Find.where[i]) >= Math.abs(r))) { r = Find.where[i]; self.dark = Find.how[i]; }
    return r / per;
  }
  /* where a line that comes to the place p along d really stops: how much further on (less: before), in the paper's own measure; NaN: it cannot be told */
  const run_ = new Float32Array(64);
  function stop(p, d, reach) {
    const { R, t } = self.pose, at = q => { const v = lift(q), Z = R[6] * v[0] + R[7] * v[1] + R[8] * v[2] + t[2]; return [f * (R[0] * v[0] + R[1] * v[1] + R[2] * v[2] + t[0]) / Z + ox, f * (R[3] * v[0] + R[4] * v[1] + R[5] * v[2] + t[1]) / Z + oy]; };
    const a = at([p[0] - reach * 2 * d[0], p[1] - reach * 2 * d[1]]), b = at([p[0] + reach * 2 * d[0], p[1] + reach * 2 * d[1]]), L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.min(60, Math.round(L)), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, I = cur[0], D = I.d, w = I.w, gap = 2.5;
    if (n < 16 || Math.min(a[0], b[0]) < 8 || Math.min(a[1], b[1]) < 8 || Math.max(a[0], b[0]) > w - 9 || Math.max(a[1], b[1]) > I.h - 9) return NaN;
    const pick = (x, y) => { const i = x | 0, j = y | 0, e = x - i, g_ = y - j, k = j * w + i; return (D[k] * (1 - e) + D[k + 1] * e) * (1 - g_) + (D[k + w] * (1 - e) + D[k + w + 1] * e) * g_; };
    const lit = [0, 0]; let dim = 255, bright = 0;
    for (let i = 0; i <= n; i++) { const x = a[0] + ux * L * i / n, y = a[1] + uy * L * i / n; let best = 0; for (let s = -1; s <= 1; s += 0.5) { const m = pick(x - uy * s, y + ux * s), c = (pick(x - uy * (s - gap), y + ux * (s - gap)) + pick(x - uy * (s + gap), y + ux * (s + gap))) / 2 - m; if (c > best) best = c; } run_[i] = best; const v = pick(x - uy * 5, y + ux * 5), o = pick(x + uy * 5, y - ux * 5); lit[i < n / 2 ? 0 : 1] += v + o; dim = Math.min(dim, v, o); bright = Math.max(bright, v, o); }
    if (Math.abs(lit[0] - lit[1]) > 0.09 * (lit[0] + lit[1]) / 2 || dim < 0.62 * bright) return NaN; // a hand or its shadow lies there
    /* the best place for a step down from "line" to "no line", or to the ruling below it */
    let top = 0, where_ = -1, sum = 0; const S = new Float64Array(n + 2); for (let i = 0; i <= n; i++) { sum += run_[i]; S[i + 1] = sum; }
    for (let i = n >> 2; i <= n - (n >> 2); i++) { const k = n >> 2, in_ = (S[i] - S[i - k]) / k, off = (S[i + k] - S[i]) / k, v = in_ - off; if (v > top) { top = v; where_ = i; self.inside = in_; } }
    if (where_ < 0 || top < 0.4 * self.inside || top < 2.5 * I.grain) return NaN;
    return ((where_ - 0.5) / n - 0.5) * 4 * reach;
  }
  /* how much a landmark counts when the page's own lines are in sight: only what lies on the paper round about the figure does */
  function onPaper(m) {
    if (!self.focus) return 1;
    const d = Math.hypot(m.p[0] - self.focus.at[0], m.p[1] - self.focus.at[1]) / self.focus.wide, up = Math.max(0, Math.abs(m.p[2] - height(m.p[0], m.p[1])) - m.loose) / FAR;
    return Math.max(0.02, 1 / (1 + (d / 1.4) ** 6) / (1 + (up / 0.025) ** 4));
  }

  /* ---- landmarks ---- */
  const CELL = 22, taken = new Uint8Array(4096);
  let gx2, gxy, gy2;
  /* the best corner and the best edge of every little square: how sharply a patch there can be placed */
  function spots(L, l) {
    const { w, h, d } = L, n = w * h, s2 = L.grain * L.grain, off = 32 * s2, cell = Math.max(8, Math.round(CELL / (1 << l))), out = [];
    if (!gx2 || gx2.length < (w + 1) * (h + 1)) { gx2 = new Float64Array((w + 1) * (h + 1)); gxy = new Float64Array((w + 1) * (h + 1)); gy2 = new Float64Array((w + 1) * (h + 1)); }
    const W = w + 1; gx2.fill(0, 0, W); gxy.fill(0, 0, W); gy2.fill(0, 0, W);
    for (let y = 0; y < h; y++) {
      let a = 0, b = 0, c = 0; const o = (y + 1) * W; gx2[o] = gxy[o] = gy2[o] = 0;
      for (let x = 0; x < w; x++) {
        if (x && y && x < w - 1 && y < h - 1) { const i = y * w + x, p = (d[i + 1] - d[i - 1]) / 2, q = (d[i + w] - d[i - w]) / 2; a += p * p; b += p * q; c += q * q; }
        const i = o + x + 1; gx2[i] = gx2[i - W] + a; gxy[i] = gxy[i - W] + b; gy2[i] = gy2[i - W] + c;
      }
    }
    const box = (S, x, y) => S[(y + 4) * W + x + 4] - S[(y - 4) * W + x + 4] - S[(y + 4) * W + x - 4] + S[(y - 4) * W + x - 4];
    for (let y0 = 7; y0 < h - 7; y0 += cell) for (let x0 = 7; x0 < w - 7; x0 += cell) {
      let c1 = 34 * s2, c2 = 70 * s2, corner = null, edge = null;
      for (let y = y0; y < Math.min(h - 7, y0 + cell); y += 2) for (let x = x0; x < Math.min(w - 7, x0 + cell); x += 2) {
        const a = box(gx2, x, y) - off, b = box(gxy, x, y), c = box(gy2, x, y) - off, m = (a + c) / 2, r = Math.sqrt((a - c) * (a - c) / 4 + b * b);
        if (m - r > c1) { c1 = m - r; corner = [x, y, m - r]; }
        if (m + r > c2) { c2 = m + r; edge = [x, y, m + r]; }
      }
      /* the box covers x - 4 .. x + 3: its middle lies half a pixel before x */
      for (const [s, kind] of [[corner, 1], [edge, 0]]) if (s) out.push({ l, kind, u: (s[0] + 0) * (1 << l) - 0.5 + 0, v: s[1] * (1 << l) - 0.5, fine: Math.sqrt(s2 / s[2]) * (1 << l) });
    }
    return out;
  }
  const camOf = pose => turn(flip(pose.R), pose.t).map(v => -v);
  /* remember this view: its picture, where it was taken, and landmarks wherever there are none yet */
  function remember(look, first) {
    const key = { pyr: cur.map(L => ({ w: L.w, h: L.h, d: L.d.slice(), grain: L.grain })), pose: { R: self.pose.R.slice(), t: self.pose.t.slice() }, look, no: clock, eye: camOf(self.pose), f };
    const all = [0, 1, 2].flatMap(l => spots(cur[l], l)).sort((a, b) => (b.kind - a.kind) || a.fine - b.fine), T = flip(key.pose.R), cols = Math.ceil(cur[0].w / 20), full = new Uint8Array(cols * Math.ceil(cur[0].h / 20) * 2);
    let n = 0;
    for (const s of all) {
      const at = Math.floor(s.v / 20) * cols + Math.floor(s.u / 20);
      if (n >= 280 || full[2 * at + s.kind] || (s.kind === 0 && full[2 * at + 1] && s.fine > 0.2)) continue;
      if (!first && taken[at]) continue; // held already, or something is in the way there
      const d = turn(T, [(s.u - ox) / f, (s.v - oy) / f, 1]), [a, b, c] = self.ground, down = d[2] - a * d[0] - b * d[1], far = (a * key.eye[0] + b * key.eye[1] + c - key.eye[2]) / down;
      if (!(down > 0.15) || !(far > 0) || far > 3 * FAR) continue;
      full[2 * at + s.kind] = 1; n++;
      self.marks.push({ key, sights: [], prior: far, l: s.l, kind: s.kind, u: s.u, v: s.v, fine: s.fine, d, far, loose: 0.1 * FAR, p: [key.eye[0] + far * d[0], key.eye[1] + far * d[1], key.eye[2] + far * d[2]], good: first ? 3 : 0, bad: 0, trial: !first, run: 0 });
    }
    if (!first) for (let i = 0; i < count; i++) { const o = obs[i], m = o.m; if (!m.ink && m.key !== key && o.e < 16) m.sights.push({ key, x: o.x, y: o.y, a: o.ra, b: o.rb, c: o.rc }); }
    self.keys.push(key); idle = 0;
    return key;
  }

  /* ---- finding one landmark in the new picture ---- */
  const T10 = new Float64Array(100), T8 = new Float64Array(64), Gx = new Float64Array(64), Gy = new Float64Array(64), I8 = new Float64Array(64), hit = { x: 0, y: 0, a: 0, b: 0, c: 0 };
  /* (u, v): where it should be in the copy measured in; B: from pixels there to pixels of its own picture; c, kl: the sizes used of both */
  function align(m, u, v, B, c, kl, roomy) {
    const K = m.key.pyr[kl], C = cur[c], ks = 1 / (1 << kl), cs = 1 << c, x0 = (m.u + 0.5) * ks - 0.5, y0 = (m.v + 0.5) * ks - 0.5;
    const ax = B[0] * cs * ks, ay = B[2] * cs * ks, bx = B[1] * cs * ks, by = B[3] * cs * ks, w = K.w, kd = K.d, reach = 4.5 * (Math.abs(ax) + Math.abs(bx)) + 1, reachY = 4.5 * (Math.abs(ay) + Math.abs(by)) + 1;
    if (x0 < reach || y0 < reachY || x0 > w - 2 - reach || y0 > K.h - 2 - reachY) return false;
    for (let j = 0, o = 0; j < 10; j++) for (let i = 0; i < 10; i++, o++) {
      const p = i - 4.5, q = j - 4.5, X = x0 + ax * p + bx * q, Y = y0 + ay * p + by * q, a = X | 0, b = Y | 0, s = X - a, t = Y - b, k = b * w + a;
      T10[o] = (kd[k] * (1 - s) + kd[k + 1] * s) * (1 - t) + (kd[k + w] * (1 - s) + kd[k + w + 1] * s) * t;
    }
    let mt = 0, mx = 0, my = 0;
    for (let j = 0, o = 0; j < 8; j++) for (let i = 0; i < 8; i++, o++) { const k = (j + 1) * 10 + i + 1; mt += T8[o] = T10[k]; mx += Gx[o] = (T10[k + 1] - T10[k - 1]) / 2; my += Gy[o] = (T10[k + 10] - T10[k - 10]) / 2; }
    mt /= 64; mx /= 64; my /= 64;
    let a = 0, b = 0, d = 0, vt = 0;
    for (let o = 0; o < 64; o++) { const p = Gx[o] -= mx, q = Gy[o] -= my, t = T8[o] -= mt; a += p * p; b += p * q; d += q * q; vt += t * t; }
    const nk = K.grain * K.grain, nc = C.grain * C.grain, less = 20 * nk; // the grain has slopes of its own, which say nothing
    const m_ = (a + d) / 2, r_ = Math.sqrt((a - d) * (a - d) / 4 + b * b) + 1e-9, l1 = m_ + r_ - less, l2 = Math.max(0.01 * l1, m_ - r_ - less);
    if (l1 < 40 * nk) return false;
    /* along a line nothing can be told of how far it moved, and it must not be told: a hundred ruled lines saying "not at all" would outvote the one corner that knows */
    const along = m_ - r_ - less > Math.max(1.5 * less, 0.02 * l1) ? l2 : 0; let ha, hb, hd;
    { const c2 = (a - d) / 2 / r_, s2 = b / r_; let p = (l1 + along) / 2, q = (l1 - along) / 2; ha = p + q * c2; hd = p - q * c2; hb = q * s2; p = (l1 + l2) / 2; q = (l1 - l2) / 2; a = p + q * c2; d = p - q * c2; b = q * s2; }
    vt = Math.max(0.1 * vt, vt - 45 * nk);
    let x = (u + 0.5) / cs - 0.5 - 3.5, y = (v + 0.5) / cs - 0.5 - 3.5; const sx = x, sy = y, W = C.w, cd = C.d;
    let gain = 1, ssd = 0, ok = false;
    for (let round = 0; round < 9; round++) {
      const p = Math.floor(x), q = Math.floor(y);
      if (p < 1 || q < 1 || p > W - 11 || q > C.h - 11) return false;
      const s = x - p, t = y - q, w00 = (1 - s) * (1 - t), w10 = s * (1 - t), w01 = (1 - s) * t, w11 = s * t;
      let mi = 0;
      for (let j = 0, o = 0; j < 8; j++) for (let i = 0, k = (q + j) * W + p; i < 8; i++, o++, k++) mi += I8[o] = cd[k] * w00 + cd[k + 1] * w10 + cd[k + W] * w01 + cd[k + W + 1] * w11;
      mi /= 64;
      let cov = 0; for (let o = 0; o < 64; o++) cov += (I8[o] - mi) * T8[o];
      gain = Math.max(0.2, Math.min(5, cov / vt));
      let ex = 0, ey = 0; ssd = 0;
      for (let o = 0; o < 64; o++) { const r = I8[o] - mi - gain * T8[o]; ssd += r * r; ex += Gx[o] * r; ey += Gy[o] * r; }
      const still = (nc / (gain * gain) + nk) / (roomy * roomy), A = a + still, D = d + still, det = A * D - b * b;
      const gx = -ex / gain - still * (x - sx), gy = -ey / gain - still * (y - sy), dx = (D * gx - b * gy) / det, dy = (A * gy - b * gx) / det;
      x += Math.max(-1.5, Math.min(1.5, dx)); y += Math.max(-1.5, Math.min(1.5, dy));
      if (Math.abs(x - sx) > 3.2 * roomy || Math.abs(y - sy) > 3.2 * roomy) return false;
      if (dx * dx + dy * dy < 0.0012) { ok = true; break; }
    }
    const own = nc + gain * gain * nk;
    if (!ok && ssd > 100 * own) return false;
    if (gain <= 0.21 || gain >= 4.9 || ssd / 64 > 2 * own + 0.16 * gain * gain * vt / 64) return false;
    const say = gain * gain / (own + 0.5 * ssd / 64) / (cs * cs);
    hit.x = (x + 4) * cs - 0.5; hit.y = (y + 4) * cs - 0.5; hit.a = ha * say; hit.b = hb * say; hit.c = hd * say;
    return true;
  }

  /* ---- the camera's place from all landmarks together ---- */
  const MAX = 170, obs = Array.from({ length: MAX + 240 }, () => ({ m: null, x: 0, y: 0, a: 0, b: 0, c: 0, ra: 0, rb: 0, rc: 0, e: 0, jx: 0, jy: 0 })), H = new Float64Array(49), bb = new Float64Array(7), J1 = new Float64Array(7), J2 = new Float64Array(7), dx_ = new Float64Array(7);
  let count = 0, info = new Float64Array(49);
  /* which landmarks to look for: the most trusted one in every little square of the view */
  function choose(pose, most) {
    const { R, t } = pose, w = cur[0].w, h = cur[0].h, cols = Math.ceil(w / 28), best = new Map(), eye = camOf(pose);
    for (const m of self.marks) {
      const p = m.p, Z = R[6] * p[0] + R[7] * p[1] + R[8] * p[2] + t[2];
      if (Z < 0.15 * FAR) continue;
      const u = f * (R[0] * p[0] + R[1] * p[1] + R[2] * p[2] + t[0]) / Z + ox, v = f * (R[3] * p[0] + R[4] * p[1] + R[5] * p[2] + t[1]) / Z + oy;
      m.su = u; m.sv = v; m.seen = u > 6 && v > 6 && u < w - 7 && v < h - 7;
      if (!m.seen) continue;
      const a = [eye[0] - p[0], eye[1] - p[1], eye[2] - p[2]], b = [m.key.eye[0] - p[0], m.key.eye[1] - p[1], m.key.eye[2] - p[2]], la = Math.hypot(...a), lb = Math.hypot(...b), cos = (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (la * lb), zoom = lb / la;
      if (cos < 0.6 || zoom > 2.4 || zoom < 0.42) continue;
      const trust = (m.good + 1) / (m.good + m.bad + 2), score = trust + 0.25 * m.kind - 1.2 * (1 - cos) - 0.25 * Math.abs(Math.log2(zoom)) - 0.15 * Math.min(1, m.fine) - (m.trial ? 1 : 0), at = 2 * (Math.floor(v / 28) * cols + Math.floor(u / 28)) + (m.trial ? 1 : 0), o = best.get(at);
      if (!o || score > o.score) best.set(at, { m, score });
    }
    const near = self.focus && project(self.focus.at, 0, pose), all = [...best.values()].map(o => ({ m: o.m, score: o.score + (near && Math.hypot(o.m.su / k0 - near[0], o.m.sv / k0 - near[1]) < self.focus.wide * self.F / FAR ? 0.4 : 0) })).sort((a, b) => b.score - a.score);
    return all.slice(0, most).map(o => o.m);
  }
  /* one round at one fineness: look for them, then move the camera; `soft`: how far off a landmark may be and still count */
  function pass(list, pose, prior, up, roomy, soft, trialsToo) {
    const { R, t } = pose, T = flip(R);
    count = 0;
    for (const m of list) {
      if (m.trial && !trialsToo) continue;
      const p = m.p, X = R[0] * p[0] + R[1] * p[1] + R[2] * p[2] + t[0], Y = R[3] * p[0] + R[4] * p[1] + R[5] * p[2] + t[1], Z = R[6] * p[0] + R[7] * p[1] + R[8] * p[2] + t[2];
      if (Z < 0.15 * FAR || count >= MAX) continue;
      const u = f * X / Z + ox, v = f * Y / Z + oy, K = m.key;
      /* how the patch lies in the new picture: two neighbours on the same level of the paper */
      const step = 5 * (1 << m.l), kr = K.pose.R, e = K.eye; let ok = true; const A = [0, 0, 0, 0];
      for (let i = 0; i < 2; i++) {
        const a = (m.u + (i ? 0 : step) - ox) / K.f, b = (m.v + (i ? step : 0) - oy) / K.f, dx = kr[0] * a + kr[3] * b + kr[6], dy = kr[1] * a + kr[4] * b + kr[7], dz = kr[2] * a + kr[5] * b + kr[8], l = (p[2] - e[2]) / dz;
        if (!(l > 0)) { ok = false; break; }
        const x = e[0] + l * dx, y = e[1] + l * dy, z = p[2], ZZ = R[6] * x + R[7] * y + R[8] * z + t[2];
        A[i] = (f * (R[0] * x + R[1] * y + R[2] * z + t[0]) / ZZ + ox - u) / step; A[2 + i] = (f * (R[3] * x + R[4] * y + R[5] * z + t[1]) / ZZ + oy - v) / step;
      }
      const det = A[0] * A[3] - A[1] * A[2];
      if (!ok || !(det > 0.1) || det > 9) continue;
      const B = [A[3] / det, -A[1] / det, -A[2] / det, A[0] / det], fit = Math.max(0, Math.min(3, m.l + Math.round(Math.log2(Math.sqrt(det))))), c = Math.min(3, Math.max(fit, up)), kl = Math.max(0, Math.min(3, m.l + c - fit));
      const o = obs[count]; o.m = m;
      m.found = false;
      if (!align(m, u, v, B, c, kl, roomy)) { if (up === 0) m.missed = true; continue; }
      m.found = true; m.missed = false;
      o.x = hit.x; o.y = hit.y; o.ra = hit.a; o.rb = hit.b; o.rc = hit.c;
      /* what is not known of its height blurs it along one direction */
      const q = [K.eye[0] + (m.far + 1) * m.d[0], K.eye[1] + (m.far + 1) * m.d[1], K.eye[2] + (m.far + 1) * m.d[2]], qz = R[6] * q[0] + R[7] * q[1] + R[8] * q[2] + t[2];
      o.jx = f * (R[0] * q[0] + R[1] * q[1] + R[2] * q[2] + t[0]) / qz + ox - u; o.jy = f * (R[3] * q[0] + R[4] * q[1] + R[5] * q[2] + t[1]) / qz + oy - v;
      o.k = 1; count++;
    }
    const marks_ = count; self.firm = false;
    if (ink.length && up <= 1) {
      const on = readInk(pose, up ? 6 : 3.5);
      self.firm = self.inkSeen >= 30 && on > 0.45;
      for (let i = 0; i < marks_; i++) obs[i].k = self.firm ? onPaper(obs[i].m) : 1;
      for (let i = marks_; i < count; i++) obs[i].k = (self.firm ? 1 : 0.5) * obs[i].m.w;
    }
    return settle(pose, prior, up, soft);
  }
  /* certainty of a measurement once a blur `s` (pixels) and a depth blur are added: the inverse of a sum of spreads */
  function blur(o, s, loose) {
    const a = o.ra + 1e-5, b = o.rb, c = o.rc + 1e-5, d = a * c - b * b, z = loose * loose, xx = c / d + s * s + z * o.jx * o.jx, xy = -b / d + z * o.jx * o.jy, yy = a / d + s * s + z * o.jy * o.jy, e = xx * yy - xy * xy;
    o.a = yy / e; o.b = -xy / e; o.c = xx / e;
  }
  function settle(pose, prior, up, soft) {
    let { R, t } = pose; const z0 = FAR, own = 0.18 * (1 << up);
    for (let i = 0; i < count; i++) blur(obs[i], own, obs[i].m.loose);
    for (let round = 0; round < 9; round++) {
      const k = round < 3 ? soft * 2 : soft;
      H.fill(0); bb.fill(0);
      for (let i = 0; i < count; i++) {
        const o = obs[i], p = o.m.p, X = R[0] * p[0] + R[1] * p[1] + R[2] * p[2] + t[0], Y = R[3] * p[0] + R[4] * p[1] + R[5] * p[2] + t[1], Z = R[6] * p[0] + R[7] * p[1] + R[8] * p[2] + t[2], a = X / Z, b = Y / Z;
        const rx = o.x - f * a - ox, ry = o.y - f * b - oy, e = o.a * rx * rx + 2 * o.b * rx * ry + o.c * ry * ry, q = 1 + e / (k * k), w = o.k / (q * q);
        o.e = e;
        J1[0] = -f * a * b; J1[1] = f * (1 + a * a); J1[2] = -f * b; J1[3] = f / Z * z0; J1[4] = 0; J1[5] = -f * a / Z * z0;
        J2[0] = -f * (1 + b * b); J2[1] = f * a * b; J2[2] = f * a; J2[3] = 0; J2[4] = f / Z * z0; J2[5] = -f * b / Z * z0;
        for (let r = 0; r < 6; r++) {
          const u = w * (o.a * J1[r] + o.b * J2[r]), v = w * (o.b * J1[r] + o.c * J2[r]);
          bb[r] += u * rx + v * ry;
          for (let c = r; c < 6; c++) H[r * 7 + c] += u * J1[c] + v * J2[c];
        }
      }
      info.set(H);
      /* the first guess has its say as well: the turn by the sensor, the place by how the phone was moving */
      const dr = twist(mul(R, flip(prior.R))), S = mul(R, flip(prior.R)), pt = turn(S, prior.t);
      for (let r = 0; r < 3; r++) { const a = 1 / (prior.sr * prior.sr), b = 1 / (prior.st * prior.st); H[r * 8] += a; bb[r] -= a * dr[r]; H[(r + 3) * 8] += b; bb[r + 3] -= b * (t[r] - pt[r]) / z0; }
      /* and which way is down is known for good; the compass direction less so */
      if (prior.whole) {
        const d = twist(mul(R, flip(prior.whole))), z = [R[2], R[5], R[8]], a = 1 / (prior.sd * prior.sd), b = 1 / (prior.sc * prior.sc) - a, dz = d[0] * z[0] + d[1] * z[1] + d[2] * z[2];
        for (let r = 0; r < 3; r++) { bb[r] -= a * d[r] + b * dz * z[r]; for (let c = r; c < 3; c++) H[r * 7 + c] += (r === c ? a : 0) + b * z[r] * z[c]; }
      }
      for (let r = 0; r < 6; r++) for (let c = 0; c < r; c++) H[r * 7 + c] = H[c * 7 + r];
      if (!solve(H, bb, 6, 7, dx_)) break;
      const D = spin([dx_[0], dx_[1], dx_[2]]);
      R = square(mul(D, R)); t = turn(D, t); t = [t[0] + dx_[3] * z0, t[1] + dx_[4] * z0, t[2] + dx_[5] * z0];
      if (f * Math.max(Math.abs(dx_[0]), Math.abs(dx_[1]), Math.abs(dx_[2]), Math.abs(dx_[3]), Math.abs(dx_[4]), Math.abs(dx_[5])) < 0.01) break;
    }
    return { R, t };
  }
  /* what the landmarks alone leave open, in pixels of the frame, at the figure (or the middle) */
  function leftOpen(pose) {
    const { R, t } = pose, A = new Float64Array(49), y = new Float64Array(7), J = new Float64Array(7); A.set(info);
    for (let r = 0; r < 6; r++) { A[r * 8] += 1e-3; for (let c = 0; c < r; c++) A[r * 7 + c] = A[c * 7 + r]; }
    const p = self.focus ? self.focus.at : unproject([cx, cy], pose);
    if (!p) return 99;
    const z = height(p[0], p[1]), X = R[0] * p[0] + R[1] * p[1] + R[2] * z + t[0], Y = R[3] * p[0] + R[4] * p[1] + R[5] * z + t[1], Z = Math.max(1, R[6] * p[0] + R[7] * p[1] + R[8] * z + t[2]), a = X / Z, b = Y / Z;
    let most = 0;
    for (const row of [[-f * a * b, f * (1 + a * a), -f * b, f / Z * FAR, 0, -f * a / Z * FAR], [-f * (1 + b * b), f * a * b, f * a, 0, f / Z * FAR, -f * b / Z * FAR]]) {
      J.set(row); if (!solve(A, J, 6, 7, y)) return 99;
      let q = 0; for (let r = 0; r < 6; r++) q += y[r] * J[r]; most = Math.max(most, q);
    }
    return Math.min(99, Math.sqrt(most) / k0);
  }

  /* how many of the landmarks found lie where they should, seen from there; the best ones count a little more */
  function agreed({ R, t }) {
    let n = 0;
    for (let i = 0; i < count; i++) {
      const o = obs[i], p = o.m.p; if (o.m.trial) continue;
      const Z = R[6] * p[0] + R[7] * p[1] + R[8] * p[2] + t[2], x = o.x - f * (R[0] * p[0] + R[1] * p[1] + R[2] * p[2] + t[0]) / Z - ox, y = o.y - f * (R[3] * p[0] + R[4] * p[1] + R[5] * p[2] + t[1]) / Z - oy;
      n += o.k / (1 + (o.a * x * x + 2 * o.b * x * y + o.c * y * y) / 6);
    }
    return n;
  }

  /* ---- after the camera's place is known: the landmarks learn too ---- */
  function learn(list, pose) {
    const { R, t } = pose, w = cur[0].w, cols = Math.ceil(w / 20), eye = camOf(pose);
    taken.fill(0);
    let good = 0, tried_ = 0;
    const byMark = new Map(); for (let i = 0; i < count; i++) byMark.set(obs[i].m, obs[i]);
    for (const m of list) {
      const o = byMark.get(m), p = m.p, Z = R[6] * p[0] + R[7] * p[1] + R[8] * p[2] + t[2], u = f * (R[0] * p[0] + R[1] * p[1] + R[2] * p[2] + t[0]) / Z + ox, v = f * (R[3] * p[0] + R[4] * p[1] + R[5] * p[2] + t[1]) / Z + oy;
      const mark = Math.floor(v / 20) * cols + Math.floor(u / 20); if (u > 0 && v > 0 && u < w) taken[mark] = 1;
      let agrees = false;
      if (o) { const rx = o.x - u, ry = o.y - v; blur(o, 0.3, m.loose); o.e = o.a * rx * rx + 2 * o.b * rx * ry + o.c * ry * ry; agrees = o.e < 9; }
      if (!m.trial) { tried_++; if (agrees) good++; }
      if (agrees) {
        m.good = Math.min(40, m.good + 1); m.run = 0;
        if (m.trial && m.good >= 6 && m.good > 3 * m.bad) m.trial = false;
        if (m.good > 10) m.bad = Math.max(0, m.bad - 0.1);
        /* its distance, from how it shifts as the phone moves */
        const push = Math.hypot(o.jx, o.jy) * m.loose;
        if (m.loose > 0.006 * FAR && push > 0.35 && (!m.from || Math.hypot(m.from[0] - eye[0], m.from[1] - eye[1], m.from[2] - eye[2]) > 0.02 * FAR)) {
          m.from = eye;
          blur(o, 1.1, 0);
          const rx = o.x - u, ry = o.y - v, q = o.jx * (o.a * o.jx + o.b * o.jy) + o.jy * (o.b * o.jx + o.c * o.jy), s = 1 / (1 / (m.loose * m.loose) + q), g_ = s * (o.jx * (o.a * rx + o.b * ry) + o.jy * (o.b * rx + o.c * ry));
          m.far += Math.max(-m.loose, Math.min(m.loose, g_)); m.loose = Math.sqrt(s);
          m.p = [m.key.eye[0] + m.far * m.d[0], m.key.eye[1] + m.far * m.d[1], m.key.eye[2] + m.far * m.d[2]];
        }
      } else { m.bad = Math.min(60, m.bad + 1); m.run++; }
    }
    if (clock % 20 === 0) self.marks = self.marks.filter(m => !(m.trial ? m.bad > 6 && m.bad > m.good : m.bad > 25 && m.bad > 4 * m.good));
    return { good, tried: tried_ };
  }
  /* all remembered views and all landmarks set right together, so that small errors do not add up: every sight of every
     landmark is to agree with where its view was taken and how far away it is. One view, where the hologram was fixed, stays put */
  function tidy(rounds) {
    const keys = self.keys, N = 6 * keys.length, held = keys.includes(anchor) ? anchor : keys[0], no = new Map(keys.map((k, i) => [k, i]));
    if (keys.length < 2) return;
    const list = []; for (const m of self.marks) { m.sights = m.sights.filter(s => no.has(s.key)); if (m.sights.length && !(m.trial && m.bad > m.good)) list.push(m); }
    const S = new Float64Array(N * N), g_ = new Float64Array(N), x = new Float64Array(N), W = new Float64Array(N), Ji = new Float64Array(12), Jh = new Float64Array(12), Jc = new Float64Array(6);
    const step_ = list.map(() => ({ h: 1, b: 0, w: null, at: null }));
    for (let round = 0; round < rounds; round++) {
      S.fill(0); g_.fill(0);
      const cams = keys.map(k => ({ R: k.pose.R, t: k.pose.t, T: flip(k.pose.R) }));
      const down = held.look ? turn(flip(held.pose.R), turn(held.look, [0, 0, 1])) : null;
      list.forEach((m, mi) => {
        const h = no.get(m.key), C = cams[h], dc = [(m.u - ox) / m.key.f, (m.v - oy) / m.key.f, 1], ch = [m.far * dc[0], m.far * dc[1], m.far], used = [h], A0 = 1 / (0.1 * 0.1); let Hl = A0, bl = -A0 * (m.far - m.prior) / FAR;
        W.fill(0, 6 * h, 6 * h + 6);
        const p = turn(C.T, [ch[0] - C.t[0], ch[1] - C.t[1], ch[2] - C.t[2]]);
        for (const s of m.sights) {
          const i = no.get(s.key), D = cams[i], R = D.R, c = turn(R, p); c[0] += D.t[0]; c[1] += D.t[1]; c[2] += D.t[2];
          if (c[2] < 0.1 * FAR || i === h) continue;
          const a = c[0] / c[2], b = c[1] / c[2], q = f / c[2], rx = s.x - f * a - ox, ry = s.y - f * b - oy;
          /* its certainty, blurred by what the picture itself cannot tell */
          const ra = s.a + 1e-5, rb = s.b, rc = s.c + 1e-5, det = ra * rc - rb * rb, xx = rc / det + 0.06, xy = -rb / det, yy = ra / det + 0.06, e_ = xx * yy - xy * xy; let ia = yy / e_, ib = -xy / e_, ic = xx / e_;
          const e = ia * rx * rx + 2 * ib * rx * ry + ic * ry * ry, w = 1 / (1 + e / 9) ** 2; ia *= w; ib *= w; ic *= w;
          /* how the picture changes with the place in that camera */
          Jc[0] = q; Jc[1] = 0; Jc[2] = -q * a; Jc[3] = 0; Jc[4] = q; Jc[5] = -q * b;
          const M = mul(R, C.T);
          for (let r = 0; r < 2; r++) {
            const j0 = Jc[3 * r], j1 = Jc[3 * r + 1], j2 = Jc[3 * r + 2], n0 = j0 * M[0] + j1 * M[3] + j2 * M[6], n1 = j0 * M[1] + j1 * M[4] + j2 * M[7], n2 = j0 * M[2] + j1 * M[5] + j2 * M[8];
            /* turned about its own middle by w, moved by v: the place moves by w x c + v; the view it came from the other way */
            Ji[6 * r] = j2 * c[1] - j1 * c[2]; Ji[6 * r + 1] = j0 * c[2] - j2 * c[0]; Ji[6 * r + 2] = j1 * c[0] - j0 * c[1]; Ji[6 * r + 3] = j0 * FAR; Ji[6 * r + 4] = j1 * FAR; Ji[6 * r + 5] = j2 * FAR;
            Jh[6 * r] = -(n2 * ch[1] - n1 * ch[2]); Jh[6 * r + 1] = -(n0 * ch[2] - n2 * ch[0]); Jh[6 * r + 2] = -(n1 * ch[0] - n0 * ch[1]); Jh[6 * r + 3] = -n0 * FAR; Jh[6 * r + 4] = -n1 * FAR; Jh[6 * r + 5] = -n2 * FAR;
            Jc[3 * r] = (n0 * dc[0] + n1 * dc[1] + n2 * dc[2]) * FAR; // from here on: with the distance
          }
          const l0 = Jc[0], l1 = Jc[3], p0 = ia * l0 + ib * l1, p1 = ib * l0 + ic * l1, e0 = ia * rx + ib * ry, e1 = ib * rx + ic * ry;
          Hl += p0 * l0 + p1 * l1; bl += l0 * e0 + l1 * e1;
          if (!used.includes(i)) { used.push(i); W.fill(0, 6 * i, 6 * i + 6); }
          for (let r = 0; r < 6; r++) {
            const u0 = ia * Ji[r] + ib * Ji[6 + r], u1 = ib * Ji[r] + ic * Ji[6 + r], v0 = ia * Jh[r] + ib * Jh[6 + r], v1 = ib * Jh[r] + ic * Jh[6 + r];
            g_[6 * i + r] += Ji[r] * e0 + Ji[6 + r] * e1; g_[6 * h + r] += Jh[r] * e0 + Jh[6 + r] * e1;
            W[6 * i + r] += Ji[r] * p0 + Ji[6 + r] * p1; W[6 * h + r] += Jh[r] * p0 + Jh[6 + r] * p1;
            for (let k = 0; k < 6; k++) {
              S[(6 * i + r) * N + 6 * i + k] += u0 * Ji[k] + u1 * Ji[6 + k]; S[(6 * h + r) * N + 6 * h + k] += v0 * Jh[k] + v1 * Jh[6 + k];
              const z = u0 * Jh[k] + u1 * Jh[6 + k]; S[(6 * i + r) * N + 6 * h + k] += z; S[(6 * h + k) * N + 6 * i + r] += z;
            }
          }
        }
        const o = step_[mi]; o.h = Hl; o.b = bl; o.at = used; o.w = used.map(i => W.slice(6 * i, 6 * i + 6));
        for (let a = 0; a < used.length; a++) { const wa = o.w[a], ia = 6 * used[a]; for (let r = 0; r < 6; r++) { const q = wa[r] / Hl; g_[ia + r] -= q * bl; for (let b = 0; b < used.length; b++) { const wb = o.w[b], at = (ia + r) * N + 6 * used[b]; for (let k = 0; k < 6; k++) S[at + k] -= q * wb[k]; } } }
      });
      keys.forEach((k, i) => {
        if (k === held) { for (let r = 0; r < 6; r++) S[(6 * i + r) * (N + 1)] += 1e12; return; }
        for (let r = 0; r < 6; r++) S[(6 * i + r) * (N + 1)] += 1; // hardly anything
        if (down && k.look) { // which way is down, by the sensor
          const is = turn(k.pose.R, down), be = turn(k.look, [0, 0, 1]), d = cross(is, be), w = 1 / (0.012 * 0.012);
          for (let r = 0; r < 3; r++) { g_[6 * i + r] += w * d[r]; for (let c = 0; c < 3; c++) S[(6 * i + r) * N + 6 * i + c] += w * ((r === c ? 1 : 0) - is[r] * is[c]); }
        }
      });
      if (!solveBig(S, g_, N, x)) return;
      keys.forEach((k, i) => { if (k === held) return; const D = spin([x[6 * i], x[6 * i + 1], x[6 * i + 2]]), t = turn(D, k.pose.t); k.pose = { R: square(mul(D, k.pose.R)), t: [t[0] + x[6 * i + 3] * FAR, t[1] + x[6 * i + 4] * FAR, t[2] + x[6 * i + 5] * FAR] }; k.eye = camOf(k.pose); });
      list.forEach((m, mi) => { const o = step_[mi]; let q = o.b; o.at.forEach((i, a) => { for (let r = 0; r < 6; r++) q -= o.w[a][r] * x[6 * i + r]; }); m.far = Math.max(0.2 * m.far, m.far + Math.max(-0.2, Math.min(0.2, q / o.h)) * FAR); m.loose = Math.min(m.loose, Math.max(0.004, 1.5 / Math.sqrt(o.h)) * FAR); });
    }
    for (const m of self.marks) { m.d = turn(flip(m.key.pose.R), [(m.u - ox) / m.key.f, (m.v - oy) / m.key.f, 1]); m.p = [m.key.eye[0] + m.far * m.d[0], m.key.eye[1] + m.far * m.d[1], m.key.eye[2] + m.far * m.d[2]]; }
    if (held.look) Q = mul(flip(held.pose.R), held.look);
  }
  /* How high the paper lies under the figure, and how it is curved. The view the hologram was fixed in is cut into small
     squares; each is tried at many heights in one new picture after another, and the evidence for every height is added up.
     A faint ruled line looks like the next one from one place, but only the true height fits from everywhere */
  const REACH = 9, RUNG = 0.007 * FAR, STEPS = 2 * REACH + 1, TT = new Float64Array(64), AA = new Float64Array(N_ * N_), ab = new Float64Array(N_);
  const mean = C => { let z = 0; for (let i = 0; i < N_; i++) z += MEAN[i] * C[i]; return z; };
  let skin = null;
  /* a slow change of brightness is a shadow's, not the paper's: an even slope is taken out of a square */
  function even_(a) {
    let m = 0, x = 0, y = 0;
    for (let j = 0, o = 0; j < 8; j++) for (let i = 0; i < 8; i++, o++) { const v = a[o]; m += v; x += v * (i - 3.5); y += v * (j - 3.5); }
    m /= 64; x /= 336; y /= 336; let sum = 0;
    for (let j = 0, o = 0; j < 8; j++) for (let i = 0; i < 8; i++, o++) { const v = a[o] -= m + x * (i - 3.5) + y * (j - 3.5); sum += v * v; }
    return sum;
  }
  function squares() {
    const { x0, y0, wide, eye: e, base: [a, b, c] } = bend, K = anchor, L = K.pyr[1], TR = flip(K.pose.R), z0 = a * x0 + b * y0 + c;
    const mid = project([x0, y0], 0, K.pose), half = 1.15 * wide * self.F / Math.max(1, turn(K.pose.R, [x0, y0, z0])[2] + K.pose.t[2]) * k0, mu = (mid[0] + 0.5) * k0 - 0.5, mv = (mid[1] + 0.5) * k0 - 0.5, n = Math.max(5, Math.min(10, Math.round(half / 8))), gap = 2 * half / n, list = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const cu = Math.round((mu - half + (i + 0.5) * gap + 0.5) / 2 - 0.5), cv = Math.round((mv - half + (j + 0.5) * gap + 0.5) / 2 - 0.5);
      if (cu < 5 || cv < 5 || cu > L.w - 6 || cv > L.h - 6) continue;
      const T = new Float64Array(64); for (let q = 0, o = 0; q < 8; q++) for (let p = 0; p < 8; p++, o++) T[o] = L.d[(cv + q - 4) * L.w + cu + p - 4];
      const vt = even_(T), tells = Math.min(1.5, vt / 64 / (L.grain * L.grain) - 1); if (tells < 0.12) continue;
      const ray = (u, v) => turn(TR, [(u - ox) / K.f, (v - oy) / K.f, 1]), d = ray(2 * cu + 0.5, 2 * cv + 0.5), dn = d[2] - a * d[0] - b * d[1], l = (a * e[0] + b * e[1] + c - e[2]) / dn; if (!(dn > 0.15) || !(l > 0)) continue;
      const near = [[8, 0], [0, 8]].map(([p, q]) => { const r = ray(2 * cu + 0.5 + p, 2 * cv + 0.5 + q), m = (a * e[0] + b * e[1] + c - e[2]) / (r[2] - a * r[0] - b * r[1]); return [e[0] + m * r[0], e[1] + m * r[1], e[2] + m * r[2]]; });
      list.push({ T, vt, tells, d, dn, l, near, cost: new Float64Array(STEPS), n: 0, up: 0 });
    }
    return { list, from: 0, odd: 0, sharp: 0, all: 0 };
  }
  function touch(pose) {
    if (!bend || !anchor) return;
    const { x0, y0, eye: e0 } = bend, z0 = height(x0, y0), e1 = camOf(pose), a_ = unit([e0[0] - x0, e0[1] - y0, e0[2] - z0]), b_ = unit([e1[0] - x0, e1[1] - y0, e1[2] - z0]), swing = Math.acos(Math.min(1, a_[0] * b_[0] + a_[1] * b_[1] + a_[2] * b_[2]));
    if (swing < 0.035 || swing > 0.9) return;
    if (!skin) skin = squares();
    const { R, t } = pose, C = cur[1], E = C.d, W = C.w, at = p => { const Z = R[6] * p[0] + R[7] * p[1] + R[8] * p[2] + t[2]; return [((f * (R[0] * p[0] + R[1] * p[1] + R[2] * p[2] + t[0]) / Z + ox) + 0.5) / 2 - 0.5, ((f * (R[3] * p[0] + R[4] * p[1] + R[5] * p[2] + t[1]) / Z + oy) + 0.5) / 2 - 0.5]; };
    skin.odd ^= 1; let all = 0;
    for (let i = skin.odd; i < skin.list.length; i += 2) {
      const s = skin.list[i], on = k => { const l = s.l + (skin.from + (k - REACH) * RUNG) / s.dn; return at([e0[0] + l * s.d[0], e0[1] + l * s.d[1], e0[2] + l * s.d[2]]); };
      const m = at([e0[0] + s.l * s.d[0], e0[1] + s.l * s.d[1], e0[2] + s.l * s.d[2]]), p = at(s.near[0]), q = at(s.near[1]), ax = (p[0] - m[0]) / 4, ay = (p[1] - m[1]) / 4, bx = (q[0] - m[0]) / 4, by = (q[1] - m[1]) / 4, r = 4.5 * Math.max(Math.abs(ax) + Math.abs(bx), Math.abs(ay) + Math.abs(by)) + 1, lo = on(0), hi = on(STEPS - 1);
      if (!(ax * by - bx * ay > 0.15) || Math.min(lo[0], hi[0]) < r || Math.min(lo[1], hi[1]) < r || Math.max(lo[0], hi[0]) > W - 2 - r || Math.max(lo[1], hi[1]) > C.h - 2 - r) continue;
      const shift = Math.hypot(hi[0] - lo[0], hi[1] - lo[1]), say = s.tells * Math.min(1, shift / 9);
      for (let k = 0; k < STEPS; k++) {
        const [X, Y] = on(k);
        for (let v = 0, o = 0; v < 8; v++) for (let u = 0; u < 8; u++, o++) { const xx = X + ax * (u - 4) + bx * (v - 4), yy = Y + ay * (u - 4) + by * (v - 4), i0 = xx | 0, j0 = yy | 0, sx = xx - i0, sy = yy - j0, g0 = j0 * W + i0; I8[o] = (E[g0] * (1 - sx) + E[g0 + 1] * sx) * (1 - sy) + (E[g0 + W] * (1 - sx) + E[g0 + W + 1] * sx) * sy; }
        const vi = even_(I8); let cov = 0; for (let o = 0; o < 64; o++) cov += I8[o] * s.T[o];
        s.cost[k] = 0.985 * s.cost[k] + say * (1 - cov / Math.sqrt(vi * s.vt + 1));
      }
      s.n = 0.985 * s.n + say;
    }
    for (const s of skin.list) all += s.n; skin.all = all;
  }
  /* the evidence of one square against the height `up` (from the base), and how it changes */
  const told = { c: 0, g: 0, h: 0 };
  function ask(s, up) {
    const x = Math.max(1, Math.min(STEPS - 2, (up - skin.from) / RUNG + REACH)), k = Math.round(x), c = s.cost, m = (c[k - 1] + c[k + 1] + 2 * c[k]) / 4, g = (c[k + 1] - c[k - 1]) / 2, h = Math.max(0, c[k + 1] + c[k - 1] - 2 * c[k]), q = x - k;
    told.c = m + g * q + h * q * q / 2; told.g = (g + h * q) / RUNG; told.h = Math.max(h, 0.35 * Math.abs(g), 0.02 * s.n) / (RUNG * RUNG);
  }
  /* where the surface C meets the line of sight of a square: its height over the base there, and the terms of that place */
  function over(s, C, up) {
    const e = bend.eye, [a, b, c] = bend.base;
    for (let i = 0; ; i++) {
      const l = s.l + up / s.dn, x = e[0] + l * s.d[0], y = e[1] + l * s.d[1]; const T = wave((x - bend.x0) / bend.wide, (y - bend.y0) / bend.wide);
      if (i === 2) return up;
      let z = 0; for (let r = 0; r < N_; r++) z += C[r] * T[r]; up += (z - (a * x + b * y + c)) - up;
    }
  }
  /* the paper under the figure: a patch through the landmarks round about, level as the sensor says a table is, and what the squares say */
  function level() {
    if (!self.focus) return;
    const [x0, y0] = bend ? [bend.x0, bend.y0] : self.focus.at, wide = bend ? bend.wide : self.focus.wide, n = bend ? N_ : 3, pts = [];
    const up = Q ? turn(Q, [0, 0, 1]) : [0, 0, -1], even = up[2] < -0.5 && !self.known ? [-up[0] / up[2], -up[1] / up[2]] : [0, 0];
    const was = new Float64Array(N_); if (bend) was.set(bend.C); else { was[0] = self.ground[0] * wide; was[1] = self.ground[1] * wide; was[2] = plane(x0, y0); }
    const A = AA, b = ab, C = was.slice(); let sure = false;
    if (bend && skin && skin.all > 4) {
      /* first the whole patch is raised and lowered, as it is thought to be curved and as if it were flat */
      const flat = new Float64Array(N_); flat[0] = bend.base[0] * wide; flat[1] = bend.base[1] * wide; flat[2] = bend.base[0] * x0 + bend.base[1] * y0 + bend.base[2];
      let best = null;
      for (const F of [was, flat]) {
        const ups = skin.list.map(s => over(s, F, 0)), S = new Float64Array(STEPS), here = ups.reduce((t, u) => t + u, 0) / ups.length; let extra = 0; for (let r = 3; r < N_; r++) extra += 0.5 * (F[r] / (LIKELY[r] * wide)) ** 2;
        for (let k = 0; k < STEPS; k++) { const o = skin.from + (k - REACH) * RUNG - here; skin.list.forEach((s, i) => { if (s.n) { ask(s, ups[i] + o); S[k] += told.c; } }); }
        let lo = 0, next = Infinity, high = 0; S.forEach((c, k) => { if (c < S[lo]) lo = k; high = Math.max(high, c); });
        S.forEach((c, k) => { if (Math.abs(k - lo) > 1 && c < next && (!k || c <= S[k - 1]) && (k === STEPS - 1 || c <= S[k + 1])) next = c; });
        const l_ = lo ? S[lo - 1] - S[lo] : 0, r_ = lo < STEPS - 1 ? S[lo + 1] - S[lo] : 0, z = skin.from + (lo - REACH) * RUNG + (l_ + r_ > 0 ? RUNG * 0.5 * (l_ - r_) / (l_ + r_) : 0) - here, sharp = (Math.min(next, high) - S[lo]) / Math.max(12, skin.all);
        if (!best || S[lo] + extra < best.c) best = { c: S[lo] + extra, F, z, sharp, lo };
      }
      sure = skin.sure = best.sharp > (skin.sure ? 0.07 : 0.1);
      if (sure && (best.lo < 2 || best.lo > STEPS - 3) && Math.abs(skin.from) < 0.12 * FAR) { skin.from += (best.lo - REACH) * RUNG; for (const s of skin.list) { s.cost.fill(0); s.n = 0; } skin.all = 0; sure = skin.sure = false; } // the true height is near the end of what was tried: on from there
      else if (sure && (best.F === flat || Math.abs(best.z) > RUNG)) { C.set(best.F); C[2] += best.z; }
    }
    for (const m of self.marks) if (!m.trial && m.loose < 0.03 * FAR && m.good > 5) { const r = Math.hypot(m.p[0] - x0, m.p[1] - y0) / wide; if (r < (sure ? 1.5 : 4)) pts.push([(m.p[0] - x0) / wide, (m.p[1] - y0) / wide, m.p[2], m.loose, 1 / (1 + (r / 1.1) ** 6)]); }
    if (pts.length < 8 && !sure) return;
    let sum = 0; for (const p of pts) sum += p[4]; // near ones count; far ones only where there is nothing nearer
    const shape = Math.min(1, sum / 25), z0 = bend ? mean(was) : was[2];
    for (let round = 0; round < 6; round++) {
      A.fill(0); b.fill(0);
      for (let r = 0; r < n; r++) { const q = r === 2 ? 0 : 1 / ((Q || r > 2 ? 1 : 2) * LIKELY[r] * wide) ** 2; A[r * (n + 1)] += q; if (r < 2) b[r] += q * even[r] * wide; }
      { const q = 1 / (0.08 * FAR) ** 2; for (let r = 0; r < n; r++) { b[r] += q * MEAN[r] * z0; for (let c = 0; c < n; c++) A[r * n + c] += q * MEAN[r] * MEAN[c]; } } // and near where it was taken to be
      for (const [x, y, z, l, near] of pts) {
        const T_ = wave(x, y); if (Math.abs(x) > 1.5 || Math.abs(y) > 1.5) T_.fill(0, 3); else for (let r = 3; r < n; r++) T_[r] *= shape; // from far out, or by a few, the lie of the paper can be judged, but not its shape
        let e = z; for (let r = 0; r < n; r++) e -= C[r] * T_[r];
        const v = l * l + (0.008 * FAR) ** 2, q = 1 + e * e / (6 * v), w = near / (v * q * q) / (sure ? Math.max(1, sum / 25, 8 / sum) : Math.max(0.02, sum / 25)); // two or three alone may be wrong together
        for (let r = 0; r < n; r++) { b[r] += w * T_[r] * z; for (let c = 0; c < n; c++) A[r * n + c] += w * T_[r] * T_[c]; }
      }
      if (sure) for (const s of skin.list) if (s.n) {
        s.up = over(s, C, s.up); ask(s, s.up); let z = 0; const T_ = terms; for (let r = 0; r < N_; r++) z += C[r] * T_[r];
        const w = 2 * told.h, q = 2 * (told.h * z - told.g); for (let r = 0; r < N_; r++) { b[r] += q * T_[r]; for (let c = 0; c < N_; c++) A[r * N_ + c] += w * T_[r] * T_[c]; }
      }
      if (!solveBig(A, b, n, C)) return;
    }
    const k = 0.25; for (let r = 0; r < n; r++) was[r] += k * (C[r] - was[r]);
    /* the flat patch that comes nearest to it */
    const at = (X, Y) => { const T_ = wave(X, Y); let z = 0; for (let r = 0; r < n; r++) z += was[r] * T_[r]; return z; }, a = (at(1, 0) - at(-1, 0)) / 2 / wide, d = (at(0, 1) - at(0, -1)) / 2 / wide, m = bend ? mean(was) : was[2];
    self.ground = [a, d, m - a * x0 - d * y0]; if (bend) bend.C = was;
  }

  /* ---- lost: which of the remembered views is this? ---- */
  const small = new Float64Array(48 * 96);
  /* a remembered view, very small, as it would look from `pose` if all of it lay as high as mz; -1 where it was not seen */
  function miniature(key, pose, mz) {
    const L = cur[3], w = L.w, h = L.h, K = key.pyr[3], T = flip(pose.R), o = camOf(pose), kr = key.pose.R, kt = key.pose.t;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      small[i] = -1;
      const d = turn(T, [((x + 0.5) * 8 - 0.5 - ox) / f, ((y + 0.5) * 8 - 0.5 - oy) / f, 1]), l = (mz - o[2]) / d[2];
      if (!(l > 0)) continue;
      const X = o[0] + l * d[0], Y = o[1] + l * d[1], Z = kr[6] * X + kr[7] * Y + kr[8] * mz + kt[2], u = (key.f * (kr[0] * X + kr[1] * Y + kr[2] * mz + kt[0]) / Z + ox + 0.5) / 8 - 0.5, v = (key.f * (kr[3] * X + kr[4] * Y + kr[5] * mz + kt[1]) / Z + oy + 0.5) / 8 - 0.5;
      if (!(Z > 0) || u < 0 || v < 0 || u >= K.w - 1 || v >= K.h - 1) continue;
      const a = u | 0, b = v | 0, s = u - a, t = v - b, k = b * K.w + a, D = K.d; small[i] = (D[k] * (1 - s) + D[k + 1] * s) * (1 - t) + (D[k + K.w] * (1 - s) + D[k + K.w + 1] * s) * t;
    }
  }
  /* A look at the whole picture, so small that ruled lines are gone and only the outlines of things are left: how well does it
     fit when it is pushed about a little? No line can be taken for the next one here */
  const PUSH = 4, SIDE = 2 * PUSH + 1;
  function glance(pose) {
    let key = null, best = 1.6; for (const k of self.keys) { const a = apart(pose, k.pose); if (a < best) { best = a; key = k; } }
    const m = key && unproject([cx, cy], pose); if (!m) return null;
    const p = lift(m), mz = p[2], L = cur[3], w = L.w, h = L.h, fit = new Float64Array(SIDE * SIDE), Z = turn(pose.R, p)[2] + pose.t[2], eye = camOf(pose);
    miniature(key, pose, mz);
    let top = 0;
    for (let sy = -PUSH; sy <= PUSH; sy++) for (let sx = -PUSH; sx <= PUSH; sx++) {
      let n = 0, a = 0, b = 0, aa = 0, ab = 0, bb_ = 0;
      for (let y = PUSH; y < h - PUSH; y++) for (let x = PUSH + (y & 1); x < w - PUSH; x += 2) { const q = small[(y - sy) * w + x - sx]; if (q < 0) continue; const v = L.d[y * w + x]; n++; a += v; b += q; aa += v * v; ab += v * q; bb_ += q * q; }
      if (n < 0.3 * w * h / 2) return null;
      const va = aa - a * a / n, vb = bb_ - b * b / n, i = (sy + PUSH) * SIDE + sx + PUSH;
      fit[i] = (ab - a * b / n) / Math.sqrt(va * vb + n); if (fit[i] > fit[top]) top = i;
    }
    if (fit[top] < 0.4) return null;
    const x0 = top % SIDE, y0 = top / SIDE | 0, mid = (l, r, c) => Math.max(-0.5, Math.min(0.5, 0.5 * (r - l) / Math.max(1e-6, 2 * c - l - r))), at = (x, y) => fit[y * SIDE + x];
    const fx = x0 && x0 < SIDE - 1 ? x0 + mid(at(x0 - 1, y0), at(x0 + 1, y0), at(x0, y0)) : x0, fy = y0 && y0 < SIDE - 1 ? y0 + mid(at(x0, y0 - 1), at(x0, y0 + 1), at(x0, y0)) : y0, k = 8 * Z / f;
    const middle = project(m, 0, pose);
    return {
      best: { R: pose.R, t: [pose.t[0] + (fx - PUSH) * k, pose.t[1] + (fy - PUSH) * k, pose.t[2]] },
      /* how much worse than the best another answer fits */
      worse(q) {
        const c = project(m, 0, q), x = Math.max(0, Math.min(SIDE - 1.001, (c[0] - middle[0]) * k0 / 8 + PUSH)), y = Math.max(0, Math.min(SIDE - 1.001, (c[1] - middle[1]) * k0 / 8 + PUSH)), a = x | 0, b = y | 0, s = x - a, t = y - b;
        return Math.max(0, fit[top] - ((at(a, b) * (1 - s) + at(a + 1, b) * s) * (1 - t) + (at(a, b + 1) * (1 - s) + at(a + 1, b + 1) * s) * t));
      }
    };
  }
  function recognise(look) {
    const L = cur[3], w = L.w, h = L.h, near = self.keys.map(k => [look && k.look ? angleOf(mul(look, flip(k.look))) : 0.01 * k.no, k]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
    const key = near[tried++ % Math.min(near.length, 5)];
    if (!key) return null;
    const R = look && key.look ? square(mul(mul(look, flip(key.look)), key.pose.R)) : key.pose.R, ahead = turn(flip(key.pose.R), [0, 0, 1]), al = meet(key.eye, ahead), m = al ? [key.eye[0] + al * ahead[0], key.eye[1] + al * ahead[1]] : [cx, cy], mz = height(m[0], m[1]), c = turn(R, [m[0], m[1], mz]), dist = turn(key.pose.R, [m[0], m[1], mz])[2] + key.pose.t[2];
    let best = null;
    for (const z of [1, 0.85, 1.18]) {
      /* that view as it would look from here, small, then slid about over the new picture */
      const pose = { R, t: [-c[0], -c[1], z * dist - c[2]] };
      miniature(key, pose, mz);
      for (let sy = -26; sy <= 26; sy += 2) for (let sx = -16; sx <= 16; sx += 2) {
        let n = 0, a = 0, b = 0, aa = 0, ab = 0, b2 = 0;
        for (let y = Math.max(0, sy); y < Math.min(h, h + sy); y += 2) for (let x = Math.max(0, sx), i = y * w + x, j = (y - sy) * w + x - sx; x < Math.min(w, w + sx); x += 2, i += 2, j += 2) { const q = small[j]; if (q < 0) continue; const p = L.d[i]; n++; a += p; b += q; aa += p * p; ab += p * q; b2 += q * q; }
        if (n < 0.3 * w * h / 4) continue;
        const va = aa - a * a / n, vb = b2 - b * b / n, s = (ab - a * b / n) / Math.sqrt(va * vb + 1) * Math.min(1, 0.6 + 0.4 * n / (0.7 * w * h / 4));
        if (!best || s > best.s) best = { s, sx, sy, pose, z };
      }
    }
    if (!best || best.s < 0.45) return null;
    const d = best.z * dist / f * 8;
    return { R, t: [best.pose.t[0] + best.sx * d, best.pose.t[1] + best.sy * d, best.pose.t[2]] };
  }

  /* how different the paper looks from two places: 0 the same, 1 worth remembering again */
  function apart(a, b) {
    const m = unproject([cx, cy], a);
    if (!m) return 9;
    const q = project(m, 0, b), h = height(m[0], m[1]), za = turn(a.R, [m[0], m[1], h])[2] + a.t[2], zb = turn(b.R, [m[0], m[1], h])[2] + b.t[2];
    const tilt = Math.acos(Math.max(-1, Math.min(1, a.R[2] * b.R[2] + a.R[5] * b.R[5] + a.R[8] * b.R[8]))), roll = angleOf(mul(a.R, flip(b.R)));
    return Math.max(tilt / 0.3, roll / 0.55, Math.abs(Math.log2(za / Math.max(1, zb))) / 0.4, Math.hypot(q[0] - cx, q[1] - cy) / (0.35 * Math.min(size[0], size[1])));
  }

  /* one new picture: `grey` is a smaller copy (w x h) of the frame, taken at time `t` (ms). Afterwards self.pose holds the camera's place */
  function step(grey, w, h, t) {
    k0 = w / size[0]; f = self.F * k0; ox = (cx + 0.5) * k0 - 0.5; oy = (cy + 0.5) * k0 - 0.5; clock++; self.clock_ = given ? 0 : (self.clock_ || 0) + 1;
    cur = pyramid(grey, w, h, cur);
    const look = turnAt(t + self.lag);
    if (self.state === "new") {
      if (!given && (!self.pose || look)) begin(look && turn(look, [0, 0, 1]));
      const key = remember(look, true); before = { t, look, pose: self.pose, speed: null };
      count = 0; for (const m of self.marks) if (count < MAX) { const o = obs[count++]; o.m = m; o.x = m.u; o.y = m.v; o.jx = o.jy = 0; o.k = 1; const q = 1 / (m.fine * m.fine); o.ra = m.kind ? q : q; o.rc = m.kind ? q : 0.02; o.rb = 0; }
      settle(self.pose, { R: self.pose.R, t: self.pose.t, sr: 1, st: 1 }, 0, 3); self.doubt = self.marks.length < 12 ? 99 : 1;
      self.weak = self.blind = self.marks.length < 14;
      self.state = "held"; self.quality = 1; if (look) Q = mul(flip(self.pose.R), look);
      return self;
    }
    if (look && !Q && self.state === "held") Q = mul(flip(self.pose.R), before.look || look); // the sensor woke up late
    if (ink.length) layInk();
    const dt = Math.max(1, t - before.t), was = self.pose, by = look && before.look ? mul(look, flip(before.look)) : null;
    let pose = was, sr = 0.03, st = 0.03;
    const from = p => ({ R: p.R, t: p.t, sr, st, whole: look && Q ? square(mul(look, flip(Q))) : null, sd: 0.008 + 0.4 * (by ? angleOf(by) : 0), sc: 0.06 });
    if (self.state === "held") {
      /* first guess: turned as the sensor says, moved on as it was moving */
      const eye = camOf(was), go = before.speed && !self.weak ? before.speed.map(v => v * dt * 0.85) : [0, 0, 0], e = [eye[0] + go[0], eye[1] + go[1], eye[2] + go[2]];
      const R = by ? square(mul(by, was.R)) : before.spin && !self.weak ? square(mul(spin(before.spin.map(v => v * dt * 0.8)), was.R)) : was.R;
      pose = { R, t: turn(R, e).map(v => -v) }; const fast = by ? angleOf(by) : 0;
      sr = by ? 0.0025 + 0.12 * fast : 0.03; st = self.weak ? 0.004 : 0.003 * Math.max(1, dt / 33) ** 1.5 + 0.5 * Math.hypot(...go) / FAR; // a hand does not jump
      const first = pose, prior = from(first), loose = Object.assign({}, prior, { st: 0.03 }), list = choose(first, self.firm && ink.length ? 90 : MAX), NEAR = [[1, 1.6, 4], [0, 1.2, 3]], COARSE = [[3, 1.5, 5], [2, 1.5, 5], [1, 1.5, 4], [0, 1.2, 3]], WIDE = [[3, 2.4, 7], [3, 1.6, 5], ...COARSE.slice(1)];
      const run = (p, how, by_ = prior) => { for (const [up, roomy, soft] of how) p = pass(list, p, by_, up, roomy, soft, up === 0); return p; };
      let most = 0, open_ = 99, best = -1, last = null, view = before.calm ? null : glance(first); const from_ = camOf(first);
      /* how much an answer is worth: how many landmarks agree with it, if they fix every direction; and no line of a ruled page is
         to be taken for the next one, so a leap has to have better reasons than a small step */
      const weigh = (q, other) => {
        last = q; const n = agreed(q), o = leftOpen(q), e = camOf(q); let leap = Math.hypot(e[0] - from_[0], e[1] - from_[1], e[2] - from_[2]) / FAR / st, w = n / (1 + o) * (1 - (o > 0.8 ? 0.6 : 0.12) * Math.min(1, leap * leap / 40));
        const v = other || view; if (v) w *= Math.exp(-10 * v.worse(q));
        if (w > best * (best < 0 ? 1 : 1.02)) { best = w; most = n; open_ = o; pose = q; }
      };
      const good = () => most > 0.8 * (before.agreed || 0) && open_ < Math.max(0.8, 2.5 * (before.open || 9));
      weigh(run(first, before.calm ? NEAR : COARSE));
      if (!before.calm) weigh(run(first, NEAR));
      if (view) weigh(run(view.best, NEAR, loose));
      /* Fewer agree than did a moment ago, or one direction is suddenly open, as when only ruled lines are left: it may have
         settled in a wrong place. Other first guesses are tried */
      if (rest > 0) rest--;
      else if (!self.blind && !good()) {
        if (!view) { view = glance(first); best = -1; const p = pose; weigh(p); if (view) weigh(run(view.best, NEAR, loose)); }
        /* after a stall it is not sure when the picture was taken, so the sensor is also asked a little earlier and later, or not at all */
        const free = Object.assign({}, loose, { sr: 0.03, sd: 0.05, sc: 0.1 }), others = [];
        for (const d of [-45, 45, null]) { const l = d !== null && by ? turnAt(t + self.lag + d) : null, S = l ? square(mul(mul(l, flip(before.look)), was.R)) : d === null ? was.R : null; if (S) { const p = { R: S, t: turn(S, e).map(v => -v) }, v = glance(p); others.push([p, COARSE, free, v]); if (v) others.push([v.best, NEAR, free, v]); } }
        const go_ = k => ({ R, t: turn(R, eye.map((v, i) => v + k * go[i])).map(v => -v) });
        for (const [p, how, by_, v_] of [[first, COARSE], [go_(0), COARSE], [go_(1.7), COARSE], [first, WIDE], ...others]) { weigh(run(p, how, by_ || loose), v_); self.again = (self.again || 0) + 1; if (good()) break; }
        if (!good()) rest = 3; // all that is dear: not for every picture when there is little to go by
      }
      /* the page's lines fit much worse than a moment ago: is it one ruling further on? */
      if (ink.length && self.inkSeen > 30) {
        let v = inkValue(pose, 1.6, 1);
        const fresh = self.known && self.clock_ < 3; // it was found in a picture that is a moment old by now
        if (fresh || (v < 0.8 * (before.fits || 0) && !(before.swept > 0))) {
          for (const p of sweep(first).concat(sweep(pose))) { const q = run(p, [[1, 1.4, 4], [0, 1.2, 3]], loose), w = inkValue(q, 1.6, 1); last = q; if (w > 1.12 * v) { v = w; pose = q; } }
          before.swept = v < 0.8 * (before.fits || 0) ? 4 : 0; self.swept = (self.swept || 0) + 1;
        } else before.swept = Math.max(0, (before.swept || 0) - 1);
        before.fits = before.fits ? before.fits + (v > before.fits ? 0.25 : 0.06) * (v - before.fits) : v;
      }
      if (last !== pose) pose = pass(list, pose, prior, 0, 1, 3, true);
      before.open = open_ < (before.open || 9) ? open_ : (before.open || 9) * 1.03;
      before.agreed = before.agreed ? before.agreed + 0.2 * (most - before.agreed) : most;
      judge(list, pose, look, t, dt, was);
    }
    if (self.state === "lost") {
      const guess = recognise(look);
      if (guess) {
        sr = look ? 0.03 : 0.2; st = 0.25;
        const prior = from(guess), list = choose(guess, MAX).filter(m => !m.trial); let p = guess;
        for (const [up, roomy, soft] of [[3, 2.2, 8], [2, 2, 6], [1, 1.6, 5], [0, 1.4, 3], [0, 1, 3]]) p = pass(list, p, prior, up, roomy, soft, false);
        const got = learn(list, p), sure = got.good / Math.max(1, got.tried); self.sure = sure; self.found = got.good;
        if (got.good >= Math.max(12, Math.min(22, 0.5 * got.tried)) && sure > 0.5 && leftOpen(p) < 3) { self.pose = p; self.state = "held"; self.quality = sure; bad = 0; before = { t, look, pose: p, speed: null, calm: false }; return self; }
      }
      if (by) { const e = camOf(was), R = square(mul(by, was.R)); self.pose = { R, t: turn(R, e).map(v => -v) }; } // meanwhile the sensor alone carries the picture
      before = { t, look, pose: self.pose, speed: null, calm: false };
    }
    return self;
  }
  /* do the page's lines lie where they should? Those that never do were no part of it */
  function judgeInk(pose) {
    if (!ink.length) { self.inkOn = 0; self.astray = 0; return false; }
    const { R, t } = pose, seen = new Map(), sum = [0, 0, 0, 0];
    for (let i = 0; i < count; i++) { const o = obs[i], q = o.m; if (!q.ink) continue; const p = q.p, Z = R[6] * p[0] + R[7] * p[1] + R[8] * p[2] + t[2], x = o.x - f * (R[0] * p[0] + R[1] * p[1] + R[2] * p[2] + t[0]) / Z - ox, y = o.y - f * (R[3] * p[0] + R[4] * p[1] + R[5] * p[2] + t[1]) / Z - oy, r = Math.sqrt((o.ra * x * x + 2 * o.rb * x * y + o.rc * y * y) / (o.ra + o.rc)); if (r < 1.1) seen.set(q, o.dark); }
    for (const q of ink) if (q.seen) { sum[0] += q.w; if (seen.has(q)) sum[1] += q.w; if (q.drawn) { sum[2]++; if (seen.has(q)) sum[3]++; } }
    self.inkOn = sum[1] / Math.max(1, sum[0]); self.drawnOn = sum[2] > 12 ? sum[3] / sum[2] : self.inkOn; self.drawnSeen = sum[2];
    const page = self.inkSeen >= 30 && self.inkOn > 0.42 && (self.drawnOn > 0.4 || self.inkOn > 0.65);
    if (page) for (const q of ink) if (q.seen) { if (seen.has(q)) { q.good = Math.min(60, q.good + 1); q.bad *= 0.98; const d = seen.get(q); q.dark = q.dark ? q.dark + 0.1 * (d - q.dark) : d; } else q.bad = Math.min(60, q.bad + 1); }
    self.astray = self.inkSeen >= 40 && (self.inkOn < 0.35 || (self.drawnOn < 0.35 && self.inkOn < 0.6)) ? self.astray + 1 : page ? 0 : Math.max(0, self.astray - 0.2);
    return page;
  }
  function judge(list, pose, look, t, dt, was) {
    const got = learn(list, pose), sure = got.good / Math.max(1, got.tried); self.sure = sure; self.found = got.good;
    self.doubt = leftOpen(pose); self.quality = got.good < 8 ? 0 : sure; self.weak = self.doubt > (self.weak ? 2.5 : 4) || got.good < 10;
    const page = judgeInk(pose), poor = page ? false : got.good < 9 || sure < 0.22 || (self.doubt > 8 && !self.blind);
    if (page) self.weak = self.doubt > 4;
    if (poor && !self.blind) { if (++bad > 6) { self.state = "lost"; } } else bad = 0;
    if (self.blind && got.good > 25 && sure > 0.5) self.blind = false;
    if (self.blind && ++idle > 8) { // it began on a bare surface: is there something to hold on to by now?
      const all = remember(look, true), n = self.marks.filter(m => m.key === all).length;
      if (n < 20) { self.keys.pop(); self.marks = self.marks.filter(m => m.key !== all); } else { self.keys = [all]; self.marks = self.marks.filter(m => m.key === all); self.blind = self.weak = false; }
    }
    const eye = camOf(pose), old = camOf(was), speed = eye.map((v, i) => (v - old[i]) / dt), seen = mul(pose.R, flip(was.R)), px = f * Math.max(angleOf(seen), Math.hypot(...speed) * dt / FAR);
    if (!poor && look && before.look && !self.weak) learnLag(before.t, t, seen);
    self.pose = pose; self.moved = px;
    before = { t, look, pose, agreed: before.agreed, open: before.open, fits: before.fits, swept: before.swept, speed: poor ? null : before.speed ? speed.map((v, i) => 0.7 * v + 0.3 * before.speed[i]) : speed, spin: twist(seen).map(v => v / dt), calm: !poor && px < 5 && self.doubt < 1 };
    if (!poor && px < 8 && clock % 3 === 1) touch(pose);
    if (busy && !poor) { // the map is set right a little at a time, so that no picture has to wait; the camera moves along with its last view
      const key = self.keys[self.keys.length - 1], { R, t: o } = key.pose; busy--; tidy(1);
      const rel = mul(pose.R, flip(R)), q = turn(rel, o).map((v, i) => pose.t[i] - v); // pose = (rel, q) after the old view
      const N = mul(rel, key.pose.R), m = turn(rel, key.pose.t); if (!page) self.pose = pose = { // the page's own lines need no such help
        R: square(N), t: [m[0] + q[0], m[1] + q[1], m[2] + q[2]] }; before.pose = pose;
    }
    else if (clock % 6 === 0 && !poor) level();
    /* something new to see */
    const short = got.good < 60, far = Math.min(...self.keys.map(k => apart(pose, k.pose)));
    thirst = self.doubt > 2 ? thirst + 1 : 0; // one direction stays open: better to hold on to what is there from here on than to slide on
    if (!poor && ++idle > (short ? 3 : 5) && sure > (short ? 0.35 : 0.5) && (self.doubt < 2 || thirst > 3) && px < (short ? 26 : 9) && (far > (got.good < 45 ? 0.12 : short ? 0.3 : got.good < 80 ? 0.4 : 0.8) || (thirst > 3 && idle > 10))) {
      remember(look, false); busy = 3;
      if (self.keys.length > 14) { const k = self.keys.splice(self.keys[1] === anchor ? 2 : 1, 1)[0]; self.marks = self.marks.filter(m => m.key !== k); }
    }
  }
  /* the lines to be seen now, as places of the paper: what the page is remembered by. `inside`: does a place belong to the page round the figure? */
  function lines(inside, E = Find.lines(cur[0]), pose = self.pose) {
    const out = [];
    for (let i = 0; i < E.n; i++) { const x = (E.x[i] + 0.5) / k0 - 0.5, y = (E.y[i] + 0.5) / k0 - 0.5, p = unproject([x, y], pose); if (!p || !inside(p)) continue; const c = Math.cos(E.way[i]), s = Math.sin(E.way[i]), q = unproject([x - 3 * s, y + 3 * c], pose); if (!q) continue; const a = q[0] - p[0], b = q[1] - p[1], l = Math.hypot(a, b) || 1; out.push({ p, n: [b / l, -a / l], h: 0, k: E.dark[i] }); }
    return out;
  }
  return Object.assign(self, { step, begin, start, feel, turnAt, project, unproject, lift, pin, hold, lines, picture, probe, stop, cm: 40 });
}

/* The paper as if seen from straight above: the part of it from (x0, y0) on, w x h pixels with k of them to one of the
   frame's. `net` says where in the frame its knots are, every CELL pixels; in between it is even enough */
const CELL_ = 24;
function net(who, area) {
  const nx = Math.ceil(area.w / CELL_) + 1, ny = Math.ceil(area.h / CELL_) + 1, at = new Float32Array(2 * nx * ny), { R, t } = who.pose;
  for (let j = 0, o = 0; j < ny; j++) for (let i = 0; i < nx; i++, o += 2) {
    const p = who.lift([area.x0 + i * CELL_ / area.k, area.y0 + j * CELL_ / area.k]), Z = R[6] * p[0] + R[7] * p[1] + R[8] * p[2] + t[2], z = Z > 20 ? Z : NaN;
    at[o] = who.F * (R[0] * p[0] + R[1] * p[1] + R[2] * p[2] + t[0]) / z + who.cx; at[o + 1] = who.F * (R[3] * p[0] + R[4] * p[1] + R[5] * p[2] + t[1]) / z + who.cy;
  }
  return { nx, ny, at, cell: CELL_ };
}
/* taken out of the frame's picture (red, green, blue and one more for each pixel) and lightly smoothed. `tone`: see js/trace.js. What is out of
   sight is left plain, so that nothing is ever found there. js/hologram3d.js does the same much faster where it can */
const shelf = {}, roomFor = n => shelf.a && shelf.a.length === n ? shelf.a : (shelf.a = new Uint8Array(n));
function above(frame, who, area, tone) {
  const [r_, g_, b_] = tone || [0, 1, 0], aw = area.w, ah = area.h, raw = roomFor(aw * ah), d = new Uint8Array(aw * ah), w = frame.width, h = frame.height, D = frame.data, W = 4 * w, N = net(who, area), a = N.at;
  for (let j = 0, o = 0; j < ah; j++) {
    const b = Math.min(N.ny - 2, j / CELL_ | 0), t = j / CELL_ - b;
    for (let i = 0; i < aw; i++, o++) {
      const c = Math.min(N.nx - 2, i / CELL_ | 0), s = i / CELL_ - c, k = 2 * (b * N.nx + c), m = k + 2 * N.nx;
      const u = (a[k] * (1 - s) + a[k + 2] * s) * (1 - t) + (a[m] * (1 - s) + a[m + 2] * s) * t, v = (a[k + 1] * (1 - s) + a[k + 3] * s) * (1 - t) + (a[m + 1] * (1 - s) + a[m + 3] * s) * t;
      if (!(u >= 0 && v >= 0 && u < w - 1 && v < h - 1)) { raw[o] = 200; continue; }
      const e = u | 0, f = v | 0, p = u - e, q = v - f, m0 = f * W + 4 * e, w0 = (1 - p) * (1 - q), w1 = p * (1 - q), w2 = (1 - p) * q, w3 = p * q, n = m0 + W;
      raw[o] = Math.min(255, 0.5 + Math.max(r_ * (D[m0] * w0 + D[m0 + 4] * w1 + D[n] * w2 + D[n + 4] * w3), g_ * (D[m0 + 1] * w0 + D[m0 + 5] * w1 + D[n + 1] * w2 + D[n + 5] * w3), b_ * (D[m0 + 2] * w0 + D[m0 + 6] * w1 + D[n + 2] * w2 + D[n + 6] * w3)));
    }
  }
  d.set(raw);
  for (let y = 1; y < ah - 1; y++) for (let x = 1, i = y * aw + 1; x < aw - 1; x++, i++)
    d[i] = (4 * raw[i] + 2 * (raw[i - 1] + raw[i + 1] + raw[i - aw] + raw[i + aw]) + raw[i - aw - 1] + raw[i - aw + 1] + raw[i + aw - 1] + raw[i + aw + 1]) >> 4;
  return { d, w: aw, h: ah };
}
const api = { follower, above, net, cameraFromAngles, mul, turn, flip, spin };
if (typeof module === "object" && module.exports) module.exports = api; else g.Track = api;
})(this);
