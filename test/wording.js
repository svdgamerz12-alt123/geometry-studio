/* The screen and the voice can use different languages. For every pair this checks that
   the voice's wording lines up step for step with the figure on screen, and that nothing
   is left in English in any language, seen or spoken.  Run with: node test/wording.js */
"use strict";
const I = require("../js/i18n.js");
const { TYPES, run, defaults, fill } = require("../js/constructions.js");
const Voice = require("../js/voice.js");
const { randomValues } = require("./random.js");
const LANGS = Object.keys(I.NAMES);
for (const l of LANGS) if (l !== "en") require(`../js/lang/${l}.js`);

/* every piece of wording a figure carries */
function words(out, type) {
  const s = out.scene, list = [out.text, I.t(type.name), I.t(type.group)];
  for (const step of s.steps) {
    list.push(step.title, step.text, step.note && step.note.text, step.note && step.note.say);
    for (const c of step.calc || []) list.push(c.head, c.why, ...c.lines);
  }
  for (const el of s.els) list.push(el.text);
  list.push(s.answer, ...s.why, ...s.checks.map(c => c.label));
  return list.filter(x => typeof x === "string");
}
/* the shape of a figure, which must not depend on the language */
const shape = out => JSON.stringify([out.scene.done, out.scene.steps.map(s => [s.t, s.note && s.note.kind, (s.calc || []).map(c => c.lines.length)]), out.scene.els.length, out.scene.checks.map(c => c.actual)]);
/* what the voice is given for step i, the same way the app builds it */
const narration = (scene, i) => {
  const s = scene.steps[i], lead = s.note ? s.note.say + ". " : "";
  const working = (s.calc || []).flatMap(c => [c.why, ...c.lines]).map(x => /[.:।]$/.test(x) ? x : x + ".");
  return lead + (i < scene.done ? I.T`Step ${i + 1}.` + " " : "") + [s.text, ...working].join(" ");
};
const ENGLISH = /[a-z]{2,}/;

let figures = 0, sentences = 0;
const problems = new Map();
const note = (what, detail) => { if (!problems.has(what)) problems.set(what, detail); };
for (const type of TYPES) {
  for (let i = 0, built = 0; built < 25 && i < 200; i++) {
    const v = i ? randomValues(type) : defaults(type);
    const base = I.use("en", () => run(type.id, v));
    if (base.error) continue;
    built++;
    for (const lang of LANGS) {
      I.use(lang, () => {
        const out = run(type.id, v);
        if (out.error) return note(`${lang} ${type.id}: cannot be built`, out.error);
        figures++;
        if (shape(out) !== shape(base)) note(`${lang} ${type.id}: steps differ from the English figure`, JSON.stringify(v));
        Voice.setLang(lang);
        const spoken = out.scene.steps.map((_, k) => Voice.speakable(narration(out.scene, k)));
        sentences += spoken.length;
        if (lang === "en") return;
        const seen = words(out, type).concat(type.fields.map(f => fill(I.t(f.label), v)));
        for (const x of seen) if (ENGLISH.test(x.replace(/\bcm\b/g, ""))) note(`${lang} ${type.id}: English on screen`, x);
        for (const x of spoken) if (ENGLISH.test(x)) note(`${lang} ${type.id}: English spoken`, x);
      });
    }
  }
}
for (const [what, detail] of [...problems].slice(0, 30)) console.log(`FAIL ${what}\n     ${detail}`);
console.log(`${figures} worded figures and ${sentences} spoken steps checked in ${LANGS.length} languages, ${problems.size} problems.`);
process.exit(problems.size ? 1 : 0);
