import { Lightbulb, Play } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { useDb } from '../components/useDb';
import ResultTable from '../components/ResultTable';
import { parseProgram, translate } from './ra';
import { friendlyError, getSchema } from '../db/engine';
import { DATASET_LIST } from '../db/datasets';
import SqlEditor from '../components/SqlEditor';

const SYMBOLS = [
  ['σ', 'select (filter rows)', 'σ[]()'],
  ['π', 'project (pick columns)', 'π[]()'],
  ['ρ', 'rename', 'ρ[]()'],
  ['γ', 'group + aggregate', 'γ[ ; COUNT(*) AS n]()'],
  ['⋈', 'join (natural, or ⋈[cond])', ' ⋈ '],
  ['×', 'Cartesian product', ' × '],
  ['∪', 'union', ' ∪ '],
  ['∩', 'intersection', ' ∩ '],
  ['−', 'difference', ' − '],
  ['÷', 'division', ' ÷ '],
  ['⟕', 'left outer join', ' ⟕[] '],
  ['∧', 'and (inside conditions)', ' ∧ '],
  ['∨', 'or', ' ∨ '],
  ['←', 'assign to a temp name', ' ← '],
];

export const RA_EXAMPLES = {
  company: [
    ['Names of employees earning > 80k', 'π[first_name, last_name](σ[salary > 80000](employee))'],
    ['Employee + their department (theta join)', 'π[first_name, name](employee ⋈[employee.dept_id = department.dept_id] department)'],
    ['Employees with NO project (difference)', "AllEmp ← π[emp_id](employee)\nBusy ← π[emp_id](works_on)\nπ[first_name](employee ⋈ (AllEmp − Busy))"],
    ['Employee and supervisor names (self join + ρ)', 'E ← ρ[E](employee)\nS ← ρ[S](employee)\nπ[E.first_name, S.first_name](E ⋈[E.supervisor_id = S.emp_id] S)'],
    ['Headcount and avg salary per dept (γ)', 'γ[dept_id; COUNT(*) AS headcount, AVG(salary) AS avg_salary](employee)'],
    ['Who works on ALL Engineering projects (÷)', "EngProj ← π[proj_id](σ[dept_id = 5](project))\nπ[first_name]((π[emp_id, proj_id](works_on) ÷ EngProj) ⋈ employee)"],
  ],
  supply: [
    ['Suppliers that supply ALL parts', 'π[sid, pid](supplies) ÷ π[pid](part)'],
    ['Names of suppliers of every red part', "Red ← π[pid](σ[color = 'red'](part))\nπ[sname]((π[sid, pid](supplies) ÷ Red) ⋈ supplier)"],
    ['Suppliers in Boston OR selling gears', "π[sid](σ[city = 'Boston'](supplier)) ∪ π[sid](supplies ⋈ σ[pname = 'gear'](part))"],
  ],
  music: [
    ['Advanced students who joined a lesson', "π[first_name, last_name](σ[level = 'Advanced'](student) ⋈ joins)"],
    ['Students who never joined a lesson (−)', 'π[student_id](student) − π[student_id](joins)'],
    ['Teachers who can teach every Strings instrument (÷)', "Str ← π[instr_id](σ[family = 'Strings'](instrument))\nπ[first_name]((π[teacher_id, instr_id](can_teach) ÷ Str) ⋈ teacher)"],
  ],
  shelter: [
    ['Pets that are not adopted yet', 'π[name, species](pet ⋈ (π[pet_id](pet) − π[pet_id](adoption)))'],
    ['Every pet with its adoption, if any (⟕)', 'π[name, adopter_id, adopt_date](pet ⟕ adoption)'],
  ],
};

