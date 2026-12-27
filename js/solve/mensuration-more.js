/* Mensuration, the further kinds: hollow solids, several spheres melted into one, a wire drawn from a
   solid, ratios when lengths change, and a sector whose perimeter is given. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const K = node ? require("./core.js") : g.Solve, T = (node ? require("../i18n.js") : g.I18N).T;
const { def, F, S, PI } = K;
const { num, sg, near, gcd, round, exact4, long, frac } = K.m;
const { polar } = K.v;
const chapter = "mensuration";

const read = (L, m, w, hot) => L.beat({ kind: "given", title: T`Read the question`, m, w, hot: hot || [] });
const step = (L, title, m, w, hot, key) => L.beat({ title, m, w, hot: hot || [], ...(key ? { key: true } : {}) });
const done = L => L.beat({ kind: "answer", head: T`Answer`, title: T`Answers`, m: [...L.answers], key: true, w: T`These are the final answers.` });
const eq = x => `${sg(x)} ${num(x)}`;
const piOf = v => v.pi === "3.14" ? { v: 3.14, text: "3.14" } : { v: 22 / 7, text: "22/7" };
const positive = (L, ...list) => { if (list.some(x => !(x > 0))) L.cannot(T`This question cannot be solved with these values.`); };
const FLAT = 0.3;

/* ---------- hollow cylinder and hollow sphere ---------- */
def({
  id: "men-hollow", chapter, name: T`Hollow cylinder or hollow sphere`,
  fields: [
    S("shape", T`Shape`, "cylinder", [["cylinder", T`Hollow cylinder (pipe)`], ["sphere", T`Hollow sphere`]]),
    F("R", T`Outer radius (cm)`, 6), F("r", T`Inner radius (cm)`, 5),
    F("h", T`Length or height (cm)`, 14, { show: v => v.shape === "cylinder" }),
    S("find", T`Find`, "volume", [["volume", T`Volume of the material`], ["tsa", T`Total surface area`], ["both", T`Both`]]),
    PI()
  ],
  build(L, v) {
    const R = +v.R, r = +v.r, h = +v.h, cyl = v.shape !== "sphere", P = piOf(v), pi = P.v, p = P.text;
    positive(L, R, r, cyl ? h : 1);
    if (r >= R) L.wrong(T`The inner radius must be smaller than the outer radius.`);
    const find = v.find || "volume", s = 2.4 / Math.max(R, cyl ? h / 2 : R), a = R * s, b = r * s, H = cyl ? h * s : 0;
    if (cyl) {
      L.ellipse("ob", [0, 0], a, a * FLAT, { back: true, c: "blue" }); L.ellipse("ot", [0, H], a, a * FLAT, { c: "blue" });
      L.ellipse("it", [0, H], b, b * FLAT, { c: "coral" }); L.ellipse("ib", [0, 0], b, b * FLAT, { back: true, c: "coral" });
      L.seg("s1", [-a, 0], [-a, H], { c: "blue" }); L.seg("s2", [a, 0], [a, H], { c: "blue" });
      L.seg("i1", [-b, 0], [-b, H], { c: "coral", dash: true }); L.seg("i2", [b, 0], [b, H], { c: "coral", dash: true });
      L.len("lh", [a, 0], [a, H], `${num(h)} cm`, { c: "gold", side: 1 });
      L.seg("rr", [0, H], [-a, H], { c: "mint" }); L.seg("ri", [0, H], [b, H], { c: "coral" });
      L.len("lR", [-a, H], [0, H], `R = ${num(R)}`, { c: "mint", side: 1 }); L.len("lr", [0, H], [b, H], `r = ${num(r)}`, { c: "coral", side: -1 });
    } else {
      L.circle("o", [0, 0], a, { c: "blue" }); L.circle("i", [0, 0], b, { c: "coral" });
      L.seg("rr", [0, 0], [-a, 0], { c: "mint" }); L.seg("ri", [0, 0], [b * 0.6, b * 0.8], { c: "coral" }); L.pt("O", [0, 0]);
      L.len("lR", [-a, 0], [0, 0], `R = ${num(R)}`, { c: "mint", side: -1 }); L.len("lr", [0, 0], [b * 0.6, b * 0.8], `r = ${num(r)}`, { c: "coral", side: 1 });
    }
    const name = cyl ? T`hollow cylinder` : T`hollow sphere`, facts = [`R = ${num(R)} cm`, `r = ${num(r)} cm`].concat(cyl ? [`h = ${num(h)} cm`] : []);
    L.question = [`${name}: ${facts.join(", ")}.`, `${T`Find`}: ${find === "volume" ? T`volume of the material` : find === "tsa" ? T`total surface area` : T`volume of the material and total surface area`}.`, `π = ${p}`];
    L.chips = [name];
    read(L, [...facts, `π = ${p}`], T`R is the outer radius and r is the inner radius.`, ["rr", "ri"]);
    if (find !== "tsa") {
      const V = cyl ? pi * (R * R - r * r) * h : 4 / 3 * pi * (R ** 3 - r ** 3);
      step(L, T`Volume of the material`, cyl ? [`V = πR²h − πr²h = π(R² − r²)h`, `= ${p} × (${num(R)}² − ${num(r)}²) × ${num(h)}`, `= ${p} × ${num(R * R - r * r)} × ${num(h)}`, `V ${eq(V)} cm³`] : [`V = 4/3 π(R³ − r³)`, `= 4/3 × ${p} × (${num(R)}³ − ${num(r)}³)`, `= 4/3 × ${p} × ${num(R ** 3 - r ** 3)}`, `V ${eq(V)} cm³`], T`Take the inner space away from the outer solid.`, ["rr", "ri"], true);
      L.answers.push(`${T`Volume of the material`} ${eq(V)} cm³`);
      L.check("volume", cyl ? pi * R * R * h - pi * r * r * h : 4 / 3 * pi * R ** 3 - 4 / 3 * pi * r ** 3, V, 1e-6);
    }
    if (find !== "volume") {
      const A = cyl ? 2 * pi * (R + r) * h + 2 * pi * (R * R - r * r) : 4 * pi * (R * R + r * r);
      step(L, T`Total surface area`, cyl ? [`= 2πRh + 2πrh + 2π(R² − r²)`, `= 2 × ${p} × (${num(R)} + ${num(r)}) × ${num(h)} + 2 × ${p} × ${num(R * R - r * r)}`, `${eq(A)} cm²`] : [`= 4πR² + 4πr²`, `= 4 × ${p} × (${num(R * R)} + ${num(r * r)})`, `${eq(A)} cm²`], cyl ? T`The outer curved surface, the inner curved surface and the two rings.` : T`The outer surface and the inner surface.`, cyl ? ["s1", "s2", "rr", "ri"] : ["o", "i"], true);
      L.answers.push(`${T`Total surface area`} ${eq(A)} cm²`);
      L.check("area", cyl ? 2 * pi * R * h + 2 * pi * r * h + 2 * (pi * R * R - pi * r * r) : 4 * pi * R * R + 4 * pi * r * r, A, 1e-6);
    }
    done(L);
  }
});

/* ---------- several spheres melted into one ---------- */
def({
  id: "men-spheres", chapter, name: T`Spheres melted into one sphere`,
  fields: [F("a", T`1st radius (cm)`, 6), F("b", T`2nd radius (cm)`, 8), F("c", T`3rd radius (cm, 0 if none)`, 10, { zero: true }), F("d", T`4th radius (cm, 0 if none)`, 0, { zero: true })],
  build(L, v) {
    const list = [+v.a, +v.b, +v.c || 0, +v.d || 0].filter(x => x !== 0);
    positive(L, list.length - 1, ...list);
    const sum = list.reduce((x, r) => x + r ** 3, 0), R = Math.cbrt(sum), exact = near(Math.round(R * 1000) / 1000, R, 1e-9);
    const s = 1.1 / R;
    let x = 0;
    list.forEach((r, i) => {
      const a = r * s; x += a;
      L.circle("s" + i, [x, a], a, { c: "blue" }); L.ellipse("e" + i, [x, a], a, a * FLAT, { back: true, c: "helper" });
      L.txt("t" + i, [x, -0.25], `r = ${num(r)}`, { c: "mint" }); x += a + 0.25;
    });
    const big = R * s, at = [(x - 0.25) / 2, -big - 0.9];
    L.circle("R", at, big, { c: "gold" }); L.ellipse("Re", at, big, big * FLAT, { back: true, c: "helper" });
    L.txt("tR", [at[0], at[1] - big - 0.25], "R = ?", { c: "gold" });
    const facts = list.map((r, i) => `r${"₁₂₃₄"[i]} = ${num(r)} cm`);
    L.question = [T`Solid spheres with radii ${list.map(r => num(r) + " cm").join(", ")} are melted to make one solid sphere.`, T`Find its radius.`];
    L.chips = [T`Volume of a sphere`];
    read(L, facts, T`Melting changes the shape, not the volume.`, list.map((r, i) => "s" + i));
    step(L, T`The volumes are equal`, [`4/3 πR³ = ${list.map((r, i) => `4/3 πr${"₁₂₃₄"[i]}³`).join(" + ")}`, `R³ = ${list.map(r => num(r) + "³").join(" + ")}`], T`4/3 π is in every term, so it cancels.`, ["R"], true);
    step(L, T`Work out R`, [`R³ = ${list.map(r => num(r ** 3)).join(" + ")} = ${num(sum)}`, exact ? `R = ${num(R)} cm` : `R = ∛${num(sum)} ≈ ${num(R)} cm`], T`Take the cube root.`, ["R"], true);
    L.answers.push(`R ${exact ? "=" : "≈"} ${num(R)} cm`);
    done(L);
    L.check("volume", R ** 3, sum, 1e-6 * Math.max(1, sum));
  }
});

