/* Cleans a photo of a question before it is read: evens out the light, drops page edges,
   shadows and specks, measures the tilt of the lines, and finds fractions written one
   above the other. Works on a grey picture {data, w, h}; no library needed. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;

/* how grainy an evened-out picture is: how far apart the greys of the plain paper lie */
function grain({ data }) {
  const hist = new Uint32Array(256);
  for (let i = 0; i < data.length; i++) hist[data[i]]++;
  const at = share => { let v = 0, seen = 0; while (v < 255 && seen + hist[v] < data.length * share) seen += hist[v++]; return v; };
  return at(0.75) - at(0.3);
}
/* a gentle blur: each pixel is mixed with the eight around it */
function smooth({ data, w, h }) {
  const row = new Uint16Array(w * h), out = new Uint8Array(w * h);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) row[i] = data[x ? i - 1 : i] + 2 * data[i] + data[x < w - 1 ? i + 1 : i];
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) out[i] = (row[y ? i - w : i] + 2 * row[i] + row[y < h - 1 ? i + w : i] + 8) >> 4;
  return { data: out, w, h };
}

/* every pixel as a share of the brightness of the paper around it */
function flatten({ data, w, h }) {
  const cell = Math.max(8, Math.round(Math.max(w, h) / 90)), gw = Math.ceil(w / cell), gh = Math.ceil(h / cell);
  const grid = new Float32Array(gw * gh), hist = new Uint32Array(256);
  for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
    hist.fill(0);
    let n = 0;
    for (let y = gy * cell; y < Math.min(h, (gy + 1) * cell); y++)
      for (let x = gx * cell, i = y * w + x; x < Math.min(w, (gx + 1) * cell); x++, i++) { hist[data[i]]++; n++; }
    let v = 255, seen = 0;
    while (v > 0 && seen + hist[v] < n * 0.1) seen += hist[v--]; // the brighter tenth is paper
    grid[gy * gw + gx] = v;
  }
  const paper = new Float32Array(gw * gh), around = [];
  for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) { // the middle value of the neighbours
    around.length = 0;
    for (let y = Math.max(0, gy - 1); y <= Math.min(gh - 1, gy + 1); y++)
      for (let x = Math.max(0, gx - 1); x <= Math.min(gw - 1, gx + 1); x++) around.push(grid[y * gw + x]);
    around.sort((a, b) => a - b);
    paper[gy * gw + gx] = around[around.length >> 1];
  }
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const fy = Math.min(gh - 1, Math.max(0, (y + 0.5) / cell - 0.5)), y0 = fy | 0, y1 = Math.min(gh - 1, y0 + 1), ty = fy - y0;
    for (let x = 0; x < w; x++) {
      const fx = Math.min(gw - 1, Math.max(0, (x + 0.5) / cell - 0.5)), x0 = fx | 0, x1 = Math.min(gw - 1, x0 + 1), tx = fx - x0;
      const light = (paper[y0 * gw + x0] * (1 - tx) + paper[y0 * gw + x1] * tx) * (1 - ty) + (paper[y1 * gw + x0] * (1 - tx) + paper[y1 * gw + x1] * tx) * ty;
      const v = data[y * w + x] * 255 / Math.max(40, light);
      out[y * w + x] = v > 255 ? 255 : v;
    }
  }
  /* pictures taken in poor light are grainy, and grain looks like writing: it is smoothed away */
  const even = { data: out, w, h };
  return grain(even) >= 10 ? smooth(smooth(even)) : even;
}

/* the grey level that best separates ink from paper (Otsu), kept within sensible limits */
function inkLevel({ data }, top) {
  const hist = new Float64Array(256);
  for (let i = 0; i < data.length; i++) hist[data[i]]++;
  let sum = 0; for (let v = 0; v < 256; v++) sum += v * hist[v];
  let below = 0, sumBelow = 0, best = 0, level = 160;
  for (let v = 0; v < 256; v++) {
    below += hist[v]; if (!below) continue;
    const above = data.length - below; if (!above) break;
    sumBelow += v * hist[v];
    const gap = sumBelow / below - (sum - sumBelow) / above, score = below * above * gap * gap;
    if (score > best) { best = score; level = v; }
  }
  /* on grainy paper only the darker grey counts, or the grain would pass for dots */
  return Math.max(135, Math.min(top || 195, level));
}

