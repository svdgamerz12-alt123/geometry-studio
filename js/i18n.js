/* Wording in other languages. English text is the key; {0}, {1}... stand for values. */
(function (g) {
"use strict";
const NAMES = { en: "English", hi: "हिन्दी", mr: "मराठी", gu: "ગુજરાતી", bn: "বাংলা", ta: "தமிழ்", te: "తెలుగు", kn: "ಕನ್ನಡ" };
const dicts = {};
const fillIn = (text, vals) => text.replace(/\{(\d+)\}/g, (m, i) => i < vals.length ? vals[i] : m);
const I = {
  NAMES,
  lang: "en",
  add(lang, table) { dicts[lang] = table; },
  has: lang => lang === "en" || !!dicts[lang],
  set(lang) { I.lang = I.has(lang) ? lang : "en"; return I.lang; },
  /* a fixed piece of wording; {1}-style marks are left for the caller to fill */
  t(text, lang) { const d = dicts[lang || I.lang]; return (d && d[text]) || text; },
  /* run something with another language in force, e.g. to word a sentence for the voice */
  use(lang, fn) {
    const was = I.lang;
    I.set(lang);
    try { return fn(); } finally { I.lang = was; }
  },
  /* tagged template: T`Draw seg ${a}${b}.` */
  T(strings, ...vals) {
    const key = strings.reduce((k, s, i) => k + (i ? `{${i - 1}}` : "") + s, "");
    return fillIn(I.t(key), vals);
  },
  fill: fillIn
};
if (typeof module === "object" && module.exports) module.exports = I; else g.I18N = I;
})(this);
