// Tiny Chen-notation ER renderer (rectangles, ellipses, diamonds) driven by plain data.

const EW = 120;
const EH = 42;
const RW = 62;
const RH = 34;

function centerOf(model, id) {
  const e = model.entities.find((x) => x.id === id);
  if (e) return [e.x, e.y];
  const r = (model.relationships || []).find((x) => x.id === id);
  if (r) return [r.x, r.y];
  const a = (model.attributes || []).find((x) => x.id === id);
  if (a) return [a.x, a.y];
  return [0, 0];
}

function offsetLine(x1, y1, x2, y2, d) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ox = (-dy / len) * d;
  const oy = (dx / len) * d;
  return [x1 + ox, y1 + oy, x2 + ox, y2 + oy];
}

// Point where a segment from (x1,y1) toward the box center (cx,cy) hits the box edge.
function boxEdge(cx, cy, x1, y1, w, h) {
  const dx = x1 - cx;
  const dy = y1 - cy;
  if (dx === 0 && dy === 0) return [cx, cy];
  const sx = w / 2 / Math.abs(dx || 1e-9);
  const sy = h / 2 / Math.abs(dy || 1e-9);
  const s = Math.min(sx, sy);
  return [cx + dx * s, cy + dy * s];
}

export default function ERDiagram({ model, width = 960, height = 560, highlight = [], dim = false }) {
  const hl = new Set(highlight);
  const cls = (id) => (hl.size ? (hl.has(id) ? 'er-hl' : dim ? 'er-dim' : '') : '');
  const lines = [];
  const labels = [];

  for (const a of model.attributes || []) {
    const [x2, y2] = centerOf(model, a.of);
    lines.push(<line key={`al-${a.id}`} x1={a.x} y1={a.y} x2={x2} y2={y2} className={`er-line ${cls(a.id)}`} />);
  }
  for (const r of model.relationships || []) {
    r.links.forEach((l, i) => {
      const [ex, ey] = centerOf(model, l.to);
      const pts = [[r.x, r.y], ...(l.via ? [l.via] : []), [ex, ey]];
      const k = `rl-${r.id}-${i}`;
      const c = `er-line ${cls(r.id)}`;
      if (l.total) {
        for (let p = 0; p < pts.length - 1; p++) {
          const [a1, b1, a2, b2] = offsetLine(...pts[p], ...pts[p + 1], 2.5);
          const [c1, d1, c2, d2] = offsetLine(...pts[p], ...pts[p + 1], -2.5);
          lines.push(<line key={`${k}-a${p}`} x1={a1} y1={b1} x2={a2} y2={b2} className={c} />);
          lines.push(<line key={`${k}-b${p}`} x1={c1} y1={d1} x2={c2} y2={d2} className={c} />);
        }
      } else {
        lines.push(<polyline key={k} points={pts.map((p) => p.join(',')).join(' ')} className={c} fill="none" />);
      }
      // cardinality label close to the entity
      const prev = pts[pts.length - 2];
      const [bx, by] = boxEdge(ex, ey, prev[0], prev[1], EW + 4, EH + 4);
      const dx = prev[0] - bx;
      const dy = prev[1] - by;
      const len = Math.hypot(dx, dy) || 1;
      const lx = bx + (dx / len) * 16 + (-dy / len) * 10;
      const ly = by + (dy / len) * 16 + (dx / len) * 10;
      if (l.card) {
        labels.push(
          <text key={`${k}-c`} x={lx} y={ly + 4} className={`er-card ${cls(r.id)}`} textAnchor="middle">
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

  return (
    <svg className="er" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="ER diagram">
      <g>{lines}</g>
      {(model.relationships || []).map((r) => {
        const pts = (dx, dy) => `${r.x},${r.y - RH - dy} ${r.x + RW + dx},${r.y} ${r.x},${r.y + RH + dy} ${r.x - RW - dx},${r.y}`;
        return (
          <g key={r.id} className={`er-rel ${cls(r.id)}`}>
            <polygon points={pts(0, 0)} className="er-shape" />
            {r.identifying && <polygon points={pts(-8, -5)} className="er-shape inner" />}
            <text x={r.x} y={r.y + 4} textAnchor="middle" className="er-text small">
              {r.name}
            </text>
          </g>
        );
      })}
      {(model.attributes || []).map((a) => {
        const rx = Math.max(38, a.name.length * 4.3 + 16);
        return (
          <g key={a.id} className={`er-attr ${cls(a.id)}`}>
            <ellipse cx={a.x} cy={a.y} rx={rx} ry={17} className={`er-shape ${a.derived ? 'dashed' : ''}`} />
            {a.multi && <ellipse cx={a.x} cy={a.y} rx={rx - 4} ry={13} className="er-shape inner" />}
            <text x={a.x} y={a.y + 4} textAnchor="middle" className={`er-text small ${a.key ? 'u' : ''} ${a.partial ? 'du' : ''}`}>
              {a.name}
            </text>
          </g>
        );
      })}
      {model.entities.map((e) => (
        <g key={e.id} className={`er-ent ${cls(e.id)}`}>
          <rect x={e.x - EW / 2} y={e.y - EH / 2} width={EW} height={EH} rx={3} className="er-shape" />
          {e.weak && <rect x={e.x - EW / 2 + 5} y={e.y - EH / 2 + 5} width={EW - 10} height={EH - 10} rx={2} className="er-shape inner" />}
          <text x={e.x} y={e.y + 5} textAnchor="middle" className="er-text bold">
            {e.name}
          </text>
        </g>
      ))}
      <g>{labels}</g>
    </svg>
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
