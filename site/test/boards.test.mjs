// Boards (#257): POST /api/score takes a Daily Table or scenario clear with its shot and replays it before it counts,
// or the self-reported AI cup wins and Unbeaten streak; POST /api/board reads a board's top, the players around me, or
// my friends. Through the Worker's fetch over the real schema on node:sqlite (test/d1.mjs).
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import worker from '../worker.js';
import { d1 } from './d1.mjs';
import { isStanding, TERMS } from '../../src/online/protocol.ts';
import { badBoards, badScores } from '../../src/online/fixtures.ts';
import { generated } from '../../src/online/names.ts';
import { CUE } from '../../src/physics/engine.ts';
import { shotTip } from '../../src/render/tip.ts';
import { stick } from '../../src/progress/cues.ts';
import { addDays, dailyPick } from '../../src/daily/daily.ts';
import { SCENARIOS } from '../../src/scenarios/scenarios.ts';
import { clears } from '../../src/online/clear.ts';

const open = () => ({ limit: async () => ({ success: true }) });
const setup = () => { const DB = d1(); return { db: DB.db, env: { DB, SAVES: open(), CREATE: open(), REDEEM: open() } }; };
const call = async (env, path, body) => {
  const r = await worker.fetch(new Request(`https://runout.win${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: typeof body === 'string' ? body : JSON.stringify(body) }), env);
  return [r.status, await r.json()];
};
const player = async (env, id, more = {}) => ({ id, ...(await call(env, '/api/profile', { id, terms: TERMS, band: 'adult', ...more }))[1] });
const A = 'A'.repeat(26), B = 'B'.repeat(26), C = 'C'.repeat(26);
// Every board the Worker answers is one the app reads (protocol.ts isStanding).
const board = async (env, p, b, view = 'top', n = 10) => { const r = await call(env, '/api/board', { id: p.id, board: b, view, n }); if (r[0] === 200) assert.ok(isStanding(r[1]), JSON.stringify(r[1])); return r; };
const score = async (env, p, body) => call(env, '/api/score', { id: p.id, ...body });
// The server's clock: noon UTC on a day, or a time given.
const at = when => mock.method(Date, 'now', () => (typeof when === 'number' ? when : Date.parse(`${when}T12:00:00Z`)));

// A shot that clears a table with the House Cue (the stock cue every save owns): the reference aim, or the nearest
// angle that clears with the House Cue's reach (scenarios.test.mjs's Twig search).
const HOUSE = stick('house', false, { power: 3, spin: 3, aim: 5 });
const shotFor = s => {
  for (let k = 0; k <= 400; k++) for (const d of [k * 5e-4, -k * 5e-4]) {
    const shot = { ang: s.ref.ang + d, speed: Math.min(HOUSE.maxSpeed, s.ref.power * CUE.maxSpeed), ...shotTip(s.ref.tip, HOUSE) };
    if (clears(s, shot, HOUSE)) return shot;
  }
  throw Error(`${s.id}: no clear with the House Cue`);
};
const shots = new Map(), dayShot = day => shots.get(day) ?? shots.set(day, shotFor(SCENARIOS[dailyPick(day, SCENARIOS)])).get(day);
const forged = shot => ({ ...shot, ang: shot.ang + 0.2 });

test('a real Daily Table clear goes on the board; a forged shot log is refused and changes nothing', async t => {
  const { env } = setup(); t.after(() => mock.restoreAll());
  at('2026-12-05');
  const a = await player(env, A, { name: 'Alice' }), shot = dayShot('2026-12-05');
  assert.deepEqual(await score(env, a, { daily: '2026-12-05', tz: 0, cue: 'house', shot: forged(shot) }), [400, { error: 'replay' }]);
  assert.deepEqual(await board(env, a, 'daily'), [200, { board: 'daily', self: false, rows: [] }]);
  assert.deepEqual(await score(env, a, { daily: '2026-12-05', tz: 0, cue: 'house', shot }), [200, { ok: true }]);
  assert.deepEqual(await board(env, a, 'daily'), [200, { board: 'daily', self: false, rows: [{ pid: a.pid, name: 'Alice', score: 1, rank: 1, me: true }] }]);
  assert.deepEqual(await score(env, a, { daily: '2026-12-05', tz: 0, cue: 'house', shot }), [200, { ok: true }], 'the same day again: counted once');
  assert.equal((await board(env, a, 'daily'))[1].rows[0].score, 1);
});

test('a scenario clear counts once per table, replayed on a cue the saved profile owns, with its tuning', async t => {
  const { env, db } = setup(); t.after(() => mock.restoreAll()); at('2026-12-05');
  const a = await player(env, A), [s1, s2] = SCENARIOS;
  const clear = (s, cue = 'house', shot = shotFor(s)) => score(env, a, { scen: s.id, cue, shot });
  assert.deepEqual(await clear(s1, 'ironwood'), [403, { error: 'cue' }], 'no save: only the House Cue is owned');
  assert.deepEqual(await clear(s1), [200, { ok: true }]);
  assert.deepEqual(await clear(s1), [200, { ok: true }]);
  assert.deepEqual(await clear(s2), [200, { ok: true }]);
  assert.equal((await board(env, a, 'scen'))[1].rows[0].score, 2);
  // Bob reaches 2 later; Alice clearing a table again does not move her score's time, so she stays first.
  const b = await player(env, B); at(Date.parse('2026-12-05T13:00:00Z'));
  for (const s of [s1, s2]) await score(env, b, { scen: s.id, cue: 'house', shot: shotFor(s) });
  at(Date.parse('2026-12-06T00:00:00Z')); await clear(s1);
  assert.deepEqual((await board(env, a, 'scen'))[1].rows.map(r => [r.pid, r.rank]), [[a.pid, 1], [b.pid, 1]]);
  // An owned Ironwood at level 2 (Power 9): a shot past the House Cue's reach replays on it, and not on one at level 1.
  const save = (owned, st = null) => db.prepare("INSERT OR REPLACE INTO saves (id, rev, data, updated_at) VALUES (?, 1, json_object('profile', ?, 'stash', ?), '')").run(A, JSON.stringify(owned), st && JSON.stringify(st));
  const s3 = SCENARIOS[2], hard = { ...shotFor(s3), speed: stick('ironwood', false, { power: 9, spin: 3, aim: 4 }).maxSpeed };
  assert.ok(clears(s3, hard, stick('ironwood', false, { power: 9, spin: 3, aim: 4 })), 'the fixture: a full-power clear');
  save({ owned: ['house', 'ironwood'] });
  assert.deepEqual(await clear(s3, 'ironwood', hard), [400, { error: 'replay' }], 'Power 8: too hard for it');
  save({ owned: ['house', 'ironwood'] }, { levels: { ironwood: 2 }, moved: true });
  assert.deepEqual(await clear(s3, 'ironwood', hard), [200, { ok: true }]);
  assert.equal((await board(env, a, 'scen'))[1].rows[0].score, 3);
});

test('the Daily streak counts only clears sent on their own day where the player is: a missed day cleared later is refused', async t => {
  const { env } = setup(); t.after(() => mock.restoreAll());
  const a = await player(env, A), day = async (d, now = d, tz = 0) => { at(now); return score(env, a, { daily: d, tz, cue: 'house', shot: dayShot(d) }); };
  const streak = async () => (await board(env, a, 'streak'))[1].rows[0]?.score, cleared = async () => (await board(env, a, 'daily'))[1].rows[0]?.score;
  assert.deepEqual(await day('2026-12-01'), [200, { ok: true }]);
  assert.deepEqual(await day('2026-12-02'), [200, { ok: true }]);
  assert.equal(await streak(), 2);
  // 12-03 missed: sent next morning it is refused, in the player's zone or in one where it is still 12-03 (inside the week
  // the zone the player had judges the day), so 12-04 and 12-05 start a new run and the best stays 2.
  const morning = Date.parse('2026-12-04T08:00:00Z');
  assert.deepEqual(await day('2026-12-03', morning), [409, { error: 'day' }]);
  assert.deepEqual(await day('2026-12-03', morning, -600), [409, { error: 'day' }], 'UTC-10: 22:00 on 12-03');
  assert.deepEqual(await day('2026-12-05', Date.parse('2026-12-04T15:00:00Z'), 840), [409, { error: 'day' }], 'UTC+14: 05:00 on 12-05');
  assert.deepEqual(await day('2026-12-05', morning), [409, { error: 'day' }], 'a day not begun');
  // The day starts at 04:00 local: at 03:59 it is still the day before.
  assert.deepEqual(await day('2026-12-04', Date.parse('2026-12-05T03:59:59Z')), [200, { ok: true }]);
  assert.deepEqual(await day('2026-12-04', Date.parse('2026-12-05T04:00:00Z')), [409, { error: 'day' }]);
  assert.deepEqual(await day('2026-12-05', Date.parse('2026-12-05T04:00:00Z')), [200, { ok: true }]);
  assert.equal(await streak(), 2); assert.equal(await cleared(), 4);
  // A run joined from both sides: 12-08 then 12-10, then 12-09 (sent on its day) makes 12-08 to 12-10 one run of 3.
  for (const d of ['2026-12-08', '2026-12-10']) await day(d, Date.parse(`${d}T12:00:00Z`));
  assert.deepEqual(await day('2026-12-09', Date.parse('2026-12-09T23:00:00Z')), [200, { ok: true }]);
  assert.equal(await streak(), 3); assert.equal(await cleared(), 7);
});

test('only today is open: a player who tries every zone at 15:00 UTC every other day gets runs of one day', async t => {
  const { env } = setup(); t.after(() => mock.restoreAll());
  const a = await player(env, A);
  for (const d of ['2026-12-02', '2026-12-04', '2026-12-06', '2026-12-08']) for (const tz of [0, -720, 840]) for (const k of [addDays(d, -1), d, addDays(d, 1)]) {
    at(Date.parse(`${d}T15:00:00Z`)); await score(env, a, { daily: k, tz, cue: 'house', shot: dayShot(k) });
  }
  assert.equal((await board(env, a, 'daily'))[1].rows[0].score, 4);
  assert.equal((await board(env, a, 'streak'))[1].rows[0].score, 1);
});

test('a player who travels: inside the week their day is judged in the zone they had, after it the new zone takes over', async t => {
  const { env, db } = setup(); t.after(() => mock.restoreAll());
  const a = await player(env, A), day = async (d, now, tz) => { at(Date.parse(now)); return score(env, a, { daily: d, tz, cue: 'house', shot: dayShot(d) }); };
  const zone = () => db.prepare('SELECT tz FROM zones').get().tz;
  assert.deepEqual(await day('2026-12-01', '2026-12-01T12:00:00Z', 0), [200, { ok: true }]);
  assert.deepEqual(await day('2026-12-03', '2026-12-03T12:00:00Z', 540), [200, { ok: true }], 'flown to UTC+9: 12-03 in both zones, judged in UTC');
  assert.deepEqual(await day('2026-12-05', '2026-12-04T20:00:00Z', 540), [409, { error: 'day' }], 'UTC+9 says 12-05, the zone of the week says 12-04');
  assert.deepEqual(await day('2026-12-04', '2026-12-04T20:00:00Z', 540), [200, { ok: true }]);
  assert.equal(zone(), 0, 'inside the week the zone stays');
  assert.deepEqual(await day('2026-12-09', '2026-12-08T20:00:00Z', 540), [200, { ok: true }], 'a week on: UTC+9 takes over, 05:00 on 12-09');
  assert.equal(zone(), 540);
  assert.deepEqual(await day('2026-12-10', '2026-12-10T12:00:00Z', 0), [200, { ok: true }], 'home a day later: judged in UTC+9, 21:00 on 12-10');
  assert.equal(zone(), 540);
  assert.equal((await board(env, a, 'streak'))[1].rows[0].score, 2, '12-03 and 12-04, then 12-09 and 12-10');
});

test('a player who clears every Daily in one zone can still change it a week after it was set (a clock change)', async t => {
  const { env, db } = setup(); t.after(() => mock.restoreAll());
  const a = await player(env, A);
  for (let d = '2026-12-01'; d <= '2026-12-08'; d = addDays(d, 1)) { at(d); assert.deepEqual(await score(env, a, { daily: d, tz: 0, cue: 'house', shot: dayShot(d) }), [200, { ok: true }], d); }
  // 03:30 UTC: still 12-08 in UTC (a day starts at 04:00), already 12-09 an hour east.
  at(Date.parse('2026-12-09T03:30:00Z'));
  assert.deepEqual(await score(env, a, { daily: '2026-12-09', tz: 60, cue: 'house', shot: dayShot('2026-12-09') }), [200, { ok: true }]);
  assert.equal(db.prepare('SELECT tz FROM zones').get().tz, 60);
  assert.equal((await board(env, a, 'streak'))[1].rows[0].score, 9);
});

test('a new player sending one clear in each of three zones at once gets only one: the zone is set in the same write', async t => {
  const { env } = setup(); t.after(() => mock.restoreAll());
  const a = await player(env, A); at(Date.parse('2026-12-05T15:00:00Z')); // 12-04 at UTC-12, 12-05 in UTC, 12-06 at UTC+14
  const r = await Promise.all([[-720, '2026-12-04'], [0, '2026-12-05'], [840, '2026-12-06']].map(([tz, d]) => score(env, a, { daily: d, tz, cue: 'house', shot: dayShot(d) })));
  assert.deepEqual(r.map(([s]) => s).sort(), [200, 409, 409]);
  assert.equal((await board(env, a, 'daily'))[1].rows[0].score, 1);
  assert.equal((await board(env, a, 'streak'))[1].rows[0].score, 1);
});

// Players straight into the tables (players and scores; the triggers keep the buckets): pid P00..., name N00..., a
// score each, reached at ms i (an earlier one ranks first among equals).
const seed = (db, n, scoreOf, board = 'scen') => {
  const p = db.prepare("INSERT INTO players (id, pid, code, name, band, terms, created_at) VALUES (?, ?, ?, ?, 'adult', ?, '')"), s = db.prepare('INSERT INTO scores (board, pid, score, t) VALUES (?, ?, ?, ?)');
  db.exec('BEGIN');
  for (let i = 0; i < n; i++) { const k = String(i).padStart(8, '0'); p.run(`Z${k.padStart(25, '0')}`, `P${k.padStart(11, '0')}`, `C${k.slice(1)}`, `N${k}`, TERMS); s.run(board, `P${k.padStart(11, '0')}`, scoreOf(i), -i); }
  db.exec('COMMIT');
};
const pidOf = i => `P${String(i).padStart(11, '0')}`;

test('as many rows as fit: the top n, or around me up to n - 1 above and below, ties ranked by who got there first, ranks shared by equal scores', async () => {
  const { env, db } = setup();
  seed(db, 30, i => 30 - Math.floor(i / 3)); // three players on each score: ranks 1, 1, 1, 4, 4, 4 ...
  const me = { id: `Z${'0'.repeat(17)}00000014` }; // the 15th: score 26, rank 13
  assert.deepEqual((await board(env, me, 'scen', 'top', 6))[1].rows.map(r => r.pid), [0, 1, 2, 3, 4, 5].map(pidOf), 'a landscape phone: 6 rows');
  assert.deepEqual((await board(env, me, 'scen', 'me', 3))[1].rows.map(r => r.pid), [12, 13, 14, 15, 16].map(pidOf));
  const [status, { rows }] = await board(env, me, 'scen', 'me', 6);
  assert.equal(status, 200);
  assert.deepEqual(rows.map(r => [r.pid, r.score, r.rank]), [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19].map(i => [pidOf(i), 30 - Math.floor(i / 3), 3 * Math.floor(i / 3) + 1]));
  assert.deepEqual(rows.filter(r => r.me).map(r => r.pid), [pidOf(14)]);
  const top = (await board(env, me, 'scen', 'top'))[1].rows;
  assert.deepEqual(top.map(r => r.pid), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(pidOf));
  assert.deepEqual((await board(env, { id: `Z${'0'.repeat(17)}00000000` }, 'scen', 'me', 6))[1].rows.map(r => r.pid), [0, 1, 2, 3, 4, 5].map(pidOf), 'the first has none above');
  const off = await player(env, A);
  assert.deepEqual(await board(env, off, 'scen', 'me'), [200, { board: 'scen', self: false, rows: [] }], 'not on the board: no rows');
  // A score that moved between reading the rows and reading the buckets: its bucket is gone, and it still has a rank.
  db.exec("DELETE FROM buckets WHERE board = 'scen' AND score = 26");
  assert.equal((await board(env, me, 'scen', 'me'))[1].rows.find(r => r.me).rank, 13);
});

test('the friends view ranks the player among their friends; strangers and players off the board are left out', async () => {
  const { env, db } = setup();
  seed(db, 5, i => [9, 4, 7, 7, 1][i]);
  const a = await player(env, A, { name: 'Alice' }), kid = await player(env, B, { band: 'under13' });
  db.prepare("UPDATE players SET name = 'Typed' WHERE pid = ?").run(kid.pid); // never served for an under-13 player
  db.prepare("INSERT INTO scores (board, pid, score, t) VALUES ('scen', ?, 7, -10), ('scen', ?, 3, -11), ('daily', ?, 50, -1)").run(a.pid, kid.pid, pidOf(1));
  for (const f of [pidOf(1), pidOf(3), pidOf(4), kid.pid, (await player(env, C)).pid]) db.prepare('INSERT INTO friends (a, b) VALUES (?, ?), (?, ?)').run(a.pid, f, f, a.pid);
  assert.deepEqual(await board(env, a, 'scen', 'friends'), [200, { board: 'scen', self: false, rows: [
    { pid: pidOf(3), name: 'N00000003', score: 7, rank: 1 }, // 7 at ms 3, before Alice's at ms 10: shares rank 1
    { pid: a.pid, name: 'Alice', score: 7, rank: 1, me: true },
    { pid: pidOf(1), name: 'N00000001', score: 4, rank: 3 },
    { pid: kid.pid, name: generated(kid.pid), score: 3, rank: 4 },
    { pid: pidOf(4), name: 'N00000004', score: 1, rank: 5 },
  ] }]);
});

test('self-reported boards: AI cup wins and the Unbeaten streak, friends only and marked so', async () => {
  const { env, db } = setup();
  const a = await player(env, A, { name: 'Alice' }), b = await player(env, B, { name: 'Bob' }), c = await player(env, C);
  await call(env, '/api/friend', { id: a.id, add: b.code });
  assert.deepEqual(await score(env, a, { cups: 2, unbeaten: 5 }), [200, { ok: true }]);
  assert.deepEqual(await score(env, b, { cups: 3, unbeaten: 1 }), [200, { ok: true }]);
  assert.deepEqual(await score(env, a, { cups: 2, unbeaten: 0 }), [200, { ok: true }], 'a lost streak goes down, as the save says');
  for (const v of ['top', 'me']) for (const k of ['cups', 'unbeaten']) assert.deepEqual(await board(env, a, k, v), [403, { error: 'friends' }], `${k} ${v}`);
  assert.deepEqual(await board(env, a, 'cups', 'friends'), [200, { board: 'cups', self: true, rows: [
    { pid: b.pid, name: 'Bob', score: 3, rank: 1 }, { pid: a.pid, name: 'Alice', score: 2, rank: 2, me: true }] }]);
  assert.deepEqual((await board(env, b, 'unbeaten', 'friends'))[1].rows.map(r => [r.name, r.score]), [['Bob', 1], ['Alice', 0]]);
  assert.deepEqual((await board(env, c, 'cups', 'friends'))[1].rows, [], 'no friends: nobody else\'s');
  assert.deepEqual(db.prepare("SELECT * FROM buckets WHERE board IN ('cups', 'unbeaten')").all(), [], 'no ranks kept: only friends views read these');
  for (const bad of [{ cups: 5, unbeaten: 0 }, { cups: -1, unbeaten: 0 }, { cups: 1.5, unbeaten: 0 }, { cups: 1 }, { cups: 1, unbeaten: '2' }, { cups: 1, unbeaten: 6 }])
    assert.deepEqual(await score(env, a, bad), [400, { error: 'body' }], JSON.stringify(bad));
  const read = await call(env, '/api/board', { id: a.id, board: 'cups', view: 'friends', n: 5, cups: 999999, unbeaten: 99999 });
  assert.equal(read[0], 200);
  assert.ok(isStanding(read[1]), 'a board read with score fields is still only a read');
  assert.equal(db.prepare("SELECT score FROM scores WHERE board = 'cups' AND pid = ?").get(a.pid).score, 2);
});

test('below the exact ranks a player sees the share of the board ahead of them: a last-place tie with half the board reads 50%', async () => {
  const { env, db } = setup();
  seed(db, 2000, i => (i < 1000 ? 1 : 0));
  const rows = (await board(env, { id: `Z${'0'.repeat(17)}00001999` }, 'scen', 'me'))[1].rows;
  assert.deepEqual(rows.find(r => r.me), { pid: pidOf(1999), name: 'N00001999', score: 0, pct: 50, me: true });
});

test('last alone on a board of 2000 reads 99% ahead, never 100%: the player is on the board too', async () => {
  const { env, db } = setup();
  seed(db, 2000, i => (i < 1999 ? 1 : 0));
  assert.equal((await board(env, { id: `Z${'0'.repeat(17)}00001999` }, 'scen', 'me'))[1].rows.find(r => r.me).pct, 99);
});

test('on a board of 120,000 players every read is an index seek: top, around me, friends, ranks and percentiles', async () => {
  const { env, db } = setup(), N = 120_000, scoreOf = i => Math.floor((N - 1 - i) ** 2 / 1.3e8); // a long tail of low scores
  seed(db, N, scoreOf);
  db.prepare("INSERT INTO scores (board, pid, score, t) VALUES ('daily', ?, 1, -1)").run(pidOf(0)); // another board: never counted
  for (let f = 1; f <= 200; f++) db.prepare('INSERT INTO friends (a, b) VALUES (?, ?)').run(pidOf(60_000), pidOf(f * 500));
  // Every statement the Worker prepares, with its bound values, for EXPLAIN QUERY PLAN.
  const seen = [], prepare = env.DB.prepare, spy = (stmt, sql) => ({ ...stmt, bind: (...a) => { seen.push([sql, a]); return spy(stmt.bind(...a), sql); } });
  env.DB.prepare = sql => spy(prepare(sql), sql);
  const idOf = i => `Z${String(i).padStart(8, '0').padStart(25, '0')}`;
  const rankOf = i => { const s = scoreOf(i); let n = 0; for (let j = 0; j < N; j++) if (scoreOf(j) > s) n++; return n + 1; };
  for (const [i, view] of [[60_000, 'top'], [60_000, 'me'], [60_000, 'friends'], [10, 'me'], [1000, 'me'], [1100, 'top'], [119_999, 'me']]) {
    seen.length = 0;
    const [status, { rows }] = await board(env, { id: idOf(i) }, 'scen', view);
    assert.equal(status, 200);
    for (const [sql, args] of seen.filter(([sql]) => /scores|buckets/.test(sql))) {
      const plan = db.prepare(`EXPLAIN QUERY PLAN ${sql}`).all(...args).map(r => r.detail);
      assert.ok(plan.every(d => !/^SCAN|TEMP B-TREE/.test(d)) && plan.some(d => /scores_rank|PRIMARY KEY|USING INDEX/.test(d)), `${view}: ${sql}\n${plan.join('\n')}`);
    }
    if (view === 'top') assert.deepEqual(rows.map(r => [r.pid, r.rank]), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(j => [pidOf(j), rankOf(j)]));
    if (view === 'friends') assert.equal(rows.length, 201);
    if (view !== 'me') continue;
    const mine = rows.find(r => r.me), rank = rankOf(i);
    assert.equal(mine.pid, pidOf(i));
    // An exact rank down to 1000; below it the share of the board strictly above the player, rounded up to a whole percent, at most 99.
    assert.deepEqual([mine.rank, mine.pct], rank <= 1000 ? [rank, undefined] : [undefined, Math.min(99, Math.ceil(100 * (rank - 1) / N))], `player ${i}: rank ${rank}`);
  }
});

test('bad input is refused before any query; a player without accepted terms has no boards', async () => {
  const env = { ...setup().env, DB: { prepare: () => { throw Error('queried'); }, batch: () => { throw Error('queried'); } } };
  const shot = { ang: 0, speed: 1, a: 0, b: 0 }, body = async b => (await call(env, '/api/score', { id: A, cue: 'house', shot, ...b }))[1].error;
  for (const id of ['', A.slice(1), 7, null]) for (const [p, b] of [['/api/score', { scen: 'pots-1', cue: 'house', shot }], ['/api/board', { board: 'scen', view: 'top', n: 10 }]])
    assert.deepEqual(await call(env, p, { id, ...b }), [400, { error: 'id' }], `${p} ${id}`);
  for (const b of badBoards)
    assert.deepEqual(await call(env, '/api/board', { id: A, ...b }), [400, { error: 'body' }], JSON.stringify(b));
  for (const b of badScores)
    assert.equal(await body(b), 'body', JSON.stringify(b));
  const { env: live, db } = setup(), stranger = { id: C };
  for (const [p, b] of [['/api/score', { scen: 'pots-1', cue: 'house', shot }], ['/api/score', { cups: 1, unbeaten: 1 }], ['/api/board', { board: 'scen', view: 'top', n: 10 }]])
    assert.deepEqual(await call(live, p, { id: stranger.id, ...b }), [403, { error: 'terms' }], p);
  const old = await player(live, A); db.prepare('UPDATE players SET terms = ? WHERE pid = ?').run(TERMS - 1, old.pid); // the text changed since
  assert.deepEqual(await call(live, '/api/board', { id: A, board: 'scen', view: 'top', n: 10 }), [403, { error: 'terms' }]);
});
