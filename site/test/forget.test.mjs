// Account deletion (#259): POST /api/forget { id } deletes the account the id is, for the app's Settings > Account and the
// runout.win/delete page alike: its logins, public profile, friends, blocks, push tokens, ratings, board entries and save.
// Through the Worker's fetch over the real schema on node:sqlite (test/d1.mjs).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import worker from '../worker.js';
import { d1 } from './d1.mjs';
import { TERMS } from '../../src/online/protocol.ts';
import { generated } from '../../src/online/names.ts';

const open = () => ({ limit: async () => ({ success: true }) });
const setup = () => { const DB = d1(); return { db: DB.db, env: { DB, SAVES: open(), CREATE: open(), REDEEM: open() } }; };
const call = async (env, path, body) => {
  const r = await worker.fetch(new Request(`https://runout.win${path}`, { method: path === '/api/save' ? 'PUT' : 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), env);
  return [r.status, await r.json()];
};
const player = async (env, id, name) => ({ id, ...(await call(env, '/api/profile', { id, terms: TERMS, band: 'adult', name }))[1] });
const X = 'X'.repeat(26), Y = 'Y'.repeat(26);
// Every table and the columns that name a player in it: the secret id, the public id (pid), or an email login's address.
// A table the schema gains is listed here or in KEPT, or the first test fails: deletion must have looked at it.
const BY = {
  saves: ['id'], codes: ['id'], gifts: ['id'], push: ['id'], logins: ['id'], players: ['id', 'pid'], email_codes: ['email'],
  friends: ['a', 'b'], blocks: ['pid', 'blocked'], reports: ['pid', 'by'], scores: ['pid'], clears: ['pid'], zones: ['pid'],
  ratings: ['pid'], badges: ['pid'], accuracy: ['pid'], rated: ['a', 'b'], matches: ['host', 'guest'], cups: ['host'], cup_players: ['pid'],
  tables: ['pid'], table_reports: ['by'],
};
// The waitlist and site events (no link to a player), merged (a dropped id, which names no kept one), deleted (the id
// only, so the player's other devices cannot bring the account back), buckets (counts), costs (the bill) and bans (#260: a
// deleted account must not undo its ban) and feedback (no account id in it) and broadcasts (the same for everyone).
const KEPT = ['signups', 'events', 'event_days', 'merged', 'deleted', 'buckets', 'costs', 'bans', 'feedback', 'broadcasts'];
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
    ins("INSERT INTO gifts VALUES (?, ?, 'then')", `hash${k}`, id);
    ins("INSERT INTO push VALUES (?, ?, 'ios', 1)", `ExponentPushToken[${k}]`, id);
    ins("INSERT INTO logins (provider, subject, id, created_at) VALUES ('email', ?, ?, 'then')", `${k}@example.com`, id);
    ins("INSERT INTO logins (provider, subject, id, created_at) VALUES ('apple', ?, ?, 'then')", `${k}.apple`, id);
    ins("INSERT INTO email_codes VALUES (?, 'h', 1, 0, 1, 1, 1, 1)", `${k}@example.com`);
  }
  const [p, q] = [x.pid, y.pid];
  ins('INSERT INTO blocks VALUES (?, ?)', p, 'P'.repeat(12)); ins('INSERT INTO blocks VALUES (?, ?)', 'Q'.repeat(12), p);
  ins('INSERT INTO reports VALUES (?, ?, 1)', p, q); ins('INSERT INTO reports VALUES (?, ?, 1)', q, p);
  for (const [pid, s] of [[p, 5], [q, 3]]) {
    for (const board of ['daily', 'scen', 'streak', 'ranked8', 'cups', 'week:2026-11-30']) ins(`INSERT INTO scores (board, pid, score, t) VALUES (?, ?, ?, -1)`, board, pid, s);
    ins("INSERT INTO clears VALUES (?, 'scen', 's1')", pid); ins('INSERT INTO zones VALUES (?, 0, 1)', pid);
    ins('INSERT INTO ratings VALUES (?, 8, 1500, 200, 0.06, 1500, 1)', pid); ins('INSERT INTO badges VALUES (?, 8, 1, 1500)', pid);
    ins('INSERT INTO accuracy VALUES (?, 10, 9, 1, 1, 10, 5, 3, NULL)', pid);
  }
  ins("INSERT INTO rated (a, b, game, day, code) VALUES (?, ?, 8, '2026-12-01', 'MATCH001')", ...[p, q].sort());
  const match = (code, host, guest, more = '') => ins(`INSERT INTO matches (code, host, guest, game, race, call_all, seed, created${more ? ', accepted, winner, ended' : ''}) VALUES (?, ?, ?, 8, 1, 0, 1, ?${more})`, code, host, guest, Date.now());
  match('MATCH001', p, q, ', 1, 0, 2'); match('MATCH002', q, p); // a match played, and an open invite to the player
  match('MATCH003', q, 'R'.repeat(12), ', 1, 0, 2'); // between two others
  ins('INSERT INTO cups (code, host, game, race, call_all, seed, created) VALUES (?, ?, 8, 1, 0, 1, ?)', 'CUP00001', p, Date.now());
  ins('INSERT INTO cups (code, host, game, race, call_all, seed, created) VALUES (?, ?, 8, 1, 0, 1, ?)', 'CUP00002', q, Date.now());
  for (const [cup, pid] of [['CUP00001', p], ['CUP00001', q], ['CUP00002', q], ['CUP00002', p]]) ins('INSERT INTO cup_players (cup, pid, accepted) VALUES (?, ?, 1)', cup, pid);
  for (const [t, pid] of [['X', p], ['Y', q]]) ins("INSERT INTO tables VALUES (?, ?, 'code', ?, 1, 2, 1, 1, 1, 1, 1, 1)", `TABLE${t}`, pid, `hash${t}`);
  for (const [t, by] of [['X', q], ['Y', p], ['Y', 'R'.repeat(12)]]) ins('INSERT INTO table_reports VALUES (?, ?, 1)', `TABLE${t}`, by);
  ins("INSERT INTO bans VALUES ('id', ?, 1)", X);
  const theirs = holding(db, Y, q, 'y@example.com');

  assert.deepEqual(await call(env, '/api/forget', { id: X.toLowerCase() }), [200, { ok: true }]);
  assert.deepEqual(holding(db, X, p, 'x@example.com'), Object.fromEntries(Object.keys(BY).map(t => [t, 0])), 'nothing of the account is left');
  assert.deepEqual(holding(db, Y, q, 'y@example.com'), { ...theirs, friends: 0, reports: 0, rated: 0, matches: 1, cup_players: 1, table_reports: 0 },
    'the other player keeps theirs; only what they shared with the account goes (and the cup it hosted)');
  assert.deepEqual(db.prepare("SELECT score, n FROM buckets WHERE board = 'daily' ORDER BY score").all().map(r => ({ ...r })), [{ score: 3, n: 1 }, { score: 5, n: 0 }], 'the ranks count it out');
  assert.deepEqual(db.prepare('SELECT id, by FROM table_reports').all().map(r => ({ ...r })), [{ id: 'TABLEY', by: 'R'.repeat(12) }], 'the reports of its tables and the ones it made');
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM bans WHERE key = ?").get(X).n, 1, 'a ban outlives the account');
  assert.equal((await call(env, '/api/player', { pid: p }))[0], 404, 'the public profile is gone');
  assert.deepEqual((await call(env, '/api/friends', { id: Y }))[1], { friends: [] });
  assert.deepEqual(await call(env, '/api/forget', { id: X }), [200, { ok: true }], 'again: nothing left, still ok');
});

