// The weekly table (#263): POST /api/week gives the week and its rack seed, POST /api/score { week, plays } replays one
// visit before it counts, POST /api/board { board: 'week', last? } reads this week's board or last week's, and the
// weekly cron (scheduled) drops older weeks. Through the Worker over the real schema on node:sqlite (test/d1.mjs).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mock, test } from 'node:test';
import worker from '../worker.js';
import { d1 } from './d1.mjs';
import { isStanding, isWeek, TERMS } from '../../src/online/protocol.ts';
import { badWeeks, OVER_HOUSE, THIS_WEEK, WEEK } from '../../src/online/fixtures.ts';

const open = () => ({ limit: async () => ({ success: true }) });
const setup = () => { const DB = d1(); return { db: DB.db, env: { DB, SAVES: open(), CREATE: open(), REDEEM: open() } }; };
const call = async (env, path, body) => {
  const r = await worker.fetch(new Request(`https://runout.win${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), env);
  return [r.status, await r.json()];
};
const player = async (env, id, more = {}) => ({ id, ...(await call(env, '/api/profile', { id, terms: TERMS, band: 'adult', ...more }))[1] });
const A = 'A'.repeat(26), B = 'B'.repeat(26);
const at = when => mock.method(Date, 'now', () => Date.parse(when));

test('the week and its seed come from the server: the same all week, new on Monday', async t => {
  const { env } = setup(); t.after(() => mock.restoreAll());
  at('2026-12-03T12:00:00Z');
  const a = await player(env, A), [status, w] = await call(env, '/api/week', { id: a.id });
  assert.equal(status, 200);
  assert.ok(isWeek(w), JSON.stringify(w));
  assert.deepEqual(w, THIS_WEEK);
  at('2026-12-06T23:59:59Z'); assert.deepEqual((await call(env, '/api/week', { id: a.id }))[1], w);
  at('2026-12-07T00:00:00Z'); assert.deepEqual((await call(env, '/api/week', { id: a.id }))[1], { week: '2026-12-07', seed: 4013342574 });
});

const board = async (env, p, more = {}) => { const r = await call(env, '/api/board', { id: p.id, board: 'week', view: 'top', n: 10, ...more }); if (r[0] === 200) assert.ok(isStanding(r[1]), JSON.stringify(r[1])); return r; };
const score = (env, p, body) => call(env, '/api/score', { id: p.id, ...body });

test('a real visit goes on the week\'s board with its replayed score; a forged one is refused and changes nothing', async t => {
  const { env } = setup(); t.after(() => mock.restoreAll());
  at('2026-12-03T12:00:00Z');
  const a = await player(env, A, { name: 'Alice' }), [brk, pot, miss] = WEEK.plays;
  for (const plays of [[brk, pot], [...WEEK.plays, pot], [{ ...brk, shot: { ...brk.shot, ang: 0.3 } }, pot, miss], OVER_HOUSE.plays])
    assert.deepEqual(await score(env, a, { week: WEEK.week, plays }), [400, { error: 'replay' }], JSON.stringify(plays));
  assert.deepEqual(await board(env, a), [200, { board: 'week', self: false, rows: [] }]);
  assert.deepEqual(await score(env, a, { week: WEEK.week, plays: WEEK.plays }), [200, { ok: true }]);
  assert.deepEqual(await board(env, a), [200, { board: 'week', self: false, rows: [{ pid: a.pid, name: 'Alice', score: 297, rank: 1, me: true }] }]);
  const lost = [brk, { call: 0, shot: { ang: -2.265, speed: 3.5, a: 0, b: 0, elev: 0 } }]; // the 8 down early
  assert.deepEqual(await score(env, await player(env, B), { week: WEEK.week, plays: lost }), [200, { ok: true }], 'a lost rack is a score: 0');
});

test('only this week takes scores; on Monday the board starts again and last week\'s stays to read', async t => {
  const { env } = setup(); t.after(() => mock.restoreAll());
  at('2026-12-03T12:00:00Z');
  const a = await player(env, A);
  assert.deepEqual(await score(env, a, { week: '2026-12-07', plays: WEEK.plays }), [409, { error: 'week' }], 'next week');
  assert.deepEqual(await score(env, a, { week: WEEK.week, plays: WEEK.plays }), [200, { ok: true }]);
  at('2026-12-07T00:00:01Z');
  assert.deepEqual(await score(env, a, { week: WEEK.week, plays: WEEK.plays }), [409, { error: 'week' }], 'a week that is over');
  assert.deepEqual((await board(env, a))[1].rows, []);
  assert.deepEqual((await board(env, a, { last: true }))[1].rows.map(r => [r.pid, r.score, r.rank]), [[a.pid, 297, 1]]);
  assert.deepEqual((await board(env, a, { last: true, view: 'me' }))[1].rows.map(r => r.pid), [a.pid]);
});

test('the best visit of the week stays; the same balls in fewer shots ranks first, then the earlier', async t => {
  const { env } = setup(); t.after(() => mock.restoreAll());
  at('2026-12-03T12:00:00Z');
  const a = await player(env, A), b = await player(env, B), [brk, , miss] = WEEK.plays;
  await score(env, a, { week: WEEK.week, plays: WEEK.plays }); // 2 balls in 3 shots
  assert.deepEqual(await score(env, a, { week: WEEK.week, plays: [brk, miss] }), [200, { ok: true }], '1 ball in 2: taken, not kept');
  at('2026-12-04T12:00:00Z');
  await score(env, b, { week: WEEK.week, plays: [{ ...brk, shot: { ...brk.shot, ang: -0.126 } }, miss] }); // 2 balls in 2 shots, a day later
  assert.deepEqual((await board(env, a))[1].rows.map(r => [r.pid, r.score, r.rank]), [[b.pid, 298, 1], [a.pid, 297, 2]]);
});

test('a malformed weekly score is refused before any query', async () => {
  const env = { ...setup().env, DB: { prepare: () => { throw Error('queried'); }, batch: () => { throw Error('queried'); } } };
  for (const b of badWeeks) assert.deepEqual(await call(env, '/api/score', { id: A, ...b }), [400, { error: 'body' }], JSON.stringify(b));
});

test('a weekly score may be a few KB, a whole visit with full-precision numbers; past 8 KB it is refused unread', async t => {
  const { env } = setup(); t.after(() => mock.restoreAll());
  at('2026-12-03T12:00:00Z');
  const a = await player(env, A), miss = { call: 0, shot: { ang: -1.0000000000000002, speed: 1.5000000000000002, a: 0.10000000000000002, b: 0.10000000000000002, elev: 0.10000000000000002 } };
  const long = { week: WEEK.week, plays: [...WEEK.plays, ...Array(14).fill(miss)] }; // 17 plays: shots after the turn passed
  assert.ok(JSON.stringify(long).length > 2048);
  assert.deepEqual(await score(env, a, long), [400, { error: 'replay' }]);
  assert.deepEqual(await score(env, a, { ...long, plays: Array(80).fill(miss) }), [413, { error: 'size' }]);
});

test('the daily cron drops the weekly boards older than last week on Monday, their buckets too, and nothing else', async () => {
  const conf = JSON.parse(readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, ''));
  assert.deepEqual(conf.triggers.crons, ['0 0 * * *'], 'every day at 00:00 UTC, so Monday\'s run is when weekKey turns (the cost guard is daily, #260)');
  const { env, db } = setup(), put = db.prepare('INSERT INTO scores (board, pid, score, t) VALUES (?, ?, ?, ?)');
  for (const [board, pid] of [['week:2026-11-09', 'P1'], ['week:2026-11-16', 'P1'], ['week:2026-11-16', 'P2'], ['week:2026-11-23', 'P1'], ['week:2026-11-30', 'P2'], ['daily', 'P1'], ['scen', 'P1']]) put.run(board, pid, 297, -1);
  await assert.rejects(worker.scheduled({ cron: '0 0 * * *', scheduledTime: Date.parse('2026-11-29T00:00:00Z') }, env, {}), /CF_API_TOKEN/); // no token for the cost guard here: the run fails, the rest of it runs
  assert.deepEqual(db.prepare("SELECT DISTINCT board FROM scores WHERE board LIKE 'week:%' ORDER BY board").all().map(r => r.board), ['week:2026-11-16', 'week:2026-11-23', 'week:2026-11-30'], 'Sunday: the week of the 16th is still last week');
  await assert.rejects(worker.scheduled({ cron: '0 0 * * *', scheduledTime: Date.parse('2026-11-30T00:00:00Z') }, env, {}), /CF_API_TOKEN/); // no token for the cost guard here: the run fails, the rest of it runs
  assert.deepEqual(db.prepare('SELECT DISTINCT board FROM scores ORDER BY board').all().map(r => r.board), ['daily', 'scen', 'week:2026-11-23', 'week:2026-11-30']);
  assert.deepEqual(db.prepare('SELECT DISTINCT board FROM buckets ORDER BY board').all().map(r => r.board), ['daily', 'scen', 'week:2026-11-23', 'week:2026-11-30']);
});
