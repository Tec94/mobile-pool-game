// Jack's cheat tools (#260): site/scripts/admin.mjs builds the SQL that npm run flags, wipe, ban, unban and costs run
// against D1 with wrangler (never run here). Its SQL is run on the real schema (test/d1.mjs), and the Worker and its match
// and queue servers (test/do.mjs) then see the change.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { durable } from './do.mjs';
import worker, { Match, Queue } from '../worker.js';
import { d1 } from './d1.mjs';
import { GOLDEN, PROTOCOL, TERMS } from '../../src/online/protocol.ts';
import { done, report, sql } from '../scripts/admin.mjs';

const open = () => ({ limit: async () => ({ success: true }) });
const A = 'A'.repeat(26), B = 'B'.repeat(26), C = 'C'.repeat(26);
const call = async (env, path, body) => { const r = await worker.fetch(new Request(`https://runout.win${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), env); return [r.status, await r.json()]; };
const hello = id => ({ t: 'hello', v: PROTOCOL, golden: GOLDEN, id });
const say = (ws, m) => ws.send(JSON.stringify(m));
const msgs = ws => ws.got.filter(s => s !== 'pong').map(s => JSON.parse(s)).filter(m => m.t !== 'clock');

// Alice, Bob and Carol took the terms; Alice and Bob are friends. sh(cmd, pid) runs the script's SQL for it.
async function setup(t) {
  const DB = d1(), env = { DB, SAVES: open(), SOCKET: open(), CREATE: open(), REDEEM: open(), SIGNIN: open(), RC_SECRET: 'off' };
  for (const [id, name] of [[A, 'Alice'], [B, 'Bob'], [C, 'Carol']]) await call(env, '/api/profile', { id, terms: TERMS, band: 'adult', name });
  await call(env, '/api/friend', { id: A, add: (await call(env, '/api/profile', { id: B }))[1].code });
  const pid = id => DB.db.prepare('SELECT pid FROM players WHERE id = ?').get(id).pid;
  const q = durable(t, Queue, env);
  env.QUEUE = { idFromName: n => n, get: () => ({ fetch: req => q.obj.fetch(req) }) };
  const join = async (id, q = '') => { const w = (await worker.fetch(new Request(`https://runout.win/api/queue${q}`, { headers: { upgrade: 'websocket' } }), env)).webSocket; await say(w, hello(id)); return w; };
  const sh = (cmd, p) => DB.db.exec(sql(cmd, p, 1_700_000_000_000));
  return { env, DB, pid, join, sh };
}

test('a banned player is refused at the queue with a sentence that says so, for good', async t => {
  const s = await setup(t);
  s.sh('ban', s.pid(A));
  const w = await s.join(A), [m] = msgs(w);
  assert.equal(m?.error, 'banned');
  assert.match(m.message, /support@runout\.win/);
  assert.equal(w.closeCode, 4400);
  assert.deepEqual(msgs(await s.join(C)), [], 'another player waits as before');
  assert.equal(msgs(await s.join(A, '?q=ranked9'))[0]?.error, 'banned', 'and at the ranked 9-ball queue');
});

test('a banned player cannot invite or take an invite, is refused by the match server, and is off the boards', async t => {
  const s = await setup(t), bob = s.pid(B);
  const [, { match }] = await call(s.env, '/api/invite', { id: A, to: bob, game: 8, race: 1, callAll: true });
  await call(s.env, '/api/invite', { id: B, accept: match });
  await call(s.env, '/api/score', { id: A, cups: 3, unbeaten: 2 });
  const [, back] = await call(s.env, '/api/invite', { id: B, to: s.pid(A), game: 8, race: 1, callAll: true });
  s.sh('ban', s.pid(A));
  assert.deepEqual(await call(s.env, '/api/invite', { id: A, to: bob, game: 8, race: 1, callAll: true }), [403, { error: 'banned' }]);
  assert.deepEqual(await call(s.env, '/api/invite', { id: A, accept: back.match }), [403, { error: 'banned' }]);
  assert.deepEqual(await call(s.env, '/api/invite', { id: B, to: s.pid(A), game: 8, race: 1, callAll: true }), [404, { error: 'none' }], 'to Bob, as a stranger: the ban is not shown');
  t.mock.timers.reset(); const h = durable(t, Match, s.env); s.env.MATCH = { idFromName: n => n, get: () => ({ fetch: req => h.obj.fetch(req) }) };
  const w = (await worker.fetch(new Request(`https://runout.win/api/match?m=${match}`, { headers: { upgrade: 'websocket' } }), s.env)).webSocket;
  await say(w, hello(A));
  assert.deepEqual([msgs(w)[0]?.error, w.closeCode], ['banned', 4400]);
  assert.deepEqual(await call(s.env, '/api/score', { id: A, cups: 4, unbeaten: 2 }), [403, { error: 'banned' }]);
  assert.equal(s.DB.db.prepare('SELECT COUNT(*) AS n FROM scores WHERE pid = ?').get(s.pid(A)).n, 0, 'the ban took their scores off');
});

test('a banned player who signs in on a new install, keeping its progress, is still banned there; unban lets them back', async t => {
  const s = await setup(t), D = 'D'.repeat(26), mail = [];
  Object.assign(s.env, { SEND: open(), SENDTOTAL: open(), EMAIL: { send: async m => { mail.push(m); } } });
  const signin = async (id, more) => {
    await call(s.env, '/api/code', { email: 'alice@example.com' });
    s.DB.db.prepare('UPDATE email_codes SET expires_at = expires_at - 61000').run(); // the next code may go a minute on
    return call(s.env, '/api/signin', { id, provider: 'email', email: 'alice@example.com', code: mail.at(-1).text.match(/\b\d{6}\b/)[0], band: 'adult', ...more });
  };
  assert.deepEqual(await signin(A), [200, { id: A }]);
  s.sh('ban', s.pid(A));
  await call(s.env, '/api/profile', { id: D, terms: TERMS, band: 'adult' });
  assert.equal((await signin(D))[0], 409, 'which progress to keep');
  assert.deepEqual(await signin(D, { keep: 'device' }), [200, { id: D, moved: false }]);
  assert.equal(msgs(await s.join(D))[0]?.error, 'banned', 'the login came with the ban');
  s.sh('unban', s.pid(A));
  assert.equal(msgs(await s.join(D))[0]?.error, 'banned', 'unbanning the old player is not this one');
  s.sh('unban', s.pid(D));
  assert.deepEqual(msgs(await s.join(D)), [], 'unbanned: waiting for a player');
});

test('a player id is checked before it goes in any SQL: nothing else gets through', () => {
  for (const bad of ["AAAAAAAAAAAA'; DROP TABLE players; --", 'AAAAAAAAAAA', 'AAAAAAAAAAAAA', 'AAAAAAAAAAAI', '', undefined, 5])
    for (const cmd of ['wipe', 'ban', 'unban']) assert.throws(() => sql(cmd, bad), /not a player id/, `${cmd} ${bad}`);
  assert.match(sql('ban', ' abcdefghjkmn '), /'ABCDEFGHJKMN'/, 'typed in lower case, with spaces');
  assert.throws(() => sql('drop'), /unknown command/);
});

test('wipe, ban and unban say when no player has the id; wrangler answers each statement\'s rows, the first the count', async t => {
  const s = await setup(t), a = s.pid(A);
  // wrangler d1 execute --json: one result a statement, as Cloudflare's D1 query API answers them.
  const out = (cmd, p) => sql(cmd, p).split(';').filter(q => q.trim()).map(q => ({ results: /^\s*SELECT/.test(q) ? s.DB.db.prepare(q).all() : [] }));
  for (const cmd of ['wipe', 'ban', 'unban']) {
    assert.equal(done(cmd, 'zzzzzzzzzzzz', out(cmd, 'ZZZZZZZZZZZZ')), `${cmd} ZZZZZZZZZZZZ: no such player`);
    assert.equal(done(cmd, a, out(cmd, a)), `${cmd} ${a}: done`);
  }
});

test('a wipe puts both games\' ranked ratings back to the start and takes the player off both ranked boards; the boards\' counts follow', async t => {
  const s = await setup(t), a = s.pid(A), b = s.pid(B);
  s.DB.db.prepare("INSERT INTO ratings (pid, game, r, rd, vol, pts, season) VALUES (?, 8, 2100, 60, 0.05, 2050, 1), (?, 9, 1900, 70, 0.05, 1850, 1), (?, 8, 1600, 90, 0.06, 1600, 1)").run(a, a, b);
  s.DB.db.prepare("INSERT INTO scores (board, pid, score, t) VALUES ('ranked8', ?, 2050, -1), ('ranked9', ?, 1850, -1), ('ranked8', ?, 1600, -1), ('daily', ?, 4, -1)").run(a, a, b, a);
  s.DB.db.prepare('INSERT INTO accuracy (pid, shots, pots, off, off2, n, t, t2, flagged) VALUES (?, 90, 70, 70, 80, 90, 45, 30, 1)').run(a);
  s.sh('wipe', a);
  for (const game of [8, 9]) assert.deepEqual({ ...s.DB.db.prepare('SELECT r, rd, vol, pts, season FROM ratings WHERE pid = ? AND game = ?').get(a, game) }, { r: 1500, rd: 350, vol: 0.06, pts: 1500, season: 1 }, `${game}-ball`);
  assert.equal(s.DB.db.prepare("SELECT COUNT(*) AS n FROM scores WHERE pid = ? AND board = 'ranked9'").get(a).n, 0, 'off the 9-ball board too');
  const [, top] = await call(s.env, '/api/board', { id: B, board: 'ranked8', view: 'top', n: 10 });
  assert.deepEqual(top.rows.map(r => [r.pid, r.rank]), [[b, 1]], 'Bob first: nobody is counted above him');
  assert.equal(s.DB.db.prepare("SELECT COUNT(*) AS n FROM scores WHERE pid = ? AND board = 'daily'").get(a).n, 1, 'the other boards are kept');
  assert.equal(s.DB.db.prepare('SELECT COUNT(*) AS n FROM accuracy WHERE pid = ?').get(a).n, 0, 'the stats start again, so a flag means new shots');
  assert.equal(s.DB.db.prepare('SELECT r FROM ratings WHERE pid = ?').get(b).r, 1600, 'nobody else');
});

test('flags lists the flagged players, newest first, with what Jack needs to judge them', async t => {
  const s = await setup(t), [a, b, c] = [A, B, C].map(s.pid);
  const put = s.DB.db.prepare('INSERT INTO accuracy (pid, shots, pots, off, off2, n, t, t2, flagged) VALUES (?, 80, 50, ?, ?, 4, ?, ?, ?)');
  put.run(a, 100, 250, 2, 1.25, Date.parse('2026-12-20T10:00:00Z')); // misses 2 mm on average, sd 1; decisions 0.5 s, sd 0.25
  put.run(b, 1000, 30000, 40, 416, null);
  put.run(c, 50, 50, 8, 16, Date.parse('2026-12-21T10:00:00Z'));
  s.DB.db.prepare("INSERT INTO ratings (pid, game, r, rd, vol, pts, season) VALUES (?, 8, 2100, 60, 0.05, 2050.4, 1), (?, 9, 1700, 80, 0.05, 1690.6, 1)").run(a, a);
  s.sh('ban', c);
  const rows = s.DB.db.prepare(sql('flags')).all();
  assert.deepEqual(report(rows), [
    { pid: c, name: 'Carol', flagged: '2026-12-21', shots: 80, pots: 50, 'miss mm': '1.0 ± 0.0', decisions: 4, 's to shoot': '2.0 ± 0.0', pts8: null, pts9: null, banned: true },
    { pid: a, name: 'Alice', flagged: '2026-12-20', shots: 80, pots: 50, 'miss mm': '2.0 ± 1.0', decisions: 4, 's to shoot': '0.5 ± 0.3', pts8: 2050, pts9: 1691, banned: false }]);
});

test('costs lists the cost guard\'s projections, the latest first', async t => {
  const s = await setup(t);
  s.DB.db.prepare("INSERT INTO costs (day, usd, alerted) VALUES ('2026-12-14', 12.5, 0), ('2026-12-15', 17.6, 15)").run();
  assert.deepEqual(s.DB.db.prepare(sql('costs')).all().map(r => r.day), ['2026-12-15', '2026-12-14']);
});

test('the deploy check fails on any table or column of schema.sql that the live DB misses', () => {
  const { db } = d1(), q = sql('tables');
  db.exec(q);
  for (const { name } of db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all()) {
    const { db: live } = d1();
    live.exec(`DROP TABLE ${name}`);
    assert.throws(() => live.exec(q), RegExp(`no such table: ${name}`));
  }
  const { db: old } = d1();
  old.exec('ALTER TABLE matches DROP COLUMN came');
  assert.throws(() => old.exec(q), /no such column: came/);
});
