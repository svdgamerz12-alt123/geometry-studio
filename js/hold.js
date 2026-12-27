/* Keeps the hologram on the student's own drawing, free of any screen code. js/find.js finds the drawing in a picture, js/track.js
   follows it from one picture to the next; this ties the two together and remembers the page:
   - what is drawn already is known from the figure, and what else is on the page round about (rulings, letters, the student's own arcs) is learnt;
   - whenever the page was out of sight, as when the phone lay on the table, the drawing is looked for again and the hologram goes back to it.
   Everything remembered is kept in the figure's own centimetres (x to the right, y down), so it stays true wherever the phone is. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const Trace = node ? require("./trace.js") : g.Trace, Find = node ? require("./find.js") : g.Find;
const turn = (a, v) => [a[0] * v[0] + a[1] * v[1] + a[2] * v[2], a[3] * v[0] + a[4] * v[1] + a[5] * v[2], a[6] * v[0] + a[7] * v[1] + a[8] * v[2]];

/* places along the strokes. A student's compass is opened as the student likes, so construction arcs are not where the figure has
   them; and lines may be longer or shorter than they need be */
function sample(strokes, gap = 0.25) {
  const sure = strokes.filter(s => s.role !== "build");
  return (sure.length ? sure : strokes).flatMap((s, k) => {
    const n = Math.max(6, Math.round(Trace.lengthOf(s) / gap)), spare = s.k === "line" && s.role !== "given" ? 0.1 : 0.02;
    return Array.from({ length: n + 1 }, (_, i) => { const a = Trace.at(s, spare + (1 - 2 * spare) * i / n); return { p: [a.p[0], -a.p[1]], n: [a.n[0], -a.n[1]], s: k }; });
  });
}

/* ---------- the drawing as it really is ---------- */
/* Nobody draws to a hair's breadth, and a notebook's page is not flat. So the figure is bent, very slightly and smoothly, until it lies on the
   student's own lines; what is still to be drawn bends with it and fits on to what is there. The bend is kept in soft bumps, a few
   centimetres wide, on a grid over the figure, and is written out in a fine table, as it is asked for thousands of times to the picture */
