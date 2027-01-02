// The quick queue (#255): the Worker's /api/queue and the Queue Durable Object driven by protocol messages, over the real
// schema on node:sqlite (test/d1.mjs), with fake WebSocket pairs, DO storage and alarms (test/do.mjs). The pair it makes
// is then played by the match server (Match), as an accepted invite is. The client side is src/online/queue.ts.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { durable } from './do.mjs';
import worker, { Match, Queue } from '../worker.js';
import { d1 } from './d1.mjs';
import { GOLDEN, PROTOCOL, TERMS, WIDE_MS } from '../../src/online/protocol.ts';
import { stale } from '../../src/online/fixtures.ts';

const open = () => ({ limit: async () => ({ success: true }) });
const A = 'A'.repeat(26), B = 'B'.repeat(26), C = 'C'.repeat(26);
const post = async (env, path, body) => (await worker.fetch(new Request(`https://runout.win${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), env)).json();
const hello = id => ({ t: 'hello', v: PROTOCOL, golden: GOLDEN, id });
const msgs = ws => ws.got.filter(s => s !== 'pong').map(s => JSON.parse(s));
const say = (ws, m) => ws.send(typeof m === 'string' ? m : JSON.stringify(m));
// The clock moved on ms, the apps of ws still open pinging every 15 s as a live app does (the runtime answers).
const wait = async (s, ms, ...ws) => { for (let left = ms; left > 0; left -= 15000) { await s.h.advance(Math.min(15000, left)); for (const w of ws) if (w.readyState === 1) await say(w, 'ping'); } };
// XP for level 1, 19 and 50 (src/progress/progress.test.mjs).
const LEVEL = { 1: 0, 19: 11250, 50: 68600 };
// Alice, Bob and Carol have taken the terms (strangers to each other); RevenueCat is off (every player has the unlock)
// unless env says otherwise. h is the queue's Durable Object, reached through the Worker's /api/queue as the app reaches it.
async function setup(t, more = {}) {
  const DB = d1(), env = { DB, SAVES: open(), SOCKET: open(), CREATE: open(), REDEEM: open(), RC_SECRET: 'off', ...more };
  for (const [id, name] of [[A, 'Alice'], [B, 'Bob'], [C, 'Carol']]) await post(env, '/api/profile', { id, terms: TERMS, band: 'adult', name });
  const h = durable(t, Queue, env), named = [];
  env.QUEUE = { idFromName: n => (named.push(n), n), get: () => ({ fetch: req => h.obj.fetch(req) }) };
  const connect = async (headers = {}) => (await worker.fetch(new Request('https://runout.win/api/queue', { headers: { upgrade: 'websocket', ...headers } }), env)).webSocket;
  const join = async id => { const w = await connect(); await say(w, hello(id)); return w; };
  const pid = id => DB.db.prepare('SELECT pid FROM players WHERE id = ?').get(id).pid;
  const level = (id, n) => DB.db.prepare('INSERT INTO saves (id, rev, data, updated_at) VALUES (?, 1, ?, ?)').run(id, JSON.stringify({ profile: JSON.stringify({ xp: LEVEL[n] }) }), 'x');
  return { env, DB, h, connect, join, pid, level, named };
}

test('two players near in level are paired: each gets the same new match, accepted, 8-ball race to 1, and the queue lets them go', async t => {
  const s = await setup(t), a = await s.join(A);
  assert.deepEqual(msgs(a), [], 'alone: waiting');
  const b = await s.join(B);
  const [[ma], [mb]] = [msgs(a), msgs(b)];
  assert.equal(ma.t, 'match'); assert.match(ma.match, /^[0-9A-HJKMNP-TV-Z]{8}$/);
  assert.deepEqual(mb, ma);
  assert.deepEqual([a.readyState, b.readyState], [3, 3]);
  const row = s.DB.db.prepare('SELECT host, guest, game, race, call_all, accepted IS NOT NULL AS took, ended FROM matches WHERE code = ?').get(ma.match);
  assert.deepEqual({ ...row }, { host: s.pid(A), guest: s.pid(B), game: 8, race: 1, call_all: 1, took: 1, ended: null });
  assert.deepEqual([...new Set(s.named)], ['quick8'], 'one queue');
});

test('the match server seats both strangers, with quick chat only', async t => {
  const s = await setup(t), a = await s.join(A), code = (await s.join(B), msgs(a)[0].match);
  t.mock.timers.reset(); // the queue's clock off: the match server's own
  const m = durable(t, Match, s.env);
  s.env.MATCH = { idFromName: n => n, get: () => ({ fetch: req => m.obj.fetch(req) }) };
  const sock = async () => (await worker.fetch(new Request(`https://runout.win/api/match?m=${code}`, { headers: { upgrade: 'websocket' } }), s.env)).webSocket;
  const x = await sock(), y = await sock();
  await say(x, hello(A)); await say(y, hello(B));
  const sync = msgs(y).find(v => v.t === 'sync');
  assert.deepEqual([sync.seat, sync.names, sync.chat, sync.game, sync.race], [1, ['Alice', 'Bob'], 'preset', 8, 1]);
});

test('the level gap allowed grows with the wait; from WIDE_MS anyone is matched', async t => {
  const s = await setup(t);
  s.level(A, 1); s.level(B, 19); s.level(C, 50);
  const a = await s.join(A), b = await s.join(B);
  assert.deepEqual([msgs(a), msgs(b)], [[], []], '18 levels apart: not at once');
  await wait(s, WIDE_MS - 2000, a, b);
  assert.equal(msgs(a)[0]?.t, 'match', 'paired once the gap allowed reaches 18 levels');
  const c = await s.join(C), a2 = await s.join(A);
  await wait(s, WIDE_MS - 2000, c, a2);
  assert.deepEqual([msgs(c), msgs(a2)].map(l => l.filter(m => m.t === 'match')), [[], []], '49 levels apart: not yet');
  await wait(s, 2000, c, a2);
  assert.equal(msgs(c)[0]?.t, 'match', 'anyone from WIDE_MS');
  assert.deepEqual(msgs(a2), msgs(c));
});

test('a second hello on the same socket changes nothing', async t => {
  const s = await setup(t), a = await s.join(A);
  s.DB.db.prepare('UPDATE players SET terms = 0').run();
  await say(a, hello(A));
  assert.deepEqual([msgs(a), a.readyState], [[], 1]);
});

test('a player who leaves is told left and is out of the queue', async t => {
  const s = await setup(t), a = await s.join(A);
  await say(a, { t: 'leave' });
  assert.deepEqual(msgs(a), [{ t: 'left' }]);
  const b = await s.join(B);
  assert.deepEqual(msgs(b), [], 'no one to pair with');
  assert.equal(s.DB.db.prepare('SELECT COUNT(*) n FROM matches').get().n, 0);
});

test('a blocked pair is never paired, and a player on a second socket replaces the first: never paired with themself', async t => {
  const s = await setup(t);
  await post(s.env, '/api/friend', { id: A, block: s.pid(B) });
  const a = await s.join(A), b = await s.join(B);
  await wait(s, WIDE_MS + 5000, a, b);
  assert.deepEqual([msgs(a), msgs(b)], [[], []]);
  await say(b, { t: 'leave' });
  const a2 = await s.join(A);
  assert.equal(msgs(a)[0].error, 'replaced'); assert.equal(a.closeCode, 4400);
  assert.deepEqual(msgs(a2), []);
  const c = await s.join(C);
  assert.deepEqual(msgs(c), msgs(a2)); assert.equal(msgs(c)[0].t, 'match');
});

test('a socket with no sign of life is not paired: only a live app gets a match', async t => {
  const s = await setup(t), a = await s.join(A);
  await s.h.advance(40_000); // Alice's app went quiet: no ping since her hello
  const b = await s.join(B);
  assert.deepEqual([msgs(b), a.readyState, a.closeCode], [[], 3, 4000], 'let go, not for good: an app still there comes back');
  await s.h.advance(30_000); await say(b, 'ping'); await s.h.advance(10_000); // Bob's app pings: live
  const c = await s.join(C);
  assert.equal(msgs(c)[0].t, 'match');
  assert.deepEqual(msgs(b), msgs(c));
});

test('only this version plays: an older app is refused for good, and told to update; a newer one tries again later', async t => {
  const s = await setup(t);
  for (const h of stale) {
    const w = await s.connect();
    await say(w, { ...h, id: A });
    assert.deepEqual([msgs(w)[0].error, w.closeCode], h.v > PROTOCOL ? ['later', 1011] : ['version', 4400], JSON.stringify(h));
  }
});

test('a hello is checked: the id, a merged id, the terms and the unlock; RevenueCat unset or down fails closed', async t => {
  const s = await setup(t);
  const refused = async (env, m) => { const w = await s.connect(); await say(w, m); return [msgs(w)[0]?.error, w.closeCode]; };
  for (const m of [{ ...hello(A), id: undefined }, { t: 'shot', turn: 0, shot: { ang: 0, speed: 1, a: 0, b: 0 } }, 'nope'])
    assert.deepEqual(await refused(s.env, m), ['bad', 4400], JSON.stringify(m));
  s.DB.db.prepare("INSERT INTO merged (id, at) VALUES (?, 'x')").run(C);
  assert.deepEqual(await refused(s.env, hello(C)), ['merged', 4400]);
  assert.deepEqual(await refused(s.env, hello('D'.repeat(26))), ['terms', 4400]);
  const real = globalThis.fetch; t.after(() => { globalThis.fetch = real; });
  let down = false;
  globalThis.fetch = async url => (down ? new Response('{}', { status: 503 }) : String(url).endsWith(`/customers/${A}`)
    ? Response.json({ active_entitlements: { items: [{ entitlement_id: 'entla34ce55f09' }] } }) : Response.json({}, { status: 404 }));
  s.env.RC_SECRET = 'sk_test';
  assert.deepEqual(await refused(s.env, hello(B)), ['locked', 4400], 'Bob has no unlock');
  const a = await s.join(A);
  assert.deepEqual([msgs(a), a.readyState], [[], 1], 'Alice has it: she waits');
  down = true;
  assert.deepEqual(await refused(s.env, hello(B)), ['down', 1011]);
  assert.match(msgs(await s.join(B))[0].message, /queue/i, 'the queue\'s own words, not the match server\'s');
  down = false; delete s.env.RC_SECRET;
  assert.deepEqual(await refused(s.env, hello(B)), ['down', 1011], 'no key: fails closed');
});

test('the socket route keeps the match route\'s rules', async t => {
  const s = await setup(t);
  const get = (headers = {}, method = 'GET', env = s.env) => worker.fetch(new Request('https://runout.win/api/queue', { method, headers }), env);
  assert.equal((await get()).status, 426);
  assert.equal((await get({ upgrade: 'websocket', origin: 'https://evil.test' })).status, 403);
  assert.equal((await get({ upgrade: 'websocket' }, 'GET', { ...s.env, SOCKET: { limit: async () => ({ success: false }) } })).status, 429);
  const r = await get({}, 'POST');
  assert.deepEqual([r.status, r.headers.get('allow')], [405, 'GET']);
});

// The handlers called straight, not one at a time: on Cloudflare a handler waiting on D1 or RevenueCat lets the next
// event in (test/do.mjs runs events one at a time, so these call the Durable Object as the runtime may).
const server = s => s.h.obj.ctx.getWebSockets().at(-1);
const at = (s, w) => w.deserializeAttachment();

test('two hellos at once on one socket: one RevenueCat call, one player in the queue', async t => {
  const s = await setup(t, { RC_SECRET: 'sk_test' });
  const real = globalThis.fetch; t.after(() => { globalThis.fetch = real; });
  let calls = 0;
  globalThis.fetch = async () => { calls++; await new Promise(r => setTimeout(r, 5)); return Response.json({ active_entitlements: { items: [{ entitlement_id: 'entla34ce55f09' }] } }); };
  const a = await s.connect(), w = server(s);
  await Promise.all([1, 2].map(() => s.h.obj.webSocketMessage(w, JSON.stringify(hello(A)))));
  assert.deepEqual([calls, msgs(a), a.readyState, at(s, w).pid], [1, [], 1, s.pid(A)]);
});

test('a socket that says no hello is let go after HELLO_MS; the queue takes at most its cap of sockets', async t => {
  const s = await setup(t), quiet = await s.connect();
  await s.h.advance(11_000);
  const a = await s.join(A);
  assert.deepEqual([quiet.readyState, a.readyState], [3, 1], 'closed when the next socket came');
  const b = await s.connect();
  await s.h.advance(11_000); await say(a, 'ping');
  await s.join(C); // a pass
  assert.equal(b.readyState, 3, 'and by a pass');
  const full = { ...s.env, QUEUE: { idFromName: n => n, get: () => ({ fetch: req => s.h.obj.fetch(req) }) } };
  const socks = [];
  for (let r; (r = await worker.fetch(new Request('https://runout.win/api/queue', { headers: { upgrade: 'websocket' } }), full)).status === 101;) socks.push(r.webSocket);
  const r = await worker.fetch(new Request('https://runout.win/api/queue', { headers: { upgrade: 'websocket' } }), full);
  assert.deepEqual([r.status, (await r.json()).error], [429, 'full']);
  assert.ok(socks.length >= 100 && socks.length <= 1000, `cap ${socks.length}`);
  for (const w of socks) w.answers = false; // apps gone with no close: their sockets stay listed, closing, once let go
  await s.h.advance(11_000);
  assert.equal((await worker.fetch(new Request('https://runout.win/api/queue', { headers: { upgrade: 'websocket' } }), full)).status, 101, 'a closed socket does not count');
});

test('D1 failing in a pass ends the pass: the alarm tries again, the longest waiting first', async t => {
  const s = await setup(t);
  let fails = 0; const prep = s.DB.prepare.bind(s.DB);
  s.DB.prepare = q => (q.includes('FROM blocks') && fails-- > 0 ? { bind: () => ({ first: async () => { throw Error('d1'); } }) } : prep(q));
  fails = 1; const a = await s.join(A), b = await s.join(B);
  fails = 1; const c = await s.join(C);
  assert.deepEqual([msgs(a), msgs(b), msgs(c)], [[], [], []], 'no pair tried after the error');
  await s.h.advance(2000);
  assert.equal(msgs(a)[0]?.t, 'match'); assert.deepEqual(msgs(b), msgs(a)); assert.deepEqual(msgs(c), []);
});

test('the match failing to save ends the pass too: the alarm pairs the longest waiting first', async t => {
  const s = await setup(t);
  s.DB.db.prepare('INSERT INTO blocks (pid, blocked) VALUES (?, ?)').run(s.pid(A), s.pid(B));
  let fails = 0; const prep = s.DB.prepare.bind(s.DB);
  s.DB.prepare = q => (q.startsWith('INSERT INTO matches') && fails-- > 0 ? { bind: () => ({ run: async () => { throw Error('d1'); } }) } : prep(q));
  const a = await s.join(A), b = await s.join(B);
  fails = 1; const c = await s.join(C);
  assert.deepEqual([msgs(a), msgs(b), msgs(c)], [[], [], []], 'Alice and Carol failed: Bob and Carol not tried');
  await s.h.advance(2000);
  assert.equal(msgs(a)[0]?.t, 'match'); assert.deepEqual(msgs(c), msgs(a)); assert.deepEqual(msgs(b), []);
});

// Alice is in; Bob's hello pairs them, with the INSERT held (then failing, or not) until go() lets it on.
async function held(t, fail) {
  const s = await setup(t), a = await s.join(A), b = await s.connect(), wb = server(s);
  let go; const gate = new Promise(r => { go = r; });
  const prep = s.DB.prepare.bind(s.DB);
  s.DB.prepare = q => { const st = prep(q); if (!q.startsWith('INSERT INTO matches')) return st; return { bind: (...x) => ({ run: async () => { await gate; if (fail) throw Error('d1'); return st.bind(...x).run(); } }) }; };
  const pairing = s.h.obj.webSocketMessage(wb, JSON.stringify(hello(B)));
  while (!at(s, s.h.obj.ctx.getWebSockets()[0])?.taken) await new Promise(r => setTimeout(r, 1));
  return { s, a, b, wa: s.h.obj.ctx.getWebSockets()[0], go, pairing };
}

test('a leave while being paired waits for the pair: it fails, the player is told left and let go; the other waits on', async t => {
  const { s, a, b, wa, go, pairing } = await held(t, true);
  await s.h.obj.webSocketMessage(wa, JSON.stringify({ t: 'leave' }));
  assert.deepEqual(msgs(a), [], 'nothing yet: a match may still come');
  go(); await pairing;
  assert.deepEqual([msgs(a), a.readyState, msgs(b), b.readyState], [[{ t: 'left' }], 3, [], 1]);
});

test('a leave while being paired, and the pair made: the match, not left', async t => {
  const { s, a, wa, go, pairing } = await held(t, false);
  await s.h.obj.webSocketMessage(wa, JSON.stringify({ t: 'leave' }));
  go(); await pairing;
  assert.deepEqual(msgs(a).map(m => m.t), ['match']);
});

test('a pair being made longer than TAKEN_MS (D1 hung) does not hold a leave', async t => {
  const { s, a, wa, go, pairing } = await held(t, false);
  t.mock.timers.setTime(Date.now() + 16_000);
  await s.h.obj.webSocketMessage(wa, JSON.stringify({ t: 'leave' }));
  assert.deepEqual([msgs(a), a.readyState], [[{ t: 'left' }], 3]);
  go(); await pairing;
  assert.equal(s.DB.db.prepare('SELECT COUNT(*) n FROM matches').get().n, 0, 'the match made after is taken back');
});

test('a second socket of a player being paired is refused for now (the app tries again): one player is never in two pairs', async t => {
  const { s, a, go, pairing } = await held(t, false);
  const a2 = await s.connect(), w2 = server(s);
  await s.h.obj.webSocketMessage(w2, JSON.stringify(hello(A)));
  assert.deepEqual([msgs(a2)[0].error, a2.closeCode], ['down', 1011]);
  go(); await pairing;
  assert.equal(msgs(a)[0].t, 'match');
});

test('the wait goes on over a reconnect: the first join counts, until KEEP_MS after the socket went', async t => {
  const s = await setup(t);
  s.level(A, 1); s.level(C, 50);
  const a = await s.join(A);
  await wait(s, 30_000, a);
  await a.drop();
  await s.h.advance(3000);
  const a2 = await s.join(A), c = await s.join(C);
  await wait(s, 8000, a2, c);
  assert.equal(msgs(c)[0]?.t, 'match', 'Alice joined 41 s ago: anyone');
  s.level(B, 50);
  const b = await s.join(B);
  await b.drop();
  await s.h.advance(61_000);
  const b2 = await s.join(B), a3 = await s.join(A);
  assert.deepEqual([msgs(b2), msgs(a3)], [[], []], 'gone past KEEP_MS: a new wait, 49 levels apart');
});

test('a player with no save waits at level 1, as most new players are', async t => {
  const s = await setup(t);
  s.level(B, 1);
  const a = await s.join(A), b = await s.join(B);
  assert.equal(msgs(a)[0]?.t, 'match', 'no save: level 1');
  assert.equal(msgs(b)[0]?.t, 'match');
});

// Alice's app never answers the queue's close (its network died), so her socket's close is heard late, past her next match.
for (const way of ['left', 'replaced', 'quiet']) test(`a socket the queue let go (${way}) is out at once: its close heard late does not bring back the old wait`, async t => {
  const s = await setup(t);
  s.level(A, 1); s.level(B, 1); s.level(C, 50);
  const a = await s.join(A); a.answers = false;
  let a2, b;
  if (way === 'quiet') { await s.h.advance(WIDE_MS); b = await s.join(B); a2 = await s.join(A); } // Bob's hello lets Alice's quiet socket go
  else {
    await wait(s, WIDE_MS, a);
    if (way === 'left') await say(a, { t: 'leave' });
    a2 = await s.join(A); b = await s.join(B);
  }
  assert.equal(msgs(b)[0]?.t, 'match'); assert.deepEqual(msgs(a2), msgs(b));
  await s.h.obj.webSocketClose(a.peer, a.closeCode, a.closeReason);
  const a3 = await s.join(A), c = await s.join(C);
  assert.deepEqual([msgs(a3), msgs(c)], [[], []], 'a new wait: 49 levels apart');
});

test('a hello still being checked after STUCK_MS (D1 hung) is let go: the app tries again', async t => {
  const s = await setup(t);
  let go; const gate = new Promise(r => { go = r; });
  const prep = s.DB.prepare.bind(s.DB);
  s.DB.prepare = q => (q.includes('FROM merged') ? { bind: (...x) => ({ first: async k => { await gate; return prep(q).bind(...x).first(k); } }) } : prep(q));
  const a = await s.connect(), checking = s.h.obj.webSocketMessage(server(s), JSON.stringify(hello(A)));
  await s.h.advance(20_000); await s.connect(); // a sweep
  assert.equal(a.readyState, 1, 'past HELLO_MS: its hello came, and is being checked');
  await s.h.advance(11_000); await s.connect();
  assert.deepEqual([a.readyState, a.closeCode], [3, 4000]);
  go(); await checking;
  assert.deepEqual(msgs(a), [], 'the check ends with the socket gone: nothing');
});