/* ---------- a wire drawn from a solid ---------- */
def({
  id: "men-wire", chapter, name: T`A wire drawn from a melted solid`,
  fields: [
    S("shape", T`Melted solid`, "sphere", [["sphere", T`Sphere`], ["cylinder", T`Cylinder`]]),
    F("r", T`Radius of the solid (cm)`, 9), F("h", T`Height of the cylinder (cm)`, 10, { show: v => v.shape === "cylinder" }),
    F("d", T`Diameter of the wire (cm)`, 0.4)
  ],
  build(L, v) {
    const r = +v.r, h = +v.h, d = +v.d, sphere = v.shape !== "cylinder", w = d / 2;
    positive(L, r, d, sphere ? 1 : h);
    const len = sphere ? 4 / 3 * r ** 3 / (w * w) : r * r * h / (w * w);
    if (w >= r) L.wrong(T`The wire must be thinner than the solid.`);
    if (sphere) { L.circle("s", [0, 1.4], 1.2, { c: "blue" }); L.ellipse("se", [0, 1.4], 1.2, 1.2 * FLAT, { back: true, c: "helper" }); L.seg("sr", [0, 1.4], [1.2, 1.4], { c: "mint" }); }
    else { L.ellipse("sb", [0, 0.4], 1.1, 1.1 * FLAT, { back: true, c: "blue" }); L.ellipse("st", [0, 2.4], 1.1, 1.1 * FLAT, { c: "blue" }); L.seg("s1", [-1.1, 0.4], [-1.1, 2.4], { c: "blue" }); L.seg("s2", [1.1, 0.4], [1.1, 2.4], { c: "blue" }); L.seg("sr", [0, 2.4], [1.1, 2.4], { c: "mint" }); }
    L.txt("t1", [0, 3.1], `r = ${num(r)} cm` + (sphere ? "" : `, h = ${num(h)} cm`), { c: "mint" });
    L.seg("w1", [-2.6, -1], [2.6, -1], { c: "gold" }); L.seg("w2", [-2.6, -1.25], [2.6, -1.25], { c: "gold" });
    L.ellipse("we", [2.6, -1.125], 0.06, 0.125, { c: "gold" });
    L.txt("t2", [0, -0.6], T`wire`+ `, d = ${num(d)} cm`, { c: "gold" }); L.txt("t3", [0, -1.7], "l = ?", { c: "coral" });
    const solidName = sphere ? T`sphere` : T`cylinder`;
    L.question = [sphere ? T`A metal sphere of radius ${num(r)} cm is melted and drawn into a wire of diameter ${num(d)} cm.` : T`A metal cylinder of radius ${num(r)} cm and height ${num(h)} cm is melted and drawn into a wire of diameter ${num(d)} cm.`, T`Find the length of the wire.`];
    L.chips = [T`Volume of a cylinder`];
    read(L, [`${solidName}: r = ${num(r)} cm` + (sphere ? "" : `, h = ${num(h)} cm`), `${T`radius of the wire`} = ${num(d)} ÷ 2 = ${num(w)} cm`], T`A wire is a long thin cylinder.`, ["w1", "w2"]);
    step(L, T`The volumes are equal`, [sphere ? `π × ${num(w)}² × l = 4/3 × π × ${num(r)}³` : `π × ${num(w)}² × l = π × ${num(r)}² × ${num(h)}`, `${long(w * w)} × l = ${num(sphere ? 4 / 3 * r ** 3 : r * r * h)}`], T`π is on both sides, so it cancels.`, ["w1", "w2"], true);
    step(L, T`Length of the wire`, [`l ${eq(len)} cm`, `l ${sg(len / 100)} ${num(len / 100)} m`], T`100 cm make 1 m.`, ["w1", "w2"], true);
    L.answers.push(`${T`Length of the wire`} ${eq(len)} cm = ${num(len / 100)} m`);
    done(L);
    L.check("volume", Math.PI * w * w * len, sphere ? 4 / 3 * Math.PI * r ** 3 : Math.PI * r * r * h, 1e-6 * len);
  }
});

/* ---------- what happens to area and volume when lengths change ---------- */
const lowest = (a, b) => { let k = 1; while (k < 1e4 && !(near(a * k, Math.round(a * k), 1e-9) && near(b * k, Math.round(b * k), 1e-9))) k *= 10; const x = Math.round(a * k), y = Math.round(b * k), d = gcd(x, y) || 1; return [x / d, y / d]; };
def({
  id: "men-ratio", chapter, name: T`Ratios of areas and volumes`,
  fields: [
    S("shape", T`Solids`, "sphere", [["sphere", T`Two spheres`], ["cube", T`Two cubes`], ["conecyl", T`Cone and cylinder with the same radius and height`]]),
    S("how", T`Given`, "ratio", [["ratio", T`Ratio of the lengths`], ["times", T`One length is multiplied`]], { show: v => v.shape !== "conecyl" }),
    F("a", T`First part of the ratio`, 2, { show: v => v.shape !== "conecyl" && v.how === "ratio" }), F("b", T`Second part of the ratio`, 3, { show: v => v.shape !== "conecyl" && v.how === "ratio" }),
    F("k", T`Multiplied by`, 2, { show: v => v.shape !== "conecyl" && v.how === "times" }),
    S("find", T`Find`, "both", [["volume", T`Volumes`], ["area", T`Surface areas`], ["both", T`Both`]], { show: v => v.shape !== "conecyl" })
  ],
  build(L, v) {
    if (v.shape === "conecyl") {
      for (const [x, cone] of [[-1.7, true], [1.7, false]]) {
        L.ellipse(x + "b", [x, 0], 1, FLAT, { back: true, c: "blue" });
        if (cone) { L.seg("c1", [x - 1, 0], [x, 2.4], { c: "blue" }); L.seg("c2", [x + 1, 0], [x, 2.4], { c: "blue" }); }
        else { L.ellipse("yt", [x, 2.4], 1, FLAT, { c: "blue" }); L.seg("y1", [x - 1, 0], [x - 1, 2.4], { c: "blue" }); L.seg("y2", [x + 1, 0], [x + 1, 2.4], { c: "blue" }); }
      }
      L.question = [T`A cone and a cylinder have the same radius and the same height.`, T`Find the ratio of their volumes.`];
      L.chips = [T`Volume of a cone`, T`Volume of a cylinder`];
      read(L, [T`radius r, height h for both`], T`Only the shapes differ.`);
      step(L, T`Write both volumes`, [`V(${T`cone`}) = 1/3 πr²h`, `V(${T`cylinder`}) = πr²h`], T`Use the two formulas.`, [], true);
      /* in the order the question names them */
      const line = v.turned ? `V(${T`cylinder`}) : V(${T`cone`}) = 1 : 1/3 = 3 : 1` : `V(${T`cone`}) : V(${T`cylinder`}) = 1/3 : 1 = 1 : 3`;
      step(L, T`Take the ratio`, line, T`πr²h cancels.`, [], true);
      L.answers.push(line.replace(/ = 1 : 1\/3| = 1\/3 : 1/, ""));
      done(L);
      L.check("ratio", (1 / 3) / 1, 1 / 3);
      return;
    }
    const times = v.how === "times", a = times ? 1 : +v.a, b = times ? +v.k : +v.b, sphere = v.shape !== "cube", sym = sphere ? "r" : "a";
    positive(L, a, b);
    if (a > 100 || b > 100) L.cannot(T`Use numbers up to 100.`);
    const [x, y] = lowest(a, b), big = Math.max(x, y), s = x / big * 1.2, t = y / big * 1.2;
    const draw = (id, at, size, c) => { if (sphere) { L.circle(id, [at, size], size, { c }); L.ellipse(id + "e", [at, size], size, size * FLAT, { back: true, c: "helper" }); } else { const e = size * 1.6; L.poly(id, [[at - e / 2, 0], [at + e / 2, 0], [at + e / 2, e], [at - e / 2, e]], { c }); } };
    draw("A", -1.6, s, "blue"); draw("B", 1.6, t, "gold");
    L.txt("ta", [-1.6, -0.3], `${sym}₁ = ${num(x)}k`, { c: "mint" }); L.txt("tb", [1.6, -0.3], `${sym}₂ = ${num(y)}k`, { c: "gold" });
    const name = sphere ? T`spheres` : T`cubes`, find = v.find || "both";
    L.question = [times ? (sphere ? T`The radius of a sphere is multiplied by ${num(b)}.` : T`The side of a cube is multiplied by ${num(b)}.`) : (sphere ? T`The radii of two spheres are in the ratio ${num(a)} : ${num(b)}.` : T`The sides of two cubes are in the ratio ${num(a)} : ${num(b)}.`), times ? T`What happens to its surface area and volume?` : T`Find the ratio of their surface areas and volumes.`];
    L.chips = [name];
    read(L, [`${sym}₁ : ${sym}₂ = ${num(x)} : ${num(y)}`], times ? T`Compare the new solid with the old one.` : T`Call the lengths by the same letter k.`);
    if (find !== "volume") {
      step(L, T`Surface areas`, [sphere ? `A₁/A₂ = 4πr₁² / 4πr₂² = (r₁/r₂)²` : `A₁/A₂ = 6a₁² / 6a₂² = (a₁/a₂)²`, `= (${num(x)}/${num(y)})² = ${num(x * x)}/${num(y * y)}`], T`Area goes by the square of the length.`, ["A", "B"], true);
      L.answers.push(times ? T`The surface area becomes ${num(b * b)} times.` : T`Ratio of the surface areas` + ` = ${x * x} : ${y * y}`);
    }
    if (find !== "area") {
      step(L, T`Volumes`, [sphere ? `V₁/V₂ = (4/3 πr₁³) / (4/3 πr₂³) = (r₁/r₂)³` : `V₁/V₂ = a₁³/a₂³ = (a₁/a₂)³`, `= (${num(x)}/${num(y)})³ = ${num(x ** 3)}/${num(y ** 3)}`], T`Volume goes by the cube of the length.`, ["A", "B"], true);
      L.answers.push(times ? T`The volume becomes ${num(b ** 3)} times.` : T`Ratio of the volumes` + ` = ${x ** 3} : ${y ** 3}`);
    }
    done(L);
    L.check("area", x * x / (y * y), (a / b) ** 2); L.check("volume", x ** 3 / y ** 3, (a / b) ** 3);
  }
});

