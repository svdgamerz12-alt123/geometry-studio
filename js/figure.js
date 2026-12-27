/* Reads the line diagram in a photo of a question: the straight lines, where they meet, the letter
   at each point, the lengths written on sides, the angle marks and the figure number. It works on
   a grey picture {data, w, h} on this device. Reading single letters is left to the caller's `ocr`.
   Whatever it reads is shown to the student to check before anything is solved. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const Clean = node ? require("./clean.js") : g.Clean;

const wide = b => b.x1 - b.x0 + 1, tall = b => b.y1 - b.y0 + 1;
const cx = b => (b.x0 + b.x1) / 2, cy = b => (b.y0 + b.y1) / 2;
const hyp = Math.hypot;

/* ---------- straight lines in one joined drawing ---------- */
function lines(blot, labels, w, H) {
  const xs = [], ys = [];
  for (let y = blot.y0; y <= blot.y1; y++) for (let x = blot.x0; x <= blot.x1; x++) if (labels[y * w + x] === blot.id) { xs.push(x - blot.x0); ys.push(y - blot.y0); }
  const n = xs.length, alive = new Uint8Array(n).fill(1);
  const D = Math.ceil(hyp(wide(blot), tall(blot))) + 2, BIN = 2, R = Math.ceil(2 * D / BIN) + 1, K = 360;
  const cos = new Float64Array(K), sin = new Float64Array(K);
  for (let k = 0; k < K; k++) { cos[k] = Math.cos(k * Math.PI / K); sin[k] = Math.sin(k * Math.PI / K); }
  const acc = new Int32Array(K * R), at = (i, k) => k * R + Math.floor((xs[i] * cos[k] + ys[i] * sin[k] + D) / BIN);
  for (let i = 0; i < n; i++) for (let k = 0; k < K; k++) acc[at(i, k)]++;
  const least = Math.max(1.8 * H, 40), tol = Math.max(2.6, 0.11 * H), gap = Math.max(5, 0.35 * H);
  const found = [];
  /* a line through the given pixels: the direction in which they spread the most */
  const fit = ids => {
    let mx = 0, my = 0, xx = 0, yy = 0, xy = 0;
    for (const i of ids) { mx += xs[i]; my += ys[i]; }
    mx /= ids.length; my /= ids.length;
    for (const i of ids) { const a = xs[i] - mx, b = ys[i] - my; xx += a * a; yy += b * b; xy += a * b; }
    const t = 0.5 * Math.atan2(2 * xy, xx - yy);
    return { mx, my, ux: Math.cos(t), uy: Math.sin(t) };
  };
  for (let round = 0; round < 80; round++) {
    let best = 0, cell = -1;
    for (let j = 0; j < acc.length; j++) if (acc[j] > best) { best = acc[j]; cell = j; }
    if (best < least) break;
    const k = Math.floor(cell / R), rho = (cell % R + 0.5) * BIN - D;
    let ids = [];
    for (let i = 0; i < n; i++) if (alive[i] && Math.abs(xs[i] * cos[k] + ys[i] * sin[k] - rho) <= tol + 1) ids.push(i);
    if (ids.length < least) { acc[cell] = 0; continue; }
    let line = fit(ids);
    for (let pass = 0; pass < 2; pass++) {
      const near = [];
      for (let i = 0; i < n; i++) if (alive[i] && Math.abs((xs[i] - line.mx) * line.uy - (ys[i] - line.my) * line.ux) <= tol) near.push(i);
      if (near.length < least) break;
      ids = near; line = fit(ids);
    }
    const along = ids.map(i => [(xs[i] - line.mx) * line.ux + (ys[i] - line.my) * line.uy, i]).sort((a, b) => a[0] - b[0]);
    let took = false;
    for (let from = 0, i = 1; i <= along.length; i++) {
      if (i < along.length && along[i][0] - along[i - 1][0] <= gap) continue;
      const run = along.slice(from, i);
      from = i;
      const length = run[run.length - 1][0] - run[0][0];
      if (length < least || run.length < 0.8 * length) continue;
      const own = fit(run.map(r => r[1]));
      const t = run.map(r => (xs[r[1]] - own.mx) * own.ux + (ys[r[1]] - own.my) * own.uy);
      let lo = Infinity, hi = -Infinity;
      for (const v of t) { if (v < lo) lo = v; if (v > hi) hi = v; }
      found.push({ x: own.mx + blot.x0, y: own.my + blot.y0, ux: own.ux, uy: own.uy, t0: lo, t1: hi });
      for (const [, p] of run) { alive[p] = 0; for (let a = 0; a < K; a++) acc[at(p, a)]--; }
      took = true;
    }
    if (!took) acc[cell] = 0;
  }
  return merge(found, H);
}
const offLine = (s, x, y) => Math.abs((x - s.x) * s.uy - (y - s.y) * s.ux);
const alongLine = (s, x, y) => (x - s.x) * s.ux + (y - s.y) * s.uy;
const point = (s, t) => [s.x + s.ux * t, s.y + s.uy * t];
/* two pieces of one straight line are joined */
function merge(list, H) {
  const out = list.slice().sort((a, b) => (b.t1 - b.t0) - (a.t1 - a.t0));
  for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
    const a = out[i], b = out[j];
    if (Math.abs(a.ux * b.uy - a.uy * b.ux) > 0.07) continue;
    const p = point(b, b.t0), q = point(b, b.t1);
    if (offLine(a, ...p) > 0.2 * H || offLine(a, ...q) > 0.2 * H) continue;
    const u = alongLine(a, ...p), v = alongLine(a, ...q), lo = Math.min(u, v), hi = Math.max(u, v);
    if (lo > a.t1 + H || hi < a.t0 - H) continue;
    a.t0 = Math.min(a.t0, lo); a.t1 = Math.max(a.t1, hi);
    out.splice(j--, 1);
  }
  return out;
}

