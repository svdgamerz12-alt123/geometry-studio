/* Reads a construction question, in English or an Indian language, and finds its type and values.
   It never invents a number: every number in the question must be used, or it says it is unsure. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const I = node ? require("./i18n.js") : g.I18N, C = node ? require("./constructions.js") : g.Constructions;
const T = I.T;

/* ---------- words to look for, in each language ---------- */
/* "any more letters of this word" stops at punctuation, or a sentence end (also "।") would be swallowed */
const words = list => new RegExp(list.join("|").replace(/\\S([*+])/g, "[^\\s.,;:!?।॥()]$1"), "giu");
const K = {
  circum: words(["circum[\\s-]?(?:circle|scrib\\w*|cent(?:re|er)|radius)", "(?<=Δ\\s?[A-Z]{3}[^.]{0,40})inscribed\\s+(?:in|inside|within)\\s+(?:a\\s+|the\\s+)?circle", "triangle[^.]{0,40}?inscribed\\s+(?:in|inside|within)\\s+(?:a\\s+|the\\s+)?circle", "circle\\s+(?:which\\s+|that\\s+)?(?:passes|passing)\\s+through\\s+(?:all\\s+)?(?:the\\s+)?(?:three\\s+)?(?:vertices|corners)", "परिवृत्त", "परिगत\\s?वृत्त", "परिवर्तुळ", "પરિવૃત્ત", "পরিবৃত্ত", "சுற்று\\s?வட்ட\\S*", "పరివృత్త", "ಪರಿವೃತ್ತ", "परि\\s?(?:केंद्र|केन्द्र)", "પરિ\\s?કેન્દ્ર", "পরি\\s?কেন্দ্র", "பரி\\s?மைய", "పరి\\s?కేంద్ర", "ಪರಿ\\s?ಕೇಂದ್ರ"]),
  incircle: words(["in[\\s-]?circle", "in-?cent(?:re|er)", "inradius", "inscrib\\w*\\b(?!\\s+angle)(?!\\s+(?:in|inside|within)\\s+(?:a\\s+|the\\s+)?circle)", "circle\\s+(?:which\\s+|that\\s+)?touch(?:es|ing)\\s+(?:all\\s+)?(?:the\\s+)?(?:three\\s+)?sides", "अंत[र्ः:]+\\s?वृत्त", "अन्तर्वृत्त", "अंतर्गत\\s?वृत्त", "अंतर्वर्तुळ", "અંત[ર્ઃ:]+\\s?વૃત્ત", "অন্তর্বৃত্ত", "(?:உள்|அக)\\s?வட்ட\\S*", "అంత(?:ర|ర్|ః)\\s?వృత్త", "ಅಂತ(?:ರ್|ಃ)\\s?ವೃತ್ತ", "अंत[ःः:र्]*\\s?(?:केंद्र|केन्द्र)", "અંત[ઃ:ર્]*\\s?કેન્દ્ર", "অন্ত[ঃ:র্]*\\s?কেন্দ্র", "உள்\\s?(?:வட்ட\\s?)?மைய", "అంత(?:ః|ర్|ర)\\s?కేంద్ర", "ಅಂತ(?:ಃ|ರ್)\\s?ಕೇಂದ್ರ"]),
  isosceles: words(["isosceles", "समद्विबाहु", "समद्विभुज", "સમદ્વિબાજુ", "সমদ্বিবাহু", "இரு\\s?சமபக்க", "సమద్విబాహు", "ಸಮದ್ವಿಬಾಹು"]),
  equilateral: words(["equilateral", "समबाहु", "समभुज", "સમબાજુ", "সমবাহু", "சமபக்க", "సమబాహు", "ಸಮಬಾಹು"]),
  perpBis: words(["perpendicular\\s+bisector", "ल(?:ं|म्)ब\\s?समद्विभाज\\S*", "लंब\\s?दुभाज\\S*", "લંબ\\s?(?:દ્વિભાજક|દુભાજક)", "লম্ব\\s?(?:সম)?দ্বিখণ্ডক", "(?:மையக்|செங்)\\s?குத்து\\S*\\s?(?:இரு\\s?சம\\S*)?", "లంబ\\s?సమద్విఖండ\\S*", "ಲಂಬಾರ್ಧಕ", "ಲಂಬ\\s?ದ್ವಿಭಾಜಕ"]),
  tangent: words(["tangents?", "स्पर्श[\\s-]?रेखा\\S*", "स्पर्श\\s?रेषा\\S*", "स्पर्शिका\\S*", "સ્પર્શક\\S*", "સ્પર્શ\\s?રેખા\\S*", "স্পর্শক\\S*", "தொடு\\s?கோ\\S*", "స్పర్శ\\s?రేఖ\\S*", "ಸ್ಪರ್ಶಕ\\S*"]),
  touch: words(["touch\\w*", "स्पर्श\\s?कर\\S*", "स्पर्शेल\\S*", "સ્પર્શ\\s?(?:કર|તું|તા|તી|તો|ે|શે)\\S*", "স্পর্শ\\s?কর\\S*", "தொட்டு\\S*", "தொடும்", "తాక\\S+", "స్పృశ\\S*", "ಸ್ಪರ್ಶಿಸು\\S*"]),
  radius: words(["radius", "radii", "त्रिज्या", "त्रिज्ये\\S*", "ત્રિજ્યા\\S*", "ব্যাসার্ধ\\S*", "ஆர(?:ம|த்|ங்)\\S*", "వ్యాసార(?:్ధ|్థ)\\S*", "ತ್ರಿಜ್ಯ\\S*"]),
  diameter: words(["diameter", "व्यास(?!ार)", "વ્યાસ(?!ાર)", "ব্যাস(?!ার)", "விட்ட\\S*", "వ్యాసం|వ్యాసము", "ವ್ಯಾಸ(?!ಾರ)"]),
  without: words(["without", "बिना", "बगैर", "न\\s+करते\\s+हुए", "वापर\\s+न\\s+कर\\S*", "न\\s+वापरता", "વિના", "વગર", "ব্যবহার\\s+না\\s+করে", "ছাড়া", "பயன்படுத்தாமல்", "இல்லாமல்", "ఉపయోగించకుండా", "లేకుండా", "ಬಳಸದೆ", "ಇಲ್ಲದೆ"]),
  centre: words(["cent(?:re|er)\\w*", "कें?न?्?द्र", "केंद्र", "केन्द्र", "કેન્દ્ર", "কেন্দ্র", "மைய\\S*", "కేంద్ర\\S*", "ಕೇಂದ್ರ"]),
  chord: words(["chords?", "जीवा", "જીવા", "জ্যা(?!ম)", "நாண்\\S*", "జ్యా(?!మ)", "ಜ್ಯಾ(?!ಮ)"]),
  arc: words(["\\barcs?\\b", "चाप", "कंस", "ચાપ", "চাপ", "(?<![\\p{L}\\p{M}])வில்\\S*", "చాప\\S*", "ಕಂಸ"]),
  between: words(["between", "inclined", "each\\s+other", "one\\s+another", "एक[\\s-]?दूसरे", "परस्पर", "एकमेक\\S*", "એકબીજા\\S*", "পরস্পর\\S*", "ஒன்றுக்கொன்று", "ఒకదానికొకటి", "ಒಂದಕ್ಕೊಂದು", "बीच", "के\\s+मध्य", "मधील", "दरम्यान", "વચ્ચે\\S*", "মধ্যে", "মধ্যবর্তী", "இடையே", "இடைப்பட்ட", "మధ్య", "ನಡುವ\\S*"]),
  similar: words(["similar", "~", "समरूप", "સમરૂપ", "সদৃশ", "வடிவொத்த\\S*", "సరూప", "ಸಮರೂಪ"]),
  perimeter: words(["perimeter", "परिमाप", "परिमित[िी]", "પરિમિત[િી]", "পরিসীমা", "சுற்றளவு", "చుట్టుకొలత", "ಸುತ್ತಳತೆ"]),
  distance: words(["distance", "from\\s+(?:the\\s+|its\\s+)?(?:(?:in|circum)[\\s-]?)?cent(?:re|er)", "दूरी", "दूर", "अंतर(?!्)", "केंद्रापासून", "અંતર(?![્ઃ])", "દૂર", "দূর\\S*", "தொலைவ\\S*", "தூர\\S*", "దూర\\S*", "ದೂರ\\S*"]),
  hypotenuse: words(["hypotenuse", "कर्ण", "કર્ણ", "অতিভুজ", "கர்ண\\S*", "కర్ణ\\S*", "ಕರ್ಣ\\S*"]),
  right: words(["right[\\s-]?angled?", "समकोण", "काटकोन", "કાટ(?:કોણ|ખૂણ)\\S*", "সমকোণ\\S*", "செங்கோண\\S*", "లంబకోణ\\S*", "ಲಂಬಕೋನ\\S*"]),
  side: words(["\\bsides?\\b", "\\blength\\b", "भुजा\\S*", "बाजू\\S*", "લંબાઈ", "બાજુ\\S*", "বাহু\\S*", "பக்க\\S*", "భుజ\\S*", "ಬಾಹು\\S*", "लंबाई", "लम्बाई", "लांबी", "দৈর্ঘ্য", "நீள\\S*", "పొడవు", "ಉದ್ದ"]),
  bisect: words(["bisect\\w*", "समद्विभा\\S*", "दुभा\\S*", "દ્વિભા\\S*", "દુભા\\S*", "সমদ্বিখণ্ড\\S*", "இரு\\s?சம\\S*", "సమద్విఖండ\\S*", "ಅರ್ಧಿಸ\\S*", "ದ್ವಿಭಾಗ\\S*", "ಅರ್ಧಕ"]),
  halves: words(["(?:in|into)\\s+(?:two|2)\\s+(?:equal|congruent)\\s+(?:parts?|angles?|halves|segments?)", "(?:in|into)\\s+(?:(?:two|2)\\s+)?(?:equal\\s+)?halves", "\\bhalv(?:e|ing)\\b",
    "(?:दो|2)\\s+(?:बराबर|समान)\\s+(?:भाग|हिस्स|कोण)\\S*", "(?:दोन|2)\\s+(?:समान|सारख्या|सारखे)\\s+(?:भाग|कोन)\\S*", "(?:બે|2)\\s+(?:સરખા|સમાન)\\s+(?:ભાગ|ખૂણા)\\S*", "(?:দুইটি|দুটি|দুই|2)\\s+সমান\\s+(?:ভাগ|অংশ)\\S*",
    "(?:இரண்டு|இரு|2)\\s+சம\\s?(?:பாக|பகுதி|கூறு)\\S*", "(?:రెండు|2)\\s+సమాన\\s+భాగ\\S*", "(?:ಎರಡು|2)\\s+ಸಮ\\s?ಭಾಗ\\S*"]),
  divide: words(["divid\\w*", "विभाजित", "विभाजन", "बा[ँं]ट\\S*", "विभाग\\S*", "भाग\\s+(?:कर|पाड)\\S*", "भागा\\S*", "વિભા\\S*", "ભાગ\\S*", "বিভক্ত", "ভাগ\\S*", "பிரி\\S*", "విభజ\\S*", "ವಿಭಾಗ\\S*", "ವಿಭಜಿ\\S*"]),
  onCircle: words(["on\\s+the\\s+circle", "on\\s+it\\b", "वृत्त\\s+पर\\s+स्थित", "वर्तुळावरील", "વર્તુળ\\s+પરના?", "বৃত্তের\\s+উপরিস্থিত", "வட்டத்தின்\\s+மீதுள்ள", "వృత్తంపై\\s?ఉన్న", "ವೃತ್ತದ\\s+ಮೇಲಿನ"]),
  inside: words(["inside\\s+the\\s+circle", "वृत्त\\s+के\\s+(?:अंदर|भीतर)", "वर्तुळाच्या\\s+आत", "વર્તુળની\\s+અંદર", "বৃত্তের\\s+(?:ভিতরে|ভেতরে)", "வட்டத்தின்\\s+உள்ளே", "వృత్తం\\s?లోపల", "ವೃತ್ತದ\\s+ಒಳಗ\\S*"]),
  any: words(["\\bany\\b", "कोई\\s+भी", "किसी\\s+भी", "कोणत(?:े|ा|ी)(?:ही)?", "કોઈ\\s?પણ", "যেকোনো", "যে\\s?কোনো", "ஏதேனும்", "ఏదైనా", "ಯಾವುದೇ"]),
  equalTo: words(["equal\\s+to\\s+(?:the\\s+|its\\s+)?diameter", "व्यास\\s+के\\s+बराबर", "व्यासाइतक\\S*", "વ્યાસ\\s?જેટલ\\S*", "ব্যাসের\\s+সমান", "விட்டத்திற்கு\\s+சம\\S*", "వ్యాసానికి\\s+సమాన\\S*", "ವ್ಯಾಸಕ್ಕೆ\\s+ಸಮ\\S*"])
};
const has = (s, re) => { re.lastIndex = 0; return re.test(s); };
/* the words from one match to the other, when the two stand close together */
const close = (s, a, b) => {
  const at = re => [...s.matchAll(new RegExp(re.source, re.flags))].map(m => [m.index, m.index + m[0].length]), B = at(b);
  for (const [i, j] of at(a)) for (const [k, l] of B) if ((k >= j ? k - j : i - l) <= 30) return s.slice(Math.min(i, k), Math.max(j, l)).trim();
  return "";
};
const found = (s, re) => { re.lastIndex = 0; const m = re.exec(s); return m ? m[0].trim() : ""; };

/* ---------- words that ask for more than a construction may do ---------- */
const MORE = {
  /* not drawn by this app at all */
  never: words(["\\bheights?\\b", "common\\s+tangents?", "trisect\\w*", "\\b(?:pentagon|hexagon|octagon|polygon)s?\\b", "(?:three|four|five|3|4|5)\\s+equal\\s+angles?", "(?:two|2)\\s+(?:\\w+\\s+)?(?:diameters|chords)",
    "congruent\\w*", "semi[\\s-]?circle\\w*", "\\bex[\\s-]?circles?\\b", "escribed", "ex-?cent(?:re|er)", "nine[\\s-]?point", "\\blocus\\b", "\\bloci\\b", "\\breflex\\b", "mirror\\s+image", "\\bkite\\b",
    "(?:exterior|external)\\s+(?:angle\\s+)?bisector", "bisector\\s+of\\s+(?:the\\s+|an\\s+)?(?:exterior|external)\\s+angle", "(?:triangle|square)\\s+(?:on|upon)\\s+(?:the\\s+)?(?:side\\s+)?[A-Z]{2}(?![A-Za-z])",
    "सर्वांगसम", "अर्ध\\s?वृत्त", "अर्ध\\s?वर्तुळ", "बहिर्वृत्त", "बहिर्वर्तुळ", "बाह्य\\s?(?:कोण|कोन)", "એકરૂપ", "અર્ધ\\s?વર્તુળ", "બહિર્વૃત્ત", "બહિષ્કોણ", "সর্বসম", "অর্ধ\\s?বৃত্ত", "বহির্বৃত্ত", "বহিঃ\\s?কোণ",
    "சர்வசம\\S*", "அரை\\s?வட்ட\\S*", "வெளிக்கோண\\S*", "సర్వసమాన\\S*", "అర్ధ\\s?వృత్త\\S*", "బాహ్య\\s?కోణ\\S*", "ಸರ್ವಸಮ\\S*", "ಅರ್ಧ\\s?ವೃತ್ತ\\S*", "ಬಾಹ್ಯ\\s?ಕೋನ\\S*",
    "ऊ[ँं]चाई", "उभयनिष्ठ\\s?स्पर्श\\S*", "समत्रिभाज\\S*", "पंचभुज", "षट्भुज", "बहुभुज",
    "उंची", "सामाईक\\s?स्पर्श\\S*", "पंचकोन", "षटकोन",
    "ઊંચાઈ", "સામાન્ય\\s?સ્પર્શક\\S*", "પંચકોણ", "ષટ્કોણ", "બહુકોણ",
    "সাধারণ\\s?স্পর্শক", "পঞ্চভুজ", "ষড়ভুজ", "বহুভুজ",
    "உயரம்", "பொதுத்?\\s?தொடு\\S*", "ஐங்கோண\\S*", "அறுகோண\\S*", "பலகோண\\S*",
    "ఎత్తు(?![ల])", "ఉమ్మడి\\s?స్పర్శ\\S*", "పంచభుజ\\S*", "షడ్భుజ\\S*", "బహుభుజ\\S*",
    "ಸಾಮಾನ್ಯ\\s?ಸ್ಪರ್ಶ\\S*", "ಪಂಚಭುಜ", "ಷಡ್ಭುಜ", "ಬಹುಭುಜ"]),
  parallel: words(["parallel(?!ogram)", "समान्तर", "समानांतर", "समांतर", "સમાંતર", "সমান্তরাল", "இணை(?:யான|யாக|\\s?கோ)\\S*", "సమాంతర", "ಸಮಾಂತರ"]),
  /* perpendicular, other than in "perpendicular bisector", "perpendicular to the radius" or "perpendicular sides" */
  perp: words(["perpendicular(?!\\s+bisector)(?!\\s+sides?)(?!\\s+(?:to\\s+)?(?:the\\s+)?(?:radius|ray\\s+[A-Z]{2}|seg(?:ment)?\\s+[A-Z]{2}|[A-Z]{2}(?![A-Za-z])))", "⟂",
    "(?<![\\p{L}\\p{M}])ल(?:ं|म्)ब(?:वत्?)?(?![\\p{L}\\p{M}])(?!\\s?(?:समद्विभा|दुभा))", "લંબ(?![\\p{L}\\p{M}])(?!\\s?(?:દ્વિભા|દુભા))", "(?<![\\p{L}\\p{M}])লম্ব(?![\\p{L}\\p{M}])(?!\\s?(?:সম)?দ্বিখণ্ড)",
    "செங்குத்(?!து\\s?இரு)", "(?<![\\p{L}\\p{M}])లంబ(?:ం|ంగా)?(?![\\p{L}\\p{M}])(?!\\s?సమ)", "(?<![\\p{L}\\p{M}])ಲಂಬ(?:ವಾಗಿ|ವಾದ)?(?![\\p{L}\\p{M}])(?!\\s?ದ್ವಿ)"]),
  circle: words(["\\bcircles?\\b", "वृत्त(?!ि)", "वर्तुळ", "વર્તુળ", "বৃত্ত(?!াকার)", "வட்ட\\S*", "వృత్త", "ವೃತ್ತ"]),
  mutual: words(["each\\s+other", "one\\s+another", "mutually", "perpendicular\\s+tangents", "tangents?\\s+(?:(?:which|that)\\s+are\\s+)?(?:at\\s+right\\s+angles|perpendicular)",
    "परस्पर", "एक[\\s-]?दूसरे", "एकमेक", "પરસ્પર", "એકબીજા", "পরস্পর", "একে\\s?অপর", "ஒன்றுக்கொன்று", "పరస్పర", "ఒకదానికొకటి", "ಪರಸ್ಪರ", "ಒಂದಕ್ಕೊಂದು"]),
  diameterEnds: words(["(?:ends?|extremit(?:y|ies)|end[\\s-]?points?)\\s+of\\s+(?:a\\s+|the\\s+|its\\s+|any\\s+|one\\s+)?diameter(?:\\s+[A-Z]{2})?", "diametrically\\s+opposite",
    "\\bdiameter(?:\\s+[A-Z]{2})?\\b[^.?!]{0,80}?\\btangents?\\b[^.?!]{0,40}?\\bat\\s+(?:its|the(?:ir)?|both(?:\\s+(?:its|the))?)\\s+(?:two\\s+)?(?:ends\\b|extremit|end[\\s-]?points\\b)",
    "\\bdiameter(?:\\s+[A-Z]{2})?\\s*[.;,]\\s*(?:and\\s+|then\\s+|now\\s+)?(?:draw|construct)\\s+(?:the\\s+)?tangents?[^.?!]{0,40}?\\bat\\s+(?:its|the(?:ir)?|both(?:\\s+(?:its|the))?)\\s+(?:two\\s+)?(?:ends\\b|extremit|end[\\s-]?points\\b)",
    "व्यास\\s+के\\s+(?:दोनों\\s+)?(?:सिरों|अंत\\s?बिंदु\\S*)", "व्यासाच्या\\s+(?:दोन्ही\\s+)?(?:टोक\\S*|अंत्यबिंदू\\S*)", "વ્યાસના\\s+(?:બંને\\s+)?(?:છેડા\\S*|અંત્યબિંદુ\\S*)", "ব্যাসের\\s+(?:দুই\\s+)?প্রান্ত\\S*",
    "விட்டத்தின்\\s+(?:இரு\\s+)?முனை\\S*", "వ్యాసం?\\s+(?:యొక్క\\s+)?(?:రెండు\\s+)?చివర\\S*", "ವ್ಯಾಸದ\\s+(?:ಎರಡೂ\\s+)?ತುದಿ\\S*"]),
  twoPoints: words(["(?:two|2)\\s+(?:external\\s+|outside\\s+)?points", "\\bpoint\\s+[A-Z]\\s*(?:and|&)\\s*(?:the\\s+|a\\s+)?point\\s+[A-Z](?![A-Za-z])", "from\\s+(?:the\\s+)?points?\\s+[A-Z]\\s*(?:and|&)\\s*(?:from\\s+)?(?:point\\s+)?[A-Z](?![A-Za-z])", "दो\\s+(?:बाहरी\\s+|बाह्य\\s+)?बिंदु\\S*", "दोन\\s+बिंदू\\S*", "બે\\s+બિંદુ\\S*", "দুটি\\s+বিন্দু\\S*", "இரு\\s+புள்ளி\\S*", "రెండు\\s+బిందువు\\S*", "ಎರಡು\\s+ಬಿಂದು\\S*"]),
  /* a value given by comparison: "twice the radius", "1 cm more than AB" */
  relative: words(["\\btwice\\b", "\\bthrice\\b", "\\bdoubled?\\b", "\\btripled?\\b", "(?<!more than )\\bhalf\\b", "\\bhalved\\b", "\\bone[\\s-]?(?:third|fourth|quarter)\\b", "\\btwo[\\s-]?thirds?\\b", "\\bthree[\\s-]?(?:fourths?|quarters?)\\b",
    "(?<![\\d\\s])\\s+times\\b", "\\band\\s+(?:a|one)\\s+(?:half|quarter)\\b", "साढ़े", "साढे", "साडे", "(?<![\\p{L}\\p{M}])(?:सवा|पौने|पावणे|डेढ़|डेढ|ढाई|दीड|अडीच)(?![\\p{L}\\p{M}])", "સાડા", "(?<![\\p{L}\\p{M}])(?:દોઢ|અઢી|સવા|પોણા)(?![\\p{L}\\p{M}])", "(?<![\\p{L}\\p{M}])(?:সাড়ে|দেড়|আড়াই|সওয়া|পৌনে)(?![\\p{L}\\p{M}])", "\\d\\s*న్నర", "\\d\\s*(?:ரை|ವರೆ)(?![\\p{L}\\p{M}])", "(?:more|less|longer|shorter|greater|smaller|bigger)\\s+than(?!\\s+half)",
    "दुगु(?:ना|नी|ने)", "दोगु(?:ना|नी|ने)", "तिगु(?:ना|नी|ने)", "(?<![\\p{L}\\p{M}])आध(?:ा|ी|े)(?![\\p{L}\\p{M}])(?!\\s+से)", "दुप्पट", "तिप्पट", "निम्म(?:ा|ी|े)", "બમણ\\S*", "અડધ(?!\\S*\\s+(?:થી|કરતાં))\\S*", "দ্বিগুণ", "অর্ধেক(?!ের\\s+(?:বেশি|চেয়ে))", "இருமடங்கு", "பாதி(?!க்கு|யை\\s+விட)", "రెట్టింపు", "సగం(?!\\s?కంటే)", "ಎರಡರಷ್ಟು", "ಅರ್ಧದಷ್ಟು",
    "से\\s+[\\d.]*\\s*(?:cm\\s*)?(?:अधिक|ज्यादा|ज़्यादा|कम)(?![\\p{L}\\p{M}])(?<!आधे से अधिक)", "पेक्षा\\s+[\\d.]*\\s*(?:cm\\s*)?(?:ने\\s+)?(?:जास्त|कमी|मोठ\\S*|लहान\\S*)", "કરતાં\\s+[\\d.]*\\s*(?:cm\\s*)?(?:વધુ|વધારે|ઓછ\\S*|મોટ\\S*|નાન\\S*)", "(?:চেয়ে|থেকে)\\s+[\\d.]*\\s*(?:cm\\s*)?(?:বেশি|কম|বড়|ছোট)(?!\\s+বৃত্ত)", "விட\\s+[\\d.]*\\s*(?:cm\\s*)?(?:அதிக\\S*|குறை\\S*|பெரி\\S*|சிறி\\S*)", "కంటే\\s+[\\d.]*\\s*(?:cm\\s*)?(?:ఎక్కువ|తక్కువ|పెద్ద\\S*|చిన్న\\S*)", "ಗಿಂತ\\s+[\\d.]*\\s*(?:cm\\s*)?(?:ಹೆಚ್ಚು|ಕಡಿಮೆ|ದೊಡ್ಡ\\S*|ಚಿಕ್ಕ\\S*)"]),
  /* measured from the circle itself, not from its centre */
  fromCircle: words(["(?:from|away\\s+from)\\s+(?:the\\s+|this\\s+|that\\s+)?(?:circle(?!['’]s)(?!\\s+(?:cent|with\\s+cent))|circumference)", "from\\s+(?:the\\s+)?nearest\\s+point", "outside\\s+the\\s+circle\\s+by",
    "(?<![\\p{L}\\p{M}])(?:वृत्त|परिधि)\\s+से\\s+[\\d.]+\\s*(?:cm)?\\s*(?:की\\s+)?(?:दूरी|दूर)", "(?<![\\p{L}\\p{M}])(?:वर्तुळापासून|परिघापासून)\\s+[\\d.]+", "(?<![\\p{L}\\p{M}])(?:વર્તુળથી|પરિઘથી)\\s+[\\d.]+", "(?<![\\p{L}\\p{M}])(?:বৃত্ত\\s+থেকে|পরিধি\\s+থেকে)\\s+[\\d.]+", "(?<![\\p{L}\\p{M}])(?:வட்டத்திலிருந்து|பரிதியிலிருந்து)\\s+[\\d.]+", "(?<![\\p{L}\\p{M}])(?:వృత్తం|పరిధి)\\s+(?:నుండి|నుంచి)\\s+[\\d.]+", "(?<![\\p{L}\\p{M}])(?:ವೃತ್ತದಿಂದ|ಪರಿಧಿಯಿಂದ)\\s+[\\d.]+"]),
  compassOnly: words(["(?:ruler|scale|straight\\s?edge)\\s*(?:and|&)\\s*(?:a\\s+)?compass(?:es)?\\s+only", "compass(?:es)?\\s*(?:and|&)\\s*(?:a\\s+)?(?:ruler|scale|straight\\s?edge)\\s+only", "only\\s+(?:a\\s+)?(?:ruler|compass(?:es)?)"]),
  moreTangents: words(["(?:another|(?:a\\s+)?second|two|2|both|pair\\s+of)\\s+tangents?"]),
  otherCircle: words(["another\\s+circle", "(?:second|2nd)\\s+circle", "(?:two|2)\\s+circles"]),
  /* two tangents at right angles to each other */
  square: words(["(?:perpendicular|right[\\s-]?angles?)\\s+(?:to\\s+)?(?:each\\s+other|one\\s+another)", "mutually\\s+perpendicular", "perpendicular\\s+tangents",
    "(?:परस्पर|एक[\\s-]?दूसरे\\s?(?:पर|के)?|एकमेक(?:ांना|ींना|ांशी)?)\\s*(?:लंब|लम्ब)\\S*", "(?:પરસ્પર|એકબીજાને)\\s*લંબ\\S*", "পরস্পর\\s*লম্ব\\S*", "ஒன்றுக்கொன்று\\s*செங்குத்\\S*", "(?:పరస్పరం|ఒకదానికొకటి)\\s*లంబ\\S*", "ಪರಸ್ಪರ\\s*ಲಂಬ\\S*"]),
  /* an angle at the centre is the arc, not the angle between the tangents */
  central: words(["angle\\s+between\\s+(?:the\\s+|these\\s+|two\\s+|its\\s+)*radii", "radii(?:[^.,;]|\\.\\d){0,45}?(?:inclined|making\\s+an\\s+angle|at\\s+an\\s+angle|angle\\s+of)",
    "central\\s+angle", "angle\\s+at\\s+(?:the\\s+)?cent(?:re|er)", "subtend\\w*[^.;]{0,30}?cent(?:re|er)", "(?<=cent(?:re|er)[^.;]{0,12})subtend\\w*",
    "त्रिज्याओं\\s+के\\s+(?:बीच|मध्य)", "त्रिज्यांमधील", "ત્રિજ્યાઓ\\s+વચ્ચે", "ব্যাসার্ধ(?:দুটি)?র\\s+(?:মধ্যে|মধ্যবর্তী)", "ஆரங்களுக்கு\\s+இடை\\S*", "వ్యాసార్ధాల\\s+మధ్య", "ತ್ರಿಜ್ಯಗಳ\\s+ನಡುವ\\S*"]),
  radii: words(["\\bradii\\b", "(?:two|2)\\s+radius", "त्रिज्याओं", "त्रिज्यां\\S+", "(?:दो|दोन)\\s+त्रिज्या\\S*", "(?:બે\\s+ત્રિજ્યા|ત્રિજ્યાઓ)\\S*", "(?:দুটি\\s+ব্যাসার্ধ|ব্যাসার্ধদ্বয়)\\S*", "(?:இரு\\s+ஆர|ஆரங்கள)\\S*", "(?:రెండు\\s+వ్యాసార|వ్యాసార్ధాల)\\S*", "(?:ಎರಡು\\s+ತ್ರಿಜ್ಯ|ತ್ರಿಜ್ಯಗಳ)\\S*"]),
  tangentAngle: words(["angle\\s+between\\s+(?:the\\s+|these\\s+|two\\s+)*tangents", "tangents?[^.]{0,30}?(?:inclined|making\\s+an\\s+angle|at\\s+an\\s+angle)"]),
  protractor: words(["protractor", "चा[ँं]द[ाे]", "को[णन]मापक", "કોણમાપક", "চাঁদা", "பாகைமானி", "కోణమాని\\S*", "ಕೋನಮಾಪಕ"])
};
const NUM = "(\\d+(?:\\.\\d+)?)";

