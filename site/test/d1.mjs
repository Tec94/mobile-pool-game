// A D1 binding over node:sqlite with schema.sql loaded: prepare/bind/run/first/all and batch (one transaction), as the worker uses them.
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

// D1 refuses a statement whose bindings do not match its parameters, where node:sqlite reads a missing one as NULL.
// The count is SQLite's: ?N is parameter N, a bare ? one past the highest so far; ? in a string or a comment is none.
const params = sql => {
  let n = 0;
  for (const [, k] of sql.replace(/'(?:[^']|'')*'|"(?:[^"]|"")*"|--[^\n]*|\/\*[\s\S]*?\*\//g, '').matchAll(/\?(\d*)/g)) n = k ? Math.max(n, +k) : n + 1;
  return n;
};
export const d1 = () => {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
  const ready = new Map(); // each text is prepared once: to prepare took most of the time of a query
  const stmt = (sql, args = []) => {
    const q = () => {
      const { n, p } = ready.get(sql) ?? ready.set(sql, { n: params(sql), p: db.prepare(sql) }).get(sql);
      if (args.length !== n) throw Error(`D1_ERROR: Wrong number of parameter bindings for SQL query. (${args.length} for ${n}: ${sql})`);
      return p;
    };
    return {
      bind: (...a) => stmt(sql, a),
      // A batch's statement: the rows of a SELECT or a RETURNING as results, as D1's batch gives them (changes 0 then).
      go: () => { const p = q(); return p.columns().length ? { results: p.all(...args), changes: 0 } : { results: [], changes: p.run(...args).changes }; },
      run: async () => ({ success: true, meta: { changes: Number(q().run(...args).changes) } }),
      all: async () => ({ success: true, results: q().all(...args) }),
      first: async col => { const r = q().get(...args); return r ? (col ? r[col] : r) : null; },
    };
  };
  return {
    db, prepare: sql => stmt(sql),
    batch: async list => {
      db.exec('BEGIN');
      let out;
      try { out = list.map(s => { const { results, changes } = s.go(); return { success: true, results, meta: { changes: Number(changes) } }; }); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; }
      return out;
    },
  };
};
