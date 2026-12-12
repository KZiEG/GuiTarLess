import React from 'react';
import Fretboard from './Fretboard.jsx';
import { MODES, QUALITY, stepText, thirdText } from '../modes.js';
import { toneClass, stack, INVERSIONS } from '../triads.js';
import { spellDegree } from '../theory.js';

// The circle of modes: seven modes round a ring, the step between their roots on each arrow.
export function ModeCircle({ selected, onSelect, highlight, names, center }) {
  const C = 170;
  const R = 118;
  const NODE = 36;
  const ang = (i) => ((-90 + (i * 360) / 7) * Math.PI) / 180;
  const pt = (a, r = R) => [C + r * Math.cos(a), C + r * Math.sin(a)];
  const gap = Math.asin((NODE + 6) / R); // angle taken up by a node
  const sel = selected != null ? MODES[selected] : null;

  return (
    <svg className="mode-circle" viewBox="0 0 340 340" role="img" aria-label="Circle of modes">
      <defs>
        <marker id="mc-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" className="mc-arrowhead" />
        </marker>
      </defs>
      {MODES.map((m, i) => {
        const a1 = ang(i) + gap;
        const a2 = ang(i + 1) - gap;
        const [x1, y1] = pt(a1);
        const [x2, y2] = pt(a2);
        const mid = (ang(i) + ang(i + 1)) / 2;
        const [lx, ly] = pt(mid, R + 20);
        const half = m.toNext === 1;
        const lit = highlight && highlight.includes(i) && highlight.includes((i + 1) % 7);
        const faded = highlight && !lit;
        return (
          <g key={`arc${i}`} className={`${lit ? 'mc-lit' : ''} ${faded ? 'mc-faded' : ''}`}>
            <path d={`M${x1} ${y1} A${R} ${R} 0 0 1 ${x2} ${y2}`} className={`mc-arc ${half ? 'half' : ''}`} markerEnd="url(#mc-arrow)" />
            <text x={lx} y={ly + 5} className={`mc-step ${half ? 'half' : ''}`}>{stepText(m.toNext)}</text>
          </g>
        );
      })}
      {MODES.map((m, i) => {
        const [x, y] = pt(ang(i));
        const on = selected === i || (highlight && highlight.includes(i));
        const faded = highlight && !highlight.includes(i);
        return (
          <g
            key={m.id}
            className={`mc-node ${QUALITY[m.quality].cls} ${on ? 'on' : ''} ${faded ? 'mc-faded' : ''}`}
            transform={`translate(${x} ${y})`}
            onClick={() => onSelect && onSelect(i)}
          >
            <circle r={NODE} />
            <text y="-10" className="mc-roman">{names ? `${m.degree} · ${names[i]}` : m.degree}</text>
            <text y="5" className="mc-name">{m.name}</text>
            <text y="19" className="mc-q">{QUALITY[m.quality].short}{m.quality === 'dim' ? ' °' : ''}</text>
          </g>
        );
      })}
      {center ? (
        <g className="mc-center">
          {center.map((line, k) => (
            <text key={k} x={C} y={C - 10 * (center.length - 1) + k * 20 + 4} className={k === 0 ? 'mc-c-steps' : 'mc-c-sub'}>{line}</text>
          ))}
        </g>
      ) : sel ? (
        <g className="mc-center">
          <text x={C} y={C - 22} className="mc-c-name">{sel.name}</text>
          <text x={C} y={C - 2} className="mc-c-sub">degree {sel.degree} · {QUALITY[sel.quality].name}</text>
          <text x={C} y={C + 18} className="mc-c-steps">{sel.steps.map(stepText).join(' ')}</text>
          <text x={C} y={C + 38} className="mc-c-ivs">{sel.labels.join(' ')}</text>
        </g>
      ) : (
        <g className="mc-center">
          <text x={C} y={C - 4} className="mc-c-sub">Tap a mode</text>
          <text x={C} y={C + 16} className="mc-c-steps">½ = half step · 1 = whole step</text>
        </g>
      )}
    </svg>
  );
}

