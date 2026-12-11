import { TRIADS, triadById, TRIAD_MODES, TRIAD_DEFAULTS, triadPairs, triadCanRun, createTriadSession, triadSymbol } from './triads.js';
// Practice session engine: turns the settings into a stream of prompt cards.
// Works for both chapters: chords and scales.
import {
  CHORDS, PRACTICE_CHORDS, SCALES, INTERVALS, chordById, scaleById, spellChord, spellInterval, chordSymbol,
  scaleName, describeChange,
} from './theory.js';

export const AREAS = [
  { value: 'neck', label: 'Whole neck', lo: [0, 11] },
  { value: 'low', label: 'Frets 0–5', lo: [0, 1] },
  { value: 'mid', label: 'Frets 4–10', lo: [4, 6] },
  { value: 'high', label: 'Frets 8–15', lo: [8, 11] },
];

export const STRING_SETS = [
  { value: 'all', label: 'All strings', strings: [0, 1, 2, 3, 4, 5], name: 'all strings' },
  { value: '654', label: '6–4', strings: [0, 1, 2], name: 'strings 6–4' },
  { value: '543', label: '5–3', strings: [1, 2, 3], name: 'strings 5–3' },
  { value: '432', label: '4–2', strings: [2, 3, 4], name: 'strings 4–2' },
  { value: '321', label: '3–1', strings: [3, 4, 5], name: 'strings 3–1' },
];

const rand = (n) => Math.floor(Math.random() * n);
const pick = (arr) => arr[rand(arr.length)];
const WIN = 4; // window = lo..lo+4 (five frets, one hand position)

const diffCount = (A, B) => B.filter((n) => !A.includes(n)).length + A.filter((n) => !B.includes(n)).length;

// ---- Chapter 1: chords ---------------------------------------------------

export const MODES = [
  { value: 'tones', label: 'Chord tones', desc: 'Play the chord in an area of the neck, or find one interval inside it.' },
  { value: 'change', label: 'Change one note', desc: 'Play one chord, then move a single note to turn it into another.' },
  { value: 'move', label: 'Move it around', desc: 'The same chord in four places up the neck.' },
];

export const DEFAULT_SETTINGS = {
  root: 9,
  chords: ['major', 'minor'],
  mode: 'tones',
  area: 'neck',
  strings: '432',
  pace: 0,
  labels: 'iv',
  hint: false,
};

// Pairs of chords that differ by exactly one note (changed or added).
export function onePairs(ids) {
  const out = [];
  for (const a of ids) {
    for (const b of ids) {
      if (a === b) continue;
      const A = chordById(a).semis;
      const B = chordById(b).semis;
      const added = B.filter((n) => !A.includes(n)).length;
      const removed = A.filter((n) => !B.includes(n)).length;
      if ((added === 1 && removed <= 1) || (added === 0 && removed === 1)) out.push([a, b]);
    }
  }
  return out;
}

// ---- Chapter 2: scales ---------------------------------------------------

export const SCALE_MODES = [
  { value: 'position', label: 'Play the scale', desc: 'Play the scale up and down in one area of the neck.' },
  { value: 'degree', label: 'Find a degree', desc: 'Find every ♭3, 5, ♭7… of the scale in the area.' },
  { value: 'inside', label: 'Chord inside the scale', desc: 'Play only the chord tones (1 3 5 7) hiding in the scale shape.' },
  { value: 'change', label: 'Change a few notes', desc: 'Play one scale, then change one to three notes to turn it into another.' },
  { value: 'move', label: 'Move it around', desc: 'The same scale in four places up the neck.' },
];

export const SCALE_DEFAULTS = {
  root: 9,
  scales: ['major', 'minor'],
  mode: 'position',
  area: 'neck',
  strings: 'all',
  pace: 0,
  labels: 'iv',
  hint: true,
};

// Scale pairs that are a short step apart (the lesson's changes, both ways).
export function scalePairs(ids) {
  const out = [];
  for (const a of ids) {
    for (const b of ids) {
      if (a === b) continue;
      const n = diffCount(scaleById(a).semis, scaleById(b).semis);
      const lesson = (a === 'major' && b === 'minor') || (a === 'minor' && b === 'major');
      if (n <= 3 || lesson) out.push([a, b]);
    }
  }
  return out;
}

// ---- Chapter configs -----------------------------------------------------

export const CHAPTER_PRACTICE = {
  chords: {
    id: 'chords',
    itemsKey: 'chords',
    all: PRACTICE_CHORDS,
    lookup: chordById,
    modes: MODES,
    defaults: DEFAULT_SETTINGS,
    store: 'guitarless.practice.v1',
    title: 'Chords to focus on',
    noun: 'chord',
    pairs: onePairs,
    name: (rootName, c) => chordSymbol(rootName, c),
  },
  scales: {
    id: 'scales',
    itemsKey: 'scales',
    all: SCALES,
    lookup: scaleById,
    modes: SCALE_MODES,
    defaults: SCALE_DEFAULTS,
    store: 'guitarless.scales.v1',
    title: 'Scales to focus on',
    noun: 'scale',
    pairs: scalePairs,
    name: (rootName, s) => scaleName(rootName, s),
  },
  triads: {
    id: 'triads',
    itemsKey: 'triads',
    all: TRIADS,
    lookup: triadById,
    modes: TRIAD_MODES,
    defaults: TRIAD_DEFAULTS,
    store: 'guitarless.triads.v2',
    title: 'Triads to focus on',
    noun: 'triad',
    pairs: triadPairs,
    name: (rootName, t) => triadSymbol(rootName, t),
    sub: (t) => t.tones.map((x) => x.label).join(' '),
    canRun: triadCanRun,
    createSession: createTriadSession,
  },
};

