// Run: npm test. The free table: random lists of actions, the words of its note, and its replay, played with the engine.
import assert from 'node:assert';
import test from 'node:test';
import { CUE, P, step } from '../physics/engine.ts';
import { forAll } from '../forall.mjs';
import { GRID, legalSpot, maySit, newRec, nearSpot, record } from '../rules/rules.ts';
import { codeOf, freeTable, readCode, roundShot } from './format.ts';
import { breaking, forward, jump, leaveWatch, move, newReplay, note, open, pickAt, pickBall, place, play, remove, rested, rolls, saved, setUp, shotAtRest, STARTER, startPlay, startWatch, takeShot, struck, takeBack, tapCard } from './sandbox.ts';

const eq = assert.deepStrictEqual, ids = s => s.T.map(b => b[0]), again = T => readCode(codeOf(freeTable(T))).balls; // saved and read back
const layout = (...b) => [[0, 5588, 5588], ...b];
const set = (...b) => setUp(open(layout(...b)));
// The shot as the table screen plays it: the engine steps a working copy, the rules' record notes it, and the copy comes back.
function run(s) {
  const p = s.shots.at(-1), B = struck(p, CUE), rec = newRec(), ev = []; let ms = 0, mv = true;
  while (mv) { ev.length = 0; mv = step(B, ev); ms++; record(rec, ev, B, ids(s)); }
  return { B, rec, ms, end: JSON.parse(JSON.stringify(B)) };
}
const shoot = (s, shot) => { s = takeShot(s, shot); const r = run(s); return shotAtRest(s, r.B, r.rec, r.ms); };
const stroke = d => { const r = d.real(0, CUE.tipLimit), t = d.real(0, 7), hop = d.int(0, 3); return { ang: d.real(-4, 4), speed: d.real(0.1, d.bool(0.2) ? 11 : 4), a: r * Math.cos(t), b: r * Math.sin(t), elev: hop === 3 ? d.real(0.4, 0.8) : hop === 2 ? d.real(1.1, 1.4) : 0 }; };
const tables = d => { const T = []; for (let n = d.int(2, 9); n--;) T.push([T.length, ...nearSpot(T, d.real(0, P.L), d.real(0, P.W))]); return T; };

test('it opens in play, and the starter shot is a straight pot', () => {
  const s = open(STARTER), [, one] = s.B, c = s.B[0];
  eq([s.state, s.failed, ids(s), note(s)], ['play', false, [0, 1], '']); eq(again(STARTER), STARTER);
  for (const speed of [1.2, 3, 4.4]) for (const off of [-0.005, 0, 0.005]) eq(note(shoot(s, { ang: Math.atan2(one.y - c.y, one.x - c.x) + off, speed, a: 0, b: 0 })), 'Shot 1: potted 1', `${speed} m/s, ${off} rad off`);
});

test('after any actions the layout is legal, and the cue ball is on the table when the balls rest', () => forAll(150, d => {
  let s = open(tables(d));
  for (let n = d.int(1, 25); n--;) {
    const was = s, x = d.real(-0.05, P.L + 0.05), y = d.real(-0.05, P.W + 0.05), i = d.int(0, s.T.length - 1);
    const act = d.of([() => place(s, x, y), () => place(s, x, y), () => place(s, x, y), () => move(s, i, x, y), () => remove(s), () => tapCard(s, d.of(['ball', '8', '9', 'clear'])), () => setUp(s), () => startPlay(s), () => takeBack(s), () => startWatch(s), () => leaveWatch(s), () => (s.state === 'play' ? shoot(s, stroke(d)) : s)]);
    const frozen = JSON.stringify(was); s = act(); assert.strictEqual(JSON.stringify(was), frozen, 'the old value is not changed');
    eq(s.T[0][0], 0); assert(new Set(ids(s)).size === s.T.length && s.T.length <= 16 && ids(s).every(id => id >= 0 && id <= 15), `numbers ${ids(s)}`);
    s.T.forEach(([, a, b], k) => assert(Number.isInteger(a) && Number.isInteger(b) && maySit(s.T, k, a, b), `ball ${k} is legal`));
    assert(s.B[0].on && s.B.length === s.T.length, 'the cue ball is on the table');
    if (was.state !== 'set') eq(s.T, was.T, 'only set up changes the layout');
    if (s.state === 'set') eq(s.B.map(b => [b.x, b.y, b.on]), s.T.map(([, a, b]) => [a * GRID, b * GRID, true]), 'set up shows the layout as set');
  }
}));

