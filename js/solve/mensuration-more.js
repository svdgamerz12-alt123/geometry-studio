/* Mensuration, the further kinds: hollow solids, several spheres melted into one, a wire drawn from a
   solid, ratios when lengths change, and a sector whose perimeter is given. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const K = node ? require("./core.js") : g.Solve, T = (node ? require("../i18n.js") : g.I18N).T;
const { def, F, S, PI } = K;
const { num, sg, near, gcd } = K.m;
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
    step(L, T`The volumes are equal`, [sphere ? `π × ${num(w)}² × l = 4/3 × π × ${num(r)}³` : `π × ${num(w)}² × l = π × ${num(r)}² × ${num(h)}`, `${num(w * w, 4)} × l = ${num(sphere ? 4 / 3 * r ** 3 : r * r * h)}`], T`π is on both sides, so it cancels.`, ["w1", "w2"], true);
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
      step(L, T`Take the ratio`, `V(${T`cone`}) : V(${T`cylinder`}) = 1/3 : 1 = 1 : 3`, T`πr²h cancels.`, [], true);
      L.answers.push(T`Ratio of the volumes` + " = 1 : 3");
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
})(this);
