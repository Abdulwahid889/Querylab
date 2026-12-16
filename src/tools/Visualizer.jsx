import { Lightbulb, Play, ArrowLeft, ArrowRight } from 'lucide-react';
import { useState, useMemo, useEffect } from 'react';
import SqlEditor from '../components/SqlEditor';
import ResultTable from '../components/ResultTable';
import { useDb, editorSchema } from '../components/useDb';
import { buildStages } from './visualize';
import { friendlyError } from '../db/engine';
import { DATASET_LIST } from '../db/datasets';

const EXAMPLES = {
  company: [
    {
      label: 'Departments with avg salary > 60k',
      sql: `SELECT d.name, COUNT(*) AS staff, AVG(e.salary) AS avg_salary
FROM employee e, department d
WHERE e.dept_id = d.dept_id AND e.salary > 40000
GROUP BY d.name
HAVING AVG(e.salary) > 60000
ORDER BY avg_salary DESC;`,
    },
    {
      label: 'Top 3 earners in Boston',
      sql: `SELECT first_name, last_name, salary
FROM employee
WHERE city = 'Boston'
ORDER BY salary DESC
LIMIT 3;`,
    },
    {
      label: 'Cities employees live in (DISTINCT)',
      sql: `SELECT DISTINCT city
FROM employee
WHERE salary >= 45000;`,
    },
  ],
  music: [
    {
      label: 'Lessons with more than 2 students',
      sql: `SELECT l.lesson_id, i.name AS instrument, COUNT(j.student_id) AS students
FROM lesson l
JOIN instrument i ON l.instr_id = i.instr_id
JOIN joins j ON j.lesson_id = l.lesson_id
GROUP BY l.lesson_id, i.name
HAVING COUNT(j.student_id) > 2;`,
    },
    {
      label: 'Every student and lesson count (LEFT JOIN)',
      sql: `SELECT s.first_name, COUNT(j.lesson_id) AS lessons
FROM student s LEFT JOIN joins j ON s.student_id = j.student_id
GROUP BY s.student_id
ORDER BY lessons DESC;`,
    },
  ],
  shelter: [
    {
      label: 'Total adoption fees per adopter',
      sql: `SELECT ad.first_name, SUM(a.fee) AS paid, COUNT(*) AS pets
FROM adopter ad JOIN adoption a ON ad.adopter_id = a.adopter_id
GROUP BY ad.adopter_id
HAVING COUNT(*) >= 2;`,
    },
  ],
  supply: [
    {
      label: 'Suppliers selling red parts',
      sql: `SELECT DISTINCT s.sname
FROM supplier s, supplies x, part p
WHERE s.sid = x.sid AND x.pid = p.pid AND p.color = 'red';`,
    },
  ],
};

// Rows (or groups) a stage hands to the next one.
function countOf(s) {
  if (s.groups) return { n: new Set(s.groups).size, unit: 'groups' };
  if (s.keep) return { n: s.keep.filter((k) => k === 1).length, unit: s.key === 'having' ? 'groups' : 'rows' };
  return { n: s.values.length, unit: 'rows' };
}

