import React, { useMemo, useRef, useState } from 'react';
import { Chips, KeyPicker, Section, Segmented } from '../components/ui.jsx';
import { StepRow, ProgressionShapes } from '../components/ModeViz.jsx';
import {
  MODES_DEFAULTS, MODES_QUIZ_TYPES, QUALITY, diatonic, voiceProgression, randomProgression, slotLabel, createModesQuiz,
} from '../modes.js';
import { TRIAD_SETS, setById } from '../triads.js';
import { strum, unlockAudio } from '../audio.js';
import { playProgression } from './Modes.jsx';

const STORE = 'guitarless.modes.v1';
function load() {
  try {
    const raw = localStorage.getItem(STORE);
    if (raw) return { ...MODES_DEFAULTS, ...JSON.parse(raw) };
  } catch (e) { /* storage unavailable */ }
  return { ...MODES_DEFAULTS };
}

export default function ModesPractice({ onLearn }) {
  const [settings, setSettings] = useState(load);
  const [running, setRunning] = useState(false);
  const set = (patch) => setSettings((s) => {
    const n = { ...s, ...patch };
    try { localStorage.setItem(STORE, JSON.stringify(n)); } catch (e) { /* ignore */ }
    return n;
  });
  const tap = settings.method === 'tap';
  const problem = tap && !settings.quizTypes.length ? 'Pick at least one question type.' : null;
  const learn = (f) => { setRunning(false); onLearn(f); };

  if (running && tap) return <ModesQuiz settings={settings} onEnd={() => setRunning(false)} onLearn={learn} />;
  if (running) return <ProgressionSession settings={settings} onEnd={() => setRunning(false)} onLearn={learn} />;

  return (
    <div className="page">
      <header className="page-head">
        <div className="kicker">Practice · Chapter 4: Modes &amp; Progressions</div>
        <h1>Set up a session</h1>
        <p className="lede">
          {tap
            ? 'A quiz on the screen: chords of a key, which mode is which, and reading the steps to tell major, minor and diminished.'
            : 'The app gives you a four-chord progression in Roman numerals. Work out the chords, play them as triads, then check the answer.'}
        </p>
      </header>

      <Section title="How do you want to practise?">
        <Segmented
          value={settings.method}
          onChange={(method) => set({ method })}
          options={[
            { value: 'guitar', label: 'Play on guitar' },
            { value: 'tap', label: 'Tap the answer' },
          ]}
        />
      </Section>

      <Section title="Key">
        <KeyPicker label="Key" value={settings.root} onChange={(root) => set({ root })} withRandom />
        {settings.root !== 'random' && (
          <div className="key-chords modes">
            {diatonic(settings.root).map((c) => (
              <div key={c.index} className="key-chord">
                <span className="muted">{c.numeral}</span>
                <span className={`key-chord-sym ${c.quality.cls}`}>{c.symbol}</span>
              </div>
            ))}
          </div>
        )}
      </Section>

      {tap ? (
        <Section title="Question types">
          <div className="mode-list">
            {MODES_QUIZ_TYPES.map((m) => {
              const on = settings.quizTypes.includes(m.value);
              return (
                <button
                  key={m.value}
                  className={`mode ${on ? 'on' : ''}`}
                  onClick={() => set({ quizTypes: on ? settings.quizTypes.filter((x) => x !== m.value) : [...settings.quizTypes, m.value] })}
                >
                  <div className="mode-name">{on ? '✓ ' : ''}{m.label}</div>
                  <div className="mode-desc">{m.desc}</div>
                </button>
              );
            })}
          </div>
        </Section>
      ) : (
        <Section title="Strings and labels">
          <div className="label">Play the triads on</div>
          <Chips small value={settings.setId} onChange={(setId) => set({ setId })} options={TRIAD_SETS.map((s) => ({ value: s.id, label: s.name }))} />
          <div className="label">Answer labels</div>
          <Segmented
            value={settings.labels}
            onChange={(labels) => set({ labels })}
            options={[
              { value: 'iv', label: 'Intervals' },
              { value: 'notes', label: 'Notes' },
            ]}
          />
          <div className="muted small-text">
            Progressions follow the Learn table: chord 1 is I, chord 2 is one of II–VII, chords 3 and 4 are any degree 1–8.
          </div>
        </Section>
      )}

      <div className="start-bar">
        {problem && <div className="warn">{problem}</div>}
        <button className="btn big wide" disabled={!!problem} onClick={() => { unlockAudio(); setRunning(true); }}>
          {tap ? 'Start the quiz' : 'Start practising'}
        </button>
      </div>
    </div>
  );
}

function makeCard(settings) {
  const keyPc = settings.root === 'random' ? Math.floor(Math.random() * 12) : settings.root;
  const degrees = randomProgression();
  return { keyPc, degrees, chords: diatonic(keyPc), voiced: voiceProgression(keyPc, degrees, settings.setId), t: Date.now() };
}