const DATA = { profile: '{"xp":5}', scenarios: null, daily: null, learn: null, tournament: null };
test('another device of a deleted account makes nothing again (410 deleted) until the player taps for it (again)', async t => {
  const { db, env } = setup(); await player(env, X, 'Xena');
  const [, { rev: first }] = await call(env, '/api/save', { id: X, rev: 0, data: DATA });
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() + 1000 }); // a second later
  await call(env, '/api/forget', { id: X });
  const stale = [['/api/save', { id: X, rev: 1, data: DATA }], ['/api/profile', { id: X, terms: TERMS, band: 'adult' }],
    ['/api/push', { id: X, token: 'ExponentPushToken[x]', platform: 'ios' }]];
  for (const [path, body] of stale) assert.deepEqual(await call(env, path, body), [410, { error: 'deleted' }], path);
  assert.deepEqual(holding(db, X), Object.fromEntries(Object.keys(BY).map(t => [t, 0])), 'nothing made');
  assert.equal((await call(env, '/api/profile', { id: X, terms: TERMS, band: 'adult', again: true }))[0], 200, 'Online agreed to again');
  const [status, { rev }] = await call(env, '/api/save', { id: X, rev: 0, data: DATA });
  assert.deepEqual([status, rev > first], [200, true], 'back: no again needed, and past every rev the deleted save had');
  assert.deepEqual(await call(env, '/api/push', stale[2][1]), [200, { ok: true }]);
  assert.deepEqual(db.prepare('SELECT COUNT(*) AS n FROM deleted').get().n, 0);
});

test('a save or profile racing the deletion lands nothing', async () => {
  const { db, env } = setup(), real = env.DB.prepare;
  // forget runs just before the statement that makes the row: it read no tombstone, and finds one when it writes.
  const racing = async (path, body, table) => {
    env.DB.prepare = sql => { if (sql.startsWith(`INSERT INTO ${table}`)) db.prepare("INSERT INTO deleted VALUES (?, 'then')").run(X); return real(sql); };
    const r = await call(env, path, body); env.DB.prepare = real; db.prepare('DELETE FROM deleted').run();
    assert.ok(r[0] >= 400, `${path} ${r}`); assert.equal(db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n, 0, table);
  };
  await racing('/api/save', { id: X, rev: 0, data: DATA }, 'saves');
  await racing('/api/profile', { id: X, terms: TERMS, band: 'adult' }, 'players');
});

