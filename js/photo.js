/* Reads the words in a photo of a question. The reading happens on this device (Tesseract.js);
   the picture is not sent anywhere. The reading engine and the letters of each language are
   downloaded the first time and then kept by the browser. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const Clean = node ? require("./clean.js") : g.Clean, Figure = node ? require("./figure.js") : g.Figure;
const SRC = "https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/tesseract.min.js";
/* the browser refuses the file if it is not exactly the one this app was tested with */
const SEAL = "sha384-2BQ3U3OdKOb0Uczxqr41I9UvZkzr4V9Hv8uSzMMZAlmhsFClvdZX5wi5fDCzG+tM";
const CODES = { en: "eng", hi: "hin", mr: "mar", gu: "guj", bn: "ben", ta: "tam", te: "tel", kn: "kan" };
const SIDE = 2200; // long side of the picture that is cleaned
const LETTER = 34; // height of a small letter in the picture handed to the engine

/* slips the engine makes with signs, put right only where the text around them leaves no doubt */
const DEG = "(?:[°\"“”'’%*º˚⁰]|o(?![a-z]))";
/* θ comes out as ®, ©, 0, 6 or 8 (the reader has no Greek letters) and a little ² as "?" */
const RATIOS = "(?<![A-Za-z])(cosec|sin|cos|tan|cot|sec)";
function theta(text) {
  const out = text.replace(new RegExp(RATIOS + "\\s?\\?(?=\\s*[\\d®©ΘA(])", "g"), "$1²")
    .replace(new RegExp(RATIOS + "([²³⁴]?)\\s?[®©Θϴ]", "g"), "$1$2 θ");
  /* a digit after a ratio is θ only when the question has no angle in degrees at all */
  return /[°º˚]/.test(out) ? out : out.replace(new RegExp(RATIOS + "([²³⁴]?)\\s?[0O68](?!\\d|\\.\\d|%)", "g"), "$1$2 θ");
}
/* two names of segments with a bar, two bars, or what looks like bars between them: they are parallel */
const SIDE_ = "(?<![A-Za-z])[A-Z]{2}(?![A-Za-z])";
/* capital letters that a photo can turn into one another */
const TWINS = { E: "F", F: "EP", P: "FR", R: "PK", K: "RX", X: "K", M: "N", N: "MH", H: "N", O: "QDC", Q: "O", D: "O", C: "GO", G: "C", B: "R", S: "B", U: "V", V: "UY", Y: "V", I: "L", L: "I", T: "I" };
function names(text) {
  let s = text.replace(new RegExp(`(${SIDE_})\\s*(?:\\|\\s?\\||[Il1!|]{2}|\\/\\/|\\|)\\s*(?=${SIDE_})`, "g"), "$1 || ")
    .replace(new RegExp(`(${SIDE_})\\s+(?=(${SIDE_})\\s*\\|\\|)`, "g"), "$1 || ");
  /* "EE" can be no segment: one letter was read as its twin. It is the one segment of the question that fits */
  s = s.replace(/(?<![A-Za-z])([A-Z])\1(?![A-Za-z])/g, (all, c) => {
    const fits = new Set((s.match(/(?<![A-Za-z])[A-Z]{2}(?![A-Za-z])/g) || []).filter(n => n[0] !== n[1] && ((n[0] === c && (TWINS[c] || "").includes(n[1])) || (n[1] === c && (TWINS[c] || "").includes(n[0])))));
    return fits.size === 1 ? [...fits][0] : all;
  });
  /* Δ read as the letter A: "ADFE ~ ADAB". No name has the same letter twice, so ADAB can only be ΔDAB */
  const fours = /□|quadrilateral|rectangle|square|parallelogram|trapezium|rhombus|polygon/i.test(s);
  if (!fours) s = s.replace(/(?<![A-Za-z])[AΔ∆△4]\s?([A-Z]{3})\s*[~∼]\s*[AΔ∆△4]\s?([A-Z]{3})(?![A-Za-z])/g, "Δ$1 ~ Δ$2");
  s = s.replace(/(?<![A-Za-zΔ∆△□∠])A(?=[A-Z]{3}(?![A-Za-z]))([A-Z]{3})/g, (all, t) => t.includes("A") && new Set(t).size === 3 ? "Δ" + t : all)
    .replace(/(corresponding\s+(?:sides|angles|parts)\s+of\s+)A(?=[A-Z]{3}\s+and\s+[Δ∆△])/g, "$1Δ").replace(/(corresponding\s+(?:sides|angles|parts)\s+of\s+[Δ∆△]\s?[A-Z]{3}\s+and\s+)A(?=[A-Z]{3}(?![A-Za-z]))/g, "$1Δ");
  /* a triangle the question has already named: "ΔNED ... construct ANED" */
  if (!fours) {
    const known = new Set([...s.matchAll(/[Δ∆△]\s?([A-Z]{3})(?![A-Za-z])/g)].map(m => m[1]));
    s = s.replace(/(?<![A-Za-zΔ∆△□∠])A ?([A-Z]{3})(?![A-Za-z])/g, (all, t) => known.has(t) ? "Δ" + t : all);
  }
  /* □ read as a letter: a figure with four corners has four letters, not five ("JABCD is cyclic") */
  s = s.replace(/(?<![A-Za-z])(?:\[\]|\[J|[JDOULI0C1])\s?([A-Z]{4})(?=\s+is\s+(?:a\s+|an\s+)?(?:cyclic|parallelogram|rectangle|square|rhombus|trapezium|quadrilateral)\b)/g, (all, t) => new Set(t).size === 4 ? "□" + t : all);
  /* ∠ read as Z, L, 4 or 2: "the measure of ZCAB", and "4B = 80°", "Find LC" where B and C are corners the question has named */
  s = s.replace(/(\b(?:measures?\s+of|[Ff]ind|m)\s+)[ZLz42£]\s?([A-Z]{3})(?![A-Za-z])/g, (all, before, t) => new Set(t).size === 3 ? before + "∠" + t : all);
  const corners = new Set([...s.matchAll(/[Δ∆△□∠]\s?([A-Z]{3,4})(?![A-Za-z])/g)].flatMap(m => [...m[1]]));
  if (corners.size) s = s.replace(/(?<![A-Za-z0-9.√(])([LZz£42])\s?([A-Z])(?![A-Za-z0-9])(?=\s*(?:=\s*\d{1,3}\s*[°º˚]|[.?;](?!\d)|$|\n))/g, (all, mark, c) => corners.has(c) && !corners.has(mark) ? "∠" + c : all);
  /* a 5 read as S in an answer that is a length or a choice */
  s = s.replace(/(\([A-D]\)\s*)S(?=\s?cm\b)/g, "$15 ").replace(/(\([A-D]\)\s*)S(?=\d)/g, "$1").replace(/\([©®]([A-D])\)/g, "($1)");
  /* the letter x or y of a length, met again as a capital: "DE = y cm ... find the value of V" */
  const letter = (/=\s*([xy])(?:\s*cm\b|(?![A-Za-z0-9]))/.exec(s) || [])[1];
  if (letter) s = s.replace(letter === "y" ? /(\bvalue\s+of\s+)[VvY](?![A-Za-z])/g : /(\bvalue\s+of\s+)[X×](?![A-Za-z])/g, "$1" + letter);
  return s;
}
function tidy(text) {
  return names(theta(String(text || "")))
    /* with an Indian language loaded, ∠ can come out as a slash or a Devanagari digit */
    .replace(new RegExp("(?<![A-Za-z0-9)])[\\/८४]\\s?(?=[A-Z]{3}\\s*=\\s*\\d{1,3}\\s*" + DEG + ")", "g"), "∠")
    /* ∠ read as L, Z, £, « or 2 in "LB = 55°", "«D=30°", "2PQR = 115°" */
    .replace(new RegExp("(?<![A-Za-z0-9])(?:[LZz£«∟<¢(]|2)\\s?([A-Z]{1,3})(?=\\s*=\\s*(?:\\d{1,3}\\s*" + DEG + "|(?:[2-9]\\d|1\\d\\d)9(?!\\d)))", "g"), "∠$1")
    .replace(/[£«∟]\s?[Z<]?(?=[A-Z]{3}(?![A-Za-z]))|[£«]\s?(?=[A-Z]{1,2}(?![A-Za-z]))|[<¢](?=[A-Z]{3}(?![A-Za-z]))/g, "∠")
    /* the degree sign read as a quote mark, a percent sign or the letter o */
    .replace(new RegExp("(∠\\s*[A-Z]{1,3}\\s*=\\s*\\d{1,3})\\s*" + DEG, "g"), "$1°")
    .replace(new RegExp("(\\b(?:angle|measures?d?|measuring)\\b[^.\\d]{0,24}\\d{1,3})\\s*[\"“”%*º˚⁰]", "gi"), "$1°")
    /* or as a 9: no angle of a figure is more than 180, so "609" can only be 60° */
    .replace(/(∠\s*[A-Z]{1,3}\s*=\s*)([2-9]\d|1\d\d)9(?![\d.])/g, (all, before, n) => Number(n + "9") > 180 && Number(n) < 180 ? `${before}${n}°` : all)
    /* "~" between two triangles read as "=" or a dash */
    .replace(/((?:Δ|∆|△|(?<![A-Za-z])A)\s?[A-Z]{3})\s*[=\-–—]\s*(?=(?:Δ|∆|△|A)\s?[A-Z]{3}(?![A-Za-z]))/g, "$1 ~ ")
    .replace(/(\d)\s*em\b/g, "$1 cm")
    /* a slanting r read as 7, or lost, where the same question goes on to use r² */
    .replace(/(\bradius\b[^.]{0,50}?\bis)(?: 7)?\s*(?=\.(?!\d)[\s\S]*?r²)/i, "$1 r")
    /* the sign of multiplication between two sides is read as the letter x */
    .replace(/(?<![A-Za-z])([A-Z]{2})\s+[xX]\s+(?=[A-Z]{2}(?![A-Za-z]))/g, "$1 × ")
    /* Δ read as the letter A: "In A ABC", "7. A PQR is" */
    .replace(/\b(In|in|of) A ?(?=[A-Z]{3}(?![A-Za-z]))/g, "$1 Δ").replace(/(^|[\d*★]\.\s*)A (?=[A-Z]{3}(?![A-Za-z]))/g, "$1Δ ")
    /* "=" in front of a fraction of a side read as a dash, or passed over */
    .replace(/(such that\s+[A-Z])\s?([A-Z])\s*[=—–\-~_]{0,2}\s*(?=\d{1,2}\/\d{1,2}\s*[A-Z]{2}(?![A-Za-z]))/g, "$1$2 = ")
    /* small words and marks that a phone photo of a textbook spoils */
    /* the colon of "Prove :" comes out as a full stop standing alone */
    .replace(/\b(Prove|Solve)\s+\.\s+(?=[A-Z])/g, "$1: ")
    .replace(/\bsu ch\b/g, "such").replace(/\b1s\b/g, "is").replace(/(?<![A-Za-z])IS(?=\s+(?:a|an|the)\b)/g, "is").replace(/\bis(?=\d)/g, "is ").replace(/(√\d+)\s*[xX×]\s*[qa]\b/g, "$1 × a")
    .replace(/(?<=\s)(?:[«»|]|[—–\-_]+\s?[a-z]?\s?[—–\-_]+[!|]?)(?=\s|$)/g, "")
    /* "perpendicular to" between two segments read as a letter L */
    .replace(/(\b(?:seg|ray|line|side)\s*[A-Z]{1,2})\s+(?:_\s?L|L|\|_|1_)\s+(?=(?:seg|ray|line|side)\b)/g, "$1 ⊥ ")
    /* the little 2 of a square read as a question mark, inside a formula */
    .replace(/([A-Z]{2})\?(?=\s*[+=)])/g, "$1²").replace(/(=[^.?=]{0,12}[A-Z]{2})\?/g, "$1²")
    /* "tangent to the circle" read as "tangent 10 the circle", and "side 5 cm" as "side S5 cm" */
    .replace(/\b10(?=\s+(?:the|this)\s+circle\b)/g, "to")
    .replace(/(\bsides?(?:\s+of)?\s+)S(?=\d)/g, "$1").replace(/(\bsides?(?:\s+of)?\s+)S(?=\s?cm\b)/g, "$15")
    .replace(/(\bangles?\s+)2(?=[A-Z]{3}(?![A-Za-z]))/g, "$1∠").replace(/(?<![A-Za-z0-9])(?:2[Zz]|[Zz]2|[Zz]£)(?=[A-Z]{3}(?![A-Za-z]))/g, "∠").replace(/(\bangles?\s+)[L2Zz<¢£](?=[A-Z]{3}(?![A-Za-z]))/g, "$1∠")
    /* bits of the sign left standing in front of it */
    .replace(/(?<![A-Za-z0-9])[Z£«¢]+\s?(?=∠)/g, "")
    /* three capitals and a number with a quote after it is an angle in degrees */
    .replace(/(?<![A-Za-z∠])([A-Z]{3}\s*=\s*\d{1,3})\s*["“”˚º⁰]/g, "$1°")
    /* between two stacked fractions only an "=" can stand */
    .replace(/(?<![A-Za-z])([A-Z]{2}\/[A-Z]{2})[^0-9A-Za-z()∠Δ]{0,8}(?=\d{1,2}\/\d{1,2}(?!\d))/g, "$1 = ")
    /* "touches" with its end hidden, by a shadow or by something lying on the page */
    .replace(/\btouc(?:h|he)?\b(?=\s+(?:the|both|all|each|this|that|these|its)\b)/g, "touches")
    /* words that a poor picture often turns into non-words */
    .replace(/\b(?:wircle|cwcle|arcle|uircle|clrcle|cirde|circie)\b/g, "circle").replace(/\bpont\b/g, "point").replace(/\bradws\b/g, "radius")
    .replace(/[ \t]*\n[ \t]*/g, " ").replace(/\s{2,}/g, " ").trim();
}

/* a page often holds several questions: each begins with its number, which may carry a star */
const NUMBER = /^\s*(?:[|:._*•'"-]+\s*)?(?:(?:Q|Que?s?|प्र)\.?\s*)?(?:\d{1,2}\s*,\s*(?=\d{1,2}\s*\)))?(?:\(\s*(?:\d{1,2}|111|[ivxIVX]{1,4}|[l|!]{1,3}|[a-hA-H])\s*\)|(?:\d{1,2}(?:\s?[*★☆✱✳⋆]{1,2})?|[*★☆✱✳⋆]{1,2}|[ivx]{1,4})\s*[.)](?!\d)|[a-h]\)(?!\w))/;
/* the number in front of a single question is not part of it, nor is a stray mark before the number */
const LEAD = /^[^\p{L}\p{N}(\[{∠Δ∆△]{0,3}\s*(?:(?:Q|Que?s?|प्र)\.?\s*\d{1,2}\s*[.):-]?\s*)?(?:\d{1,2}\s*,\s*(?=\d{1,2}\s*\)))?(?:[(\[{]\s*(?:\d{1,2}|[ivxIVXl|!]{1,4}|[a-hA-H])\s*[)\]}]\s*|(?:\d{1,2}(?:\s?[*★☆✱✳⋆]{1,2})?|[*★☆✱✳⋆]{1,2}|[ivx]{1,4})\s*[.)](?!\d)\s*)?/u;
const unnumber = text => String(text || "").replace(LEAD, "");
/* What kind of number a line starts with, and which: { kind, no, first }. Books count in levels, as in
   Q. 5 > (i) > (a), or 5. > (1); kinds: Q, n "5.", N "(5)", r "(ii)", a "(b)", A "(B)", an option */
const ROMAN = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x"];
function labelOf(text) {
  const t = String(text || "").replace(/^\s*(?:[|:._*•'"-]+\s*)?/, "");
  let m = /^(?:Q|Que?s?|प्र)\.?\s*(\d{1,2})/.exec(t); if (m) return { kind: "Q", no: +m[1], size: m[0].length };
  m = /^\(\s*([ivxIVX]{1,4}|[l|!]{1,3}|\d{1,3}|[a-hA-H])\s*\)/.exec(t) || /^([a-h]|[ivx]{1,4})\s*[.)](?=\s)/.exec(t) || /^(\d{1,2})(?:\s?[*★☆✱✳⋆]{1,2})?\s*[.)](?!\d)/.exec(t) || /^([*★☆✱✳⋆]{1,2})\s*[.)]/.exec(t);
  if (!m) return null;
  const c = m[1], size = m[0].length, round = m[0][0] === "(";
  if (/^\d+$/.test(c)) return { kind: round ? "N" : "n", no: +c, size };
  if (/^[*★☆✱✳⋆]/.test(c)) return { kind: "n", no: 0, size };
  if (/^[l|!]+$/.test(c)) return { kind: "r", no: c.length, size, unsure: true };
  if (/^[a-h]$/.test(c)) return { kind: "a", no: c.charCodeAt(0) - 96, size };
  if (/^[A-H]$/.test(c)) return { kind: "A", no: c.charCodeAt(0) - 64, size };
  const no = ROMAN.indexOf(c.toLowerCase()) + 1; return no ? { kind: "r", no, size } : null;
}

/* A photo often catches part of the question above or below. A line cut off by the edge of the
   picture that does not run on from the question is left out, and the student is told. */
const ENDS = /[.?!।]["'”’)\]]*$/, UNIT = /\b(?:c\.?m|m\.?m)\.$/i;
const OPENS = /^["'“‘(]*(?:[A-Z][a-z]|[A-Z]\s+[a-z]|[\u0900-\u0D7F])/;
const middle = list => list.slice().sort((a, b) => a - b)[list.length >> 1];
function trim(lines) {
  const left = [];
  const ends = l => ENDS.test(l.text.trim()) && !UNIT.test(l.text.trim());
  const margin = middle(lines.map(l => l.x0)), high = middle(lines.map(l => l.y1 - l.y0));
  while (lines.length > 1) {
    const last = lines[lines.length - 1];
    const aside = last.x0 > margin + 4 * high, opens = OPENS.test(last.text); // aside: starts far right of the other lines
    if (!(ends(lines[lines.length - 2]) && ((last.cutBottom && (NUMBER.test(last.text) || !opens || aside)) || (aside && !opens)))) break;
    left.push(lines.pop().text);
  }
  while (lines.length > 1) {
    const [first, next] = lines;
    if (!(first.cutTop && (NUMBER.test(next.text) || (ends(first) && OPENS.test(next.text) && !OPENS.test(first.text))))) break;
    left.push(lines.shift().text);
  }
  return left;
}

/* the words that ask a question, and the words that only carry one on */
const ASKS = /\b(?:find|prove|show|what|calculate|determine|verify|which|how)\b|\?|काढ|सिद्ध|साबित|ज्ञात|निकाल|शोध|શોધ|સાબિત|নির্ণয়|প্রমাণ|காண்|நிரூபி|కనుగొన|నిరూపి|ಕಂಡುಹಿಡಿ|ಸಾಧಿಸ/i;
const BEGINS = /^(?!(?:Also|Hence|Then|Now|And|So|Further|Thus|Give|Justify|Draw|Write|Hint|Note|Solution|Ans)\b)(?:[A-Z]|[Δ∆△□])/;
/* a number that was misread ("11*." as "JI."), standing out to the left of the writing */
const ODD_NUMBER = /^(?:[\p{Lu}\d|!\[\]()]{1,3}[*★]{0,2}[.)]|\d{1,2}[*★]{0,2})$/u;

/* The lines of the picture, shared out between its questions. A line is a new question when it starts
   with a number; when a misread number hangs out to its left; or, on a numbered page, when its number
   was not read at all but it stands apart from a finished question and asks something of its own. */
/* "(a)", "(७)", "(©)": the letter of a part read as something that looks like it, right after the part before it */
const LIKE = { b: "6७8&hß", c: "©८¢€eo0०६", d: "4४०0oठ" };
function letters(lines) {
  let last = "";
  return lines.map(l => {
    const m = /^(\s*\(\s*)([^\s()]{1,3})(\s*\)\s*)(?=\S)/.exec(l.text);
    if (!m) return l;
    const due = last && last < "h" ? String.fromCharCode(last.charCodeAt(0) + 1) : "";
    if (/^[a-h]$/.test(m[2]) && (m[2] === "a" || last)) { last = m[2]; return l; }
    if (!due || !(LIKE[due] || "").includes(m[2])) { last = ""; return l; }
    last = due; return Object.assign({}, l, { text: m[1] + due + m[3] + l.text.slice(m[0].length) });
  });
}
/* How a book prints a part, and how the reader sees it: "3 (ii) In the figure" has the number of the
   question standing in front of the part, and "(ii)" comes out as "(il)", "(i1)" or "(u)". */
function opened(l) {
  const text = l.text
    .replace(/^(\s*(?:\d{1,2}\s*[.)]?\s*)?)\(\s*(u|ui|iu|[il1|!t]{2,3})\s*\)/, (all, before, r) => /[iu]/.test(r) ? before + "(" + (r === "u" ? "ii" : r === "ui" || r === "iu" ? "iii" : "i".repeat(r.length)) + ")" : all)
    .replace(/^\s*(?:(?:Q|Que?s?|प्र)\.?\s*)?\d{1,2}(?:\s*[.)]\s*|\s+)(?=\(\s*(?:[ivx]{1,4}|[a-h]|1)\s*\)\s*[\p{Lu}\p{Lo}∠Δ∆△□])/u, "");
  return text === l.text ? l : Object.assign({}, l, { text });
}
/* words that lean on the part before: it is not a question by itself */
const CARRIES = /^(?:hence|then|also|so|now|therefore|thus|and)\b|\b(?:above|previous|same)\s+(?:figure|triangle|circle|question|example|information)\b/i;
function questions(input, judge) {
  const lines = letters(input.map(l => opened(typeof l === "string" ? { text: l } : l)));
  const placed = lines.length > 1 && lines.every(l => l.y0 !== undefined && l.x0 !== undefined);
  const high = placed ? middle(lines.map(l => l.y1 - l.y0)) : 0;
  const steps = placed ? lines.slice(1).map((l, i) => l.y0 - lines[i].y0).filter(d => d > 0.5 * high && d < 3 * high) : [];
  const pitch = steps.length ? middle(steps) : 1.4 * high;
  const ends = l => ENDS.test(l.text.trim());
  const blocks = [];
  lines.forEach((line, i) => {
    let starts = NUMBER.test(line.text), hung = false;
    if (!starts && placed && i && ends(lines[i - 1]) && ODD_NUMBER.test(line.text.trim().split(/\s+/)[0])) {
      const near = lines.slice(Math.max(0, i - 5), i + 6).filter(l => l !== line && !NUMBER.test(l.text)).map(l => l.x0);
      starts = hung = near.length > 1 && line.x0 < middle(near) - 0.9 * high;
    }
    if (starts || !blocks.length) blocks.push({ numbered: starts, hung, lines: [] });
    blocks[blocks.length - 1].lines.push(line);
  });
  const asks = list => ASKS.test(list.map(l => l.text).join(" "));
  /* without any number read, only words that plainly open a fresh question will do */
  const counted = blocks.some(b => b.numbered), opening = counted ? BEGINS : /^(?:From|In|If|A|An|Sum|Prove|[Δ∆△□])(?![A-Za-z])/;
  if (placed) for (let n = 0; n < blocks.length; n++) {
    const block = blocks[n];
    if (counted && !block.numbered) continue;
    for (let i = 1; i < block.lines.length; i++) {
      const line = block.lines[i], before = block.lines[i - 1];
      if (line.y0 - before.y0 > 1.35 * pitch && ends(before) && opening.test(line.text.trim()) && asks(block.lines.slice(0, i)) && asks(block.lines.slice(i))) {
        blocks.splice(n + 1, 0, { numbered: true, lost: true, lines: block.lines.splice(i) });
        block.numbered = true;
        break;
      }
    }
  }
  /* a question whose own number is not in the picture, with its parts (1), (2) or (a), (b) under it */
  const [top, under] = blocks, first = under && under.numbered && !under.lost && !under.hung ? labelOf(under.lines[0].text) : null;
  if (first && first.no === 1 && first.kind !== "A" && !top.numbered && !top.lines[0].cutTop && (OPENS.test(top.lines[0].text.trim()) || /^[Δ∆△□]/.test(top.lines[0].text.trim()))) top.numbered = top.stem = true;
  const found = blocks.filter(b => b.numbered);
  /* a number that was misread or lost is filled in when its neighbours leave no doubt about it */
  const number = b => b.stem || b.hung || b.lost ? null : (/^\D{0,6}?(\d{1,2})/.exec(b.lines[0].text) || [])[1];
  for (let i = 0; i < found.length; i++) {
    if (number(found[i])) continue;
    let a = i - 1, z = i;
    if (!found[i].hung && !found[i].lost) continue; // (i) or (a) has a label of its own
    while (z < found.length && !number(found[z])) z++;
    const from = a >= 0 ? +number(found[a]) || found[a].give : 0, to = z < found.length ? +number(found[z]) : 0;
    if (from && to && to - from === z - a) for (let k = i; k < z; k++) found[k].give = from + k - a;
    else if (from && to && found[a].give) found[i].give = from + 1;
    i = z - 1;
  }
  const worded = b => {
    const text = b.lines.map(l => l.text);
    if (b.hung) text[0] = text[0].trim().replace(/^\S+\s*/, "");
    text[0] = text[0].replace(/^(\D{0,3}\d{1,2})\s*,(?=\s*\d{1,2}\s*\))/, "$1."); // "24, 10)" is "24. 10)"
    if (b.give) text[0] = b.give + ". " + text[0];
    return tidy(text.join("\n"));
  };
  /* a number alone on its line, or a heading above the first number, is not a question */
  const kept = found.map(b => ({ b, text: worded(b) })).filter(t => t.text.replace(/[^\p{L}\p{M}\p{N}]/gu, "").length >= 3);
  /* whatever the lines look like, the words read are never lost */
  try { return gather(kept, judge || (() => "")); }
  catch (e) { console.warn("parts not gathered", e); return kept.length > 1 ? kept.map(t => t.text) : []; }
}

/* "Q. 5. Solve the following subquestions: (Any one)" is a heading: the questions stand below it */
const HEADING = /^(?:solve|attempt|answer|choose|select|complete|write|fill|do|find|prove|try)\b[^.?]*\b(?:any\s+(?:one|two|three|four|five|six|\d)|following|sub-?\s?questions?|activit(?:y|ies)|alternatives?|options?|blanks?|examples?)\b|^(?:multiple\s+choice|four\s+alternatives?|problem\s+set|practice\s+set|examples?\b)/iu;
const HEADING_ = /सोडवा|हल\s+कीजिए|हल\s+करें|पर्याय\s+निवडा|विकल्प\s+चुन|कृती\s+पूर्ण|प्रश्न(?:ांची|ों\s+के)\s+उत्तर/u;
/* what a question tells: a number, the name of a side or a figure, a letter that stands for a length */
const TELLS = /\d|(?<![A-Za-z])[A-Z]{2,4}(?![A-Za-z])|\b(?:fig(?:ure)?|circle|triangle|cone|cylinder|sphere|hemisphere|cube|cuboid|frustum|tower|building|ladder|tree|pole|square|rectangle|trapezium|parallelogram|rhombus|quadrilateral|tangent|chord|radius|diameter)\b|आकृती|आकृति|वर्तुळ|वृत्त|त्रिकोण|त्रिभुज|शंकू|शंकु|वृत्तचिती|बेलन|चौकोन|चतुर्भुज/iu;
/* The lines that belong together: a question, and under it its own parts (a), (b), (c). parts: [{ b, text }] */
function gather(list, judge) {
  /* a line whose number cannot be told ("+. Read") counts as one whose number was not read */
  const items = list.map(({ b, text }) => { const label = b.stem || b.lost || b.hung ? null : labelOf(text); return { text, label, free: !b.stem && !label, stem: !!b.stem }; });
  /* "(1)" and "(11)" are "(i)" and "(ii)" when no (2) follows, or when the next one is plainly "(ii)" */
  const round = items.filter(i => i.label && i.label.kind === "N"), roman = items.filter(i => i.label && i.label.kind === "r");
  const ones = round.length && round.every(i => [1, 11, 111].includes(i.label.no)) && (roman.some(i => i.label.no > 1) || round.some(i => i.label.no > 9));
  const rename = (i, no) => { const mark = i.text.search(/\(/); i.text = i.text.slice(0, mark) + "(" + ROMAN[no - 1] + ")" + i.text.slice(i.text.indexOf(")", mark) + 1); i.label = Object.assign({}, i.label, { kind: "r", no }); };
  if (ones) for (const i of round) rename(i, String(i.label.no).length);
  for (const i of items) if (i.label && i.label.unsure) rename(i, i.label.no);
  /* the tree of levels */
  const RANK = { Q: 0, n: 1, N: 2, r: 3, a: 4, A: 5 }, root = { kids: [], kind: "", rank: -1 };
  let path = [root];
  const add = (item, kind) => { const node = { item, kind, kids: [] }; path[path.length - 1].kids.push(node); path.push(node); };
  items.forEach((item, at) => {
    if (item.stem) return add(item, "Q");
    const kind = item.label ? item.label.kind : "", next = items.slice(at + 1).find(i => i.label);
    /* "(B) Solve the following subquestions." opens a new section, whatever came before it */
    if (kind === "A" && HEADING.test(item.text.slice(item.text.indexOf(")") + 1).trim()) && item.text.length < 160) { path = [root]; return add(item, "Q"); }
    const known = path.findIndex((n, k) => k && n.kind === kind);
    if (item.free) { // its number was not read: another of the same kind as the questions round it
      const inner = path[path.length - 1], before = inner.item && inner.item.label;
      const part = before && next && next.label.kind === before.kind && next.label.no === before.no + 2;
      path = part ? path.slice(0, -1) : path.slice(0, 2 > path.length ? 1 : path.findIndex((n, k) => k && n.kind !== "Q") < 0 ? path.length : path.findIndex((n, k) => k && n.kind !== "Q"));
      return add(item, part ? before.kind : (path[path.length - 1].kids[0] || {}).kind || "n");
    }
    if (known > 0) path = path.slice(0, known);
    else if (item.label.no > 1) while (path.length > 1 && RANK[path[path.length - 1].kind] >= RANK[kind]) path.pop();
    add(item, kind);
  });
  /* each question with all its parts below it; a heading gives way to the questions under it */
  const out = [], bare = t => unnumber(t).trim(), whole = n => [n.item.text, ...n.kids.map(whole)].join("\n");
  const visit = (node, lead) => {
    const say = bare(node.item.text), kids = node.kids;
    if (!kids.length) { if (say.replace(/[^\p{L}\p{M}]/gu, "").length >= (lead ? 1 : 12)) out.push(lead ? lead + "\n" + node.item.text : node.item.text); return; }
    /* a bare number over one part: the part is the question */
    if (kids.length === 1 && !say.replace(/[^\p{L}\p{M}]/gu, "")) return visit(kids[0], lead);
    const options = kids.every(k => k.kind === "A"), ask = kids.filter(k => ASKS.test(whole(k))).length, empty = !TELLS.test(say.replace(/\bany\s+\S+|\(.*?\)|\[.*?\]/gi, ""));
    const all = whole(node);
    if (options || (kids.length === 1 && !empty)) { out.push(all); return; }
    /* a heading, or an order for many questions: "Find the distance between the following points. (1) ... (2) ..." */
    const heading = (HEADING.test(say) && say.length < 140 && !/\b(?:figure|if|given\s+that)\b/i.test(say)) || (HEADING_.test(say) && !TELLS.test(say.replace(/\(.*?\)/g, ""))) || empty;
    /* questions that can each be answered without the words above them are questions of their own */
    const alone = kids.length > 1 && !judge(all) && kids.every(k => judge(unnumber(whole(k))));
    /* Parts that each tell their own facts and ask their own thing are different questions, even when
       the words of all of them together happen to look like one the app knows */
    const separate = heading && kids.length > 1 && !/\bactivity\b|\bblanks?\b|\bproof\b/i.test(say) && kids.every(k => { const t = unnumber(whole(k)); return TELLS.test(t) && ASKS.test(t) && !CARRIES.test(t); });
    if (heading || alone || node.kind === "Q" && kids.some(k => k.kids.length)) {
      if (separate || !judge(all)) { const order = !ask && ASKS.test(say) ? bare(node.item.text) : ""; for (const k of kids) visit(k, order); return; }
    }
    out.push(all);
  };
  for (const n of root.kids) {
    const from = out.length;
    visit(n, "");
    /* "(ii) Hence find …" stays with the part it follows on from */
    if (from && out.length > from && CARRIES.test(bare(out[from]))) out[from - 1] += "\n" + out.splice(from, 1)[0];
  }
  /* "(a) 30° (b) 45° (c) 60° (d) 90°" under a question that asks for one thing are its four options */
  const four = /(\(\s*)a(\s*\)\s*)([^()]{1,30}?)(\s*\(\s*)b(\s*\)\s*)([^()]{1,30}?)(\s*\(\s*)c(\s*\)\s*)([^()]{1,30}?)(\s*\(\s*)d(\s*\)\s*)([^()]{1,30})$/;
  const texts = out.map(t => four.test(t) && !ASKS.test(four.exec(t).slice(3).filter((x, i) => i % 3 === 0).join(" ")) && !/\b(?:following|each|these)\b/i.test(t) ? t.replace(four, "$1A$2$3$4B$5$6$7C$8$9$10D$11$12") : t);
  /* what the question names helps to read its parts: "□ABCD ... (i) Find LC." is ∠C */
  texts.forEach((t, i) => { if (t.includes("\n")) texts[i] = names(t); });
  /* the parts of one question are no choice; one question in the picture needs no choice either */
  return texts.length > 1 || (texts.length && (list.length > 1)) ? texts : [];
}

let script = null, worker = null, loaded = "", report = () => {}, english = null;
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
  worker = await start(langs, m => report(m));
  loaded = langs.join("+");
  return worker;
}
const start = (langs, logger) => new Promise((ok, bad) => {
  const timer = setTimeout(() => bad(new Error("the photo reader took too long to start")), 120000);
  const done = fn => value => { clearTimeout(timer); fn(value); };
  g.Tesseract.createWorker(langs, 1, { logger, errorHandler: done(bad) }).then(done(ok), done(bad));
});
/* The single letters and numbers of a diagram are read by the English reader alone: with a second
   language loaded it mistakes them (a 5 for a 3). It is started only if a picture has a diagram. */
async function lettersReader(main, langs) {
  if (langs.length === 1) return main;
  if (!english) english = start(["eng"], () => {}).catch(e => { english = null; throw e; });
  return english;
}

/* ---------- the picture ---------- */
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const pen = c => { const x = c.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high"; return x; };

/* the photo, the right way up and at a size that can be worked on */
async function picture(file) {
  const url = URL.createObjectURL(file), img = new Image();
  try { img.src = url; await img.decode(); }
  finally { URL.revokeObjectURL(url); }
  const k = Math.min(3, SIDE / Math.max(img.naturalWidth, img.naturalHeight));
  const c = canvas(img.naturalWidth * k, img.naturalHeight * k), x = pen(c);
  x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); // see-through pictures get white paper
  x.drawImage(img, 0, 0, c.width, c.height);
  return c;
}
function grey(c) {
  const rgba = pen(c).getImageData(0, 0, c.width, c.height).data, data = new Uint8Array(c.width * c.height), hist = new Uint32Array(256);
  for (let i = 0, j = 0; i < data.length; i++, j += 4) hist[data[i] = (rgba[j] * 299 + rgba[j + 1] * 587 + rgba[j + 2] * 114) / 1000]++;
  const at = share => { let v = 0, seen = 0; while (v < 255 && seen + hist[v] <= data.length * share) seen += hist[v++]; return v; };
  /* light writing on a dark screen is turned round. A dim photo of paper is not: its writing is darker than most of it */
  const mid = at(0.5);
  if (mid < 100 && at(0.99) - mid > 1.5 * (mid - at(0.03))) for (let i = 0; i < data.length; i++) data[i] = 255 - data[i];
  return { data, w: c.width, h: c.height };
}
function painted({ data, w, h }, k = 1) {
  const c = canvas(w, h), x = pen(c), img = x.createImageData(w, h);
  for (let i = 0, j = 0; i < data.length; i++, j += 4) { img.data[j] = img.data[j + 1] = img.data[j + 2] = data[i]; img.data[j + 3] = 255; }
  x.putImageData(img, 0, 0);
  if (k === 1) return c;
  const out = canvas(w * k, h * k), y = pen(out);
  y.drawImage(c, 0, 0, out.width, out.height);
  return out;
}
/* paints out a strip of the facing page caught at the side of the picture, in the colour of the paper */
function unside(c) {
  const flat = Clean.flatten(grey(c)), sides = Clean.strip(Clean.analyse(flat), flat.w, flat.h);
  if (!sides) return false;
  const x = pen(c), img = x.getImageData(0, 0, c.width, c.height), rgba = img.data, w = c.width, h = c.height;
  const cos = Math.cos(sides.tilt), sin = Math.sin(sides.tilt);
  for (const [gap, left] of [[sides.left, true], [sides.right, false]]) {
    if (gap === null) continue;
    let paper = [255, 255, 255];
    for (let y = 0; y < h; y++) {
      const at = Math.max(0, Math.min(w - 1, Math.round(w / 2 + (gap - w / 2 - (y - h / 2) * sin) / cos)));
      if (y % 40 === 0) {
        const seen = [[], [], []];
        for (let yy = y; yy < Math.min(h, y + 40); yy += 3) for (let xx = Math.max(0, at - 9); xx <= Math.min(w - 1, at + 9); xx += 3)
          for (let k = 0; k < 3; k++) seen[k].push(rgba[(yy * w + xx) * 4 + k]);
        paper = seen.map(middle);
      }
      for (let xx = left ? 0 : at; xx < (left ? at : w); xx++) for (let k = 0; k < 3; k++) rgba[(y * w + xx) * 4 + k] = paper[k];
    }
  }
  x.putImageData(img, 0, 0);
  return true;
}
/* turns the picture so the lines of writing are level */
function level(flat, angle) {
  const src = painted(flat), cos = Math.abs(Math.cos(angle)), sin = Math.abs(Math.sin(angle));
  const c = canvas(flat.w * cos + flat.h * sin, flat.w * sin + flat.h * cos), x = pen(c);
  x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
  x.translate(c.width / 2, c.height / 2); x.rotate(-angle); x.drawImage(src, -flat.w / 2, -flat.h / 2);
  return grey(c);
}
/* pale grey writing is made darker: the engine can pass over a whole line of it */
function sharpen(p) {
  const hist = new Uint32Array(256);
  let ink = 0, dark = 0, seen = 0;
  for (const v of p.data) if (v < 200) { hist[v]++; ink++; }
  while (dark < 199 && seen + hist[dark] < ink * 0.05) seen += hist[dark++]; // how dark the darkest ink is
  if (dark <= 80) return p;
  const lo = dark - 20;
  for (let i = 0; i < p.data.length; i++) { const v = (p.data[i] - lo) * 255 / (220 - lo); p.data[i] = v < 0 ? 0 : v > 255 ? 255 : v; }
  return p;
}
/* where a point of the picture lands when it is levelled */
function turn(p, from, to, angle) {
  const dx = p.x - from.w / 2, dy = p.y - from.h / 2, cos = Math.cos(angle), sin = Math.sin(angle);
  return { x: dx * cos + dy * sin + to.w / 2, y: dy * cos - dx * sin + to.h / 2, top: p.top };
}
function prepare(c, grow = 1) {
  let flat = Clean.flatten(grey(c)), found = Clean.analyse(flat);
  const marks = found.cut, whole = flat, angle = Math.abs(found.tilt) > 0.005 ? found.tilt : 0; // on the picture as taken
  let cut = marks;
  if (Math.abs(found.tilt) > 0.005) {
    const turned = level(flat, found.tilt);
    cut = cut.map(p => turn(p, flat, turned, found.tilt));
    flat = turned; found = Clean.analyse(flat);
  }
  const { H, labels, keep, parts } = found;
  /* square-root signs are taken out of the picture and written back into the words afterwards */
  const signs = Clean.radicals(flat, found.list, labels, H);
  for (const r of signs) keep.delete(r.blot);
  const k = Math.min(3.5, Math.max(0.4, LETTER * grow / H), 3200 * grow / Math.max(flat.w, flat.h));
  const page = Clean.only(flat, labels, keep, H, 0.9, parts.map(p => p.bar), Clean.gaps(keep, H));
  /* where a place on the prepared picture is on the photo */
  const back = (x0, y0, k) => p => {
    const at = { x: p.x / k + x0, y: p.y / k + y0 };
    return angle ? turn(at, flat, whole, -angle) : at;
  };
  if (!page) return { image: painted(flat), parts: [], dots: [], signs: [], cut, marks, back: back(0, 0, 1) };
  return {
    back: back(page.x0, page.y0, k),
    image: painted(sharpen(page), k),
    marks,
    signs: signs.map(r => ({ x0: (r.x0 - page.x0) * k, x1: (r.x1 - page.x0) * k, y0: (r.y0 - page.y0) * k, y1: (r.y1 - page.y0) * k, H: H * k })),
    cut: cut.map(p => ({ x: (p.x - page.x0) * k, y: (p.y - page.y0) * k, top: p.top })),
    dots: Clean.points(flat, labels, keep, H).map(d => ({ x: (d.x - page.x0) * k, y: (d.y - page.y0) * k })),
    parts: parts.map(p => {
      const top = Clean.only(flat, labels, new Set(p.over), H, 0.5), under = Clean.only(flat, labels, new Set(p.under), H, 0.5);
      return { x: ((p.bar.x0 + p.bar.x1) / 2 - page.x0) * k, y: ((p.bar.y0 + p.bar.y1) / 2 - page.y0) * k, equals: p.equals, top: painted(top, k), under: painted(under, k) };
    })
  };
}

function rootSigns(c) {
  const flat = Clean.flatten(grey(c)), found = Clean.analyse(flat);
  return Clean.radicals(flat, found.list, found.labels, found.H).map(r => ({ x0: r.x0, x1: r.x1, y0: r.y0, y1: r.y1, H: found.H }));
}

/* ---------- reading ---------- */
async function words(worker, image, mode, only) {
  await worker.setParameters({ tessedit_pageseg_mode: mode, tessedit_char_whitelist: only || "" });
  return (await worker.recognize(image, {}, { blocks: true, text: true })).data;
}
/* a dot seen in the picture between two figures that were read without it is a decimal point */
function mend(words, dot) {
  const all = words.flatMap((w, n) => w.symbols.map((c, i) => ({ n, i, text: c.text, mid: (c.bbox.x0 + c.bbox.x1) / 2 })));
  const at = all.findIndex(c => c.mid > dot.x), a = all[at - 1], b = all[at];
  if (!a || !b || !/^\d$/.test(a.text) || !/^\d$/.test(b.text)) return;
  const before = words[a.n].symbols.slice(0, a.i + 1).map(c => c.text).join("");
  if (a.n === b.n) words[a.n].text = before + "." + words[a.n].symbols.slice(a.i + 1).map(c => c.text).join("");
  else { words[a.n].text = before + "." + words[b.n].text; words[a.n].symbols = words[a.n].symbols.concat(words[b.n].symbols); words.splice(b.n, 1); }
}
/* Words of the facing page, or the marks printed at the edge: a few of them stand to the right of an empty
   strip that runs down the whole picture, just where the long lines of the question end. They are left out */
function aside(lines) {
  const all = lines.flatMap(l => l.words); if (lines.length < 4 || all.length < 16) return;
  const high = middle(all.map(w => w.bbox.y1 - w.bbox.y0)), spans = all.map(w => [w.bbox.x0, w.bbox.x1]).sort((a, b) => a[0] - b[0]);
  let edge = -Infinity, gap = null;
  for (const [x0, x1] of spans) { if (edge > -Infinity && x0 - edge > 1.3 * high) gap = [edge, x0]; edge = Math.max(edge, x1); }
  if (!gap) return;
  const right = w => w.bbox.x0 >= gap[1], outside = all.filter(right), ends = lines.map(l => Math.max(...l.words.filter(w => !right(w)).map(w => w.bbox.x1), -Infinity));
  if (outside.length > 0.14 * all.length || lines.some(l => l.words.filter(right).length > 3) || ends.filter(x => x > gap[0] - 2.5 * high).length < 3) return;
  for (let i = lines.length - 1; i >= 0; i--) {
    const l = lines[i]; if (!l.words.some(right)) continue;
    l.words = l.words.filter(w => !right(w));
    if (!l.words.length) { lines.splice(i, 1); continue; }
    l.x1 = Math.max(...l.words.map(w => w.bbox.x1));
  }
}
/* the lines as the engine found them, with each stacked fraction and lost decimal point put back */
const BARE = /^(?:Q\.?)?\(?(?:\d{1,2}|[ivx]{1,4}|[a-h])[.)\]]$/i;
function compose(data, fractions, dots, cut, signs) {
  const lines = (data.blocks || []).flatMap(b => b.paragraphs).flatMap(p => p.lines).map(l => {
    const words = l.words.map(w => ({ bbox: w.bbox, text: w.text, symbols: w.symbols || [] }));
    for (const d of dots || []) if (d.y > l.bbox.y0 && d.y < l.bbox.y1) mend(words, d);
    return { y0: l.bbox.y0, y1: l.bbox.y1, x0: l.bbox.x0, x1: l.bbox.x1, words: words.map(w => ({ x: (w.bbox.x0 + w.bbox.x1) / 2, text: w.text, bbox: w.bbox })) };
  });
  aside(lines);
  /* question numbers printed in a column of their own go back in front of their lines */
  for (const n of lines.filter(l => l.words.length && l.words.every(w => BARE.test(w.text)))) {
    const beside = lines.filter(l => l !== n && !l.words.every(w => BARE.test(w.text)) && l.x0 > n.x1 && Math.min(l.y1, n.y1) - Math.max(l.y0, n.y0) > 0.5 * (n.y1 - n.y0))
      .sort((a, b) => a.x0 - b.x0)[0];
    if (!beside) continue;
    beside.words.unshift(...n.words); beside.x0 = n.x0;
    lines.splice(lines.indexOf(n), 1);
  }
  /* The engine can also see a few letters of a line a second time, as a line of their own ("(i) Prove"
     came out as "(i) P Prove"): single marks lying within another line, over its own words. */
  const tall = l => l.y1 - l.y0;
  const ghost = l => l.words.length > 1 && l.words.every(w => w.bbox && w.text.length === 1) && lines.some(o => o !== l && o.words.length > 3 && o.x0 <= l.x0 + 4 && o.x1 >= l.x1 - 4 &&
    Math.min(l.y1, o.y1) - Math.max(l.y0, o.y0) > 0.6 * tall(l) && l.words.some(w => o.words.some(q => q.bbox && Math.min(w.bbox.x1, q.bbox.x1) - Math.max(w.bbox.x0, q.bbox.x0) > 0.6 * (w.bbox.x1 - w.bbox.x0))));
  for (const l of lines.filter(ghost)) lines.splice(lines.indexOf(l), 1);
  /* The engine can break one printed line in two (a bent page lifts its far end). The parts are put
     back together: their words never stand over one another, as the words of two lines do. */
  const near = (a, b) => {
    const high = Math.max(tall(a), tall(b)), full = l => l.words.filter(w => w.bbox && w.bbox.y1 - w.bbox.y0 >= 0.4 * high);
    let best = null;
    for (const p of full(a)) for (const q of full(b)) {
      const gap = Math.max(q.bbox.x0 - p.bbox.x1, p.bbox.x0 - q.bbox.x1);
      if (!best || gap < best.gap) best = { gap, over: (Math.min(p.bbox.y1, q.bbox.y1) - Math.max(p.bbox.y0, q.bbox.y0)) / Math.min(p.bbox.y1 - p.bbox.y0, q.bbox.y1 - q.bbox.y0) };
    }
    const stacked = full(a).some(p => full(b).some(q => Math.min(p.bbox.x1, q.bbox.x1) - Math.max(p.bbox.x0, q.bbox.x0) > 0.3 * Math.min(p.bbox.x1 - p.bbox.x0, q.bbox.x1 - q.bbox.x0)));
    return !stacked && best && best.over > 0.3 && best.gap < 8 * high;
  };
  for (let again = true; again;) {
    again = false;
    search: for (let i = 0; i < lines.length; i++) for (let j = lines.length - 1; j > i; j--) {
      if (!near(lines[i], lines[j])) continue;
      /* the longer part keeps its place in the reading order; the short one joins it */
      const [keep, part] = lines[j].words.length > lines[i].words.length ? [lines[j], lines[i]] : [lines[i], lines[j]];
      keep.words = keep.words.concat(part.words).filter(w => !/^[.·'`,]+$/.test(w.text)).sort((p, q) => p.x - q.x);
      keep.x0 = Math.min(keep.x0, part.x0); keep.x1 = Math.max(keep.x1, part.x1);
      lines.splice(lines.indexOf(part), 1);
      again = true;
      break search;
    }
  }
  for (const f of fractions) {
    let best = null, gap = Infinity;
    for (const l of lines) { const d = (f.y < l.y0 ? l.y0 - f.y : f.y > l.y1 ? f.y - l.y1 : 0) + 0.01 * Math.max(0, l.x0 - f.x, f.x - l.x1); if (d < gap) { gap = d; best = l; } }
    if (!best || gap > 60) { best = { y0: f.y, y1: f.y, x0: f.x, x1: f.x, words: [] }; lines.push(best); lines.sort((a, b) => a.y0 - b.y0); }
    const at = best.words.findIndex(w => w.x > f.x);
    best.words.splice(at < 0 ? best.words.length : at, 0, { x: f.x, text: f.text });
  }
  /* a root sign goes in front of the number that stands under it; if that number cannot be found the
     sign is left on its own, so the app asks instead of reading √40 as 40 */
  for (const r of signs || []) {
    const mid = (r.y0 + r.y1) / 2, line = lines.filter(l => mid > l.y0 - r.H && mid < l.y1 + r.H).sort((a, b) => Math.abs((a.y0 + a.y1) / 2 - mid) - Math.abs((b.y0 + b.y1) / 2 - mid))[0];
    if (!line) continue;
    const word = line.words.find(w => w.bbox && w.bbox.x1 > r.x1 && w.bbox.x0 < r.x1 + 1.6 * r.H && w.bbox.x0 > r.x0 - 0.5 * r.H && /^[^\d]{0,2}\d/.test(w.text));
    if (word) word.text = "√" + word.text.replace(/^[^\d]+/, "");
    else { const at = line.words.findIndex(w => w.x > r.x1); line.words.splice(at < 0 ? line.words.length : at, 0, { x: r.x1, text: "√" }); }
  }
  return lines.map(l => {
    const run = (cut || []).filter(p => p.x >= l.x0 - 4 && p.x <= l.x1 + 4 && p.y >= l.y0 - 4 && p.y <= l.y1 + 4);
    return { text: l.words.map(w => w.text).join(" "), x0: l.x0, x1: l.x1, y0: l.y0, y1: l.y1, cutTop: run.filter(p => p.top).length >= 2, cutBottom: run.filter(p => !p.top).length >= 2 };
  }).filter(l => l.text.trim());
}

/* paints the marked pixels with the colour of the paper round them. Plain white would leave their
   shapes showing on a grey or shaded page, to be read again as ghost letters */
function paintOut(rgba, w, h, mask, labels, tile) {
  const cols = Math.ceil(w / tile), rows = Math.ceil(h / tile), paper = [];
  for (let ty = 0; ty < rows; ty++) for (let tx = 0; tx < cols; tx++) {
    const seen = [[], [], []];
    for (let y = ty * tile; y < Math.min(h, (ty + 1) * tile); y += 2) for (let x = tx * tile; x < Math.min(w, (tx + 1) * tile); x += 2) {
      const i = y * w + x;
      if (!mask[i] && !(labels[i] > 0)) for (let c = 0; c < 3; c++) seen[c].push(rgba[i * 4 + c]);
    }
    paper.push(seen[0].length > 8 ? seen.map(v => v.sort((a, b) => a - b)[v.length >> 1]) : null);
  }
  /* a tile that is all diagram takes the paper of its neighbours */
  for (let left = paper.filter(p => !p).length; left && left < paper.length;) {
    const found = paper.map((p, i) => {
      if (p) return p;
      const near = [i % cols && i - 1, (i + 1) % cols && i + 1, i - cols, i + cols].map(j => j !== 0 && paper[j]).filter(Boolean);
      return near.length ? near[0] : null;
    });
    found.forEach((p, i) => { paper[i] = p; });
    const now = paper.filter(p => !p).length;
    if (now === left) break;
    left = now;
  }
  /* shaded smoothly from tile to tile */
  const at = (tx, ty) => paper[Math.max(0, Math.min(rows - 1, ty)) * cols + Math.max(0, Math.min(cols - 1, tx))] || [255, 255, 255];
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i]) continue;
    const gx = (i % w) / tile - 0.5, gy = Math.floor(i / w) / tile - 0.5, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0;
    const a = at(x0, y0), b = at(x0 + 1, y0), c = at(x0, y0 + 1), d = at(x0 + 1, y0 + 1);
    for (let k = 0; k < 3; k++) rgba[i * 4 + k] = (a[k] * (1 - fx) + b[k] * fx) * (1 - fy) + (c[k] * (1 - fx) + d[k] * fx) * fy;
  }
}
/* the diagrams on the picture, and the picture with them painted out: their letters and numbers
   are read as parts of the diagram, not as words of the question */
async function diagrams(reader, photo) {
  const flat = Clean.flatten(grey(photo));
  const seen = Clean.analyse(flat), page = { flat, H: seen.H, list: seen.list.slice(), labels: seen.labels.slice(), boxes: [] };
  const out = await Figure.read(flat, async (pic, mode, only) => words(await reader(), painted(pic), mode, only), seen);
  page.boxes = out.boxes;
  if (!out.figures.length) return { figures: [], photo, page };
  const { labels, H } = out, { w, h } = flat, ids = new Set([...out.used].map(b => b.id)), reach = Math.max(3, Math.round(H * 0.18));
  const mask = new Uint8Array(w * h);
  for (let i = 0; i < labels.length; i++) {
    if (!ids.has(labels[i])) continue;
    const px = i % w, py = (i - px) / w;
    for (let y = Math.max(0, py - reach); y <= Math.min(h - 1, py + reach); y++)
      for (let x = Math.max(0, px - reach); x <= Math.min(w - 1, px + reach); x++) {
        /* a letter of the question that comes close is left alone */
        if (!(labels[y * w + x] > 0) || ids.has(labels[y * w + x])) mask[y * w + x] = 1;
      }
  }
  const c = canvas(w, h), x = pen(c);
  x.drawImage(photo, 0, 0);
  const img = x.getImageData(0, 0, w, h);
  paintOut(img.data, w, h, mask, labels, Math.max(24, Math.round(H * 2)));
  x.putImageData(img, 0, 0);
  return { figures: out.figures, photo: c, page };
}

/* ---------- which drawing belongs to which question ---------- */
const terms = t => String(t).toLowerCase().match(/[\p{L}\p{M}]{2,}|\d+(?:\.\d+)?/gu) || [];
/* the question each line of writing went into, or -1: both are in the order of the page */
function owners(rows, texts) {
  const sets = texts.map(t => new Set(terms(t))), n = texts.length;
  let best = Array(n + 1).fill(-Infinity), ways = Array(n + 1).fill(null);
  best[0] = 0; ways[0] = null; // state 0: nothing yet, state q + 1: the last line went into question q
  for (const r of rows) {
    const t = terms(r.text), next = best.slice(), way = ways.map((w, s) => ({ q: -1, before: w }));
    for (let q = 0; q < n; q++) {
      const gain = t.filter(x => sets[q].has(x)).length - 0.6 * t.length;
      if (t.length && gain > 0) for (let s = 0; s <= q + 1; s++) {
        const sum = best[s] + gain + (s === q + 1 ? 0.05 : 0);
        if (sum > next[q + 1]) { next[q + 1] = sum; way[q + 1] = { q, before: ways[s] }; }
      }
    }
    best = next; ways = way;
  }
  const out = [];
  for (let w = ways[best.indexOf(Math.max(...best))]; w; w = w.before) out.unshift(w.q);
  return out;
}
const SPEAKS = /\bfig(?:ure|\.)?(?![a-z])|\bdiagram\b|\bas\s+shown\b|आकृती|आकृति|चित्र/i;
/* the question a drawing stands with. The lines beside it say it best, then those above and below it */
function ownerOf(box, rows, who, texts, known, H) {
  const set = rows.map((r, i) => ({ r, q: who[i] })).filter(l => l.q >= 0);
  if (!set.length) return texts.length === 1 ? 0 : -1;
  const over = (a0, a1, b0, b1) => Math.min(a1, b1) - Math.max(a0, b0);
  const column = set.filter(l => over(l.r.x0, l.r.x1, box.x0, box.x1) > 0);
  const above = column.filter(l => (l.r.y0 + l.r.y1) / 2 < box.y0 + 0.15 * (box.y1 - box.y0)).sort((a, b) => b.r.y1 - a.r.y1)[0];
  const below = column.filter(l => (l.r.y0 + l.r.y1) / 2 > box.y1 - 0.15 * (box.y1 - box.y0)).sort((a, b) => a.r.y0 - b.r.y0)[0];
  const side = set.filter(l => over(l.r.y0, l.r.y1, box.y0, box.y1) > 0.4 * (l.r.y1 - l.r.y0) && Math.max(l.r.x0 - box.x1, box.x0 - l.r.x1) > -H && Math.max(l.r.x0 - box.x1, box.x0 - l.r.x1) < 8 * H);
  const votes = new Map(); for (const l of side) votes.set(l.q, (votes.get(l.q) || 0) + 1);
  const beside = [...votes].sort((a, b) => b[1] - a[1])[0];
  const near = [beside && beside[0], above && above.q, below && below.q], speaks = q => SPEAKS.test(texts[q]);
  let own = -1;
  if (above && below && above.q === below.q) own = above.q;
  else if (beside && beside[1] >= 2) own = beside[0];
  else if (above && below) own = speaks(above.q) !== speaks(below.q) ? (speaks(above.q) ? above.q : below.q) : below.r.y0 - box.y1 < 0.3 * (box.y0 - above.r.y1) && box.y0 - above.r.y1 > 2 * H ? below.q : above.q;
  else if (above || below) own = (above || below).q;
  else if (beside) own = beside[0];
  /* its number and its letters say more than its place: "In figure 1.55, ∠EDC = 75°" */
  const { no, names } = known, called = q => no && [...texts[q].matchAll(/fig(?:ure)?s?\.?\s*(\d+(?:\s*[.,]\s*\d+)?)|(?:आकृती|आकृति)\S*\s*(\d+(?:\s*[.,]\s*\d+)?)/gi)].map(m => (m[1] || m[2]).replace(/\s/g, "").replace(",", "."));
  const score = q => {
    const nos = called(q), said = new Set((texts[q].match(/(?<![A-Za-z])[A-Z]{1,4}(?![A-Za-z])/g) || []).join(""));
    const letters = names && names.length > 2 ? names.filter(n => said.has(n)).length / names.length : 0;
    return (nos && nos.length ? (nos.includes(no) ? 3 : -1) : 0) + (letters > 0.45 ? letters : 0) + (q === own ? 0.3 : near.includes(q) ? 0.15 : 0) - 0.03 * Math.abs(q - own);
  };
  return texts.map((t, q) => [score(q), q]).sort((a, b) => b[0] - a[0] || a[1] - b[1])[0][1];
}
/* The drawings of the page, each cut out of the photo and given to its question:
   [{ src, w, h, question, figure }]. figure: which of the diagrams that were read stands in it */
function drawings(page, figures, rows, texts) {
  const { flat, H, list, labels, boxes } = page, who = owners(rows, texts), lines = rows.filter((r, i) => who[i] >= 0 || terms(r.text).filter(t => t.length > 2).length > 3);
  const holds = (box, b) => (b.x0 + b.x1) / 2 > box.x0 && (b.x0 + b.x1) / 2 < box.x1 && (b.y0 + b.y1) / 2 > box.y0 && (b.y0 + b.y1) / 2 < box.y1;
  /* "Fig. 7.23" under a drawing whose letters were not read */
  const caption = box => {
    const all = rows.map(r => [/^\W*fig[a-z]*\W*\s*(\d+(?:\s*[.,]\s*\d+)?)\W*$/i.exec(r.text), Math.hypot(Math.max(r.x0 - box.x1, box.x0 - r.x1, 0), Math.max(r.y0 - box.y1, box.y0 - r.y1, 0))]).filter(([m, d]) => m && d < 4 * H).sort((a, b) => a[1] - b[1])[0];
    return all ? all[0][1].replace(/\s/g, "").replace(",", ".") : null;
  };
  const out = Figure.drawn(flat, { list, labels, H }, lines, boxes.flat()).map(box => {
    const inside = boxes.findIndex(parts => parts.some(b => holds(box, b))), f = figures[inside];
    return { box, figure: f ? inside : null, question: ownerOf(box, rows, who, texts, { no: f && f.no || caption(box), names: f ? Object.keys(f.points) : null }, H) };
  });
  return out.sort((a, b) => a.box.y0 - b.box.y0 || a.box.x0 - b.box.x0).slice(0, 12).map(({ box, figure, question }) => Object.assign(cutOut(flat, box, H), { figure, question }));
}
/* one piece of the photo with the shade of the page taken off it, small enough to be kept on the device */
function cutOut(flat, box, H) {
  const m = 0.5 * H, x0 = Math.max(0, Math.round(box.x0 - m)), y0 = Math.max(0, Math.round(box.y0 - m)), w = Math.min(flat.w, Math.round(box.x1 + m)) - x0, h = Math.min(flat.h, Math.round(box.y1 + m)) - y0;
  const data = new Uint8Array(w * h);
  /* the paper is made white, so that what shows through from the back of the page is gone */
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) data[y * w + x] = Math.max(0, Math.min(255, (flat.data[(y + y0) * flat.w + x + x0] - 40) * 255 / 165));
  const c = painted({ data, w, h }, Math.min(1, 520 / Math.max(w, h)));
  return { src: c.toDataURL("image/jpeg", 0.72), w: c.width, h: c.height };
}

