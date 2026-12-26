/* The solid side of the hologram: camera picture, lines standing on the paper, and the ruler, compass, protractor
   and pencil as things with height, light and shadow. Everything is given in centimetres on the paper: x to the
   right, y up the page, z up off it. js/track.js says where the camera is; the faces of the ruler and the
   protractor are drawn by the app's own instruments. */
(function (g) {
"use strict";
const LIGHT = (() => { const v = [-0.35, 0.45, 1], d = Math.hypot(...v); return v.map(a => a / d); })();
/* From centimetres on the flat patch to space: along the line of sight of the view the hologram was fixed in (E) down to the
   paper as it really lies there, curved as js/track.js has learnt it (C, about A); then up off it */
const LIFT = `uniform mat4 m; uniform vec3 O, X, Y, E, G, A; uniform float s, bent, C[15]; uniform vec3 drop;
float rise(vec2 at) { vec2 u = (at - A.xy) / A.z, q = clamp(u, -1.5, 1.5); float a = q.x * q.x, b = q.y * q.y, c = q.x * q.y;
  return C[0] * u.x + C[1] * u.y + C[2] + C[3] * a + C[4] * c + C[5] * b + C[6] * a * q.x + C[7] * a * q.y + C[8] * q.x * b + C[9] * b * q.y + C[10] * a * a + C[11] * a * c + C[12] * a * b + C[13] * c * b + C[14] * b * b; }
vec4 lift(vec3 p) { if (drop.z > 0.) p = vec3(p.xy + drop.xy * p.z, 0.);
  vec3 w = O + X * p.x + Y * p.y;
  if (bent > 0.) { vec3 d = w - E; float down = d.z - G.x * d.x - G.y * d.y, l = (G.x * E.x + G.y * E.y + G.z - E.z) / down; for (int i = 0; i < 3; i++) { w = E + l * d; l += (rise(w.xy) - w.z) / down; } w = E + l * d; }
  w.z -= p.z * s; return m * vec4(w, 1.); }`;
const PLACE = ["m", "O", "X", "Y", "E", "G", "A", "s", "bent", "C", "drop"];
const VS = `attribute vec3 p; attribute vec3 n; attribute vec4 c; varying vec3 P; varying vec3 N; varying vec4 C_; ${LIFT}
void main(){ gl_Position = lift(p); P = p; N = n; C_ = c; }`;
const FS = `precision mediump float; varying vec3 P; varying vec3 N; varying vec4 C_; uniform vec3 eye; uniform vec3 light; uniform float shade;
void main(){ if (shade > 0.) { gl_FragColor = vec4(0., 0., 0., shade * C_.a); return; }
  float len = length(N); vec3 col = C_.rgb;
  if (len > .1) { vec3 n = N / len, v = normalize(eye - P); if (dot(n, v) < 0.) n = -n; float d = max(dot(n, light), 0.), s = pow(max(dot(n, normalize(light + v)), 0.), 40.); col = col * (.52 + .55 * d) + vec3(.38 * s); }
  gl_FragColor = vec4(col * C_.a, C_.a); }`;
const TVS = `attribute vec3 p; attribute vec2 u; varying vec2 U; ${LIFT} void main(){ gl_Position = lift(p); U = u; }`;
const BVS = `attribute vec2 p; attribute vec2 u; varying vec2 U; void main(){ gl_Position = vec4(p, 0., 1.); U = u; }`, BFS = `precision mediump float; varying vec2 U; uniform sampler2D t; void main(){ gl_FragColor = texture2D(t, U); }`;
const TFS = `precision mediump float; varying vec2 U; uniform sampler2D t; uniform float a; void main(){ gl_FragColor = texture2D(t, U) * a; }`;
/* The camera picture is read back in grey, four dots packed into one, which is many times less to carry than the picture itself.
   `gap` puts the four samples of a dot apart, so that no line falls between them */
const HIGH = `precision highp float; precision highp int; uniform sampler2D t;`;
const SMALL = `${HIGH} uniform vec4 to; uniform vec2 gap;
float dot_(float x, float y) { vec2 u = vec2(x + .5, y + .5) * to.xy; vec3 c = texture2D(t, u + gap).rgb + texture2D(t, u - gap).rgb + texture2D(t, u + vec2(gap.x, -gap.y)).rgb + texture2D(t, u + vec2(-gap.x, gap.y)).rgb; return dot(c, vec3(.075, .1475, .0275)); }
void main(){ vec2 f = floor(gl_FragCoord.xy); float x = 4. * f.x; gl_FragColor = vec4(dot_(x, f.y), dot_(x + 1., f.y), dot_(x + 2., f.y), dot_(x + 3., f.y)); }`;
/* the paper from straight above: U is the place in the film of the first of the four dots, right and down lead to its neighbours */
const DOWNV = `attribute vec2 p; attribute vec2 u; attribute vec4 d; varying highp vec2 U; varying highp vec4 D; void main(){ gl_Position = vec4(p, 0., 1.); U = u; D = d; }`;
const DOWNF = `${HIGH} varying vec2 U; varying vec4 D; uniform vec3 tone;
float one(vec2 u) { if (u.x < 0. || u.y < 0. || u.x > 1. || u.y > 1.) return .784; vec3 c = texture2D(t, u).rgb * tone; return min(1., max(c.r, max(c.g, c.b))); }
float dot_(float i) { vec2 u = U + D.xy * (i - 1.5), a = D.xy * .75, b = D.zw * .75; return (4. * one(u) + 2. * (one(u + a) + one(u - a) + one(u + b) + one(u - b)) + one(u + a + b) + one(u + a - b) + one(u - a + b) + one(u - a - b)) / 16.; }
void main(){ gl_FragColor = vec4(dot_(0.), dot_(1.), dot_(2.), dot_(3.)); }`;
const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = v => { const d = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / d, v[1] / d, v[2] / d]; };
const lerp = (a, b, k) => add(a, sub(b, a), k);

/* a list of triangles, ten numbers to a corner, in memory that is used again for every picture */
function heap() {
  const H = { a: new Float32Array(60000), n: 0 };
  const put = (p, n, c) => { const a = H.a; let i = H.n; a[i++] = p[0]; a[i++] = p[1]; a[i++] = p[2]; a[i++] = n[0]; a[i++] = n[1]; a[i++] = n[2]; a[i++] = c[0]; a[i++] = c[1]; a[i++] = c[2]; a[i++] = c[3]; H.n = i; };
  const grow = () => { if (H.n + 60 > H.a.length) { const b = new Float32Array(H.a.length * 2); b.set(H.a); H.a = b; } };
  H.tri = (p, q, r, np, nq, nr, cp, cq, cr) => { grow(); put(p, np, cp); put(q, nq, cq); put(r, nr, cr); };
  H.quad = (p, q, r, s, n, c) => {
    grow();
    const m = Array.isArray(n[0]), k = Array.isArray(c[0]), n0 = m ? n[0] : n, n2 = m ? n[2] : n, c0 = k ? c[0] : c, c2 = k ? c[2] : c;
    put(p, n0, c0); put(q, m ? n[1] : n, k ? c[1] : c); put(r, n2, c2); put(p, n0, c0); put(r, n2, c2); put(s, m ? n[3] : n, k ? c[3] : c);
  };
  return H;
}
const NONE = [0, 0, 0];

g.Hologram3D = function (canvas, lost) {
  const o = { alpha: false, antialias: true, stencil: true, premultipliedAlpha: true, powerPreference: "high-performance" };
  const gl = canvas.getContext("webgl", o);
  if (!gl) return null;
  canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); lost(); });
  const program = (v, f, names) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); }
    names.at.forEach((n, i) => gl.bindAttribLocation(p, i, n));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("webgl: " + gl.getProgramInfoLog(p));
    return Object.assign({ p }, Object.fromEntries(names.un.map(n => [n, gl.getUniformLocation(p, n)])));
  };
  const solid = program(VS, FS, { at: ["p", "n", "c"], un: [...PLACE, "eye", "light", "shade"] }), pasted = program(TVS, TFS, { at: ["p", "u"], un: [...PLACE, "t", "a"] }), back_ = program(BVS, BFS, { at: ["p", "u"], un: ["t"] });
  const buffer = gl.createBuffer();
  /* reading back needs exact numbers in the graphics chip; where it has none, the slower way is taken */
  const exact = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT), quick = exact && exact.precision > 20;
  let small = null, down = null, bench_ = null;
  if (quick) try { small = program(BVS, SMALL, { at: ["p", "u"], un: ["t", "to", "gap"] }); down = program(DOWNV, DOWNF, { at: ["p", "u", "d"], un: ["t", "tone"] }); } catch (e) { small = down = null; }
  const texture = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  const film = texture(), faces = {}; // the camera picture, and the drawn faces of the instruments
  const marks = heap(), things = heap(), veils = heap();
  let filmed = false, sheets, eye, cm = null;

  function upload(t, src, premultiply) {
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiply);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  }
  function stand(P, shadow) { // where the paper is, for the shapes that stand on it
    gl.uniformMatrix4fv(P.m, false, cm.m); gl.uniform3fv(P.O, cm.O); gl.uniform3fv(P.X, cm.X); gl.uniform3fv(P.Y, cm.Y); gl.uniform1f(P.s, cm.s); gl.uniform1f(P.bent, cm.bend ? 1 : 0);
    if (cm.bend) { const B = cm.bend; gl.uniform3fv(P.E, B.eye); gl.uniform3fv(P.G, cm.ground); gl.uniform3f(P.A, B.x0, B.y0, B.wide); gl.uniform1fv(P.C, new Float32Array(B.C)); }
    gl.uniform3f(P.drop, shadow ? shadow[0] : 0, shadow ? shadow[1] : 0, shadow ? 1 : 0);
  }
  function drawHeap(H, shade, shadow) {
    if (!H.n) return;
    gl.useProgram(solid.p); stand(solid, shadow);
    gl.uniform3fv(solid.eye, eye); gl.uniform3fv(solid.light, LIGHT); gl.uniform1f(solid.shade, shade || 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, H.a.subarray(0, H.n), gl.DYNAMIC_DRAW);
    [0, 1, 2].forEach(i => gl.enableVertexAttribArray(i));
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 40, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 40, 12); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 40, 24);
    gl.drawArrays(gl.TRIANGLES, 0, H.n / 10);
  }
  /* a drawn face on four corners, cut into strips so that it can follow a curved page */
  function paste(t, corners, uv, alpha) {
    gl.useProgram(pasted.p); stand(pasted);
    gl.uniform1i(pasted.t, 0); gl.uniform1f(pasted.a, alpha);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
    const n = cm.bend ? 10 : 1, v = [], at = (i, k) => { const a = i / n, side = q => k ? mixed(q[3], q[2], a) : mixed(q[0], q[1], a); v.push(...side(corners), ...side(uv)); };
    for (let i = 0; i < n; i++) { at(i, 0); at(i + 1, 0); at(i + 1, 1); at(i, 0); at(i + 1, 1); at(i, 1); }
    put_(v, [[0, 3], [1, 2]]);
  }
  const mixed = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  /* corners straight to the chip: parts = [[attribute, how many numbers], ...] */
  function put_(v, parts) {
    const each = parts.reduce((t, p) => t + p[1], 0); let from = 0;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, v instanceof Float32Array ? v : new Float32Array(v), gl.DYNAMIC_DRAW);
    for (let i = 0; i < 3; i++) if (i < parts.length) gl.enableVertexAttribArray(i); else gl.disableVertexAttribArray(i);
    for (const [i, n] of parts) { gl.vertexAttribPointer(i, n, gl.FLOAT, false, 4 * each, 4 * from); from += n; }
    gl.drawArrays(gl.TRIANGLES, 0, v.length / each);
  }
  /* a picture of w x h grey dots is drawn aside and read back */
  function read(w, h, draw) {
    if (!bench_) bench_ = { t: texture(), f: gl.createFramebuffer(), w: 0, h: 0 };
    const W = Math.ceil(w / 4), B = bench_;
    if (B.w < W || B.h < h) { B.w = Math.max(B.w, W); B.h = Math.max(B.h, h); gl.bindTexture(gl.TEXTURE_2D, B.t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, B.w, B.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, B.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, B.t, 0); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, B.f); gl.viewport(0, 0, W, h);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, film);
    draw(W);
    const out = new Uint8Array(4 * W * h); gl.readPixels(0, 0, W, h, gl.RGBA, gl.UNSIGNED_BYTE, out);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (4 * W === w) return out;
    const d = new Uint8Array(w * h); for (let y = 0; y < h; y++) d.set(out.subarray(4 * W * y, 4 * W * y + w), y * w);
    return d;
  }
  const FULL = [-1, -1, 0, 0, 1, -1, 1, 0, 1, 1, 1, 1, -1, -1, 0, 0, 1, 1, 1, 1, -1, 1, 0, 1];

  /* ---------- shapes ---------- */
  function tube(p, q, r, s, colour, a = 1, sides = 12, capped = true) {
    const ax = unit(sub(q, p)), u = unit(cross(ax, Math.abs(ax[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), v = cross(ax, u), c = [...colour, a], ring = [];
    for (let i = 0; i <= sides; i++) { const t = 2 * Math.PI * i / sides; ring.push(add([u[0] * Math.cos(t), u[1] * Math.cos(t), u[2] * Math.cos(t)], v, Math.sin(t))); }
    for (let i = 0; i < sides; i++) {
      const n = ring[i], m = ring[i + 1], hard = sides === 6 ? unit(add(n, m)) : null; // a pencil has six flat sides
      things.quad(add(p, n, r), add(p, m, r), add(q, m, s), add(q, n, s), hard ? hard : [n, m, m, n], c);
      if (capped) { if (s) things.tri(q, add(q, n, s), add(q, m, s), ax, ax, ax, c, c, c); if (r) things.tri(p, add(p, n, r), add(p, m, r), ax, ax, ax, c, c, c); }
    }
  }
  function ball(p, r, colour, a = 1) {
    const at = (i, j) => { const t = Math.PI * i / 6, f = 2 * Math.PI * j / 10; return [Math.sin(t) * Math.cos(f), Math.sin(t) * Math.sin(f), Math.cos(t)]; }, c = [...colour, a];
    for (let i = 0; i < 6; i++) for (let j = 0; j < 10; j++) { const n = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; things.quad(...n.map(v => add(p, v, r)), n, c); }
  }
  /* a flat bar with straight sides; f is its foot print, four corners [x, y] */
  function slab(f, z0, z1, colour, a) {
    const c = [...colour, a], up = z => f.map(p => [p[0], p[1], z]), lo = up(z0), hi = up(z1);
    const n = cm.bend ? 10 : 1;
    for (let i = 0; i < n; i++) things.quad(lerp(hi[0], hi[1], i / n), lerp(hi[0], hi[1], (i + 1) / n), lerp(hi[3], hi[2], (i + 1) / n), lerp(hi[3], hi[2], i / n), [0, 0, 1], c);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, e = unit(sub(lo[j], lo[i])), m = i % 2 ? 1 : n; for (let k = 0; k < m; k++) things.quad(lerp(lo[i], lo[j], k / m), lerp(lo[i], lo[j], (k + 1) / m), lerp(hi[i], hi[j], (k + 1) / m), lerp(hi[i], hi[j], k / m), [e[1], -e[0], 0], c); }
  }
  /* a line lying on the paper: width in cm; soft = fading towards both sides */
  function ribbon(line, width, colour, a, soft, z = 0.01) {
    const side = line.map((p, i) => { const q = line[Math.max(0, i - 1)], r = line[Math.min(line.length - 1, i + 1)], d = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1; return [-(r[1] - q[1]) / d, (r[0] - q[0]) / d]; });
    const at = (i, k) => [line[i][0] + side[i][0] * k * width / 2, line[i][1] + side[i][1] * k * width / 2, z], c = [...colour, a], no = [...colour, 0];
    for (let i = 0; i + 1 < line.length; i++) {
      if (!soft) { marks.quad(at(i, -1), at(i + 1, -1), at(i + 1, 1), at(i, 1), NONE, c); continue; }
      marks.quad(at(i, -1), at(i + 1, -1), at(i + 1, 0), at(i, 0), NONE, [no, no, c, c]); marks.quad(at(i, 0), at(i + 1, 0), at(i + 1, 1), at(i, 1), NONE, [c, c, no, no]);
    }
  }
  /* light rising from a line */
  function veil(line, tall, colour, a) {
    for (let i = 0; i + 1 < line.length; i++) { const p = line[i], q = line[i + 1], c = [...colour, a], no = [...colour, 0]; veils.quad([...p, 0], [...q, 0], [...q, tall], [...p, tall], NONE, [c, c, no, no]); }
  }
  function disc(p, r, colour, a, z = 0.012, inner = 0) {
    const c = [...colour, a];
    for (let i = 0; i < 20; i++) { const [t, u] = [i, i + 1].map(k => [Math.cos(k * Math.PI / 10), Math.sin(k * Math.PI / 10)]), at = (v, k) => [p[0] + v[0] * k, p[1] + v[1] * k, z]; marks.quad(at(t, inner), at(u, inner), at(u, r), at(t, r), NONE, c); }
  }

  /* ---------- the instruments ---------- */
  const METAL = hex("#8b95b2"), GOLD = hex("#d9a441"), DARK = hex("#262d42"), WOOD = hex("#e8cfa4"), BODY = hex("#f4c95d"), CLEAR = hex("#e6ebff");
  function pencil(p) {
    const lean = unit([0.5, -0.42, 1.05]), at = d => add([p[0], p[1], 0], lean, d);
    tube(at(0), at(0.22), 0.012, 0.05, DARK); tube(at(0.22), at(0.75), 0.05, 0.155, WOOD, 1, 12, false);
    tube(at(0.75), at(3.7), 0.155, 0.155, BODY, 1, 6); tube(at(3.7), at(3.95), 0.16, 0.16, hex("#c9d2e6")); tube(at(3.95), at(4.25), 0.155, 0.14, hex("#ff9d92"));
  }
  /* c: where the needle stands, r: how far it is open, a: towards which side the pencil points */
  function compass(c, r, a, o) {
    if (o <= 0) return;
    const tip = [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a), 0], foot = [c[0], c[1], 0], leg = Math.max(4.1, 0.6 * r + 1.1), top = [(foot[0] + tip[0]) / 2, (foot[1] + tip[1]) / 2, Math.sqrt(leg * leg - r * r / 4)];
    const on = (q, k) => lerp(top, q, k);
    tube(top, on(foot, 0.84), 0.13, 0.095, METAL, o); tube(on(foot, 0.84), foot, 0.04, 0.012, hex("#c4ccdf"), o);
    tube(top, on(tip, 0.6), 0.13, 0.1, METAL, o); tube(on(tip, 0.54), on(tip, 0.66), 0.165, 0.165, DARK, o);
    tube(on(tip, 0.5), on(tip, 0.88), 0.11, 0.11, GOLD, o, 6); tube(on(tip, 0.88), on(tip, 0.96), 0.11, 0.04, WOOD, o); tube(on(tip, 0.96), tip, 0.04, 0.01, DARK, o);
    ball(top, 0.23, DARK, o); tube(add(top, [0, 0, 0.15]), add(top, [0, 0, 0.8]), 0.085, 0.1, METAL, o);
    /* the opening, dashed on the paper */
    const n = Math.max(2, Math.round(r / 0.36));
    for (let i = 0; i < n; i++) ribbon([lerp(foot, tip, i / n), lerp(foot, tip, (i + 0.55) / n)].map(p => [p[0], p[1]]), 0.035, DARK, 0.6 * o);
  }
  /* the measuring face comes from the app's ruler, drawn once for each length; `above`: its body lies on that side of the line */
  const PX = 30, FINE = 4;
  function face(key, w, h, draw) {
    let f = faces[key];
    if (f && !draw.again) return f;
    if (!f) { f = faces[key] = { t: texture(), c: document.createElement("canvas") }; f.c.width = w * FINE; f.c.height = h * FINE; }
    const x = f.c.getContext("2d");
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, f.c.width, f.c.height); x.setTransform(FINE, 0, 0, FINE, 0, 0);
    draw(x); upload(f.t, f.c, true);
    return f;
  }
  function ruler(lend, p, q, value, centre, a) {
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, e = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], down = [e[1], -e[0]]; // to the right of the line as it runs
    const above = down[0] * (centre[0] - p[0]) + down[1] * (centre[1] - p[1]) > 0, W = Math.ceil((value + 1.2) * PX), H = 44;
    const f = face("ruler" + value.toFixed(2) + above, W, H, x => lend(x, { at: v => ({ x: 14 + v.x * PX, y: above ? H - 4 - v.y * PX : 4 - v.y * PX }), scale: PX, centre: { x: value / 2, y: above ? -1 : 1 }, width: W, height: H },
      kit => kit.ruler({ p: { x: 0, y: 0 }, q: { x: value, y: 0 }, value, plain: true, t0: 0, d: 2 }, 1)));
    const z = 0.13, side = above ? -1 : 1, at = (u, v) => [p[0] + e[0] * u + down[0] * v * side, p[1] + e[1] * u + down[1] * v * side];
    const foot = [at(-9 / PX, 2 / PX), at(value + 0.45, 2 / PX), at(value + 0.45, 36 / PX), at(-9 / PX, 36 / PX)];
    slab(foot, 0.01, z, CLEAR, 0.42 * a);
    const u0 = -14 / PX, u1 = (W - 14) / PX, v0 = -4 / PX, v1 = (H - 4) / PX, raise = c => [...c, z + 0.012];
    sheets.push({ t: f.t, a, corners: [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)].map(raise), uv: above ? [[0, 1], [1, 1], [1, 0], [0, 0]] : [[0, 0], [1, 0], [1, 1], [0, 1]] });
  }
  /* a gold pointer over the length to be read */
  function pointer(p, a) { tube([p[0], p[1], 0.18], [p[0], p[1], 0.62], 0.01, 0.13, GOLD, a); }
  function protractor(lend, v, a0, deg, sign, t, d) {
    const N = 300, R = 75, cmR = 3.3, k = cmR / R; // the app's protractor in a window this big has a radius of 75
    const draw = x => lend(x, { at: p => ({ x: N / 2 + p.x, y: N / 2 - p.y }), scale: 1, centre: { x: 0, y: 0 }, width: N, height: N }, kit => kit.protractor({ v: { x: 0, y: 0 }, a0: 0, deg, sign, t0: 0, d }, t));
    draw.again = true;
    const f = face("protractor", N, N, draw), c = Math.cos(a0), s = Math.sin(a0), at = (x, y, z) => [v[0] + (x * c - y * s) * k, v[1] + (x * s + y * c) * k, z], z = 0.12, fade = Math.min(1, t / 0.4, (d - t) / 0.5);
    /* the clear body, a half disc */
    const col = [...CLEAR, 0.34 * Math.max(0, fade)], up = [0, 0, 1];
    for (let i = 0; i < 24; i++) {
      const [p, q] = [i, i + 1].map(j => { const g_ = sign * Math.PI * j / 24; return [R * Math.cos(g_), R * Math.sin(g_)]; });
      things.tri(at(0, 0, z), at(p[0], p[1], z), at(q[0], q[1], z), up, up, up, col, col, col);
      const n = unit([p[0] * c - p[1] * s, p[0] * s + p[1] * c, 0]); things.quad(at(p[0], p[1], 0.01), at(q[0], q[1], 0.01), at(q[0], q[1], z), at(p[0], p[1], z), n, col);
    }
    const h = N / 2; sheets.push({ t: f.t, a: 1, corners: [at(-h, h, z + 0.01), at(h, h, z + 0.01), at(h, -h, z + 0.01), at(-h, -h, z + 0.01)], uv: [[0, 0], [1, 0], [1, 1], [0, 1]] });
  }

  /* ---------- one picture ---------- */
  function place(V, who, Tm) {
    const { R, t } = who.pose, B = who.bend, [ga, gb, gc] = B ? B.base : who.ground, at = p => [p[0], p[1], ga * p[0] + gb * p[1] + gc], O = at(Tm.map([0, 0])), X = sub(at(Tm.map([1, 0])), O), Y = sub(at(Tm.map([0, 1])), O), s = Tm.s;
    const col = [[R[0], R[3], R[6]], [R[1], R[4], R[7]], [R[2], R[5], R[8]], t];
    const a = 2 * V.k * who.F / V.W, b = 2 * (V.ox + V.k * (who.cx + 0.5)) / V.W - 1, c = -2 * V.k * who.F / V.H, d = 1 - 2 * (V.oy + V.k * (who.cy + 0.5)) / V.H, far = 8 * who.F, near = 0.04 * who.F;
    const m = []; col.forEach((v, i) => m.push(a * v[0] + b * v[2], c * v[1] + d * v[2], (far + near) / (far - near) * v[2] - (i === 3 ? 2 * far * near / (far - near) : 0), v[2]));
    const e = [0, 1, 2].map(i => -(R[i] * t[0] + R[3 + i] * t[1] + R[6 + i] * t[2])), f = [e[0] - O[0], e[1] - O[1]];
    return { m: new Float32Array(m), O, X, Y, s, bend: B, ground: who.ground, eye: [(f[0] * X[0] + f[1] * X[1]) / (s * s), (f[0] * Y[0] + f[1] * Y[1]) / (s * s), (O[2] - e[2]) / s] };
  }
  const kit = { tube, ball, slab, ribbon, veil, disc, pencil, compass, ruler, pointer, protractor, hex };
  return {
    /* the camera picture the pose was worked out from: the two are always shown together */
    film(video) { try { upload(film, video, false); filmed = true; } catch (e) { /* not ready yet */ } },
    quick: !!small,
    /* that picture in grey and smaller: w x h dots, k of them to one of the frame's (fw x fh) */
    copy(w, h, k, fw, fh) {
      return read(w, h, () => {
        gl.useProgram(small.p); gl.uniform1i(small.t, 0); gl.uniform4f(small.to, 1 / k / fw, 1 / k / fh, 0, 0); gl.uniform2f(small.gap, 0.25 / k / fw, 0.25 / k / fh);
        put_(FULL, [[0, 2], [1, 2]]);
      });
    },
    /* a handful of its dots in colour, for telling what light there is */
    few: () => read(4 * 40, 40, () => { gl.useProgram(back_.p); gl.uniform1i(back_.t, 0); put_(FULL, [[0, 2], [1, 2]]); }),
    /* and the paper as seen from straight above, as js/track.js asks for it */
    above(who, area, fw, fh, tone) {
      const N = g.Track.net(who, area), W4 = 4 * Math.ceil(area.w / 4), a = N.at, v = [], c = N.cell;
      const d = read(area.w, area.h, () => {
        const knot = (i, j, r, u) => { const x = i * c, y = j * c, k = 2 * (j * N.nx + i); // the first dot of four lies one and a half to the left of the middle of its pixel
          v.push(2 * (x + 0.5) / W4 - 1, 2 * (y + 0.5) / area.h - 1, (a[k] + 0.5) / fw, (a[k + 1] + 0.5) / fh, r[0], r[1], u[0], u[1]); };
        for (let j = 0; j + 1 < N.ny; j++) for (let i = 0; i + 1 < N.nx; i++) {
          const k = 2 * (j * N.nx + i), m = k + 2 * N.nx; if (!(a[k] + a[k + 2] + a[m] + a[m + 2] < 1e9)) continue;
          const r = [(a[k + 2] - a[k] + a[m + 2] - a[m]) / 2 / c / fw, (a[k + 3] - a[k + 1] + a[m + 3] - a[m + 1]) / 2 / c / fh], u = [(a[m] - a[k] + a[m + 2] - a[k + 2]) / 2 / c / fw, (a[m + 1] - a[k + 1] + a[m + 3] - a[k + 3]) / 2 / c / fh];
          for (const [p, q] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) knot(i + p, j + q, r, u);
        }
        gl.clearColor(0.784, 0.784, 0.784, 0.784); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(down.p); gl.uniform1i(down.t, 0); gl.uniform3fv(down.tone, tone || [0, 1, 0]); if (v.length) put_(v, [[0, 2], [1, 2], [2, 4]]);
      });
      return { d, w: area.w, h: area.h };
    },
    /* saver: 0 everything, 1 a coarser picture with one plain shadow, 2 the least there can be */
    draw(V, who, Tm, back, paint, saver = 0) {
      const fine = Math.min([2, 1.5, 1][saver], V.dpr), W = Math.round(V.W * fine), H = Math.round(V.H * fine);
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      gl.viewport(0, 0, W, H);
      marks.n = things.n = veils.n = 0; sheets = []; cm = place(V, who, Tm); eye = cm.eye;
      paint(kit);
      gl.clearColor(back[0], back[1], back[2], 1); gl.clearStencil(0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      if (filmed && !back.plain) {
        const x0 = 2 * V.ox / V.W - 1, x1 = 2 * (V.ox + V.fw * V.k) / V.W - 1, y0 = 1 - 2 * V.oy / V.H, y1 = 1 - 2 * (V.oy + V.fh * V.k) / V.H;
        gl.useProgram(back_.p); gl.uniform1i(back_.t, 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, film);
        put_([x0, y0, 0, 0, x1, y0, 1, 0, x1, y1, 1, 1, x0, y0, 0, 0, x1, y1, 1, 1, x0, y1, 0, 1], [[0, 2], [1, 2]]);
      }
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      drawHeap(marks);
      /* the shadow on the paper, softened by drawing it three times from slightly different lamps */
      gl.enable(gl.STENCIL_TEST);
      const lamps = [[[0, 0], [0.045, 0.03], [-0.035, 0.045]], [[0, 0]], []][saver];
      lamps.forEach(([dx, dy]) => {
        gl.clear(gl.STENCIL_BUFFER_BIT); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); // no place is darkened twice
        drawHeap(things, saver ? 0.26 : 0.13, [-(LIGHT[0] / LIGHT[2] + dx), -(LIGHT[1] / LIGHT[2] + dy)]);
      });
      gl.disable(gl.STENCIL_TEST);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      drawHeap(things);
      sheets.forEach(s => paste(s.t, s.corners, s.uv, s.a));
      if (saver < 2) { gl.depthMask(false); drawHeap(veils); gl.depthMask(true); }
    },
    forget() { filmed = false; }
  };
};
})(this);
