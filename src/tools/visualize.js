// Breaks a single SELECT into its clauses and replays it in logical execution order.

const CLAUSES = [
  ['select', /^select\b/i],
  ['from', /^from\b/i],
  ['where', /^where\b/i],
  ['groupBy', /^group\s+by\b/i],
  ['having', /^having\b/i],
  ['orderBy', /^order\s+by\b/i],
  ['limit', /^limit\b/i],
];

function stripComments(sql) {
  return sql
    .replace(/--[^\n]*/g, ' ')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .trim()
    .replace(/;\s*$/, '')
    .trim();
}

export function splitClauses(raw) {
  const sql = stripComments(raw);
  if (sql.includes(';')) throw new Error('Only one statement at a time in the visualizer. Remove the extra semicolons.');
  if (/^with\b/i.test(sql)) throw new Error('WITH (CTEs) are not supported by the visualizer yet. Try the playground for those.');
  if (!/^select\b/i.test(sql)) throw new Error('The visualizer only replays SELECT queries.');
  const found = [];
  let depth = 0;
  let quote = null;
  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (quote) {
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
      continue;
    }
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    if (depth !== 0) continue;
    const prev = i === 0 ? ' ' : sql[i - 1];
    if (/[\w.]/.test(prev)) continue;
    const rest = sql.slice(i, i + 20);
    if (/^(union|intersect|except)\b/i.test(rest)) {
      throw new Error('UNION / INTERSECT / EXCEPT combine two queries. Visualize each half separately.');
    }
    for (const [name, re] of CLAUSES) {
      const m = rest.match(re);
      if (m) {
        found.push({ name, start: i, bodyStart: i + m[0].length });
        i += m[0].length - 1;
        break;
      }
    }
  }
  const parts = {};
  found.forEach((f, idx) => {
    const end = idx + 1 < found.length ? found[idx + 1].start : sql.length;
    if (parts[f.name] !== undefined) throw new Error(`Found ${f.name.toUpperCase()} twice at the top level.`);
    parts[f.name] = sql.slice(f.bodyStart, end).trim();
  });
  if (!parts.from) throw new Error('No FROM clause found.');
  let distinct = false;
  if (/^distinct\b/i.test(parts.select)) {
    distinct = true;
    parts.select = parts.select.replace(/^distinct\b/i, '').trim();
  }
  return { ...parts, distinct };
}

