import { useState, useMemo, useRef } from 'react';
import { Play, Upload } from 'lucide-react';
import SchemaPanel from '../components/SchemaPanel';
import { RunHint } from '../components/SqlBlock';
import SqlEditor from '../components/SqlEditor';
import Output from '../components/Output';
import { useDb, editorSchema } from '../components/useDb';
import { runSql, translateMySql } from '../db/engine';
import { DATASET_LIST, DATASETS } from '../db/datasets';

export default function Playground() {
  const [dataset, setDataset] = useState('company');
  const [custom, setCustom] = useState('');
  const [text, setText] = useState('SELECT * FROM employee;');
  const [res, setRes] = useState(null);
  const [tick, setTick] = useState(0);
  const { db, reset, error } = useDb(dataset === 'custom' ? null : dataset, dataset === 'custom' ? custom : '');
  const editor = useRef(null);
  const edSchema = useMemo(() => editorSchema(db), [db]);

  const run = (sql = text) => {
    if (!db) return;
    setRes(runSql(db, sql));
    setTick((t) => t + 1);
  };

  const loadFile = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const body = await f.text();
    setCustom(translateMySql(body).sql);
    setDataset('custom');
    setRes(null);
    setText('-- your file is loaded. Click a table on the left to peek.\n');
  };

  return (
    <div className="playground">
      <aside className="pg-side">
        <label className="field">
          Database
          <select
            value={dataset}
            onChange={(e) => {
              setDataset(e.target.value);
              setRes(null);
              const first = e.target.value === 'custom' ? '' : `SELECT * FROM ${firstTable(e.target.value)};`;
              setText(first);
            }}
          >
            {DATASET_LIST.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
            <option value="custom">Empty / my own .sql file</option>
          </select>
        </label>
        <p className="muted small">{dataset === 'custom' ? 'Start from an empty database, or load a .sql file below (MySQL dumps are mostly fine).' : DATASETS[dataset].blurb}</p>
        <label className="file-btn">
          <Upload className="btn-icon" aria-hidden="true" />
          Load .sql file
          <input type="file" accept=".sql,.txt" onChange={loadFile} />
        </label>
        {error && <div className="error-box small">Could not load: {error}</div>}
        <div className="schema-list">
          <SchemaPanel
            db={db}
            tick={tick}
            open={false}
            onInsert={(name) => editor.current?.insert(name)}
            onTableClick={(t) => {
              const q = `SELECT * FROM ${t.name};`;
              setText(q);
              run(q);
            }}
          />
        </div>
        <button
          className="ghost full"
          onClick={() => {
            reset();
            setRes(null);
          }}
        >
          Reset database
        </button>
      </aside>
      <section className="pg-main">
        <SqlEditor value={text} onChange={setText} onRun={() => run()} schema={edSchema} minHeight={180} apiRef={editor} />
        <div className="ex-actions">
          <button className="primary run" onClick={() => run()} disabled={!db}>
            <Play className="btn-icon" aria-hidden="true" />
            Run
          </button>
          <RunHint />
          <span className="muted small">Multiple statements are fine, each SELECT gets its own table.</span>
        </div>
        <Output res={res} />
      </section>
    </div>
  );
}

function firstTable(id) {
  return { company: 'employee', music: 'lesson', shelter: 'pet', supply: 'supplies' }[id] || 'sqlite_master';
}
