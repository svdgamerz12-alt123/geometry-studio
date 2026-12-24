/* Geometry kernel and construction recorder. Units: cm and radians, y axis up. */
(function (g) {
"use strict";
const TAU = Math.PI * 2, RAD = Math.PI / 180;
const V = (x, y) => ({ x, y });
const add = (a, b) => V(a.x + b.x, a.y + b.y);
const sub = (a, b) => V(a.x - b.x, a.y - b.y);
const mul = (a, k) => V(a.x * k, a.y * k);
const dot = (a, b) => a.x * b.x + a.y * b.y;
const cross = (a, b) => a.x * b.y - a.y * b.x;
const len = a => Math.hypot(a.x, a.y);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const unit = a => { const l = len(a); if (l < 1e-12) throw new Error("Two points coincide."); return V(a.x / l, a.y / l); };
const toward = (from, to, d) => add(from, mul(unit(sub(to, from)), d));
const ang = a => Math.atan2(a.y, a.x);
const polar = (c, r, a) => V(c.x + r * Math.cos(a), c.y + r * Math.sin(a));
const mid = (a, b) => V((a.x + b.x) / 2, (a.y + b.y) / 2);
const perp = a => V(-a.y, a.x);
const wrap = d => ((((d + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const fmt = x => String(Math.round(x * 100) / 100);
const foot = (p, a, b) => { const u = unit(sub(b, a)); return add(a, mul(u, dot(sub(p, a), u))); };
const lineDist = (p, a, b) => dist(p, foot(p, a, b));
const angleAt = (v, a, b) => { const x = sub(a, v), y = sub(b, v); return Math.atan2(Math.abs(cross(x, y)), dot(x, y)) / RAD; };
function lineLine(a, b, c, d) {
  const r = sub(b, a), s = sub(d, c), den = cross(r, s);
  if (Math.abs(den) <= 1e-10 * len(r) * len(s)) throw new Error("These lines are parallel and never meet.");
  return add(a, mul(r, cross(sub(c, a), s) / den));
}
function lineCircle(a, b, c, r) {
  const u = unit(sub(b, a)), f = foot(c, a, b), h2 = r * r - dist(c, f) ** 2;
  if (h2 < -1e-9) throw new Error("The line does not reach the circle.");
  const h = Math.sqrt(Math.max(0, h2));
  return [sub(f, mul(u, h)), add(f, mul(u, h))];
}
/* Returns [point left of c1→c2, point right of c1→c2]. */
function circleCircle(c1, r1, c2, r2) {
  const d = dist(c1, c2);
  if (d < 1e-12 || d > r1 + r2 + 1e-9 || d < Math.abs(r1 - r2) - 1e-9) throw new Error("The two arcs do not meet.");
  const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, r1 * r1 - a * a));
  const u = unit(sub(c2, c1)), m = add(c1, mul(u, a));
  return [add(m, mul(perp(u), h)), sub(m, mul(perp(u), h))];
}

/* A Scene is the recorded construction: timed drawing actions grouped into steps. */
class Scene {
  constructor() { this.els = []; this.steps = []; this.T = 0; this.checks = []; this.why = []; this.needs = []; }
  /* sides and circles the question asks for; missing() counts those not fully drawn */
  need(p, q) { this.needs.push({ p, q }); }
  needTriangle(a, b, c) { this.need(a, b); this.need(b, c); this.need(c, a); }
  needCircle(c, r) { this.needs.push({ c, r }); }
  covers(n) {
    const stays = e => e.role !== "temp" && e.role !== "helper";
    if (n.c) return this.els.some(e => e.k === "arc" && stays(e) && dist(e.c, n.c) < 1e-6 && Math.abs(e.r - n.r) < 1e-6 && Math.abs(Math.abs(e.a1 - e.a0) - TAU) < 1e-6);
    const d = sub(n.q, n.p), L = len(d), u = unit(d);
    const spans = this.els.filter(e => e.k === "line" && stays(e) && Math.abs(cross(u, sub(e.p, n.p))) < 1e-6 && Math.abs(cross(u, sub(e.q, n.p))) < 1e-6)
      .map(e => [dot(sub(e.p, n.p), u), dot(sub(e.q, n.p), u)].sort((a, b) => a - b)).sort((a, b) => a[0] - b[0]);
    let reached = 0;
    for (const [from, to] of spans) if (from <= reached + 1e-6) reached = Math.max(reached, to);
    return reached >= L - 1e-6;
  }
  missing() { return this.needs.filter(n => !this.covers(n)).length; }
  /* Reads only what will be drawn and looks for anything untrue or unsupported on the page:
     a printed length or angle that differs from the drawing, a right-angle or angle mark
     without its arms, a compass point resting on nothing, a named point no mark goes through. */
  audit() {
    const lines = this.els.filter(e => e.k === "line"), arcs = this.els.filter(e => e.k === "arc"), pts = this.els.filter(e => e.k === "pt");
    const near = (a, b) => dist(a, b) < 1e-6;
    const onLine = (p, l) => { const d = sub(l.q, l.p), k = clamp(dot(sub(p, l.p), d) / (dot(d, d) || 1)); return near(p, add(l.p, mul(d, k))); };
    const onArc = (p, a) => {
      if (Math.abs(dist(p, a.c) - a.r) > 1e-6) return false;
      const sweep = a.a1 - a.a0, turn = (((ang(sub(p, a.c)) - a.a0) * Math.sign(sweep)) % TAU + TAU) % TAU;
      return turn <= Math.abs(sweep) + 1e-6 || turn >= TAU - 1e-6;
    };
    const armDrawn = (v, toward_) => { const q = toward(v, toward_, Math.min(0.02, dist(v, toward_))); return lines.some(l => onLine(v, l) && onLine(q, l)); };
    const said = (text, unitMark) => { const m = String(text || "").match(new RegExp("(√?)([0-9]+(?:\\.[0-9]+)?)\\s*" + unitMark)); return m ? m[1] ? Math.sqrt(Number(m[2])) : Number(m[2]) : null; };
    const off = (stated, real) => stated !== null && Math.abs(stated - real) > 0.0051;
    const bad = [];
    for (const e of this.els) {
      if (e.k === "tag" && off(said(e.text, "cm"), dist(e.p, e.q))) bad.push("length label " + e.text);
      if (e.k === "arc" && off(said(e.lab, "cm"), e.r)) bad.push("compass label " + e.lab);
      if (e.k === "ang" && (off(said(e.text, "°"), angleAt(e.v, e.p, e.q)) || !armDrawn(e.v, e.p) || !armDrawn(e.v, e.q))) bad.push("angle mark " + e.text);
      if (e.k === "ra" && (Math.abs(angleAt(e.v, e.p, e.q) - 90) > 1e-6 || !armDrawn(e.v, e.p) || !armDrawn(e.v, e.q))) bad.push("right-angle mark");
    }
    for (const a of arcs) {
      const earlier = x => x.t0 < a.t0 - 1e-9;
      const marks = [...lines.filter(l => earlier(l) && onLine(a.c, l)), ...arcs.filter(x => earlier(x) && onArc(a.c, x))];
      const resting = a.st === "given" /* the given circle may be drawn anywhere */ || pts.some(p => p.t0 <= a.t0 && near(p.p, a.c)) || marks.length >= 2 || lines.some(l => earlier(l) && (near(l.p, a.c) || near(l.q, a.c))) || marks.some(m => m.k === "arc");
      if (!resting) bad.push("compass centre resting on nothing");
    }
    for (const p of pts) {
      const through = lines.filter(l => onLine(p.p, l)).length + arcs.filter(a => onArc(p.p, a)).length;
      const held = through >= 2 || lines.some(l => near(l.p, p.p) || near(l.q, p.p)) || arcs.some(a => near(a.c, p.p));
      if (!held) bad.push("point " + p.label);
    }
    return bad;
  }
  /* note = a label shown on the animation itself and spoken: {kind: "important" | "done" | "bonus", text, say} */
  step(title, text, focus, note) { this.steps.push({ t: this.T, title, text, focus: focus || "new", note: note || null }); this.T += 0.8; }
  wait(s) { this.T += s; }
  /* the working behind a number, kept with the step that uses it: the reason, then the sum line by line */
  calc(why, ...lines) {
    const s = this.steps[this.steps.length - 1];
    (s.calc || (s.calc = [])).push({ why, lines });
    this.T += Math.max(2.4, 0.8 + 0.8 * lines.length); // time to read it
  }
  add(o) { o.step = this.steps.length - 1; if (o.t0 === undefined) o.t0 = this.T; this.els.push(o); return o; }
  point(label, p, o = {}) {
    const t0 = this.T;
    this.add({ k: "pt", p, label, d: 0.4, st: o.st || "ink", role: o.role || "point", t0 });
    if (o.ping !== false) this.add({ k: "ping", p, d: 1.5, st: o.st || "gold", role: "temp", t0 });
    this.T += o.wait === undefined ? 0.35 : o.wait;
  }
  line(p, q, o = {}) {
    const e = this.add({ k: "line", p, q, d: o.d || 0.9, st: o.st || "ink", role: o.role || "given", pencil: o.pencil !== false });
    this.T += e.d;
  }
  ruler(p, q, d) { this.add({ k: "ruler", p, q, value: dist(p, q), d: d || 2.2 }); }
  measure(p, q, o = {}) {
    this.ruler(p, q, 2.6); this.T += 0.6;
    this.line(p, q, { d: 1.5, st: o.st }); this.T += 0.6;
    this.tag(p, q, fmt(dist(p, q)) + " cm", { keep: true, from: o.from });
  }
  tagged(p, q) { return this.els.some(e => e.k === "tag" && (dist(e.p, p) + dist(e.q, q) < 1e-6 || dist(e.p, q) + dist(e.q, p) < 1e-6)); }
  tag(p, q, text, o = {}) { this.add({ k: "tag", p, q, text, d: 0.5, st: o.st || "gold", role: o.keep ? "keep" : "tag", from: o.from }); }
  arc(c, r, a0, a1, o = {}) {
    const pre = o.pre === undefined ? 0.55 : o.pre;
    const e = this.add({ k: "arc", c, r, a0, a1, pre, t0: this.T + pre, d: o.d || 0.65, st: o.st || "build", role: o.role || "build", lab: o.lab });
    this.T = e.t0 + e.d;
  }
  /* short compass arc centred at c, passing through p */
  cut(c, p, o) { const a = ang(sub(p, c)), r = dist(c, p), h = clamp(0.5 / r, 0.1, 0.36); this.arc(c, r, a - h, a + h, o); }
  /* arc centred at c from the direction of p to the direction of q */
  arcBetween(c, p, q, o) {
    const a = ang(sub(p, c)), dl = wrap(ang(sub(q, c)) - a), m = (dl < 0 ? -1 : 1) * 0.16;
    this.arc(c, dist(c, p), a - m, a + dl + m, o);
  }
  circle(c, r, o = {}) { const a = o.from || 0; this.arc(c, r, a, a + TAU, Object.assign({ d: 2.4, pre: 0.8 }, o)); }
  /* open the compass against the ruler, then draw the given circle */
  givenCircle(c, r, tagAngle, o = {}) {
    this.ruler(c, polar(c, r, 0), 2); this.T += 1.7;
    this.circle(c, r, { st: "given", role: "given", lab: fmt(r) + " cm" });
    const rim = polar(c, r, tagAngle);
    this.line(c, rim, { st: "thin", role: o.fade ? "temp" : "aux", pencil: false, d: 0.4 });
    this.tag(c, rim, fmt(r) + " cm", { keep: !o.fade });
  }
  protractor(v, base, deg, sign) {
    const a0 = ang(sub(base, v));
    this.add({ k: "pro", v, a0, deg, sign, d: 2.8 }); this.T += 1.7;
    return a0 + sign * deg * RAD;
  }
  /* measure an angle with the protractor, draw the ray and mark it; returns the far end */
  angleRay(v, base, deg, sign, length) {
    const X = polar(v, length, this.protractor(v, base, deg, sign));
    this.line(v, X, { d: 0.9 });
    this.angleMark(v, base, X, fmt(deg) + "°");
    return X;
  }
  angleMark(v, p, q, text) { this.add({ k: "ang", v, p, q, text, d: 0.5, st: "gold", role: "keep" }); }
  right(v, p, q) { this.add({ k: "ra", v, p, q, d: 0.5, st: "ink", role: "mark" }); }
  ping(p, st, delay) { this.add({ k: "ping", p, d: 1.8, st: st || "gold", role: "temp", t0: this.T + (delay || 0) }); }
  disc(c, r) { this.add({ k: "disc", c, r, d: 1, st: "mint", role: "result" }); }
  /* every requirement of the question is measured on the finished figure */
  check(label, actual, expected, unitName = "") {
    const tol = 1e-6 * Math.max(1, Math.abs(expected));
    this.checks.push({ label, actual, expected, unit: unitName, ok: Number.isFinite(actual) && Math.abs(actual - expected) <= tol });
  }
}

const Geo = { TAU, RAD, V, add, sub, mul, dot, cross, len, dist, unit, toward, ang, polar, mid, perp, wrap, clamp, fmt, foot, lineDist, angleAt, lineLine, lineCircle, circleCircle, Scene };
if (typeof module === "object" && module.exports) module.exports = Geo; else g.Geo = Geo;
})(this);
