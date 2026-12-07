// Account deletion (#259): POST /api/forget { id } deletes the account the id is, for the app's Settings > Account and the
// runout.win/delete page alike: its logins, public profile, friends, blocks, push tokens, ratings, board entries and save.
// Through the Worker's fetch over the real schema on node:sqlite (test/d1.mjs).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import worker from '../worker.js';
import { d1 } from './d1.mjs';
import { TERMS } from '../../src/online/protocol.ts';

const open = () => ({ limit: async () => ({ success: true }) });
const setup = () => { const DB = d1(); return { db: DB.db, env: { DB, SAVES: open(), CREATE: open(), REDEEM: open() } }; };
const call = async (env, path, body) => {
  const r = await worker.fetch(new Request(`https://runout.win${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), env);
  return [r.status, await r.json()];
};
const player = async (env, id, name) => ({ id, ...(await call(env, '/api/profile', { id, terms: TERMS, band: 'adult', name }))[1] });
const X = 'X'.repeat(26), Y = 'Y'.repeat(26);
// Every table and the columns that name a player in it: the secret id, the public id (pid), or an email login's address.
// A table the schema gains is listed here or in KEPT, or the first test fails: deletion must have looked at it.
const BY = {
  saves: ['id'], codes: ['id'], push: ['id'], logins: ['id'], players: ['id', 'pid'], email_codes: ['email'],
  friends: ['a', 'b'], blocks: ['pid', 'blocked'], reports: ['pid', 'by'], scores: ['pid'], clears: ['pid'], zones: ['pid'],
  ratings: ['pid'], badges: ['pid'], rated: ['a', 'b'], matches: ['host', 'guest'], cups: ['host'], cup_players: ['pid'],
};
// The waitlist and site events (no link to a player), merged (a dropped id, which names no kept one) and buckets (counts).
const KEPT = ['signups', 'events', 'event_days', 'merged', 'buckets'];
const tables = db => db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map(r => r.name).sort();
// The rows of each table that name one of these values.
const holding = (db, ...v) => Object.fromEntries(Object.entries(BY).map(([t, cols]) =>
  [t, db.prepare(`SELECT COUNT(*) AS n FROM ${t} WHERE ${cols.map(c => `${c} IN (${v.map(() => '?').join()})`).join(' OR ')}`).get(...cols.flatMap(() => v)).n]));

test('forget deletes every row of the account in every table, and none of another player', async () => {
  const { db, env } = setup(), x = await player(env, X, 'Xena'), y = await player(env, Y, 'Yann');
  assert.deepEqual(tables(db), [...Object.keys(BY), ...KEPT].sort(), 'each table is deleted from or kept on purpose');
  await call(env, '/api/friend', { id: Y, add: x.code });
  const ins = (sql, ...v) => db.prepare(sql).run(...v);
  for (const [id, k] of [[X, 'x'], [Y, 'y']]) {
    ins("INSERT INTO saves VALUES (?, 1, '{}', 'then')", id);
    ins('INSERT INTO codes VALUES (?, ?, ?)', `CODE000${k.toUpperCase()}`, id, Date.now() + 60000);
    ins("INSERT INTO push VALUES (?, ?, 'ios', 1)", `ExponentPushToken[${k}]`, id);
    ins("INSERT INTO logins VALUES ('email', ?, ?, 'then')", `${k}@example.com`, id);
    ins("INSERT INTO logins VALUES ('apple', ?, ?, 'then')", `${k}.apple`, id);
    ins("INSERT INTO email_codes VALUES (?, 'h', 1, 0, 1, 1, 1, 1)", `${k}@example.com`);
  }
  const [p, q] = [x.pid, y.pid];
  ins('INSERT INTO blocks VALUES (?, ?)', p, 'P'.repeat(12)); ins('INSERT INTO blocks VALUES (?, ?)', 'Q'.repeat(12), p);
  ins('INSERT INTO reports VALUES (?, ?, 1)', p, q); ins('INSERT INTO reports VALUES (?, ?, 1)', q, p);
  for (const [pid, s] of [[p, 5], [q, 3]]) {
    for (const board of ['daily', 'scen', 'streak', 'ranked8', 'cups', 'week:2026-11-30']) ins(`INSERT INTO scores (board, pid, score, t) VALUES (?, ?, ?, -1)`, board, pid, s);
    ins("INSERT INTO clears VALUES (?, 'scen', 's1')", pid); ins('INSERT INTO zones VALUES (?, 0, 1)', pid);
    ins('INSERT INTO ratings VALUES (?, 8, 1500, 200, 0.06, 1500, 1)', pid); ins('INSERT INTO badges VALUES (?, 8, 1, 1500)', pid);
  }
  ins("INSERT INTO rated VALUES (?, ?, '2026-12-01', 'MATCH001')", ...[p, q].sort());
  const match = (code, host, guest, more = '') => ins(`INSERT INTO matches (code, host, guest, game, race, call_all, seed, created${more ? ', accepted, winner, ended' : ''}) VALUES (?, ?, ?, 8, 1, 0, 1, ?${more})`, code, host, guest, Date.now());
  match('MATCH001', p, q, ', 1, 0, 2'); match('MATCH002', q, p); // a match played, and an open invite to the player
  match('MATCH003', q, 'R'.repeat(12), ', 1, 0, 2'); // between two others
  ins('INSERT INTO cups (code, host, game, race, call_all, seed, created) VALUES (?, ?, 8, 1, 0, 1, ?)', 'CUP00001', p, Date.now());
  ins('INSERT INTO cups (code, host, game, race, call_all, seed, created) VALUES (?, ?, 8, 1, 0, 1, ?)', 'CUP00002', q, Date.now());
  for (const [cup, pid] of [['CUP00001', p], ['CUP00001', q], ['CUP00002', q], ['CUP00002', p]]) ins('INSERT INTO cup_players (cup, pid, accepted) VALUES (?, ?, 1)', cup, pid);
  const theirs = holding(db, Y, q, 'y@example.com');

  assert.deepEqual(await call(env, '/api/forget', { id: X.toLowerCase() }), [200, { ok: true }]);
  assert.deepEqual(holding(db, X, p, 'x@example.com'), Object.fromEntries(Object.keys(BY).map(t => [t, 0])), 'nothing of the account is left');
  assert.deepEqual(holding(db, Y, q, 'y@example.com'), { ...theirs, friends: 0, reports: 0, rated: 0, matches: 1, cup_players: 1 },
    'the other player keeps theirs; only what they shared with the account goes (and the cup it hosted)');
  assert.deepEqual(db.prepare("SELECT score, n FROM buckets WHERE board = 'daily' ORDER BY score").all().map(r => ({ ...r })), [{ score: 3, n: 1 }, { score: 5, n: 0 }], 'the ranks count it out');
  assert.equal((await call(env, '/api/player', { pid: p }))[0], 404, 'the public profile is gone');
  assert.deepEqual((await call(env, '/api/friends', { id: Y }))[1], { friends: [] });
  assert.deepEqual(await call(env, '/api/forget', { id: X }), [200, { ok: true }], 'again: nothing left, still ok');
});
