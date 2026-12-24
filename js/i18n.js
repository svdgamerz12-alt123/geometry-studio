/* Wording in other languages. English text is the key; {0}, {1}... stand for values. */
(function (g) {
"use strict";
const NAMES = { en: "English", hi: "हिन्दी", mr: "मराठी", gu: "ગુજરાતી", bn: "বাংলা", ta: "தமிழ்", te: "తెలుగు", kn: "ಕನ್ನಡ" };
const dicts = {}, waiting = {};
const fillIn = (text, vals) => text.replace(/\{(\d+)\}/g, (m, i) => i < vals.length ? vals[i] : m);
const I = {
  NAMES,
  lang: "en",
  add(lang, table) { dicts[lang] = table; },
  has: lang => Object.prototype.hasOwnProperty.call(NAMES, lang),
  loaded: lang => lang === "en" || !!dicts[lang],
  /* a language's wording is fetched the first time it is wanted; ends with true when it is in hand */
  need(lang) {
    if (!I.has(lang) || I.loaded(lang)) return Promise.resolve(I.loaded(lang));
    return waiting[lang] || (waiting[lang] = new Promise(done => {
      const script = document.createElement("script");
      const end = () => { delete waiting[lang]; if (!I.loaded(lang)) script.remove(); done(I.loaded(lang)); };
      script.src = "js/lang/" + lang + ".js";
      script.onload = script.onerror = end;
      document.head.append(script);
    }));
  },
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