/* ---------- tidy the text ---------- */
const ZEROS = [0x0966, 0x09E6, 0x0A66, 0x0AE6, 0x0BE6, 0x0C66, 0x0CE6, 0x0D66];
const CM = /(?:centi-?met(?:re|er)s?|c\.?m\.?s?(?![a-z])|से\.?\s?मी\.?|सें\.?\s?मी\.?|सेंटीमीटर|सेण्टीमीटर|સે\.?\s?મી\.?|સેન્ટિમીટર|সে\.?\s?মি\.?|সেন্টিমিটার|செ\.?\s?மீ\.?|சென்டிமீட்டர்|సెం\.?\s?మీ\.?|సెంటీమీటర్\S*|ಸೆಂ\.?\s?ಮೀ\.?|ಸೆಂಟಿಮೀಟರ್)/gi;
/* the slips of printed question papers */
const SLIPS = [[/\blen(?:ght|gh|tgh)\b/gi, "length"], [/\brad(?:uis|ious|s)\b/gi, "radius"], [/\b(?:daimeter|diamter)\b/gi, "diameter"], [/\btang(?:ant|net|et)(?=s?\b)/gi, "tangent"],
  [/\bbisecter\b/gi, "bisector"], [/\bperpendic(?:ualr|uler|ulr)\b/gi, "perpendicular"], [/\bcircel\b/gi, "circle"], [/\bt(?:ringle|raingle|riange)(?=s?\b)/gi, "triangle"],
  [/\bequilat(?:ral|erial)\b/gi, "equilateral"], [/\b(?:cirumcircle|circumcircel)\b/gi, "circumcircle"], [/\binc(?:irle|ircel)\b/gi, "incircle"], [/\bchrod(?=s?\b)/gi, "chord"], [/\bdis(?:tace|atance)\b/gi, "distance"]];
