import React, { useEffect, useMemo, useState } from 'react';
import Fretboard from '../components/Fretboard.jsx';
import { KeyPicker, Section, Callout, Segmented, KeyIdeas, Pill } from '../components/ui.jsx';
import { ModeCircle, StepRow, ProgressionShapes } from '../components/ModeViz.jsx';
import {
  MODES, QUALITY, ROMAN, diatonic, stepText, thirdText, voiceProgression, slotLabel, slotRoman, SLOT_DEGREES,
} from '../modes.js';
import { TRIAD_SETS, setById, toneClass, placeShapes } from '../triads.js';
import { spellDegree } from '../theory.js';
import { strum, unlockAudio } from '../audio.js';
import SongStudy from '../components/SongStudy.jsx';

const PROG_STORE = 'guitarless.progression';
function loadProg() {
  try {
    const p = JSON.parse(localStorage.getItem(PROG_STORE));
    if (Array.isArray(p) && p.length === 4 && p[0] === 0 && p[1] >= 1 && p[1] <= 6) return p;
  } catch (e) { /* storage unavailable */ }
  return [0, 5, 3, 4]; // I vi IV V
}

export function playProgression(voiced, onStep) {
  unlockAudio();
  voiced.forEach((v, n) => {
    if (!v.shape) return;
    setTimeout(() => {
      strum(v.shape.midis);
      onStep && onStep(n);
    }, n * 1300);
  });
  setTimeout(() => onStep && onStep(null), voiced.length * 1300);
}

function ModesKeyIdeas({ mode, setMode }) {
  return (
    <KeyIdeas title="The circle of modes">
      <h3>1. The circle of modes</h3>
      <p>
        Start the major scale on each of its seven notes and you get seven <b>modes</b>. Going round the circle, the
        step from one mode's root to the next is the major scale itself: <b>1 1 ½ 1 1 1 ½</b> (1 = whole step, 2 frets;
        ½ = half step, 1 fret).
      </p>
      <ModeCircle selected={mode} onSelect={setMode} />
      <p className="muted small-text center">
        Blue = major, purple = minor, red = diminished. Tap a mode to see its steps and intervals.
      </p>

      <h3>2. Inside each mode</h3>
      <p>
        The same seven steps, started at a different point. Each row is the row above with its first step moved to the
        end. The first bracket is the distance to the 3rd: <b>2 whole steps</b> is a major 3rd, <b>1½</b> is a minor 3rd.
        The second is the distance to the 5th.
      </p>
      <div className="step-rows">
        {MODES.map((m) => (
          <button key={m.id} className={`step-row-item ${mode === m.index ? 'on' : ''}`} onClick={() => setMode(m.index)}>
            <div className="step-row-head">
              <span className="step-row-roman">{m.degree}</span>
              <span className="step-row-name">{m.name}</span>
              {m.alias && <span className="muted small-text">({m.alias})</span>}
              <span className={`q-tag ${QUALITY[m.quality].cls}`}>{QUALITY[m.quality].short}{m.quality === 'dim' ? '°' : ''}</span>
            </div>
            <StepRow mode={m} highlight={mode === m.index} />
            <div className="muted small-text step-row-sound">{m.compare} · {m.sound}</div>
          </button>
        ))}
      </div>

      <h3>3. Bringing it together</h3>
      <ul>
        <li>
          <b>Two diagrams, one idea.</b> The circle shows how the seven modes follow each other round one major scale.
          The step rows show how each one is built from whole and half steps. Both give the same interval formula for
          every mode.
        </li>
        <li>
          <b>The 3rd decides the chord.</b> Ionian, Lydian and Mixolydian have 2 whole steps to the 3rd, so their chord is
          major. Dorian, Phrygian and Aeolian have 1½, so theirs is minor.
        </li>
        <li>
          <b>The 5th makes Locrian diminished.</b> Locrian has 1½ to the 3rd like the minor modes, but only 3 whole steps
          to the 5th (a ♭5, 6 frets) instead of 3½ (7 frets). Minor 3rd + ♭5 is a diminished chord.
        </li>
        <li>
          <b>One key, seven chords.</b> Because each mode starts on a note of the key, every key gives you the same
          pattern of chords: <b>I ii iii IV V vi vii°</b> (upper case major, lower case minor, ° diminished).
        </li>
        <li>
          <b>Why it matters.</b> Pick a key and you know which chords belong together, so you can build progressions
          that sound right. Over each chord, the key's notes become that chord's mode, which tells you which notes to
          land on in a melody.
        </li>
      </ul>
    </KeyIdeas>
  );
}

