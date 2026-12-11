// Chapter 4: the circle of modes and chord progressions.
import { spellTones } from './theory.js';
import { triadById, placeShapes } from './triads.js';

// Whole/half steps of the major scale (2 = whole step, 1 = half step).
export const MAJOR_STEPS = [2, 2, 1, 2, 2, 2, 1];
const MAJOR_SEMIS = [0, 2, 4, 5, 7, 9, 11];
export const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

const rotate = (arr, n) => [...arr.slice(n), ...arr.slice(0, n)];
const cumulative = (steps) => steps.slice(0, 6).reduce((acc, s) => [...acc, acc[acc.length - 1] + s], [0]);

// Interval label for scale degree k (0-based) at `semis` above the root.
function degreeLabel(k, semis) {
  const d = semis - MAJOR_SEMIS[k];
  return `${d < 0 ? '♭'.repeat(-d) : '♯'.repeat(d)}${k + 1}`;
}

const MODE_INFO = [
  { id: 'ionian', name: 'Ionian', alias: 'the major scale', sound: 'Bright and settled: the major scale.', compare: 'Major' },
  { id: 'dorian', name: 'Dorian', alias: null, sound: 'Minor, but warmer: the 6 lifts it.', compare: 'Minor with 6' },
  { id: 'phrygian', name: 'Phrygian', alias: null, sound: 'Dark and tense: the ♭2 is right above the root.', compare: 'Minor with ♭2' },
  { id: 'lydian', name: 'Lydian', alias: null, sound: 'Dreamy and floating: the ♯4.', compare: 'Major with ♯4' },
  { id: 'mixolydian', name: 'Mixolydian', alias: null, sound: 'Major and bluesy: the ♭7.', compare: 'Major with ♭7' },
  { id: 'aeolian', name: 'Aeolian', alias: 'the natural minor scale', sound: 'Sad and familiar: the natural minor scale.', compare: 'Minor' },
  { id: 'locrian', name: 'Locrian', alias: null, sound: 'Unstable: the ♭5 means its home chord is diminished.', compare: 'Minor with ♭2 and ♭5' },
];

export const QUALITY = {
  major: { id: 'major', name: 'major', short: 'maj', suffix: '', cls: 'q-maj' },
  minor: { id: 'minor', name: 'minor', short: 'min', suffix: 'm', cls: 'q-min' },
  dim: { id: 'dim', name: 'diminished', short: 'dim', suffix: '°', cls: 'q-dim' },
};

export const MODES = MODE_INFO.map((info, i) => {
  const steps = rotate(MAJOR_STEPS, i);
  const semis = cumulative(steps);
  const third = semis[2];
  const fifth = semis[4];
  const quality = third === 4 ? 'major' : fifth === 6 ? 'dim' : 'minor';
  return {
    ...info,
    index: i,
    degree: ROMAN[i],
    steps,
    semis,
    labels: semis.map((s, k) => degreeLabel(k, s)),
    third,
    fifth,
    quality,
    // Step from this mode's root to the next mode's root (the arrows on the circle).
    toNext: MAJOR_STEPS[i],
  };
});

// Roman numeral for a chord: upper case major, lower case minor, ° diminished.
export function chordNumeral(i) {
  const q = MODES[i % 7].quality;
  const r = ROMAN[i % 7];
  return q === 'major' ? r : q === 'minor' ? r.toLowerCase() : `${r.toLowerCase()}°`;
}

const fmtStep = (s) => (s === 2 ? '1' : s === 1 ? '½' : s === 3 ? '1½' : String(s / 2));
export const stepText = fmtStep;
export const thirdText = (semis) => (semis === 4 ? '2' : '1½');

// Everything in one major key: notes, modes and the chord on each degree.
export function diatonic(keyPc) {
  const sp = spellTones(keyPc, MAJOR_SEMIS.map((s, k) => ({ semis: s, degree: k + 1 })));
  const notes = sp.notes;
  return MODES.map((m, i) => {
    const pc = (keyPc + MAJOR_SEMIS[i]) % 12;
    const chordNotes = [notes[i], notes[(i + 2) % 7], notes[(i + 4) % 7]];
    const q = QUALITY[m.quality];
    return {
      index: i,
      degree: ROMAN[i],
      numeral: chordNumeral(i),
      note: notes[i],
      pc,
      mode: m,
      quality: q,
      symbol: notes[i] + q.suffix,
      chordNotes,
      // Gaps when stacking every other note of the key: [3rd, then 5th above it].
      gaps: [m.semis[2], m.semis[4] - m.semis[2]],
      triad: triadById(m.quality),
    };
  });
}
export const keyNotes = (keyPc) => diatonic(keyPc).map((d) => d.note);

