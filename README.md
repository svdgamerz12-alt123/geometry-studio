# Geometry Studio

Animated, step-by-step compass and ruler constructions. Enter the values from a question and watch it being built.

**Live app:** https://svdgamerz12-alt123.github.io/geometry-studio/

## What it can draw

| Group | Questions |
| --- | --- |
| Tangents | From an outside point (with the circle touching both tangents), at a point using the centre, without the centre, two tangents at a given angle |
| Triangles | SSS, SAS, ASA, right angle-hypotenuse-side, base + angle + sum of sides, base + angle + difference of sides, perimeter + two base angles |
| Circles and triangles | Circumcircle, incircle |
| Similar triangles | With a common vertex, drawn separately |
| Basics | Perpendicular bisector, angle bisector, dividing a segment in a ratio |

It does not yet read a typed or photographed question. You choose the kind of question and fill in the values.

## Features

- Animated ruler, protractor, compass and pencil with a camera that follows each step
- Voice narration (on/off button, voice and speed settings)
- Labels on the animation: **Important**, **Answer complete**, **Bonus, not part of your question**
- Dark board or white paper look, three letter sizes, full screen, animation speed
- Written steps you can copy, and measurements checked on the finished figure
- Can be installed on a phone or computer and opens without internet after the first visit

## Accuracy

Every point comes from a real intersection of lines and circles. Each finished figure is then measured against the question, and the app refuses to show a figure if any measurement does not match.

```
node test/verify.js
```

This builds every construction type with thousands of random values and checks them all.

## Run it on your computer

Open `index.html` in a browser. There is nothing to install or build.

## Keyboard

Space: play or pause. Left and right arrows: previous and next step. Escape: leave full screen.
