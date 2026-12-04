// Chapter 3: triads on three neighbouring strings (G–B–e, 6–5–4 and 5–4–3).
import { OPEN_MIDI, KEYS, mod12, pcAt, spellTones, spellDegree } from './theory.js';

const T = (semis, label, degree, name) => ({ semis, label, degree, name });
const ROOT = T(0, '1', 1, 'root');

export const TRIADS = [
  { id: 'major', name: 'Major', suffix: '', tones: [ROOT, T(4, '3', 3, 'major 3rd'), T(7, '5', 5, 'perfect 5th')], parent: null },
  { id: 'minor', name: 'Minor', suffix: 'm', tones: [ROOT, T(3, '♭3', 3, 'minor 3rd'), T(7, '5', 5, 'perfect 5th')], parent: 'major' },
  { id: 'dim', name: 'Diminished', suffix: 'dim', tones: [ROOT, T(3, '♭3', 3, 'minor 3rd'), T(6, '♭5', 5, 'diminished 5th')], parent: 'minor' },
  { id: 'aug', name: 'Augmented', suffix: 'aug', tones: [ROOT, T(4, '3', 3, 'major 3rd'), T(8, '♯5', 5, 'augmented 5th')], parent: 'major' },
].map((t) => ({ ...t, semis: t.tones.map((x) => x.semis) }));
export const triadById = (id) => TRIADS.find((t) => t.id === id);

export const INVERSIONS = [
  { id: 0, name: 'Root position', short: 'Root', order: [0, 1, 2], bottom: 'the root' },
  { id: 1, name: '1st inversion', short: '1st', order: [1, 2, 0], bottom: 'the 3rd' },
  { id: 2, name: '2nd inversion', short: '2nd', order: [2, 0, 1], bottom: 'the 5th' },
];

export const TRIAD_SETS = [
  { id: '321', name: 'Strings G–B–e', short: 'G–B–e', strings: [3, 4, 5] },
  { id: '654', name: 'Strings 6–5–4', short: '6–5–4', strings: [0, 1, 2] },
  { id: '543', name: 'Strings 5–4–3', short: '5–4–3', strings: [1, 2, 3] },
];
export const setById = (id) => TRIAD_SETS.find((s) => s.id === id);

export const LOW_NAME = { 0: 'low E', 1: 'A', 3: 'G' };
export const GAP_NAMES = { 3: 'minor 3rd', 4: 'major 3rd', 5: 'perfect 4th', 6: 'tritone' };
export const GAP_SHORT = { 3: 'm3', 4: 'M3', 5: 'P4', 6: 'TT' };

export function toneClass(tone) {
  return { 0: 'iv-root', 3: 'iv-m3', 4: 'iv-3', 6: 'iv-tt', 7: 'iv-5', 8: 'iv-s5' }[tone.semis] || '';
}

// Bottom-to-top tones of an inversion, with the gap (in semitones) above each one.
export function stack(triad, invId) {
  const inv = INVERSIONS[invId];
  const tones = inv.order.map((i) => triad.tones[i]);
  const pitches = [0];
  for (let k = 1; k < 3; k++) {
    let d = mod12(tones[k].semis - tones[k - 1].semis);
    if (d === 0) d = 12;
    pitches.push(pitches[k - 1] + d);
  }
  return { tones, pitches, gaps: [pitches[1] - pitches[0], pitches[2] - pitches[1]] };
}

// Fret pattern relative to the bottom note, from the tuning of the string set.
// 6–5–4 and 5–4–3 are tuned a 4th apart, so they share patterns; on G–B–e the
// G→B gap is a major 3rd, so the note on the B string sits one fret higher.
export function shapeOffsets(triad, invId, setId = '654') {
  const { pitches } = stack(triad, invId);
  const st = setById(setId).strings;
  return pitches.map((p, k) => p - (OPEN_MIDI[st[k]] - OPEN_MIDI[st[0]]));
}
export const fmtOffsets = (o) => o.map((x) => (x === 0 ? '0' : x > 0 ? `+${x}` : `−${-x}`)).join(', ');

