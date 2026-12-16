// Chen-notation ER renderer (rectangles, ellipses, diamonds) driven by plain data.
// Shapes are sized to their measured labels, lines stop at shape borders, and the
// viewBox is fitted to the real bounding box of everything drawn, plus padding.
import { useLayoutEffect, useRef, useState, useEffect } from 'react';
import { BookKey } from 'lucide-react';

// What each Chen symbol means: shown on hover and in the legend.
const TIP = {
  entity: 'Entity (rectangle): a kind of thing we keep rows about.',
  weak: 'Weak entity (double rectangle): cannot be identified on its own, only through its owner.',
  rel: 'Relationship (diamond): how entities are connected.',
  identifying: 'Identifying relationship (double diamond): links a weak entity to its owner.',
  attr: 'Attribute (ellipse): a property of the entity.',
  key: 'Key attribute (underlined): unique for every row.',
  partial: 'Partial key (dashed underline): unique only within its owner.',
  multi: 'Multivalued attribute (double ellipse): can hold several values, becomes its own table.',
  derived: 'Derived attribute (dashed ellipse): computed from other data, usually not stored.',
  total: 'Total participation (double line): every row must take part.',
  card: 'Cardinality: how many on this side (1, N or M).',
};
const attrTip = (a) => [a.key && TIP.key, a.partial && TIP.partial, a.multi && TIP.multi, a.derived && TIP.derived].filter(Boolean).join(' ') || TIP.attr;

function Legend() {
  const item = (svg, label) => (
    <li>
      <svg viewBox="0 0 64 32" aria-hidden="true">
        {svg}
      </svg>
      <span>{label}</span>
    </li>
  );
  return (
    <ul className="er-legend">
      {item(<rect x="6" y="7" width="52" height="18" rx="2" className="er-shape lg-ent" />, 'Entity')}
      {item(
        <>
          <rect x="6" y="7" width="52" height="18" rx="2" className="er-shape lg-ent" />
          <rect x="10" y="10" width="44" height="12" rx="1" className="er-shape inner" />
        </>,
        'Weak entity'
      )}
      {item(<polygon points="32,3 58,16 32,29 6,16" className="er-shape lg-rel" />, 'Relationship')}
      {item(<ellipse cx="32" cy="16" rx="26" ry="11" className="er-shape lg-attr" />, 'Attribute')}
      {item(
        <>
          <ellipse cx="32" cy="16" rx="26" ry="11" className="er-shape lg-attr" />
          <line x1="20" y1="20" x2="44" y2="20" className="lg-u" />
        </>,
        'Key (underlined)'
      )}
      {item(
        <>
          <ellipse cx="32" cy="16" rx="26" ry="11" className="er-shape lg-attr" />
          <ellipse cx="32" cy="16" rx="22" ry="7" className="er-shape inner" />
        </>,
        'Multivalued'
      )}
      {item(<ellipse cx="32" cy="16" rx="26" ry="11" className="er-shape lg-attr dashed" />, 'Derived')}
      {item(
        <>
          <line x1="4" y1="13" x2="60" y2="13" className="er-line" />
          <line x1="4" y1="19" x2="60" y2="19" className="er-line" />
        </>,
        'Total participation'
      )}
    </ul>
  );
}

const EW = 120; // minimum entity width
const EH = 42;
const RW = 62; // minimum diamond half-width
const RH = 34; // diamond half-height
const ARY = 17; // attribute ellipse half-height
const PAD = 24;

// Rough text widths used before the real measurement lands.
const estimate = (s, px) => s.length * px * 0.58;

function layout(model, m) {
  const shapes = new Map();
  for (const e of model.entities) {
    const tw = m.ent[e.id] ?? estimate(e.name, 15.5);
    shapes.set(e.id, { kind: 'rect', x: e.x, y: e.y, hw: Math.max(EW, tw + 32) / 2, hh: EH / 2 });
  }
  for (const r of model.relationships || []) {
    const tw = m.rel[r.id] ?? estimate(r.name, 14);
    // text sits on the middle band; at y = ±8 the diamond is (1 - 8/RH) as wide as at its centre
    const hw = Math.max(RW, (tw / 2 + 10) / (1 - 8 / RH));
    shapes.set(r.id, { kind: 'diamond', x: r.x, y: r.y, hw, hh: RH });
  }
  for (const a of model.attributes || []) {
    const tw = m.attr[a.id] ?? estimate(a.name, 14);
    shapes.set(a.id, { kind: 'ellipse', x: a.x, y: a.y, hw: Math.max(40, tw / 2 + 18), hh: ARY });
  }
  return shapes;
}

// Point on a shape's border in the direction of (tx, ty).
function edge(s, tx, ty) {
  const dx = tx - s.x;
  const dy = ty - s.y;
  if (!dx && !dy) return [s.x, s.y];
  let k;
  if (s.kind === 'rect') k = Math.min(s.hw / Math.abs(dx || 1e-9), s.hh / Math.abs(dy || 1e-9));
  else if (s.kind === 'ellipse') k = 1 / Math.sqrt((dx / s.hw) ** 2 + (dy / s.hh) ** 2);
  else k = 1 / (Math.abs(dx) / s.hw + Math.abs(dy) / s.hh);
  return [s.x + dx * k, s.y + dy * k];
}

