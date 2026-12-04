import React, { useEffect, useMemo, useState } from 'react';
import Fretboard from '../components/Fretboard.jsx';
import { Chips, KeyPicker, Section, Callout, Segmented, Pill, KeyIdeas } from '../components/ui.jsx';
import {
  TRIADS, INVERSIONS, TRIAD_SETS, triadById, setById, stack, shapeOffsets, fmtOffsets, toneClass, spellTriad,
  triadSymbol, triadLong, placeShapes, shapesUpTheNeck, GAP_NAMES, GAP_SHORT,
} from '../triads.js';
import { spellDegree, STRING_NAMES } from '../theory.js';
import { arpeggio, strum } from '../audio.js';

const playShape = (shape) => {
  arpeggio(shape.midis, 0.3);
  strum(shape.midis, 1.1);
};

// A vertical stack: top note at the top, gaps between.
function TriadStack({ triad, invId, rootName, labels, title }) {
  const { tones, gaps } = stack(triad, invId);
  const rows = [];
  for (let k = 2; k >= 0; k--) {
    rows.push(
      <div key={`t${k}`} className="ts-tone">
        <Pill semis={tones[k].semis} cls={toneClass(tones[k])}>{tones[k].label}</Pill>
        {labels === 'notes' && <span className="ts-note">{spellDegree(rootName, tones[k].semis, tones[k].degree)}</span>}
      </div>,
    );
    if (k > 0) rows.push(<div key={`g${k}`} className="ts-gap">{GAP_SHORT[gaps[k - 1]]}<span>{gaps[k - 1]} frets</span></div>);
  }
  return (
    <div className="ts">
      {title && <div className="ts-title">{title}</div>}
      {rows}
      <div className="ts-bottom">bottom</div>
    </div>
  );
}

// Pick a comfortable place on the neck for a shape (avoid open strings when we can).
function comfy(shapes) {
  return shapes.find((s) => s.lo >= 1 && s.hi <= 12) || shapes.find((s) => s.lo >= 1) || shapes[0];
}

function shapeMarkers(shape, triad, rootName, labels, withGhost) {
  const markers = shape.positions.map((p) => ({
    s: p.s, f: p.f, cls: toneClass(p.tone),
    label: labels === 'notes' ? spellDegree(rootName, p.tone.semis, p.tone.degree) : p.tone.label,
    key: `${shape.inv}-${p.s}-${p.f}`,
  }));
  // Dashed ghost: where the changed note sits in the "parent" triad (e.g. minor → major).
  if (withGhost && triad.parent) {
    const parent = triadById(triad.parent);
    for (const p of shape.positions) {
      if (!parent.semis.includes(p.tone.semis)) {
        const pt = parent.tones.find((t) => t.degree === p.tone.degree);
        markers.push({ s: p.s, f: p.f + (pt.semis - p.tone.semis), label: pt.label, cls: toneClass(pt), ghost: true, key: `g${p.s}` });
      }
    }
  }
  return markers;
}
const shapeLines = (shape) => [0, 1].map((k) => ({ from: shape.positions[k], to: shape.positions[k + 1] }));

