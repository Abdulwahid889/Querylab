import { useState, useMemo } from 'react';
import SqlEditor from '../components/SqlEditor';
import Output from '../components/Output';
import { useDb, editorSchema } from '../components/useDb';
import { runSql, getSchema, translateMySql } from '../db/engine';
import { DATASET_LIST, DATASETS } from '../db/datasets';

export default function Playground() {
  const [dataset, setDataset] = useState('company');
  const [custom, setCustom] = useState('');
  const [text, setText] = useState('SELECT * FROM employee;');
  const [res, setRes] = useState(null);
  const [tick, setTick] = useState(0);
  const { db, reset, error } = useDb(dataset === 'custom' ? null : dataset, dataset === 'custom' ? custom : '');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const schema = useMemo(() => (db ? getSchema(db) : []), [db, tick]);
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
          Load .sql file
          <input type="file" accept=".sql,.txt" onChange={loadFile} />
        </label>
        {error && <div className="error-box small">Could not load: {error}</div>}
        <div className="schema-list">
          {schema.map((t) => (
            <details key={t.name} className="schema-table">
              <summary
                onClick={() => {
                  const q = `SELECT * FROM ${t.name};`;
                  setText(q);
                  run(q);
                }}
              >
                <span className="tname">{t.name}</span>
                <span className="muted small">
                  {t.type === 'view' ? 'view' : `${t.count} rows`}
                </span>
              </summary>
              <ul>
                {t.columns.map((c) => (
                  <li key={c.name}>
                    <span className={c.pk ? 'pk' : ''}>{c.name}</span> <span className="muted small">{c.type}</span>
                    {c.fk && <span className="fk-tag"> → {c.fk}</span>}
                  </li>
                ))}
              </ul>
            </details>
          ))}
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
        <SqlEditor value={text} onChange={setText} onRun={() => run()} schema={edSchema} minHeight={180} />
        <div className="ex-actions">
          <button className="primary" onClick={() => run()} disabled={!db}>
            ▶ Run
          </button>
          <span className="muted small">Ctrl/⌘ + Enter. Multiple statements are fine, each SELECT gets its own table.</span>
        </div>
        <Output res={res} />
      </section>
    </div>
  );
}

function firstTable(id) {
  return { company: 'employee', music: 'lesson', shelter: 'pet', supply: 'supplies' }[id] || 'sqlite_master';
}
