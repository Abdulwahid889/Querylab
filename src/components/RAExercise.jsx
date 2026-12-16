import { CircleCheck, CircleX, Lightbulb } from 'lucide-react';
import { useState } from 'react';
import SqlEditor from './SqlEditor';
import ResultTable from './ResultTable';
import { useDb } from './useDb';
import { parseProgram, translate } from '../tools/ra';
import { compareResults, getSchema } from '../db/engine';
import { markSolved, useProgress } from '../progress';

const SYMS = ['σ[]()', 'π[]()', 'ρ[]()', ' ⋈ ', ' × ', ' ∪ ', ' ∩ ', ' − ', ' ÷ ', ' ∧ ', ' ← '];

function evalRA(db, src) {
  const st = translate(db, parseProgram(src));
  const r = db.exec(st.at(-1).root.sql);
  return r[0] || { columns: st.at(-1).root.cols, values: [] };
}

// Relational algebra practice question, checked by comparing result sets.
export default function RAExercise({ id, db: datasetId = 'company', prompt, solution, sql, hint }) {
  const [text, setText] = useState('');
  const [res, setRes] = useState(null);
  const [verdict, setVerdict] = useState(null);
  const [showSol, setShowSol] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const { db } = useDb(datasetId);
  const solved = !!useProgress().solved[id];

  const check = () => {
    if (!db) return;
    try {
      const mine = evalRA(db, text);
      setRes({ ok: true, r: mine });
      const exp = evalRA(db, solution);
      const v = compareResults(mine, exp, false);
      setVerdict(v);
      if (v.same) markSolved(id);
    } catch (e) {
      setRes({ ok: false, msg: String(e.message || e) });
      setVerdict(null);
    }
  };
  const schema = db ? getSchema(db).filter((t) => t.type === 'table') : [];

  return (
    <div className={`exercise ${solved ? 'is-solved' : ''}`}>
      <div className="ex-head">
        <span className="tag tag-ex">{solved ? 'Solved' : 'RA practice'}</span>
        <div className="ex-prompt">{prompt}</div>
      </div>
      <details className="schema-details">
        <summary>Schema ({datasetId})</summary>
        <div className="schema-inline">
          {schema.map((t) => (
            <span key={t.name} className="schema-pill">
              <b>{t.name}</b>({t.columns.map((c) => c.name).join(', ')})
            </span>
          ))}
        </div>
      </details>
      <div className="symbol-bar">
        {SYMS.map((s) => (
          <button key={s} className="sym" onClick={() => setText((t) => t + s)}>
            {s.trim().replace('[]()', '')}
          </button>
        ))}
      </div>
      <SqlEditor value={text} onChange={setText} onRun={check} language="plain" minHeight={60} placeholder="e.g. π[first_name](σ[salary > 50000](employee))" />
      <div className="ex-actions">
        <button className="primary" onClick={check} disabled={!db}>
          Check answer
        </button>
        {hint && (
          <button className="ghost" onClick={() => setShowHint((s) => !s)}>
            Hint
          </button>
        )}
        <button className="ghost" onClick={() => setShowSol((s) => !s)}>
          {showSol ? 'Hide solution' : 'Show solution'}
        </button>
      </div>
      {verdict && <div className={verdict.same ? 'verdict good' : 'verdict bad'}>{verdict.same ? <CircleCheck className="btn-icon" aria-hidden="true" /> : <CircleX className="btn-icon" aria-hidden="true" />}
          {verdict.same ? 'Correct! Same relation as the expected answer.' : `Not yet. ${verdict.why}`}</div>}
      {showHint && (
        <div className="hint-box">
          <Lightbulb className="btn-icon" aria-hidden="true" />
          {hint}
        </div>
      )}
      {showSol && (
        <pre className="solution">
          {solution}
          {sql ? `\n\n-- SQL\n${sql}` : ''}
        </pre>
      )}
      {res && !res.ok && (
        <div className="error-box">
          <code>{res.msg}</code>
        </div>
      )}
      {res?.ok && <ResultTable columns={res.r.columns} values={res.r.values} />}
    </div>
  );
}
