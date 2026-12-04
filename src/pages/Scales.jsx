import React, { useEffect, useState } from 'react';
import Fretboard from '../components/Fretboard.jsx';
import IntervalRuler from '../components/IntervalRuler.jsx';
import { Chips, KeyPicker, Section, Callout, Formula, Segmented, Pill, KeyIdeas } from '../components/ui.jsx';
import {
  INTERVALS, KEYS, MAX_FRET, SCALES, scaleById, scaleName, chordById, chordSymbol, chordPositions, intervalClass,
  spellChord, spellInterval, stepPattern, describeChange, midiAt, mod12, pcAt,
} from '../theory.js';
import { arpeggio } from '../audio.js';

// The lesson path: each scale is described by how it differs from one you already know.
export const SCALE_STEPS = [
  {
    scale: 'major', from: null, title: 'Start: the major scale',
    text: 'Seven notes from root to octave, built from the step pattern W W H W W W H (W = whole step, 2 frets; H = half step, 1 fret). Every other scale here is described by how it differs from this one.',
  },
  {
    scale: 'minor', from: 'major', title: 'Lower the 3, 6 and 7',
    text: 'Drop the 3rd, 6th and 7th of the major scale by one fret each. Same root, darker sound: the scale behind most minor-key songs.',
  },
  {
    scale: 'majpent', from: 'major', title: 'Major minus two notes',
    text: 'Remove the 4 and the 7 from the major scale. Those are the two notes a half step from a neighbour, so what is left has no clashes: five notes that almost always sound good.',
  },
  {
    scale: 'minpent', from: 'minor', title: 'Minor minus two notes',
    text: 'Remove the 2 and the ♭6 from natural minor. Five notes: the most used scale in rock and blues soloing.',
  },
  {
    scale: 'blues', from: 'minpent', title: 'Add the ♭5',
    text: 'Add one note to minor pentatonic: the ♭5, squeezed between the 4 and the 5. It is a passing note that gives the bluesy sound.',
  },
  {
    scale: 'mixo', from: 'major', title: 'Major with a ♭7',
    text: 'Lower the 7 of the major scale to ♭7. It fits dominant 7 chords perfectly: the sound of rock and blues over a major chord.',
  },
  {
    scale: 'dorian', from: 'minor', title: 'Minor with a natural 6',
    text: 'Raise the ♭6 of natural minor to 6. Still minor, but brighter and a little jazzy.',
  },
  {
    scale: 'harmminor', from: 'minor', title: 'Minor with a natural 7',
    text: 'Raise the ♭7 of natural minor to 7. The gap from ♭6 up to 7 is three frets (W+H), which gives harmonic minor its exotic sound.',
  },
];

const CHORD_NOTE = {
  major: 'Stack the 1, 3, 5 and 7 and you get a major 7 chord.',
  minor: 'Its 1, ♭3, 5 and ♭7 make a minor 7 chord.',
  majpent: 'Its 1, 3 and 5 make a major chord (it has no 7th).',
  minpent: 'Its 1, ♭3, 5 and ♭7 make a minor 7 chord, so it fits m7 and minor chords.',
  blues: 'Same chord as minor pentatonic: 1, ♭3, 5 and ♭7 make minor 7.',
  mixo: 'Its 1, 3, 5 and ♭7 make a dominant 7 chord, which is why it fits 7 chords.',
  dorian: 'Its 1, ♭3, 5 and ♭7 make a minor 7 chord, like natural minor.',
  harmminor: 'Its 1, ♭3, 5 and 7 make a minor-major 7 chord: a minor triad with a major 7th on top.',
};

const COMPARED = {
  major: 'The reference scale',
  minor: 'Major with ♭3, ♭6, ♭7',
  majpent: 'Major without 4 and 7',
  minpent: 'Minor without 2 and ♭6',
  blues: 'Minor pentatonic + ♭5',
  mixo: 'Major with ♭7',
  dorian: 'Minor with 6',
  harmminor: 'Minor with 7',
};

