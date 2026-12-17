// Run: npm test   (in-game feedback: worker.js feedback, POST /api/feedback)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import worker from '../worker.js';
import { sql } from '../scripts/admin.mjs';
import { d1 } from './d1.mjs';

const limiter = n => { const used = {}; return { limit: async ({ key }) => ({ success: (used[key] = (used[key] || 0) + 1) <= n }) }; };
const fresh = () => ({ DB: d1(), LIMIT: limiter(100), ELIMIT: limiter(6), ETOTAL: limiter(10) });
const post = (env, body, ip = '1.2.3.4') => worker.fetch(new Request('https://runout.win/api/feedback', { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip },
  body: typeof body === 'string' ? body : JSON.stringify(body) }), env);
const rows = env => env.DB.db.prepare('SELECT mood, note, at, mode, v, os, level FROM feedback ORDER BY rowid').all().map(r => ({ ...r }));

test('a note from the apps (no origin) is stored as sent, trimmed and cut, its fields fitted', async () => {
  const env = fresh();
  assert.equal((await post(env, { mood: 2, note: '  The rail is too fast.  ', at: 'results', mode: '8-ball Pro won', v: '1.4.0', os: 'ios', level: 12 })).status, 204);
  assert.equal((await post(env, { mood: 7, note: 'x'.repeat(1500), at: 'y'.repeat(40), level: 2.5 })).status, 204);
  assert.equal((await post(env, { mood: 0 })).status, 204, 'a mood alone');
  const r = rows(env);
  assert.deepEqual(r[0], { mood: 2, note: 'The rail is too fast.', at: 'results', mode: '8-ball Pro won', v: '1.4.0', os: 'ios', level: 12 });
  assert.deepEqual([r[1].mood, r[1].note.length, r[1].at.length, r[1].level, r[1].v, r[1].mode], [null, 1000, 16, null, null, null]);
  assert.deepEqual([r[2].mood, r[2].note], [0, null]);
});
test('no mood and no note, a body that is not JSON or past 4 KB, or a 7th post in a minute is refused and not stored', async () => {
  const env = fresh();
  assert.equal((await post(env, { note: '   ' })).status, 400);
  assert.equal((await post(env, 'nope')).status, 400);
  assert.equal((await post(env, { note: 'x'.repeat(5000) })).status, 413);
  for (let i = 0; i < 3; i++) await post(env, { mood: 1 });
  assert.equal((await post(env, { mood: 1 })).status, 429, 'the 7th from one address');
  assert.equal((await post(env, { mood: 1 }, '5.6.7.8')).status, 204, 'another address');
  assert.equal(rows(env).length, 4);
  assert.equal((await worker.fetch(new Request('https://runout.win/api/feedback'), env)).status, 405);
});
test('with no feedback table (the live DB before its statement) a note answers 503', async () => {
  const env = fresh(); env.DB.db.exec('DROP TABLE feedback');
  assert.equal((await post(env, { mood: 1 })).status, 503);
});
test('npm run feedback lists the newest notes first', () => {
  const env = fresh();
  env.DB.db.exec("INSERT INTO feedback (ts, mood, note) VALUES ('2026-12-16T10:00:00Z', 1, 'a'), ('2026-12-17T10:00:00Z', 2, 'b')");
  assert.deepEqual(env.DB.db.prepare(sql('feedback')).all().map(r => r.note), ['b', 'a']);
});