function offsetLine(x1, y1, x2, y2, d) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ox = (-dy / len) * d;
  const oy = (dx / len) * d;
  return [x1 + ox, y1 + oy, x2 + ox, y2 + oy];
}

const EMPTY = { attr: {}, ent: {}, rel: {} };

export default function ERDiagram({ model, highlight = [], dim = false }) {
  const [legend, setLegend] = useState(false);
  const hl = new Set(highlight);
  const cls = (id) => (hl.size ? (hl.has(id) ? 'er-hl' : dim ? 'er-dim' : '') : '');
  const contentRef = useRef(null);
  const [metrics, setMetrics] = useState(EMPTY);
  const [box, setBox] = useState(null);
  const [fontsTick, setFontsTick] = useState(0);

  // Re-measure once web fonts have loaded (Geist is wider than the fallback).
  useEffect(() => {
    let alive = true;
    document.fonts?.ready.then(() => alive && setFontsTick((t) => t + 1));
    return () => {
      alive = false;
    };
  }, []);
  useLayoutEffect(() => {
    setMetrics(EMPTY);
    setBox(null);
  }, [fontsTick, model]);

  // 1. measure every label (shapes grow to fit), 2. fit the viewBox to what was drawn.
  useLayoutEffect(() => {
    const root = contentRef.current;
    if (!root) return;
    const next = { attr: {}, ent: {}, rel: {} };
    root.querySelectorAll('text[data-kind]').forEach((t) => {
      next[t.dataset.kind][t.dataset.id] = t.getComputedTextLength();
    });
    const same = ['attr', 'ent', 'rel'].every((k) => Object.keys(next[k]).every((id) => Math.abs((metrics[k][id] ?? -1) - next[k][id]) < 0.5));
    if (!same) {
      setMetrics(next);
      return;
    }
    const b = root.getBBox();
    const fit = { x: Math.floor(b.x - PAD), y: Math.floor(b.y - PAD), w: Math.ceil(b.width + 2 * PAD), h: Math.ceil(b.height + 2 * PAD) };
    if (!box || fit.x !== box.x || fit.y !== box.y || fit.w !== box.w || fit.h !== box.h) setBox(fit);
  });

  const shapes = layout(model, metrics);
  const S = (id) => shapes.get(id) || { kind: 'rect', x: 0, y: 0, hw: 1, hh: 1 };
  const lines = [];
  const labels = [];

  // attribute → owner: from the ellipse border to the owner's border
  for (const a of model.attributes || []) {
    const sa = S(a.id);
    const so = S(a.of);
    const [x1, y1] = edge(sa, so.x, so.y);
    const [x2, y2] = edge(so, sa.x, sa.y);
    lines.push(<line key={`al-${a.id}`} x1={x1} y1={y1} x2={x2} y2={y2} className={`er-line ${cls(a.id)}`} />);
  }

  // relationship → entity: from the diamond border, through any bend points, to the entity border
  for (const r of model.relationships || []) {
    const sr = S(r.id);
    r.links.forEach((l, i) => {
      const se = S(l.to);
      const via = l.via ? [l.via] : [];
      const firstTarget = via[0] || [se.x, se.y];
      const lastFrom = via.length ? via[via.length - 1] : [sr.x, sr.y];
      const start = edge(sr, firstTarget[0], firstTarget[1]);
      const end = edge(se, lastFrom[0], lastFrom[1]);
      const pts = [start, ...via, end];
      const k = `rl-${r.id}-${i}`;
      const c = `er-line ${cls(r.id)}`;
      if (l.total) {
        for (let p = 0; p < pts.length - 1; p++) {
          const [a1, b1, a2, b2] = offsetLine(...pts[p], ...pts[p + 1], 2.5);
          const [c1, d1, c2, d2] = offsetLine(...pts[p], ...pts[p + 1], -2.5);
          lines.push(
            <line key={`${k}-a${p}`} x1={a1} y1={b1} x2={a2} y2={b2} className={c}>
              <title>{TIP.total}</title>
            </line>
          );
          lines.push(<line key={`${k}-b${p}`} x1={c1} y1={d1} x2={c2} y2={d2} className={c} />);
        }
      } else {
        lines.push(<polyline key={k} points={pts.map((p) => p.join(',')).join(' ')} className={c} fill="none" />);
      }
      // cardinality label just outside the entity, beside the line
      const prev = pts[pts.length - 2];
      const [bx, by] = end;
      const dx = prev[0] - bx;
      const dy = prev[1] - by;
      const len = Math.hypot(dx, dy) || 1;
      const lx = bx + (dx / len) * 16 + (-dy / len) * 11;
      const ly = by + (dy / len) * 16 + (dx / len) * 11;
      if (l.card) {
        labels.push(
          <text key={`${k}-c`} x={lx} y={ly + 5} className={`er-card ${cls(r.id)}`} textAnchor="middle">
            <title>{TIP.card}</title>
            {l.card}
          </text>
        );
      }
      if (l.role) {
        labels.push(
          <text key={`${k}-r`} x={(prev[0] + bx) / 2 - (dy / len) * 14} y={(prev[1] + by) / 2 + (dx / len) * 14} className="er-role" textAnchor="middle">
            {l.role}
          </text>
        );
      }
    });
  }

  // before the first fit, use the shapes' own extent
  let vb = box;
  if (!vb) {
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (const s of shapes.values()) {
      x0 = Math.min(x0, s.x - s.hw);
      y0 = Math.min(y0, s.y - s.hh);
      x1 = Math.max(x1, s.x + s.hw);
      y1 = Math.max(y1, s.y + s.hh);
    }
    vb = { x: x0 - PAD - 16, y: y0 - PAD - 16, w: x1 - x0 + 2 * PAD + 32, h: y1 - y0 + 2 * PAD + 32 };
  }

  return (
    <figure className="er-fig" style={{ maxWidth: `${Math.round(vb.w * 1.35)}px` }}>
      <button className={`quiet small-btn er-legend-btn ${legend ? 'is-on' : ''}`} onClick={() => setLegend((v) => !v)} aria-expanded={legend}>
        <BookKey className="btn-icon" aria-hidden="true" />
        Legend
      </button>
      {legend && <Legend />}
    <svg className="er" viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} role="img" aria-label="ER diagram">
      <g ref={contentRef}>
        <g>{lines}</g>
        {(model.relationships || []).map((r) => {
          const s = S(r.id);
          const pts = (dx, dy) => `${r.x},${r.y - s.hh - dy} ${r.x + s.hw + dx},${r.y} ${r.x},${r.y + s.hh + dy} ${r.x - s.hw - dx},${r.y}`;
          return (
            <g key={r.id} className={`er-rel ${cls(r.id)}`}>
              <title>{`${r.name}. ${r.identifying ? TIP.identifying : TIP.rel}`}</title>
              <polygon points={pts(0, 0)} className="er-shape" />
              {r.identifying && <polygon points={pts(-9, -5)} className="er-shape inner" />}
              <text x={r.x} y={r.y + 5} textAnchor="middle" className="er-text small" data-kind="rel" data-id={r.id}>
                {r.name}
              </text>
            </g>
          );
        })}
        {(model.attributes || []).map((a) => {
          const s = S(a.id);
          return (
            <g key={a.id} className={`er-attr ${cls(a.id)}`}>
              <title>{`${a.name}. ${attrTip(a)}`}</title>
              <ellipse cx={a.x} cy={a.y} rx={s.hw} ry={s.hh} className={`er-shape ${a.derived ? 'dashed' : ''}`} />
              {a.multi && <ellipse cx={a.x} cy={a.y} rx={s.hw - 4} ry={s.hh - 4} className="er-shape inner" />}
              <text x={a.x} y={a.y + 5} textAnchor="middle" className={`er-text small ${a.key ? 'u' : ''} ${a.partial ? 'du' : ''}`} data-kind="attr" data-id={a.id}>
                {a.name}
              </text>
            </g>
          );
        })}
        {model.entities.map((e) => {
          const s = S(e.id);
          return (
            <g key={e.id} className={`er-ent ${cls(e.id)}`}>
              <title>{`${e.name}. ${e.weak ? TIP.weak : TIP.entity}`}</title>
              <rect x={e.x - s.hw} y={e.y - s.hh} width={s.hw * 2} height={s.hh * 2} rx={3} className="er-shape" />
              {e.weak && <rect x={e.x - s.hw + 5} y={e.y - s.hh + 5} width={s.hw * 2 - 10} height={s.hh * 2 - 10} rx={2} className="er-shape inner" />}
              <text x={e.x} y={e.y + 6} textAnchor="middle" className="er-text bold" data-kind="ent" data-id={e.id}>
                {e.name}
              </text>
            </g>
          );
        })}
        <g>{labels}</g>
      </g>
    </svg>
    </figure>
  );
}

export function RelTables({ tables, fresh = [] }) {
  const f = new Set(fresh);
  return (
    <div className="rel-tables">
      {tables.map((t) => (
        <div key={t.name} className={`rel-card ${f.has(t.name) ? 'fresh' : ''}`}>
          <div className="rel-name">{t.name}</div>
          <div className="rel-cols">
            {t.cols.map((c) => (
              <span key={c.n} className={`rel-col ${c.pk ? 'pk' : ''} ${c.fk ? 'fk' : ''} ${c.isNew ? 'new' : ''}`} title={c.fk ? `foreign key → ${c.fk}` : ''}>
                {c.n}
                {c.fk && <sup>→{c.fk}</sup>}
              </span>
            ))}
          </div>
          {t.note && <div className="rel-note">{t.note}</div>}
        </div>
      ))}
    </div>
  );
}
