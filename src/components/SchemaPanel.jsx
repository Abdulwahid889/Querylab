import { useMemo } from 'react';
import { KeyRound, Link2, Table2, Eye } from 'lucide-react';
import { getSchema } from '../db/engine';

// The tables of a block's database: columns, types, PK/FK badges. Click a column to insert it.
// `tick` re-reads the schema after a run (CREATE TABLE, DROP...). `onTableClick` is optional (the playground peeks).
export default function SchemaPanel({ db, tick = 0, onInsert, onTableClick, open = true }) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const tables = useMemo(() => (db ? getSchema(db) : null), [db, tick]);

  if (!tables) {
    return (
      <div className="schema-panel" aria-busy="true">
        <div className="sp-skeleton" />
        <div className="sp-skeleton short" />
        <div className="sp-skeleton" />
      </div>
    );
  }
  if (!tables.length) {
    return (
      <div className="schema-panel">
        <p className="sp-empty">No tables yet. Run a CREATE TABLE and it appears here.</p>
      </div>
    );
  }
  return (
    <div className="schema-panel">
      {tables.map((t) => (
        <details key={t.name} className="sp-table" open={open}>
          <summary onClick={onTableClick ? () => onTableClick(t) : undefined}>
            {t.type === 'view' ? <Eye className="sp-icon" aria-hidden="true" /> : <Table2 className="sp-icon" aria-hidden="true" />}
            <span className="sp-name">{t.name}</span>
            <span className="sp-count">{t.type === 'view' ? 'view' : `${t.count} rows`}</span>
          </summary>
          <ul className="sp-cols">
            {t.columns.map((c) => (
              <li key={c.name}>
                <button type="button" className="sp-col" onClick={() => onInsert?.(c.name)} title={`Insert ${c.name}${c.fk ? ` (references ${c.fk})` : ''}`}>
                  <span className="sp-col-name">{c.name}</span>
                  {c.pk && (
                    <span className="sp-badge sp-pk" title="Primary key">
                      <KeyRound aria-hidden="true" />
                      <span className="sr-only">primary key</span>
                    </span>
                  )}
                  {c.fk && (
                    <span className="sp-badge sp-fk" title={`Foreign key to ${c.fk}`}>
                      <Link2 aria-hidden="true" />
                      <span className="sr-only">foreign key to {c.fk}</span>
                    </span>
                  )}
                  <span className="sp-type">{c.type || 'any'}</span>
                </button>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </div>
  );
}
