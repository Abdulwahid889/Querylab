import ResultTable from './ResultTable';

export default function Output({ res }) {
  if (!res) return null;
  if (!res.ok) {
    return (
      <div className="error-box">
        <div className="error-title">Error</div>
        <code>{res.error.message}</code>
        {res.error.hint && <div className="hint">💡 {res.error.hint}</div>}
      </div>
    );
  }
  return (
    <div className="output">
      {res.notes?.length > 0 && <div className="note-small">MySQL → SQLite: {res.notes.join(' ')}</div>}
      {res.results.length === 0 && (
        <div className="ok-box">
          ✓ Done. {res.changed > 0 ? `${res.changed} row(s) changed.` : 'No rows returned.'}
        </div>
      )}
      {res.results.map((r, i) => (
        <ResultTable key={i} columns={r.columns} values={r.values} />
      ))}
    </div>
  );
}
