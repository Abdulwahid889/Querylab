// Relational algebra: parser + translator to SQLite.
// Supports σ π ρ γ × ⋈ ⟕ ⟖ ⟗ ∪ ∩ − ÷ and assignments (T ← expr).
// Every node evaluates to a SET (SELECT DISTINCT) with uniquely named columns.

const UNARY = {
  'σ': 'select', select: 'select', sigma: 'select',
  'π': 'project', project: 'project', pi: 'project',
  'ρ': 'rename', rename: 'rename', rho: 'rename',
  'γ': 'group', gamma: 'group', group: 'group',
};
const SETOPS = {
  '∪': 'union', union: 'union',
  '∩': 'intersect', intersect: 'intersect',
  '−': 'minus', '-': 'minus', minus: 'minus', except: 'minus',
};
const JOINOPS = {
  '⋈': 'join', join: 'join', natjoin: 'join',
  '×': 'cross', cross: 'cross', '⨯': 'cross',
  '÷': 'divide', '/': 'divide', divide: 'divide',
  '⟕': 'left', leftjoin: 'left',
  '⟖': 'right', rightjoin: 'right',
  '⟗': 'full', fulljoin: 'full',
};
const SYMBOL_CHARS = 'σπργ∪∩−×⨯⋈÷⟕⟖⟗-/()';

export const OP_SYMBOL = {
  select: 'σ', project: 'π', rename: 'ρ', group: 'γ', union: '∪', intersect: '∩', minus: '−',
  join: '⋈', cross: '×', divide: '÷', left: '⟕', right: '⟖', full: '⟗',
};

class Parser {
  constructor(src) {
    this.s = src;
    this.i = 0;
  }
  err(msg) {
    const e = new Error(`${msg} (at position ${this.i + 1}: "${this.s.slice(this.i, this.i + 15)}")`);
    throw e;
  }
  ws() {
    while (this.i < this.s.length && /\s/.test(this.s[this.i])) this.i++;
  }
  peekWord() {
    this.ws();
    const m = this.s.slice(this.i).match(/^[A-Za-z_][\w]*/);
    return m ? m[0] : null;
  }
  peekChar() {
    this.ws();
    return this.s[this.i];
  }
  // Read [ ... ], { ... } or _{ ... } parameter text.
  param(required) {
    this.ws();
    let open = this.s[this.i];
    if (open === '_') {
      this.i++;
      open = this.s[this.i];
    }
    if (open !== '[' && open !== '{') {
      if (required) this.err('Expected [ ... ] right after the operator');
      return null;
    }
    const close = open === '[' ? ']' : '}';
    let depth = 0;
    let quote = null;
    const start = this.i + 1;
    for (; this.i < this.s.length; this.i++) {
      const ch = this.s[this.i];
      if (quote) {
        if (ch === quote) quote = null;
        continue;
      }
      if (ch === "'" || ch === '"') quote = ch;
      else if (ch === open) depth++;
      else if (ch === close) {
        depth--;
        if (depth === 0) {
          const text = this.s.slice(start, this.i);
          this.i++;
          return text.trim();
        }
      }
    }
    this.err(`Missing ${close}`);
  }
  expect(ch) {
    this.ws();
    if (this.s[this.i] !== ch) this.err(`Expected "${ch}"`);
    this.i++;
  }
  parseExpr() {
    let left = this.parseJoin();
    for (;;) {
      const op = this.matchOp(SETOPS);
      if (!op) return left;
      const right = this.parseJoin();
      left = { op, left, right };
    }
  }
  parseJoin() {
    let left = this.parseUnary();
    for (;;) {
      const op = this.matchOp(JOINOPS);
      if (!op) return left;
      let cond = null;
      if (op === 'join' || op === 'left' || op === 'right' || op === 'full') cond = this.param(false);
      const right = this.parseUnary();
      left = { op, left, right, cond };
    }
  }
  matchOp(table) {
    this.ws();
    const ch = this.s[this.i];
    if (ch && table[ch]) {
      this.i++;
      return table[ch];
    }
    const w = this.peekWord();
    if (w && table[w.toLowerCase()]) {
      this.i += w.length;
      return table[w.toLowerCase()];
    }
    return null;
  }
  parseUnary() {
    this.ws();
    const ch = this.s[this.i];
    let op = null;
    if (ch && UNARY[ch]) {
      op = UNARY[ch];
      this.i++;
    } else {
      const w = this.peekWord();
      const after = w ? this.s.slice(this.i + w.length).trimStart()[0] : null;
      if (w && UNARY[w.toLowerCase()] && (after === '[' || after === '{' || after === '_')) {
        op = UNARY[w.toLowerCase()];
        this.i += w.length;
      }
    }
    if (op) {
      const param = this.param(true);
      this.expect('(');
      const child = this.parseExpr();
      this.expect(')');
      return { op, param, child };
    }
    if (ch === '(') {
      this.i++;
      const e = this.parseExpr();
      this.expect(')');
      return e;
    }
    const w = this.peekWord();
    if (!w) this.err('Expected a relation name, an operator, or "("');
    this.i += w.length;
    return { op: 'rel', name: w };
  }
  done() {
    this.ws();
    if (this.i < this.s.length) this.err('Unexpected text');
  }
}