/* ---------- a sector whose perimeter is given ---------- */
def({
  id: "men-perimeter", chapter, name: T`Sector with a given perimeter`,
  fields: [F("r", T`Radius (cm)`, 5.6), F("P", T`Perimeter of the sector (cm)`, 27.2), S("find", T`Find`, "all", [["all", T`Everything`], ["area", T`Area of the sector`], ["arc", T`Length of the arc`]])],
  build(L, v) {
    const r = +v.r, P = +v.P;
    positive(L, r, P);
    const l = +(P - 2 * r).toFixed(10), A = l * r / 2;
    if (l <= 0) L.wrong(T`The perimeter of a sector is more than two radii.`);
    const t = l / r * 180 / Math.PI;
    if (t >= 360) L.wrong(T`The arc would be longer than the whole circle. Check the question.`);
    const R = 2.6, O = [0, 0], from = 90 - t / 2, to = from + t, a = polar(O, R, from), b = polar(O, R, to);
    L.circle("c", O, R, { c: "helper" }); L.sector("sec", O, R, from, to, { c: "gold" }); L.arc("arc", O, R, from, to, { c: "coral", wide: true });
    L.seg("OA", O, a, { c: "mint" }); L.seg("OB", O, b, { c: "mint" }); L.pt("O", O); L.pt("A", a); L.pt("B", b);
    L.len("lr", O, a, `${num(r)} cm`, { c: "mint", side: 1 }); L.txt("larc", [0, R + 0.4], "l = ?", { c: "coral" });
    L.question = [T`The radius of a sector is ${num(r)} cm and its perimeter is ${num(P)} cm.`, v.find === "arc" ? T`Find the length of the arc.` : v.find === "area" ? T`Find the area of the sector.` : T`Find the length of the arc and the area of the sector.`];
    L.chips = [T`Sector of a circle`];
    read(L, [`r = ${num(r)} cm`, `${T`Perimeter`} = ${num(P)} cm`], T`The perimeter is the arc and the two radii.`, ["arc", "OA", "OB"]);
    step(L, T`Length of the arc`, [`${T`Perimeter`} = l + 2r`, `${num(P)} = l + 2 × ${num(r)}`, `l = ${num(l)} cm`], T`Take the two radii away.`, ["arc"], true);
    if (v.find !== "arc") step(L, T`Area of the sector`, [`A = l × r/2`, `= ${num(l)} × ${num(r)}/2`, `A ${eq(A)} cm²`], T`This formula needs no angle.`, ["sec"], true);
    if (v.find !== "area") L.answers.push(`${T`Length of the arc`} = ${num(l)} cm`);
    if (v.find !== "arc") L.answers.push(`${T`Area of the sector`} ${eq(A)} cm²`);
    done(L);
    L.check("perimeter", l + 2 * r, P); L.check("area", A, l * r / 2);
  }
});

/* ---------- a whole circle from a ratio or from one of its arcs ---------- */
const piWords = k => near(k, 1, 1e-9) ? "π" : `${K.m.fine(k)}π`;
def({
  id: "men-circle", chapter, name: T`Circumference of a circle`,
  fields: [
    S("have", T`Known`, "arc", [["arc", T`An arc and its measure`], ["ratio", T`Ratio of circumference to area`]]),
    F("t", T`Angle of the arc (degrees)`, 160, { max: 360, show: v => v.have === "arc" }), F("l", T`Length of the arc (cm)`, 44, { show: v => v.have === "arc" }),
    F("a", T`Circumference part of the ratio`, 2, { show: v => v.have === "ratio" }), F("b", T`Area part of the ratio`, 7, { show: v => v.have === "ratio" })
  ],
  build(L, v) {
    const ratio = v.have === "ratio";
    positive(L, ...(ratio ? [v.a, v.b] : [v.t, v.l]));
    if (!ratio && v.t > 360) L.wrong(T`The angle of an arc cannot be more than 360°.`);
    const r = ratio ? 2 * v.b / v.a : 0, C = ratio ? 2 * (22 / 7) * r : v.l * 360 / v.t;
    L.circle("c", [0, 0], 2.4, { c: "blue" });
    const t = ratio ? 0 : v.t, from = 90 - Math.min(t, 359) / 2;
    if (!ratio) { L.arc("arc", [0, 0], 2.4, from, from + Math.min(t, 359), { c: "coral", wide: true }); L.txt("tl", [0, 2.9], `${num(v.l)} cm, ${num(t)}°`, { c: "coral" }); }
    L.seg("r", [0, 0], [2.4, 0], { c: "mint" }); L.pt("O", [0, 0]); L.txt("tr", [1.2, -0.35], ratio ? "r = ?" : "r", { c: "mint" }); L.txt("tC", [0, -2.9], "C = ?", { c: "gold" });
    if (ratio) {
      L.question = [T`The circumference and the area of a circle are in the ratio ${num(v.a)} : ${num(v.b)}.`, T`Find its circumference.`];
      L.chips = [T`Circle`];
      read(L, [`${T`circumference`} : ${T`area`} = ${num(v.a)} : ${num(v.b)}`], T`The circumference is 2πr and the area is πr².`, ["c"]);
      step(L, T`Find the radius`, [`2πr / πr² = ${num(v.a)}/${num(v.b)}`, `2/r = ${num(v.a)}/${num(v.b)}`, `r ${exact4(r) ? "=" : "≈"} ${long(r)}`], T`π and one r cancel.`, ["r"], true);
      step(L, T`Circumference`, [`C = 2πr = 2 × π × ${K.m.fine(r)}`, `C = ${piWords(2 * r)} ${sg(C)} ${num(C)}`], T`Put the radius back.`, ["c"], true);
      L.answers.push(`${T`Circumference`} = ${piWords(2 * r)} ${sg(C)} ${num(C)} ${T`units`}`);
    } else {
      L.question = [T`An arc of measure ${num(t)}° of a circle is ${num(v.l)} cm long.`, T`Find the circumference of the circle.`];
      L.chips = [T`Length of an arc`];
      read(L, [`θ = ${num(t)}°, l = ${num(v.l)} cm`], T`The arc is the same part of the circumference as its angle is of 360°.`, ["arc"]);
      step(L, T`Circumference`, [`l = θ/360 × C`, `${num(v.l)} = ${num(t)}/360 × C`, `C = ${num(v.l)} × 360/${num(t)}`, `C ${eq(C)} cm`], T`Undo the fraction.`, ["c"], true);
      L.answers.push(`${T`Circumference`} ${eq(C)} cm`);
    }
    done(L);
    if (ratio) L.check("ratio", 2 / r, v.a / v.b, 1e-9); else L.check("arc", C * v.t / 360, v.l, 1e-9);
  }
});