export default function RALab({ initialDb = 'company', initialExpr, compact = false }) {
  const [dataset, setDataset] = useState(initialDb);
  const [text, setText] = useState(initialExpr || RA_EXAMPLES[initialDb][0][1]);
  const { db } = useDb(dataset);
  const [out, setOut] = useState(null);
  const [selected, setSelected] = useState(null);
  const [showSql, setShowSql] = useState(false);
  const insertRef = useRef(null);

  const run = (src = text) => {
    if (!db) return;
    try {
      const stmts = translate(db, parseProgram(src));
      const final = stmts.at(-1).root;
      setOut({ ok: true, stmts, final });
      setSelected(final);
    } catch (e) {
      setOut({ ok: false, error: friendlyError(String(e.message || e)) });
      setSelected(null);
    }
  };
  useEffect(() => {
    if (db) run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db]);

  const evalNode = (n) => {
    try {
      const r = db.exec(n.sql);
      return r[0] || { columns: n.cols, values: [] };
    } catch (e) {
      return { columns: ['error'], values: [[String(e.message)]] };
    }
  };

  const schema = db ? getSchema(db).filter((t) => t.type === 'table') : [];
  const shown = selected && db ? evalNode(selected) : null;

  return (
    <div className="ra">
      <div className="viz-controls">
        {!compact && (
          <label className="field">
            Database
            <select
              value={dataset}
              onChange={(e) => {
                setDataset(e.target.value);
                setText(RA_EXAMPLES[e.target.value][0][1]);
                setOut(null);
              }}
            >
              {DATASET_LIST.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
        )}
        {!compact && (
          <label className="field">
            Example
            <select
              value=""
              onChange={(e) => {
                const ex = RA_EXAMPLES[dataset][Number(e.target.value)];
                if (ex) {
                  setText(ex[1]);
                  run(ex[1]);
                }
              }}
            >
              <option value="">Load an example…</option>
              {RA_EXAMPLES[dataset].map((ex, i) => (
                <option key={i} value={i}>
                  {ex[0]}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      <div className="schema-inline">
        {schema.map((t) => (
          <span key={t.name} className="schema-pill" title={t.columns.map((c) => c.name).join(', ')}>
            <b>{t.name}</b>({t.columns.map((c) => c.name).join(', ')})
          </span>
        ))}
      </div>
      <div className="symbol-bar">
        {SYMBOLS.map(([s, title, ins]) => (
          <button key={s} title={title} className="sym" onClick={() => setText((t) => t + ins)}>
            {s}
          </button>
        ))}
      </div>
      <div ref={insertRef}>
        <SqlEditor value={text} onChange={setText} onRun={() => run()} minHeight={80} language="plain" />
      </div>
      <div className="ex-actions">
        <button className="primary" onClick={() => run()} disabled={!db}>
          <Play className="btn-icon" aria-hidden="true" />
          Evaluate
        </button>
        <label className="check">
          <input type="checkbox" checked={showSql} onChange={(e) => setShowSql(e.target.checked)} /> Show the SQL it becomes
        </label>
        <span className="muted small">ASCII works too: select[..](R), project[..](R), R join S, R cross S, R union S, R minus S, R divide S</span>
      </div>
      {out && !out.ok && (
        <div className="error-box">
          <div className="error-title">Couldn't evaluate</div>
          <code>{out.error.message}</code>
          {out.error.hint && (
            <div className="hint">
              <Lightbulb className="btn-icon" aria-hidden="true" />
              {out.error.hint}
            </div>
          )}
        </div>
      )}
      {out?.ok && (
        <div className="ra-out">
          <div className="ra-tree">
            <div className="muted small">Expression tree. Click any node to see its intermediate result.</div>
            {out.stmts.map((st, i) => (
              <div key={i} className="ra-stmt">
                {st.name && <div className="ra-assign">{st.name} ←</div>}
                <TreeNode n={st.root} selected={selected} onPick={setSelected} />
              </div>
            ))}
          </div>
          <div className="ra-result">
            {shown && (
              <>
                <div className="ra-result-title">
                  {selected === out.final ? 'Final result' : 'Intermediate result'}: <code>{selected.text}</code>
                </div>
                <ResultTable columns={shown.columns} values={shown.values} />
                {showSql && <pre className="solution">{prettySql(selected.sql)}</pre>}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function TreeNode({ n, selected, onPick }) {
  return (
    <div className="tnode">
      <button className={`tlabel ${selected === n ? 'active' : ''} ${n.children.length ? '' : 'leaf'}`} onClick={() => onPick(n)}>
        {n.text}
      </button>
      {n.children.length > 0 && (
        <div className="tkids">
          {n.children.map((c) => (
            <TreeNode key={c.id} n={c} selected={selected} onPick={onPick} />
          ))}
        </div>
      )}
    </div>
  );
}

function prettySql(s) {
  return s.replace(/ (FROM|WHERE|JOIN|LEFT JOIN|CROSS JOIN|UNION|EXCEPT|INTERSECT|GROUP BY|ON) /g, '\n$1 ');
}