// One mode as its steps: root to octave, spaced by semitones, with the 3rd (and 5th) bracketed.
export function StepRow({ mode, showLabels = true, showBrackets = true, highlight = false, hideAnswer = false }) {
  const W = 340;
  const L = 16;
  const span = W - 2 * L;
  const x = (s) => L + (s / 12) * span;
  const all = [...mode.semis, 12];
  const flat5 = mode.fifth === 6;
  return (
    <svg className={`step-row ${highlight ? 'on' : ''}`} viewBox={`0 0 ${W} 96`} role="img" aria-label={`${mode.name} steps`}>
      <line x1={x(0)} x2={x(12)} y1="34" y2="34" className="sr-line" />
      {mode.steps.map((st, k) => (
        <text key={`s${k}`} x={(x(all[k]) + x(all[k + 1])) / 2} y="24" className={`sr-step ${st === 1 ? 'half' : ''}`}>
          {stepText(st)}
        </text>
      ))}
      {all.map((s, k) => {
        const end = k === 0 || k === 7;
        return end ? (
          <rect key={`n${k}`} x={x(s) - 6} y="28" width="12" height="12" rx="2" className="sr-end" />
        ) : (
          <circle key={`n${k}`} cx={x(s)} cy="34" r="4" className="sr-dot" />
        );
      })}
      {showLabels &&
        all.map((s, k) => (
          <text key={`l${k}`} x={x(s)} y="55" className={`sr-label ${k === 2 ? 'third' : ''} ${k === 4 && flat5 ? 'flat5' : ''}`}>
            {k === 7 ? '8' : mode.labels[k]}
          </text>
        ))}
      {showBrackets && (
        <>
          <path d={`M${x(0)} 62 v6 H${x(mode.third)} v-6`} className="sr-bracket third" />
          <text x={(x(0) + x(mode.third)) / 2} y="80" className="sr-bracket-text third">
            {hideAnswer ? `${thirdText(mode.third)} to the 3rd` : `${thirdText(mode.third)} · ${mode.third === 4 ? 'major' : 'minor'} 3rd`}
          </text>
          <path d={`M${x(0)} 84 v6 H${x(mode.fifth)} v-6`} className={`sr-bracket fifth ${flat5 ? 'flat5' : ''}`} />
          <text x={x(mode.fifth) + 6} y="92" className={`sr-bracket-text fifth ${flat5 ? 'flat5' : ''}`} textAnchor="start">
            {hideAnswer ? `${flat5 ? '3' : '3½'} to the 5th` : flat5 ? '3 · ♭5 (diminished)' : '3½ · perfect 5th'}
          </text>
        </>
      )}
    </svg>
  );
}

// The chords of a progression as triad shapes, labelled by interval from each chord's root.
export function ProgressionShapes({ voiced, labels = 'iv', set, onPlay, active }) {
  return (
    <div className="prog-shapes">
      {voiced.map((v, n) => {
        const { chord, shape } = v;
        if (!shape) return null;
        const from = Math.max(0, shape.lo - 1);
        const to = Math.max(from + 4, shape.hi + 1);
        const markers = shape.positions.map((p) => ({
          s: p.s,
          f: p.f,
          cls: toneClass(p.tone),
          label: labels === 'notes' ? spellDegree(chord.note, p.tone.semis, p.tone.degree) : p.tone.label,
          key: `${n}-${p.s}`,
        }));
        const lines = [0, 1].map((k) => ({ from: shape.positions[k], to: shape.positions[k + 1] }));
        return (
          <div key={n} className={`shape-card prog-card ${active === n ? 'on' : ''}`}>
            <div className="shape-card-head">
              <div>
                <div className="shape-card-title">
                  {n + 1}. {chord.symbol} <span className="muted">({v.degree === 7 ? 'I, 8' : chord.numeral})</span>
                </div>
                <div className="muted small-text">
                  {INVERSIONS[shape.inv].name} · {stack(chord.triad, shape.inv).tones.map((t) => t.label).join(' ')} · frets{' '}
                  {shape.frets.join('–')} · {chord.mode.name}
                </div>
              </div>
              {onPlay && (
                <button className="btn icon" onClick={() => onPlay(n)} aria-label={`Play ${chord.symbol}`}>▶</button>
              )}
            </div>
            <Fretboard fromFret={from} toFret={to} markers={markers} lines={lines} shadeStrings={set.strings} fit />
          </div>
        );
      })}
    </div>
  );
}
