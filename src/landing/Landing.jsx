import { Children, isValidElement, useEffect, useMemo, useRef, useState } from 'react';
import { Menu, X, Moon, Sun, Play, Pause, Cpu, ListChecks, Database, HardDrive, ChevronDown } from 'lucide-react';
import { MODULES, ALL } from '../lessons';
import { useProgress } from '../progress';
import { usePrefs, setPref, PATHS } from '../prefs';
import { createDb } from '../db/engine';
import { DATASET_LIST } from '../db/datasets';
import { buildStages } from '../tools/visualize';
import { FD_PRESETS } from '../tools/FDLab';
import { parseAttrs, parseFDs, analyse, closure, fmt } from '../tools/fd';
import './landing.css';

// Section anchors that live on the landing page (App routes these hashes here).
export const LANDING_SECTIONS = ['course', 'practice', 'labs', 'inside', 'real'];

/* ------------------------------------------------------------------ data, read from the course itself */

function textOf(c) {
  if (typeof c === 'string' || typeof c === 'number') return String(c);
  if (Array.isArray(c)) return c.map(textOf).join('');
  if (isValidElement(c)) return textOf(c.props.children);
  return '';
}
function firstSentence(s) {
  const t = s.replace(/\s+/g, ' ').trim();
  const m = t.match(/^.+?[^.][.!?](?=\s+[A-Z(]|$)/);
  return (m ? m[0] : t).trim();
}
// The one-line description of a lesson is the first sentence of its own lead paragraph.
let leadCache = null;
function leads() {
  if (leadCache) return leadCache;
  leadCache = {};
  for (const it of ALL) {
    if (it.plain) continue;
    try {
      const el = it.C({ go: () => {} });
      const kids = Children.toArray(el?.props?.children ?? el);
      const p = kids.find((k) => isValidElement(k) && k.props.className === 'lead');
      if (p) leadCache[it.id] = firstSentence(textOf(p.props.children));
    } catch {
      /* a lesson that cannot be read statically just shows its title */
    }
  }
  return leadCache;
}

const moduleName = (t) => t.replace(/^\d+\s*·\s*/, '');
const moduleNo = (t) => (t.match(/^(\d+)\s*·/) || [])[1];
const LEVELS = { 1: 'Easy', 2: 'Medium', 3: 'Hard' };
const PRACTICE_TOPIC = {
  'p-er': 'Design',
  'p-map': 'Design',
  'p-con': 'Design',
  'p-sqla': 'SQL',
  'p-sqlb': 'SQL',
  'p-sqlc': 'SQL',
  'p-ra': 'Relational algebra',
  'p-nf': 'Normalization',
  'p-build': 'Normalization',
  'p-q1': 'Mock quizzes',
  'p-q2': 'Mock quizzes',
};
function groupPractice(items) {
  const groups = [];
  for (const it of items) {
    const topic = PRACTICE_TOPIC[it.id] || 'More practice';
    let g = groups.find((x) => x.topic === topic);
    if (!g) groups.push((g = { topic, items: [] }));
    g.items.push(it);
  }
  return groups;
}

const INSIDE = [
  ['ER diagrams', 'er-basics', 'Entities, attributes, relationships, weak entities.'],
  ['Mapping', 'er-mapping', 'Turn an ER diagram into tables, one rule at a time.'],
  ['Constraints', 'constraints', 'Keys and the four integrity constraints.'],
  ['DDL and DML', 'sql-ddl', 'CREATE, INSERT, UPDATE, DELETE, ALTER.'],
  ['Joins', 'sql-joins', 'Inner, left and self joins.'],
  ['GROUP BY', 'sql-group', 'Aggregates, groups and HAVING.'],
  ['Subqueries', 'sql-sub', 'IN, EXISTS and NULL’s three-valued logic.'],
  ['Views and triggers', 'sql-views', 'Views, CTEs, triggers, procedures.'],
  ['Relational algebra', 'ra-basic', 'σ π ρ × ⋈, set operators, division.'],
  ['Normalization', 'fd', 'FDs, closures, 1NF to BCNF.'],
];

const LABS = [
  ['visualizer', 'Query visualizer', 'SQL', 'Replays a SELECT clause by clause, in the order the engine runs it.'],
  ['ra-lab', 'Relational algebra lab', 'σ π ⋈', 'Type an expression, see its tree, each node’s rows and the SQL it becomes.'],
  ['fd-lab', 'Normalization lab', 'FDs', 'Enter attributes and dependencies; get keys, closures, the normal form and a 3NF or BCNF split.'],
  ['playground', 'SQL playground', 'SQLite', 'Any of the four sample databases, or load your own .sql file.'],
];

/* ------------------------------------------------------------------ live demo */

const DEMO_SQL = `SELECT i.name AS instrument, COUNT(*) AS students
FROM joins j
JOIN lesson l ON l.lesson_id = j.lesson_id
JOIN instrument i ON i.instr_id = l.instr_id
WHERE j.rating >= 4
GROUP BY i.name
HAVING COUNT(*) >= 2
ORDER BY students DESC;`;

const KEYWORDS = /\b(SELECT|FROM|JOIN|ON|WHERE|GROUP BY|HAVING|ORDER BY|AS|DESC|COUNT)\b/g;
function highlightSql(src) {
  const out = [];
  let last = 0;
  for (const m of src.matchAll(KEYWORDS)) {
    if (m.index > last) out.push(src.slice(last, m.index));
    out.push(
      <span key={m.index} className="ld-kw">
        {m[0]}
      </span>
    );
    last = m.index + m[0].length;
  }
  out.push(src.slice(last));
  return out;
}

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// What the demo table shows at each stage: the real rows, narrowed to the columns that matter.
const SHOW = 5;
function stageView(s) {
  const pick = (names) => {
    const idx = names.map((n) => s.columns.indexOf(n));
    return { columns: ['student_id', 'rating', 'instrument'], rows: s.values.map((r) => idx.map((i) => r[i])) };
  };
  if (s.key === 'from') {
    const v = pick(['student_id', 'rating', 'name']);
    return { ...v, note: `${v.rows.length} joined rows` };
  }
  if (s.key === 'where') {
    const v = pick(['student_id', 'rating', 'name']);
    const kept = v.rows.filter((_, i) => s.keep[i] === 1);
    return { columns: v.columns, rows: kept, note: `${kept.length} rows kept, ${v.rows.length - kept.length} dropped` };
  }
  if (s.key === 'group') {
    const counts = new Map();
    s.values.forEach((r, i) => {
      const g = s.groups[i];
      if (!counts.has(g)) counts.set(g, [r[0], 0]);
      counts.get(g)[1] += 1;
    });
    const rows = [...counts.values()];
    return { columns: ['instrument', 'rows in group'], rows, note: `${rows.length} groups` };
  }
  if (s.key === 'having') {
    const rows = s.values.filter((_, i) => s.keep[i] === 1);
    return { columns: s.columns, rows, note: `${rows.length} groups kept, ${s.values.length - rows.length} dropped` };
  }
  if (s.key === 'select') return { columns: s.columns, rows: s.values, note: 'columns picked: instrument, students' };
  return { columns: s.columns, rows: s.values, note: 'sorted by students, highest first' };
}

function StageTable({ view, stageKey }) {
  const shown = view.rows.slice(0, SHOW);
  const more = view.rows.length - shown.length;
  return (
    <div className="ld-stage-table" key={stageKey}>
      <table className="grid">
        <thead>
          <tr>
            {view.columns.map((c) => (
              <th key={c} className={typeof shown[0]?.[view.columns.indexOf(c)] === 'number' ? 'num-col' : undefined}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {shown.map((r, i) => (
            <tr key={i} style={{ '--i': i }}>
              {r.map((v, j) => (
                <td key={j} className={typeof v === 'number' ? 'num-col' : undefined}>
                  {v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="ld-stage-foot">
        <span>{view.note}</span>
        {more > 0 && <span>+{more} more</span>}
      </div>
    </div>
  );
}

function LiveDemo() {
  const [data, setData] = useState(null); // { stages, final }
  const [failed, setFailed] = useState(false);
  const [paused, setPaused] = useState(false);
  const [onScreen, setOnScreen] = useState(true);
  const [still] = useState(reducedMotion);
  const total = DEMO_SQL.length;
  const [t, setT] = useState(() => (still ? { chars: total, stage: 99 } : { chars: 0, stage: 0 }));
  const ref = useRef(null);

  // Run the query for real against a fresh music school database.
  useEffect(() => {
    let db;
    let alive = true;
    createDb('music')
      .then((d) => {
        db = d;
        const { stages } = buildStages(d, DEMO_SQL);
        if (alive) setData({ stages, views: stages.map(stageView) });
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
      db?.close();
    };
  }, []);

  // Pause while off screen or in a hidden tab.
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { threshold: 0.2 });
    if (ref.current) io.observe(ref.current);
    const vis = () => setOnScreen(!document.hidden);
    document.addEventListener('visibilitychange', vis);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', vis);
    };
  }, []);

  // The loop: type the query, light each stage, fill the rows, hold, start over.
  useEffect(() => {
    if (still || paused || !onScreen) return;
    const nStages = data ? data.stages.length : 0;
    let delay;
    let next;
    if (t.chars < total) {
      delay = 26;
      next = { ...t, chars: Math.min(total, t.chars + 2) };
    } else if (!data) {
      return; // wait for SQLite
    } else if (t.stage < nStages) {
      // long enough to read each stage's rows
      delay = t.stage === 0 ? 450 : 1500;
      next = { ...t, stage: t.stage + 1 };
    } else {
      delay = 3600;
      next = { chars: 0, stage: 0 };
    }
    const id = setTimeout(() => setT(next), delay);
    return () => clearTimeout(id);
  }, [t, data, paused, onScreen, still, total]);

  const typed = DEMO_SQL.slice(0, t.chars);
  const stages = data?.stages || [];
  const activeStage = Math.min(t.stage, stages.length) - 1;
  const counts = (s) => (s.groups ? `${new Set(s.groups).size} groups` : `${s.keep ? s.keep.filter((k) => k === 1).length : s.values.length} ${s.key === 'having' ? 'groups' : 'rows'}`);

  return (
    <div className="ld-demo" ref={ref}>
      <div className="ld-demo-head">
        <span className="ld-demo-title">Music School database</span>
        <span className="ld-demo-state">{failed ? 'SQLite failed to load' : data ? 'SQLite, running live' : 'Loading SQLite…'}</span>
        {!still && (
          <button className="quiet icon ld-demo-pause" onClick={() => setPaused((p) => !p)} aria-label={paused ? 'Play the demo' : 'Pause the demo'} aria-pressed={paused}>
            {paused ? <Play className="btn-icon" aria-hidden="true" /> : <Pause className="btn-icon" aria-hidden="true" />}
          </button>
        )}
      </div>
      <pre className="ld-demo-code" aria-label="Example SQL query">
        <code>
          {highlightSql(typed)}
          {t.chars < total && <span className="ld-caret" aria-hidden="true" />}
        </code>
        {/* reserve the full height so the card never jumps while typing */}
        <span className="ld-demo-ghost" aria-hidden="true">
          {DEMO_SQL.slice(t.chars)}
        </span>
      </pre>
      <ol className="ld-pipeline" aria-label="Execution order">
        {(stages.length ? stages : ['FROM', 'WHERE', 'GROUP BY', 'HAVING', 'SELECT', 'ORDER BY'].map((label) => ({ key: label, label }))).map((s, i) => (
          <li key={s.key} className={`ld-stage ${i === activeStage ? 'on' : ''} ${i < activeStage ? 'done' : ''}`}>
            <span className="ld-stage-label">{s.label}</span>
            <span className="ld-stage-count">{s.values && i <= activeStage ? counts(s) : ' '}</span>
          </li>
        ))}
      </ol>
      <div className="ld-demo-result" aria-live="polite">
        {failed ? (
          <p className="ld-demo-empty">This browser could not start SQLite. The course needs WebAssembly.</p>
        ) : data && activeStage >= 0 ? (
          <StageTable view={data.views[activeStage]} stageKey={stages[activeStage].key} />
        ) : (
          <p className="ld-demo-empty">{data ? 'Each stage shows its rows as the query runs.' : 'Starting the database…'}</p>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ FD example for the labs card */

function FdExample() {
  const ex = useMemo(() => {
    const p = FD_PRESETS[0];
    const attrs = parseAttrs(p.attrs);
    const { fds } = parseFDs(p.fds, attrs);
    const an = analyse(attrs, fds);
    const key = an.keys[0] || [];
    const cl = closure(key, fds);
    const broken = an.rows.find((r) => r.violates2NF);
    return { p, attrs, fds, an, key, cl, broken };
  }, []);
  return (
    <figure className="ld-code-card">
      <figcaption className="ld-code-head">
        <span>Normalization lab</span>
        <span className="ld-code-sub">{ex.p.label}</span>
      </figcaption>
      <div className="ld-code-body">
        <div className="ld-code-line ld-code-dim">-- relation</div>
        <div className="ld-code-line">R({ex.attrs.join(', ')})</div>
        <div className="ld-code-line ld-code-dim">-- functional dependencies</div>
        {ex.fds.map((f, i) => (
          <div key={i} className="ld-code-line">
            {fmt(f.lhs)} <span className="ld-kw">→</span> {fmt(f.rhs)}
          </div>
        ))}
        <div className="ld-code-line ld-code-dim">-- computed by the lab</div>
        <div className="ld-code-line">
          {'{'}
          {fmt(ex.key)}
          {'}'}⁺ = {'{'}
          {fmt(ex.cl.result)}
          {'}'}
        </div>
        <div className="ld-code-line">
          candidate key: <span className="ld-kw">{fmt(ex.key)}</span>
        </div>
        <div className="ld-code-line">
          highest normal form: <span className="ld-kw">{ex.an.nf}</span>
        </div>
        {ex.broken && <div className="ld-code-line ld-code-dim">-- {ex.broken.why}</div>}
      </div>
    </figure>
  );
}

/* ------------------------------------------------------------------ page */

export default function Landing({ go, theme, setTheme }) {
  const progress = useProgress();
  const prefs = usePrefs();
  const [menu, setMenu] = useState(false);
  const rootRef = useRef(null);
  const L = useMemo(leads, []);

  const learnModules = MODULES.filter((m) => m.title === 'Start here' || moduleNo(m.title));
  const practice = MODULES.find((m) => m.title === 'Practice activities')?.items || [];
  const firstNumbered = MODULES.find((m) => moduleNo(m.title));
  const practiceGroups = groupPractice(practice);

  // Returning visitor: the most recently opened lesson.
  const last = useMemo(() => {
    let best = null;
    for (const it of ALL) {
      const at = progress.visited[it.id];
      if (at && (!best || at > best.at)) best = { at, it };
    }
    return best?.it || null;
  }, [progress]);

  const startExam = () => {
    setPref({ path: 'exam', onePage: prefs.onePage });
    go(PATHS.exam.start);
  };
  const primary = last ? { label: `Continue: ${last.title}`, to: last.id } : { label: 'Start learning', to: 'welcome' };

  // Section anchors (#course, #labs…) scroll to their section.
  useEffect(() => {
    const toSection = () => {
      const h = window.location.hash.slice(1);
      setMenu(false);
      if (LANDING_SECTIONS.includes(h)) document.getElementById(h)?.scrollIntoView({ block: 'start' });
      else if (h === '' || h === 'home') window.scrollTo(0, 0);
    };
    toSection();
    window.addEventListener('hashchange', toSection);
    return () => window.removeEventListener('hashchange', toSection);
  }, []);

  // One short fade per section, once. Content stays visible without script or with reduced motion.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || reducedMotion() || !('IntersectionObserver' in window)) return;
    const els = [...root.querySelectorAll('.ld-section')].filter((el) => el.getBoundingClientRect().top > window.innerHeight);
    root.classList.add('js');
    els.forEach((el) => el.classList.add('ld-pending'));
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.remove('ld-pending');
            io.unobserve(e.target);
          }
        }),
      { rootMargin: '0px 0px -10% 0px' }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const ThemeIcon = theme === 'dark' ? Sun : Moon;

  return (
    <div className="landing" ref={rootRef}>
      <a className="ld-skip" href="#course">
        Skip to the course
      </a>
      <header className="ld-nav">
        <div className="ld-wrap ld-nav-row">
          <a className="ld-brand" href="#home" aria-label="QueryLab home">
            <img src="./favicon.svg" alt="" width="28" height="28" />
            QueryLab
          </a>
          <nav className={`ld-links ${menu ? 'open' : ''}`} aria-label="Main">
            <a href="#course">Course</a>
            <a href="#practice">Practice</a>
            <a href="#labs">Labs</a>
            <a href="#glossary">Glossary</a>
            <span className="ld-nav-actions">
              <a className="ghost" href={last ? `#${last.id}` : '#welcome'}>
                Open the app
              </a>
              <a className="primary" href="#welcome">
                Start learning
              </a>
            </span>
          </nav>
          <button className="quiet icon ld-theme" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
            <ThemeIcon className="btn-icon" aria-hidden="true" />
          </button>
          <button className="quiet icon ld-burger" onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-label={menu ? 'Close menu' : 'Open menu'}>
            {menu ? <X className="btn-icon" aria-hidden="true" /> : <Menu className="btn-icon" aria-hidden="true" />}
          </button>
        </div>
      </header>

      <main>
        {/* 1. Hero */}
        <section className="ld-hero">
          <div className="ld-wrap ld-hero-grid">
            <div className="ld-hero-copy">
              <h1 className="ld-h1">Learn databases by running them.</h1>
              <p className="ld-hero-sub">From ER design to normalization, with every query run for real.</p>
              <div className="ld-hero-actions">
                <button className="primary big" onClick={() => go(primary.to)}>
                  {primary.label}
                </button>
                <button className="ghost big" onClick={startExam}>
                  I have an exam soon
                </button>
              </div>
              <p className="ld-hero-note">
                No sign-up. Runs entirely in your browser. Or <a href="#playground">open the playground</a>.
              </p>
            </div>
            <div className="ld-hero-demo">
              <LiveDemo />
            </div>
          </div>
        </section>

        {/* 2. Learn / Practice */}
        <section className="ld-section" aria-labelledby="ld-lp">
          <div className="ld-wrap">
            <h2 id="ld-lp" className="ld-h2">
              Learn it. Practice it. Prove it.
            </h2>
            <div className="ld-two">
              <article className="ld-card" id="course">
                <h3 className="ld-h3">A real course, from zero.</h3>
                <p className="ld-muted">
                  {learnModules.reduce((n, m) => n + m.items.filter((i) => !i.plain).length, 0)} lessons in {learnModules.length} modules, each split into short steps with live SQL.
                </p>
                <ol className="ld-course">
                  {learnModules.map((m, mi) => (
                    <li key={m.title} className="ld-module">
                      <details open={mi === 0}>
                      <summary className="ld-module-name">
                        <span className="ld-no">{moduleNo(m.title) || '0'}</span>
                        <span className="ld-module-title">{moduleName(m.title)}</span>
                        <span className="ld-module-count">{m.items.filter((i) => !i.plain).length} lessons</span>
                        <ChevronDown className="ld-chev" aria-hidden="true" />
                      </summary>
                      <ol className="ld-lessons">
                        {m.items
                          .filter((it) => !it.plain)
                          .map((it, li) => (
                            <li key={it.id}>
                              <a href={`#${it.id}`} className="ld-row">
                                <span className="ld-no">
                                  {moduleNo(m.title) || mi}.{li + 1}
                                </span>
                                <span className="ld-row-text">
                                  <span className="ld-row-title">{it.title}</span>
                                  {L[it.id] && <span className="ld-row-desc">{L[it.id]}</span>}
                                </span>
                              </a>
                            </li>
                          ))}
                      </ol>
                      </details>
                    </li>
                  ))}
                </ol>
                {firstNumbered && (
                  <a className="ld-card-link" href={`#${firstNumbered.items[0].id}`}>
                    Start module 1
                  </a>
                )}
              </article>

              <article className="ld-card" id="practice">
                <h3 className="ld-h3">Exam-style practice, auto-checked.</h3>
                <p className="ld-muted">{practice.length} practice sets and mock quizzes. SQL and relational algebra answers are checked by running them.</p>
                <ol className="ld-course ld-practice">
                  {practiceGroups.map((g, gi) => (
                    <li key={g.topic} className="ld-module">
                      <details open={gi === 0}>
                        <summary className="ld-module-name">
                          <span className="ld-module-title">{g.topic}</span>
                          <span className="ld-module-count">
                            {g.items.length} {g.topic === 'Mock quizzes' ? (g.items.length === 1 ? 'quiz' : 'quizzes') : g.items.length === 1 ? 'set' : 'sets'}
                          </span>
                          <ChevronDown className="ld-chev" aria-hidden="true" />
                        </summary>
                        <ol className="ld-lessons">
                          {g.items.map((it) => {
                            const [num, ...rest] = it.title.split(' · ');
                            const short = rest.length ? rest.join(' · ') : num;
                            return (
                              <li key={it.id}>
                                <a href={`#${it.id}`} className="ld-row">
                                  <span className="ld-no">{rest.length ? num.replace('Mock quiz ', 'Q') : ''}</span>
                                  <span className="ld-row-text">
                                    <span className="ld-row-title">{rest.length && num.startsWith('Mock') ? `Mock quiz: ${short}` : short}</span>
                                    {L[it.id] && <span className="ld-row-desc">{L[it.id]}</span>}
                                  </span>
                                  {it.level && (
                                    <span className={`ld-level lv-${it.level}`} title={`Difficulty: ${LEVELS[it.level]}`}>
                                      <span className="ld-level-cells" aria-hidden="true">
                                        <i />
                                        <i />
                                        <i />
                                      </span>
                                      {LEVELS[it.level]}
                                    </span>
                                  )}
                                </a>
                              </li>
                            );
                          })}
                        </ol>
                      </details>
                    </li>
                  ))}
                </ol>
                <a className="ld-card-link" href={`#${practice[0]?.id || 'p-er'}`}>
                  Pick a practice set
                </a>
              </article>
            </div>
          </div>
        </section>

        {/* 3. Labs */}
        <section className="ld-section" id="labs" aria-labelledby="ld-labs">
          <div className="ld-wrap ld-labs-grid">
            <div>
              <h2 id="ld-labs" className="ld-h2">
                The labs
              </h2>
              <p className="ld-lede">Four tools for the parts of the course that are easier to see than to read.</p>
              <ol className="ld-labs">
                {LABS.map(([id, name, tag, line], i) => (
                  <li key={id}>
                    <a href={`#${id}`} className="ld-lab">
                      <span className="ld-no">{i + 1}</span>
                      <span className="ld-row-text">
                        <span className="ld-row-title">
                          {name} <span className="ld-tag">{tag}</span>
                        </span>
                        <span className="ld-row-desc">{line}</span>
                      </span>
                    </a>
                  </li>
                ))}
              </ol>
              <a className="ghost big" href="#visualizer">
                Open the labs
              </a>
            </div>
            <FdExample />
          </div>
        </section>

        {/* 4. What's inside */}
        <section className="ld-section" id="inside" aria-labelledby="ld-inside">
          <div className="ld-wrap">
            <h2 id="ld-inside" className="ld-h2">
              What’s inside
            </h2>
            <ul className="ld-tiles">
              {INSIDE.map(([label, id, line]) => (
                <li key={id}>
                  <a href={`#${id}`} className="ld-tile">
                    <span className="ld-tile-label">{label}</span>
                    <span className="ld-tile-line">{line}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 5. Every result is real */}
        <section className="ld-section" id="real" aria-labelledby="ld-real">
          <div className="ld-wrap">
            <h2 id="ld-real" className="ld-h2">
              Every result is real.
            </h2>
            <ul className="ld-facts">
              <li className="ld-fact">
                <h3 className="ld-h4 ld-fact-head">
                  <Cpu className="ld-fact-icon" aria-hidden="true" />
                  Real SQLite, in WebAssembly
                </h3>
                <p>Every query runs in SQLite compiled to WebAssembly (sql.js), inside this tab. Nothing is simulated.</p>
              </li>
              <li className="ld-fact">
                <h3 className="ld-h4 ld-fact-head">
                  <ListChecks className="ld-fact-icon" aria-hidden="true" />
                  Checked against the solution
                </h3>
                <p>Your result is compared with the result of a hidden solution query, so any query that returns the right rows passes.</p>
              </li>
              <li className="ld-fact">
                <h3 className="ld-h4 ld-fact-head">
                  <Database className="ld-fact-icon" aria-hidden="true" />
                  {DATASET_LIST.length} sample databases
                </h3>
                <p>{DATASET_LIST.map((d) => d.name).join(', ')}. Break them freely; Reset puts them back.</p>
              </li>
              <li className="ld-fact">
                <h3 className="ld-h4 ld-fact-head">
                  <HardDrive className="ld-fact-icon" aria-hidden="true" />
                  Progress stays in your browser
                </h3>
                <p>No account. Opened pages and solved questions are saved in this browser’s local storage.</p>
              </li>
            </ul>
          </div>
        </section>

        {/* 6. Final call */}
        <section className="ld-section ld-cta" aria-labelledby="ld-cta">
          <div className="ld-wrap">
            <h2 id="ld-cta" className="ld-h2">
              Stuck on joins two days before the exam?
            </h2>
            <div className="ld-hero-actions ld-center">
              <button className="primary big" onClick={() => go(primary.to)}>
                {primary.label}
              </button>
              <a className="ghost big" href="#playground">
                Open the playground
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="ld-footer">
        <div className="ld-wrap ld-footer-row">
          <div>
            <a className="ld-brand" href="#home">
              <img src="./favicon.svg" alt="" width="24" height="24" />
              QueryLab
            </a>
            <p className="ld-muted">An independent study aid with a real SQL engine in your browser. All sample data is made up.</p>
          </div>
          <nav className="ld-footer-links" aria-label="Footer">
            <a href="#course">Learn</a>
            <a href="#practice">Practice</a>
            <a href="#labs">Labs</a>
            <a href="#playground">Playground</a>
          </nav>
          <p className="ld-muted ld-byline">Built by Abdul</p>
        </div>
      </footer>
    </div>
  );
}
