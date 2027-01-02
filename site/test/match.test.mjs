// The match server (#249): the Worker's /api/match and the Match Durable Object driven by protocol messages, over the
// real schema on node:sqlite (test/d1.mjs), with fake WebSocket pairs, DO storage and alarms (test/do.mjs). The client
// side is src/online/match.ts, fed here the messages this server sends: both must agree on every table.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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
  const DB = d1(), env = { DB, SAVES: open(), SOCKET: open(), CREATE: open(), REDEEM: open() };
  for (const [id, name] of [[A, 'Alice'], [B, 'Bob'], [C, 'Carol']]) await post(env, '/api/profile', { id, terms: TERMS, band: 'adult', name });
  const b = await post(env, '/api/profile', { id: B });
  await post(env, '/api/friend', { id: A, add: b.code });
  const { match: code } = await post(env, '/api/invite', { id: A, to: b.pid, game: match.setup.game, race: match.setup.race, callAll: match.setup.callAll, stats });
  DB.db.prepare('UPDATE matches SET seed = ?').run(match.setup.seed);
  if (accept) await post(env, '/api/invite', { id: B, accept: code });
  const h = durable(t, Match, env);
  env.MATCH = { idFromName: n => n, get: () => ({ fetch: req => h.obj.fetch(req) }) };
  const connect = async (headers = {}) => (await worker.fetch(new Request(`https://runout.win/api/match?m=${code}`, { headers: { upgrade: 'websocket', ...headers } }), env)).webSocket;
  const pids = [A, B].map(id => DB.db.prepare('SELECT pid FROM players WHERE id = ?').get(id).pid);
  return { env, DB, h, code, connect, pids };
}
// The messages so far; the clocks (sent on every change) apart, so a test of something else need not list them.
// A 'pong' (the runtime's answer to a ping) is not JSON, and not the match server's: left out.
const msgs = list => list.filter(s => s !== 'pong').map(s => JSON.parse(s));
const got = ws => msgs(ws.got).filter(m => m.t !== 'clock'), clocks = ws => msgs(ws.got).filter(m => m.t === 'clock');
const take = ws => msgs(ws.got.splice(0)).filter(m => m.t !== 'clock'); // the messages so far, and the list emptied
const say = (ws, m) => ws.send(JSON.stringify(m));
// Both players in: their sockets and what each was sent on joining.
async function both(s) {
  const a = await s.connect(), b = await s.connect();
  await say(a, hello(A)); await say(b, hello(B));
  return { a, b, first: [take(a), take(b)] };
}
// A player the server closed (their shot clock ran out) back on a new socket, as a live app is 3 s on.
const back = async (s, id) => { const w = await s.connect(); await say(w, hello(id)); return w; };
// The shot clock runs out n times; each player it closes comes back at once.
async function idle(s, w, n) { for (let k = 0; k < n; k++) { await s.h.advance(45_000); for (const i of [0, 1]) if (w[i].readyState === 3) w[i] = await back(s, [A, B][i]); } return w; }
const hashes = ({ setup, log }) => { let t = begin(setup); return log.map(s => (t = play(setup, t, s), stateHash(t.B, t.s))); };

