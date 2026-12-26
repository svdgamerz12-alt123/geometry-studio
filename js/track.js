/* Keeps hold of a flat sheet of paper while the phone moves about above it, free of any screen code.
   The first good picture is remembered together with where the camera stood. For every later picture the
   camera's place is worked out by laying the remembered picture over the new one, in perspective, from a
   coarse copy down to a fine one. The phone's motion sensor gives the first guess and the tilt of the table.

   The paper is the plane z = 0, measured in pixels of the first picture: x to the right, y down, z away from
   the camera. A pose { R, t } takes a place on it to the camera: c = R p + t, seen at F c.x / c.z + cx. */
(function (g) {
"use strict";
const mul = (a, b) => { const o = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return o; };
const turn = (a, v) => [a[0] * v[0] + a[1] * v[1] + a[2] * v[2], a[3] * v[0] + a[4] * v[1] + a[5] * v[2], a[6] * v[0] + a[7] * v[1] + a[8] * v[2]];
const flip = a => [a[0], a[3], a[6], a[1], a[4], a[7], a[2], a[5], a[8]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = v => { const d = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / d, v[1] / d, v[2] / d]; };
const ONE = [1, 0, 0, 0, 1, 0, 0, 0, 1];
/* the turn about w by as many radians as w is long */
function spin(w) {
  const a = Math.hypot(w[0], w[1], w[2]);
  if (a < 1e-12) return ONE.slice();
  const [x, y, z] = [w[0] / a, w[1] / a, w[2] / a], c = Math.cos(a), s = Math.sin(a), k = 1 - c;
  return [c + x * x * k, x * y * k - z * s, x * z * k + y * s, y * x * k + z * s, c + y * y * k, y * z * k - x * s, z * x * k - y * s, z * y * k + x * s, c + z * z * k];
}
/* rounding must not stretch a turn as it is multiplied again and again */
function square(R) { const x = unit([R[0], R[1], R[2]]), z = unit(cross(x, [R[3], R[4], R[5]])), y = cross(z, x); return [...x, ...y, ...z]; }
const angleOf = R => Math.acos(Math.max(-1, Math.min(1, (R[0] + R[4] + R[8] - 1) / 2)));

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
/* the working copies are kept and written over, so that a slow phone has nothing to tidy up thirty times a second */
const shelf = {};
const room = (name, Kind, n) => { const a = shelf[name]; return a && a.length === n ? a : (shelf[name] = new Kind(n)); };
/* each place against its own neighbourhood, so that shadows, lamps and exposure do not matter */
function flat(img, w, h, l) {
  const R = 6, W = w + 1, s1 = room("a" + l, Float64Array, W * (h + 1)), s2 = room("b" + l, Float64Array, W * (h + 1)), out = room("n" + l, Float32Array, w * h);
  for (let y = 0; y < h; y++) {
    let a = 0, b = 0;
    for (let x = 0, i = y * w, o = (y + 1) * W + 1; x < w; x++, i++, o++) { const v = img[i]; a += v; b += v * v; s1[o] = s1[o - W] + a; s2[o] = s2[o - W] + b; }
  }
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - R) * W, y1 = Math.min(h, y + R + 1) * W, tall = (y1 - y0) / W;
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - R), x1 = Math.min(w, x + R + 1), n = tall * (x1 - x0);
      const m = (s1[y1 + x1] - s1[y1 + x0] - s1[y0 + x1] + s1[y0 + x0]) / n, q = (s2[y1 + x1] - s2[y1 + x0] - s2[y0 + x1] + s2[y0 + x0]) / n;
      out[y * w + x] = (img[y * w + x] - m) / (Math.sqrt(Math.max(0, q - m * m)) + 7);
    }
  }
  return out;
}
/* the picture and ever smaller copies of it */
function pyramid(grey, w, h) {
  let img = room("i0", Float32Array, w * h), k = 1;
  img.set(grey);
  const out = [];
  while (out.length < 4 && Math.min(w, h) >= 24) {
    out.push({ w, h, k, img, n: flat(img, w, h, out.length) });
    const W = w >> 1, H = h >> 1, next = room("i" + out.length, Float32Array, W * H);
    for (let y = 0; y < H; y++) for (let x = 0, i = 2 * y * w, o = y * W; x < W; x++, i += 2, o++) next[o] = (img[i] + img[i + 1] + img[i + w] + img[i + w + 1]) / 4;
    img = next; w = W; h = H; k /= 2;
  }
  return out;
}

/* the copy that things are judged by: small enough to be free of grain, large enough to show a faint line */
const judge = pyr => pyr.length > 1 && Math.min(pyr[1].w, pyr[1].h) >= 120 ? 1 : 0;

