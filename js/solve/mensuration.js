/* Mensuration: solids, recasting, sectors and segments of a circle. Everything is worked with the
   unrounded numbers; only what is written is rounded to two decimals. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const K = node ? require("./core.js") : g.Solve, T = (node ? require("../i18n.js") : g.I18N).T;
const { def, F, S, PI } = K;
const { num, sg, near, surd, exact2, long } = K.m;
const { polar } = K.v;
const chapter = "mensuration";

const read = (L, m, w, hot) => L.beat({ kind: "given", title: T`Read the question`, m, w, hot: hot || [] });
const step = (L, title, m, w, hot, o) => L.beat(Object.assign({ title, m, w, hot: hot || [] }, o));
const done = L => L.beat({ kind: "answer", head: T`Answer`, title: T`Answers`, m: [...L.answers], key: true, w: T`These are the final answers.` });
const eq = x => `${sg(x)} ${num(x)}`;
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

/* ---------- the shapes ---------- */
/* names fixed when the file loads, worded at the moment they are used */
const I = node ? require("../i18n.js") : g.I18N;
const worded = o => new Proxy(o, { get: (t, k) => typeof t[k] === "string" ? I.t(t[k]) : t[k] });
const NAMES = worded({ cuboid: T`cuboid`, cube: T`cube`, cylinder: T`cylinder`, cone: T`cone`, sphere: T`sphere`, hemisphere: T`hemisphere`, frustum: T`frustum of a cone` });
const SHAPES = [["cuboid", T`Cuboid`], ["cube", T`Cube`], ["cylinder", T`Cylinder`], ["cone", T`Cone`], ["sphere", T`Sphere`], ["hemisphere", T`Hemisphere`], ["frustum", T`Frustum of a cone`]];
const DIMS = { cuboid: ["l", "b", "h"], cube: ["a"], cylinder: ["r", "h"], cone: ["r", "h"], sphere: ["r"], hemisphere: ["r"], frustum: ["r", "r2", "h"] };
const SYM = { l: "l", b: "b", h: "h", a: "a", r: "r", r2: "r₂", s: "l" };
const WORD = worded({ l: T`length`, b: T`breadth`, h: T`height`, a: T`side`, r: T`radius`, r2: T`smaller radius`, s: T`slant height` });
const round_ = s => !["cuboid", "cube"].includes(s);
/* volume = coefficient × (π) × the product; these are the pieces, so that a sum can be written with letters or numbers */
const VOLUME = {
  cuboid: { k: 1, form: d => `${d.l} × ${d.b} × ${d.h}` },
  cube: { k: 1, form: d => `${d.a}³` },
  cylinder: { k: 1, form: d => `${d.pi} × ${d.r}² × ${d.h}` },
  cone: { k: 1 / 3, form: d => `1/3 × ${d.pi} × ${d.r}² × ${d.h}` },
  sphere: { k: 4 / 3, form: d => `4/3 × ${d.pi} × ${d.r}³` },
  hemisphere: { k: 2 / 3, form: d => `2/3 × ${d.pi} × ${d.r}³` },
  frustum: { k: 1 / 3, form: d => `1/3 × ${d.pi} × ${d.h} × (${d.r}² + ${d.r2}² + ${d.r} × ${d.r2})` }
};
function volumeOf(shape, d, pi) {
  const k = VOLUME[shape].k;
  switch (shape) {
    case "cuboid": return d.l * d.b * d.h;
    case "cube": return d.a ** 3;
    case "cylinder": case "cone": return k * pi * d.r * d.r * d.h;
    case "sphere": case "hemisphere": return k * pi * d.r ** 3;
    default: return k * pi * d.h * (d.r * d.r + d.r2 * d.r2 + d.r * d.r2);
  }
}

/* ---------- the figure ---------- */
const FLAT = 0.28; // how flat a circle looks when seen from the side
/* draws the solid with its foot on y = y0 and its axis on x = x0; returns what to light up */
function solid(L, id, shape, d, o) {
  const x0 = o.x || 0, y0 = o.y || 0, s = o.s, lab = o.label || {}, ids = [];
  const add = x => { ids.push(x); return x; };
  const seg = (n, a, b, p) => add(L.seg(id + n, a, b, Object.assign({ c: "blue" }, p)));
  const oval = (n, at, r, back, c) => add(L.ellipse(id + n, at, r, r * FLAT, { back, c: c || "blue" }));
  const len = (n, a, b, text, c, side) => { if (text) add(L.len(id + n, a, b, text, { c, side })); };
  if (shape === "cuboid" || shape === "cube") {
    const l = (shape === "cube" ? d.a : d.l) * s, h = (shape === "cube" ? d.a : d.h) * s, b = (shape === "cube" ? d.a : d.b) * s;
    const dx = b * 0.5, dy = b * 0.35, x = x0 - (l + dx) / 2;
    const P = (i, j, k) => [x + i * l + k * dx, y0 + j * h + k * dy];
    const edge = (n, a, c, dash) => seg(n, P(...a), P(...c), dash ? { dash: true, c: "helper" } : {});
    edge("e1", [0, 0, 0], [1, 0, 0]); edge("e2", [0, 1, 0], [1, 1, 0]); edge("e3", [0, 0, 0], [0, 1, 0]); edge("e4", [1, 0, 0], [1, 1, 0]);
    edge("e5", [0, 1, 0], [0, 1, 1]); edge("e6", [1, 1, 0], [1, 1, 1]); edge("e7", [0, 1, 1], [1, 1, 1]); edge("e8", [1, 0, 0], [1, 0, 1]); edge("e9", [1, 0, 1], [1, 1, 1]);
    edge("h1", [0, 0, 0], [0, 0, 1], true); edge("h2", [0, 0, 1], [1, 0, 1], true); edge("h3", [0, 0, 1], [0, 1, 1], true);
    len("ll", P(0, 0, 0), P(1, 0, 0), shape === "cube" ? lab.a : lab.l, "mint", 1);
    if (shape === "cuboid") { len("lh", P(0, 0, 0), P(0, 1, 0), lab.h, "gold", -1); len("lb", P(1, 0, 0), P(1, 0, 1), lab.b, "coral", 1); }
    return { ids, top: y0 + h + dy, half: (l + dx) / 2 };
  }
  const r = d.r * s;
  if (shape === "sphere") {
    const c = [x0, y0 + r];
    add(L.circle(id + "o", c, r, { c: "blue" })); oval("eq", c, r, true, "helper");
    seg("r", c, [x0 + r, c[1]], { c: "mint" }); add(L.pt(id + "O", c, { name: "O" }));
    len("lr", c, [x0 + r, c[1]], lab.r, "mint", -1);
    return { ids, top: y0 + 2 * r, half: r };
  }
  if (shape === "hemisphere") {
    /* a dome on its flat face, or a bowl under it */
    const up = !o.bowl, c = [x0, o.bowl ? y0 + r : y0];
    add(L.arc(id + "d", c, r, up ? 0 : 180, up ? 180 : 360, { c: "blue" })); oval("base", c, r, up);
    seg("r", c, [x0 + r, c[1]], { c: "mint" });
    len("lr", c, [x0 + r, c[1]], lab.r, "mint", up ? 1 : -1);
    return { ids, top: up ? y0 + r : y0 + r + r * FLAT, half: r };
  }
  const h = d.h * s, top = [x0, y0 + h], foot = [x0, y0];
  if (!o.open && shape !== "frustum") oval("base", foot, r, true);
  if (shape === "cylinder") {
    seg("s1", [x0 - r, y0], [x0 - r, y0 + h]); seg("s2", [x0 + r, y0], [x0 + r, y0 + h]); oval("top", top, r, false);
  } else if (shape === "cone") {
    const apex = o.down ? foot : top, rim = o.down ? y0 + h : y0;
    seg("s1", [x0 - r, rim], apex); seg("s2", [x0 + r, rim], apex);
    if (o.down && o.rim) oval("top", top, r, false); // a vessel being filled shows its mouth
  } else {
    const a = d.r2 * s; // the wider end is at the top, as a bucket stands
    oval("top", top, r, false);
    oval("base", foot, a, true);
    seg("s1", [x0 - a, y0], [x0 - r, y0 + h]); seg("s2", [x0 + a, y0], [x0 + r, y0 + h]);
    seg("h", foot, top, { dash: true, c: "helper" }); seg("R", top, [x0 + r, y0 + h], { c: "mint" }); seg("r", foot, [x0 + a, y0], { c: "coral" });
    len("lh", foot, top, lab.h, "gold", -1); len("lR", top, [x0 + r, y0 + h], lab.r, "mint", -1); len("lr", foot, [x0 + a, y0], lab.r2, "coral", 1);
    len("ls", [x0 + a, y0], [x0 + r, y0 + h], lab.s, "violet", 1);
    return { ids, top: y0 + h + r * FLAT, half: r };
  }
  const low = shape === "cone" && o.down ? top : foot, rimX = [x0 + r, low[1]];
  if (lab.h || shape === "cone") seg("h", foot, top, { dash: true, c: "helper" });
  seg("r", low, rimX, { c: "mint" });
  if (shape === "cone" && lab.h) add(L.right(id + "rr", low, rimX, shape === "cone" && o.down ? foot : top, { hidden: false }));
  len("lh", foot, top, lab.h, "gold", -1);
  len("lr", low, rimX, lab.r, "mint", o.down ? -1 : 1);
  if (shape === "cone") len("ls", o.down ? [x0 + r, y0 + h] : [x0 + r, y0], o.down ? foot : top, lab.s, "violet", o.down ? 1 : -1);
  return { ids, top: y0 + h + (shape === "cylinder" || o.down ? r * FLAT : 0), half: r };
}
/* sizes for drawing: true shape, unless one side is so long that the figure could not be read */
function sized(L, shape, d, box) {
  const q = Object.assign({}, d), keys = DIMS[shape].filter(k => q[k] > 0);
  const big = Math.max(...keys.map(k => q[k]));
  for (const k of keys) if (q[k] < big / 3.2) { q[k] = big / 3.2; L.notToScale = true; }
  const w = shape === "cuboid" ? q.l + q.b * 0.5 : shape === "cube" ? q.a * 1.5 : 2 * Math.max(q.r, q.r2 || 0);
  const h = shape === "cuboid" ? q.h + q.b * 0.35 : shape === "cube" ? q.a * 1.35 : shape === "sphere" ? 2 * q.r : shape === "hemisphere" ? q.r : q.h;
  return { q, w, h, s: Math.min(box[0] / w, box[1] / h) };
}

