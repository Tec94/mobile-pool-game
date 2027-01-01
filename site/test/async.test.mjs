// Turn-by-turn friend games (#254): POST /api/push registers a device's Expo push token, an invite and a turn that passes
// to a player push to their devices, POST /api/games lists the running ones, and the match server gives each turn 24 h.
// Through the Worker's fetch over the real schema on node:sqlite (test/d1.mjs), the match server on test/do.mjs; Expo's
// push API is a stub of global fetch: no test reaches the network.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import worker, { Match } from '../worker.js';
import { d1 } from './d1.mjs';
import { durable } from './do.mjs';
import { GOLDEN, parse, PROTOCOL, TERMS, TURN_MS } from '../../src/online/protocol.ts';
import { LIVE } from '../../src/online/fixtures.ts';
import { begin, play } from '../../src/online/replay.ts';

const open = () => ({ limit: async () => ({ success: true }) });
const setup = () => { const DB = d1(); return { db: DB.db, env: { DB, SAVES: open(), SOCKET: open(), CREATE: open(), REDEEM: open() } }; };
const call = async (env, path, body) => {
  const r = await worker.fetch(new Request(`https://runout.win${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), env);
  return [r.status, await r.json()];
};
const player = async (env, id, name) => ({ id, ...(await call(env, '/api/profile', { id, terms: TERMS, band: 'adult', name }))[1] });
const A = 'A'.repeat(26), B = 'B'.repeat(26);
const RULES = { game: 8, race: 1, callAll: false };
const tok = k => `ExponentPushToken[${k}]`;
// Expo's push API, stubbed: every request it got (url, headers, body), and its answer for each message (ok unless said).
function expo(t, answer = () => ({ status: 'ok', id: 'x' })) {
  const sent = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const body = JSON.parse(init.body);
    sent.push({ url: String(url), auth: new Headers(init.headers).get('authorization'), body });
    return Response.json({ data: body.map(answer) });
  });
  return sent;
}
async function two() {
  const s = setup(), a = await player(s.env, A, 'Alice'), b = await player(s.env, B, 'Bob');
  await call(s.env, '/api/friend', { id: A, add: b.code });
  return { ...s, a, b };
}

test('a device registers its push token; an invite pushes to the guest\'s devices, live or turn by turn', async t => {
  const { env, a, b } = await two(), sent = expo(t);
  assert.deepEqual(await call(env, '/api/push', { id: B, token: tok('bob1'), platform: 'ios' }), [200, { ok: true }]);
  const [, { match }] = await call(env, '/api/invite', { id: A, to: b.pid, ...RULES, async: true });
  assert.equal(sent.length, 1);
  assert.equal(sent[0].url, 'https://exp.host/--/api/v2/push/send');
  assert.deepEqual(sent[0].body.map(m => [m.to, m.data]), [[tok('bob1'), { match }]]);
  assert.match(sent[0].body[0].body, /Alice/);
});

test('a turn-by-turn invite is listed as one, stays open a day, and a new invite to another friend leaves it', async t => {
  expo(t);
  const { env, db, a, b } = await two(), c = await player(env, 'C'.repeat(26), 'Carol');
  await call(env, '/api/friend', { id: A, add: c.code });
  const [, { match }] = await call(env, '/api/invite', { id: A, to: b.pid, ...RULES, async: true });
  await call(env, '/api/invite', { id: A, to: c.pid, ...RULES, async: true });
  assert.deepEqual((await call(env, '/api/invites', { id: B }))[1].invites.map(i => [i.match, i.async]), [[match, true]]);
  db.prepare('UPDATE matches SET created = created - 23 * 3600000').run();
  assert.deepEqual(await call(env, '/api/invite', { id: B, accept: match }), [200, { match }], 'open after 23 h');
  const [, { match: live }] = await call(env, '/api/invite', { id: A, to: c.pid, ...RULES });
  assert.equal((await call(env, '/api/invites', { id: 'C'.repeat(26) }))[1].invites.map(i => [i.match, i.async]).join(), [live, false].join(), 'the live invite replaced the open async one to the same friend');
  db.prepare('UPDATE matches SET created = created - 3600001 WHERE code = ?').run(live);
  const [, { match: old }] = await call(env, '/api/invite', { id: A, to: c.pid, ...RULES, async: true });
  db.prepare('UPDATE matches SET created = created - 24 * 3600000 - 1 WHERE code = ?').run(old);
  assert.deepEqual(await call(env, '/api/invite', { id: 'C'.repeat(26), accept: old }), [404, { error: 'none' }], 'gone after a day');
  assert.equal((await call(env, '/api/invite', { id: A, to: b.pid, ...RULES, async: 'yes' }))[0], 400);
});

// A turn-by-turn game of LIVE's rules: Alice invites Bob, both with a phone registered for push, and Bob accepts. h is the
// match's Durable Object, reached through the Worker's /api/match as the app reaches it; sent = the pushes after the accept.
async function game(t) {
  const sent = expo(t), s = await two(), { env } = s, h = durable(t, Match, env); // first: its clock is the test's from here
  for (const [id, k] of [[A, 'alice'], [B, 'bob']]) await call(env, '/api/push', { id, token: tok(k), platform: 'android' });
  const { seed, ...rules } = LIVE.setup, [, { match: code }] = await call(env, '/api/invite', { id: A, to: s.b.pid, ...rules, async: true });
  s.db.prepare('UPDATE matches SET seed = ?').run(seed);
  await call(env, '/api/invite', { id: B, accept: code });
  sent.length = 0;
  env.MATCH = { idFromName: n => n, get: () => ({ fetch: req => h.obj.fetch(req) }) };
  const connect = async () => (await worker.fetch(new Request(`https://runout.win/api/match?m=${code}`, { headers: { upgrade: 'websocket' } }), env)).webSocket;
  return { ...s, sent, h, code, connect };
}
const hello = id => ({ t: 'hello', v: PROTOCOL, golden: GOLDEN, id });
const msgs = ws => ws.got.splice(0).filter(m => m !== 'pong').map(m => JSON.parse(m));
const say = (ws, m) => ws.send(JSON.stringify(m));
const pushed = sent => sent.splice(0).flatMap(r => r.body.map(m => [m.to, m.data.match]));
const row = (db, code) => ({ ...db.prepare('SELECT turn, due, winner, ended IS NOT NULL AS ended FROM matches WHERE code = ?').get(code) });

test('a turn-by-turn game starts with the first player in, gives each turn 24 h with no shot clock or grace, and pushes the player whose turn it is', async t => {
  const s = await game(t), t0 = Date.now(), b = await s.connect();
  await say(b, hello(B));
  const first = msgs(b);
  assert.deepEqual(first.map(m => m.t), ['sync', 'clock'], 'Bob is in alone: the match is on');
  assert.deepEqual([first[0].seat, first[0].async, typeof parse(first[0])], [1, true, 'object'], 'the sync says turn by turn');
  assert.deepEqual(first[1], { t: 'clock', left: TURN_MS, away: [0, 0] });
  assert.equal(typeof parse(first[1]), 'object', 'the app reads the day-long clock');
  assert.deepEqual([pushed(s.sent), row(s.db, s.code)], [[], { turn: 0, due: t0 + TURN_MS, winner: null, ended: 0 }], 'Alice breaks: the accept pushed her already, so no second push');
  b.close();
  await s.h.advance(5 * 3600_000);
  const a = await s.connect();
  await say(a, hello(A));
  assert.deepEqual(msgs(a).map(m => m.t === 'clock' ? m : m.t), ['sync', { t: 'clock', left: TURN_MS - 5 * 3600_000, away: [0, 0] }], 'her break\'s clock ran on while no one was there');
  await say(a, LIVE.log[0]); // the soft break: Bob owes the pick
  const roll = play(LIVE.setup, begin(LIVE.setup), LIVE.log[0]).roll;
  assert.deepEqual([pushed(s.sent), row(s.db, s.code)], [[[tok('bob'), s.code]], { turn: 1, due: Date.now() + TURN_MS + roll, winner: null, ended: 0 }]);
  a.close(); s.h.hibernate();
  await s.h.advance(TURN_MS + roll - 1);
  assert.equal(row(s.db, s.code).ended, 0, 'Bob has the whole day');
  await s.h.advance(1);
  assert.deepEqual([row(s.db, s.code).winner, row(s.db, s.code).ended, await s.h.storage.get('end')], [0, 1, { winner: 0, why: 'forfeit' }], 'his turn ran out: Alice wins');
  assert.deepEqual(s.sent.splice(0).flatMap(r => r.body.map(m => [m.to, m.body])), [[tok('alice'), 'You won against Bob.'], [tok('bob'), 'You lost against Alice.']], 'neither is there: both are told');
});

test('the Games list: each running turn-by-turn game, the friend, and whose turn it is with the time it has left', async t => {
  const s = await game(t), { env } = s, list = id => call(env, '/api/games', { id });
  const one = (mine, left) => ({ match: s.code, with: { pid: mine ? s.b.pid : s.a.pid, name: mine ? 'Bob' : 'Alice' }, game: 8, race: 2, callAll: true, mine, left });
  assert.deepEqual(await list(A), [200, { games: [one(true, TURN_MS)] }], 'taken, not started: the host breaks, the day running from the accept');
  const c = await player(env, 'C'.repeat(26), 'Carol');
  await call(env, '/api/friend', { id: A, add: c.code });
  await call(env, '/api/invite', { id: A, to: c.pid, ...RULES, async: true }); // open: on Carol's invites, not a game yet
  const [, { match: live }] = await call(env, '/api/invite', { id: B, to: s.a.pid, ...RULES });
  await call(env, '/api/invite', { id: A, accept: live }); // a live match is no game here
  const b = await s.connect();
  await say(b, hello(B));
  await s.h.advance(3600_000);
  assert.deepEqual([await list(A), await list(B)], [[200, { games: [one(true, TURN_MS - 3600_000)] }], [200, { games: [one(false, TURN_MS - 3600_000)] }]]);
  await say(b, { t: 'concede' });
  assert.deepEqual(await list(A), [200, { games: [] }], 'over');
  s.db.prepare('INSERT INTO merged (id, at) VALUES (?, ?)').run(B, 'x');
  assert.deepEqual([await list(B), await list('D'.repeat(26)), (await list('x'))[0]], [[410, { error: 'merged' }], [403, { error: 'terms' }], 400]);
});

test('push tokens: the 5 newest a player, a token moves to the last player to register it, forget deletes them; bad input is refused before any query', async t => {
  const { env, db, a, b } = await two(), sent = expo(t), tokens = id => db.prepare('SELECT token FROM push WHERE id = ? ORDER BY token').all(id).map(r => r.token);
  t.mock.timers.enable({ apis: ['Date'], now: 1000 });
  for (const k of [1, 2, 3, 4, 5, 6]) { t.mock.timers.tick(1); await call(env, '/api/push', { id: B, token: tok(`b${k}`), platform: 'android' }); }
  assert.deepEqual(tokens(B), [2, 3, 4, 5, 6].map(k => tok(`b${k}`)), 'the oldest went');
  await call(env, '/api/push', { id: A, token: tok('b6'), platform: 'ios' }); // the phone signed in as Alice now
  assert.deepEqual([tokens(B).length, tokens(A)], [4, [tok('b6')]]);
  await call(env, '/api/invite', { id: A, to: b.pid, ...RULES });
  assert.equal(sent[0].body.length, 4, 'every device of Bob\'s');
  assert.deepEqual(await call(env, '/api/forget', { id: B }), [200, { ok: true }]);
  assert.deepEqual(tokens(B), []);
  const shut = { ...env, DB: { prepare: () => { throw Error('queried'); }, batch: () => { throw Error('queried'); } } };
  for (const body of [{ id: 'x', token: tok('k'), platform: 'ios' }, { id: A, token: 'k', platform: 'ios' }, { id: A, token: tok('k'), platform: 'web' },
    { id: A, token: tok(''), platform: 'ios' }, { id: A, token: tok('a b'), platform: 'ios' }, { id: A, token: tok('k'.repeat(101)), platform: 'ios' }, { id: A, platform: 'ios' }])
    assert.equal((await call(shut, '/api/push', body))[0], 400, JSON.stringify(body));
  assert.deepEqual(await call(env, '/api/push', { id: 'D'.repeat(26), token: tok('d'), platform: 'ios' }), [403, { error: 'terms' }]);
  db.prepare('INSERT INTO merged (id, at) VALUES (?, ?)').run(A, 'x');
  assert.deepEqual(await call(env, '/api/push', { id: A, token: tok('a'), platform: 'ios' }), [410, { error: 'merged' }]);
});

test('a push Expo answers DeviceNotRegistered for deletes that token; Expo down or slow never fails the invite; EXPO_TOKEN goes as a bearer', async t => {
  const { env, db, a, b } = await two();
  for (const k of ['gone', 'kept']) await call(env, '/api/push', { id: B, token: tok(k), platform: 'ios' });
  const sent = expo(t, m => (m.to === tok('gone') ? { status: 'error', message: 'x', details: { error: 'DeviceNotRegistered' } } : { status: 'error', details: { error: 'MessageRateExceeded' } }));
  await call({ ...env, EXPO_TOKEN: 'sekrit' }, '/api/invite', { id: A, to: b.pid, ...RULES });
  assert.equal(sent[0].auth, 'Bearer sekrit');
  assert.deepEqual(db.prepare('SELECT token FROM push').all().map(r => r.token), [tok('kept')]);
  t.mock.method(globalThis, 'fetch', async () => { throw Error('down'); });
  assert.equal((await call(env, '/api/invite', { id: A, to: b.pid, ...RULES }))[0], 200);
});

test('turn by turn, a player who is there is not pushed, and one who leaves mid-turn has no grace to lose: their day runs on', async t => {
  const s = await game(t), a = await s.connect(), b = await s.connect();
  await say(a, hello(A)); await say(b, hello(B));
  pushed(s.sent);
  await say(a, LIVE.log[0]); // Bob's pick, and he is here
  assert.deepEqual(pushed(s.sent), []);
  msgs(a);
  await b.drop();
  await s.h.advance(TURN_MS - 1);
  assert.deepEqual([msgs(a).filter(m => m.t === 'clock').map(m => m.away), row(s.db, s.code).ended], [[[0, 0]], 0], 'no grace runs');
});

test('a rematch of a turn-by-turn game is turn by turn too: its breaker, gone, is pushed, and its day starts now', async t => {
  const s = await game(t), a = await s.connect(), b = await s.connect();
  await say(a, hello(A)); await say(b, hello(B));
  await say(b, { t: 'concede' });
  await say(b, { t: 'rematch' }); await b.close(); // Bob asks, then goes
  pushed(s.sent);
  await say(a, { t: 'rematch' });
  const { code } = msgs(a).find(m => m.t === 'rematch' && m.code);
  assert.deepEqual({ ...s.db.prepare('SELECT host, async FROM matches WHERE code = ?').get(code) }, { host: s.b.pid, async: 1 });
  assert.deepEqual([pushed(s.sent), row(s.db, code)], [[[tok('bob'), code]], { turn: 0, due: Date.now() + TURN_MS, winner: null, ended: 0 }], 'Bob breaks: told, and the game leaves the list if nobody opens it');
});

test('a turn-by-turn host in before the invite is taken waits for it; once taken, the host\'s next hello starts the game, once', async t => {
  const s = await game(t);
  s.db.prepare('UPDATE matches SET accepted = NULL').run();
  const a = await s.connect();
  await say(a, hello(A));
  assert.deepEqual(msgs(a), [], 'not taken yet');
  s.db.prepare('UPDATE matches SET accepted = 1').run();
  const again = await s.connect(); // the app opened again, the waiting socket not closed yet
  await say(again, hello(A));
  assert.deepEqual(msgs(again).map(m => m.t), ['sync', 'clock']);
  const b = await s.connect();
  await say(b, hello(B));
  assert.deepEqual([msgs(b).map(m => m.t), msgs(again).map(m => m.t)], [['sync', 'clock'], ['clock']], 'Bob joins the game on: it is not started again');
});

test('an accepted turn-by-turn invite starts the host\'s day and pushes the host; a game a day and 5 min past its turn leaves the Games list', async t => {
  const sent = expo(t), { env, db, b } = await two(), list = id => call(env, '/api/games', { id });
  t.mock.timers.enable({ apis: ['Date'], now: 1_700_000_000_000 });
  await call(env, '/api/push', { id: A, token: tok('alice'), platform: 'ios' });
  const [, { match }] = await call(env, '/api/invite', { id: A, to: b.pid, ...RULES, async: true });
  sent.length = 0;
  await call(env, '/api/invite', { id: B, accept: match });
  assert.deepEqual([row(db, match), pushed(sent)], [{ turn: 0, due: Date.now() + TURN_MS, winner: null, ended: 0 }, [[tok('alice'), match]]]);
  const [, { match: live }] = await call(env, '/api/invite', { id: A, to: b.pid, ...RULES });
  sent.length = 0;
  await call(env, '/api/invite', { id: B, accept: live });
  assert.deepEqual([row(db, live), pushed(sent)], [{ turn: null, due: null, winner: null, ended: 0 }, []], 'a live match: the host is there, waiting');
  t.mock.timers.tick(TURN_MS + 5 * 60_000);
  assert.equal((await list(A))[1].games.length, 1, '5 min past: the match server may not have run its alarm yet');
  t.mock.timers.tick(1);
  assert.deepEqual([await list(A), await list(B)], [[200, { games: [] }], [200, { games: [] }]], 'nobody came: no game to show');
});

test('a block during a turn-by-turn game ends it, the blocker conceding: no push to either, and the match server keeps D1\'s result', async t => {
  const s = await game(t), a = await s.connect();
  await say(a, hello(A)); // Alice in: her break
  pushed(s.sent); msgs(a);
  assert.deepEqual(await call(s.env, '/api/friend', { id: B, block: s.a.pid }), [200, { friends: [] }]);
  assert.deepEqual(row(s.db, s.code), { turn: 0, due: Date.now() + TURN_MS, winner: 0, ended: 1 }, 'Bob blocked Alice: Alice wins');
  assert.deepEqual([await call(s.env, '/api/games', { id: A }), await call(s.env, '/api/games', { id: B })], [[200, { games: [] }], [200, { games: [] }]]);
  await say(a, LIVE.log[0]); // her break: Bob's turn on the table, but the game is over
  assert.deepEqual(msgs(a).filter(m => m.t === 'end'), [{ t: 'end', winner: 0, why: 'concede' }], 'the match server ends it as D1 has it');
  assert.deepEqual([pushed(s.sent), await s.h.storage.get('ended'), row(s.db, s.code).winner], [[], true, 0], 'no push to the blocker');
  a.close();
  await s.h.advance(2 * TURN_MS);
  assert.deepEqual([row(s.db, s.code).winner, row(s.db, s.code).ended, pushed(s.sent), s.h.alarmErrors], [0, 1, [], []], 'no alarm writes over it');
});

test('a block while nobody is in the game: the turn running out later writes nothing over D1\'s result, and pushes no one', async t => {
  const s = await game(t), a = await s.connect();
  await say(a, hello(A)); // her break, then she goes
  a.close();
  await call(s.env, '/api/friend', { id: B, block: s.a.pid });
  pushed(s.sent);
  await s.h.advance(TURN_MS);
  assert.deepEqual([row(s.db, s.code).winner, row(s.db, s.code).ended, pushed(s.sent)], [0, 1, []], 'Alice won by the block, not lost by the clock');
});

test('an account deleted in a turn-by-turn game ends it: the other player is pushed the win', async t => {
  const s = await game(t), b = await s.connect();
  await say(b, hello(B)); await b.close();
  s.sent.length = 0;
  await call(s.env, '/api/forget', { id: B });
  assert.deepEqual(s.sent.flatMap(r => r.body.map(m => [m.to, m.body])), [[tok('alice'), 'You won against Bob.']]);
  await s.h.advance(2 * TURN_MS);
  assert.equal(s.sent.length, 1, 'and no more');
  const a = await s.connect();
  await say(a, hello(A));
  assert.deepEqual(msgs(a).map(m => [m.t, m.winner]), [['sync', undefined], ['end', 0]], 'the push opens the game and its result');
});
