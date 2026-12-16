import { Sprout, Code, GraduationCap, BookOpen, Play, CircleCheck, Save } from 'lucide-react';
import { MODULES } from '../lessons';

// Presentational pieces for the Welcome page. The page's own words stay in basics.jsx.

const PATH_ICONS = { new: Sprout, some: Code, exam: GraduationCap };
export function PathIcon({ k }) {
  const Icon = PATH_ICONS[k] || Sprout;
  return (
    <span className="path-icon" aria-hidden="true">
      <Icon />
    </span>
  );
}

const STEP_ICONS = [BookOpen, Play, CircleCheck, Save];
export function StepIcon({ n }) {
  const Icon = STEP_ICONS[n] || BookOpen;
  return (
    <span className="how-icon" aria-hidden="true">
      <Icon />
    </span>
  );
}

// Small drawings, one per module: an ER pair, a table, the algebra operators, the normal-form ladder.
function ErMini() {
  return (
    <svg viewBox="0 0 120 48" aria-hidden="true">
      <line x1="34" y1="24" x2="86" y2="24" className="mv-line" />
      <rect x="4" y="14" width="34" height="20" rx="2" className="mv-box" />
      <polygon points="60,10 76,24 60,38 44,24" className="mv-rel" />
      <rect x="82" y="14" width="34" height="20" rx="2" className="mv-box" />
    </svg>
  );
}
function TableMini() {
  return (
    <svg viewBox="0 0 120 48" aria-hidden="true">
      <rect x="10" y="4" width="100" height="40" rx="3" className="mv-box" />
      <rect x="10" y="4" width="100" height="10" rx="3" className="mv-head" />
      {[24, 34].map((y) => (
        <line key={y} x1="10" y1={y} x2="110" y2={y} className="mv-rule" />
      ))}
      {[43, 76].map((x) => (
        <line key={x} x1={x} y1="4" x2={x} y2="44" className="mv-rule" />
      ))}
    </svg>
  );
}
function AlgebraMini() {
  return (
    <svg viewBox="0 0 120 48" aria-hidden="true">
      <text x="22" y="32" className="mv-sym">σ</text>
      <text x="56" y="32" className="mv-sym">π</text>
      <text x="88" y="32" className="mv-sym accent">⋈</text>
    </svg>
  );
}
function LadderMini() {
  return (
    <svg viewBox="0 0 120 48" aria-hidden="true">
      {['1NF', '2NF', '3NF', 'BCNF'].map((t, i) => (
        <g key={t}>
          <rect x={6 + i * 28} y={36 - i * 9} width="26" height={8 + i * 9} rx="2" className={i === 3 ? 'mv-step top' : 'mv-step'} />
          <text x={19 + i * 28} y={32 - i * 9} className="mv-tag">
            {t}
          </text>
        </g>
      ))}
    </svg>
  );
}
const VISUALS = [ErMini, TableMini, AlgebraMini, LadderMini];

export function ModuleStrip({ go }) {
  const mods = MODULES.filter((m) => /^\d+\s*·/.test(m.title)).slice(0, 4);
  return (
    <section className="mod-strip" aria-labelledby="mod-strip-h">
      <h3 id="mod-strip-h">What you'll learn</h3>
      <div className="mod-grid">
        {mods.map((m, i) => {
          const V = VISUALS[i];
          return (
            <button key={m.title} className="mod-tile" onClick={() => go(m.items[0].id)}>
              <V />
              <b>{m.title.replace(/^\d+\s*·\s*/, '')}</b>
              <span>
                {m.items.length} lesson{m.items.length === 1 ? '' : 's'}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
