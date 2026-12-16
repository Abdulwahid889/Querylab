import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createDb } from '../db/engine';

// INNER vs LEFT JOIN, drawn: department on the left, employee on the right, a line per match.
// Data comes from the real company database, so the counts match the SQL blocks around it.
export default function JoinExplainer() {
  const [data, setData] = useState(null);
  const [mode, setMode] = useState('inner');
  const box = useRef(null);
  const [lines, setLines] = useState([]);

  useEffect(() => {
    let db;
    let alive = true;
    createDb('company').then((d) => {
      db = d;
      const q = (sql) => d.exec(sql)[0]?.values || [];
      const depts = q('SELECT dept_id, name FROM department ORDER BY dept_id');
      const emps = q('SELECT emp_id, first_name, dept_id FROM employee ORDER BY dept_id, emp_id');
      const inner = q('SELECT COUNT(*) FROM department d JOIN employee e ON e.dept_id = d.dept_id')[0][0];
      const left = q('SELECT COUNT(*) FROM department d LEFT JOIN employee e ON e.dept_id = d.dept_id')[0][0];
      if (alive) setData({ depts, emps, inner, left });
    });
    return () => {
      alive = false;
      db?.close();
    };
  }, []);

  // Measure row positions and draw a curve from each department to each of its employees.
  useLayoutEffect(() => {
    const root = box.current;
    if (!root || !data) return undefined;
    const draw = () => {
      const r0 = root.getBoundingClientRect();
      const out = [];
      root.querySelectorAll('[data-emp], [data-null]').forEach((er) => {
        const dr = root.querySelector(`tr[data-dept="${er.dataset.dept}"]:not([data-emp]):not([data-null])`);
        if (!dr) return;
        const a = dr.getBoundingClientRect();
        const b = er.getBoundingClientRect();
        out.push({ key: er.dataset.emp || `n${er.dataset.dept}`, pad: !!er.dataset.null, x1: a.right - r0.left, y1: a.top + a.height / 2 - r0.top, x2: b.left - r0.left, y2: b.top + b.height / 2 - r0.top, dept: er.dataset.dept });
      });
      setLines(out);
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(root);
    return () => ro.disconnect();
  }, [data, mode]);

  if (!data) return <div className="jx jx-loading">Loading the company database…</div>;
  const matched = new Set(data.emps.map((e) => e[2]));
  const lonely = data.depts.filter((d) => !matched.has(d[0]));
  const left = mode === 'left';

  return (
    <figure className="jx">
      <div className="jx-head">
        <figcaption>
          <b>department</b> {left ? 'LEFT JOIN' : 'JOIN'} <b>employee</b> ON e.dept_id = d.dept_id
        </figcaption>
        <div className="seg" role="group" aria-label="Join type">
          <button className={mode === 'inner' ? 'on' : ''} aria-pressed={mode === 'inner'} onClick={() => setMode('inner')}>
            INNER JOIN
          </button>
          <button className={left ? 'on' : ''} aria-pressed={left} onClick={() => setMode('left')}>
            LEFT JOIN
          </button>
        </div>
      </div>
      <div className="jx-body" ref={box}>
        <svg className="jx-lines" aria-hidden="true">
          {lines.map((l) => {
            const mx = (l.x1 + l.x2) / 2;
            return <path key={l.key} className={l.pad ? 'pad' : undefined} d={`M${l.x1},${l.y1} C${mx},${l.y1} ${mx},${l.y2} ${l.x2},${l.y2}`} />;
          })}
        </svg>
        <table className="grid jx-table">
          <thead>
            <tr>
              <th>dept_id</th>
              <th>name</th>
            </tr>
          </thead>
          <tbody>
            {data.depts.map((d) => {
              const alone = !matched.has(d[0]);
              return (
                <tr key={d[0]} data-dept={d[0]} className={alone ? (left ? 'jx-kept' : 'jx-gone') : undefined}>
                  <td className="num-col">{d[0]}</td>
                  <td>{d[1]}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="jx-gap" />
        <table className="grid jx-table">
          <thead>
            <tr>
              <th>emp_id</th>
              <th>first_name</th>
              <th>dept_id</th>
            </tr>
          </thead>
          <tbody>
            {data.emps.map((e) => (
              <tr key={e[0]} data-emp={e[0]} data-dept={e[2]}>
                <td>{e[0]}</td>
                <td>{e[1]}</td>
                <td className="num-col">{e[2]}</td>
              </tr>
            ))}
            {left &&
              lonely.map((d) => (
                <tr key={`null-${d[0]}`} className="jx-null" data-null="1" data-dept={d[0]}>
                  <td>
                    <span className="null">NULL</span>
                  </td>
                  <td>
                    <span className="null">NULL</span>
                  </td>
                  <td>
                    <span className="null">NULL</span>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      <p className="jx-foot">
        {left
          ? `${data.left} rows. Every department is kept; ${lonely.map((d) => d[1]).join(', ')} has no match, so its employee columns are padded with NULL.`
          : `${data.inner} rows. Only matching pairs survive; ${lonely.map((d) => d[1]).join(', ')} has no employees, so it disappears.`}
      </p>
    </figure>
  );
}
