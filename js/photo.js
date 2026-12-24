/* Reads the words in a photo of a question. The reading happens on this device (Tesseract.js);
   the picture is not sent anywhere. The reading engine and the letters of each language are
   downloaded the first time and then kept by the browser. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const Clean = node ? require("./clean.js") : g.Clean;
const SRC = "https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/tesseract.min.js";
/* the browser refuses the file if it is not exactly the one this app was tested with */
const SEAL = "sha384-2BQ3U3OdKOb0Uczxqr41I9UvZkzr4V9Hv8uSzMMZAlmhsFClvdZX5wi5fDCzG+tM";
const CODES = { en: "eng", hi: "hin", mr: "mar", gu: "guj", bn: "ben", ta: "tam", te: "tel", kn: "kan" };
const SIDE = 2200; // long side of the picture that is cleaned
const LETTER = 34; // height of a small letter in the picture handed to the engine

/* slips the engine makes with signs, put right only where the text around them leaves no doubt */
const DEG = "(?:[°\"“”'’%*º˚⁰]|o(?![a-z]))";
function tidy(text) {
  return String(text || "")
    /* ∠ read as L, Z, £, « or 2 in "LB = 55°", "«D=30°", "2PQR = 115°" */
    .replace(new RegExp("(?<![A-Za-z0-9])(?:[LZz£«∟<¢(]|2)\\s?([A-Z]{1,3})(?=\\s*=\\s*(?:\\d{1,3}\\s*" + DEG + "|(?:[2-9]\\d|1\\d\\d)9(?!\\d)))", "g"), "∠$1")
    .replace(/[£«∟]\s?[Z<]?(?=[A-Z]{3}(?![A-Za-z]))|[£«]\s?(?=[A-Z]{1,2}(?![A-Za-z]))|[<¢](?=[A-Z]{3}(?![A-Za-z]))/g, "∠")
    /* the degree sign read as a quote mark, a percent sign or the letter o */
    .replace(new RegExp("(∠\\s*[A-Z]{1,3}\\s*=\\s*\\d{1,3})\\s*" + DEG, "g"), "$1°")
    .replace(new RegExp("(\\b(?:angle|measures?d?|measuring)\\b[^.\\d]{0,24}\\d{1,3})\\s*[\"“”%*º˚⁰]", "gi"), "$1°")
    /* or as a 9: no angle of a figure is more than 180, so "609" can only be 60° */
    .replace(/(∠\s*[A-Z]{1,3}\s*=\s*)([2-9]\d|1\d\d)9(?![\d.])/g, (all, before, n) => Number(n + "9") > 180 && Number(n) < 180 ? `${before}${n}°` : all)
    /* "~" between two triangles read as "=" or a dash */
    .replace(/((?:Δ|∆|△|(?<![A-Za-z])A)\s?[A-Z]{3})\s*[=\-–—]\s*(?=(?:Δ|∆|△|A)\s?[A-Z]{3}(?![A-Za-z]))/g, "$1 ~ ")
    .replace(/(\d)\s*em\b/g, "$1 cm")
    /* "tangent to the circle" read as "tangent 10 the circle", and "side 5 cm" as "side S5 cm" */
    .replace(/\b10(?=\s+(?:the|this)\s+circle\b)/g, "to")
    .replace(/(\bsides?(?:\s+of)?\s+)S(?=\d)/g, "$1").replace(/(\bsides?(?:\s+of)?\s+)S(?=\s?cm\b)/g, "$15")
    .replace(/(\bangles?\s+)2(?=[A-Z]{3}(?![A-Za-z]))/g, "$1∠").replace(/(?<![A-Za-z0-9])(?:2[Zz]|[Zz]2|[Zz]£)(?=[A-Z]{3}(?![A-Za-z]))/g, "∠").replace(/(\bangles?\s+)[L2Zz<¢£](?=[A-Z]{3}(?![A-Za-z]))/g, "$1∠")
    /* bits of the sign left standing in front of it */
    .replace(/(?<![A-Za-z0-9])[Z£«¢]+\s?(?=∠)/g, "")
    /* three capitals and a number with a quote after it is an angle in degrees */
    .replace(/(?<![A-Za-z∠])([A-Z]{3}\s*=\s*\d{1,3})\s*["“”˚º⁰]/g, "$1°")
    /* between two stacked fractions only an "=" can stand */
    .replace(/(?<![A-Za-z])([A-Z]{2}\/[A-Z]{2})[^0-9A-Za-z()∠Δ]{0,8}(?=\d{1,2}\/\d{1,2}(?!\d))/g, "$1 = ")
    /* words that a poor picture often turns into non-words */
    .replace(/\b(?:wircle|cwcle|arcle|uircle|clrcle|cirde|circie)\b/g, "circle").replace(/\bpont\b/g, "point").replace(/\bradws\b/g, "radius")
    .replace(/[ \t]*\n[ \t]*/g, " ").replace(/\s{2,}/g, " ").trim();
}

/* a page often holds several questions: each begins with its number */
const NUMBER = /^\s*(?:[|:._*•'"-]+\s*)?(?:(?:Q|Que?s?|प्र)\.?\s*)?(?:\(\s*(?:\d{1,2}|[ivxIVX]{1,4}|[a-hA-H])\s*\)|(?:\d{1,2}|[ivx]{1,4})\s*[.)](?!\d)|[a-h]\)(?!\w))/;
function questions(lines) {
  const blocks = [];
  for (const line of lines) {
    const starts = NUMBER.test(line);
    if (starts || !blocks.length) blocks.push({ numbered: starts, lines: [] });
    blocks[blocks.length - 1].lines.push(line);
  }
  /* a number alone on its line, or a heading above the first number, is not a question */
  const found = blocks.filter(b => b.numbered).map(b => tidy(b.lines.join("\n"))).filter(t => t.replace(/[^\p{L}]/gu, "").length >= 12);
  return found.length > 1 ? found : [];
}

let script = null, worker = null, loaded = "", report = () => {};
const load = () => script || (script = new Promise((ok, bad) => {
  if (g.Tesseract) return ok();
  const s = document.createElement("script");
  s.src = SRC; s.integrity = SEAL; s.crossOrigin = "anonymous";
  s.onload = () => ok();
  s.onerror = () => { script = null; s.remove(); bad(new Error("the photo reader could not be downloaded")); };
  document.head.append(s);
}));

async function engine(langs) {
  await load();
  if (worker && loaded === langs.join("+")) return worker;
  if (worker) { const old = worker; worker = null; await old.terminate(); }
  worker = await new Promise((ok, bad) => {
    const timer = setTimeout(() => bad(new Error("the photo reader took too long to start")), 120000);
    const done = fn => value => { clearTimeout(timer); fn(value); };
    g.Tesseract.createWorker(langs, 1, { logger: m => report(m), errorHandler: done(bad) }).then(done(ok), done(bad));
  });
  loaded = langs.join("+");
  return worker;
}

/* ---------- the picture ---------- */
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const pen = c => { const x = c.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high"; return x; };

/* the photo, the right way up and at a size that can be worked on */
async function picture(file) {
  const url = URL.createObjectURL(file), img = new Image();
  try { img.src = url; await img.decode(); }
  finally { URL.revokeObjectURL(url); }
  const k = Math.min(3, SIDE / Math.max(img.naturalWidth, img.naturalHeight));
  const c = canvas(img.naturalWidth * k, img.naturalHeight * k), x = pen(c);
  x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); // see-through pictures get white paper
  x.drawImage(img, 0, 0, c.width, c.height);
  return c;
}
function grey(c) {
  const rgba = pen(c).getImageData(0, 0, c.width, c.height).data, data = new Uint8Array(c.width * c.height);
  let light = 0;
  for (let i = 0, j = 0; i < data.length; i++, j += 4) light += data[i] = (rgba[j] * 299 + rgba[j + 1] * 587 + rgba[j + 2] * 114) / 1000;
  if (light / data.length < 110) for (let i = 0; i < data.length; i++) data[i] = 255 - data[i]; // light writing on a dark screen
  return { data, w: c.width, h: c.height };
}
function painted({ data, w, h }, k = 1) {
  const c = canvas(w, h), x = pen(c), img = x.createImageData(w, h);
  for (let i = 0, j = 0; i < data.length; i++, j += 4) { img.data[j] = img.data[j + 1] = img.data[j + 2] = data[i]; img.data[j + 3] = 255; }
  x.putImageData(img, 0, 0);
  if (k === 1) return c;
  const out = canvas(w * k, h * k), y = pen(out);
  y.drawImage(c, 0, 0, out.width, out.height);
  return out;
}
/* turns the picture so the lines of writing are level */
function level(flat, angle) {
  const src = painted(flat), cos = Math.abs(Math.cos(angle)), sin = Math.abs(Math.sin(angle));
  const c = canvas(flat.w * cos + flat.h * sin, flat.w * sin + flat.h * cos), x = pen(c);
  x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
  x.translate(c.width / 2, c.height / 2); x.rotate(-angle); x.drawImage(src, -flat.w / 2, -flat.h / 2);
  return grey(c);
}
/* pale grey writing is made darker: the engine can pass over a whole line of it */
function sharpen(p) {
  const hist = new Uint32Array(256);
  let ink = 0, dark = 0, seen = 0;
  for (const v of p.data) if (v < 200) { hist[v]++; ink++; }
  while (dark < 199 && seen + hist[dark] < ink * 0.05) seen += hist[dark++]; // how dark the darkest ink is
  if (dark <= 80) return p;
  const lo = dark - 20;
  for (let i = 0; i < p.data.length; i++) { const v = (p.data[i] - lo) * 255 / (220 - lo); p.data[i] = v < 0 ? 0 : v > 255 ? 255 : v; }
  return p;
}
function prepare(c) {
  let flat = Clean.flatten(grey(c)), found = Clean.analyse(flat);
  if (Math.abs(found.tilt) > 0.005) { flat = level(flat, found.tilt); found = Clean.analyse(flat); }
  const { H, labels, keep, parts } = found;
  const k = Math.min(3.5, Math.max(0.4, LETTER / H), 3200 / Math.max(flat.w, flat.h));
  const page = Clean.only(flat, labels, keep, H, 0.9, parts.map(p => p.bar), Clean.gaps(keep, H));
  if (!page) return { image: painted(flat), parts: [], dots: [] };
  return {
    image: painted(sharpen(page), k),
    dots: Clean.points(flat, labels, keep, H).map(d => ({ x: (d.x - page.x0) * k, y: (d.y - page.y0) * k })),
    parts: parts.map(p => {
      const top = Clean.only(flat, labels, new Set(p.over), H, 0.5), under = Clean.only(flat, labels, new Set(p.under), H, 0.5);
      return { x: ((p.bar.x0 + p.bar.x1) / 2 - page.x0) * k, y: ((p.bar.y0 + p.bar.y1) / 2 - page.y0) * k, equals: p.equals, top: painted(top, k), under: painted(under, k) };
    })
  };
}

/* ---------- reading ---------- */
async function words(worker, image, mode, only) {
  await worker.setParameters({ tessedit_pageseg_mode: mode, tessedit_char_whitelist: only || "" });
  return (await worker.recognize(image, {}, { blocks: true, text: true })).data;
}
/* a dot seen in the picture between two figures that were read without it is a decimal point */
function mend(words, dot) {
  const all = words.flatMap((w, n) => w.symbols.map((c, i) => ({ n, i, text: c.text, mid: (c.bbox.x0 + c.bbox.x1) / 2 })));
  const at = all.findIndex(c => c.mid > dot.x), a = all[at - 1], b = all[at];
  if (!a || !b || !/^\d$/.test(a.text) || !/^\d$/.test(b.text)) return;
  const before = words[a.n].symbols.slice(0, a.i + 1).map(c => c.text).join("");
  if (a.n === b.n) words[a.n].text = before + "." + words[a.n].symbols.slice(a.i + 1).map(c => c.text).join("");
  else { words[a.n].text = before + "." + words[b.n].text; words[a.n].symbols = words[a.n].symbols.concat(words[b.n].symbols); words.splice(b.n, 1); }
}
/* the lines as the engine found them, with each stacked fraction and lost decimal point put back */
const BARE = /^(?:Q\.?)?\(?(?:\d{1,2}|[ivx]{1,4}|[a-h])[.)\]]$/i;
function compose(data, fractions, dots) {
  const lines = (data.blocks || []).flatMap(b => b.paragraphs).flatMap(p => p.lines).map(l => {
    const words = l.words.map(w => ({ bbox: w.bbox, text: w.text, symbols: w.symbols || [] }));
    for (const d of dots || []) if (d.y > l.bbox.y0 && d.y < l.bbox.y1) mend(words, d);
    return { y0: l.bbox.y0, y1: l.bbox.y1, x0: l.bbox.x0, x1: l.bbox.x1, words: words.map(w => ({ x: (w.bbox.x0 + w.bbox.x1) / 2, text: w.text })) };
  });
  /* question numbers printed in a column of their own go back in front of their lines */
  for (const n of lines.filter(l => l.words.length && l.words.every(w => BARE.test(w.text)))) {
    const beside = lines.filter(l => l !== n && !l.words.every(w => BARE.test(w.text)) && l.x0 > n.x1 && Math.min(l.y1, n.y1) - Math.max(l.y0, n.y0) > 0.5 * (n.y1 - n.y0))
      .sort((a, b) => a.x0 - b.x0)[0];
    if (!beside) continue;
    beside.words.unshift(...n.words); beside.x0 = n.x0;
    lines.splice(lines.indexOf(n), 1);
  }
  for (const f of fractions) {
    let best = null, gap = Infinity;
    for (const l of lines) { const d = (f.y < l.y0 ? l.y0 - f.y : f.y > l.y1 ? f.y - l.y1 : 0) + 0.01 * Math.max(0, l.x0 - f.x, f.x - l.x1); if (d < gap) { gap = d; best = l; } }
    if (!best || gap > 60) { best = { y0: f.y, y1: f.y, words: [] }; lines.push(best); lines.sort((a, b) => a.y0 - b.y0); }
    const at = best.words.findIndex(w => w.x > f.x);
    best.words.splice(at < 0 ? best.words.length : at, 0, { x: f.x, text: f.text });
  }
  return lines.map(l => l.words.map(w => w.text).join(" ")).filter(t => t.trim());
}

/* one reading of the picture: cleaned first, or exactly as it was taken */
async function look(worker, photo, cleaned, latin, step) {
  const { image, parts, dots } = cleaned ? prepare(photo) : { image: photo, parts: [], dots: [] };
  step(0, 1 + parts.length * 2);
  const data = await words(worker, image, cleaned ? "3" : "6");
  const fractions = [];
  /* one half of a fraction is looked at twice, the second time larger and with more room around it.
     A figure is taken only if both looks agree (or one is very sure): otherwise the fraction is left
     out, so the app asks for the ratio instead of drawing a wrong one. */
  const half = async c => {
    const read = async (image, mode) => { const d = await words(worker, image, mode, latin); return { text: d.confidence < 20 ? "" : d.text.replace(/\s+/g, ""), sure: d.confidence }; };
    const big = canvas(c.width * 2 + 40, c.height * 2 + 40), x = pen(big);
    x.fillStyle = "#fff"; x.fillRect(0, 0, big.width, big.height); x.drawImage(c, 20, 20, c.width * 2, c.height * 2);
    const one = await read(c, "7"), two = await read(big, "8");
    if (one.text && two.text) return one.text === two.text ? one.text : "";
    const only = one.text ? one : two;
    return only.sure >= (/\d/.test(only.text) ? 85 : 60) ? only.text : "";
  };
  let done = 0;
  for (const p of parts) {
    step(++done, 1 + parts.length * 2);
    const top = await half(p.top);
    step(++done, 1 + parts.length * 2);
    const under = await half(p.under);
    /* a figure read as the letter that looks like it */
    const figure = (t, other) => /^\d+$/.test(other) && /^[SOIl]$/.test(t) ? { S: "5", O: "0", I: "1", l: "1" }[t] : t;
    if (top && under) fractions.push({ x: p.x, y: p.y, text: (p.equals ? "= " : "") + figure(top, under) + "/" + figure(under, top) });
  }
  const lines = compose(data, fractions, dots), text = tidy(lines.join("\n"));
  const readable = data.confidence >= 35 && text.length >= 8;
  return { text: readable ? text : "", questions: readable ? questions(lines) : [], confidence: data.confidence };
}

/* In an Indian-language question a stray little English "word" (वृत्त can come out as "ga") is a word
   that was not read. It is reported, because without it part of the question could be left out. */
const PLAIN = /^(?:cm|mm|km|seg|ray|arc|sin|cos|tan|cot|sec|and|or|the|of|at|to|on|in|an|is|be|so|it)$/;
function unread(text) {
  const s = String(text || ""), indic = (s.match(/[\u0900-\u0D7F]/g) || []).length;
  if (indic <= (s.match(/[A-Za-z]/g) || []).length) return [];
  return (s.match(/(?<![A-Za-z0-9])(?:[a-z]{2,3}|\d[a-z]{1,2})(?![A-Za-z0-9])/g) || []).filter(w => !PLAIN.test(w));
}

/* file → { text, questions, choices } with text "" if nothing readable. langs: the language codes the
   student uses. judge: words → the figure they ask for, or "" if they cannot be understood. */
async function read(file, langs, progress, judge = () => "") {
  /* English first: letters, numbers and signs come out best that way */
  const want = [...new Set(["eng", ...[].concat(langs).map(l => CODES[l]).filter(Boolean)])];
  const looks = want.length > 1 ? 2 : 1;
  let shown = 0, turn = 0, stage = 0, stages = 1;
  report = m => {
    const share = m.status === "recognizing text" ? 0.4 + 0.6 * (turn + (stage + m.progress) / stages) / looks : 0.4 * m.progress;
    if (share > shown) { shown = share; progress(Math.min(1, share)); }
  };
  const photo = await picture(file);
  const ready = await engine(want);
  const latin = want.length === 1 ? "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789" : "";
  const step = (n, of) => { stage = n; stages = of; };
  const cleaned = await look(ready, photo, true, latin, step);
  if (looks === 1) return cleaned;
  /* For an Indian language the picture is also read as it was taken: the cleaning can spoil small marks. */
  turn = 1; step(0, 1);
  const taken = await look(ready, photo, false, latin, step);
  const both = [cleaned, taken];
  if (cleaned.questions.length || taken.questions.length) {
    const score = r => r.questions.filter(judge).length * 100 + r.questions.length;
    return score(taken) > score(cleaned) ? taken : cleaned;
  }
  const understood = both.filter(r => judge(r.text));
  if (!understood.length) return cleaned.text ? cleaned : taken;
  /* two readings that ask for different figures: the student says which one is in the book */
  if (new Set(understood.map(r => judge(r.text))).size > 1) return Object.assign({}, understood[0], { choices: understood.map(r => r.text) });
  return understood[0];
}

const api = { read, tidy, questions, unread, prepare, picture, look };
if (node) module.exports = api; else g.Photo = api;
})(this);
