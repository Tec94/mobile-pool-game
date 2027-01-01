// Ranked 8-ball (#256) and 9-ball (#264): the ranked queues (the Queue Durable Objects ranked8 and ranked9, paired by
// rating), the match server's rating of a ranked result (Glicko-2, src/online/rating.ts), once a pair a UTC day, the
// ranked boards, and the season rollover the weekly cron runs. Over the real schema on node:sqlite (test/d1.mjs), with
// fake sockets, storage and alarms (test/do.mjs).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { durable } from './do.mjs';
import worker, { Match, Queue } from '../worker.js';
import { d1 } from './d1.mjs';
import { GOLDEN, isStanding, PROTOCOL, TERMS, WIDE_MS } from '../../src/online/protocol.ts';
import { follow, glicko, START } from '../../src/online/rating.ts';
import { LIVE } from '../../src/online/fixtures.ts';

const open = () => ({ limit: async () => ({ success: true }) });
const A = 'A'.repeat(26), B = 'B'.repeat(26), C = 'C'.repeat(26), DAY = 864e5;
const call = async (env, path, body) => { const r = await worker.fetch(new Request(`https://runout.win${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), env); return [r.status, await r.json()]; };
const hello = id => ({ t: 'hello', v: PROTOCOL, golden: GOLDEN, id });
const msgs = ws => ws.got.filter(s => s !== 'pong').map(s => JSON.parse(s)).filter(m => m.t !== 'clock');
const say = (ws, m) => ws.send(typeof m === 'string' ? m : JSON.stringify(m));
const wait = async (h, ms, ...ws) => { for (let left = ms; left > 0; left -= 15000) { await h.advance(Math.min(15000, left)); for (const w of ws) if (w.readyState === 1) await say(w, 'ping'); } };

// Alice, Bob and Carol have taken the terms and are strangers; RevenueCat is off. Each match code gets its own Match
// object, built when its first socket comes (the clock starts again there, as each test file's DO clock does).
async function setup(t) {
  const DB = d1(), env = { DB, SAVES: open(), SOCKET: open(), CREATE: open(), REDEEM: open(), RC_SECRET: 'off' };
  for (const [id, name] of [[A, 'Alice'], [B, 'Bob'], [C, 'Carol']]) await call(env, '/api/profile', { id, terms: TERMS, band: 'adult', name });
  const pid = id => DB.db.prepare('SELECT pid FROM players WHERE id = ?').get(id).pid;
  const rate = (id, r, rd, pts = r, game = 8) => DB.db.prepare('INSERT INTO ratings (pid, game, r, rd, vol, pts, season) VALUES (?, ?, ?, ?, 0.06, ?, 1)').run(pid(id), game, r, rd, pts);
  const rating = (id, game = 8) => ({ ...DB.db.prepare('SELECT r, rd, vol, pts, season FROM ratings WHERE pid = ? AND game = ?').get(pid(id), game) });
  const objs = {};
  env.MATCH = { idFromName: n => n, get: n => ({ fetch: req => objs[n].obj.fetch(req) }) };
  // A ranked match row of game between host and guest, as the ranked queue makes it (ranked 0: as the quick queue does),
  // and its object (its clock at `later` ms on); both players in.
  const made = async (host, guest, later = 0, ranked = 1, game = 8, seed = 1) => {
    const code = `R${Object.keys(objs).length}`.padEnd(8, '2');
    DB.db.prepare('INSERT INTO matches (code, host, guest, game, race, call_all, seed, created, accepted, ranked) VALUES (?, ?, ?, ?, 1, 1, ?, 1, 1, ?)').run(code, pid(host), pid(guest), game, seed, ranked);
    t.mock.timers.reset(); objs[code] = durable(t, Match, env); await objs[code].advance(later);
    const sock = async id => { const w = (await worker.fetch(new Request(`https://runout.win/api/match?m=${code}`, { headers: { upgrade: 'websocket' } }), env)).webSocket; await say(w, hello(id)); return w; };
    return { code, h: objs[code], x: await sock(host), y: await sock(guest), sock };
  };
  return { env, DB, pid, rate, rating, made };
}

test('the ranked queue pairs by rating, near first and wider with the wait: a ranked, equal-stats 8-ball match', async t => {
  const s = await setup(t), h = durable(t, Queue, s.env), named = [];
  s.env.QUEUE = { idFromName: n => (named.push(n), n), get: () => ({ fetch: req => h.obj.fetch(req) }) };
  const join = async (id, q = '?q=ranked') => { const w = (await worker.fetch(new Request(`https://runout.win/api/queue${q}`, { headers: { upgrade: 'websocket' } }), s.env)).webSocket; await say(w, hello(id)); return w; };
  s.rate(A, 1500, 50); s.rate(B, 1700, 50);
  const a = await join(A), b = await join(B);
  await wait(h, 16_000, a, b);
  assert.deepEqual([msgs(a), msgs(b)], [[], []], '200 apart with deviations of 50: not yet');
  await wait(h, 4000, a, b);
  const [m] = msgs(a);
  assert.equal(m?.t, 'match', 'the window has grown past 200 by 20 s');
  assert.deepEqual(msgs(b), [m]);
  const row = s.DB.db.prepare('SELECT game, race, call_all, stats, ranked FROM matches WHERE code = ?').get(m.match);
  assert.deepEqual({ ...row }, { game: 8, race: 1, call_all: 1, stats: 'equal', ranked: 1 });
  assert.deepEqual([...new Set(named)], ['ranked8']);
  // Carol is new (1500, deviation 350): near anyone at once. Not in the quick queue's object, and Alice in the quick queue is not ranked.
  const c = await join(C), a2 = await join(A);
  assert.equal(msgs(c)[0]?.t, 'match');
  assert.deepEqual(msgs(a2), msgs(c), 'Alice again, in the ranked queue: Carol\'s match');
  assert.equal(s.DB.db.prepare('SELECT ranked FROM matches WHERE code = ?').get(msgs(c)[0].match).ranked, 1);
  await join(A, ''); await join(B, '');
  assert.deepEqual([...new Set(named)], ['ranked8', 'quick8']);
});

test('the ranked queue takes 400 apart only from WIDE_MS', async t => {
  const s = await setup(t), h = durable(t, Queue, s.env);
  s.env.QUEUE = { idFromName: n => n, get: () => ({ fetch: req => h.obj.fetch(req) }) };
  const join = async id => { const w = (await worker.fetch(new Request('https://runout.win/api/queue?q=ranked', { headers: { upgrade: 'websocket' } }), s.env)).webSocket; await say(w, hello(id)); return w; };
  s.rate(A, 1500, 50); s.rate(B, 1900, 50);
  const a = await join(A), b = await join(B);
  await wait(h, WIDE_MS - 2000, a, b);
  assert.deepEqual(msgs(a), []);
  await wait(h, 2000, a, b);
  assert.equal(msgs(a)[0]?.t, 'match');
});

test('a second ranked search by one player replaces the first, with no word of the quick match', async t => {
  const s = await setup(t), h = durable(t, Queue, s.env);
  s.env.QUEUE = { idFromName: n => n, get: () => ({ fetch: req => h.obj.fetch(req) }) };
  const join = async id => { const w = (await worker.fetch(new Request('https://runout.win/api/queue?q=ranked', { headers: { upgrade: 'websocket' } }), s.env)).webSocket; await say(w, hello(id)); return w; };
  const a = await join(A);
  await join(A);
  const [m] = msgs(a);
  assert.equal(m.error, 'replaced');
  assert.doesNotMatch(m.message, /quick/i);
});

test('a ranked result moves both ratings (Glicko-2) and season points; both see the tiers at the start and the change at the end', async t => {
  const s = await setup(t), { x, y, sock } = await s.made(A, B);
  assert.deepEqual(msgs(y).find(m => m.t === 'sync').ranked, [1500, 1500], 'a new player is on 1500');
  await say(x, { t: 'concede' });
  const w = glicko(START, [[START, 1]]), l = glicko(START, [[START, 0]]);
  const rated = { t: 'rated', pts: [Math.round(l.r), Math.round(w.r)] };
  assert.deepEqual([msgs(x).at(-1), msgs(y).at(-1)], [rated, rated]);
  const near = (got, want) => Object.keys(want).forEach(k => assert.ok(Math.abs(got[k] - want[k]) < 1e-9, `${k}: ${got[k]} ${want[k]}`));
  near(s.rating(B), { ...w, pts: w.r }); near(s.rating(A), { ...l, pts: l.r });
  const back = await sock(A);
  assert.deepEqual(msgs(back).slice(-1), [rated], 'told again on coming back');
});

test('season points follow the rating from where the season reset put them', async t => {
  const s = await setup(t);
  s.rate(A, 1700, 100, 1600); s.rate(B, 1700, 100);
  const { y } = await s.made(A, B);
  assert.deepEqual(msgs(y).find(m => m.t === 'sync').ranked, [1600, 1700]);
  await say(y, { t: 'concede' });
  const me = { r: 1700, rd: 100, vol: 0.06 }, now = glicko(me, [[me, 1]]).r;
  assert.ok(Math.abs(s.rating(A).pts - follow(1600, 1700, now)) < 1e-9);
});

test('the same pair is rated once a UTC day: a second game that day is unrated, the next day counts', async t => {
  const s = await setup(t), one = await s.made(A, B);
  await say(one.x, { t: 'concede' });
  const after = s.rating(A);
  const two = await s.made(A, B);
  assert.deepEqual([one.x, two.x, two.y].map(w => msgs(w).find(m => m.t === 'sync').unrated), [undefined, true, true], 'told at the start');
  await say(two.y, { t: 'concede' });
  assert.deepEqual(msgs(two.x).at(-1), { t: 'rated' }, 'counted already today');
  assert.deepEqual(s.rating(A), after);
  assert.equal(s.DB.db.prepare('SELECT COUNT(*) n FROM matches WHERE ended IS NOT NULL').get().n, 2, 'the result is kept all the same');
  const other = await s.made(A, C);
  await say(other.y, { t: 'concede' });
  assert.ok(msgs(other.x).at(-1).pts, 'another opponent counts');
  const three = await s.made(A, B, DAY);
  await say(three.y, { t: 'concede' });
  assert.ok(msgs(three.x).at(-1).pts, 'the next day counts');
});

test('a ranked match under way when a player deletes their account (#259) rates only the other one at its end', async t => {
  const s = await setup(t), b = s.pid(B), { x, y } = await s.made(A, B);
  assert.deepEqual(await call(s.env, '/api/forget', { id: B }), [200, { ok: true }]);
  assert.equal(y.closeCode, 4400, 'the match ends at the deletion, and the socket it had is closed');
  const count = (t, where) => s.DB.db.prepare(`SELECT COUNT(*) n FROM ${t} WHERE ${where}`).get(b).n;
  assert.deepEqual([count('ratings', 'pid = ?'), count('scores', 'pid = ?'), count('rated', 'a = ?1 OR b = ?1'), count('accuracy', 'pid = ?')], [0, 0, 0, 0], 'nothing of the deleted account comes back');
  assert.ok(s.rating(A).r > START.r, 'the winner is rated');
  assert.ok(msgs(x).at(-1).t === 'rated');
});

test('a quick match is not rated, and a ranked match not over changes nothing', async t => {
  const s = await setup(t);
  await s.made(A, B); // under way
  const quick = await s.made(A, C, 0, 0);
  await say(quick.y, { t: 'concede' });
  assert.ok(!msgs(quick.x).some(m => m.t === 'rated') && !('ranked' in msgs(quick.x).find(m => m.t === 'sync')));
  assert.equal(s.DB.db.prepare('SELECT COUNT(*) n FROM ratings').get().n, 0);
});

test('the ranked board: top, around me and friends, as other boards; season points as the score', async t => {
  const s = await setup(t);
  for (const [one, two] of [[A, B], [C, B]]) { const m = await s.made(one, two); await say(m.y, { t: 'concede' }); } // Alice and Carol beat Bob
  const [st, top] = await call(s.env, '/api/board', { id: B, board: 'ranked8', view: 'top', n: 10 });
  assert.equal(st, 200); assert.ok(isStanding(top));
  assert.deepEqual(top.rows.map(r => [r.name, r.rank]), [['Alice', 1], ['Carol', 2], ['Bob', 3]], 'Carol beat a Bob already down');
  assert.equal(top.rows.at(-1).score, Math.round(s.rating(B).pts));
  const [, me] = await call(s.env, '/api/board', { id: B, board: 'ranked8', view: 'me', n: 1 });
  assert.deepEqual(me.rows.map(r => [r.name, r.me]), [['Bob', true]]);
  const [, friends] = await call(s.env, '/api/board', { id: B, board: 'ranked8', view: 'friends', n: 10 });
  assert.deepEqual(friends.rows.map(r => r.name), ['Bob'], 'no friends yet');
});

test('the Monday cron rolls the season over once: season points soft-reset and the board with them, the rating kept, the last season\'s badge kept', async t => {
  const s = await setup(t), m = await s.made(A, B);
  await say(m.y, { t: 'concede' });
  s.DB.db.prepare('UPDATE ratings SET season = 1').run();
  const was = s.rating(A), turn = Date.parse('2027-02-15T00:00:00Z');
  await assert.rejects(worker.scheduled({ cron: '0 0 * * MON', scheduledTime: turn }, s.env, {}), /CF_API_TOKEN/); // no token for the cost guard here: the run fails, the rest of it runs
  const now = s.rating(A);
  assert.deepEqual([now.r, now.rd, now.season], [was.r, was.rd, 2]);
  assert.ok(Math.abs(now.pts - (1500 + (was.pts - 1500) / 2)) < 1e-9);
  assert.equal(s.DB.db.prepare("SELECT score FROM scores WHERE board = 'ranked8' AND pid = ?").get(s.pid(A)).score, Math.round(now.pts));
  t.mock.timers.setTime(turn + 1000);
  const [, me] = await call(s.env, '/api/board', { id: A, board: 'ranked8', view: 'me', n: 1 });
  assert.equal(me.badge, Math.round(was.pts), 'season 1 ended on these points');
  await assert.rejects(worker.scheduled({ cron: '0 0 * * MON', scheduledTime: turn + 7 * DAY }, s.env, {}), /CF_API_TOKEN/); // no token for the cost guard here: the run fails, the rest of it runs
  assert.deepEqual(s.rating(A), now, 'once a season');
});

test('a weekly drop that fails does not keep the season from rolling over; the cron still fails, to be seen', async t => {
  const s = await setup(t), m = await s.made(A, B);
  await say(m.y, { t: 'concede' });
  const was = s.rating(A), DB = s.env.DB, down = { bind: () => ({ go: () => { throw Error('D1 down'); } }) };
  const env = { ...s.env, DB: { ...DB, prepare: sql => (sql.includes("'week:'") ? down : DB.prepare(sql)) } };
  await assert.rejects(worker.scheduled({ cron: '0 0 * * MON', scheduledTime: Date.parse('2027-02-15T00:00:00Z') }, env, {}), /D1 down/);
  assert.deepEqual([s.rating(A).season, s.rating(A).pts], [2, 1500 + (was.pts - 1500) / 2]);
});

test('a result written again (D1 took it, the object lost that it had) is not rated twice: both are told the points as they are', async t => {
  const s = await setup(t), { x, h, sock } = await s.made(A, B);
  await say(x, { t: 'concede' });
  const was = [s.rating(A), s.rating(B)], told = msgs(x).at(-1);
  await h.storage.delete(['ended', 'rated']); // lost with the put that would have kept them
  const back = await sock(A);
  assert.deepEqual([s.rating(A), s.rating(B)], was);
  assert.deepEqual(msgs(back).at(-1), told);
});

test('a result written again after midnight UTC is rated on the day the match ended: once', async t => {
  const s = await setup(t), { x, h, sock } = await s.made(A, B, Date.parse('2023-11-14T23:59:55Z') - 1_700_000_000_000);
  await say(x, { t: 'concede' });
  const was = [s.rating(A), s.rating(B)];
  await h.storage.delete(['ended', 'rated']); // lost with the put that would have kept them
  await h.advance(10_000); // into 2023-11-15
  await sock(A);
  assert.deepEqual([s.rating(A), s.rating(B)], was);
  assert.deepEqual(s.DB.db.prepare('SELECT day FROM rated').all().map(r => r.day), ['2023-11-14']);
});

test('a first rated game is in the season it was played: that season\'s cron leaves it be', async t => {
  const s = await setup(t), turn = Date.parse('2027-02-15T00:00:00Z'), m = await s.made(A, B, turn + DAY - 1_700_000_000_000);
  await say(m.y, { t: 'concede' });
  const was = s.rating(A);
  assert.equal(was.season, 2);
  await assert.rejects(worker.scheduled({ cron: '0 0 * * MON', scheduledTime: turn + 7 * DAY }, s.env, {}), /CF_API_TOKEN/); // no token for the cost guard here: the run fails, the rest of it runs
  assert.deepEqual(s.rating(A), was);
});

test('a queue that is not there is refused', async t => {
  const s = await setup(t);
  s.env.QUEUE = { idFromName: n => n, get: () => assert.fail('no queue object') };
  const r = await worker.fetch(new Request('https://runout.win/api/queue?q=ranked10', { headers: { upgrade: 'websocket' } }), s.env);
  assert.deepEqual([r.status, await r.json()], [400, { error: 'queue' }]);
});

// LIVE's steps in a ranked match on its seed: Alice breaks, Bob picks, then shoots after `bob` ms, then Alice after `alice` ms
// (Bob's balls roll for 6.1 s of it: her clock starts when they stop).
async function played(s, bob = 4000, alice = 8000) {
  const m = await s.made(A, B, 0, 1, 8, LIVE.setup.seed), [brk, pick, shot, last] = LIVE.log;
  await say(m.x, brk); await say(m.y, pick);
  await m.h.advance(bob); await say(m.y, shot);
  await m.h.advance(alice); await say(m.x, last);
  return m;
}
const stats = (s, id) => ({ ...s.DB.db.prepare('SELECT shots, n, flagged FROM accuracy WHERE pid = ?').get(s.pid(id)) });

test('a ranked 9-ball match\'s end adds to the same stats', async t => {
  const s = await setup(t), m = await s.made(A, B, 0, 1, 9);
  await say(m.x, { t: 'shot', turn: 0, shot: { ang: 0, speed: 8, a: 0, b: 0 } }); // the break, no shot here
  await say(m.y, { t: 'concede' });
  assert.deepEqual([stats(s, A), stats(s, B)], [{ shots: 0, n: 0, flagged: null }, { shots: 0, n: 0, flagged: null }]);
});

test('a ranked match\'s end adds each player\'s shots, pots and decision times to their stats, once', async t => {
  const s = await setup(t), m = await played(s);
  await say(m.y, { t: 'concede' });
  assert.deepEqual([stats(s, A), stats(s, B)], [{ shots: 1, n: 1, flagged: null }, { shots: 1, n: 1, flagged: null }], 'the break is no shot here');
  const t2 = s.DB.db.prepare('SELECT t FROM accuracy WHERE pid = ?').get(s.pid(B)).t;
  assert.ok(t2 >= 4 && t2 < 5, `Bob took ${t2} s from the end of the pick`);
  const ta = s.DB.db.prepare('SELECT t FROM accuracy WHERE pid = ?').get(s.pid(A)).t;
  assert.ok(ta > 1.8 && ta < 1.9, `Alice took ${ta} s from when Bob's balls stopped, not from his shot`);
  await m.h.storage.delete(['ended', 'rated']); // the write again, as when the object lost that D1 took it
  await m.sock(A);
  assert.equal(stats(s, A).shots, 1, 'not counted twice');
  const quick = await s.made(A, C, 0, 0);
  await say(quick.y, { t: 'concede' });
  assert.equal(stats(s, C).shots, undefined, 'a quick match keeps no stats');
});

test('the match server flags a player by the FLAG_RULE secret\'s thresholds', async t => {
  const s = await setup(t);
  s.env.FLAG_RULE = JSON.stringify({ times: 1, quick: 3, even: 0 }); // one decision is enough, under 3 s is too quick, and one alone is no spread
  const m = await played(s);
  await say(m.y, { t: 'concede' });
  assert.deepEqual([stats(s, A).flagged > 0, stats(s, B).flagged], [true, null], 'Alice took 1.9 s, Bob 4');
});

test('a ranked match in flight when the server started keeping clock starts (a deploy) keeps no time for that shot, and still ends', async t => {
  const s = await setup(t), m = await s.made(A, B, 0, 1, 8, LIVE.setup.seed), [brk, pick, shot, last] = LIVE.log;
  await say(m.x, brk); await say(m.y, pick);
  await m.h.storage.delete('since'); // as a match the server before this one ran
  await m.h.advance(4000); await say(m.y, shot);
  await m.h.advance(8000); await say(m.x, last);
  await say(m.y, { t: 'concede' });
  assert.deepEqual([stats(s, A), stats(s, B)], [{ shots: 1, n: 1, flagged: null }, { shots: 1, n: 0, flagged: null }]);
});

test('a shot sent before the server reckons the last one\'s balls stopped counts as no time, not less', async t => {
  const s = await setup(t), m = await played(s, 4000, 1000); // Bob's balls roll for 6.1 s
  await say(m.y, { t: 'concede' });
  assert.equal(s.DB.db.prepare('SELECT t FROM accuracy WHERE pid = ?').get(s.pid(A)).t, 0);
});

test('the ranked 9-ball queue is its own object, paired from the 9-ball ratings, else the 8-ball ones: a ranked, equal-stats 9-ball match, race to 1', async t => {
  const s = await setup(t), h = durable(t, Queue, s.env), named = [];
  s.env.QUEUE = { idFromName: n => (named.push(n), n), get: () => ({ fetch: req => h.obj.fetch(req) }) };
  const join = async id => { const w = (await worker.fetch(new Request('https://runout.win/api/queue?q=ranked9', { headers: { upgrade: 'websocket' } }), s.env)).webSocket; await say(w, hello(id)); return w; };
  // Alice has an 8-ball row only: her 9-ball window starts from it, deviation 200. Bob's 9-ball row is not his 8-ball one.
  s.rate(A, 1500, 50); s.rate(B, 1500, 50); s.rate(B, 2100, 150, 2100, 9);
  const a = await join(A), b = await join(B);
  await wait(h, 8000, a, b);
  assert.deepEqual([msgs(a), msgs(b)], [[], []], '600 apart by the 9-ball rows (deviations 200 and 150): not yet');
  await wait(h, 8000, a, b);
  const [m] = msgs(a);
  assert.equal(m?.t, 'match', 'the window has grown past 600 by 16 s (Alice\'s 8-ball deviation of 50 would take 28 s)');
  assert.deepEqual(msgs(b), [m]);
  const row = s.DB.db.prepare('SELECT game, race, call_all, stats, ranked FROM matches WHERE code = ?').get(m.match);
  assert.deepEqual({ ...row }, { game: 9, race: 1, call_all: 1, stats: 'equal', ranked: 1 });
  assert.deepEqual([...new Set(named)], ['ranked9']);
});

test('a first ranked 9-ball game starts from the 8-ball rating, deviation at least 200, and season points, and leaves the 8-ball rating be', async t => {
  const s = await setup(t);
  s.rate(A, 1700, 80, 1650);
  const { y } = await s.made(A, B, 0, 1, 9);
  assert.deepEqual(msgs(y).find(m => m.t === 'sync').ranked, [1650, 1500], 'Alice on her 8-ball points, Bob new');
  await say(y, { t: 'concede' });
  const eight = { r: 1700, rd: 80, vol: 0.06 }, seed = { ...eight, rd: 200 }, w = glicko(seed, [[START, 1]]), l = glicko(START, [[seed, 0]]);
  const near = (got, want) => Object.keys(want).forEach(k => assert.ok(Math.abs(got[k] - want[k]) < 1e-9, `${k}: ${got[k]} ${want[k]}`));
  near(s.rating(A, 9), { ...w, pts: follow(1650, 1700, w.r) }); near(s.rating(B, 9), { ...l, pts: l.r });
  assert.deepEqual(s.rating(A), { ...eight, pts: 1650, season: 1 });
  assert.equal(s.DB.db.prepare("SELECT score FROM scores WHERE board = 'ranked9' AND pid = ?").get(s.pid(A)).score, Math.round(follow(1650, 1700, w.r)), 'on the 9-ball board');
  assert.equal(s.DB.db.prepare("SELECT COUNT(*) n FROM scores WHERE board = 'ranked8'").get().n, 0);
  const next = await s.made(A, C, 0, 1, 9);
  assert.equal(msgs(next.x).find(m => m.t === 'sync').ranked[0], Math.round(s.rating(A, 9).pts), 'from then on, the 9-ball row');
});

test('a 9-ball row started after the season turned, before the cron rolled the 8-ball row, starts on its soft-reset points', async t => {
  const s = await setup(t), turn = Date.parse('2027-02-15T00:00:00Z');
  s.rate(A, 1700, 80, 1700); // season 1's 8-ball row, not rolled yet
  const m = await s.made(A, B, turn + DAY - 1_700_000_000_000, 1, 9);
  assert.equal(msgs(m.y).find(x => x.t === 'sync').ranked[0], 1600, 'half as far from 1500, as the cron would put it');
  await say(m.y, { t: 'concede' });
  const w = glicko({ r: 1700, rd: 200, vol: 0.06 }, [[START, 1]]);
  assert.ok(Math.abs(s.rating(A, 9).pts - follow(1600, 1700, w.r)) < 1e-9);
  assert.equal(s.rating(A, 9).season, 2);
});

test('the ranked 9-ball board: its own rows, rolled by the Monday cron, and its own badge', async t => {
  const s = await setup(t);
  s.rate(A, 1600, 100); // an 8-ball row: not on the 9-ball board until a 9-ball game
  const m = await s.made(A, B, 0, 1, 9);
  await say(m.y, { t: 'concede' });
  const [st, top] = await call(s.env, '/api/board', { id: C, board: 'ranked9', view: 'top', n: 10 });
  assert.equal(st, 200); assert.ok(isStanding(top));
  assert.deepEqual(top.rows.map(r => [r.name, r.score]), [['Alice', Math.round(s.rating(A, 9).pts)], ['Bob', Math.round(s.rating(B, 9).pts)]]);
  s.DB.db.prepare('UPDATE ratings SET season = 1').run();
  const was = s.rating(A, 9), turn = Date.parse('2027-02-15T00:00:00Z');
  await assert.rejects(worker.scheduled({ cron: '0 0 * * MON', scheduledTime: turn }, s.env, {}), /CF_API_TOKEN/); // no token for the cost guard here: the run fails, the rest of it runs
  t.mock.timers.setTime(turn + 1000);
  const [, me] = await call(s.env, '/api/board', { id: A, board: 'ranked9', view: 'me', n: 1 });
  assert.deepEqual([me.badge, me.rows[0].score], [Math.round(was.pts), Math.round(1500 + (was.pts - 1500) / 2)]);
  const [, eight] = await call(s.env, '/api/board', { id: A, board: 'ranked8', view: 'me', n: 1 });
  assert.equal(eight.badge, 1600, 'the 8-ball badge is the 8-ball row\'s');
});

test('the pair cap is a game\'s: a pair rated at 8-ball today is rated once at 9-ball today too', async t => {
  const s = await setup(t), eight = await s.made(A, B);
  await say(eight.y, { t: 'concede' });
  const one = await s.made(A, B, 0, 1, 9);
  await say(one.y, { t: 'concede' });
  assert.ok(msgs(one.x).at(-1).pts, 'the first 9-ball game today counts');
  const two = await s.made(A, B, 0, 1, 9);
  assert.deepEqual([one.x, two.x].map(w => msgs(w).find(m => m.t === 'sync').unrated), [undefined, true]);
  await say(two.y, { t: 'concede' });
  assert.deepEqual(msgs(two.x).at(-1), { t: 'rated' }, 'the second does not');
});