/* the joined blots of ink: each with its box and size; labels says which blot a pixel belongs to */
function blots({ data, w, h }, level) {
  const labels = new Int32Array(w * h), parent = [0];
  const root = a => { while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a]; } return a; };
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    if (data[i] >= level) continue;
    let own = 0;
    const near = [x ? labels[i - 1] : 0, y && x ? labels[i - w - 1] : 0, y ? labels[i - w] : 0, y && x < w - 1 ? labels[i - w + 1] : 0];
    for (const l of near) {
      if (!l) continue;
      const r = root(l);
      if (!own) own = r; else if (r !== own) { if (r < own) { parent[own] = r; own = r; } else parent[r] = own; }
    }
    if (!own) { own = parent.length; parent.push(own); }
    labels[i] = own;
  }
  const list = [], at = new Int32Array(parent.length);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    if (!labels[i]) continue;
    const r = root(labels[i]);
    let b = list[at[r] - 1];
    if (!b) { b = { x0: x, y0: y, x1: x, y1: y, area: 0, id: list.length + 1 }; list.push(b); at[r] = list.length; }
    if (x < b.x0) b.x0 = x; if (x > b.x1) b.x1 = x; if (y > b.y1) b.y1 = y;
    b.area++; labels[i] = b.id;
  }
  return { list, labels };
}

const wide = b => b.x1 - b.x0 + 1, tall = b => b.y1 - b.y0 + 1;

/* the usual height of a letter: the middle height of the blots that could be letters */
function letterHeight(list, h) {
  const hs = list.filter(b => tall(b) >= 6 && b.area >= 14 && tall(b) <= h / 3).map(tall).sort((a, b) => a - b);
  return hs.length ? hs[hs.length >> 1] : 20;
}

/* the tilt of the lines of writing, in radians: the angle at which the feet of the letters line up best */
function tilt(list, H) {
  const feet = list.filter(b => tall(b) >= 0.5 * H && tall(b) <= 2 * H && wide(b) <= 4 * H);
  if (feet.length < 8) return 0;
  const bin = Math.max(2, H / 6);
  let best = 0, angle = 0;
  for (let deg = -9; deg <= 9.001; deg += 0.25) {
    const slope = Math.tan(deg * Math.PI / 180), count = new Map();
    for (const b of feet) { const k = Math.floor((b.y1 - (b.x0 + b.x1) / 2 * slope) / bin); count.set(k, (count.get(k) || 0) + 1); }
    let score = 0;
    for (const n of count.values()) score += n * n;
    if (score > best * 1.0005 || (score >= best && Math.abs(deg) < Math.abs(angle * 180 / Math.PI))) { best = Math.max(best, score); angle = deg * Math.PI / 180; }
  }
  return angle;
}

