/* What was read from the diagrams of a photo, shown so the student can check it and put it right:
   the figure drawn again, with its letters, straight lines, sides and angles in boxes. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const Figure = node ? require("./figure.js") : g.Figure, T = (node ? require("./i18n.js") : g.I18N).T;

/* ---------- the boxes as words ---------- */
const has = (f, ...names) => names.every(n => n in f.points);
const lineText = f => f.lines.map(l => l.filter(n => n in f.points).join("")).filter(t => t.length > 1).join(", ");
const sideText = f => f.lengths.filter(l => has(f, l.a, l.b)).map(l => `${l.a}${l.b} = ${l.text}`).join(", ");
const angleText = f => [...f.angles.filter(q => has(f, q.v, q.a, q.c)).map(q => `∠${q.a}${q.v}${q.c} = ${q.text}`), ...f.right.filter(r => has(f, r.v, r.a, r.c)).map(r => `∠${r.a}${r.v}${r.c} = 90`)].join(", ");
const list = text => String(text).split(/[,;\n]+/).map(s => s.trim()).filter(Boolean);
/* each returns null if something in the box cannot be understood */
function readLines(text, f) {
  const out = [];
  for (const item of list(text)) {
    const names = item.toUpperCase().replace(/[^A-Z]/g, "");
    if (names.length < 2 || names.length !== item.replace(/[\s-]/g, "").length || ![...names].every(n => n in f.points)) return null;
    out.push([...names]);
  }
  return out;
}
function readSides(text, f) {
  const out = [];
  for (const item of list(text)) {
    const m = item.toUpperCase().match(/^(?:SEG\s*)?([A-Z])([A-Z])\s*=\s*(\d+(?:\.\d+)?)\s*(?:CM|MM|M)?$/);
    if (!m || m[1] === m[2] || !(m[1] in f.points) || !(m[2] in f.points) || !(+m[3] > 0)) return null;
    out.push({ a: m[1], b: m[2], x: +m[3], text: m[3] });
  }
  return out;
}
function readAngles(text, f) {
  const out = [];
  for (const item of list(text)) {
    const m = item.toUpperCase().match(/^(?:∠|<|ANGLE\s*)?\s*([A-Z])([A-Z])([A-Z])\s*=\s*(\d+(?:\.\d+)?)\s*°?$/);
    if (!m || new Set(m.slice(1, 4)).size !== 3 || ![m[1], m[2], m[3]].every(n => n in f.points) || !(+m[4] > 0 && +m[4] < 180)) return null;
    out.push({ v: m[2], a: m[1], c: m[3], x: +m[4], text: m[4] });
  }
  return out;
}
/* a point given another letter carries it everywhere; "" takes the letter away */
function rename(f, from, to) {
  if (to === from || (to && to in f.points)) return from;
  const at = f.points[from] || f.unnamed[from];
  let as = to;
  if (!as) { let n = 1; while ("?" + n in f.unnamed) n++; as = "?" + n; }
  delete f.points[from]; delete f.unnamed[from];
  (to ? f.points : f.unnamed)[as] = at;
  /* sides and angles at a corner without a letter are kept, and come back with the letter */
  const put = n => n === from ? as : n;
  f.lines = f.lines.map(l => l.map(put));
  for (const l of f.lengths) Object.assign(l, { a: put(l.a), b: put(l.b) });
  for (const q of [...f.angles, ...f.right]) Object.assign(q, { v: put(q.v), a: put(q.a), c: put(q.c) });
  return as;
}