/* a length that was typed with its unit word, or worked out */
const u = x => `${num(x)} cm`;
const needs = (L, ...xs) => { if (xs.some(x => !(x > 0) || !Number.isFinite(x))) L.cannot(T`This question cannot be solved with these values.`); };
/* the π of the question, or none for a box */
const piFor = v => v.pi === "3.14" ? { v: 3.14, text: "3.14" } : { v: 22 / 7, text: "22/7" };

/* ---------- one solid: volume, surface areas, slant height ---------- */
const WANT = [["all", T`Everything`], ["volume", T`Volume`], ["csa", T`Curved (lateral) surface area`], ["tsa", T`Total surface area`]];
const dimField = (k, label, shapeKey, list, def_, o) => F(k, label, def_, Object.assign({ show: v => list.includes(v[shapeKey]) }, o));
def({
  id: "men-solid", chapter, name: T`Volume and surface area of a solid`,
  fields: [
    S("shape", T`Solid`, "cylinder", SHAPES),
    dimField("r", T`Radius (cm)`, "shape", ["cylinder", "cone", "sphere", "hemisphere", "frustum"], 7),
    dimField("r2", T`Smaller radius (cm)`, "shape", ["frustum"], 4),
    dimField("h", T`Height (cm)`, "shape", ["cylinder", "cone", "cuboid", "frustum"], 10),
    dimField("l", T`Length (cm)`, "shape", ["cuboid"], 12),
    dimField("b", T`Breadth (cm)`, "shape", ["cuboid"], 8),
    dimField("a", T`Side (cm)`, "shape", ["cube"], 5),
    S("find", T`Find`, "all", WANT), PI()
  ],
  build(L, v) {
    const shape = v.shape, d = {}, slantGiven = v.slant > 0 && (shape === "cone" || shape === "frustum");
    for (const k of DIMS[shape]) d[k] = +v[k];
    if (shape === "frustum" && d.r2 > d.r) [d.r, d.r2] = [d.r2, d.r];
    if (shape === "frustum" && near(d.r, d.r2)) L.wrong(T`The two radii of a frustum must be different.`);
    let slant = 0, missingKey = null, fromStep = null, extra = null;
    if (v.q > 0 && v.miss) {
      /* one measurement comes from a volume or an area that the question gives */
      const Q = +v.q, x = v.miss, by = shape === "sphere" && v.by === "csa" ? "tsa" : v.by, pi_ = piFor(v).v, p_ = piFor(v).text;
      const unit_ = by === "volume" ? "cm³" : "cm²", what = { volume: T`Volume`, csa: T`Curved surface area`, tsa: T`Total surface area` }[by];
      let value, m;
      if (shape === "cube") { const k = by === "volume" ? 0 : by === "csa" ? 4 : 6; value = k ? Math.sqrt(Q / k) : Math.cbrt(Q); m = [k ? `${num(Q)} = ${k} × a²` : `${num(Q)} = a³`]; }
      else if (shape === "sphere" || shape === "hemisphere") {
        const k = by === "volume" ? (shape === "sphere" ? 4 / 3 : 2 / 3) : shape === "sphere" ? 4 : by === "csa" ? 2 : 3;
        value = by === "volume" ? Math.cbrt(Q / (k * pi_)) : Math.sqrt(Q / (k * pi_));
        m = [`${num(Q)} = ${by === "volume" ? (shape === "sphere" ? "4/3" : "2/3") : k} × ${p_} × r${by === "volume" ? "³" : "²"}`];
      } else if (by === "volume") {
        const k = shape === "cone" ? 1 / 3 : 1, t = shape === "cone" ? "1/3 × " : "";
        value = x === "h" ? Q / (k * pi_ * d.r * d.r) : Math.sqrt(Q / (k * pi_ * d.h));
        m = [x === "h" ? `${num(Q)} = ${t}${p_} × ${num(d.r)}² × h` : `${num(Q)} = ${t}${p_} × r² × ${num(d.h)}`];
      } else if (by === "csa" && shape === "cylinder") { const other = x === "h" ? d.r : d.h; value = Q / (2 * pi_ * other); m = [`${num(Q)} = 2 × ${p_} × ${x === "h" ? num(d.r) + " × h" : "r × " + num(d.h)}`]; }
      else if (by === "csa" && shape === "cone" && x === "r" && v.slant > 0) { value = Q / (pi_ * v.slant); m = [`${num(Q)} = ${p_} × r × ${num(+v.slant)}`]; }
      else L.cannot(T`This measurement cannot be found from that area.`);
      needs(L, value);
      d[x] = near(value * 10, Math.round(value * 10), 1e-7) ? Math.round(value * 10) / 10 : value;
      if (shape === "cone" && by === "csa" && x === "r" && v.slant > 0) { if (v.slant <= d.r) L.wrong(T`The slant height must be longer than the radius.`); d.h = Math.sqrt(v.slant ** 2 - d.r ** 2); extra = "h"; }
      missingKey = x; fromStep = [`${what} = ${num(Q)} ${unit_}`, [...m, `${SYM[x]} ${eq(d[x])} cm`]];
      if (v.slant > 0) slant = +v.slant; else if (shape === "cone") slant = Math.hypot(d.h, d.r);
    }
    const gap = () => d.r - (shape === "frustum" ? d.r2 : 0);
    if (fromStep) { /* already worked out */ }
    else if (slantGiven) {
      slant = +v.slant;
      if (v.miss === "h") { missingKey = "h"; if (slant <= gap()) L.wrong(T`The slant height must be longer than the difference of the radii (or the radius).`); d.h = Math.sqrt(slant * slant - gap() ** 2); }
      else if (v.miss === "r" && shape === "cone") { missingKey = "r"; if (slant <= d.h) L.wrong(T`The slant height must be longer than the height.`); d.r = Math.sqrt(slant * slant - d.h * d.h); }
      else if (!near(Math.hypot(d.h, gap()), slant, 1e-3)) L.wrong(T`The height, radius and slant height given do not fit together.`);
    } else if (shape === "cone" || shape === "frustum") slant = Math.hypot(d.h, gap());
    needs(L, ...DIMS[shape].map(k => d[k]));
    const P = round_(shape) ? piFor(v, ...DIMS[shape].map(k => d[k]), slant) : { v: 1, text: "" };
    const pi = P.v, D = Object.fromEntries(DIMS[shape].map(k => [k, num(d[k])]));
    let want = String(v.find || "all").split(",");
    const sphere = shape === "sphere";
    if (want.includes("all")) want = [...(shape === "cone" || shape === "frustum" ? ["slant"] : []), "volume", ...(sphere ? ["tsa"] : ["csa", "tsa"])];
    if (sphere) want = [...new Set(want.map(k => k === "csa" ? "tsa" : k))];
    if (want.includes("slant") && !(shape === "cone" || shape === "frustum")) L.cannot(T`Only a cone or a frustum has a slant height.`);
    if (want.includes("height") && !(missingKey === "h" || extra === "h")) L.cannot(T`This question cannot be solved with these values.`);
    const z = sized(L, shape, d, [4.4, 4]);
    const given = DIMS[shape].filter(k => k !== missingKey && k !== extra);
    const label = Object.fromEntries(given.map(k => [k, u(d[k])]));
    if (slantGiven) label.s = u(slant);
    if (fromStep) label[missingKey] = "?";
    const fig = solid(L, "A", shape, z.q, { s: z.s, label, bowl: false, down: false });
    const facts = given.map(k => `${WORD[k]} (${SYM[k]}) = ${u(d[k])}`);
    if (slantGiven) facts.push(`${WORD.s} (l) = ${u(slant)}`);
    if (fromStep) facts.unshift(fromStep[0]);
    const names = { side: T`side`, volume: T`volume`, csa: shape === "cuboid" || shape === "cube" ? T`vertical surface area` : T`curved surface area`, tsa: sphere ? T`surface area` : T`total surface area`, slant: T`slant height`, height: T`height`, radius: T`radius` };
    const capacity = v.litres ? T`capacity in litres` : null;
    const asked = [...want.map(k => names[k]), ...(v.open ? [T`area of the sheet needed`] : []), ...(capacity ? [capacity] : []), ...(v.rate > 0 ? [T`cost`] : [])];
    L.question = [`${cap(NAMES[shape])}: ${facts.join(", ")}.`, `${T`Find`}: ${asked.join(", ")}.`, ...(P.text ? [`π = ${P.text}`] : [])];
    L.chips = [T`Surface area and volume`];
    read(L, P.text ? [...facts, `π = ${P.text}`] : facts, T`These are the measurements of the solid.`, fig.ids);
    if (fromStep) {
      step(L, missingKey === "h" ? T`Find the height first` : missingKey === "a" ? T`Find the side first` : T`Find the radius first`, fromStep[1], T`Put what is given into its formula.`, fig.ids, { key: true });
      if (want.includes(missingKey === "h" ? "height" : missingKey === "a" ? "side" : "radius")) L.answers.push(`${cap(WORD[missingKey])} = ${u(d[missingKey])}`);
      if (extra) {
        step(L, T`Find the height`, [`h² = l² − r²`, `h² = ${num(slant)}² − ${num(d.r)}²`, `h ${eq(d.h)} cm`], T`The height, the radius and the slant height make a right angled triangle.`, fig.ids, { key: true });
        if (want.includes("height")) L.answers.push(`${cap(names.height)} ${eq(d.h)} cm`);
      }
    } else if (missingKey) {
      const value = d[missingKey], other = missingKey === "h" ? (shape === "frustum" ? "(r − r₂)" : "r") : "h", o = missingKey === "h" ? gap() : d.h;
      step(L, missingKey === "h" ? T`Find the height first` : T`Find the radius first`, [`l² = ${SYM[missingKey]}² + ${other}²`, `${num(slant)}² = ${SYM[missingKey]}² + ${num(o)}²`, `${SYM[missingKey]}² = ${eq(value * value).slice(2)}`, `${SYM[missingKey]} = ${u(value)}`], T`The height, the radius and the slant height make a right angled triangle.`, fig.ids, { key: true });
      if (want.includes("height")) L.answers.push(`${cap(names.height)} = ${u(value)}`);
    }
    if ((shape === "cone" || shape === "frustum") && !slantGiven && want.some(k => k === "slant" || k === "csa" || k === "tsa") || (v.open && !slantGiven)) {
      const second = shape === "frustum" ? "(r − r₂)²" : "r²";
      step(L, T`Find the slant height`, [`l = √(h² + ${second})`, `l = √(${num(d.h)}² + ${num(gap())}²) = √${num(d.h * d.h + gap() ** 2)}`, `l ${eq(slant)} cm`], T`This is the theorem of Pythagoras on the height and the radius.`, fig.ids, { key: want.includes("slant") });
    }
    if (want.includes("slant")) L.answers.push(`${cap(names.slant)} ${eq(slant)} cm`);
    const l = num(slant), R = D.r, r2 = D.r2, p = P.text;
    const AREA = {
      cuboid: { csa: [`2(l + b) × h`, `2 × (${D.l} + ${D.b}) × ${D.h}`, 2 * (d.l + d.b) * d.h], tsa: [`2(lb + bh + lh)`, `2 × (${D.l} × ${D.b} + ${D.b} × ${D.h} + ${D.l} × ${D.h})`, 2 * (d.l * d.b + d.b * d.h + d.l * d.h)] },
      cube: { csa: [`4 × a²`, `4 × ${D.a}²`, 4 * d.a * d.a], tsa: [`6 × a²`, `6 × ${D.a}²`, 6 * d.a * d.a] },
      cylinder: { csa: [`2πrh`, `2 × ${p} × ${R} × ${D.h}`, 2 * pi * d.r * d.h], tsa: [`2πr(r + h)`, `2 × ${p} × ${R} × (${R} + ${D.h})`, 2 * pi * d.r * (d.r + d.h)] },
      cone: { csa: [`πrl`, `${p} × ${R} × ${l}`, pi * d.r * slant], tsa: [`πr(r + l)`, `${p} × ${R} × (${R} + ${l})`, pi * d.r * (d.r + slant)] },
      sphere: { tsa: [`4πr²`, `4 × ${p} × ${R}²`, 4 * pi * d.r * d.r] },
      hemisphere: { csa: [`2πr²`, `2 × ${p} × ${R}²`, 2 * pi * d.r * d.r], tsa: [`3πr²`, `3 × ${p} × ${R}²`, 3 * pi * d.r * d.r] },
      frustum: { csa: [`πl(r + r₂)`, `${p} × ${l} × (${R} + ${r2})`, pi * slant * (d.r + d.r2)], tsa: [`πl(r + r₂) + πr² + πr₂²`, `${p} × ${l} × (${R} + ${r2}) + ${p} × ${R}² + ${p} × ${r2}²`, pi * slant * (d.r + d.r2) + pi * (d.r * d.r + d.r2 * d.r2)] }
    };
    const vol = volumeOf(shape, d, pi);
    if (want.includes("volume") || capacity) {
      const letters = VOLUME[shape].form({ l: "l", b: "b", h: "h", a: "a", r: "r", r2: "r₂", pi: "π" });
      step(L, T`Volume`, [`V = ${letters}`, `V = ${VOLUME[shape].form(Object.assign({ pi: p }, D))}`, `V ${eq(vol)} cm³`], T`Put the measurements in the formula of volume.`, fig.ids, { key: true });
      if (want.includes("volume")) L.answers.push(`${cap(names.volume)} ${eq(vol)} cm³`);
    }
    if (capacity) {
      /* 1000 cm³ or 0.001 m³ make a litre */
      const per = v.u === "m" ? 1000 : v.u === "mm" ? 1e-6 : 0.001, litres = vol * per;
      step(L, T`Capacity in litres`, [v.u === "m" ? `1 m³ = 1000 ${T`litres`}` : v.u === "mm" ? `1000000 mm³ = 1 ${T`litres`}` : `1000 cm³ = 1 ${T`litres`}`, `${T`capacity`} ${eq(litres)} ${T`litres`}`], T`Change the cubic units into litres.`, fig.ids, { key: true });
      L.answers.push(`${T`Capacity`} ${eq(litres)} ${T`litres`}`);
    }
    for (const k of ["csa", "tsa"]) {
      if (!want.includes(k)) continue;
      const [letters, numbers, value] = AREA[shape][k];
      step(L, cap(names[k]), [`${T`Area`} = ${letters}`, `= ${numbers}`, `= ${eq(value).replace(/^= /, "").replace(/^≈ /, "")} cm²`], k === "tsa" ? T`All the outer faces are counted.` : T`Only the side surface is counted, not the flat ends.`, fig.ids, { key: true });
      L.answers.push(`${cap(names[k])} ${eq(value)} cm²`);
    }
    let sheet = 0;
    if (v.open) {
      /* a bucket or a tank open at the top: the side and the bottom */
      const end = shape === "frustum" ? d.r2 : d.r, side = AREA[shape].csa[2];
      sheet = side + pi * end * end;
      step(L, T`Area of the sheet needed`, [`${T`Area`} = ${T`curved surface area`} + ${T`area of the bottom`}`, `= ${num(side)} + ${p} × ${num(end)}²`, `${eq(sheet)} cm²`], T`The top is open, so only the side and the bottom are made.`, fig.ids, { key: true });
      L.answers.push(`${T`Area of the sheet needed`} ${eq(sheet)} cm²`);
    }
    if (v.rate > 0) {
      const which = v.on === "volume" ? vol : v.on === "open" ? sheet : AREA[shape][v.on] ? AREA[shape][v.on][2] : 0;
      needs(L, which);
      const cost = which * v.rate;
      step(L, T`Cost`, [`${T`cost`} = ${v.on === "volume" ? T`volume` : T`area`} × ${T`rate`}`, `= ${K.m.fine(which)} × ${num(v.rate)}`, `${sg(cost)} ₹${num(cost)}`], T`Multiply by the rate for one unit.`, fig.ids, { key: true });
      L.answers.push(`${T`Cost`} ${sg(cost)} ₹${num(cost)}`);
    }
    done(L);
    if (shape === "cone" || shape === "frustum") L.check("slant", slant * slant, d.h * d.h + gap() ** 2, 1e-3);
  }
});