/* A little 2 or 3 written high is a power. The engine reads it as an ordinary figure, or, with the
   slanting letter under it, as "/2" ("4r²" came out as "4/2"). Whether the figure stands on the line
   or above it can be seen in the picture. */
function powers(image, data) {
  let ink = null;
  const dark = () => {
    if (!ink) {
      const rgba = pen(image).getImageData(0, 0, image.width, image.height).data;
      ink = new Uint8Array(image.width * image.height);
      for (let i = 0, j = 0; i < ink.length; i++, j += 4) ink[i] = (rgba[j] * 299 + rgba[j + 1] * 587 + rgba[j + 2] * 114) / 1000 < 150 ? 1 : 0;
    }
    return ink;
  };
  for (const line of (data.blocks || []).flatMap(b => b.paragraphs).flatMap(p => p.lines)) {
    const base = line.baseline;
    if (!base) continue;
    const under = x => base.x1 === base.x0 ? base.y0 : base.y0 + (base.y1 - base.y0) * (x - base.x0) / (base.x1 - base.x0);
    for (const word of line.words) {
      const signs = word.symbols || [];
      if (signs.map(q => q.text).join("") !== word.text || !/[A-Za-z)\/\],][23?]/.test(word.text)) continue;
      const text = signs.map(q => q.text);
      let changed = false;
      for (let i = 1; i < signs.length; i++) {
        if (!/^[23?]$/.test(signs[i].text) || !/^[A-Za-z)\/\],]$/.test(signs[i - 1].text)) continue;
        /* a slanting r can also be taken for a comma, but only after a number, as in 4r² */
        const afterNumber = i >= 2 && /^[\dπ]$/.test(signs[i - 2].text);
        if (signs[i - 1].text === "," && !afterNumber) continue;
        const b = signs[i].bbox, floor = under((b.x0 + b.x1) / 2), high = floor - word.bbox.y0;
        if (!(high > 8)) continue;
        /* the right half of the figure, clear of the letter it leans on */
        let low = -1, count = 0;
        const px = dark(), from = Math.max(0, Math.round(b.x0 + 0.45 * (b.x1 - b.x0))), to = Math.min(image.width - 1, Math.round(b.x1 - 0.1 * (b.x1 - b.x0)));
        for (let y = Math.max(0, Math.round(word.bbox.y0)); y <= Math.min(image.height - 1, Math.round(floor + 0.15 * high)); y++)
          for (let x = from; x <= to; x++) if (px[y * image.width + x]) { low = y; count++; }
        if (count < 0.06 * high * high || floor - low < 0.27 * high) continue;
        text[i] = signs[i].text === "3" ? "³" : "²";
        /* the slanting r, taken for a stroke of division */
        if (signs[i - 1].text === "," || (signs[i - 1].text === "/" && (i < 2 || afterNumber))) text[i - 1] = "r";
        changed = true;
      }
      if (changed) word.text = text.join("");
    }
  }
}

