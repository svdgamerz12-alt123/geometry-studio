/* Plays a solved lesson in either style: "full" (the moving, cinematic figure) or "reduced"
   (a still figure that lights up the part in use while the answer is written line by line). */
(function (g) {
"use strict";
const I = g.I18N, T = I.T, K = g.Solve;
const { add, sub, mul, unit, polar, dirOf, lerp, dist, mid } = K.v;
const S = 100; // svg units for one unit of the figure
const clamp = x => Math.max(0, Math.min(1, x));
const ease = k => { k = clamp(k); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
const n2 = x => +x.toFixed(2);
const XY = p => [p[0] * S, -p[1] * S];
const pt = p => { const q = XY(p); return n2(q[0]) + " " + n2(q[1]); };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const COL = {
  full: { ink: "#f3f5ff", faint: "#8f9ac0", gold: "#f6cf6f", blue: "#93adff", mint: "#5ae6bb", violet: "#c9adff", coral: "#ff9c8e", helper: "#c9adff", circle: "#93adff", bg: "#0c1327" },
  reduced: { ink: "#1c2333", faint: "#8a91a5", gold: "#8a5a00", blue: "#2450b5", mint: "#0b6b4a", violet: "#7c3aed", coral: "#c2410c", helper: "#2450b5", circle: "#6c7590", bg: "#ffffff", hot: "#d95f02" }
};
const TAGS = { given: () => T`Given`, helper: () => T`Helper line · not in the question`, theorem: () => T`Important theorem`, step: () => T`Working`, answer: () => T`Answer`, extra: () => T`Extra check · not asked` };

/* ---------- what is on the figure at each line ---------- */
function plan(lesson, style) {
  const all = lesson.els.filter(e => style === "full" || !e.full);
  const seen = new Set(all.filter(e => !e.hidden).map(e => e.id)), moved = {}, at = [];
  for (const b of lesson.beats) {
    for (const id of b.off || []) seen.delete(id);
    for (const id of b.on || []) if (all.some(e => e.id === id)) seen.add(id);
    if (style === "full" || b.settle) for (const id in b.move || {}) moved[id] = b.move[id]; // "settle": a move the simple animation needs too
    at.push({ seen: new Set(seen), moved: Object.assign({}, moved) });
  }
  return { els: all, at };
}
const reflect = (p, a, b) => { const d = unit(sub(b, a)), r = sub(p, a), k = r[0] * d[0] + r[1] * d[1]; return add(a, sub(mul(d, 2 * k), r)); };
function squareOf(e) {
  const d = sub(e.b, e.a);
  let n = [-d[1], d[0]];
  if (n[0] * (e.away[0] - e.a[0]) + n[1] * (e.away[1] - e.a[1]) > 0) n = mul(n, -1);
  return [e.a, e.b, add(e.b, n), add(e.a, n)];
}
const arcPoints = (c, r, a0, a1, n = 24) => Array.from({ length: n + 1 }, (_, i) => polar(c, r, a0 + (a1 - a0) * i / n));
function extent(e) {
  switch (e.k) {
    case "pt": return [e.p];
    case "seg": case "tick": case "len": return [e.a, e.b];
    case "circle": return [[e.at[0] - e.r, e.at[1] - e.r], [e.at[0] + e.r, e.at[1] + e.r]];
    case "arc": case "sector": return [...arcPoints(e.at, e.r, e.a0, e.a1), ...(e.k === "sector" ? [e.at] : [])];
    case "ellipse": return [[e.at[0] - e.rx, e.at[1] - e.ry], [e.at[0] + e.rx, e.at[1] + e.ry]];
    case "poly": return e.pts;
    case "region": return [...e.pts, e.arc.from, e.arc.to];
    case "square": return squareOf(e);
    case "txt": return [e.p];
    case "axes": return [[e.x0 * e.sx, e.y0 * e.sy], [e.x1 * e.sx, e.y1 * e.sy]];
    default: return [];
  }
}
function boxOf(els, seen, moved) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const e of els) {
    if (!seen.has(e.id)) continue;
    const m = moved[e.id] || [0, 0];
    for (const q of extent(e)) {
      const p = XY(add(q, m));
      x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]);
    }
  }
  return x0 > x1 ? [-100, -100, 100, 100] : [x0, y0, x1, y1];
}
/* a point standing on the side ab, between its ends */
const between = (p, a, b) => { const d = sub(b, a), L = d[0] * d[0] + d[1] * d[1] || 1, k = ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / L; return k > 0.08 && k < 0.92 && Math.abs((p[0] - a[0]) * d[1] - (p[1] - a[1]) * d[0]) / Math.sqrt(L) < 0.02 * Math.sqrt(L); };
/* the view for a box in a stage of W × H pixels, leaving room for the names round the edge
   (and more of it when a measuring line has to stand outside a side) */
function fit(b, W, H, roomy) {
  const padX = Math.min(52, W * 0.13) + (roomy ? 14 : 0), padY = Math.min(34, H * 0.12) + (roomy ? 20 : 0);
  const foot = 16; // the key to the lines sits along the bottom
  const upp = Math.max((b[2] - b[0]) / (W - 2 * padX), (b[3] - b[1]) / (H - 2 * padY - foot), 0.05);
  const w = W * upp, h = H * upp;
  return [(b[0] + b[2]) / 2 - w / 2, (b[1] + b[3]) / 2 - h / 2 + foot / 2 * upp, w, h];
}
const roomy = (els, seen) => els.some(l => l.k === "len" && seen.has(l.id) && els.some(q => q.k === "pt" && seen.has(q.id) && between(q.p, l.a, l.b)));