/* ---------- the follower ---------- */
/* size: the frame that places are given in, [w, h]; F: the camera's focal length in the same pixels */
function follower(size, F) {
  const cx = size[0] / 2 - 0.5, cy = size[1] / 2 - 0.5;
  const self = { size, F, cx, cy, pose: null, keys: [], state: "new", quality: 0, weak: false };
  let small = 0, last = null, steadyF = F, bad = 0, calm = 0, rounds = 0, tried = 0, uneasy = 0, since = 0;

  const project = (p, z = 0, pose = self.pose) => {
    const { R, t } = pose, X = R[0] * p[0] + R[1] * p[1] + R[2] * z + t[0], Y = R[3] * p[0] + R[4] * p[1] + R[5] * z + t[1], Z = Math.max(1, R[6] * p[0] + R[7] * p[1] + R[8] * z + t[2]);
    return [self.F * X / Z + cx, self.F * Y / Z + cy];
  };
  /* the place on the paper seen at a place of the frame; null above the horizon */
  const unproject = (q, pose = self.pose) => {
    const { R, t } = pose, d = [(q[0] - cx) / self.F, (q[1] - cy) / self.F, 1], n = [R[2], R[5], R[8]];
    const down = n[0] * d[0] + n[1] * d[1] + n[2] * d[2], far = (n[0] * t[0] + n[1] * t[1] + n[2] * t[2]) / down;
    if (!(down > 0.05) || !(far > 0) || far > 6 * F) return null;
    const c = [far * d[0] - t[0], far * d[1] - t[1], far - t[2]];
    return [R[0] * c[0] + R[3] * c[1] + R[6] * c[2], R[1] * c[0] + R[4] * c[1] + R[7] * c[2]];
  };
  /* the first pose: the middle of the frame stays where it is; `up` is the way up in the camera's own terms */
  function begin(up) {
    let R = ONE.slice();
    if (up && up[2] < -0.45) { // else the phone does not look down at a table: the paper is taken to face it
      const z = [-up[0], -up[1], -up[2]], x = unit([1 - z[0] * z[0], -z[0] * z[1], -z[0] * z[2]]), y = cross(z, x);
      R = [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]];
    }
    const c = turn(R, [cx, cy, 0]);
    self.pose = { R, t: [-c[0], -c[1], F - c[2]] };
    self.keys = []; self.state = "new"; self.weak = false; last = null; bad = 0; self.F = steadyF = F;
  }

  /* an edge has to stand out from the grain of the picture itself */
  function grain(L) {
    const all = [];
    for (let y = 2; y < L.h - 2; y += 5) for (let x = 2; x < L.w - 2; x += 5) { const i = y * L.w + x; all.push(Math.abs(L.img[i + 1] - L.img[i - 1]) + Math.abs(L.img[i + L.w] - L.img[i - L.w])); }
    all.sort((a, b) => a - b);
    return Math.max(9, Math.min(26, 4.5 * all[all.length * 0.3 | 0]));
  }
  /* the places with the most to hold on to, spread over the picture */
  /* does a place look different from what a memory of that very place shows? Then it is something new: a hand, a tool,
     a fresh line. Such things are only remembered when the paper is known to be clear */
  function strange(L, u, v, p) {
    const now = L.n[Math.min(L.h - 1, Math.max(0, Math.round(v))) * L.w + Math.min(L.w - 1, Math.max(0, Math.round(u)))];
    for (const key of self.keys) {
      const q = project(p, 0, key.pose), k = small * L.k, a = Math.round((q[0] + 0.5) * k - 0.5), c = Math.round((q[1] + 0.5) * k - 0.5), w = L.w;
      if (!key.view || key.view.length !== L.n.length || a < 2 || c < 2 || a > w - 3 || c > L.h - 3) continue;
      const V = key.view; let low = 9, high = -9;
      for (let y = c - 2; y <= c + 2; y++) for (let x = a - 2, o = y * w + x; x <= a + 2; x++, o++) { if (V[o] < low) low = V[o]; if (V[o] > high) high = V[o]; }
      if (high - low < 0.7 && (now < low - 0.25 || now > high + 0.25)) return true;
    }
    return false;
  }
  function remember(pyr, look, clear) {
    const M = pyr[Math.min(1, pyr.length - 1)], wary = self.keys.length > 0 && !clear;
    const levels = pyr.map((L, l) => {
      const cell = [12, 7, 4, 3][l], k = small * L.k, X = [], Y = [], V = [], least = grain(L);
      for (let y0 = 2; y0 + cell < L.h - 1; y0 += cell) for (let x0 = 2; x0 + cell < L.w - 1; x0 += cell) {
        let best = least, at = -1;
        for (let y = y0; y < y0 + cell; y++) for (let x = x0, i = y * L.w + x0; x < x0 + cell; x++, i++) {
          const s = Math.abs(L.img[i + 1] - L.img[i - 1]) + Math.abs(L.img[i + L.w] - L.img[i - L.w]);
          if (s > best) { best = s; at = i; }
        }
        if (at < 0) continue;
        /* both sides of the edge found there: one dark, one light */
        const gx = L.img[at + 1] - L.img[at - 1], gy = L.img[at + L.w] - L.img[at - L.w], e = Math.hypot(gx, gy);
        for (const side of [-1, 1]) {
          const u = at % L.w + Math.round(1.2 * side * gx / e), v = (at / L.w | 0) + Math.round(1.2 * side * gy / e), p = unproject([(u + 0.5) / k - 0.5, (v + 0.5) / k - 0.5]), z = M.k / L.k;
          if (p && !(wary && strange(M, (u + 0.5) * z - 0.5, (v + 0.5) * z - 0.5, p))) { X.push(p[0]); Y.push(p[1]); V.push(L.n[v * L.w + u]); }
        }
      }
      return { X: Float32Array.from(X), Y: Float32Array.from(Y), V: Float32Array.from(V), W: new Float32Array(X.length).fill(self.keys.length ? 0.35 : 1), sure: new Uint8Array(X.length).fill(self.keys.length ? 0 : 1) };
    });
    return { look, firm: !self.keys.length || !!clear, view: M.n.slice(), pose: { R: self.pose.R.slice(), t: self.pose.t.slice() }, levels };
  }

  /* Gauss-Newton: move the camera until the remembered places look the same in the new picture.
     `pull` keeps what the picture cannot tell (a bare table, a single line) near the first guess */
  function settle(L, sets, start, rounds, focal) {
    const k = small * L.k, ox = (cx + 0.5) * k - 0.5, oy = (cy + 0.5) * k - 0.5, w = L.w, h = L.h, N = L.n, P = focal ? 7 : 6;
    let { R, t } = start, f = self.F, moved = new Float64Array(7);
    const H = new Float64Array(49), b = new Float64Array(7), J = new Float64Array(7), hold = self.state === "lost" ? 1500 : self.weak ? 6e4 : 4e3, pull = [hold, hold, hold, hold, hold, hold, 4e4];
    for (let round = 0; round < rounds; round++) {
      H.fill(0); b.fill(0);
      const z0 = t[2], fk = f * k, soft = round < 2 ? 1.1 : 0.7;
      for (const pts of sets) for (let i = 0, n = pts.X.length; i < n; i++) {
        const x = pts.X[i], y = pts.Y[i], X = R[0] * x + R[1] * y + t[0], Y = R[3] * x + R[4] * y + t[1], Z = R[6] * x + R[7] * y + t[2];
        if (Z < 20) continue;
        const u = fk * X / Z + ox, v = fk * Y / Z + oy, a = Math.floor(u), c = Math.floor(v);
        if (a < 1 || c < 1 || a > w - 3 || c > h - 3) continue;
        const p = u - a, q = v - c, o = c * w + a, w00 = (1 - p) * (1 - q), w10 = p * (1 - q), w01 = (1 - p) * q, w11 = p * q;
        const r = N[o] * w00 + N[o + 1] * w10 + N[o + w] * w01 + N[o + w + 1] * w11 - pts.V[i];
        const gx = 0.5 * ((N[o + 1] - N[o - 1]) * w00 + (N[o + 2] - N[o]) * w10 + (N[o + w + 1] - N[o + w - 1]) * w01 + (N[o + w + 2] - N[o + w]) * w11) * fk;
        const gy = 0.5 * ((N[o + w] - N[o - w]) * w00 + (N[o + w + 1] - N[o - w + 1]) * w10 + (N[o + 2 * w] - N[o]) * w01 + (N[o + 2 * w + 1] - N[o + 1]) * w11) * fk;
        const e = r / soft, m = pts.W[i] / ((1 + e * e) * (1 + e * e)); // a hand or a tool in the way counts for next to nothing
        const ja = gx / Z, jb = gy / Z, jc = -(ja * X + jb * Y) / Z;
        J[0] = Y * jc - Z * jb; J[1] = Z * ja - X * jc; J[2] = X * jb - Y * ja; J[3] = ja * z0; J[4] = jb * z0; J[5] = jc * z0; J[6] = (gx * X + gy * Y) / Z;
        for (let s = 0; s < P; s++) { const js = J[s] * m; b[s] -= js * r; for (let d = s; d < P; d++) H[s * 7 + d] += js * J[d]; }
      }
      for (let s = 0; s < P; s++) { H[s * 7 + s] += pull[s]; b[s] -= pull[s] * moved[s]; for (let d = 0; d < s; d++) H[s * 7 + d] = H[d * 7 + s]; }
      const d = solve(H, b, P);
      if (!d) break;
      const S = spin(d);
      R = mul(S, R); t = turn(S, t); t = [t[0] + d[3] * z0, t[1] + d[4] * z0, t[2] + d[5] * z0];
      if (focal) f *= 1 + d[6];
      let size_ = 0;
      for (let s = 0; s < P; s++) { moved[s] += d[s]; size_ = Math.max(size_, Math.abs(d[s])); }
      if (size_ * fk < 0.02) break;
    }
    return { R: square(R), t, f };
  }
  /* how far off, in pixels of the frame, the pose could still be: one lone line, say, does not tell where along it one is */
  function doubt(L, sets, pose, f = self.F) {
    const k = small * L.k, ox = (cx + 0.5) * k - 0.5, oy = (cy + 0.5) * k - 0.5, { R, t } = pose, N = L.n, w = L.w, H = new Float64Array(49), J = new Float64Array(6), z0 = t[2], fk = f * k, dull = L.k < 1 ? 0.07 : 0.12;
    const lean = (X, Y, Z, gx, gy) => { const a = gx / Z, b = gy / Z, c = -(a * X + b * Y) / Z; J[0] = Y * c - Z * b; J[1] = Z * a - X * c; J[2] = X * b - Y * a; J[3] = a * z0; J[4] = b * z0; J[5] = c * z0; };
    for (const pts of sets) for (let i = 0; i < pts.X.length; i++) {
      const x = pts.X[i], y = pts.Y[i], X = R[0] * x + R[1] * y + t[0], Y = R[3] * x + R[4] * y + t[1], Z = R[6] * x + R[7] * y + t[2];
      if (Z < 20 || pts.W[i] < 0.2) continue;
      const u = Math.round(fk * X / Z + ox), v = Math.round(fk * Y / Z + oy), o = v * w + u;
      if (u < 1 || v < 1 || u > w - 2 || v > L.h - 2 || Math.abs(N[o] - pts.V[i]) > 0.5) continue;
      /* smoothed, and less what the grain of the picture alone would give */
      const gx = (2 * (N[o + 1] - N[o - 1]) + N[o - w + 1] - N[o - w - 1] + N[o + w + 1] - N[o + w - 1]) / 8, gy = (2 * (N[o + w] - N[o - w]) + N[o + w - 1] - N[o - w - 1] + N[o + w + 1] - N[o - w + 1]) / 8;
      lean(X, Y, Z, Math.sign(gx) * Math.max(0, Math.abs(gx) - dull) * fk, Math.sign(gy) * Math.max(0, Math.abs(gy) - dull) * fk);
      for (let s = 0; s < 6; s++) for (let d = s; d < 6; d++) H[s * 7 + d] += J[s] * J[d];
    }
    for (let s = 0; s < 6; s++) { H[s * 7 + s] += 1; for (let d = 0; d < s; d++) H[s * 7 + d] = H[d * 7 + s]; }
    let most = 0;
    for (const [a, b] of [[0.3, 0.35], [0.7, 0.35], [0.7, 0.65], [0.3, 0.65]]) {
      const p = unproject([a * size[0], b * size[1]], pose);
      if (!p) continue;
      const c = turn(R, [p[0], p[1], 0]).map((v, i) => v + t[i]);
      for (const g_ of [[f, 0], [0, f]]) { lean(c[0], c[1], c[2], g_[0], g_[1]); const y = solve(H, J, 6); if (!y) return 99; let q = 0; for (let s = 0; s < 6; s++) q += y[s] * J[s]; most = Math.max(most, q); }
    }
    return 0.45 * Math.sqrt(most);
  }
  /* how well the remembered places agree: the share of those in sight that look the same, and how many are in sight */
  function agree(L, sets, pose, f = self.F) {
    const k = small * L.k, ox = (cx + 0.5) * k - 0.5, oy = (cy + 0.5) * k - 0.5, { R, t } = pose, N = L.n, w = L.w;
    let seen = 0, soft = 0, of = 0, total = 0, told = 0, hidden = 0;
    const all = new Float32Array(24), same = new Float32Array(24);
    for (const pts of sets) for (let i = 0; i < pts.X.length; i++) {
      const x = pts.X[i], y = pts.Y[i], Z = R[6] * x + R[7] * y + t[2], m = Math.max(0.2, pts.W[i]), e = m * Math.min(1, pts.V[i] * pts.V[i]);
      of++; hidden += e;
      if (Z < 20) continue;
      const u = f * k * (R[0] * x + R[1] * y + t[0]) / Z + ox, v = f * k * (R[3] * x + R[4] * y + t[1]) / Z + oy, a = Math.floor(u), c = Math.floor(v);
      if (a < 0 || c < 0 || a > w - 2 || c > L.h - 2) continue;
      const p = u - a, q = v - c, o = c * w + a, r = N[o] * (1 - p) * (1 - q) + N[o + 1] * p * (1 - q) + N[o + w] * (1 - p) * q + N[o + w + 1] * p * q - pts.V[i];
      const tile = (4 * u / w | 0) + 4 * (6 * v / L.h | 0);
      seen++; total += m; all[tile] += m; if (Math.abs(r) < 0.55) same[tile] += m;
      soft += m / (1 + 4 * r * r); told += e / (1 + 6 * r * r); hidden -= e;
    }
    /* judged piece by piece: a hand covers some pieces and leaves the others right, a wrong pose spoils them all */
    let good = 0;
    for (let i = 0; i < 24; i++) if (same[i] >= 0.78 * all[i]) good += all[i];
    return { seen, good: seen ? good / total : 0, soft: seen ? soft / total : 0, of, told, hidden };
  }
  /* what keeps agreeing is trusted, what does not (a hand, a ruler that was laid down and taken away) is soon left out */
  function learn(pyr, list, pose) {
    const { R, t } = pose;
    pyr.forEach((L, l) => {
      const k = small * L.k, ox = (cx + 0.5) * k - 0.5, oy = (cy + 0.5) * k - 0.5, fk = self.F * k, N = L.n, w = L.w;
      for (const key of list) {
        const pts = key.levels[l];
        for (let i = 0; i < pts.X.length; i++) {
          const x = pts.X[i], y = pts.Y[i], Z = R[6] * x + R[7] * y + t[2], u = fk * (R[0] * x + R[1] * y + t[0]) / Z + ox, v = fk * (R[3] * x + R[4] * y + t[1]) / Z + oy, a = Math.floor(u), c = Math.floor(v);
          if (Z < 20 || a < 0 || c < 0 || a > w - 2 || c > L.h - 2) continue;
          const p = u - a, q = v - c, o = c * w + a, r = N[o] * (1 - p) * (1 - q) + N[o + 1] * p * (1 - q) + N[o + w] * (1 - p) * q + N[o + w + 1] * p * q - pts.V[i];
          if (Math.abs(r) < 0.5) { if ((pts.W[i] = Math.min(1, pts.W[i] + 0.15)) === 1) pts.sure[i] = 1; }
          else pts.W[i] = Math.max(pts.sure[i] ? 0.5 : 0.01, pts.W[i] * 0.7); // what once proved right is never given up
        }
      }
    });
  }
  /* what a shift of the whole picture by (a, b) pixels does to a pose */
  const shifted = (pose, a, b) => ({ R: pose.R, t: [pose.t[0] + a * pose.t[2] / self.F, pose.t[1] + b * pose.t[2] / self.F, pose.t[2]] });
  /* the best of several first guesses on the coarsest copy, looking a little further afield if none is any good */
  function guess(pyr, key, starts) {
    const L = pyr[pyr.length - 1], pts = key.map(k => k.levels[pyr.length - 1]), px = 1 / (small * L.k), value = a => a.soft * Math.min(1, a.seen / (0.35 * a.of + 1));
    let best = null, top = -1;
    const attempt = (pose, rounds, less = 0) => { const p = settle(L, pts, pose, rounds), v = value(agree(L, pts, p)) - less; if (v > top) { top = v; best = p; } };
    starts.forEach(s => attempt(s, 5));
    if (top < 0.62) {
      const shifts = [];
      for (let y = -8; y <= 8; y += 2) for (let x = -5; x <= 5; x += 2.5) { const p = shifted(best, x * px, y * px); shifts.push([value(agree(L, pts, p)), p]); }
      shifts.sort((p, q) => q[0] - p[0]).slice(0, 3).forEach(([, p]) => attempt(p, 6, 0.1)); // a leap has to be clearly better: a hand in the picture must not cause one
    }
    return best;
  }
  /* lost: everywhere the paper could be. Blank paper looks like blank paper anywhere, so only edges are counted here,
     and those out of sight count a little against a place. The best dozen are compared again on a finer copy */
  function search(pyr, key, starts) {
    const level = l => {
      const L = pyr[l], pts = key.map(k => k.levels[l]), all = pts.reduce((s, P) => s + P.V.reduce((t, v, i) => t + Math.max(0.2, P.W[i]) * Math.min(1, v * v), 0), 0) || 1;
      return { px: 1 / (small * L.k), settle: (p, n) => settle(L, pts, p, n), value: p => { const a = agree(L, pts, p); return (a.told + 0.35 * a.hidden) / all; } };
    };
    const rough = level(pyr.length - 1), finer = level(pyr.length - 2), best = (list, n) => list.sort((p, q) => q[0] - p[0]).slice(0, n), shifts = [], out = [];
    for (const s of starts) for (let y = -9; y <= 9; y += 1.5) for (let x = -6; x <= 6; x += 1.5) { const p = shifted(s, x * rough.px, y * rough.px); shifts.push([rough.value(p), p]); }
    const settled = best(shifts, 24).map(([, s]) => { const p = rough.settle(s, 6); return [rough.value(p), p]; });
    const again = best(settled, 12).map(([, s]) => { const p = finer.settle(s, 6); return [finer.value(p), p]; });
    for (const [, p] of best(again, 12)) {
      const m = unproject([cx, cy], p);
      if (m && out.length < 3 && out.every(o => { const a = project(m, 0, o); return Math.hypot(a[0] - cx, a[1] - cy) > finer.px; })) out.push(p);
    }
    return out;
  }
  const worth = r => r.sure * Math.min(1, 6 / r.doubt); // agreement that also pins the place down
  function follow(pyr, key, starts, wide) {
    let best = null;
    for (const from of wide ? search(pyr, key, starts) : [guess(pyr, key, starts)]) { const r = closer(pyr, key, from); if (!best || worth(r) > worth(best)) best = r; }
    return best;
  }
  /* from a first guess down to the finest copy */
  function closer(pyr, key, pose) {
    const tilt = angleOf(mul(pose.R, flip(key[0].pose.R)));
    for (let l = pyr.length - 2; l >= 0; l--) {
      const L = pyr[l], sets = key.map(k => k.levels[l]);
      pose = settle(L, sets, pose, l ? 5 : 4, l < 2 && tilt > 0.2);
    }
    /* faint thin lines, as on a ruled page, only show in one of the two copies looked at */
    const l = judge(pyr), [a, b] = [l, Math.min(l + 1, pyr.length - 1)].map(i => agree(pyr[i], key.map(k => k.levels[i]), pose, pose.f));
    return { pose, tilt, quality: a.seen < 30 ? 0 : Math.max(a.good, b.seen < 30 ? 0 : b.good), sure: a.seen < 30 ? 0 : 0.25 * Math.min(a.good, b.good) + 0.75 * Math.max(a.good, b.good), seen: a.seen, doubt: doubt(pyr[l], key.map(k => k.levels[l]), pose, pose.f) };
  }
  /* how different the paper looks from two places: 0 the same, 1 different enough to be worth remembering again */
  function apart(a, b) {
    const m = unproject([cx, cy], a);
    if (!m) return 9;
    const q = project(m, 0, b), za = turn(a.R, [m[0], m[1], 0])[2] + a.t[2], zb = turn(b.R, [m[0], m[1], 0])[2] + b.t[2];
    const tilt = Math.acos(Math.max(-1, Math.min(1, a.R[2] * b.R[2] + a.R[5] * b.R[5] + a.R[8] * b.R[8]))), roll = angleOf(mul(a.R, flip(b.R)));
    return Math.max(tilt / 0.32, roll / 0.7, Math.abs(Math.log2(za / Math.max(1, zb))) / 0.45, Math.hypot(q[0] - cx, q[1] - cy) / (0.42 * Math.min(size[0], size[1])));
  }

  /* the three memories nearest to a place, as one: what is out of sight in one of them is often in another */
  const together = from => self.keys.map(k => [apart(from, k.pose), k]).sort((a, b) => a[0] - b[0]).filter(([d], n) => !n || (n < 4 && d < 1.7)).map(a => a[1]);

  /* one new picture: `grey` is a small copy (w x h) of the frame; `look` is the sensor's turn from the world to
     the camera at that moment, if there is one. Afterwards self.pose holds the camera's place */
  function step(grey, w, h, look) {
    small = w / size[0];
    const pyr = pyramid(grey, w, h);
    if (self.state === "new") {
      if (!self.pose) begin(look && turn(look, [0, 0, 1]));
      const key = remember(pyr, look), l = judge(pyr);
      self.detail = key.levels[l].X.length; self.doubt = self.detail < 45 ? 99 : doubt(pyr[l], [key.levels[l]], self.pose);
      self.weak = self.doubt > 4; last = { look, pose: self.pose };
      if (self.weak && !self.anyway) return self; // too little to hold on to yet, unless it is asked for all the same
      self.keys = [key]; self.state = "held"; self.quality = 1; self.blind = self.weak; // on a bare surface the sensor alone carries the picture
      return self;
    }
    const was = self.pose, by = look && last && last.look ? mul(look, flip(last.look)) : null, starts = [was];
    if (by) starts.push({ R: mul(by, was.R), t: turn(by, was.t) });
    if (last && last.speed && self.state === "held") starts.push({ R: mul(last.speed.R, was.R), t: turn(last.speed.R, was.t).map((v, i) => v + last.speed.t[i]) });
    let got, key;
    if (self.state === "held") {
      const from = starts[by ? 1 : 0];
      key = together(from);
      got = follow(pyr, key, starts, false);
    }
    /* lost: compare with what is remembered, a memory or two to a picture. The sensor tells how the phone is turned now
       against then, so only the place has to be searched for. While the paper is held, this is done now and then as well, against
       a firm memory (one taken when the paper was known to be clear): it sets right what has crept in since */
    const lost = self.state === "lost";
    uneasy = !lost && got.sure < 0.85 ? uneasy + 1 : 0;
    const audit = !lost && look && got.quality >= 0.45 && ((uneasy > 3 && uneasy % 4 === 0) || (++since > 24 && got.sure < 0.97));
    if (lost || got.quality < 0.45 || audit) {
      if (audit) since = 0;
      const from = starts[by ? 1 : 0], near = self.keys.filter(k => !audit || k.firm).map(k => [look && k.look ? angleOf(mul(look, flip(k.look))) : apart(from, k.pose), k]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
      const list = lost ? [near[0], near[1 + tried++ % Math.max(1, Math.min(6, near.length - 1))]].filter(Boolean) : near.slice(0, 1);
      for (const k of list) {
        const guesses = lost ? [] : [from], turned = look && k.look ? mul(mul(look, flip(k.look)), k.pose.R) : k.pose.R, m = unproject([cx, cy], k.pose), c = m && turn(turned, [m[0], m[1], 0]), d = m && turn(k.pose.R, [m[0], m[1], 0])[2] + k.pose.t[2];
        if (m) for (const z of [1, 0.93, 1.08, 0.86, 1.17, 0.78, 1.3]) guesses.push({ R: turned, t: [-c[0], -c[1], z * d - c[2]] });
        const again = follow(pyr, [k], guesses, true);
        if (!again) continue;
        again.told = !!(look && k.look) && angleOf(mul(again.pose.R, flip(turned))) < 0.12; // the sensor says the same
        if (audit) {
          const mid = unproject([cx, cy], got.pose), q = mid && project(mid, 0, again.pose), off = q ? Math.hypot(q[0] - cx, q[1] - cy) : 99;
          if (again.told && again.sure > 0.9 && again.doubt < 5 && again.seen > 60 && off > 0.006 * size[0] && worth(again) > worth(got) + 0.02) {
            got = again; key = [k]; uneasy = 0;
            self.keys = self.keys.filter(o => o.firm); // whatever was remembered on the way there may be off as well
          }
        } else if (!got || worth(again) * (again.told ? 1 : 0.6) > worth(got) * (got.told === false ? 0.6 : 1) + (lost ? 0 : 0.04)) { got = again; key = [k]; }
      }
    }
    if (!got) got = { pose: Object.assign({ f: self.F }, was), quality: 0, sure: 0, doubt: 99, seen: 0 };
    self.quality = got.quality; self.seen = got.seen; self.sure = got.sure; self.doubt = got.doubt;
    self.weak = got.doubt > (self.weak ? 3.5 : 5);
    /* a leap away from every first guess, without the whole picture agreeing, is a mistake: one ruled line taken for the next */
    const leap = !lost && !got.told && got.sure < 0.9 && starts.every(p => { const m = unproject([cx, cy], p), q = m && project(m, 0, got.pose); return !q || Math.hypot(q[0] - cx, q[1] - cy) > 0.022 * size[0]; });
    if (leap || (lost ? !(got.told ? got.sure > 0.8 && got.doubt < 13 : got.sure > 0.7 && got.doubt < 4) : got.quality < 0.38)) {
      /* the sensor alone carries the picture for a moment */
      if (by && (bad < 45 || self.blind)) self.pose = starts[1];
      if (++bad > 4 && !self.blind) self.state = "lost";
      last = { look, pose: self.pose };
      return self;
    }
    /* the camera's own focal length is not told to web pages; a tilted view shows it, little by little */
    if (got.pose.f !== self.F && got.quality > 0.6) steadyF += 0.06 * Math.max(-0.04 * F, Math.min(0.04 * F, got.pose.f - steadyF));
    steadyF = Math.max(0.75 * F, Math.min(1.4 * F, steadyF));
    let next = { R: got.pose.R, t: got.pose.t };
    /* a phone held still must not make the picture tremble */
    const back = self.state === "lost", marks = [[0.25, 0.25], [0.75, 0.25], [0.75, 0.75], [0.25, 0.75]].map(([a, b]) => unproject([a * size[0], b * size[1]], next)).filter(Boolean);
    const moved = marks.reduce((s, p) => { const a = project(p, 0, next), b = project(p, 0, was); return Math.max(s, Math.hypot(a[0] - b[0], a[1] - b[1])); }, 0), px = size[0] / 720;
    const keep = back ? 0 : Math.max(0, 0.75 * (1 - moved / (3.2 * px)));
    if (keep > 0) next = blend(next, was, keep);
    const speed = back ? null : { R: mul(next.R, flip(was.R)), t: null };
    if (speed) { const c = turn(speed.R, was.t); speed.t = next.t.map((v, i) => v - c[i]); }
    self.pose = next; self.F = steadyF; self.state = "held"; bad = 0; last = { look, pose: next, speed };
    if (!self.weak && !(++rounds % 2)) learn(pyr, key, next);
    /* something new to see: remember it as well, sooner if the memories in use are running out */
    if (++calm > 3 && !uneasy && got.sure > 0.85 && got.doubt < 5 && moved < 200 * px && self.keys.every(k => apart(next, k.pose) > (got.doubt > 1.6 ? 0.13 : 0.25))) {
      calm = 0;
      const more = remember(pyr, look), l = judge(pyr);
      if (doubt(pyr[l], [more.levels[l]], next) < Math.max(2, 0.9 * got.doubt)) {
        self.keys.push(more);
        if (self.keys.length > 24) self.keys.splice(1, 1);
      }
    }
    return self;
  }
  /* this very picture becomes the first memory, and what was remembered before is dropped: when the hologram has just been
     fixed on the paper as it is seen now, or when copies of another size are used from now on */
  function renew(grey, w, h) {
    const held = self.state === "held";
    small = w / size[0]; self.keys = [];
    if (held) self.keys = [remember(pyramid(grey, w, h), last && last.look)]; else self.state = "new";
  }
  /* the drawing has grown and the paper is clear: the nearest memory is taken afresh, with the new lines on it */
  function refresh(grey, w, h) {
    if (self.state !== "held" || self.quality < 0.72 || self.weak) return;
    const fresh = remember(pyramid(grey, w, h), last && last.look, true);
    if (fresh.levels[0].X.length < 45) return;
    self.keys = self.keys.filter(k => apart(self.pose, k.pose) > 0.5);
    self.keys.push(fresh);
  }
  return Object.assign(self, { step, begin, project, unproject, refresh, renew });
}
/* between two nearly equal poses: k of the way from a to b */
function blend(a, b, k) {
  const d = mul(b.R, flip(a.R)), ang = angleOf(d);
  const axis = ang < 1e-9 ? [0, 0, 0] : [d[7] - d[5], d[2] - d[6], d[3] - d[1]].map(v => v / (2 * Math.sin(ang)) * ang * k);
  return { R: square(mul(spin(axis), a.R)), t: a.t.map((v, i) => v + (b.t[i] - v) * k) };
}
/* a small symmetric system of equations, by Cholesky */
function solve(H, b, n) {
  const G = new Float64Array(49), y = new Float64Array(7), x = new Float64Array(7);
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
    let s = H[i * 7 + j];
    for (let k = 0; k < j; k++) s -= G[i * 7 + k] * G[j * 7 + k];
    if (i === j) { if (!(s > 1e-9)) return null; G[i * 7 + i] = Math.sqrt(s); } else G[i * 7 + j] = s / G[j * 7 + j];
  }
  for (let i = 0; i < n; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= G[i * 7 + k] * y[k]; y[i] = s / G[i * 7 + i]; }
  for (let i = n - 1; i >= 0; i--) { let s = y[i]; for (let k = i + 1; k < n; k++) s -= G[k * 7 + i] * x[k]; x[i] = s / G[i * 7 + i]; }
  return x;
}