test('the host waits for the guest; once both are in, each gets the match with its own seat', async t => {
  const s = await setup(t), a = await s.connect();
  await say(a, hello(A));
  assert.deepEqual(got(a), [], 'the guest is not in yet');
  const b = await s.connect();
  await say(b, hello(B));
  const t0 = begin(LIVE.setup), sync = seat => ({ t: 'sync', seat, names: ['Alice', 'Bob'], pids: s.pids, chat: 'free', ...LIVE.setup, log: [], hash: stateHash(t0.B, t0.s) });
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
  assert.deepEqual(got(again), [{ t: 'sync', seat: 1, names: ['Alice', 'Bob'], pids: s.pids, chat: 'free', ...LIVE.setup, log: [LIVE.log[0]], hash: hashes({ ...LIVE, log: [LIVE.log[0]] })[0] }]);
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
  const s = await setup(t, LIVE, false), a = await s.connect(), reads = count(s, 'SELECT ended IS NULL AND (accepted');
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
  assert.equal(await status(url(s.code), ws, { ...s.env, SOCKET: { limit: async () => ({ success: false }) } }), 429);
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
  await open[0].close(1000);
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

test('a result D1 refuses is tried again every 10 s for as long as it is down, and at the next hello', async t => {
  const s = await setup(t, FOULS), { a, b } = await both(s), prepare = s.DB.prepare;
  for (let k = 0; k < 4; k++) await say(k % 2 ? b : a, foul(k));
  s.DB.prepare = sql => { if (sql.startsWith('UPDATE matches')) throw Error('D1 down'); return prepare(sql); };
  await say(a, foul(4));
  await s.h.advance(60 * 60 * 1000);
  assert.deepEqual([s.h.alarmErrors, await s.h.storage.getAlarm()], [[], Date.now() + 10_000], 'the alarm does not give up');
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
  const toBob = take(b);
  assert.equal(toBob.filter(m => m.t === 'shot').length, 3, 'forwarded before the ruling, as every step is');
  const again = await s.connect();
  await say(again, hello(A));
  assert.deepEqual([got(again).map(m => m.error), again.closeCode], [['refused'], 4400], 'a reconnect is closed at its hello: no step of it is forwarded');
  assert.deepEqual([toBob.filter(m => m.t === 'end'), row(s), await s.h.storage.getAlarm()], [[{ t: 'end', winner: 1, why: 'forfeit' }], { winner: 1, score: '0-0', ended: 1 }, null], 'closed out, Alice loses: Bob is not left waiting');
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

const clock = (left, away = [0, 0]) => ({ t: 'clock', left, away }), row = s => ({ ...s.DB.db.prepare('SELECT winner, score, ended > 0 AS ended FROM matches').get() });
test('the shot clock: 45 s for each step; run out, the server plays the foul (or the first option of a pick) and both get it and its ruling', async t => {
  const s = await setup(t), a = await s.connect(), b = await s.connect();
  await say(a, hello(A)); await say(b, hello(B));
  assert.deepEqual([clocks(a), clocks(b)], [[clock(45_000)], [clock(45_000)]], 'it starts with the match');
  await s.h.advance(44_000);
  await say(a, LIVE.log[0]); // in time: Bob owes the pick, and his clock starts once the break's balls rest
  const roll = play(LIVE.setup, begin(LIVE.setup), LIVE.log[0]).roll;
  assert.deepEqual([roll > 0, clocks(b).at(-1)], [true, clock(45_000 + roll)]);
  take(a); take(b); s.h.hibernate(); // the deadline is in storage
  await s.h.advance(roll + 44_999);
  assert.deepEqual(take(a), []);
  await s.h.advance(1);
  const H = hashes({ ...LIVE, log: [...LIVE.log.slice(0, 2), { t: 'timeout', turn: 2 }] });
  const picked = [LIVE.log[1], { t: 'turn', turn: 1, stateHash: H[1], nextPlayer: 1, fouls: [0, 0] }];
  assert.deepEqual([take(a), take(b), b.closeCode], [picked, picked, 4000], 'the pick, to both: play it as it lies');
  await back(s, B);
  await s.h.advance(45_000);
  assert.deepEqual(take(a), [{ t: 'timeout', turn: 2 }, { t: 'turn', turn: 2, stateHash: H[2], nextPlayer: 0, fouls: [0, 0] }], 'the shot: a foul');
  assert.deepEqual(await s.h.storage.get('log'), [...LIVE.log.slice(0, 2), { t: 'timeout', turn: 2 }]);
  const late = await back(s, B);
  await say(late, LIVE.log[2]); // too late
  assert.deepEqual(got(late).filter(m => m.t === 'error').map(m => m.error), ['turn']);
});

test('a match the shot clock ends is over for both, and its result goes in the matches row', async t => {
  const s = await setup(t, FOULS), { a: a0, b: b0 } = await both(s), [a, b] = await idle(s, [a0, b0], 5); // the host's third foul in a row loses the race to 1
  assert.deepEqual(take(b).slice(-2), [{ t: 'turn', turn: 4, stateHash: hashes({ ...FOULS, log: [0, 1, 2, 3, 4].map(turn => ({ t: 'timeout', turn })) })[4], nextPlayer: 1, fouls: [3, 2] }, { t: 'end', winner: 1, why: 'played' }]);
  assert.deepEqual(row(s), { winner: 1, score: '0-1', ended: 1 });
  assert.equal(await s.h.storage.getAlarm(), null, 'no clock runs after the end');
  await say(a, foul(5));
  assert.equal(got(a).at(-1).error, 'over');
});

test('a result D1 refuses when the alarm ends the match goes in at the alarm 10 s on: no retry is lost to the alarm deleted', async t => {
  const s = await setup(t, FOULS), { a: a0, b: b0 } = await both(s), prepare = s.DB.prepare;
  s.DB.prepare = sql => { if (sql.startsWith('UPDATE matches')) throw Error('D1 down'); return prepare(sql); };
  const [a] = await idle(s, [a0, b0], 5); // the shot clock ends the match, and the write fails
  assert.equal(got(a).at(-1).t, 'end');
  s.DB.prepare = prepare;
  await s.h.advance(10_000);
  assert.deepEqual(row(s), { winner: 1, score: '0-1', ended: 1 });
  assert.equal(await s.h.storage.getAlarm(), null);
});

const ends = ws => got(ws).filter(m => m.t === 'end');
test('a player gone mid-match has 60 s: the friend is told, the clock of the step they owe stops, and a hello in time picks the match up with the time it had', async t => {
  const s = await setup(t), { a, b } = await both(s);
  await s.h.advance(10_000);
  await a.drop(); // Alice owes the break
  assert.deepEqual(clocks(b).at(-1), clock(0, [60_000, 0]));
  await s.h.advance(59_999);
  assert.deepEqual([take(b), await s.h.storage.get('end')], [[], undefined], 'no foul and no forfeit');
  const again = await s.connect();
  await say(again, hello(A));
  assert.deepEqual(got(again).map(m => m.t), ['sync']);
  assert.deepEqual([clocks(again).at(-1), clocks(b).at(-1)], [clock(35_000), clock(35_000)]);
  await s.h.advance(34_999);
  assert.deepEqual(take(b), []);
  await s.h.advance(1);
  assert.deepEqual(take(b)[0], { t: 'timeout', turn: 0 });
});

test('dropping and coming back buys no time: the shot clock goes on from where it stopped, and the grace is one budget for the match', async t => {
  const s = await setup(t), { a, b } = await both(s);
  let alice = a;
  for (let k = 0; k < 2; k++) { // Alice's break: 44 s used, then gone 20 s each time
    await s.h.advance(k ? 0 : 44_000);
    await alice.drop(); await s.h.advance(20_000);
    alice = await s.connect(); await say(alice, hello(A));
  }
  assert.deepEqual(clocks(b).at(-1), clock(1000), 'the second after 44 s, not a fresh 45');
  await s.h.advance(1000); // the foul
  await alice.drop(); // and gone again
  assert.deepEqual(clocks(b).at(-1).away, [20_000, 0], '40 s of her 60 used');
  assert.deepEqual(take(b).map(m => m.t).slice(-2), ['timeout', 'turn']);
  await s.h.advance(19_999);
  assert.deepEqual(ends(b), []);
  await s.h.advance(1);
  assert.deepEqual(ends(b), [{ t: 'end', winner: 1, why: 'forfeit' }]);
});

test('an alarm run with nothing due (the runtime may run one twice) sets the alarm again to the next deadline', async t => {
  const s = await setup(t), { a } = await both(s), at = Date.now() + 45_000;
  await s.h.storage.setAlarm(Date.now() + 1000);
  await s.h.advance(1000);
  assert.equal(await s.h.storage.getAlarm(), at);
  await s.h.advance(44_000);
  assert.deepEqual(got(a).at(-1).t, 'turn', 'the foul at 45 s');
});

test('a player who lets the shot clock run out three times in a row loses by forfeit: two idle players do not play on for ever', async t => {
  const s = await setup(t), { a, b } = await both(s);
  const w = await idle(s, [a, b], 4); // Alice's break, Bob's pick and shot, Alice's ball in hand
  assert.deepEqual(ends(w[0]), []);
  await idle(s, w, 1); // Bob's third
  assert.deepEqual([ends(w[0]), (await s.h.storage.get('log')).length], [[{ t: 'end', winner: 0, why: 'forfeit' }], 5]);
});

test('a step of the player\'s own starts their count of clocks run out again', async t => {
  const s = await setup(t), { a, b } = await both(s);
  await say(a, LIVE.log[0]);
  const w = await idle(s, [a, b], 1); // Bob's pick, played for him: his first
  await say(w[1], LIVE.log[2]); await say(w[0], LIVE.log[3]); // Bob's own shot: back to none
  await idle(s, w, 3); // Bob, Alice, Bob
  assert.deepEqual(ends(w[0]), [], 'Bob\'s second since his own shot');
  await idle(s, w, 2); // Alice, Bob
  assert.deepEqual(ends(w[0]), [{ t: 'end', winner: 0, why: 'forfeit' }]);
});

test('a ping is answered pong by the runtime: the app\'s check that its socket still works wakes no match server', async t => {
  const s = await setup(t), { a } = await both(s);
  a.got.length = 0;
  await a.send('ping');
  assert.deepEqual(a.got, ['pong']);
});

test('a shot clock run out leaves a live player\'s socket open: its pings answered, they lose no grace and the friend sees no one leave', async t => {
  const s = await setup(t), { a, b } = await both(s);
  for (let k = 0; k < 2; k++) { await s.h.advance(15_000); await a.send('ping'); } // the app's beat
  await s.h.advance(15_000); // Alice's break runs out
  assert.deepEqual([a.readyState, clocks(b).at(-1).away, await s.h.storage.get('grace')], [1, [0, 0], [60_000, 60_000]]);
  assert.deepEqual(got(b).filter(m => m.t === 'turn').length, 1, 'the timeout was played');
});

test('a shot clock run out closes a silent player\'s socket, not for good: a live app is back 3 s on, a gone one\'s grace runs', async t => {
  const s = await setup(t), { a, b } = await both(s);
  await s.h.advance(45_000); // Alice's break runs out
  assert.deepEqual([a.readyState, a.closeCode === 4400, clocks(b).at(-1).away], [3, false, [60_000, 0]]);
  await s.h.advance(3000);
  const again = await s.connect(); await say(again, hello(A));
  assert.deepEqual(clocks(b).at(-1).away, [0, 0], 'back: no forfeit');
});

test('a host gone before the guest joins is not in: the guest waits with no clock, and the match starts once both are there', async t => {
  const s = await setup(t), a = await s.connect();
  await say(a, hello(A)); await a.drop();
  const b = await s.connect(); await say(b, hello(B));
  assert.deepEqual([b.got, await s.h.storage.getAlarm()], [[], null], 'no match yet, so no grace to lose it by');
  const again = await s.connect(); await say(again, hello(A));
  assert.deepEqual([got(b).map(m => m.t), clocks(b)], [['sync'], [clock(45_000)]]);
});

test('a host whose app went quiet with its socket open (suspended, no close) is not in either: closed, not for good, and the guest waits', async t => {
  const s = await setup(t), a = await s.connect();
  await say(a, hello(A)); await s.h.advance(35_000); // no ping, no hello since
  const b = await s.connect(); await say(b, hello(B));
  assert.deepEqual([b.got, await s.h.storage.getAlarm(), a.readyState, a.closeCode], [[], null, 3, 4000]);
  const again = await s.connect(); await say(again, hello(A));
  assert.deepEqual([got(b).map(m => m.t), clocks(b)], [['sync'], [clock(45_000)]]);
});

test('a host still pinging on the waiting screen is in: the match starts when the guest joins', async t => {
  const s = await setup(t), a = await s.connect();
  await say(a, hello(A)); await s.h.advance(30_000); await a.send('ping'); await s.h.advance(30_000);
  const b = await s.connect(); await say(b, hello(B));
  assert.deepEqual([a.readyState, got(b).map(m => m.t), clocks(b)], [1, ['sync'], [clock(45_000)]]);
});

test('past 60 s the friend wins by forfeit: both told, the matches row has it, and the player back late gets the result', async t => {
  const s = await setup(t), { a, b } = await both(s);
  await s.h.advance(1000);
  await b.drop(); // not Bob's step: Alice's clock runs on
  assert.deepEqual(clocks(a).at(-1), clock(44_000, [0, 60_000]));
  await s.h.advance(1000);
  await say(a, hello(A)); // a hello again changes no clock
  await say(a, LIVE.log[0]); // now Bob owes the pick, and is away: no clock, and his grace runs on
  assert.deepEqual(clocks(a).slice(-2), [clock(43_000, [0, 59_000]), clock(0, [0, 59_000])]);
  await s.h.advance(58_999);
  assert.deepEqual(ends(a), []);
  await s.h.advance(1);
  assert.deepEqual([ends(a), row(s)], [[{ t: 'end', winner: 0, why: 'forfeit' }], { winner: 0, score: '0-0', ended: 1 }]);
  assert.equal(await s.h.storage.getAlarm(), null);
  const late = await s.connect();
  await say(late, hello(B));
  assert.deepEqual(got(late).map(m => m.t), ['sync', 'end']);
  await say(late, LIVE.log[1]);
  assert.equal(got(late).at(-1).error, 'over');
});

test('a forfeit D1 refuses goes in at the alarm 10 s on', async t => {
  const s = await setup(t), { a, b } = await both(s), prepare = s.DB.prepare;
  s.DB.prepare = sql => { if (sql.startsWith('UPDATE matches')) throw Error('D1 down'); return prepare(sql); };
  await a.drop(); await s.h.advance(60_000); // Alice owes the break: her clock stops, her grace runs
  assert.deepEqual([ends(b), row(s).ended], [[{ t: 'end', winner: 1, why: 'forfeit' }], null]);
  s.DB.prepare = prepare;
  await s.h.advance(10_000);
  assert.deepEqual([row(s), await s.h.storage.getAlarm()], [{ winner: 1, score: '0-0', ended: 1 }, null]);
});

test('both gone: no forfeit runs while neither is there; the first one back starts the other\'s 60 s', async t => {
  const s = await setup(t), { a, b } = await both(s);
  await a.drop(); await b.drop();
  await s.h.advance(10 * 60_000);
  assert.equal(await s.h.storage.get('end'), undefined);
  const again = await s.connect();
  await say(again, hello(A));
  assert.deepEqual(clocks(again).at(-1), clock(45_000, [0, 60_000]));
  await say(again, LIVE.log[0]); // Bob owes the pick now, and is away: no clock runs out on Alice
  await s.h.advance(60_000);
  assert.deepEqual(ends(again), [{ t: 'end', winner: 0, why: 'forfeit' }]);
});

test('a player who concedes loses: both told, the matches row has it, and nothing is played after', async t => {
  const s = await setup(t, LIVE, false), early = await s.connect();
  await say(early, hello(A)); await say(early, { t: 'concede' });
  assert.deepEqual(got(early).map(m => m.error), ['wait'], 'not before the match starts');
  await post(s.env, '/api/invite', { id: B, accept: s.code });
  const b = await s.connect();
  await say(b, hello(B));
  await say(early, LIVE.log[0]);
  take(early); take(b);
  await say(b, { t: 'concede' });
  assert.deepEqual([take(early), take(b)], [[{ t: 'end', winner: 0, why: 'concede' }], [{ t: 'end', winner: 0, why: 'concede' }]]);
  assert.deepEqual(row(s), { winner: 0, score: '0-0', ended: 1 });
  assert.equal(await s.h.storage.getAlarm(), null, 'no clock runs after the end');
  await say(b, LIVE.log[1]); await say(early, { t: 'concede' });
  await b.drop();
  assert.deepEqual([await s.h.storage.getAlarm(), clocks(early).length], [null, 0], 'nor a grace');
  assert.deepEqual([got(b).at(-1).error, got(early).at(-1).error], ['over', 'over']);
});

test('the shot clock and a grace each run out at their own time; a concede while the friend is away ends the match there', async t => {
  const s = await setup(t), { a, b } = await both(s);
  await b.drop(); // Bob has till 60 s, Alice's break till 45 s
  await s.h.advance(45_000);
  assert.deepEqual([take(a).map(m => m.t), ends(a)], [['timeout', 'turn'], []], 'the foul at 45 s, no forfeit yet');
  const again = await back(s, A); // the foul closed her socket
  await say(again, { t: 'concede' });
  await s.h.advance(120_000);
  assert.deepEqual([ends(again).map(m => m.why), await s.h.storage.getAlarm()], [['concede'], null]);
});

test('a rematch: asked by one, seen by the other; once both ask, a new match in the matches row, the old guest to break', async t => {
  const s = await setup(t), { a, b } = await both(s);
  await say(a, { t: 'rematch' });
  assert.equal(got(a).at(-1).error, 'on', 'not while the match is on');
  await say(a, { t: 'concede' });
  take(a); take(b);
  await say(b, { t: 'rematch' }); await say(b, { t: 'rematch' }); // a second ask changes nothing
  assert.deepEqual([take(a), take(b)], [[{ t: 'rematch', seat: 1 }], [{ t: 'rematch', seat: 1 }]]);
  await say(a, { t: 'rematch' });
  const made = take(a).at(-1), next = s.DB.db.prepare('SELECT * FROM matches WHERE code != ?').get(s.code), old = s.DB.db.prepare('SELECT * FROM matches WHERE code = ?').get(s.code);
  assert.deepEqual([made, take(b).at(-1)], [{ t: 'rematch', code: next.code }, { t: 'rematch', code: next.code }]);
  assert.deepEqual([next.host, next.guest, next.game, next.race, next.call_all, next.accepted > 0, next.winner], [old.guest, old.host, old.game, old.race, old.call_all, true, null]);
  const late = await s.connect();
  await say(late, hello(B));
  assert.deepEqual(got(late).slice(1), [{ t: 'end', winner: 1, why: 'concede' }, { t: 'rematch', seat: 0 }, { t: 'rematch', seat: 1 }, { t: 'rematch', code: next.code }], 'a player back gets it all');
  await say(late, { t: 'rematch' });
  assert.equal(s.DB.db.prepare('SELECT COUNT(*) AS n FROM matches').get().n, 2, 'one new match');
});

test('a rematch D1 could not make is made at the next ask', async t => {
  const s = await setup(t), { a, b } = await both(s), prepare = s.DB.prepare;
  await say(a, { t: 'concede' }); await say(a, { t: 'rematch' });
  s.DB.prepare = sql => { if (sql.startsWith('INSERT INTO matches')) throw Error('D1 down'); return prepare(sql); };
  await say(b, { t: 'rematch' });
  assert.deepEqual([got(a).at(-1).error, got(b).at(-1).error, await s.h.storage.get('next')], ['down', 'down', undefined], 'both told: either may ask again');
  s.DB.prepare = prepare;
  await say(b, { t: 'rematch' });
  assert.equal(got(a).at(-1).code, s.DB.db.prepare('SELECT code FROM matches WHERE code != ?').get(s.code).code);
});

test('a rematch asked again while D1 makes the new match makes no second one', async t => {
  const s = await setup(t), { a, b } = await both(s), prepare = s.DB.prepare;
  await say(a, { t: 'concede' }); await say(a, { t: 'rematch' });
  let go, there, once = true; const gate = new Promise(r => { go = r; }), waiting = new Promise(r => { there = r; });
  s.DB.prepare = sql => { const q = prepare(sql); return sql.startsWith('INSERT INTO matches') && once && !(once = false) ? { bind: (...v) => ({ run: async () => { there(); await gate; return q.bind(...v).run(); } }) } : q; };
  const bob = s.h.obj.webSocketMessage(b.peer, JSON.stringify({ t: 'rematch' }));
  await waiting;
  await s.h.obj.webSocketMessage(a.peer, JSON.stringify({ t: 'rematch' })); // in while the insert waits
  go(); await bob;
  assert.equal(s.DB.db.prepare('SELECT COUNT(*) AS n FROM matches').get().n, 2);
});

test('a player on another build is refused at the hello and never seated: the friend waits, no match starts out of step', async t => {
  const s = await setup(t), a = await s.connect(), b = await s.connect();
  await say(a, hello(A)); await say(b, { ...stale[0], id: B });
  assert.deepEqual([got(b).map(m => m.error), b.closeCode, got(a), await s.h.storage.get('joined')], [['version'], 4400, [], [true, false]]);
});

// Live aim (#251): relayed to the opponent as it comes, at most 10 a second, and never stored, so the object still sleeps.
test('an aim goes to the opponent only, at most every 100 ms, touching no storage and setting no alarm', async t => {
  const s = await setup(t), { a, b } = await both(s), c = await s.connect(), aim = (ang, turn = 0) => ({ t: 'aim', turn, shot: { ang, speed: 3, a: 0, b: 0.1 } });
  const touched = [], alarm = await s.h.storage.getAlarm(); // the break's shot clock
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
  assert.deepEqual([touched, await s.h.storage.getAlarm()], [[], alarm]);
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
test('an own-stats match plays each player\'s held cue at its level from their save, read once the invite is accepted', async t => {
  const s = await setup(t, LIVE, false, 'own'), save = (id, p, st) => s.DB.db.prepare("INSERT OR REPLACE INTO saves (id, rev, data, updated_at) VALUES (?, 1, json_object('profile', ?, 'stash', ?), '')").run(id, JSON.stringify(p), JSON.stringify(st));
  save(A, { owned: ['house', 'ram'], cue: 'ram' }, { levels: { ram: 3 }, moved: true });
  // Bob's row is an older app's: a profile with tuning, no stash. His House Cue plays at the level the move would give (Aim 6).
  s.DB.db.prepare("INSERT INTO saves (id, rev, data, updated_at) VALUES (?, 1, json_object('profile', ?), '')").run(B, JSON.stringify({ mastery: { house: { xp: 300, paid: 1, aim: 1 } } }));
  const a = await s.connect();
  await say(a, hello(A)); // before Bob accepts: the cues are not read yet
  save(A, { owned: ['house', 'ram', 'twig'], cue: 'ram' }, { levels: { ram: 5 }, moved: true }); // level 5: Spin 7 and Aim 6
  await post(s.env, '/api/invite', { id: B, accept: s.code });
  const b = await s.connect();
  await say(b, hello(B));
  const ram = { cue: 'ram', power: 10, spin: 7, aim: 6 };
  const bob = { cue: 'house', power: 3, spin: 3, aim: 6 };
  assert.deepEqual([take(a)[0].cues, take(b)[0].cues], [[ram, bob], [ram, bob]]);
  const brk = { t: 'shot', turn: 0, shot: { ang: 0.02, speed: 12, a: 0, b: 0 } }; // past the House Cue's 10.34: the Ram's break
  await say(a, brk);
  assert.deepEqual(take(b).map(m => m.t), ['shot', 'turn']);
  await say(b, { t: 'shot', turn: 1, shot: { ang: 1, speed: 4, a: 0, b: 0 } }); // past the House Cue's 3.88
  assert.deepEqual(take(b).map(m => m.error ?? m.t), ['step', 'sync']);
  await say(a, { t: 'concede' }); await say(a, { t: 'rematch' }); await say(b, { t: 'rematch' });
  assert.equal(s.DB.db.prepare('SELECT stats FROM matches WHERE code != ?').get(s.code).stats, 'own', 'a rematch keeps the stats');
});

test('an invite sent again after its host was in the match is a new one', async t => {
  const s = await setup(t), again = () => post(s.env, '/api/invite', { id: A, to: s.pids[1], game: LIVE.setup.game, race: LIVE.setup.race, callAll: LIVE.setup.callAll });
  assert.equal((await again()).match, s.code, 'the host never got the code');
  const { a, b } = await both(s);
  await a.close(); await b.close();
  assert.notEqual((await again()).match, s.code, 'played and left: a new match');
});

test('sockets opened again and again on a bad network spend none of the saves\' limit of that address', async t => {
  const s = await setup(t), ip = { 'cf-connecting-ip': '203.0.113.7' }, used = {};
  const per = (name, max) => ({ limit: async ({ key }) => ({ success: (used[name + key] = (used[name + key] ?? 0) + 1) <= max }) });
  const config = JSON.parse(readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, ''));
  for (const { name, simple } of config.ratelimits) s.env[name] = per(name, simple.limit);
  // Three phones behind one address, each on a network that drops: a socket every 3 s (device.ts), for a minute.
  for (let k = 0; k < 60; k++) { const w = await s.connect(ip); assert.ok(w, `socket ${k}`); await w.drop(); }
  const r = await worker.fetch(new Request('https://runout.win/api/invites', { method: 'POST', headers: { 'content-type': 'application/json', ...ip }, body: JSON.stringify({ id: B }) }), s.env);
  assert.equal(r.status, 200, 'the next call of any phone there');
});

const LEFT = { t: 'error', error: 'down', message: 'Your opponent has left.' }; // down: the code that makes every app's Rematch button ask again
test('a rematch asked of a player who has left is answered so, at the ask and when they leave after it; back, the two still meet', async t => {
  const s = await setup(t), { a, b } = await both(s), n = () => s.DB.db.prepare('SELECT COUNT(*) AS n FROM matches').get().n;
  await say(a, { t: 'concede' });
  take(a);
  await say(a, { t: 'rematch' });
  assert.deepEqual(take(a), [{ t: 'rematch', seat: 0 }], 'Bob is there: the ask waits on him');
  await b.close();
  assert.deepEqual(take(a), [LEFT]);
  await say(a, { t: 'rematch' });
  assert.deepEqual(take(a), [LEFT], 'asked again');
  await a.drop();
  const alone = await back(s, A);
  assert.deepEqual(take(alone).slice(1), [{ t: 'end', winner: 1, why: 'concede' }, { t: 'rematch', seat: 0 }, LEFT], 'told at a reconnect too: the ask the server sends back is not left waiting');
  const again = await back(s, B);
  assert.deepEqual(take(again).slice(1), [{ t: 'end', winner: 1, why: 'concede' }, { t: 'rematch', seat: 0 }]);
  await alone.close();
  await say(again, { t: 'rematch' });
  assert.deepEqual([take(again), n()], [[{ t: 'rematch', seat: 1 }, LEFT], 1], 'no match to wait alone in');
  const alice = await back(s, A), code = take(alice).at(-1).code;
  assert.deepEqual([take(again).at(-1), n()], [{ t: 'rematch', code }, 2], 'both there, both asked');
  assert.ok(code);
});

test('a player who leaves after the end with no rematch asked sends nothing to the other', async t => {
  const s = await setup(t), { a, b } = await both(s);
  await say(a, { t: 'concede' });
  take(b);
  await a.close();
  assert.deepEqual(take(b), []);
});

test('an account deleted in the middle of a match ends it: the other player wins at once', async t => {
  const s = await setup(t), { a, b } = await both(s);
  await say(a, LIVE.log[0]);
  take(a); take(b);
  await post(s.env, '/api/forget', { id: B });
  assert.deepEqual(take(a), [{ t: 'end', winner: 0, why: 'forfeit' }]);
  assert.deepEqual([await s.h.storage.getAlarm(), await s.h.storage.get('names')], [null, ['Alice', '']], 'no clock runs on, and the name is gone here too');
  assert.deepEqual({ ...s.DB.db.prepare('SELECT host, guest, winner, ended > 0 AS ended FROM matches').get() }, { host: s.pids[0], guest: '', winner: 0, ended: 1 }, 'the row names the other player only');
  await say(a, { t: 'rematch' });
  assert.deepEqual([b.closeCode, take(a), s.DB.db.prepare('SELECT COUNT(*) AS n FROM matches').get().n], [4400, [{ t: 'rematch', seat: 0 }, LEFT], 1], 'their screen is closed out: no rematch with an account that is gone');
});

test('both gone for an hour: the match is over with no winner, its storage let go, and a player back is told', async t => {
  const s = await setup(t), { a, b } = await both(s);
  await say(a, LIVE.log[0]);
  await a.drop(); await b.drop();
  await s.h.advance(3600_000 - 1);
  assert.deepEqual(row(s), { winner: null, score: null, ended: null });
  await s.h.advance(1);
  assert.deepEqual([row(s), (await s.h.storage.list()).size, await s.h.storage.getAlarm()], [{ winner: null, score: null, ended: 1 }, 0, null]);
  const late = await back(s, A);
  assert.deepEqual([got(late), late.closeCode], [[{ t: 'error', error: 'gone', message: 'This match is over.' }], 4400]);
});

test('a player back within the hour stops the count, and D1 down at its end is tried again', async t => {
  const s = await setup(t), { a, b } = await both(s), prepare = s.DB.prepare;
  await a.drop(); await b.drop();
  await s.h.advance(50 * 60_000);
  const again = await back(s, A);
  await s.h.advance(30_000);
  await again.drop();
  await s.h.advance(50 * 60_000);
  assert.equal(row(s).ended, null, 'an hour from when the last one left');
  s.DB.prepare = () => { throw Error('D1 down'); };
  await s.h.advance(10 * 60_000);
  s.DB.prepare = prepare;
  assert.equal(row(s).ended, null);
  await s.h.advance(10_000);
  assert.equal(row(s).ended, 1);
});

test('a player away when the other\'s account is deleted hears of the win when they come back', async t => {
  const s = await setup(t), { a } = await both(s);
  await a.drop();
  await post(s.env, '/api/forget', { id: B });
  assert.deepEqual(take(await back(s, A)).map(m => [m.t, m.winner ?? m.names]), [['sync', ['Alice', '']], ['end', 0]]);
});

test('a player back in the moment an abandoned match ends is told it is over, and nothing of it is left running', async t => {
  for (const slow of ['UPDATE matches SET ended', 'SELECT pid FROM players']) { // the end waits on D1 and the hello does not, and the other way round
    await t.test(slow, async t => {
      const s = await setup(t), { a, b } = await both(s), prepare = s.DB.prepare;
      await a.drop(); await b.drop();
      const held = [], hold = sql => sql.startsWith('UPDATE matches SET ended') || sql.startsWith(slow);
      s.DB.prepare = sql => { const q = prepare(sql); return hold(sql) ? { bind: (...v) => { const wait = f => async (...x) => { await new Promise(r => held.push([sql, r])); return q.bind(...v)[f](...x); }; return { run: wait('run'), first: wait('first') }; } } : q; };
      const go = async start => { for (let k = 0; k < 20; k++) await new Promise(r => setImmediate(r)); const i = held.findIndex(x => x[0].startsWith(start)); assert.ok(i >= 0, start); held.splice(i, 1)[0][1](); for (let k = 0; k < 20; k++) await new Promise(r => setImmediate(r)); };
      await s.h.storage.put('gone', 1); // the hour is up
      const ending = s.h.obj.alarm(), w = await s.connect(), hi = s.h.obj.webSocketMessage(w.peer, JSON.stringify(hello(A)));
      await go('UPDATE matches SET ended');
      if (slow !== 'UPDATE matches SET ended') await go(slow);
      await ending; await hi;
      assert.deepEqual([got(w).at(-1), w.closeCode, await s.h.storage.getAlarm()], [{ t: 'error', error: 'gone', message: 'This match is over.' }, 4400, null]);
    });
  }
});
