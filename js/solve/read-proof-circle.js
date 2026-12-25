/* Reading rules for the Circle chapter's proof questions. A rule takes a question only when both the
   set up and the statement to be proved are recognised, with the same point names in both, and when
   nothing else is asked to be proved. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const R = node ? require("./read.js") : g.SolveReader;

/* one spelling for each sign and word */
function tidy(raw) {
  return " " + String(raw).normalize("NFC").replace(/[\u00a0\u2000-\u200b]/g, " ")
    .replace(/\b(?:seg(?:ment)?|side)\b\.?/gi, " ").replace(/∥|\|\||‖|\bis\s+parallel\s+to\b|\bparallel\s+to\b/gi, "∥")
    .replace(/⊥|\bis\s+perpendicular\s+to\b|\bperpendicular\s+to\b/gi, "⊥").replace(/≅|\bis\s+congruent\s+to\b/gi, "=")
    .replace(/(?:\bangle\b|∠)\s*(?=[A-Z])/gi, "∠").replace(/\bradius (?=[A-Z]{2}\b)/g, "").replace(/(?:\btriangle\b|Δ|△)\s*(?=[A-Z]{3}\b)/g, "Δ")
    .replace(/(?:\b(?:quadrilateral|quad\.?)|□|◻)\s*(?=[A-Z]{4}\b)/gi, "□").replace(/\b(?:the\s+)?points?\s+(?=[A-Z]\b)/g, "")
    .replace(/\s+/g, " ").replace(/ ?([∥⊥=+]) ?/g, "$1") + " ";
}
const has = (s, ...list) => list.every(x => x.test(s));
/* the segment or angle named either way round */
const pair = (a, b) => `(?:${a}${b}|${b}${a})`;
const ang = (a, v, b) => `∠(?:${a}${v}${b}|${b}${v}${a})`;
const rx = (s, f = "") => new RegExp(s, f);
const distinct = list => new Set(list).size === list.length;

/* each rule gets the set up (before "prove") and the statement (after it); it returns the point names
   and the pieces of the statement it has understood */