function ProgressionSession({ settings, onEnd, onLearn }) {
  const [card, setCard] = useState(() => makeCard(settings));
  const [shown, setShown] = useState(false);
  const [done, setDone] = useState(0);
  const [playing, setPlaying] = useState(null);
  const set = setById(settings.setId);
  const next = () => { setCard(makeCard(settings)); setShown(false); setDone((d) => d + 1); };

  return (
    <div className="session">
      <div className="session-top">
        <button className="btn ghost small" onClick={onEnd}>✕ End</button>
        <div className="session-count">{done} done</div>
        <span style={{ width: 70 }} />
      </div>
      <div className="session-body quiz-body">
        <div className="prompt-head">
          <div className="kicker">Key of {card.chords[0].note} major</div>
          <div className="prompt-symbol prog-prompt">{card.degrees.map((d) => slotLabel(d).replace(' (8)', '')).join(' – ')}</div>
          {shown && <div className="prompt-steps">{card.voiced.map((v) => v.chord.symbol).join(' – ')}</div>}
          <div className="prompt-instruction">
            {shown ? 'Check your chords and shapes' : `Work out the four chords, then play them as triads on strings ${set.short}`}
          </div>
        </div>
        {shown ? (
          <ProgressionShapes
            voiced={card.voiced}
            labels={settings.labels}
            set={set}
            active={playing}
            onPlay={(n) => strum(card.voiced[n].shape.midis)}
          />
        ) : (
          <div className="prog-hint muted small-text center">
            Upper case = major, lower case = minor, ° = diminished. Chord 1 is always the key's root.
          </div>
        )}
      </div>
      <div className="session-foot">
        <div className="session-actions">
          <button className="btn ghost" onClick={() => playProgression(card.voiced, setPlaying)}>▶ Hear it</button>
          {shown && (
            <button className="btn ghost" onClick={() => onLearn({ chapter: 'modes', rootPc: card.keyPc, degrees: card.degrees })}>
              Why? Learn this
            </button>
          )}
          <button className="btn" onClick={() => (shown ? next() : setShown(true))}>{shown ? 'Next ▶' : 'Show answer'}</button>
        </div>
      </div>
    </div>
  );
}

function ModesQuiz({ settings, onEnd, onLearn }) {
  const quiz = useRef(null);
  if (!quiz.current) quiz.current = createModesQuiz(settings);
  const [q, setQ] = useState(() => quiz.current.next());
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState({ right: 0, total: 0, streak: 0 });
  const result = picked != null;
  const ok = picked === q.answer;

  const choose = (c) => {
    if (result) return;
    setPicked(c);
    const good = c === q.answer;
    setScore((s) => ({ right: s.right + (good ? 1 : 0), total: s.total + 1, streak: good ? s.streak + 1 : 0 }));
    if (q.type === 'chord') {
      const shape = voiceProgression(q.keyPc, [q.chord.index], '321')[0].shape;
      if (shape) strum(shape.midis);
    }
  };
  const next = () => { setQ(quiz.current.next()); setPicked(null); };

  const explain = useMemo(() => {
    if (q.type === 'chord') {
      const c = q.chord;
      return `${q.keyName} major: ${q.chords.map((x) => x.note).join(' ')}. Degree ${c.degree} is ${c.note}, and every other note from it gives ${c.chordNotes.join(' – ')}: ${QUALITY[c.quality.id].name}, so ${c.symbol} (${c.numeral}).`;
    }
    const m = q.mode;
    if (q.type === 'mode') return `${m.name} starts on degree ${m.degree}: ${m.steps.map((s) => (s === 2 ? '1' : '½')).join(' ')}, which is ${m.labels.join(' ')}.`;
    return `${m.name}: ${m.third === 4 ? '2 whole steps to the 3rd (major 3rd)' : '1½ steps to the 3rd (minor 3rd)'}${m.fifth === 6 ? ' and only 3 to the 5th (♭5), so diminished' : m.third === 4 ? ', so major' : ', so minor'}.`;
  }, [q]);

  return (
    <div className="session quiz">
      <div className="session-top">
        <button className="btn ghost small" onClick={onEnd}>✕ End</button>
        <div className="session-count">{score.right}/{score.total} right{score.streak > 1 ? ` · streak ${score.streak}` : ''}</div>
        <span style={{ width: 70 }} />
      </div>
      <div className="session-body quiz-body">
        <div className="prompt-head">
          <div className="kicker">{MODES_QUIZ_TYPES.find((t) => t.value === q.type).label}</div>
          <div className="prompt-instruction">{q.prompt}</div>
        </div>
        {q.type === 'quality' && <StepRow mode={q.mode} showLabels={result} hideAnswer={!result} />}
        {q.type === 'mode' && result && <StepRow mode={q.mode} />}
        <div className="quiz-choices">
          {q.choices.map((c) => (
            <button
              key={c}
              className={`quiz-choice ${result ? (c === q.answer ? 'right' : picked === c ? 'wrong' : '') : ''}`}
              onClick={() => choose(c)}
            >
              {c}
            </button>
          ))}
        </div>
        {result && (
          <div className={`quiz-result ${ok ? 'ok' : 'bad'}`}>
            <div className="quiz-verdict">{ok ? 'Correct!' : 'Not quite'}</div>
            <p>{explain}</p>
          </div>
        )}
      </div>
      <div className="session-foot">
        <div className="session-actions">
          {result && (
            <button className="btn ghost" onClick={() => onLearn({ chapter: 'modes', rootPc: q.keyPc ?? 7 })}>Why? Learn this</button>
          )}
          {result && <button className="btn" onClick={next}>Next ▶</button>}
        </div>
      </div>
    </div>
  );
}