// Progression slots: 0..7, where 7 is the I an octave up (degree 8).
export const SLOT_DEGREES = [0, 1, 2, 3, 4, 5, 6, 7];
export const slotLabel = (d) => (d === 7 ? 'I (8)' : chordNumeral(d));
export const slotRoman = (d) => (d === 7 ? 'VIII' : ROMAN[d]);

// Pick a triad shape for each chord, each one close to the last (smooth movement).
export function voiceProgression(keyPc, degrees, setId = '321') {
  const chords = diatonic(keyPc);
  let prev = null;
  let first = null;
  return degrees.map((d, n) => {
    const c = chords[d % 7];
    const options = [0, 1, 2].flatMap((inv) => placeShapes(c.pc, c.triad, inv, setId)).filter((s) => s.lo >= 1 || s.hi <= 4);
    const target = prev ? prev.lo : 5;
    let best = options.sort((a, b) => Math.abs(a.lo - target) - Math.abs(b.lo - target) || a.lo - b.lo)[0];
    // Degree 8 sits above the first I when it can.
    if (d === 7 && first) {
      const higher = options.filter((s) => s.lo > first.lo).sort((a, b) => a.lo - b.lo)[0];
      if (higher) best = higher;
    }
    if (!first) first = best;
    prev = best;
    return { degree: d, chord: c, shape: best };
  });
}

// ---- Practice ------------------------------------------------------------

export const MODES_DEFAULTS = {
  root: 7,
  method: 'guitar',
  setId: '321',
  labels: 'iv',
  quizTypes: ['chord', 'mode', 'quality'],
};

export const MODES_QUIZ_TYPES = [
  { value: 'chord', label: 'Name the chord', desc: 'In the key of D, what is the vi chord?' },
  { value: 'mode', label: 'Which mode', desc: 'Which mode starts on the 3rd degree? What is its formula?' },
  { value: 'quality', label: 'Major, minor or diminished', desc: 'Read the steps to the 3rd and 5th and name the chord quality.' },
];

const rand = (n) => Math.floor(Math.random() * n);
const pick = (arr) => arr[rand(arr.length)];
const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5);

// A random progression following the table: I, then one of II–VII, then any two of 1–8.
export function randomProgression() {
  return [0, 1 + rand(6), rand(8), rand(8)];
}

export function createModesQuiz(settings) {
  let count = 0;
  const types = settings.quizTypes.length ? settings.quizTypes : ['chord'];
  const chooseKey = () => (settings.root === 'random' ? rand(12) : settings.root);
  const MAKERS = {
    chord() {
      const keyPc = chooseKey();
      const chords = diatonic(keyPc);
      const i = 1 + rand(6);
      const c = chords[i];
      const wrongQuality = Object.values(QUALITY).filter((q) => q.id !== c.quality.id).map((q) => c.note + q.suffix);
      const others = shuffle(chords.filter((x) => x.index !== i).map((x) => x.symbol)).slice(0, 1);
      const choices = shuffle([c.symbol, ...shuffle(wrongQuality).slice(0, 2), ...others]);
      return {
        id: ++count, type: 'chord', keyPc, keyName: chords[0].note, chord: c, chords,
        prompt: `In the key of ${chords[0].note} major, what is the ${c.degree} chord?`,
        choices, answer: c.symbol,
      };
    },
    mode() {
      const i = rand(7);
      const m = MODES[i];
      const choices = shuffle([m.name, ...shuffle(MODES.filter((x) => x.index !== i).map((x) => x.name)).slice(0, 3)]);
      return {
        id: ++count, type: 'mode', mode: m,
        prompt: `Which mode starts on degree ${m.degree} of the major scale?`,
        choices, answer: m.name,
      };
    },
    quality() {
      const i = rand(7);
      const m = MODES[i];
      return {
        id: ++count, type: 'quality', mode: m,
        prompt: 'These are the steps of a mode. Is its home chord major, minor or diminished?',
        choices: ['major', 'minor', 'diminished'], answer: QUALITY[m.quality].name,
      };
    },
  };
  return { next: () => MAKERS[pick(types)]() };
}
