export function Callout({ type = 'info', title, children }) {
  const icon = { info: 'ℹ️', tip: '💡', warn: '⚠️', exam: '🎯', mysql: '🐬' }[type];
  return (
    <div className={`callout callout-${type}`}>
      <div className="callout-title">
        {icon} {title}
      </div>
      <div>{children}</div>
    </div>
  );
}

export function Code({ children, lang = 'sql' }) {
  return <pre className={`code lang-${lang}`}>{String(children).trim()}</pre>;
}

export function KeyIdea({ children }) {
  return <div className="key-idea">{children}</div>;
}

export function MiniTable({ cols, rows, caption, pk = [], highlight }) {
  return (
    <div className="result mini">
      {caption && <div className="result-caption">{caption}</div>}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {cols.map((c, i) => (
                <th key={i} className={pk.includes(i) ? 'pk' : ''}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className={highlight ? highlight(r, i) : ''}>
                {r.map((v, j) => (
                  <td key={j}>{v === null ? <span className="null">NULL</span> : v}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