// Split program into statements: newlines at bracket depth 0, or ';'.
export function splitStatements(src) {
  const lines = [];
  let depth = 0;
  let cur = '';
  let quote = null;
  const text = src.replace(/--[^\n]*/g, '');
  for (const ch of text) {
    if (quote) {
      cur += ch;
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"') quote = ch;
    if ('([{'.includes(ch)) depth++;
    if (')]}'.includes(ch)) depth--;
    if ((ch === '\n' || ch === ';') && depth <= 0) {
      if (cur.trim()) lines.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  if (cur.trim()) lines.push(cur.trim());
  return lines;
}

export function parseProgram(src) {
  const stmts = splitStatements(src);
  if (!stmts.length) throw new Error('Type a relational algebra expression first.');
  return stmts.map((st) => {
    const m = st.match(/^([A-Za-z_]\w*)\s*(?:←|<-|:=)\s*([\s\S]+)$/);
    const name = m ? m[1] : null;
    const body = m ? m[2] : st;
    const p = new Parser(body);
    const tree = p.parseExpr();
    p.done();
    return { name, tree, text: st };
  });
}

// ---------- translation ----------

const q = (n) => `"${String(n).replace(/"/g, '""')}"`;

function fixOps(cond) {
  return cond
    .replace(/∧/g, ' AND ')
    .replace(/∨/g, ' OR ')
    .replace(/¬/g, ' NOT ')
    .replace(/≠/g, '<>')
    .replace(/≥/g, '>=')
    .replace(/≤/g, '<=')
    .replace(/(^|[^<>!=])=\s*=/g, '$1=');
}

// Rewrite "A.b" references so they work against our aliased subqueries.
function rewriteRefs(cond, sides) {
  cond = fixOps(cond);
  let out = '';
  let i = 0;
  while (i < cond.length) {
    const ch = cond[i];
    if (ch === "'" || ch === '"') {
      const end = cond.indexOf(ch, i + 1);
      const stop = end === -1 ? cond.length : end + 1;
      out += cond.slice(i, stop);
      i = stop;
      continue;
    }
    const m = cond.slice(i).match(/^([A-Za-z_]\w*)\.([A-Za-z_]\w*)/);
    if (m && (i === 0 || !/[\w.]/.test(cond[i - 1]))) {
      const [all, A, b] = m;
      let rep = null;
      for (const s of sides) {
        if (s.alias.toLowerCase() === A.toLowerCase() && s.cols.some((c) => c.toLowerCase() === b.toLowerCase())) {
          rep = `${q(s.alias)}.${q(s.cols.find((c) => c.toLowerCase() === b.toLowerCase()))}`;
          break;
        }
      }
      if (!rep) {
        for (const s of sides) {
          const hit = s.cols.find((c) => c.toLowerCase() === `${A}.${b}`.toLowerCase());
          if (hit) {
            rep = `${q(s.alias)}.${q(hit)}`;
            break;
          }
        }
      }
      // A.b where A is a relation label inside a side but column is unqualified there
      if (!rep) {
        for (const s of sides) {
          if ((s.labels || []).some((l) => l.toLowerCase() === A.toLowerCase())) {
            const hit = s.cols.find((c) => c.toLowerCase() === b.toLowerCase());
            if (hit) {
              rep = `${q(s.alias)}.${q(hit)}`;
              break;
            }
          }
        }
      }
      out += rep || all;
      i += all.length;
      continue;
    }
    const w = cond.slice(i).match(/^[A-Za-z_]\w*/);
    if (w && (i === 0 || !/[\w.]/.test(cond[i - 1]))) {
      out += w[0];
      i += w[0].length;
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}

export function translate(db, program) {
  const env = {}; // name -> { sql, cols, label }
  const nodes = [];
  const tables = new Set(
    (db.exec("SELECT name FROM sqlite_master WHERE type IN ('table','view')")[0]?.values || []).map((r) => r[0].toLowerCase())
  );
  const colsOf = (sql) => {
    const st = db.prepare(`SELECT * FROM (${sql}) LIMIT 0`);
    try {
      return st.getColumnNames();
    } finally {
      st.free();
    }
  };

  let uid = 0;
  const walk = (n) => {
    const out = build(n);
    out.id = uid++;
    out.node = n;
    nodes.push(out);
    n.result = out;
    return out;
  };

  const build = (n) => {
    switch (n.op) {
      case 'rel': {
        if (env[n.name]) {
          const e = env[n.name];
          return { sql: e.sql, cols: e.cols, label: n.name, labels: [n.name], text: n.name, children: [] };
        }
        if (!tables.has(n.name.toLowerCase())) throw new Error(`Unknown relation "${n.name}". Check the schema list, or assign it first with ${n.name} ← ...`);
        const sql = `SELECT DISTINCT * FROM ${q(n.name)}`;
        return { sql, cols: colsOf(sql), label: n.name, labels: [n.name], text: n.name, children: [] };
      }
      case 'select': {
        const c = walk(n.child);
        const alias = c.label || 'R';
        const cond = rewriteRefs(n.param, [{ alias, cols: c.cols, labels: c.labels }]);
        const sql = `SELECT DISTINCT * FROM (${c.sql}) AS ${q(alias)} WHERE ${cond}`;
        return { sql, cols: colsOf(sql), label: c.label, labels: c.labels, text: `σ[${n.param}]`, children: [c] };
      }
      case 'project': {
        const c = walk(n.child);
        const alias = c.label || 'R';
        const items = splitList(n.param);
        const sel = items.map((it) => {
          const asM = it.match(/^(.*?)\s+(?:as|→|->)\s+([A-Za-z_]\w*)$/i);
          const expr = asM ? asM[1] : it;
          let name = asM ? asM[2] : expr.trim();
          const ref = rewriteRefs(expr, [{ alias, cols: c.cols, labels: c.labels }]);
          // Output name: keep a qualified name only if the short one would clash.
          if (!asM && /^[A-Za-z_]\w*\.[A-Za-z_]\w*$/.test(name)) {
            const short = name.split('.')[1];
            const clash = items.filter((x) => x.split('.').pop().trim().toLowerCase() === short.toLowerCase()).length > 1;
            name = clash ? name : short;
          }
          if (!asM && c.cols.some((col) => col.toLowerCase() === name.toLowerCase())) name = c.cols.find((col) => col.toLowerCase() === name.toLowerCase());
          return `${ref} AS ${q(name)}`;
        });
        const sql = `SELECT DISTINCT ${sel.join(', ')} FROM (${c.sql}) AS ${q(alias)}`;
        return { sql, cols: colsOf(sql), label: c.label, labels: c.labels, text: `π[${n.param}]`, children: [c] };
      }
      case 'rename': {
        const c = walk(n.child);
        const m = n.param.match(/^\s*([A-Za-z_]\w*)?\s*(?:\(([^)]*)\))?\s*$/);
        if (!m) throw new Error(`ρ expects ρ[NewName](R) or ρ[NewName(a, b, ...)](R). Got "${n.param}".`);
        const [, newName, attrList] = m;
        let sql = c.sql;
        if (attrList) {
          const attrs = attrList.split(',').map((s) => s.trim()).filter(Boolean);
          if (attrs.length !== c.cols.length) throw new Error(`ρ gives ${attrs.length} new attribute names but the relation has ${c.cols.length} columns (${c.cols.join(', ')}).`);
          sql = `SELECT ${c.cols.map((col, i) => `${q('R')}.${q(col)} AS ${q(attrs[i])}`).join(', ')} FROM (${c.sql}) AS ${q('R')}`;
        }
        const label = newName || c.label;
        return { sql, cols: colsOf(sql), label, labels: [label], text: `ρ[${n.param}]`, children: [c] };
      }
      case 'group': {
        const c = walk(n.child);
        const alias = c.label || 'R';
        const [gPart, aPart] = n.param.includes(';') ? n.param.split(';') : ['', n.param];
        const groups = splitList(gPart);
        const aggs = splitList(aPart);
        if (!aggs.length) throw new Error('γ needs at least one aggregate, like γ[dept_id; COUNT(*) AS n](employee).');
        const side = [{ alias, cols: c.cols, labels: c.labels }];
        const sel = [
          ...groups.map((g) => `${rewriteRefs(g, side)} AS ${q(g.split('.').pop().trim())}`),
          ...aggs.map((a, i) => {
            const m = a.match(/^(.*?)\s+(?:as|→|->)\s+([A-Za-z_]\w*)$/i);
            const expr = m ? m[1] : a;
            const name = m ? m[2] : expr.replace(/\s+/g, '').replace(/[^\w]+/g, '_').replace(/_+$/, '') || `agg${i + 1}`;
            return `${rewriteRefs(expr, side)} AS ${q(name)}`;
          }),
        ];
        const sql = `SELECT ${sel.join(', ')} FROM (${c.sql}) AS ${q(alias)}${groups.length ? ` GROUP BY ${groups.map((g) => rewriteRefs(g, side)).join(', ')}` : ''}`;
        return { sql, cols: colsOf(sql), label: c.label, labels: c.labels, text: `γ[${n.param}]`, children: [c] };
      }
      case 'union':
      case 'intersect':
      case 'minus': {
        const l = walk(n.left);
        const r = walk(n.right);
        if (l.cols.length !== r.cols.length) {
          throw new Error(`${OP_SYMBOL[n.op]} needs union-compatible relations (same number of columns). Left has (${l.cols.join(', ')}), right has (${r.cols.join(', ')}). Use π first.`);
        }
        const kw = { union: 'UNION', intersect: 'INTERSECT', minus: 'EXCEPT' }[n.op];
        const sql = `SELECT * FROM (${l.sql}) ${kw} SELECT * FROM (${r.sql})`;
        return { sql, cols: colsOf(sql), label: null, labels: [], text: OP_SYMBOL[n.op], children: [l, r] };
      }
      case 'cross':
      case 'join':
      case 'left':
      case 'right':
      case 'full': {
        const l = walk(n.left);
        const r = walk(n.right);
        let la = l.label || 'L';
        let ra = r.label || 'R';
        if (la.toLowerCase() === ra.toLowerCase()) ra = `${ra}_2`;
        const lower = (a) => a.map((x) => x.toLowerCase());
        const common = l.cols.filter((c) => lower(r.cols).includes(c.toLowerCase()));
        const natural = n.op !== 'cross' && !n.cond;
        const joinKw = { cross: 'CROSS JOIN', join: 'JOIN', left: 'LEFT JOIN', right: 'RIGHT JOIN', full: 'FULL OUTER JOIN' }[n.op];
        let on = '';
        let sel;
        if (natural) {
          if (common.length) on = ` ON ${common.map((c) => `${q(la)}.${q(c)} = ${q(ra)}.${q(r.cols.find((x) => x.toLowerCase() === c.toLowerCase()))}`).join(' AND ')}`;
          else if (n.op === 'join') on = ' ON 1';
          else on = ' ON 1';
          const keepCommon = common.map((c) =>
            n.op === 'right' ? `${q(ra)}.${q(c)} AS ${q(c)}` : n.op === 'full' ? `COALESCE(${q(la)}.${q(c)}, ${q(ra)}.${q(c)}) AS ${q(c)}` : `${q(la)}.${q(c)} AS ${q(c)}`
          );
          sel = [
            ...keepCommon,
            ...l.cols.filter((c) => !common.includes(c)).map((c) => `${q(la)}.${q(c)} AS ${q(c)}`),
            ...r.cols.filter((c) => !lower(common).includes(c.toLowerCase())).map((c) => `${q(ra)}.${q(c)} AS ${q(c)}`),
          ];
        } else {
          if (n.cond) on = ` ON ${rewriteRefs(n.cond, [{ alias: la, cols: l.cols, labels: l.labels }, { alias: ra, cols: r.cols, labels: r.labels }])}`;
          const clash = new Set(common.map((c) => c.toLowerCase()));
          const outName = (alias, c) => (clash.has(c.toLowerCase()) && !c.includes('.') ? `${alias}.${c}` : c);
          sel = [...l.cols.map((c) => `${q(la)}.${q(c)} AS ${q(outName(la, c))}`), ...r.cols.map((c) => `${q(ra)}.${q(c)} AS ${q(outName(ra, c))}`)];
        }
        const sql = `SELECT DISTINCT ${sel.join(', ')} FROM (${l.sql}) AS ${q(la)} ${joinKw} (${r.sql}) AS ${q(ra)}${n.op === 'cross' ? '' : on}`;
        const text = n.op === 'cross' ? '×' : `${OP_SYMBOL[n.op]}${n.cond ? `[${n.cond}]` : natural ? ' (natural)' : ''}`;
        return { sql, cols: colsOf(sql), label: null, labels: [...(l.labels || []), ...(r.labels || [])], text, children: [l, r] };
      }
      case 'divide': {
        const l = walk(n.left);
        const r = walk(n.right);
        const rl = r.cols.map((c) => c.toLowerCase());
        const B = l.cols.filter((c) => rl.includes(c.toLowerCase()));
        const A = l.cols.filter((c) => !rl.includes(c.toLowerCase()));
        if (B.length !== r.cols.length) throw new Error(`For R ÷ S every column of S must also be in R. S has (${r.cols.join(', ')}), R has (${l.cols.join(', ')}).`);
        if (!A.length) throw new Error('R ÷ S needs R to have at least one column that S does not have.');
        const sql = `SELECT DISTINCT ${A.map((a) => `r1.${q(a)}`).join(', ')} FROM (${l.sql}) AS r1 WHERE NOT EXISTS (SELECT 1 FROM (${r.sql}) AS s WHERE NOT EXISTS (SELECT 1 FROM (${l.sql}) AS r2 WHERE ${[
          ...A.map((a) => `r2.${q(a)} = r1.${q(a)}`),
          ...B.map((b) => `r2.${q(b)} = s.${q(r.cols.find((x) => x.toLowerCase() === b.toLowerCase()))}`),
        ].join(' AND ')}))`;
        return { sql, cols: colsOf(sql), label: null, labels: [], text: '÷', children: [l, r] };
      }
      default:
        throw new Error(`Unknown operator ${n.op}`);
    }
  };

  const statements = [];
  for (const st of program) {
    nodes.length = 0;
    const res = walk(st.tree);
    if (st.name) env[st.name] = { sql: res.sql, cols: res.cols };
    statements.push({ ...st, root: res });
  }
  return statements;
}

function splitList(s) {
  const out = [];
  let depth = 0;
  let cur = '';
  let quote = null;
  for (const ch of s || '') {
    if (quote) {
      cur += ch;
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"') quote = ch;
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) {
      if (cur.trim()) out.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

export { SYMBOL_CHARS };