/* ---------- where the lines meet ---------- */
function corners(segs, H) {
  const reach = 0.9 * H, pts = [];
  for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
    const a = segs[i], b = segs[j], den = a.ux * b.uy - a.uy * b.ux;
    if (Math.abs(den) < 0.17) continue;
    const t = ((b.x - a.x) * b.uy - (b.y - a.y) * b.ux) / den, p = point(a, t), u = alongLine(b, ...p);
    if (t < a.t0 - reach || t > a.t1 + reach || u < b.t0 - reach || u > b.t1 + reach) continue;
    pts.push({ x: p[0], y: p[1] });
  }
  const merged = [];
  for (const p of pts) {
    const near = merged.find(m => hyp(m.x - p.x, m.y - p.y) < 0.8 * H);
    if (near) { near.x = (near.x * near.n + p.x) / (near.n + 1); near.y = (near.y * near.n + p.y) / (near.n + 1); near.n++; }
    else merged.push({ x: p.x, y: p.y, n: 1 });
  }
  /* an end of a line that meets nothing is a point too */
  for (const s of segs) for (const t of [s.t0, s.t1]) {
    const p = point(s, t);
    if (!merged.some(m => hyp(m.x - p[0], m.y - p[1]) < 1.3 * H && offLine(s, m.x, m.y) < 0.45 * H)) merged.push({ x: p[0], y: p[1], n: 0 });
  }
  return merged;
}
/* the points of each line, in order */
function onLines(segs, pts, H) {
  return segs.map(s => pts.map((p, i) => ({ i, t: alongLine(s, p.x, p.y), d: offLine(s, p.x, p.y) }))
    .filter(q => q.d < 0.45 * H && q.t > s.t0 - 1.3 * H && q.t < s.t1 + 1.3 * H).sort((a, b) => a.t - b.t).map(q => q.i))
    .filter(l => l.length >= 2);
}

/* ---------- what is left of a drawing when its straight lines are taken away ---------- */
/* a letter that touches a line is part of the same blot; taking the lines away sets it free.
   An angle mark stays the same distance from its corner all along, which no letter does. */
function loose(d, labels, list, w, H) {
  const b = d.blot, tol = Math.max(2.6, 0.11 * H) + 1.4;
  /* a line stops at its last point: beyond that is not the line but what touches it */
  const spans = d.segs.map(s => {
    const t = d.pts.filter(p => offLine(s, p.x, p.y) < 0.45 * H && alongLine(s, p.x, p.y) > s.t0 - 1.3 * H && alongLine(s, p.x, p.y) < s.t1 + 1.3 * H).map(p => alongLine(s, p.x, p.y));
    return t.length >= 2 ? [s, Math.min(...t) - tol, Math.max(...t) + tol] : [s, s.t0, s.t1];
  });
  const rest = new Set();
  for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) {
    if (labels[y * w + x] !== b.id) continue;
    if (!spans.some(([s, lo, hi]) => { const t = alongLine(s, x, y); return t >= lo && t <= hi && offLine(s, x, y) <= tol; })) rest.add(y * w + x);
  }
  const out = [], arcs = [];
  for (const start of rest) {
    rest.delete(start);
    const todo = [start], all = [];
    while (todo.length) {
      const i = todo.pop(), x = i % w, y = (i / w) | 0;
      all.push([x, y]);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const j = i + dy * w + dx; if (rest.delete(j)) todo.push(j); }
    }
    if (all.length < H * H * 0.02) continue;
    const xs = all.map(p => p[0]), ys = all.map(p => p[1]);
    const piece = { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys), area: all.length };
    if (tall(piece) > 1.9 * H || wide(piece) > 2.2 * H) continue;
    const round = d.pts.find(p => {
      const r = all.map(q => hyp(q[0] - p.x, q[1] - p.y)), mean = r.reduce((a, v) => a + v, 0) / r.length;
      return mean > 0.6 * H && mean < 3 * H && Math.sqrt(r.reduce((a, v) => a + (v - mean) * (v - mean), 0) / r.length) < Math.max(1.8, 0.09 * H) && hyp(wide(piece), tall(piece)) > 0.6 * H;
    });
    if (round) { arcs.push(piece); continue; }
    piece.id = list.length + 1;
    list.push(piece);
    for (const [x, y] of all) labels[y * w + x] = piece.id;
    out.push(piece);
  }
  return out;
}

