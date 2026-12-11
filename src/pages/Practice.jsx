import React, { useCallback, useEffect, useRef, useState } from 'react';
import Fretboard from '../components/Fretboard.jsx';
import IntervalRuler from '../components/IntervalRuler.jsx';
import { Chips, KeyPicker, Section, Formula, Segmented, Callout, Pill } from '../components/ui.jsx';
import { INTERVALS, KEYS, spellChord, chordPositions, intervalClass, spellInterval, midiAt, mod12, pcAt, stepPattern } from '../theory.js';
import { AREAS, STRING_SETS, CHAPTER_PRACTICE, CHAPTER_LABELS, canRun, createSession } from '../practice.js';
import { INVERSIONS, TRIAD_SETS, TRIAD_AREAS, TRIAD_QUIZ_TYPES, GAP_SHORT, fmtOffsets, shapeOffsets, toneClass, spellTriad, stack } from '../triads.js';
import TriadQuiz from './TriadQuiz.jsx';
import ModesPractice from './ModesPractice.jsx';
import { arpeggio, strum, unlockAudio } from '../audio.js';
import QuizSession from './Quiz.jsx';
import { QUIZ_TYPES, QUIZ_DEFAULTS, quizProblem } from '../quiz.js';

function loadSettings(cfg) {
  try {
    const raw = localStorage.getItem(cfg.store);
    if (raw) return { ...QUIZ_DEFAULTS, ...cfg.defaults, ...JSON.parse(raw) };
  } catch (e) { /* storage unavailable */ }
  return { ...QUIZ_DEFAULTS, ...cfg.defaults };
}
function saveSettings(cfg, s) {
  try { localStorage.setItem(cfg.store, JSON.stringify(s)); } catch (e) { /* ignore */ }
}

export default function Practice({ chapter = 'chords', onLearn }) {
  if (chapter === 'modes') return <ModesPractice onLearn={onLearn} />;
  return <PracticeChapter key={chapter} cfg={CHAPTER_PRACTICE[chapter]} onLearn={onLearn} />;
}