/* ---------- a measurement found from a volume or an area ---------- */
const GIVEN = [["volume", T`Volume`], ["csa", T`Curved surface area`], ["tsa", T`Total surface area`]];
def({
  id: "men-reverse", chapter, name: T`Find a measurement from the volume or area`,
  fields: [
    S("shape", T`Solid`, "sphere", SHAPES),
    S("by", T`Given`, "volume", GIVEN),
    F("q", T`Its value`, 38808, { max: 1e9 }),
    S("x", T`Find`, "r", [["r", T`The radius`], ["h", T`The height`], ["s", T`The slant height`], ["a", T`The side`]]),
    dimField("r", T`Radius (cm)`, "shape", ["cylinder", "cone", "frustum"], 7, { show: v => ["cylinder", "cone", "frustum"].includes(v.shape) && v.x !== "r" }),
    dimField("r2", T`Smaller radius (cm)`, "shape", ["frustum"], 4),
    F("h", T`Height (cm)`, 10, { show: v => (v.shape === "cylinder" || v.shape === "cone" || v.shape === "cuboid") && v.x !== "h" }),
    dimField("l", T`Length (cm)`, "shape", ["cuboid"], 12),
    dimField("b", T`Breadth (cm)`, "shape", ["cuboid"], 8),
    PI()
  ],
  build(L, v) {
    const shape = v.shape, by = shape === "frustum" ? "csa" : shape === "sphere" && v.by === "csa" ? "tsa" : v.by, x = shape === "frustum" ? "s" : shape === "cube" ? "a" : shape === "sphere" || shape === "hemisphere" ? "r" : shape === "cuboid" ? "h" : v.x;
    const Q = +v.q, known = {};
    for (const k of shape === "cuboid" ? ["l", "b"] : shape === "cylinder" || shape === "cone" ? (x === "r" ? (v.s > 0 && by === "csa" ? [] : ["h"]) : ["r"]) : shape === "frustum" ? ["r", "r2"] : []) known[k] = +v[k];
    if (shape === "cone" && by === "csa" && x === "r") { known.s = +v.s; delete known.h; needs(L, known.s); }
    needs(L, Q, ...Object.values(known));
    /* when the question does not say which π, take the one that gives a neat answer */
    const neat = seven => {
      const c = seven ? 22 / 7 : 3.14, k = shape === "sphere" ? (by === "volume" ? 4 / 3 : 4) : shape === "hemisphere" ? (by === "volume" ? 2 / 3 : by === "tsa" ? 3 : 2) : 1;
      let x_;
      if (shape === "sphere" || shape === "hemisphere") x_ = by === "volume" ? Math.cbrt(Q / (k * c)) : Math.sqrt(Q / (k * c));
      else if (by === "volume") x_ = x === "r" ? Math.sqrt(Q / ((shape === "cone" ? 1 / 3 : 1) * c * known.h)) : Q / ((shape === "cone" ? 1 / 3 : 1) * c * known.r * known.r);
      else x_ = x === "s" ? Q / (c * known.r) : x === "r" ? Q / (c * (known.s || 2 * known.h)) : Q / (2 * c * known.r);
      return near(x_ * 10, Math.round(x_ * 10), 1e-7);
    };
    const P = !round_(shape) ? { v: 1, text: "" } : v.pi === "3.14" || (v.pi !== "22/7" && !neat(true) && neat(false)) ? { v: 3.14, text: "3.14" } : { v: 22 / 7, text: "22/7" };
    const pi = P.v, p = P.text, R = num(known.r), H = num(known.h);
    let letters, numbers, solveLines, value;
    const root2 = sq => Math.sqrt(sq), root3 = c => Math.cbrt(c);
    const squared = (name, sq) => [`${name}² ${eq(sq)}`, `${name} ${eq(root2(sq))} cm`];
    const cubed = (name, c) => [`${name}³ ${eq(c)}`, `${name} ${eq(root3(c))} cm`];
    if (shape === "frustum") {
      letters = `${T`Area`} = πl(r + r₂)`; numbers = `${num(Q)} = ${p} × l × (${R} + ${num(known.r2)})`; value = Q / (pi * (known.r + known.r2)); solveLines = [`l ${eq(value)} cm`];
      if (value <= Math.abs(known.r - known.r2)) L.wrong(T`The slant height must be longer than the difference of the radii (or the radius).`);
    } else if (by === "volume") {
      if (shape === "cube") { letters = "V = a³"; numbers = `${num(Q)} = a³`; value = root3(Q); solveLines = [`a ${eq(value)} cm`]; }
      else if (shape === "cuboid") { letters = "V = l × b × h"; numbers = `${num(Q)} = ${num(known.l)} × ${num(known.b)} × h`; value = Q / (known.l * known.b); solveLines = [`h = ${num(Q)}/${num(known.l * known.b)}`, `h ${eq(value)} cm`]; }
      else if (shape === "sphere" || shape === "hemisphere") { const k = shape === "sphere" ? 4 / 3 : 2 / 3, t = shape === "sphere" ? "4/3" : "2/3"; letters = `V = ${t} × π × r³`; numbers = `${num(Q)} = ${t} × ${p} × r³`; const c = Q / (k * pi); value = root3(c); solveLines = cubed("r", c); }
      else {
        const third = shape === "cone", k = third ? 1 / 3 : 1, t = third ? "1/3 × " : "";
        letters = `V = ${t}π × r² × h`;
        if (x === "h") { numbers = `${num(Q)} = ${t}${p} × ${R}² × h`; value = Q / (k * pi * known.r * known.r); solveLines = [`h ${eq(value)} cm`]; }
        else if (x === "r") { numbers = `${num(Q)} = ${t}${p} × r² × ${H}`; const sq = Q / (k * pi * known.h); value = root2(sq); solveLines = squared("r", sq); }
        else L.cannot(T`Find the radius or the height from the volume first.`);
      }
    } else {
      const total = by === "tsa";
      if (shape === "cube") { const k = total ? 6 : 4; letters = `${T`Area`} = ${k} × a²`; numbers = `${num(Q)} = ${k} × a²`; value = root2(Q / k); solveLines = squared("a", Q / k); }
      else if (shape === "sphere" || shape === "hemisphere") { const k = shape === "sphere" ? 4 : total ? 3 : 2; letters = `${T`Area`} = ${k}πr²`; numbers = `${num(Q)} = ${k} × ${p} × r²`; value = root2(Q / (k * pi)); solveLines = squared("r", Q / (k * pi)); }
      else if (shape === "cylinder" && !total) { letters = `${T`Area`} = 2πrh`; if (x === "h") { numbers = `${num(Q)} = 2 × ${p} × ${R} × h`; value = Q / (2 * pi * known.r); solveLines = [`h ${eq(value)} cm`]; } else if (x === "r") { numbers = `${num(Q)} = 2 × ${p} × r × ${H}`; value = Q / (2 * pi * known.h); solveLines = [`r ${eq(value)} cm`]; } else L.cannot(T`Choose the radius or the height.`); }
      else if (shape === "cylinder" && total && x === "h") { letters = `${T`Area`} = 2πr(r + h)`; numbers = `${num(Q)} = 2 × ${p} × ${R} × (${R} + h)`; const sum = Q / (2 * pi * known.r); value = sum - known.r; solveLines = [`${R} + h ${eq(sum)}`, `h ${eq(value)} cm`]; }
      else if (shape === "cone" && !total) { letters = `${T`Area`} = πrl`; if (x === "s") { numbers = `${num(Q)} = ${p} × ${R} × l`; value = Q / (pi * known.r); solveLines = [`l ${eq(value)} cm`]; } else if (x === "r") { numbers = `${num(Q)} = ${p} × r × ${num(known.s)}`; value = Q / (pi * known.s); solveLines = [`r ${eq(value)} cm`]; if (value >= known.s) L.wrong(T`The slant height must be longer than the radius.`); } else L.cannot(T`Choose the radius or the slant height.`); }
      else if (shape === "cone" && total && x === "s") { letters = `${T`Area`} = πr(r + l)`; numbers = `${num(Q)} = ${p} × ${R} × (${R} + l)`; const sum = Q / (pi * known.r); value = sum - known.r; solveLines = [`${R} + l ${eq(sum)}`, `l ${eq(value)} cm`]; if (value <= known.r) L.wrong(T`The slant height must be longer than the radius.`); }
      else L.cannot(T`This measurement cannot be found from that area.`);
    }
    needs(L, value);
    const d = Object.assign({}, known, { [x === "s" ? "h" : x]: x === "s" ? Math.sqrt(Math.max(0, value * value - (known.r - (known.r2 || 0)) ** 2)) : value });
    if (shape === "cone" && by === "csa" && x === "r") d.h = Math.sqrt(known.s * known.s - value * value);
    if (shape === "cylinder") { d.r = d.r || value; d.h = d.h || value; }
    needs(L, ...DIMS[shape].map(k => d[k]));
    const z = sized(L, shape, d, [4.4, 4]);
    const label = Object.fromEntries(Object.entries(known).map(([k, n]) => [k, u(n)]));
    if (x === "s") { delete label.h; label.s = "?"; } else label[x] = "?";
    const fig = solid(L, "A", shape, z.q, { s: z.s, label });
    const what = { volume: T`Volume`, csa: T`Curved surface area`, tsa: shape === "sphere" ? T`Surface area` : T`Total surface area` }[by], unit = by === "volume" ? "cm³" : "cm²";
    const facts = [`${what} = ${num(Q)} ${unit}`, ...Object.entries(known).map(([k, n]) => `${WORD[k]} (${SYM[k]}) = ${u(n)}`)];
    L.question = [`${cap(NAMES[shape])}: ${facts.join(", ")}.`, T`Find the ${WORD[x]}.`, ...(p ? [`π = ${p}`] : [])];
    L.chips = [T`Surface area and volume`];
    read(L, p ? [...facts, `π = ${p}`] : facts, T`One measurement is missing.`, fig.ids);
    step(L, T`Write the formula`, [letters, numbers], T`Put everything that is known into the formula.`, fig.ids);
    step(L, T`Work it out`, solveLines, T`Undo the multiplication, then take the root if it is needed.`, [], { key: true });
    L.answers.push(`${cap(WORD[x])} ${eq(value)} cm`);
    done(L);
    const back = x === "s" || (shape === "cone" && by === "csa") ? null : by === "volume" ? volumeOf(shape, d, pi) : null;
    if (back !== null) L.check("volume", back, Q, 1e-6);
  }
});