function bender(b) {
  const GAP = 2.4, WIDE = 2.3, x0 = b.x0 - 1, y0 = b.y0 - 1, nx = Math.max(2, Math.min(6, Math.ceil((b.x1 - b.x0 + 2) / GAP) + 1)), ny = Math.max(2, Math.min(6, Math.ceil((b.y1 - b.y0 + 2) / GAP) + 1)), gx = (b.x1 - b.x0 + 2) / (nx - 1), gy = (b.y1 - b.y0 + 2) / (ny - 1), N = nx * ny, wx = Math.max(WIDE, gx), wy = Math.max(WIDE, gy);
  const C = new Float64Array(2 * N), bump = new Float64Array(N), FINE = 0.5, tx = Math.ceil((b.x1 - b.x0 + 8) / FINE) + 1, ty = Math.ceil((b.y1 - b.y0 + 8) / FINE) + 1, X0 = b.x0 - 4, Y0 = b.y0 - 4, table = new Float32Array(2 * tx * ty);
  const bumps = (x, y) => { for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++, k++) { const p = (x - x0 - i * gx) / wx, q = (y - y0 - j * gy) / wy; bump[k] = Math.exp(-0.5 * (p * p + q * q)); } return bump; };
  const B = {
    any: false,
    /* the shift at a place of the figure (y down), in centimetres */
    x: 0, y: 0,
    at(x, y) {
      if (!B.any) { B.x = B.y = 0; return B; }
      const u = Math.max(0, Math.min(tx - 1.001, (x - X0) / FINE)), v = Math.max(0, Math.min(ty - 1.001, (y - Y0) / FINE)), i = u | 0, j = v | 0, s = u - i, t = v - j, k = 2 * (j * tx + i), m = k + 2 * tx, T = table;
      B.x = (T[k] * (1 - s) + T[k + 2] * s) * (1 - t) + (T[m] * (1 - s) + T[m + 2] * s) * t; B.y = (T[k + 1] * (1 - s) + T[k + 3] * s) * (1 - t) + (T[m + 1] * (1 - s) + T[m + 3] * s) * t; return B;
    },
    /* facts: [{ p, n, r, w }]: at p, along n, the line lies r off the unbent figure. `k`: how much of the way to go at once */
    learn(facts, k) {
      const M = 2 * N, H = new Float64Array(M * M), g_ = new Float64Array(M), c = new Float64Array(M), LIKELY = 0.09, NOISE = 0.035;
      for (const e of facts) {
        const f = bumps(e.p[0], e.p[1]), w = e.w / (NOISE * NOISE);
        for (let i = 0; i < N; i++) { if (f[i] < 1e-3) continue; for (let a = 0; a < 2; a++) { const u = w * f[i] * e.n[a], r = 2 * i + a; g_[r] += u * e.r; for (let j = 0; j <= i; j++) { if (f[j] < 1e-3) continue; H[r * M + 2 * j] += u * f[j] * e.n[0]; H[r * M + 2 * j + 1] += u * f[j] * e.n[1]; } } }
      }
      for (let i = 0; i < M; i++) H[i * (M + 1)] += 1 / (LIKELY * LIKELY);
      for (let i = 0; i < M; i++) for (let j = 0; j <= i; j++) { let s = H[i * M + j]; for (let q = 0; q < j; q++) s -= H[i * M + q] * H[j * M + q]; if (i === j) { if (!(s > 1e-9)) return; H[i * M + i] = Math.sqrt(s); } else H[i * M + j] = s / H[j * M + j]; }
      for (let i = 0; i < M; i++) { let s = g_[i]; for (let q = 0; q < i; q++) s -= H[i * M + q] * c[q]; c[i] = s / H[i * M + i]; }
      for (let i = M - 1; i >= 0; i--) { let s = c[i]; for (let q = i + 1; q < M; q++) s -= H[q * M + i] * c[q]; c[i] = s / H[i * M + i]; }
      for (let i = 0; i < M; i++) C[i] += k * (c[i] - C[i]);
      B.any = true;
      for (let j = 0, o = 0; j < ty; j++) for (let i = 0; i < tx; i++, o += 2) { const f = bumps(X0 + i * FINE, Y0 + j * FINE); let x = 0, y = 0; for (let q = 0; q < N; q++) { x += f[q] * C[2 * q]; y += f[q] * C[2 * q + 1]; } table[o] = x; table[o + 1] = y; }
    },
    clear() { C.fill(0); B.any = false; }
  };
  return B;
}