/* drawings of upright solids: a cylinder or a cone with its foot at (x, y) */
const tube = (L, id, x, y, r, h, o = {}) => { L.ellipse(id + "b", [x, y], r, r * FLAT, { back: true, c: o.c || "blue" }); L.ellipse(id + "t", [x, y + h], r, r * FLAT, { c: o.c || "blue" }); L.seg(id + "1", [x - r, y], [x - r, y + h], { c: o.c || "blue" }); L.seg(id + "2", [x + r, y], [x + r, y + h], { c: o.c || "blue" }); return [id + "1", id + "2", id + "t", id + "b"]; };
const cone = (L, id, x, y, r, h, o = {}) => { L.ellipse(id + "b", [x, y], r, r * FLAT, { back: true, c: o.c || "coral" }); L.seg(id + "1", [x - r, y], [x, y + h], { c: o.c || "coral" }); L.seg(id + "2", [x + r, y], [x, y + h], { c: o.c || "coral" }); return [id + "1", id + "2", id + "b"]; };

/* ---------- a cone and a cylinder of the same base and volume ---------- */
def({
  id: "men-same", chapter, name: T`Cone and cylinder of the same radius and volume`,
  fields: [S("have", T`Known`, "cylinder", [["cylinder", T`Height of the cylinder`], ["cone", T`Height of the cone`]]), F("h", T`Height (cm)`, 5)],
  build(L, v) {
    positive(L, v.h);
    const hc = v.have === "cone" ? v.h / 3 : v.h, hk = v.have === "cone" ? v.h : v.h * 3, s = 3.6 / hk;
    const a = cone(L, "K", -1.4, 0, 0.9, hk * s), b = tube(L, "C", 1.4, 0, 0.9, hc * s);
    L.txt("tk", [-1.4, -0.7], v.have === "cone" ? `h = ${num(hk)} cm` : "h = ?", { c: "coral" }); L.txt("tc", [1.4, -0.7], v.have === "cone" ? "h = ?" : `h = ${num(hc)} cm`, { c: "blue" });
    L.question = [T`A cone is melted and made into a cylinder of the same base radius.`, v.have === "cone" ? T`The height of the cone is ${num(hk)} cm. Find the height of the cylinder.` : T`The height of the cylinder is ${num(hc)} cm. Find the height of the cone.`];
    L.chips = [T`The volume does not change`];
    read(L, [v.have === "cone" ? `${T`height of the cone`} = ${num(hk)} cm` : `${T`height of the cylinder`} = ${num(hc)} cm`], T`Both have the same radius r.`, [...a, ...b]);
    step(L, T`The volumes are equal`, [`1/3 πr²H = πr²h`, `H = 3h`], T`πr² is on both sides, so it cancels.`, a, true);
    step(L, T`Work it out`, v.have === "cone" ? [`${num(hk)} = 3h`, `h = ${num(hc)} cm`] : [`H = 3 × ${num(hc)}`, `H = ${num(hk)} cm`], T`The cone is three times as tall as the cylinder.`, a, true);
    L.answers.push(v.have === "cone" ? `${T`Height of the cylinder`} ${eq(hc)} cm` : `${T`Height of the cone`} = ${num(hk)} cm`);
    done(L);
    L.check("volume", hk / 3, hc, 1e-9);
  }
});

/* ---------- a cone placed on a cylinder, the whole volume known ---------- */
def({
  id: "men-stack", chapter, name: T`Cone on a cylinder with a known volume`,
  fields: [F("B", T`Area of the base (cm²)`, 100), F("h", T`Height of the cylinder (cm)`, 3), F("V", T`Total volume (cm³)`, 500, { max: 1e9 })],
  build(L, v) {
    const B = v.B, h = v.h, V = v.V;
    positive(L, B, h, V);
    const rest = V - B * h;
    if (!(rest > 1e-9)) L.wrong(T`The total volume must be more than the volume of the cylinder.`);
    const hk = 3 * rest / B, total = h + hk, s = 3.8 / total, r = 1.2;
    const a = tube(L, "C", 0, 0, r, h * s), b = cone(L, "K", 0, h * s, r, hk * s);
    L.len("lh", [r, 0], [r, h * s], `${num(h)} cm`, { c: "blue", side: 1 }); L.len("lk", [r, h * s], [r, total * s], "?", { c: "coral", side: 1 });
    L.question = [T`A cone stands on a cylinder with the same base. The area of the base is ${num(B)} cm², the height of the cylinder is ${num(h)} cm and the total volume is ${num(V)} cm³.`, T`Find the total height of the solid.`];
    L.chips = [T`Add the parts`];
    read(L, [`${T`area of the base`} = ${num(B)} cm²`, `${T`height of the cylinder`} = ${num(h)} cm`, `${T`total volume`} = ${num(V)} cm³`], T`Both parts stand on the same base.`, [...a, ...b]);
    step(L, T`Volume of the cylinder`, [`V = ${T`base area`} × h`, `= ${num(B)} × ${num(h)}`, `= ${num(B * h)} cm³`], T`A cylinder's volume is its base area times its height.`, a);
    step(L, T`Height of the cone`, [`1/3 × ${num(B)} × H = ${num(V)} − ${num(B * h)}`, `H = ${num(rest)} × 3/${num(B)}`, `H ${eq(hk)} cm`], T`The rest of the volume belongs to the cone.`, b, true);
    step(L, T`Total height`, [`${num(h)} + ${num(hk)}`, `${eq(total)} cm`], T`Add the two heights.`, [...a, ...b], true);
    L.answers.push(`${T`Total height`} ${eq(total)} cm`);
    done(L);
    L.check("volume", B * h + B * hk / 3, V, 1e-6 * V);
  }
});

/* ---------- a ball under water ---------- */
def({
  id: "men-immersed", chapter, name: T`A sphere under water in a glass`,
  fields: [F("R", T`Radius of the glass (cm)`, 7), F("H", T`Water level with the sphere inside (cm)`, 30), F("r", T`Radius of the sphere (cm)`, 1), PI()],
  build(L, v) {
    const R = v.R, H = v.H, r = v.r, P = piOf(v), p = P.text;
    positive(L, R, H, r);
    if (r >= R || 2 * r > H) L.wrong(T`The sphere does not fit under the water.`);
    const all = R * R * H, ball = 4 / 3 * r ** 3, k = all - ball, value = P.v * k;
    const s = Math.min(2.2 / R, 3.8 / H);
    const g = tube(L, "G", 0, 0, R * s, H * s), br = Math.max(r * s, 0.35);
    L.circle("s", [0, br + R * s * FLAT], br, { c: "gold" });
    L.len("lR", [0, H * s], [R * s, H * s], `${num(R)} cm`, { c: "mint", side: 1 }); L.len("lH", [-R * s, 0], [-R * s, H * s], `${num(H)} cm`, { c: "blue", side: -1 });
    L.txt("ts", [0, 2 * br + R * s * FLAT + 0.3], `r = ${num(r)}`, { c: "gold" });
    L.question = [T`A cylindrical glass of radius ${num(R)} cm holds water and a sphere of radius ${num(r)} cm. With the sphere inside, the water stands ${num(H)} cm high.`, T`Find the volume of the water.`, `π = ${p}`];
    L.chips = [T`Take the sphere away`];
    read(L, [`R = ${num(R)} cm, H = ${num(H)} cm`, `r = ${num(r)} cm`, `π = ${p}`], T`The space up to the water level holds the water and the sphere.`, [...g, "s"]);
    step(L, T`Up to the water level`, [`πR²H = π × ${num(R)}² × ${num(H)}`, `= ${num(all)}π cm³`], T`This is a cylinder.`, g);
    const third = x => exact4(x) ? long(x) : `(${frac(Math.round(x * 3e6) / 1e6, 3)})`;
    step(L, T`Volume of the sphere`, [`4/3 πr³ = 4/3 × π × ${num(r)}³`, `= ${third(ball)}π cm³`], T`The sphere takes up this much of that space.`, ["s"]);
    step(L, T`Volume of the water`, [`${num(all)}π − ${third(ball)}π = ${third(k)}π cm³`, `${exact4(k) ? "=" : "≈"} ${long(k)} × ${p} cm³`, `${sg(value)} ${num(value)} cm³`], T`Take the sphere away.`, [...g, "s"], true);
    L.answers.push(`${T`Volume of the water`} ${exact4(k) ? "=" : "≈"} ${long(k)}π cm³ ≈ ${num(value)} cm³`);
    done(L);
    L.check("volume", value + P.v * 4 / 3 * r ** 3, P.v * R * R * H, 1e-6 * value);
  }
});