function PracticeChapter({ cfg, onLearn }) {
  const [settings, setSettings] = useState(() => loadSettings(cfg));
  const [running, setRunning] = useState(false);
  const set = (patch) => setSettings((s) => {
    const n = { ...s, ...patch };
    saveSettings(cfg, n);
    return n;
  });
  const ids = settings[cfg.itemsKey];
  const modes = cfg.modes;
  const mode = modes.some((m) => m.value === settings.mode) ? settings.mode : modes[0].value;
  const tap = settings.method === 'tap';
  const triads = cfg.id === 'triads';
  const problem = triads ? canRun({ ...settings, mode }, cfg) : tap ? quizProblem(settings, cfg) : canRun({ ...settings, mode }, cfg);
  const toggleIn = (key, v) => set({ [key]: settings[key].includes(v) ? settings[key].filter((x) => x !== v) : [...settings[key], v] });
  const quizTypes = triads ? TRIAD_QUIZ_TYPES : QUIZ_TYPES;

  if (running && tap && triads) {
    return (
      <TriadQuiz
        settings={settings}
        onEnd={() => setRunning(false)}
        onLearn={(f) => { setRunning(false); onLearn(f); }}
      />
    );
  }
  if (running && tap) {
    return (
      <QuizSession
        settings={settings}
        cfg={cfg}
        onEnd={() => setRunning(false)}
        onLearn={(f) => { setRunning(false); onLearn(f); }}
      />
    );
  }
  if (running) {
    return (
      <Session
        settings={{ ...settings, mode }}
        cfg={cfg}
        onEnd={() => setRunning(false)}
        onLearn={(f) => { setRunning(false); onLearn(f); }}
      />
    );
  }

  return (
    <div className="page">
      <header className="page-head">
        <div className="kicker">Practice · {CHAPTER_LABELS[cfg.id]}</div>
        <h1>Set up a session</h1>
        <p className="lede">
          {tap
            ? triads
              ? 'A quiz on the screen: read triad shapes on the fretboard by their intervals, then check your answer.'
              : `A quiz on the screen: tap the notes or intervals that make up each ${cfg.noun}, then check your answer.`
            : 'The app shows what to play; you play it on your guitar, then check yourself against the answer. Prop your phone up and tap anywhere to move on, or let it run on a timer.'}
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
        <KeyPicker label="Root" value={settings.root} onChange={(root) => set({ root })} withRandom />
        <KeyOverview settings={settings} cfg={cfg} />
      </Section>

      <Section title={cfg.title}>
        <Chips
          multi
          value={ids}
          onChange={(v) => set({ [cfg.itemsKey]: v })}
          options={cfg.all.map((c) => ({ value: c.id, label: c.name, sub: cfg.sub ? cfg.sub(c) : c.semis.map((n) => INTERVALS[n].label).join(' ') }))}
        />
      </Section>

      {triads && (
        <Section title="String sets">
          <Chips
            multi
            value={settings.sets}
            onChange={(sets) => set({ sets })}
            options={TRIAD_SETS.map((s) => ({ value: s.id, label: s.name }))}
          />
        </Section>
      )}

{tap ? (<>
      <Section title="Question types">
        <div className="mode-list">
          {quizTypes.map((m) => {
            const on = settings.quizTypes.includes(m.value);
            return (
              <button
                key={m.value}
                className={`mode ${on ? 'on' : ''}`}
                onClick={() =>
                  set({ quizTypes: on ? settings.quizTypes.filter((x) => x !== m.value) : [...settings.quizTypes, m.value] })
                }
              >
                <div className="mode-name">{on ? '✓ ' : ''}{m.label}</div>
                <div className="mode-desc">{m.desc}</div>
              </button>
            );
          })}
        </div>
        <div className="muted small-text">Questions are mixed from the types you turn on.</div>
      </Section>

      {!triads && (
      <Section title="Answer with">
        <Segmented
          value={settings.answerWith}
          onChange={(answerWith) => set({ answerWith })}
          options={[
            { value: 'notes', label: 'Note names' },
            { value: 'intervals', label: 'Interval symbols' },
          ]}
        />
        <div className="muted small-text">
          {settings.answerWith === 'notes'
            ? 'You tap note names (A, C, E…). Good for learning the notes in each key.'
            : 'You tap interval symbols (1, ♭3, 5…). Good for learning the formulas.'}
        </div>
        {settings.answerWith === 'notes' && (
          <label className="toggle">
            <input type="checkbox" checked={settings.quizHints} onChange={(e) => set({ quizHints: e.target.checked })} />
            <span>Show the interval under each note as a hint</span>
          </label>
        )}
      </Section>
      )}

      </>) : (<>
      <Section title="Exercise">
        <div className="mode-list">
          {modes.map((m) => (
            <button key={m.value} className={`mode ${mode === m.value ? 'on' : ''}`} onClick={() => set({ mode: m.value })}>
              <div className="mode-name">{m.label}</div>
              <div className="mode-desc">{m.desc}</div>
            </button>
          ))}
        </div>
      </Section>

      {triads ? (
      <Section title="Inversions and frets">
        <div className="label">Inversions</div>
        <Chips
          multi
          small
          value={settings.inversions}
          onChange={(inversions) => set({ inversions })}
          options={INVERSIONS.map((i) => ({ value: i.id, label: i.name }))}
        />
        <div className="label">Frets</div>
        <Chips small value={settings.area} onChange={(area) => set({ area })} options={TRIAD_AREAS.map((a) => ({ value: a.value, label: a.label }))} />
      </Section>
      ) : (
      <Section title="Where on the neck">
        <div className="label">Frets</div>
        <Chips small value={settings.area} onChange={(area) => set({ area })} options={AREAS.map((a) => ({ value: a.value, label: a.label }))} />
        <div className="label">Strings</div>
        <Chips small value={settings.strings} onChange={(strings) => set({ strings })} options={STRING_SETS.map((s) => ({ value: s.value, label: s.label }))} />
      </Section>
      )}

      <Section title="Pace and display">
        <div className="label">Time to play before the answer shows</div>
        <Chips
          small
          value={settings.pace}
          onChange={(pace) => set({ pace })}
          options={[
            { value: 0, label: 'Tap to reveal' },
            { value: 5, label: '5 s' },
            { value: 8, label: '8 s' },
            { value: 12, label: '12 s' },
            { value: 20, label: '20 s' },
          ]}
        />
        <div className="label">Answer labels</div>
        <Segmented
          value={settings.labels}
          onChange={(labels) => set({ labels })}
          options={[
            { value: 'iv', label: 'Intervals' },
            { value: 'notes', label: 'Notes' },
          ]}
        />
        <label className="toggle">
          <input type="checkbox" checked={settings.hint} onChange={(e) => set({ hint: e.target.checked })} />
          <span>{triads ? 'Show the bottom note as a hint before the answer' : 'Show the roots as a hint before the answer'}</span>
        </label>
      </Section>

      </>)}

      <div className="start-bar">
        {problem && <div className="warn">{problem}</div>}
        <button className="btn big wide" disabled={!!problem} onClick={() => { unlockAudio(); setRunning(true); }}>
          {tap ? 'Start the quiz' : 'Start practising'}
        </button>
      </div>
    </div>
  );
}

