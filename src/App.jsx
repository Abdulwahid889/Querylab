import { Menu, Sun, Moon, CircleCheck } from 'lucide-react';
import { useEffect, useState, useMemo } from 'react';
import { MODULES, ALL } from './lessons';
import { markVisited, useProgress, resetProgress } from './progress';
import { usePrefs, setPref, PATHS } from './prefs';
import LessonSteps from './components/LessonSteps';
import Tour from './components/Tour';
import { PageSchemaProvider, PageSchemaRail } from './components/PageSchema';
import Landing, { LANDING_SECTIONS } from './landing/Landing';

// Empty hash, #home or a landing section anchor shows the landing page; lesson ids open the app.
function currentId() {
  const h = window.location.hash.replace(/^#\/?/, '');
  if (h === '' || h === 'home' || LANDING_SECTIONS.includes(h)) return 'home';
  return ALL.some((x) => x.id === h) ? h : 'welcome';
}

export default function App() {
  const [id, setId] = useState(currentId);
  const [menu, setMenu] = useState(false);
  const [help, setHelp] = useState(false);
  const [touring, setTouring] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem('querylab-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  const progress = useProgress();
  const prefs = usePrefs();

  useEffect(() => {
    const on = () => setId(currentId());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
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
    markVisited(id);
    window.scrollTo(0, 0);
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
  const item = ALL[idx];
  const prev = ALL[idx - 1];
  const next = ALL[idx + 1];
  const solvedCount = Object.keys(progress.solved).length;
  const C = item.C;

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
        {prefs.path && <span className="path-chip hide-sm">{PATHS[prefs.path].label}</span>}
        <div className="spacer" />
        <span className="stat" title="Practice questions you got right">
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
        <div className="progress-bar" title={`${visitedCount} of ${ALL.length} pages opened`}>
          <div style={{ width: `${(visitedCount / ALL.length) * 100}%` }} />
        </div>
        {MODULES.map((m) => (
          <details key={m.title} className="nav-group" open={m.items.some((it) => it.id === id) || m.title !== 'Tools'}>
            <summary className="nav-title">{m.title}</summary>
            {m.items.map((it) => (
              <a key={it.id} href={`#${it.id}`} className={`nav-item ${it.id === id ? 'active' : ''}`}>
                <span className={`dot ${progress.visited[it.id] ? 'seen' : ''}`} />
                {it.title}
                {prefs.path === 'new' && it.beginner && <span className="badge">start</span>}
              </a>
            ))}
          </details>
        ))}
        <button
          className="ghost small reset-progress"
          onClick={() => {
            if (window.confirm('Reset all progress saved in this browser?')) resetProgress();
          }}
        >
          Reset progress
        </button>
      </nav>
      <main className="content-wrap">
      <div className="content">
        <div className="crumb">{item.module}</div>
        <h1>{item.title}</h1>
        {body}
        {(item.plain || prefs.onePage) && <div className="pager">
          {prev ? (
            <a href={`#${prev.id}`} className="pager-link">
              ← {prev.title}
            </a>
          ) : (
            <span />
          )}
          {next && (
            <a href={`#${next.id}`} className="pager-link next">
              {next.title} →
            </a>
          )}
        </div>}
        <footer className="foot muted small">QueryLab · an independent study aid. All sample data is made up. SQL runs locally in your browser via SQLite (sql.js).</footer>
      </div>
      <PageSchemaRail />
      </main>
      {touring && <Tour onDone={endTour} />}
    </div>
    </PageSchemaProvider>
  );
}
