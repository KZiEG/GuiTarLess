# GuiTarLess

Learn guitar theory and practise it on the instrument, with each lesson tied directly to what you play.

**Live app:** https://kzieg.github.io/guitarless/ (add it to your Home Screen to use it like an app, even offline)

## What's in it

Use the **Chapter** dropdown at the top of Learn and Practice to switch between **Chapter 1: Chords**, **Chapter 2: Scales** and **Chapter 3: Triads** and **Chapter 4: Modes & Progressions**. Every chapter's Learn page opens with a **Key ideas** summary (formula tables, where each interval sits, and patterns to notice).

**Intervals (foundation)**
- *Root to octave on one string*: pick a root and step through all 13 intervals (root, ♭2, 2, ♭3, 3, 4, ♭5, 5, ♭6, 6, ♭7, 7, octave), each with its semitone count, sound and role in chords. One fret = one semitone.
- *Intervals across strings*: tap anywhere to place a root and see each interval's shape on the other strings, including why shapes move up a fret when they cross from the G string to the B string. "All intervals" maps every interval around the root.

**Chapter 1 – Building chords from intervals**
Start with root + 5th (a power chord) and change one interval at a time: major (1 3 5), minor (1 ♭3 5), sus2 (1 2 5), sus4 (1 4 5), major 7 (1 3 5 7), dominant 7 (1 3 5 ♭7), minor 7 (1 ♭3 5 ♭7). Each step shows what changed on the whole neck or in one position. Finish by building your own chord from interval toggles.

**Chapter 2 – Building scales from intervals**
Start with the major scale (W W H W W W H) and change a few intervals at a time: natural minor, major pentatonic, minor pentatonic, blues, Mixolydian, Dorian and harmonic minor. Each step shows the step pattern, the notes in the chosen key, what changed, and the chord hiding inside the scale (e.g. Mixolydian contains a dominant 7).

**Chapter 3 – Triads on three strings**
Major, minor, diminished and augmented triads as stacked 3rds, their three inversions, and the hand shapes on the G–B–e strings (plus 6–5–4 and 5–4–3). Shapes are shown by interval and as fret patterns relative to the bottom note (e.g. major root position = 0, −1, −3), then all of them in order up the neck. Practice: *Play the inversion*, *Walk the neck*, *Switch quality* (move one note: major ↔ minor, minor ↔ diminished, major ↔ augmented). Quiz: *Name the shape*, *Find the interval*, *Next inversion*.

**Chapter 4 – The circle of modes and chord progressions**
Key ideas: the seven modes drawn as a circle (with the whole/half steps between their roots), each mode as a row of steps with brackets showing the 3rd and 5th, and how the two views fit together. Learn: pick a key to see its seven notes, modes and chords (I ii iii IV V vi vii°), why each chord is major, minor or diminished (including why vii is diminished), then build a four-chord progression (I, then II–VII, then any two of 1–8) and play it as triads that sit close together. Practice: play random progressions from Roman numerals, or a quiz (name the chord, which mode, major/minor/diminished from the steps).

**Practice (all chapters)**
Pick a root (or random), the chords to focus on, the area of the neck and the strings. The app shows a prompt, you play it on your guitar, then it reveals the answer with every note labelled by interval. Hands-free: tap anywhere to move on, or set a timer. Modes:
- *Chord tones*: play every chord tone in the area, or find just one interval (e.g. every ♭3).
- *Change one note*: play one chord, then move a single note to turn it into another (e.g. G → Gsus4).
- *Move it around*: the same chord in four positions up the neck.

**Tap the answer** (switch at the top of Practice): an on-screen quiz for either chapter. Answer with note names or interval symbols. Question types: *Build it* (tap every note in Am / A Dorian), *Name the intervals* (see the notes, tap their intervals, pick the name), *Odd one out* (one note is wrong), *What changed* (tap the notes that change from one chord/scale to another). Every answer is explained, with score and streak.

Scales practice: *Play the scale*, *Find a degree*, *Chord inside the scale*, *Change a few notes* (e.g. major → Mixolydian), *Move it around*.

"Why? Learn this" on any answer jumps to that chord in Lesson 2.

## Development

```bash
npm install
npm run dev      # local dev server
npm run build    # production build in dist/
npm run icons    # redraw the app icons (Python + Pillow)
```

| File | What it does |
|---|---|
| `src/theory.js` | Intervals, chord formulas, note spelling, fretboard maths. |
| `src/practice.js` | Practice session engine for both chapters: turns the settings into prompt cards. |
| `src/quiz.js` | Tap-the-answer quiz: question generation and grading. |
| `src/audio.js` | Synthesized plucked-string sound (no samples). |
| `src/components/Fretboard.jsx` | The SVG fretboard used everywhere. |
| `src/pages/` | Intervals, Chords, Scales and Practice screens. |
| `public/sw.js`, `public/manifest.webmanifest` | Home Screen / offline support. |

Pushing to `main` builds and deploys to GitHub Pages (`.github/workflows/deploy.yml`).