test('a touch picks the nearest ball within 22 points', () => {
  eq([pickAt([50, 22, 30]), pickAt([22.1, 40]), pickAt([20, 9, 12]), pickAt([])], [1, -1, 1, -1]);
});

test('set up: add, pick, drag and remove', () => {
  let s = set([1, 10000, 5588], [3, 12000, 5588]);
  eq([s.pick, note(s)], ['ball', 'Tap to add. Drag to move.']);
  s = place(s, 1.5, 0.3); eq([ids(s), s.T[3], note(s)], [[0, 1, 3, 2], [2, 15000, 3000], 'The 2'], 'the lowest free number');
  s = place(s, 0.5588, 0.5588); eq(ids(s), [0, 1, 3, 2, 4], 'a tap on a taken place adds the ball beside it'); assert(maySit(s.T, 4, s.T[4][1], s.T[4][2]));
  s = move(s, 1, 1.1, 0.4); eq([s.T[1], note(s)], [[1, 11000, 4000], 'The 1']);
  s = remove(s); eq([ids(s), s.pick], [[0, 3, 2, 4], 'ball']); eq(remove(s), s, 'no ball picked: nothing to remove');
  s = tapCard(s, 'ball'); eq(s.pick, 'ball');
  s = pickBall(s, 0); eq([note(s), remove(s)], ['The cue ball stays', s]);
  s = place(s, 1.8, 0.9); eq(s.T[4], [1, 18000, 9000], 'the freed number comes back');
  for (let i = 0; i < 11; i++) s = place(s, 0.2 + 0.15 * i, 0.15); eq([s.T.length, note(s)], [16, 'The 15']);
  const full = place(s, 1, 1); eq([full.T, note(full)], [s.T, '15 balls is the most'], 'a dead tap says why');
});

test('a place that is no number changes nothing, and any other one gives a legal table, in time', () => forAll(200, d => {
  const full = d.bool(0.3), T = []; for (let n = full ? 16 : d.int(1, 15); n--;) T.push([T.length, ...nearSpot(T, d.real(0, P.L), d.real(0, P.W))]);
  const s = setUp(open(T)), odd = () => d.of([NaN, Infinity, -Infinity, 1e9, -1e9, 1e300, Number.MAX_VALUE, d.real(-9, 9), d.real(0, 1)]), x = odd(), y = odd(), i = d.int(0, T.length - 1), t = performance.now();
  for (const to of [place(s, x, y), move(s, i, x, y)]) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) assert.strictEqual(to, s, `${x}, ${y}`);
    to.T.forEach(([, a, b], k) => assert(maySit(to.T, k, a, b), `ball ${k} is legal`));
  }
  if (full) eq(place(s, x, y).T, s.T, 'no 17th ball');
  assert(performance.now() - t < 1000, 'in time');
}));

test('a rack or Clear asks twice before it replaces balls placed by hand', () => {
  for (const c of ['8', '9', 'clear']) {
    const s = set([1, 10000, 5588], [3, 12000, 5588]), one = tapCard(s, c), two = tapCard(one, c);
    eq([one.T, note(one)], [s.T, 'Tap again to replace 2 balls']); eq([two.T.length, two.pick], [{ 8: 16, 9: 10, clear: 1 }[c], 'ball']);
    eq(tapCard(one, 'ball').T, s.T); eq(tapCard(tapCard(one, 'ball'), c).T, s.T, 'another tap between asks again');
    const off = place(one, 1.8, 0.9); eq([off.T, off.pick], [s.T, 'ball'], 'a tap on the cloth only calls it off');
    eq(tapCard(two, '8').T.length, 16, 'a rack or an empty table was not placed by hand: one tap');
  }
  eq(note(tapCard(set([1, 10000, 5588]), 'clear')), 'Tap again to replace 1 ball');
  eq(tapCard(setUp(open(STARTER)), '9').T.length, 10, 'nor was the starter layout');
  const s = set([2, 10000, 5588]), moved = move(s, 0, 0.3, 0.3); eq(tapCard(tapCard(moved, 'clear'), 'clear').T, [[0, 3000, 3000]], 'Clear leaves the cue ball where it is');
});

