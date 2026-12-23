/* Reads a construction question, in English or an Indian language, and finds its type and values.
   It never invents a number: every number in the question must be used, or it says it is unsure. */
(function (g) {
"use strict";
const node = typeof module === "object" && module.exports;
const I = node ? require("./i18n.js") : g.I18N, C = node ? require("./constructions.js") : g.Constructions;
const T = I.T;

/* ---------- words to look for, in each language ---------- */
const words = list => new RegExp(list.join("|"), "giu");
const K = {
  circum: words(["circum[\\s-]?(?:circle|scrib\\w*|cent(?:re|er)|radius)", "(?<=Δ\\s?[A-Z]{3}[^.]{0,40})inscribed\\s+(?:in|inside|within)\\s+(?:a\\s+|the\\s+)?circle", "triangle[^.]{0,40}?inscribed\\s+(?:in|inside|within)\\s+(?:a\\s+|the\\s+)?circle", "circle\\s+(?:which\\s+|that\\s+)?(?:passes|passing)\\s+through\\s+(?:all\\s+)?(?:the\\s+)?(?:three\\s+)?(?:vertices|corners)", "परिवृत्त", "परिगत\\s?वृत्त", "परिवर्तुळ", "પરિવૃત્ત", "পরিবৃত্ত", "சுற்று\\s?வட்ட\\S*", "పరివృత్త", "ಪರಿವೃತ್ತ"]),
  incircle: words(["in[\\s-]?circle", "in-?cent(?:re|er)", "inradius", "inscrib\\w*\\b(?!\\s+angle)(?!\\s+(?:in|inside|within)\\s+(?:a\\s+|the\\s+)?circle)", "circle\\s+(?:which\\s+|that\\s+)?touch(?:es|ing)\\s+(?:all\\s+)?(?:the\\s+)?(?:three\\s+)?sides", "अंत[र्ः:]+\\s?वृत्त", "अन्तर्वृत्त", "अंतर्गत\\s?वृत्त", "अंतर्वर्तुळ", "અંત[ર્ઃ:]+\\s?વૃત્ત", "অন্তর্বৃত্ত", "(?:உள்|அக)\\s?வட்ட\\S*", "అంత(?:ర|ర్|ః)\\s?వృత్త", "ಅಂತ(?:ರ್|ಃ)\\s?ವೃತ್ತ"]),
  isosceles: words(["isosceles", "समद्विबाहु", "समद्विभुज", "સમદ્વિબાજુ", "সমদ্বিবাহু", "இரு\\s?சமபக்க", "సమద్విబాహు", "ಸಮದ್ವಿಬಾಹು"]),
  equilateral: words(["equilateral", "समबाहु", "समभुज", "સમબાજુ", "সমবাহু", "சமபக்க", "సమబాహు", "ಸಮಬಾಹು"]),
  perpBis: words(["perpendicular\\s+bisector", "ल(?:ं|म्)ब\\s?समद्विभाज\\S*", "लंब\\s?दुभाज\\S*", "લંબ\\s?(?:દ્વિભાજક|દુભાજક)", "লম্ব\\s?(?:সম)?দ্বিখণ্ডক", "(?:மையக்|செங்)\\s?குத்து\\S*\\s?(?:இரு\\s?சம\\S*)?", "లంబ\\s?సమద్విఖండ\\S*", "ಲಂಬಾರ್ಧಕ", "ಲಂಬ\\s?ದ್ವಿಭಾಜಕ"]),
  tangent: words(["tangents?", "स्पर्श[\\s-]?रेखा\\S*", "स्पर्श\\s?रेषा\\S*", "स्पर्शिका\\S*", "સ્પર્શક\\S*", "স্পর্শক\\S*", "தொடு\\s?கோ\\S*", "స్పర్శ\\s?రేఖ\\S*", "ಸ್ಪರ್ಶಕ\\S*"]),
  touch: words(["touch\\w*", "स्पर्श\\s?कर\\S*", "સ્પર્શ\\s?(?:કર|તું|તા)\\S*", "স্পর্শ\\s?কর\\S*", "தொட்டு\\S*", "தொடும்", "తాక\\S+", "స్పృశ\\S*", "ಸ್ಪರ್ಶಿಸು\\S*"]),
  radius: words(["radius", "radii", "त्रिज्या", "त्रिज्ये\\S*", "ત્રિજ્યા\\S*", "ব্যাসার্ধ\\S*", "ஆர(?:ம|த்)\\S*", "వ్యాసార(?:్ధ|్థ)\\S*", "ತ್ರಿಜ್ಯ\\S*"]),
  diameter: words(["diameter", "व्यास(?!ार)", "વ્યાસ(?!ાર)", "ব্যাস(?!ার)", "விட்ட\\S*", "వ్యాసం|వ్యాసము", "ವ್ಯಾಸ(?!ಾರ)"]),
  without: words(["without", "बिना", "बगैर", "न\\s+करते\\s+हुए", "वापर\\s+न\\s+कर\\S*", "न\\s+वापरता", "વિના", "વગર", "ব্যবহার\\s+না\\s+করে", "ছাড়া", "பயன்படுத்தாமல்", "இல்லாமல்", "ఉపయోగించకుండా", "లేకుండా", "ಬಳಸದೆ", "ಇಲ್ಲದೆ"]),
  centre: words(["cent(?:re|er)\\w*", "कें?न?्?द्र", "केंद्र", "केन्द्र", "કેન્દ્ર", "কেন্দ্র", "மைய\\S*", "కేంద్ర\\S*", "ಕೇಂದ್ರ"]),
  chord: words(["chords?", "जीवा", "જીવા", "জ্যা(?!ম)", "நாண்\\S*", "జ్యా(?!మ)", "ಜ್ಯಾ(?!ಮ)"]),
  arc: words(["\\barcs?\\b", "चाप", "कंस", "ચાપ", "চাপ", "(?<![\\p{L}\\p{M}])வில்\\S*", "చాప\\S*", "ಕಂಸ"]),
  between: words(["between", "inclined", "each\\s+other", "one\\s+another", "एक[\\s-]?दूसरे", "परस्पर", "एकमेक\\S*", "એકબીજા\\S*", "পরস্পর\\S*", "ஒன்றுக்கொன்று", "ఒకదానికొకటి", "ಒಂದಕ್ಕೊಂದು", "बीच", "के\\s+मध्य", "मधील", "दरम्यान", "વચ્ચે\\S*", "মধ্যে", "মধ্যবর্তী", "இடையே", "இடைப்பட்ட", "మధ్య", "ನಡುವ\\S*"]),
  similar: words(["similar", "~", "समरूप", "સમરૂપ", "সদৃশ", "வடிவொத்த\\S*", "సరూప", "ಸಮರೂಪ"]),
  perimeter: words(["perimeter", "परिमाप", "परिमित[िी]", "પરિમિત[િી]", "পরিসীমা", "சுற்றளவு", "చుట్టుకొలత", "ಸುತ್ತಳತೆ"]),
  distance: words(["distance", "from\\s+(?:the\\s+|its\\s+)?cent(?:re|er)", "दूरी", "दूर", "अंतर(?!्)", "केंद्रापासून", "અંતર(?![્ઃ])", "દૂર", "দূর\\S*", "தொலைவ\\S*", "தூர\\S*", "దూర\\S*", "ದೂರ\\S*"]),
  hypotenuse: words(["hypotenuse", "कर्ण", "કર્ણ", "অতিভুজ", "கர்ண\\S*", "కర్ణ\\S*", "ಕರ್ಣ\\S*"]),
  right: words(["right[\\s-]?angled?", "समकोण", "काटकोन", "કાટ(?:કોણ|ખૂણ)\\S*", "সমকোণ\\S*", "செங்கோண\\S*", "లంబకోణ\\S*", "ಲಂಬಕೋನ\\S*"]),
  side: words(["\\bsides?\\b", "\\blength\\b", "भुजा\\S*", "बाजू\\S*", "લંબાઈ", "બાજુ\\S*", "বাহু\\S*", "பக்க\\S*", "భుజ\\S*", "ಬಾಹು\\S*", "लंबाई", "लम्बाई", "लांबी", "দৈর্ঘ্য", "நீள\\S*", "పొడవు", "ಉದ್ದ"]),
  bisect: words(["bisect\\w*", "समद्विभा\\S*", "दुभा\\S*", "દ્વિભા\\S*", "દુભા\\S*", "সমদ্বিখণ্ড\\S*", "இரு\\s?சம\\S*", "సమద్విఖండ\\S*", "ಅರ್ಧಿಸ\\S*", "ದ್ವಿಭಾಗ\\S*", "ಅರ್ಧಕ"]),
  divide: words(["divid\\w*", "विभाजित", "विभाजन", "बा[ँं]ट\\S*", "विभाग\\S*", "भागा\\S*", "વિભા\\S*", "ભાગ\\S*", "বিভক্ত", "ভাগ\\S*", "பிரி\\S*", "విభజ\\S*", "ವಿಭಾಗ\\S*", "ವಿಭಜಿ\\S*"]),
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
  never: words(["altitudes?", "\\bheights?\\b", "\\bmedians?\\b", "centroid", "ortho[\\s-]?cent(?:re|er)", "concentric", "common\\s+tangents?", "trisect\\w*", "\\b(?:pentagon|hexagon|octagon|polygon)s?\\b", "(?:three|four|five|3|4|5)\\s+equal\\s+(?:parts?|angles?)", "(?:two|2)\\s+(?:\\w+\\s+)?(?:diameters|chords)",
    "congruent\\w*", "semi[\\s-]?circle\\w*", "\\bex[\\s-]?circles?\\b", "escribed", "ex-?cent(?:re|er)", "nine[\\s-]?point", "\\blocus\\b", "\\bloci\\b", "\\breflex\\b", "mirror\\s+image", "\\bkite\\b",
    "(?:exterior|external)\\s+(?:angle\\s+)?bisector", "bisector\\s+of\\s+(?:the\\s+|an\\s+)?(?:exterior|external)\\s+angle", "(?:triangle|square)\\s+(?:on|upon)\\s+(?:the\\s+)?(?:side\\s+)?[A-Z]{2}(?![A-Za-z])",
    "सर्वांगसम", "अर्ध\\s?वृत्त", "अर्ध\\s?वर्तुळ", "बहिर्वृत्त", "बहिर्वर्तुळ", "बाह्य\\s?(?:कोण|कोन)", "એકરૂપ", "અર્ધ\\s?વર્તુળ", "બહિર્વૃત્ત", "બહિષ્કોણ", "সর্বসম", "অর্ধ\\s?বৃত্ত", "বহির্বৃত্ত", "বহিঃ\\s?কোণ",
    "சர்வசம\\S*", "அரை\\s?வட்ட\\S*", "வெளிக்கோண\\S*", "సర్వసమాన\\S*", "అర్ధ\\s?వృత్త\\S*", "బాహ్య\\s?కోణ\\S*", "ಸರ್ವಸಮ\\S*", "ಅರ್ಧ\\s?ವೃತ್ತ\\S*", "ಬಾಹ್ಯ\\s?ಕೋನ\\S*",
    "शीर्षल(?:ंब|म्ब)", "ऊ[ँं]चाई", "माध्यिका\\S*", "गुरुत्व\\s?(?:केन्?द्र|मध्य)", "केन्द्रक", "लंब\\s?(?:केन्?द्र|संपात)", "संकेन्?द्री\\S*", "उभयनिष्ठ\\s?स्पर्श\\S*", "समत्रिभाज\\S*", "पंचभुज", "षट्भुज", "बहुभुज",
    "शिरोल(?:ंब|म्ब)", "उंची", "मध्यगा\\S*", "समकेंद्री", "एककेंद्री", "सामाईक\\s?स्पर्श\\S*", "पंचकोन", "षटकोन",
    "વેધ(?![\\p{L}\\p{M}])", "ઊંચાઈ", "મધ્યગા\\S*", "સમકેન્દ્રી\\S*", "એકકેન્દ્રી\\S*", "સામાન્ય\\s?સ્પર્શક\\S*", "પંચકોણ", "ષટ્કોણ", "બહુકોણ",
    "উচ্চতা", "মধ্যমা\\S*", "ভরকেন্দ্র", "লম্ববিন্দু", "সমকেন্দ্রিক", "এককেন্দ্রীয়", "সাধারণ\\s?স্পর্শক", "পঞ্চভুজ", "ষড়ভুজ", "বহুভুজ",
    "குத்துயர\\S*", "உயரம்", "நடுக்கோ\\S*", "நடுக்கோட்டு\\s?மையம்", "செங்கோட்டு\\s?மையம்", "பொதுமைய\\S*", "பொதுத்?\\s?தொடு\\S*", "ஐங்கோண\\S*", "அறுகோண\\S*", "பலகோண\\S*",
    "ఎత్తు(?![ల])", "ఉన్నతి", "మధ్యగత\\S*", "గురుత్వ\\S*", "లంబ\\s?కేంద్ర\\S*", "ఏకకేంద్ర\\S*", "ఉమ్మడి\\s?స్పర్శ\\S*", "పంచభుజ\\S*", "షడ్భుజ\\S*", "బహుభుజ\\S*",
    "ಎತ್ತರ\\S*", "ಮಧ್ಯರೇಖ\\S*", "ಗುರುತ್ವ\\S*", "ಲಂಬಕೇಂದ್ರ", "ಏಕಕೇಂದ್ರ\\S*", "ಸಾಮಾನ್ಯ\\s?ಸ್ಪರ್ಶ\\S*", "ಪಂಚಭುಜ", "ಷಡ್ಭುಜ", "ಬಹುಭುಜ"]),
  parallel: words(["parallel(?!ogram)", "समान्तर", "समानांतर", "समांतर", "સમાંતર", "সমান্তরাল", "இணை(?:யான|யாக|\\s?கோ)\\S*", "సమాంతర", "ಸಮಾಂತರ"]),
  /* perpendicular, other than in "perpendicular bisector", "perpendicular to the radius" or "perpendicular sides" */
  perp: words(["perpendicular(?!\\s+bisector)(?!\\s+sides?)(?!\\s+(?:to\\s+)?(?:the\\s+)?(?:radius|ray\\s+[A-Z]{2}|seg(?:ment)?\\s+[A-Z]{2}|[A-Z]{2}(?![A-Za-z])))", "⟂",
    "(?<![\\p{L}\\p{M}])ल(?:ं|म्)ब(?:वत्?)?(?![\\p{L}\\p{M}])(?!\\s?(?:समद्विभा|दुभा))", "લંબ(?![\\p{L}\\p{M}])(?!\\s?(?:દ્વિભા|દુભા))", "(?<![\\p{L}\\p{M}])লম্ব(?![\\p{L}\\p{M}])(?!\\s?(?:সম)?দ্বিখণ্ড)",
    "செங்குத்(?!து\\s?இரு)", "(?<![\\p{L}\\p{M}])లంబ(?:ం|ంగా)?(?![\\p{L}\\p{M}])(?!\\s?సమ)", "(?<![\\p{L}\\p{M}])ಲಂಬ(?:ವಾಗಿ|ವಾದ)?(?![\\p{L}\\p{M}])(?!\\s?ದ್ವಿ)"]),
  circle: words(["\\bcircles?\\b", "वृत्त(?!ि)", "वर्तुळ", "વર્તુળ", "বৃত্ত(?!াকার)", "வட்ட\\S*", "వృత్త", "ವೃತ್ತ"]),
  mutual: words(["each\\s+other", "one\\s+another", "mutually", "perpendicular\\s+tangents", "tangents?\\s+(?:(?:which|that)\\s+are\\s+)?(?:at\\s+right\\s+angles|perpendicular)",
    "परस्पर", "एक[\\s-]?दूसरे", "एकमेक", "પરસ્પર", "એકબીજા", "পরস্পর", "একে\\s?অপর", "ஒன்றுக்கொன்று", "పరస్పర", "ఒకదానికొకటి", "ಪರಸ್ಪರ", "ಒಂದಕ್ಕೊಂದು"]),
  diameterEnds: words(["(?:ends?|extremit(?:y|ies)|end[\\s-]?points?)\\s+of\\s+(?:a\\s+|the\\s+|its\\s+|any\\s+|one\\s+)?diameter(?:\\s+[A-Z]{2})?", "diametrically\\s+opposite",
    "व्यास\\s+के\\s+(?:दोनों\\s+)?(?:सिरों|अंत\\s?बिंदु\\S*)", "व्यासाच्या\\s+(?:दोन्ही\\s+)?(?:टोक\\S*|अंत्यबिंदू\\S*)", "વ્યાસના\\s+(?:બંને\\s+)?(?:છેડા\\S*|અંત્યબિંદુ\\S*)", "ব্যাসের\\s+(?:দুই\\s+)?প্রান্ত\\S*",
    "விட்டத்தின்\\s+(?:இரு\\s+)?முனை\\S*", "వ్యాసం?\\s+(?:యొక్క\\s+)?(?:రెండు\\s+)?చివర\\S*", "ವ್ಯಾಸದ\\s+(?:ಎರಡೂ\\s+)?ತುದಿ\\S*"]),
  twoPoints: words(["(?:two|2)\\s+(?:external\\s+|outside\\s+)?points", "from\\s+(?:the\\s+)?points?\\s+[A-Z]\\s*(?:and|&)\\s*(?:from\\s+)?(?:point\\s+)?[A-Z](?![A-Za-z])", "दो\\s+(?:बाहरी\\s+|बाह्य\\s+)?बिंदु\\S*", "दोन\\s+बिंदू\\S*", "બે\\s+બિંદુ\\S*", "দুটি\\s+বিন্দু\\S*", "இரு\\s+புள்ளி\\S*", "రెండు\\s+బిందువు\\S*", "ಎರಡು\\s+ಬಿಂದು\\S*"]),
  /* a value given by comparison: "twice the radius", "1 cm more than AB" */
  relative: words(["\\btwice\\b", "\\bthrice\\b", "\\bdoubled?\\b", "\\btripled?\\b", "(?<!more than )\\bhalf\\b", "\\bhalved\\b", "\\bone[\\s-]?(?:third|fourth|quarter)\\b", "\\btwo[\\s-]?thirds?\\b", "\\bthree[\\s-]?(?:fourths?|quarters?)\\b",
    "(?<![\\d\\s])\\s+times\\b", "\\band\\s+(?:a|one)\\s+(?:half|quarter)\\b", "साढ़े", "साढे", "साडे", "(?<![\\p{L}\\p{M}])(?:सवा|पौने|पावणे|डेढ़|डेढ|ढाई|दीड|अडीच)(?![\\p{L}\\p{M}])", "સાડા", "(?<![\\p{L}\\p{M}])(?:દોઢ|અઢી|સવા|પોણા)(?![\\p{L}\\p{M}])", "(?<![\\p{L}\\p{M}])(?:সাড়ে|দেড়|আড়াই|সওয়া|পৌনে)(?![\\p{L}\\p{M}])", "\\d\\s*న్నర", "\\d\\s*(?:ரை|ವರೆ)(?![\\p{L}\\p{M}])", "(?:more|less|longer|shorter|greater|smaller|bigger)\\s+than(?!\\s+half)",
    "दुगु(?:ना|नी|ने)", "दोगु(?:ना|नी|ने)", "तिगु(?:ना|नी|ने)", "(?<![\\p{L}\\p{M}])आध(?:ा|ी|े)(?![\\p{L}\\p{M}])(?!\\s+से)", "दुप्पट", "तिप्पट", "निम्म(?:ा|ी|े)", "બમણ\\S*", "અડધ(?!\\S*\\s+(?:થી|કરતાં))\\S*", "দ্বিগুণ", "অর্ধেক(?!ের\\s+(?:বেশি|চেয়ে))", "இருமடங்கு", "பாதி(?!க்கு|யை\\s+விட)", "రెట్టింపు", "సగం(?!\\s?కంటే)", "ಎರಡರಷ್ಟು", "ಅರ್ಧದಷ್ಟು",
    "से\\s+[\\d.]*\\s*(?:cm\\s*)?(?:अधिक|ज्यादा|ज़्यादा|कम)(?![\\p{L}\\p{M}])(?<!आधे से अधिक)", "पेक्षा\\s+[\\d.]*\\s*(?:cm\\s*)?(?:ने\\s+)?(?:जास्त|कमी|मोठ\\S*|लहान\\S*)", "કરતાં\\s+[\\d.]*\\s*(?:cm\\s*)?(?:વધુ|વધારે|ઓછ\\S*|મોટ\\S*|નાન\\S*)", "(?:চেয়ে|থেকে)\\s+[\\d.]*\\s*(?:cm\\s*)?(?:বেশি|কম|বড়|ছোট)", "விட\\s+[\\d.]*\\s*(?:cm\\s*)?(?:அதிக\\S*|குறை\\S*|பெரி\\S*|சிறி\\S*)", "కంటే\\s+[\\d.]*\\s*(?:cm\\s*)?(?:ఎక్కువ|తక్కువ|పెద్ద\\S*|చిన్న\\S*)", "ಗಿಂತ\\s+[\\d.]*\\s*(?:cm\\s*)?(?:ಹೆಚ್ಚು|ಕಡಿಮೆ|ದೊಡ್ಡ\\S*|ಚಿಕ್ಕ\\S*)"]),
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
function tidy(raw, notes) {
  let s = String(raw || "").normalize("NFC")
    .replace(/[०-९০-৯੦-੯૦-૯௦-௯౦-౯೦-೯൦-൯]/g, ch => String(ch.charCodeAt(0) - ZEROS.find(z => ch.charCodeAt(0) >= z && ch.charCodeAt(0) <= z + 9)))
    .replace(/[△∆▲]/g, "Δ").replace(/[∼∽]/g, "~").replace(/[−–—]/g, "-").replace(/[：﹕∶]/g, ":").replace(/(\d)\s*·\s*(\d)/g, "$1.$2");
  /* question numbers and marks are not part of the question */
  s = s.split(/\n+/).map(l => l.replace(/^\s*(?:(?:Q|प्र|Que?s?)\.?\s*\d+\s*[.):\]-]?\s*)?(?:[(\[]\s*(?:\d{1,2}|[ivx]{1,4}|[a-h])\s*[)\]]\s*|(?:\d{1,2}|[ivx]{1,4})\s*[.)]\s+)?/i, "")).join(" ");
  s = s.replace(/[\[(]\s*\d{1,2}\s*(?:marks?|M|गुण|अंक|ગુણ|নম্বর|மதிப்பெண்\S*|మార్కు\S*|ಅಂಕ\S*)\s*[\])]|\b\d{1,2}\s*marks?\b|[\[(]\s*\d\s*[\])]\s*$/gi, " ");
  /* "2½ cm" and "2 1/2 cm" are 2.5 cm; millimetres become centimetres */
  const PART = { "½": 0.5, "¼": 0.25, "¾": 0.75, "1/2": 0.5, "1/4": 0.25, "3/4": 0.75 };
  s = s.replace(/(?<![\d.\/])(\d+)\s*([½¼¾])/g, (m, n, p) => String(+n + PART[p])).replace(/(?<![\d.])([½¼¾])/g, (m, p) => String(PART[p]))
    .replace(/(?<![\d.\/:])(\d+)\s+(1\/2|1\/4|3\/4)(?=\s*(?:cm|c\.m|mm|से|सें|સે|সে|செ|సెం|ಸೆಂ))/g, (m, n, p) => String(+n + PART[p]));
  s = s.replace(new RegExp(NUM + "\\s*(?:mm(?![a-z])|milli-?met(?:re|er)s?|मिमी|मि\\.\\s?मी\\.?|मिल[ीि]मीटर|મિલ[ીિ]મીટર|মিল[িী]মিটার|மில்லிமீட்டர்|మిల్లీమీటర్\\S*|ಮಿಲಿಮೀಟರ್)", "g"), (m, n) => `${+n / 10} cm`);
  s = s.replace(CM, " cm ").replace(/(\d)\s*(?:crn|cem|cn)\b/g, "$1 cm");
  s = s.replace(/(?:º|˚|degrees?(?![a-z])|डिग्री|अंश|અંશ|ডিগ্রি|டிகிரி|பாகை|డిగ్రీ\S*|ಡಿಗ್ರಿ)/gi, "°").replace(/(\d)\s*°/g, "$1°");
  s = s.replace(/<\s*(?=[A-Z]{1,3}\s*=)/g, "∠").replace(/\bm\s*∠/g, "∠");
  s = s.replace(/(?:[Tt]riangles?|त्रिभुजों|त्रिभुज|त्रिकोण|ત્રિકોણ|ত্রিভুজ|முக்கோணம்|முக்கோண|త్రిభుజం|త్రిభుజ|ತ್ರಿಭುಜ)\s*(?=[A-Z]{3}(?![A-Za-z]))/g, "Δ");
  s = s.replace(/(?<![\p{L}\p{M}])(?:(?:m\s*)?[Aa]ngle|कोण|कोन|ખૂણો|কোণ|கோணம்|கோணம|కోణం|ಕೋನ)\s*(?=[A-Z]{1,3}(?![A-Za-z]))/gu, "∠");
  /* a photo reader often sees Δ as the letter A */
  if (!/quadrilateral|चतुर्भुज|चौकोन|rectangle|square/i.test(s)) s = s.replace(/(?<![A-Za-z])A\s?(?=[A-Z]{3}(?![A-Za-z′’']))/g, "Δ");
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
      return { rhs: { right: u, hyp: o, leg: near, legValue: j } };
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
  const t = triangleData(mine, first, notes);
  if (t.stop) return t.stop;
  if (t.rhs) return no(T`This way of giving the triangle is not supported for similar triangles yet.`);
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
  } else return no(T`Give the angle at the common corner ${corner}, or give all three sides.`);
  const match = middle(second, i);
  return done("similar-common", Object.assign(values, { name: want, fresh: match[0] + match[2], m: made, n: given }), notes);
}

/* A segment divided in a ratio: which end the first part is measured from matters. */
const OUTSIDE = /external|बाह्य|बाहर|બાહ્ય|বহিঃ|বাহ্য|வெளி|బాహ్య|ಬಾಹ್ಯ/i;
function division(f, s, seg, notes) {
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

function tangents(f, s, notes) {
  const centreAt = s.match(/(?:[Cc]ent(?:re|er)|कें?न?्?द्र|કેન્દ્ર|কেন্দ্র|மையம்|కేంద్రం|ಕೇಂದ್ರ)[^A-Z0-9.]{0,10}?(?<![A-Za-z])([A-Z])(?![A-Za-z])/)
    || s.match(/(?<![A-Za-z])([A-Z])\s*(?:केंद्र|केन्द्र|કેન્દ્ર|কেন্দ্র|மைய|కేంద్ర|ಕೇಂದ್ರ)/);
  let centre = centreAt ? centreAt[1] : (s.match(/(?<![A-Za-z])([A-Z])\s+(?:is|be|being)\s+(?:the\s+|its\s+)?[Cc]ent(?:re|er)/) || [])[1] || null;
  const points = [...s.matchAll(/(?:[Pp]oints?|बिंदु|बिंदू|બિંદુ|বিন্দু|புள்ளி|బిందువు|ಬಿಂದು)[^A-Z0-9.]{0,8}?(?<![A-Za-z])([A-Z])(?![A-Za-z])/g)].map(m => m[1])
    .concat([...s.matchAll(/(?<![A-Za-z])([A-Z])\s+(?=बिंदू|बिंदु|બિંદુ|বিন্দু|புள்ளி|బిందువు|ಬಿಂದು)/g)].map(m => m[1]))
    .concat([...s.matchAll(/\b[Aa]t\s+([A-Z])(?![A-Za-z])|(?<![A-Za-z])([A-Z])\s*(?:पर|वर|પર|তে|-?இல்|వద్ద|ನಲ್ಲಿ)(?![\p{L}\p{M}])/gu)].map(m => m[1] || m[2])).filter(c => c !== centre);
  const diaName = (s.match(/(?:[Dd]iameter|व्यास|વ્યાસ|ব্যাস|விட்டம்?|వ్యాసం?|ವ್ಯಾಸ)\s*(?<![A-Za-z])([A-Z]{2})(?![A-Za-z])/)
    || s.match(/(?<![A-Za-z])([A-Z]{2})\s*(?:is\s+(?:a|the)\s+)?(?:[Dd]iameter|व्यास|વ્યાસ|ব্যাস|விட்ட|వ్యాస|ವ್ಯಾಸ)/) || [])[1];
  if (diaName && f.seg.has(key(diaName))) { // "diameter AB = 6 cm"
    const d = f.seg.get(key(diaName)).value;
    if (f.kw.diameter !== undefined && Math.abs(f.kw.diameter - d) > 1e-9) return wrong(T`The radius and the diameter given do not agree.`);
    f.kw.diameter = d; f.seg.delete(key(diaName));
  }
  let r = f.kw.radius;
  if (f.kw.diameter !== undefined) {
    if (r !== undefined && Math.abs(2 * r - f.kw.diameter) > 1e-9) return wrong(T`The radius and the diameter given do not agree.`);
    r = f.kw.diameter / 2;
  }
  const without = has(s, K.without) && has(s, K.centre);
  if (r === undefined) {
    if (!has(s, K.any)) return ask(T`The radius of the circle is missing.`);
    r = 3.2; notes.push(T`The question says any circle, so radius 3.2 cm is used.`);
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
    return done("tangent-angle", { r, angle: between, centre }, notes);
  }
  /* the two points named together: "at A and B" */
  const pair = s.match(/(?:(?:\b(?:at|on|from)\s+(?:the\s+)?(?:points?\s+)?)|points\s+)([A-Z])\s*(?:and|&)\s*(?:at\s+)?(?:the\s+)?(?:point\s+)?([A-Z])(?![A-Za-z])|(?<![A-Za-z])([A-Z])\s*(?:और|तथा|एवं|व|आणि|અને|এবং|ও|மற்றும்|మరియు|ಮತ್ತು)\s*([A-Z])(?![A-Za-z])/);
  const pairName = pair ? (pair[1] || pair[3]) + (pair[2] || pair[4]) : null;
  /* tangents at the two ends of a diameter */
  if (has(s, MORE.diameterEnds) || (diaName && pairName && key(pairName) === key(diaName))) {
    if (f.kw.chord !== undefined || f.kw.arc !== undefined || f.kw.distance !== undefined) return mixed();
    const ends = diaName || pairName || "AB";
    return done("tangent-ends", { r, by: "diameter", ends, centre: centre && !ends.includes(centre) ? centre : pick(ends, "O", "P") }, notes);
  }
  if (f.kw.arc !== undefined) {
    const ends = arcEnds || (s.match(/(?:[Aa]rc|चाप|कंस|ચાપ|চাপ|வில்|చాపం?|ಕಂಸ)\s*(?<![A-Za-z])([A-Z]{2})(?![A-Za-z])/) || s.match(/(?<![A-Za-z∠])([A-Z]{2})(?![A-Za-z])/) || [])[1] || pairName || "AB";
    if (f.kw.arc > 180) return { status: "limit", message: T`Take the smaller arc: the app draws arcs up to 180°.`, notes };
    return done("tangent-ends", { r, by: "arc", arc: f.kw.arc, centre: centre && !ends.includes(centre) ? centre : pick(ends, "O", "P"), ends }, notes);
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
  let dist = f.kw.distance, point = null;
  if (f.collinear) {
    const [o, on, out] = f.collinear, e = f.seg.get(key(on + out));
    if (!e) return ask(T`The length ${on + out} is missing.`);
    dist = r + e.value; centre = centre || o; point = out; f.seg.delete(key(on + out));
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

  const bothEnds = !!pair || /both\s+ends|ends\s+of|दोनों\s+सिरों|दोन्ही\s+टोक/.test(s);
  if (hasChord && dist === undefined) {
    const letters = chordName || pairName || "PQ";
    if (bothEnds || !without) {
      if (chord === undefined) return ask(T`The length of the chord is missing.`);
      if (bothEnds) return done("tangent-ends", { r, by: "chord", chord, ends: letters, centre: centre && !letters.includes(centre) ? centre : pick(letters, "O", "P") }, notes);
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
    centre = centre || pick(point || points[0] || "", "O", "M");
    point = point || points[0] || pick(centre, "P");
    if (Math.abs(dist - r) < 1e-9 && !without && !has(s, K.touch)) {
      if (has(s, MORE.moreTangents) || /\btangents\b/i.test(s)) return wrong(T`${point} is ${dist} cm from the centre, the same as the radius, so it lies on the circle and has one tangent.`);
      notes.push(T`${point} is ${dist} cm from the centre, the same as the radius, so it lies on the circle and has one tangent.`);
      return done("tangent-centre", { r, centre, point }, notes);
    }
    const extra = has(s, K.touch) ? "yes" : "no";
    return done("tangent-outside", { r, d: dist, centre, point, extra }, notes);
  }
  /* a tangent at a point on the circle */
  if (has(s, K.inside)) return wrong(T`No tangent can be drawn at a point inside a circle.`);
  if (/from\s+(?:a\s+|the\s+)?(?:external\s+|outside\s+)?point|बाहरी\s+बिंदु|बाह्य\s+बिंदू|बाहेरील\s+बिंदू|बाहर\s+के?\s*बिंदु/i.test(s)) return ask(T`How far is the point from the centre? That distance is missing.`);
  centre = centre || "O";
  if (without) {
    const p = points[0] || (chordName ? chordName[0] : pick(centre, "P"));
    const second = chordName && chordName.includes(p) ? [...chordName].find(c => c !== p) : pick(p + centre, "Q");
    const third = pick(p + second + centre, "R");
    return done("tangent-nocentre", { r, chord: chord !== undefined ? chord : Math.round(r * 14) / 10, names: p + second + third }, notes);
  }
  if (chord !== undefined) return mixed(); // a chord was given: one tangent alone would leave it out
  const p = points[0] || (diaName ? diaName[0] : pick(centre, "P", "M"));
  return done("tangent-centre", { r, centre, point: p }, notes);
}
/* ---------- nothing in the question may be left out ---------- */
/* the values each construction takes from the words of a question */
const USES = {
  "tangent-outside": "radius diameter distance", "tangent-centre": "radius diameter distance", "tangent-nocentre": "radius diameter chord",
  "tangent-angle": "radius diameter between", "tangent-ends": "radius diameter chord arc",
  "tri-sss": "sideList hypotenuse", "tri-sas": "sideList hypotenuse", "tri-asa": "sideList hypotenuse", "tri-rhs": "hypotenuse",
  "tri-perimeter": "perimeter", "circumcircle": "sideList hypotenuse", "incircle": "sideList hypotenuse",
  "perp-bisector": "sideList", "divide": "sideList"
};
/* every way out with a figure goes through here: anything found but not drawn stops the figure */
/* further drawing steps that these figures would leave out */
const EXTRA = words(["\\bjoin(?:ing|ed)?\\b", "\\bextend\\w*", "\\bproduc(?:e|ed|ing)\\b", "\\b(?:take|mark|locate|plot|choose|select)\\s+(?:(?:a|an|any|another|one|two|the)\\s+)?(?:\\w+\\s+)?points?\\b", "\\blet\\s+[A-Z]\\s+be\\b", "\\breflect\\w*", "\\brotat\\w*", "\\bshade\\w*",
  "मिलाइए", "मिलाएँ", "जोड़िए", "जोड़ें", "बढ़ाइए", "बढ़ाएँ", "कोई\\s+बिंदु\\s+(?:लीजिए|लें)", "जोडा(?![\\p{L}\\p{M}])", "वाढवा", "बिंदू\\s+घ्या", "જોડો", "લંબાવો", "બિંદુ\\s+લો", "যোগ\\s+করুন", "বর্ধিত\\s+করুন", "বিন্দু\\s+নিন", "சேர்க்க\\S*", "நீட்ட\\S*", "కలపండి", "పొడిగించ\\S*", "ಸೇರಿಸಿ", "ವೃದ್ಧಿಸಿ"]);
const MIDDLE = words(["mid[\\s-]?points?", "मध्य\\s?बिंदु", "मध्य\\s?बिंदू", "મધ્ય\\s?બિંદુ", "মধ্য\\s?বিন্দু", "நடுப்புள்ளி\\S*", "మధ్య\\s?బిందువు", "ಮಧ್ಯ\\s?ಬಿಂದು"]);
const UPRIGHT = /perpendicular(?!\s+bisector)(?!\s+sides?)|[⊥⟂]/gi;
function finish(result, f, s, notes) {
  /* a comparison is not worked out here, so neither a figure nor a verdict of "wrong" can rest on it */
  if ((result.status === "ok" || result.status === "wrong") && has(s, MORE.relative))
    return ask(T`I could not tell what ${found(s, MORE.relative)} is in this question.`);
  if ((result.status === "ok" || result.status === "wrong") && (result.type || "").startsWith("tangent") && has(s, MORE.fromCircle))
    return ask(T`Write the distance of the point from the centre of the circle. The app does not guess it from "${found(s, MORE.fromCircle)}".`);
  if (result.status !== "ok") return result;
  const id = result.type, tangent = id.startsWith("tangent-"), ofTriangle = id === "circumcircle" || id === "incircle";
  const plain = id.startsWith("tri-") || id.startsWith("similar-");
  const number = n => ask(T`I could not tell what the number ${n} means here. Please check the question.`);
  const unclear = what => ask(T`I could not tell what ${what} is in this question.`);
  const cannot = re => no(T`The app cannot draw this part yet: ${found(s, re)}.`);
  if (!tangent && !ofTriangle && has(s, MORE.circle)) return mixed();
  if (!tangent && id !== "divide") {
    if (has(s, EXTRA)) return no(T`The app cannot draw this part yet: ${found(s, EXTRA)}.`);
    if (id !== "perp-bisector" && has(s, MIDDLE)) return no(T`The app cannot draw this part yet: ${found(s, MIDDLE)}.`);
  }
  /* a perpendicular asked for on a triangle or an angle is not part of those figures */
  if (!tangent && id !== "perp-bisector" && has(s, UPRIGHT)) return no(T`The app cannot draw this part yet: ${found(s, UPRIGHT)}.`);
  /* "without using the centre" is drawn only for a tangent at a point on the circle */
  const noCentre = tangent && id !== "tangent-nocentre" ? close(s, K.without, K.centre) : "";
  if (noCentre) return no(T`The app cannot draw this part yet: ${noCentre}.`);
  /* values */
  if (f.rest.length) return number(f.rest[0]);
  const uses = (USES[id] || "").split(" ");
  if (has(s, K.equilateral)) uses.push("perimeter");
  for (const [k, v] of Object.entries(f.kw)) if (!uses.includes(k)) return number(Array.isArray(v) ? v[0] : v);
  if (f.frac && id !== "divide" && !id.startsWith("similar-")) return number(`${f.frac.x}${f.frac.sign}${f.frac.y}`);
  if (f.ratios.length && id !== "divide" && !id.startsWith("similar-")) return unclear(f.ratios[0].a);
  if ((f.sums.length || f.diffs.length) && id !== "tri-sum" && id !== "tri-diff") return unclear((f.sums[0] || f.diffs[0]).a);
  if (f.collinear && id !== "tangent-outside") return unclear(f.collinear.join("-"));
  const segs = [...f.seg.values()], angles = [...f.ang.values()], oneLength = id === "perp-bisector" || id === "divide";
  if ((tangent || id === "angle-bisector") && segs.length) return unclear(segs[0].name);
  if (oneLength && segs.length + (f.kw.sideList || []).length > 1) return mixed();
  if ((tangent || oneLength) && angles.length) return unclear(angles[0].name);
  if (id === "angle-bisector" && angles.length > 1) return unclear(angles[1].name);
  /* requests */
  const other = s.replace(K.perpBis, " ").replace(K.isosceles, " ").replace(K.equilateral, " ");
  if (has(s, MORE.parallel) && id !== "divide" && !id.startsWith("similar-")) return cannot(MORE.parallel);
  if (tangent) {
    if (has(s, MORE.mutual) && id !== "tangent-angle") return cannot(MORE.mutual);
    if (has(s, MORE.twoPoints) && id !== "tangent-ends") return cannot(MORE.twoPoints);
    if (has(s, MORE.otherCircle) && !(id === "tangent-outside" && result.values.extra === "yes")) return cannot(MORE.otherCircle);
    if ((id === "tangent-centre" || id === "tangent-nocentre") && has(s, MORE.moreTangents)) return cannot(MORE.moreTangents);
    if (has(other, MORE.perp) && id !== "tangent-angle") return cannot(MORE.perp);
  }
  if (plain && (has(s, K.perpBis) || has(other, K.bisect))) return mixed();
  if (plain && id !== "tri-rhs" && has(other, MORE.perp)) return cannot(MORE.perp);
  if (ofTriangle || id === "tri-rhs") { // a perpendicular dropped from a corner is a further request
    const from = s.match(/perpendicular\s+(?:line\s+|segment\s+)?from\s+(?:the\s+)?(?:point\s+|vertex\s+)?([A-Z])(?![A-Za-z])/i);
    if (from && result.values.name.includes(from[1])) return cannot(MORE.perp);
  }
  if (id === "circumcircle" && has(other, K.bisect)) return mixed();
  if (id === "incircle" && has(s, K.perpBis)) return mixed();
  if (oneLength && (/∠/.test(s) || has(other, MORE.perp))) return mixed();
  if (id === "angle-bisector" && has(s, K.perpBis)) return mixed();
  /* the method asked for */
  if ((has(s, MORE.compassOnly) || (has(s, K.without) && has(s, MORE.protractor))) && C.run(id, result.values).scene.els.some(e => e.k === "pro"))
    notes.push(T`This figure uses a protractor for the angle given in degrees.`);
  return result;
}

/* signs and units that change a number's value: never read the number and drop them */
const UNREAD = /[√π⅓⅔⅕⅖⅗⅘⅙⅚⅐⅛⅜⅝⅞⅑⅒]|\d\s*(?:inch(?:es)?\b|feet\b|foot\b|ft\b|(?:deci|kilo)?-?met(?:re|er)s?\b|इंच|मीटर|मी\.|ઇંચ|મીટર|ইঞ্চি|মিটার|அங்குல\S*|மீட்டர்|అంగుళ\S*|మీటర్\S*|ಇಂಚ\S*|ಮೀಟರ್)/i;
const METRES = /\d\s*m(?![A-Za-z])(?!\s*[:=])/;

function read(raw) {
  const notes = [], s = tidy(raw, notes);
  if (!s) return ask(T`Type or photograph a question first.`);
  if (s.length > 900) return ask(T`This is long. Keep only the one question you want.`);
  const odd = s.match(UNREAD) || s.match(METRES);
  if (odd) return ask(T`The app cannot work with "${odd[0].replace(/^\d\s*/, "")}". Write each length as a number in cm or mm, for example 2.5 cm.`);
  const f = facts(s, notes);
  if (f.clash) return wrong(T`The question gives two different values for ${f.clash}.`);
  if (/(?<![\d.])-\s?\d+(?:\.\d+)?\s*cm/.test(s) && !/[A-Z]\s*-\s*\d/.test(s)) return wrong(T`A length cannot be negative.`);
  const result = route(f, s, notes);
  /* a request the app has no construction for comes first: without it the reader may call a sound question wrong */
  if (has(s, MORE.never) && (result.status !== "ask" || f.seg.size || /[Δ∠]/.test(s) || has(s, MORE.circle))) return no(T`The app cannot draw this part yet: ${found(s, MORE.never)}.`);
  return finish(result, f, s, notes);
}

/* which construction the question is about */
function route(f, s, notes) {
  const names = [...new Set([...s.matchAll(/Δ\s*([A-Z]{3})(?![A-Za-z])/g)].map(m => m[1]))].filter(n => new Set(n).size === 3);
  const circum = has(s, K.circum), inc = has(s, K.incircle);
  const tri = s.includes("Δ") || /triangle|त्रिभुज|त्रिकोण|ત્રિકોણ|ত্রিভুজ|முக்கோண|త్రిభుజ|ತ್ರಿಭುಜ/i.test(s);
  if (/quadrilateral|parallelogram|rectangle|square\b|rhombus|trapezium|चतुर्भुज|चौकोन|આયત|ચોરસ/i.test(s)) return no(T`Quadrilaterals are not supported yet.`);
  if (circum && inc) return ask(T`Keep one question at a time: circumcircle or incircle.`);

  if (!circum && !inc && has(s, K.tangent)) return tangents(f, s, notes);
  if ((circum || inc) && has(s, K.tangent)) return mixed();
  if (has(s, K.similar) && (tri || names.length)) return circum || inc ? mixed() : similar(f, s, names, notes);

  if (tri || circum || inc || f.sums.length || f.diffs.length) {
    if (names.length > 1) return ask(T`I see more than one triangle. Keep only one question.`);
    let name = names[0];
    const id = circum ? "circumcircle" : inc ? "incircle" : null;
    const equal = has(s, K.equilateral);
    if (!name) {
      const letters = [...new Set([...f.seg.keys(), ...f.ang.keys()].join(""))];
      name = letters.length === 3 ? letters.sort().join("") : "ABC";
      if (letters.length > 3) return ask(T`Name the triangle, for example ΔABC.`);
    }
    const [x, y, z] = name, loose = f.kw.sideList || [];
    if (equal) {
      const values = [...f.seg.values()].map(e => e.value).concat(loose);
      if (!values.length && f.kw.perimeter !== undefined) values.push(f.kw.perimeter / 3);
      if (!values.length) return ask(T`The length of the side is missing.`);
      if (values.some(q => Math.abs(q - values[0]) > 1e-9)) return wrong(T`An equilateral triangle has all sides equal, but the question gives different lengths.`);
      for (const seg of [x + y, y + z, z + x]) f.seg.set(key(seg), { name: seg, value: values[0] });
    } else if (loose.length === 3 && !f.seg.size) {
      [x + y, y + z, z + x].forEach((seg, i) => f.seg.set(key(seg), { name: seg, value: loose[i] }));
    } else if (loose.length) return ask(T`Say which side each length belongs to, for example AB = 5 cm.`);
    if (has(s, K.isosceles) && f.seg.size === 3 && new Set([...f.seg.values()].map(e => e.value)).size === 3) return wrong(T`An isosceles triangle needs two equal sides, but all three are different.`);

    if (f.sums.length || f.diffs.length) {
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
    if (f.kw.perimeter !== undefined && !equal) {
      if (f.ang.size !== 2 || f.seg.size) return ask(T`A perimeter question needs the perimeter and two base angles.`);
      if (f.threeSides && ![...f.threeSides].every(c => name.includes(c))) return ask(T`I could not tell what ${f.threeSides} is in this question.`);
      const at = [x, y, z].filter(c => f.ang.has(c));
      if (at.length !== 2) return wrong(T`Check the angle letters: they are not corners of Δ${name}.`);
      const apex = [x, y, z].find(c => !at.includes(c)), [p, q] = apex === y ? [at[1], at[0]] : at;
      const made = done("tri-perimeter", { name: apex + p + q, p: f.kw.perimeter, angB: f.ang.get(p).value, angC: f.ang.get(q).value }, notes);
      return id && made.status === "ok" ? mixed() : made;
    }
    /* right angle, hypotenuse and one side */
    const rightAt = [...f.ang].find(([, e]) => e.value === 90);
    if (f.kw.hypotenuse !== undefined) {
      if (!rightAt) return ask(T`Which angle is the right angle?`);
      const opp = [x, y, z].filter(c => c !== rightAt[0]).join("");
      f.seg.set(key(opp), { name: opp, value: f.kw.hypotenuse });
    }
    const t = triangleData(f, name, notes);
    if (t.stop) return t.stop;
    if (rightAt && f.seg.size === 2 && f.ang.size === 1) {
      const R = rightAt[0], others = [x, y, z].filter(c => c !== R), hyp = f.seg.get(key(others.join("")));
      if (hyp) {
        const leg = others.find(c => f.seg.has(key(R + c)));
        const rest = others.find(c => c !== leg), side = f.seg.get(key(R + leg));
        if (hyp.value <= side.value) return wrong(T`No triangle exists: the hypotenuse must be longer than the side.`);
        if (!id) return done("tri-rhs", { name: rest + R + leg, h: hyp.value, a: side.value }, notes);
        return no(T`Circles of a right triangle given by its hypotenuse are not supported yet.`);
      }
    }
    if (t.rhs) return ask(T`Check the right angle and the hypotenuse.`);
    const mode = t.values.mode;
    return done(id || "tri-" + mode, t.values, notes);
  }

  const seg = [...f.seg.values()][0];
  if (has(s, K.perpBis)) {
    const length = seg ? seg.value : (f.kw.sideList || [])[0];
    if (length === undefined) return ask(T`The length of the segment is missing.`);
    return done("perp-bisector", { a: length, name: seg ? seg.name : "AB" }, notes);
  }
  if (has(s, K.bisect) && f.ang.size === 1) {
    const [v, e] = [...f.ang][0], full = (s.match(/∠\s*([A-Z]{3})/) || [])[1];
    return done("angle-bisector", { angle: e.value, name: full || spare(v, "A") + v + spare(v + "A", "C") }, notes);
  }
  if (has(s, K.bisect) && f.rest.length === 1 && /°/.test(f.rest[0])) return done("angle-bisector", { angle: parseFloat(f.rest.pop()) }, notes);
  if (has(s, K.divide) && (f.frac || f.ratios.length || !has(s, K.bisect))) return division(f, s, seg, notes);
  if (has(s, K.bisect) && seg && !f.ang.size) return done("perp-bisector", { a: seg.value, name: seg.name }, notes);
  if (seg && f.seg.size === 1 && f.ratios.length === 1 && !f.ang.size && !f.frac) return division(f, s, seg, notes); // "AC : CB = 3 : 2"
  return ask(T`I could not tell which construction this is. Check the wording, or pick it under Presets.`);
}

const api = { read, tidy, facts };
if (node) module.exports = api; else g.Reader = api;
})(this);
