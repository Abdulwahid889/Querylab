import initSqlJs from 'sql.js';
import wasmUrl from 'sql.js/dist/sql-wasm-browser.wasm?url';
import { DATASETS } from './datasets';

let sqlPromise = null;

export function loadSql() {
  if (!sqlPromise) {
    sqlPromise = initSqlJs({
      locateFile: () => wasmUrl,
    });
  }
  return sqlPromise;
}

// Create a fresh in-memory database for a dataset id (or empty if null).
export async function createDb(datasetId, extraSetup = '') {
  const SQL = await loadSql();
  const db = new SQL.Database();
  db.exec('PRAGMA foreign_keys = ON;');
  if (datasetId && DATASETS[datasetId]) db.exec(DATASETS[datasetId].sql);
  if (extraSetup) db.exec(extraSetup);
  return db;
}

// Turn common MySQL-isms into SQLite so course-style SQL still runs.
// Returns { sql, notes } where notes explains what was changed.
export function translateMySql(sql) {
  const notes = [];
  let out = sql;
  const rules = [
    [/\)\s*ENGINE\s*=\s*\w+/gi, ')', 'Removed "ENGINE=..." (MySQL only).'],
    [/\bAUTO_INCREMENT\b/gi, 'AUTOINCREMENT', 'AUTO_INCREMENT became AUTOINCREMENT.'],
    [/\bINT\s*\(\s*\d+\s*\)/gi, 'INTEGER', 'INT(n) became INTEGER.'],
    [/^\s*DELIMITER\s+\S+\s*$/gim, '', 'Dropped DELIMITER lines (a MySQL client command, not SQL).'],
  ];
  for (const [re, rep, note] of rules) {
    if (re.test(out)) {
      out = out.replace(re, rep);
      notes.push(note);
    }
  }
  return { sql: out, notes };
}

// Run one or more statements. Returns array of result sets plus info.
export function runSql(db, sql) {
  const started = performance.now();
  const { sql: cleaned, notes } = translateMySql(sql);
  try {
    const before = db.getRowsModified ? totalChanges(db) : 0;
    const results = db.exec(cleaned);
    const after = db.getRowsModified ? totalChanges(db) : 0;
    return {
      ok: true,
      results,
      changed: after - before,
      ms: performance.now() - started,
      notes,
    };
  } catch (e) {
    return { ok: false, error: friendlyError(String(e.message || e)), raw: String(e.message || e), notes };
  }
}

function totalChanges(db) {
  try {
    const r = db.exec('SELECT total_changes()');
    return r[0].values[0][0];
  } catch {
    return 0;
  }
}

// Plain-language hints next to SQLite's error messages.
export function friendlyError(msg) {
  const hints = [
    [/FOREIGN KEY constraint failed/i, 'Referential integrity: you pointed at a row that does not exist (or tried to remove a row others still point to).'],
    [/UNIQUE constraint failed: (\S+)/i, (m) => `Key / UNIQUE violation: another row already has this value in ${m[1]}.`],
    [/NOT NULL constraint failed: (\S+)/i, (m) => `${m[1]} cannot be NULL.`],
    [/CHECK constraint failed/i, 'Domain / CHECK constraint: the value is outside what the column allows.'],
    [/no such table: (\S+)/i, (m) => `There is no table called ${m[1]}. Check the schema panel for exact names.`],
    [/no such column: (\S+)/i, (m) => `There is no column called ${m[1]} in the tables you listed in FROM.`],
    [/ambiguous column name: (\S+)/i, (m) => `${m[1]} exists in more than one table here. Prefix it, like table.${m[1].split('.').pop()}.`],
    [/misuse of aggregate/i, 'Aggregates (COUNT, SUM, AVG...) cannot go in WHERE. Filter groups with HAVING instead.'],
    [/near "(ALL|ANY|SOME)"/i, 'SQLite does not support > ALL / > ANY. Rewrite with MAX()/MIN() or EXISTS. (MySQL does support it.)'],
    [/incomplete input/i, 'The statement looks unfinished. Missing a closing parenthesis or quote?'],
  ];
  for (const [re, h] of hints) {
    const m = msg.match(re);
    if (m) return { message: msg, hint: typeof h === 'function' ? h(m) : h };
  }
  return { message: msg, hint: null };
}

export function getSchema(db) {
  const tables = db.exec(
    "SELECT name, type FROM sqlite_master WHERE type IN ('table','view') AND name NOT LIKE 'sqlite_%' ORDER BY type, name"
  );
  if (!tables.length) return [];
  return tables[0].values.map(([name, type]) => {
    const cols = db.exec(`PRAGMA table_info("${name}")`);
    const fks = db.exec(`PRAGMA foreign_key_list("${name}")`);
    const fkMap = {};
    if (fks.length) {
      for (const row of fks[0].values) {
        // id, seq, table, from, to
        fkMap[row[3]] = `${row[2]}.${row[4] || '?'}`;
      }
    }
    let count = 0;
    try {
      count = db.exec(`SELECT COUNT(*) FROM "${name}"`)[0].values[0][0];
    } catch {
      /* ignore */
    }
    return {
      name,
      type,
      count,
      columns: cols.length
        ? cols[0].values.map((c) => ({ name: c[1], type: c[2], notnull: !!c[3], pk: c[5] > 0, fk: fkMap[c[1]] }))
        : [],
    };
  });
}

// Column names of a query without fetching rows.
export function columnsOf(db, sql) {
  const stmt = db.prepare(`SELECT * FROM (${sql}) LIMIT 0`);
  try {
    return stmt.getColumnNames();
  } finally {
    stmt.free();
  }
}

export function queryOne(db, sql) {
  const r = db.exec(sql);
  if (!r.length) return { columns: [], values: [] };
  return r[r.length - 1];
}

// Compare two result sets. Ordered comparison when the solution uses ORDER BY.
export function compareResults(user, expected, ordered) {
  if (!user) return { same: false, why: 'Your query returned no result table.' };
  if (user.columns.length !== expected.columns.length) {
    return {
      same: false,
      why: `Expected ${expected.columns.length} column(s), you returned ${user.columns.length}.`,
    };
  }
  if (user.values.length !== expected.values.length) {
    return {
      same: false,
      why: `Expected ${expected.values.length} row(s), you returned ${user.values.length}.`,
    };
  }
  const norm = (v) => (v === null ? '∅' : typeof v === 'number' ? String(Math.round(v * 1000) / 1000) : String(v));
  const key = (row) => row.map(norm).join('\u0001');
  const a = user.values.map(key);
  const b = expected.values.map(key);
  if (ordered) {
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) {
        const sortedA = [...a].sort().join('\n');
        const sortedB = [...b].sort().join('\n');
        if (sortedA === sortedB) return { same: false, why: 'Right rows, wrong order. Check your ORDER BY.' };
        return { same: false, why: `Row ${i + 1} is different from the expected answer.` };
      }
    }
    return { same: true };
  }
  a.sort();
  b.sort();
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return { same: false, why: 'Same number of rows, but some values are different.' };
  }
  return { same: true };
}
