/* The solid side of the hologram: camera picture, lines standing on the paper, and the ruler, compass, protractor
   and pencil as things with height, light and shadow. Everything is given in centimetres on the paper: x to the
   right, y up the page, z up off it. js/track.js says where the camera is; the faces of the ruler and the
   protractor are drawn by the app's own instruments. */
(function (g) {
"use strict";
const LIGHT = (() => { const v = [-0.35, 0.45, 1], d = Math.hypot(...v); return v.map(a => a / d); })();
const VS = `attribute vec3 p; attribute vec3 n; attribute vec4 c; uniform mat4 m; varying vec3 P; varying vec3 N; varying vec4 C;
void main(){ gl_Position = m * vec4(p, 1.); P = p; N = n; C = c; }`;
const FS = `precision mediump float; varying vec3 P; varying vec3 N; varying vec4 C; uniform vec3 eye; uniform vec3 light; uniform float shade;
void main(){ if (shade > 0.) { gl_FragColor = vec4(0., 0., 0., shade * C.a); return; }
  float len = length(N); vec3 col = C.rgb;
  if (len > .1) { vec3 n = N / len, v = normalize(eye - P); if (dot(n, v) < 0.) n = -n; float d = max(dot(n, light), 0.), s = pow(max(dot(n, normalize(light + v)), 0.), 40.); col = col * (.52 + .55 * d) + vec3(.38 * s); }
  gl_FragColor = vec4(col * C.a, C.a); }`;
const TVS = `attribute vec3 p; attribute vec2 u; uniform mat4 m; varying vec2 U; void main(){ gl_Position = m * vec4(p, 1.); U = u; }`;
const TFS = `precision mediump float; varying vec2 U; uniform sampler2D t; uniform float a; void main(){ gl_FragColor = texture2D(t, U) * a; }`;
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
  const solid = program(VS, FS, { at: ["p", "n", "c"], un: ["m", "eye", "light", "shade"] }), pasted = program(TVS, TFS, { at: ["p", "u"], un: ["m", "t", "a"] });
  const buffer = gl.createBuffer(), flat = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const texture = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  const film = texture(), faces = {}; // the camera picture, and the drawn faces of the instruments
  const marks = heap(), things = heap(), veils = heap();
  let filmed = false, sheets, M, eye, cm = null;

  function upload(t, src, premultiply) {
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiply);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  }
  function drawHeap(H, m, shade) {
    if (!H.n) return;
    gl.useProgram(solid.p);
    gl.uniformMatrix4fv(solid.m, false, m); gl.uniform3fv(solid.eye, eye); gl.uniform3fv(solid.light, LIGHT); gl.uniform1f(solid.shade, shade || 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, H.a.subarray(0, H.n), gl.DYNAMIC_DRAW);
    [0, 1, 2].forEach(i => gl.enableVertexAttribArray(i));
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 40, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 40, 12); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 40, 24);
    gl.drawArrays(gl.TRIANGLES, 0, H.n / 10);
  }
  function paste(t, corners, uv, m, alpha) {
    gl.useProgram(pasted.p);
    gl.uniformMatrix4fv(pasted.m, false, m); gl.uniform1i(pasted.t, 0); gl.uniform1f(pasted.a, alpha);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
    const v = []; for (const i of [0, 1, 2, 0, 2, 3]) v.push(...corners[i], ...uv[i]);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.DYNAMIC_DRAW);
    gl.disableVertexAttribArray(2); [0, 1].forEach(i => gl.enableVertexAttribArray(i));
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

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
    things.quad(...hi, [0, 0, 1], c);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, e = unit(sub(lo[j], lo[i])); things.quad(lo[i], lo[j], hi[j], hi[i], [e[1], -e[0], 0], c); }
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
  function place(V, who, Tm, z0) {
    const { R, t } = who.pose, O = Tm.map([0, 0]), X = Tm.map([1, 0]), Y = Tm.map([0, 1]), ex = [X[0] - O[0], X[1] - O[1]], ey = [Y[0] - O[0], Y[1] - O[1]], s = Tm.s;
    const cam = (x, y, z, w) => [0, 3, 6].map((i, j) => R[i] * x + R[i + 1] * y + R[i + 2] * z + w * t[j]);
    const col = [cam(ex[0], ex[1], 0, 0), cam(ey[0], ey[1], 0, 0), cam(0, 0, -s, 0), cam(O[0], O[1], 0, 1)];
    const a = 2 * V.k * who.F / V.W, b = 2 * (V.ox + V.k * who.cx) / V.W - 1, c = -2 * V.k * who.F / V.H, d = 1 - 2 * (V.oy + V.k * who.cy) / V.H, far = 8 * who.F, near = 0.04 * who.F;
    const m = []; col.forEach((v, i) => m.push(a * v[0] + b * v[2], c * v[1] + d * v[2], (far + near) / (far - near) * v[2] - (i === 3 ? 2 * far * near / (far - near) : 0), v[2]));
    const e = [0, 1, 2].map(i => -(R[i] * t[0] + R[3 + i] * t[1] + R[6 + i] * t[2])), f = [e[0] - O[0], e[1] - O[1]];
    return { m: new Float32Array(m), eye: [(f[0] * ex[0] + f[1] * ex[1]) / (s * s), (f[0] * ey[0] + f[1] * ey[1]) / (s * s), -e[2] / s] };
  }
  const kit = { tube, ball, slab, ribbon, veil, disc, pencil, compass, ruler, pointer, protractor, hex };
  return {
    /* the camera picture the pose was worked out from: the two are always shown together */
    film(video) { try { upload(film, video, false); filmed = true; } catch (e) { /* not ready yet */ } },
    /* saver: 0 everything, 1 a coarser picture with one plain shadow, 2 the least there can be */
    draw(V, who, Tm, back, paint, saver = 0) {
      const fine = Math.min([2, 1.5, 1][saver], V.dpr), W = Math.round(V.W * fine), H = Math.round(V.H * fine);
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      gl.viewport(0, 0, W, H);
      marks.n = things.n = veils.n = 0; sheets = []; cm = place(V, who, Tm); M = cm.m; eye = cm.eye;
      paint(kit);
      gl.clearColor(back[0], back[1], back[2], 1); gl.clearStencil(0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      if (filmed && !back.plain) {
        const x0 = 2 * V.ox / V.W - 1, x1 = 2 * (V.ox + V.fw * V.k) / V.W - 1, y0 = 1 - 2 * V.oy / V.H, y1 = 1 - 2 * (V.oy + V.fh * V.k) / V.H;
        paste(film, [[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]], [[0, 0], [1, 0], [1, 1], [0, 1]], flat, 1);
      }
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      drawHeap(marks, M);
      /* the shadow on the paper, softened by drawing it three times from slightly different lamps */
      gl.enable(gl.STENCIL_TEST);
      const lamps = [[[0, 0], [0.045, 0.03], [-0.035, 0.045]], [[0, 0]], []][saver];
      lamps.forEach(([dx, dy]) => {
        gl.clear(gl.STENCIL_BUFFER_BIT); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); // no place is darkened twice
        const sx = -(LIGHT[0] / LIGHT[2] + dx), sy = -(LIGHT[1] / LIGHT[2] + dy), S = new Float32Array(16);
        for (let r = 0; r < 4; r++) { S[r] = M[r]; S[4 + r] = M[4 + r]; S[8 + r] = sx * M[r] + sy * M[4 + r]; S[12 + r] = M[12 + r]; }
        drawHeap(things, S, saver ? 0.26 : 0.13);
      });
      gl.disable(gl.STENCIL_TEST);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      drawHeap(things, M);
      sheets.forEach(s => paste(s.t, s.corners, s.uv, M, s.a));
      if (saver < 2) { gl.depthMask(false); drawHeap(veils, M); gl.depthMask(true); }
    },
    forget() { filmed = false; }
  };
};
})(this);
