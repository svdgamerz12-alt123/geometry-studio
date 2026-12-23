/* Every question the app can word must be read back as the same question.
   Run with: node test/roundtrip.js [language] */
"use strict";
const I = require("../js/i18n.js");
const { TYPES, run, defaults } = require("../js/constructions.js");
const { read } = require("../js/reader.js");
const { randomValues } = require("./random.js");
const { key } = require("./same.js");
const lang = process.argv[2] || "en";
if (lang !== "en") { require(`../js/lang/${lang}.js`); I.set(lang); }
let total = 0, bad = 0;
for (const type of TYPES) {
  let n = 0, fails = 0, example;
  for (let i = 0; n < 300 && i < 1500; i++) {
    const v = i ? randomValues(type) : defaults(type), first = run(type.id, v);
    if (first.error) continue;
    n++; total++;
    const got = read(first.text);
    const again = got.status === "ok" ? run(got.type, got.values) : null;
    if (!again || key(got.type, got.values) !== key(type.id, v)) { fails++; bad++; example = example || { text: first.text, v, got }; }
  }
  if (fails) console.log(`FAIL ${type.id} ${fails}/${n}\n     ${example.text}\n     gave ${example.got.status} ${example.got.type || ""} ${example.got.message || ""} ${JSON.stringify(example.got.values || {})}\n     wanted ${JSON.stringify(example.v)}`);
}
console.log(`${lang}: ${total - bad} of ${total} worded questions read back correctly.`);
process.exit(bad ? 1 : 0);