// A started friend cup of the host h (Y unless given) and the rest of Y, X, C, D (#262), each with a push token: Expo's
// API is a stub of global fetch.
async function cupOn(t, h = 'Y') {
  const s = setup(), sent = [], ks = h + 'YXCD'.replace(h, ''), H = h.repeat(26);
  t.mock.method(globalThis, 'fetch', async (url, init) => { const body = JSON.parse(init.body); sent.push(...body); return Response.json({ data: body.map(() => ({ status: 'ok' })) }); });
  const ps = {};
  for (const k of ks) {
    ps[k] = await player(s.env, k.repeat(26), `Pl${k}`);
    await call(s.env, '/api/push', { id: k.repeat(26), token: `ExponentPushToken[${k}]`, platform: 'ios' });
    if (k !== h) await call(s.env, '/api/friend', { id: H, add: ps[k].code });
  }
  const [, { cup }] = await call(s.env, '/api/cup', { id: H, make: { game: 8, best: 1, callAll: false, to: [...ks.slice(1)].map(k => ps[k].pid) } });
  for (const k of ks.slice(1)) await call(s.env, '/api/cup', { id: k.repeat(26), accept: cup });
  await call(s.env, '/api/cup', { id: H, start: cup });
  const rows = () => s.db.prepare('SELECT * FROM matches WHERE cup = ? ORDER BY slot').all(cup).map(r => ({ ...r }));
  const end = (code, winner) => s.db.prepare('UPDATE matches SET winner = ?, ended = ?, came = 3 WHERE code = ?').run(winner, Date.now(), code);
  const view = async () => (await call(s.env, '/api/cups', { id: Y }))[1].cups.find(c => c.cup === cup);
  return { ...s, sent, ps, cup, rows, end, view, x: ps.X.pid };
}

test('a running cup: the account loses its match there, the cup moves on at once, and its seat stays for the others', async t => {
  const s = await cupOn(t), rows = s.rows(), mine = rows.find(r => r.host === s.x || r.guest === s.x), other = rows.find(r => r !== mine);
  s.end(other.code, 0); s.sent.length = 0;
  assert.deepEqual(await call(s.env, '/api/forget', { id: X }), [200, { ok: true }]);
  const lost = s.rows().find(r => r.code === mine.code), them = mine.host === s.x ? mine.guest : mine.host;
  assert.deepEqual([lost.winner, lost.ended !== null], [mine.host === s.x ? 1 : 0, true], 'lost by the account');
  assert.deepEqual(s.sent.map(m => m.to).sort(), [them, other.host].map(p => `ExponentPushToken[${Object.keys(s.ps).find(k => s.ps[k].pid === p)}]`).sort(), 'the final is made and its two players pushed');
  const v = await s.view();
  assert.deepEqual([v.state, v.entrants.length, v.res[mine.slot].w], ['on', 4, mine.host === s.x ? 1 : 0], 'the bracket keeps the seat');
  assert.ok(!v.entrants.some(e => e.name === 'PlX'), 'with no name of the account');
});

test('a cup match the account would play later is lost at once when it is made', async t => {
  const s = await cupOn(t), rows = s.rows(), mine = rows.find(r => r.host === s.x || r.guest === s.x), other = rows.find(r => r !== mine);
  s.end(mine.code, mine.host === s.x ? 0 : 1); // the account won its first match
  assert.deepEqual(await call(s.env, '/api/forget', { id: X }), [200, { ok: true }]);
  s.end(other.code, 0);
  const v = await s.view(), final = s.rows().find(r => r.slot === 2);
  assert.deepEqual([v.state, v.res[2]?.w, final.ended !== null], ['over', final.host === s.x ? 1 : 0, true], 'the final is the other player\'s');
});

test('a cup under way keeps only the account\'s public id: its seat, lost and quit, its matches there, and the cup it hosts', async t => {
  const s = await cupOn(t, 'X');
  assert.deepEqual(await call(s.env, '/api/forget', { id: X }), [200, { ok: true }]);
  assert.deepEqual(holding(s.db, X, s.x, 'x@example.com'), { ...Object.fromEntries(Object.keys(BY).map(t => [t, 0])), matches: 1, cups: 1, cup_players: 1 },
    'the one exception to nothing left (delete.html says so)');
  assert.deepEqual(s.db.prepare('SELECT quit FROM cup_players WHERE pid = ?').get(s.x).quit, 1);
  assert.equal((await s.view()).entrants.find(e => e.pid === s.x).name, generated(s.x), 'a made-up name, not theirs');
});
