/* Reads each step aloud with the device's own voice. */
(function (g) {
"use strict";
const synth = g.speechSynthesis, ok = !!(synth && g.SpeechSynthesisUtterance);
const SUBS = "₀₁₂₃₄₅₆₇₈₉";

const I = typeof module === "object" && module.exports ? require("./i18n.js") : g.I18N;
/* how each sign is spoken; other languages give their own words under "say:..." */
const EN = { angle: "angle", triangle: "triangle", perp: "is perpendicular to", about: "about", degrees: "degrees", divided: "divided by", times: "times", minus: "minus", plus: "plus", equals: "equals", similar: "is similar to", to: "to", cm: "centimetres", squared: "squared", root: "square root of", half: "half of", therefore: "therefore", congruent: "is congruent to", parallel: "is parallel to", pi: "pie", theta: "theta", upon: "upon", quad: "quadrilateral", cube: "cubed", sqcm: "square centimetres", cucm: "cubic centimetres", arcm: "measure of arc", areaof: "area of", noteq: "is not equal to", metres: "metres", km: "kilometres" };
/* the voice has its own language, which need not be the language on the screen */
let lang = "en";
function setLang(next) { lang = next; }
const word = k => lang === "en" ? EN[k] : I.t("say:" + EN[k], lang);
const code = () => lang + "-IN";
const speaks = v => v.lang.toLowerCase().replace("_", "-").split("-")[0] === lang;
/* how "cm" is abbreviated on screen in each language; the voice says the whole word */
const CM = { hi: "सेमी", mr: "सेमी", gu: "સેમી", bn: "সেমি", ta: "செ\\.மீ", te: "సెం\\.మీ", kn: "ಸೆಂ\\.ಮೀ" };

/* turn geometry notation into words a voice can say */
function speakable(s) {
  const w = k => ` ${word(k)} `;
  let out = s
    .replace(/✓|★/g, "").replace(/ · /g, ", ")
    .replace(/([0-9A-Zr²)θ])\s*\/\s*(?=[0-9A-Z(])/g, "$1" + w("upon")).replace(/[\[\]…]/g, " ")
    .replace(/\bm\(arc (\w+)\)/g, w("arcm") + "$1").replace(/\bA\(/g, w("areaof") + "(").replace(/cm²/g, w("sqcm")).replace(/cm³/g, w("cucm"))
    .replace(/∠/g, w("angle")).replace(/Δ/g, w("triangle")).replace(/⟂/g, w("perp")).replace(/≈/g, w("about"))
    .replace(/²/g, w("squared")).replace(/³/g, w("cube")).replace(/√/g, w("root")).replace(/½/g, w("half"))
    .replace(/(\d) km(?![A-Za-z²])/g, "$1" + w("km")).replace(/(\d) m(?![A-Za-z²])/g, "$1" + w("metres")).replace(/≠/g, w("noteq")).replace(/∴/g, w("therefore")).replace(/≅/g, w("congruent")).replace(/∥/g, w("parallel")).replace(/π/g, w("pi")).replace(/θ/g, w("theta")).replace(/□/g, w("quad"))
    .replace(/°/g, w("degrees")).replace(/÷/g, w("divided")).replace(/×/g, w("times")).replace(/−/g, w("minus"))
    .replace(/ \+ /g, w("plus")).replace(/ = /g, w("equals")).replace(/ ~ /g, w("similar")).replace(/ : /g, w("to"))
    .replace(/[₀-₉]+/g, m => " " + [...m].map(c => SUBS.indexOf(c)).join(""))
    .replace(/(\d) cm\b/g, "$1" + w("cm"));
  if (CM[lang]) out = out.replace(new RegExp(`(\\d\\s*)${CM[lang]}`, "g"), "$1" + w("cm"));
  if (lang === "en") out = out.replace(/\b([Ss])eg\b/g, "$1egment");
  return out.replace(/\b[A-Z]{2,4}\b/g, w => w.split("").join(" ")).replace(/\s+/g, " ").replace(/ ([.,;।])/g, "$1").trim();
}
/* false only when the device lists its voices and none speaks this language */
function hasVoice() { const list = ok ? synth.getVoices() : []; return !list.length || list.some(speaks); }

let token = 0, active = false, began = false, startBy = 0, endBy = 0, keep = [];
function stop() { token++; active = false; began = false; keep = []; if (ok) synth.cancel(); }
function say(text, rate, voiceName) {
  stop();
  if (!ok || !hasVoice()) return;
  const mine = ++token, spoken = speakable(text), voices = synth.getVoices();
  const voice = voices.find(v => v.name === voiceName && speaks(v)) || voices.find(v => v.lang.replace("_", "-") === code()) || voices.find(speaks);
  const parts = spoken.split(/(?<=[.!?।])\s+/).filter(Boolean);
  active = true; began = false;
  startBy = g.performance.now() + 2500;
  endBy = g.performance.now() + (spoken.split(" ").length / (2 * rate) + 4) * 1400;
  keep = parts.map((part, i) => {
    const u = new g.SpeechSynthesisUtterance(part);
    u.rate = rate; u.lang = voice ? voice.lang : code(); if (voice) u.voice = voice;
    u.onstart = () => { if (mine === token) began = true; };
    u.onerror = () => { if (mine === token) active = false; };
    if (i === parts.length - 1) u.onend = () => { if (mine === token) active = false; };
    synth.speak(u);
    return u;
  });
}
/* true while speaking; gives up if the browser never starts or never reports the end */
function busy() {
  if (!active) return false;
  const now = g.performance.now();
  if (now > endBy || (!began && now > startBy)) active = false;
  return active;
}
function voices() { return ok ? synth.getVoices().filter(speaks) : []; }
function onVoices(fn) { if (ok && synth.addEventListener) synth.addEventListener("voiceschanged", fn); }

/* true once the device has really started to sound the words last asked for */
const heard = () => began;

const api = { supported: ok, setLang, say, stop, busy, heard, voices, onVoices, speakable, hasVoice };
if (typeof module === "object" && module.exports) module.exports = api; else g.Voice = api;
})(this);