/* ---------- the drawing ---------- */
const SVG = "http://www.w3.org/2000/svg";
const make = (tag, attrs, text) => {
  const e = document.createElementNS(SVG, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text !== undefined) e.textContent = text;
  return e;
};
function sketch(f) {
  const all = Object.assign({}, f.points, f.unnamed), ns = Object.keys(all);
  const rings = f.circles || [];
  /* how far a circle or an arc reaches: its ends, and wherever it turns back. Directions are the photo's, y downwards */
  const reach = rings.flatMap(c => {
    const within = a => c.span === undefined || (a - c.from + 4 * Math.PI) % (2 * Math.PI) <= c.span;
    return [0, 1, 2, 3].map(q => q * Math.PI / 2).filter(within).concat(c.span === undefined ? [] : [c.from, c.from + c.span]).map(a => [c.x + c.r * Math.cos(a), c.y - c.r * Math.sin(a)]);
  });
  const xs = ns.map(n => all[n][0]).concat(reach.map(p => p[0])), ys = ns.map(n => all[n][1]).concat(reach.map(p => p[1]));
  const x0 = Math.min(...xs), y1 = Math.max(...ys), k = 260 / Math.max(Math.max(...xs) - x0, y1 - Math.min(...ys), 1);
  const at = n => [30 + (all[n][0] - x0) * k, 30 + (y1 - all[n][1]) * k];
  const w = 60 + (Math.max(...xs) - x0) * k, h = 60 + (y1 - Math.min(...ys)) * k;
  const s = make("svg", { viewBox: `0 0 ${w} ${h}`, role: "img", "aria-label": T`The diagram as it was read` });
  for (const c of rings) {
    const x = 30 + (c.x - x0) * k, y = 30 + (y1 - c.y) * k, r = c.r * k;
    /* the directions of an arc are those on the screen, as in the photo */
    const end = a => `${x + r * Math.cos(a)} ${y + r * Math.sin(a)}`;
    s.append(c.span === undefined ? make("circle", { cx: x, cy: y, r, class: "ring" }) : make("path", { d: `M ${end(c.from)} A ${r} ${r} 0 ${c.span > Math.PI ? 1 : 0} 1 ${end(c.from + c.span)}`, class: "ring" }));
  }
  for (const l of f.lines) if (l.length > 1) { const a = at(l[0]), b = at(l[l.length - 1]); s.append(make("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1] })); }
  const centre = ns.reduce((c, n) => [c[0] + at(n)[0] / ns.length, c[1] + at(n)[1] / ns.length], [0, 0]);
  const away = (p, from, d) => { const u = [p[0] - from[0], p[1] - from[1]], len = Math.hypot(...u) || 1; return [p[0] + u[0] / len * d, p[1] + u[1] / len * d]; };
  const words = (p, text, cls) => s.append(make("text", { x: p[0], y: p[1], class: cls }, text));
  for (const l of f.lengths) {
    if (!(l.a in all) || !(l.b in all)) continue;
    const a = at(l.a), b = at(l.b), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const third = Object.keys(f.points).find(n => n !== l.a && n !== l.b && [l.a, l.b].every(e => f.lines.some(x => x.includes(n) && x.includes(e))));
    words(away(m, third ? at(third) : centre, 14), l.text, "len");
  }
  for (const q of [...f.angles, ...f.right.map(r => Object.assign({ text: "90" }, r))].filter(q => [q.v, q.a, q.c].every(n => n in all))) {
    const v = at(q.v), a = away(v, at(q.a), -1), c = away(v, at(q.c), -1); /* one step along each arm */
    const mid = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
    words(away(v, [2 * v[0] - mid[0], 2 * v[1] - mid[1]], 30), q.text + "°", "ang");
  }
  for (const n of ns) {
    const p = at(n), lost = n in f.unnamed;
    s.append(make("circle", { cx: p[0], cy: p[1], r: lost ? 5 : 3, class: lost ? "lost" : "" }));
    words(away(p, centre, 15), n, lost ? "name lost" : "name");
  }
  return s;
}

/* ---------- the panel ---------- */
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; };
/* host: an empty box; changed() is called after every correction. pictures: the drawings of the photo with
   nothing in them that could be read, shown as they are beside the others */
function show(host, figures, changed, pictures) {
  host.textContent = "";
  host.hidden = !figures.length;
  if (!figures.length) return;
  host.append(el("p", T`What I read from the diagram`, "dg-head"), el("p", T`Check it against your book. Correct anything that is wrong.`, "dg-tip"));
  const row = el("div", undefined, "dg-row");
  host.append(row);
  for (const f of figures) {
    const card = el("div", undefined, "dg-card");
    if (f.no) card.append(el("h3", T`Figure` + " " + f.no));
    const picture = el("div", undefined, "dg-draw"), letters = el("div", undefined, "dg-letters"), warn = el("p", "", "dg-warn");
    const boxes = [
      [T`Straight lines`, lineText, readLines, "lines", "ABC, DE"],
      [T`Sides`, sideText, readSides, "lengths", "AB = 5, BC = 6"],
      [T`Angles`, angleText, readAngles, "angles", "∠ABC = 75"]
    ].map(([name, write, read, key, hint]) => {
      const label = el("label", undefined, "field wide"), input = el("input");
      input.type = "text"; input.spellcheck = false; input.autocapitalize = "characters"; input.placeholder = hint; input.dataset.key = key;
      label.append(el("span", name), input);
      input.addEventListener("input", () => {
        const got = read(input.value, f);
        input.setAttribute("aria-invalid", got === null);
        if (got === null) return;
        /* what hangs on a corner without a letter is not in the box, and is kept */
        const waiting = x => (Array.isArray(x) ? x : [x.v, x.a, x.b, x.c].filter(Boolean)).some(n => n in f.unnamed);
        if (key === "lines") f.lines = got.concat(f.lines.filter(l => waiting(l) && !got.some(x => l.filter(n => n in f.points).every(n => x.includes(n)))));
        else if (key === "angles") { f.angles = got.concat(f.angles.filter(waiting)); f.right = f.right.filter(waiting); }
        else f[key] = got.concat(f[key].filter(waiting));
        draw(); changed();
      });
      return { label, input, write };
    });
    const draw = () => {
      picture.replaceChildren(sketch(f));
      const lost = Object.keys(f.unnamed).length, odd = Figure.odd(f);
      /* an angle left out because it does not fit, until the student types it */
      const left = f.doubts.filter(d => d.kind === "angle" && !f.angles.some(q => "∠" + q.a + q.v + q.c === d.name || "∠" + q.c + q.v + q.a === d.name)).map(d => d.name);
      warn.textContent = lost ? T`A corner has no letter. If your book gives it one, type it in the box marked ?.` : left.length ? T`The number at ${left.join(", ")} was not read surely. Type it in the Angles box.` : odd.length ? T`Check ${odd.join(", ")}: the number read does not fit the way it is drawn.` : f.doubts.some(d => d.kind === "stray" || d.kind === "point") ? T`Some marks were not clear. Check the drawing carefully.` : "";
      warn.hidden = !warn.textContent;
    };
    const fill = () => { for (const b of boxes) { b.input.value = b.write(f); b.input.removeAttribute("aria-invalid"); } };
    const names = () => {
      letters.replaceChildren(el("span", T`Points`), ...[...Object.keys(f.points), ...Object.keys(f.unnamed)].map(n => {
        const input = el("input"); let now = n;
        input.type = "text"; input.maxLength = 1; input.spellcheck = false; input.autocapitalize = "characters";
        input.value = n in f.points ? n : ""; input.placeholder = n in f.points ? "" : n; input.setAttribute("aria-label", T`Point` + " " + n);
        input.addEventListener("change", () => {
          const to = input.value.toUpperCase().replace(/[^A-Z]/g, "");
          now = rename(f, now, to);
          names(); fill(); draw(); changed();
        });
        return input;
      }));
    };
    card.append(picture, warn, letters, ...boxes.map(b => b.label));
    names(); fill(); draw();
    row.append(card);
  }
  for (const picture of pictures || []) {
    const card = el("div", undefined, "dg-card"), holder = el("div", undefined, "dg-draw");
    holder.append(picture);
    card.append(holder, el("p", T`Nothing could be read from this diagram. Its question is solved from the words.`, "dg-tip"));
    row.append(card);
  }
}
/* the figures as the solver takes them */
const forSolver = figures => figures.map(f => Object.assign({ no: f.no }, Figure.plain(f)));

const api = { show, sketch, forSolver, readLines, readSides, readAngles, rename, lineText, sideText, angleText };
if (node) module.exports = api; else g.Diagram = api;
})(this);