/* ---------- balls melted into a thick pipe, or the other way ---------- */
def({
  id: "men-tube", chapter, name: T`Balls melted into a hollow tube`,
  fields: [F("R", T`Outer radius (cm)`, 30), F("t", T`Thickness (cm)`, 2), F("h", T`Length or height (cm)`, 90), F("b", T`Radius of one ball (cm)`, 1)],
  build(L, v) {
    const R = v.R, t = v.t, h = v.h, b = v.b, r = R - t;
    positive(L, R, t, h, b, r);
    const n = 3 * (R * R - r * r) * h / (4 * b ** 3);
    if (!near(n, Math.round(n), 1e-6) || Math.round(n) < 1) L.cannot(T`A whole number of solids does not come out. Check the measurements.`);
    const a = tube(L, "O", 0, 0, 1.6, 2.8), c = tube(L, "I", 0, 0, 1.25, 2.8, { c: "coral" });
    L.circle("s", [2.9, 0.45], 0.4, { c: "gold" }); L.txt("ts", [2.9, -0.3], `r = ${num(b)}`, { c: "gold" });
    L.txt("tR", [0, 3.6], `R = ${num(R)}, r = ${num(r)}, h = ${num(h)}`, { c: "mint" });
    L.question = [T`Solid balls of radius ${num(b)} cm are melted to make a tube ${num(h)} cm long, with outer radius ${num(R)} cm and thickness ${num(t)} cm.`, T`How many balls are needed?`];
    L.chips = [T`The volume does not change`];
    read(L, [`R = ${num(R)} cm, t = ${num(t)} cm, h = ${num(h)} cm`, `${T`ball`}: r = ${num(b)} cm`], T`The tube is a cylinder with a smaller cylinder missing from its middle.`, [...a, ...c]);
    step(L, T`Inner radius`, [`r = R − t = ${num(R)} − ${num(t)}`, `r = ${num(r)} cm`], T`The wall is as thick as the difference of the radii.`, c);
    step(L, T`Volume of the tube`, [`π(R² − r²)h`, `= π × (${num(R)}² − ${num(r)}²) × ${num(h)}`, `= ${num((R * R - r * r) * h)}π cm³`], T`Outer cylinder minus inner cylinder.`, a, true);
    step(L, T`Number of balls`, [`n × 4/3 π × ${num(b)}³ = ${num((R * R - r * r) * h)}π`, `n = ${Math.round(n)}`], T`π is on both sides, so it cancels.`, ["s"], true);
    L.answers.push(`${T`Number needed`} = ${Math.round(n)}`);
    done(L);
    L.check("volume", Math.round(n) * 4 / 3 * b ** 3, (R * R - r * r) * h, 1e-4);
  }
});

/* ---------- a road roller ---------- */
def({
  id: "men-roller", chapter, name: T`Levelling ground with a roller`,
  fields: [F("d", T`Diameter of the roller (cm)`, 120), F("len", T`Length of the roller (cm)`, 84), F("n", T`Number of rotations`, 200, { type: "whole", max: 100000 }), F("rate", T`Rate per m² (₹)`, 10, { zero: true }), PI()],
  build(L, v) {
    const d = v.d, len = v.len, n = v.n, rate = v.rate || 0, P = piOf(v), p = P.text;
    positive(L, d, len, n);
    const one = P.v * d * len, all = one * n / 10000, cost = all * rate;
    const s = Math.min(3.6 / len, 2.4 / d), r = d * s / 2, w = len * s;
    /* a roller lying on the ground: a cylinder on its side */
    L.ellipse("a", [-w / 2, r], r * 0.3, r, { c: "blue" }); L.ellipse("b", [w / 2, r], r * 0.3, r, { c: "blue" });
    L.seg("t", [-w / 2, 2 * r], [w / 2, 2 * r], { c: "blue" }); L.seg("g", [-w / 2, 0], [w / 2, 0], { c: "blue" }); L.seg("gr", [-w / 2 - r, 0], [w / 2 + r, 0], { c: "helper" });
    L.seg("dm", [w / 2, 0], [w / 2, 2 * r], { c: "mint" });
    L.len("ll", [-w / 2, 2 * r], [w / 2, 2 * r], `${num(len)} cm`, { c: "gold", side: -1 }); L.txt("td", [w / 2 + r * 0.3 + 0.55, r], `d = ${num(d)} cm`, { c: "mint" });
    L.question = [T`A roller of diameter ${num(d)} cm and length ${num(len)} cm makes ${num(n)} rotations to level a ground.`, rate ? T`Find the cost of levelling at ₹${num(rate)} per m².` : T`Find the area of the ground.`, `π = ${p}`];
    L.chips = [T`Curved surface area`];
    read(L, [`d = ${num(d)} cm, h = ${num(len)} cm`, `${T`rotations`} = ${num(n)}`, `π = ${p}`], T`In one rotation the roller levels its curved surface.`, ["t", "g"]);
    step(L, T`Area levelled in one rotation`, [`2πrh = πdh`, `= ${p} × ${num(d)} × ${num(len)}`, `${eq(one)} cm²`], T`This is the curved surface of a cylinder.`, ["a", "b", "t", "g"], true);
    step(L, T`Area of the ground`, [`${num(one)} × ${num(n)} = ${num(one * n)} cm²`, `${eq(all)} m²`], T`10000 cm² make 1 m².`, ["gr"], true);
    L.answers.push(`${T`Area of the ground`} ${eq(all)} m²`);
    if (rate) {
      step(L, T`Cost`, [`${K.m.fine(all)} × ${num(rate)}`, `${sg(cost)} ₹${num(cost)}`], T`Multiply by the rate for one square metre.`, ["gr"], true);
      L.answers.push(`${T`Cost`} ${sg(cost)} ₹${num(cost)}`);
    }
    done(L);
    L.check("area", all * 10000, P.v * d * len * n, 1e-6 * all * 10000);
  }
});