test('break speed: before the first shot at a rack, wherever the cue ball is', () => {
  for (const c of ['8', '9']) {
    const s = tapCard(tapCard(set(), 'clear'), c); eq(again(s.T), s.T, 'a rack is legal and reads back');
    assert(breaking(startPlay(s)) && breaking(open(again(s.T))), 'and after the app is opened again');
    const p = startPlay(move(s, 0, 0.3, 0.3)); assert(p.T[0][1] === 3000 && breaking(p), 'the cue ball moved');
    const q = shoot(p, { ang: 0, speed: 3, a: 0, b: 0 }); assert(!breaking(q) && breaking(takeBack(q)) && breaking(startPlay(q)), 'not on the second shot; again once it is taken back');
    assert(!breaking(startPlay(move(s, 1, 0.3, 0.8))), 'a ball of the rack moved');
    assert(!breaking(startPlay(remove(move(s, 1, 0.3, 0.8)))), 'a ball of the rack gone');
  }
  assert(!breaking(open(STARTER)) && !breaking(open(layout())));
});

test('take back gives the balls and the stroke of before the shot, back to the start of the play', () => forAll(40, d => {
  let s = open(tables(d)); const hist = [];
  for (let n = d.int(1, 4); n--;) { const shot = stroke(d); hist.push([JSON.stringify(s.B), roundShot(shot)]); s = shoot(s, shot); }
  const n = hist.length;
  while (hist.length) { const [B, shot] = hist.pop(); s = takeBack(s); eq([JSON.stringify(s.B), s.back], [B, shot]); }
  eq(takeBack(s), s, 'no shot to take back');
  s = shoot(s, { ang: 1, speed: 0.1, a: 0, b: 0 }); assert(note(s).startsWith(`Shot ${n + 1}: `), 'the count goes on, so tries can be told apart'); eq(s.back, null);
  const T = s.T; s = startPlay(s); eq([s.B.map(b => [b.x, b.y]), s.shots, s.n, note(s)], [T.map(([, x, y]) => [x * GRID, y * GRID]), [], 0, ''], 'reset');
}));

test('while balls move nothing takes back or watches; a shot dropped by reset or set up never lands', () => {
  const s = takeShot(open(STARTER), { ang: 1, speed: 1, a: 0, b: 0 }), r = run(s);
  eq([takeBack(s), startWatch(s), takeShot(s, { ang: 0, speed: 1, a: 0, b: 0 }), note(s)], [s, s, s, '']);
  for (const t of [startPlay(s), setUp(s)]) eq(shotAtRest(t, r.B, r.rec, r.ms), t);
});

test('a replay starts with the faces of the balls as they lay at the strike', () => {
  const s = open(STARTER), m = s.B.map((_, i) => [i, 1, 0, 0, 1, 0, 0, 0, 1]), p = takeShot(s, { ang: 1, speed: 1, a: 0, b: 0 }, m).shots[0], r = newReplay(p, CUE);
  eq([r.look.m, r.kept[0].m], [m, m]); forward(r, 200); eq(p.m, s.B.map((_, i) => [i, 1, 0, 0, 1, 0, 0, 0, 1]), 'the shot keeps its own copy');
});