/* a short flat line with writing just above and just below it is a fraction bar */
function fractions(list, H) {
  const found = [], used = new Set();
  /* blur thickens a bar and can weld it to the "=" beside it, so it need not be very thin */
  const bars = list.filter(b => wide(b) >= 0.55 * H && tall(b) <= Math.max(3, 0.45 * H) && wide(b) >= 2.4 * tall(b) && wide(b) <= 11 * H);
  for (const bar of bars) {
    const mid = b => (b.x0 + b.x1) / 2, inside = b => b !== bar && tall(b) >= 0.6 * H && tall(b) <= 2 * H && mid(b) > bar.x0 - 0.3 * H && mid(b) < bar.x1 + 0.3 * H;
    const over = list.filter(b => inside(b) && b.y1 <= bar.y0 + 2 && bar.y0 - b.y1 <= 0.8 * H);
    const under = list.filter(b => inside(b) && b.y0 >= bar.y1 - 2 && b.y0 - bar.y1 <= 0.8 * H);
    if (!over.length || !under.length || over.length > 8 || under.length > 8 || [...over, ...under, bar].some(b => used.has(b))) continue;
    /* writing that runs on past the bar belongs to lines of text, not to a fraction */
    const beside = [...over, ...under].some(b => b.x0 < bar.x0 - 0.6 * H || b.x1 > bar.x1 + 0.6 * H);
    if (beside) continue;
    /* two fractions on either side of a welded "=" are told apart by the space between their letters */
    const groups = [];
    for (const b of [...over, ...under].sort((a, c) => a.x0 - c.x0)) {
      const g = groups[groups.length - 1];
      if (g && b.x0 - g.x1 <= 0.6 * H) { g.items.push(b); g.x1 = Math.max(g.x1, b.x1); } else groups.push({ x0: b.x0, x1: b.x1, items: [b] });
    }
    const pieces = groups.map(g => ({ g, over: g.items.filter(b => over.includes(b)), under: g.items.filter(b => under.includes(b)) }));
    if (pieces.some(p => !p.over.length || !p.under.length)) continue;
    for (const b of [...over, ...under, bar]) used.add(b);
    pieces.forEach((p, n) => found.push({ bar: pieces.length > 1 ? { x0: p.g.x0, x1: p.g.x1, y0: bar.y0, y1: bar.y1, id: bar.id } : bar, over: p.over, under: p.under, weld: bar, equals: n > 0 }));
  }
  return found;
}

const box = list => list.reduce((a, b) => ({ x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) }),
  { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity });

/* which blots are writing: the others are page edges, shadows, rules, specks and marks in the margin */
function writing(list, H, w, h, parts) {
  const big = list.filter(b => {
    const bw = wide(b), bh = tall(b), edge = b.x0 <= 1 || b.y0 <= 1 || b.x1 >= w - 2 || b.y1 >= h - 2;
    return !(b.area < Math.max(3, H * H * 0.004) || bh > 3.3 * H || bw > 14 * H || (bw > 5.5 * H && bh < 0.35 * H) || (edge && (bh > 1.7 * H || bw > 3 * H)));
  });
  const fractionBlots = new Set(parts.flatMap(p => [p.weld, ...p.over, ...p.under]));
  /* lines of writing, from the letter-sized blots; a fraction counts as one tall letter */
  const letters = big.filter(b => tall(b) >= 0.55 * H && !fractionBlots.has(b)).map(b => ({ blot: b, x0: b.x0, x1: b.x1, mid: (b.y0 + b.y1) / 2 }))
    .concat(parts.map(p => ({ part: p, x0: p.bar.x0, x1: p.bar.x1, mid: (p.bar.y0 + p.bar.y1) / 2 })))
    .sort((a, b) => a.x0 - b.x0);
  const lines = [];
  for (const l of letters) {
    let line = null, near = 0.75 * H;
    for (const c of lines) { const d = Math.abs(l.mid - c.mid); if (d < near && l.x0 - c.x1 < 12 * H) { near = d; line = c; } }
    if (!line) { line = { mid: l.mid, x1: l.x1, items: [] }; lines.push(line); }
    line.items.push(l);
    line.x1 = Math.max(line.x1, l.x1);
    line.mid = line.mid * 0.6 + l.mid * 0.4; // follows a line that bends a little
  }
  const runs = [];
  for (const line of lines) {
    let run = null, end = -Infinity;
    for (const item of line.items) {
      if (!run || item.x0 - end > 4 * H) runs.push(run = []);
      run.push(item);
      end = Math.max(end, item.x1);
    }
  }
  const describe = run => {
    const mids = run.map(i => i.mid).sort((a, b) => a - b);
    return { run, mid: mids[mids.length >> 1], x0: Math.min(...run.map(i => i.x0)), x1: Math.max(...run.map(i => i.x1)) };
  };
  const all = runs.map(describe);
  /* the body of the question: its full lines give the margins */
  const body = all.filter(r => r.run.length >= 3 && r.x1 - r.x0 >= 3 * H || r.run.some(i => i.part) || r.x1 - r.x0 >= 6 * H);
  const lefts = body.map(r => r.x0).sort((a, b) => a - b), left = lefts[lefts.length >> 1], right = Math.max(...body.map(r => r.x1));
  const belongs = r => {
    if (!body.length || body.includes(r)) return true;
    const gap = Math.min(...body.map(b => Math.abs(b.mid - r.mid)));
    /* a last word or two that ran over to the next line starts near the left margin */
    if (r.x0 >= left - 2 * H && r.x0 <= left + 10 * H && gap <= 4.5 * H) return true;
    /* or it stands further along a line, still inside the question */
    return gap < 0.7 * H && r.x0 >= left - 2 * H && r.x1 <= right + H;
  };
  const keep = new Set(), kept = [], spans = [];
  for (const r of all) {
    if (!belongs(r)) continue; // marks far from the question are dirt in the margin
    for (const i of r.run) if (i.blot) keep.add(i.blot); else kept.push(i.part);
    spans.push(r);
  }
  /* dots, commas, degree signs, dashes: kept when they sit on a kept line */
  for (const b of big) {
    if (keep.has(b) || tall(b) >= 0.55 * H || fractionBlots.has(b)) continue;
    const mid = (b.y0 + b.y1) / 2;
    if (spans.some(s => Math.abs(mid - s.mid) < 1.1 * H && b.x0 > s.x0 - 2 * H && b.x1 < s.x1 + 2.5 * H)) keep.add(b);
  }
  return { keep, kept, spans };
}

