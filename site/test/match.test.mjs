// The match server (#249): the Worker's /api/match and the Match Durable Object driven by protocol messages, over the
// real schema on node:sqlite (test/d1.mjs), with fake WebSocket pairs, DO storage and alarms (test/do.mjs). The client
// side is src/online/match.ts, fed here the messages this server sends: both must agree on every table.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { durable } from './do.mjs';
import worker, { Match } from '../worker.js';
import { d1 } from './d1.mjs';
import { EQUAL, GOLDEN, PROTOCOL, TERMS } from '../../src/online/protocol.ts';
import { LIVE, NINE, stale } from '../../src/online/fixtures.ts';
import { start, step } from '../../src/online/match.ts';
import { begin, play, stateHash } from '../../src/online/replay.ts';

const open = () => ({ limit: async () => ({ success: true }) });
const A = 'A'.repeat(26), B = 'B'.repeat(26), C = 'C'.repeat(26);
const post = async (env, path, body) => (await worker.fetch(new Request(`https://runout.win${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), env)).json();
const hello = id => ({ t: 'hello', v: PROTOCOL, golden: GOLDEN, id });
// Alice invites her friend Bob to `match` (its rules and seed set on the row) and Bob accepts; Carol is a stranger. h is
// the match's Durable Object, reached through the Worker's /api/match as the app reaches it.
async function setup(t, match = LIVE, accept = true, stats) {
  const DB = d1(), env = { DB, SAVES: open(), CREATE: open(), REDEEM: open() };
  for (const [id, name] of [[A, 'Alice'], [B, 'Bob'], [C, 'Carol']]) await post(env, '/api/profile', { id, terms: TERMS, band: 'adult', name });
  const b = await post(env, '/api/profile', { id: B });
  await post(env, '/api/friend', { id: A, add: b.code });
  const { match: code } = await post(env, '/api/invite', { id: A, to: b.pid, game: match.setup.game, race: match.setup.race, callAll: match.setup.callAll, stats });
  DB.db.prepare('UPDATE matches SET seed = ?').run(match.setup.seed);
  if (accept) await post(env, '/api/invite', { id: B, accept: code });
  const h = durable(t, Match, env);
  env.MATCH = { idFromName: n => n, get: () => ({ fetch: req => h.obj.fetch(req) }) };
  const connect = async (headers = {}) => (await worker.fetch(new Request(`https://runout.win/api/match?m=${code}`, { headers: { upgrade: 'websocket', ...headers } }), env)).webSocket;
  return { env, DB, h, code, connect };
}
const got = ws => ws.got.map(s => JSON.parse(s));
const take = ws => ws.got.splice(0).map(m => JSON.parse(m)); // the messages so far, and the list emptied
const say = (ws, m) => ws.send(JSON.stringify(m));
// Both players in: their sockets and what each was sent on joining.
async function both(s) {
  const a = await s.connect(), b = await s.connect();
  await say(a, hello(A)); await say(b, hello(B));
  return { a, b, first: [take(a), take(b)] };
}
const hashes = ({ setup, log }) => { let t = begin(setup); return log.map(s => (t = play(setup, t, s), stateHash(t.B, t.s))); };

test('the host waits for the guest; once both are in, each gets the match with its own seat', async t => {
  const s = await setup(t), a = await s.connect();
  await say(a, hello(A));
  assert.deepEqual(got(a), [], 'the guest is not in yet');
  const b = await s.connect();
  await say(b, hello(B));
  const t0 = begin(LIVE.setup), sync = seat => ({ t: 'sync', seat, names: ['Alice', 'Bob'], ...LIVE.setup, log: [], hash: stateHash(t0.B, t0.s) });
  assert.deepEqual([got(a), got(b)], [[sync(0)], [sync(1)]]);
});

test('a step goes to the opponent before the server plays it; both get the ruling, the same hashes the client works out', async t => {
  const s = await setup(t), { a, b, first } = await both(s), H = hashes(LIVE);
  let net = step(start(hello(A)), first[0][0]).net; // Alice's client, fed what the server sends her
  for (const [k, st] of LIVE.log.entries()) {
    const [me, them] = k === 0 || k === 3 ? [a, b] : [b, a]; // the soft break hands Bob the pick and the shot, his foul hands Alice the ball in hand
    await say(me, st);
    const sent = take(them), mine = take(me);
    assert.deepEqual(sent.map(m => m.t), [st.t, 'turn'], `step ${k}: the step, then the ruling`);
    assert.deepEqual([sent[0], sent[1].turn, sent[1].stateHash], [st, k, H[k]]);
    assert.deepEqual(mine, [sent[1]], 'the shooter gets the ruling only');
    for (const m of (me === a ? [{ t: 'mine', step: st }, sent[1]] : sent)) { const r = step(net, m); assert.deepEqual(r.send.filter(x => x.t !== st.t), [], `step ${k}: no resync`); net = r.net; }
  }
  assert.equal(stateHash(net.official.B, net.official.s), H[3], 'the client\'s official table is the server\'s');
});

test('a step out of turn, stale or forged is refused and not forwarded; the sender gets the match again', async t => {
  const s = await setup(t), { a, b } = await both(s);
  await say(b, LIVE.log[0]); // Alice breaks, not Bob
  await say(a, { ...LIVE.log[0], turn: 1 }); // not step 1 yet
  await say(a, { t: 'turn', turn: 0, stateHash: '0123456789abcdef', nextPlayer: 0, fouls: [0, 0] }); // a server kind
  await say(a, { t: 'sync', seat: 0, names: ['a', 'b'], ...LIVE.setup, log: [], hash: '0123456789abcdef' });
  await say(a, '{"t":"shot"'); await say(a, { t: 'shot' });
  const errors = ws => got(ws).filter(m => m.t === 'error').map(m => m.error);
  assert.deepEqual([errors(b), got(b).filter(m => m.t === 'sync').length], [['turn'], 1]);
  assert.deepEqual([errors(a), got(a).filter(m => m.t === 'sync').length], [['turn', 'bad', 'bad', 'bad', 'bad'], 1]);
  assert.equal(got(b).filter(m => m.t === 'shot').length, 0, 'nothing reached Bob');
});

test('a ball in hand the rules do not allow there is forwarded, refused after, and both tables are set back', async t => {
  const s = await setup(t), { a, b } = await both(s);
  for (const [k, st] of LIVE.log.slice(0, 3).entries()) await say(k ? b : a, st);
  take(a); take(b);
  const offTable = { ...LIVE.log[3], at: [0.02, 0.02] }; // off the playing surface
  await say(a, offTable);
  const [ta, tb] = [take(a), take(b)];
  assert.deepEqual(tb.map(m => m.t), ['shot', 'sync']);
  assert.deepEqual(ta.map(m => m.t === 'error' ? m.error : m.t), ['step', 'sync']);
  assert.deepEqual([ta[1].log, tb[1].log], [LIVE.log.slice(0, 3), LIVE.log.slice(0, 3)]);
  await say(a, LIVE.log[3]);
  assert.deepEqual(take(b).map(m => m.t), ['shot', 'turn'], 'the right one plays');
});

test('a reconnect, after the server slept, gets every step so far; a hello from another build or another player is refused', async t => {
  const s = await setup(t), { a, b } = await both(s);
  await say(a, LIVE.log[0]);
  s.h.hibernate();
  b.drop();
  const again = await s.connect();
  await say(again, hello(B));
  assert.deepEqual(got(again), [{ t: 'sync', seat: 1, names: ['Alice', 'Bob'], ...LIVE.setup, log: [LIVE.log[0]], hash: hashes({ ...LIVE, log: [LIVE.log[0]] })[0] }]);
  await say(again, LIVE.log[1]);
  assert.deepEqual(take(a).map(m => m.t), ['turn', 'pick', 'turn']);
  for (const [h, error] of [[stale[0], 'version'], [stale[1], 'later'], [hello(C), 'seat'], [hello(undefined), 'seat']]) {
    const ws = await s.connect();
    await say(ws, h);
    assert.deepEqual([got(ws).map(m => m.error), ws.closeCode], [[error], 4400], JSON.stringify(h));
  }
  const quiet = await s.connect();
  await say(quiet, LIVE.log[2]);
  assert.deepEqual([got(quiet).map(m => m.error), quiet.closeCode], [['hello'], 4400], 'a socket that skips the hello is closed');
});

test('a message past the size cap is refused unread; an unseated socket that sends one is closed', async t => {
  const s = await setup(t), { a, b } = await both(s), big = JSON.stringify(hello(A)).replace('{', '{' + ' '.repeat(1100)); // valid JSON, padded
  await a.send(big);
  assert.deepEqual([got(a).map(m => m.error), a.closeCode], [['bad'], null], 'a seated player stays');
  const c = await s.connect();
  await c.send(big);
  assert.deepEqual([got(c).map(m => m.error), c.closeCode], [['bad'], 4400]);
  assert.deepEqual(take(b), [], 'nothing reached the opponent');
});

test('the guest is not seated before accepting the invite', async t => {
  const s = await setup(t, LIVE, false), b = await s.connect();
  await say(b, hello(B));
  assert.deepEqual([got(b).map(m => m.error), b.closeCode], [['seat'], 4400]);
  const a = await s.connect();
  await say(a, hello(A));
  await say(a, LIVE.log[0]);
  assert.deepEqual(got(a).map(m => m.error), ['wait']);
});

test('a hello from an id dropped at a sign-in is refused as merged, and the socket closed for good', async t => {
  const s = await setup(t), b = await s.connect();
  s.DB.db.prepare('INSERT INTO merged (id, at) VALUES (?, ?)').run(B, '2026-12-05T00:00:00.000Z');
  await say(b, hello(B));
  assert.deepEqual([got(b).map(m => m.error), b.closeCode], [['merged'], 4400]);
});

test('after a frame won the next rack is laid, and its break is the other player\'s', async t => {
  const s = await setup(t, NINE), { a, b } = await both(s), brk = { t: 'shot', turn: 1, shot: { ang: 0, speed: 10, a: 0, b: 0 } };
  await say(a, NINE.log[0]); // the 9 on the break: 1-0 in a race to 2
  assert.equal(s.DB.db.prepare('SELECT ended FROM matches').get().ended, null, 'the match goes on');
  assert.equal(got(b).at(-1).nextPlayer, 1, 'the ruling names the next rack\'s breaker');
  await say(a, brk);
  assert.deepEqual(got(a).slice(-2).map(m => [m.t, m.error]), [['error', 'turn'], ['sync', undefined]], 'the error, not a ruling');
  take(a); take(b);
  await say(b, brk);
  assert.deepEqual(take(a).map(m => m.t), ['shot', 'turn']);
});

// A race to 1 the guest wins: each player in turn hits no ball, and the host's third foul in a row loses the rack.
const FOULS = { ...NINE, setup: { ...NINE.setup, race: 1 } }, foul = turn => ({ t: 'shot', turn, shot: { ang: 3.14, speed: 0.5, a: 0, b: 0 } });
test('the match result goes in the matches row, and nothing is played after it; a write D1 could not take, the alarm makes', async t => {
  const s = await setup(t, FOULS), { a, b } = await both(s), prepare = s.DB.prepare, row = () => ({ ...s.DB.db.prepare('SELECT winner, score, ended > 0 AS ended FROM matches').get() });
  for (let k = 0; k < 4; k++) await say(k % 2 ? b : a, foul(k));
  assert.deepEqual(row(), { winner: null, score: null, ended: null });
  s.DB.prepare = sql => { if (sql.startsWith('UPDATE matches')) throw Error('D1 down'); return prepare(sql); };
  await say(a, foul(4));
  assert.deepEqual(row(), { winner: null, score: null, ended: null });
  s.DB.prepare = prepare;
  await s.h.advance(10_000);
  assert.deepEqual(row(), { winner: 1, score: '0-1', ended: 1 });
  assert.equal(await s.h.storage.getAlarm(), null);
  await say(b, foul(5));
  assert.equal(got(b).at(-1).error, 'over');
});

// Counts the D1 statements that start with sql.
function count(s, sql) {
  const prepare = s.DB.prepare, n = { n: 0 };
  s.DB.prepare = q => { if (q.startsWith(sql)) n.n++; return prepare(q); };
  return n;
}
test('a result D1 takes at once needs no alarm, and a hello after it writes nothing', async t => {
  const s = await setup(t, FOULS), { a, b } = await both(s);
  for (let k = 0; k < 5; k++) await say(k % 2 ? b : a, foul(k));
  assert.deepEqual({ ...s.DB.db.prepare('SELECT winner, score FROM matches').get() }, { winner: 1, score: '0-1' });
  assert.equal(await s.h.storage.getAlarm(), null);
  const updates = count(s, 'UPDATE matches');
  for (let k = 0; k < 3; k++) await say(b, hello(B));
  assert.equal(updates.n, 0);
});

test('the hellos of a waiting host read D1 once in 10 s', async t => {
  const s = await setup(t, LIVE, false), a = await s.connect(), reads = count(s, 'SELECT 1 AS k FROM matches WHERE code = ? AND');
  for (let k = 0; k < 3; k++) await say(a, hello(A));
  assert.equal(reads.n, 1);
  await s.h.advance(10_000);
  await say(a, hello(A));
  assert.equal(reads.n, 2);
});

test('/api/match: a socket only, from this site or the app, under the per-address limit, with a code', async t => {
  const s = await setup(t), url = c => `https://runout.win/api/match?m=${c}`, ws = { upgrade: 'websocket' };
  const status = async (u, headers, env = s.env, method = 'GET') => (await worker.fetch(new Request(u, { method, headers }), env)).status;
  assert.equal(await status(url(s.code), {}), 426);
  assert.equal(await status(url(s.code), { ...ws, origin: 'https://evil.test' }), 403);
  assert.equal(await status(url(s.code), { ...ws, origin: 'https://runout.win' }), 101);
  assert.equal(await status(url('nope'), ws), 400);
  const none = await worker.fetch(new Request(url('ZZZZZZZZ'), { headers: ws }), s.env);
  assert.deepEqual([none.status, got(none.webSocket).map(m => m.error), none.webSocket.closeCode], [101, ['gone'], 4400], 'a code no match has: told so, and no Durable Object is made');
  assert.equal(await status(url(s.code), ws, { ...s.env, SAVES: { limit: async () => ({ success: false }) } }), 429);
  assert.equal(await status(url(s.code), ws, s.env, 'POST'), 405);
  const down = await worker.fetch(new Request(url(s.code), { headers: ws }), { ...s.env, DB: { prepare: () => { throw Error('D1 down'); } } });
  assert.deepEqual([down.status, got(down.webSocket).map(m => m.error), down.webSocket.closeCode], [101, ['down'], 1011], 'D1 down: told so, and the app tries again');
});

test('a hello that seats a player closes the other socket of that player, which may be half dead', async t => {
  const s = await setup(t), { a, b } = await both(s), again = await s.connect();
  await say(again, hello(B));
  assert.deepEqual([got(b).map(m => m.error), b.closeCode], [['replaced'], 4400]);
  await say(again, hello(B)); // a hello on the same socket asks for the match again
  assert.deepEqual([again.closeCode, a.closeCode], [null, null]);
});

test('a match takes a handful of sockets at once, not the runtime\'s thousands', async t => {
  const s = await setup(t), open = [];
  for (let k = 0; k < 8; k++) open.push(await s.connect());
  assert.equal(open.every(Boolean), true);
  const ninth = await worker.fetch(new Request(`https://runout.win/api/match?m=${s.code}`, { headers: { upgrade: 'websocket' } }), s.env);
  assert.deepEqual([ninth.status, ninth.webSocket ?? null], [429, null], 'the ninth is refused');
  open[0].close(1000);
  assert.ok(await s.connect(), 'a closed one makes room');
});

test('a hello D1 cannot answer is told to come back: the socket closes, so the app reconnects', async t => {
  const s = await setup(t), prepare = s.DB.prepare, a = await s.connect();
  s.DB.prepare = sql => { if (sql.startsWith('SELECT pid FROM players')) throw Error('D1 down'); return prepare(sql); };
  await say(a, hello(A));
  assert.deepEqual([got(a).map(m => m.error), a.closeCode], [['down'], 1011]);
  s.DB.prepare = prepare;
  const again = await s.connect(), b = await s.connect();
  await say(again, hello(A)); await say(b, hello(B));
  assert.deepEqual(got(again).map(m => m.t), ['sync']);
});

// The fake runs one event at a time; Cloudflare lets another in while a handler waits on D1 (input gates hold only for
// storage). Here Alice's hello waits on D1 while Bob's runs from start to end, straight into the object.
test('a first hello that waits on D1 while the other player joins still starts the match', async t => {
  const s = await setup(t), a = await s.connect(), b = await s.connect(), prepare = s.DB.prepare;
  let open; const gate = new Promise(r => { open = r; });
  s.DB.prepare = sql => {
    const q = prepare(sql);
    return sql.startsWith('SELECT pid FROM players') ? { bind: (...v) => (v[0] === A ? { first: async c => { await gate; return q.bind(...v).first(c); } } : q.bind(...v)) } : q;
  };
  const alice = s.h.obj.webSocketMessage(a.peer, JSON.stringify(hello(A)));
  await s.h.obj.webSocketMessage(b.peer, JSON.stringify(hello(B)));
  open(); await alice;
  assert.deepEqual([got(a).map(m => m.t), got(b).map(m => m.t)], [['sync'], ['sync']]);
  assert.deepEqual(await s.h.storage.get('joined'), [true, true]);
});

// The next D1 read of this player's id waits until the returned function is called.
function hold(s, id) {
  const prepare = s.DB.prepare;
  let go, once = true; const gate = new Promise(r => { go = r; });
  s.DB.prepare = sql => { const q = prepare(sql); return sql.startsWith('SELECT pid FROM players') ? { bind: (...v) => (v[0] === id && once && !(once = false) ? { first: async c => { await gate; return q.bind(...v).first(c); } } : q.bind(...v)) } : q; };
  return go;
}
test('a reconnect hello that waits on D1 while the opponent shoots gets that step in its sync', async t => {
  const s = await setup(t), { a, b } = await both(s);
  b.drop();
  const again = await s.connect(), go = hold(s, B);
  const bob = s.h.obj.webSocketMessage(again.peer, JSON.stringify(hello(B)));
  await s.h.obj.webSocketMessage(a.peer, JSON.stringify(LIVE.log[0])); // Alice breaks meanwhile: the turn may go to Bob
  go(); await bob;
  assert.deepEqual(got(again).at(-1).log, [LIVE.log[0]], 'else both wait for ever');
});

test('a first hello that waits on D1 while the match starts and is played does not lay the table again', async t => {
  const s = await setup(t), late = await s.connect(), go = hold(s, A), alice = s.h.obj.webSocketMessage(late.peer, JSON.stringify(hello(A)));
  const { a } = await both(s);
  await say(a, LIVE.log[0]);
  go(); await alice;
  assert.deepEqual([(await s.h.storage.get('log')).length, got(late).at(-1).log.length], [1, 1]);
});

test('a result D1 refused past every alarm retry is written at the next hello', async t => {
  const s = await setup(t, FOULS), { a, b } = await both(s), prepare = s.DB.prepare;
  for (let k = 0; k < 4; k++) await say(k % 2 ? b : a, foul(k));
  s.DB.prepare = sql => { if (sql.startsWith('UPDATE matches')) throw Error('D1 down'); return prepare(sql); };
  await say(a, foul(4));
  await s.h.advance(60 * 60 * 1000);
  assert.deepEqual([s.h.alarmErrors.length > 1, await s.h.storage.getAlarm()], [true, null], 'the alarm gave up');
  s.DB.prepare = prepare;
  s.h.hibernate();
  await say(await s.connect(), hello(B));
  assert.deepEqual({ ...s.DB.db.prepare('SELECT winner, score FROM matches').get() }, { winner: 1, score: '0-1' });
});

test('a player whose steps are refused three times is closed out: the opponent is not made to play them again and again', async t => {
  const s = await setup(t), { a, b } = await both(s);
  for (const [k, st] of LIVE.log.slice(0, 3).entries()) await say(k ? b : a, st);
  take(a); take(b);
  const offTable = { ...LIVE.log[3], at: [0.02, 0.02] };
  for (let k = 0; k < 3; k++) { await say(a, offTable); assert.equal(a.closeCode, k < 2 ? null : 4400, `refusal ${k + 1}`); }
  assert.deepEqual(got(a).at(-1).error, 'refused');
  assert.equal(take(b).filter(m => m.t === 'shot').length, 3, 'forwarded before the ruling, as every step is');
  const again = await s.connect();
  await say(again, hello(A));
  assert.deepEqual([got(again).map(m => m.error), again.closeCode], [['refused'], 4400], 'a reconnect is closed at its hello: no step of it is forwarded');
});

const declined = s => post(s.env, '/api/invite', { id: B, decline: s.code }), expired = async s => { s.DB.db.prepare('UPDATE matches SET created = 0').run(); };
for (const [how, end] of [['is turned down', declined], ['runs out', expired]]) test(`the waiting host is told when the invite ${how}, and does not wait on`, async t => {
  const s = await setup(t, LIVE, false), a = await s.connect();
  await say(a, hello(A));
  assert.deepEqual(got(a), [], 'waiting');
  await end(s);
  await s.h.advance(10_000); // the server reads D1 for it at most every 10 s
  await say(a, hello(A)); // the app says hello again while it waits
  assert.deepEqual([got(a).map(m => m.error), a.closeCode], [['gone'], 4400]);
});

// Live aim (#251): relayed to the opponent as it comes, at most 10 a second, and never stored, so the object still sleeps.
test('an aim goes to the opponent only, at most every 100 ms, touching no storage and setting no alarm', async t => {
  const s = await setup(t), { a, b } = await both(s), c = await s.connect(), aim = (ang, turn = 0) => ({ t: 'aim', turn, shot: { ang, speed: 3, a: 0, b: 0.1 } });
  const touched = [];
  for (const k of ['get', 'put', 'delete', 'list', 'setAlarm']) { const f = s.h.storage[k]; s.h.storage[k] = (...v) => { touched.push(k); return f(...v); }; }
  await say(a, aim(0.1));
  await say(a, aim(0.2)); // 0 ms on: dropped
  await s.h.advance(99);
  await say(a, aim(0.3)); // 99 ms on: dropped
  await s.h.advance(1);
  await say(a, aim(0.4));
  assert.deepEqual([take(b), take(a), got(c)], [[aim(0.1), aim(0.4)], [], []], 'the opponent gets them; not the sender, not an unseated socket');
  s.h.hibernate(); // the seat and the last aim's time live on the socket, not in the object
  await s.h.advance(100);
  await say(a, aim(0.5, 7)); // any turn: the opponent's app drops one that is not for the step now
  await say(a, aim(0.6, 7));
  assert.deepEqual(take(b), [aim(0.5, 7)]);
  assert.deepEqual([touched, await s.h.storage.getAlarm()], [[], null]);
  await say(c, aim(0.1));
  assert.deepEqual([got(c).map(m => m.error), c.closeCode, take(b)], [['hello'], 4400, []], 'an unseated socket that aims is closed, as for a step');
});

test('an aim with the cue ball in hand goes on with its spot; a hello between aims does not lift the cap', async t => {
  const s = await setup(t), { a, b } = await both(s), aim = at => ({ t: 'aim', turn: 0, shot: { ang: 0.1, speed: 3, a: 0, b: 0 }, at });
  await say(a, aim([0.5, 0.6]));
  await say(a, hello(A)); // the app says hello again (a reconnect race): the seat stays, and so does the last aim's time
  await say(a, aim([0.4, 0.6]));
  assert.deepEqual(take(b), [aim([0.5, 0.6])]);
});

// Own stats (#253): each player's cue, as their saves row holds it when the invite is accepted, sent in the sync; the
// server holds each player's shots to that cue. An invite that names no stats is equal: LIVE's cues, both the House Cue.
test('an own-stats match plays each player\'s held cue from their save, read once the invite is accepted', async t => {
  const s = await setup(t, LIVE, false, 'own'), save = (id, p) => s.DB.db.prepare("INSERT OR REPLACE INTO saves (id, rev, data, updated_at) VALUES (?, 1, json_object('profile', ?), '')").run(id, JSON.stringify(p));
  save(A, { owned: ['house', 'ram'], cue: 'ram', mastery: { ram: { xp: 2500, power: 0, spin: 2, aim: 0, paid: 2 } } }); // Bob has no save: the House Cue
  const a = await s.connect();
  await say(a, hello(A)); // before Bob accepts: the cues are not read yet
  save(A, { owned: ['house', 'ram', 'twig'], cue: 'ram', mastery: { ram: { xp: 2500, power: 0, spin: 2, aim: 1, paid: 3 } } });
  await post(s.env, '/api/invite', { id: B, accept: s.code });
  const b = await s.connect();
  await say(b, hello(B));
  const ram = { cue: 'ram', power: 10, spin: 7, aim: 6 };
  assert.deepEqual([take(a)[0].cues, take(b)[0].cues], [[ram, EQUAL], [ram, EQUAL]]);
  const brk = { t: 'shot', turn: 0, shot: { ang: 0.02, speed: 12, a: 0, b: 0 } }; // past the House Cue's 10.34: the Ram's break
  await say(a, brk);
  assert.deepEqual(take(b).map(m => m.t), ['shot', 'turn']);
  await say(b, { t: 'shot', turn: 1, shot: { ang: 1, speed: 4, a: 0, b: 0 } }); // past the House Cue's 3.88
  assert.deepEqual(take(b).map(m => m.error ?? m.t), ['step', 'sync']);
});