/* ---------- a hollow metal ball: outside area and mass ---------- */
def({
  id: "men-mass", chapter, name: T`Mass of a hollow metal sphere`,
  fields: [F("D", T`Outer diameter (cm)`, 12), F("t", T`Thickness (cm)`, 1), F("rho", T`Mass of 1 cm³ (g)`, 8.88), PI()],
  build(L, v) {
    const R = v.D / 2, t = v.t, rho = v.rho, r = R - t, P = piOf(v), p = P.text;
    positive(L, R, t, rho);
    if (!(r >= 0)) L.wrong(T`The thickness cannot be more than the radius.`);
    const A = 4 * P.v * R * R, V = 4 / 3 * P.v * (R ** 3 - r ** 3), m = V * rho, a = 2.3, b = a * r / R;
    L.circle("o", [0, 0], a, { c: "blue" }); if (b > 0) L.circle("i", [0, 0], b, { c: "coral" }); else L.pt("I", [0, 0]);
    L.seg("rr", [0, 0], [-a, 0], { c: "mint" }); L.pt("O", [0, 0]); L.len("lR", [-a, 0], [0, 0], `R = ${num(R)}`, { c: "mint", side: -1 });
    L.txt("tt", [0, a + 0.4], `t = ${num(t)} cm`, { c: "coral" });
    L.question = [T`A hollow metal sphere has outer diameter ${num(v.D)} cm and thickness ${num(t)} cm. 1 cm³ of the metal weighs ${num(rho)} g.`, T`Find its outer surface area and its mass.`, `π = ${p}`];
    L.chips = [T`Surface area and volume`];
    read(L, [`R = ${num(v.D)} ÷ 2 = ${num(R)} cm`, `r = R − t = ${num(r)} cm`, `π = ${p}`], T`The metal fills the space between the two spheres.`, ["o", "rr"]);
    step(L, T`Outer surface area`, [`4πR² = 4 × ${p} × ${num(R)}²`, `${eq(A)} cm²`], T`This is the surface of the outer sphere.`, ["o"], true);
    step(L, T`Volume of the metal`, [`4/3 π(R³ − r³)`, `= 4/3 × ${p} × (${num(R ** 3)} − ${num(r ** 3)})`, `${eq(V)} cm³`], T`Take the inner space away.`, b > 0 ? ["o", "i"] : ["o"], true);
    step(L, T`Mass`, [`${T`mass`} = ${T`volume`} × ${T`density`}`, `= ${num(V)} × ${num(rho)}`, `${eq(m)} g`, ...(num(round(V) * rho) !== num(m) ? [T`with V rounded to ${num(V)} first: ${num(round(V) * rho)} g`] : [])], T`Each cubic centimetre weighs the same.`, ["o"], true);
    L.answers.push(`${T`Outer surface area`} ${eq(A)} cm²`, `${T`Mass`} ${eq(m)} g`);
    done(L);
    L.check("mass", m / rho + 4 / 3 * P.v * r ** 3, 4 / 3 * P.v * R ** 3, 1e-6 * m);
  }
});

/* ---------- several angles in the same circle ---------- */
def({
  id: "men-sectors", chapter, name: T`Sectors of one circle with different angles`,
  fields: [F("r", T`Radius (cm)`, 7), F("t1", T`1st angle (degrees)`, 30, { max: 360 }), F("t2", T`2nd angle (degrees)`, 210, { max: 360 }), F("t3", T`3rd angle (degrees, 0 if none)`, 270, { max: 360, zero: true }), PI()],
  build(L, v) {
    const r = v.r, list = [v.t1, v.t2, v.t3 || 0].filter(x => x !== 0), P = piOf(v), p = P.text;
    positive(L, r, ...list);
    if (list.some(t => t > 360)) L.wrong(T`The angle of an arc cannot be more than 360°.`);
    const R = 1.25;
    list.forEach((t, i) => {
      const x = (i - (list.length - 1) / 2) * 2.9, O = [x, 0], from = 90 - Math.min(t, 359) / 2;
      L.circle("c" + i, O, R, { c: "helper" }); L.sector("s" + i, O, R, from, from + Math.min(t, 359), { c: "gold" });
      L.txt("t" + i, [x, -R - 0.45], `${num(t)}°`, { c: "violet" });
    });
    L.question = [T`The radius of a circle is ${num(r)} cm.`, T`Find the area of the sector for each of these angles: ${list.map(t => num(t) + "°").join(", ")}.`, `π = ${p}`];
    L.chips = [T`Sector of a circle`];
    read(L, [`r = ${num(r)} cm`, `π = ${p}`], T`Each sector is θ/360 of the whole circle.`, list.map((_, i) => "s" + i));
    list.forEach((t, i) => {
      const A = t / 360 * P.v * r * r;
      step(L, T`Sector of ${num(t)}°`, [`A = θ/360 × πr²`, `= ${num(t)}/360 × ${p} × ${num(r)}²`, `${eq(A)} cm²`], T`The sector is θ/360 of the circle.`, ["s" + i], true);
      L.answers.push(`${num(t)}°: ${T`area of sector`} ${eq(A)} cm²`);
      L.check("sector" + i, A * 360, t * P.v * r * r, 1e-6 * A * 360);
    });
    done(L);
  }
});

/* ---------- two sectors with the same angle ---------- */
def({
  id: "men-two-arcs", chapter, name: T`Arcs of two sectors with the same angle`,
  fields: [F("a", T`Smaller radius (cm)`, 7), F("b", T`Larger radius (cm)`, 21), F("t", T`Angle of the arc (degrees)`, 60, { max: 360 }), PI()],
  build(L, v) {
    const a = v.a, b = v.b, t = v.t, P = piOf(v), p = P.text;
    positive(L, a, b, t);
    if (t > 360) L.wrong(T`The angle of an arc cannot be more than 360°.`);
    const big = 3.4, little = big * Math.min(a, b) / Math.max(a, b), ra = a < b ? little : big, rb = a < b ? big : little;
    const from = 90 - Math.min(t, 359) / 2, to = from + Math.min(t, 359), O = [0, 0];
    L.arc("x", O, ra, from, to, { c: "gold", wide: true }); L.arc("y", O, rb, from, to, { c: "coral", wide: true });
    const far = Math.max(ra, rb);
    L.seg("p", O, polar(O, far, from), { c: "mint" }); L.seg("q", O, polar(O, far, to), { c: "mint" }); L.pt("O", O);
    L.ang("aO", O, polar(O, far, from), polar(O, far, to), `${num(t)}°`, { c: "violet", radius: 0.45 });
    L.txt("ta", [0, ra + 0.35], `r = ${num(a)} cm`, { c: "gold" }); L.txt("tb", [0, rb + 0.35], `r = ${num(b)} cm`, { c: "coral" });
    L.question = [T`Two sectors have the same angle ${num(t)}° and radii ${num(a)} cm and ${num(b)} cm.`, T`Find the lengths of their arcs.`, `π = ${p}`];
    L.chips = [T`Length of an arc`];
    read(L, [`θ = ${num(t)}°`, `${num(a)} cm, ${num(b)} cm`, `π = ${p}`], T`Both arcs are the same part of their own circles.`, ["x", "y"]);
    [[a, "x", T`Arc of the first sector`], [b, "y", T`Arc of the second sector`]].forEach(([r, id, name]) => {
      const l = t / 360 * 2 * P.v * r;
      step(L, name, [`l = θ/360 × 2πr`, `= ${num(t)}/360 × 2 × ${p} × ${num(r)}`, `${eq(l)} cm`], T`The arc is θ/360 of the circumference.`, [id], true);
      L.answers.push(`${name} ${eq(l)} cm`);
      L.check("arc " + id, l * 360, t * 2 * P.v * r, 1e-6 * l * 360);
    });
    done(L);
  }
});

/* ---------- the segment cut off by a chord at a known distance ---------- */
def({
  id: "men-chord", chapter, name: T`Segment cut off by a chord at a known distance`,
  fields: [F("r", T`Radius (cm)`, 8), F("d", T`Distance of the chord from the centre (cm)`, 4), PI()],
  build(L, v) {
    const r = v.r, d = v.d, P = piOf(v), p = P.text;
    positive(L, r, d);
    if (d >= r) L.wrong(T`The chord must be nearer to the centre than the radius.`);
    const half = Math.acos(d / r) * 180 / Math.PI, t = Math.round(2 * half);
    if (!near(2 * half, t, 1e-9) || ![60, 90, 120].includes(t)) L.cannot(T`The angle at the centre is not 60°, 90° or 120°, so it needs trigonometry tables.`);
    const root = t === 90 ? 0 : 3, chordHalf = Math.sqrt(r * r - d * d);
    const chordText = t === 60 ? `${num(r / 2)}` : t === 120 ? `${num(r / 2)}√3` : `${num(d)}`;
    const sector = t / 360 * P.v * r * r, tri = (t === 90 ? chordHalf : t === 120 ? r / 2 * K.m.BOOK[root] : r / 2) * (t === 60 ? r / 2 * K.m.BOOK[3] : d), seg = sector - tri;
    const R = 2.6, O = [0, 0], from = 90 - t / 2, to = 90 + t / 2, a = polar(O, R, from), b = polar(O, R, to), M = [0, R * d / r];
    L.circle("c", O, R, { c: "helper" });
    L.region("seg", [b, a], { c: O, r: R, from: a, to: b }, { c: "gold" });
    L.arc("arc", O, R, from, to, { c: "coral", wide: true });
    L.seg("AB", a, b, { c: "blue" }); L.seg("OA", O, a, { c: "mint" }); L.seg("OB", O, b, { c: "mint" }); L.seg("OM", O, M, { c: "helper", dash: true });
    L.right("rM", M, O, a); L.pt("P", O); L.pt("A", b); L.pt("B", a); L.pt("M", M);
    L.len("lr", O, a, `${num(r)} cm`, { c: "mint", side: 1 }); L.len("ld", O, M, `${num(d)}`, { c: "gold", side: -1 });
    L.question = [T`The radius of a circle with centre P is ${num(r)} cm and the chord AB is ${num(d)} cm from the centre.`, T`Find the area of the minor segment cut off by AB.`, `π = ${p}`];
    L.chips = [T`Segment of a circle`];
    read(L, [`PA = ${num(r)} cm`, `PM = ${num(d)} cm, PM ⊥ AB`, `π = ${p}`, ...(root ? [`√3 = ${K.m.BOOK[3]}`] : [])], T`The segment is the part between the chord AB and the arc.`, ["AB", "arc"]);
    step(L, T`Angle at the centre`, [`cos ∠APM = PM/PA = ${num(d)}/${num(r)}`, `∠APM = ${num(t / 2)}°`, `∠APB = ${t}°`], T`The perpendicular from the centre halves the angle.`, ["OA", "OM", "rM"], true);
    step(L, T`Area of the sector`, [`θ/360 × πr²`, `= ${t}/360 × ${p} × ${num(r)}²`, `${eq(sector)} cm²`], T`First take the whole sector.`, ["OA", "OB", "arc"]);
    step(L, T`Area of the triangle`, [`AM = ${chordText} cm`, `A(ΔPAB) = 1/2 × AB × PM = AM × PM`, `${eq(tri)} cm²`], T`AM is half the chord.`, ["AB", "OM"]);
    step(L, T`Area of the segment`, [`${T`sector`} − ${T`triangle`}`, `= ${num(sector)} − ${num(tri)}`, `${eq(seg)} cm²`], T`Take the triangle away from the sector.`, ["seg"], true);
    L.answers.push(`${T`Area of the minor segment`} ${eq(seg)} cm²`);
    done(L);
    L.check("chord", Math.hypot(chordHalf, d), r, 1e-9);
  }
});