/* one reading of the picture: cleaned first, or exactly as it was taken */
async function look(worker, photo, cleaned, latin, step, marks, grow, judge) {
  const ready = cleaned ? prepare(photo, grow) : { image: photo, parts: [], dots: [], cut: marks || [], marks };
  /* the look at the picture as taken needs the root signs too, at their places on that picture */
  const signs = cleaned ? ready.signs : rootSigns(photo);
  const { image, parts, dots, cut } = ready;
  step(0, 1 + parts.length * 2);
  const data = await words(worker, image, cleaned ? "3" : "6");
  try { powers(image, data); } catch (e) { console.warn("powers not looked for", e); }
  const fractions = [];
  /* one half of a fraction is looked at twice, the second time larger and with more room around it.
     A figure is taken only if both looks agree (or one is very sure): otherwise the fraction is left
     out, so the app asks for the ratio instead of drawing a wrong one. */
  const half = async c => {
    const read = async (image, mode) => { const d = await words(worker, image, mode, latin); return { text: d.confidence < 20 ? "" : d.text.replace(/\s+/g, ""), sure: d.confidence }; };
    const big = canvas(c.width * 2 + 40, c.height * 2 + 40), x = pen(big);
    x.fillStyle = "#fff"; x.fillRect(0, 0, big.width, big.height); x.drawImage(c, 20, 20, c.width * 2, c.height * 2);
    const one = await read(c, "7"), two = await read(big, "8");
    if (one.text && two.text) return one.text === two.text ? one.text : "";
    const only = one.text ? one : two;
    return only.sure >= (/\d/.test(only.text) ? 85 : 60) ? only.text : "";
  };
  let done = 0;
  for (const p of parts) {
    step(++done, 1 + parts.length * 2);
    const top = await half(p.top);
    step(++done, 1 + parts.length * 2);
    const under = await half(p.under);
    /* a figure read as the letter that looks like it */
    const figure = (t, other) => /^\d+$/.test(other) && /^[SOIl]$/.test(t) ? { S: "5", O: "0", I: "1", l: "1" }[t] : t;
    if (top && under) fractions.push({ x: p.x, y: p.y, text: (p.equals ? "= " : "") + figure(top, under) + "/" + figure(under, top) });
  }
  const lines = compose(data, fractions, dots, cut, signs), back = ready.back || (p => p);
  /* the lines of writing, where they stand on the photo */
  const rows = lines.map(l => {
    const at = [[l.x0, l.y0], [l.x1, l.y0], [l.x0, l.y1], [l.x1, l.y1]].map(([x, y]) => back({ x, y })), xs = at.map(p => p.x), ys = at.map(p => p.y);
    /* on a sloping line the corners reach over its neighbours: its height is taken at the middle */
    return { text: tidy(l.text), x0: Math.min(...xs), x1: Math.max(...xs), y0: (ys[0] + ys[1]) / 2, y1: (ys[2] + ys[3]) / 2 };
  });
  const left = trim(lines).map(tidy), strings = lines.map(l => l.text);
  const parts_ = questions(lines, judge), list = parts_.length > 1 ? parts_ : [];
  /* one question with its parts keeps them on lines of their own */
  const text = parts_.length === 1 ? unnumber(parts_[0]) : unnumber(tidy(strings.join("\n")));
  const readable = data.confidence >= 35 && text.length >= 8;
  return { text: readable ? text : "", questions: readable ? list : [], confidence: data.confidence, left: readable ? left : [], marks: ready.marks, rows };
}