export function spellTriad(rootPc, triad) {
  return spellTones(rootPc, triad.tones);
}
export const triadSymbol = (rootName, triad) => `${rootName}${triad.suffix}`;
export const triadLong = (rootName, triad) => `${rootName} ${triad.name.toLowerCase()}`;

// Every place this inversion fits on the neck (frets 0..maxFret).
export function placeShapes(rootPc, triad, invId, setId, maxFret = 15) {
  const set = setById(setId);
  const low = set.strings[0];
  const { tones, pitches } = stack(triad, invId);
  const offsets = shapeOffsets(triad, invId, setId);
  const bottomPc = mod12(rootPc + tones[0].semis);
  const base = mod12(bottomPc - pcAt(low, 0));
  const out = [];
  for (let b = base; b <= maxFret; b += 12) {
    const frets = offsets.map((o) => b + o);
    if (Math.min(...frets) < 0 || Math.max(...frets) > maxFret) continue;
    const bottomMidi = OPEN_MIDI[low] + b;
    out.push({
      inv: invId,
      setId,
      bottomFret: b,
      frets,
      lo: Math.min(...frets),
      hi: Math.max(...frets),
      positions: frets.map((f, k) => ({ s: set.strings[k], f, tone: tones[k] })),
      midis: pitches.map((p) => bottomMidi + p),
    });
  }
  return out;
}

// All three inversions of one triad on one string set, in order up the neck.
export function shapesUpTheNeck(rootPc, triad, setId, maxFret = 15) {
  return [0, 1, 2].flatMap((i) => placeShapes(rootPc, triad, i, setId, maxFret)).sort((a, b) => a.lo - b.lo || a.bottomFret - b.bottomFret);
}

// ---- Practice on guitar -------------------------------------------------

export const TRIAD_MODES = [
  { value: 'inversion', label: 'Play the inversion', desc: 'Play a triad in a given inversion and string set. The answer shows the shape labelled by interval.' },
  { value: 'walk', label: 'Walk the neck', desc: 'One triad through all its inversions, going up the neck.' },
  { value: 'switch', label: 'Switch quality', desc: 'Keep the shape and move one note: major ↔ minor, minor ↔ diminished, major ↔ augmented.' },
];

export const TRIAD_AREAS = [
  { value: 'neck', label: 'Whole neck', range: [0, 15] },
  { value: 'low', label: 'Frets 0–5', range: [0, 5] },
  { value: 'mid', label: 'Frets 4–10', range: [4, 10] },
  { value: 'high', label: 'Frets 8–15', range: [8, 15] },
];

export const TRIAD_DEFAULTS = {
  root: 7,
  triads: ['major', 'minor'],
  mode: 'inversion',
  inversions: [0, 1, 2],
  sets: ['321'],
  area: 'neck',
  pace: 0,
  labels: 'iv',
  hint: false,
  method: 'guitar',
  quizTypes: ['nameshape', 'find', 'next'],
};

// Triads one note apart (the note that moves keeps the shape).
export function triadPairs(ids) {
  const out = [];
  for (const a of ids) for (const b of ids) {
    if (a === b) continue;
    const A = triadById(a).semis;
    const B = triadById(b).semis;
    if (B.filter((n) => !A.includes(n)).length === 1) out.push([a, b]);
  }
  return out;
}

export function triadCanRun(settings) {
  if (!settings.triads.length) return 'Pick at least one triad.';
  if (!settings.sets.length) return 'Pick at least one string set.';
  if (settings.method !== 'tap' && !settings.inversions.length) return 'Pick at least one inversion.';
  if (settings.method !== 'tap' && settings.mode === 'switch' && !triadPairs(settings.triads).length)
    return 'Switch quality needs two triads one note apart: major + minor, minor + diminished, or major + augmented.';
  if (settings.method === 'tap' && !settings.quizTypes.length) return 'Pick at least one question type.';
  return null;
}

const rand = (n) => Math.floor(Math.random() * n);
const pick = (arr) => arr[rand(arr.length)];

