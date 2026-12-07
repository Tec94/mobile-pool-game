// A D1 binding over node:sqlite with schema.sql loaded: prepare/bind/run/first/all and batch (one transaction), as the worker uses them.
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

export const d1 = () => {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    // A batch's statement: a SELECT's rows as results, as D1's batch gives them (changes 0: no RETURNING is batched).
    go: () => { const p = db.prepare(sql); return p.columns().length ? { results: p.all(...args), changes: 0 } : { results: [], changes: p.run(...args).changes }; },
    run: async () => ({ success: true, meta: { changes: Number(db.prepare(sql).run(...args).changes) } }),
    all: async () => ({ success: true, results: db.prepare(sql).all(...args) }),
    first: async col => { const r = db.prepare(sql).get(...args); return r ? (col ? r[col] : r) : null; },
  });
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