/* ---------- letters and numbers ---------- */
/* blots side by side on one line, close enough to belong together */
function groups(list, gap) {
  const parent = list.map((_, i) => i), root = i => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
  const order = list.map((_, i) => i).sort((a, b) => list[a].x0 - list[b].x0);
  for (let n = 0; n < order.length; n++) for (let m = n + 1; m < order.length; m++) {
    const a = list[order[n]], b = list[order[m]];
    if (b.x0 - a.x1 > gap) { if (b.x0 > a.x1 + 40 * gap) break; continue; }
    const over = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
    if (over > 0.35 * Math.min(tall(a), tall(b))) parent[root(order[m])] = root(order[n]);
  }
  const out = new Map();
  for (const i of order) { const r = root(i); if (!out.has(r)) out.set(r, []); out.get(r).push(list[i]); }
  return [...out.values()].map(items => Object.assign(Clean.box(items), { items }));
}
/* a picture of only these blots, enlarged, on white */
function crop(flat, labels, items, size) {
  const box = Clean.box(items), ids = new Set(items.map(b => b.id)), k = Math.max(0.6, Math.min(5, size / Math.max(1, tall(box)))), m = Math.round(size * 0.55);
  const w = Math.round(wide(box) * k) + 2 * m, h = Math.round(tall(box) * k) + 2 * m, out = new Uint8Array(w * h).fill(255);
  const value = (x, y) => {
    if (x < 0 || y < 0 || x >= flat.w || y >= flat.h) return 255;
    const l = labels[y * flat.w + x];
    if (ids.has(l)) return flat.data[y * flat.w + x];
    if (l) return 255;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (ids.has(labels[(y + dy) * flat.w + x + dx])) return flat.data[y * flat.w + x];
    return 255;
  };
  for (let y = 0; y < h - 2 * m; y++) for (let x = 0; x < w - 2 * m; x++) {
    const sx = box.x0 + (x + 0.5) / k - 0.5, sy = box.y0 + (y + 0.5) / k - 0.5, x0 = Math.floor(sx), y0 = Math.floor(sy), tx = sx - x0, ty = sy - y0;
    out[(y + m) * w + x + m] = (value(x0, y0) * (1 - tx) + value(x0 + 1, y0) * tx) * (1 - ty) + (value(x0, y0 + 1) * (1 - tx) + value(x0 + 1, y0 + 1) * tx) * ty;
  }
  return { data: out, w, h };
}
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ", DIGITS = "0123456789.";

/* the small ring of a degree sign, high up at the right end of a number */
function degreeMark(token, H) {
  const big = token.items.filter(b => tall(b) >= 0.6 * H);
  if (!big.length) return null;
  const box = Clean.box(big);
  return token.items.find(b => tall(b) < 0.62 * H && wide(b) < 0.62 * H && tall(b) > 0.18 * H && wide(b) > 0.18 * H && cy(b) < box.y0 + 0.4 * tall(box) && cx(b) > box.x1 - 0.2 * H) || null;
}

