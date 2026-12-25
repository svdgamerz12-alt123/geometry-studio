/* The AI solver (Beta). The AI only reads the question; this file sends it, then has the reading
   checked and the answer worked out here, on the device. Nothing is sent unless the person turned
   the setting on and tapped the button. */
(function (g) {
"use strict";
/* the address of the AI server (worker/). While it is empty, the setting is not shown at all. */
const SERVER = "";
/* the checker, the figure builder and the lesson writer are fetched only when first wanted */
const PARTS = ["engine", "facts", "lesson"];
let loading = null;
const add = src => new Promise((done, fail) => {
  const s = document.createElement("script");
  s.src = src; s.onload = done; s.onerror = () => { s.remove(); fail(new Error(src)); };
  document.head.append(s);
});
const load = () => loading || (loading = PARTS.reduce((before, name) => before.then(() => add(`js/solve/ai/${name}.js`)), Promise.resolve())
  .catch(e => { loading = null; throw e; }));

/* a phone photo is far bigger than the model needs */
async function shrink(file) {
  const picture = await createImageBitmap(file, { imageOrientation: "from-image" });
  for (const [side, quality] of [[1600, 0.85], [1280, 0.8], [1000, 0.7]]) {
    const k = Math.min(1, side / Math.max(picture.width, picture.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(picture.width * k); canvas.height = Math.round(picture.height * k);
    canvas.getContext("2d").drawImage(picture, 0, 0, canvas.width, canvas.height);
    const data = canvas.toDataURL("image/jpeg", quality);
    if (data.length < 1400000) return data;
  }
  return null;
}
async function send(body) {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 90000);
  try {
    const res = await fetch(api.url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: stop.signal });
    const got = await res.json();
    return got && got.ok ? got : { ok: false, error: (got && got.error) || "busy" };
  } catch (e) {
    return { ok: false, error: e && e.name === "AbortError" ? "slow" : navigator.onLine === false ? "offline" : "busy" };
  } finally { clearTimeout(timer); }
}
/* building the figure takes a moment of hard work, so it is done beside the page */
function figure(f) {
  return new Promise(done => {
    const worker = new Worker("js/solve/ai/worker.js");
    const end = result => { clearTimeout(timer); worker.terminate(); done(result); };
    const timer = setTimeout(() => end({ ok: false, why: "slow" }), 45000);
    worker.onmessage = e => end(e.data.result);
    worker.onerror = () => end({ ok: false, why: "error" });
    worker.postMessage({ f });
  });
}

/* { ok: true, checked, result, seen } or { ok: false, why }. tell("reading" | "solving") shows progress. */
async function solve({ question, photo, attempt }, tell) {
  try {
    tell("reading");
    await load();
    const image = photo ? await shrink(photo) : null;
    if (!question && !image) return { ok: false, why: "bad" };
    const got = await send({ question, image, attempt });
    if (!got.ok) return { ok: false, why: got.error };
    const data = got.data, checked = g.AIFacts.check(data, question);
    if (!checked.ok) return { ok: false, why: checked.why };
    tell("solving");
    const result = await figure(checked.f);
    if (!result.ok) return { ok: false, why: result.why };
    if (!g.AIFacts.agrees(data, checked.converted, result.values)) return { ok: false, why: "differ" };
    if (!g.AILesson.build(checked, result)) return { ok: false, why: "check" };
    /* what was taken from the picture and not from the words, for the student to check */
    const seen = checked.figure.size ? g.AILesson.understood(g.AIFacts.convert(Object.assign({}, data, { facts: data.facts.filter((x, i) => checked.figure.has(i)) })).f).given : [];
    return { ok: true, checked, result, seen };
  } catch (e) {
    console.warn("AI solver", e);
    return { ok: false, why: "error" };
  }
}

const api = { url: SERVER, solve, load, lesson: (checked, result) => g.AILesson.build(checked, result) };
g.AIClient = api;
})(this);
