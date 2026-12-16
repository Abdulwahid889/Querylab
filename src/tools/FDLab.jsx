import { useState, useMemo, useRef, useLayoutEffect } from 'react';
import { KeyRound, Link2, Check, X } from 'lucide-react';

const Mark = ({ bad }) => (bad ? <X className="fd-mark bad" aria-label="violates" /> : <Check className="fd-mark ok" aria-label="ok" />);
import { parseAttrs, parseFDs, analyse, closure, synthesize3NF, decomposeBCNF, minimalCover, fmt } from './fd';

export const FD_PRESETS = [
  {
    label: 'Course enrollment (breaks 2NF)',
    attrs: 'student_id course_id student_name grade instructor office',
    fds: 'student_id -> student_name\nstudent_id, course_id -> grade\ncourse_id -> instructor\ninstructor -> office',
  },
  {
    label: 'Clinic visit log (breaks 2NF and 3NF)',
    attrs: 'patient_id doctor_id visit_date patient_name doctor_name ward ward_floor diagnosis',
    fds: 'patient_id -> patient_name\ndoctor_id -> doctor_name, ward\nward -> ward_floor\npatient_id, doctor_id, visit_date -> diagnosis',
  },
  { label: 'Letters: transitive chain', attrs: 'ABCDE', fds: 'AB -> C\nC -> D\nD -> E' },
  { label: 'Letters: 3NF but not BCNF', attrs: 'ABC', fds: 'AB -> C\nC -> B' },
  {
    label: 'Bike rental sheet (practice)',
    attrs: 'RiderID RiderName RiderPhone BikeNo Model HourlyRate MaxLoadKg StartDate ReturnDate',
    fds: 'RiderID, BikeNo, StartDate -> ReturnDate\nBikeNo -> Model\nModel -> HourlyRate, MaxLoadKg\nRiderID -> RiderName, RiderPhone',
  },
];

const NF_ORDER = ['1NF', '2NF', '3NF', 'BCNF'];