// Every other note of the key, starting on one degree: how the chord is built.
function StackDemo({ chords, i }) {
  const c = chords[i];
  const picks = [i, (i + 2) % 7, (i + 4) % 7];
  const g = c.gaps;
  const gapName = (s) => (s === 4 ? 'major 3rd' : 'minor 3rd');
  return (
    <div className="stack-demo">
      <div className="key-strip">
        {[...Array(7)].map((_, k) => {
          const idx = (i + k) % 7;
          const on = picks.includes(idx);
          return (
            <div key={k} className={`key-strip-note ${on ? 'on' : ''}`}>
              <span className="ksn-name">{chords[idx].note}</span>
              <span className="ksn-deg">{ROMAN[idx]}</span>
            </div>
          );
        })}
      </div>
      <p>
        Take every other note from <b>{c.note}</b>: <b>{c.chordNotes.join(' – ')}</b>.
      </p>
      <div className="stack-gaps">
        <span className="sg-note">{c.chordNotes[0]}</span>
        <span className="sg-gap">{gapName(g[0])}<small>{g[0]} frets</small></span>
        <span className="sg-note">{c.chordNotes[1]}</span>
        <span className="sg-gap">{gapName(g[1])}<small>{g[1]} frets</small></span>
        <span className="sg-note">{c.chordNotes[2]}</span>
      </div>
      <p>
        {g[0] === 4
          ? <>Major 3rd, then minor 3rd: a <b>major</b> chord, {c.symbol}. From {c.note} to {c.chordNotes[2]} is 7 frets, a perfect 5th.</>
          : g[1] === 4
            ? <>Minor 3rd, then major 3rd: a <b>minor</b> chord, {c.symbol}. From {c.note} to {c.chordNotes[2]} is 7 frets, a perfect 5th.</>
            : <>Minor 3rd, then another minor 3rd: from {c.note} to {c.chordNotes[2]} is only <b>6 frets</b>, a ♭5. That makes a <b>diminished</b> chord, {c.symbol}.</>}
      </p>
    </div>
  );
}