const RULES = {
  "cp-bisect"(s, ask) {
    const m = /\b([A-Z])([A-Z]) bisects (?:each of )?(?:the )?∠([A-Z])([A-Z])([A-Z])/.exec(ask);
    if (!m || !has(s, /tangent/i)) return null;
    /* "OR bisects ∠MRN": the angle's vertex is the outside point, the other letter is the centre */
    const [, x, y, M, V, N] = m, O = V === y ? x : y;
    if (V !== x && V !== y) return null;
    const Rp = V;
    return { names: [Rp, M, N, O], said: [m[0], rx(`(?:as well as|and|,) ?${ang(M, O, N)}`)] };
  },
  "cp-square"(s, ask) {
    const m = /□([A-Z])([A-Z])([A-Z])([A-Z]) is (?:a )?square/.exec(ask);
    if (!m || !has(s, /tangent/i, /radius/i)) return null;
    const [, A, B, O, C] = m;
    if (!has(s, rx(`radius[^.]*(?:=|equal)|(?:=|equal)[^.]*radius|\\b(?:${pair(A, B)}|${pair(A, C)})=r\\b|\\br=(?:${pair(A, B)}|${pair(A, C)})`, "i"))) return null;
    return { names: [A, B, C, O], said: [m[0]] };
  },
  "cp-parallel"(s, ask) {
    const m = /\b([A-Z])([A-Z])∥([A-Z])([A-Z])\b/.exec(ask), c = /cent(?:re|er)s (?:as |at )?([A-Z]) and ([A-Z])\b/i.exec(s), t = /touch[^.]*?\b(?:at|in) ([A-Z])\b/i.exec(s);
    if (!m || !c || !t || /common tangent/i.test(s)) return null;
    const inside = /internally/i.test(s), outside = /externally/i.test(s);
    if (inside === outside) return null;
    let [, P, A, Q, B] = m;
    const centre = z => z === c[1] || z === c[2];
    if (!centre(P) && centre(A)) [P, A] = [A, P];
    if (!centre(Q) && centre(B)) [Q, B] = [B, Q];
    if (!distinct([P, Q, A, B, t[1]]) || ![c[1], c[2]].includes(P) || ![c[1], c[2]].includes(Q)) return null;
    if (!inside) return { id: "cp-parallel-ext", names: [P, Q, t[1], A, B], said: [m[0]] };
    const small = /(?:smaller|inner) circle (?:at|in) ([A-Z])\b/i.exec(s);
    if (!small) return null;
    if (small[1] === B) [P, A, Q, B] = [Q, B, P, A];
    if (small[1] !== A) return null;
    return { id: "cp-parallel-int", names: [P, Q, t[1], A, B], said: [m[0]] };
  },
  "cp-chord-arcs"(s, ask) {
    const m = /chord ([A-Z])([A-Z])=(?:chord )?([A-Z])([A-Z])\b/i.exec(s);
    if (!m) return null;
    const [, A, B, C, D] = m;
    const c = rx(`arc ?${pair(A, C)}=(?:arc ?)?${pair(B, D)}\\b`).exec(ask);
    return c && distinct([A, B, C, D]) ? { names: [A, B, C, D], said: [c[0]] } : null;
  },
  "cp-equilateral-arcs"(s, ask) {
    const m = /equilateral Δ([A-Z])([A-Z])([A-Z])/i.exec(s) || /Δ([A-Z])([A-Z])([A-Z]) is (?:an )?equilateral/i.exec(s);
    const c = /(?:the )?arcs? ?(?:[A-Z]{2}[^.]*)?(?:are|is) (?:all )?(?:congruent|equal)|arc ?[A-Z]{2}=(?:arc ?)?[A-Z]{2}(?:=(?:arc ?)?[A-Z]{2})?/i.exec(ask);
    if (!m || !c || !has(s, /circle/i)) return null;
    const rest = /(?:and )?find (?:the )?(?:measure of (?:the )?)?(?:m ?\( ?)?arc ?[A-Z]{3}\)?/i.exec(ask);
    return { names: [m[1], m[2], m[3], "C"], said: rest ? [c[0], rest[0]] : [c[0]] };
  },
  "cp-acute"(s, ask) {
    const d = /diameter ([A-Z])([A-Z])\b|\b([A-Z])([A-Z]) is (?:a |the )?diameter/.exec(s), t = /\b([A-Z]) (?:is|lies) (?:a point )?(?:outside|in the exterior of)/i.exec(s);
    const c = /∠([A-Z])([A-Z])([A-Z]) is (?:an )?acute(?: angle)?/.exec(ask);
    if (!d || !t || !c) return null;
    const Rp = d[1] || d[3], S = d[2] || d[4], Tn = t[1];
    return c[2] === Tn && [c[1], c[3]].sort().join("") === [Rp, S].sort().join("") && distinct([Rp, S, Tn]) ? { names: [c[1], c[3], Tn, spare(Rp, S, Tn)], said: [c[0]] } : null;
  },
  "cp-rectangle"(s, ask) {
    const m = /(?:every|any|a|each) rectangle is (?:a )?cyclic(?: □| quadrilateral)?/i.exec(ask);
    return m ? { names: ["A", "B", "C", "D"], said: [m[0]] } : null;
  },
  "cp-altitudes"(s, ask) {
    const t = /Δ([A-Z]{3})/.exec(s), a = /altitudes (?:are )?([A-Z])([A-Z])(?: and |, ?)([A-Z])([A-Z])\b|\b([A-Z])([A-Z]) and ([A-Z])([A-Z]) are (?:the )?altitudes/.exec(s);
    const c = /□([A-Z])([A-Z])([A-Z])([A-Z]) is (?:a )?cyclic(?: quadrilateral)?/.exec(ask);
    if (!t || !a || !c) return null;
    const one = a[1] ? [a[1] + a[2], a[3] + a[4]] : [a[5] + a[6], a[7] + a[8]], [, W, Z, P, Tn] = c;
    const meet = /(?:at|in) ([A-Z])\b/.exec(s.slice(a.index + a[0].length));
    if (!meet || meet[1] !== P) return null;
    const withZ = one.find(x => x.includes(Z)), withT = one.find(x => x.includes(Tn));
    if (!withZ || !withT || withZ === withT) return null;
    const Y = withZ.replace(Z, ""), X = withT.replace(Tn, "");
    if ([W, X, Y].sort().join("") !== t[1].split("").sort().join("") || !distinct([W, X, Y, Z, Tn, P])) return null;
    const rest = /(?:the )?(?:points )?([A-Z]), ?([A-Z]), ?([A-Z])(?:,| and) ?([A-Z]) are (?:concyclic|on (?:the |a )?(?:same )?circle)/.exec(ask);
    if (rest && rest.slice(1).sort().join("") !== [X, Z, Tn, Y].sort().join("")) return null;
    return { names: [W, X, Y, Z, Tn, P], said: rest ? [c[0], rest[0]] : [c[0]] };
  },
  "cp-diameter-tangent"(s, ask) {
    const m = /\b([A-Z])([A-Z]) ?[×x.*·] ?([A-Z])([A-Z])=4 ?r(?:²|\^2)/.exec(ask);
    if (!m) return null;
    const one = [m[1], m[2]], two = [m[3], m[4]], E = one.find(x => two.includes(x));
    if (!E) return null;
    const D = one.find(x => x !== E), G = two.find(x => x !== E);
    const F = (rx(`diameter ${E}([A-Z])\\b|diameter ([A-Z])${E}\\b|\\b${E}([A-Z]) is (?:a |the )?diameter`).exec(s) || []).slice(1).find(Boolean);
    if (!F || !distinct([D, E, F, G]) || !has(s, rx(`tangent[^.]{0,20}${pair(D, F)}|${pair(D, F)} is (?:a )?tangent`, "i"))) return null;
    return { names: [D, E, F, G], said: [m[0]] };
  },
  "cp-mean"(s, ask) {
    const m = /\b([A-Z])([A-Z])(?:²|\^2)=([A-Z])([A-Z]) ?[×x.*·] ?([A-Z])([A-Z])\b/.exec(ask), d = /diameter ([A-Z])([A-Z])\b|\b([A-Z])([A-Z]) is (?:a |the )?diameter/.exec(s);
    if (!m || !d) return null;
    const P = d[1] || d[3], Q = d[2] || d[4], p = /\b([A-Z])([A-Z])⊥(?:diameter )?([A-Z]{2})\b/.exec(s);
    if (!p || p[3].split("").sort().join("") !== [P, Q].sort().join("")) return null;
    const [Rp, S] = [p[1], p[2]], same = (x, y, a, b) => [x, y].sort().join("") === [a, b].sort().join("");
    if (!distinct([P, Q, Rp, S]) || !same(m[1], m[2], S, Rp) || !(same(m[3], m[4], P, S) && same(m[5], m[6], S, Q) || same(m[5], m[6], P, S) && same(m[3], m[4], S, Q))) return null;
    return { names: [P, Q, Rp, S], said: [m[0]] };
  },
  "cp-feet"(s, ask) {
    const d = /diameter ([A-Z])([A-Z])\b|\b([A-Z])([A-Z]) is (?:a |the )?diameter/.exec(s), m = /\b([A-Z])([A-Z])=([A-Z])([A-Z])\b/.exec(ask);
    const t = /(?:touches|tangent)[^.]*?\b(?:at|in) ([A-Z])\b/i.exec(s), c = /cent(?:re|er) (?:is )?([A-Z])\b/i.exec(s);
    if (!d || !m || !t || !c) return null;
    const A = d[1] || d[3], B = d[2] || d[4], C = c[1];
    if (m[1] !== C || m[3] !== C) return null;
    const foot = x => (rx(`\\b${x}([A-Z])⊥`).exec(s) || [])[1];
    const P = foot(A), Q = foot(B);
    if (!P || !Q || [P, Q].sort().join("") !== [m[2], m[4]].sort().join("") || !distinct([A, B, C, t[1], P, Q]) || !has(s, rx(`⊥(?:line |tangent )?${pair(P, Q)}`))) return null;
    return { names: [A, B, C, t[1], P, Q], said: [m[0]] };
  },
  "cp-noncollinear"(s, ask) {
    const m = /(?:any )?three (?:distinct |different )?points (?:on|of) (?:a|the) circle (?:are (?:always )?non-?collinear|(?:are|can) ?not (?:be )?collinear|cannot be collinear)/i.exec(ask);
    return m ? { names: ["A", "B", "C", "O"], said: [m[0]] } : null;
  },
  "cp-parallel-chords"(s, ask) {
    const m = /chord ([A-Z])([A-Z])∥(?:chord )?([A-Z])([A-Z])\b/i.exec(s);
    if (!m) return null;
    const [, E, F, G, H] = m, c = rx(`(?:chord )?${pair(E, G)}=(?:chord )?${pair(F, H)}\\b`).exec(ask);
    return c && distinct([E, F, G, H]) ? { names: [E, F, G, H], said: [c[0]] } : null;
  },
  "cp-half-chord"(s, ask) {
    const c = /cent(?:re|er)s (?:as |at )?([A-Z]) and ([A-Z])\b/i.exec(s), t = /touch(?:es)? (?:each other )?internally (?:at|in) ([A-Z])\b|internally[^.]*?touch[^.]*?\b(?:at|in) ([A-Z])\b/i.exec(s);
    const m = /\b([A-Z])([A-Z])=([A-Z])([A-Z])\b/.exec(ask), on = /\b([A-Z]) (?:is|lies) on (?:the )?(?:inner|smaller) circle/i.exec(s);
    if (!c || !t || !m || !on) return null;
    const D = on[1], C = c[1] === D ? c[2] : c[1], E = t[1] || t[2], [, e, A, a, B] = m;
    if (![c[1], c[2]].includes(D) || e !== E || a !== A || !distinct([C, D, E, A, B])) return null;
    return { names: [C, D, E, A, B], said: [m[0]] };
  },
  "cp-bisector-diameter"(s, ask) {
    const d = /diameter ([A-Z])([A-Z])\b|\b([A-Z])([A-Z]) is (?:a |the )?diameter/.exec(s), b = /bisector of ∠([A-Z])([A-Z])([A-Z])[^.]*?\b(?:at|in) ([A-Z])\b/i.exec(s);
    if (!d || !b) return null;
    const A = d[1] || d[3], B = d[2] || d[4], C = b[2], D = b[4], m = rx(`\\b${pair(A, D)}=${pair(B, D)}\\b`).exec(ask);
    return m && [b[1], b[3]].sort().join("") === [A, B].sort().join("") && distinct([A, B, C, D]) ? { names: [A, B, C, D], said: [m[0]] } : null;
  },
  "cp-common-supp"(s, ask) {
    const m = /∠([A-Z])([A-Z])([A-Z])\+∠([A-Z])([A-Z])([A-Z])=180 ?°?/.exec(ask);
    if (!m || !has(s, /common tangent/i, /intersect|cross|meet/i)) return null;
    const [, P, Rp, Q, p, S, q] = m;
    if (p !== P || q !== Q || !distinct([P, Q, Rp, S]) || !has(s, rx(`${pair(Rp, S)}|\\b${Rp} and ${S}\\b|\\b${S} and ${Rp}\\b`), rx(`tangent[^.]*${pair(P, Q)}|${pair(P, Q)}[^.]*tangent`, "i"))) return null;
    return { names: [P, Q, Rp, S], said: [m[0]] };
  },
  "cp-crossing-parallel"(s, ask) {
    const c = /(?:intersect(?:ing)?|cross|meet)[^.]*?\b(?:at|in) ([A-Z]) and ([A-Z])\b/i.exec(s), m = /\b([A-Z])([A-Z])∥([A-Z])([A-Z])\b/.exec(ask);
    if (!c || !m) return null;
    const through = x => new RegExp(`through ${x}\\b[^.]*?\\b(?:at|in) ([A-Z]) and ([A-Z])\\b`).exec(s);
    const one = through(c[1]), two = through(c[2]);
    if (!one || !two) return null;
    const l1 = [one[1], one[2]], l2 = [two[1], two[2]], [, a, b, x, y] = m;
    /* each parallel joins a point of one line to a point of the other, on the same circle */
    const S = [a, b].find(z => l1.includes(z)), Q = [a, b].find(z => l2.includes(z)), Rp = [x, y].find(z => l1.includes(z)), P = [x, y].find(z => l2.includes(z));
    if (!S || !Q || !Rp || !P || !distinct([c[1], c[2], Rp, S, P, Q])) return null;
    return { names: [c[1], c[2], Rp, S, P, Q], said: [m[0]] };
  },
  "cp-tangent-cyclic"(s, ask) {
    const q = /□([A-Z])([A-Z])([A-Z])([A-Z]) is (?:a )?cyclic(?: quadrilateral)?/.exec(ask), t = /tangents\b[^.]{0,30}?\bat ([A-Z]) and ([A-Z])\b[^.]*?(?:intersect|meet)[^.]*?\b(?:at|in) ([A-Z])\b/i.exec(s);
    const c = /(?:intersect(?:ing)?|cross|meet)[^.]*?\b(?:at|in) ([A-Z]) and ([A-Z])\b/i.exec(s);
    if (!q || !t || !c) return null;
    const B = t[1], D = t[2], C = t[3], through = /(?:secant|line)[^.]*?through ([A-Z])\b/i.exec(s);
    if (!through || ![c[1], c[2]].includes(through[1])) return null;
    const E = through[1], A = c[1] === E ? c[2] : c[1];
    if (q.slice(1).sort().join("") !== [A, B, C, D].sort().join("") || !distinct([A, E, B, D, C]) || !has(s, rx(`\\b${B} and ${D}\\b`))) return null;
    return { names: [A, E, B, D, C], said: [q[0]] };
  },
  "cp-incentre"(s, ask) {
    const a = /altitudes (?:are )?([A-Z])([A-Z]), ?([A-Z])([A-Z])(?:,| and) ?([A-Z])([A-Z])\b|\b([A-Z])([A-Z]), ?([A-Z])([A-Z]) and ([A-Z])([A-Z]) are (?:the )?altitudes/.exec(s);
    const m = /\b([A-Z]) is (?:the )?incent(?:re|er) of (?:the )?Δ([A-Z]{3})/.exec(ask);
    if (!a || !m) return null;
    const [A, D, B, E, C, F] = a.slice(1).filter(Boolean), O = m[1];
    if (m[2].split("").sort().join("") !== [D, E, F].sort().join("") || !distinct([A, B, C, D, E, F, O]) || !has(s, rx(`\\b${O} is (?:the )?ortho ?cent|ortho ?cent(?:re|er) (?:is )?${O}\\b|\\b(?:at|in) ${O}\\b`, "i"))) return null;
    return { names: [A, B, C, D, E, F, O], said: [m[0]] };
  },
  "cp-equal-chords-diameter"(s, ask) {
    const d = /diameter ([A-Z])([A-Z])\b|\b([A-Z])([A-Z]) is (?:a |the )?diameter/.exec(s), e = /∠([A-Z])([A-Z])([A-Z])=∠([A-Z])([A-Z])([A-Z])/.exec(s);
    const m = /\b([A-Z])([A-Z])=([A-Z])([A-Z])\b/.exec(ask);
    if (!d || !e || !m) return null;
    const x = d[1] || d[3], y = d[2] || d[4], A = e[2], B = [x, y].find(z => z !== A), D = [e[1], e[3]].find(z => z !== B), C = [e[4], e[6]].find(z => z !== B);
    if (![x, y].includes(A) || e[5] !== A || ![e[1], e[3]].includes(B) || ![e[4], e[6]].includes(B) || !distinct([A, B, C, D])) return null;
    const foot = chord => (rx(`\\b([A-Z])([A-Z])⊥(?:chord )?${pair(A, chord)}\\b`).exec(s) || []).slice(1);
    const [M, S] = foot(D), [M2, Tn] = foot(C);
    if (!M || M !== M2 || !rx(`^${pair(A, D)}$`).test(m[1] + m[2]) && !rx(`^${pair(A, C)}$`).test(m[1] + m[2]) || [m[1] + m[2], m[3] + m[4]].map(z => [...z].sort().join("")).sort().join() !== [A + C, A + D].map(z => [...z].sort().join("")).sort().join()) return null;
    return { names: [A, B, M, C, D, S, Tn], said: [m[0]] };
  }
};
function spare(...used) { return R.spare([used.join("")], "X")[0]; }

