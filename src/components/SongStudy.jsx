import React, { useEffect, useRef, useState } from 'react';
import Fretboard from './Fretboard.jsx';
import { Segmented, Callout } from './ui.jsx';
import { ModeCircle, StepRow } from './ModeViz.jsx';
import { MODES, QUALITY } from '../modes.js';
import { OPEN_MIDI, intervalClass } from '../theory.js';
import { pluck, unlockAudio } from '../audio.js';

// A worked example: a C minor synth riff (Cm7 – A♭ – B♭) read through the circle of modes.
// Strings: 0 = low E … 5 = high e.
const CHORDS = {
  Cm7: { symbol: 'Cm7', root: 0, mode: 5, home: 'i', parent: 'vi', cls: 'q-min' },
  Ab: { symbol: 'A♭', root: 8, mode: 3, home: '♭VI', parent: 'IV', cls: 'q-maj' },
  Bb: { symbol: 'B♭', root: 10, mode: 4, home: '♭VII', parent: 'V', cls: 'q-maj' },
};
const NAMES = { 0: 'C', 2: 'D', 3: 'E♭', 5: 'F', 7: 'G', 8: 'A♭', 10: 'B♭' };
const FROM_CHORD = { 0: '1', 3: '♭3', 4: '3', 7: '5', 10: '♭7' };
const FROM_C = { 0: '1', 2: '2', 3: '♭3', 5: '4', 7: '5', 8: '♭6', 10: '♭7' };
const PARENT_NOTES = ['E♭', 'F', 'G', 'A♭', 'B♭', 'C', 'D']; // the circle, starting on Ionian

const ARP = [[2, 10], [3, 12], [2, 13], [2, 10], [4, 11], [3, 12], [2, 13], [3, 12]];
const PARTS = [
  {
    id: 1,
    title: 'Part 1: Cm7 arpeggio (twice)',
    sub: 'Strings D, G and B. Root at D string fret 10.',
    notes: [...ARP, ...ARP].map(([s, f], i) => ({ s, f, chord: 'Cm7', bar: i === 8 })),
    lines: [],
    range: [9, 14],
    strings: [2, 3, 4],
  },
  {
    id: 2,
    title: 'Part 2: A♭ then B♭',
    sub: 'Strings G, B and e. A♭ is the root-position shape 13–13–11.',
    notes: [
      [3, 13, 'Ab'], [4, 13, 'Ab'], [5, 11, 'Ab'], [3, 13, 'Ab'], [3, 13, 'Ab'], [4, 13, 'Ab'],
      [4, 11, 'Bb'], [5, 10, 'Bb'], [5, 13, 'Bb'],
    ].map(([s, f, chord], i) => ({ s, f, chord, bar: i === 6 })),
    lines: [
      { from: { s: 3, f: 13 }, to: { s: 4, f: 13 } },
      { from: { s: 4, f: 13 }, to: { s: 5, f: 11 } },
      { from: { s: 4, f: 11 }, to: { s: 5, f: 10 }, cls: 'alt' },
    ],
    legend: 'Solid dots: A♭ (1 3 5). Ringed dots: B♭ (1 3 5).',
    range: [9, 14],
    strings: [3, 4, 5],
  },
];

const pcOf = (n) => (OPEN_MIDI[n.s] + n.f) % 12;
const rel = (n) => (pcOf(n) - CHORDS[n.chord].root + 12) % 12;

function noteLabel(n, labels) {
  const pc = pcOf(n);
  if (labels === 'notes') return NAMES[pc];
  if (labels === 'home') return FROM_C[pc];
  return FROM_CHORD[rel(n)];
}
const noteCls = (n, labels) => intervalClass(labels === 'home' ? pcOf(n) : rel(n));