/* ---------- radius from the area of a segment ---------- */
def({
  id: "men-segment-radius", chapter, name: T`Radius from the area of a segment`,
  fields: [F("A", T`Area of the segment (cm²)`, 114, { max: 1e9 }), S("t", T`Angle of the arc`, "90", [["90", "90°"], ["60", "60°"]]), PI()],
  build(L, v) {
    const A = v.A, t = +v.t, P = piOf(v), p = P.text;
    positive(L, A);
    const s = t === 90 ? 1 : K.m.BOOK[3] / 2, k = t / 360 * P.v - s / 2, sq = A / k, r = Math.sqrt(sq);
    const R = 2.6, O = [0, 0], from = 90 - t / 2, to = 90 + t / 2, a = polar(O, R, from), b = polar(O, R, to);
    L.circle("c", O, R, { c: "helper" }); L.region("seg", [b, a], { c: O, r: R, from: a, to: b }, { c: "gold" });
    L.arc("arc", O, R, from, to, { c: "coral", wide: true }); L.seg("AB", a, b, { c: "blue" }); L.seg("OA", O, a, { c: "mint" }); L.seg("OB", O, b, { c: "mint" });
    L.pt("O", O); L.pt("P", b); L.pt("Q", a); L.ang("aO", O, a, b, `${t}°`, { c: "violet", radius: 0.55 }); L.len("lr", O, a, "r = ?", { c: "mint", side: 1 });
    L.question = [T`A chord of a circle subtends ${t}° at the centre, and the area of the minor segment is ${num(A)} cm².`, T`Find the radius of the circle.`, `π = ${p}`];
    L.chips = [T`Segment of a circle`];
    read(L, [`θ = ${t}°`, `${T`area of the segment`} = ${num(A)} cm²`, `π = ${p}`, ...(t === 60 ? [`√3 = ${K.m.BOOK[3]}`] : [])], T`The segment is the sector without the triangle.`, ["seg"]);
    step(L, T`Write it with r`, [`A = θ/360 × πr² − 1/2 × r² sin θ`, `${num(A)} = r² × (${t}/360 × ${p} − ${t === 90 ? "1/2" : "√3/4"})`, `${num(A)} = r² × ${long(k)}`], T`r² is common to both parts.`, ["OA", "OB"], true);
    step(L, T`Work out r`, [`r² ${eq(sq)}`, `r ${eq(r)} cm`], T`Take the square root.`, ["lr"], true);
    L.answers.push(`${T`Radius`} ${eq(r)} cm`);
    done(L);
    L.check("segment", t / 360 * P.v * sq - s * sq / 2, A, 1e-6 * A);
  }
});