/* ---------- the right-angle mark: a little square in the corner ---------- */
function squareMark(flat, labels, v, u1, u2, H) {
  const ink = (x, y) => {
    x = Math.round(x); y = Math.round(y);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const i = (y + dy) * flat.w + x + dx; if (i >= 0 && i < labels.length && labels[i]) return true; }
    return false;
  };
  const step = Math.max(1, Math.round(H / 16));
  for (let s = Math.round(0.45 * H); s <= 1.7 * H; s += step) {
    let hit = 0, all = 0;
    for (let q = 0.2; q <= 1.001; q += 0.1) {
      all += 2;
      if (ink(v.x + u1[0] * s + u2[0] * s * q, v.y + u1[1] * s + u2[1] * s * q)) hit++;
      if (ink(v.x + u2[0] * s + u1[0] * s * q, v.y + u2[1] * s + u1[1] * s * q)) hit++;
    }
    /* the inside of the square is bare paper, unlike a filled blot */
    if (hit >= 0.92 * all && !ink(v.x + (u1[0] + u2[0]) * s * 0.55, v.y + (u1[1] + u2[1]) * s * 0.55)) return true;
  }
  return false;
}

/* ---------- reading ---------- */
/* flat: the grey picture with the light evened out. ocr(picture, mode, whitelist) → {text, confidence}.
   Returns { figures, used }: used holds the blots that belong to diagrams, so that they can be left
   out when the words of the question are read. */
