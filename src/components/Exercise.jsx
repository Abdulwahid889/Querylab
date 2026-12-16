import { useState, useMemo, useRef, useEffect } from 'react';
import { CircleCheck, CircleX, Lightbulb } from 'lucide-react';
import SqlEditor from './SqlEditor';
import Output from './Output';
import { usePageSchema } from './PageSchema';
import { RunHint } from './SqlBlock';
import { useDb, editorSchema } from './useDb';
import { runSql, createDb, compareResults } from '../db/engine';
import { markSolved, useProgress } from '../progress';

// A practice question that checks the learner's query against a hidden solution.
export default function Exercise({ id, db: datasetId = 'company', setup = '', prompt, solution, hint, starter = '', checkWith }) {
  const [text, setText] = useState(starter);
  const [res, setRes] = useState(null);
  const [verdict, setVerdict] = useState(null);
  const [showHint, setShowHint] = useState(false);
  const [showSol, setShowSol] = useState(false);
  const { db, reset } = useDb(datasetId, setup);
  const schema = useMemo(() => editorSchema(db), [db]);
  const progress = useProgress();
  const solved = !!progress.solved[id];
  const editor = useRef(null);

  const check = async () => {
    if (!db) return;
    const r = runSql(db, text);
    setRes(r);
    if (!r.ok) {
      setVerdict({ same: false, why: 'Fix the error first.' });
      return;
    }
    const fresh = await createDb(datasetId, setup);
    let user;
    let expected;
    try {
      if (checkWith) {
        // For data-changing exercises: run learner SQL on fresh db, then compare a probe query.
        const u = await createDb(datasetId, setup);
        const ur = runSql(u, text);
        if (!ur.ok) {
          setVerdict({ same: false, why: 'Your statement failed on a fresh copy of the database.' });
          return;
        }
        user = u.exec(checkWith).at(-1) || { columns: [], values: [] };
        fresh.exec(solution);
        expected = fresh.exec(checkWith).at(-1) || { columns: [], values: [] };
        u.close();
      } else {
        user = r.results.at(-1);
        expected = fresh.exec(solution).at(-1) || { columns: [], values: [] };
      }
    } finally {
      fresh.close();
    }
    const ordered = !checkWith && /order\s+by/i.test(solution);
    const v = compareResults(user, expected, ordered);
    setVerdict(v);
    if (v.same) markSolved(id);
  };

  const page = usePageSchema(datasetId, db, editor);
  // a fresh key per verdict and per result replays their entrance animation
  const vKey = useMemo(() => Math.random(), [verdict]);
  const rKey = useMemo(() => Math.random(), [res]);
  const changedRes = res;
  useEffect(() => {
    if (changedRes) page.changed();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [changedRes]);
  return (
    <div className={`exercise ${solved ? 'is-solved' : ''}`} ref={page.ref}>
      <div className="ex-head">
        <span className="tag tag-ex">
          {solved && <CircleCheck className="btn-icon" aria-hidden="true" />}
          {solved ? 'Solved' : 'Practice'}
        </span>
        <div className="ex-prompt">{prompt}</div>
      </div>
      <SqlEditor value={text} onChange={setText} onRun={check} schema={schema} minHeight={70} placeholder="Write your query here" apiRef={editor} />
      <div className="ex-actions">
        <button className="primary" onClick={check} disabled={!db}>
          Check answer
        </button>
        <RunHint />
        {hint && (
          <button className="ghost" onClick={() => setShowHint((s) => !s)}>
            {showHint ? 'Hide hint' : 'Hint'}
          </button>
        )}
        <button className="ghost" onClick={() => setShowSol((s) => !s)}>
          {showSol ? 'Hide solution' : 'Show solution'}
        </button>
        <button
          className="ghost"
          onClick={() => {
            reset();
            setRes(null);
            setVerdict(null);
          }}
        >
          Reset DB
        </button>
        <span className="db-chip">db: {datasetId || 'scratch'}</span>
      </div>
      {verdict && (
        <div key={vKey} className={verdict.same ? 'verdict good' : 'verdict bad'} role="status">
          {verdict.same ? <CircleCheck className="btn-icon" aria-hidden="true" /> : <CircleX className="btn-icon" aria-hidden="true" />}
          {verdict.same ? 'Correct! Matches the expected result.' : `Not yet. ${verdict.why}`}
        </div>
      )}
      {showHint && hint && (
        <div className="hint-box">
          <Lightbulb className="btn-icon" aria-hidden="true" />
          {hint}
        </div>
      )}
      {showSol && <pre className="solution">{solution.trim()}</pre>}
      <div key={rKey} className="run-flash">
        <Output res={res} />
      </div>
    </div>
  );
}