export default function FDLab({ preset = 0, compact = false }) {
  const [attrsText, setAttrsText] = useState(FD_PRESETS[preset].attrs);
  const [fdText, setFdText] = useState(FD_PRESETS[preset].fds);
  const [xText, setXText] = useState('');

  const attrs = useMemo(() => parseAttrs(attrsText), [attrsText]);
  const { fds, errors } = useMemo(() => parseFDs(fdText, attrs), [fdText, attrs]);
  const valid = attrs.length > 0 && attrs.length <= 20 && errors.length === 0;
  const an = useMemo(() => (valid ? analyse(attrs, fds) : null), [valid, attrs, fds]);
  const X = useMemo(() => parseAttrs(xText).filter((a) => attrs.includes(a)), [xText, attrs]);
  const cl = useMemo(() => (valid && X.length ? closure(X, fds) : null), [valid, X, fds]);
  const syn = useMemo(() => (valid ? synthesize3NF(attrs, fds) : null), [valid, attrs, fds]);
  const bc = useMemo(() => (valid ? decomposeBCNF(attrs, fds) : null), [valid, attrs, fds]);
  const cover = useMemo(() => (valid ? minimalCover(fds) : []), [valid, fds]);

  return (
    <div className="fdlab">
      {!compact && (
        <div className="viz-controls">
          <label className="field">
            Preset
            <select
              value=""
              onChange={(e) => {
                const p = FD_PRESETS[Number(e.target.value)];
                if (p) {
                  setAttrsText(p.attrs);
                  setFdText(p.fds);
                  setXText('');
                }
              }}
            >
              <option value="">Load a preset…</option>
              {FD_PRESETS.map((p, i) => (
                <option key={i} value={i}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
      <div className="fd-inputs">
        <label className="field grow">
          Attributes of R (space separated, or letters like ABCD)
          <input value={attrsText} onChange={(e) => setAttrsText(e.target.value)} spellCheck={false} />
        </label>
        <label className="field grow">
          Functional dependencies (one per line: X -&gt; Y)
          <textarea rows={5} value={fdText} onChange={(e) => setFdText(e.target.value)} spellCheck={false} />
        </label>
      </div>
      {errors.length > 0 && (
        <div className="error-box">
          {errors.map((e, i) => (
            <div key={i}>{e}</div>
          ))}
        </div>
      )}
      {an && (
        <div className="fd-grid">
          <div className="card span2 nf-card">
            <NfLadder nf={an.nf} />
            <div className="nf-side">
              <div className="nf-now">
                Highest normal form: <b>{an.nf}</b>
              </div>
              <div className="muted small">Assuming atomic values, so 1NF holds.</div>
            </div>
          </div>
          <div className="card span2">
            <h4>Dependencies, drawn</h4>
            <FdArrows attrs={attrs} rows={an.rows} keys={an.keys} />
          </div>
          <div className="card">
            <h4>Candidate keys</h4>
            <div className="keys">
              {an.keys.map((k, i) => (
                <span key={i} className="key-pill">
                  {fmt(k)}
                </span>
              ))}
            </div>
            <div className="muted small" style={{ marginTop: 8 }}>
              Prime attributes: {an.prime.join(', ') || 'none'}
            </div>
          </div>
          <div className="card">
            <h4>Attribute closure X⁺</h4>
            <input placeholder={`Type attributes, e.g. ${attrs.slice(0, 2).join(' ')}`} value={xText} onChange={(e) => setXText(e.target.value)} spellCheck={false} />
            {cl && (
              <div className="closure-steps">
                <div>
                  Start: {'{'}
                  {fmt(X)}
                  {'}'}
                </div>
                {cl.steps.map((s, i) => (
                  <div key={i}>
                    use {fmt(s.fd.lhs)} → {fmt(s.fd.rhs)}: add <b>{fmt(s.add)}</b>
                  </div>
                ))}
                <div className="closure-final">
                  {fmt(X)}⁺ = {'{'}
                  {fmt(cl.result)}
                  {'}'} {cl.result.length === attrs.length ? <b className="fd-yes">superkey</b> : <b className="fd-no">not a superkey</b>}
                </div>
              </div>
            )}
          </div>
          <div className="card span2">
            <h4>Every dependency, checked</h4>
            <table className="fd-table">
              <thead>
                <tr>
                  <th>FD</th>
                  <th>2NF</th>
                  <th>3NF</th>
                  <th>BCNF</th>
                  <th>Why</th>
                </tr>
              </thead>
              <tbody>
                {an.rows.map((r, i) => (
                  <tr key={i}>
                    <td className="mono">
                      {fmt(r.fd.lhs)} → {r.fd.rhs[0]}
                    </td>
                    <td>
                      <Mark bad={r.violates2NF} />
                    </td>
                    <td>
                      <Mark bad={r.violates3NF} />
                    </td>
                    <td>
                      <Mark bad={r.violatesBCNF} />
                    </td>
                    <td className="small">{r.why}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="card">
            <h4>3NF synthesis</h4>
            <div className="muted small">Minimal cover: {cover.map((f) => `${fmt(f.lhs)}→${f.rhs[0]}`).join(',  ')}</div>
            <Relations rels={syn.relations} prefix="R" />
            <div className="muted small">Lossless and keeps every dependency.</div>
          </div>
          <div className="card">
            <h4>BCNF decomposition</h4>
            {bc.steps.map((s, i) => (
              <div key={i} className="small">
                Split ({fmt(s.R)}) on {fmt(s.fd.lhs)}→{fmt(s.fd.rhs)} into ({fmt(s.R1)}) + ({fmt(s.R2)})
              </div>
            ))}
            {bc.steps.length === 0 && <div className="small">Already in BCNF. Nothing to split.</div>}
            <Relations rels={bc.relations} prefix="S" />
            <div className="muted small">Always lossless, but some FDs may no longer be checkable inside one table.</div>
          </div>
        </div>
      )}
    </div>
  );
}

// 1NF → BCNF as a staircase: every step reached is filled, the top one reached is labelled.
function NfLadder({ nf }) {
  const top = NF_ORDER.indexOf(nf);
  return (
    <ol className="nf-ladder" aria-label={`Highest normal form: ${nf}`}>
      {NF_ORDER.map((n, i) => (
        <li key={n} className={`${i <= top ? 'on' : ''} ${i === top ? 'top' : ''}`} style={{ '--h': `${34 + i * 22}px` }}>
          <span className="nf-bar" />
          <span className="nf-name">{n}</span>
        </li>
      ))}
    </ol>
  );
}

// Each FD as an arrow from its left side to its right side, over a row of attribute chips.
// Green arrows are fine; amber ones break a normal form (the table below says which and why).
const CHW = 7.4;
function FdArrows({ attrs, rows, keys }) {
  const key = new Set(keys[0] || []);
  const widths = attrs.map((a) => Math.max(44, a.length * CHW + 20));
  const gap = 12;
  const xs = [];
  let x = 0;
  widths.forEach((w) => {
    xs.push(x + w / 2);
    x += w + gap;
  });
  const W = x - gap;
  const lane = 18;
  const top = 12;
  const chipY = top + rows.length * lane + 14;
  const chipH = 28;
  const H = chipY + chipH + 4;
  const ix = (a) => attrs.indexOf(a);
  return (
    <div className="fd-arrows">
      <svg viewBox={`-4 0 ${W + 8} ${H}`} style={{ maxWidth: `${Math.round(W + 8)}px` }} role="img" aria-label="Functional dependencies as arrows">
        <defs>
          <marker id="fd-ok" viewBox="0 0 8 8" refX="4" refY="7" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
            <path d="M0,0 L4,8 L8,0 z" className="fd-head ok" />
          </marker>
          <marker id="fd-bad" viewBox="0 0 8 8" refX="4" refY="7" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
            <path d="M0,0 L4,8 L8,0 z" className="fd-head bad" />
          </marker>
        </defs>
        {rows.map((r, i) => {
          const y = top + i * lane;
          const lx = r.fd.lhs.map((a) => xs[ix(a)]);
          const rx = xs[ix(r.fd.rhs[0])];
          const bad = r.violates2NF || r.violates3NF || r.violatesBCNF;
          const from = (Math.min(...lx) + Math.max(...lx)) / 2;
          const off = (i % 3) * 4 - 4; // keep stubs that share a chip apart
          return (
            <g key={i} className={`fd-arrow ${bad ? 'bad' : 'ok'}`}>
              <title>{`${r.fd.lhs.join(', ')} → ${r.fd.rhs[0]}${bad ? `: ${r.why}` : ''}`}</title>
              {lx.map((cx, j) => (
                <path key={j} d={`M${cx + off},${chipY} V${y}`} />
              ))}
              {lx.length > 1 && <path d={`M${Math.min(...lx) + off},${y} H${Math.max(...lx) + off}`} />}
              <path d={`M${from + off},${y} H${rx - off} V${chipY - 2}`} markerEnd={`url(#fd-${bad ? 'bad' : 'ok'})`} />
            </g>
          );
        })}
        {attrs.map((a, i) => (
          <g key={a} className={`fd-chip ${key.has(a) ? 'key' : ''}`} transform={`translate(${xs[i] - widths[i] / 2},${chipY})`}>
            <rect width={widths[i]} height={chipH} rx="5" />
            <text x={widths[i] / 2} y="18.5">
              {a}
            </text>
          </g>
        ))}
      </svg>
      <div className="fd-key">
        <span className="ok">fine</span>
        <span className="bad">breaks a normal form (hover an arrow for why)</span>
        <span className="key">part of the candidate key</span>
      </div>
    </div>
  );
}

// Decomposed tables as cards; a line joins a foreign key to the table it points at.
function Relations({ rels, prefix = 'R' }) {
  const box = useRef(null);
  const [links, setLinks] = useState([]);
  const named = rels.map((r, i) => ({ ...r, name: `${prefix}${i + 1}`, key: r.keys?.[0] || [] }));
  // r has a foreign key to t when t's whole key sits inside r (and r is not t)
  const fks = [];
  named.forEach((r, i) =>
    named.forEach((t, j) => {
      if (i !== j && t.key.length && t.key.every((a) => r.attrs.includes(a)) && !(r.key.length === t.key.length && t.key.every((a) => r.key.includes(a)))) fks.push({ from: i, to: j, attrs: t.key });
    })
  );
  const fkAttr = (i, a) => fks.find((f) => f.from === i && f.attrs.includes(a));
  useLayoutEffect(() => {
    const root = box.current;
    if (!root) return undefined;
    const draw = () => {
      const r0 = root.getBoundingClientRect();
      setLinks(
        fks.map((f, k) => {
          const a = root.querySelector(`[data-rel="${f.from}"] [data-attr="${f.attrs[0]}"]`)?.getBoundingClientRect();
          const b = root.querySelector(`[data-rel="${f.to}"] .rcard-head`)?.getBoundingClientRect();
          if (!a || !b) return null;
          const p = { x: a.right - r0.left, y: a.top + a.height / 2 - r0.top };
          const q = { x: b.left - r0.left, y: b.top + b.height / 2 - r0.top };
          const back = q.x < p.x; // target sits to the left or below: loop around
          const d = back
            ? `M${p.x},${p.y} h10 V${(p.y + q.y) / 2} H${b.left - r0.left + b.width / 2} V${b.top - r0.top}`
            : `M${p.x},${p.y} C${p.x + 30},${p.y} ${q.x - 30},${q.y} ${q.x},${q.y}`;
          return { k, d };
        }).filter(Boolean)
      );
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(root);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rels]);
  return (
    <div className="rels" ref={box}>
      <svg className="rel-links" aria-hidden="true">
        {links.map((l) => (
          <path key={l.k} d={l.d} />
        ))}
      </svg>
      {named.map((r, i) => (
        <div key={i} className="rcard" data-rel={i}>
          <div className="rcard-head">{r.name}</div>
          <ul>
            {r.attrs.map((a) => {
              const pk = r.key.includes(a);
              const fk = fkAttr(i, a);
              return (
                <li key={a} data-attr={a} className={pk ? 'pk' : undefined}>
                  <span>{a}</span>
                  {pk && <KeyRound className="rc-icon pk" aria-label="primary key" />}
                  {fk && (
                    <span className="rc-fk" title={`foreign key to ${named[fk.to].name}`}>
                      <Link2 className="rc-icon" aria-hidden="true" />
                      {named[fk.to].name}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