async function read(flat, ocr, found) {
  found = found || Clean.analyse(flat);
  const { list, labels, H } = found, w = flat.w, h = flat.h;
  const drawings = [];
  for (const b of list) {
    const bw = wide(b), bh = tall(b);
    if (Math.max(bw, bh) < 3.2 * H || Math.min(bw, bh) < 1.2 * H || b.area > 0.22 * bw * bh) continue;
    if (b.x0 <= 1 || b.y0 <= 1 || b.x1 >= w - 2 || b.y1 >= h - 2) continue;
    const segs = lines(b, labels, w, H);
    if (segs.length < 2 || segs.length > 24) continue;
    const pts = corners(segs, H), through = onLines(segs, pts, H);
    if (!pts.some(p => p.n > 0)) continue;
    drawings.push({ blot: b, segs, pts, through, tokens: [] });
  }
  const used = new Set(drawings.map(d => d.blot));
  if (!drawings.length) return { figures: [], used: new Set(), labels, H, boxes: [] };

  /* distance from a place to the nearest line of a drawing */
  const reach = (d, x, y) => {
    let best = Infinity;
    for (const s of d.segs) { const t = Math.max(s.t0, Math.min(s.t1, alongLine(s, x, y))), p = point(s, t); best = Math.min(best, hyp(x - p[0], y - p[1])); }
    for (const p of d.pts) best = Math.min(best, hyp(x - p.x, y - p.y));
    return best;
  };
  const own = list.length;
  const freed = drawings.flatMap(d => (d.freed = loose(d, labels, list, w, H)));
  const glyphs = list.slice(0, own).filter(b => !used.has(b) && tall(b) <= 1.9 * H && wide(b) <= 2.2 * H && tall(b) >= 0.1 * H && b.area >= Math.max(3, H * H * 0.008)).concat(freed);
  const marks = glyphs.filter(b => tall(b) < 0.55 * H), letters = glyphs.filter(b => tall(b) >= 0.55 * H);
  const tokens = groups(letters, 0.6 * H);
  for (const m of marks) {
    let best = null, gap = 0.75 * H;
    for (const t of tokens) {
      const dx = Math.max(0, t.x0 - cx(m), cx(m) - t.x1), dy = Math.max(0, t.y0 - cy(m), cy(m) - t.y1), d = hyp(dx, dy);
      if (d < gap) { gap = d; best = t; }
    }
    if (best) best.items.push(m);
  }
  /* words that stand next to one another make a phrase: a line of text, or "Fig. 1.55" */
  const phrases = groups(tokens.map((t, i) => Object.assign(Clean.box(t.items), { token: i })), 1.05 * H);

  const captions = [];
  for (const p of phrases) {
    const parts = p.items.map(i => tokens[i.token]), count = parts.reduce((n, t) => n + t.items.length, 0);
    const nearest = drawings.map(d => [reach(d, cx(p), cy(p)), d]).sort((a, b) => a[0] - b[0])[0];
    if (count >= 3 && count <= 12 && wide(p) >= 2 * H && wide(p) <= 9 * H && nearest[0] <= 9 * H) {
      const seen = await ocr(crop(flat, labels, parts.flatMap(t => t.items), 44), "7", "");
      const m = /f\s*[il1|]\s*[gq9]\s*[.,]?\s*(\d+\s*[.,]\s*\d+|\d+)/i.exec(seen.text || "");
      if (m) { captions.push({ no: m[1].replace(/\s/g, "").replace(",", "."), box: p, items: parts.flatMap(t => t.items) }); continue; }
    }
    if (parts.length > 2 || count > 7 || wide(p) > 5.5 * H) continue; // running text
    for (const t of parts) {
      const near = drawings.map(d => [reach(d, cx(t), cy(t)), d]).sort((a, b) => a[0] - b[0])[0];
      if (near[0] <= 2.6 * H) near[1].tokens.push(t);
    }
  }

  /* what each label says */
  const ringed = new Set();
  for (const d of drawings) {
    d.labels = [];
    for (const t of d.tokens) {
      const ring = degreeMark(t, H), items = ring ? t.items.filter(b => b !== ring) : t.items;
      const big = items.filter(b => tall(b) >= 0.55 * H);
      if (!big.length) continue;
      const x = cx(t), y = cy(t), atCorner = Math.min(...d.pts.map(p => hyp(p.x - x, p.y - y)));
      const single = big.length === 1 && items.length === 1;
      /* the reader can fail on a lone letter at one size and read it surely at another, so each
         label is read three ways and the reading most of them give is taken */
      const see = async only => {
        const votes = new Map();
        for (const [size, mode] of [[32, "10"], [24, "10"], [44, "8"]]) {
          const r = await ocr(crop(flat, labels, items, size), mode, only);
          const text = (r.text || "").replace(/\s+/g, "").replace(/^\.+|\.+$/g, "");
          if (!text) continue;
          const v = votes.get(text) || { text, n: 0, sure: 0 };
          v.n++; v.sure = Math.max(v.sure, r.confidence || 0); votes.set(text, v);
        }
        const all = [...votes.values()].sort((a, b) => b.n - a.n || b.sure - a.sure);
        if (!all.length) return { text: "", sure: 0 };
        /* readings that all differ are a doubt, however sure each one is */
        return { text: all[0].text, sure: all[0].n > 1 || all.length === 1 ? all[0].sure : Math.min(all[0].sure, 50), also: all.slice(1).map(v => v.text) };
      };
      let got = await see(ring ? DIGITS : LETTERS + DIGITS);
      const letter = s => /^[A-Z]$/.test(s), digit = s => /^\d+(?:\.\d+)?$/.test(s);
      if (!ring && single) {
        /* O and 0, I and 1, look alike: at a corner a letter is meant, along a side a number */
        const want = atCorner < 1.9 * H ? LETTERS : "0123456789";
        if (!(want === LETTERS ? letter(got.text) : digit(got.text)) || got.sure < 75) {
          const again = await see(want);
          if (again.text && (again.sure >= got.sure - 10 || !(want === LETTERS ? letter(got.text) : digit(got.text)))) got = again;
        }
      }
      const text = got.text.replace(/^\.+|\.+$/g, "");
      const kind = ring && digit(text) ? "angle" : letter(text) ? "point" : digit(text) ? "length" : null;
      if (!kind) { if (text && items.length <= 3) d.labels.push({ kind: "unknown", text, x, y, items: t.items }); continue; }
      d.labels.push({ kind, text, x, y, sure: got.sure, also: got.also || [], items: t.items });
      if (ring) ringed.add(ring);
    }
  }

  /* one figure for each figure number; a drawing without one stands alone */
  for (const d of drawings) {
    const b = d.blot;
    const best = captions.map(c => [hyp(Math.max(0, b.x0 - c.box.x1, c.box.x0 - b.x1), Math.max(0, b.y0 - c.box.y1, c.box.y0 - b.y1)), c]).sort((a, z) => a[0] - z[0])[0];
    d.caption = best && best[0] <= 8 * H ? best[1] : null;
  }
  const sets = [];
  for (const d of drawings) {
    const set = d.caption && sets.find(s => s.no === d.caption.no);
    if (set) set.parts.push(d); else sets.push({ no: d.caption ? d.caption.no : null, parts: [d] });
  }

  /* only what turned out to be a diagram is kept out of the words: a box round a paragraph is not one */
  const figures = [], taken = new Set(), boxes = [];
  for (const set of sets) {
    const figure = describe(set, flat, labels, H);
    if (Object.keys(figure.points).length < 3) continue;
    figures.push(figure); boxes.push(set.parts.map(d => d.blot));
    for (const d of set.parts) {
      taken.add(d.blot);
      for (const b of d.freed) taken.add(b);
      for (const l of d.labels) for (const b of l.items) taken.add(b);
      if (d.caption) for (const b of d.caption.items) taken.add(b);
    }
  }
  return { figures, used: taken, labels, H, boxes };
}

