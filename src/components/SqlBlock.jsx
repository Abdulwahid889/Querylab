import { useState, useMemo, useEffect } from 'react';
import SqlEditor from './SqlEditor';
import Output from './Output';
import { useDb, editorSchema } from './useDb';
import { runSql } from '../db/engine';

// A runnable SQL example inside a lesson.
export default function SqlBlock({ db: datasetId = 'company', setup = '', code, title, autoRun = false, height = 60 }) {
  const initial = code.trim();
  const [text, setText] = useState(initial);
  const [res, setRes] = useState(null);
  const { db, reset } = useDb(datasetId, setup);
  const schema = useMemo(() => editorSchema(db), [db]);
  const run = () => {
    if (!db) return;
    setRes(runSql(db, text));
  };
  useEffect(() => {
    if (autoRun && db) setRes(runSql(db, initial));
  }, [autoRun, db, initial]);

  return (
    <div className="sqlblock">
      <div className="block-head">
        <span className="tag">{title || 'Try it'}</span>
        <span className="db-chip">db: {datasetId || 'scratch'}</span>
        <div className="spacer" />
        <button
          className="ghost"
          onClick={() => {
            setText(initial);
            setRes(null);
            reset();
          }}
          title="Reset the code and the database"
        >
          Reset
        </button>
        <button className="primary" onClick={run} disabled={!db}>
          ▶ Run
        </button>
      </div>
      <SqlEditor value={text} onChange={setText} onRun={run} schema={schema} minHeight={height} />
      <Output res={res} />
    </div>
  );
}