/* ---------- the figure questions of the textbook ---------- */
def({
  id: "men-rectangle", chapter, name: T`Two quarter circles in a rectangle`,
  fields: [F("a", T`Side PQ (cm)`, 14), F("b", T`Side QR (cm)`, 21), PI()],
  build(L, v) {
    const a = v.a, b = v.b, P = piOf(v), p = P.text, r2 = b - a;
    positive(L, a, b);
    if (!(r2 > 0 && r2 <= a)) L.wrong(T`QR must be longer than PQ and not more than twice as long.`);
    const s = 5 / b, W = b * s, H = a * s, Pp = [0, H], Q = [0, 0], R = [W, 0], S_ = [W, H], T_ = [a * s, 0];
    L.seg("PQ", Pp, Q, { c: "blue" }); L.seg("QR", Q, R, { c: "blue" }); L.seg("RS", R, S_, { c: "blue" }); L.seg("SP", S_, Pp, { c: "blue" });
    L.arc("x", Q, H, 0, 90, { c: "gold", wide: true }); L.arc("y", R, r2 * s, 90, 180, { c: "coral", wide: true });
    L.pt("P", Pp); L.pt("Q", Q); L.pt("R", R); L.pt("S", S_); L.pt("T", T_);
    L.len("l1", Q, Pp, `${num(a)} cm`, { c: "mint", side: 1 }); L.len("l2", Pp, S_, `${num(b)} cm`, { c: "mint", side: 1 });
    L.txt("tx", [H * 0.38, H * 0.38], "x", { c: "gold" }); L.txt("ty", [W - r2 * s * 0.4, r2 * s * 0.35], "y", { c: "coral" }); L.txt("tz", [W * 0.72, H * 0.72], "z", { c: "violet" });
    const x = P.v * a * a / 4, y = P.v * r2 * r2 / 4, z = a * b - x - y;
    L.question = [T`PQRS is a rectangle with PQ = ${num(a)} cm and QR = ${num(b)} cm. x is the quarter circle with centre Q and radius PQ, y is the quarter circle with centre R reaching the same point T on QR, and z is the rest.`, T`Find the areas of x, y and z.`, `π = ${p}`];
    L.chips = [T`Sector of a circle`];
    read(L, [`PQ = ${num(a)} cm, QR = ${num(b)} cm`, `QT = PQ = ${num(a)} cm`, `RT = QR − QT = ${num(r2)} cm`, `π = ${p}`], T`This is the figure of the textbook: two quarter circles meeting at T.`, ["PQ", "QR", "x", "y"]);
    step(L, T`Area of x`, [`90/360 × πr²`, `= 1/4 × ${p} × ${num(a)}²`, `${eq(x)} cm²`], T`A right angle gives a quarter circle.`, ["x"], true);
    step(L, T`Area of y`, [`90/360 × πr²`, `= 1/4 × ${p} × ${num(r2)}²`, `${eq(y)} cm²`], T`Its radius is what is left of QR.`, ["y"], true);
    step(L, T`Area of z`, [`z = ${T`rectangle`} − x − y`, `= ${num(a)} × ${num(b)} − ${num(x)} − ${num(y)}`, `${eq(z)} cm²`], T`Take both quarters from the rectangle.`, ["PQ", "QR", "RS", "SP"], true);
    L.answers.push(`A(x) ${eq(x)} cm²`, `A(y) ${eq(y)} cm²`, `A(z) ${eq(z)} cm²`);
    done(L);
    L.check("rectangle", x + y + z, a * b, 1e-9 * a * b);
  }
});
def({
  id: "men-three", chapter, name: T`Three sectors inside an equilateral triangle`,
  fields: [F("a", T`Side of the triangle (cm)`, 14), S("root", T`Value of √3`, "1.73", [["1.73", "1.73"], ["1.732", "1.732"]]), PI()],
  build(L, v) {
    const a = v.a, r = a / 2, root = +v.root, P = piOf(v), p = P.text;
    positive(L, a);
    const tri = root / 4 * a * a, one = 60 / 360 * P.v * r * r, three = 3 * one, rest = tri - three;
    const s = 4.6 / a, A = [0, 0], B = [a * s, 0], C = [a * s / 2, a * s * Math.sqrt(3) / 2], rr = r * s;
    L.seg("LM", A, B, { c: "blue" }); L.seg("MN", B, C, { c: "blue" }); L.seg("NL", C, A, { c: "blue" });
    L.sector("s1", A, rr, 0, 60, { c: "gold" }); L.sector("s2", B, rr, 120, 180, { c: "gold" }); L.sector("s3", C, rr, 240, 300, { c: "gold" });
    L.pt("L", C); L.pt("M", A); L.pt("N", B); L.len("la", A, B, `${num(a)} cm`, { c: "mint", side: 1 });
    L.question = [T`LMN is an equilateral triangle of side ${num(a)} cm. With each vertex as centre, a sector of radius ${num(r)} cm is drawn.`, T`Find the area of the triangle, of one sector, of the three sectors and of the part between them.`, `π = ${p}, √3 = ${v.root}`];
    L.chips = [T`Sector of a circle`];
    read(L, [`${T`side`} = ${num(a)} cm, r = ${num(r)} cm`, `π = ${p}, √3 = ${v.root}`], T`Each angle of an equilateral triangle is 60°.`, ["LM", "MN", "NL"]);
    step(L, T`Area of the triangle`, [`√3/4 × ${num(a)}²`, `= ${v.root}/4 × ${num(a * a)}`, `${eq(tri)} cm²`], T`This is the formula for an equilateral triangle.`, ["LM", "MN", "NL"], true);
    step(L, T`Area of one sector`, [`60/360 × πr²`, `= 1/6 × ${p} × ${num(r)}²`, `${eq(one)} cm²`], T`Its angle is one angle of the triangle.`, ["s1"], true);
    step(L, T`Area of the three sectors`, [`3 × (1/6 × ${p} × ${num(r)}²)`, `${eq(three)} cm²`], T`The three sectors are equal.`, ["s1", "s2", "s3"], true);
    step(L, T`Area of the shaded part`, [`${num(tri)} − ${num(three)}`, `${eq(rest)} cm²`], T`Take the sectors away from the triangle.`, ["LM", "MN", "NL"], true);
    const rounded = round(tri) - 3 * round(one);
    if (num(rounded) !== num(rest)) step(L, T`If each part is rounded first`, [`${num(tri)} − 3 × ${num(one)} = ${num(rounded)} cm²`], T`Some books round every part before subtracting, so their last digit differs.`, []);
    L.answers.push(`A(ΔLMN) ${eq(tri)} cm²`, `${T`one sector`} ${eq(one)} cm²`, `${T`three sectors`} ${eq(three)} cm²`, `${T`shaded part`} ${eq(rest)} cm²`);
    done(L);
    L.check("shaded", rest + three, tri, 1e-9 * tri);
  }
});
def({
  id: "men-square-sector", chapter, name: T`A square inside a quarter circle`,
  fields: [F("a", T`Radius of the small sector (cm)`, 20), PI()],
  build(L, v) {
    const a = v.a, P = piOf(v), p = P.text;
    positive(L, a);
    const big = Math.SQRT2 * a, small_ = P.v * a * a / 4, inside = a * a - small_, outer = P.v * 2 * a * a / 4, outside = outer - a * a, total = inside + outside;
    const s = 4.2 / big, A = [0, 0], B = [a * s, 0], C = [a * s, a * s], D = [0, a * s];
    L.arc("big", A, big * s, 0, 90, { c: "coral", wide: true }); L.arc("small", C, a * s, 180, 270, { c: "gold", wide: true });
    L.seg("AP", A, [big * s, 0], { c: "helper" }); L.seg("AQ", A, [0, big * s], { c: "helper" });
    L.seg("AB", A, B, { c: "blue" }); L.seg("BC", B, C, { c: "blue" }); L.seg("CD", C, D, { c: "blue" }); L.seg("DA", D, A, { c: "blue" }); L.seg("AC", A, C, { c: "mint", dash: true });
    L.pt("A", A); L.pt("B", B); L.pt("C", C); L.pt("D", D); L.pt("P", [big * s, 0]); L.pt("Q", [0, big * s]);
    L.len("la", C, D, `${num(a)} cm`, { c: "gold", side: -1 });
    L.question = [T`The square ABCD is inside the quarter circle A-PCQ, with C on the arc. C-BXD is a sector of radius ${num(a)} cm.`, T`Find the area of the shaded region.`, `π = ${p}`];
    L.chips = [T`Sector of a circle`];
    read(L, [`${T`side of the square`} = ${num(a)} cm`, `AC = ${num(a)}√2 cm`, `π = ${p}`], T`This is the figure of the textbook: the shaded parts are inside the square beyond the arc BXD, and between the square and the arc PCQ.`, ["AB", "BC", "CD", "DA", "big", "small"]);
    step(L, T`Inside the square`, [`${num(a)}² − 1/4 × ${p} × ${num(a)}²`, `= ${num(a * a)} − ${num(small_)}`, `${eq(inside)} cm²`], T`Square minus the sector C-BXD.`, ["AB", "DA", "small"], true);
    step(L, T`Outside the square`, [`1/4 × ${p} × (${num(a)}√2)² − ${num(a)}²`, `= ${num(outer)} − ${num(a * a)}`, `${eq(outside)} cm²`], T`The big sector minus the square.`, ["big", "BC", "CD"], true);
    step(L, T`The shaded region`, [`${num(inside)} + ${num(outside)}`, `${eq(total)} cm²`], T`Add the two parts.`, ["big", "small"], true);
    L.answers.push(`${T`Area of the shaded region`} ${eq(total)} cm²`);
    done(L);
    L.check("shaded", total, outer - small_, 1e-9 * outer);
  }
});
def({
  id: "men-touching", chapter, name: T`Radii of two circles touching internally`,
  fields: [F("g", T`BQ`, 9), F("e", T`DE`, 5)],
  build(L, v) {
    const g = v.g, e = v.e;
    positive(L, g, e);
    if (!(g > e && g < 2 * e)) L.wrong(T`These lengths do not fit the figure: BQ must be more than DE and less than twice DE.`);
    const R = e * e / (2 * e - g), r = R - g / 2;
    const k = 2.6 / R, O = [0, 0], A = [-R * k, 0], B = [R * k, 0], Q = [(R - g) * k, 0], Pc = [(r - R) * k, 0], D = [0, R * k], E = [0, (R - e) * k];
    L.circle("big", O, R * k, { c: "blue" }); L.circle("little", Pc, r * k, { c: "coral" });
    L.seg("AB", A, B, { c: "mint" }); L.seg("OD", O, D, { c: "gold" }); L.seg("AE", A, E, { c: "helper", dash: true }); L.seg("QE", Q, E, { c: "helper", dash: true });
    L.right("rO", O, B, D);
    L.pt("A", A); L.pt("B", B); L.pt("Q", Q); L.pt("O", O); L.pt("P", Pc); L.pt("D", D); L.pt("E", E);
    L.len("lq", Q, B, `${num(g)}`, { c: "mint", side: 1 }); L.len("le", E, D, `${num(e)}`, { c: "gold", side: -1 });
    L.question = [T`Two circles with centres O and P touch internally at A. AB is a diameter of the big circle and AQ of the small one. OD is the radius of the big circle at right angles to AB, and it cuts the small circle at E.`, T`BQ = ${num(g)} and DE = ${num(e)}. Find both radii.`];
    L.chips = [T`Circle`];
    read(L, [`BQ = ${num(g)}, DE = ${num(e)}`, `OQ = R − ${num(g)}, OE = R − ${num(e)}`], T`This is the figure of the textbook. R is the radius of the big circle and r of the small one.`, ["AB", "OD"]);
    step(L, T`The angle in a semicircle`, [`∠AEQ = 90°`, `OE ⊥ AQ`, `OE² = OA × OQ`], T`In a right angled triangle the altitude is the geometric mean of the two parts of the hypotenuse.`, ["AE", "QE", "rO"], true);
    step(L, T`Big circle`, [`(R − ${num(e)})² = R(R − ${num(g)})`, `R² − ${num(2 * e)}R + ${num(e * e)} = R² − ${num(g)}R`, `R ${eq(R)}`], T`Open the bracket; R² cancels.`, ["big", "OD"], true);
    step(L, T`Small circle`, [`2r = 2R − BQ = ${num(2 * R)} − ${num(g)}`, `r ${eq(r)}`], T`The small diameter is shorter by BQ.`, ["little"], true);
    L.answers.push(`R ${eq(R)} ${T`units`}`, `r ${eq(r)} ${T`units`}`);
    done(L);
    L.check("mean", (R - e) ** 2, R * (R - g), 1e-7);
  }
});
})(this);
