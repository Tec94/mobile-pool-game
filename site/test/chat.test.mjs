// Chat and moderation (#252): the match server's chat (say in, said out to the opponent) and POST /api/report, through
// the Worker and the Match Durable Object as the app reaches them, over the real schema (test/d1.mjs, test/do.mjs).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { durable } from './do.mjs';
import worker, { Match } from '../worker.js';
import { d1 } from './d1.mjs';
import { GOLDEN, PROTOCOL, TERMS } from '../../src/online/protocol.ts';
import { LIVE, NINE } from '../../src/online/fixtures.ts';

const open = () => ({ limit: async () => ({ success: true }) });
const A = 'A'.repeat(26), B = 'B'.repeat(26);
const fresh = () => ({ DB: d1(), SAVES: open(), SOCKET: open(), CREATE: open(), REDEEM: open() });
// POST body to path: the status and the answer; post, the answer only.
const status = async (env, body, path = '/api/report') => { const r = await worker.fetch(new Request(`https://runout.win${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), env); return [r.status, await r.json()]; };
const post = async (env, path, body) => (await status(env, body, path))[1];
const reports = env => env.DB.db.prepare('SELECT COUNT(*) AS n FROM reports').get().n;
const hello = id => ({ t: 'hello', v: PROTOCOL, golden: GOLDEN, id });
const say = (ws, m) => ws.send(JSON.stringify(m));
const take = ws => ws.got.splice(0).map(m => JSON.parse(m)).filter(m => m.t !== 'clock'); // the shot clocks (#250): match.test.mjs
// Alice invites her friend Bob to setup and he accepts, each in the age band given; friends false = they are no longer
// friends by the time they meet; before(env, pids) runs before they join. a and b are their sockets (b undefined while
// guest is false: only Alice is in), sync what each was sent.
async function meet(t, { bands = ['adult', 'adult'], friends = true, before = async () => {}, setup = LIVE.setup, guest = true } = {}) {
  const env = fresh(), { DB } = env;
  for (const [id, name, band] of [[A, 'Alice', bands[0]], [B, 'Bob', bands[1]]]) await post(env, '/api/profile', { id, terms: TERMS, band, ...(band !== 'under13' && { name }) });
  const b = await post(env, '/api/profile', { id: B });
  await post(env, '/api/friend', { id: A, add: b.code });
  const { match: code } = await post(env, '/api/invite', { id: A, to: b.pid, ...setup });
  await post(env, '/api/invite', { id: B, accept: code });
  if (!friends) await post(env, '/api/friend', { id: A, remove: b.pid });
  const pids = [(await post(env, '/api/profile', { id: A })).pid, b.pid];
  await before(env, pids);
  const h = durable(t, Match, env);
  env.MATCH = { idFromName: n => n, get: () => ({ fetch: req => h.obj.fetch(req) }) };
  const connect = async () => (await worker.fetch(new Request(`https://runout.win/api/match?m=${code}`, { headers: { upgrade: 'websocket' } }), env)).webSocket;
  const a = await connect(), bs = guest ? await connect() : undefined;
  await say(a, hello(A)); if (bs) await say(bs, hello(B));
  return { env, DB, h, a, b: bs, sync: [take(a)[0], bs && take(bs)[0]], pids };
}

// Typed chat only between friends who are both 13 or over; everyone else gets the presets.
for (const [bands, friends, chat] of [[['adult', 'adult'], true, 'free'], [['13to15', '16to17'], true, 'free'], [['adult', 'under13'], true, 'preset'],
  [['unknown', 'adult'], true, 'preset'], [['adult', 'adult'], false, 'preset']]) test(`${bands.join(' and ')}, ${friends ? 'friends' : 'no longer friends'}: ${chat} chat`, async t => {
  const { sync } = await meet(t, { bands, friends });
  assert.deepEqual(sync.map(m => m.chat), [chat, chat]);
});

test('a line goes to the opponent only, with the sender\'s seat; typed text trimmed', async t => {
  const { a, b } = await meet(t);
  await say(a, { t: 'say', preset: 0 });
  await say(b, { t: 'say', text: '  Nice one!  ' });
  assert.deepEqual([take(a), take(b)], [[{ t: 'said', seat: 1, text: 'Nice one!' }], [{ t: 'said', seat: 0, preset: 0 }]]);
});

test('a typed line the filter refuses goes nowhere; the sender is told', async t => {
  const { a, b, h } = await meet(t);
  for (const text of ['fuck you', 'add me jack.com']) { await say(a, { t: 'say', text }); await h.advance(1500); }
  assert.deepEqual([take(a).map(m => m.error), take(b)], [['words', 'words'], []]);
});

test('in a preset match typed text is refused both ways and goes nowhere: an under-13 player never sees any; presets pass', async t => {
  const { a, b, h } = await meet(t, { bands: ['adult', 'under13'] });
  await say(a, { t: 'say', text: 'Nice one' }); await say(b, { t: 'say', text: 'Thanks' });
  await h.advance(1500);
  await say(a, { t: 'say', preset: 3 });
  assert.deepEqual([take(a).map(m => m.error), take(b)], [['chat'], [{ t: 'error', error: 'chat', message: 'Only quick chat is on in this match.' }, { t: 'said', seat: 0, preset: 3 }]]);
});

// 1 s, not SAY_MS: the app waits 1.5 s from the tap, and a first line held up on the way must not get the next refused.
test('one line a socket every 1 s: one sooner is refused and goes nowhere, and does not push the next one back', async t => {
  const { a, b, h } = await meet(t);
  await say(a, { t: 'say', preset: 0 });
  await h.advance(900); await say(a, { t: 'say', preset: 1 });
  await h.advance(100); await say(a, { t: 'say', preset: 2 });
  await say(a, hello(A)); await say(a, { t: 'say', preset: 3 }); // a hello asks for the match again, and is no way round the limit
  assert.deepEqual([take(a).map(m => m.error ?? m.t), take(b).map(m => m.preset)], [['slow', 'sync', 'slow'], [0, 2]]);
});

test('once either blocks the other, their lines are dropped both ways without a word; the match goes on', async t => {
  const { env, a, b, pids } = await meet(t);
  await post(env, '/api/friend', { id: B, block: pids[0] });
  await say(a, { t: 'say', preset: 0 }); await say(b, { t: 'say', text: 'bye' });
  assert.deepEqual([take(a), take(b)], [[], []]);
  await say(a, LIVE.log[0]);
  assert.deepEqual(take(b).map(m => m.t), ['shot', 'turn']);
});
test('a line D1 cannot check for a block is dropped', async t => {
  const { DB, a, b } = await meet(t), prepare = DB.prepare;
  DB.prepare = sql => { if (sql.includes('FROM blocks')) throw Error('D1 down'); return prepare(sql); };
  await say(a, { t: 'say', preset: 0 });
  assert.deepEqual([take(a), take(b)], [[], []]);
});

test('a line before the opponent is in is refused', async t => {
  const { a } = await meet(t, { guest: false });
  await say(a, { t: 'say', preset: 0 });
  assert.deepEqual(take(a).map(m => m.error), ['wait']);
});
test('after the match is over, lines still go', async t => {
  const foul = turn => ({ t: 'shot', turn, shot: { ang: 3.14, speed: 0.5, a: 0, b: 0 } }); // three fouls in a row lose a race to 1
  const { a, b, h } = await meet(t, { setup: { ...NINE.setup, race: 1 } });
  for (let k = 0; k < 5; k++) await say(k % 2 ? b : a, foul(k));
  await say(a, foul(5)); take(b);
  assert.equal(take(a).at(-1).error, 'over');
  await h.advance(1500); await say(a, { t: 'say', text: 'Good game' });
  assert.deepEqual(take(b), [{ t: 'said', seat: 0, text: 'Good game' }]);
});

test('once the two are no longer friends, typed lines are refused mid-match; presets still go', async t => {
  const { env, a, b, h, pids } = await meet(t);
  await post(env, '/api/friend', { id: A, remove: pids[1] });
  await say(a, { t: 'say', text: 'Nice one' });
  await h.advance(1500); await say(a, { t: 'say', preset: 0 });
  assert.deepEqual([take(a).map(m => m.error), take(b)], [['chat'], [{ t: 'said', seat: 0, preset: 0 }]]);
});

// Players with profiles (ids of one repeated letter), each named after its id.
async function people(ids, env = fresh()) {
  const pids = [];
  for (const id of ids) pids.push((await post(env, '/api/profile', { id, terms: TERMS, band: 'adult', name: `Player ${id[0]}` })).pid);
  return { env, pids };
}
// x and y played a match (an accepted matches row, either one hosting): only then does a report of the other count.
const played = (env, x, y) => env.DB.db.prepare('INSERT INTO matches (code, host, guest, game, race, call_all, seed, created, accepted) VALUES (?, ?, ?, 8, 1, 0, 1, 1, 1)').run(x + y, x, y);

test('/api/report: a profile reports another player by public id; anything else is refused before it counts', async t => {
  const C = 'C'.repeat(26), N = 'N'.repeat(26), { env, pids } = await people([A, B]);
  await post(env, '/api/profile', { id: N, terms: 0 }); // never accepted the terms
  env.DB.db.prepare('INSERT INTO merged (id, at) VALUES (?, ?)').run(C, '2026-12-05T00:00:00.000Z');
  assert.deepEqual(await status(env, { id: A, pid: pids[1] }), [200, { ok: true }]);
  for (const [body, want] of [[{ pid: pids[1] }, [400, { error: 'id' }]], [{ id: A, pid: 'nope' }, [400, { error: 'pid' }]], [{ id: A }, [400, { error: 'pid' }]],
    [{ id: C, pid: pids[1] }, [410, { error: 'merged' }]], [{ id: N, pid: pids[1] }, [403, { error: 'terms' }]], [{ id: A, pid: pids[0] }, [400, { error: 'self' }]],
    [{ id: A, pid: 'ZZZZZZZZZZZZ' }, [404, { error: 'none' }]]]) assert.deepEqual(await status(env, body), want, JSON.stringify(body));
  assert.equal((await worker.fetch(new Request('https://runout.win/api/report'), env)).status, 405);
});

test('three players\' reports, from players who met them, reset the name for good; a second report does not count, nor the reports spent', async t => {
  const ids = ['A', 'B', 'C', 'D', 'E', 'F'].map(c => c.repeat(26)), { env, pids } = await people(ids), x = pids[0];
  for (const p of pids.slice(1)) played(env, p === pids[2] ? x : p, p === pids[2] ? p : x); // C was the guest, the rest hosted
  const name = async () => (await post(env, '/api/player', { pid: x })).name;
  for (const by of [ids[1], ids[1], ids[2], ids[2]]) assert.deepEqual(await post(env, '/api/report', { id: by, pid: x }), { ok: true }, 'a second report is answered as the first');
  assert.equal(await name(), 'Player A', 'two players so far');
  await post(env, '/api/report', { id: ids[3], pid: x });
  assert.notEqual(await name(), 'Player A', 'the third: a generated name');
  assert.equal(reports(env), 0, 'the reports are spent');
  // A name picked anyway (the app asked before the reports landed) is not taken, and the answer moves the app on.
  const [code, me] = await status(env, { id: ids[0], name: 'Player Z' }, '/api/profile');
  assert.deepEqual([code, me.name, me.named], [200, await name(), true], 'no name of their own again, and the app asks for none');
  for (const by of ids.slice(4)) await post(env, '/api/report', { id: by, pid: x });
  assert.equal(reports(env), 2, 'counted again from none');
});

test('reports from players who never played the player do not count: fresh profiles cannot reset a name', async t => {
  const ids = ['A', 'B', 'C', 'D', 'E'].map(c => c.repeat(26)), { env, pids } = await people(ids), x = pids[0];
  env.DB.db.prepare('INSERT INTO matches (code, host, guest, game, race, call_all, seed, created) VALUES (?, ?, ?, 8, 1, 0, 1, 1)').run('INVITED', pids[1], x); // invited, never accepted
  for (const by of ids.slice(1)) assert.deepEqual(await post(env, '/api/report', { id: by, pid: x }), { ok: true }, 'answered as any report');
  assert.equal((await post(env, '/api/player', { pid: x })).name, 'Player A');
  assert.equal(reports(env), 0);
});

test('a player muted by reports sends presets only, and their own sync says so; the opponent still types', async t => {
  const { a, b, h, sync } = await meet(t, { before: async (env, pids) => {
    const ids = ['C', 'D', 'E'].map(c => c.repeat(26)), them = (await people(ids, env)).pids;
    for (const [k, id] of ids.entries()) { played(env, pids[0], them[k]); await post(env, '/api/report', { id, pid: pids[0] }); }
  } });
  await say(a, { t: 'say', text: 'Nice one' }); await say(b, { t: 'say', text: 'Thanks' });
  await h.advance(1500); await say(a, { t: 'say', preset: 0 });
  assert.deepEqual([take(a), take(b)], [[{ t: 'error', error: 'muted', message: 'Your typed chat is off. Quick chat still works.' }, { t: 'said', seat: 1, text: 'Thanks' }], [{ t: 'said', seat: 0, preset: 0 }]]);
  assert.deepEqual(sync.map(m => m.chat), ['muted', 'free'], 'the muted player\'s app hides its text field');
});