/* ---------- where the words on the figure go ---------- */
const BOXES = "words placed"; // not an id any element can have
/* where the letters X and Y go: the end of the axis, and the shift from it in screen pixels */
const axisNames = e => [[[e.x1 * e.sx, Math.max(e.y0, Math.min(e.y1, 0)) * e.sy], -6, -11, "X"], [[Math.max(e.x0, Math.min(e.x1, 0)) * e.sx, e.y1 * e.sy], 11, 8, "Y"]];
/* how far a point is from the piece of line ab */
const apart = (p, a, b) => { const d = sub(b, a), k = clamp(((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] * d[0] + d[1] * d[1] || 1)); return dist(p, add(a, mul(d, k))); };
/* everything is measured in screen pixels round the point the words belong to */
function labels(els, seen, moved, view, W) {
  const upp = view[2] / W, out = {}, taken = [], dots = [], strokes = [], lines = [];
  const px = p => { const q = XY(p); return [(q[0] - view[0]) / upp, (q[1] - view[1]) / upp]; };
  const shift = (p, e) => moved[e.id] ? add(p, moved[e.id]) : p;
  const trace = (a, b) => { const n = Math.max(2, Math.ceil(dist(a, b) / 7)); for (let i = 0; i <= n; i++) strokes.push(lerp(a, b, i / n)); };
  for (const e of els) {
    if (!seen.has(e.id)) continue;
    if (e.k === "pt") dots.push(px(shift(e.p, e)));
    if (e.k === "seg") { const a = px(e.a), b = px(e.b); lines.push([a, b]); trace(a, b); }
    if (e.k === "tick") { const a = px(e.a), b = px(e.b), m = mid(a, b), u = unit(sub(b, a)), n = [-u[1] * 8, u[0] * 8]; trace(sub(m, n), add(m, n)); }
    if (e.k === "circle" || e.k === "arc") for (const p of arcPoints(e.at, e.r, e.a0 || 0, e.a1 === undefined ? 360 : e.a1, 72)) strokes.push(px(p));
  }
  const H = view[3] / upp, button = [W - 48, 0, W, 48]; // the full-screen button's corner
  const overlap = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  function place(id, text, fs, spots, also) {
    const w = String(text).length * fs * 0.6 + 4, h = fs * 1.15;
    let best = null, low = Infinity;
    spots.forEach(([x, y], i) => {
      const box = [x - w / 2, y - h / 2, x + w / 2, y + h / 2], near = [box[0] - 4, box[1] - 2, box[2] + 4, box[3] + 2];
      let cost = i * 4 + (also ? also([x, y]) : 0);
      for (const t of taken) cost += overlap(near, t) + 3 * overlap(box, t); // words on words are worse than any detour
      for (const d of dots) if (d[0] > box[0] - 4 && d[0] < box[2] + 4 && d[1] > box[1] - 4 && d[1] < box[3] + 4) cost += 300;
      for (const s of strokes) if (s[0] > box[0] && s[0] < box[2] && s[1] > box[1] && s[1] < box[3]) cost += 20;
      cost += 40 * (Math.max(0, -box[0]) + Math.max(0, -box[1]) + Math.max(0, box[2] - W) + Math.max(0, box[3] - H));
      if (overlap(box, button)) cost += 2000;
      if (cost < low) { low = cost; best = [x, y]; }
    });
    /* never off the edge of the stage */
    best = [Math.max(w / 2 + 1, Math.min(W - w / 2 - 1, best[0])), Math.max(h / 2 + 1, Math.min(H - h / 2 - 1, best[1]))];
    taken.push([best[0] - w / 2, best[1] - h / 2, best[0] + w / 2, best[1] + h / 2]);
    out[id] = [view[0] + best[0] * upp, view[1] + best[1] * upp]; // in svg units
  }
  const vis = k => els.filter(e => e.k === k && seen.has(e.id));
  /* the letters X and Y of the axes stay clear; a number on an axis gives way to any words that need its place */
  for (const e of vis("axes")) for (const [q, dx, dy] of axisNames(e)) { const c = px(q); taken.push([c[0] + dx - 5, c[1] + dy - 7, c[0] + dx + 5, c[1] + dy + 7]); }
  /* names of points: in the widest gap between the lines that meet there */
  for (const e of vis("pt")) {
    const p = px(shift(e.p, e)), used = []; // the name goes with a point that has moved
    for (const l of vis("seg")) {
      const a = px(l.a), b = px(l.b), d = sub(b, a), k = ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] * d[0] + d[1] * d[1] || 1);
      if (k < -0.01 || k > 1.01 || dist(p, add(a, mul(d, k))) > 1.5) continue;
      if (dist(p, a) > 3) used.push(dirOf(sub(a, p)));
      if (dist(p, b) > 3) used.push(dirOf(sub(b, p)));
    }
    for (const c of vis("circle")) if (Math.abs(dist(p, px(c.at)) - c.r * S / upp) < 1.5) { const t = dirOf(sub(p, px(c.at))); used.push(t + 90, t - 90); }
    let want = -90;
    if (used.length) {
      const a = used.map(x => ((x % 360) + 360) % 360).sort((x, y) => x - y);
      let gap = -1;
      a.forEach((from, i) => { const g_ = (i + 1 < a.length ? a[i + 1] : a[0] + 360) - from; if (g_ > gap) { gap = g_; want = from + g_ / 2; } });
    }
    if (e.toward) want = dirOf(sub(px(e.toward), p)); // the lesson keeps another side free for a number
    const spots = [];
    for (const r of [15, 22, 36]) for (const turn of [0, 30, -30, 60, -60, 100, -100, 180]) spots.push(polar(p, r, want + turn));
    place(e.id, e.name, 16, spots);
  }
  for (const e of vis("ang")) {
    const v = px(e.v), a = unit(sub(px(e.a), v)), b = unit(sub(px(e.b), v)), m = unit(add(a, b));
    const dir = dirOf(m[0] || m[1] ? m : [-a[1], a[0]]), r = (e.radius || 0.3) * S / upp, spots = [];
    for (const [extra, turn] of [[13, 0], [20, 0], [15, 18], [15, -18], [30, 0], [38, 0], [30, 30], [30, -30], [52, 0], [52, 20], [52, -20]]) spots.push(polar(v, r + extra + String(e.text).length * 2, dir + turn));
    place(e.id, e.text, 12.5, spots);
  }
  /* the words of a square on a side: inside it if they fit, else just beyond it */
  for (const e of vis("square")) {
    if (!e.text) continue;
    const [a, b, c] = squareOf(e).map(px), centre = mid(a, c), m = mid(a, b), n = unit(sub(centre, m)), u = unit(sub(b, a));
    const side = dist(a, b), w = String(e.text).length * 12.5 * 0.6 + 4;
    const beyond = add(m, mul(n, side + Math.abs(n[0]) * w / 2 + Math.abs(n[1]) * 9 + 5));
    const outside = [beyond, add(beyond, mul(u, w * 0.6)), sub(beyond, mul(u, w * 0.6))];
    const inside = [centre, add(centre, mul(n, side * 0.22)), sub(centre, mul(n, side * 0.22))];
    place(e.id, e.text, 12.5, side > w + 2 ? [...inside, ...outside] : [...outside, ...inside]);
  }
  /* lengths of parts first, then a length that runs over a point on its side */
  const whole = e => dots.some(p => between(p, px(shift(e.a, e)), px(shift(e.b, e))));
  for (const e of vis("len").sort((x, y) => whole(x) - whole(y))) {
    const a = px(shift(e.a, e)), b = px(shift(e.b, e)), u = unit(sub(b, a));
    let n = [u[1], -u[0]]; // on screen y points down, so this is the figure's anticlockwise normal
    if (e.away) { const away = px(e.away), m = mid(a, b); if ((away[0] - m[0]) * n[0] + (away[1] - m[1]) * n[1] > 0) n = mul(n, -1); } else if (e.side < 0) n = mul(n, -1);
    const w = String(e.text).length * 13 * 0.6, d = (Math.abs(n[0]) * w / 2 + Math.abs(n[1]) * 8 + 6) * (e.off || 1);
    const off = p => (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1];
    /* the whole of an outer side that has a point on it gets a measuring line, so that it is not read as one of the parts */
    if (whole(e) && !moved[e.id] && !vis("circle").length && !vis("arc").length) {
      if (!dots.every(p => off(p) < 1.5) && dots.every(p => off(p) > -1.5)) n = mul(n, -1);
      if (dots.every(p => off(p) < 1.5)) {
        const clear = g => [0.04, 0.2, 0.35, 0.5, 0.65, 0.8, 0.96].every(k => { const q = add(lerp(a, b, k), mul(n, g)); return !taken.some(t => q[0] > t[0] - 3 && q[0] < t[2] + 3 && q[1] > t[1] - 3 && q[1] < t[3] + 3); });
        const gap = [28, 36, 46, 58].find(clear) || 36, a2 = add(a, mul(n, gap)), b2 = add(b, mul(n, gap));
        const past = Math.abs(n[0]) * w / 2 + Math.abs(n[1]) * 8 + 3;
        out[e.id + ":dim"] = [a2, b2].map(q => [view[0] + q[0] * upp, view[1] + q[1] * upp]);
        place(e.id, e.text, 13, [0.5, 0.35, 0.65].map(k => add(lerp(a2, b2, k), mul(n, past))));
        trace(a2, b2);
        continue;
      }
    }
    const spots = [];
    for (const [along, far, flip] of [[0.5, 1, 1], [0.66, 1, 1], [0.34, 1, 1], [0.5, 1, -1], [0.75, 1, 1], [0.25, 1, 1], [0.5, 1.7, 1], [0.8, 1, 1], [0.66, 1, -1], [0.34, 1, -1], [0.75, 1, -1], [0.25, 1, -1], [0.5, 2.5, 1], [0.5, 2.5, -1], [1.3, 1.5, 1], [-0.3, 1.5, 1], [0.5, 4, 1]]) spots.push(add(lerp(a, b, along), mul(n, d * far * flip)));
    /* words nearer to another line than to their own would be read as that line's */
    const others = lines.filter(([c, f]) => apart(c, a, b) > 2 || apart(f, a, b) > 2);
    /* and words that drift far from their line, to dodge a circle, look like nobody's */
    /* a number lying on an axis of the graph would read as one of the axis's own */
    const onAxis = p => vis("axes").some(g => {
      const o = px([Math.max(g.x0, Math.min(g.x1, 0)) * g.sx, Math.max(g.y0, Math.min(g.y1, 0)) * g.sy]), half = String(e.text).length * 4 + 2;
      /* the axis's numbers run just under the x-axis and just left of the y-axis */
      return (p[1] > o[1] - 8 && p[1] < o[1] + 18) || (p[0] + half > o[0] - 14 && p[0] - half < o[0] + 4);
    });
    place(e.id, e.text, 13, spots, p => (others.some(([c, f]) => apart(p, c, f) < apart(p, a, b) + 2) ? 45 : 0) + 1.5 * Math.max(0, apart(p, a, b) - d * 1.8) + (onAxis(p) ? 30 : 0));
  }
  for (const e of vis("txt")) {
    if (!e.text) continue;
    const p = px(shift(e.p, e)), spots = [p];
    for (const [x, y] of [[0, -18], [0, 18], [-30, 0], [30, 0], [0, -34], [0, 34], [-44, -16], [44, -16], [-44, 16], [44, 16], [0, -52], [0, 52]]) spots.push([p[0] + x, p[1] + y]);
    place(e.id, e.text, 13, spots);
  }
  out[BOXES] = taken.map(b => [view[0] + b[0] * upp, view[1] + b[1] * upp, view[0] + b[2] * upp, view[1] + b[3] * upp]);
  return out;
}

