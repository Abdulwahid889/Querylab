import { Info, Lightbulb, TriangleAlert, Target, Database } from 'lucide-react';
const ICONS = { info: Info, tip: Lightbulb, warn: TriangleAlert, exam: Target, mysql: Database };

export function Callout({ type = 'info', title, children }) {
  const Icon = ICONS[type] || Info;
  return (
    <div className={`callout callout-${type}`}>
      <div className="callout-title">
        <Icon className="callout-icon" aria-hidden="true" />
        {title}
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

// Lesson tables use the same grid as query results. Short values are data (mono); long ones are prose (sans).
export function MiniTable({ cols, rows, caption, pk = [], highlight }) {
  const prose = rows.some((r) => r.some((v) => typeof v === 'string' && v.length > 28));
  return (
    <div className={`result mini ${prose ? 'prose' : ''}`}>
      {caption && <div className="result-caption">{caption}</div>}
      <div className="table-wrap">
        <table className="grid">
          <thead>
            <tr>
              <th className="row-n" aria-label="Row number">
                #
              </th>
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
                <td className="row-n">{i + 1}</td>
                {r.map((v, j) => (
                  <td key={j} className={typeof v === 'number' ? 'num-col' : undefined}>
                    {v === null ? <span className="null">NULL</span> : typeof v === 'number' ? <span className="num">{v}</span> : v}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