/* A dark object or a shadow beside a line can join up with its last (or first) letters, and the
   whole blot is then thrown out with them: "touches" loses its "hes". The part of such a blot that
   stays within the height of the line is taken back. */
function rescue(flat, list, labels, H, keep, spans) {
  const w = flat.w, thrown = list.filter(b => !keep.has(b) && tall(b) > 1.7 * H && (wide(b) > 3 * H || tall(b) > 3.3 * H));
  if (!thrown.length) return;
  for (const span of spans) {
    const letters = span.run.filter(i => i.blot).map(i => i.blot).sort((a, b) => a.x0 - b.x0);
    if (letters.length < 3) continue;
    for (const side of [1, -1]) { // past the end of the line, then before its start
      const near = side > 0 ? letters.slice(-3) : letters.slice(0, 3);
      const head = Math.min(...near.map(b => b.y0)) - 0.3 * H, foot = Math.max(...near.map(b => b.y1)) + 0.3 * H;
      const edge = side > 0 ? Math.max(...letters.map(b => b.x1)) : Math.min(...letters.map(b => b.x0));
      for (const b of thrown) {
        const from = side > 0 ? b.x0 : b.x1, gap = (from - edge) * side;
        if (gap > 1.2 * H || gap < -2 * H || b.y0 > foot || b.y1 < head) continue;
        const columns = [];
        let out = false;
        /* column by column, away from the line, until the blot leaves the line: there the object begins */
        for (let x = from, bare = 0; x >= b.x0 && x <= b.x1 && Math.abs(x - from) < 6 * H && bare <= 0.6 * H; x += side) {
          const column = [];
          for (let y = b.y0; y <= b.y1 && !out; y++) if (labels[y * w + x] === b.id) { if (y < head || y > foot) out = true; else column.push(y * w + x); }
          if (out) break;
          bare = column.length ? 0 : bare + 1;
          columns.push(column);
        }
        /* half a letter left against the object is read worse than none: cut back to the last thin place */
        if (out) {
          let at = -1;
          for (let i = columns.length - 1; i >= Math.max(1, columns.length - 0.9 * H); i--) {
            if (columns[i].length <= 0.2 * H) { at = i; break; }
            if (at < 0 || columns[i].length < columns[at].length) at = i;
          }
          if (at > 0) columns.length = at;
        }
        const taken = columns.flat();
        const xs = taken.map(i => i % w), ys = taken.map(i => (i / w) | 0);
        const piece = { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys), area: taken.length, id: list.length + 1 };
        /* only something with the height of a letter: a shadow's tip is left out */
        if (!taken.length || tall(piece) < 0.5 * H || wide(piece) < 0.25 * H) continue;
        for (const i of taken) labels[i] = piece.id;
        list.push(piece);
        keep.add(piece);
      }
    }
  }
}