/* ---------- melted and recast, or poured into another vessel ---------- */
const sideFields = (p, label, def_, defs) => [
  S(p + "shape", label, def_, SHAPES),
  dimField(p + "r", T`Radius (cm)`, p + "shape", ["cylinder", "cone", "sphere", "hemisphere", "frustum"], defs.r),
  dimField(p + "r2", T`Smaller radius (cm)`, p + "shape", ["frustum"], 4),
  dimField(p + "h", T`Height (cm)`, p + "shape", ["cylinder", "cone", "cuboid", "frustum"], defs.h),
  dimField(p + "l", T`Length (cm)`, p + "shape", ["cuboid"], 44),
  dimField(p + "b", T`Breadth (cm)`, p + "shape", ["cuboid"], 21),
  dimField(p + "a", T`Side (cm)`, p + "shape", ["cube"], 11)
];
def({
  id: "men-recast", chapter, name: T`Melting, recasting and pouring`,
  fields: [
    ...sideFields("a", T`First solid`, "sphere", { r: 9, h: 12 }),
    F("an", T`How many of the first`, 1, { type: "whole", max: 100000 }),
    ...sideFields("b", T`Made into`, "sphere", { r: 3, h: 24 }),
    S("x", T`Find`, "n", [["n", T`How many are made`], ["r", T`The radius`], ["h", T`The height`], ["a", T`The side`], ["B", T`The area of the base`]]),
    F("bn", T`How many are made`, 1, { type: "whole", max: 100000, show: v => v.x !== "n" }),
    PI()
  ],
  build(L, v) {
    const A = v.ashape, B = v.bshape, x = v.x, count = +v.an || 1, made = x === "n" ? 0 : +v.bn || 1;
    const dims = (s, p, skip) => { const d = {}; for (const k of DIMS[s]) if (k !== skip) { d[k] = +v[p + k]; needs(L, d[k]); } return d; };
    if (x === "B" ? B !== "cone" && B !== "cylinder" : x !== "n" && !DIMS[B].includes(x)) L.cannot(T`The second solid has no such measurement.`);
    if (B === "frustum" && x !== "n" && x !== "h") L.cannot(T`Only the height of a frustum can be found this way.`);
    const a = dims(A, "a"), b = dims(B, "b", x === "n" ? null : x === "B" ? "r" : x);
    const round = round_(A) || round_(B);
    const P = round ? piFor(v, ...Object.values(a), ...Object.values(b)) : { v: 1, text: "" }, pi = P.v;
    const cancels = round_(A) && round_(B);
    const oneA = volumeOf(A, a, pi), total = count * oneA;
    let value, lines = [];
    const sym = p => Object.assign({ pi: "π" }, Object.fromEntries(DIMS[p].map(k => [k, SYM[k]])));
    const nums = (s, d, unknown) => Object.assign({ pi: cancels ? "π" : P.text }, Object.fromEntries(DIMS[s].map(k => [k, k === unknown ? SYM[k] : num(d[k])])));
    const times = (n, s) => (n > 1 ? `${n} × ` : "") + s;
    const left = times(count, VOLUME[A].form(nums(A, a)));
    const strip = s => cancels ? s.replace(/π × /g, "") : s;
    if (x === "n") {
      const one = volumeOf(B, b, pi);
      value = total / one;
      lines = [`n × ${VOLUME[B].form(nums(B, b))} = ${left}`, `n = ${strip(left)} ÷ (${strip(VOLUME[B].form(nums(B, b)))})`, `n ${near(value, Math.round(value), 1e-6) ? "= " + Math.round(value) : eq(value)}`];
      if (!near(value, Math.round(value), 1e-6) || Math.round(value) < 1) L.cannot(T`A whole number of solids does not come out. Check the measurements.`);
      value = Math.round(value);
    } else if (x === "B") {
      const third = B === "cone" ? "1/3 × " : "";
      value = total / made / (b.h * (B === "cone" ? 1 / 3 : 1));
      lines = [`${third}B × ${num(b.h)} = ${left}`, `${third}B × ${num(b.h)} ${eq(total)}`, `B ${eq(value)} cm²`];
      needs(L, value);
      b.r = Math.sqrt(value / pi);
    } else {
      const need = total / made, k = VOLUME[B].k * (round_(B) ? pi : 1);
      const rhs = `${times(made, VOLUME[B].form(nums(B, b, x)))} = ${left}`;
      lines = cancels ? [rhs, strip(rhs)] : [rhs];
      if (x === "a") { value = Math.cbrt(need); lines.push(`a³ ${eq(need)}`); }
      else if (B === "sphere" || B === "hemisphere") { value = Math.cbrt(need / k); lines.push(`r³ ${eq(need / k)}`); }
      else if (x === "r") { value = Math.sqrt(need / (k * b.h)); lines.push(`r² ${eq(need / (k * b.h))}`); }
      else if (B === "cuboid") value = need / (b.l * b.b);
      else if (B === "frustum") value = need / (k * (b.r * b.r + b.r2 * b.r2 + b.r * b.r2));
      else value = need / (k * b.r * b.r);
      needs(L, value);
      lines.push(`${SYM[x]} ${eq(value)} cm`);
      b[x] = value;
    }
    /* one above the other, so that both are large on an upright screen */
    const za = sized(L, A, a, [3.6, 2.4]), zb = sized(L, B, b, [3.6, 2.4]);
    /* both drawn to one scale, so that they can be compared */
    let sa = Math.min(za.s, zb.s), sb = sa;
    if (sa * Math.max(za.w, za.h) < 1.2 || sb * Math.max(zb.w, zb.h) < 1.2) { sa = za.s; sb = zb.s; L.notToScale = true; }
    const lab = (shape, d, unknown) => Object.fromEntries(DIMS[shape].map(k => [k, k === unknown ? "?" : u(d[k])]));
    const f2 = solid(L, "B", B, zb.q, { s: sb, label: lab(B, b, x === "n" ? null : x === "B" ? "r" : x) });
    const y1 = f2.top + 1.25;
    const f1 = solid(L, "A", A, za.q, { y: y1, s: sa, label: lab(A, a) });
    const tip = f2.top + 0.3;
    L.seg("arrow", [0, y1 - 0.45], [0, tip], { c: "gold" }); L.seg("head1", [0, tip], [-0.18, tip + 0.25], { c: "gold" }); L.seg("head2", [0, tip], [0.18, tip + 0.25], { c: "gold" });
    const about = (shape, d, unknown) => DIMS[shape].filter(k => k !== unknown && !(unknown === "B" && k === "r")).map(k => `${SYM[k]} = ${u(d[k])}`).join(", ");
    const first = `${count > 1 ? count + " × " : ""}${NAMES[A]}: ${about(A, a)}`, second = `${made > 1 ? made + " × " : ""}${NAMES[B]}: ${about(B, b, x === "n" ? null : x)}`;
    const ask = x === "n" ? (v.pack ? T`How many of the second are there?` : v.rev ? T`How many of the second are needed?` : T`How many of the second are made?`) : x === "B" ? T`Find the area of the base of the ${NAMES[B]}.` : T`Find the ${WORD[x]} of the ${NAMES[B]}.`;
    L.question = [v.pack ? T`The second solids are packed into the first and fill it.` : v.rev ? T`A number of the second are melted to make the first. The volume is the same.` : T`The first is melted (or poured) and made into the second.`, `${first}.`, `${second}.`, ask, ...(P.text && !cancels ? [`π = ${P.text}`] : [])];
    L.chips = [T`The volume does not change`];
    read(L, [first, second, ...(P.text && !cancels ? [`π = ${P.text}`] : [])], T`The material only changes its shape.`, [...f1.ids, ...f2.ids]);
    step(L, T`The volume stays the same`, [`${made > 1 ? made + " × " : x === "n" ? "n × " : ""}${T`volume of`} ${NAMES[B]} = ${count > 1 ? count + " × " : ""}${T`volume of`} ${NAMES[A]}`, `${x === "n" ? "n × " : made > 1 ? made + " × " : ""}${VOLUME[B].form(sym(B))} = ${times(count, VOLUME[A].form(sym(A)))}`], v.pack ? T`The small ones fill the space of the large one.` : T`Nothing is lost when a solid is melted or water is poured.`, f2.ids, { key: true });
    step(L, T`Put the values`, lines, cancels ? T`π is on both sides, so it is cancelled.` : T`Work out the unknown.`, f2.ids, { key: true });
    L.answers.push(x === "n" ? `${v.pack || v.rev ? T`Number needed` : T`Number made`} = ${value}` : x === "B" ? `${T`Area of the base`} ${eq(value)} cm²` : `${cap(WORD[x])} = ${u(value)}`.replace("=", sg(value)));
    done(L);
    L.check("volume", (x === "n" ? value : made) * volumeOf(B, b, pi), total, 1e-5);
  }
});

