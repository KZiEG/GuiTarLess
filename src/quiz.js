// "Tap the answer" quiz: questions about which intervals/notes make a chord or scale.
import { INTERVALS, spellChord, spellInterval } from './theory.js';

export const QUIZ_TYPES = [
  { value: 'build', label: 'Build it', desc: 'Tap every note (or interval) in the chord or scale.' },
  { value: 'name', label: 'Name the intervals', desc: 'See the notes, tap their intervals, then pick the name.' },
  { value: 'odd', label: 'Odd one out', desc: 'One note is wrong. Find it.' },
  { value: 'change', label: 'What changed', desc: 'Going from one to another: tap the notes that change.' },
];

export const QUIZ_DEFAULTS = {
  method: 'guitar', // 'guitar' | 'tap'
  quizTypes: ['build', 'name', 'odd', 'change'],
  answerWith: 'notes', // 'notes' | 'intervals'
  quizHints: true,
};

const rand = (n) => Math.floor(Math.random() * n);
const pick = (arr) => arr[rand(arr.length)];
const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5);

// The 12 columns of the answer grid: root to major 7th.
export const COLUMNS = INTERVALS.slice(0, 12).map((iv) => iv.semis);

export function quizProblem(settings, cfg) {
  const ids = settings[cfg.itemsKey] || [];
  if (!ids.length) return `Pick at least one ${cfg.noun}.`;
  const types = settings.quizTypes || [];
  if (!types.length) return 'Pick at least one question type.';
  if (types.length === 1 && types[0] === 'change' && cfg.pairs(ids).length === 0)
    return `“What changed” needs two related ${cfg.noun}s, e.g. ${cfg.id === 'chords' ? 'major + minor' : 'major + Mixolydian'}.`;
  if (types.length === 1 && types[0] === 'name' && cfg.all.length < 2) return 'Not enough choices.';
  return null;
}

export function createQuiz(settings, cfg) {
  const ids = settings[cfg.itemsKey];
  const pairs = cfg.pairs(ids);
  let types = settings.quizTypes.filter((t) => t !== 'change' || pairs.length);
  if (!types.length) types = ['build'];
  let count = 0;
  let last = null;

  const chooseRoot = () => (settings.root === 'random' ? rand(12) : settings.root);

  function setup(item, rootPc, rootName) {
    const rn = rootName || spellChord(rootPc, item).rootName;
    return {
      id: ++count,
      rootPc,
      rootName: rn,
      item,
      name: cfg.name(rn, item),
      noteOf: (n) => spellInterval(rn, n),
    };
  }

  function build() {
    const q = setup(cfg.lookup(pick(ids)), chooseRoot());
    q.type = 'build';
    q.answer = q.item.semis;
    q.prompt = `Tap the ${settings.answerWith === 'notes' ? 'notes' : 'intervals'} in ${q.name}`;
    return q;
  }

  function name() {
    const q = setup(cfg.lookup(pick(ids)), chooseRoot());
    q.type = 'name';
    q.answer = q.item.semis;
    q.shown = q.item.semis.map((n) => q.noteOf(n));
    // Choices: the right one plus up to 3 others from the whole chapter.
    const others = shuffle(cfg.all.filter((x) => x.id !== q.item.id)).slice(0, 3);
    q.choices = shuffle([q.item, ...others]).map((x) => ({ id: x.id, label: cfg.name(q.rootName, x) }));
    q.prompt = 'Tap the interval of each note, then pick the name';
    return q;
  }

  function odd() {
    let q, wrong, tries = 0;
    do {
      q = setup(cfg.lookup(pick(ids)), chooseRoot());
      const t = pick(q.item.semis.filter((n) => n !== 0));
      const options = [t - 1, t + 1].filter((n) => n > 0 && n < 12 && !q.item.semis.includes(n));
      if (options.length) {
        wrong = { replaced: t, by: pick(options) };
      }
      tries++;
    } while (!wrong && tries < 20);
    q.type = 'odd';
    q.wrong = wrong;
    q.list = q.item.semis.map((n) => (n === wrong.replaced ? wrong.by : n)).sort((a, b) => a - b);
    q.answer = [wrong.by];
    q.prompt = `One of these is not in ${q.name}. Tap it.`;
    return q;
  }

  function change() {
    const [a, b] = pick(pairs);
    const from = cfg.lookup(a);
    const to = cfg.lookup(b);
    const rootPc = chooseRoot();
    const rn = spellChord(rootPc, from).rootName;
    const q = setup(to, rootPc, rn);
    q.type = 'change';
    q.from = from;
    q.fromName = cfg.name(rn, from);
    q.removed = from.semis.filter((n) => !to.semis.includes(n));
    q.added = to.semis.filter((n) => !from.semis.includes(n));
    q.answer = [...q.removed, ...q.added];
    q.prompt = `${q.fromName} → ${q.name}: tap every note that changes (the ones taken out and the ones put in)`;
    return q;
  }

  const MAKERS = { build, name, odd, change };

  return {
    next() {
      let q, tries = 0;
      do {
        q = MAKERS[pick(types)]();
        tries++;
      } while (last && q.type === last.type && q.name === last.name && tries < 8);
      last = q;
      return q;
    },
  };
}

// Mark an answer. picked: semitone numbers tapped. Returns per-column marks and feedback lines.
export function grade(q, picked, choiceId) {
  const want = new Set(q.answer);
  const got = new Set(picked);
  const correct = [...got].filter((n) => want.has(n));
  const wrong = [...got].filter((n) => !want.has(n));
  const missed = [...want].filter((n) => !got.has(n));
  const notes = [];
  const iv = (n) => `${q.noteOf(n)} (${INTERVALS[n].label})`;

  if (q.type === 'build' || q.type === 'name') {
    for (const w of wrong) {
      const same = q.answer.find((n) => INTERVALS[n].degree === INTERVALS[w].degree);
      notes.push(
        same != null
          ? `${q.noteOf(w)} is the ${INTERVALS[w].label} (${INTERVALS[w].name.toLowerCase()}). ${q.name} uses the ${INTERVALS[same].label}: ${q.noteOf(same)}.`
          : `${iv(w)} is not in ${q.name}.`,
      );
    }
    if (missed.length) notes.push(`Missing: ${missed.map(iv).join(', ')}.`);
  }
  if (q.type === 'odd') {
    const r = q.wrong.replaced;
    notes.push(`${iv(q.wrong.by)} is the odd one out. ${q.name} has the ${INTERVALS[r].label} (${INTERVALS[r].name.toLowerCase()}): ${q.noteOf(r)}.`);
  }
  if (q.type === 'change') {
    if (wrong.length) notes.push(`${wrong.map(iv).join(', ')} ${wrong.length > 1 ? 'stay' : 'stays'} the same in both.`);
    const parts = [];
    if (q.removed.length) parts.push(`take out ${q.removed.map(iv).join(', ')}`);
    if (q.added.length) parts.push(`put in ${q.added.map(iv).join(', ')}`);
    notes.push(`From ${q.fromName} to ${q.name}: ${parts.join(', then ')}.`);
  }

  let nameOk = true;
  if (q.type === 'name') {
    nameOk = choiceId === q.item.id;
    if (!nameOk) notes.push(`The name is ${q.name}.`);
  }
  const ok = wrong.length === 0 && missed.length === 0 && nameOk;
  return { ok, correct, wrong, missed, notes };
}