/* ask(I, o, answer): looks for the drawing (Find.look) and hands the answer over, at once or later */
function keeper(me, ask) {
  const K = { me, T: null, strokes: [], model: [], base: [], page: [], maybe: new Map(), ticket: 0, busy: false, tries: 0, turn: 0, far: 0, found: 0, learnt: 0, lost: 0, box: null };
  /* between the figure's centimetres (y down) and places of the paper */
  const out = p => { const T = K.T; return [T.re * p[0] - T.im * p[1] + T.tx, T.im * p[0] + T.re * p[1] + T.ty]; };
  const into = p => { const T = K.T, x = p[0] - T.tx, y = p[1] - T.ty, d = T.s * T.s; return [(x * T.re + y * T.im) / d, (y * T.re - x * T.im) / d]; };
  const outward = n => [(K.T.re * n[0] - K.T.im * n[1]) / K.T.s, (K.T.im * n[0] + K.T.re * n[1]) / K.T.s], inward = n => [(K.T.re * n[0] + K.T.im * n[1]) / K.T.s, (K.T.re * n[1] - K.T.im * n[0]) / K.T.s];

  /* the strokes known to be on the paper; `base`: the first of them, which are certainly there */
  K.drawn = (strokes, base) => { K.strokes = strokes; K.model = sample(strokes); K.base = base ? sample(base) : []; K.nBase = base ? (base.filter(s => s.role !== "build").length || base.length) : 0; K.alone = K.telling(); K.lone = !K.alone && oneWay(); others(); };
  /* every stroke of the figure: those not drawn yet may be on the page all the same, and then they tell one place from another */
  K.figure = strokes => { K.all = strokes; others(); };
  const others = () => { const not = used => (K.all || []).filter(s => !used.includes(s)); const a = not(K.strokes), b = not(K.strokes.slice(0, K.nBase || 0)); K.rest = a.length ? sample(a) : []; K.restBase = b.length ? sample(b) : []; };
  /* nothing but straight lines, all running one way */
  const oneWay = () => K.model.length > 0 && K.model.every(q => Math.abs(q.n[0] * K.model[0].n[0] + q.n[1] * K.model[0].n[1]) > 0.97);
  /* the part of the page that is remembered: round the whole figure */
  K.around = b => { K.box = { x0: b.x0 - 1.8, x1: b.x1 + 1.8, y0: -b.y1 - 1.8, y1: -b.y0 + 1.8 }; K.bend = bender({ x0: b.x0, x1: b.x1, y0: -b.y1, y1: -b.y0 }); };
  /* a place of the figure (its own centimetres, y up) on the paper, bent as the drawing is */
  K.map = p => { const b = K.bend.at(p[0], -p[1]); return out([p[0] + b.x, -p[1] + b.y]); };
  const inside = p => { const q = into(p), b = K.box; return q[0] > b.x0 && q[0] < b.x1 && q[1] > b.y0 && q[1] < b.y1; };
  const holdOn = () => { me.cm = K.T.s; const list = K.page.length ? K.page : K.model; me.hold(list.map(q => ({ p: out(q.p), n: outward(q.n), drawn: onDrawing(q) }))); me.ink.forEach((q, i) => { q.of = list[i]; }); };
  const onDrawing = q => K.strokes.some(s => s.role !== "build" && Trace.distTo([q.p[0], -q.p[1]], s) < 0.15);
  /* the hologram was put on the paper by hand: from here on this is its place */
  K.put = T => { K.T = T; me.cm = T.s; };
  K.forget = () => { K.page = []; K.maybe.clear(); K.T = null; K.busy = false; K.ticket++; };
  /* the hologram is moved by hand: it no longer belongs to the paper; what the page looks like is kept */
  K.drop = () => { K.T = null; K.busy = false; K.ticket++; };
  /* the camera is begun anew: the place on the paper is gone, what the page looks like is not */
  K.swap = m => { me = K.me = m; K.T = null; K.busy = false; K.ticket++; K.lost = 0; };

  /* the drawing was found: the paper is taken anew from there */
  function settle(a, I, t) {
    const mid = Trace_mid(a), s = me.F / mid.far, off = [me.cx - s * mid.p[0], me.cy - s * mid.p[1]], R = a.R, w = turn(R, [off[0], off[1], 0]);
    K.T = Trace.transform([0, 0], [1, 0], off, [off[0] + s, off[1]]);
    me.focus = null; me.start({ R, t: [s * a.t[0] - w[0], s * a.t[1] - w[1], s * a.t[2] - w[2]] }, I.d, I.w, I.h, t);
    holdOn(); // the drawing itself to begin with, soon all that is on the page
    K.found = t; K.lost = 0; K.tries = 0; K.doubt = 0;
  }
  /* can this drawing be told from any other? A lone straight line looks the same all along the page; a circle and a line do not */
  K.telling = () => {
    const M = K.model, H = new Float64Array(16); if (M.length < 8) return false; let cx = 0, cy = 0; for (const q of M) { cx += q.p[0] / M.length; cy += q.p[1] / M.length; }
    let size = 0; for (const q of M) { const x = q.p[0] - cx, y = q.p[1] - cy, J = [q.n[0], q.n[1], q.n[1] * x - q.n[0] * y, q.n[0] * x + q.n[1] * y]; size = Math.max(size, Math.hypot(x, y)); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) H[4 * i + j] += J[i] * J[j]; }
    /* the least certain of shift, turn and size: by elimination */
    const S = [1, 1, 1 / size, 1 / size]; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) H[4 * i + j] *= S[i] * S[j] / M.length;
    for (let i = 0; i < 4; i++) { if (H[5 * i] < 0.012) return false; for (let r = i + 1; r < 4; r++) { const k = H[4 * r + i] / H[5 * i]; for (let c = i; c < 4; c++) H[4 * r + c] -= k * H[4 * i + c]; } }
    return true;
  };
  /* where the middle of the picture meets the paper, and how far off that is */
  function Trace_mid(a) { const R = a.R, t = a.t, o = [0, 1, 2].map(i => -(R[i] * t[0] + R[3 + i] * t[1] + R[6 + i] * t[2])), far = -o[2] / Math.max(0.2, R[8]); return { p: [o[0] + far * R[6], o[1] + far * R[7]], far }; }

  /* look for the drawing in the newest picture. `wide`: turned any way at all */
  K.seek = (t, o = {}) => {
    if (K.busy || (K.model.length < 8 && (o.fresh || K.page.length < 60))) return false;
    const I = me.picture(); let light = 0; for (let i = 0; i < I.d.length; i += 97) light += I.d[i]; if (light * 97 / I.d.length < 22) return false; // the lens is covered
    const look = me.turnAt(t + me.lag), F = me.F * I.w / me.size[0], up = look && look[8] < -0.35 ? [look[2], look[5], look[8]] : null;
    const other = o.fresh ? [] : K.page.filter((q, i) => q.good !== 0 && i % Math.max(1, Math.round(K.page.length / 90)) === 0).map(q => ({ p: q.p, n: q.n, s: -1, h: q.h }));
    /* a quick look for the drawing much as it was seen last, then a wider one, then a part of the full circle: none takes long, and the likely comes first */
    const n = K.far && !o.any ? K.tries % 3 : 1, part = Math.floor(K.tries / 3) % 4, round = K.far && n === 2 ? [1.7, -1.7, 2.8, -2.8][part] : 0;
    const far = K.far ? (n ? [0.55, 1.8] : [0.76, 1.3]).map(k => k * K.far * I.w) : [0.026 * I.w, 0.115 * I.w], reach = o.any ? Math.PI : !K.far ? 0.8 : [0.62, 1.05, 0.62][n];
    let turn_ = [K.turn + round, reach], range = far, at = null;
    if (!K.far) turn_ = [o.any ? 0 : [0, 1.6, -1.6, 3.14][K.tries % 4], reach]; // never seen yet: the page may lie any way round
    if (o.tap) at = [o.tap[0] * I.w, o.tap[1] * I.h, 0.4 * I.w]; // the student pointed at the drawing
    if (o.near) { const a = o.near, F0 = F, p = middle(), v = turn(a.R, [p[0], p[1], 0]), Z = v[2] + a.t[2]; turn_ = [o.turned, 0.27]; range = [0.86 * F / a.t[2], 1.16 * F / a.t[2]]; at = [F0 * (v[0] + a.t[0]) / Z + I.w / 2, F0 * (v[1] + a.t[1]) / Z + I.h / 2, 0.24 * I.w]; }
    K.busy = true; K.sent = t; K.now = t;
    const ticket = K.ticket, drawing = K.base.length && K.tries % 4 === 3 ? K.base : K.model; // a later line that was taken for drawn, and is not, must not hide the whole drawing
    const rest = drawing === K.base ? K.restBase : K.rest;
    ask(I, { F, up, model: drawing.length ? drawing.concat(other) : other.map(q => Object.assign(q, { s: 0 })), rest, first: K.nBase, whole: !!o.fresh, far: range, turn: turn_, at, lone: !!K.lone }, a => {
      if (ticket !== K.ticket) return;
      K.busy = false; K.tries++; K.last = a;
      /* it took a while and the phone went on moving: a quick second look, now that it is known where to look */
      if (a && a.sure && !o.near && !o.accept && K.now - t > 90) { K.seek(K.now, Object.assign({}, o, { near: a, turned: turnOf(a.R) })); return; }
      if (a && o.near) a.sure = !K.lone && a.v > 0.75 && a.share > 0.8 && a.lead > 0.05 && (a.pageIn < 30 || a.pageOn > 0.7) && (!o.fresh || a.inside > 0.97);
      if (a && a.sure && (!o.accept || o.accept(a))) { settle(a, I, t); if (o.then) o.then(a); }
      else if (o.miss) o.miss(a);
    });
    return true;
  };

  /* only a doubt: was the hologram in its place after all? Then nothing is begun anew */
  const some = () => [0, 0.2, 0.4, 0.6, 0.8].map(f => K.model[Math.floor(f * K.model.length)].p).concat([K.model[K.model.length - 1].p]);
  const seenNow = () => some().map(p => me.project(out(p)));
  const unlike = (now, a) => some().some((p, i) => { const v = turn(a.R, [p[0], p[1], 0]), Z = v[2] + a.t[2], q = [me.F * (v[0] + a.t[0]) / Z + me.cx, me.F * (v[1] + a.t[1]) / Z + me.cy]; return Math.hypot(q[0] - now[i][0], q[1] - now[i][1]) > 0.3 * me.F / Z; });

  /* after every picture followed */
  K.after = t => {
    K.now = t; if (!K.T) return;
    if (me.state === "held" && !me.weak && me.astray < 8) {
      K.lost = 0;
      if (K.doubt >= 3 && t - (K.asked || 0) > 700) { K.asked = t; const now = seenNow(); K.seek(t, { fresh: K.alone, accept: a => { K.doubt = 0; return unlike(now, a); } }); }
      if (me.moved < 6 && !K.doubt && t - K.learnt > (K.page.length ? 1100 : 0) && t - K.found > 150) learn(t);
      if (t - (K.shaped || 0) > 230) { K.shaped = t; shape(me.moved > 9 ? 0 : !K.bend.any || t - K.found < 600 ? 1 : t - K.found < 2000 ? 0.6 : 0.35); }
      if (!(me.clockOf = ((me.clockOf || 0) + 1) % 10)) note();
    } else {
      if (!K.lost) K.lost = t;
      if (t - K.lost > 150 && t - (K.sent || 0) > (t - K.lost > 8000 ? 900 : 120)) K.seek(t); // gone for long: looked for less often
    }
  };
  /* where the student's lines really run, against the figure */
  function shape(k) {
    const facts = [], n = {}, m = {}; let far = 0;
    for (const q of K.model) { const b = K.bend.at(q.p[0], q.p[1]), o = q.n[0] * b.x + q.n[1] * b.y, r = me.probe(out([q.p[0] + b.x, q.p[1] + b.y]), outward(q.n), (K.bend.any && me.clock_ > 12 ? 0.16 : 0.3) * K.T.s) / K.T.s; n[q.s] = (n[q.s] || 0) + 1; q.hit = r === r; if (r === r) { q.h = q.h ? q.h + 0.3 * (me.dark - q.h) : me.dark; m[q.s] = (m[q.s] || 0) + 1; far += Math.abs(o + r) > 0.28 ? 1 : 0; facts.push({ p: q.p, n: q.n, r: o + r, w: 1 / (1 + (r / 0.1) ** 2) }); } }
    const many = facts.length;
    for (const s of K.strokes) if (s.k === "line" && s.role === "given") for (const [e, o] of [[s.q, s.p], [s.p, s.q]]) {
      const near = K.model.filter(q => Math.hypot(q.p[0] - e[0], q.p[1] + e[1]) < 1.3); if (near.filter(q => q.hit).length < 0.75 * near.length) continue; // covered
      const l = Math.hypot(e[0] - o[0], e[1] - o[1]), d = [(e[0] - o[0]) / l, -(e[1] - o[1]) / l], p = [e[0], -e[1]], b = K.bend.at(p[0], p[1]), r = me.stop(out([p[0] + b.x, p[1] + b.y]), outward(d), 0.5 * K.T.s) / K.T.s;
      if (Math.abs(r) < 0.42) facts.push({ p, n: d, r: d[0] * b.x + d[1] * b.y + r, w: 5 / (1 + (r / 0.3) ** 2) });
    }
    /* does the drawing lie where the hologram is? Every stroke of it is asked, else a wrong place could teach itself to be right */
    const some = Object.keys(n).filter(s => n[s] > 6), share = some.map(s => (m[s] || 0) / n[s]);
    K.shares = share; K.fits = Math.min(many / K.model.length, ...share) * (1 - Math.min(1, 3 * far / Math.max(1, many)));
    K.doubt = K.fits > 0.62 || me.inkOn > 0.75 ? 0 : (K.doubt || 0) + 1; // if all the rest of the page is in place, it is only a hand that lies on the drawing
    if (K.fits > 0.55 && k) K.bend.learn(facts, k);
  }
  /* how the figure is seen now: the next search begins there */
  function note() {
    const o = me.project(out([0, 0])), x = me.project(out([1, 0])); K.far = Math.hypot(x[0] - o[0], x[1] - o[1]) / me.size[0];
    const R = me.pose.R, z = [R[2], R[5], R[8]], e = [R[0] * K.T.re / K.T.s + R[1] * K.T.im / K.T.s, R[3] * K.T.re / K.T.s + R[4] * K.T.im / K.T.s, R[6] * K.T.re / K.T.s + R[7] * K.T.im / K.T.s];
    K.turn = about(z, e);
  }
  /* how far the figure is turned on the table, as against the camera */
  const about = (z, e) => { const L = Find.level([-z[0], -z[1], -z[2]]); return Math.atan2(L[1] * e[0] + L[4] * e[1] + L[7] * e[2], L[0] * e[0] + L[3] * e[1] + L[6] * e[2]); };
  const turnOf = R => about([R[2], R[5], R[8]], [R[0], R[3], R[6]]);
  const middle = () => { const M = K.model.length ? K.model : K.page, p = [0, 0]; for (const q of M) { p[0] += q.p[0] / M.length; p[1] += q.p[1] / M.length; } return p; };

  /* what else is on the page: a line counts once it was seen twice in the same place, so hands and rulers are not taken in */
  const CELL = 0.45, MOST = 220;
  function learn(t) {
    K.learnt = t;
    const first = !K.page.length, had = new Set(), cell = (p, n) => Math.floor(p[0] / CELL) + "," + Math.floor(p[1] / CELL) + "," + (Math.round(((Math.atan2(n[1], n[0]) / Math.PI) % 1 + 1) % 1 * 4) % 4);
    if (me.ink.length && !first) K.page = me.ink.filter(q => !(q.bad > 18 && q.bad > 1.5 * q.good)).map(q => { q.of.h = q.dark; return q.of; });
    for (const q of K.page) had.add(cell(q.p, q.n));
    const best = new Map(); for (const e of me.lines(inside)) { const p = into(e.p), n = inward(e.n), c = cell(p, n); if (had.has(c)) continue; const o = best.get(c); if (!o || e.k > o.k) best.set(c, { p, n, k: e.k }); }
    const add = [];
    for (const [c, e] of best) {
      const o = K.maybe.get(c);
      if (first || (o && Math.abs((e.p[0] - o.p[0]) * o.n[0] + (e.p[1] - o.p[1]) * o.n[1]) < 0.05 && Math.abs(e.n[0] * o.n[0] + e.n[1] * o.n[1]) > 0.97)) { add.push(e); K.maybe.delete(c); } else K.maybe.set(c, e);
    }
    for (const c of K.maybe.keys()) if (!best.has(c)) K.maybe.delete(c);
    const all = K.page.concat(add);
    if (all.length > MOST) { // the drawing itself first, then what runs in the rarer directions
      const ways = [0, 0, 0, 0], way = q => Math.round(((Math.atan2(q.n[1], q.n[0]) / Math.PI) % 1 + 1) % 1 * 4) % 4; all.forEach(q => ways[way(q)]++);
      all.forEach((q, i) => { const on = onDrawing(q); q.rank = (on ? 2 : 0) + 1 - ways[way(q)] / all.length + 0.5 * ((i * 0.618) % 1) + (i < K.page.length ? 0.15 : 0); });
      all.sort((a, b) => b.rank - a.rank); all.length = MOST;
    }
    K.page = all; K.grown = add.length; holdOn();
  }
  return K;
}
const api = { keeper, sample, bender };
if (node) module.exports = api; else g.Hold = api;
})(typeof self !== "undefined" ? self : this);
