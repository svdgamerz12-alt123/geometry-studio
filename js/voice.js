/* Reads each step aloud with the device's own voice. */
(function (g) {
"use strict";
const synth = g.speechSynthesis, ok = !!(synth && g.SpeechSynthesisUtterance);
const SUBS = "₀₁₂₃₄₅₆₇₈₉";

/* turn geometry notation into words a voice can say */
function speakable(s) {
  return s
    .replace(/✓/g, "").replace(/ · /g, ", ")
    .replace(/∠/g, " angle ").replace(/Δ/g, " triangle ").replace(/⟂/g, " is perpendicular to ").replace(/≈/g, " about ")
    .replace(/°/g, " degrees").replace(/÷/g, " divided by ").replace(/×/g, " times ").replace(/−/g, " minus ")
    .replace(/ \+ /g, " plus ").replace(/ = /g, " equals ").replace(/ ~ /g, " is similar to ").replace(/ : /g, " to ")
    .replace(/[₀-₉]+/g, m => " " + [...m].map(c => SUBS.indexOf(c)).join(""))
    .replace(/\bseg\b/g, "segment").replace(/(\d) cm\b/g, "$1 centimetres")
    .replace(/\b[A-Z]{2,4}\b/g, w => w.split("").join(" "))
    .replace(/\s+/g, " ").trim();
}

let token = 0, active = false, began = false, startBy = 0, endBy = 0, keep = [];
function stop() { token++; active = false; keep = []; if (ok) synth.cancel(); }
function say(text, rate, voiceName) {
  if (!ok) return;
  stop();
  const mine = ++token, spoken = speakable(text), voices = synth.getVoices();
  const voice = voices.find(v => v.name === voiceName) || voices.find(v => v.lang === "en-IN") || voices.find(v => /^en/i.test(v.lang));
  const parts = spoken.split(/(?<=[.!?])\s+/).filter(Boolean);
  active = true; began = false;
  startBy = g.performance.now() + 2500;
  endBy = g.performance.now() + (spoken.split(" ").length / (2 * rate) + 4) * 1400;
  keep = parts.map((part, i) => {
    const u = new g.SpeechSynthesisUtterance(part);
    u.rate = rate; u.lang = voice ? voice.lang : "en-IN"; if (voice) u.voice = voice;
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
function voices() { return ok ? synth.getVoices().filter(v => /^en/i.test(v.lang)) : []; }
function onVoices(fn) { if (ok && synth.addEventListener) synth.addEventListener("voiceschanged", fn); }

const api = { supported: ok, say, stop, busy, voices, onVoices, speakable };
if (typeof module === "object" && module.exports) module.exports = api; else g.Voice = api;
})(this);