function tidy(raw, notes) {
  let s = String(raw || "").normalize("NFC")
    .replace(/[\u00ad\u200b-\u200f\u2060\ufeff]/g, "") // unseen joiners, common in pasted and photographed Indian text
    .replace(/[०-९০-৯੦-੯૦-૯௦-௯౦-౯೦-೯൦-൯]/g, ch => String(ch.charCodeAt(0) - ZEROS.find(z => ch.charCodeAt(0) >= z && ch.charCodeAt(0) <= z + 9)))
    .replace(/[△∆▲]/g, "Δ").replace(/[∼∽]/g, "~").replace(/[−–—]/g, "-").replace(/[：﹕∶]/g, ":").replace(/(\d)\s*·\s*(\d)/g, "$1.$2");
  /* question numbers and marks are not part of the question */
  s = s.split(/\n+/).map(l => l.replace(/^\s*[*•·|«»“”"'~^_]{1,3}\s*(?=[(\[]|\d{1,2}\s*[.)]|Q)/i, "").replace(/^\s*(?:(?:Q|प्र|Que?s?)\.?\s*\d+\s*[.):\]-]?\s*)?(?:[(\[]\s*(?:\d{1,2}|[ivx]{1,4}|[a-h])\s*[)\]]\s*|(?:\d{1,2}|[ivx]{1,4})\s*[.)]\s+){0,3}/i, "")).join(" ");
  s = s.replace(/[\[(]\s*\d{1,2}\s*(?:marks?|M|गुण|अंक|ગુણ|নম্বর|மதிப்பெண்\S*|మార్కు\S*|ಅಂಕ\S*)\s*[\])]|\b\d{1,2}\s*marks?\b|[\[(]\s*\d\s*[\])]\s*$/gi, " ");
  /* "2½ cm" and "2 1/2 cm" are 2.5 cm; millimetres become centimetres */
  const PART = { "½": 0.5, "¼": 0.25, "¾": 0.75, "1/2": 0.5, "1/4": 0.25, "3/4": 0.75 };
  s = s.replace(/(?<![\d.\/])(\d+)\s*([½¼¾])/g, (m, n, p) => String(+n + PART[p])).replace(/(?<![\d.])([½¼¾])/g, (m, p) => String(PART[p]))
    .replace(/(?<![\d.\/:])(\d+)\s+(1\/2|1\/4|3\/4)(?=\s*(?:cm|c\.m|mm|से|सें|સે|সে|செ|సెం|ಸೆಂ))/g, (m, n, p) => String(+n + PART[p]));
  s = s.replace(new RegExp(NUM + "\\s*(?:mm(?![a-z])|milli-?met(?:re|er)s?|मिमी|मि\\.\\s?मी\\.?|मिल[ीि]मीटर|મિલ[ીિ]મીટર|মিল[িী]মিটার|மில்லிமீட்டர்|మిల్లీమీటర్\\S*|ಮಿಲಿಮೀಟರ್)", "g"), (m, n) => `${+n / 10} cm`);
  /* "7.5 cm. Measure" ends a sentence: the full stop stays, or the next word would claim the number */
  s = s.replace(CM, (m, ...rest) => { const all = rest[rest.length - 1], at = rest[rest.length - 2];
    return /^cms?\.$/i.test(m) && /^\s*$|^\s+[A-Z][a-z]/.test(all.slice(at + m.length)) ? " cm. " : " cm "; }).replace(/(\d)\s*(?:crn|cem|cn)\b/g, "$1 cm");
  s = s.replace(/(?:º|˚|degrees?(?![a-z])|डिग्री|अंश|અંશ|ডিগ্রি|டிகிரி|பாகை|డిగ్రీ\S*|ಡಿಗ್ರಿ)/gi, "°").replace(/(\d)\s*°/g, "$1°");
  s = s.replace(/<\s*(?=[A-Z]{1,3}\s*=)/g, "∠").replace(/\bm\s*∠/g, "∠");
  /* "sqrt 40", "root 40", "under root 40", "√(40)", "40 का वर्गमूल" all mean √40 */
  s = s.replace(/(?:\b(?:square\s*root(?:\s+of)?|sq\.?\s*root(?:\s+of)?|under\s*root(?:\s+of)?|sqrt|root(?:\s+of)?)|(?:वर्गमूल|वर्गमूळ|વર્ગમૂળ|বর্গমূল|வர்க்கமூலம்|వర్గమూలం|ವರ್ಗಮೂಲ)|√)\s*\(?\s*(\d+(?:\.\d+)?)\s*\)?/gi, "√$1")
    .replace(/(\d+(?:\.\d+)?)\s*(?:का|के|चे|च्या|ના|નું|এর|இன்|యొక్క|ನ)\s*(?:वर्गमूल|वर्गमूळ|વર્ગમૂળ|বর্গমূল|வர்க்கமூலம்|వర్గమూలం|ವರ್ಗಮೂಲ)/g, "√$1");
  s = s.replace(/(?:[Tt]riangles?|त्रिभुजों|त्रिभुज|त्रिकोण|ત્રિકોણ|ত্রিভুজ|முக்கோணம்|முக்கோண|త్రిభుజం|త్రిభుజ|ತ್ರಿಭುಜ)\s*(?=[A-Z]{3}(?![A-Za-z]))/g, "Δ");
  s = s.replace(/(?<![\p{L}\p{M}])(?:(?:m\s*)?[Aa]ngle|कोण|कोन|ખૂણો|কোণ|கோணம்|கோணம|కోణం|ಕೋನ)\s*(?=[A-Z]{1,3}(?![A-Za-z]))/gu, "∠");
  for (const [slip, word] of SLIPS) s = s.replace(slip, m => m[0] === m[0].toUpperCase() ? word[0].toUpperCase() + word.slice(1) : word);
  /* d(O, P) is the distance OP, l(AB) the length AB, m(arc AB) the measure of the arc */
  s = s.replace(/(?<![A-Za-z])d\s*\(\s*([A-Z])\s*,\s*([A-Z])\s*\)/g, "$1$2")
    .replace(/(?<![A-Za-z\d])[lℓI1]\s*\(\s*(?:[Ss]eg(?:ment)?\.?\s*)?([A-Z]{2})\s*\)/g, "$1")
    .replace(/(?<![A-Za-z])m\s*\(\s*((?:arc\s*|∠\s*)[A-Z]{1,3})\s*\)/g, "$1");
  /* a photo reader often sees Δ as the letter A */
  if (!/quadrilateral|चतुर्भुज|चौकोन|rectangle|square/i.test(s)) s = s.replace(/(?<![A-Za-z])A\s?(?=[A-Z]{3}(?![A-Za-z′’']))/g, "Δ");
  /* centre 'O' is a letter in quotes, not a primed letter */
  s = s.replace(/(^|[\s(,=])[‘'"“]([A-Z]{1,4})[’'"”](?![A-Za-z])/g, "$1$2");
  /* the tangent-chord theorem is the construction that does not use the centre */
  s = s.replace(/(?:\b(?:by\s+)?us(?:ing|e)\s+)?(?:\bthe\s+)?(?:\btangent[\s-]*(?:and[\s-]*)?(?:secant|chord)(?:[\s-]+angle)?|\balternate[\s-]+(?:angle[\s-]+)?segment)[\s-]*(?:theorem|property)/gi, " without using the centre ");
  /* primed letters get ordinary letters */
  if (/[A-Z][′’'ʹ](?![a-z])/.test(s)) {
    const used = new Set(s.match(/[A-Z]/g)), free = [..."PQRSTUVWXYZLMN"].filter(c => !used.has(c)), map = {};
    s = s.replace(/([A-Z])[′’'ʹ](?![a-z])/g, (m, c) => { if (!map[c]) { map[c] = free.shift(); notes.push(T`${c}′ is written here as ${map[c]}.`); } return map[c]; });
  }
  return s.replace(/\s+/g, " ").trim();
}

/* ---------- pull out the facts ---------- */
const key = seg => [...seg].sort().join("");
const gapWords = /^(?:\s|is\b|of\b|the\b|length\b|equals?\b|measures?\b|=|-|,|को|का|की|के|लंबाई|लम्बाई|माप|दूरी|है|ची|चा|चे|लांबी|अंतर|आहे|ની|લંબાઈ|છે|এর|দৈর্ঘ্য|দূরত্ব|இன்|நீளம்|యొక్క|పొడవు|ನ|ಉದ್ದ)*$/i;

function facts(s, notes) {
  const f = { seg: new Map(), ang: new Map(), triple: [], ratios: [], sums: [], diffs: [], kw: {}, frac: null, collinear: null, clash: null, text: s };
  let work = s;
  const blank = (at, len) => { work = work.slice(0, at) + " ".repeat(len) + work.slice(at + len); };
  const each = (re, fn) => { re.lastIndex = 0; let m; const found = []; while ((m = re.exec(work))) found.push(m); for (const x of found) if (fn(x) !== false) blank(x.index, x[0].length); };
  const put = (map, k, name, value) => { if (map.has(k) && Math.abs(map.get(k).value - value) > 1e-9) f.clash = f.clash || name; else map.set(k, { name, value }); };

  each(/(?<![A-Za-z])([A-Z])\s*-\s*([A-Z])\s*-\s*([A-Z])(?![A-Za-z])/g, m => { f.collinear = [m[1], m[2], m[3]]; });
  each(new RegExp("((?:(?<![A-Za-z])[A-Z]{2}\\s*[/:]\\s*[A-Z]{2}\\s*=?\\s*)+)" + NUM + "\\s*[/:]\\s*" + NUM, "g"), m => {
    for (const p of m[1].matchAll(/([A-Z]{2})\s*[/:]\s*([A-Z]{2})/g)) f.ratios.push({ a: p[1], b: p[2], x: +m[2], y: +m[3] });
  });
  /* "the ratio of AB to PQ is 3 : 4", "PQ = 3/4 AB" */
  each(new RegExp("(?<![A-Za-z∠Δ])([A-Z]{2})\\s*(?:to|and|&|और|तथा|व|आणि|અને|এবং|ও|மற்றும்|మరియు|ಮತ್ತು)\\s*([A-Z]{2})(?![A-Za-z])[^0-9A-Z.]{0,14}?" + NUM + "\\s*:\\s*" + NUM, "g"), m => { f.ratios.push({ a: m[1], b: m[2], x: +m[3], y: +m[4] }); });
  each(new RegExp("(?<![A-Za-z∠Δ])([A-Z]{2})\\s*(?:=|is\\b)\\s*" + NUM + "\\s*/\\s*" + NUM + "\\s*(?:of\\b|times\\b|×|\\*)?\\s*(?:the\\s+)?(?:side\\s+)?([A-Z]{2})(?![A-Za-z])", "g"), m => { f.ratios.push({ a: m[1], b: m[4], x: +m[2], y: +m[3] }); });
  /* PQ + QR + PR = 9.5 is the perimeter, not a sum of two sides */
  each(new RegExp("(?<![A-Za-z])([A-Z]{2})\\s*\\+\\s*([A-Z]{2})\\s*\\+\\s*([A-Z]{2})(?![A-Za-z])[^0-9A-Z]{0,24}?" + NUM + "(?:\\s*cm)?", "g"), m => {
    const sides = [m[1], m[2], m[3]].map(key), corners = new Set(sides.join(""));
    if (corners.size !== 3 || new Set(sides).size !== 3 || (f.kw.perimeter !== undefined && f.kw.perimeter !== +m[4])) return false;
    f.kw.perimeter = +m[4]; f.threeSides = [...corners].join("");
  });
  each(new RegExp("(?<![A-Za-z])([A-Z]{2})\\s*([+-])\\s*([A-Z]{2})(?![A-Za-z])[^0-9A-Z]{0,24}?" + NUM + "(?:\\s*cm)?", "g"), m => {
    (m[2] === "+" ? f.sums : f.diffs).push({ a: m[1], b: m[3], value: +m[4] });
  });
  each(new RegExp("(sum|difference)\\s+(?:of|between)\\s+(?:the\\s+)?(?:(?:other\\s+)?(?:two\\s+)?sides\\s+)?([A-Z]{2})\\s+and\\s+([A-Z]{2})[^0-9A-Z]{0,14}?" + NUM + "(?:\\s*cm)?", "gi"), m => {
    (m[1].toLowerCase() === "sum" ? f.sums : f.diffs).push({ a: m[2], b: m[3], value: +m[4] });
  });
  /* angles: ∠B = 60°, ∠ABC = ∠ACB = 50°, or B = 60° where the sign was lost */
  each(new RegExp("((?:∠\\s*[A-Z]{1,3}\\s*(?:=\\s*)?)+)[^0-9A-Z∠.]{0,14}?" + NUM + "(°)?", "g"), m => {
    if (!m[3] && !/=/.test(m[0])) return false;
    for (const p of m[1].matchAll(/∠\s*([A-Z]{1,3})/g)) { const v = p[1].length === 3 ? p[1][1] : p[1][p[1].length - 1]; put(f.ang, v, "∠" + v, +m[2]); if (p[1].length === 3) f.triple.push({ name: p[1], value: +m[2] }); }
  });
  each(new RegExp("(?<![A-Za-z∠])([A-Z]{1,3})\\s*=\\s*" + NUM + "°", "g"), m => { const v = m[1].length === 3 ? m[1][1] : m[1][m[1].length - 1]; put(f.ang, v, "∠" + v, +m[2]); if (m[1].length === 3) f.triple.push({ name: m[1], value: +m[2] }); });
  /* right angled at B */
  each(/right[\s-]?angled?(?:\s+triangle)?(?:\s+Δ\s*[A-Z]{3})?\s+at\s+(?:point\s+|vertex\s+)?([A-Z])(?![A-Za-z])/gi, m => { put(f.ang, m[1], "∠" + m[1], 90); f.rightWord = true; });
  each(/(?<![A-Za-z])([A-Z])\s*(?:पर|वर|પર|તે|তে|-?இல்|వద్ద|ನಲ್ಲಿ)\s+(?=(?:समकोण|काटकोन|કાટ|সমকোণ|செங்கோண|లంబకోణ|ಲಂಬಕೋನ))/g, m => { put(f.ang, m[1], "∠" + m[1], 90); f.rightWord = true; });
  /* AB = BC = 5, then "PM is 7.5", "chord MN of length 5.7" */
  each(new RegExp("(?<![A-Za-z+-])((?:[A-Z]{2}\\s*=\\s*)+)" + NUM + "(?!\\s*°|\\s*[:/]|\\d|\\.\\d)(?:\\s*cm)?", "g"), m => {
    for (const p of m[1].matchAll(/[A-Z]{2}/g)) put(f.seg, key(p[0]), p[0], +m[2]);
  });
  each(new RegExp("(?<![A-Za-z∠Δ])([A-Z]{2})(?![A-Za-z])([^0-9A-Z.:;~/+°।]{0,30}?)" + NUM + "(?!\\s*°|\\s*[:/]|\\d|\\.\\d)(?:\\s*cm)?", "g"), m => {
    if (!gapWords.test(m[2].replace(/\bcm\b/g, ""))) return false;
    put(f.seg, key(m[1]), m[1], +m[3]);
  });
  each(/(?<![\d.])[12]\s*(?=tangents?|स्पर्श|સ્પર્શ|স্পর্শ)/g, () => true);
  each(K.halves, () => true);

  /* bare ratios and fractions such as 3 : 5 or 3/4 */
  each(new RegExp("(?<![\\d.])" + NUM + "\\s*([:/])\\s*" + NUM + "(?!\\d|\\.\\d)", "g"), m => { if (f.frac) return false; f.frac = { x: +m[1], y: +m[3], sign: m[2], at: m.index, end: m.index + m[0].length }; });
  /* three lengths listed together: "sides 4 cm, 5 cm and 6 cm" */
  each(new RegExp("(?<![\\d.=])" + NUM + "\\s*(?:cm)?\\s*,\\s*" + NUM + "\\s*(?:cm)?\\s*(?:,|and|&|और|तथा|एवं|व|आणि|અને|এবং|ও|மற்றும்|మరియు|ಮತ್ತು)\\s*" + NUM + "(?!\\s*°|\\d|\\.\\d)\\s*(?:cm)?", "g"), m => { f.kw.sideList = [+m[1], +m[2], +m[3]]; });
  f.loose = [...work.matchAll(/(?<![A-Za-z∠Δ])[A-Z]{2}(?![A-Za-z])/g)].map(m => m.index);
  /* the numbers left over are tied to the nearest matching word */
  const nums = [...work.matchAll(/\d+(?:\.\d+)?(°)?/g)].map(m => ({ at: m.index, end: m.index + m[0].length, value: parseFloat(m[0]), deg: !!m[1] }));
  const marks = [];
  for (const name of ["radius", "diameter", "distance", "chord", "perimeter", "arc", "between", "hypotenuse", "side"]) {
    K[name].lastIndex = 0; let m; while ((m = K[name].exec(work))) marks.push({ name, at: m.index, end: m.index + m[0].length });
  }
  const middle = work.match(/cent(?:re|er)\s+(?:at\s+)?([A-Z])(?![A-Za-z])/);
  if (middle) for (const m of work.matchAll(new RegExp("\\bfrom\\s+(?:point\\s+)?" + middle[1] + "(?![A-Za-z])", "g"))) marks.push({ name: "distance", at: m.index, end: m.index + m[0].length });
  const pairs = [];
  for (const n of nums) for (const k of marks) {
    const wantsDeg = k.name === "arc" || k.name === "between";
    if (n.deg !== wantsDeg) continue;
    const before = k.end <= n.at, gap = before ? work.slice(k.end, n.at) : work.slice(n.end, k.at);
    const inner = gap.replace(/\bcm\b|\b(?:of|is|a|the|its|and|to|equal)\b|[=,°'"]|\s+/gi, "");
    const stops = (gap.match(/[.।?](?!\d)/g) || []).length;
    let cost = inner.length + stops * 40 + (before ? 0 : 0.6);
    /* another number in between means this word belongs elsewhere */
    if (/\d/.test(gap)) cost += 50;
    if (k.name === "side") cost += 12;
    if (cost <= 30) pairs.push({ n, k, cost });
  }
  pairs.sort((x, y) => x.cost - y.cost);
  const usedN = new Set(), usedK = new Set();
  for (const p of pairs) {
    if (usedN.has(p.n) || usedK.has(p.k)) continue;
    const name = p.k.name;
    if (name !== "side" && f.kw[name] !== undefined) { if (Math.abs(f.kw[name] - p.n.value) > 1e-9) continue; }
    usedN.add(p.n); usedK.add(p.k);
    if (name === "side") (f.kw.sideList = f.kw.sideList || []).push(p.n.value); else f.kw[name] = p.n.value;
    blank(p.n.at, p.n.end - p.n.at);
  }

  f.rest = [...work.matchAll(/\d+(?:\.\d+)?°?/g)].map(m => m[0]);
  f.work = work;
  return f;
}

/* ---------- results ---------- */
const wrong = message => ({ status: "wrong", message });
const ask = message => ({ status: "ask", message });
const no = message => ({ status: "unsupported", message });
/* a question that asks for two constructions at once: never draw one and silently drop the other */
const mixed = () => no(T`This combination of constructions is not supported yet. Ask for one construction at a time.`);
function done(id, values, notes) {
  const type = C.TYPES.find(t => t.id === id), v = Object.assign(C.defaults(type), values), out = C.run(id, v);
  if (out.error) return { status: out.wrong ? "wrong" : "limit", message: out.error, type: id, values: v, notes };
  return { status: "ok", type: id, values: v, question: out.text, notes };
}
const gcd = (a, b) => b ? gcd(b, a % b) : a;
function parts(x, y) {
  let k = 1; while (k < 100 && (Math.abs(x * k - Math.round(x * k)) > 1e-9 || Math.abs(y * k - Math.round(y * k)) > 1e-9)) k *= 10;
  const a = Math.round(x * k), b = Math.round(y * k), d = gcd(a, b) || 1;
  return [a / d, b / d];
}
const rotate = (name, i) => name[(i + 2) % 3] + name[i] + name[(i + 1) % 3]; // letter i moves to the middle
const middle = (name, i) => { const n = [...name]; [n[1], n[i]] = [n[i], n[1]]; return n.join(""); };
const spare = (taken, ...prefs) => [...prefs, ..."ABCDEFGHJKLNPQRSTUVWXYZ"].find(c => !taken.includes(c));

const halfNote = d => T`Radius = diameter ÷ 2 = ${d} ÷ 2 = ${d / 2} cm.`;

/* ---------- one triangle from sides and angles ---------- */
function triangleData(f, name, rest) {
  const [x, y, z] = name, side = s => f.seg.get(key(s)), angle = v => f.ang.get(v);
  const another = letters => [...letters].some(c => !name.includes(c) && (f.text.match(new RegExp(c, "g")) || []).length > 1);
  for (const [k, e] of f.seg) if (![...k].every(c => name.includes(c))) return { stop: another(k) ? no(T`The app cannot draw this part yet: ${e.name}.`) : wrong(T`${e.name} is not a side of Δ${name}. Check the letters in the question.`) };
  for (const [v, e] of f.ang) if (!name.includes(v)) return { stop: another(v) ? no(T`The app cannot draw this part yet: ${e.name}.`) : wrong(T`${e.name} is not an angle of Δ${name}. Check the letters in the question.`) };
  const sides = [x + y, y + z, z + x].filter(side), angles = [x, y, z].filter(angle);
  for (const s of sides) if (!(side(s).value > 0)) return { stop: wrong(T`A length must be more than zero.`) };
  for (const v of angles) if (!(angle(v).value > 0 && angle(v).value < 180)) return { stop: wrong(T`An angle of a triangle must be more than 0° and less than 180°.`) };
  const total = angles.reduce((t, v) => t + angle(v).value, 0);
  if (angles.length === 3 && Math.abs(total - 180) > 1e-9) return { stop: wrong(T`The three angles of a triangle must add to 180°, but these add to ${Math.round(total * 100) / 100}°.`) };
  if (angles.length === 2 && total >= 180) return { stop: wrong(T`No triangle exists: the two angles already add to 180° or more.`) };
  const sss = () => ({ name, mode: "sss", c: side(x + y).value, a: side(y + z).value, b: side(z + x).value });
  if (sides.length === 3) {
    const v = sss();
    if (angles.length) { // extra angles must agree with the three sides
      const opp = { [x]: v.a, [y]: v.b, [z]: v.c };
      for (const p of angles) {
        const [q, r] = [x, y, z].filter(c => c !== p).map(c => opp[c]), cos = (q * q + r * r - opp[p] ** 2) / (2 * q * r);
        if (!(Math.abs(Math.acos(Math.max(-1, Math.min(1, cos))) * 180 / Math.PI - angle(p).value) < 0.6)) return { stop: wrong(T`The sides and ${"∠" + p} given in the question do not agree with each other.`) };
      }
    }
    return { values: v };
  }
  if (sides.length === 2 && angles.length >= 1) {
    const shared = [...sides[0]].find(c => sides[1].includes(c));
    if (angles.includes(shared)) {
      if (angles.length > 1) return { stop: ask(T`The question gives more values than needed. Please check it.`) };
      const n = rotate(name, name.indexOf(shared));
      return { values: { name: n, mode: "sas", c: side(n[0] + n[1]).value, angB: angle(shared).value, a: side(n[1] + n[2]).value } };
    }
    /* angle not between the two sides */
    const u = angles[0], near = sides.find(s => s.includes(u)), far = sides.find(s => !s.includes(u));
    const j = side(near).value, o = side(far).value, th = angle(u).value * Math.PI / 180;
    if (angle(u).value === 90) {
      if (o <= j) return { stop: wrong(T`No triangle exists: the hypotenuse must be longer than the side.`) };
      const end = [...near].find(c => c !== u), third = [x, y, z].find(c => !near.includes(c));
      return { values: { name: third + u + end, mode: "rhs", a: j, h: o } };
    }
    /* two equal sides and a base angle: the other base angle is the same */
    if (angles.length === 1 && Math.abs(j - o) < 1e-9) {
      const base = angle(u).value;
      if (base >= 90) return { stop: wrong(T`The two equal angles of an isosceles triangle must each be less than 90°.`) };
      const apex = [...near].find(c => far.includes(c)), other = [...far].find(c => c !== apex), n = rotate(name, name.indexOf(apex));
      rest.push(T`${side(near).name} = ${side(far).name}, so ∠${other} = ∠${u} = ${base}° and ∠${apex} = ${Math.round((180 - 2 * base) * 100) / 100}°.`);
      return { values: { name: n, mode: "sas", c: side(n[0] + n[1]).value, angB: 180 - 2 * base, a: side(n[1] + n[2]).value } };
    }
    const disc = o * o - (j * Math.sin(th)) ** 2;
    const count = disc < -1e-9 ? 0 : [j * Math.cos(th) + Math.sqrt(Math.max(0, disc)), j * Math.cos(th) - Math.sqrt(Math.max(0, disc))].filter(t => t > 1e-9).length;
    if (!count) return { stop: wrong(T`No triangle exists with these values.`) };
    return { stop: no(T`Here the angle is not between the two given sides. That case is not part of these constructions. Check which angle the question gives.`) };
  }
  if (sides.length === 1 && angles.length >= 2) {
    const [p, q] = sides[0], third = [x, y, z].find(c => c !== p && c !== q);
    const value = v => angle(v) ? angle(v).value : 180 - total;
    if (!angle(p) || !angle(q)) rest.push(T`${"∠" + (angle(p) ? q : p)} = 180° − the other two angles = ${Math.round((180 - total) * 100) / 100}°.`);
    const n = rotate(name, name.indexOf(third === name[0] ? name[1] : third === name[1] ? name[2] : name[0]));
    return { values: { name: n, mode: "asa", a: side(sides[0]).value, angB: value(n[1]), angC: value(n[2]) } };
  }
  if (sides.length === 0 && angles.length >= 2) return { stop: ask(T`Angles alone do not fix the size of a triangle. At least one side is needed.`) };
  return { stop: ask(T`Some values are missing: a triangle needs three measurements.`) };
}

/* ---------- which triangle a bare ratio starts with ---------- */
const JOIN = "(?:and\\b|to\\b|&|:|और|तथा|व(?![\\p{L}\\p{M}])|आणि|અને|এবং|ও(?![\\p{L}\\p{M}])|மற்றும்|మరియు|ಮತ್ತು)";
const PAIR = new RegExp("^\\s*,?\\s*" + JOIN + "\\s*(?:(?:that|those)\\s+of\\s+|the\\s+|(?:corresponding\\s+)?sides?\\s+of\\s+|triangle\\s+|त्रिभुज\\s+|त्रिकोण\\s+)*$", "iu");
const GIVEN = "(?<![A-Za-z])(?:given|original|first)(?![a-z])|दिए\\s?(?:गए|हुए)|दिया\\s?(?:गया|हुआ)|दिलेल्या|मूल|मूळ|આપેલ|મૂળ|প্রদত্ত|মূল|கொடுக்கப்பட்ட|ఇచ్చిన|ದತ್ತ|ಕೊಟ್ಟ";
const FRESH = "(?<![A-Za-z])(?:new|required|second|constructed)(?![a-z])|नए|नया|नये|नई|नवीन|नव्या|નવા|નવો|નવી|নতুন|புதிய|కొత్త|ಹೊಸ";
const RATIO = /ratio|proportion|अनुपात|गुणोत्तर|प्रमाण|ગુણોત્તર|પ્રમાણ|অনুপাত|விகிதம்|నిష్పత్తి|ಅನುಪಾತ/i;
const LIKE = /~|similar|समरूप|સમરૂપ|সদৃশ|வடிவொத்த|సరూప|ಸಮರೂಪ/i;

/* Returns [new, given] only when the words settle the direction, else null. It never picks by chance. */
function bareRatio(f, s, given, fresh) {
  const { x, y, sign, at, end } = f.frac, ahead = [x, y], back = [y, x];
  const stop = /[.?!।;](?!\d)/g; let from = 0, to = s.length, m;
  while ((m = stop.exec(s))) { if (m.index < at) from = m.index + 1; else if (m.index >= end) { to = m.index; break; } }
  if (f.loose.some(i => i >= from && i < to)) return null; // a side is named that was not understood
  const part = s.slice(from, to), who = new RegExp("Δ\\s*([A-Z]{3})|(" + GIVEN + ")|(" + FRESH + ")", "giu"), seen = [];
  while ((m = who.exec(part))) {
    const role = m[1] ? (m[1] === given ? "G" : "N") : m[2] ? "G" : "N", last = seen[seen.length - 1];
    if (last && last.role === role && /^\s*(?:is\s+|triangle\s+|त्रिभुज\s+|त्रिकोण\s+)?$/i.test(part.slice(last.end, m.index))) { last.end = who.lastIndex; continue; }
    seen.push({ role, at: m.index, end: who.lastIndex });
  }
  const here = at - from, after = s.slice(end, end + 30);
  /* "ratio of the sides of X and Y", "X to Y": the order written is the order of the numbers */
  let pair = null;
  for (let i = 1; i < seen.length; i++) {
    const a = seen[i - 1], b = seen[i];
    if (a.role === b.role || !PAIR.test(part.slice(a.end, b.at))) continue;
    const away = b.end <= here ? here - b.end : Math.abs(a.at - here);
    if (!pair || away < pair.away) pair = { first: a.role, away };
  }
  if (pair) return pair.first === "N" ? ahead : back;
  /* "3/4 of ...", "5/3 times ...": the new sides are that part of the given ones */
  const times = /^\s*(?:th\s+)?(?:of\b|times\b|×|गुना|गुनी|गुणा|पट|ગણ|গুণ|மடங்கு|రెట్లు|ಪಟ್ಟು)/i.test(after) || /scale\s+factor|स्केल/i.test(part) || (sign === "/" && !RATIO.test(part));
  if (times) {
    const next = seen.find(t => t.at >= here);
    if (next) return next.role === "G" ? ahead : null;
    const g = seen.findIndex(t => t.role === "G"), n = seen.findIndex((t, i) => i > g && t.role === "N");
    if (g >= 0 && n > g && !LIKE.test(part.slice(seen[g].end, seen[n].at))) return null; // may be said from the given triangle's side
    return ahead;
  }
  /* a plain ratio: "construct a triangle similar to ABC in the ratio 3 : 4" */
  if (!fresh) return seen.some(t => t.role === "G" && new RegExp("^\\s*" + JOIN + "\\s*(?:(?:the|that|this|other|its)\\s+)*(?:triangle|one|it)\\b", "iu").test(part.slice(t.end))) ? null : ahead;
  const opening = /Δ\s*([A-Z]{3})/.exec(s);
  return opening && opening[1] === fresh ? ahead : null;
}

/* ---------- the kinds of question ---------- */
function similar(f, s, names, notes) {
  if (!names.length) return ask(T`Name the triangles, for example ΔABC ~ ΔPQR.`);
  let [first, second] = names;
  if (names.length > 2) return ask(T`I see more than two triangles. Keep only one question.`);
  const owns = n => [...f.seg.keys()].filter(k => [...k].every(c => n.includes(c))).length + [...f.ang.keys()].filter(v => n.includes(v)).length;
  let ratio = null; // new side ÷ given side, as [new, given]
  if (second && owns(second) > owns(first)) [first, second] = [second, first];
  const equal = has(s, K.equilateral), said = equal && s.match(/equilateral\s*(?:Δ|triangle\s*)\s*([A-Z]{3})/i);
  if (said && said[1] === second) [first, second] = [second, first];
  if (second) {
    for (const r of f.ratios) {
      const at = (seg, n) => [...seg].every(c => n.includes(c)) ? [...seg].map(c => n.indexOf(c)).sort().join("") : null;
      let given, made;
      if (at(r.a, second) !== null && at(r.b, first) !== null) { made = at(r.a, second); given = at(r.b, first); ratio = [r.x, r.y]; }
      else if (at(r.b, second) !== null && at(r.a, first) !== null) { made = at(r.b, second); given = at(r.a, first); ratio = [r.y, r.x]; }
      else return wrong(T`${r.a} and ${r.b} are not sides of the two triangles named. Check the letters.`);
      if (made !== given) return wrong(T`${r.a} and ${r.b} are not corresponding sides, so their ratio cannot be used.`);
    }
  }
  if (!ratio && f.frac) {
    ratio = bareRatio(f, s, first, second);
    if (!ratio) {
      const a = first.slice(0, 2), b = second ? second.slice(0, 2) : "PQ", { x, y } = f.frac;
      return ask(T`It is not clear which triangle the ratio ${x} : ${y} starts with. Write it with two matching sides: ${a} : ${b} = ${x} : ${y}, or ${b} : ${a} = ${x} : ${y}.`);
    }
  }
  if (!ratio) return ask(T`The ratio of the sides is missing.`);
  if (!(ratio[0] > 0 && ratio[1] > 0)) return wrong(T`The ratio numbers must be more than zero.`);
  const [made, given] = parts(ratio[0], ratio[1]);
  if (made > 9 || given > 9) return { status: "limit", message: T`The app draws ratios with whole numbers up to 9.`, notes };
  if (!first) return ask(T`Name the given triangle.`);
  const mine = { ...f, seg: new Map([...f.seg].filter(([k]) => [...k].every(c => first.includes(c)))), ang: new Map([...f.ang].filter(([v]) => first.includes(v))) };
  if (mine.seg.size !== f.seg.size || mine.ang.size !== f.ang.size) return ask(T`Values are given for both triangles. Give the sides of one triangle and the ratio.`);
  if (equal) { // "equilateral ΔABC with side 5 cm": the one length is all three sides
    const sides = [...mine.seg.values()].map(e => e.value).concat(f.kw.sideList || []);
    if (!sides.length) return ask(T`The length of the side is missing.`);
    if (sides.some(q => Math.abs(q - sides[0]) > 1e-9)) return wrong(T`An equilateral triangle has all sides equal, but the question gives different lengths.`);
    const [x, y, z] = first;
    for (const seg of [x + y, y + z, z + x]) mine.seg.set(key(seg), { name: seg, value: sides[0] });
    delete f.kw.sideList;
  } else if (!mine.seg.size && !mine.ang.size && (f.kw.sideList || []).length === 3) {
    /* "with sides 5 cm, 6 cm and 7 cm": taken in the order AB, BC, CA, as for one triangle */
    const [x, y, z] = first;
    [x + y, y + z, z + x].forEach((seg, i) => mine.seg.set(key(seg), { name: seg, value: f.kw.sideList[i] }));
    delete f.kw.sideList;
  }
  /* "construct any ΔABC": the sizes are the student's to choose */
  if (!mine.seg.size && !mine.ang.size && !f.kw.sideList && f.kw.perimeter === undefined && /\bany\s+(?:Δ|triangle)/i.test(s)) {
    const [x, y, z] = first;
    [[x + y, 5.5], [y + z, 6], [z + x, 4.5]].forEach(([seg, value]) => mine.seg.set(key(seg), { name: seg, value }));
    notes.push(T`The question lets you take any triangle, so ${x + y} = 5.5 cm, ${y + z} = 6 cm and ${z + x} = 4.5 cm are used.`);
  }
  const t = triangleData(mine, first, notes);
  if (t.stop) return t.stop;
  const v = t.values;
  if (!second) {
    const free = [spare(v.name, "P"), null]; free[1] = spare(v.name + free[0], "Q");
    notes.push(T`The new triangle shares the corner ${v.name[1]} and is named with ${free[0]} and ${free[1]}.`);
    return done("similar-common", Object.assign(v, { fresh: free.join(""), m: made, n: given }), notes);
  }
  const same = [0, 1, 2].filter(i => first[i] === second[i]), any = [...first].filter(c => second.includes(c)).length;
  if (!any) { // letters of the second triangle follow the first one, corner for corner
    const match = [...v.name].map(c => second[first.indexOf(c)]).join("");
    return done("similar-separate", Object.assign(v, { other: match, m: given, n: made }), notes);
  }
  if (same.length !== 1 || any !== 1) return ask(T`Check the order of the letters: the common corner should be in the same place in both triangle names.`);
  const i = same[0], corner = first[i], want = middle(first, i), [x, y, z] = want;
  const len = seg => { const e = mine.seg.get(key(seg)); if (e) return e.value; return [[v.name[0] + v.name[1], v.c], [v.name[1] + v.name[2], v.a], [v.name[2] + v.name[0], v.b]].find(([k]) => key(k) === key(seg))[1]; };
  let values;
  if (v.mode === "sss") values = { mode: "sss", c: len(x + y), a: len(y + z), b: len(z + x) };
  else if (v.mode === "sas" && v.name[1] === corner) values = { mode: "sas", c: len(x + y), angB: v.angB, a: len(y + z) };
  else if (v.mode === "asa" && (v.name[1] === corner || v.name[2] === corner)) {
    const other = v.name[1] === corner ? v.name[2] : v.name[1], angles = { [v.name[1]]: v.angB, [v.name[2]]: v.angC };
    values = { mode: "asa", a: v.a, angB: angles[corner], angC: angles[other] };
    const n = [first.replace(corner, "").replace(other, ""), corner, other].join("");
    const match = [...n].map(c => second[first.indexOf(c)]).join("");
    return done("similar-common", Object.assign(values, { name: n, fresh: match[0] + match[2], m: made, n: given }), notes);
  } else if (v.mode === "rhs" && v.name[1] === corner) {
    const match = [...v.name].map(c => second[first.indexOf(c)]).join("");
    return done("similar-common", { name: v.name, mode: "rhs", a: v.a, h: v.h, fresh: match[0] + match[2], m: made, n: given }, notes);
  } else return no(T`Give the angle at the common corner ${corner}, or give all three sides.`);
  const match = middle(second, i);
  return done("similar-common", Object.assign(values, { name: want, fresh: match[0] + match[2], m: made, n: given }), notes);
}

/* A segment divided in a ratio: which end the first part is measured from matters. */
const OUTSIDE = /external|बाह्य|बाहर|બાહ્ય|বহিঃ|বাহ্য|வெளி|బాహ్య|ಬಾಹ್ಯ/i;
const EQUAL_PARTS = /(?:into\s+(three|four|five|six|seven|eight|nine|[3-9])\s+(?:equal|congruent)\s+parts|(तीन|चार|पाँच|पांच|पाच|छह|सहा|सात|आठ|नौ|नऊ|[3-9])\s+(?:समान|बराबर|एकरूप)\s+(?:भाग|हिस्स)|([3-9])(?:টি)?\s+(?:સમાન|સરખા|সমান|சம|సమాన|ಸಮ)\s+(?:ભાગ|ভাগ|பாக|భాగ|ಭಾಗ))/i;
const COUNT_WORDS = { three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, "तीन": 3, "चार": 4, "पाँच": 5, "पांच": 5, "पाच": 5, "छह": 6, "सहा": 6, "सात": 7, "आठ": 8, "नौ": 9, "नऊ": 9 };
function division(f, s, seg, notes) {
  const equal = EQUAL_PARTS.exec(s);
  if (equal && !f.ratios.length && !f.frac) {
    /* only a segment is cut into equal parts here, not an angle, an arc or a circle */
    if (/circle|\barc\b|∠|angle|triangle|Δ|वृत्त|वर्तुळ|कोण|चाप|कंस|વર્તુળ|ખૂણ|ચાપ|বৃত্ত|কোণ|চাপ|வட்ட|கோண|வில்|వృత్త|కోణ|చాప|ವೃತ್ತ|ಕೋನ|ಕಂಸ/i.test(s)) return { status: "unsupported", message: T`The app cannot draw this part yet: ${equal[0]}.`, notes };
    const word = (equal[1] || equal[2] || equal[3]).toLowerCase();
    /* the count is written in figures or in words; in figures it is no longer a loose number */
    f.rest = f.rest.filter(x => parseFloat(x) !== Number(word));
    let long = seg ? seg.value : (f.kw.sideList || [])[0];
    /* "a segment of length 11.6 cm": the one length that is left */
    if (long === undefined && f.rest.length === 1 && /cm/i.test(f.rest[0]) && !/°/.test(f.rest[0])) long = parseFloat(f.rest.pop());
    if (long === undefined) return ask(T`The length of the segment is missing.`);
    return done("divide-equal", { a: long, parts: COUNT_WORDS[word] || +word, name: seg ? seg.name : "AB" }, notes);
  }
  if (OUTSIDE.test(s)) return { status: "unsupported", message: T`The app cannot draw this part yet: ${s.match(OUTSIDE)[0]}.`, notes };
  const length = seg ? seg.value : (f.kw.sideList || [])[0];
  if (length === undefined || (!f.frac && !f.ratios.length)) return ask(T`This needs the length of the segment and the ratio.`);
  const unsure = () => { const [a, b] = seg ? seg.name : "AB"; return ask(T`It is not clear which end of the segment the ratio starts from. Write it like ${a + "P"} : ${"P" + b} = 3 : 2.`); };
  let name = seg ? seg.name : "AB", x, y, point = null;
  const [a, b] = name;
  if (f.ratios.length) { // "AC : CB = 3 : 2" or "AC : AB = 3 : 5"
    if (f.ratios.length > 1 || f.frac) return unsure();
    const r = f.ratios[0], whole = w => w.includes(a) && w.includes(b), common = [...r.a].filter(c => r.b.includes(c));
    if (common.length !== 1) return unsure();
    if (whole(r.a) !== whole(r.b)) { // a part against the whole
      const part = whole(r.a) ? r.b : r.a, end = common[0], other = end === a ? b : a;
      point = [...part].find(c => c !== end); x = whole(r.a) ? r.y : r.x; y = (whole(r.a) ? r.x : r.y) - x; name = end + other;
      if (point === a || point === b) return unsure();
    } else {
      point = common[0]; const from = r.a.replace(point, ""), to = r.b.replace(point, "");
      if (from.length !== 1 || to.length !== 1 || !whole(from + to) || point === a || point === b) return unsure();
      name = from + to; x = r.x; y = r.y;
    }
    if (!(y > 0)) return ask(T`This needs the length of the segment and the ratio.`);
  } else {
    x = f.frac.x; y = f.frac.y;
    const starts = new Set();
    if (new RegExp("(?<![A-Za-z])" + b + a + "(?![A-Za-z])").test(s)) starts.add(b);
    for (const m of s.matchAll(/(?:\bfrom\s+(?:the\s+)?(?:end\s+|point\s+|side\s+of\s+)?|\bat\s+the\s+end\s+of\s+)([A-Z])(?![A-Za-z])/gi)) starts.add(m[1]);
    for (const m of s.matchAll(/(?<![A-Za-z])([A-Z])\s*(?:से|पासून|કડેથી|થી|থেকে|இலிருந்து|-?இல்\s?இருந்து|నుండి|నుంచి|ನಿಂದ|ಇಂದ)(?![\p{L}\p{M}])/gu)) starts.add(m[1]);
    if (starts.size > 1) return unsure();
    const [start] = starts;
    if (start !== undefined) { if (start !== a && start !== b) return unsure(); name = start === a ? a + b : b + a; }
  }
  const [m, n] = parts(x, y);
  if (m > 9 || n > 9 || m < 1 || n < 1) return { status: "limit", message: T`The app draws ratios with whole numbers up to 9.`, notes };
  return done("divide", point ? { a: length, m, n, name, point } : { a: length, m, n, name }, notes);
}

/* "take any point P on it. Draw a tangent from point P": the point is on the circle, not outside it */
function fromOnCircle(s) {
  if (/external|outside|बाहरी|बाह्य|बाहेरील|बाहर/i.test(s)) return false;
  const on = "(?:on\\s+(?:the\\s+circle|this\\s+circle|it\\b))";
  const from = [...s.matchAll(/from\s+(?:a\s+|the\s+)?point(?![a-z])\s*([A-Z](?![A-Za-z]))?/gi)];
  return from.length > 0 && from.every(([, x]) => x
    ? new RegExp("(?<![A-Za-z])" + x + "(?![A-Za-z])[^.?!]{0,16}?" + on + "|" + on + "[^.?!]{0,8}?(?<![A-Za-z])" + x + "(?![A-Za-z])").test(s)
    : new RegExp("point\\s+" + on, "i").test(s));
}

function tangents(f, s, notes) {
  const centreAt = s.match(/(?:[Cc]ent(?:re|er)|कें?न?्?द्र|કેન્દ્ર|কেন্দ্র|மையம்|కేంద్రం|ಕೇಂದ್ರ)[^A-Z0-9.]{0,10}?(?<![A-Za-z])([A-Z])(?![A-Za-z])/)
    || s.match(/(?<![A-Za-z])([A-Z])\s*(?:केंद्र|केन्द्र|કેન્દ્ર|কেন্দ্র|மைய|కేంద్ర|ಕೇಂದ್ರ)/);
  let centre = centreAt ? centreAt[1] : (s.match(/(?<![A-Za-z])([A-Z])\s+(?:is|be|being)\s+(?:the\s+|its\s+)?[Cc]ent(?:re|er)/) || [])[1] || null;
  const points = [...s.matchAll(/(?:[Pp]oints?|बिंदु|बिंदू|બિંદુ|বিন্দু|புள்ளி|బిందువు|ಬಿಂದು)[^A-Z0-9.]{0,8}?(?<![A-Za-z])([A-Z])(?![A-Za-z])/g)].map(m => m[1])
    .concat([...s.matchAll(/(?<![A-Za-z])([A-Z])\s+(?=बिंदू|बिंदु|બિંદુ|বিন্দু|புள்ளி|బిందువు|ಬಿಂದು)/g)].map(m => m[1]))
    .concat([...s.matchAll(/\b[Aa]t\s+([A-Z])(?![A-Za-z])|(?<![A-Za-z])([A-Z])\s*(?:पर|वर|પર|তে|-?இல்|వద్ద|ನಲ್ಲಿ)(?![\p{L}\p{M}])/gu)].map(m => m[1] || m[2])).filter(c => c !== centre);
  const diaName = (s.match(/(?:[Dd]iameter|व्यास|વ્યાસ|ব্যাস|விட்டம்?|వ్యాసం?|ವ್ಯಾಸ)\s*(?<![A-Za-z])([A-Z]{2})(?![A-Za-z])/)
    || s.match(/(?<![A-Za-z])([A-Z]{2})\s*(?:(?:is|as)\s+(?:(?:a|the|its)\s+)?|को\s+)?(?:[Dd]iameter|व्यास|વ્યાસ|ব্যাস|விட்ட|వ్యాస|ವ್ಯಾಸ)/) || [])[1];
  if (diaName && f.seg.has(key(diaName))) { // "diameter AB = 6 cm"
    const d = f.seg.get(key(diaName)).value;
    if (f.kw.diameter !== undefined && Math.abs(f.kw.diameter - d) > 1e-9) return wrong(T`The radius and the diameter given do not agree.`);
    f.kw.diameter = d; f.seg.delete(key(diaName));
  }
  let r = f.kw.radius;
  if (f.kw.diameter !== undefined) {
    if (r !== undefined && Math.abs(2 * r - f.kw.diameter) > 1e-9) return wrong(T`The radius and the diameter given do not agree.`);
    r = f.kw.diameter / 2;
    notes.push(halfNote(f.kw.diameter));
  }
  const without = has(s, K.without) && has(s, K.centre);
  if (r === undefined) {
    const free = has(s, K.any) || has(s, Q.suitable);
    /* an arc of a given measure can be drawn on a circle of any size */
    const arcOnly = !free && f.kw.arc !== undefined && f.kw.chord === undefined && f.kw.distance === undefined && !f.seg.size && !/circle\s+of\s+\d/i.test(s);
    if (!free && !arcOnly) return noRadius(s);
    r = f.kw.chord ? Math.max(3.2, Math.round(f.kw.chord * 7) / 10) : 3.2;
    notes.push(arcOnly ? T`The radius is not given and the arc does not depend on it, so radius ${r} cm is used.` : T`The question says any circle, so radius ${r} cm is used.`);
  }
  if (!(r > 0)) return wrong(T`A length must be more than zero.`);
  const pick = (taken, ...prefs) => spare(taken, ...prefs);

  /* "∠APB" between the tangents PA and PB, or "∠AOB" at the centre between the radii to A and B */
  let arcEnds = null;
  if (f.triple.length && f.ang.size === 1) {
    const { name: [a, o, b], value } = f.triple[0], c = centre || "O";
    const drawn = (x, y) => new RegExp(`(?<![A-Za-z∠])(?:${x}${y}|${y}${x})(?![A-Za-z])`).test(s);
    const agrees = v => v === undefined || Math.abs(v - value) < 1e-9;
    if (a !== c && b !== c && a !== b) {
      if (o === c) {
        if (!agrees(f.kw.arc)) return wrong(T`The question gives two different values for ${"∠" + o}.`);
        f.kw.arc = value; arcEnds = a + b; centre = c; f.ang.clear();
      } else if (points.includes(o) || (drawn(o, a) && drawn(o, b))) {
        if (!agrees(f.kw.between)) return wrong(T`The question gives two different values for ${"∠" + o}.`);
        f.kw.between = value; f.ang.clear();
      }
    }
  }
  const lone = () => f.rest.length === 1 && /°/.test(f.rest[0]) ? parseFloat(f.rest.pop()) : undefined;
  let between = f.kw.between !== undefined ? f.kw.between : has(s, K.between) ? lone() : undefined;
  if (between === undefined && has(s, MORE.square) && f.kw.distance === undefined && f.kw.arc === undefined && !f.seg.size) between = 90;
  if (has(s, MORE.central)) {
    const angle = between !== undefined ? between : lone();
    if (angle !== undefined) { f.kw.arc = angle; delete f.kw.between; between = undefined; }
  } else if (between !== undefined && has(s, MORE.radii) && !has(s, MORE.tangentAngle)) return ask(T`I could not tell what the number ${between + "°"} means here. Please check the question.`);
  if (between !== undefined) {
    if (!(between > 0 && between < 180)) return wrong(T`The angle between two tangents must be more than 0° and less than 180°.`);
    centre = centre || "O";
    const named = paired(s, centre) || (f.triple.length && f.triple[0].name[1] !== centre ? { point: f.triple[0].name[1], ends: f.triple[0].name[0] + f.triple[0].name[2] } : null);
    return done("tangent-angle", Object.assign({ r, angle: between, centre }, named ? { point: named.point, ends: named.ends } : {}), notes);
  }
  /* the two points named together: "at A and B" */
  const pair = s.match(/(?:(?:\b(?:at|on|from)\s+(?:the\s+)?(?:points?\s+)?)|points\s+)([A-Z])\s*(?:and|&)\s*(?:at\s+)?(?:the\s+)?(?:point\s+)?([A-Z])(?![A-Za-z])|(?<![A-Za-z])([A-Z])\s*(?:और|तथा|एवं|व|आणि|અને|এবং|ও|மற்றும்|మరియు|ಮತ್ತು)\s*([A-Z])(?![A-Za-z])|(?<![A-Za-z])([A-Z])\s*,\s*([A-Z])(?![A-Za-z])(?=\s*(?:पर|वर|येथे|પર|তে|-?இல்|వద్ద|ನಲ್ಲಿ))/);
  /* "the tangent ... passing through point X and point Y": one at each */
  const through = pair ? null : s.match(/[Tt]angents?\b[^.?!]{0,60}?\bthrough\s+(?:the\s+)?(?:points?\s+)?([A-Z])\s*(?:and|&)\s*(?:through\s+)?(?:the\s+)?(?:point\s+)?([A-Z])(?![A-Za-z])/);
  const pairName = pair ? (pair[1] || pair[3] || pair[5]) + (pair[2] || pair[4] || pair[6]) : through ? through[1] + through[2] : null;
  f.notes = notes;
  const stated = tangentSegment(f, s, centre, r);
  if (stated) return stated;
  /* tangents from two outside points on a line through the centre */
  const fromCentre = [...f.seg.values()].filter(e => e.name.includes(centre || "O") && e.value > r + 1e-9);
  if (f.kw.chord === undefined && f.kw.arc === undefined && (fromCentre.length === 2 || (has(s, MORE.twoPoints) && f.kw.distance !== undefined && !f.seg.size))) {
    centre = centre || "O";
    let p, q, d, e;
    if (fromCentre.length === 2) {
      [p, q] = fromCentre.map(x => [...x.name].find(c => c !== centre));
      [d, e] = fromCentre.map(x => x.value);
      if (p === q || f.seg.size !== 2 || f.kw.distance !== undefined) return ask(T`The question gives two different distances of the point from the centre.`);
    } else {
      const two = pairName || (s.match(/(?<![A-Za-z])([A-Z])\s*(?:and|&|और|आणि|અને|ও|மற்றும்|మరియు|ಮತ್ತು)\s*([A-Z])(?![A-Za-z])/) || []).slice(1).join("") || "PQ";
      [p, q] = two; d = e = f.kw.distance;
      if (p === q || two.includes(centre)) return ask(T`Name the two points with two different letters.`);
    }
    if (has(s, Q.sameSide)) return no(T`The app cannot draw this part yet: ${found(s, Q.sameSide)}.`);
    if (!has(s, Q.apart)) notes.push(T`The question does not say where the two points are, so they are taken on opposite sides of the centre.`);
    f.seg.clear(); delete f.kw.distance; delete f.kw.radius; delete f.kw.diameter;
    return done("tangent-two", { r, d, e, centre, points: p + q }, notes);
  }
  /* tangents at the two ends of a diameter */
  if (has(s, MORE.diameterEnds) || (diaName && pairName && key(pairName) === key(diaName))) {
    if (f.kw.chord !== undefined || f.kw.arc !== undefined || f.kw.distance !== undefined) return mixed();
    const ends = diaName || pairName || "AB";
    return done("tangent-ends", { r, by: "diameter", ends, centre: centre && !ends.includes(centre) ? centre : pick(ends, "O", "P") }, notes);
  }
  if (f.kw.arc !== undefined) {
    const ends = arcEnds || (s.match(/(?:[Aa]rc|चाप|कंस|ચાપ|চাপ|வில்|చాపం?|ಕಂಸ)\s*(?<![A-Za-z])([A-Z]{2})(?![A-Za-z])/) || s.match(/(?<![A-Za-z∠])([A-Z]{2})(?![A-Za-z])/) || [])[1] || pairName || "AB";
    if (f.kw.arc > 180) return { status: "limit", message: T`Take the smaller arc: the app draws arcs up to 180°.`, notes };
    const own = centre && !ends.includes(centre) ? centre : pick(ends, "O", "P");
    return done("tangent-ends", { r, by: "arc", arc: f.kw.arc, centre: own, ends, meet: meetPoint(f, ends + own) }, notes);
  }
  /* segments that start at the centre give the distance of a point */
  let chord = f.kw.chord, chordName = null;
  const segs = [...f.seg.values()];
  const hasChord = has(s, K.chord);
  if (hasChord) {
    const named = segs.find(e => !centre || !e.name.includes(centre));
    if (named && chord === undefined) { chord = named.value; chordName = named.name; f.seg.delete(key(named.name)); }
    else chordName = (s.match(/(?<![A-Za-z])([A-Z]{2})(?![A-Za-z])/) || [])[1] || null;
  }
  let dist = f.kw.distance, point = null, onSeg = "";
  if (f.collinear) {
    const [o, on, out] = f.collinear, e = f.seg.get(key(on + out));
    if (!e) return ask(T`The length ${on + out} is missing.`);
    dist = r + e.value; centre = centre || o; point = out; onSeg = on; f.seg.delete(key(on + out));
    notes.push(T`${o}${out} = ${o}${on} + ${on}${out} = ${Math.round(dist * 100) / 100} cm.`);
  }
  for (const e of [...f.seg.values()]) {
    const k = e.name;
    if (centre ? !k.includes(centre) : segs.length !== 1 || !k.includes("O")) continue;
    if (!centre) centre = "O";
    const other = [...k].find(c => c !== centre);
    if (dist !== undefined && Math.abs(dist - e.value) > 1e-9) return wrong(T`The question gives two different distances of the point from the centre.`);
    dist = e.value; point = other; f.seg.delete(key(k));
  }
  if (dist === undefined && has(s, K.equalTo)) { dist = 2 * r; notes.push(T`The distance equals the diameter: ${2 * r} cm.`); }
  if (f.seg.size) return ask(T`I could not tell what ${[...f.seg.values()][0].name} is in this question.`);

  const bothEnds = !!pair || !!through || /both\s+ends|ends\s+of|\bat\s+(?:its|the|their|these|both(?:\s+(?:its|the))?)\s+(?:two\s+)?(?:ends\b|extremit|end[\s-]?points\b)|\bend[\s-]?points\s+of\s+(?:the\s+|this\s+|that\s+)?chord|दोनों\s+सिरों|दोन्ही\s+टोक/i.test(s);
  if (hasChord && dist === undefined) {
    const letters = chordName || pairName || "PQ";
    if (bothEnds || !without) {
      if (chord === undefined) return ask(T`The length of the chord is missing.`);
      if (bothEnds) {
        const own = centre && !letters.includes(centre) ? centre : pick(letters, "O", "P");
        return done("tangent-ends", { r, by: "chord", chord, ends: letters, centre: own, method: without ? "nocentre" : "centre", meet: meetPoint(f, letters + own) }, notes);
      }
    }
  }
  /* tangents at two points need to know how far apart the points are */
  if (dist === undefined && chord === undefined && pair && !without) return ask(T`The length of the chord is missing.`);
  if (dist !== undefined) {
    if (chord !== undefined) return mixed();
    if (has(s, K.onCircle) && Math.abs(dist - r) > 1e-9 && !f.collinear && !has(s, K.touch)) {
      const onOutside = points.length > 1;
      if (!onOutside) return wrong(T`The point is said to be on the circle, but its distance from the centre is not the radius.`);
    }
    if (has(s, K.inside)) return wrong(T`No tangent can be drawn from a point inside a circle.`);
    const tangentLetters = paired(s, centre);
    centre = centre || pick((point || points[0] || "") + (tangentLetters ? tangentLetters.ends : ""), "O", "M");
    point = point || points[0] || pick(centre, "P");
    if (Math.abs(dist - r) < 1e-9 && !without && !has(s, K.touch)) {
      if (has(s, MORE.moreTangents) || /\btangents\b/i.test(s)) return wrong(T`${point} is ${dist} cm from the centre, the same as the radius, so it lies on the circle and has one tangent.`);
      notes.push(T`${point} is ${dist} cm from the centre, the same as the radius, so it lies on the circle and has one tangent.`);
      return done("tangent-centre", { r, centre, point }, notes);
    }
    /* the letters the question gives to the points of contact, and to a point of the circle on the segment */
    const contacts = paired(s, centre), asked = joins(s).filter(w => !w.includes(centre) && !w.includes(point));
    let ends = contacts && contacts.point === point ? contacts.ends : asked.length === 1 ? asked[0] : "";
    if (centre && ends.includes(centre)) ends = "";
    const join = (ends && asked.some(w => key(w) === key(ends))) || (has(s, Q.join) && has(s, Q.contact)) ? "yes" : "no";
    let via = onSeg;
    for (const x of sentences(f.work)) if (has(x, Q.cut) && has(x, MORE.circle) && new RegExp("(?<![A-Za-z∠])(?:" + centre + point + "|" + point + centre + ")(?![A-Za-z])").test(x)) {
      const found_ = alone(x).filter(c => c !== centre && c !== point);
      if (found_.length === 1) via = found_[0];
    }
    const bonus = sentences(s).some(x => has(x, K.touch) && ([...x.matchAll(new RegExp(MORE.circle.source, "giu"))].length > 1 || has(x, MORE.otherCircle)));
    const extra = bonus ? "yes" : "no";
    return done("tangent-outside", { r, d: dist, centre, point, extra, join, ends, via }, notes);
  }
  /* a tangent at a point on the circle */
  if (has(s, K.inside)) return wrong(T`No tangent can be drawn at a point inside a circle.`);
  if (/from\s+(?:a\s+|the\s+)?(?:external\s+|outside\s+)?point|बाहरी\s+बिंदु|बाह्य\s+बिंदू|बाहेरील\s+बिंदू|बाहर\s+के?\s*बिंदु/i.test(s) && !fromOnCircle(s)) return ask(T`How far is the point from the centre? That distance is missing.`);
  centre = centre || "O";
  if (without) {
    const p = points.find(x => x !== centre) || (chordName ? chordName[0] : pick(centre, "P"));
    const second = chordName && chordName.includes(p) ? [...chordName].find(c => c !== p) : pick(p + centre, "Q");
    const third = pick(p + second + centre, "R");
    return done("tangent-nocentre", { r, chord: chord !== undefined ? chord : Math.round(r * 14) / 10, names: p + second + third, centre: (p + second + third).includes(centre) ? pick(p + second + third, "O", "M") : centre }, notes);
  }
  if (chord !== undefined) return mixed(); // a chord was given: one tangent alone would leave it out
  const p = points[0] || (diaName ? diaName[0] : pick(centre, "P", "M"));
  return done("tangent-centre", { r, centre, point: p }, notes);
}
/* ---------- words for the combined and board questions ---------- */
const AND = "(?:and\\b|&|,|और|तथा|एवं|व(?![\\p{L}\\p{M}])|आणि|અને|এবং|ও(?![\\p{L}\\p{M}])|மற்றும்|మరియు|ಮತ್ತು)";
const Q = {
  pass: words(["pass(?:es|ing)?\\s+(?:through|by)", "through\\s+(?:the\\s+)?(?:points?\\s+)?[A-Z](?![A-Za-z])", "से\\s+(?:हो\\s?कर|गुज[रऱ]|जाने|जाता|जाती)", "मधून\\s+जा", "तून\\s+जा", "માંથી\\s+પસાર", "પસાર\\s+થ", "(?:দিয়ে|মধ্য\\s?দিয়ে)\\s+(?:যা|গ)", "வழியாக", "வழியே", "வழிச்\\s?செல்", "గుండా", "ಮೂಲಕ"]),
  square: words(["\\bsquare\\b", "(?<![\\p{L}\\p{M}])वर्ग(?![\\p{L}\\p{M}])", "चौरस", "ચોરસ", "বর্গক্ষেত্র", "(?<![\\p{L}\\p{M}])বর্গ(?![\\p{L}\\p{M}])", "சதுர", "చతురస్ర", "ಚೌಕ", "(?<![\\p{L}\\p{M}])ವರ್ಗ(?![\\p{L}\\p{M}])"]),
  around: words(["around", "\\babout\\b", "circumscrib\\w*", "चारों\\s+ओर", "के\\s+परिगत", "भोवती", "ફરતે", "આસપાસ", "চারপাশে", "চারদিকে", "சுற்றி", "చుట్టూ", "ಸುತ್ತ"]),
  /* a square drawn inside a circle is a different figure */
  within: words(["inscrib\\w*\\s+(?:a\\s+|the\\s+)?square", "square[^.]{0,30}?inscribed\\s+in", "(?:वृत्त|वर्तुळ|વર્તુળ)\\s*(?:के|च्या|ની)?\\s*अंतर्गत", "square[^.]{0,30}?inside", "वृत्त\\s+के\\s+अंदर", "वर्तुळाच्या\\s+आत", "વર્તુળની\\s+અંદર", "বৃত্তের\\s+(?:ভিতরে|ভেতরে)", "வட்டத்தின்\\s+உள்ளே", "వృత్తం\\s?లోపల", "ವೃತ್ತದ\\s+ಒಳಗ"]),
  meet: words(["\\bmeet(?:s|ing)?\\b", "\\bintersect\\w*", "मिल(?:े|ें|ती|ता|ते|ू|तो|कर)", "प्रतिच्छेद", "काट(?:े|ें|ती|ता|ते)", "मिळ", "छेद", "મળે", "મળતા", "છેદ", "মিলিত", "মিলে", "মেলে", "ছেদ", "சந்தி", "வெட்டு", "కలుస", "కలవ", "ఖండ", "ಸಂಧಿಸ", "ಛೇದಿಸ"]),
  cut: words(["\\bcuts?\\b", "\\bcutting\\b", "\\bintersect\\w*", "\\bmeet(?:s|ing)?\\b", "काट", "प्रतिच्छेद", "छेद", "છેદ", "ছেদ", "কাট", "வெட்ட", "வெட்டு", "ఖండ", "కోస", "ಛೇದಿಸ", "ಕತ್ತರಿಸ"]),
  /* the point is on the far side of the centre */
  away: words(["opposite\\s+(?:side|direction)", "other\\s+side", "away\\s+from", "विपरीत", "दूसरी\\s+(?:ओर|तरफ)", "विरुद्ध", "दुसऱ्या\\s+बाजू", "વિરુદ્ધ", "બીજી\\s+બાજુ", "বিপরীত", "অপর\\s+(?:দিকে|পাশে)", "எதிர்", "மறுபக்க", "ఎదురు", "వ్యతిరేక", "అవతలి", "ವಿರುದ್ಧ", "ಇನ್ನೊಂದು\\s+ಬದಿ", "ಎದುರು"]),
  /* two points on a line through the centre, one on each side */
  apart: words(["opposite\\s+sides?", "either\\s+side", "both\\s+sides", "diameter", "विपरीत", "दोनों\\s+(?:ओर|तरफ)", "व्यास", "विरुद्ध", "दोन्ही\\s+बाजू", "વિરુદ્ધ", "બંને\\s+બાજુ", "વ્યાસ", "বিপরীত", "দুই\\s+(?:দিকে|পাশে)", "ব্যাস", "எதிர்", "இருபுற", "விட்ட", "ఎదురెదురు", "ఇరువైపు", "రెండు\\s+వైపుల", "వ్యాసం", "ವಿರುದ್ಧ", "ಎರಡೂ\\s+ಬದಿ", "ವ್ಯಾಸ"]),
  sameSide: words(["same\\s+side", "एक\\s+ही\\s+ओर", "एकाच\\s+बाजू", "એક\\s+જ\\s+બાજુ", "একই\\s+(?:দিকে|পাশে)", "ஒரே\\s+(?:பக்க|புற)", "ఒకే\\s+వైపు", "ಒಂದೇ\\s+ಬದಿ"]),
  vertices: words(["(?:all|each|every|three|its)\\s+(?:of\\s+(?:the|its)\\s+)?(?:three\\s+)?(?:vertices|vertex|corners?)", "the\\s+vertices(?!\\s+[A-Z](?![A-Za-z]))", "तीनों\\s+शीर्ष", "प्रत्येक\\s+शीर्ष", "शीर्षों\\s+पर", "तिन्ही\\s+शिरोबिंदू", "प्रत्येक\\s+शिरोबिंदू", "ત્રણેય\\s+શિરોબિંદુ", "દરેક\\s+શિરોબિંદુ", "তিনটি\\s+শীর্ষ", "প্রতিটি\\s+শীর্ষ", "மூன்று\\s+(?:உச்சி|முனை)", "ஒவ்வொரு\\s+(?:உச்சி|முனை)", "మూడు\\s+శీర్ష", "ప్రతి\\s+శీర్ష", "ಮೂರು\\s+ಶೃಂಗ", "ಪ್ರತಿ\\s+ಶೃಂಗ"]),
  /* a straight line named by the question; not a tangent */
  line: words(["(?<!tangent\\s)\\b(?:straight\\s+)?line\\b", "(?<!स्पर्श[\\s-]?)(?<![\\p{L}\\p{M}])रेखा(?![\\p{L}\\p{M}])", "(?<!स्पर्श\\s?)(?<![\\p{L}\\p{M}])रेषा", "(?<!સ્પર્શ\\s?)(?<![\\p{L}\\p{M}])રેખા(?![\\p{L}\\p{M}])", "(?<![\\p{L}\\p{M}])রেখা(?![\\p{L}\\p{M}])", "(?<!தொடு\\s?)கோட்?(?:டு|ட்டு|ட்டை|ட்டிலிருந்து|ட்டைத்)\\S*", "(?<!స్పర్శ\\s?)(?<![\\p{L}\\p{M}])రేఖ\\S*", "(?<![\\p{L}\\p{M}])ರೇಖೆ\\S*"]),
  fromCentre: words(["from\\s+(?:the\\s+|its\\s+)?(?:(?:in|circum)[\\s-]?)?cent(?:re|er)", "कें?न?्?द्र\\s+से", "केंद्र\\s+से", "केंद्रापासून", "કેન્દ્રથી", "કેન્દ્ર\\s+થી", "কেন্দ্র\\s+থেকে", "মையத்திலிருந்து", "மையத்திலிருந்து", "కేంద్రం\\s+(?:నుండి|నుంచి)", "ಕೇಂದ್ರದಿಂದ"]),
  join: words(["\\bjoin\\w*", "मिलाइए", "मिलाएँ", "मिलाकर", "जोड़(?!ी)", "जोडा(?![\\p{L}\\p{M}])", "जोडून", "जोडावे", "જોડ(?!ી(?!ને))", "যোগ\\s+কর", "சேர்", "இணைக்", "இணைத்", "இணைப்", "కలప", "కలుప", "కలిప", "ಸೇರಿಸ", "ಜೋಡಿಸ"]),
  contact: words(["points?\\s+of\\s+contact", "contact\\s+points?", "स्पर्श\\s?बिंदु\\S*", "स्पर्शबिंदू\\S*", "સ્પર્શ\\s?બિંદુ\\S*", "স্পর্শ\\s?বিন্দু\\S*", "தொடு\\s?புள்ளி\\S*", "స్పర్శ\\s?బిందువు\\S*", "ಸ್ಪರ್ಶ\\s?ಬಿಂದು\\S*"]),
  onIt: words(["on\\s+(?:the\\s+|this\\s+)?circle", "on\\s+it\\b", "वृत्त\\s+पर", "वर्तुळावर", "વર્તુળ\\s+પર", "বৃত্তের\\s+(?:উপর|ওপর)", "বৃত্তে", "வட்டத்தின்\\s+(?:மீது|மேல்)", "வட்டத்தில்", "వృత్తంపై", "వృత్తం\\s+(?:పై|మీద)", "ವೃತ್ತದ\\s+ಮೇಲೆ", "ವೃತ್ತದಲ್ಲಿ"]),
  upright: words(["perpendicular(?!\\s+bisector)", "[⊥⟂]", "(?<![\\p{L}\\p{M}])लंब(?![\\p{L}\\p{M}])(?!\\s?(?:समद्विभा|दुभा))", "लंबवत", "(?<![\\p{L}\\p{M}])लम्ब(?![\\p{L}\\p{M}])(?!\\s?समद्विभा)", "(?<![\\p{L}\\p{M}])લંબ(?![\\p{L}\\p{M}])(?!\\s?(?:દ્વિભા|દુભા))", "(?<![\\p{L}\\p{M}])লম্ব(?![\\p{L}\\p{M}])(?!\\s?(?:সম)?দ্বিখণ্ড)", "செங்குத்(?!து\\s?இரு)", "(?<![\\p{L}\\p{M}])లంబ(?:ం|ంగా)?(?![\\p{L}\\p{M}])(?!\\s?సమ)", "(?<![\\p{L}\\p{M}])ಲಂಬ(?:ವಾಗಿ|ವಾದ)?(?![\\p{L}\\p{M}])(?!\\s?ದ್ವಿ)"]),
  suitable: words(["suitable", "convenient", "appropriate", "उचित", "योग्य", "યોગ્ય", "উপযুক্ত", "பொருத்தமான", "తగిన", "ಸೂಕ್ತ"]),
  /* further drawing the combined figures never do */
  extra: words(["\\breflect\\w*", "\\brotat\\w*", "\\bshade\\w*", "\\bhatch\\w*", "छायांकित", "रेखांकित", "છાયાંકિત", "ছায়া", "நிழலிட", "ఛాయ", "ಛಾಯೆ"])
};
const CENTRE_ANY = "cent(?:re|er)|कें?न?्?द्र|केंद्र|केन्द्र|કેન્દ્ર|কেন্দ্র|மைய|కేంద్ర|ಕೇಂದ್ರ";
const IN_CENTRE = "in[\\s-]?cent(?:re|er)|अंत[ःः:र्]*\\s?(?:केंद्र|केन्द्र)|અંત[ઃ:ર્]*\\s?કેન્દ્ર|অন্ত[ঃ:র্]*\\s?কেন্দ্র|உள்\\s?(?:வட்ட\\s?)?மைய|అంత(?:ః|ర్|ర)\\s?కేంద్ర|ಅಂತ(?:ಃ|ರ್)\\s?ಕೇಂದ್ರ";
const CIRCUM_CENTRE = "circum[\\s-]?cent(?:re|er)|परि\\s?(?:केंद्र|केन्द्र)|પરિ\\s?કેન્દ્ર|পরি\\s?কেন্দ্র|சுற்று\\s?(?:வட்ட\\s?)?மைய|పరి\\s?కేంద్ర|ಪರಿ\\s?ಕೇಂದ್ರ";

/* the letter given right after, or right before, a word such as "centre" */
function nameBy(s, word) {
  const link = "(?:\\s+(?:of\\s+(?:the\\s+|its\\s+)?(?:(?:in|circum)[\\s-]?)?circle|of\\s+(?:the\\s+)?triangle|as|is|be|=|named|called|at))*";
  const after = s.match(new RegExp("(?:" + word + ")[^\\sA-Z0-9,.।]*" + link + "\\s*[,:]?\\s*(?<![A-Za-z∠])([A-Z])(?![A-Za-z])", "u"));
  const before = s.match(new RegExp("(?<![A-Za-z∠])([A-Z])\\s*(?:ஐ|को|ను|ಅನ್ನು)?\\s+(?:(?:is|as|be)\\s+)?(?:(?:the|its)\\s+)?(?:" + word + ")", "u"));
  return (after || before || [])[1] || null;
}
/* the centre's letter, in any of the languages: "name the circumcentre P", "वृत्त के केंद्र का नाम O" */
const CENTRE_NEAR = new RegExp("(?:" + CENTRE_ANY + ")[^A-Z0-9.।]{0,14}?(?<![A-Za-z∠])([A-Z])(?![A-Za-z])", "u");
const centreName = (s, word) => (word && nameBy(s, word)) || nameBy(s, CENTRE_ANY) || (s.match(CENTRE_NEAR) || [])[1] || null;
const sentences = s => s.split(/[.?!।॥;](?!\d)/);
/* capital letters standing alone are the names of points */
const alone = t => [...t.matchAll(/(?<![A-Za-z∠Δ])[A-Z](?![A-Za-z])/g)]
  .filter(m => !(m[0] === "A" && /^\s+(?:circle|tangent|triangle|line|point|chord|segment|perpendicular|ray|radius|square|pair|second|right|given)\b/i.test(t.slice(m.index + 1))))
  .map(m => m[0]);
const meetPoint = (f, taken) => {
  for (const x of sentences(f.work)) if (has(x, Q.meet)) { const p = [...new Set(alone(x))].filter(c => !taken.includes(c)); if (p.length === 1) return p[0]; }
  return "";
};
/* "tangents PA and PB": the outside point and the two points of contact */
const PAIRED = new RegExp("(?<![A-Za-z∠])([A-Z])([A-Z])\\s*" + AND + "\\s*([A-Z])([A-Z])(?![A-Za-z])", "gu");
function paired(s, centre) {
  for (const x of sentences(s)) {
    if (!has(x, K.tangent) || has(x, K.radius)) continue;
    for (const [, a, b, c, d] of x.matchAll(PAIRED)) {
      const p = a === c || a === d ? a : b === c || b === d ? b : null;
      if (!p) continue;
      const e1 = a === p ? b : a, e2 = c === p ? d : c;
      if (e1 !== e2 && ![p, e1, e2].includes(centre)) return { point: p, ends: e1 + e2 };
    }
  }
  return null;
}
/* the segments a question asks to join */
const segmentsIn = t => { const w = t.match(/[A-Z]+/g) || [], one = w.filter(x => x.length === 1), out = w.filter(x => x.length === 2); for (let i = 0; i + 1 < one.length; i += 2) out.push(one[i] + one[i + 1]); return out; };
function joins(s) {
  const out = [];
  for (const m of s.matchAll(/\b[Jj]oin(?:ing|ed)?\s+((?:(?:the\s+)?(?:points?|seg(?:ment)?s?|line|radius|radii)\s+(?:of\s+contact\s+)?)?(?:(?<![A-Za-z])[A-Z]{1,2}(?![A-Za-z])(?:\s*(?:,|and\b|&)\s*)?)+)/g)) out.push(...segmentsIn(m[1]));
  /* Indian languages put the letters before the verb */
  for (const m of s.matchAll(/((?:(?<![A-Za-z])[A-Z]{1,2}(?![A-Za-z])\s*(?:और|तथा|व|आणि|અને|এবং|ও|மற்றும்|మరియు|ಮತ್ತು|,)?\s*)+)(?:को\s+|ला\s+|ને\s+|কে\s+|ஐ\s+|ను\s+|ಅನ್ನು\s+)?(?:मिलाइए|मिलाएँ|मिलाकर|जोड़(?!ी)|जोडा|जोडून|जोडावे|જોડ(?!ી(?!ને))|যোগ\s+কর|சேர்|இணைக்|இணைத்|இணைப்|కలప|కలుప|కలిప|ಸೇರಿಸ|ಜೋಡಿಸ)/gu)) out.push(...segmentsIn(m[1]));
  return out;
}

/* ---------- the combined and board questions ---------- */
/* the facts a route has drawn are taken out, so that anything left over is noticed */
function consume(f, name) {
  for (const k of [...f.seg.keys()]) if ([...k].every(c => name.includes(c))) f.seg.delete(k);
  for (const v of [...f.ang.keys()]) if (name.includes(v)) f.ang.delete(v);
  delete f.kw.sideList; delete f.kw.hypotenuse;
}
const otherForm = () => no(T`This way of giving the triangle is not supported for this question yet.`);

const RATIO_ASKED = /ratio|अनुपात|गुणोत्तर|ગુણોત્તર|অনুপাত|விகித|నిష్పత్తి|ಅನುಪಾತ/i;
const AREA_ASKED = /\barea|क्षेत्रफल|क्षेत्रफळ|ક્ષેત્રફળ|ক্ষেত্রফল|பரப்பளவு|వైశాల్య|ವಿಸ್ತೀರ್ಣ/i;
/* a diameter, or its far end, asked for from a named point is a further step these figures do not have */
const ACROSS = /(?:other|opposite|far)\s+end|diametrically|antipod|दूसरे\s+सिरे|दुसऱ्या\s+टोका|બીજા\s+છેડે|অপর\s+প্রান্ত|மறுமுனை|రెండవ\s+చివర|ಇನ್ನೊಂದು\s+ತುದಿ/i;
function diameterAsked(s) {
  if (has(s, ACROSS)) return found(s, ACROSS);
  for (const x of sentences(s)) if (has(x, K.diameter) && /(?<![A-Za-z∠Δ])[A-Z]{1,2}(?![A-Za-z])/.test(x.replace(/\b[AI]\s+(?=[a-z])/g, ""))) return found(x, K.diameter);
  return "";
}
function bothCircles(f, s, names, notes) {
  const t = readTriangle(f, s, names, notes);
  if (t.stop) return t.stop;
  if (t.form) return otherForm();
  const { name } = t.values;
  let o = nameBy(s, CIRCUM_CENTRE), i = nameBy(s, IN_CENTRE);
  o = o && !name.includes(o) ? o : spare(name + (i || "I"), "O");
  i = i && !name.includes(i) && i !== o ? i : spare(name + o, "I");
  consume(f, name);
  const ratio = has(s, RATIO_ASKED) && !has(s, AREA_ASKED) ? "yes" : "no";
  return done("both-circles", Object.assign({ names: o + i, ratio }, t.values), notes);
}

function circumTangents(f, s, names, notes) {
  const t = readTriangle(f, s, names, notes);
  if (t.stop) return t.stop;
  if (t.form) return otherForm();
  const { name } = t.values;
  const about = sentences(f.work).filter(x => has(x, K.tangent));
  let at = [...new Set(about.flatMap(alone))].filter(c => name.includes(c));
  if (!at.length && about.some(x => has(x, Q.vertices))) at = [...name];
  if (!at.length) {
    for (const re of [MORE.parallel, MIDDLE]) if (has(s, re)) return no(T`The app cannot draw this part yet: ${found(s, re)}.`);
    return ask(T`Say at which corners the tangents are drawn, for example "tangents at B and C".`);
  }
  const centre = centreName(s, CIRCUM_CENTRE), own = centre && !name.includes(centre) ? centre : "";
  const key_ = at.map(c => name.indexOf(c)).sort().join("");
  const meet = key_.length === 2 ? meetPoint(f, name + (own || "O")) : "";
  consume(f, name);
  return done("circum-tangents", Object.assign({ at: key_, centre: own, meet }, t.values), notes);
}

function incircleTangents(f, s, names, notes) {
  const given = names[0] || "ABC";
  let o = nameBy(s, IN_CENTRE) || nameBy(s, CENTRE_ANY);
  if (o && given.includes(o)) o = null;
  /* the point is given by its distance from the incentre: "OP = 5 cm" */
  const outer = [...f.seg.values()].filter(e => [...e.name].some(c => !given.includes(c)));
  let op, p = null;
  if (outer.length === 1) {
    const e = outer[0];
    if (!o) o = e.name.includes("O") ? "O" : e.name.includes("I") ? "I" : e.name[0];
    if (!e.name.includes(o)) return ask(T`I could not tell what ${e.name} is in this question.`);
    p = [...e.name].find(c => c !== o); op = e.value; f.seg.delete(key(e.name));
  } else if (!outer.length && f.kw.distance !== undefined) { op = f.kw.distance; delete f.kw.distance; }
  else return outer.length ? ask(T`I could not tell what ${outer[1].name} is in this question.`) : mixed();
  const t = readTriangle(f, s, names, notes);
  if (t.stop) return t.stop;
  if (t.form) return otherForm();
  const { name } = t.values;
  o = o || "O";
  const about = sentences(f.work).filter(x => has(x, Q.upright));
  const isSide = w => [...w].every(c => name.includes(c));
  const sides = [...new Set(about.flatMap(x => [...x.matchAll(/(?<![A-Za-z∠Δ])[A-Z]{2}(?![A-Za-z])/g)].map(m => m[0])).filter(isSide).map(key))];
  if (sides.length > 1) return ask(T`To which side is the line through ${o} perpendicular?`);
  const [a, b, c] = name, to = !sides.length || sides[0] === key(b + c) ? "12" : sides[0] === key(a + b) ? "01" : "20";
  if (!p) p = (s.match(/(?:[Pp]oint|बिंदु|बिंदू|બિંદુ|বিন্দু|புள்ளி|బిందువు|ಬಿಂದು)\s+(?<![A-Za-z])([A-Z])(?![A-Za-z])/g) || []).map(m => m.slice(-1)).find(x => x !== o && !name.includes(x)) || spare(name + o, "P");
  const fresh = [...new Set(about.flatMap(alone))].filter(x => x !== o && x !== p && !name.includes(x));
  if (fresh.length > 1) return ask(T`I could not tell what ${fresh[1]} is in this question.`);
  const d = fresh[0] || spare(name + o + p, "D");
  const produced = s.match(/(?<![A-Za-z])([A-Z])([A-Z])\s+(?:is\s+)?(?:produced|extended)/);
  const beyondCentre = produced && produced[1] === d && produced[2] === o;
  const away = has(s, Q.away) || !!beyondCentre;
  if (!about.length) notes.push(T`The question does not say in which direction ${p} lies, so it is taken on the perpendicular from ${o} to ${name[1] + name[2]}.`);
  else if (!away && !(produced && produced[1] === o)) notes.push(T`${p} can be on either side of ${o}. Here it is taken towards ${d}.`);
  consume(f, name);
  return done("incircle-tangents", Object.assign({ to, op, side: away ? "away" : "toward", names: o + d + p }, t.values), notes);
}

/* a circle through A and B that touches line AQ at A */
function circleLine(f, s, notes) {
  const [seg] = f.seg.values(), { name: [x, v, y], value } = f.triple[0];
  const b = [...seg.name].find(c => c !== v), q = x === b ? y : y === b ? x : null;
  if (!seg.name.includes(v) || !q || q === v || q === b) return ask(T`I could not tell what ${"∠" + x + v + y} is in this question.`);
  if (f.kw.radius !== undefined || f.kw.diameter !== undefined) return mixed();
  const touching = sentences(f.work).filter(t => has(t, K.tangent) || has(t, K.touch)).flatMap(t => [...t.matchAll(/(?<![A-Za-z∠])[A-Z]{2}(?![A-Za-z])/g)].map(m => m[0]));
  const wrongLine = touching.find(w => key(w) !== key(seg.name) && key(w) !== key(v + q));
  if (wrongLine) return ask(T`I could not tell what ${wrongLine} is in this question.`);
  let centre = centreName(s);
  if (!centre || [v, b, q].includes(centre)) centre = spare(v + b + q, "O");
  f.seg.clear(); f.ang.clear();
  return done("circle-line", { a: seg.value, angle: value, names: v + b + q, centre }, notes);
}

/* a circle of given radius through point P that touches line AB */
const LINE_NAME = new RegExp("(?:line|रेखा|रेषा|રેખા|রেখা|கோட்\\S*|కోடு|రేఖ\\S*|ರೇಖೆ\\S*)\\s+(?<![A-Za-z])([A-Z]{2})(?![A-Za-z])|(?<![A-Za-z∠])([A-Z]{2})\\s*(?:ஐ\\s+)?(?:line\\b|रेखा|रेषा|રેખા|রেখা|கோட்\\S*|கோடு|రేఖ\\S*|ರೇಖೆ\\S*)", "u");
function circlePointLine(f, s, notes) {
  const r = f.kw.radius !== undefined ? f.kw.radius : f.kw.diameter / 2, h = f.kw.distance;
  if (f.kw.radius === undefined) notes.push(halfNote(f.kw.diameter));
  const named = s.match(LINE_NAME), line = named ? named[1] || named[2] : "AB";
  if (!named && /\bline\s+[a-z]\b/.test(s)) notes.push(T`The line is named ${line} in the figure.`);
  const centre = centreName(s);
  const point = [...new Set(sentences(f.work).filter(x => has(x, Q.pass)).flatMap(alone))].find(c => !line.includes(c) && c !== centre)
    || [...new Set(sentences(f.work).flatMap(alone))].find(c => !line.includes(c) && c !== centre) || spare(line + (centre || "O"), "P");
  delete f.kw.radius; delete f.kw.diameter; delete f.kw.distance;
  return done("circle-point-line", { r, h, line, point, centre: centre && !line.includes(centre) && centre !== point ? centre : spare(line + point, "O", "C") }, notes);
}

/* a square around a circle */
function squareAround(f, s, notes) {
  let r = f.kw.radius !== undefined ? f.kw.radius : f.kw.diameter !== undefined ? f.kw.diameter / 2 : undefined;
  if (r === undefined) {
    if (!has(s, K.any) && !has(s, Q.suitable)) return noRadius(s);
    r = 3; notes.push(T`The question says any circle, so radius ${r} cm is used.`);
  } else if (f.kw.radius === undefined) notes.push(halfNote(f.kw.diameter));
  const four = (s.match(/(?<![A-Za-z])[A-Z]{4}(?![A-Za-z])/) || [])[0], name = four && new Set(four).size === 4 ? four : "PQRS";
  let centre = centreName(s);
  if (!centre || name.includes(centre)) centre = spare(name, "O");
  delete f.kw.radius; delete f.kw.diameter;
  return done("square-around", { r, names: name, centre }, notes);
}

/* a circle drawn on a segment as diameter, with a point on it */
function diameterCircle(f, s, notes) {
  const [seg] = f.seg.values();
  const a = seg ? seg.value : f.kw.diameter;
  if (seg && f.kw.diameter !== undefined && Math.abs(f.kw.diameter - a) > 1e-9) return wrong(T`The question gives two different values for ${seg.name}.`);
  const written = s.match(/(?<![A-Za-z∠])[A-Z]{2}(?![A-Za-z])/), name = seg ? seg.name : written ? written[0] : "AB";
  const angle = (s.match(/∠\s*([A-Z]{3})/) || [])[1];
  let point = angle && !name.includes(angle[1]) && [angle[0], angle[2]].every(c => name.includes(c)) ? angle[1] : null;
  point = point || [...new Set(sentences(f.work).filter(x => has(x, Q.onIt)).flatMap(alone))].find(c => !name.includes(c)) || spare(name, "C");
  f.seg.clear(); delete f.kw.diameter;
  return done("diameter-circle", { a, name, point }, notes);
}

/* a perpendicular at a point of a segment */
function perpAtPoint(f, s, notes) {
  const segs = [...f.seg.values()];
  /* which length is the whole segment and which runs to the point: "AP = 3.5 cm" may be written first */
  const ways = [segs, [segs[1], segs[0]]].map(([whole, part]) => ({ whole, part, shared: [...part.name].filter(c => whole.name.includes(c)), p: [...part.name].find(c => !whole.name.includes(c)) }))
    .filter(w => w.shared.length === 1 && w.p);
  if (!ways.length) return ask(T`I could not tell what ${segs[1].name} is in this question.`);
  const at = sentences(f.work).filter(x => has(x, Q.upright)).flatMap(alone);
  const way = at.length ? ways.find(w => at.includes(w.p)) : ways.find(w => w.part.value < w.whole.value) || ways[0];
  if (!way) return no(T`The app cannot draw this part yet: ${found(s, Q.upright)}.`);
  const { whole, part, shared, p } = way;
  if (part.value > whole.value - 1e-9) return wrong(T`The point must be inside the segment: its distance from one end must be less than the length of the segment.`);
  if (f.collinear) { // "A-P-B": P lies between the ends
    const [u, mid, v] = f.collinear;
    if (mid !== p || key(u + v) !== key(whole.name)) return ask(T`I could not tell what ${f.collinear.join("-")} is in this question.`);
    f.collinear = null;
  }
  f.seg.clear();
  return done("perp-at-point", { a: whole.value, x: shared[0] === whole.name[0] ? part.value : Math.round((whole.value - part.value) * 1000) / 1000, name: whole.name, point: p }, notes);
}

/* ---------- nothing in the question may be left out ---------- */
/* the values each construction takes from the words of a question */
const USES = {
  "tangent-outside": "radius diameter distance", "tangent-centre": "radius diameter distance", "tangent-nocentre": "radius diameter chord",
  "tangent-angle": "radius diameter between", "tangent-ends": "radius diameter chord arc",
  "tri-sss": "sideList hypotenuse", "tri-sas": "sideList hypotenuse", "tri-asa": "sideList hypotenuse", "tri-rhs": "hypotenuse",
  "tri-perimeter": "perimeter", "circumcircle": "sideList hypotenuse", "incircle": "sideList hypotenuse",
  "perp-bisector": "sideList", "divide": "sideList", "divide-equal": "sideList"
};
/* every way out with a figure goes through here: anything found but not drawn stops the figure */
/* further drawing steps that these figures would leave out */
const EXTRA = words(["\\bjoin(?:ing|ed)?\\b", "\\bextend\\w*", "\\bproduc(?:e|ed|ing)\\b", "\\b(?:take|mark|locate|plot|choose|select)\\s+(?:(?:a|an|any|another|one|two|the)\\s+)?(?:\\w+\\s+)?points?\\b", "\\blet\\s+[A-Z]\\s+be\\b", "\\breflect\\w*", "\\brotat\\w*", "\\bshade\\w*",
  "मिलाइए", "मिलाएँ", "जोड़िए", "जोड़ें", "बढ़ाइए", "बढ़ाएँ", "कोई\\s+बिंदु\\s+(?:लीजिए|लें)", "जोडा(?![\\p{L}\\p{M}])", "वाढवा", "बिंदू\\s+घ्या", "જોડો", "લંબાવો", "બિંદુ\\s+લો", "যোগ\\s+করুন", "বর্ধিত\\s+করুন", "বিন্দু\\s+নিন", "சேர்க்க\\S*", "நீட்ட\\S*", "కలపండి", "పొడిగించ\\S*", "ಸೇರಿಸಿ", "ವೃದ್ಧಿಸಿ"]);
const MIDDLE = words(["mid[\\s-]?points?", "मध्य\\s?बिंदु", "मध्य\\s?बिंदू", "મધ્ય\\s?બિંદુ", "মধ্য\\s?বিন্দু", "நடுப்புள்ளி\\S*", "మధ్య\\s?బిందువు", "ಮಧ್ಯ\\s?ಬಿಂದು"]);
const UPRIGHT = /perpendicular(?!\s+bisector)(?!\s+sides?)|[⊥⟂]/gi;
/* "draw a circle …, also draw a circle …" and "… the circle and both tangents" ask for a second circle */
const CIRCLE_ASKED = /\b(?:draw|construct)\s+(?:also\s+)?(?:a|an|another|one\s+more)\s+(?:[a-z]+\s+){0,2}?circle\b/gi;
/* in each language the circle and the two tangents must be joined by "and": "draw two tangents to the circle" is not meant */
const SECOND_CIRCLE = new RegExp(["\\b(?:another|second)\\s+circle\\b",
  "\\bcircle\\s*(?:,\\s*)?(?:and|&)\\s+(?:both|the\\s+two)\\s+(?:the\\s+)?tangents\\b", "\\b(?:both|the\\s+two)\\s+(?:the\\s+)?tangents\\s+and\\s+(?:the\\s+|this\\s+)?(?:original\\s+|given\\s+|first\\s+)?circle\\b",
  "वृत्त\\S*\\s*(?:और|तथा|एवं)\\s*(?:उन\\s+|इन\\s+)?दोनों\\s+स्पर्श", "वर्तुळ\\S*\\s*(?:आणि|व(?![\\p{L}\\p{M}]))\\s*(?:या\\s+)?दोन्ही\\s+स्पर्श", "વર્તુળ\\S*\\s*અને\\s*(?:આ\\s+)?બંને\\s+સ્પર્શ",
  "বৃত্ত\\S*\\s*(?:ও(?![\\p{L}\\p{M}])|এবং)\\s*(?:এই\\s+)?(?:দুটি|উভয়|দুই)\\s+স্পর্শ", "வட்ட\\S*(?:ும்|\\s+மற்றும்)\\s*(?:இரு|இரண்டு)\\s+தொடு",
  "వృత్త\\S*(?:ీ|\\s*,|\\s+మరియు)\\s*(?:రెండు|ఇరు)\\s+స్పర్శ", "ವೃತ್ತ\\S*(?:ೂ|\\s+ಮತ್ತು)\\s*(?:ಎರಡೂ|ಎರಡು)\\s+ಸ್ಪರ್ಶ"].join("|"), "iu");
const circlesAsked = s => Math.max((s.match(CIRCLE_ASKED) || []).length, SECOND_CIRCLE.test(s) ? 2 : 0);
const circlesDrawn = r => r.type === "both-circles" || r.type === "tangent-concentric" || (r.type === "tangent-outside" && r.values.extra === "yes") ? 2 : 1;

/* the single gate every figure passes through */
function finish(result, f, s, notes) {
  const out = checked(result, f, s, notes);
  /* every circle the question asks for must be in the figure: one misread word must not drop one */
  if (out.status === "ok" && circlesAsked(s) > circlesDrawn(out))
    return ask(T`A second circle is asked for, but I could not read how it is to be drawn. Check that sentence and correct any word.`);
  return out;
}

function checked(result, f, s, notes) {
  /* a comparison is not worked out here, so neither a figure nor a verdict of "wrong" can rest on it */
  if ((result.status === "ok" || result.status === "wrong") && has(s, MORE.relative))
    return ask(T`I could not tell what ${found(s, MORE.relative)} is in this question.`);
  if ((result.status === "ok" || result.status === "wrong") && (result.type || "").startsWith("tangent") && has(s, MORE.fromCircle))
    return ask(T`Write the distance of the point from the centre of the circle. The app does not guess it from "${found(s, MORE.fromCircle)}".`);
  if (result.status !== "ok") return result;
  if (COMBINED.includes(result.type)) return finishCombined(result, f, s) || unplaced(result, s) || method(result, s, notes);
  const id = result.type, tangent = id.startsWith("tangent-"), ofTriangle = id === "circumcircle" || id === "incircle";
  const plain = id.startsWith("tri-") || id.startsWith("similar-");
  const number = n => ask(T`I could not tell what the number ${n} means here. Please check the question.`);
  const unclear = what => ask(T`I could not tell what ${what} is in this question.`);
  const cannot = re => no(T`The app cannot draw this part yet: ${found(s, re)}.`);
  if (!tangent && !ofTriangle && has(s, MORE.circle)) return mixed();
  if (!tangent && id !== "divide" && id !== "divide-equal") {
    if (has(s, EXTRA)) return no(T`The app cannot draw this part yet: ${found(s, EXTRA)}.`);
    if (id !== "perp-bisector" && has(s, MIDDLE)) return no(T`The app cannot draw this part yet: ${found(s, MIDDLE)}.`);
  }
  /* a perpendicular asked for on a triangle or an angle is not part of those figures */
  if (!tangent && id !== "perp-bisector" && has(s, UPRIGHT)) return no(T`The app cannot draw this part yet: ${found(s, UPRIGHT)}.`);
  /* "without using the centre" is drawn only for a tangent at a point, or at the ends of a chord */
  const noCentre = tangent && id !== "tangent-nocentre" && !(id === "tangent-ends" && result.values.method === "nocentre") ? close(s, K.without, K.centre) : "";
  if (noCentre) return no(T`The app cannot draw this part yet: ${noCentre}.`);
  /* values */
  if (f.rest.length) return number(f.rest[0]);
  const uses = (USES[id] || "").split(" ");
  if (has(s, K.equilateral)) uses.push("perimeter");
  for (const [k, v] of Object.entries(f.kw)) if (!uses.includes(k)) return number(Array.isArray(v) ? v[0] : v);
  if (f.frac && !id.startsWith("divide") && !id.startsWith("similar-")) return number(`${f.frac.x}${f.frac.sign}${f.frac.y}`);
  if (f.ratios.length && !id.startsWith("divide") && !id.startsWith("similar-")) return unclear(f.ratios[0].a);
  if ((f.sums.length || f.diffs.length) && id !== "tri-sum" && id !== "tri-diff") return unclear((f.sums[0] || f.diffs[0]).a);
  if (f.collinear && id !== "tangent-outside") return unclear(f.collinear.join("-"));
  const segs = [...f.seg.values()], angles = [...f.ang.values()], oneLength = id === "perp-bisector" || id === "divide" || id === "divide-equal";
  if ((tangent || id === "angle-bisector") && segs.length) return unclear(segs[0].name);
  if (oneLength && segs.length + (f.kw.sideList || []).length > 1) return mixed();
  if ((tangent || oneLength) && angles.length) return unclear(angles[0].name);
  if (id === "angle-bisector" && angles.length > 1) return unclear(angles[1].name);
  /* requests */
  const other = s.replace(K.perpBis, " ").replace(K.isosceles, " ").replace(K.equilateral, " ");
  if (has(s, MORE.parallel) && !id.startsWith("divide") && !id.startsWith("similar-")) return cannot(MORE.parallel);
  if (tangent) {
    if (has(s, MORE.mutual) && id !== "tangent-angle") return cannot(MORE.mutual);
    if (has(s, MORE.twoPoints) && id !== "tangent-ends") return cannot(MORE.twoPoints);
    if (has(s, MORE.otherCircle) && !(id === "tangent-outside" && result.values.extra === "yes")) return cannot(MORE.otherCircle);
    if ((id === "tangent-centre" || id === "tangent-nocentre") && has(s, MORE.moreTangents)) return cannot(MORE.moreTangents);
    if (has(other, MORE.perp) && id !== "tangent-angle") return cannot(MORE.perp);
  }
  if (plain && (has(s, K.perpBis) || has(other, K.bisect) || halved(f, s))) return mixed();
  if (plain && id !== "tri-rhs" && has(other, MORE.perp)) return cannot(MORE.perp);
  if (ofTriangle || id === "tri-rhs") { // a perpendicular dropped from a corner is a further request
    const from = s.match(/perpendicular\s+(?:line\s+|segment\s+)?from\s+(?:the\s+)?(?:point\s+|vertex\s+)?([A-Z])(?![A-Za-z])/i);
    if (from && result.values.name.includes(from[1])) return cannot(MORE.perp);
  }
  if (id === "circumcircle" && (has(other, K.bisect) || halved(f, s))) return mixed();
  if (id === "incircle" && has(s, K.perpBis)) return mixed();
  if (oneLength && (/∠/.test(s) || has(other, MORE.perp))) return mixed();
  if (id === "angle-bisector" && has(s, K.perpBis)) return mixed();
  if (has(s, Q.extra)) return cannot(Q.extra);
  return unplaced(result, s) || method(result, s, notes);
}
/* the method asked for */
function method(result, s, notes) {
  if ((has(s, MORE.compassOnly) || (has(s, K.without) && has(s, MORE.protractor))) && C.run(result.type, result.values).scene.els.some(e => e.k === "pro"))
    notes.push(T`This figure uses a protractor for the angle given in degrees.`);
  return result;
}
const COMBINED = ["circum-tangents", "incircle-tangents", "both-circles", "circle-line", "circle-point-line", "square-around", "tangent-two", "diameter-circle", "perp-at-point",
  "tangent-length", "tangent-concentric", "median", "altitude"];
/* a combined figure has taken the facts it draws; anything left means the question asks for more */
function finishCombined(result, f, s) {
  const id = result.type;
  const number = n => ask(T`I could not tell what the number ${n} means here. Please check the question.`);
  const unclear = what => ask(T`I could not tell what ${what} is in this question.`);
  const cannot = re => no(T`The app cannot draw this part yet: ${found(s, re)}.`);
  const across = ["circum-tangents", "incircle-tangents", "both-circles", "circle-point-line", "square-around"].includes(id) ? diameterAsked(s) : "";
  if (across) return no(T`The app cannot draw this part yet: ${across}.`);
  if (f.rest.length) return number(f.rest[0]);
  for (const v of Object.values(f.kw)) return number(Array.isArray(v) ? v[0] : v);
  if (f.frac) return number(`${f.frac.x}${f.frac.sign}${f.frac.y}`);
  if (f.ratios.length) return unclear(f.ratios[0].a);
  if (f.sums.length || f.diffs.length) return unclear((f.sums[0] || f.diffs[0]).a);
  if (f.collinear) return unclear(f.collinear.join("-"));
  if (f.seg.size) return unclear([...f.seg.values()][0].name);
  if (f.ang.size) return unclear([...f.ang.values()][0].name);
  if (has(s, MORE.parallel) && id !== "circle-point-line") return cannot(MORE.parallel);
  if (has(s, K.chord) && id !== "circle-line") return cannot(K.chord);
  if (has(s, MORE.otherCircle) && id !== "both-circles" && id !== "tangent-concentric") return cannot(MORE.otherCircle);
  if (has(s, Q.extra)) return cannot(Q.extra);
  if (has(s, MIDDLE) && !(id === "both-circles" && has(s, K.equilateral)) && !["median", "tangent-length", "tangent-concentric"].includes(id)) return cannot(MIDDLE);
  if (id.startsWith("tangent-") && close(s, K.without, K.centre)) return cannot(K.without);
  if (["tangent-length", "tangent-concentric"].includes(id) && /perpendicular\s+from/i.test(s)) return cannot(MORE.perp);
  if (id === "perp-at-point" && has(s, K.bisect)) return mixed();
  if (result.values.name && ["circum-tangents", "incircle-tangents", "both-circles"].includes(id)) {
    const from = s.match(/perpendicular\s+(?:line\s+|segment\s+)?from\s+(?:the\s+)?(?:point\s+|vertex\s+)?([A-Z])(?![A-Za-z])/i);
    if (from && result.values.name.includes(from[1])) return cannot(MORE.perp);
  }
  return null;
}
/* every point the question names must be in the figure, and every segment it asks to join must be drawn */
const NOT_POINTS = new Set(["SSC", "HSC", "CBSE", "ICSE", "NCERT", "SSS", "SAS", "ASA", "RHS", "AAS", "CM", "MM", "OR"]);
function unplaced(result, s) {
  const els = C.run(result.type, result.values).scene.els;
  /* a point the app uses only for its own work does not answer to a name in the question, unless the question calls it a midpoint */
  const middles = new Set(sentences(s).filter(x => has(x, MIDDLE) || has(x, K.perpBis)).flatMap(alone));
  const own = e => e.st !== "bonus" && e.role !== "temp" && (e.role !== "helper" || middles.has(e.label));
  const at = new Map(els.filter(e => e.k === "pt" && own(e)).map(e => [e.label, e.p]));
  for (const m of s.matchAll(/(?<![A-Za-z])[A-Z]{1,4}(?![A-Za-z])/g)) {
    const word = m[0], after = s.slice(m.index + word.length);
    if (NOT_POINTS.has(word) || ((word === "A" || word === "I") && /^\s+[a-z]{2}/.test(after) && !/^\s+(?:and|as|on|at|is|be|such)\b/.test(after))) continue;
    if (word === "R" && /^\s*[:\/]\s*r\b/.test(after)) continue;
    const missing = [...word].find(c => !at.has(c));
    if (missing) return ask(T`The question names point ${missing}, but this figure has no such point. Check the wording, or pick it under Presets.`);
  }
  const on = (p, l) => { const dx = l.q.x - l.p.x, dy = l.q.y - l.p.y, t = Math.max(0, Math.min(1, ((p.x - l.p.x) * dx + (p.y - l.p.y) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p.x - l.p.x - t * dx, p.y - l.p.y - t * dy) < 1e-6; };
  for (const [a, b] of joins(s)) {
    if (!at.has(a) || !at.has(b)) return ask(T`The question names point ${at.has(a) ? b : a}, but this figure has no such point. Check the wording, or pick it under Presets.`);
    if (!els.some(e => e.k === "line" && e.role !== "temp" && on(at.get(a), e) && on(at.get(b), e))) return no(T`The app cannot draw this part yet: ${a + b}.`);
  }
  return null;
}

/* signs and units that change a number's value: never read the number and drop them */
const UNREAD = /[√π⅓⅔⅕⅖⅗⅘⅙⅚⅐⅛⅜⅝⅞⅑⅒]|\d\s*(?:inch(?:es)?\b|feet\b|foot\b|ft\b|(?:deci|kilo)?-?met(?:re|er)s?\b|इंच|मीटर|मी\.|ઇંચ|મીટર|ইঞ্চি|মিটার|அங்குல\S*|மீட்டர்|అంగుళ\S*|మీటర్\S*|ಇಂಚ\S*|ಮೀಟರ್)/i;
const METRES = /\d\s*m(?![A-Za-z])(?!\s*[:=])/;

/* "radius greater than 1.8 cm and less than 3 cm": the words for a lower and an upper bound */
const N = "(\\d+(?:\\.\\d+)?)", AFTER = list => N + "\\s*cm\\s*(?:" + list.join("|") + ")";
const LOW = "(?:(?:greater|more|bigger|larger)\\s+than\\s+" + N + "(?:\\s*cm)?|" + AFTER(["से\\s+(?:अधिक|ज्यादा|ज़्यादा|बड़ी|बड़ा|बड़े)", "(?:पेक्षा|हून)\\s+(?:जास्त|अधिक|मोठ\\S*)", "(?:કરતાં|થી)\\s+(?:વધુ|વધારે|મોટ\\S*)", "(?:-?এর|র)?\\s*(?:চেয়ে|থেকে)\\s+(?:বেশি|বড়\\S*)", "(?:ஐ\\s*|-?ஐ\\s*)?விட\\s+(?:அதிக\\S*|பெரி\\S*)", "(?:కంటే|కన్నా)\\s+(?:ఎక్కువ\\S*|పెద్ద\\S*)", "(?:ಗಿಂತ|ಕ್ಕಿಂತ)\\s+(?:ಹೆಚ್ಚ\\S*|ದೊಡ್ಡ\\S*)"]) + ")";
const HIGH = "(?:(?:less|smaller)\\s+than\\s+" + N + "(?:\\s*cm)?|" + AFTER(["से\\s+(?:कम|छोट\\S*)", "(?:पेक्षा|हून)\\s+(?:कमी|लहान\\S*)", "(?:કરતાં|થી)\\s+(?:ઓછ\\S*|નાન\\S*)", "(?:-?এর|র)?\\s*(?:চেয়ে|থেকে)\\s+(?:কম|ছোট\\S*)", "(?:ஐ\\s*|-?ஐ\\s*)?விட\\s+(?:குறை\\S*|சிறி\\S*)", "(?:కంటే|కన్నా)\\s+(?:తక్కువ\\S*|చిన్న\\S*)", "(?:ಗಿಂತ|ಕ್ಕಿಂತ)\\s+(?:ಕಡಿಮೆ\\S*|ಚಿಕ್ಕ\\S*|ಸಣ್ಣ\\S*)"]) + ")";
const LINK = "[^\\d.?!।]{0,16}?";
function radiusRange(s) {
  const word = "(?:" + K.radius.source + ")" + LINK;
  const tries = [["(" + word + ")(" + LOW + "(?:" + LINK + HIGH + ")?)", false], ["(" + word + ")(" + HIGH + "(?:" + LINK + LOW + ")?)", true],
    ["(" + word + ")((?:in\\s*)?between\\s+" + N + "(?:\\s*cm)?\\s+and\\s+" + N + "(?:\\s*cm)?)", null]];
  for (const [pattern, highFirst] of tries) {
    const m = new RegExp(pattern, "iu").exec(s);
    if (!m) continue;
    let lo, hi;
    if (highFirst === null) { lo = +m[3]; hi = +m[4]; } else {
      const a = m[3] !== undefined ? +m[3] : m[4] !== undefined ? +m[4] : undefined, b = m[5] !== undefined ? +m[5] : m[6] !== undefined ? +m[6] : undefined;
      [lo, hi] = highFirst ? [b, a] : [a, b];
    }
    return { lo, hi, rest: (s.slice(0, m.index) + m[1].trimEnd() + " " + s.slice(m.index + m[0].length)).replace(/\s+/g, " ") };
  }
  return null;
}
/* a comfortable radius inside the range, sized to the chord when one is given */
function radiusWithin({ lo, hi }, chord) {
  const low = lo === undefined ? 0 : lo, high = hi === undefined ? Infinity : hi, margin = Math.min(0.2, (high - low) / 4);
  const aim = chord ? chord / 1.4 : lo !== undefined && hi !== undefined ? (lo + hi) / 2 : lo !== undefined ? lo + 1 : Math.max(hi - 1, hi / 2);
  const r = Math.min(Math.max(aim, low + margin), high - margin), round = Math.round(r * 10) / 10;
  return round > low && round < high ? round : Math.round(r * 1000) / 1000;
}

/* other ways of saying a construction, tried only when the question is refused as written */
function usual(raw, notes) {
  let s = String(raw || "");
  if (!/Δ|\btriangle\s+[A-Z]{3}\b/.test(s)) s = s.replace(/\ba\s+right[\s-]?angled?\s+triangle\s+(?:whose|in\s+which\s+the)\s+(?:perpendicular\s+sides|sides\s+(?:containing|forming|making)\s+the\s+right\s+angle|legs)\s+(?:are|measure)\s+(\d+(?:\.\d+)?)\s*cm\s+and\s+(\d+(?:\.\d+)?)\s*cm\b\s*,?\s*(?:and\s+)?/i, "ΔABC with AB = $1 cm, ∠B = 90° and BC = $2 cm. ");
  const out = /\ba\s+point\s+(?:which\s+is\s+)?(\d+(?:\.\d+)?)\s*cm\s+outside\s+the\s+circle\b/i.exec(s);
  const radius = /\bradius\s+(?:is\s+|of\s+|=\s*)?(\d+(?:\.\d+)?)\s*cm/i.exec(s), diameter = /\bdiameter\s+(?:is\s+|of\s+|=\s*)?(\d+(?:\.\d+)?)\s*cm/i.exec(s);
  if (out && (radius || diameter)) {
    const r = radius ? +radius[1] : +diameter[1] / 2, d = Math.round((r + +out[1]) * 1000) / 1000;
    s = s.slice(0, out.index) + `a point at a distance of ${d} cm from the centre` + s.slice(out.index + out[0].length);
    notes.push(T`A point ${out[1]} cm outside the circle is ${r} + ${out[1]} = ${d} cm from the centre.`);
  }
  return s;
}
function read(raw) {
  const first = readAs(raw);
  if (first.status !== "ask" && first.status !== "unsupported") return first;
  const notes = [], again = usual(raw, notes);
  if (again === String(raw || "")) return first;
  const second = readAs(again);
  if (second.status !== "ok" && second.status !== "wrong") return first;
  if (notes.length) second.notes = [...notes, ...(second.notes || [])];
  return second;
}
function readAs(raw) {
  const notes = [];
  let s = tidy(raw, notes);
  if (!s) return ask(T`Type or photograph a question first.`);
  if (s.length > 900) return ask(T`This is long. Keep only the one question you want.`);
  /* a square root is set aside as its value; only a tangent length may be one */
  const roots = [];
  s = s.replace(/(\d+(?:\.\d+)?)?√\s*(\d+(?:\.\d+)?)/g, (m, times, inside) => {
    const all = Math.round((times ? times * times : 1) * inside * 1e6) / 1e6, value = Math.round(Math.sqrt(all) * 1e6) / 1e6;
    if (times) notes.push(T`${m} = √${all} is used.`);
    roots.push({ inside: all, value });
    return String(value);
  });
  const odd = s.match(UNREAD) || s.match(METRES);
  if (odd) return ask(T`The app cannot work with "${odd[0].replace(/^\d\s*/, "")}". Write each length as a number in cm or mm, for example 2.5 cm.`);
  const range = radiusRange(s);
  if (range) s = range.rest;
  const f = facts(s, notes);
  f.roots = roots;
  if (range) {
    if (range.lo !== undefined && range.hi !== undefined && !(range.lo < range.hi)) return wrong(T`No radius fits the range in the question.`);
    if (f.kw.radius !== undefined || f.kw.diameter !== undefined) return ask(T`I could not tell what the number ${range.lo !== undefined ? range.lo : range.hi} means here. Please check the question.`);
    const chord = f.kw.chord !== undefined ? f.kw.chord : has(s, K.chord) && f.seg.size === 1 ? [...f.seg.values()][0].value : undefined;
    f.kw.radius = radiusWithin(range, chord);
    notes.push(T`The question lets you choose the radius, so ${f.kw.radius} cm is used.`);
  }
  if (f.clash) return wrong(T`The question gives two different values for ${f.clash}.`);
  if (/(?<![\d.])-\s?\d+(?:\.\d+)?\s*cm/.test(s) && !/[A-Z]\s*-\s*\d/.test(s)) return wrong(T`A length cannot be negative.`);
  const result = route(f, s, notes);
  if (roots.length && !(result.type === "tangent-length" && result.values.by === "root") && (result.status === "ok" || result.status === "wrong" || result.status === "limit"))
    return ask(T`The app can use "√" only for the length of a tangent segment. Write the other lengths as numbers.`);
  /* a request the app has no construction for comes first: without it the reader may call a sound question wrong */
  if (has(s, MORE.never) && (result.status !== "ask" || f.seg.size || /[Δ∠]/.test(s) || has(s, MORE.circle))) return no(T`The app cannot draw this part yet: ${found(s, MORE.never)}.`);
  return finish(result, f, s, notes);
}

/* the one triangle of a question: { values } ready to draw, a special { form }, or { stop } */
function readTriangle(f, s, names, notes) {
  if (names.length > 1) return { stop: ask(T`I see more than one triangle. Keep only one question.`) };
  let name = names[0];
  const equal = has(s, K.equilateral);
  if (!name) {
    const letters = [...new Set([...f.seg.keys(), ...f.ang.keys()].join(""))];
    name = letters.length === 3 ? letters.sort().join("") : "ABC";
    if (letters.length > 3) return { stop: ask(T`Name the triangle, for example ΔABC.`) };
  }
  const [x, y, z] = name, loose = f.kw.sideList || [];
  if (equal) {
    const values = [...f.seg.values()].map(e => e.value).concat(loose);
    if (!values.length && f.kw.perimeter !== undefined) {
      values.push(f.kw.perimeter / 3);
      notes.push(T`All sides are equal, so each side = perimeter ÷ 3 = ${f.kw.perimeter} ÷ 3 = ${Math.round(f.kw.perimeter / 3 * 100) / 100} cm.`);
    }
    if (!values.length) return { stop: ask(T`The length of the side is missing.`) };
    if (values.some(q => Math.abs(q - values[0]) > 1e-9)) return { stop: wrong(T`An equilateral triangle has all sides equal, but the question gives different lengths.`) };
    for (const seg of [x + y, y + z, z + x]) f.seg.set(key(seg), { name: seg, value: values[0] });
  } else if (loose.length === 1 && !f.seg.size && f.kw.hypotenuse !== undefined && has(s, K.right)) {
    /* "hypotenuse 6 cm and one side 4 cm": every choice of letters gives the same triangle */
    if (![...f.ang.values()].some(e => e.value === 90)) { f.ang.set(y, { name: y, value: 90 }); notes.push(T`The question does not say which angle is 90°, so ∠${y} = 90° is used.`); }
    const at = [...f.ang].find(([, e]) => e.value === 90)[0], other = [x, y, z].find(c => c !== at);
    f.seg.set(key(at + other), { name: [at, other].sort().join(""), value: loose[0] });
    delete f.kw.sideList;
  } else if (loose.length === 3 && !f.seg.size) {
    [x + y, y + z, z + x].forEach((seg, i) => f.seg.set(key(seg), { name: seg, value: loose[i] }));
  } else if (loose.length) return { stop: ask(T`Say which side each length belongs to, for example AB = 5 cm.`) };
  if (has(s, K.isosceles) && f.seg.size === 3 && new Set([...f.seg.values()].map(e => e.value)).size === 3) return { stop: wrong(T`An isosceles triangle needs two equal sides, but all three are different.`) };
  if (f.sums.length || f.diffs.length) return { name, form: "sum" };
  if (f.kw.perimeter !== undefined && !equal) return { name, form: "perimeter" };
  /* right angle, hypotenuse and one side */
  if (f.kw.hypotenuse !== undefined) {
    const rightAt = [...f.ang].find(([, e]) => e.value === 90);
    if (!rightAt) return { stop: ask(T`Which angle is the right angle?`) };
    const opp = [x, y, z].filter(c => c !== rightAt[0]).join("");
    f.seg.set(key(opp), { name: opp, value: f.kw.hypotenuse });
  }
  const t = triangleData(f, name, notes);
  return t.stop ? { stop: t.stop, name } : { name, values: t.values };
}

/* "into two equal parts" with no ratio is a bisection */
const halved = (f, s) => !f.ratios.length && !f.frac && has(s, K.halves);

/* "a circle of 4.2 cm" says neither radius nor diameter */
function noRadius(s) {
  const bare = s.match(/circle\s+of\s+(\d+(?:\.\d+)?)\s*cm/i);
  return ask(bare ? T`Is ${bare[1]} cm the radius or the diameter? Write it, for example, radius ${bare[1]} cm.` : T`The radius of the circle is missing.`);
}

/* ---------- a tangent of a stated length, concentric circles, medians and altitudes ---------- */
const nfc = list => words(list.map(x => x.normalize("NFC")));
const INDIC = /[\u0900-\u0D7F]/;
/* wordings that tie a number to the length of a tangent */
const TANGENT_LENGTH = words(["length\\s+of\\s+(?:(?:each|the|a|an|its|both|these|this)\\s+){0,2}(?:of\\s+the\\s+)?(?:two\\s+)?tangents?",
  "tangents?(?:\\s+(?:line\\s+)?segments?)?(?:\\s+[A-Z]{2}(?:\\s+(?:and|&)\\s+[A-Z]{2})?)?\\s*,?\\s*(?:(?:from\\s+(?:an?\\s+)?(?:(?:external|exterior|outside)\\s+)?point\\s+[A-Z]|to\\s+(?:the\\s+|this\\s+)?circle)\\s*,?\\s*)?(?:(?:each\\s+)?(?:of|having|with|whose)\\s+(?:a\\s+|the\\s+)?length|(?:of|measuring)\\s+\\d|length\\s+(?:is|=|be|being|should|will)|(?:is|=)\\s*\\d)",
  "(?:its|their|whose)\\s+length", "\\d\\s*cm\\s+long\\s+tangent", "tangents?[^.?!]{0,50}?such\\s+that\\s+(?:the\\s+)?length"]);
const TWO_TANGENTS = nfc(["\\btangents\\b", "\\bboth\\b", "\\beach\\b", "\\btwo\\s+tangent", "pair\\s+of\\s+tangents?", "दो\\s+स्पर्श", "स्पर्श[\\s-]?रेखा(?:एँ|एं|ओं)", "दोन\\s+स्पर्श", "બે\\s+સ્પર્શ", "સ્પર્શકો", "দুটি\\s+স্পর্শক", "স্পর্শক(?:দ্বয়|গুলি|গুলো)",
  "தொடு\\s?கோடுகள", "(?:இரு|இரண்டு)\\s+தொடு", "స్పర్శ\\s?రేఖలు", "రెండు\\s+స్పర్శ", "ಸ್ಪರ್ಶಕಗಳ", "ಎರಡು\\s+ಸ್ಪರ್ಶ"]);
const TANGENT_AT = /tangents?\s+(?:to\s+[^.]{0,30}?\s+)?at\s+(?:the\s+|a\s+)?(?:points?\s+)?[A-Z](?![A-Za-z])/;

function tangentSegment(f, s, centre, r) {
  if (f.kw.distance !== undefined || f.kw.chord !== undefined || f.kw.arc !== undefined || f.kw.between !== undefined || f.kw.perimeter !== undefined
    || f.ang.size || f.ratios.length || f.frac || f.sums.length || f.diffs.length || f.collinear || TANGENT_AT.test(s)) return null;
  const c = centre || "O", all = [...f.seg.values()], segs = all.filter(e => !e.name.includes(c)), loose = f.kw.sideList || [];
  if (segs.length !== all.length || segs.length > 2 || loose.length > 1) return null;
  const values = segs.map(e => e.value).concat(loose);
  if (!values.length || values.some(x => Math.abs(x - values[0]) > 1e-9)) return null;
  const length = values[0];
  const parts = sentences(s).filter(x => has(x, K.tangent));
  const mentions = x => segs.some(e => x.includes(e.name)) || (x.match(/\d+(?:\.\d+)?/g) || []).some(n => Math.abs(+n - length) < 1e-9);
  const written = [...s.matchAll(/tangents?(?:\s+(?:line\s+)?segments?)?\s+([A-Z]{2})(?![A-Za-z])(?:\s*(?:and|&|,)\s*([A-Z]{2})(?![A-Za-z]))?/g)].flatMap(m => [m[1], m[2]]).filter(w => w && !w.includes(c));
  const linked = parts.some(x => mentions(x) && (has(x, TANGENT_LENGTH) || (INDIC.test(x) && has(x, K.side))))
    || segs.some(e => written.some(w => key(w) === key(e.name)));
  if (!linked) return null;
  /* anything the question joins must belong to this figure */
  const named = [...new Map(segs.map(e => e.name).concat(written).map(w => [key(w), w])).values()].sort((a, b) => s.indexOf(a) - s.indexOf(b));
  if (named.length > 2) return mixed();
  const paired_ = paired(s, c), two = named.length === 2 || (paired_ !== null) || has(s, TWO_TANGENTS);
  let point, ends = "";
  if (paired_) { point = paired_.point; ends = paired_.ends; }
  else if (named.length === 2) {
    point = [...named[0]].find(x => named[1].includes(x));
    if (!point) return ask(T`I could not tell what ${named[1]} is in this question.`);
    ends = named.map(w => [...w].find(x => x !== point)).join("");
  } else if (named.length === 1) {
    const [x, y] = named[0];
    const outside = (s.match(/from\s+(?:an?\s+|the\s+)?(?:(?:external|exterior|outside)\s+)?point\s+([A-Z])(?![A-Za-z])/i) || s.match(/(?:external|exterior|outside)\s+point\s+([A-Z])(?![A-Za-z])/i) || [])[1];
    point = outside && named[0].includes(outside) ? outside : named[0].includes("P") ? "P" : x;
    ends = point === x ? y : x;
    if (two) ends += spare(point + ends + c, "B", "A", "C");
  } else {
    const said = (s.match(/(?:[Pp]oint|बिंदु|बिंदू|બિંદુ|বিন্দু|புள்ளி|బిందువు|ಬಿಂದು)\s+([A-Z])(?![A-Za-z])/) || s.match(/(?<![A-Za-z])([A-Z])\s*(?:बिंदू|बिंदु)?\s*(?:से|पासून|मधून|थी|થી|থেকে|இலிருந்து|నుండి|నుంచి|ದಿಂದ)/) || [])[1];
    point = said && said !== c ? said : spare(c, "P");
  }
  if (point === c) return null;
  const root = (f.roots || []).find(q => Math.abs(q.value - length) < 1e-9);
  f.seg.clear(); delete f.kw.sideList; delete f.kw.radius; delete f.kw.diameter;
  return done("tangent-length", Object.assign({ r, two: two ? "yes" : "no", centre: c, point, ends }, root ? { by: "root", n: root.inside } : { by: "number", l: length }), f.notes);
}

const CONCENTRIC = nfc(["concentric", "(?:same|common)\\s+cent(?:re|er)", "circles\\s+(?:of|with|having)\\s+radii(?:[^.?]|\\.(?=\\d)){0,30}?(?:with|having)\\s+(?:the\\s+)?cent(?:re|er)\\s+[A-Z](?![A-Za-z])", "संकें?न?्?द्री\\S*", "समकेंद्री\\S*", "एककेंद्री\\S*", "સમકેન્દ્રી\\S*", "એકકેન્દ્રી\\S*", "সমকেন্দ্রিক\\S*", "এককেন্দ্রীয়\\S*", "பொதுமைய\\S*", "ஒரே\\s+மைய\\S*", "ఏకకేంద్ర\\S*", "ಏಕಕೇಂದ್ರ\\S*"]);
const BIGGER = "(?:larger|bigger|outer|greater|big|large)", SMALLER = "(?:smaller|inner|small)";
const BIGGER_INDIC = nfc(["बड़े\\s+वृत्त", "बाह(?:री|्य)\\s+वृत्त", "मोठ्या\\s+वर्तुळ", "बाहेरील\\s+वर्तुळ", "મોટા\\s+વર્તુળ", "બહારના\\s+વર્તુળ", "বড়\\s+বৃত্ত", "বাইরের\\s+বৃত্ত", "பெரிய\\s+வட்ட", "வெளி\\s?வட்ட", "పెద్ద\\s+వృత్త", "బయటి\\s+వృత్త", "ದೊಡ್ಡ\\s+ವೃತ್ತ", "ಹೊರ\\s+ವೃತ್ತ"]);
function concentric(f, s, notes) {
  const cannot = re => no(T`The app cannot draw this part yet: ${found(s, re)}.`);
  if ((f.roots || []).length) return null;
  if (has(s, K.chord)) return cannot(K.chord);
  if (/∠|°/.test(s)) return ask(T`I could not tell what the number ${(s.match(/\d+(?:\.\d+)?°/) || ["∠"])[0]} means here. Please check the question.`);
  if (f.seg.size) return ask(T`I could not tell what ${[...f.seg.values()][0].name} is in this question.`);
  const plain = s.replace(/(?<![\d.])[12]\s*(?=(?:concentric\s+)?(?:circles?|tangents?|स्पर्श|वृत्त))/gi, " ");
  const numbers = [...new Set((plain.match(/\d+(?:\.\d+)?/g) || []).map(Number))];
  if (numbers.length !== 2) return ask(numbers.length < 2 ? T`The radius of the circle is missing.` : T`I could not tell what the number ${numbers[2]} means here. Please check the question.`);
  const radius = has(s, K.radius), diameter = has(s, K.diameter);
  if (radius === diameter) return ask(T`Say whether the two numbers are radii or diameters.`);
  const half = diameter ? 2 : 1, r = Math.min(...numbers) / half, big = Math.max(...numbers) / half, shown = String(Math.max(...numbers)).replace(".", "\\.");
  if (new RegExp("(?:point|from|on)[^.]{0,30}?" + SMALLER + "\\s+(?:circle|one)", "i").test(s) && !new RegExp("(?:from|on)\\s+(?:a\\s+point\\s+(?:[A-Z]\\s+)?on\\s+)?(?:the\\s+)?" + BIGGER, "i").test(s)) return no(T`The app cannot draw this part yet: ${found(s, new RegExp(SMALLER + "\\s+(?:circle|one)", "i"))}.`);
  const fromBig = new RegExp(BIGGER + "\\s+(?:circle|one)", "i").test(s) || has(s, BIGGER_INDIC)
    || new RegExp("point[^.]{0,30}?circle\\s+(?:with|of|having)\\s+(?:the\\s+)?(?:radius|diameter)\\s+" + shown, "i").test(s);
  if (!fromBig) return ask(T`Say from which point the tangent is drawn, for example "from a point on the bigger circle".`);
  const c = centreName(s) || "O";
  const written = (s.match(/tangents?(?:\s+(?:line\s+)?segments?)?\s+([A-Z]{2})(?![A-Za-z])/) || [])[1];
  const said = (s.match(/(?:[Pp]oint|बिंदु|बिंदू|બિંદુ|বিন্দু|புள்ளி|బిందువు|ಬಿಂದು)\s+([A-Z])(?![A-Za-z])/) || [])[1];
  const point = said && said !== c ? said : written ? written[0] : spare(c, "A");
  const pair = paired(s, c), ends = pair && pair.point === point ? pair.ends : written && written.includes(point) ? [...written].find(x => x !== point) : "";
  const two = !!pair || has(s, TWO_TANGENTS);
  f.seg.clear(); f.kw = {}; f.rest = []; f.frac = null; f.ratios = []; f.triple = [];
  return done("tangent-concentric", { r, big, two: two ? "yes" : "no", centre: c, point, ends: !ends ? "" : two && ends.length === 1 ? ends + spare(point + ends + c, "C", "B") : ends }, notes);
}

const MEDIAN = nfc(["\\bmedians?\\b", "\\bcentroid\\b", "माध्यिका\\S*", "गुरुत्व\\s?(?:केन्?द्र|मध्य)\\S*", "केन्द्रक", "मध्यगा\\S*", "મધ્યગા\\S*", "મધ્યકેન્દ્ર\\S*", "মধ্যমা\\S*", "ভরকেন্দ্র\\S*", "நடுக்கோ\\S*", "நடுக்கோட்டு\\S*", "మధ్యగత\\S*", "గురుత్వ\\S*", "ಮಧ್ಯರೇಖ\\S*", "ಗುರುತ್ವ\\S*"]);
const ALTITUDE = nfc(["\\baltitudes?\\b", "\\bortho[\\s-]?cent(?:re|er)\\b", "शीर्षल(?:ंब|म्ब)\\S*", "शिरोल(?:ंब|म्ब)\\S*", "लंब\\s?(?:केन्?द्र|संपात)\\S*", "વેધ(?![\\p{L}\\p{M}])", "વેધો\\S*", "લંબકેન્દ્ર\\S*", "লম্ববিন্দু\\S*", "উচ্চতা", "குத்துயர\\S*", "செங்கோட்டு\\s?மைய\\S*", "ఉన్నతి\\S*", "ఉన్నతు\\S*", "లంబ\\s?కేంద్ర\\S*", "ಎತ್ತರ\\S*", "ಲಂಬಕೇಂದ್ರ\\S*"]);
const CENTROID = nfc(["\\bcentroid\\b", "\\bortho[\\s-]?cent(?:re|er)\\b", "गुरुत्व", "केन्द्रक", "लंब\\s?(?:केन्?द्र|संपात)", "મધ્યકેન્દ્ર", "લંબકેન્દ્ર", "ভরকেন্দ্র", "লম্ববিন্দু", "நடுக்கோட்டு\\s?மைய", "செங்கோட்டு\\s?மைய", "గురుత్వ", "లంబ\\s?కేంద్ర", "ಗುರುತ್ವ", "ಲಂಬಕೇಂದ್ರ"]);
const EVERY = nfc(["\\b(?:all|three)\\b[^.,;]{0,20}?\\b(?:medians?|altitudes?)\\b", "\\b(?:medians|altitudes)\\b[^.,;]{0,20}?\\ball\\b", "सभी", "तीनों", "तीनो", "सर्व", "तिन्ही", "ત્રણેય", "ત્રણે", "બધી", "সব", "তিনটি", "மூன்று", "எல்லா", "அனைத்து", "మూడు", "అన్ని", "ಮೂರು", "ಮೂರೂ", "ಎಲ್ಲಾ"]);
const PERP_DROPPED = /perpendicular\s+(?:segment\s+|seg\s+|line\s+)?(?:from|through)\s+(?:the\s+)?(?:vertex\s+|point\s+)?([A-Z])\s+(?:to|on|upon)\s+(?:the\s+)?(?:side\s+|seg\s+|line\s+|segment\s+)?([A-Z]{2})(?![A-Za-z])/i;
/* one corner or several: "from B", "from A and B", "A, B நின்று". Every one of them must be drawn. */
const ALSO = "(?:\\s*(?:,\\s*(?:and\\s+)?|&|\\band\\b|और|तथा|एवं|आणि|व(?![\\p{L}\\p{M}])|અને|તથા|ও|এবং|மற்றும்|మరియు|ಮತ್ತು)\\s*(?:(?:from\\s+)?(?:(?:the\\s+)?(?:vertex|point|angle)\\s+)?)?[A-Z](?![A-Za-z]))*";
const CORNERS = "[A-Z](?![A-Za-z])" + ALSO;
const FROM_CORNER = [
  new RegExp("(?:\\b[Ff]rom|\\b[Tt]hrough)\\s+(?:the\\s+)?(?:(?:vertex|vertices|point|points|angle|angles)\\s+)?(" + CORNERS + ")", "gu"),
  new RegExp("(?<![A-Za-z])(" + CORNERS + ")\\s*(?:से|पासून|मधून|थी|થી|માંથી|থেকে|இலிருந்து|யிலிருந்து|நிலிருந்து|నుండి|నుంచి|ನಿಂದ|ದಿಂದ|ಇಂದ|ಯಿಂದ)", "gu")];
/* is this a question about the medians or altitudes of a triangle? "perpendicular from A to BC" is an altitude too */
const cevianAsked = (s, names) => has(s, MEDIAN) || has(s, ALTITUDE) || names.some(n => { const m = s.match(PERP_DROPPED); return !!m && n.includes(m[1]) && [...m[2]].every(c => n.includes(c)) && !m[2].includes(m[1]); });
function cevians(f, s, names, notes) {
  const median = has(s, MEDIAN), altitude = has(s, ALTITUDE) || (!median && PERP_DROPPED.test(s));
  if (median && altitude) return mixed();
  const id = median ? "median" : "altitude", word = median ? MEDIAN : ALTITUDE;
  if (has(s, K.tangent) || has(s, K.circum) || has(s, K.incircle) || has(s, MORE.circle) || has(s, K.similar)) return mixed();
  if (/∠[^.]{0,20}bisector|bisector[^.]{0,20}∠|angle\s+bisector|\bbisect\w*\s+(?:the\s+)?∠/i.test(s) || (has(s, K.perpBis) && !has(s, MIDDLE) && !(median && /mid[\s-]?point/i.test(s)))) return mixed();
  const written = names[0];
  if (written && [...f.seg.keys()].some(k => [...k].some(c => !written.includes(c)))) return no(T`The app cannot draw a triangle from a given median or altitude yet.`);
  /* the sentences that speak of the median or altitude; their lengths have already been blanked */
  const about = sentences(f.work).filter(x => has(x, word) || (altitude && PERP_DROPPED.test(x)));
  const t = readTriangle(f, s, names, notes);
  if (t.stop) return t.stop;
  if (t.form) return otherForm();
  const { name } = t.values, at = c => name.indexOf(c);
  const corner = C.rightAt(t.values);
  if (has(s, K.right) && corner === undefined) return wrong(T`These measurements do not make a right angle, although the question says the triangle is right angled.`);
  let picked = [], feet = [];
  const add = (i, foot) => { if (!picked.includes(i)) { picked.push(i); feet.push(foot || ""); } };
  const two = about.flatMap(x => x.match(/(?<![A-Za-z∠Δ])[A-Z]{2}(?![A-Za-z])/g) || []);
  for (const w of two) { const inside = [...w].filter(c => name.includes(c)); if (inside.length === 1) add(at(inside[0]), [...w].find(c => c !== inside[0])); }
  if (!picked.length) for (const x of about) {
    for (const re of FROM_CORNER) for (const m of x.matchAll(re)) for (const c of m[1].match(/[A-Z]/g)) if (name.includes(c)) add(at(c));
    const dropped = altitude && x.match(PERP_DROPPED);
    if (dropped && name.includes(dropped[1])) add(at(dropped[1]));
  }
  if (!picked.length) for (const w of two) if ([...w].every(c => name.includes(c))) add([0, 1, 2].find(i => !w.includes(name[i])));
  if (!picked.length && about.some(x => has(x, K.hypotenuse))) {
    if (corner === undefined || corner === null) return ask(T`Which angle is the right angle?`);
    add(corner);
  }
  const every = has(s, CENTROID) || about.some(x => has(x, EVERY) || (!picked.length && !has(x, K.hypotenuse) && /\b(?:medians|altitudes)\b/i.test(x)));
  if (every) for (let i = 0; i < 3; i++) add(i);
  /* a corner that is named beside the median or altitude but would not be drawn means the sentence was not understood */
  const alone = about.flatMap(x => x.replace(/^\s*A\s+(?=[a-z])/, "").match(/(?<![A-Za-z∠Δ∆△])[A-Z](?![A-Za-z])/g) || []);
  if (!picked.length || alone.some(c => name.includes(c) && !picked.includes(at(c)))) return ask(T`Say from which corner it is drawn, for example "median AD" or "altitude from A".`);
  const order = [...picked.keys()].sort((a, b) => picked[a] - picked[b]);
  const from = order.map(k => picked[k]).join(""), own = order.map(k => feet[k]);
  const given = own.every(c => c) ? own.join("") : "";
  const meet = every ? (s.match(/(?:centroid|ortho[\s-]?cent(?:re|er))\s+(?:as\s+|is\s+|be\s+|by\s+|=\s*)?([A-Z])(?![A-Za-z])/i) || s.match(/(?<![A-Za-z])([A-Z])\s+(?:is\s+|be\s+|as\s+)?(?:the\s+)?(?:centroid|ortho[\s-]?cent(?:re|er))/i) || [])[1] : "";
  consume(f, name);
  return done(id, Object.assign({ from, feet: new Set(given).size === given.length ? given : "", meet: meet && !name.includes(meet) ? meet : "" }, t.values), notes);
}

/* which construction the question is about */
function route(f, s, notes) {
  const names = [...new Set([...s.matchAll(/Δ\s*([A-Z]{3})(?![A-Za-z])/g)].map(m => m[1]))].filter(n => new Set(n).size === 3);
  const circum = has(s, K.circum), inc = has(s, K.incircle);
  if (has(s, CONCENTRIC) && has(s, K.tangent) && !circum && !inc) { const two = concentric(f, s, notes); if (two) return two; }
  if (cevianAsked(s, names)) return cevians(f, s, names, notes);
  const tri = s.includes("Δ") || /triangle|त्रिभुज|त्रिकोण|ત્રિકોણ|ত্রিভুজ|முக்கோண|త్రిభుజ|ತ್ರಿಭುಜ/i.test(s);
  const tan = has(s, K.tangent), touches = tan || has(s, K.touch);
  if (!tri && has(s, Q.square) && has(s, MORE.circle) && (touches || has(s, Q.around)) && !has(s, Q.within) && !f.seg.size && !f.kw.sideList) return squareAround(f, s, notes);
  if (/quadrilateral|parallelogram|rectangle|square\b|rhombus|trapezium|चतुर्भुज|चौकोन|આયત|ચોરસ/i.test(s)) return no(T`Quadrilaterals are not supported yet.`);
  if (!tri && !circum && !inc && touches && has(s, Q.pass)) {
    if (f.triple.length === 1 && f.seg.size === 1) return circleLine(f, s, notes);
    if ((f.kw.radius !== undefined || f.kw.diameter !== undefined) && f.kw.distance !== undefined && !f.triple.length && !f.seg.size
      && (LINE_NAME.test(s) || /\bline\s+[a-z]\b/.test(s)) && !has(s, Q.fromCentre)) return circlePointLine(f, s, notes);
  }
  if (circum && inc) return tan ? mixed() : bothCircles(f, s, names, notes);
  if (circum && tan) return circumTangents(f, s, names, notes);
  if (inc && tan) return incircleTangents(f, s, names, notes);
  if (!circum && !inc && !tri && !tan) {
    const onDiameter = has(s, K.diameter) && has(s, MORE.circle) && !has(s, K.radius) && !f.ang.size && (has(s, Q.onIt) || /∠\s*[A-Z]{3}/.test(s))
      && (f.seg.size === 1 || (!f.seg.size && f.kw.diameter !== undefined));
    if (onDiameter) return diameterCircle(f, s, notes);
    if (has(s, Q.upright) && f.seg.size === 2 && !f.ang.size) return perpAtPoint(f, s, notes);
  }

  if (tan) return tangents(f, s, notes);
  if (has(s, K.similar) && (tri || names.length)) return circum || inc ? mixed() : similar(f, s, names, notes);

  if (tri || circum || inc || f.sums.length || f.diffs.length) {
    const id = circum ? "circumcircle" : inc ? "incircle" : null, t = readTriangle(f, s, names, notes);
    if (t.stop) return t.stop;
    const name = t.name, [x, y, z] = name, equal = has(s, K.equilateral);
    if (t.form === "sum") {
      const q = f.sums[0] || f.diffs[0], apex = [...q.a].find(c => q.b.includes(c));
      if (f.sums.length + f.diffs.length > 1 || !apex) return ask(T`Check the sum or difference of the sides.`);
      const u = [...q.a].find(c => c !== apex), w = [...q.b].find(c => c !== apex), base = f.seg.get(key(u + w));
      if (!base || f.ang.size !== 1) return ask(T`This needs the base, one base angle, and the sum or difference of the other two sides.`);
      const [v, angle] = [...f.ang][0];
      if (v === apex) return no(T`Here the angle is not on the base. That case is not supported.`);
      const other = v === u ? w : u, n = apex + v + other;
      if (f.seg.size > 1) return ask(T`The question gives more values than needed. Please check it.`);
      const made = f.sums.length ? done("tri-sum", { name: n, a: base.value, angB: angle.value, s: q.value }, notes)
        : done("tri-diff", { name: n, a: base.value, angB: angle.value, k: q.value, which: v === u ? "first" : "second" }, notes);
      return id && made.status === "ok" ? mixed() : made;
    }
    if (t.form === "perimeter" && !equal) {
      if (f.ang.size !== 2 || f.seg.size) return ask(T`A perimeter question needs the perimeter and two base angles.`);
      if (f.threeSides && ![...f.threeSides].every(c => name.includes(c))) return ask(T`I could not tell what ${f.threeSides} is in this question.`);
      const at = [x, y, z].filter(c => f.ang.has(c));
      if (at.length !== 2) return wrong(T`Check the angle letters: they are not corners of Δ${name}.`);
      const apex = [x, y, z].find(c => !at.includes(c)), [p, q] = apex === y ? [at[1], at[0]] : at;
      const made = done("tri-perimeter", { name: apex + p + q, p: f.kw.perimeter, angB: f.ang.get(p).value, angC: f.ang.get(q).value }, notes);
      return id && made.status === "ok" ? mixed() : made;
    }
    const mode = t.values.mode, centre = id && centreName(s, circum ? CIRCUM_CENTRE : IN_CENTRE);
    if (centre && !name.includes(centre)) t.values.centre = centre;
    return done(id || "tri-" + mode, t.values, notes);
  }

  const seg = [...f.seg.values()][0], bisects = has(s, K.bisect) || halved(f, s);
  if (has(s, K.perpBis)) {
    const length = seg ? seg.value : (f.kw.sideList || [])[0];
    if (length === undefined) return ask(T`The length of the segment is missing.`);
    return done("perp-bisector", { a: length, name: seg ? seg.name : "AB" }, notes);
  }
  if (bisects && f.ang.size === 1) {
    const [v, e] = [...f.ang][0], full = (s.match(/∠\s*([A-Z]{3})/) || [])[1];
    return done("angle-bisector", { angle: e.value, name: full || spare(v, "A") + v + spare(v + "A", "C") }, notes);
  }
  if (bisects && f.rest.length === 1 && /°/.test(f.rest[0])) return done("angle-bisector", { angle: parseFloat(f.rest.pop()) }, notes);
  if (has(s, K.divide) && (f.frac || f.ratios.length || !bisects)) return division(f, s, seg, notes);
  if (bisects && seg && !f.ang.size) return done("perp-bisector", { a: seg.value, name: seg.name }, notes);
  if (seg && f.seg.size === 1 && f.ratios.length === 1 && !f.ang.size && !f.frac) return division(f, s, seg, notes); // "AC : CB = 3 : 2"
  return ask(T`I could not tell which construction this is. Check the wording, or pick it under Presets.`);
}

const api = { read, tidy, facts };
if (node) module.exports = api; else g.Reader = api;
})(this);
