import React, { useRef, useState } from 'react';
import { Formula } from '../components/ui.jsx';
import { INTERVALS, intervalClass, nameToPc } from '../theory.js';
import { COLUMNS, QUIZ_TYPES, createQuiz, grade } from '../quiz.js';
import { arpeggio } from '../audio.js';

const typeLabel = (t) => QUIZ_TYPES.find((x) => x.value === t)?.label || '';

export default function QuizSession({ settings, cfg, onEnd, onLearn }) {
  const quiz = useRef(null);
  if (!quiz.current) quiz.current = createQuiz(settings, cfg);
  const [q, setQ] = useState(() => quiz.current.next());
  const [picked, setPicked] = useState(() => (q.type === 'build' ? [0] : []));
  const [choice, setChoice] = useState(null);
  const [result, setResult] = useState(null);
  const [score, setScore] = useState({ right: 0, total: 0, streak: 0, best: 0 });

  const notesMode = settings.answerWith === 'notes';
  const rootMidi = 57 + ((nameToPc(q.rootName) - 9 + 12) % 12);
  const play = (semis) => {
    const notes = [...semis].sort((a, b) => a - b).map((n) => rootMidi + n);
    arpeggio(cfg.id === 'scales' ? [...notes, rootMidi + 12] : notes, cfg.id === 'scales' ? 0.22 : 0.3);
  };

  const toggle = (n) => {
    if (result) return;
    if (q.type === 'build' && n === 0) return; // the root is given
    if (q.type === 'odd') return setPicked([n]);
    setPicked((p) => (p.includes(n) ? p.filter((x) => x !== n) : [...p, n]));
  };

  const ready = q.type === 'odd' ? picked.length === 1 : q.type === 'name' ? picked.length > 0 && choice : picked.length > (q.type === 'build' ? 1 : 0);

  const check = () => {
    const r = grade(q, picked, choice);
    setResult(r);
    setScore((s) => {
      const streak = r.ok ? s.streak + 1 : 0;
      return { right: s.right + (r.ok ? 1 : 0), total: s.total + 1, streak, best: Math.max(s.best, streak) };
    });
    play(q.item.semis);
  };

  const next = () => {
    const nq = quiz.current.next();
    setQ(nq);
    setPicked(nq.type === 'build' ? [0] : []);
    setChoice(null);
    setResult(null);
  };

  // Label for a column / chip
  const primary = (n) => {
    if (q.type === 'name') return INTERVALS[n].label;
    return notesMode ? q.noteOf(n) : INTERVALS[n].label;
  };
  const secondary = (n) => {
    if (result) return q.type === 'name' ? q.noteOf(n) : notesMode ? INTERVALS[n].label : q.noteOf(n);
    if (q.type === 'name' || !settings.quizHints) return null;
    return notesMode ? INTERVALS[n].label : null; // hint: interval under the note name
  };
  const mark = (n) => {
    if (!result) return picked.includes(n) ? 'picked' : '';
    if (result.correct.includes(n)) return 'right';
    if (result.wrong.includes(n)) return 'wrong';
    if (result.missed.includes(n)) return 'missed';
    return '';
  };

  const tiles = q.type === 'odd' ? q.list : COLUMNS;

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
          <div className="kicker">{typeLabel(q.type)}</div>
          {q.type === 'change' ? (
            <div className={`prompt-symbol change ${q.fromName.length + q.name.length > 10 ? 'long' : ''}`}>
              <span>{q.fromName}</span>
              <span className="arrow">→</span>
              <span>{q.name}</span>
            </div>
          ) : q.type === 'name' ? (
            <div className={`quiz-shown ${q.shown.length > 4 ? 'many' : ''}`}>
              {q.shown.map((n, i) => (
                <span key={i} className="quiz-note">{n}</span>
              ))}
            </div>
          ) : (
            <div className={`prompt-symbol ${q.name.length > 7 ? 'long' : ''}`}>{q.name}</div>
          )}
          <div className="prompt-instruction">{q.prompt}</div>
          {q.type === 'build' && !result && <div className="muted small-text">The root is filled in for you.</div>}
        </div>

        <div className={`quiz-grid ${q.type === 'odd' ? 'odd' : ''}`}>
          {tiles.map((n) => {
            const sec = secondary(n);
            return (
              <button
                key={n}
                className={`quiz-tile ${mark(n)} ${result ? intervalClass(n) : ''} ${q.type === 'build' && n === 0 ? 'locked' : ''}`}
                onClick={() => toggle(n)}
              >
                <span className="qt-main">{primary(n)}</span>
                {sec && <span className="qt-sub">{sec}</span>}
                {result && mark(n) === 'right' && <span className="qt-badge">✓</span>}
                {result && mark(n) === 'wrong' && <span className="qt-badge">✗</span>}
              </button>
            );
          })}
        </div>

        {q.type === 'name' && (
          <div className="quiz-choices">
            <div className="label">Which {cfg.noun} is it?</div>
            {q.choices.map((c) => (
              <button
                key={c.id}
                className={`quiz-choice ${choice === c.id ? 'on' : ''} ${
                  result ? (c.id === q.item.id ? 'right' : choice === c.id ? 'wrong' : '') : ''
                }`}
                onClick={() => !result && setChoice(c.id)}
              >
                {c.label}
              </button>
            ))}
          </div>
        )}

        {result && (
          <div className={`quiz-result ${result.ok ? 'ok' : 'bad'}`}>
            <div className="quiz-verdict">{result.ok ? 'Correct!' : 'Not quite'}</div>
            {result.notes.map((t, i) => (
              <p key={i}>{t}</p>
            ))}
            <div className="quiz-answer">
              <span className="quiz-answer-name">{q.name}</span>
              <Formula semis={q.item.semis} notes={q.item.semis.map((n) => q.noteOf(n))} />
            </div>
          </div>
        )}
      </div>

      <div className="session-foot">
        <div className="session-actions">
          <button className="btn ghost" onClick={() => play(q.type === 'name' ? q.answer : result ? q.item.semis : picked)}>
            ▶ {result ? 'Hear it' : q.type === 'name' ? 'Hear the notes' : 'Hear my answer'}
          </button>
          {result && (
            <button className="btn ghost" onClick={() => onLearn({ chapter: cfg.id, rootPc: q.rootPc, id: q.item.id })}>
              Why? Learn this
            </button>
          )}
          {result ? (
            <button className="btn" onClick={next}>Next ▶</button>
          ) : (
            <button className="btn" disabled={!ready} onClick={check}>Check</button>
          )}
        </div>
      </div>
    </div>
  );
}
