export function Cell({ v }) {
  if (v === null || v === undefined) return <span className="null">NULL</span>;
  if (typeof v === 'number') return <span className="num">{Number.isInteger(v) ? v : Math.round(v * 1000) / 1000}</span>;
  if (v instanceof Uint8Array) return <span className="null">[blob]</span>;
  return String(v);
}

// Let a long column name break after an underscore (first_name → first_ / name) instead of scrolling.
function Head({ name }) {
  const parts = String(name).split('_');
  return parts.map((p, i) => (
    <span key={i}>
      {p}
      {i < parts.length - 1 && (
        <>
          _<wbr />
        </>
      )}
    </span>
  ));
}

function formatMs(ms) {
  if (ms === undefined || ms === null) return null;
  return ms < 1 ? '<1 ms' : `${Math.round(ms)} ms`;
}

// Spreadsheet-style result grid: row-number gutter, tinted header, zebra rows, grid lines.
export default function ResultTable({ columns, values, rowClass, rowStyle, max = 200, caption, extraHead, extraCell, ms }) {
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
  const time = formatMs(ms);
  return (
    <div className="result">
      {caption && <div className="result-caption">{caption}</div>}
      <div className="table-wrap">
        <table className="grid">
          <thead>
            <tr>
              <th className="row-n" aria-label="Row number">
                #
              </th>
              {extraHead}
              {columns.map((c, i) => (
                <th key={i} className={numeric[i] ? 'num-col' : undefined}>
                  <Head name={c} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((row, r) => (
              <tr key={r} className={rowClass ? rowClass(row, r) : undefined} style={rowStyle ? rowStyle(row, r) : undefined}>
                <td className="row-n">{r + 1}</td>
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
                <td colSpan={columns.length + 1 + (extraHead ? 1 : 0)} className="empty">
                  (no rows)
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="result-foot">
        <span>
          {values.length} row{values.length === 1 ? '' : 's'}
          {values.length > max ? ` (showing first ${max})` : ''}
        </span>
        {time && <span className="result-ms">{time}</span>}
      </div>
    </div>
  );
}