/* ---------- joined solids ---------- */
const JOINED = [["cone-hemi", T`Cone on a hemisphere`], ["capsule", T`Cylinder with a hemisphere at each end`], ["tent", T`Cylinder with a cone on top`], ["cyl-hemi", T`Cylinder with a hemisphere at one end`], ["all", T`Hemisphere, cylinder and cone`]];
const HAS = { "cone-hemi": ["cone", "hemi"], capsule: ["hemi", "cyl", "hemi2"], tent: ["cyl", "cone"], "cyl-hemi": ["hemi", "cyl"], all: ["hemi", "cyl", "cone"] };
def({
  id: "men-joined", chapter, name: T`Solids joined together`,
  fields: [
    S("kind", T`Shape`, "cone-hemi", JOINED),
    F("r", T`Radius (cm)`, 3.5),
    F("hc", T`Height of the cylinder (cm)`, 10, { show: v => HAS[v.kind].includes("cyl") }),
    F("hk", T`Height of the cone (cm)`, 12, { show: v => HAS[v.kind].includes("cone") }),
    S("find", T`Find`, "all", [["all", T`Volume and outer area`], ["volume", T`Volume`], ["area", T`Outer surface area`]]),
    PI()
  ],
  build(L, v) {
    const kind = v.kind, has = HAS[kind], r = +v.r;
    const cyl = has.includes("cyl"), cone = has.includes("cone"), hemis = has.filter(k => k.startsWith("hemi")).length;
    let hc = cyl ? +v.hc : 0, hk = cone ? +v.hk : 0;
    needs(L, r);
    /* a total height is shared out between the parts */
    let fromTotal = null;
    if (v.total > 0) {
      const rest = v.total - hemis * r;
      if (cyl && v.miss === "hc") { hc = rest - hk; fromTotal = "cyl"; }
      else if (cone && v.miss === "hk") { hk = rest - hc; fromTotal = "cone"; }
      else if (!near(rest, hc + hk, 1e-4)) L.wrong(T`The total height does not agree with the heights of the parts.`);
      if (!(rest > 0) || (fromTotal && !((fromTotal === "cyl" ? hc : hk) > 0))) L.wrong(T`The total height is too small for these parts.`);
    }
    if (cyl) needs(L, hc); if (cone) needs(L, hk);
    const slant = cone ? Math.hypot(r, hk) : 0;
    const P = piFor(v, r, hc, hk, slant), pi = P.v, p = P.text, R = num(r);
    const big = Math.max(r * 2, hc + hk + hemis * r), s = 4.4 / big;
    const lab = {}, ids = [];
    let y = 0;
    if (has.includes("hemi")) { const f = solid(L, "H", "hemisphere", { r }, { s, bowl: true, label: { r: u(r) } }); ids.push(...f.ids); y = r * s; }
    if (cyl) { const f = solid(L, "C", "cylinder", { r, h: hc }, { s, y, label: { h: u(hc) }, open: has.includes("hemi") }); ids.push(...f.ids); y += hc * s; }
    if (cone) { const f = solid(L, "K", "cone", { r, h: hk }, { s, y, label: Object.assign({ h: u(hk) }, has.includes("hemi") ? {} : { r: u(r) }), open: true }); ids.push(...f.ids); y += hk * s; }
    if (has.includes("hemi2")) { const f = solid(L, "J", "hemisphere", { r }, { s, y, label: {} }); ids.push(...f.ids); }
    const want = v.find === "all" ? ["volume", "area"] : [v.find];
    const facts = [`r = ${u(r)}`];
    if (cyl && fromTotal !== "cyl") facts.push(`${T`height of the cylinder`} = ${u(hc)}`);
    if (cone && fromTotal !== "cone") facts.push(`${T`height of the cone`} = ${u(hk)}`);
    if (v.total > 0) facts.push(`${T`total height`} = ${u(+v.total)}`);
    const title = I.t(JOINED.find(j => j[0] === kind)[1]);
    L.question = [`${title}: ${facts.join(", ")}.`, `${T`Find`}: ${want.map(k => k === "volume" ? T`volume` : T`outer surface area`).join(", ")}.`, `π = ${p}`];
    L.chips = [T`Add the parts`];
    read(L, [...facts, `π = ${p}`], T`All the parts have the same radius.`, ids);
    if (fromTotal) step(L, T`Find the missing height`, [`${fromTotal === "cyl" ? T`height of the cylinder` : T`height of the cone`} = ${num(+v.total)} − ${hemis ? num(hemis * r) : num(fromTotal === "cyl" ? hk : hc)}${hemis && (fromTotal === "cyl" ? hk : hc) ? " − " + num(fromTotal === "cyl" ? hk : hc) : ""}`, `= ${u(fromTotal === "cyl" ? hc : hk)}`], T`A hemisphere is as tall as its radius.`, ids, { key: true });
    if (cone && want.includes("area")) step(L, T`Find the slant height`, [`l = √(r² + h²) = √(${R}² + ${num(hk)}²)`, `l ${eq(slant)} cm`], T`This is the theorem of Pythagoras.`, ids);
    if (want.includes("volume")) {
      const parts = [], values = [];
      if (cyl) { const x = pi * r * r * hc; parts.push(`${T`cylinder`}: ${p} × ${R}² × ${num(hc)} ${eq(x)}`); values.push(x); }
      if (cone) { const x = pi * r * r * hk / 3; parts.push(`${T`cone`}: 1/3 × ${p} × ${R}² × ${num(hk)} ${eq(x)}`); values.push(x); }
      if (hemis) { const x = hemis * 2 * pi * r ** 3 / 3; parts.push(`${T`hemisphere`}: ${hemis > 1 ? "2 × " : ""}2/3 × ${p} × ${R}³ ${eq(x)}`); values.push(x); }
      const sum = values.reduce((a, b) => a + b, 0);
      step(L, T`Volume`, [...parts, `${T`total`} ${eq(sum)} cm³`], T`The volume is the sum of the volumes of the parts.`, ids, { key: true });
      L.answers.push(`${T`Volume`} ${eq(sum)} cm³`);
    }
    if (want.includes("area")) {
      const parts = [], values = [];
      if (cyl) { const x = 2 * pi * r * hc; parts.push(`${T`cylinder`}: 2 × ${p} × ${R} × ${num(hc)} ${eq(x)}`); values.push(x); }
      if (cone) { const x = pi * r * slant; parts.push(`${T`cone`}: ${p} × ${R} × ${num(slant)} ${eq(x)}`); values.push(x); }
      if (hemis) { const x = hemis * 2 * pi * r * r; parts.push(`${T`hemisphere`}: ${hemis > 1 ? "2 × " : ""}2 × ${p} × ${R}² ${eq(x)}`); values.push(x); }
      /* an open end of the cylinder that is not covered is a flat face */
      const flat = kind === "tent" ? 0 : kind === "cyl-hemi" ? 1 : 0;
      if (flat) { const x = pi * r * r; parts.push(`${T`flat end`}: ${p} × ${R}² ${eq(x)}`); values.push(x); }
      const sum = values.reduce((a, b) => a + b, 0);
      step(L, T`Outer surface area`, [...parts, `${T`total`} ${eq(sum)} cm²`], kind === "tent" ? T`The floor is not counted, only the cloth or sheet outside.` : T`Only the surfaces that can be touched from outside are counted.`, ids, { key: true });
      const times = sum / pi, inPi = v.pi !== "3.14" && v.pi !== "22/7" && exact2(times) ? `${num(times)}π cm² = ` : "";
      L.answers.push(`${T`Outer surface area`} ${inPi ? "= " + inPi + num(sum) : eq(sum)} cm²`);
    }
    done(L);
  }
});

