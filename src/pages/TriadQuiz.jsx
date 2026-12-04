import React, { useRef, useState } from 'react';
import Fretboard from '../components/Fretboard.jsx';
import { Pill } from '../components/ui.jsx';
import {
  TRIADS, INVERSIONS, TRIAD_QUIZ_TYPES, GAP_SHORT, createTriadQuiz, toneClass, fmtOffsets, shapeOffsets, triadById, LOW_NAME,
  triadLong, stack,
} from '../triads.js';
import { spellDegree } from '../theory.js';
import { arpeggio, strum } from '../audio.js';

const typeLabel = (t) => TRIAD_QUIZ_TYPES.find((x) => x.value === t)?.label || '';
const shapeLines = (shape) => [0, 1].map((k) => ({ from: shape.positions[k], to: shape.positions[k + 1] }));
const play = (shape) => {
  arpeggio(shape.midis, 0.3);
  strum(shape.midis, 1.1);
};

// What the shape is, in interval terms.
function ShapeFacts({ q, shape, triad = q.triad, inv = INVERSIONS[shape.inv] }) {
  const { tones, gaps } = stack(triad, inv.id);
  return (
    <div className="tq-facts">
      <div className="tq-facts-name">
        {triadLong(q.rootName, triad)} · {inv.name}
      </div>
      <div className="tq-facts-row">
        {tones.map((t, i) => (
          <React.Fragment key={i}>
            <Pill semis={t.semis} cls={toneClass(t)}>{t.label}</Pill>
            {i < 2 && <span className="tq-gap">{GAP_SHORT[gaps[i]]}</span>}
          </React.Fragment>
        ))}
      </div>
      <div className="muted small-text">
        Bottom to top · pattern {fmtOffsets(shapeOffsets(triad, inv.id, shape.setId))} · notes{' '}
        {tones.map((t) => spellDegree(q.rootName, t.semis, t.degree)).join(' ')}
      </div>
    </div>
  );
}