/* In an Indian-language question a stray little English "word" (वृत्त can come out as "ga") is a word
   that was not read. It is reported, because without it part of the question could be left out. */
const PLAIN = /^(?:cm|mm|km|seg|ray|arc|sin|cos|tan|cot|sec|and|or|the|of|at|to|on|in|an|is|be|so|it)$/;
function unread(text) {
  const s = String(text || ""), indic = (s.match(/[\u0900-\u0D7F]/g) || []).length;
  if (indic <= (s.match(/[A-Za-z]/g) || []).length) return [];
  return (s.match(/(?<![A-Za-z0-9])(?:[a-z]{2,3}|\d[a-z]{1,2})(?![A-Za-z0-9])/g) || []).filter(w => !PLAIN.test(w));
}

/* file → { text, questions, choices } with text "" if nothing readable. langs: the language codes the
   student uses. judge: words → the figure they ask for, or "" if they cannot be understood. */
async function read(file, langs, progress, judge = () => "") {
  /* English first: letters, numbers and signs come out best that way */
  const want = [...new Set(["eng", ...[].concat(langs).map(l => CODES[l]).filter(Boolean)])];
  let shown = 0, turn = 0, looks = want.length > 1 ? 2 : 1, stage = 0, stages = 1;
  report = m => {
    const share = m.status === "recognizing text" ? 0.4 + 0.6 * (turn + (stage + m.progress) / stages) / looks : 0.4 * m.progress;
    if (share > shown) { shown = share; progress(Math.min(1, share)); }
  };
  const taken = await picture(file);
  let aside = false;
  try { aside = unside(taken); } catch (e) { console.warn("side strip not removed", e); }
  const ready = await engine(want);
  const latin = want.length === 1 ? "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789" : "";
  const step = (n, of) => { stage = n; stages = of; };
  let figures = [], photo = taken, page = null;
  /* a picture whose diagram cannot be read is still read for its words */
  try { ({ figures, photo, page } = await diagrams(() => lettersReader(ready, want), taken)); } catch (e) { console.warn("diagram not read", e); }
  const understands = judge;
  judge = text => understands(text, figures);
  /* a question with parts can also be understood part by part */
  const clear = text => judge(text) || (understands.parts ? understands.parts(text, figures) : "");
  const done = got => {
    let drawn = [];
    const texts = got.questions.length ? got.questions : got.choices ? [got.choices[0]] : got.text ? [got.text] : [];
    if (page && texts.length) try { drawn = drawings(page, figures, got.rows || [], texts); } catch (e) { console.warn("drawings not cut out", e); }
    return Object.assign(got, { figures, aside, drawings: drawn });
  };
  const both = [await look(ready, photo, true, latin, step, undefined, undefined, judge)];
  /* An English page read with an Indian language loaded gets its marks wrong ("(b)" as "(७)", "cm" as "टी"):
     it is read again by the English reader alone, and that reading is the one used. */
  if (looks === 2 && english_(both[0])) {
    turn = 1; step(0, 1);
    try { both[0] = await look(await lettersReader(ready, want), photo, true, "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789", step, undefined, undefined, judge); }
    catch (e) { console.warn("English reader not started", e); }
  }
  /* For an Indian language the picture is also read as it was taken: the cleaning can spoil small marks. */
  else if (looks === 2) { turn = 1; step(0, 1); both.push(await look(ready, photo, false, latin, step, both[0].marks, undefined, judge)); }
  const chosen = best(both, clear);
  if (chosen.questions.length || chosen.choices || clear(chosen.text)) return done(chosen);
  /* not understood: one more look with the letters larger, which can bring out a half-hidden word */
  turn = looks++; step(0, 1);
  const closer = await look(ready, photo, true, latin, step, undefined, 1.3, judge);
  if (closer.questions.length || !clear(closer.text)) return done(chosen);
  /* it is taken only if it shows no number that the earlier looks did not */
  const numbers = t => t.match(/\d+(?:\.\d+)?/g) || [], seen = new Set(both.flatMap(r => numbers(r.text)));
  return done(numbers(closer.text).every(n => seen.has(n)) ? closer : chosen);
}
/* almost all the letters are English ones */
function english_(r) {
  const s = r.text + r.questions.join(" "), ours = (s.match(/[\u0900-\u0D7F]/g) || []).length, plain = (s.match(/[A-Za-z]/g) || []).length;
  return plain > 40 && ours < 0.08 * plain;
}
/* the better of the readings; two that ask for different figures are both offered */
function best(both, judge) {
  const [cleaned, taken] = both;
  if (!taken) return cleaned;
  if (cleaned.questions.length || taken.questions.length) {
    const score = r => r.questions.filter(judge).length * 100 + r.questions.length;
    return score(taken) > score(cleaned) ? taken : cleaned;
  }
  const understood = both.filter(r => judge(r.text));
  if (!understood.length) return cleaned.text ? cleaned : taken;
  /* two readings that ask for different figures: the student says which one is in the book */
  if (new Set(understood.map(r => judge(r.text))).size > 1) return Object.assign({}, understood[0], { choices: understood.map(r => r.text) });
  return understood[0];
}

const api = { read, tidy, questions, labelOf, aside, unread, unnumber, trim, prepare, picture, look, paintOut, owners, ownerOf };
if (node) module.exports = api; else g.Photo = api;
})(this);