export default function Modes({ focus }) {
  const [rootPc, setRootPc] = useState(7); // G
  const [mode, setMode] = useState(null);
  const [degree, setDegree] = useState(6);
  const [prog, setProgState] = useState(loadProg);
  const [slot, setSlot] = useState(1);
  const [setId, setSetId] = useState('321');
  const [labels, setLabels] = useState('iv');
  const [playing, setPlaying] = useState(null);

  useEffect(() => {
    if (!focus) return;
    if (focus.rootPc != null) setRootPc(focus.rootPc);
    if (focus.degrees) setProgState(focus.degrees);
    window.scrollTo(0, 0);
  }, [focus]);

  const setProg = (p) => {
    setProgState(p);
    try { localStorage.setItem(PROG_STORE, JSON.stringify(p)); } catch (e) { /* ignore */ }
  };
  const setSlotDegree = (n, d) => setProg(prog.map((x, i) => (i === n ? d : x)));

  const chords = useMemo(() => diatonic(rootPc), [rootPc]);
  const set = setById(setId);
  const voiced = useMemo(() => voiceProgression(rootPc, prog, setId), [rootPc, prog, setId]);
  const keyName = chords[0].note;
  const dim = chords[6];
  const degreeShape = useMemo(() => {
    const c = chords[degree];
    const opts = [0, 1, 2].flatMap((inv) => placeShapes(c.pc, c.triad, inv, setId)).filter((s) => s.lo >= 1);
    return opts.sort((a, b) => Math.abs(a.lo - 5) - Math.abs(b.lo - 5))[0];
  }, [chords, degree, setId]);

  const slotOptions = slot === 1 ? [1, 2, 3, 4, 5, 6] : SLOT_DEGREES;

  return (
    <div className="page">
      <header className="page-head">
        <div className="kicker">Learn · Chapter 4</div>
        <h1>The circle of modes and chord progressions</h1>
        <p className="lede">
          Seven modes come from one major scale, and each gives you one chord. Together they are the chords of a key:
          the building blocks of progressions and melodies.
        </p>
      </header>

      <ModesKeyIdeas mode={mode} setMode={setMode} />

      <Section>
        <KeyPicker label="Key" value={rootPc} onChange={setRootPc} />
        <div className="muted small-text">
          {keyName} major: {chords.map((c) => c.note).join(' – ')}
        </div>
      </Section>

      <Section kicker="Part 1" title="Seven notes, seven modes, seven chords">
        <p>
          Each note of {keyName} major starts a mode, and each mode's 1 – 3 – 5 is a chord. Tap a row to see how its chord
          is built.
        </p>
        <table className="ki-table diatonic">
          <thead>
            <tr><th>Degree</th><th>Note</th><th>Mode</th><th>Chord</th></tr>
          </thead>
          <tbody>
            {[...chords, { ...chords[0], index: 7 }].map((c, k) => (
              <tr key={k} className={degree === c.index % 7 && k < 7 ? 'on' : ''} onClick={() => setDegree(c.index % 7)}>
                <td><b>{k === 7 ? 'I (8)' : c.degree}</b></td>
                <td>{c.note}</td>
                <td>{c.mode.name}</td>
                <td>
                  <span className={`chord-name ${c.quality.cls}`}>{c.symbol}</span>{' '}
                  <span className="muted">{c.numeral}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section kicker="Part 2" title={`Why ${chords[degree].symbol}?`}>
        <StackDemo chords={chords} i={degree} />
        {degreeShape && (
          <div className="shape-card">
            <div className="shape-card-head">
              <div>
                <div className="shape-card-title">{chords[degree].symbol} on strings {set.short}</div>
                <div className="muted small-text">{chords[degree].mode.name}: {chords[degree].mode.labels.join(' ')}</div>
              </div>
              <button className="btn icon" onClick={() => { unlockAudio(); strum(degreeShape.midis); }} aria-label="Play">▶</button>
            </div>
            <Fretboard
              fromFret={Math.max(0, degreeShape.lo - 1)}
              toFret={Math.max(Math.max(0, degreeShape.lo - 1) + 4, degreeShape.hi + 1)}
              markers={degreeShape.positions.map((p) => ({ s: p.s, f: p.f, cls: toneClass(p.tone), label: p.tone.label, key: p.s }))}
              lines={[0, 1].map((k) => ({ from: degreeShape.positions[k], to: degreeShape.positions[k + 1] }))}
              shadeStrings={set.strings}
              fit
            />
          </div>
        )}
        <Callout tone="tip">
          <b>Why is {dim.note} diminished, not {dim.note}m?</b> Stacking 3rds from {dim.note} using only the notes of{' '}
          {keyName} major gives {dim.chordNotes.join(' – ')}. {dim.note} to {dim.chordNotes[1]} is a minor 3rd (3 frets),
          and {dim.chordNotes[1]} to {dim.chordNotes[2]} is another minor 3rd (3 frets). So {dim.note} to {dim.chordNotes[2]}{' '}
          is only 6 frets: a ♭5, not a perfect 5th (7 frets). 1 – ♭3 – ♭5 is a <b>diminished</b> triad, written{' '}
          <b>{dim.symbol}</b> (or {dim.note}dim). It is the only chord in the key like this, and Locrian is the only mode
          with both a ♭3 and a ♭5. That is why the circle marks it min°.
        </Callout>
      </Section>

      <Section kicker="Part 3" title="Build a progression">
        <p>
          Four chords. Chord 1 is always <b>I</b>. Chord 2 is one of <b>II–VII</b>. Chords 3 and 4 can be any degree from{' '}
          <b>1 to 8</b>, and chords can repeat. Tap a slot, then pick its chord.
        </p>
        <div className="prog-slots">
          {prog.map((d, n) => {
            const c = chords[d % 7];
            return (
              <button
                key={n}
                className={`prog-slot ${n === 0 ? 'fixed' : ''} ${slot === n ? 'on' : ''} ${playing === n ? 'playing' : ''}`}
                onClick={() => n > 0 && setSlot(n)}
              >
                <span className="ps-num">{n + 1}</span>
                <span className="ps-roman">{slotRoman(d)}</span>
                <span className={`ps-chord ${c.quality.cls}`}>{c.symbol}</span>
                <span className="ps-mode">{c.mode.name}</span>
              </button>
            );
          })}
        </div>
        <div className="label">
          Chord {slot + 1}: {slot === 1 ? 'pick from II–VII' : 'pick from 1–8'}
        </div>
        <div className="chips small">
          {slotOptions.map((d) => {
            const c = chords[d % 7];
            return (
              <button
                key={d}
                className={`chip prog-chip ${prog[slot] === d ? 'on' : ''}`}
                onClick={() => setSlotDegree(slot, d)}
              >
                <span className="chip-label">{slotLabel(d)}</span>
                <span className="chip-sub">{c.symbol}</span>
              </button>
            );
          })}
        </div>
        <div className="prog-summary">
          <span className="prog-line">{prog.map((d) => slotLabel(d).replace(' (8)', '')).join(' – ')}</span>
          <span className="muted">{voiced.map((v) => v.chord.symbol).join(' – ')}</span>
        </div>
        <button className="btn wide" onClick={() => playProgression(voiced, setPlaying)}>▶ Hear the progression</button>
      </Section>

      <Section kicker="Part 4" title="Play it as triads">
        <p>
          Each chord as a triad shape from Chapter 3, picked to sit close to the one before so your hand barely moves.
        </p>
        <div className="toolbar">
          <Segmented value={setId} onChange={setSetId} options={TRIAD_SETS.map((s) => ({ value: s.id, label: s.short }))} />
          <Segmented
            value={labels}
            onChange={setLabels}
            options={[
              { value: 'iv', label: 'Intervals' },
              { value: 'notes', label: 'Notes' },
            ]}
          />
        </div>
        <ProgressionShapes
          voiced={voiced}
          labels={labels}
          set={set}
          active={playing}
          onPlay={(n) => { unlockAudio(); strum(voiced[n].shape.midis); }}
        />
        <Callout tone="tip">
          <b>Melody:</b> every note of {keyName} major ({chords.map((c) => c.note).join(' ')}) fits over all four chords.
          Over each chord the same notes become its mode (over {voiced[1].chord.symbol} you are playing{' '}
          {voiced[1].chord.note} {voiced[1].chord.mode.name}). Land on the chord's 1, 3 or 5, the dots above, and the
          melody will sound settled.
        </Callout>
      </Section>

      <Section kicker="Part 5" title="In a real song: Cm7 – A♭ – B♭">
        <SongStudy />
      </Section>
    </div>
  );
}