/* A long line on a bent page comes out as overlapping pieces that are nearly parallel: they are one. */
function straight(pts, through) {
  const out = through.map(l => l.slice());
  const way = l => { const a = pts[l[0]], b = pts[l[l.length - 1]], d = hyp(b.x - a.x, b.y - a.y) || 1; return [(b.x - a.x) / d, (b.y - a.y) / d]; };
  for (let again = true; again;) {
    again = false;
    for (let i = 0; i < out.length && !again; i++) for (let j = i + 1; j < out.length && !again; j++) {
      const a = out[i], b = out[j], u = way(a), v = way(b);
      if (Math.abs(u[0] * v[1] - u[1] * v[0]) > 0.09) continue;
      const shared = a.filter(p => b.includes(p));
      if (!shared.length) continue;
      const t = p => (pts[p].x - pts[a[0]].x) * u[0] + (pts[p].y - pts[a[0]].y) * u[1];
      if (shared.length < 2) {
        /* through one point only: they must carry straight on, not set out side by side */
        const sides = l => l.filter(p => p !== shared[0]).map(p => Math.sign(t(p) - t(shared[0])));
        if (sides(a).some(x => sides(b).includes(x))) continue;
      }
      out[i] = [...new Set([...a, ...b])].sort((p, q) => t(p) - t(q));
      out.splice(j, 1);
      again = true;
    }
  }
  return out;
}

/* the figure in words: points, the lines through them, lengths and angles */
function describe(set, flat, labels, H) {
  const points = {}, unnamed = {}, through = [], lengths = [], angles = [], right = [], doubts = [];
  const box = Clean.box(set.parts.flatMap(d => [d.blot, ...d.labels.flatMap(l => l.items)]));
  for (const d of set.parts) {
    const name = new Array(d.pts.length).fill(null);
    const pairs = [];
    let joined = straight(d.pts, d.through);
    for (const l of d.labels) if (l.kind === "point") d.pts.forEach((p, i) => { const far = hyp(p.x - l.x, p.y - l.y); if (far <= 2.6 * H) pairs.push([far, l, i]); });
    const done = new Set();
    const full = [];
    for (const [, l, i] of pairs.sort((a, b) => a[0] - b[0])) {
      if (done.has(l) || name[i] || points[l.text]) continue;
      name[i] = l.text; done.add(l);
      points[l.text] = [d.pts[i].x - box.x0, box.y1 - d.pts[i].y];
      if (l.sure < 60) doubts.push({ kind: "point", name: l.text });
    }
    for (const l of d.labels) if (l.kind === "point" && !done.has(l)) doubts.push({ kind: "stray", text: l.text });
    for (const l of d.labels) if (l.kind === "unknown") doubts.push({ kind: "stray", text: l.text });
    /* where a piece of a line merely stops part of the way along it, there is no point */
    const times = i => joined.filter(l => l.includes(i)).length;
    joined = joined.map(line => line.filter((i, k) => name[i] || k === 0 || k === line.length - 1 || d.pts[i].n > 0 || times(i) > 1));
    /* a corner without a letter is kept as ?1, ?2 … so the student can give it its letter */
    for (const line of joined) full.push(line.map(i => {
      if (name[i]) return name[i];
      let as = d.pts[i].as;
      if (!as) { as = d.pts[i].as = "?" + (Object.keys(unnamed).length + 1); unnamed[as] = [d.pts[i].x - box.x0, box.y1 - d.pts[i].y]; }
      return as;
    }));
    through.push(...full);
    /* a length belongs to the stretch of line it is written beside */
    for (const l of d.labels) {
      if (l.kind !== "length") continue;
      let best = null;
      for (const line of joined) {
        /* a side whose end letter was missed still takes its own number, not another side's */
        const named = line.filter((i, k) => name[i] || k === 0 || k === line.length - 1);
        for (let k = 0; k + 1 < named.length; k++) {
          const a = d.pts[named[k]], b = d.pts[named[k + 1]], len = hyp(b.x - a.x, b.y - a.y);
          const t = ((l.x - a.x) * (b.x - a.x) + (l.y - a.y) * (b.y - a.y)) / (len * len);
          const off = Math.abs((l.x - a.x) * (b.y - a.y) - (l.y - a.y) * (b.x - a.x)) / len;
          if (t < 0.1 || t > 0.9 || off > 2.4 * H) continue;
          const score = off + 0.25 * Math.abs(t - 0.5) * H;
          if (!best || score < best.score) best = { score, a: name[named[k]] || a.as, b: name[named[k + 1]] || b.as };
        }
      }
      if (best) { const [a, b] = [best.a, best.b].sort(); lengths.push({ a, b, x: +l.text, text: l.text, sure: l.sure }); }
      else doubts.push({ kind: "stray", text: l.text });
    }
    /* the ways out of each point */
    const rays = i => {
      const out = [];
      for (const line of joined) {
        const at = line.indexOf(i);
        if (at < 0) continue;
        for (const side of [-1, 1]) {
          let j = at + side;
          while (line[j] !== undefined && !name[line[j]]) j += side;
          if (line[j] === undefined) continue;
          const p = d.pts[line[j]], q = d.pts[i];
          /* the angle is named by the far end of its arm, as in books */
          let far = j;
          for (let k = j + side; line[k] !== undefined; k += side) if (name[line[k]]) far = k;
          out.push({ to: name[line[far]], a: Math.atan2(p.y - q.y, p.x - q.x), u: [(p.x - q.x) / hyp(p.x - q.x, p.y - q.y), (p.y - q.y) / hyp(p.x - q.x, p.y - q.y)] });
        }
      }
      return out.sort((a, b) => a.a - b.a);
    };
    const turn = (a, b) => (b - a + 4 * Math.PI) % (2 * Math.PI);
    /* an angle is written inside the angle it measures */
    for (const l of d.labels) {
      if (l.kind !== "angle") continue;
      let best = null;
      d.pts.forEach((p, i) => {
        const far = hyp(l.x - p.x, l.y - p.y);
        if (!name[i] || far > 4 * H || (best && far >= best.far)) return;
        const out = rays(i), to = Math.atan2(l.y - p.y, l.x - p.x);
        for (let k = 0; k < out.length; k++) {
          const a = out[k], b = out[(k + 1) % out.length], span = turn(a.a, b.a);
          if (span > 0.05 && span < Math.PI - 0.05 && turn(a.a, to) < span) best = { far, v: name[i], a: a.to, c: b.to, drawn: span * 180 / Math.PI };
        }
      });
      /* diagrams are drawn nearly true: a number far from the angle as drawn is a misreading */
      const text = best && [l.text, ...l.also].find(t => +t > 0 && +t < 180 && Math.abs(+t - best.drawn) <= 25);
      if (text) angles.push({ v: best.v, a: best.a, c: best.c, x: +text, text, sure: l.sure });
      else if (best) doubts.push({ kind: "angle", name: "∠" + best.a + best.v + best.c, text: l.text });
      else doubts.push({ kind: "stray", text: l.text + "°" });
    }
    d.pts.forEach((p, i) => {
      if (!name[i]) return;
      const out = rays(i);
      for (let m = 0; m < out.length; m++) for (let n = m + 1; n < out.length; n++) {
        const dot = out[m].u[0] * out[n].u[0] + out[m].u[1] * out[n].u[1];
        if (Math.abs(dot) < 0.14 && squareMark(flat, labels, p, out[m].u, out[n].u, H)) right.push({ v: name[i], a: out[m].to, c: out[n].to });
      }
    });
  }
  return { no: set.no, box, points, unnamed, lines: through, lengths, angles, right, doubts };
}