export default function SongStudy() {
  const [labels, setLabels] = useState('chord');
  const [now, setNow] = useState(null); // { part, i }
  const timers = useRef([]);

  const stop = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => stop, []);

  const play = (part) => {
    unlockAudio();
    stop();
    const gap = 300;
    part.notes.forEach((n, i) => {
      timers.current.push(setTimeout(() => {
        pluck(OPEN_MIDI[n.s] + n.f, 0, 1.2);
        setNow({ part: part.id, i });
      }, i * gap));
    });
    timers.current.push(setTimeout(() => setNow(null), part.notes.length * gap + 400));
  };

  return (
    <>
      <p>
        A synth riff in <b>C minor</b> uses just three chords: <b>Cm7</b>, <b>A♭</b> and <b>B♭</b>. Here is why they fit
        together, first on the circle of modes and then interval by interval. This part is always in C minor; the key
        picker above does not change it.
      </p>

      <div className="song-flow">
        {['Cm7', 'Ab', 'Bb', 'Cm7'].map((id, k) => (
          <React.Fragment key={k}>
            {k > 0 && (
              <span className="song-arrow">
                {k === 1 ? <>to ♭6<br />down 4</> : <>up 1<br />2 frets</>}
              </span>
            )}
            <span className={`song-chord ${CHORDS[id].cls}`}>
              {CHORDS[id].symbol}
              <small>{CHORDS[id].home}</small>
            </span>
          </React.Fragment>
        ))}
      </div>

      <h3 className="song-h">1. Find the parent scale</h3>
      <p>
        The riff only uses <b>C D E♭ F G A♭ B♭</b>: the notes of <b>E♭ major</b>. So E♭ major is the parent scale, and
        each of its notes starts one mode. The three chords sit <b>next to each other</b> on the circle: A♭ Lydian (IV),
        B♭ Mixolydian (V) and C Aeolian (VI).
      </p>
      <ModeCircle highlight={[3, 4, 5]} names={PARENT_NOTES} center={['E♭ major = C minor', 'IV → V → VI', 'A♭ → B♭ → C: 1 + 1']} />
      <p className="muted small-text center">
        Both arrows between them are <b>1</b> (a whole step), so A♭ → B♭ → C climbs 2 frets, then 2 more, back home.
      </p>

      <h3 className="song-h">2. Why each chord is major or minor</h3>
      <p>Each chord's root starts a mode. The bracket to the 3rd decides the chord, as in the step rows above.</p>
      <div className="step-rows">
        {[5, 3, 4].map((mi) => {
          const m = MODES[mi];
          const c = Object.values(CHORDS).find((x) => x.mode === mi);
          return (
            <div key={mi} className="step-row-item">
              <div className="step-row-head">
                <span className="step-row-roman">{m.degree}</span>
                <span className="step-row-name">{PARENT_NOTES[mi]} {m.name}</span>
                <span className="muted small-text">→ {c.symbol}</span>
                <span className={`q-tag ${QUALITY[m.quality].cls}`}>{QUALITY[m.quality].short}</span>
              </div>
              <StepRow mode={m} />
            </div>
          );
        })}
      </div>
      <p className="small-text">
        C Aeolian has <b>1½</b> to the 3rd, so C is minor. The riff also uses Aeolian's ♭7 (B♭), which makes it{' '}
        <b>Cm7</b>: 1 ♭3 5 ♭7. A♭ Lydian and B♭ Mixolydian both have <b>2</b>, so both are major. All three have a normal
        5th (3½), so none is diminished.
      </p>

      <h3 className="song-h">3. The riff on the fretboard</h3>
      <div className="toolbar">
        <Segmented
          value={labels}
          onChange={setLabels}
          options={[
            { value: 'chord', label: 'From the chord' },
            { value: 'home', label: 'From C' },
            { value: 'notes', label: 'Notes' },
          ]}
        />
      </div>
      <p className="muted small-text">
        {labels === 'chord'
          ? 'Each note as an interval of the chord it belongs to: how to play it (1 – 3 – 5 shapes).'
          : labels === 'home'
            ? 'Each note as an interval from C, the song\'s home: how it sounds in the song.'
            : 'Note names, all from E♭ major / C minor.'}
      </p>
      {PARTS.map((part) => {
        const seen = new Map();
        part.notes.forEach((n) => seen.set(`${n.s}-${n.f}`, n));
        const playingHere = now && now.part === part.id ? part.notes[now.i] : null;
        const markers = [...seen.values()].map((n) => ({
          s: n.s,
          f: n.f,
          label: noteLabel(n, labels),
          cls: `${noteCls(n, labels)} ${n.chord === 'Bb' ? 'alt' : ''}`,
          dim: playingHere && playingHere.chord !== n.chord,
          pulse: playingHere && playingHere.s === n.s && playingHere.f === n.f,
          key: `${n.s}-${n.f}`,
        }));
        return (
          <div key={part.id} className="riff-part">
            <div className="shape-card-head">
              <div>
                <div className="shape-card-title">{part.title}</div>
                <div className="muted small-text">{part.sub}</div>
              </div>
              <button className="btn icon" onClick={() => play(part)} aria-label={`Play ${part.title}`}>▶</button>
            </div>
            <Fretboard fromFret={part.range[0]} toFret={part.range[1]} markers={markers} lines={part.lines} shadeStrings={part.strings} fit />
            {part.legend && <div className="muted small-text">{part.legend}</div>}
            <div className="riff-seq">
              {part.notes.map((n, i) => (
                <React.Fragment key={i}>
                {n.bar && <span className="riff-break" />}
                <span
                  className={`riff-note ${now && now.part === part.id && now.i === i ? 'now' : ''} ${n.bar ? 'bar' : ''}`}
                >
                  <b>{noteLabel(n, labels)}</b>
                  <small>{n.bar || i === 0 ? CHORDS[n.chord].symbol : ' '}</small>
                </span>
                </React.Fragment>
              ))}
            </div>
          </div>
        );
      })}

      <h3 className="song-h">4. Every note, two ways</h3>
      <table className="ki-table song">
        <thead>
          <tr><th>Chord</th><th>Notes</th><th>From the chord</th><th>From C</th></tr>
        </thead>
        <tbody>
          <tr><td><b>Cm7</b> (i)</td><td>C G E♭ C B♭ G E♭ G</td><td>1 5 ♭3 1 ♭7 5 ♭3 5</td><td>1 5 ♭3 1 ♭7 5 ♭3 5</td></tr>
          <tr><td><b>A♭</b> (♭VI)</td><td>A♭ C E♭ A♭ A♭ C</td><td>1 3 5 1 1 3</td><td>♭6 1 ♭3 ♭6 ♭6 1</td></tr>
          <tr><td><b>B♭</b> (♭VII)</td><td>B♭ D F</td><td>1 3 5</td><td>♭7 2 4</td></tr>
        </tbody>
      </table>

      <h3 className="song-h">5. What to notice</h3>
      <ul>
        <li>
          <b>Same notes, three homes.</b> Over Cm7 the notes are C Aeolian, over A♭ they are A♭ Lydian, over B♭ they are
          B♭ Mixolydian. Nothing changes but which note feels like the root.
        </li>
        <li>
          <b>i – ♭VI – ♭VII from C, or vi – IV – V from E♭.</b> The same three chords, counted from a different 1. The
          song feels like it lives on C, so it is in C minor.
        </li>
        <li>
          <b>A♭ shares two notes with Cm.</b> A♭'s 3 and 5 are C and E♭, the 1 and ♭3 of Cm, so the move from Cm to A♭ is
          smooth.
        </li>
        <li>
          <b>B♭ brings the new notes.</b> D and F (the 2 and 4 of C) appear only in the B♭ chord: the brightest moment,
          right before the riff falls back home.
        </li>
      </ul>
      <Callout tone="tip">
        Try it: play Part 1, then Part 2, saying the "From the chord" intervals out loud. Then switch to "From C" and play
        it again: the same frets, heard from the song's home.
      </Callout>
    </>
  );
}
