/* Writes into sw.js the list of the app's files with a fingerprint of each, and a version made from them.
   Run it after any change:  node tools/stamp.js   (test/stamp.js fails if it was forgotten) */
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const root = path.join(__dirname, "..");
const mark = data => crypto.createHash("sha256").update(data).digest("hex").slice(0, 16); // sw.js compares the same 16 characters
const under = (dir, ext) => fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap(e => {
  const name = dir ? dir + "/" + e.name : e.name;
  if (e.isDirectory()) return dir ? under(name, ext) : [];
  return ext.test(e.name) ? [name] : [];
});
function files() {
  return ["index.html", "manifest.webmanifest", ...under("", /\.css$/), ...under("js", /\.js$/), ...under("fonts", /\.woff2$/), ...under("icons", /\.png$/)].sort();
}
function stamp() {
  const list = Object.fromEntries(files().map(f => [f, mark(fs.readFileSync(path.join(root, f)))]));
  const version = mark(JSON.stringify(list)).slice(0, 12);
  return `/* stamp:start */\nconst VERSION = "${version}";\nconst FILES = ${JSON.stringify(list, null, 1)};\n/* stamp:end */`;
}
const PART = /\/\* stamp:start \*\/[\s\S]*?\/\* stamp:end \*\//;
const sw = path.join(root, "sw.js");
module.exports = { files, stamp, PART, sw, root };
if (require.main === module) {
  const text = fs.readFileSync(sw, "utf8"), next = text.replace(PART, () => stamp());
  fs.writeFileSync(sw, next);
  console.log(next === text ? "sw.js was already up to date." : "sw.js updated: " + files().length + " files.");
}