/* the part the solver needs: whatever hangs on a corner that still has no letter is left out */
const named = (f, ...names) => names.every(n => n in f.points);
const plain = f => ({
  points: f.points, lines: f.lines.map(l => l.filter(n => n in f.points)).filter(l => l.length > 1),
  lengths: f.lengths.filter(l => named(f, l.a, l.b)).map(l => [l.a, l.b, l.x, l.text]),
  angles: f.angles.filter(q => named(f, q.v, q.a, q.c)).map(q => [q.v, q.a, q.c, q.x]),
  right: f.right.filter(r => named(f, r.v, r.a, r.c)).map(r => [r.v, r.a, r.c])
});
/* sides whose number does not fit the way they are drawn: a sign of a misread figure */
function odd(f) {
  const all = Object.assign({}, f.points, f.unnamed);
  const known = f.lengths.filter(l => l.a in f.points && l.b in f.points).map(l => ({ name: l.a + l.b, k: l.x / hyp(all[l.a][0] - all[l.b][0], all[l.a][1] - all[l.b][1]) }));
  if (known.length < 3) return [];
  const middle = known.map(s => s.k).sort((a, b) => a - b)[known.length >> 1];
  return known.filter(s => Math.abs(Math.log(s.k / middle)) > Math.log(1.3)).map(s => s.name);
}
/* ---------- every drawing on the page ---------- */
/* A circle or a cone in a cylinder has no corners to read, but it still belongs to its question.
   found: Clean.analyse of the picture. rows: the boxes of the lines of writing. Returns the boxes of
   the drawings with the letters and numbers that stand round them. */