/* ---------- sector and arc ---------- */
const HAVE = [["r,t", T`Radius and angle`], ["r,l", T`Radius and arc length`], ["r,A", T`Radius and sector area`], ["t,l", T`Angle and arc length`], ["t,A", T`Angle and sector area`], ["l,A", T`Arc length and sector area`]];
const has_ = (v, k) => v.have.split(",").includes(k);
def({
  id: "men-sector", chapter, name: T`Sector of a circle and length of arc`,
  fields: [
    S("have", T`Known`, "r,t", HAVE),
    F("r", T`Radius (cm)`, 10, { show: v => has_(v, "r") }),
    F("t", T`Angle of the arc (degrees)`, 54, { max: 360, show: v => has_(v, "t") }),
    F("l", T`Length of the arc (cm)`, 44, { show: v => has_(v, "l") }),
    F("A", T`Area of the sector (cm²)`, 154, { show: v => has_(v, "A") }),
    S("find", T`Find`, "all", [["all", T`Everything`], ["area", T`Area of the sector`], ["arc", T`Length of the arc`], ["angle", T`The angle`], ["radius", T`The radius`], ["perimeter", T`Perimeter of the sector`], ["major", T`Area of the major sector`], ["circle", T`Area of the circle`]]),
    PI()
  ],
  build(L, v) {
    const have = v.have.split(","), known = Object.fromEntries(have.map(k => [k, +v[k]]));
    needs(L, ...Object.values(known));
    const P = piFor(v, known.r || 0, known.l || 0), pi = P.v, p = P.text;
    let { r, t, l, A } = known;
    /* "the area is 15π" is kept as 15π in the working, so that π cancels */
    const inArea = v.withPi && have.includes("A") && exact2(A / pi);
    const areaText = x => inArea ? `${num(A / pi)}π` : num(x), pa = inArea ? "π" : p;
    const lines = [];
    if (t > 360) L.wrong(T`The angle of an arc cannot be more than 360°.`);
    const key = v.have;
    if (key === "t,l") { r = l * 360 / (t * 2 * pi); lines.push([T`Find the radius`, [`l = θ/360 × 2πr`, `${num(l)} = ${num(t)}/360 × 2 × ${p} × r`, `r ${K.m.exact4(r) ? "=" : "≈"} ${K.m.fine(r)} cm`]]); }
    if (key === "t,A") { const sq = A * 360 / (t * pi); r = Math.sqrt(sq); lines.push([T`Find the radius`, [`A = θ/360 × πr²`, `${areaText(A)} = ${num(t)}/360 × ${pa} × r²`, `r² ${eq(sq)}`, `r ${K.m.exact4(r) ? "=" : "≈"} ${K.m.fine(r)} cm`]]); }
    if (key === "l,A") { r = 2 * A / l; lines.push([T`Find the radius`, [`A = l × r/2`, `${areaText(A)} = ${num(l)} × r/2`, `r ${K.m.exact4(r) ? "=" : "≈"} ${K.m.fine(r)} cm`]]); }
    if (key === "r,l") { t = l * 360 / (2 * pi * r); A = l * r / 2; }
    if (key === "r,A") { l = 2 * A / r; t = A * 360 / (pi * r * r); }
    needs(L, r);
    if (t === undefined) t = l !== undefined ? l * 360 / (2 * pi * r) : A * 360 / (pi * r * r);
    if (t > 360 + 1e-6) L.wrong(T`The arc would be longer than the whole circle. Check the question.`);
    const l0 = l === undefined ? t / 360 * 2 * pi * r : l, A0 = A === undefined ? t / 360 * pi * r * r : A;
    let want = String(v.find || "all").split(",");
    if (want.includes("all")) want = ["radius", "angle", "arc", "area", "perimeter"].filter(k => !(k === "radius" && have.includes("r")) && !(k === "angle" && have.includes("t")) && !(k === "arc" && have.includes("l")) && !(k === "area" && have.includes("A")));
    /* the figure: the circle, its two radii and the arc between them */
    const R = 2.6, O = [0, 0], from = 90 - Math.min(t, 359) / 2, to = from + Math.min(t, 359);
    const a = polar(O, R, from), b = polar(O, R, to), top = polar(O, R, 90);
    L.circle("c", O, R, { c: "helper" }); L.sector("sec", O, R, from, to, { c: "gold" });
    L.arc("arc", O, R, from, to, { c: "coral", wide: true });
    L.seg("OA", O, a, { c: "mint" }); L.seg("OB", O, b, { c: "mint" });
    L.pt("O", O); L.pt("A", a); L.pt("B", b);
    if (t < 300) L.ang("aO", O, a, b, have.includes("t") ? `${num(t)}°` : "?", { c: "violet", radius: 0.55 });
    else L.txt("aO", [0, -0.7], have.includes("t") ? `θ = ${num(t)}°` : "θ = ?", { c: "violet" });
    L.len("lr", O, a, have.includes("r") ? u(r) : "r = ?", { c: "mint", side: 1 });
    L.txt("larc", [top[0], top[1] + 0.42], have.includes("l") ? `${num(l)} cm` : "l = ?", { c: "coral" });
    const facts = [have.includes("r") && `r = ${u(r)}`, have.includes("t") && `θ = ${num(t)}°`, have.includes("l") && `${T`length of arc`} = ${u(l)}`, have.includes("A") && `${T`area of sector`} = ${areaText(A)} cm²`].filter(Boolean);
    const names = { radius: T`radius`, angle: T`angle of the arc`, arc: T`length of the arc`, area: T`area of the sector`, perimeter: T`perimeter of the sector`, major: T`area of the major sector`, circle: T`area of the circle` };
    L.question = [`${T`Sector of a circle`}: ${facts.join(", ")}.`, `${T`Find`}: ${want.map(k => names[k]).join(", ")}.`, `π = ${p}`];
    L.chips = [T`Sector of a circle`];
    read(L, [...facts, `π = ${p}`], T`θ is the angle at the centre, the measure of the arc.`, ["OA", "OB", "arc"]);
    for (const [title, m] of lines) step(L, title, m, T`Use the formula which has the radius in it.`, ["OA", "lr"], { key: true });
    const needT = want.some(k => k === "angle") || (!have.includes("t") && want.some(k => k === "major"));
    if (!have.includes("t") && needT) {
      const m = have.includes("A") && !have.includes("l") ? [`A = θ/360 × πr²`, `${areaText(A0)} = θ/360 × ${pa} × ${K.m.fine(r)}²`, `θ ${eq(t)}°`] : [`l = θ/360 × 2πr`, `${num(l0)} = θ/360 × 2 × ${p} × ${K.m.fine(r)}`, `θ ${eq(t)}°`];
      step(L, T`Find the angle`, m, T`The arc is the same part of the circle as θ is of 360°.`, ["aO", "arc"], { key: true });
    }
    if (!have.includes("l") && want.some(k => k === "arc" || k === "perimeter")) {
      const m = have.includes("A") && have.includes("r") ? [`A = l × r/2`, `${areaText(A0)} = l × ${K.m.fine(r)}/2`, inArea && exact2(l0 / pi) ? `l = ${num(l0 / pi)}π ${eq(l0)} cm` : `l ${eq(l0)} cm`] : [`l = θ/360 × 2πr`, `l = ${num(t)}/360 × 2 × ${p} × ${K.m.fine(r)}`, `l ${eq(l0)} cm`];
      step(L, T`Length of the arc`, m, T`The arc is θ/360 of the circumference.`, ["arc"], { key: true });
    }
    if (!have.includes("A") && want.some(k => k === "area" || k === "major")) {
      const m = have.includes("l") && !have.includes("t") ? [`A = l × r/2`, `A = ${num(l0)} × ${K.m.fine(r)}/2`, `A ${eq(A0)} cm²`] : [`A = θ/360 × πr²`, `A = ${num(t)}/360 × ${p} × ${K.m.fine(r)}²`, `A ${eq(A0)} cm²`];
      step(L, T`Area of the sector`, m, T`The sector is θ/360 of the circle.`, ["sec", "OA", "OB"], { key: true });
    }
    const whole = pi * r * r;
    if (want.includes("circle") || want.includes("major")) step(L, T`Area of the circle`, [`πr² = ${p} × ${K.m.fine(r)}²`, `${eq(whole)} cm²`], T`This is the whole circle.`, ["c"]);
    if (want.includes("major")) step(L, T`Area of the major sector`, [`${num(whole)} − ${num(A0)}`, `${eq(whole - A0)} cm²`], T`Take the minor sector away from the circle.`, ["c"], { key: true });
    if (want.includes("perimeter")) step(L, T`Perimeter of the sector`, [`${T`Perimeter`} = l + 2r`, `= ${num(l0)} + 2 × ${num(r)}`, `${eq(l0 + 2 * r)} cm`], T`The boundary is the arc and the two radii.`, ["arc", "OA", "OB"], { key: true });
    const out = { radius: [r, "cm"], angle: [t, "°"], arc: [l0, "cm"], area: [A0, "cm²"], perimeter: [l0 + 2 * r, "cm"], major: [whole - A0, "cm²"], circle: [whole, "cm²"] };
    for (const k of want) {
      const [x, unit] = out[k], times = x / pi;
      /* when the sector's area came with π, the arc is left with π too, as the textbook does */
      const inPi = k === "arc" && v.withPi && exact2(times) ? `${num(times)}π cm ` : "";
      L.answers.push(`${cap(names[k])} ${inPi ? "= " + inPi : ""}${eq(x)}${unit === "°" ? "°" : " " + unit}`);
    }
    done(L);
    L.check("sector", t / 360 * pi * r * r, A0, 1e-6); L.check("arc", t / 360 * 2 * pi * r, l0, 1e-6);
  }
});