/* nothing but numbering and joining words may be left of the statement */
const LEFT = /[=∥⊥∠□Δ√+<>]|\b[A-Z]{2,}\b|\d{2,}|\b(?:[Ff]ind|[Cc]alculate|[Cc]onstruct|[Dd]raw|[Aa]lso|[Hh]ence|[Dd]educe)\b/;
function rule(id) {
  const out = q => {
    const s = tidy(q.raw), at = /\b(?:prove|show|verify)\b(?: that)?\s*:?/i.exec(s);
    if (!at) return null;
    const set = s.slice(0, at.index), ask = s.slice(at.index + at[0].length);
    const found = RULES[id](set.trim() ? set : s, ask);
    if (!found) return null;
    let rest = ask;
    for (const piece of found.said) rest = rest.replace(piece, " ");
    rest = rest.replace(/\(\s*(?:\d|[ivx]{1,3})\s*\)/gi, " ");
    if (LEFT.test(rest.replace(/\b(?:and|the|that|is|are)\b/gi, " "))) return null;
    q.used.length = 0; q.used.push([0, q.s.length]);
    for (const f of [...q.angles, ...q.lengths, ...q.arcs]) f.ok = true;
    const values = {};
    found.names.forEach((c, i) => { values["n" + i] = c; });
    return { id: found.id || id, values };
  };
  out.proofs = true;
  return out;
}
R.RULES.unshift(...Object.keys(RULES).map(rule));
})(this);
