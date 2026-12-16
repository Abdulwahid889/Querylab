import { Menu, Sun, Moon, CircleCheck, Search, ArrowLeft, ArrowRight, ChartNoAxesColumn } from 'lucide-react';
import { useEffect, useState, useMemo, useRef } from 'react';
import { MODULES, ALL } from './lessons';
import { markVisited, useProgress, resetProgress } from './progress';
import { usePrefs, setPref, PATHS } from './prefs';
import LessonSteps from './components/LessonSteps';
import Tour from './components/Tour';
import CommandPalette, { matchPages } from './components/CommandPalette';
import { isMac } from './components/SqlBlock';
import { PageSchemaProvider, PageSchemaRail } from './components/PageSchema';
import ProgressPage from './components/ProgressPage';

// #progress is a dashboard, not a lesson: it is never marked visited and has no pager.
const PROGRESS = { id: 'progress', title: 'Your progress', module: 'You', plain: true, C: ProgressPage };
import Landing, { LANDING_SECTIONS } from './landing/Landing';

// Empty hash, #home or a landing section anchor shows the landing page; lesson ids open the app.
function currentId() {
  const h = window.location.hash.replace(/^#\/?/, '');
  if (h === '' || h === 'home' || LANDING_SECTIONS.includes(h)) return 'home';
  if (h === 'progress') return 'progress';
  return ALL.some((x) => x.id === h) ? h : 'welcome';
}

export default function App() {
  const [id, setId] = useState(currentId);
  const [menu, setMenu] = useState(false);
  const [help, setHelp] = useState(false);
  const [touring, setTouring] = useState(false);
  const [palette, setPalette] = useState(false);
  const [filter, setFilter] = useState('');
  const [pop, setPop] = useState(false);
  const lastSolved = useRef(null);
  const [theme, setTheme] = useState(() => localStorage.getItem('querylab-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  const progress = useProgress();
  const prefs = usePrefs();

  useEffect(() => {
    const on = () => setId(currentId());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  // Ctrl/⌘ + K opens the page palette from anywhere in the app.
  useEffect(() => {
    const on = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette((o) => !o);
      }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);
  // The solved counter pops when it goes up (not on first load).
  const solvedNow = Object.keys(progress.solved).length;
  useEffect(() => {
    if (lastSolved.current !== null && solvedNow > lastSolved.current) {
      setPop(true);
      const t = setTimeout(() => setPop(false), 600);
      lastSolved.current = solvedNow;
      return () => clearTimeout(t);
    }
    lastSolved.current = solvedNow;
  }, [solvedNow]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('querylab-theme', theme);
  }, [theme]);
  useEffect(() => {
    setMenu(false);
    setHelp(false);
    if (id === 'home') {
      document.title = 'QueryLab · Learn databases by running them';
      return;
    }
    window.scrollTo(0, 0);
    if (id === 'progress') {
      document.title = 'Your progress · QueryLab';
      return;
    }
    markVisited(id);
    const item = ALL.find((x) => x.id === id);
    document.title = `${item.title} · QueryLab`;
    // First real lesson after choosing a path: offer the tour once.
    if (prefs.path && !prefs.toured && !item.plain) {
      setTimeout(() => setTouring(true), 600);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const go = (to) => {
    window.location.hash = to;
  };
  const visitedCount = useMemo(() => ALL.filter((x) => progress.visited[x.id]).length, [progress]);
  if (id === 'home') return <Landing go={go} theme={theme} setTheme={setTheme} />;

  const idx = ALL.findIndex((x) => x.id === id);
  const item = id === 'progress' ? PROGRESS : ALL[idx];
  const prev = idx > 0 ? ALL[idx - 1] : undefined;
  const next = idx >= 0 ? ALL[idx + 1] : undefined;
  const solvedCount = Object.keys(progress.solved).length;
  const C = item.C;

  const pct = Math.round((visitedCount / ALL.length) * 100);
  const shown = filter.trim() ? new Set(matchPages(filter).map((x) => x.id)) : null;

  const endTour = () => {
    setTouring(false);
    setPref({ toured: true });
  };

  let body;
  if (item.plain) body = <C key={id} go={go} />;
  else {
    // Lesson components are plain JSX (no hooks), so we can split them into steps.
    const content = C({ go });
    body = <LessonSteps key={id} content={content} onePage={prefs.onePage} setOnePage={(v) => setPref({ onePage: v })} next={next} go={go} />;
  }

  return (
    <PageSchemaProvider pageKey={id}>
    <div className={`app ${menu ? 'menu-open' : ''}`}>
      <header className="topbar">
        <button className="quiet icon hamburger" onClick={() => setMenu(!menu)} aria-label="Menu">
          <Menu className="btn-icon" aria-hidden="true" />
        </button>
        <a className="brand" href="#home">
          <img src="./favicon.svg" alt="" width="24" height="24" /> QueryLab
        </a>
        <span className="tb-title" aria-current="page">
          {item.title}
        </span>
        <div className="spacer" />
        <button className="ghost tb-search" onClick={() => setPalette(true)} title="Go to a page">
          <Search className="btn-icon" aria-hidden="true" />
          <span className="tb-search-label">Go to</span>
          <span className="kbd-hint" aria-hidden="true">
            <kbd>{isMac() ? '⌘' : 'Ctrl'}</kbd>
            <kbd>K</kbd>
          </span>
        </button>
        <span className="ring" title={`${visitedCount} of ${ALL.length} pages opened`} role="img" aria-label={`${pct}% of pages opened`}>
          <svg viewBox="0 0 36 36" aria-hidden="true">
            <circle cx="18" cy="18" r="15" className="ring-track" />
            <circle cx="18" cy="18" r="15" className="ring-fill" pathLength="100" strokeDasharray={`${pct} 100`} />
          </svg>
          <span className="ring-pct">{pct}%</span>
        </span>
        <span className={`stat ${pop ? 'pop' : ''}`} title="Practice questions you got right">
          <CircleCheck className="btn-icon" aria-hidden="true" />
          <span>
            {solvedCount}
            <span className="hide-xs"> solved</span>
          </span>
        </span>
        <div className="help-wrap">
          <button className="quiet icon help-btn" onClick={() => setHelp(!help)} title="Help" aria-label="Help">
            ?
          </button>
          {help && (
            <div className="help-menu">
              <button onClick={() => (setHelp(false), setTouring(true))}>Take the tour</button>
              <button onClick={() => go('welcome')}>Change my learning path</button>
              <button onClick={() => go('glossary')}>Glossary of terms</button>
              <button onClick={() => go('playground')}>Open the SQL playground</button>
            </div>
          )}
        </div>
        <button className="ghost icon theme-btn" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} aria-label="Toggle theme">
          {theme === 'dark' ? <Sun className="btn-icon" aria-hidden="true" /> : <Moon className="btn-icon" aria-hidden="true" />}
        </button>
      </header>
      <nav className="sidebar">
        {prefs.path && <span className="path-chip">{PATHS[prefs.path].label}</span>}
        <label className="nav-search">
          <Search className="btn-icon" aria-hidden="true" />
          <input
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && setFilter('')}
            placeholder="Filter lessons"
            aria-label="Filter lessons"
          />
        </label>
        {MODULES.map((m) => {
          const items = shown ? m.items.filter((it) => shown.has(it.id)) : m.items;
          if (!items.length) return null;
          const seen = m.items.filter((it) => progress.visited[it.id]).length;
          return (
          <details key={m.title + (shown ? ':f' : '')} className="nav-group" open={!!shown || m.items.some((it) => it.id === id) || m.title !== 'Tools'}>
            <summary className="nav-title">
              <span className="nav-title-text">{m.title}</span>
              <span className="nav-count" title={`${seen} of ${m.items.length} opened`}>
                {seen}/{m.items.length}
              </span>
              <span className="nav-bar" aria-hidden="true">
                <span style={{ width: `${(seen / m.items.length) * 100}%` }} />
              </span>
            </summary>
            {items.map((it) => (
              <a key={it.id} href={`#${it.id}`} className={`nav-item ${it.id === id ? 'active' : ''}`}>
                <span className={`dot ${progress.visited[it.id] ? 'seen' : ''}`} />
                {it.title}
                {prefs.path === 'new' && it.beginner && <span className="badge">start</span>}
              </a>
            ))}
          </details>
          );
        })}
        {shown && !shown.size && <p className="nav-empty">No lesson matches. Try fewer words.</p>}
        <a href="#progress" className={`nav-item nav-progress ${id === 'progress' ? 'active' : ''}`}>
          <ChartNoAxesColumn className="btn-icon" aria-hidden="true" />
          Your progress
        </a>
        <button
          className="ghost small reset-progress"
          onClick={() => {
            if (window.confirm('Reset all progress saved in this browser?')) resetProgress();
          }}
        >
          Reset progress
        </button>
      </nav>
      {menu && <div className="drawer-scrim" onClick={() => setMenu(false)} aria-hidden="true" />}
      <main className="content-wrap">
      <div className="content">
        <div className="crumb">{item.module}</div>
        <h1>{item.title}</h1>
        {body}
        {(item.plain || prefs.onePage) && <div className="pager">
          {prev ? (
            <a href={`#${prev.id}`} className="pager-link">
              <ArrowLeft className="btn-icon" aria-hidden="true" />
              {prev.title}
            </a>
          ) : (
            <span />
          )}
          {next && (
            <a href={`#${next.id}`} className="pager-link next">
              {next.title}
              <ArrowRight className="btn-icon" aria-hidden="true" />
            </a>
          )}
        </div>}
        <footer className="foot muted small">QueryLab · an independent study aid. All sample data is made up. SQL runs locally in your browser via SQLite (sql.js).</footer>
      </div>
      <PageSchemaRail />
      </main>
      {touring && <Tour onDone={endTour} />}
      <CommandPalette open={palette} onClose={() => setPalette(false)} go={go} visited={progress.visited} />
    </div>
    </PageSchemaProvider>
  );
}
