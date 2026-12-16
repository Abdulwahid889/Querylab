import { useState, useMemo } from 'react';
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
            <div className="nf-meter">
              {NF_ORDER.map((n) => (
                <span key={n} className={`nf ${NF_ORDER.indexOf(n) <= NF_ORDER.indexOf(an.nf) ? 'on' : ''}`}>
                  {n}
                </span>
              ))}
            </div>
            <div className="small">
              Highest normal form: <b>{an.nf}</b> (assuming atomic values, so 1NF holds)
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
                  {'}'} {cl.result.length === attrs.length ? '✓ superkey' : '✗ not a superkey'}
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
                    <td>{r.violates2NF ? '✗' : '✓'}</td>
                    <td>{r.violates3NF ? '✗' : '✓'}</td>
                    <td>{r.violatesBCNF ? '✗' : '✓'}</td>
                    <td className="small">{r.why}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="card">
            <h4>3NF synthesis</h4>
            <div className="muted small">Minimal cover: {cover.map((f) => `${fmt(f.lhs)}→${f.rhs[0]}`).join(',  ')}</div>
            <Relations rels={syn.relations} />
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
            <Relations rels={bc.relations} />
            <div className="muted small">Always lossless, but some FDs may no longer be checkable inside one table.</div>
          </div>
        </div>
      )}
    </div>
  );
}

function Relations({ rels }) {
  return (
    <div className="rels">
      {rels.map((r, i) => {
        const key = r.keys?.[0] || [];
        return (
          <div key={i} className="rel">
            R{i + 1}(
            {r.attrs.map((a, j) => (
              <span key={a}>
                <span className={key.includes(a) ? 'pk' : ''}>{a}</span>
                {j < r.attrs.length - 1 ? ', ' : ''}
              </span>
            ))}
            )
          </div>
        );
      })}
    </div>
  );
}
