export function Cell({ v }) {
  if (v === null || v === undefined) return <span className="null">NULL</span>;
  if (typeof v === 'number') return <span className="num">{Number.isInteger(v) ? v : Math.round(v * 1000) / 1000}</span>;
  if (v instanceof Uint8Array) return <span className="null">[blob]</span>;
  return String(v);
}

export default function ResultTable({ columns, values, rowClass, rowStyle, max = 200, caption, extraHead, extraCell }) {
  const shown = values.slice(0, max);
  // A column is numeric when every non-NULL value in it is a number: those align right, like a data tool.
  const numeric = columns.map((_, i) => {
    let seen = false;
    for (const row of shown) {
      const v = row[i];
      if (v === null || v === undefined) continue;
      if (typeof v !== 'number') return false;
      seen = true;
    }
    return seen;
  });
  return (
    <div className="result">
      {caption && <div className="result-caption">{caption}</div>}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {extraHead}
              {columns.map((c, i) => (
                <th key={i} className={numeric[i] ? 'num-col' : undefined}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((row, r) => (
              <tr key={r} className={rowClass ? rowClass(row, r) : undefined} style={rowStyle ? rowStyle(row, r) : undefined}>
                {extraCell && extraCell(row, r)}
                {row.map((v, i) => (
                  <td key={i} className={numeric[i] ? 'num-col' : undefined}>
                    <Cell v={v} />
                  </td>
                ))}
              </tr>
            ))}
            {values.length === 0 && (
              <tr>
                <td colSpan={columns.length + (extraHead ? 1 : 0)} className="empty">
                  (no rows)
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="result-foot">
        {values.length} row{values.length === 1 ? '' : 's'}
        {values.length > max ? ` (showing first ${max})` : ''}
      </div>
    </div>
  );
}