test('a scratch puts the cue ball back where it was struck from, or beside a ball that lies there', () => {
  const s = open([[0, 3000, 3000], [1, 15000, 8000]]), shot = { ang: Math.atan2(-1, -1), speed: 1.5, a: 0, b: 0 }, a = shoot(s, shot);
  eq([note(a), a.B[0].on, a.B[0].x, a.B[0].y], ['Shot 1: scratch', true, 3000 * GRID, 3000 * GRID]);
  const m = takeShot(s, shot), r = run(m); Object.assign(r.B[1], { x: 0.31, y: 0.3 });
  const b = shotAtRest(m, r.B, r.rec, r.ms); assert(legalSpot(b.B, b.B[0].x, b.B[0].y, 'any') && Math.hypot(b.B[0].x - 0.3, b.B[0].y - 0.3) < 0.1);
});

test('the note says what the shot did', () => {
  const T = layout(...[1, 2, 3, 4, 5].map(id => [id, 8000 + 1000 * id, 3000])), say = (pots, off = []) => {
    const s = takeShot(open(T), { ang: 1, speed: 1, a: 0, b: 0 }), B = s.B.map((b, i) => ({ ...b, on: !pots.includes(i) && !off.includes(i) }));
    return note(shotAtRest(s, B, { pots: pots.map(id => ({ id, pocket: 0 })), off }, 9)); };
  eq([say([3]), say([3, 1]), say([3, 1, 2, 5]), say([]), say([0]), say([2, 0]), say([], [0]), say([], [4]), say([2], [4])],
    ['Shot 1: potted 3', 'Shot 1: potted 3, 1', 'Shot 1: potted 4 balls', 'Shot 1: nothing potted', 'Shot 1: scratch', 'Shot 1: scratch', 'Shot 1: scratch', 'Shot 1: the 4 left the table', 'Shot 1: potted 2']);
  let s = startWatch(shoot(open(STARTER), { ang: 1, speed: 1, a: 0, b: 0 })); eq([s.state, note(s)], ['watch', 'Replay of shot 1']);
  const back = leaveWatch(s); eq([back.state, back.B, startWatch(open(STARTER)).state], ['play', s.B, 'play'], 'done: the table as the shot left it; no shot, no replay');
});

test('a failed save shows in place of the set-up hint until one lands', () => {
  let s = saved(set(), false); eq([s.failed, note(s)], [true, 'Not saved']);
  s = place(s, 1, 0.3); eq([note(s), note(pickBall(s, 0)), note(tapCard(s, 'ball'))], ['The 1', 'The cue ball stays', 'Not saved'], 'a picked ball still says its number'); eq(note(tapCard(s, 'clear')), 'Tap again to replace 1 ball');
  eq(startPlay(s).failed, true, 'known in every state'); eq(note(saved(tapCard(s, 'ball'), true)), 'Tap to add. Drag to move.');
});

const bits = B => JSON.stringify(B.map(b => [b.x, b.y, b.z || 0, b.vx, b.vy, b.vz || 0, b.wx, b.wy, b.wz, b.on]));
test('a replay ends where the shot ended, bit for bit, and a jump lands where stepping does', () => {
  let hops = 0, curves = 0;
  forAll(60, d => {
    let s = open(tables(d)); if (d.bool(0.3)) s = shoot(s, stroke(d)); // from a leave too, not only from the layout
    const shot = stroke(d); if (shot.elev > 1) curves++; else if (shot.elev) hops++;
    const m = takeShot(s, shot), live = run(m), p = shotAtRest(m, live.B, live.rec, live.ms).shots.at(-1);
    const r = newReplay(p, CUE); let seen = 0; while (r.run) forward(r, d.int(1, 40), () => seen++);
    eq([bits(r.B), r.ms, seen, p.ms], [bits(live.end), live.ms, live.ms, live.ms]);
    for (let k = 0; k < 4; k++) {
      const at = d.int(0, p.ms), walk = struck(p, CUE); for (let i = 0; i < at; i++) step(walk);
      const j = d.bool() ? r : newReplay(p, CUE); jump(j, at); // back from the end, or forward to a moment not played yet
      eq([bits(j.B), j.ms, j.run], [bits(walk), at, at < p.ms], `at ${at} of ${p.ms} ms`);
      const f = newReplay(p, CUE); forward(f, at); eq(j.look.m, f.look.m, 'the faces are turned as far'); eq(j.look.fx, [], 'no pot effect after a jump');
    }
    jump(r, p.ms + 500); eq([bits(r.B), r.ms, r.run], [bits(live.end), p.ms, false], 'past the end is the end'); jump(r, -5); eq(r.ms, 0);
  });
  assert(hops > 5 && curves > 5, `${hops} jump shots, ${curves} massés`);
});