export default function Triads({ focus }) {
  const [rootPc, setRootPc] = useState(7); // G
  const [triadId, setTriadId] = useState('major');
  const [setId, setSetId] = useState('321');
  const [labels, setLabels] = useState('iv');
  const [shapeTab, setShapeTab] = useState(0);
  const [kiInv, setKiInv] = useState(0);

  useEffect(() => {
    if (!focus) return;
    setRootPc(focus.rootPc);
    if (focus.id) setTriadId(focus.id);
    if (focus.setId) setSetId(focus.setId);
    window.scrollTo(0, 0);
  }, [focus]);

  const triad = triadById(triadId);
  const set = setById(setId);
  const sp = spellTriad(rootPc, triad);
  const rootName = sp.rootName;
  const parent = triad.parent ? triadById(triad.parent) : null;
  const neck = useMemo(() => shapesUpTheNeck(rootPc, triad, setId), [rootPc, triad, setId]);

  return (
    <div className="page">
      <header className="page-head">
        <div className="kicker">Learn · Chapter 3</div>
        <h1>Triads on three strings</h1>
        <p className="lede">
          A triad is three notes: a root, a 3rd and a 5th. On three neighbouring strings each triad has three shapes, one
          per inversion. Learn the shapes by their intervals and they work in every key.
        </p>
      </header>

      <KeyIdeas title="Triads, inversions and shapes">
        <h3>1. Triads are stacked 3rds</h3>
        <p>
          So far every note was measured from the root. Triads add a second view: the gap between neighbouring notes.
        </p>
        <table className="ki-table">
          <thead>
            <tr><th>Triad</th><th>From the root</th><th>Stacked gaps</th></tr>
          </thead>
          <tbody>
            {TRIADS.map((t) => {
              const g = stack(t, 0).gaps;
              return (
                <tr key={t.id} className={t.id === triadId ? 'on' : ''} onClick={() => setTriadId(t.id)}>
                  <td>{t.name}</td>
                  <td>{t.tones.map((x) => x.label).join(' ')}</td>
                  <td>{GAP_NAMES[g[0]]} + {GAP_NAMES[g[1]]}</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <h3>2. Inversions decide which note is on the bottom</h3>
        <ul>
          <li><b>Root position:</b> 1 – 3 – 5 (3rd + 3rd)</li>
          <li><b>1st inversion:</b> 3 – 5 – 1 (3rd + 4th)</li>
          <li><b>2nd inversion:</b> 5 – 1 – 3 (4th + 3rd)</li>
        </ul>

        <h3>3. The shapes on each string set</h3>
        <div className="tabs" role="tablist">
          {TRIAD_SETS.map((st) => (
            <button
              key={st.id}
              role="tab"
              aria-selected={setId === st.id}
              className={`tab ${setId === st.id ? 'on' : ''}`}
              onClick={() => setSetId(st.id)}
            >
              <span className="tab-name">{st.short}</span>
              <span className="tab-sub">{st.strings.map((i) => STRING_NAMES[i]).join(' ')}</span>
            </button>
          ))}
        </div>
        <div className="tab-panel ki-panel" role="tabpanel">
          <Segmented
            value={kiInv}
            onChange={setKiInv}
            options={INVERSIONS.map((i) => ({ value: i.id, label: i.id === 0 ? 'Root' : i.short }))}
          />
          <p className="small-text">
            <b>{INVERSIONS[kiInv].name}</b>: {INVERSIONS[kiInv].bottom} on the bottom. Frets are relative to the bottom note, lowest string first.
          </p>
          <table className="ki-table shapes">
            <thead>
              <tr><th>Triad</th><th>Pattern</th><th>Order</th><th>Gaps</th></tr>
            </thead>
            <tbody>
              {TRIADS.map((t) => {
                const st = stack(t, kiInv);
                return (
                  <tr key={t.id} className={t.id === triadId ? 'on' : ''} onClick={() => setTriadId(t.id)}>
                    <td><b>{t.name}</b></td>
                    <td className="ki-off">{fmtOffsets(shapeOffsets(t, kiInv, setId))}</td>
                    <td className="nowrap">{st.tones.map((x) => x.label).join(' ')}</td>
                    <td className="nowrap">{st.gaps.map((g) => GAP_SHORT[g]).join(' + ')}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="muted small-text">
          {setId === '321'
            ? 'For example, C major in root position on G–B–e is frets 5, 5, 3, and D major in 2nd inversion is 2, 3, 2: the top of an open D chord.'
            : 'For example, G major in root position on 6–5–4 is frets 3, 2, 0: the bottom of an open G chord.'}
        </p>

        <h3>4. Patterns to notice</h3>
        <ul>
          <li><b>One note turns major into minor.</b> In every inversion only the 3rd moves, by one fret. Diminished then lowers the 5th of minor; augmented raises the 5th of major.</li>
          <li><b>The three inversions stack up the neck.</b> Root position, then 1st, then 2nd, then root position again an octave higher. Each one starts on the next note of the chord.</li>
          <li><b>G–B–e shapes are different.</b> G to B is a major 3rd, not a 4th, so the note on the B string sits one fret higher than it would on the lower strings. That is the same G→B shift from the Intervals lesson.</li>
          <li><b>6–5–4 and 5–4–3 share shapes.</b> Those strings are all tuned a 4th apart, so the same pattern works on both.</li>
          <li><b>Augmented is symmetrical.</b> Both gaps are major 3rds in every inversion, so all three shapes look the same.</li>
        </ul>
      </KeyIdeas>

      <Section>
        <KeyPicker value={rootPc} onChange={setRootPc} />
        <div className="label">Triad</div>
        <Chips
          value={triadId}
          onChange={setTriadId}
          options={TRIADS.map((t) => ({ value: t.id, label: t.name, sub: t.tones.map((x) => x.label).join(' ') }))}
        />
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
        <div className="triad-head">
          <span className="chord-symbol">{triadSymbol(rootName, triad)}</span>
          <span className="muted">{triadLong(rootName, triad)} · {sp.notes.join(' ')}</span>
        </div>
      </Section>

      <Section kicker="Part 1" title="Stacked 3rds">
        <div className="stack-row">
          <TriadStack triad={triad} invId={0} rootName={rootName} labels={labels} />
          <div className="stack-text">
            <p>
              Start on the root and stack two 3rds: a <b>{GAP_NAMES[stack(triad, 0).gaps[0]]}</b> then a{' '}
              <b>{GAP_NAMES[stack(triad, 0).gaps[1]]}</b>.
            </p>
            {parent && (
              <p className="muted">
                Compared with {parent.name.toLowerCase()}:{' '}
                {(() => {
                  const moved = parent.tones.find((t) => !triad.semis.includes(t.semis));
                  const into = triad.tones.find((t) => !parent.semis.includes(t.semis));
                  return `the ${moved.label} becomes ${into.label}, one fret ${into.semis > moved.semis ? 'higher' : 'lower'}.`;
                })()}
              </p>
            )}
          </div>
        </div>
      </Section>

      <Section kicker="Part 2" title="Inversions">
        <p>The same three notes, re-ordered so a different one is on the bottom. The gaps change with it.</p>
        <div className="stack-trio">
          {INVERSIONS.map((inv) => (
            <TriadStack key={inv.id} triad={triad} invId={inv.id} rootName={rootName} labels={labels} title={inv.name} />
          ))}
        </div>
      </Section>

      <Section kicker="Part 3" title={`Shapes on strings ${set.short}`}>
        <p>
          Each inversion as a hand shape: pick a tab. The fret pattern is relative to the bottom note, so the shape moves anywhere on
          the neck. {parent && <>Dashed circles show where the changed note sits in {parent.name.toLowerCase()}.</>}
        </p>
        <div className="tabs" role="tablist">
          {INVERSIONS.map((inv) => (
            <button
              key={inv.id}
              role="tab"
              aria-selected={shapeTab === inv.id}
              className={`tab ${shapeTab === inv.id ? 'on' : ''}`}
              onClick={() => setShapeTab(inv.id)}
            >
              <span className="tab-name">{inv.name}</span>
              <span className="tab-sub">{stack(triad, inv.id).tones.map((t) => t.label).join(' ')}</span>
            </button>
          ))}
        </div>
        {(() => {
          const inv = INVERSIONS[shapeTab];
          const shape = comfy(placeShapes(rootPc, triad, inv.id, setId));
          if (!shape) return null;
          const { gaps, tones } = stack(triad, inv.id);
          return (
            <div className="shape-card tab-panel" role="tabpanel">
              <div className="shape-card-head">
                <div>
                  <div className="shape-card-title">{inv.name}: {inv.bottom} on the bottom</div>
                  <div className="muted small-text">
                    {tones.map((t) => t.label).join(' – ')} · gaps {GAP_SHORT[gaps[0]]} + {GAP_SHORT[gaps[1]]} · pattern{' '}
                    <b>{fmtOffsets(shapeOffsets(triad, inv.id, setId))}</b> · frets {shape.frets.join('–')}
                  </div>
                </div>
                <button className="btn icon" onClick={() => playShape(shape)} aria-label={`Play ${inv.name}`}>▶</button>
              </div>
              <Fretboard
                fromFret={Math.max(0, shape.lo - 1)}
                toFret={Math.max(Math.max(0, shape.lo - 1) + 4, shape.hi + 1)}
                markers={shapeMarkers(shape, triad, rootName, labels, true)}
                lines={shapeLines(shape)}
                shadeStrings={set.strings}
                fit
              />
            </div>
          );
        })()}
      </Section>

      <Section kicker="Part 4" title="Up the neck">
        <p>
          All the shapes of {triadSymbol(rootName, triad)} on strings {set.short}, in order. Each inversion starts on
          the next note of the chord, and the pattern repeats every 12 frets.
        </p>
        <Fretboard
          fromFret={0}
          toFret={15}
          markers={neck.flatMap((sh) => shapeMarkers(sh, triad, rootName, labels, false))}
          lines={neck.flatMap(shapeLines)}
          shadeStrings={set.strings}
        />
        <div className="shape-list">
          {neck.map((sh, i) => (
            <button key={i} className="shape-item" onClick={() => playShape(sh)}>
              <span className="shape-str">{i + 1}</span>
              <span className="shape-desc">
                {INVERSIONS[sh.inv].name} · frets {sh.frets.join('–')} ·{' '}
                {stack(triad, sh.inv).tones.map((t) => t.label).join(' ')}
              </span>
              <span className="shape-play">▶</span>
            </button>
          ))}
        </div>
        <Callout tone="tip">
          Try it: play the shapes above in order with one hand position each, and say the bottom interval out loud as you
          go ({INVERSIONS.map((inv) => stack(triad, inv.id).tones[0].label).join(', ')}…).
        </Callout>
      </Section>
    </div>
  );
}