export const CHAPTER_LABELS = { chords: 'Chapter 1: Chords', scales: 'Chapter 2: Scales', triads: 'Chapter 3: Triads', modes: 'Chapter 4: Modes & Progressions' };

export function canRun(settings, cfg = CHAPTER_PRACTICE.chords) {
  if (cfg.canRun) return cfg.canRun(settings);
  const ids = settings[cfg.itemsKey] || [];
  if (!ids.length) return `Pick at least one ${cfg.noun}.`;
  if (settings.mode === 'change' && cfg.pairs(ids).length === 0)
    return cfg.id === 'chords'
      ? 'Change one note needs two chords that differ by one note, e.g. major + minor, or major + sus4.'
      : 'Change a few notes needs two related scales, e.g. major + Mixolydian, minor + Dorian, or minor pentatonic + blues.';
  return null;
}

export function createSession(settings, cfg = CHAPTER_PRACTICE.chords) {
  if (cfg.createSession) return cfg.createSession(settings);
  const area = AREAS.find((a) => a.value === settings.area) || AREAS[0];
  const set = STRING_SETS.find((s) => s.value === settings.strings) || STRING_SETS[0];
  const ids = settings[cfg.itemsKey];
  let count = 0;
  let last = null;
  let moveQueue = [];

  const chooseRoot = () => (settings.root === 'random' ? rand(12) : settings.root);
  const randomLo = () => area.lo[0] + rand(area.lo[1] - area.lo[0] + 1);

  function base(rootPc, item, lo, rootName) {
    const spelled = spellChord(rootPc, item);
    const rn = rootName || spelled.rootName;
    return {
      id: ++count,
      chapter: cfg.id,
      rootPc,
      rootName: rn,
      notes: item.semis.map((n) => spellInterval(rn, n)),
      chord: item, // the chord or scale being practised
      symbol: cfg.name(rn, item),
      lo,
      hi: lo + WIN,
      strings: set.strings,
      stringsName: set.name,
    };
  }

  function fresh() {
    let item, rootPc, lo, tries = 0;
    do {
      item = cfg.lookup(pick(ids));
      rootPc = chooseRoot();
      lo = randomLo();
      tries++;
    } while (last && last.chord.id === item.id && last.rootPc === rootPc && last.lo === lo && tries < 10);
    return base(rootPc, item, lo);
  }

  function target(c, t) {
    c.kind = 'target';
    c.target = t;
    c.instruction = `Find every ${INTERVALS[t].label} (${t === 0 ? 'root' : INTERVALS[t].name.toLowerCase()}): ${spellInterval(c.rootName, t)}`;
    return c;
  }

  // Chords: all tones, or one interval.
  function tones() {
    const c = fresh();
    if (Math.random() < 0.45) return target(c, pick(c.chord.semis));
    c.kind = 'tones';
    c.instruction = 'Play every chord tone in the area';
    return c;
  }

  // Scales
  function position() {
    const c = fresh();
    c.kind = 'tones';
    c.instruction = 'Play the scale up and down in the area';
    return c;
  }
  function degree() {
    const c = fresh();
    const choices = c.chord.semis.filter((n) => n !== 0);
    return target(c, Math.random() < 0.15 ? 0 : pick(choices));
  }
  function inside() {
    const c = fresh();
    const ch = chordById(c.chord.chord);
    c.kind = 'inside';
    c.inside = ch.semis;
    c.insideSymbol = chordSymbol(c.rootName, ch);
    c.instruction = `Play only the ${c.insideSymbol} chord tones (${ch.semis.map((n) => INTERVALS[n].label).join(' ')}) inside the scale`;
    return c;
  }

  function change() {
    const [a, b] = pick(cfg.pairs(ids));
    const rootPc = chooseRoot();
    const from = cfg.lookup(a);
    const rootName = spellChord(rootPc, from).rootName; // one spelling for both
    const c = base(rootPc, cfg.lookup(b), randomLo(), rootName);
    c.kind = 'change';
    c.from = from;
    c.fromSymbol = cfg.name(rootName, from);
    c.added = c.chord.semis.filter((n) => !from.semis.includes(n));
    c.removed = from.semis.filter((n) => !c.chord.semis.includes(n));
    c.changeText = describeChange(from.semis, c.chord.semis);
    c.instruction =
      cfg.id === 'chords'
        ? `Play ${c.fromSymbol}, then change one note to make ${c.symbol}`
        : `Play ${c.fromSymbol}, then change it into ${c.symbol}`;
    return c;
  }

  function move() {
    if (!moveQueue.length) {
      const item = cfg.lookup(pick(ids));
      const rootPc = chooseRoot();
      const [a, b] = area.lo;
      const n = Math.min(4, b - a + 1);
      const los = [];
      for (let i = 0; i < n; i++) los.push(Math.round(a + ((b - a) * i) / Math.max(1, n - 1)));
      moveQueue = [...new Set(los)].map((lo, i, arr) => ({ item, rootPc, lo, i, n: arr.length }));
    }
    const m = moveQueue.shift();
    const c = base(m.rootPc, m.item, m.lo);
    c.kind = 'tones';
    c.seq = `${m.i + 1} of ${m.n}`;
    c.instruction = m.i === 0 ? 'Play it here first' : `Same ${cfg.noun}, move up the neck`;
    return c;
  }

  const MAKERS = { tones, position, degree, inside, change, move };

  return {
    next() {
      const c = (MAKERS[settings.mode] || (cfg.id === 'chords' ? tones : position))();
      last = c;
      return c;
    },
  };
}

export { CHORDS, SCALES };