/* ---------- segment ---------- */
const SIN = { 30: [0.5, "1/2"], 45: [Math.SQRT1_2, "√2/2"], 60: [Math.sqrt(3) / 2, "√3/2"], 90: [1, "1"], 120: [Math.sqrt(3) / 2, "√3/2"], 135: [Math.SQRT1_2, "√2/2"], 150: [0.5, "1/2"] };
def({
  id: "men-segment", chapter, name: T`Area of a segment of a circle`,
  fields: [
    F("r", T`Radius (cm)`, 14), S("t", T`Angle of the arc`, "90", Object.keys(SIN).map(k => [k, k + "°"])),
    S("find", T`Find`, "minor", [["minor", T`The minor segment`], ["major", T`The major segment`], ["both", T`Both segments`]]), PI()
  ],
  build(L, v) {
    const r = +v.r, t = +v.t;
    needs(L, r);
    if (!SIN[t]) L.cannot(T`The angle must be one whose sine is in the textbook: 30°, 45°, 60°, 90°, 120°, 135° or 150°.`);
    const P = piFor(v, r), pi = P.v, p = P.text;
    const [exact, sinText] = SIN[t], root = sinText.includes("√3") ? 3 : sinText.includes("√2") ? 2 : 0;
    /* the books' values of √3 and √2 */
    const s = root ? K.m.BOOK[root] / 2 : exact;
    const sector = t / 360 * pi * r * r, tri = r * r * s / 2, minor = sector - tri, whole = pi * r * r;
    const rText = v.text && v.text.r, rs = rText ? `(${rText})²` : `${num(r)}²`;
    const R = 2.6, O = [0, 0], from = 90 - t / 2, to = 90 + t / 2, a = polar(O, R, from), b = polar(O, R, to), mid = polar(O, R, 90);
    L.circle("c", O, R, { c: "helper" });
    L.region("seg", [b, a], { c: O, r: R, from: a, to: b }, { c: "gold" });
    L.arc("arc", O, R, from, to, { c: "coral", wide: true });
    L.seg("AB", a, b, { c: "blue" }); L.seg("OA", O, a, { c: "mint" }); L.seg("OB", O, b, { c: "mint" });
    L.pt("O", O); L.pt("A", a); L.pt("B", b);
    L.ang("aO", O, a, b, `${t}°`, { c: "violet", radius: 0.55 });
    L.len("lr", O, a, u(r), { c: "mint", side: 1 });
    const want = v.find === "both" ? ["minor", "major"] : [v.find];
    L.question = [`${T`Circle`}: r = ${u(r)}, ${T`angle of the arc`} = ${t}°.`, `${T`Find`}: ${want.map(k => k === "minor" ? T`area of the minor segment` : T`area of the major segment`).join(", ")}.`, `π = ${p}`];
    L.chips = [T`Segment of a circle`];
    const facts = [rText ? `r = ${rText} cm` : `r = ${u(r)}`, `θ = ${t}°`, `π = ${p}`, ...(root ? [`√${root} = ${K.m.BOOK[root]}`] : [])];
    read(L, facts, T`The segment is the part between the chord AB and the arc.`, ["AB", "arc"]);
    step(L, T`Area of the sector`, [`A = θ/360 × πr²`, `= ${t}/360 × ${p} × ${rs}`, `${eq(sector)} cm²`], T`First take the whole sector O-AB.`, ["OA", "OB", "arc"]);
    step(L, T`Area of the triangle`, [`A(ΔOAB) = 1/2 × r² × sin θ`, `= 1/2 × ${rs} × ${root ? long(s) : sinText}`, `${eq(tri)} cm²`], T`The triangle between the two radii is inside the sector.`, ["OA", "OB", "AB"]);
    step(L, T`Area of the minor segment`, [`${T`sector`} − ${T`triangle`}`, `= ${num(sector)} − ${num(tri)}`, `${eq(minor)} cm²`], T`Take the triangle away from the sector.`, ["seg", "AB", "arc"], { key: true });
    if (want.includes("minor")) L.answers.push(`${T`Area of the minor segment`} ${eq(minor)} cm²`);
    if (want.includes("major")) {
      step(L, T`Area of the major segment`, [`πr² − ${T`minor segment`}`, `= ${num(whole)} − ${num(minor)}`, `${eq(whole - minor)} cm²`], T`The two segments together make the circle.`, ["c"], { key: true });
      L.answers.push(`${T`Area of the major segment`} ${eq(whole - minor)} cm²`);
    }
    done(L);
    L.check("segment", sector - minor, tri, 1e-6);
  }
});
/* the word problems draw their solids the same way */
K.solid = solid; K.sized = sized;
})(this);
