// Functional dependency toolkit: closures, keys, normal form checks, decompositions.

export function parseAttrs(text) {
  const t = text.trim();
  if (!t) return [];
  if (/[\s,]/.test(t)) return [...new Set(t.split(/[\s,]+/).filter(Boolean))];
  return [...new Set(t.split(''))]; // "ABCD" shorthand
}

// Parse lines like "A, B -> C" or "AB -> CD" (single-letter mode).
export function parseFDs(text, attrs) {
  const single = attrs.every((a) => a.length === 1);
  const fds = [];
  const errors = [];
  text
    .split(/\n|;/)
    .map((l) => l.trim())
    .filter(Boolean)
    .forEach((line, idx) => {
      const m = line.split(/->|→|=>/);
      if (m.length !== 2) {
        errors.push(`Line ${idx + 1}: use X -> Y`);
        return;
      }
      const side = (s) => {
        s = s.trim();
        if (/[\s,]/.test(s) || !single) return s.split(/[\s,]+/).filter(Boolean);
        return s.split('');
      };
      const lhs = side(m[0]);
      const rhs = side(m[1]);
      const unknown = [...lhs, ...rhs].filter((a) => !attrs.includes(a));
      if (unknown.length) errors.push(`Line ${idx + 1}: unknown attribute(s) ${unknown.join(', ')}`);
      else if (!lhs.length || !rhs.length) errors.push(`Line ${idx + 1}: empty side`);
      else fds.push({ lhs: [...new Set(lhs)], rhs: [...new Set(rhs)] });
    });
  return { fds, errors };
}

const sub = (a, b) => a.every((x) => b.includes(x));
export const fmt = (s) => (s.every((a) => a.length === 1) ? s.join('') : s.join(', '));
const sortBy = (attrs) => (s) => [...s].sort((a, b) => attrs.indexOf(a) - attrs.indexOf(b));

// Closure with a step trace.
export function closure(X, fds) {
  const res = [...new Set(X)];
  const steps = [];
  let changed = true;
  while (changed) {
    changed = false;
    for (const fd of fds) {
      if (sub(fd.lhs, res)) {
        const add = fd.rhs.filter((a) => !res.includes(a));
        if (add.length) {
          res.push(...add);
          steps.push({ fd, add, now: [...res] });
          changed = true;
        }
      }
    }
  }
  return { result: res, steps };
}

export function candidateKeys(attrs, fds) {
  // Attributes never on a RHS must be in every key; attributes only on RHS are in none.
  const onRhs = new Set(fds.flatMap((f) => f.rhs));
  const onLhs = new Set(fds.flatMap((f) => f.lhs));
  const core = attrs.filter((a) => !onRhs.has(a));
  const optional = attrs.filter((a) => onRhs.has(a) && onLhs.has(a));
  const keys = [];
  if (sub(attrs, closure(core, fds).result)) return [sortBy(attrs)(core)];
  const n = optional.length;
  if (n > 16) return null;
  // Breadth-first by size so minimality is guaranteed.
  const combos = [];
  for (let mask = 1; mask < 1 << n; mask++) combos.push(mask);
  combos.sort((a, b) => popcount(a) - popcount(b));
  for (const mask of combos) {
    const extra = optional.filter((_, i) => mask & (1 << i));
    const cand = [...core, ...extra];
    if (keys.some((k) => sub(k, cand))) continue;
    if (sub(attrs, closure(cand, fds).result)) keys.push(sortBy(attrs)(cand));
  }
  return keys;
}
function popcount(x) {
  let c = 0;
  while (x) {
    c += x & 1;
    x >>= 1;
  }
  return c;
}