export default function TriadQuiz({ settings, onEnd, onLearn }) {
  const quiz = useRef(null);
  if (!quiz.current) quiz.current = createTriadQuiz(settings);
  const [q, setQ] = useState(() => quiz.current.next());
  const [quality, setQuality] = useState(null);
  const [inv, setInv] = useState(null);
  const [tapped, setTapped] = useState(null); // {s, f}
  const [result, setResult] = useState(null);
  const [score, setScore] = useState({ right: 0, total: 0, streak: 0 });

  const qualities = settings.triads.length >= 2 ? TRIADS.filter((t) => settings.triads.includes(t.id)) : TRIADS;
  const low = q.shape.positions[0].s;

  const finish = (ok, notes) => {
    setResult({ ok, notes });
    setScore((s) => ({ right: s.right + (ok ? 1 : 0), total: s.total + 1, streak: ok ? s.streak + 1 : 0 }));
    play(q.type === 'next' ? q.next : q.shape);
  };

  const check = () => {
    if (q.type === 'nameshape') {
      const qOk = quality === q.triad.id;
      // Augmented looks the same in every inversion, so any inversion counts.
      const iOk = q.triad.id === 'aug' || inv === q.inv.id;
      const notes = [];
      if (!qOk) {
        const picked = triadById(quality);
        const want = stack(q.triad, q.inv.id).gaps.map((g) => GAP_SHORT[g]).join(' + ');
        notes.push(`The gaps are ${want}, which is ${q.triad.name.toLowerCase()}, not ${picked.name.toLowerCase()}.`);
      }
      if (!iOk) notes.push(`The bottom note is the ${q.tones[0].label}, so it is the ${q.inv.name.toLowerCase()}.`);
      if (q.triad.id === 'aug') notes.push('Augmented is symmetrical: every inversion has the same shape, so any inversion counts.');
      finish(qOk && iOk, notes);
    }
  };

  const onTap = (s, f) => {
    if (result) return;
    if (q.type === 'find') {
      const hit = q.shape.positions.find((p) => p.s === s && p.f === f);
      if (!hit) return; // only the three dots count
      setTapped({ s, f });
      const ok = hit.tone.semis === q.target.semis;
      finish(ok, ok ? [] : [`That dot is the ${hit.tone.label}. The ${q.target.label} is ringed.`]);
    }
    if (q.type === 'next') {
      if (s !== low) return;
      setTapped({ s, f });
      const want = q.next.positions[0].f;
      const ok = f === want;
      finish(ok, [
        ok
          ? `Yes: fret ${want}.`
          : `It starts on fret ${want}${f !== want ? `, not ${f}` : ''}.`,
        `After the ${q.inv.name.toLowerCase()} comes the ${q.nextInv.name.toLowerCase()}, with the ${q.next.positions[0].tone.label} on the bottom: the next note of the chord.`,
      ]);
    }
  };

  const next = () => {
    setQ(quiz.current.next());
    setQuality(null);
    setInv(null);
    setTapped(null);
    setResult(null);
  };

  // Markers
  let markers;
  let lines = [];
  let from = Math.max(0, q.shape.lo - 2);
  let to = Math.max(from + 5, q.shape.hi + 2);
  const labelled = (shape, extra = {}) =>
    shape.positions.map((p) => ({ s: p.s, f: p.f, label: p.tone.label, cls: toneClass(p.tone), key: `${shape.inv}-${p.s}-${p.f}`, ...extra }));

  if (q.type === 'nameshape') {
    markers = result ? labelled(q.shape) : q.shape.positions.map((p) => ({ s: p.s, f: p.f, label: '', cls: 'blank', key: `${p.s}` }));
    lines = shapeLines(q.shape);
  } else if (q.type === 'find') {
    markers = q.shape.positions.map((p) => {
      const isTarget = p.tone.semis === q.target.semis;
      const tappedHere = tapped && tapped.s === p.s && tapped.f === p.f;
      return result
        ? { s: p.s, f: p.f, label: p.tone.label, cls: toneClass(p.tone), pulse: isTarget, dim: !isTarget && !tappedHere, key: `${p.s}` }
        : { s: p.s, f: p.f, label: '', cls: 'blank', key: `${p.s}` };
    });
    lines = shapeLines(q.shape);
  } else {
    // Enough of the neck to hold this shape and the next one, so it fits on a phone.
    from = Math.max(0, q.shape.lo - 1);
    to = Math.min(15, Math.max(from + 9, q.next.hi + 1));
    markers = labelled(q.shape);
    lines = shapeLines(q.shape);
    if (result) {
      markers = [...markers, ...labelled(q.next, { pulse: true })];
      lines = [...lines, ...shapeLines(q.next)];
      if (tapped && tapped.f !== q.next.positions[0].f) markers.push({ s: tapped.s, f: tapped.f, label: '✗', cls: 'wrong-tap', key: 'x' });
    }
  }

  const ready = q.type === 'nameshape' && quality && (inv != null || quality === 'aug');

  return (
    <div className="session quiz">
      <div className="session-top">
        <button className="btn ghost small" onClick={onEnd}>✕ End</button>
        <div className="session-count">
          {score.right}/{score.total} right{score.streak > 1 ? ` · streak ${score.streak}` : ''}
        </div>
        <span style={{ width: 70 }} />
      </div>

      <div className="session-body quiz-body">
        <div className="prompt-head">
          <div className="kicker">{typeLabel(q.type)} · strings {q.set.short}</div>
          <div className="prompt-instruction">{q.prompt}</div>
        </div>

        <div className="tq-board">
          <Fretboard
            fromFret={from}
            toFret={to}
            fit
            big
            markers={markers}
            lines={lines}
            shadeStrings={q.set.strings}
            onTap={result ? undefined : q.type === 'find' || q.type === 'next' ? onTap : undefined}
          />
          {q.type === 'next' && !result && (
            <div className="muted center small-text">Tap a fret on the {LOW_NAME[low]} string</div>
          )}
          {q.type === 'find' && !result && <div className="muted center small-text">Tap one of the three dots</div>}
        </div>

        {q.type === 'nameshape' && (
          <div className="tq-choices">
            <div className="label">Which triad?</div>
            <div className="tq-row">
              {qualities.map((t) => (
                <button
                  key={t.id}
                  className={`quiz-choice ${quality === t.id ? 'on' : ''} ${result ? (t.id === q.triad.id ? 'right' : quality === t.id ? 'wrong' : '') : ''}`}
                  onClick={() => !result && setQuality(t.id)}
                >
                  {t.name}
                </button>
              ))}
            </div>
            <div className="label">Which inversion?</div>
            <div className="tq-row">
              {INVERSIONS.map((i) => (
                <button
                  key={i.id}
                  disabled={!result && quality === 'aug'}
                  className={`quiz-choice ${inv === i.id ? 'on' : ''} ${result && q.triad.id !== 'aug' ? (i.id === q.inv.id ? 'right' : inv === i.id ? 'wrong' : '') : ''}`}
                  onClick={() => !result && setInv(i.id)}
                >
                  {i.name}
                </button>
              ))}
            </div>
            {!result && <div className="muted small-text">Hint: read the gaps between the dots. {q.set.id === '321' ? 'G to B: same fret is a major 3rd, one fret back a minor 3rd, one fret up a 4th. B to e works like the other strings: same fret is a 4th.' : 'Same fret on the next string is a 4th; one fret back is a major 3rd, two back a minor 3rd.'}</div>}
          </div>
        )}

        {result && (
          <div className={`quiz-result ${result.ok ? 'ok' : 'bad'}`}>
            <div className="quiz-verdict">{result.ok ? 'Correct!' : 'Not quite'}</div>
            {result.notes.map((t, i) => (
              <p key={i}>{t}</p>
            ))}
            <ShapeFacts q={q} shape={q.shape} />
            {q.type === 'next' && <ShapeFacts q={q} shape={q.next} />}
          </div>
        )}
      </div>

      <div className="session-foot">
        <div className="session-actions">
          <button className="btn ghost" onClick={() => play(q.shape)}>▶ Hear it</button>
          {result && (
            <button className="btn ghost" onClick={() => onLearn({ chapter: 'triads', rootPc: q.rootPc, id: q.triad.id, setId: q.set.id })}>
              Why? Learn this
            </button>
          )}
          {result ? (
            <button className="btn" onClick={next}>Next ▶</button>
          ) : q.type === 'nameshape' ? (
            <button className="btn" disabled={!ready} onClick={check}>Check</button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