function ScaleKeyIdeas() {
  return (
    <KeyIdeas title="Scales, step patterns and the chord inside">
      <h3>1. Every scale is a set of intervals from the root</h3>
      <table className="ki-table">
        <thead>
          <tr><th>Scale</th><th>From the root</th><th>Steps</th><th>Compared with</th></tr>
        </thead>
        <tbody>
          {SCALE_STEPS.map((st) => {
            const sc = scaleById(st.scale);
            return (
              <tr key={sc.id}>
                <td>{sc.name}</td>
                <td>{sc.semis.map((n) => INTERVALS[n].label).join(' ')}</td>
                <td className="nowrap">{stepPattern(sc.semis).join(' ')}</td>
                <td>{COMPARED[sc.id]}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="muted small-text">W = whole step (2 frets), H = half step (1 fret), W+H = 3 frets.</p>

      <h3>2. The 3rd decides the family</h3>
      <ul>
        <li><b>Major family (has the 3):</b> major, major pentatonic, Mixolydian.</li>
        <li><b>Minor family (has the ♭3):</b> natural minor, minor pentatonic, blues, Dorian, harmonic minor.</li>
      </ul>

      <h3>3. The chord inside each scale</h3>
      <table className="ki-table">
        <thead>
          <tr><th>Scale</th><th>1 3 5 (7)</th><th>Chord</th></tr>
        </thead>
        <tbody>
          {SCALE_STEPS.map((st) => {
            const sc = scaleById(st.scale);
            const ch = chordById(sc.chord);
            return (
              <tr key={sc.id}>
                <td>{sc.name}</td>
                <td>{ch.semis.map((n) => INTERVALS[n].label).join(' ')}</td>
                <td>{ch.name}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <h3>4. Patterns to notice</h3>
      <ul>
        <li><b>Pentatonics drop the half-step notes:</b> the 4 and 7 from major, the 2 and ♭6 from minor. What is left has no clashes.</li>
        <li><b>Modes change one note:</b> Mixolydian is major with ♭7, Dorian is minor with 6, harmonic minor is minor with 7.</li>
        <li><b>A 7-note scale has exactly two half steps</b> (harmonic minor adds one W+H gap).</li>
        <li><b>Same root, same place on the neck:</b> going from A major to A minor moves only three notes, each by one fret.</li>
      </ul>
    </KeyIdeas>
  );
}

const WINDOWS = [
  { value: 'neck', label: 'Whole neck' },
  { value: '0', label: 'Frets 0–4' },
  { value: '2', label: '2–6' },
  { value: '5', label: '5–9' },
  { value: '7', label: '7–11' },
  { value: '10', label: '10–14' },
];

export default function Scales({ focus }) {
  const [rootPc, setRootPc] = useState(9); // A
  const [step, setStep] = useState(0);
  const [win, setWin] = useState('5');
  const [labels, setLabels] = useState('iv');
  const [view, setView] = useState('scale');

  // Arriving from a Practice card ("Learn this")
  useEffect(() => {
    if (!focus) return;
    setRootPc(focus.rootPc);
    const i = SCALE_STEPS.findIndex((s) => s.scale === focus.id);
    if (i >= 0) setStep(i);
    window.scrollTo(0, 0);
  }, [focus]);

  const st = SCALE_STEPS[step];
  const scale = scaleById(st.scale);
  const fromScale = st.from ? scaleById(st.from) : null;
  const added = fromScale ? scale.semis.filter((n) => !fromScale.semis.includes(n)) : [];
  const removed = fromScale ? fromScale.semis.filter((n) => !scale.semis.includes(n)) : [];
  const inner = chordById(scale.chord);

  const rootName = spellChord(rootPc, scale).rootName;
  const title = scaleName(rootName, scale);
  const innerSymbol = chordSymbol(rootName, inner);

  const range = win === 'neck' ? [0, MAX_FRET] : [Number(win), Number(win) + 4];
  const markers = chordPositions(rootPc, scale, { fromFret: range[0], toFret: range[1] }).map((p) => ({
    s: p.s,
    f: p.f,
    cls: intervalClass(p.semis),
    label: labels === 'iv' ? INTERVALS[p.semis].label : spellInterval(rootName, p.semis),
    dim: view === 'chord' && !inner.semis.includes(p.semis),
    pulse: view === 'chord' ? inner.semis.includes(p.semis) : added.includes(p.semis),
  }));
  if (view === 'scale') {
    for (const n of removed) {
      for (const p of chordPositions(rootPc, { semis: [n] }, { fromFret: range[0], toFret: range[1] })) {
        markers.push({ s: p.s, f: p.f, label: INTERVALS[n].label, cls: intervalClass(n), ghost: true, key: `g${p.s}-${p.f}` });
      }
    }
  }

  const play = () => {
    const root = midiAt(0, mod12(rootPc - pcAt(0, 0))) + 12;
    const up = [...scale.semis.map((n) => root + n), root + 12];
    arpeggio([...up, ...up.slice(0, -1).reverse()], 0.22);
  };

  const steps = stepPattern(scale.semis);

  return (
    <div className="page">
      <header className="page-head">
        <div className="kicker">Learn · Chapter 2</div>
        <h1>Building scales from intervals</h1>
        <p className="lede">
          A scale is a set of intervals from the root up to the octave. Start with the major scale, then change a few
          intervals at a time and watch what moves.
        </p>
      </header>

      <ScaleKeyIdeas />

      <Section>
        <KeyPicker value={rootPc} onChange={setRootPc} />
        <IntervalRuler
          rootName={rootName}
          highlight={view === 'chord' ? inner.semis : scale.semis}
          changed={view === 'chord' ? [] : added}
          caption={`${rootName} to ${rootName}, one column per semitone (one fret). Lit columns are the notes of ${
            view === 'chord' ? innerSymbol : title
          }. Tap a column to hear it with the root.`}
        />

        <div className="steps">
          {SCALE_STEPS.map((s, i) => (
            <button key={s.scale} className={`step ${i === step ? 'on' : ''}`} onClick={() => setStep(i)}>
              <span className="step-n">{i + 1}</span>
              {scaleById(s.scale).name}
            </button>
          ))}
        </div>

        <div className="chord-card">
          <div className="chord-card-head">
            <div>
              <div className="kicker">Step {step + 1} · {st.title}</div>
              <div className="chord-symbol scale">{title}</div>
              {rootName !== KEYS[rootPc].name && (
                <div className="respell">
                  Same notes as {KEYS[rootPc].name} {scale.name.toLowerCase()}, but usually written from {rootName} because it
                  reads more easily.
                </div>
              )}
            </div>
            <button className="btn icon big" onClick={play} aria-label="Play scale">▶</button>
          </div>

          <p>{st.text}</p>

          <div className="step-pattern">
            {steps.map((x, i) => (
              <span key={i} className={`sp ${x === 'H' ? 'h' : x === 'W' ? 'w' : 'wh'}`}>{x}</span>
            ))}
          </div>

          <div className="formula-row">
            <Formula semis={scale.semis} changed={added} notes={scale.semis.map((n) => spellInterval(rootName, n))} />
            {removed.length > 0 && (
              <div className="removed">
                {added.length ? 'replaces' : 'drops'} {removed.map((n) => <Pill key={n} semis={n} ghost />)}
              </div>
            )}
          </div>
          {fromScale && (
            <div className="change-line">
              From {scaleName(rootName, fromScale)}: {describeChange(fromScale.semis, scale.semis).replace(/^./, (c) => c.toLowerCase())}
            </div>
          )}

          <div className="inner-chord">
            <div className="kicker">Chord inside</div>
            <div className="inner-chord-row">
              <span className="inner-chord-sym">{innerSymbol}</span>
              <Formula semis={inner.semis} />
            </div>
            <div className="muted small-text">{CHORD_NOTE[scale.id]}</div>
          </div>
        </div>

        <div className="toolbar">
          <Segmented
            value={view}
            onChange={setView}
            options={[
              { value: 'scale', label: 'Whole scale' },
              { value: 'chord', label: 'Chord inside' },
            ]}
          />
          <Segmented
            value={labels}
            onChange={setLabels}
            options={[
              { value: 'iv', label: 'Intervals' },
              { value: 'notes', label: 'Notes' },
            ]}
          />
        </div>
        <Chips small value={win} onChange={setWin} options={WINDOWS} />
        <Fretboard fromFret={range[0] === 0 ? 0 : range[0] - 1} toFret={range[1]} markers={markers} fit={win !== 'neck'} />
        <div className="muted small-text center">
          {view === 'chord'
            ? `Ringed notes are ${innerSymbol}; the rest of the scale is dimmed.`
            : removed.length > 0
              ? 'Ringed notes are new in this scale. Dashed circles show notes that were dropped or moved.'
              : 'Every note of the scale in this area, labelled by interval.'}
        </div>

        <div className="step-row">
          <button className="btn ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>◀ Back</button>
          <button className="btn" disabled={step === SCALE_STEPS.length - 1} onClick={() => setStep(step + 1)}>Next step ▶</button>
        </div>
      </Section>

      <Section title="Every scale in one table">
        <div className="chord-table">
          {SCALE_STEPS.map((s, i) => {
            const sc = scaleById(s.scale);
            return (
              <button key={sc.id} className={`chord-table-row scale-row ${i === step ? 'on' : ''}`} onClick={() => setStep(i)}>
                <span className="chord-table-name">{sc.name}</span>
                <Formula semis={sc.semis} />
              </button>
            );
          })}
        </div>
        <Callout tone="tip">
          Notice the pattern: the <b>3rd</b> still decides major or minor, pentatonics are the 7-note scales with their two
          half-step notes removed, and the modes (Mixolydian, Dorian) change just one note of major or minor.
        </Callout>
      </Section>
    </div>
  );
}

export { SCALES };
