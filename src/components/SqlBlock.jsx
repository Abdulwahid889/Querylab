import { useState, useMemo, useEffect, useRef } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import SqlEditor from './SqlEditor';
import Output from './Output';
import { usePageSchema } from './PageSchema';
import { useDb, editorSchema } from './useDb';
import { runSql } from '../db/engine';

export const isMac = () => typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

export function RunHint() {
  return (
    <span className="kbd-hint" aria-hidden="true">
      <kbd>{isMac() ? '⌘' : 'Ctrl'}</kbd>
      <kbd>Enter</kbd>
    </span>
  );
}

// A runnable SQL example inside a lesson.
export default function SqlBlock({ db: datasetId = 'company', setup = '', code, title, autoRun = false, height = 60 }) {
  const initial = code.trim();
  const [text, setText] = useState(initial);
  const [res, setRes] = useState(null);
  const [runs, setRuns] = useState(0);
  const { db, reset, error } = useDb(datasetId, setup);
  const schema = useMemo(() => editorSchema(db), [db]);
  const editor = useRef(null);
  const page = usePageSchema(datasetId, db, editor);
  const run = () => {
    if (!db) return;
    setRes(runSql(db, text));
    setRuns((n) => n + 1);
    page.changed();
  };
  useEffect(() => {
    if (autoRun && db) setRes(runSql(db, initial));
  }, [autoRun, db, initial]);

  return (
    <div className="sqlblock" ref={page.ref}>
      <div className="block-head">
        <span className="tag">{title || 'Try it'}</span>
        <span className="db-chip">db: {datasetId || 'scratch'}</span>
        <div className="spacer" />
        <button
          className="ghost icon"
          onClick={() => {
            setText(initial);
            setRes(null);
            reset();
          }}
          title="Reset the code and the database" aria-label="Reset"
        >
          <RotateCcw className="btn-icon" aria-hidden="true" />
        </button>
        <RunHint />
        <button className="primary run" onClick={run} disabled={!db} aria-busy={!db}>
          <Play className="btn-icon" aria-hidden="true" />
          Run
        </button>
      </div>
      <SqlEditor value={text} onChange={setText} onRun={run} schema={schema} minHeight={height} apiRef={editor} />
      {error && <div className="error-box">Could not start the database: {error}</div>}
      {!error && !res && <p className="run-empty">{db ? 'Press Run to see the result.' : 'Starting the database…'}</p>}
      <div key={runs} className="run-flash">
        <Output res={res} />
      </div>
    </div>
  );
}