/* everything about one grey picture: the writing kept, the box around it and the fractions */
function analyse(flat) {
  const { list, labels } = blots(flat, inkLevel(flat, grain(flat) >= 7 ? 170 : 195));
  const H = letterHeight(list, flat.h), parts = fractions(list, H);
  const { keep, kept, spans } = writing(list, H, flat.w, flat.h, parts);
  rescue(flat, list, labels, H, keep, spans);
  /* letters that run into the top or bottom of the picture: their line is cut off */
  const cut = [...keep].filter(b => tall(b) >= 0.4 * H && (b.y0 <= 1 || b.y1 >= flat.h - 2))
    .map(b => ({ x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2, top: b.y0 <= 1 }));
  return { list, labels, H, parts: kept, keep, cut, tilt: tilt([...keep], H) };
}

/* A photo of one page often takes in a strip of the facing page: writing that the edge of the picture
   cuts through, with a clear blank column between it and the rest. Gives the middle of that column
   (as it lies with the picture levelled) for the left side and for the right, or null. */
function strip(found, w, h) {
  const { keep, H, tilt } = found, cos = Math.cos(tilt), sin = Math.sin(tilt);
  const blots = [...keep].map(b => {
    const y = (b.y0 + b.y1) / 2, x = ((b.x0 + b.x1) / 2 - w / 2) * cos + (y - h / 2) * sin + w / 2;
    return { x0: x - (b.x1 - b.x0) / 2, x1: x + (b.x1 - b.x0) / 2, y, left: b.x0 <= 2, right: b.x1 >= w - 3 };
  });
  if (blots.length < 12) return null;
  const lo = Math.min(...blots.map(b => b.x0)), hi = Math.max(...blots.map(b => b.x1)), span = hi - lo, blank = [];
  let end = lo;
  for (const b of blots.slice().sort((a, b) => a.x0 - b.x0)) {
    if (b.x0 - end >= 1.2 * H) blank.push([end, b.x0]);
    end = Math.max(end, b.x1);
  }
  /* blots at about the same height make one line of the strip */
  const rows = list => {
    const out = [];
    for (const b of list.slice().sort((a, c) => a.y - c.y)) {
      const row = out[out.length - 1];
      if (row && b.y - row.y < 0.8 * H) { row.y = b.y; row.x0 = Math.min(row.x0, b.x0); row.x1 = Math.max(row.x1, b.x1); }
      else out.push({ y: b.y, x0: b.x0, x1: b.x1 });
    }
    return out;
  };
  const side = (near, outer, cut) => {
    for (const gap of blank.filter(near).sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]))) {
      const group = blots.filter(b => outer(b, gap));
      /* the edge cuts through two lines of it at least, it holds words and not only question numbers,
         and it is the smaller part of the picture */
      if (group.length * 3 < blots.length && rows(group.filter(cut)).length >= 2 && rows(group).some(r => r.x1 - r.x0 >= 4 * H)) return (gap[0] + gap[1]) / 2;
    }
    return null;
  };
  const left = side(g => g[1] - lo < 0.3 * span, (b, g) => b.x1 <= g[0] + 1, b => b.left);
  const right = side(g => hi - g[0] < 0.3 * span, (b, g) => b.x0 >= g[1] - 1, b => b.right);
  return left === null && right === null ? null : { left, right, tilt };
}

/* the places just above the foot of the line between two letters: a decimal point blurred to pale
   grey is too light to count as ink, but it must not be rubbed out */
function gaps(chosen, H) {
  const letters = [...chosen].filter(b => tall(b) >= 0.55 * H).sort((a, b) => a.x0 - b.x0), found = [];
  for (let i = 0; i < letters.length; i++) {
    const a = letters[i];
    for (let j = i + 1; j < letters.length && letters[j].x0 - a.x1 <= 0.9 * H; j++) {
      const b = letters[j];
      if (b.x0 <= a.x1 || Math.abs(b.y1 - a.y1) >= 0.25 * H) continue;
      const foot = Math.max(a.y1, b.y1);
      found.push({ x0: a.x1 + 1, x1: b.x0 - 1, y0: Math.round(foot - 0.35 * H), y1: Math.round(foot + 0.1 * H), a: a.id, b: b.id });
      break;
    }
  }
  return found;
}

