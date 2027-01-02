// Friend cups (#262): POST /api/cup { make | accept | decline | start | leave } and POST /api/cups, the bracket the server
// seeds and moves on, each match a matches row played at the match server. Through the Worker's fetch over the real schema
// on node:sqlite (test/d1.mjs), every match's Durable Object on one clock (test/do.mjs namespace); Expo's push API is a
// stub of global fetch.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import worker, { Match } from '../worker.js';
import { d1 } from './d1.mjs';
import { namespace } from './do.mjs';
import { GOLDEN, isCupView, PROTOCOL, TERMS, TURN_MS } from '../../src/online/protocol.ts';
import { levelOf } from '../../src/progress/profile.ts';
import { sql } from '../scripts/admin.mjs';

const open = () => ({ limit: async () => ({ success: true }) });
// Every cup the Worker answers is one the app reads (protocol.ts isCupView), so the views here are the app's.
const call = async (env, path, body) => {
  const r = await worker.fetch(new Request(`https://runout.win${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), env), b = await r.json();
  for (const v of b.cups ?? []) assert(isCupView(v), JSON.stringify(v));
  return [r.status, b];
};
const ID = k => k.repeat(26), MIN = 60_000;
// The players: the host A and friends B to H, each with a save whose XP sets their level (xp by letter).
async function setup(t, xp = {}) {
  const DB = d1(), env = { DB, SAVES: open(), SOCKET: open(), CREATE: open(), REDEEM: open() }, sent = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => { const body = JSON.parse(init.body); sent.push(...body); return Response.json({ data: body.map(() => ({ status: 'ok' })) }); });
  const ns = namespace(t, Match, env), p = {};
  env.MATCH = { idFromName: n => n, get: n => ({ fetch: req => ns.get(n).obj.fetch(req) }) };
  for (const k of 'ABCDEFGH') {
    p[k] = { id: ID(k), ...(await call(env, '/api/profile', { id: ID(k), terms: TERMS, band: 'adult', name: `Pl${k}` }))[1] };
    DB.db.prepare('INSERT INTO saves (id, rev, data, updated_at) VALUES (?, 1, ?, ?)').run(ID(k), JSON.stringify({ profile: JSON.stringify({ xp: xp[k] ?? 0 }) }), 'x');
    await call(env, '/api/push', { id: ID(k), token: `ExponentPushToken[${k}]`, platform: 'ios' });
    if (k !== 'A') await call(env, '/api/friend', { id: ID('A'), add: p[k].code });
  }
  const who = pid => Object.keys(p).find(k => p[k].pid === pid);
  return { DB, env, ns, p, sent, who };
}
const cup = (s, k, act) => call(s.env, '/api/cup', { id: ID(k), ...act });
const list = async (s, k) => (await call(s.env, '/api/cups', { id: ID(k) }))[1].cups;
const RULES = { game: 9, best: 3, callAll: false };
// A cup of the host A and these friends, each of whom accepts, then started.
async function started(s, keys, rules = RULES) {
  const [, { cup: code }] = await cup(s, 'A', { make: { ...rules, to: keys.map(k => s.p[k].pid) } });
  for (const k of keys) await cup(s, k, { accept: code });
  assert.equal((await cup(s, 'A', { start: code }))[0], 200);
  return code;
}
const rows = (s, code) => s.DB.db.prepare('SELECT * FROM matches WHERE cup = ? ORDER BY slot').all(code).map(r => ({ ...r }));
const hello = id => ({ t: 'hello', v: PROTOCOL, golden: GOLDEN, id });
const say = (ws, m) => ws.send(JSON.stringify(m));
const msgs = ws => ws.got.splice(0).filter(m => m !== 'pong').map(m => JSON.parse(m)).filter(m => m.t !== 'clock');
// A player's socket to a match, through the Worker's /api/match as the app opens it, past their hello.
async function join(s, match, k) {
  const ws = (await worker.fetch(new Request(`https://runout.win/api/match?m=${match}`, { headers: { upgrade: 'websocket' } }), s.env)).webSocket;
  await say(ws, hello(ID(k)));
  return ws;
}
const mine = (cups, code) => cups.find(c => c.cup === code);
// An open cup's entrants: the host first, then the rest by public id (the order the test compares them in).
const norm = cups => cups.map(v => ({ ...v, entrants: [v.entrants[0], ...v.entrants.slice(1).sort((x, y) => (x.pid < y.pid ? -1 : 1))] }));

test('a host makes a cup of friends, each is pushed and sees it open; one takes it, one turns it down', async t => {
  const s = await setup(t), { p } = s;
  const [st, made] = await cup(s, 'A', { make: { ...RULES, async: true, to: [p.B.pid, p.C.pid, p.D.pid] } });
  assert.equal(st, 200); assert.match(made.cup, /^[0-9A-HJKMNP-TV-Z]{8}$/);
  assert.deepEqual(s.sent.map(m => [m.to, m.body]), ['B', 'C', 'D'].map(k => [`ExponentPushToken[${k}]`, 'PlA invites you to a 9-ball cup.']));
  const view = { cup: made.cup, host: p.A.pid, game: 9, best: 3, callAll: false, async: true, state: 'open' };
  const entrants = took => [{ pid: p.A.pid, name: 'PlA', in: true }, ...['B', 'C', 'D'].map(k => ({ pid: p[k].pid, name: `Pl${k}`, in: took.includes(k) }))];
  assert.deepEqual(norm(made.cups), norm([{ ...view, entrants: entrants([]) }]));
  assert.deepEqual(norm(await list(s, 'B')), norm([{ ...view, entrants: entrants([]) }]));
  const [ok, took] = await cup(s, 'B', { accept: made.cup.toLowerCase() });
  assert.deepEqual([ok, norm(took.cups)], [200, norm([{ ...view, entrants: entrants(['B']) }])]);
  assert.deepEqual(await cup(s, 'B', { accept: made.cup }), [404, { error: 'none' }], 'once');
  assert.deepEqual(await cup(s, 'C', { decline: made.cup }), [200, { cups: [] }]);
  assert.deepEqual(norm(await list(s, 'A'))[0].entrants.map(e => e.pid), norm([{ entrants: [p.A, p.B, p.D] }])[0].entrants.map(e => e.pid));
  assert.deepEqual(await cup(s, 'E', { accept: made.cup }), [404, { error: 'none' }], 'not invited');
  assert.deepEqual(await list(s, 'E'), []);
});

test('only 3 to 7 of the host\'s own friends, checked before any query; a blocked player cannot join one their blocker is in', async t => {
  const s = await setup(t), { p } = s, to = ks => ks.map(k => p[k].pid);
  const shut = { ...s.env, DB: { prepare: () => { throw Error('queried'); }, batch: () => { throw Error('queried'); } } };
  for (const make of [{ ...RULES, to: to(['B', 'C']) }, { ...RULES, to: to(['B', 'C', 'D', 'E', 'F', 'G', 'H', 'A']) }, { ...RULES, to: to(['B', 'B', 'C']) },
    { ...RULES, best: 2, to: to(['B', 'C', 'D']) }, { ...RULES, game: 10, to: to(['B', 'C', 'D']) }, { ...RULES, callAll: 'no', to: to(['B', 'C', 'D']) },
    { ...RULES, async: 1, to: to(['B', 'C', 'D']) }, { ...RULES, to: ['x', ...to(['B', 'C'])] }, { ...RULES }])
    assert.equal((await call(shut, '/api/cup', { id: ID('A'), make }))[0], 400, JSON.stringify(make));
  assert.equal((await call(shut, '/api/cup', { id: ID('A'), accept: 'x' }))[0], 400);
  assert.equal((await call(shut, '/api/cup', { id: ID('A'), accept: 'ABCD2345', start: 'ABCD2345' }))[0], 400);
  assert.deepEqual(await cup(s, 'B', { make: { ...RULES, to: to(['A', 'C', 'D']) } }), [404, { error: 'none' }], 'C and D are not B\'s friends');
  assert.deepEqual(await cup(s, 'A', { make: { ...RULES, to: to(['A', 'C', 'D']) } }), [400, { error: 'self' }]);
  const [, { cup: code }] = await cup(s, 'A', { make: { ...RULES, to: to(['B', 'C', 'D']) } });
  await call(s.env, '/api/friend', { id: ID('C'), block: p.B.pid });
  await cup(s, 'C', { accept: code });
  assert.deepEqual(await cup(s, 'B', { accept: code }), [404, { error: 'none' }], 'C, who blocked B, is in');
  await cup(s, 'B', { decline: code });
  s.DB.db.prepare('INSERT INTO merged (id, at) VALUES (?, ?)').run(ID('D'), 'x');
  assert.deepEqual([await cup(s, 'D', { accept: code }), await call(s.env, '/api/cups', { id: ID('Z') })], [[410, { error: 'merged' }], [403, { error: 'terms' }]]);
});

test('an open cup takes players for a day: then its invites cannot be taken and it is gone from every list', async t => {
  const s = await setup(t), { p } = s;
  const [, { cup: code }] = await cup(s, 'A', { make: { ...RULES, to: ['B', 'C', 'D'].map(k => p[k].pid) } });
  await cup(s, 'B', { accept: code });
  s.DB.db.prepare('UPDATE cups SET created = created - 24 * 3600000').run();
  assert.deepEqual(await cup(s, 'C', { accept: code }), [404, { error: 'none' }]);
  assert.deepEqual(await cup(s, 'A', { start: code }), [404, { error: 'none' }]);
  assert.deepEqual([await list(s, 'A'), await list(s, 'B')], [[], []]);
});

test('the host starts with 4 or more in: the open invites drop, the players are seeded by level with byes to the top seeds, and each first match whose two players are known is made', async t => {
  // levels: B 5, C and E 3 (a tie, ordered by the cup's seed), A 2, D 1
  const s = await setup(t, { A: 200, B: 1100, C: 450, D: 0, E: 650 }), { p } = s;
  assert.deepEqual(['A', 'B', 'C', 'D', 'E'].map(k => levelOf([200, 1100, 450, 0, 650]['ABCDE'.indexOf(k)]).level), [2, 5, 3, 1, 3]);
  const [, { cup: code }] = await cup(s, 'A', { make: { ...RULES, to: ['B', 'C', 'D', 'E', 'F'].map(k => p[k].pid) } });
  await cup(s, 'B', { accept: code }); await cup(s, 'C', { accept: code });
  assert.deepEqual(await cup(s, 'A', { start: code }), [409, { error: 'few' }], 'three in');
  await cup(s, 'D', { accept: code }); await cup(s, 'E', { accept: code });
  assert.deepEqual(await cup(s, 'B', { start: code }), [404, { error: 'none' }], 'the host only');
  s.sent.length = 0;
  const [st, { cups: [v] }] = await cup(s, 'A', { start: code });
  assert.equal(st, 200);
  const seeds = v.entrants.map(e => s.who(e.pid));
  assert.deepEqual([seeds[0], [...seeds.slice(1, 3)].sort(), seeds[3], seeds[4]], ['B', ['C', 'E'], 'A', 'D'], 'F never took it');
  assert.deepEqual([v.state, v.size, v.res], ['on', 8, [{ w: 0, bye: true }, null, { w: 0, bye: true }, { w: 0, bye: true }, null, null, null]]);
  const made = rows(s, code);
  assert.deepEqual(made.map(r => [r.slot, s.who(r.host), s.who(r.guest)]), [[1, 'A', 'D'], [5, seeds[1], seeds[2]]], 'seed 4 meets 5; seeds 2 and 3, both through on byes, meet already');
  for (const r of made) assert.deepEqual([r.game, r.race, r.call_all, r.stats, r.async, r.turn, r.due, r.accepted === r.created, r.ended], [9, 2, 0, 'equal', 0, null, null, true, null]);
  assert.deepEqual(s.sent.map(m => [m.to, m.data.match]).sort(), [['A', made[0].code], ['D', made[0].code], [seeds[1], made[1].code], [seeds[2], made[1].code]].map(([k, c]) => [`ExponentPushToken[${k}]`, c]).sort());
  assert.deepEqual(v.play, { slot: 1, match: made[0].code }, 'the host\'s match to play');
  assert.deepEqual(mine(await list(s, 'B'), code).play, null, 'B waits on the semifinal');
  assert.deepEqual(await cup(s, 'F', { accept: code }), [404, { error: 'none' }], 'too late');
});

test('the bracket moves on through the final: a concede, a forfeit, a player who leaves, and no rematch', async t => {
  const s = await setup(t, { A: 200, B: 1100, C: 450, D: 0, E: 650 }), code = await started(s, ['B', 'C', 'D', 'E']);
  let [r1, r5] = rows(s, code);
  const a = await join(s, r1.code, 'A'), d = await join(s, r1.code, 'D');
  await say(d, { t: 'concede' }); // D concedes: A goes on to meet B
  assert.deepEqual(msgs(a).find(m => m.t === 'end'), { t: 'end', winner: 0, why: 'concede' });
  const semi = rows(s, code).find(r => r.slot === 4);
  assert.deepEqual([rows(s, code)[0].winner, s.who(semi.host), s.who(semi.guest)], [0, 'B', 'A']);
  // the other semifinal: its guest drops and is not back within the grace, so the host wins by forfeit
  const h = await join(s, r5.code, s.who(r5.host)), g = await join(s, r5.code, s.who(r5.guest));
  await g.drop();
  await s.ns.advance(40_000); h.send('ping'); // the host's app still there
  await s.ns.advance(20_000);
  assert.deepEqual(msgs(h).find(m => m.t === 'end'), { t: 'end', winner: 0, why: 'forfeit' });
  assert.equal(rows(s, code).find(r => r.slot === 6), undefined, 'the final waits on B against A');
  // B leaves the cup: the semifinal is A's, and the final is made
  assert.equal((await cup(s, 'B', { leave: code }))[0], 200);
  const fin = rows(s, code).find(r => r.slot === 6);
  assert.deepEqual([rows(s, code).find(r => r.slot === 4).winner, s.who(fin.host), s.who(fin.guest)], [1, 'A', s.who(r5.host)]);
  const x = await join(s, fin.code, 'A'), y = await join(s, fin.code, s.who(fin.host === s.p.A.pid ? fin.guest : fin.host));
  await say(x, { t: 'concede' });
  await say(x, { t: 'rematch' });
  assert.deepEqual(msgs(x).at(-1), { t: 'error', error: 'cup', message: 'A cup match has no rematch.' });
  const v = mine(await list(s, 'A'), code);
  assert.deepEqual([v.state, v.res, v.play], ['over', [{ w: 0, bye: true }, { w: 0 }, { w: 0, bye: true }, { w: 0, bye: true }, { w: 1, wo: true }, { w: 0 }, { w: 1 }], null], 'A never came to the semifinal B left: a walkover, no match won');
  assert.notEqual(s.DB.db.prepare('SELECT ended FROM cups WHERE code = ?').get(code).ended, null);
  assert.equal(y.readyState, 1);
});

test('a live match nobody finished: 15 min on, the player who came wins it, and with neither there the higher seed; the late player is told it is gone', async t => {
  const s = await setup(t, { A: 0, B: 1100, C: 450, D: 200 }), code = await started(s, ['B', 'C', 'D']); // seeds B, C, D, A
  const [r0, r1] = rows(s, code);
  assert.deepEqual([r0, r1].map(r => [s.who(r.host), s.who(r.guest)]), [['B', 'A'], ['C', 'D']]);
  const a = await join(s, r0.code, 'A'); // only the guest came
  await s.ns.advance(15 * MIN - 1);
  assert.deepEqual(mine(await list(s, 'B'), code).res, [null, null, null], 'not yet');
  assert.equal(msgs(a).find(m => m.t === 'end'), undefined);
  await s.ns.advance(1);
  assert.deepEqual(msgs(a).find(m => m.t === 'end'), { t: 'end', winner: 1, why: 'walkover' }, 'A, waiting on the Live screen, is told at once');
  const v = mine(await list(s, 'B'), code);
  assert.deepEqual(v.res, [{ w: 1 }, { w: 0, wo: true }, null], 'A came; nobody came to C against D: C, the higher seed, wins no match');
  const fin = rows(s, code)[2];
  assert.deepEqual([fin.slot, s.who(fin.host), s.who(fin.guest)], [2, 'A', 'C']);
  assert.deepEqual(mine(await list(s, 'C'), code).play, { slot: 2, match: fin.code });
  const late = await join(s, r0.code, 'B');
  assert.deepEqual([msgs(late).at(-1), late.closeCode], [{ t: 'error', error: 'gone', message: 'This cup match is over. See the cup for the result.' }, 4400]);
});

test('turn by turn: a turn run out at the match server loses the match, and one nobody opened goes to the higher seed a day and 5 min on', async t => {
  const s = await setup(t, { A: 0, B: 1100, C: 450, D: 200 }), code = await started(s, ['B', 'C', 'D'], { ...RULES, async: true });
  const [r0, r1] = rows(s, code), t0 = Date.now();
  assert.deepEqual([r0.turn, r0.due, r0.async], [0, t0 + TURN_MS, 1]);
  await join(s, r0.code, 'B'); // B breaks, and does not
  await s.ns.advance(TURN_MS);
  assert.deepEqual(rows(s, code).slice(0, 2).map(r => r.winner), [1, null], 'B lost on the clock; nobody opened C against D yet');
  await s.ns.advance(5 * MIN);
  assert.deepEqual(mine(await list(s, 'A'), code).res, [{ w: 1, wo: true }, { w: 0, wo: true }, null], 'A and C never opened theirs: no match won');
  const fin = rows(s, code)[2];
  assert.deepEqual([s.who(fin.host), s.who(fin.guest), fin.turn, fin.due], ['A', 'C', 0, Date.now() + TURN_MS]);
});

test('a block ends a turn-by-turn cup match between the two, the blocker conceding, and the cup moves on', async t => {
  const s = await setup(t, { A: 0, B: 1100, C: 450, D: 200 }), code = await started(s, ['B', 'C', 'D'], { ...RULES, async: true });
  await call(s.env, '/api/friend', { id: ID('A'), block: s.p.B.pid }); // B against A
  assert.deepEqual(rows(s, code)[0].winner, 0, 'B goes on');
  await call(s.env, '/api/friend', { id: ID('D'), block: s.p.C.pid });
  const fin = rows(s, code)[2];
  assert.deepEqual([rows(s, code)[1].winner, s.who(fin.host), s.who(fin.guest)], [0, 'B', 'C'], 'D conceded: the final is made from the blocks alone');
});

test('before the start a player who leaves is out of it but keeps the invite, and the host leaving ends the cup for all', async t => {
  const s = await setup(t), { p } = s;
  const [, { cup: code }] = await cup(s, 'A', { make: { ...RULES, to: ['B', 'C', 'D'].map(k => p[k].pid) } });
  await cup(s, 'B', { accept: code });
  const [, left] = await cup(s, 'B', { leave: code });
  assert.deepEqual(mine(left.cups, code).entrants.find(e => e.pid === p.B.pid).in, false, 'out of it, the invite kept');
  assert.deepEqual(mine(await list(s, 'A'), code).entrants.find(e => e.pid === p.B.pid).in, false);
  assert.equal((await cup(s, 'B', { accept: code }))[0], 200, 'and back in while it is open');
  await cup(s, 'B', { leave: code });
  assert.deepEqual(await cup(s, 'E', { leave: code }), [404, { error: 'none' }], 'not in it');
  assert.equal((await cup(s, 'A', { leave: code }))[0], 200);
  assert.deepEqual([await list(s, 'A'), await list(s, 'C'), await cup(s, 'C', { accept: code })], [[], [], [404, { error: 'none' }]]);
});

test('a live cup match: a player who came and went before it began is not counted, so the one waiting alone wins at 15 min', async t => {
  const s = await setup(t, { A: 0, B: 1100, C: 450, D: 200 }), code = await started(s, ['B', 'C', 'D']); // seeds B, C, D, A
  const [r0] = rows(s, code); // B hosts A
  const b = await join(s, r0.code, 'B');
  await s.ns.advance(MIN);
  await b.close(1000); // B leaves the waiting screen
  await s.ns.advance(MIN);
  const a = await join(s, r0.code, 'A');
  assert.equal(rows(s, code)[0].came, 2, 'only A is there');
  await s.ns.advance(13 * MIN);
  assert.deepEqual(msgs(a).find(m => m.t === 'end'), { t: 'end', winner: 1, why: 'walkover' });
  assert.deepEqual(mine(await list(s, 'A'), code).res[0], { w: 1 }, 'a match won: A came');
});

test('a block inside a cup: the pair leave each other\'s open cups, a live cup match between them ends with the blocker conceding, and a later one is never made', async t => {
  const s = await setup(t, { A: 0, B: 1100, C: 450, D: 200 }), { p } = s, to = ks => ks.map(k => p[k].pid);
  for (const k of 'CDE') await call(s.env, '/api/friend', { id: ID('B'), add: p[k].code });
  const [, { cup: bs }] = await cup(s, 'B', { make: { ...RULES, to: to(['A', 'C', 'D']) } });
  await cup(s, 'A', { accept: bs });
  const code = await started(s, ['B', 'C', 'D']); // a live cup of A's: seeds B, C, D, A
  await call(s.env, '/api/friend', { id: ID('A'), block: p.B.pid }); // B against A, live, not begun
  assert.deepEqual(mine(await list(s, 'B'), bs).entrants.find(e => e.pid === p.A.pid), undefined, 'the blocker is out of the cup the player blocked hosts');
  assert.deepEqual(rows(s, code)[0].winner, 0, 'A conceded the live match: B goes on');
  await call(s.env, '/api/friend', { id: ID('B'), block: p.C.pid }); // B and C would meet in the final
  await cup(s, 'D', { leave: code }); // C goes through
  const fin = rows(s, code)[2];
  assert.deepEqual([s.who(fin.host), s.who(fin.guest), fin.winner, fin.ended !== null], ['B', 'C', 1, true], 'the final is not played: B, the blocker, concedes it');
  assert.equal(mine(await list(s, 'C'), code).state, 'over');
});

test('a block takes the player blocked out of the blocker\'s open cup', async t => {
  const s = await setup(t), { p } = s;
  const [, { cup: code }] = await cup(s, 'A', { make: { ...RULES, to: ['B', 'C', 'D'].map(k => p[k].pid) } });
  await cup(s, 'B', { accept: code });
  await call(s.env, '/api/friend', { id: ID('A'), block: p.B.pid });
  assert.equal(mine(await list(s, 'A'), code).entrants.some(e => e.pid === p.B.pid), false);
  assert.deepEqual(await list(s, 'B'), []);
});

test('a turn-by-turn cup match is played from Cups only: the Games list leaves it out', async t => {
  const s = await setup(t, { A: 0, B: 1100, C: 450, D: 200 });
  await started(s, ['B', 'C', 'D'], { ...RULES, async: true });
  assert.deepEqual(await call(s.env, '/api/games', { id: ID('A') }), [200, { games: [] }]);
});

test('a start seeds only the players it read: one in and one out between the read and the write is a 409 to try again', async t => {
  const s = await setup(t), { p } = s;
  const [, { cup: code }] = await cup(s, 'A', { make: { ...RULES, to: ['B', 'C', 'D', 'E'].map(k => p[k].pid) } });
  for (const k of 'BCD') await cup(s, k, { accept: code });
  const real = s.DB.batch;
  s.DB.batch = async list => { s.DB.batch = real; s.DB.db.prepare('UPDATE cup_players SET accepted = 1 WHERE pid = ?').run(p.E.pid); s.DB.db.prepare('UPDATE cup_players SET accepted = NULL WHERE pid = ?').run(p.D.pid); return real(list); };
  assert.deepEqual(await cup(s, 'A', { start: code }), [409, { error: 'retry' }]);
  assert.deepEqual(rows(s, code), []);
  assert.equal(s.DB.db.prepare('SELECT started FROM cups WHERE code = ?').get(code).started, null);
});

test('one open cup a host: a new one replaces it, a cup past its day goes when any is made, and the cups on are listed first', async t => {
  const s = await setup(t), { p } = s, to = ks => ks.map(k => p[k].pid);
  for (const k of 'CDE') await call(s.env, '/api/friend', { id: ID('B'), add: p[k].code });
  const [, { cup: old }] = await cup(s, 'B', { make: { ...RULES, to: to(['C', 'D', 'E']) } });
  s.DB.db.prepare('UPDATE cups SET created = created - 24 * 3600000 WHERE code = ?').run(old);
  const on = await started(s, ['B', 'C', 'D']);
  const [, { cup: first }] = await cup(s, 'A', { make: { ...RULES, to: to(['E', 'F', 'G']) } });
  const [, { cup: second, cups }] = await cup(s, 'A', { make: { ...RULES, game: 8, to: to(['E', 'F', 'H']) } });
  assert.deepEqual(cups.map(c => c.cup), [on, second], 'the cup on first; the first open cup is gone');
  assert.deepEqual(s.DB.db.prepare('SELECT code FROM cups ORDER BY code').all().map(r => r.code).sort(), [on, second].sort(), 'B\'s cup past its day is gone too');
  assert.equal(s.DB.db.prepare('SELECT COUNT(*) AS n FROM cup_players WHERE cup IN (?, ?)').get(first, old).n, 0);
});

test('six list reads at once move a cup on once: each walkover and each next match made once', async t => {
  const s = await setup(t, { A: 0, B: 1100, C: 450, D: 200 }), code = await started(s, ['B', 'C', 'D']);
  await s.ns.advance(15 * MIN);
  s.sent.length = 0;
  const views = await Promise.all('ABCDAB'.split('').map(k => list(s, k)));
  assert(views.every(v => mine(v, code).res[2] === null));
  const made = rows(s, code);
  assert.deepEqual([made.length, made.slice(0, 2).map(r => r.winner), s.sent.length], [3, [0, 0], 2], 'nobody came: the higher seeds, B and C, meet in one final, each pushed once');
});

test('a live cup match: a seat whose leave D1 never took (the unseat failed) is not counted at the walkover, as the match server saw them go', async t => {
  const s = await setup(t, { A: 0, B: 1100, C: 450, D: 200 }), code = await started(s, ['B', 'C', 'D']); // seeds B, C, D, A
  const [r0] = rows(s, code), real = s.DB.prepare; // B hosts A
  s.DB.prepare = sql => (sql.includes('came & ~') ? { bind: () => ({ run: async () => { throw Error('down'); } }) } : real(sql));
  const b = await join(s, r0.code, 'B');
  await s.ns.advance(MIN);
  await b.close(1000); // B leaves the waiting screen; D1 keeps B as come
  s.DB.prepare = real;
  const a = await join(s, r0.code, 'A');
  assert.equal(rows(s, code)[0].came, 3);
  await s.ns.advance(14 * MIN);
  assert.deepEqual(msgs(a).find(m => m.t === 'end'), { t: 'end', winner: 1, why: 'walkover' });
  assert.deepEqual(mine(await list(s, 'A'), code).res[0], { w: 1 });
});

test('a live cup match\'s walkover D1 failed to take is tried again 10 s on', async t => {
  const s = await setup(t, { A: 0, B: 1100, C: 450, D: 200 }), code = await started(s, ['B', 'C', 'D']);
  const [r0] = rows(s, code), a = await join(s, r0.code, 'A'), real = s.DB.prepare;
  await s.ns.advance(15 * MIN - 1);
  s.DB.prepare = () => { s.DB.prepare = real; throw Error('down'); };
  await s.ns.advance(1);
  assert.equal(msgs(a).find(m => m.t === 'end'), undefined, 'D1 down');
  await s.ns.advance(10_000);
  assert.deepEqual(msgs(a).find(m => m.t === 'end'), { t: 'end', winner: 1, why: 'walkover' });
});

test('two starts at once: one starts the cup, the other is a 409', async t => {
  const s = await setup(t), { p } = s;
  const [, { cup: code }] = await cup(s, 'A', { make: { ...RULES, to: ['B', 'C', 'D'].map(k => p[k].pid) } });
  for (const k of 'BCD') await cup(s, k, { accept: code });
  const out = await Promise.all([cup(s, 'A', { start: code }), cup(s, 'A', { start: code })]);
  assert.deepEqual(out.map(([st]) => st).sort(), [200, 409]);
  assert.equal(rows(s, code).length, 2);
});

test('a player who leaves while the cup is moved on gets no match: it is lost at once', async t => {
  const s = await setup(t, { A: 0, B: 1100, C: 450, D: 200 }), code = await started(s, ['B', 'C', 'D']); // seeds B, C, D, A
  await cup(s, 'D', { leave: code }); // C goes through to the final, which waits on B against A
  const real = s.DB.prepare;
  s.DB.prepare = sql => { // C leaves between the cup's read and the final's insert
    if (sql.includes('INSERT OR IGNORE INTO matches')) { s.DB.prepare = real; s.DB.db.prepare('UPDATE cup_players SET quit = 1 WHERE cup = ? AND pid = ?').run(code, s.p.C.pid); }
    return real(sql);
  };
  await cup(s, 'A', { leave: code });
  const fin = rows(s, code)[2];
  assert.deepEqual([s.who(fin.host), s.who(fin.guest), fin.winner, fin.ended !== null], ['B', 'C', 0, true]);
});

test('a player who deleted their account (#259): the match server no longer serves their name in a cup match kept', async t => {
  const s = await setup(t), code = await started(s, ['B', 'C', 'D']), [r] = rows(s, code), [h, g] = [s.who(r.host), s.who(r.guest)];
  await join(s, r.code, h); await join(s, r.code, g);
  assert.deepEqual((await call(s.env, '/api/forget', { id: ID(g) }))[0], 200);
  const names = async () => msgs(await join(s, r.code, h)).find(m => m.t === 'sync').names;
  assert.deepEqual(await names(), [`Pl${h}`, '']);
  assert.deepEqual(await names(), [`Pl${h}`, ''], 'and on the next visit');
});

test('a banned player (#260) has no cups: the list and every change are refused, and a host is told of them as of a stranger', async t => {
  const s = await setup(t);
  s.DB.db.exec(sql('ban', s.p.B.pid));
  assert.deepEqual(await call(s.env, '/api/cups', { id: ID('B') }), [403, { error: 'banned' }]);
  assert.deepEqual(await cup(s, 'B', { accept: 'ABCD2345' }), [403, { error: 'banned' }]);
  assert.deepEqual(await cup(s, 'A', { make: { ...RULES, to: ['B', 'C', 'D'].map(k => s.p[k].pid) } }), [404, { error: 'none' }]);
  assert.equal((await cup(s, 'A', { make: { ...RULES, to: ['C', 'D', 'E'].map(k => s.p[k].pid) } }))[0], 200, 'without them');
});
