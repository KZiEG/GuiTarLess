import React, { useEffect, useState } from 'react';
import Intervals from './pages/Intervals.jsx';
import Chords from './pages/Chords.jsx';
import Scales from './pages/Scales.jsx';
import Triads from './pages/Triads.jsx';
import Modes from './pages/Modes.jsx';
import Practice from './pages/Practice.jsx';

const TABS = [
  { id: 'intervals', label: 'Intervals', icon: '↔', sub: 'Foundation' },
  { id: 'learn', label: 'Learn', icon: '◎', sub: 'Lesson' },
  { id: 'practice', label: 'Practice', icon: '♪', sub: 'Play' },
];

export const CHAPTERS = [
  { id: 'chords', label: 'Chapter 1: Chords', short: 'Chords' },
  { id: 'scales', label: 'Chapter 2: Scales', short: 'Scales' },
  { id: 'triads', label: 'Chapter 3: Triads', short: 'Triads' },
  { id: 'modes', label: 'Chapter 4: Modes & Progressions', short: 'Modes' },
];

const CHAPTER_STORE = 'guitarless.chapter';
function loadChapter() {
  try {
    const c = localStorage.getItem(CHAPTER_STORE);
    if (CHAPTERS.some((x) => x.id === c)) return c;
  } catch (e) { /* storage unavailable */ }
  return 'chords';
}

// #learn, #practice, #intervals. Old links (#chords) still open the chords lesson.
const fromHash = () => {
  const h = window.location.hash.replace('#', '');
  if (h === 'chords') return 'learn';
  return TABS.some((t) => t.id === h) ? h : 'intervals';
};

export default function App() {
  const [tab, setTab] = useState(fromHash);
  const [chapter, setChapterState] = useState(() => (window.location.hash === '#chords' ? 'chords' : loadChapter()));
  const [focus, setFocus] = useState(null);

  useEffect(() => {
    const onHash = () => setTab(fromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const setChapter = (c) => {
    setChapterState(c);
    setFocus(null);
    try { localStorage.setItem(CHAPTER_STORE, c); } catch (e) { /* ignore */ }
  };

  const go = (id) => {
    window.location.hash = id;
    setTab(id);
    window.scrollTo(0, 0);
  };

  const showChapter = tab === 'learn' || tab === 'practice';

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          Gui<span>Tar</span>Less
        </div>
        <div className="brand-sub">intervals → chords & scales → the neck</div>
      </header>

      {showChapter && (
        <div className="chapter-bar">
          <label className="select-wrap">
            <span className="select-label">Chapter</span>
            <select className="select chapter-select" value={chapter} onChange={(e) => setChapter(e.target.value)}>
              {CHAPTERS.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          </label>
        </div>
      )}

      <main>
        {tab === 'intervals' && <Intervals />}
        {tab === 'learn' &&
          (chapter === 'scales' ? <Scales focus={focus} /> : chapter === 'triads' ? <Triads focus={focus} /> : chapter === 'modes' ? <Modes focus={focus} /> : <Chords focus={focus} />)}
        {tab === 'practice' && (
          <Practice
            chapter={chapter}
            onLearn={(f) => {
              setChapter(f.chapter);
              setFocus({ ...f, t: Date.now() });
              go('learn');
            }}
          />
        )}
      </main>

      <nav className="tabbar">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => go(t.id)}>
            <span className="tab-icon">{t.icon}</span>
            <span className="tab-label">{t.label}</span>
            <span className="tab-sub">{t.id === 'intervals' ? t.sub : CHAPTERS.find((c) => c.id === chapter).short}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