/* decimal points: a small round dot standing on the line between two letters. The reading engine
   often passes over one, so they are found here and put back. A colon or a comma does not count. */
function points(flat, labels, chosen, H) {
  const found = [], w = flat.w;
  for (const g of gaps(chosen, H)) {
    const x0 = Math.max(0, g.x0), x1 = Math.min(w - 1, g.x1), foot = g.y1 - Math.round(0.1 * H);
    const y0 = Math.max(0, foot - Math.round(1.2 * H)), y1 = Math.min(flat.h - 1, g.y1);
    if (x1 < x0 || y1 < y0) continue;
    const gw = x1 - x0 + 1, gh = y1 - y0 + 1, seen = new Uint8Array(gw * gh), marks = [];
    /* dark, and not the soft edge of one of the two letters */
    const dark = (x, y) => {
      if (flat.data[y * w + x] >= 190) return false;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const l = labels[(y + dy) * w + x + dx];
        if (l === g.a || l === g.b) return false;
      }
      return true;
    };
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (seen[(y - y0) * gw + x - x0] || !dark(x, y)) continue;
      const m = { x0: x, x1: x, y0: y, y1: y, n: 0, min: 255 }, todo = [[x, y]];
      seen[(y - y0) * gw + x - x0] = 1;
      while (todo.length) {
        const [cx, cy] = todo.pop();
        m.n++; m.min = Math.min(m.min, flat.data[cy * w + cx]);
        m.x0 = Math.min(m.x0, cx); m.x1 = Math.max(m.x1, cx); m.y0 = Math.min(m.y0, cy); m.y1 = Math.max(m.y1, cy);
        for (let ny = Math.max(y0, cy - 1); ny <= Math.min(y1, cy + 1); ny++)
          for (let nx = Math.max(x0, cx - 1); nx <= Math.min(x1, cx + 1); nx++)
            if (!seen[(ny - y0) * gw + nx - x0] && dark(nx, ny)) { seen[(ny - y0) * gw + nx - x0] = 1; todo.push([nx, ny]); }
      }
      marks.push(m);
    }
    for (const m of marks) {
      const mw = m.x1 - m.x0 + 1, mh = m.y1 - m.y0 + 1;
      if (m.y1 < foot - 0.22 * H || m.y1 > foot + 0.12 * H || mw > 0.34 * H || mh > 0.34 * H || mh > 1.6 * mw || m.n < Math.max(2, 0.004 * H * H) || m.min > 175) continue;
      if (marks.some(o => o !== m && o.y1 < m.y0 && o.x0 <= m.x1 && o.x1 >= m.x0 && o.n >= 0.5 * m.n)) continue; // the lower dot of a colon
      found.push({ x: (m.x0 + m.x1) / 2, y: (m.y0 + m.y1) / 2 });
    }
  }
  return found;
}

/* a grey picture holding only the chosen blots, cut to them (and to "room") with a white margin;
   "also" are boxes copied as they are */
