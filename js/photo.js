/* Reads the words in a photo of a question. The reading happens on this device (Tesseract.js);
   the picture is not sent anywhere. The reading engine and the letters of each language are
   downloaded the first time and then kept by the browser. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const SRC = "https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/tesseract.min.js";
/* the browser refuses the file if it is not exactly the one this app was tested with */
const SEAL = "sha384-2BQ3U3OdKOb0Uczxqr41I9UvZkzr4V9Hv8uSzMMZAlmhsFClvdZX5wi5fDCzG+tM";
const CODES = { en: "eng", hi: "hin", mr: "mar", gu: "guj", bn: "ben", ta: "tam", te: "tel", kn: "kan" };
const SIDE = 2200; // long side of the picture handed to the engine

/* slips the engine makes with signs, put right only where the text around them leaves no doubt */
function tidy(text) {
  return String(text || "")
    /* "LB = 55°" or "ZB = 609" is ∠B */
    .replace(/(?<![A-Za-z0-9])[LZ£∟]\s?([A-Z]{1,3})(?=\s*=\s*(?:\d{1,3}\s*(?:[°"”%*º˚]|o(?![a-z]))|(?:[2-9]\d|1\d\d)9(?!\d)))/g, "∠$1")
    /* the degree sign read as a quote mark, a percent sign or the letter o */
    .replace(/(∠\s*[A-Z]{1,3}\s*=\s*\d{1,3})\s*(?:["”%*º˚]|o(?![a-z]))/g, "$1°")
    /* or as a 9: no angle of a figure is more than 180, so "609" can only be 60° */
    .replace(/(∠\s*[A-Z]{1,3}\s*=\s*)([2-9]\d|1\d\d)9(?![\d.])/g, (all, before, n) => Number(n + "9") > 180 && Number(n) < 180 ? `${before}${n}°` : all)
    .replace(/[ \t]*\n[ \t]*/g, " ").replace(/\s{2,}/g, " ").trim();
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

/* the photo, the right way up and at a size the engine reads well */
async function picture(file) {
  const url = URL.createObjectURL(file), img = new Image();
  try { img.src = url; await img.decode(); }
  finally { URL.revokeObjectURL(url); }
  const k = Math.min(3, SIDE / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
  const x = c.getContext("2d");
  x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); // see-through pictures get white paper
  x.imageSmoothingQuality = "high"; x.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

/* file → the words in it, "" if nothing readable. langs: the language codes the student uses. */
async function read(file, langs, progress) {
  /* English first: letters, numbers and signs come out best that way */
  const want = [...new Set(["eng", ...[].concat(langs).map(l => CODES[l]).filter(Boolean)])];
  let shown = 0;
  report = m => {
    const share = m.status === "recognizing text" ? 0.4 + 0.6 * m.progress : 0.4 * m.progress;
    if (share > shown) { shown = share; progress(share); }
  };
  const canvas = await picture(file);
  const { data } = await (await engine(want)).recognize(canvas);
  const text = tidy(data.text);
  return data.confidence >= 35 && text.length >= 8 ? text : "";
}

const api = { read, tidy };
if (node) module.exports = api; else g.Photo = api;
})(this);
