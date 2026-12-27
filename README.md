# Geometry Studio

Animated, step-by-step geometry. Pick **Construction** to watch a compass and ruler construction being built, or **Problem solver** to watch a question being worked out on its figure.

**Live app:** https://svdgamerz12-alt123.github.io/geometry-studio/

## What it can draw

| Group | Questions |
| --- | --- |
| Tangents | From an outside point (with the circle touching both tangents), at a point using the centre or without it, two tangents at a given angle, at the ends of a chord, arc or diameter |
| Triangles | SSS, SAS, ASA, right angle-hypotenuse-side, base + angle + sum of sides, base + angle + difference of sides, perimeter + two base angles |
| Circles and triangles | Circumcircle, incircle |
| Combined and board questions | Circumcircle with tangents at the corners; incircle with tangents from a point on a perpendicular through the incentre; both circles of one triangle; circle through two points touching a line; circle of a given radius through a point touching a line; square around a circle; tangents from two points; circle on a diameter |
| Similar triangles | With a common vertex, drawn separately |
| Basics | Perpendicular bisector, angle bisector, perpendicular at a point, dividing a segment in a ratio |

## Problem solver

Maths 2 questions that ask you to find something, solved on an animated figure with every calculation explained. **Full** animation is cinematic; **Reduced** is a still, simple figure. Switch below the animation or in Settings.

| Chapter | Questions |
| --- | --- |
| Circle | Tangents from an outside point, touching circles (two or three), chord and its distance from the centre, arcs and inscribed angles, cyclic quadrilaterals, tangent and chord angle, intersecting chords, secants, tangent with secant, angles between chords or secants |

Other chapters are being added. Proofs are not covered. Typed and photo questions for the solver are read in English; the solver's steps are shown in English for now.

## Asking a question

- **Ask tab:** type or paste the question, or add a photo of it. The app first shows what it understood; check it, then draw.
- **If the question is impossible**, the app says that it is wrong and why.
- **If the app is not sure**, or the question asks for something it cannot draw, it says so instead of guessing.
- **Presets tab:** choose the kind of question and fill in the values.
- Photos are read on the device (Tesseract.js, loaded from jsDelivr). The first use of each language needs internet. A photo can be misread, so compare the words with the book before drawing.

Lengths are read in cm or mm.

## Languages

English, Hindi, Marathi, Gujarati, Bengali, Tamil, Telugu and Kannada. **Text language** and **Voice language** are set separately. A voice is only available if the device has one for that language. The translations have not been checked by native speakers.

## Features

- Animated ruler, protractor, compass and pencil with a camera that follows each step
- Voice narration (on/off button, voice and speed settings)
- Labels on the animation: **Important**, **Answer complete**, **Bonus, not part of your question**
- Two designs, **Premium** (default) and **Classic**, chosen under Settings > Design
- Dark board or white paper look, three letter sizes, full screen, animation speed
- Written steps you can copy, and measurements checked on the finished figure
- Can be installed on a phone or computer and opens without internet after the first visit
- Settings are kept in the browser on each device; one person's choices never change another's

## Accuracy

Every point comes from a real intersection of lines and circles. Each finished figure is then measured against the question, and the app refuses to show a figure if any measurement does not match.

```
node test/verify.js      # every construction type with thousands of random values
node test/audit.js       # every drawing is inspected for missing parts
node test/questions.js   # typed questions and the answers the reader must give
node test/meaning.js     # read, draw, then measure the figure against the question
node test/roundtrip.js   # worded questions read back the same; add hi, mr, gu, bn, ta, te or kn
node test/wording.js     # screen and voice wording in all languages
node test/fuzz.js        # scrambled questions never crash the reader
node test/photo.js       # pages with several questions and sub-questions are shared out rightly
```

## Run it on your computer

Open `index.html` in a browser. There is nothing to install or build.

## After changing any file

The published app keeps a full copy of itself on each device, so it opens at once. Run `node tools/stamp.js` to update the list in `sw.js`; without it, devices keep the old version. `node test/stamp.js` checks that this was done.

## Keyboard

Space: play or pause. Left and right arrows: previous and next step. Escape: leave full screen.
