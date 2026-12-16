import { Children, isValidElement, useMemo } from 'react';
import { ArrowRight, CircleCheck, BookOpen } from 'lucide-react';
import { MODULES, ALL } from '../lessons';
import { useProgress } from '../progress';

// Which checked questions live on which page: read each lesson's element tree once and
// collect the ids of its Exercise / Quiz / RAExercise blocks (anything with id + a checker).
let questionCache = null;
function questionsByPage() {
  if (questionCache) return questionCache;
  questionCache = {};
  const walk = (node, out) => {
    Children.forEach(node, (k) => {
      if (!isValidElement(k)) return;
      const p = k.props || {};
      if (typeof p.id === 'string' && (p.solution !== undefined || p.answer !== undefined || p.expected !== undefined)) out.add(p.id);
      if (p.children) walk(p.children, out);
    });
  };
  for (const it of ALL) {
    if (it.plain) continue;
    try {
      const ids = new Set();
      walk(it.C({ go: () => {} }), ids);
      questionCache[it.id] = [...ids];
    } catch {
      questionCache[it.id] = [];
    }
  }
  return questionCache;
}

function Meter({ value, total, label }) {
  const pct = total ? Math.round((value / total) * 100) : 0;
  return (
    <div className="pg-meter" title={`${value} of ${total}`}>
      <span className="pg-meter-label">{label}</span>
      <span className="pg-meter-track" aria-hidden="true">
        <span style={{ width: `${pct}%` }} />
      </span>
      <span className="pg-meter-n">
        {value}/{total}
      </span>
    </div>
  );
}

export default function ProgressPage({ go }) {
  const progress = useProgress();
  const q = useMemo(questionsByPage, []);

  const mods = MODULES.map((m) => {
    const ids = m.items.flatMap((it) => q[it.id] || []);
    return {
      title: m.title,
      pages: m.items.length,
      seen: m.items.filter((it) => progress.visited[it.id]).length,
      questions: ids.length,
      solved: ids.filter((id) => progress.solved[id]).length,
      next: m.items.find((it) => !progress.visited[it.id]),
    };
  });
  const totalQ = mods.reduce((s, m) => s + m.questions, 0);
  const solvedQ = mods.reduce((s, m) => s + m.solved, 0);
  const seen = ALL.filter((it) => progress.visited[it.id]).length;

  let last = null;
  for (const it of ALL) {
    const at = progress.visited[it.id];
    if (at && (!last || at > last.at)) last = { at, it };
  }
  const firstUnseen = ALL.find((it) => !progress.visited[it.id]);

  return (
    <div className="progress-page">
      <div className="pp-stats">
        <div className="pp-stat">
          <BookOpen className="pp-icon" aria-hidden="true" />
          <b>
            {seen}
            <small>/{ALL.length}</small>
          </b>
          <span>pages opened</span>
        </div>
        <div className="pp-stat">
          <CircleCheck className="pp-icon" aria-hidden="true" />
          <b>
            {solvedQ}
            <small>/{totalQ}</small>
          </b>
          <span>checked questions solved</span>
        </div>
        <div className="pp-continue">
          {last ? (
            <>
              <span className="muted small">You were last on</span>
              <b>{last.it.title}</b>
              <button className="primary" onClick={() => go(last.it.id)}>
                Continue where you left off
                <ArrowRight className="btn-icon" aria-hidden="true" />
              </button>
            </>
          ) : (
            <>
              <span className="muted small">Nothing opened yet.</span>
              <button className="primary" onClick={() => go('welcome')}>
                Start at the beginning
                <ArrowRight className="btn-icon" aria-hidden="true" />
              </button>
            </>
          )}
          {firstUnseen && last && (
            <button className="inline-link" onClick={() => go(firstUnseen.id)}>
              or the first page you haven't opened: {firstUnseen.title}
            </button>
          )}
        </div>
      </div>
      <h3>By module</h3>
      <ul className="pp-mods">
        {mods.map((m) => (
          <li key={m.title} className={m.seen === m.pages ? 'done' : undefined}>
            <div className="pp-mod-title">
              {m.seen === m.pages && <CircleCheck className="btn-icon" aria-hidden="true" />}
              {m.title}
            </div>
            <Meter value={m.seen} total={m.pages} label="Pages" />
            {m.questions > 0 ? <Meter value={m.solved} total={m.questions} label="Solved" /> : <div className="pg-meter muted small">No checked questions here.</div>}
            {m.next ? (
              <button className="quiet small-btn" onClick={() => go(m.next.id)}>
                Next: {m.next.title}
              </button>
            ) : (
              <span className="pp-all small">All pages opened</span>
            )}
          </li>
        ))}
      </ul>
      <p className="muted small">Saved only in this browser. Reset it from the bottom of the sidebar.</p>
    </div>
  );
}