function only(flat, labels, chosen, H, margin, room, also) {
  const area = box([...chosen, ...(room || [])]);
  if (!(area.x1 >= area.x0)) return null;
  const m = Math.round(margin * H), x0 = area.x0 - m, y0 = area.y0 - m, w = area.x1 - area.x0 + 1 + 2 * m, h = area.y1 - area.y0 + 1 + 2 * m;
  const ids = new Set([...chosen].map(b => b.id)), out = new Uint8Array(w * h).fill(255);
  for (let y = 0; y < h; y++) {
    const sy = y + y0;
    if (sy < 0 || sy >= flat.h) continue;
    for (let x = 0; x < w; x++) {
      const sx = x + x0;
      if (sx < 0 || sx >= flat.w) continue;
      /* a pixel is copied if it, or a neighbour within two pixels, is chosen ink: soft edges stay */
      const at = labels[sy * flat.w + sx];
      if (at && !ids.has(at)) continue; // ink of something else, such as the object a letter was joined to
      let mine = false;
      for (let dy = -2; dy <= 2 && !mine; dy++) for (let dx = -2; dx <= 2; dx++) {
        const nx = sx + dx, ny = sy + dy;
        if (nx >= 0 && ny >= 0 && nx < flat.w && ny < flat.h && ids.has(labels[ny * flat.w + nx])) { mine = true; break; }
      }
      if (mine) out[y * w + x] = flat.data[sy * flat.w + sx];
    }
  }
  for (const g of also || []) for (let sy = Math.max(0, g.y0, y0); sy <= g.y1 && sy < flat.h && sy - y0 < h; sy++)
    for (let sx = Math.max(0, g.x0, x0); sx <= g.x1 && sx < flat.w && sx - x0 < w; sx++) out[(sy - y0) * w + sx - x0] = flat.data[sy * flat.w + sx];
  return { data: out, w, h, x0, y0 };
}

/* square-root signs: a short tick down to a point, then one long stroke up and to the right, with a
   figure standing beside it under the bar. The reading engine drops the sign, turning √40 into 40,
   so it is looked for here. */
function radicals({ w, h }, list, labels, H) {
  const found = [];
  for (const b of list) {
    const bw = wide(b), bh = tall(b);
    if (bh < 1.05 * H || bh > 3.3 * H || bw < 0.5 * H || bw > 9 * H || b.area > 0.4 * bw * bh) continue;
    const ink = (x, y) => labels[y * w + x] === b.id;
    const row = (y, from = b.x0, to = b.x1) => { const at = []; for (let x = Math.max(b.x0, Math.round(from)); x <= Math.min(b.x1, Math.round(to)); x++) if (ink(x, y)) at.push(x); return at; };
    /* the point at the foot */
    const foot = []; for (let y = b.y1 - Math.round(0.06 * bh); y <= b.y1; y++) foot.push(...row(y));
    const xb = foot.reduce((a, x) => a + x, 0) / foot.length;
    if (Math.max(...foot) - Math.min(...foot) > 0.45 * H) continue;
    /* the tick: ink well to the left of the point, none of it high up (a V or a 7 reaches the top there) */
    let left = Infinity, leftTop = Infinity, high = false;
    for (let y = b.y0; y <= b.y1; y++) for (const x of row(y, b.x0, xb - 0.18 * H)) { left = Math.min(left, x); leftTop = Math.min(leftTop, y); if (y < b.y0 + 0.3 * bh) high = true; }
    if (high || !(left < xb - 0.18 * H)) continue;
    /* the long stroke: its top is the leftmost ink of the highest rows that lies right of the point */
    const top = []; for (let y = b.y0; y <= b.y0 + Math.round(0.08 * bh); y++) top.push(...row(y, xb + 0.1 * H, b.x1));
    if (!top.length) continue;
    const xs = Math.min(...top);
    if (xs - xb < 0.15 * bh || xs - xb > 1.1 * bh) continue;
    const onStroke = [0.2, 0.35, 0.5, 0.65, 0.8].every(t => { const y = Math.round(b.y1 - t * (bh - 1)), x = xb + (xs - xb) * t; return row(y, x - 0.2 * H, x + 0.2 * H).length > 0; });
    if (!onStroke) continue;
    /* the figure under the bar */
    const figure = list.some(d => d !== b && tall(d) >= 0.6 * H && tall(d) <= 1.8 * H && wide(d) <= 1.6 * H && d.x0 >= xs - 0.35 * H && d.x0 <= xs + 1.4 * H
      && (d.y0 + d.y1) / 2 > b.y0 + 0.25 * bh && (d.y0 + d.y1) / 2 < b.y1 + 0.15 * bh && d.y0 > b.y0 + 0.04 * bh);
    if (figure) found.push({ blot: b, x0: b.x0, x1: xs, y0: b.y0, y1: b.y1 });
  }
  return found;
}

const api = { flatten, analyse, strip, only, gaps, points, box, fractions, grain, radicals };
if (node) module.exports = api; else g.Clean = api;
})(this);