test('watched at any speed, with a pause and the bar pulled both ways, it still ends on the balls of the live shot, which it never touches', () => forAll(60, d => {
  const s = shoot(open(tables(d)), stroke(d)), p = s.shots.at(-1), live = run(takeShot(open(s.T), p.shot)), was = JSON.stringify(s), r = newReplay(p, CUE);
  for (let k = 0; rolls(r) || !r.on; k++) {
    if (d.bool(0.1)) r.speed = [1, 0.5, 0.25][d.int(0, 2)];
    if (d.bool(0.1)) r.on = !r.on;
    if (k < 200 && d.bool(0.05)) jump(r, d.int(0, p.ms));
    const at = r.ms, on = r.on; play(r, [8, 16, 17][d.int(0, 2)]);
    if (!on) eq(r.ms, at, 'paused: it stands'); else assert(r.ms - at <= 17 * r.speed + 1, 'no faster than its speed');
  }
  eq([bits(r.B), r.ms, r.look.fx], [bits(live.end), p.ms, []]); eq(JSON.stringify(s), was, 'the leave and the shot are as they were');
}));

test('a replay that has run to its end shows the leave, with the cue ball back after a scratch; a jump back shows the shot again', () => {
  const s = shoot(open([[0, 3000, 3000], [1, 15000, 8000]]), { ang: Math.atan2(-1, -1), speed: 1.5, a: 0, b: 0 }), p = s.shots[0], r = newReplay(p, CUE), at = B => B.map(b => [b.x, b.y, b.on]);
  play(r, 100); const mid = bits(r.B); rested(r, s); eq(bits(r.B), mid, 'not before the end');
  while (r.run) play(r, 16); assert(r.look.fx.length); rested(r, s); assert(!r.B[0].on, 'not while the ball still drops');
  while (rolls(r)) play(r, 16); assert(!r.B[0].on); rested(r, s); eq([at(r.B), [...r.look.last]], [at(s.B), s.B.flatMap(b => [b.x, b.y])]);
  jump(r, 100); eq(bits(r.B), mid); jump(r, p.ms); rested(r, s); eq(at(r.B), at(s.B), 'the bar at its end too'); assert(s.B.every((b, i) => b !== r.B[i]), 'copies');
});

test('a quarter speed keeps the parts of a step: 16 frames of 1 ms are 4 steps, with all their events', () => {
  const r = newReplay(shoot(open(STARTER), { ang: 1, speed: 1, a: 0, b: 0 }).shots[0], CUE); r.speed = 0.25; let seen = 0;
  for (let i = 0; i < 16; i++) play(r, 1, () => seen++); eq([r.ms, seen], [4, 4]);
});

test('a ball that drops as the last thing of a shot is seen to drop, then the replay stops; from the end, a jump back runs on', () => {
  const s = open(layout([1, 1500, 1500])), p = shoot(s, { ang: Math.atan2(-1, -1), speed: 1.5, a: 0, b: 0 }).shots[0], r = newReplay(p, CUE);
  while (r.run) play(r, 16); r.look.fx = [{ t: 'pocket', i: 1, age: 0, x: 0, y: 0, vx: 0, vy: 0, z: 0, vz: 0 }]; assert(rolls(r));
  for (let i = 0; i < 200 && rolls(r); i++) play(r, 16); eq([rolls(r), r.look.fx], [false, []]); jump(r, 100); assert(rolls(r));
});