/* ---------- one picture ---------- */
function draw(o) {
  const { els, seen, moved, fresh, hot, style, t, upp, at, flip } = o, C = COL[style], full = style === "full";
  const colour = e => C[e.c || (e.k === "circle" ? "circle" : "ink")] || C.ink;
  const isHot = e => hot.has(e.id);
  const prog = (e, delay = 0, len = 0.9) => full && fresh.has(e.id) ? clamp((t - delay) / len) : 1;
  const move = e => { const m = moved[e.id]; if (!m) return ""; const k = o.moving.has(e.id) ? ease((t - 0.5) / 1.4) : 1; return ` transform="translate(${n2(m[0] * S * k)} ${n2(-m[1] * S * k)})"`; };
  const W = x => n2(x * upp), pt2 = q => `${n2(q[0])} ${n2(q[1])}`;
  const stroke = (d, color, w, opacity = 1, extra = "") => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${W(w)}" stroke-linecap="round" stroke-linejoin="round" opacity="${n2(opacity)}"${extra}/>`;
  const dashed = () => ` stroke-dasharray="${W(7)} ${W(6)}"`;
  const lineOf = (e, d, base) => {
    const lit = isHot(e), color = !full && lit ? C.hot : colour(e);
    const width = !full && lit ? 5 : full && lit ? 3.4 : base;
    return (full && lit ? stroke(d, color, 12, 0.24) : "") + stroke(d, color, width, 1, e.dash && !(lit && !full) ? dashed() : "");
  };
  const arcD = (c, r, a0, a1) => {
    if (a1 - a0 >= 359.9) return arcD(c, r, a0, a0 + 180) + arcD(c, r, a0 + 180, a0 + 359.999).replace("M", "L");
    return `M${pt(polar(c, r, a0))}A${n2(r * S)} ${n2(r * S)} 0 ${a1 - a0 > 180 ? 1 : 0} 0 ${pt(polar(c, r, a1))}`;
  };
  const word = (p, text, color, fs, opacity = 1, id = "") => !p || opacity <= 0 ? "" : `<text${id ? ` id="sv-${id}"` : ""} x="${n2(p[0])}" y="${n2(p[1])}" fill="${color}" font-size="${W(fs)}" font-weight="700" text-anchor="middle" dominant-baseline="central" opacity="${n2(opacity)}" stroke="${C.bg}" stroke-width="${W(4)}" paint-order="stroke" stroke-linejoin="round">${esc(text)}</text>`;
  const layers = [[], [], [], [], []]; // areas, lines, marks, points, words
  for (const e of els) {
    if (!seen.has(e.id)) continue;
    const lit = isHot(e);
    let s = "", layer = 1;
    if (e.k === "poly" || e.k === "sector" || e.k === "region") {
      layer = 0;
      const d = e.k === "poly" ? "M" + e.pts.map(pt).join("L") + "Z"
        : e.k === "sector" ? `M${pt(e.at)}L${pt(polar(e.at, e.r, e.a0))}` + arcD(e.at, e.r, e.a0, e.a0 + (e.a1 - e.a0) * ease(prog(e, 0.3, 1.3))).replace(/^M[^A]*/, "") + "Z"
        : "M" + e.pts.map(pt).join("L") + `A${n2(e.arc.r * S)} ${n2(e.arc.r * S)} 0 0 0 ${pt(e.arc.to)}Z`;
      const base = e.op || (e.k === "region" ? (lit ? (full ? 0.55 : 0.5) : 0.2) : e.k === "sector" ? (full ? 0.4 : 0.28) : lit ? 0.3 : 0.16);
      const pulse = full && lit && e.k === "region" ? 1 + 0.18 * Math.sin(t * 4) : 1;
      s = `<path d="${d}" fill="${!full && lit && e.k !== "region" ? C.hot : colour(e)}" opacity="${n2(Math.min(0.75, base * pulse) * (e.k === "sector" ? 1 : ease(prog(e, 0.2))))}"/>`;
      if (e.k === "sector") s += stroke(d, colour(e), 1.8, 0.9);
    } else if (e.k === "square") {
      layer = 0;
      const [a, b, c, d] = squareOf(e), k = ease(prog(e, 0.2, 1.1));
      const c2 = lerp(b, c, k), d2 = lerp(a, d, k);
      s = `<path d="M${pt(a)}L${pt(b)}L${pt(c2)}L${pt(d2)}Z" fill="${colour(e)}" fill-opacity="${lit ? 0.26 : 0.14}" stroke="${colour(e)}" stroke-width="${W(1.6)}"/>`;
      layers[4].push(word(at[e.id] || XY(mid(a, c2)), e.text, colour(e), 12.5, clamp(k * 2 - 1), e.id));
    } else if (e.k === "seg") {
      const k = ease(prog(e, 0.15));
      s = lineOf(e, `M${pt(e.a)}L${pt(lerp(e.a, e.b, k))}`, e.dash ? 2 : 2.4);
      if (k <= 0) s = "";
    } else if (e.k === "circle") s = lineOf(e, arcD(e.at, e.r, 90, 90 + Math.max(0.5, 360 * ease(prog(e, 0, 1.4)))), 2.2);
    else if (e.k === "arc") {
      const d = arcD(e.at, e.r, e.a0, e.a0 + Math.max(0.5, (e.a1 - e.a0) * ease(prog(e, 0.2, 1.2))));
      s = stroke(d, !full && lit ? C.hot : colour(e), e.wide ? (lit ? 6 : 4) : 2.4, lit ? 1 : 0.85);
      if (full && lit) s = stroke(d, colour(e), 14, 0.22) + s;
    } else if (e.k === "ellipse") {
      const rx = n2(e.rx * S), ry = n2(e.ry * S), [x, y] = XY(e.at);
      const half = (sweep, extra) => stroke(`M${n2(x - rx)} ${n2(y)}A${rx} ${ry} 0 0 ${sweep} ${n2(x + rx)} ${n2(y)}`, !full && lit ? C.hot : colour(e), lit ? 3.4 : 2.2, prog(e), extra);
      s = e.back ? half(1, dashed()) + half(0, "") : half(1, "") + half(0, "");
    } else if (e.k === "right") {
      layer = 2;
      const k = prog(e, 0.4, 0.8), v = XY(e.v), a = unit(sub(XY(e.a), v)), b = unit(sub(XY(e.b), v)), z = (13 + 8 * (1 - ease(k))) * upp;
      const q = (x, y) => `${n2(v[0] + a[0] * x + b[0] * y)} ${n2(v[1] + a[1] * x + b[1] * y)}`;
      s = stroke(`M${q(z, 0)}L${q(z, z)}L${q(0, z)}`, !full && lit ? C.hot : full ? C.gold : C.ink, lit ? 3.4 : 2, clamp(k * 2));
      if (full && k < 1 && k > 0) s += `<circle cx="${n2(v[0])}" cy="${n2(v[1])}" r="${W(8 + 34 * k)}" fill="none" stroke="${C.gold}" stroke-width="${W(2)}" opacity="${n2(1 - k)}"/>`;
    } else if (e.k === "ang") {
      layer = 2;
      const k = ease(prog(e, 0.5)), a0 = dirOf(sub(e.a, e.v)), a1 = dirOf(sub(e.b, e.v));
      let from = a0, sweep = ((a1 - a0) % 360 + 360) % 360;
      if (sweep > 180) { from = a1; sweep = 360 - sweep; }
      if (e.reflex) { from += sweep; sweep = 360 - sweep; }
      const r = e.radius || 0.3, color = !full && lit ? C.hot : colour(e);
      s = k > 0 ? stroke(arcD(e.v, r, from, from + Math.max(0.5, sweep * k)), color, lit ? 3.6 : 2.2) : "";
      layers[4].push(word(at[e.id], e.text, color, 12.5, clamp(k * 2 - 0.6), e.id));
    } else if (e.k === "tick") {
      layer = 2;
      const m = mid(XY(e.a), XY(e.b)), u = unit(sub(XY(e.b), XY(e.a))), n = [-u[1], u[0]];
      for (let i = 0; i < e.n; i++) {
        const c = add(m, mul(u, (i - (e.n - 1) / 2) * 6 * upp));
        s += stroke(`M${n2(c[0] - n[0] * 7 * upp)} ${n2(c[1] - n[1] * 7 * upp)}L${n2(c[0] + n[0] * 7 * upp)} ${n2(c[1] + n[1] * 7 * upp)}`, !full && lit ? C.hot : colour(e), lit ? 3.4 : 2.2, prog(e, 0.4));
      }
    } else if (e.k === "axes") {
      layer = 0;
      const line = (a, b, w, op) => stroke(`M${pt(a)}L${pt(b)}`, C.faint, w, op);
      /* a number on an axis, unless words, a point or another number stand there */
      const written_ = [];
      const tick = (p, value) => {
        const t_ = K.m.num(value), w = (t_.length * 3 + 1) * upp, h = 5 * upp;
        const covered = written_.some(o => Math.abs(o[0] - p[0]) < o[2] + w && Math.abs(o[1] - p[1]) < 2 * h)
          || (at[BOXES] || []).some(b => p[0] + w > b[0] && p[0] - w < b[2] && p[1] + h > b[1] && p[1] - h < b[3])
          || els.some(q => q.k === "pt" && seen.has(q.id) && Math.abs(XY(q.p)[0] - p[0]) < w + 3 * upp && Math.abs(XY(q.p)[1] - p[1]) < h + 3 * upp);
        if (covered) return "";
        written_.push([p[0], p[1], w]);
        return word(p, t_, C.faint, 10);
      };
      for (let x = Math.ceil(e.x0 / e.step) * e.step; x <= e.x1 + 1e-9; x += e.step) {
        const zero = Math.abs(x) < 1e-9;
        s += line([x * e.sx, e.y0 * e.sy], [x * e.sx, e.y1 * e.sy], zero ? 1.8 : 0.7, zero ? 1 : 0.28);
        if (!zero) s += tick(add(XY([x * e.sx, Math.max(e.y0, Math.min(e.y1, 0)) * e.sy]), [0, 11 * upp]), x);
      }
      for (let y = Math.ceil(e.y0 / e.step) * e.step; y <= e.y1 + 1e-9; y += e.step) {
        const zero = Math.abs(y) < 1e-9;
        s += line([e.x0 * e.sx, y * e.sy], [e.x1 * e.sx, y * e.sy], zero ? 1.8 : 0.7, zero ? 1 : 0.28);
        if (!zero) s += tick(add(XY([Math.max(e.x0, Math.min(e.x1, 0)) * e.sx, y * e.sy]), [-11 * upp, 0]), y);
      }
      for (const [q, dx, dy, name] of axisNames(e)) s += word(add(XY(q), [dx * upp, dy * upp]), name, C.faint, 12);
    } else if (e.k === "pt") {
      layer = 3;
      const k = prog(e, 0.1, 0.5), [x, y] = XY(e.p), color = !full && lit ? C.hot : C.ink;
      s = `<circle cx="${n2(x)}" cy="${n2(y)}" r="${W(lit ? 5.5 : 4)}" fill="${color}" opacity="${n2(k)}"/>`;
      layers[4].push(word(at[e.id], e.name, color, 16, k, e.id));
    } else if (e.k === "len" || e.k === "txt") {
      layer = 4;
      const color = !full && lit ? C.hot : e.c ? colour(e) : C.ink;
      const k = ease(prog(e, 0.5, 0.7)), dim = at[e.id + ":dim"];
      s = word(at[e.id], e.text, color, full && lit ? 15 : 13, k, e.id);
      if (dim && k > 0) {
        const [p1, p2] = dim, u = unit(sub(p2, p1)), end = q => `M${n2(q[0] - u[1] * 5 * upp)} ${n2(q[1] + u[0] * 5 * upp)}L${n2(q[0] + u[1] * 5 * upp)} ${n2(q[1] - u[0] * 5 * upp)}`;
        layers[2].push(stroke(`M${pt2(p1)}L${pt2(p2)}${end(p1)}${end(p2)}`, color, 1.3, 0.75 * k));
      }
    }
    if (s) layers[layer].push(move(e) && e.k !== "len" && e.k !== "txt" ? `<g${move(e)}>${s}</g>` : s);
  }
  /* one triangle folded over onto the other */
  if (flip && full) {
    const k = ease((t - 0.8) / 2.2), pts = flip.pts.map(p => lerp(p, reflect(p, flip.a, flip.b), k));
    layers[2].push(`<path d="M${pts.map(pt).join("L")}Z" fill="${C.gold}" fill-opacity=".24" stroke="${C.gold}" stroke-width="${W(3)}" stroke-linejoin="round" opacity="${n2(clamp(t / 0.5))}"/>`);
  }
  return layers.map(l => l.join("")).join("");
}