export function minimalCover(fds) {
  // 1. single attribute RHS
  let G = fds.flatMap((f) => f.rhs.map((r) => ({ lhs: [...f.lhs], rhs: [r] })));
  // 2. remove extraneous LHS attributes
  G = G.map((f) => {
    let lhs = [...f.lhs];
    for (const a of [...lhs]) {
      if (lhs.length === 1) break;
      const without = lhs.filter((x) => x !== a);
      if (closure(without, G).result.includes(f.rhs[0])) lhs = without;
    }
    return { lhs, rhs: f.rhs };
  });
  // dedupe
  const seen = new Set();
  G = G.filter((f) => {
    const k = `${[...f.lhs].sort().join(',')}>${f.rhs[0]}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  // 3. remove redundant FDs
  for (let i = 0; i < G.length; i++) {
    const rest = G.filter((_, j) => j !== i);
    if (closure(G[i].lhs, rest).result.includes(G[i].rhs[0])) {
      G = rest;
      i--;
    }
  }
  return G;
}

// Analyse each FD (split to single RHS) against 2NF / 3NF / BCNF.
export function analyse(attrs, fds) {
  const keys = candidateKeys(attrs, fds) || [];
  const prime = new Set(keys.flat());
  const single = fds.flatMap((f) => f.rhs.filter((r) => !f.lhs.includes(r)).map((r) => ({ lhs: f.lhs, rhs: [r] })));
  const rows = single.map((f) => {
    const isSuper = sub(attrs, closure(f.lhs, fds).result);
    const rhsPrime = prime.has(f.rhs[0]);
    const partOfKey = keys.some((k) => sub(f.lhs, k) && f.lhs.length < k.length);
    const violates2NF = !rhsPrime && partOfKey;
    const violates3NF = !isSuper && !rhsPrime;
    const violatesBCNF = !isSuper;
    let why;
    if (isSuper) why = 'LHS is a superkey: fine for every normal form.';
    else if (violates2NF) why = `Partial dependency: ${fmt(f.lhs)} is only part of a key and ${f.rhs[0]} is non-prime. Breaks 2NF.`;
    else if (violates3NF) why = `Transitive dependency: ${fmt(f.lhs)} is not a superkey and ${f.rhs[0]} is non-prime. Breaks 3NF.`;
    else if (violatesBCNF) why = `${f.rhs[0]} is prime, so 3NF lets it slide, but ${fmt(f.lhs)} is not a superkey. Breaks BCNF.`;
    return { fd: f, isSuper, violates2NF, violates3NF, violatesBCNF, why };
  });
  let nf = 'BCNF';
  if (rows.some((r) => r.violatesBCNF)) nf = '3NF';
  if (rows.some((r) => r.violates3NF)) nf = '2NF';
  if (rows.some((r) => r.violates2NF)) nf = '1NF';
  return { keys, prime: [...prime], rows, nf };
}

// 3NF synthesis (lossless + dependency preserving).
export function synthesize3NF(attrs, fds) {
  const cover = minimalCover(fds);
  const groups = new Map();
  for (const f of cover) {
    const k = sortBy(attrs)(f.lhs).join('|');
    if (!groups.has(k)) groups.set(k, new Set(f.lhs));
    groups.get(k).add(f.rhs[0]);
  }
  let rels = [...groups.values()].map((s) => sortBy(attrs)([...s]));
  // drop relations contained in others
  rels = rels.filter((r, i) => !rels.some((o, j) => j !== i && sub(r, o) && (r.length < o.length || j < i)));
  const keys = candidateKeys(attrs, fds) || [attrs];
  if (!rels.some((r) => keys.some((k) => sub(k, r)))) rels.push(keys[0]);
  const covered = new Set(rels.flat());
  const leftover = attrs.filter((a) => !covered.has(a));
  if (leftover.length) rels.push(sortBy(attrs)([...keys[0], ...leftover]));
  return { cover, relations: rels.map((r) => ({ attrs: r, keys: candidateKeys(r, project(fds, r)) })) };
}

// Project FDs onto a subset of attributes (via closures of subsets; fine for small schemas).
export function project(fds, R) {
  const out = [];
  const n = R.length;
  if (n > 12) return fds.filter((f) => sub(f.lhs, R) && sub(f.rhs, R));
  for (let mask = 1; mask < 1 << n; mask++) {
    const X = R.filter((_, i) => mask & (1 << i));
    const cl = closure(X, fds).result.filter((a) => R.includes(a) && !X.includes(a));
    if (cl.length) out.push({ lhs: X, rhs: cl });
  }
  // keep it readable
  return minimalCover(out);
}

// BCNF decomposition (lossless, may lose dependencies).
export function decomposeBCNF(attrs, fds) {
  const steps = [];
  const result = [];
  const work = [attrs];
  let guard = 0;
  while (work.length && guard++ < 50) {
    const R = work.shift();
    const F = project(fds, R);
    const bad = F.find((f) => !sub(R, closure(f.lhs, F).result));
    if (!bad) {
      result.push(R);
      continue;
    }
    const X = bad.lhs;
    const Xplus = closure(X, F).result.filter((a) => R.includes(a));
    const R1 = sortBy(attrs)(Xplus);
    const R2 = sortBy(attrs)([...X, ...R.filter((a) => !Xplus.includes(a))]);
    steps.push({ R, fd: bad, R1, R2 });
    work.push(R1, R2);
  }
  return { steps, relations: result.map((r) => ({ attrs: r, keys: candidateKeys(r, project(fds, r)) })) };
}
