import { useState, useMemo, useEffect, useRef } from 'react';
import { Play, RotateCcw, PanelLeft } from 'lucide-react';
import SqlEditor from './SqlEditor';
import Output from './Output';
import SchemaPanel from './SchemaPanel';
import { useDb, editorSchema } from './useDb';
import { runSql } from '../db/engine';

// Wide screens open the schema panel by default; phones get a "Schema" button.
export const schemaOpenByDefault = () => typeof window !== 'undefined' && window.matchMedia('(min-width: 1100px)').matches;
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
  const [tick, setTick] = useState(0);
  const [showSchema, setShowSchema] = useState(schemaOpenByDefault);
  const { db, reset, error } = useDb(datasetId, setup);
  const schema = useMemo(() => editorSchema(db), [db]);
  const editor = useRef(null);
  const run = () => {
    if (!db) return;
    setRes(runSql(db, text));
    setTick((t) => t + 1);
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
        <button className={`quiet small-btn ${showSchema ? 'is-on' : ''}`} onClick={() => setShowSchema((s) => !s)} aria-expanded={showSchema} aria-label="Schema">
          <PanelLeft className="btn-icon" aria-hidden="true" />
          <span className="hide-xs">Schema</span>
        </button>
        <button
          className="ghost"
          onClick={() => {
            setText(initial);
            setRes(null);
            reset();
          }}
          title="Reset the code and the database" aria-label="Reset"
        >
          <RotateCcw className="btn-icon" aria-hidden="true" />
          <span className="hide-xs">Reset</span>
        </button>
        <RunHint />
        <button className="primary run" onClick={run} disabled={!db} aria-busy={!db}>
          <Play className="btn-icon" aria-hidden="true" />
          Run
        </button>
      </div>
      <div className={`sql-body ${showSchema ? 'with-schema' : ''}`}>
        {showSchema && (
          <aside className="sql-schema" aria-label={`Schema of ${datasetId || 'scratch'}`}>
            <SchemaPanel db={db} tick={tick} onInsert={(name) => editor.current?.insert(name)} />
          </aside>
        )}
        <div className="sql-main">
          <SqlEditor value={text} onChange={setText} onRun={run} schema={schema} minHeight={height} apiRef={editor} />
          {error && <div className="error-box">Could not start the database: {error}</div>}
          <Output res={res} />
        </div>
      </div>
    </div>
  );
}