/* the paper as if seen from straight above: the part of the plane from (x0, y0) on, w x h pixels with k of
   them to one of the plane, taken out of the frame's picture (red, green, blue and one more for each pixel) and
   lightly smoothed. What is out of sight is left plain, so that nothing is ever found there */
function above(frame, who, area) {
  const { R, t } = who.pose, f = who.F, aw = area.w, ah = area.h, raw = room("raw", Uint8Array, aw * ah), d = new Uint8Array(aw * ah), w = frame.width, h = frame.height, D = frame.data, W = 4 * w, s = 1 / area.k;
  for (let j = 0, o = 0; j < ah; j++) {
    const y = area.y0 + j * s;
    let X = f * (R[0] * area.x0 + R[1] * y + t[0]), Y = f * (R[3] * area.x0 + R[4] * y + t[1]), Z = R[6] * area.x0 + R[7] * y + t[2];
    const dX = f * R[0] * s, dY = f * R[3] * s, dZ = R[6] * s;
    for (let i = 0; i < aw; i++, o++, X += dX, Y += dY, Z += dZ) {
      const u = X / Z + who.cx, v = Y / Z + who.cy;
      if (!(Z > 20) || u < 0 || v < 0 || u >= w - 1 || v >= h - 1) { raw[o] = 200; continue; }
      const a = u | 0, c = v | 0, p = u - a, q = v - c, k = c * W + 4 * a + 1; // green alone is sharp and quick
      raw[o] = (D[k] * (1 - p) + D[k + 4] * p) * (1 - q) + (D[k + W] * (1 - p) + D[k + W + 4] * p) * q + 0.5;
    }
  }
  d.set(raw);
  for (let y = 1; y < ah - 1; y++) for (let x = 1, i = y * aw + 1; x < aw - 1; x++, i++)
    d[i] = (4 * raw[i] + 2 * (raw[i - 1] + raw[i + 1] + raw[i - aw] + raw[i + aw]) + raw[i - aw - 1] + raw[i - aw + 1] + raw[i + aw - 1] + raw[i + aw + 1]) >> 4;
  return { d, w: aw, h: ah };
}
const api = { follower, above, cameraFromAngles, mul, turn, flip, spin, pyramid };
if (typeof module === "object" && module.exports) module.exports = api; else g.Track = api;
})(this);