/* brings a card of a sideways row into view without moving the page */
function slideTo(row, card) {
  if (!row || !card || row.scrollWidth <= row.clientWidth + 1) return;
  row.scrollBy({ left: card.getBoundingClientRect().left - row.getBoundingClientRect().left - 2, behavior: "smooth" });
}
g.slideTo = slideTo;

/* ---------- the page round the figure, and the player ---------- */
function Show(root, o) {
  let lesson = null, voiced = null, style = "full", p = null, chapter = "";
  let n = 0, t = 0, started = false, playing = false, single = false, last = 0, raf = 0, views = [], places = [], shown = -1, parts = null;
  root.innerHTML = `
  <div class="sv-q"></div>
  <div class="sv-parts" hidden><div class="sv-tabs" role="tablist"></div><div class="sv-told"></div></div>
  <div class="sv-card">
    <div class="sv-bar"><span class="sv-tag"></span><span class="sv-count"></span><b class="sv-title"></b><p class="sv-done" role="status" hidden></p></div>
    <div class="sv-stage"><svg role="img"></svg><div class="sv-legend"></div><button class="sv-full" type="button"></button></div>
    <div class="sv-subs">
    <div class="sv-mid"><button class="sv-poster" type="button"></button><div class="sv-board" aria-live="polite"></div></div>
    <p class="sv-caption"></p>
    </div>
    <nav class="sv-ctl">
      <div class="sv-row"><button class="sv-back" type="button"></button><button class="sv-play" type="button"></button><button class="sv-next" type="button"></button><button class="sv-voice" type="button"></button></div>
      <div class="sv-row2"><input class="sv-seek" type="range" min="0" step="0.02" value="0"><select class="sv-speed"><option value="0.5">0.5×</option><option value="1">1×</option><option value="1.6">1.6×</option><option value="2.5">2.5×</option></select></div>
    </nav>
  </div>
  <div class="sv-styles" role="group"><span></span><button type="button" data-s="full"></button><button type="button" data-s="reduced"></button></div>
  <section class="sv-written"><div class="head"><h2></h2><span class="head-btns"><button class="view-steps" type="button"></button><button class="sv-copy" type="button"></button></span></div><ol></ol></section>
  <div class="sv-flyers" aria-hidden="true"></div>`;
  const $ = c => root.querySelector(".sv-" + c), svg = root.querySelector("svg"), board = $("board"), card = $("card");

  const words_ = s => s.split(/\s+/).length;
  const spoken = i => {
    const b = voiced.beats[i];
    return [b.w, ...[].concat(b.m), b.r, i === voiced.beats.length - 1 && !following() && voiced.closing].filter(Boolean).map(x => /[.?:।]$/.test(x) ? x : x + ".").join(" ");
  };
  const reading = i => Math.max(2.6, words_(spoken(i)) * 0.33);
  const animation = () => style === "full" ? 2 : 0.7;
  const speaking = () => o.voiceOn() && o.canSpeak();

  function size() { return [svg.clientWidth || 360, svg.clientHeight || 280]; }
  /* the view and the places of the words for every line, worked out once for the stage's size */
  function lay() {
    const [W, H] = size();
    const union = new Set(), shift = {};
    for (const a of p.at) { for (const id of a.seen) union.add(id); Object.assign(shift, a.moved); }
    const still = fit(boxOf(p.els, union, {}), W, H, roomy(p.els, union));
    views = p.at.map(a => style === "full" ? fit(boxOf(p.els, a.seen, a.moved), W, H, roomy(p.els, a.seen)) : still);
    places = p.at.map((a, i) => labels(p.els, a.seen, a.moved, views[i], W));
  }
  function render() {
    if (!lesson || root.hidden || !svg.clientWidth) return;
    const [W] = size(), a = p.at[n], before = n ? p.at[n - 1] : null, b = lesson.beats[n];
    const tt = started ? t : 99;
    const k = style === "full" && n && started ? ease(tt / 1.1) : 1;
    const view = views[n].map((v, j) => k < 1 ? views[n - 1][j] + (v - views[n - 1][j]) * k : v);
    svg.setAttribute("viewBox", view.map(n2).join(" "));
    /* at the start the whole figure draws itself */
    const fresh = new Set([...a.seen].filter(id => !before || !before.seen.has(id)));
    const moving = new Set(Object.keys(a.moved).filter(id => !before || !before.moved[id]));
    svg.innerHTML = draw({ els: p.els, seen: a.seen, moved: a.moved, moving, fresh, hot: new Set(started ? b.hot || [] : []), style, t: tt, upp: view[2] / W, at: places[n], flip: started && a.seen.size ? b.flip : null });
    lines(tt);
    /* the last line is the answer: say so, as a finished construction does */
    const done = $("done"), solvedNow = started && n === lesson.beats.length - 1;
    card.classList.toggle("done", solvedNow);
    if (done.hidden === solvedNow) { done.hidden = !solvedNow; const on = solvedNow && following(); done.textContent = on ? T`✓ PART ${parts.list[parts.at].tag} SOLVED` : solvedNow ? lesson.banner : ""; }
    const over = n === lesson.beats.length - 1 && !playing && t >= animation() + 2.9; // finished: the thumb goes to the end
    $("seek").value = !started ? 0 : n + (over ? 1 : Math.min(0.98, t / reading(n)));
    $("seek").style.setProperty("--p", (100 * +$("seek").value / lesson.beats.length).toFixed(2) + "%");
  }
  /* "= 4 : √5" is never split over two lines */
  const whole = m => esc(m).replace(/(= )?([\d.√π/]+) : (?=[\d.√π])/g, (_, a, b) => (a ? "=\u00a0" : "") + b + "\u00a0:\u00a0");
  const tag = b => b.tag || TAGS[b.kind || "step"]();
  const lineHTML = (b, i, now) => {
    const rows = b.m.map((m, j) => `<code style="--i:${j}">${whole(m)}</code>`).join("");
    const why = style === "reduced" && b.kind !== "answer" ? `<small>${esc(b.w || "")}</small>` : "";
    return `<div class="sv-ln${b.key ? " key" : ""}${now ? " now" : ""}" data-n="${i}" tabindex="0">${b.kind === "helper" && style === "reduced" ? `<span class="sv-not">${esc(tag(b))}</span>` : ""}${rows}${b.r ? `<em>(${esc(b.r)})</em>` : ""}${why}</div>`;
  };
  function lines(tt) {
    const b = lesson.beats[n], key = (started ? n : "start") + style;
    if (shown !== key) {
      shown = key;
      $("title").textContent = started ? b.title : lesson.question[0] ? T`Ready to solve` : "";
      $("tag").textContent = started ? tag(b) : chapter; $("tag").dataset.k = started ? b.kind || "step" : "start";
      $("count").textContent = started ? T`Line ${n + 1} of ${lesson.beats.length}` : "";
      $("caption").textContent = style === "full" && started ? b.w || "" : "";
      $("caption").hidden = style !== "full" || !started || b.kind === "answer";
      if (!started) board.innerHTML = `<p class="sv-hint">${esc(lesson.chips.join(" · "))}</p>`;
      else if (style === "full") board.innerHTML = lineHTML(b, n, true);
      else {
        let html = "";
        for (let i = 0; i <= n; i++) { const x = lesson.beats[i]; if (x.head) html += `<h3>${esc(x.head)}</h3>`; html += lineHTML(x, i, i === n); }
        board.innerHTML = html;
        board.scrollTop = n ? board.scrollHeight : 0;
      }
      if (style === "full" && started) marks(b);
      for (const li of root.querySelectorAll(".sv-written li")) li.classList.toggle("now", started && +li.dataset.n === n);
      const at = started && (root.querySelector(".sv-written li.now") || (n === lesson.beats.length - 1 && root.querySelector(".sv-written li.sv-ans")));
      if (at) slideTo(at.parentNode, at);
    }
    if (style === "full") fly(tt);
  }
  /* numbers that are on the figure fly from there into the line that uses them */
  function marks(b) {
    for (const id of b.hot || []) {
      const e = lesson.els.find(x => x.id === id);
      if (!e || !(e.k === "len" || e.k === "txt" || e.k === "ang")) continue;
      const token = /\d+(?:\.\d+)?(?:√\d+)?/.exec(e.text || "");
      if (!token) continue;
      const re = new RegExp(`(^|[^\\d.√])(${token[0].replace(".", "\\.")})(?![\\d.√])`);
      for (const code of board.querySelectorAll("code")) {
        const node = [...code.childNodes].find(c => c.nodeType === 3 && re.test(c.nodeValue));
        if (!node) continue;
        const m = re.exec(node.nodeValue), tail = node.splitText(m.index + m[1].length);
        tail.splitText(token[0].length);
        const mark = document.createElement("i"); mark.dataset.fly = id; mark.textContent = token[0];
        tail.replaceWith(mark);
        break;
      }
    }
  }
  function fly(tt) {
    const box = $("flyers");
    box.textContent = "";
    for (const mark of board.querySelectorAll("i[data-fly]")) {
      const k = clamp((tt - 0.7) / 0.9), src = document.getElementById("sv-" + mark.dataset.fly);
      const on = playing && k > 0 && k < 1 && src;
      mark.style.visibility = on ? "hidden" : "";
      if (!on) continue;
      const a = src.getBoundingClientRect(), b = mark.getBoundingClientRect(), e = ease(k), f = document.createElement("b");
      f.textContent = mark.textContent;
      f.style.left = a.left + (b.left - a.left) * e + "px";
      f.style.top = a.top + (b.top - a.top) * e - Math.sin(Math.PI * e) * 34 + "px";
      box.append(f);
    }
  }

  function controls() {
    const over = started && !playing && lesson && n === lesson.beats.length - 1 && t >= animation();
    const play = $("play");
    play.textContent = playing ? T`Pause` : over ? T`Replay` : T`Play`;
    play.dataset.icon = playing ? "pause" : over ? "replay" : "play";
    $("poster").hidden = started;
    /* at the end of one part the button leads to the next one */
    const on = started && n === lesson.beats.length - 1 && following();
    $("next").textContent = on ? T`Next: ${on.tag}` : T`Next step`; $("next").classList.toggle("on", !!on);
    for (const b of $("tabs").children) b.classList.toggle("up", !!on && +b.dataset.i === on.i);
    card.classList.toggle("playing", playing);
  }
  function frame(now) {
    if (!playing) return;
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
    t += dt * o.speed();
    /* move on when the drawing is finished and the words have been said, or could be read */
    const said = speaking() ? !o.busy() && (o.heard() || t >= reading(n)) : t >= reading(n);
    if (t >= animation() && said) {
      if (single || n === lesson.beats.length - 1) { playing = false; t = Math.max(t, animation() + 3); render(); controls(); return; }
      go(n + 1, false);
      return;
    }
    render();
    raf = requestAnimationFrame(frame);
  }
  function go(i, one) {
    cancelAnimationFrame(raf);
    n = Math.max(0, Math.min(lesson.beats.length - 1, i));
    t = 0; started = true; playing = true; single = one; last = performance.now();
    controls(); render();
    if (speaking()) o.say(spoken(n)); else o.hush();
    raf = requestAnimationFrame(frame);
  }
  function pause() { if (!playing) return; playing = false; cancelAnimationFrame(raf); o.hush(); render(); controls(); }
  function toggle() {
    if (!lesson) return;
    if (playing) return pause();
    const end = lesson.beats.length - 1;
    if (!started || (n === end && t >= animation())) return go(0, false);
    go(t >= reading(n) || (single && t >= animation()) ? n + 1 : n, false);
  }
  /* the next part of the question that has a working */
  function following() {
    if (!parts) return null;
    const i = parts.list.findIndex((p, k) => k > parts.at && p.ok);
    return i < 0 ? null : { i, tag: parts.list[i].tag };
  }
  const next = () => {
    if (!lesson) return;
    const on = started && n === lesson.beats.length - 1 && !(playing && t < animation()) && following();
    if (on) parts.pick(on.i); else go(started ? n + 1 : 0, true);
  };
  /* (a) (b) (c): a button for every part with a working, and a line for the others */
  function showParts() {
    const box = $("parts");
    box.hidden = !parts;
    if (!parts) return;
    $("tabs").replaceChildren(...parts.list.map((p, i) => {
      if (!p.ok) return null;
      const b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "tab"); b.dataset.i = i;
      b.setAttribute("aria-selected", i === parts.at); b.onclick = () => parts.pick(i);
      const tag = document.createElement("b"), words = document.createElement("span"); tag.textContent = p.tag; words.textContent = p.text; b.append(tag, words);
      return b;
    }).filter(Boolean));
    $("told").replaceChildren(...parts.list.filter(p => !p.ok).map(p => {
      const line = document.createElement("p"), tag = document.createElement("b"), words = document.createElement("span");
      line.className = p.answer ? "answered" : "open"; tag.textContent = p.tag; words.textContent = p.answer || p.why; line.append(tag, words);
      return line;
    }));
    const now = $("tabs").querySelector('[aria-selected="true"]');
    if (now) requestAnimationFrame(() => slideTo($("tabs"), now));
  }
  const back = () => { if (lesson) go(started ? n - 1 : 0, true); };

  function labelsOfPage() {
    $("back").textContent = T`Back`; $("next").textContent = T`Next step`;
    $("poster").textContent = T`Watch it solved`;
    $("full").textContent = card.classList.contains("full") ? "✕" : "⛶";
    $("full").setAttribute("aria-label", card.classList.contains("full") ? T`Close` : T`Full screen`);
    root.querySelector(".sv-styles span").textContent = T`Animation`;
    root.querySelector('[data-s="full"]').textContent = T`Full`;
    root.querySelector('[data-s="reduced"]').textContent = T`Reduced`;
    root.querySelector(".sv-written h2").textContent = T`Written solution`;
    $("copy").textContent = T`Copy solution`;
    $("seek").setAttribute("aria-label", T`Timeline`);
    $("speed").setAttribute("aria-label", T`Animation speed`);
    voiceButton();
  }
  function voiceButton() {
    const b = $("voice"), on = o.voiceOn(), ok = o.canSpeak();
    b.textContent = !ok && on ? T`No voice here` : on ? T`Voice on` : T`Voice off`;
    b.setAttribute("aria-pressed", on); b.dataset.icon = on && ok ? "on" : "off";
  }
  function written() {
    const ol = root.querySelector(".sv-written ol");
    ol.textContent = "";
    lesson.beats.forEach((b, i) => {
      if (!b.m.length || b.kind === "answer") return;
      const li = document.createElement("li"), btn = document.createElement("button");
      li.dataset.n = i; btn.type = "button";
      const head = b.head || (b.kind === "given" ? T`Given` : "");
      if (head) { const h = document.createElement("strong"); h.textContent = head; btn.append(h); }
      for (const m of b.m) { const c = document.createElement("code"); c.textContent = m; btn.append(c); }
      if (b.r) { const em = document.createElement("em"); em.textContent = "(" + b.r + ")"; btn.append(em); }
      btn.onclick = () => { go(i, true); card.scrollIntoView({ behavior: "smooth", block: "start" }); };
      li.append(btn); ol.append(li);
    });
    const ans = document.createElement("li"); ans.className = "sv-ans";
    ans.innerHTML = `<strong>${esc(lesson.answerHead || T`Answer`)}</strong>` + lesson.answers.map(a => `<code>${esc(a)}</code>`).join("");
    ol.append(ans);
  }
  const text = () => [...lesson.question, "", ...lesson.beats.flatMap(b => b.kind === "answer" || !b.m.length ? [] : [...(b.head ? ["", b.head] : []), ...b.m, ...(b.r ? ["(" + b.r + ")"] : [])]), "", (lesson.answerHead || T`Answer`) + ":", ...lesson.answers].join("\n");

  function load(next_, voiced_, keep, chapter_, parts_) {
    cancelAnimationFrame(raf); playing = false; o.hush();
    parts = parts_ || null;
    lesson = next_; voiced = voiced_ || next_; chapter = chapter_ || chapter;
    if (!keep || n >= lesson.beats.length) { n = 0; t = 0; started = false; }
    single = false; shown = -1;
    $("seek").max = lesson.beats.length; // one unit of the timeline is one line
    p = plan(lesson, style);
    $("q").replaceChildren(...lesson.question.map(q => { const el = document.createElement("p"); el.textContent = q; return el; }));
    $("legend").innerHTML = (lesson.els.some(e => e.c === "helper") ? `<span><i></i>${esc(T`in the question`)}</span><span class="h"><i></i>${esc(T`helper line we add`)}</span>` : "") + (lesson.notToScale ? `<span>${esc(T`Figure not to scale`)}</span>` : "");
    svg.setAttribute("aria-label", lesson.question.join(" "));
    labelsOfPage(); written(); showParts(); controls();
    clearRoom(); fitWords(); lay(); render();
  }
  function setStyle(s) {
    style = s === "reduced" ? "reduced" : "full";
    card.dataset.style = style;
    for (const b of root.querySelectorAll(".sv-styles button")) b.setAttribute("aria-pressed", b.dataset.s === style);
    if (lesson) { p = plan(lesson, style); shown = -1; $("flyers").textContent = ""; clearRoom(); fitWords(); lay(); render(); }
  }
  /* the height the words of the longest line need, so the figure keeps still from line to line */
  function tallest(cls) {
    const probe = document.createElement("div"); probe.className = cls;
    card.append(probe);
    let most = 116; // the button shown before it starts
    const hide = root.classList.contains("nosubs");
    probe.innerHTML = `<div class="sv-board"><p class="sv-hint">${esc(lesson.chips.join(" · "))}</p></div>`;
    most = Math.max(most, probe.offsetHeight);
    lesson.beats.forEach((b, i) => {
      probe.innerHTML = `<div class="sv-board">${lineHTML(b, i, true)}</div>${!hide && b.kind !== "answer" && b.w ? `<p class="sv-caption">${esc(b.w)}</p>` : ""}`;
      most = Math.max(most, probe.offsetHeight);
    });
    probe.remove();
    return most;
  }
  /* outside full screen: the words get that much room and no more, the figure has the rest */
  function fitWords() {
    if (!lesson || root.hidden || card.classList.contains("full") || !card.clientWidth || style !== "full") return;
    card.classList.add("measured");
    card.style.setProperty("--words", Math.min(tallest("sv-subs probe") + 2, Math.round(card.clientHeight * 0.48)) + "px");
    fitBar();
  }
  /* the header too is held at the height of the longest title */
  function fitBar() {
    const bar = $("bar"), title = $("title"), name = $("tag"), count = $("count");
    const was = [title.textContent, name.textContent, count.textContent];
    card.style.removeProperty("--bar");
    let most = 0;
    lesson.beats.forEach((line, i) => {
      title.textContent = line.title || ""; name.textContent = tag(line); count.textContent = T`Line ${i + 1} of ${lesson.beats.length}`;
      most = Math.max(most, bar.offsetHeight);
    });
    [title.textContent, name.textContent, count.textContent] = was;
    card.style.setProperty("--bar", most + "px");
  }
  /* a tap on a button brings the whole card on to the screen */
  function seeFigure() {
    const r = card.getBoundingClientRect();
    if (!card.classList.contains("full") && r.height <= innerHeight && (r.top < -4 || r.bottom > innerHeight + 4)) card.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  /* full screen with glass subtitles: keep strips for the title and the words, so nothing covers the figure */
  function clearRoom() {
    /* glass subtitles, a glass side panel (a wide screen only) or, with neither class, separate panels */
    const panes = card.classList.contains("full") ? o.panes() : "";
    card.classList.toggle("glass", !!panes);
    card.classList.toggle("side", panes.endsWith("side"));
    if (panes !== "glass" || !lesson || root.hidden) return; // the side panel needs no measuring
    const stage = root.querySelector(".sv-stage"), bar = root.querySelector(".sv-bar"), ctl = root.querySelector(".sv-ctl");
    const tall = stage.clientHeight, under = Math.ceil(stage.getBoundingClientRect().bottom - ctl.getBoundingClientRect().top);
    let words = Math.min(300, Math.round(tall * 0.34)); // the running list of the reduced animation
    if (style === "full") {
      /* sized for the longest line, so the figure keeps still from line to line */
      words = Math.min(tallest("sv-subs probe"), Math.round(tall * 0.36)); // a very long line scrolls in its own box
    }
    card.style.setProperty("--under", under + "px");
    card.style.setProperty("--subs", words + "px");
    card.style.setProperty("--over", (bar.offsetTop + (matchMedia("(min-width:700px)").matches ? 58 : 92)) + "px");
  }
  function setFull(on) {
    const was = card.classList.contains("full");
    card.classList.toggle("full", on);
    root.classList.toggle("is-full", on);
    document.body.classList.toggle("sv-locked", on);
    labelsOfPage(); shown = -1;
    clearRoom();
    if (lesson) { render(); clearRoom(); lay(); shown = -1; render(); }
    if (was === on) return;
    try {
      if (on) FullScreen.enter(root, () => setFull(false));
      else FullScreen.leave(root);
    } catch (e) { /* the overlay still works */ }
  }
  document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && card.classList.contains("full")) setFull(false); });

  $("play").onclick = $("poster").onclick = () => { toggle(); seeFigure(); };
  $("next").onclick = () => { next(); seeFigure(); };
  $("back").onclick = () => { back(); seeFigure(); };
  $("voice").onclick = () => o.setVoice(!o.voiceOn());
  $("seek").oninput = e => {
    if (!lesson) return;
    const v = +e.target.value; // read it first: pausing draws the old position back onto the slider
    pause();
    e.target.value = v;
    n = Math.min(lesson.beats.length - 1, Math.floor(v)); t = (v - n) * reading(n); started = true;
    controls(); render();
  };
  $("speed").onchange = e => o.setSpeed(+e.target.value);
  $("full").onclick = () => setFull(!card.classList.contains("full"));
  for (const b of root.querySelectorAll(".sv-styles button")) b.onclick = () => o.setStyle(b.dataset.s);
  board.onclick = e => { const line = e.target.closest(".sv-ln"); if (line) go(+line.dataset.n, true); };
  $("copy").onclick = () => {
    navigator.clipboard.writeText(text()).then(() => { $("copy").textContent = T`Copied`; }, () => { $("copy").textContent = T`Could not copy`; });
    setTimeout(() => { $("copy").textContent = T`Copy solution`; }, 2000);
  };
  /* the figure is laid out again whenever the room it has changes */
  let room = "";
  new ResizeObserver(() => {
    const now = svg.clientWidth + "x" + svg.clientHeight;
    if (!lesson || root.hidden || !svg.clientWidth || now === room) return;
    room = now; lay(); render();
  }).observe(svg);
  new ResizeObserver(() => fitWords()).observe(card);
  let resize = 0;
  addEventListener("resize", () => { clearTimeout(resize); resize = setTimeout(() => { if (lesson && !root.hidden) { clearRoom(); lay(); render(); } }, 120); });
  addEventListener("scroll", () => { if (!playing) $("flyers").textContent = ""; }, { passive: true });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && card.classList.contains("full")) setFull(false); });
  if (document.fonts) {
    const again = () => { if (lesson && !root.hidden) { lay(); render(); } };
    document.fonts.ready.then(again);
    if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", again);
  }
  setStyle(style);

  return {
    load, setStyle, pause, toggle, next, back,
    /* the voice or the speed was changed in the settings */
    refresh(restart) {
      if (!lesson) return;
      voiceButton(); $("speed").value = String(o.speed());
      fitWords(); // bigger letters or no instructions: the words need another height
      if (restart && playing) go(n, single);
    },
    /* a setting that changes the room on the screen */
    relay() { if (!lesson) return; shown = -1; render(); clearRoom(); lay(); shown = -1; render(); },
    close() { pause(); setFull(false); },
    info: () => ({ n, t, started, playing }),
    /* for checking: show line i, finished */
    at(i, time) { pause(); n = i; t = time === undefined ? 30 : time; started = true; controls(); render(); }
  };
}

g.Show = Show;
})(this);