export default function Visualizer({ initialDb = 'company', initialSql, compact = false }) {
  const [dataset, setDataset] = useState(initialDb);
  const [text, setText] = useState(initialSql || EXAMPLES[initialDb][0].sql);
  const { db } = useDb(dataset);
  const schema = useMemo(() => editorSchema(db), [db]);
  const [state, setState] = useState(null);
  const [step, setStep] = useState(0);
  const [showAll, setShowAll] = useState(false);

  const go = (sql = text) => {
    if (!db) return;
    try {
      const out = buildStages(db, sql);
      setState({ ok: true, ...out });
      setStep(0);
    } catch (e) {
      setState({ ok: false, error: friendlyError(String(e.message || e)) });
    }
  };
  useEffect(() => {
    if (db) go();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db]);

  const stages = state?.ok ? state.stages : [];
  const visible = showAll ? stages : stages.slice(step, step + 1);

  return (
    <div className="viz">
      <div className="viz-controls">
        {!compact && (
          <label className="field">
            Database
            <select
              value={dataset}
              onChange={(e) => {
                setDataset(e.target.value);
                setText(EXAMPLES[e.target.value][0].sql);
                setState(null);
              }}
            >
              {DATASET_LIST.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
        )}
        {!compact && (
          <label className="field">
            Example
            <select
              value=""
              onChange={(e) => {
                const ex = EXAMPLES[dataset][Number(e.target.value)];
                if (ex) {
                  setText(ex.sql);
                  go(ex.sql);
                }
              }}
            >
              <option value="">Load an example…</option>
              {EXAMPLES[dataset].map((ex, i) => (
                <option key={i} value={i}>
                  {ex.label}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      <SqlEditor value={text} onChange={setText} onRun={() => go()} schema={schema} minHeight={110} />
      <div className="ex-actions">
        <button className="primary" onClick={() => go()} disabled={!db}>
          <Play className="btn-icon" aria-hidden="true" />
          Visualize
        </button>
        <span className="muted small">Ctrl/⌘ + Enter also works</span>
      </div>

      {state && !state.ok && (
        <div className="error-box">
          <div className="error-title">Can't replay this one</div>
          <code>{state.error.message}</code>
          {state.error.hint && (
            <div className="hint">
              <Lightbulb className="btn-icon" aria-hidden="true" />
              {state.error.hint}
            </div>
          )}
        </div>
      )}

      {state?.ok && (
        <>
          <div className="order-strip">
            <div className="muted small">You write: SELECT → FROM → WHERE → GROUP BY → HAVING → ORDER BY → LIMIT. The engine runs it in this order:</div>
            <div className="pipe-row">
              <ol className="pipeline" style={{ '--n': stages.length, '--i': step }} aria-label="Execution order">
                {!showAll && <li className="pipe-indicator" aria-hidden="true" />}
                {stages.map((s, i) => {
                  const c = countOf(s);
                  return (
                    <li key={s.key}>
                      <button
                        className={`pipe-stage ${i === step && !showAll ? 'on' : ''} ${i < step && !showAll ? 'done' : ''}`}
                        aria-current={i === step && !showAll ? 'step' : undefined}
                        onClick={() => (setShowAll(false), setStep(i))}
                      >
                        <span className="pipe-label">{s.label}</span>
                        <span className="pipe-count">
                          {c.n} {c.unit}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
              <button className={`ghost ${showAll ? 'is-on' : ''}`} onClick={() => setShowAll((v) => !v)} aria-pressed={showAll}>
                {showAll ? 'One at a time' : 'Show all'}
              </button>
            </div>
          </div>
          {visible.map((s) => (
            <StageCard key={s.key} s={s} index={stages.indexOf(s)} prev={stages[stages.indexOf(s) - 1]} />
          ))}
          {!showAll && (
            <div className="ex-actions">
              <button className="ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>
                <ArrowLeft className="btn-icon" aria-hidden="true" />
                Previous
              </button>
              <button className="primary" disabled={step >= stages.length - 1} onClick={() => setStep(step + 1)}>
                Next step
                <ArrowRight className="btn-icon" aria-hidden="true" />
              </button>
              <span className="muted small">
                Step {step + 1} of {stages.length}
              </span>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function StageCard({ s, index, prev }) {
  const now = countOf(s);
  const before = prev ? countOf(prev) : null;
  // WHERE and HAVING test every incoming row; the number that matters is what survives
  const incoming = s.keep ? s.values.length : before?.n;
  const rowClass = s.keep ? (_, r) => (s.keep[r] === 1 ? 'keep' : 'drop') : undefined;
  const rowStyle = s.groups ? (_, r) => ({ background: `var(--color-band-${(s.groups[r] % 6) + 1})` }) : undefined;
  return (
    <div className="stage">
      <div className="stage-head">
        <span className="stage-n">{index + 1}</span>
        <span className="stage-label">{s.label}</span>
        <code className="stage-clause">{s.clause}</code>
        <span className="stage-count" aria-label={`${incoming ?? now.n} in, ${now.n} ${now.unit} out`}>
          {incoming !== undefined && incoming !== now.n && (
            <>
              <span className="sc-before">{incoming}</span>
              <ArrowRight className="sc-arrow" aria-hidden="true" />
            </>
          )}
          <b>{now.n}</b> {now.unit}
        </span>
      </div>
      <p className="stage-explain">{s.explain}</p>
      <ResultTable columns={s.columns} values={s.values} rowClass={rowClass} rowStyle={rowStyle} max={300} />
    </div>
  );
}
