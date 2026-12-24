/* the saved copy on a device is only right if sw.js lists every file of the app, as it is now */
"use strict";
const fs = require("fs"), path = require("path");
const { files, stamp, PART, sw, root } = require("../tools/stamp.js");
const problems = [], list = new Set(files());
const text = fs.readFileSync(sw, "utf8");
if ((text.match(PART) || [""])[0] !== stamp()) problems.push("sw.js is out of date: run node tools/stamp.js");
/* everything the page and its style sheets ask for has to be in the list */
const wanted = [...fs.readFileSync(path.join(root, "index.html"), "utf8").matchAll(/(?:src|href)="(?!https?:|#|data:)([^"]+)"/g)].map(m => m[1]);
for (const css of files().filter(f => f.endsWith(".css"))) wanted.push(...[...fs.readFileSync(path.join(root, css), "utf8").matchAll(/url\((?!["']?(?:data|#))["']?([^)"']+)["']?\)/g)].map(m => m[1]));
wanted.push(...Object.keys(require("../js/i18n.js").NAMES).filter(l => l !== "en").map(l => `js/lang/${l}.js`));
for (const f of wanted) if (!list.has(f)) problems.push("not saved on the device: " + f);
console.log(`${list.size} files of the app, ${problems.length} problems.`);
for (const p of problems) console.log("  " + p);
process.exitCode = problems.length ? 1 : 0;