// Split a comma list at top level (not inside parentheses or quotes).
export function splitTopLevel(s, sep = ',') {
  const out = [];
  let depth = 0;
  let quote = null;
  let cur = '';
  for (const ch of s) {
    if (quote) {
      cur += ch;
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') quote = ch;
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === sep && depth === 0) {
      out.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

const AGG = /\b(count|sum|avg|min|max|group_concat|total)\s*\(/i;

function run(db, sql) {
  const r = db.exec(sql);
  return r.length ? r[r.length - 1] : { columns: columnsFor(db, sql), values: [] };
}
function columnsFor(db, sql) {
  try {
    const st = db.prepare(sql);
    const c = st.getColumnNames();
    st.free();
    return c;
  } catch {
    return [];
  }
}

export function buildStages(db, raw) {
  const c = splitClauses(raw);
  const stages = [];
  const where = c.where ? ` WHERE ${c.where}` : '';
  const group = c.groupBy ? ` GROUP BY ${c.groupBy}` : '';
  const having = c.having ? ` HAVING ${c.having}` : '';
  const hasAgg = AGG.test(c.select) || (c.having && AGG.test(c.having));

  // 1. FROM
  {
    const sql = `SELECT * FROM ${c.from}`;
    const r = run(db, sql);
    const commaParts = splitTopLevel(c.from);
    const joins = (c.from.match(/\bjoin\b/gi) || []).length;
    let explain;
    if (commaParts.length > 1) {
      const sizes = commaParts.map((t) => {
        const name = t.split(/\s+/)[0];
        try {
          return db.exec(`SELECT COUNT(*) FROM ${name}`)[0].values[0][0];
        } catch {
          return '?';
        }
      });
      explain = `Comma between tables = Cartesian product (×). Every row is paired with every other row: ${sizes.join(' × ')} = ${r.values.length} rows. Most of these pairs are nonsense until WHERE filters them.`;
    } else if (joins) {
      explain = `The JOIN ... ON builds combined rows. Only pairs that satisfy the ON condition survive${/left|right|full/i.test(c.from) ? ', and the OUTER side keeps unmatched rows padded with NULL' : ''}.`;
    } else {
      explain = 'Start with every row of the table. Nothing is filtered yet.';
    }
    stages.push({ key: 'from', label: 'FROM', clause: c.from, sql, columns: r.columns, values: r.values, explain });
  }

  // 2. WHERE
  if (c.where) {
    const sql = `SELECT (${c.where}) AS __keep, * FROM ${c.from}`;
    const r = run(db, sql);
    const kept = r.values.filter((v) => v[0] === 1).length;
    const nulls = r.values.filter((v) => v[0] === null).length;
    stages.push({
      key: 'where',
      label: 'WHERE',
      clause: c.where,
      sql: `SELECT * FROM ${c.from} WHERE ${c.where}`,
      columns: r.columns.slice(1),
      values: r.values.map((v) => v.slice(1)),
      keep: r.values.map((v) => v[0]),
      explain: `Test every row against the condition. Green rows stay (${kept}), red rows are thrown away (${r.values.length - kept}).${
        nulls ? ` ${nulls} row(s) gave UNKNOWN because of NULL. UNKNOWN counts as not true, so they are dropped too.` : ''
      }`,
    });
  }

  // 3. GROUP BY
  if (c.groupBy || hasAgg) {
    if (c.groupBy) {
      const keys = splitTopLevel(c.groupBy);
      const keySel = keys.map((k, i) => `${k} AS "⟨${k.replace(/"/g, '')}⟩"`).join(', ');
      const sql = `SELECT ${keySel}, * FROM ${c.from}${where} ORDER BY ${keys.map((_, i) => i + 1).join(', ')}`;
      const r = run(db, sql);
      const groupIds = [];
      const seen = new Map();
      for (const row of r.values) {
        const k = JSON.stringify(row.slice(0, keys.length));
        if (!seen.has(k)) seen.set(k, seen.size);
        groupIds.push(seen.get(k));
      }
      stages.push({
        key: 'group',
        label: 'GROUP BY',
        clause: c.groupBy,
        sql,
        columns: r.columns,
        values: r.values,
        groups: groupIds,
        keyCols: keys.length,
        explain: `Rows with the same ${keys.join(' + ')} are put in the same bucket. ${seen.size} group(s), shown in different colors. After this point every group becomes ONE output row, so SELECT can only use the group columns or aggregates.`,
      });
    } else {
      const sql = `SELECT * FROM ${c.from}${where}`;
      const r = run(db, sql);
      stages.push({
        key: 'group',
        label: 'GROUP (implicit)',
        clause: '(no GROUP BY)',
        sql,
        columns: r.columns,
        values: r.values,
        groups: r.values.map(() => 0),
        keyCols: 0,
        explain: 'There is an aggregate but no GROUP BY, so the whole result is one single group. The answer will be exactly one row.',
      });
    }
  }

  // 4. HAVING
  if (c.having) {
    const sql = `SELECT ${c.select}, (${c.having}) AS __keep FROM ${c.from}${where}${group}`;
    const r = run(db, sql);
    const n = r.columns.length - 1;
    const kept = r.values.filter((v) => v[n] === 1).length;
    stages.push({
      key: 'having',
      label: 'HAVING',
      clause: c.having,
      sql: `SELECT ${c.select} FROM ${c.from}${where}${group}${having}`,
      columns: r.columns.slice(0, n),
      values: r.values.map((v) => v.slice(0, n)),
      keep: r.values.map((v) => v[n]),
      explain: `HAVING is WHERE for groups. Each group is tested after aggregating. ${kept} group(s) pass, ${r.values.length - kept} are dropped.`,
    });
  }

  // 5. SELECT
  {
    const sql = `SELECT ${c.select} FROM ${c.from}${where}${group}${having}`;
    const r = run(db, sql);
    stages.push({
      key: 'select',
      label: 'SELECT',
      clause: c.select,
      sql,
      columns: r.columns,
      values: r.values,
      explain:
        c.select.trim() === '*'
          ? 'SELECT * keeps every column.'
          : `Now pick and compute the output columns (π in relational algebra). Aliases defined here (AS ...) are only born now, which is why WHERE cannot use them.`,
    });
  }

  // 6. DISTINCT
  if (c.distinct) {
    const sql = `SELECT DISTINCT ${c.select} FROM ${c.from}${where}${group}${having}`;
    const r = run(db, sql);
    const before = stages[stages.length - 1].values.length;
    stages.push({
      key: 'distinct',
      label: 'DISTINCT',
      clause: 'DISTINCT',
      sql,
      columns: r.columns,
      values: r.values,
      explain: `Duplicate rows are collapsed: ${before} → ${r.values.length}. SQL tables are bags (duplicates allowed) unless you ask for DISTINCT; relational algebra is always a set.`,
    });
  }

  const base = `SELECT ${c.distinct ? 'DISTINCT ' : ''}${c.select} FROM ${c.from}${where}${group}${having}`;
  // 7. ORDER BY
  if (c.orderBy) {
    const sql = `${base} ORDER BY ${c.orderBy}`;
    const r = run(db, sql);
    stages.push({
      key: 'order',
      label: 'ORDER BY',
      clause: c.orderBy,
      sql,
      columns: r.columns,
      values: r.values,
      explain: 'Sort the final rows. ORDER BY runs after SELECT, so it CAN use column aliases. ASC is the default, DESC flips it.',
    });
  }
  // 8. LIMIT
  if (c.limit) {
    const sql = `${base}${c.orderBy ? ` ORDER BY ${c.orderBy}` : ''} LIMIT ${c.limit}`;
    const r = run(db, sql);
    stages.push({
      key: 'limit',
      label: 'LIMIT',
      clause: c.limit,
      sql,
      columns: r.columns,
      values: r.values,
      explain: `Keep only the first ${c.limit} row(s). Without ORDER BY, "first" is whatever order the engine felt like, so always sort before you LIMIT.`,
    });
  }
  return { clauses: c, stages };
}
