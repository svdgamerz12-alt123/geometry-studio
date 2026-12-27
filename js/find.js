/* Finds the student's own drawing in a camera picture, free of any screen code. What the figure looks like is known, so it is
   looked for as a whole: turned, near or far, seen at a slant, half hidden, among ruled lines and print. It answers with
   the camera's place over the paper, or with null when it is not sure. It runs in a worker (js/find.js itself), so the
   picture on the screen never waits for it.

   A pose { R, t } takes a place of the paper (x right, y down, z away from the camera, in centimetres) to the camera:
   c = R p + t, seen at F c.x / c.z + cx. */
(function (g) {
"use strict";
const mul = (a, b) => { const o = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return o; };
const unit = v => { const d = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / d, v[1] / d, v[2] / d]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function spin(w) {
  const a = Math.hypot(w[0], w[1], w[2]); if (a < 1e-12) return [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const [x, y, z] = [w[0] / a, w[1] / a, w[2] / a], c = Math.cos(a), s = Math.sin(a), k = 1 - c;
  return [c + x * x * k, x * y * k - z * s, x * z * k + y * s, y * x * k + z * s, c + y * y * k, y * z * k - x * s, z * x * k - y * s, z * y * k + x * s, c + z * z * k];
}
/* the turn of a camera over a level table; `up`: the way up in the camera's own terms. The paper's x runs to the camera's right */
function level(up) {
  const z = [-up[0], -up[1], -up[2]], x = unit([1 - z[0] * z[0], -z[0] * z[1], -z[0] * z[2]]), y = cross(z, x);
  return [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]];
}

/* ---------- lines in the picture ---------- */
/* every place on a thin dark line, with the way the line runs (0 .. 12, half a turn) and how dark it is.
   Print and the grain of cloth give short, crooked pieces; pencil and rulings give long ones: pieces are linked up and measured */
const BINS = 12;
function lines(I) {
  const { w, h } = I, n = w * h, a = new Float32Array(n), b = new Float32Array(n), d = I.d;
  /* softened, five wide */
  for (let y = 0; y < h; y++) for (let x = 2, i = y * w + 2; x < w - 2; x++, i++) a[i] = (d[i - 2] + d[i + 2] + 4 * (d[i - 1] + d[i + 1]) + 6 * d[i]) / 16;
  for (let y = 2; y < h - 2; y++) for (let x = 2, i = y * w + 2; x < w - 2; x++, i++) b[i] = (a[i - 2 * w] + a[i + 2 * w] + 4 * (a[i - w] + a[i + w]) + 6 * a[i]) / 16;
  const dark = new Float32Array(n), way = new Float32Array(n);
  let sum = 0, many = 0;
  for (let y = 4; y < h - 4; y++) for (let x = 4, i = y * w + 4; x < w - 4; x++, i++) {
    const xx = b[i - 1] + b[i + 1] - 2 * b[i], yy = b[i - w] + b[i + w] - 2 * b[i], xy = (b[i + w + 1] + b[i - w - 1] - b[i + w - 1] - b[i - w + 1]) / 4;
    const m = (xx + yy) / 2, r = Math.sqrt((xx - yy) * (xx - yy) / 4 + xy * xy), l = m + r; // the greatest bend, across the line
    if ((x & 3) === 0 && (y & 3) === 0) { sum += Math.min(3, Math.abs(xx)); many++; }
    if (l > 0.6 && Math.abs(m - r) < 0.7 * l) { dark[i] = l; way[i] = 0.5 * Math.atan2(2 * xy, xx - yy); }
  }
  const least = Math.max(0.9, 2.2 * sum / many), keep = new Uint8Array(n), list = [];
  for (let y = 5; y < h - 5; y++) for (let x = 5, i = y * w + 5; x < w - 5; x++, i++) {
    const l = dark[i]; if (l < least) continue;
    const c = Math.cos(way[i]), s = Math.sin(way[i]), at = k => { const u = x + k * c, v = y + k * s, p = u | 0, q = v | 0, e = u - p, f = v - q, j = q * w + p; return (dark[j] * (1 - e) + dark[j + 1] * e) * (1 - f) + (dark[j + w] * (1 - e) + dark[j + w + 1] * e) * f; };
    if (l >= at(1) && l > at(-1)) { keep[i] = 1; list.push(i); }
  }
  /* linked pieces: how many dots each has */
  const mark = new Int32Array(n), stack = [], out = { n: 0, x: null, y: null, way: null, dark: null, least };
  const good = []; let name = 0;
  for (const s of list) {
    if (mark[s]) continue; name++; mark[s] = name; stack.push(s); const piece = [];
    while (stack.length) { const i = stack.pop(); piece.push(i); for (const j of [i - 1, i + 1, i - w, i + w, i - w - 1, i - w + 1, i + w - 1, i + w + 1]) if (keep[j] && !mark[j]) { let t = Math.abs(way[i] - way[j]); t = Math.min(t, Math.PI - t); if (t < 0.6) { mark[j] = name; stack.push(j); } } }
    if (piece.length >= 9) for (const i of piece) good.push(i);
  }
  out.n = good.length; out.x = Float32Array.from(good, i => i % w); out.y = Float32Array.from(good, i => (i / w) | 0); out.way = Float32Array.from(good, i => way[i]); out.dark = Float32Array.from(good, i => dark[i]);
  return out;
}

/* ---------- the search ---------- */
/* For every direction a small map of how near the next line running that way is. `to`: takes a place of the picture and a
   direction across the line there to the map's own */
function maps(E, W, H, to) {
  const m = Array.from({ length: BINS }, () => new Uint8Array(W * H).fill(255));
  for (let i = 0; i < E.n; i++) {
    const p = to(E.x[i], E.y[i], E.way[i]); if (!p) continue;
    const x = Math.round(p[0]), y = Math.round(p[1]); if (x < 1 || y < 1 || x > W - 2 || y > H - 2) continue;
    const t = ((p[2] / Math.PI % 1) + 1) % 1 * BINS, k = Math.floor(t) % BINS, f = t - Math.floor(t), o = y * W + x;
    m[k][o] = 0; const near = f > 0.5 ? (k + 1) % BINS : (k + BINS - 1) % BINS; m[near][o] = Math.min(m[near][o], 1);
  }
  for (const d of m) { // the distance to the next one, in thirds of a dot
    for (let y = 1; y < H - 1; y++) for (let x = 1, i = y * W + 1; x < W - 1; x++, i++) { let v = d[i]; if (d[i - 1] + 3 < v) v = d[i - 1] + 3; if (d[i - W] + 3 < v) v = d[i - W] + 3; if (d[i - W - 1] + 4 < v) v = d[i - W - 1] + 4; if (d[i - W + 1] + 4 < v) v = d[i - W + 1] + 4; d[i] = v; }
    for (let y = H - 2; y > 0; y--) for (let x = W - 2, i = y * W + x; x > 0; x--, i--) { let v = d[i]; if (d[i + 1] + 3 < v) v = d[i + 1] + 3; if (d[i + W] + 3 < v) v = d[i + W] + 3; if (d[i + W + 1] + 4 < v) v = d[i + W + 1] + 4; if (d[i + W - 1] + 4 < v) v = d[i + W - 1] + 4; d[i] = v; }
  }
  return m;
}
/* I: { d, w, h } grey; o: { F, up, model: [{ p, n, s (which stroke), end }], far: [least, most] px to the cm, turn: [middle, reach], at: null or [x, y, reach] } */
function search(I, o) {
  const cx = I.w / 2 - 0.5, cy = I.h / 2 - 0.5, F = o.F, E = o.lines || lines(I), R = o.up ? level(o.up) : [1, 0, 0, 0, 1, 0, 0, 0, 1], out = [];
  /* the paper as from straight above, a quarter as fine: a place X, Y of it (dots of the picture, from its middle) is seen along R [X, Y, F'] */
  const K = o.fine || 4, z = [R[2], R[5], R[8]], W = Math.ceil(1.5 * I.w / K), H = Math.ceil(1.5 * I.h / K);
  /* the middle of the picture stays the middle: a ray d meets the level paper at F d / (d . z), measured from where the middle ray meets it */
  const mid = 1 / z[2], onPaper = (x, y) => { const d = [(x - cx) / F, (y - cy) / F, 1], l = d[0] * z[0] + d[1] * z[1] + d[2] * z[2]; if (l < 0.2) return null; const q = [d[0] / l, d[1] / l, d[2] / l]; return [R[0] * q[0] + R[3] * q[1] + R[6] * q[2], R[1] * q[0] + R[4] * q[1] + R[7] * q[2]]; };
  const m0 = onPaper(cx, cy), S = F * z[2] / K; // dots of the map to one unit of height
  const to = (x, y, a) => { const p = onPaper(x, y), q = onPaper(x - Math.sin(a), y + Math.cos(a)); if (!p || !q) return null; return [(p[0] - m0[0]) * S + W / 2, (p[1] - m0[1]) * S + H / 2, Math.atan2(q[1] - p[1], q[0] - p[0]) + Math.PI / 2]; };
  const M = maps(E, W, H, to), REACH = 12; // thirds of a dot
  /* how likely a place chosen blindly is to have such a line near: ruled paper has one everywhere */
  const near = new Float32Array(256); for (let v = 0; v < 256; v++) near[v] = v > REACH ? 0 : 1 - v / (REACH + 1);
  let x0 = W, x1 = 0, y0 = H, y1 = 0; for (let i = 0; i < E.n; i++) { const p = to(E.x[i], E.y[i], 0); if (!p) continue; x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  x0 = Math.max(1, x0 | 0); y0 = Math.max(1, y0 | 0); x1 = Math.min(W - 2, x1 | 0); y1 = Math.min(H - 2, y1 | 0); if (x1 - x0 < 20 || y1 - y0 < 20) return out;
  const blind = M.map(d => { let s = 0, n = 0; for (let y = y0; y < y1; y += 2) for (let x = x0; x < x1; x += 2) { s += near[d[y * W + x]]; n++; } return s / Math.max(1, n); });
  const T = M.map((d, k) => { const f = new Float32Array(W * H), b = blind[k], g_ = 1 / Math.max(0.15, 1 - b); for (let i = 0; i < f.length; i++) f[i] = (near[d[i]] - b) * g_; return f; });
  const all = o.model, few = all.filter((_, i) => i % Math.max(1, Math.round(all.length / 28)) === 0), mx = all.reduce((t, q) => t + q.p[0], 0) / all.length, my = all.reduce((t, q) => t + q.p[1], 0) / all.length;
  const [mid_, reach] = o.turn || [0, Math.PI], dt = 0.11, [lo, hi] = o.far, ds = 1.085, best = [];
  const lay = (list, a, s) => { // places of the model on the map, and which map
    const c = Math.cos(a) * s / K, n = Math.sin(a) * s / K, X = new Int32Array(list.length), Y = new Int32Array(list.length), B = new Uint8Array(list.length);
    list.forEach((q, i) => { X[i] = Math.round(c * (q.p[0] - mx) - n * (q.p[1] - my)); Y[i] = Math.round(n * (q.p[0] - mx) + c * (q.p[1] - my)); B[i] = Math.floor((((Math.atan2(q.n[1], q.n[0]) + a) / Math.PI) % 1 + 1) % 1 * BINS) % BINS; });
    return { X, Y, B, n: list.length };
  };
  const value = (L, x, y) => { let s = 0; for (let i = 0; i < L.n; i++) { const u = x + L.X[i], v = y + L.Y[i]; if (u > 0 && v > 0 && u < W && v < H) s += T[L.B[i]][v * W + u]; } return s / L.n; };
  /* the same maps in one block with an empty border round each, wide enough for the model at its largest: the rough search
     below then needs no test for the edges, and is several times as fast */
  const R_ = Math.ceil(Math.max(...all.map(q => Math.hypot(q.p[0] - mx, q.p[1] - my))) * hi * 1.1 / K) + 2, WP = W + 2 * R_, AREA = WP * (H + 2 * R_), A = new Float32Array(AREA * T.length);
  T.forEach((f, k) => { for (let y = 1; y < H; y++) A.set(f.subarray(y * W + 1, y * W + W), k * AREA + (y + R_) * WP + R_ + 1); });
  let floor = 0.25;
  if (o.at) { const p = to(o.at[0], o.at[1], 0), r = o.at[2] / K; if (p) { x0 = Math.max(x0, Math.round(p[0] - r)); x1 = Math.min(x1, Math.round(p[0] + r)); y0 = Math.max(y0, Math.round(p[1] - r)); y1 = Math.min(y1, Math.round(p[1] + r)); } } // the middle of the model is known to lie near
  for (let a = mid_ - reach; a <= mid_ + reach + 1e-9; a += dt) for (let s = lo; s <= hi * 1.001; s *= ds) {
    const L = lay(few, a, s), n = L.n, half = n >> 1, at = new Int32Array(n);
    for (let i = 0; i < n; i++) at[i] = L.B[i] * AREA + L.Y[i] * WP + L.X[i];
    for (let y = y0; y <= y1; y += 2) for (let x = x0, base = (y + R_) * WP + x0 + R_; x <= x1; x += 2, base += 2) {
      let t = 0;
      for (let i = 0; i < half; i++) t += A[base + at[i]];
      if (t < 0.5 * floor * half) continue;
      for (let i = half; i < n; i++) t += A[base + at[i]];
      t /= n; if (t < floor) continue;
      best.push({ v: t, a, s, x, y }); if (best.length > 600) { best.sort((p, q) => q.v - p.v); best.length = 200; floor = best[199].v; }
    }
  }
  best.sort((p, q) => q.v - p.v);
  const kept = [];
  for (const b of best) {
    if (kept.some(k => Math.abs(k.x - b.x) < 4 && Math.abs(k.y - b.y) < 4 && Math.abs(k.a - b.a) < 0.2 && Math.abs(Math.log(k.s / b.s)) < 0.12)) continue;
    /* a little about, with every place of the model */
    let c = Object.assign({}, b); c.v = value(lay(all, c.a, c.s), c.x, c.y);
    for (let [da, dk] = [dt / 2, 0.042], r = 0; r < 3; r++, da /= 2, dk /= 2) for (let again = 0; again < 3; again++) {
      const from = c.v; for (const [p, q] of [[da, 0], [-da, 0], [0, dk], [0, -dk], [0, 0]]) { const L = lay(all, c.a + p, c.s * (1 + q)); for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const v = value(L, c.x + x, c.y + y); if (v > c.v + 1e-6) c = { v, a: c.a + p, s: c.s * (1 + q), x: c.x + x, y: c.y + y }; } }
      if (c.v === from) break;
    }
    kept.push(c); if (kept.length >= 14) break;
  }
  kept.sort((p, q) => q.v - p.v);
  for (const k of kept) { // as a camera's place: the paper's own x and y are turned by a about its z
    const c = Math.cos(k.a), n = Math.sin(k.a), Z = F * z[2] / k.s * 1, R_ = mul(R, [c, -n, 0, n, c, 0, 0, 0, 1]);
    /* the model's middle lies at (X, Y) of the paper, in cm from where the middle ray meets it */
    const X = (k.x - W / 2) * K / k.s, Y = (k.y - H / 2) * K / k.s, far = Z / z[2], p = [R[0] * X + R[1] * Y, R[3] * X + R[4] * Y, R[6] * X + R[7] * Y + far], q = [R_[0] * mx + R_[1] * my, R_[3] * mx + R_[4] * my, R_[6] * mx + R_[7] * my];
    out.push({ v: k.v, a: k.a, s: k.s, R: R_, t: [p[0] - q[0], p[1] - q[1], p[2] - q[2]] });
  }
  out.lines = E;
  return out;
}

/* ---------- the exact fit ---------- */
/* the dark thin lines that cross the way from (u, v) along (nx, ny), up to `reach` dots off; each is averaged along its own
   direction, so that a line merely crossing does not count. Places go to `where`, strengths to `how`; the number found is returned */
const prof = new Float32Array(128), rr = new Float32Array(128), where = new Float32Array(8), how = new Float32Array(8);
function across(I, u, v, nx, ny, reach, gap, least) {
  const { d, w, h } = I, n = Math.min(120, 2 * Math.ceil(reach + gap) + 1), mid = (n - 1) / 2, far = mid + 4;
  if (u < far || v < far || u > w - 2 - far || v > h - 2 - far) return -1;
  for (let i = 0; i < n; i++) {
    let s = 0; const t = i - mid, U = u + nx * t, V = v + ny * t;
    for (let k = -2; k <= 2; k++) { const x = U - 1.3 * k * ny, y = V + 1.3 * k * nx, a = x | 0, b = y | 0, e = x - a, f = y - b, j = b * w + a; s += (d[j] * (1 - e) + d[j + 1] * e) * (1 - f) + (d[j + w] * (1 - e) + d[j + w + 1] * e) * f; }
    prof[i] = s / 5;
  }
  const G = Math.round(gap); let m = 0;
  for (let i = G; i < n - G; i++) rr[i] = Math.min(prof[i - G], prof[i + G]) - prof[i];
  for (let i = G; i < n - G; i++) {
    const c = rr[i], l = i > G ? rr[i - 1] : -1, r = i < n - G - 1 ? rr[i + 1] : -1;
    if (c < least || c < l || c <= r) continue;
    const q = l - 2 * c + r, off = q < -1e-6 ? Math.max(-0.5, Math.min(0.5, 0.5 * (l - r) / q)) : 0, at = i + off - mid;
    if (Math.abs(at) > reach) continue;
    if (m < 8) { where[m] = at; how[m] = c; m++; }
  }
  return m;
}
function solve6(H, b, n, x) {
  const L = new Float64Array(n * n), y = new Float64Array(n);
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = H[i * n + j]; for (let k = 0; k < j; k++) s -= L[i * n + k] * L[j * n + k]; if (i === j) { if (!(s > 1e-12)) return false; L[i * n + i] = Math.sqrt(s); } else L[i * n + j] = s / L[j * n + j]; }
  for (let i = 0; i < n; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= L[i * n + k] * y[k]; y[i] = s / L[i * n + i]; }
  for (let i = n - 1; i >= 0; i--) { let s = y[i]; for (let k = i + 1; k < n; k++) s -= L[k * n + i] * x[k]; x[i] = s / L[i * n + i]; }
  return true;
}
/* The camera's place is moved until the model lies on the lines of the picture. `slant`: how far (radians) the paper may lean
   from where it was thought to; reaches: how far off a line may be, in centimetres, round by round. `off` tells for every place
   of the model how far off its line is in the end, in centimetres; NaN: none there, or out of sight */
function fit(I, o, pose, reaches, slant) {
  const { F, model } = o, cx = I.w / 2 - 0.5, cy = I.h / 2 - 0.5; let R = pose.R.slice(), t = pose.t.slice(); const R0 = R.slice();
  const H = new Float64Array(36), b = new Float64Array(6), x = new Float64Array(6), J = new Float64Array(6), Z0 = t[2], tight = o.least || threshold(I), off = new Float32Array(model.length), dark = new Float32Array(model.length), inView = new Uint8Array(model.length);
  let seen = 0, info = null;
  for (const reach of reaches) {
    const hits = [];
    seen = 0; off.fill(NaN); inView.fill(0);
    for (let j = 0; j < model.length; j++) {
      const q = model[j], X = R[0] * q.p[0] + R[1] * q.p[1] + t[0], Y = R[3] * q.p[0] + R[4] * q.p[1] + t[1], Z = R[6] * q.p[0] + R[7] * q.p[1] + t[2]; if (!(Z > 1)) return null;
      const u = F * X / Z + cx, v = F * Y / Z + cy, X2 = X - 0.1 * (R[0] * q.n[1] - R[1] * q.n[0]), Y2 = Y - 0.1 * (R[3] * q.n[1] - R[4] * q.n[0]), Z2 = Z - 0.1 * (R[6] * q.n[1] - R[7] * q.n[0]);
      let nx = -(F * Y2 / Z2 + cy - v), ny = F * X2 / Z2 + cx - u; const l = Math.hypot(nx, ny) || 1, s = F / Z; nx /= l; ny /= l;
      const m = across(I, u, v, nx, ny, reach * s, Math.max(2, 0.09 * s), tight); if (m < 0) continue; seen++; inView[j] = 1;
      if (m) hits.push({ j, q, nx, ny, u, v, m, w: Array.from(where.subarray(0, m)), h: Array.from(how.subarray(0, m)), s });
    }
    if (hits.length < 6) return null;
    for (let round = 0; round < 5; round++) {
      H.fill(0); b.fill(0);
      for (const e of hits) {
        const p = e.q.p, X = R[0] * p[0] + R[1] * p[1] + t[0], Y = R[3] * p[0] + R[4] * p[1] + t[1], Z = R[6] * p[0] + R[7] * p[1] + t[2], a = X / Z, c = Y / Z;
        const now = (F * a + cx - e.u) * e.nx + (F * c + cy - e.v) * e.ny; let r = 1e9; for (let i = 0; i < e.m; i++) if (Math.abs(e.w[i] - now) < Math.abs(r)) { r = e.w[i] - now; dark[e.j] = e.h[i]; }
        const k = 0.35 * reach * e.s + 0.6, q = 1 + r * r / (k * k), w = 1 / (q * q); off[e.j] = r / e.s;
        const A = F * e.nx, B = F * e.ny; // turned by w (about the camera), moved by v: the place moves by w x c + v
        J[0] = -A * a * c - B * (1 + c * c); J[1] = A * (1 + a * a) + B * a * c; J[2] = -A * c + B * a; J[3] = A / Z * Z0; J[4] = B / Z * Z0; J[5] = -(A * a + B * c) / Z * Z0;
        for (let i = 0; i < 6; i++) { b[i] += w * J[i] * r; for (let j = 0; j <= i; j++) H[i * 6 + j] += w * J[i] * J[j]; }
      }
      /* the paper leans as it was thought to, more or less: z of the paper in the camera's terms */
      { const z = [R[2], R[5], R[8]], z0 = [R0[2], R0[5], R0[8]], c = cross(z, z0), w = hits.length * 0.5 / (slant * slant * 40); for (let i = 0; i < 3; i++) { b[i] += w * c[i]; for (let j = 0; j <= i; j++) H[i * 6 + j] += w * ((i === j ? 1 : 0) - z[i] * z[j]); } }
      for (let i = 0; i < 6; i++) H[i * 7] += 1e-3;
      info = H.slice();
      if (!solve6(H, b, 6, x)) return null;
      const D = spin([x[0], x[1], x[2]]); R = mul(D, R); t = [D[0] * t[0] + D[1] * t[1] + D[2] * t[2] + x[3] * Z0, D[3] * t[0] + D[4] * t[1] + D[5] * t[2] + x[4] * Z0, D[6] * t[0] + D[7] * t[1] + D[8] * t[2] + x[5] * Z0];
      if (F * Math.max(...x.map(Math.abs)) < 0.02) break;
    }
  }
  let on = 0, sum = 0; for (const r of off) if (Math.abs(r) < 0.13) { on++; sum += r * r; }
  return { R, t, off, dark, inView, on: on / Math.max(1, seen), seen: seen / model.length, rms: Math.sqrt(sum / Math.max(1, on)), info, Z0 };
}
/* How far the figure could still be shifted without anything in the picture speaking against it, in dots at the place p: a lone
   straight line may slide along itself */
function open(I, o, f, p) {
  const { R, t } = f, F = o.F, X = R[0] * p[0] + R[1] * p[1] + t[0], Y = R[3] * p[0] + R[4] * p[1] + t[1], Z = R[6] * p[0] + R[7] * p[1] + t[2], a = X / Z, b = Y / Z, y = new Float64Array(6); let most = 0;
  for (const row of [[-F * a * b, F * (1 + a * a), -F * b, F / Z * f.Z0, 0, -F * a / Z * f.Z0], [-F * (1 + b * b), F * a * b, F * a, 0, F / Z * f.Z0, -F * b / Z * f.Z0]]) { if (!solve6(f.info, row, 6, y)) return 99; let q = 0; for (let i = 0; i < 6; i++) q += y[i] * row[i]; most = Math.max(most, q); }
  return Math.sqrt(most);
}

/* ---------- is the drawing there? ---------- */
/* o: { F, up, model: [{ p, n, s }], far, turn, strict }. s: the stroke a place belongs to; every one of them has to be there, or -1:
   something else on the page that was seen beside the drawing earlier, which helps if it is still there. */
function look(I, o) {
  const E = lines(I); if (E.n < 60) return null;
  const drawn = o.model.filter(q => q.s >= 0), least = threshold(I), of = Object.assign({}, o, { least }), found = [];
  const ups = o.up ? [o.up] : [0, 0.4].map(a => [0, -Math.sin(a), -Math.cos(a)]);
  for (const up of ups) for (const c of search(I, Object.assign({}, o, { up, lines: E }))) found.push(c);
  found.sort((a, b) => b.v - a.v);
  /* ruled paper has many lines running one way, which look the same one line further down: of what else is on the page, every direction gets the same say */
  const way = o.model.map(q => Math.round(((Math.atan2(q.n[1], q.n[0]) / Math.PI) % 1 + 1) % 1 * 6) % 6), many = [0, 0, 0, 0, 0, 0]; let rest = 0; o.model.forEach((q, i) => { if (q.s < 0) { many[way[i]]++; rest++; } });
  const say = o.model.map((q, i) => q.s >= 0 ? 1 : Math.min(2.5, Math.max(4, rest / 6) / many[way[i]]));
  const good = [];
  const half = Object.assign({}, of, { model: o.model.filter((q, i) => i % Math.max(1, Math.round(o.model.length / 60)) === 0) });
  const rough = found.slice(0, o.at ? 8 : 14).map(c => fit(I, half, c, [0.6, 0.32], o.slant || 0.2)).filter(f => f && f.seen > 0.3).sort((a, b) => b.on * (0.5 + b.seen) - a.on * (0.5 + a.seen));
  const at = (f, p) => [0, 1, 2].map(i => f.R[3 * i] * p[0] + f.R[3 * i + 1] * p[1] + f.t[i]), ends = [drawn[0], drawn[drawn.length >> 2], drawn[drawn.length >> 1], drawn[drawn.length * 3 >> 2], drawn[drawn.length - 1]].map(q => q.p);
  const unlike = (e, f) => Math.max(...ends.map(p => { const a = at(e, p), b = at(f, p); return Math.hypot(a[0] / a[2] - b[0] / b[2], a[1] / a[2] - b[1] / b[2]) * a[2]; }));
  const apart = []; for (const r of rough) { if (apart.length < (o.at ? 4 : o.rest && o.rest.length ? 9 : 6) && !apart.some(a => unlike(a, r) < 0.3)) apart.push(r); } // a few that differ: the best must stand out from the others
  for (const c of apart) {
    const f = fit(I, of, c, [0.22, 0.13], o.slant || 0.2); if (!f || f.seen < 0.35) continue;
    /* a pencil line is darker than a ruling: what is remembered to be dark has to be darker than the rest here too */
    const than = []; for (let i = 0; i < f.off.length; i++) if (f.inView[i] && o.model[i].h && Math.abs(f.off[i]) < 0.13) than.push(Math.log(f.dark[i] / o.model[i].h)); than.sort((p, q) => p - q); const mid = than[than.length >> 1] || 0;
    let a = 0, b = 0; for (let i = 0; i < f.off.length; i++) if (f.inView[i]) { a += say[i]; if (Math.abs(f.off[i]) < 0.13) b += say[i] * (o.model[i].h ? Math.max(0.25, Math.min(1, 1.45 - 1.5 * Math.abs(Math.log(f.dark[i] / o.model[i].h) - mid))) : 1); }
    f.v = b / Math.max(1e-9, a) * Math.min(1, 0.6 + 0.4 * f.seen / 0.8) * evenness(f, o.model); good.push(f);
  }
  if (o.rest && o.rest.length) for (const f of good) f.more = f.v > 0.6 ? more(I, o, f, least) : 0;
  good.sort((a, b) => worth(b) - worth(a));
  const best = good[0]; if (!best) return null;
  /* two places that the whole figure brings together were one place all along, and no rivals */
  const refined = f => { if (f.more >= 8 && drawn.length === o.model.length) whole(I, of, f, unlike); return f; }; // a remembered page pins the lean already
  refined(best);
  const other = good.find(f => f !== best && unlike(best, refined(f)) > 0.5); best.rival = other ? other.v : 0;
  best.lead = worth(best) - (other ? worth(other) : 0);
  /* how much of the drawing that is looked for lies inside the picture */
  { let a = 0, b = 0; o.model.forEach((q, i) => { if (q.s < 0 || q.s >= (o.first || Infinity)) return; a++; if (best.inView[i]) b++; }); best.inside = a ? b / a : 0; }
  /* stroke by stroke */
  const n = {}, m = {}; o.model.forEach((q, i) => { if (q.s < 0 || !best.inView[i]) return; n[q.s] = (n[q.s] || 0) + 1; if (Math.abs(best.off[i]) < 0.15) m[q.s] = (m[q.s] || 0) + 1; });
  best.share = Object.keys(n).length ? Math.min(...Object.keys(n).map(k => n[k] < 5 ? 1 : (m[k] || 0) / n[k])) : 0;
  { let a = 0, b = 0, c = 0, d = 0; const most = many.indexOf(Math.max(...many));
    o.model.forEach((q, i) => { if (q.s < 0 && best.inView[i]) { const on = Math.abs(best.off[i]) < 0.13, k = (way[i] - most + 6) % 6; a++; if (on) b++; if (k > 1 && k < 5) { c++; if (on) d++; } } });
    best.pageIn = a; best.pageOn = a ? b / a : 1; best.crossOn = c >= 8 ? d / c : 1; best.shares = Object.keys(n).map(k => +((m[k] || 0) / n[k]).toFixed(2)); }
  best.open = Math.max(...ends.map(p => open(I, o, best, p))) / (o.F / best.t[2]) * 0.6; // cm, for lines found to within half a dot
  /* placed for the first time, or anew, the first drawing has to be in the picture as a whole: a part of something else that runs
     out of the picture proves nothing */
  best.sure = best.v > 0.78 && best.share > 0.85 && best.lead > (o.model.length > 1.6 * drawn.length ? 0.12 : 0.08) && best.open < 0.12 && (best.pageIn < 30 || (best.pageOn > 0.72 && best.crossOn > 0.5)) && (!o.whole || best.inside > 0.97);
  if (o.lone) best.sure = false; // straight lines all one way: on ruled paper they cannot be told from the rulings, so no guess is made
  delete best.seenRest;
  return best;
}
/* With much of the figure on the page, the place is fitted once more to all of it that was seen. The first drawing alone cannot
   tell how the page leans; the whole figure can. */
function whole(I, o, best, unlike) {
  const model = o.model.concat(best.seenRest), f = fit(I, Object.assign({}, o, { model }), best, [0.45, 0.3, 0.2, 0.13], o.slant || 0.2);
  if (!f || unlike(best, f) > 1) return;
  let was = 0, now = 0; o.model.forEach((q, i) => { if (q.s < 0) return; if (Math.abs(best.off[i]) < 0.15) was++; if (Math.abs(f.off[i]) < 0.15) now++; });
  if (now < 0.85 * was) return; // the first drawing must stay where it was
  best.R = f.R; best.t = f.t;
}
/* one hand with one pencil drew every stroke: a place where one of them is much fainter than the others has most likely
   taken a ruling of the page for a line of the drawing */
function evenness(f, model) {
  const dark = {}; for (let i = 0; i < f.off.length; i++) if (f.inView[i] && model[i].s >= 0 && Math.abs(f.off[i]) < 0.13) (dark[model[i].s] = dark[model[i].s] || []).push(f.dark[i]);
  const mid = Object.values(dark).filter(v => v.length >= 6).map(v => v.sort((a, b) => a - b)[v.length >> 1]);
  return mid.length < 2 ? 1 : Math.min(1, 0.5 + Math.min(...mid) / Math.max(...mid));
}
/* The rest of the figure. Whatever of it is on the page already speaks for a place: a circle of another size taken for the first
   one explains nothing else. A line counts, in centimetres, where it runs on smoothly, which a ruling that crosses a slanted
   stroke, or only touches a circle, does not for long */
function more(I, o, f, least) {
  const { R, t } = f, F = o.F, cx = I.w / 2 - 0.5, cy = I.h / 2 - 0.5;
  let len = 0, run = 0, last = 0, s = null, gap = 0, prev = null;
  const lately = []; f.seenRest = [];
  for (const q of o.rest) {
    if (q.s !== s) { s = q.s; run = 0; prev = q; }
    gap = Math.hypot(q.p[0] - prev.p[0], q.p[1] - prev.p[1]); prev = q;
    const X = R[0] * q.p[0] + R[1] * q.p[1] + t[0], Y = R[3] * q.p[0] + R[4] * q.p[1] + t[1], Z = R[6] * q.p[0] + R[7] * q.p[1] + t[2]; if (!(Z > 1)) { run = 0; continue; }
    const u = F * X / Z + cx, v = F * Y / Z + cy, X2 = X - 0.1 * (R[0] * q.n[1] - R[1] * q.n[0]), Y2 = Y - 0.1 * (R[3] * q.n[1] - R[4] * q.n[0]), Z2 = Z - 0.1 * (R[6] * q.n[1] - R[7] * q.n[0]);
    let nx = -(F * Y2 / Z2 + cy - v), ny = F * X2 / Z2 + cx - u; const l = Math.hypot(nx, ny) || 1, dots = F / Z; nx /= l; ny /= l;
    const m = across(I, u, v, nx, ny, 0.4 * dots, Math.max(2, 0.09 * dots), least);
    let near = 1e9; for (let i = 0; i < m; i++) if (Math.abs(where[i]) < Math.abs(near)) near = where[i];
    if (near === 1e9) { run = 0; continue; }
    near /= dots;
    run = run && Math.abs(near - last) < 0.07 ? run + 1 : 1; last = near;
    lately.push(q); if (lately.length > 5) lately.shift();
    if (run >= 5) { len += gap * (run === 5 ? 5 : 1); if (run === 5) f.seenRest.push(...lately); else f.seenRest.push(q); }
  }
  return len;
}
/* how good a place is, everything counted */
const worth = f => f.v + 0.012 * Math.max(0, Math.min(25, (f.more || 0) - 3));
/* how dark a line must be against the paper beside it to count */
function threshold(I) {
  const v = []; for (let y = 7; y < I.h - 7; y += 9) for (let x = 7; x < I.w - 7; x += 9) v.push(Math.abs(I.d[y * I.w + x] - I.d[y * I.w + x + 2]));
  v.sort((a, b) => a - b); return Math.max(3, 1.6 * (v[v.length >> 1] || 1));
}
/* ---------- the student's own triangle ---------- */
/* One straight line cannot be told from a printed one. But two sides that end where they meet, with a third line joining their
   far ends, are the student's own triangle, even on a ruled page where the third side lies along a ruling */
/* the straight pieces of the thin dark lines */
function segments(E, W, H) {
  const N = 180, diag = Math.ceil(Math.hypot(W, H)), R = diag + 2, acc = new Int32Array(N * R), used = new Uint8Array(E.n), out = [], least = Math.max(24, 0.07 * Math.min(W, H));
  const cos = new Float32Array(N), sin = new Float32Array(N); for (let t = 0; t < N; t++) { cos[t] = Math.cos(t * Math.PI / N); sin[t] = Math.sin(t * Math.PI / N); }
  const vote = (i, by) => { const b = Math.round((((E.way[i] / Math.PI % 1) + 1) % 1) * N) % N; for (let d = -4; d <= 4; d++) { const t = (b + d + N) % N; acc[t * R + Math.round((E.x[i] * cos[t] + E.y[i] * sin[t] + diag) / 2)] += by; } };
  for (let i = 0; i < E.n; i++) vote(i, 1);
  for (let round = 0; round < 140; round++) {
    let best = 0, at = -1; for (let k = 0; k < acc.length; k++) if (acc[k] > best) { best = acc[k]; at = k; }
    if (best < 0.6 * least) break;
    const t = (at / R) | 0; let nx = cos[t], ny = sin[t], c = (at % R) * 2 - diag;
    const near = tol => { const list = [], a = Math.atan2(ny, nx); for (let i = 0; i < E.n; i++) { if (used[i] || Math.abs(E.x[i] * nx + E.y[i] * ny - c) > tol) continue; const d = Math.abs(E.way[i] - a) % Math.PI; if (Math.min(d, Math.PI - d) < 0.22) list.push(i); } return list; };
    let list = near(3);
    for (let pass = 0; pass < 2 && list.length > 5; pass++) { // the line that fits these dots best
      let mx = 0, my = 0, xx = 0, xy = 0, yy = 0; for (const i of list) { mx += E.x[i]; my += E.y[i]; } mx /= list.length; my /= list.length;
      for (const i of list) { const u = E.x[i] - mx, v = E.y[i] - my; xx += u * u; xy += u * v; yy += v * v; }
      const a = 0.5 * Math.atan2(2 * xy, xx - yy) + Math.PI / 2; nx = Math.cos(a); ny = Math.sin(a); c = mx * nx + my * ny;
      list = near(2.2);
    }
    if (list.length < 6) { acc[at] = 0; continue; }
    const p = list.map(i => [E.y[i] * nx - E.x[i] * ny, i]).sort((a, b) => a[0] - b[0]);
    for (let k = 1, start = 0; k <= p.length; k++) {
      if (k < p.length && p[k][0] - p[k - 1][0] <= 9) continue;
      const lo = p[start][0], hi = p[k - 1][0];
      if (hi - lo >= least && k - start >= 0.6 * (hi - lo)) { const end = u => [c * nx - u * ny, c * ny + u * nx]; out.push({ a: end(lo), b: end(hi), d: [-ny, nx], len: hi - lo }); }
      start = k;
    }
    for (const i of list) { used[i] = 1; vote(i, -1); }
  }
  return out;
}
/* how much of the line from p to q has a dark line along it */
function inked(E, W, H) {
  const at = new Int32Array(W * H); for (let i = 0; i < E.n; i++) at[Math.round(E.y[i]) * W + Math.round(E.x[i])] = i + 1;
  return (p, q) => {
    const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len, way = Math.atan2(ny, nx), n = Math.max(8, Math.round(len / 4));
    let on = 0;
    for (let k = 0; k < n; k++) {
      const u = 0.05 + 0.9 * k / (n - 1), x = p[0] + dx * u, y = p[1] + dy * u;
      let got = false;
      for (let o = -3; o <= 3 && !got; o++) for (let j = -1; j <= 1 && !got; j++) {
        const X = Math.round(x + nx * o + dx / len * j), Y = Math.round(y + ny * o + dy / len * j); if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
        const i = at[Y * W + X]; if (!i) continue;
        const d = Math.abs(E.way[i - 1] - way) % Math.PI; got = Math.min(d, Math.PI - d) < 0.3;
      }
      if (got) on++;
    }
    return on / n;
  };
}
/* how nearly the triangle b c a in the picture has the shape of the one asked for: 1 is the same shape, less the more it is
   squeezed or askew, and nothing at all if it is the other way round */
function alike(want, b, c, a) {
  const [B, C, A] = want, u = [C[0] - B[0], C[1] - B[1]], v = [A[0] - B[0], A[1] - B[1]], p = [c[0] - b[0], c[1] - b[1]], q = [a[0] - b[0], a[1] - b[1]], det = u[0] * v[1] - v[0] * u[1];
  const m = [(p[0] * v[1] - q[0] * u[1]) / det, (q[0] * u[0] - p[0] * v[0]) / det, (p[1] * v[1] - q[1] * u[1]) / det, (q[1] * u[0] - p[1] * v[0]) / det];
  if (m[0] * m[3] - m[1] * m[2] <= 0) return 0;
  const sum = Math.hypot(m[0] + m[3], m[2] - m[1]), dif = Math.hypot(m[0] - m[3], m[2] + m[1]);
  return (sum - dif) / (sum + dif);
}
/* `o.want`: the question's triangle, [B, C, A], x to the right and y down. Gives the student's triangle { b, c, a, fit,
   sides: [ab, ac] against bc }, or null where there is none or no telling which of several it is */
function triangle(I, o) {
  const E = lines(I), W = I.w, H = I.h, S = segments(E, W, H), cover = inked(E, W, H), least = 0.11 * Math.min(W, H), dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const want = o.want, asked = [dist(want[2], want[0]) / dist(want[1], want[0]), dist(want[2], want[1]) / dist(want[1], want[0])], found = [];
  for (let i = 1; i < S.length; i++) for (let j = 0; j < i; j++) {
    const s = S[i], t = S[j], cross = s.d[0] * t.d[1] - s.d[1] * t.d[0];
    if (Math.abs(cross) < 0.42 || s.len < least || t.len < least) continue;
    const k = ((t.a[0] - s.a[0]) * t.d[1] - (t.a[1] - s.a[1]) * t.d[0]) / cross, X = [s.a[0] + k * s.d[0], s.a[1] + k * s.d[1]];
    /* the far end of a side that ends at X: a little over is how a pencil goes, a little short is how the finder sees it */
    const far = g => { const u = (X[0] - g.a[0]) * g.d[0] + (X[1] - g.a[1]) * g.d[1], first = u < g.len / 2, past = first ? u : g.len - u; return past < -0.035 * Math.min(W, H) || past > 0.34 * g.len ? null : first ? g.b : g.a; };
    const P = far(s), Q = P && far(t); if (!Q || dist(X, P) < least || dist(X, Q) < least || dist(P, Q) < least || cover(P, Q) < 0.7) continue;
    for (const [b, c] of [[P, Q], [Q, P]]) {
      const fit = alike(want, b, c, X); if (fit < 0.45) continue;
      const sides = [dist(X, b) / dist(b, c), dist(X, c) / dist(b, c)];
      if (sides.some((v, n) => v / asked[n] < 0.62 || v / asked[n] > 1.5)) continue;
      /* of near-equal readings, the one whose BC lies along the hologram's, either way round: that is how a page is held */
      const lean = o.turn === undefined ? 0 : Math.abs(Math.asin(Math.sin(Math.atan2(c[1] - b[1], c[0] - b[0]) - o.turn)));
      found.push({ b, c, a: X, fit, sides, rank: fit - 0.13 * lean });
    }
  }
  /* the same three corners found from different pieces of line are one triangle */
  const one = []; found.sort((p, q) => q.rank - p.rank);
  for (const f of found) if (!one.some(h => [f.a, f.b, f.c].every(p => [h.a, h.b, h.c].some(q => dist(p, q) < 0.04 * Math.min(W, H))))) one.push(f);
  /* what lies wholly inside another, as bisectors make inside a triangle, is a part of it */
  const inside = (p, h) => { const side = (u, v) => ((v[0] - u[0]) * (p[1] - u[1]) - (v[1] - u[1]) * (p[0] - u[0])) / dist(u, v), d = [side(h.a, h.b), side(h.b, h.c), side(h.c, h.a)], off = 0.03 * Math.min(W, H); return d.every(v => v > -off) || d.every(v => v < off); };
  for (let i = one.length - 1; i >= 0; i--) if (one.some(h => h !== one[i] && [one[i].a, one[i].b, one[i].c].every(p => inside(p, h)))) one.splice(i, 1);
  if (o.all) return one;
  const good = one.filter(f => f.fit >= 0.85);
  return good.length === 1 ? good[0] : !good.length && one.length === 1 ? one[0] : null;
}
const api = { lines, search, look, fit, across, where, how, threshold, level, spin, mul, triangle, alike };
if (typeof module === "object" && module.exports) module.exports = api; else g.Find = api;
})(typeof self !== "undefined" ? self : this);