function drawn({ w, h }, { list, labels, H }, rows, read) {
  const apart = (a, b) => [Math.max(a.x0 - b.x1, b.x0 - a.x1, 0), Math.max(a.y0 - b.y1, b.y0 - a.y1, 0)];
  const edge = b => b.x0 <= 1 || b.y0 <= 1 || b.x1 >= w - 2 || b.y1 >= h - 2;
  const written = b => rows.some(r => cx(b) > r.x0 - 0.3 * H && cx(b) < r.x1 + 0.3 * H && cy(b) > r.y0 - 0.15 * H && cy(b) < r.y1 + 0.15 * H);
  /* a frame round some lines of writing is no drawing, nor is an empty box to fill in */
  const frame = b => rows.filter(r => cx(r) > b.x0 && cx(r) < b.x1 && cy(r) > b.y0 && cy(r) < b.y1).length > 1;
  /* a tick or a line of the student's pen over the writing, or a root sign, stands in a line of the question */
  const across = b => rows.reduce((sum, r) => sum + Math.max(0, Math.min(b.x1, r.x1) - Math.max(b.x0, r.x0)) * Math.max(0, Math.min(b.y1, r.y1) - Math.max(b.y0, r.y0)), 0) > 0.12 * wide(b) * tall(b);
  /* the lines of a drawing are thin: the edge of a table or a shadow is not */
  const thin = b => {
    let all = 0, rim = 0;
    for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) {
      const i = y * w + x; if (labels[i] !== b.id) continue;
      all++; if (labels[i - 1] !== b.id || labels[i + 1] !== b.id || labels[i - w] !== b.id || labels[i + w] !== b.id) rim++;
    }
    return 2 * all / Math.max(1, rim) <= Math.max(6, 0.32 * H);
  };
  let boxes = list.filter(b => Math.max(wide(b), tall(b)) >= 4 * H && Math.min(wide(b), tall(b)) >= 1.2 * H && tall(b) >= 2.4 * H && b.area <= 0.22 * wide(b) * tall(b) && !edge(b) && !frame(b) && !across(b) && thin(b))
    .map(b => ({ x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1 }));
  const join = near => {
    for (let again = true; again;) {
      again = false;
      for (let i = 0; i < boxes.length && !again; i++) for (let j = i + 1; j < boxes.length && !again; j++) {
        const [dx, dy] = apart(boxes[i], boxes[j]);
        if (dx <= near && dy <= near) { boxes[i] = Clean.box([boxes[i], boxes[j]]); boxes.splice(j, 1); again = true; }
      }
    }
  };
  join(1.2 * H);
  /* a drawing closes in some paper: a triangle, a circle, the side of a cylinder. A stroke of the pen does not */
  const closed = b => {
    const m = 2, bw = Math.round(wide(b)) + 2 * m, bh = Math.round(tall(b)) + 2 * m, wall = new Uint8Array(bw * bh), r = Math.max(1, Math.round(0.05 * H));
    for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) if (labels[y * w + x] > 0)
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const X = x - b.x0 + m + dx, Y = y - b.y0 + m + dy; if (X > 0 && Y > 0 && X < bw - 1 && Y < bh - 1) wall[Y * bw + X] = 1; }
    let most = 0;
    for (let start = 0; start < wall.length; start++) {
      if (wall[start]) continue;
      const todo = [start]; let n = 0; wall[start] = 1;
      while (todo.length) {
        const i = todo.pop(), x = i % bw; n++;
        for (const j of [x && i - 1, x < bw - 1 && i + 1, i - bw, i + bw]) if (j !== false && j >= 0 && j < wall.length && !wall[j]) { wall[j] = 1; todo.push(j); }
      }
      /* the first piece is the paper round the drawing */
      if (start && n > most) most = n;
    }
    return most >= Math.max(2.5 * H * H, 0.05 * wide(b) * tall(b));
  };
  boxes = boxes.filter(b => (read || []).some(r => cx(r) > b.x0 && cx(r) < b.x1 && cy(r) > b.y0 && cy(r) < b.y1) || closed(b));
  const small = list.filter(b => b.area >= Math.max(4, 0.008 * H * H) && !edge(b) && tall(b) <= 4 * H && wide(b) <= 4 * H && !written(b));
  boxes = boxes.map(box => {
    let now = box;
    for (let round = 0; round < 3; round++) {
      const more = small.filter(b => { const [dx, dy] = apart(now, b), [fx, fy] = apart(box, b); return Math.hypot(dx, dy) <= 1.1 * H && Math.hypot(fx, fy) <= 3.2 * H; });
      now = Clean.box([now, ...more]);
    }
    return now;
  });
  join(0.2 * H);
  return boxes;
}

const api = { read, plain, odd, lines, corners, drawn };
if (node) module.exports = api; else g.Figure = api;
})(this);