// Root-to-octave ruler for the chosen key, plus the chosen chords/scales spelled out.
function KeyOverview({ settings, cfg }) {
  const random = settings.root === 'random';
  const rootPc = random ? 0 : settings.root;
  const rootName = KEYS[rootPc].name;
  const items = (settings[cfg.itemsKey] || []).map(cfg.lookup).filter(Boolean);
  const lit = [...new Set(items.flatMap((c) => c.semis))];
  return (
    <>
      <IntervalRuler
        rootName={rootName}
        highlight={items.length ? lit : undefined}
        caption={
          random
            ? 'Random root: shown here with C as an example. The intervals are the same in every key; only the note names change.'
            : `${rootName} to ${rootName}, one column per semitone (one fret). Lit columns are the notes used by the ${cfg.noun}s you picked.`
        }
      />
      {items.length > 0 && (
        <div className={`key-chords ${cfg.id}`}>
          {items.map((c) => {
            const sp = cfg.id === 'triads' ? spellTriad(rootPc, c) : spellChord(rootPc, c);
            return (
              <div key={c.id} className="key-chord">
                <span className="key-chord-sym">{cfg.name(sp.rootName, c)}</span>
                {c.tones ? (
                  <Formula semis={c.semis} notes={sp.notes} labels={c.tones.map((t) => t.label)} classes={c.tones.map(toneClass)} />
                ) : (
                  <Formula semis={c.semis} notes={sp.notes} />
                )}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

// ---- Running session --------------------------------------------------

function useWakeLock(active) {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return;
    let lock = null;
    let cancelled = false;
    const req = () => navigator.wakeLock.request('screen').then((l) => { if (cancelled) l.release(); else lock = l; }).catch(() => {});
    req();
    const onVis = () => document.visibilityState === 'visible' && req();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVis);
      if (lock) lock.release().catch(() => {});
    };
  }, [active]);
}

function Session({ settings, cfg, onEnd, onLearn }) {
  const session = useRef(null);
  if (!session.current) session.current = createSession(settings, cfg);
  const [card, setCard] = useState(() => session.current.next());
  const [phase, setPhase] = useState('prompt');
  const [paused, setPaused] = useState(false);
  const [done, setDone] = useState(0);
  useWakeLock(true);

  const timed = settings.pace > 0;
  const revealHold = Math.max(4, Math.round(settings.pace * 0.75));

  const advance = useCallback(() => {
    if (phase === 'prompt') {
      setPhase('reveal');
    } else {
      setCard(session.current.next());
      setDone((d) => d + 1);
      setPhase('prompt');
    }
  }, [phase]);

  useEffect(() => {
    if (!timed || paused) return;
    const ms = (phase === 'prompt' ? settings.pace : revealHold) * 1000;
    const t = setTimeout(advance, ms);
    return () => clearTimeout(t);
  }, [phase, card, paused, timed, settings.pace, revealHold, advance]);

  const stop = (e) => e.stopPropagation();

  const playIt = (e) => {
    stop(e);
    if (card.shape) {
      arpeggio(card.shape.midis, 0.3);
      strum(card.shape.midis, 1.1);
      return;
    }
    const low = card.strings[0];
    let f = mod12(card.rootPc - pcAt(low, 0));
    while (f < card.lo && f + 12 <= 15) f += 12;
    const root = midiAt(low, f);
    const notes = card.chord.semis.map((n) => root + n);
    if (card.chapter === 'scales') {
      const up = [...notes, root + 12];
      arpeggio([...up, ...up.slice(0, -1).reverse()], 0.22);
    } else {
      arpeggio([...notes, root + 12], 0.28);
      strum(notes, (notes.length + 1) * 0.28 + 0.2);
    }
  };

  return (
    <div className="session" onClick={advance}>
      <div className="session-top" onClick={stop}>
        <button className="btn ghost small" onClick={onEnd}>✕ End</button>
        <div className="session-count">{done} done</div>
        {timed ? (
          <button className="btn ghost small" onClick={() => setPaused((p) => !p)}>{paused ? '▶ Resume' : '❚❚ Pause'}</button>
        ) : <span style={{ width: 70 }} />}
      </div>

      <div className="session-body">
        <PromptHead card={card} />
        {phase === 'prompt' ? (
          <PromptView card={card} settings={settings} />
        ) : (
          <RevealView card={card} settings={settings} />
        )}
      </div>

      <div className="session-foot" onClick={stop}>
        {timed && !paused && (
          <div className="timer">
            <div
              key={`${card.id}-${phase}`}
              className="timer-bar"
              style={{ animationDuration: `${phase === 'prompt' ? settings.pace : revealHold}s` }}
            />
          </div>
        )}
        <div className="session-actions">
          <button className="btn ghost" onClick={playIt}>▶ Hear it</button>
          {phase === 'reveal' && (
            <button className="btn ghost" onClick={(e) => { stop(e); onLearn({ chapter: card.chapter, rootPc: card.rootPc, id: card.chord.id, setId: card.shape?.setId }); }}>
              Why? Learn this
            </button>
          )}
          <button className="btn" onClick={(e) => { stop(e); advance(); }}>
            {phase === 'prompt' ? 'Show answer' : 'Next ▶'}
          </button>
        </div>
        <div className="tap-hint">Tap anywhere to {phase === 'prompt' ? 'show the answer' : 'go to the next one'}</div>
      </div>
    </div>
  );
}

function PromptHead({ card }) {
  return (
    <div className="prompt-head">
      {card.kind === 'change' ? (
        <div className={`prompt-symbol change ${card.symbol.length + card.fromSymbol.length > 10 ? 'long' : ''}`}>
          <span>{card.fromSymbol}</span>
          <span className="arrow">→</span>
          <span>{card.symbol}</span>
        </div>
      ) : (
        <div className={`prompt-symbol ${card.symbol.length > 7 ? 'long' : ''}`}>{card.symbol}</div>
      )}
      <div className="prompt-formula">
        <Formula
          semis={card.chord.semis}
          notes={card.notes}
          labels={card.formula?.labels}
          classes={card.formula?.classes}
          changed={card.kind === 'change' ? card.added : card.kind === 'target' ? [card.target] : card.kind === 'inside' ? card.inside : []}
        />
      </div>
      {card.sub && <div className="prompt-steps">{card.sub}{card.gaps && <> · gaps {card.gaps.map((g) => GAP_SHORT[g]).join(' + ')}</>}</div>}
      {card.chapter === 'scales' && <div className="prompt-steps">{stepPattern(card.chord.semis).join(' ')}</div>}
      <div className="prompt-instruction">{card.instruction}</div>
      <div className="prompt-where">
        {card.stringsName === 'all strings' ? 'All strings' : `Strings ${card.stringsName.replace('strings ', '')}`} · Frets {card.lo}–{card.hi}
        {card.seq && <> · {card.seq}</>}
      </div>
    </div>
  );
}

function label(settings, rootName, semis) {
  const iv = INTERVALS[semis].label;
  const note = spellInterval(rootName, semis);
  return settings.labels === 'notes' ? note : iv;
}

function boardRange(card) {
  return [Math.max(0, card.lo - 1), Math.min(15, card.hi + 1)];
}

function PromptView({ card, settings }) {
  const [from, to] = boardRange(card);
  const markers = settings.hint && card.shape
    ? [{ s: card.shape.positions[0].s, f: card.shape.positions[0].f, label: card.shape.positions[0].tone.label, cls: toneClass(card.shape.positions[0].tone) }]
    : settings.hint
    ? chordPositions(card.rootPc, { semis: [0] }, { fromFret: card.lo, toFret: card.hi, strings: card.strings }).map((p) => ({
        s: p.s, f: p.f, label: '1', cls: 'iv-root',
      }))
    : [];
  return (
    <div className="prompt-board">
      <Fretboard fromFret={from} toFret={to} fit big markers={markers} shadeStrings={card.strings} shadeFrets={[card.lo, card.hi]} />
      <div className="muted center small-text">Play it on your guitar in the highlighted area</div>
    </div>
  );
}

function TriadReveal({ card, settings }) {
  const [from, to] = boardRange(card);
  const mk = (shape, extra = {}) =>
    shape.positions.map((p) => ({
      s: p.s, f: p.f, cls: toneClass(p.tone),
      label: settings.labels === 'notes' ? card.notes[card.formula.semis.indexOf(p.tone.semis)] : p.tone.label,
      key: `${p.s}-${p.f}`,
      ...extra(p),
    }));
  const markers = mk(card.shape, () => ({}));
  if (card.kind === 'change') {
    markers.forEach((m, i) => { m.pulse = card.added.includes(card.shape.positions[i].tone.semis); });
    for (const p of card.fromShape.positions) {
      if (card.removed.includes(p.tone.semis)) markers.push({ s: p.s, f: p.f, label: p.tone.label, cls: toneClass(p.tone), ghost: true, key: `g${p.s}` });
    }
  }
  const lines = [0, 1].map((k) => ({ from: card.shape.positions[k], to: card.shape.positions[k + 1] }));
  return (
    <div className="prompt-board">
      <Fretboard fromFret={from} toFret={to} fit big markers={markers} lines={lines} shadeStrings={card.strings} shadeFrets={[card.lo, card.hi]} />
      <div className="why">
        {card.kind === 'change' ? (
          <>
            <div className="why-main">{card.changeText}</div>
            <div className="muted small-text">Dashed circle: where that note was in {card.fromSymbol}.</div>
          </>
        ) : (
          <div className="why-main">
            Frets {card.shape.frets.join('–')} · pattern <b>{fmtOffsets(shapeOffsets(card.triad, card.inv.id, card.shape.setId))}</b> ·{' '}
            {stack(card.triad, card.inv.id).tones.map((t) => t.label).join(' – ')} from the bottom
          </div>
        )}
      </div>
    </div>
  );
}

function RevealView({ card, settings }) {
  if (card.shape) return <TriadReveal card={card} settings={settings} />;
  const [from, to] = boardRange(card);
  const inSet = (s) => card.strings.includes(s);
  const markers = chordPositions(card.rootPc, card.chord, { fromFret: card.lo, toFret: card.hi }).map((p) => ({
    s: p.s,
    f: p.f,
    cls: intervalClass(p.semis),
    label: label(settings, card.rootName, p.semis),
    dim:
      !inSet(p.s) ||
      (card.kind === 'target' && p.semis !== card.target) ||
      (card.kind === 'inside' && !card.inside.includes(p.semis)),
    pulse:
      inSet(p.s) &&
      ((card.kind === 'target' && p.semis === card.target) ||
        (card.kind === 'change' && card.added.includes(p.semis)) ||
        (card.kind === 'inside' && card.inside.includes(p.semis))),
  }));
  if (card.kind === 'change') {
    for (const n of card.removed) {
      for (const p of chordPositions(card.rootPc, { semis: [n] }, { fromFret: card.lo, toFret: card.hi, strings: card.strings })) {
        markers.push({ s: p.s, f: p.f, label: INTERVALS[n].label, cls: intervalClass(n), ghost: true, key: `g${p.s}-${p.f}` });
      }
    }
  }

  return (
    <div className="prompt-board">
      <Fretboard fromFret={from} toFret={to} fit big markers={markers} shadeStrings={card.strings} shadeFrets={[card.lo, card.hi]} />
      <div className="why">
        {card.kind === 'change' ? (
          <>
            <div className="why-main">{card.changeText}</div>
            {card.removed.length > 0 && <div className="muted small-text">Dashed circles: the note you moved away from.</div>}
          </>
        ) : card.kind === 'inside' ? (
          <div className="why-main">Ringed notes: {card.insideSymbol}. Dim notes: the rest of the scale.</div>
        ) : (
          <div className="why-list">
            {card.chord.semis.map((n) => (
              <span key={n} className="why-item">
                <Pill semis={n} /> {spellInterval(card.rootName, n)}
                <span className="muted"> {n === 0 ? 'root' : `${n} frets`}</span>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