function inArea(shape, settings) {
  const a = TRIAD_AREAS.find((x) => x.value === settings.area) || TRIAD_AREAS[0];
  return shape.lo >= a.range[0] && shape.hi <= a.range[1];
}

function cardFor(rootPc, triad, shape, extra = {}) {
  const sp = spellTriad(rootPc, triad);
  const set = setById(shape.setId);
  const { tones, gaps } = stack(triad, shape.inv);
  const inv = INVERSIONS[shape.inv];
  const lo = Math.max(0, shape.lo - 1);
  const hi = Math.max(lo + 4, shape.hi + 1);
  return {
    chapter: 'triads',
    rootPc,
    rootName: sp.rootName,
    chord: { id: triad.id, semis: tones.map((t) => t.semis) },
    triad,
    inv,
    formula: { semis: tones.map((t) => t.semis), labels: tones.map((t) => t.label), classes: tones.map(toneClass) },
    notes: tones.map((t) => spellDegree(sp.rootName, t.semis, t.degree)),
    symbol: triadSymbol(sp.rootName, triad),
    sub: inv.name,
    shape,
    gaps,
    lo,
    hi,
    strings: set.strings,
    stringsName: `strings ${set.short}`,
    ...extra,
  };
}

export function createTriadSession(settings) {
  let count = 0;
  let queue = [];
  const chooseRoot = () => (settings.root === 'random' ? rand(12) : settings.root);

  function randomShape(triad, rootPc, invs = settings.inversions) {
    const options = settings.sets.flatMap((sid) => invs.flatMap((i) => placeShapes(rootPc, triad, i, sid))).filter((s) => inArea(s, settings));
    return options.length ? pick(options) : null;
  }

  function inversion() {
    for (let tries = 0; tries < 30; tries++) {
      const triad = triadById(pick(settings.triads));
      const rootPc = chooseRoot();
      const shape = randomShape(triad, rootPc);
      if (!shape) continue;
      const c = cardFor(rootPc, triad, shape, { kind: 'tones' });
      c.instruction = `Play the ${c.inv.name.toLowerCase()} (${c.formula.labels[0]} on the bottom)`;
      return c;
    }
    return null;
  }

  function walk() {
    if (!queue.length) {
      for (let tries = 0; tries < 30 && !queue.length; tries++) {
        const triad = triadById(pick(settings.triads));
        const rootPc = chooseRoot();
        const setId = pick(settings.sets);
        const shapes = shapesUpTheNeck(rootPc, triad, setId).filter((s) => inArea(s, settings)).slice(0, 4);
        if (shapes.length >= 2) queue = shapes.map((shape, i) => ({ triad, rootPc, shape, i, n: shapes.length }));
      }
    }
    const m = queue.shift();
    const c = cardFor(m.rootPc, m.triad, m.shape, { kind: 'tones', seq: `${m.i + 1} of ${m.n}` });
    c.instruction = m.i === 0 ? `Start with the ${c.inv.name.toLowerCase()}` : `Next one up the neck: ${c.inv.name.toLowerCase()} (${c.formula.labels[0]} on the bottom)`;
    return c;
  }

  function switchQ() {
    const pairs = triadPairs(settings.triads);
    for (let tries = 0; tries < 30; tries++) {
      const [a, b] = pick(pairs);
      const from = triadById(a);
      const to = triadById(b);
      const rootPc = chooseRoot();
      const fromShape = randomShape(from, rootPc);
      if (!fromShape) continue;
      // Same inversion and strings, the nearest place on the neck.
      const near = placeShapes(rootPc, to, fromShape.inv, fromShape.setId).sort(
        (x, y) => Math.abs(x.lo - fromShape.lo) - Math.abs(y.lo - fromShape.lo),
      )[0];
      if (!near) continue;
      const c = cardFor(rootPc, to, near, { kind: 'change' });
      c.fromSymbol = triadSymbol(c.rootName, from);
      c.fromShape = fromShape;
      const moved = from.tones.find((t) => !to.semis.includes(t.semis));
      const into = to.tones.find((t) => !from.semis.includes(t.semis));
      c.added = [into.semis];
      c.removed = [moved.semis];
      c.changeText = `${moved.label} → ${into.label}: that note moves ${Math.abs(into.semis - moved.semis)} fret ${into.semis > moved.semis ? 'up' : 'down'}. The other two stay put.`;
      c.instruction = `Play ${c.fromSymbol} in ${c.inv.name.toLowerCase()}, then move one note to make ${c.symbol}`;
      return c;
    }
    return null;
  }

  return {
    next() {
      const make = settings.mode === 'walk' ? walk : settings.mode === 'switch' ? switchQ : inversion;
      const c = make() || inversion();
      c.id = ++count;
      return c;
    },
  };
}

// ---- Tap the answer ------------------------------------------------------

export const TRIAD_QUIZ_TYPES = [
  { value: 'nameshape', label: 'Name the shape', desc: 'Three dots, no labels: which triad and which inversion?' },
  { value: 'find', label: 'Find the interval', desc: 'Tap the root, the 3rd or the 5th inside a shape.' },
  { value: 'next', label: 'Next inversion', desc: 'Here is one shape. Tap where the next inversion up the neck starts.' },
];

export function createTriadQuiz(settings) {
  let count = 0;
  const chooseRoot = () => (settings.root === 'random' ? rand(12) : settings.root);
  const types = settings.quizTypes.length ? settings.quizTypes : ['nameshape'];

  function anyShape(maxLo = 15) {
    for (let tries = 0; tries < 50; tries++) {
      const triad = triadById(pick(settings.triads));
      const rootPc = chooseRoot();
      const inv = rand(3);
      const shapes = placeShapes(rootPc, triad, inv, pick(settings.sets)).filter((s) => s.lo <= maxLo);
      if (shapes.length) return { triad, rootPc, shape: pick(shapes) };
    }
    return null;
  }

  function base(type, triad, rootPc, shape) {
    const sp = spellTriad(rootPc, triad);
    const { tones, gaps } = stack(triad, shape.inv);
    return {
      id: ++count,
      type,
      triad,
      rootPc,
      rootName: sp.rootName,
      shape,
      tones,
      gaps,
      inv: INVERSIONS[shape.inv],
      set: setById(shape.setId),
    };
  }

  const MAKERS = {
    nameshape() {
      const { triad, rootPc, shape } = anyShape();
      const q = base('nameshape', triad, rootPc, shape);
      q.prompt = 'Which triad is this, and which inversion?';
      return q;
    },
    find() {
      const { triad, rootPc, shape } = anyShape();
      const q = base('find', triad, rootPc, shape);
      q.target = pick(triad.tones);
      // Augmented looks the same from every note, so name the root to make it answerable.
      q.named = triad.id === 'aug';
      const what = q.target.semis === 0 ? 'root (1)' : q.target.degree === 3 ? `3rd (${q.target.label})` : `5th (${q.target.label})`;
      q.prompt = q.named
        ? `This is ${triadLong(q.rootName, triad)}. Tap the ${what}.`
        : `This is a ${triad.name.toLowerCase()} triad. Tap the ${what}.`;
      return q;
    },
    next() {
      for (let tries = 0; tries < 50; tries++) {
        const { triad, rootPc, shape } = anyShape(9);
        const all = shapesUpTheNeck(rootPc, triad, shape.setId);
        const nxt = all.filter((s) => s.bottomFret > shape.bottomFret).sort((a, b) => a.bottomFret - b.bottomFret)[0];
        if (!nxt) continue;
        const q = base('next', triad, rootPc, shape);
        q.next = nxt;
        q.nextInv = INVERSIONS[nxt.inv];
        q.prompt = `This is ${triadLong(q.rootName, triad)}, ${q.inv.name.toLowerCase()}. Where does the next inversion up the neck start? Tap its bottom note on the ${LOW_NAME[q.set.strings[0]]} string.`;
        return q;
      }
      return MAKERS.nameshape();
    },
  };

  return { next: () => MAKERS[pick(types)]() };
}
