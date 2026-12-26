// Run: npm test. The free table: random lists of actions, the words of its note, verdict, and its replay, played with the engine.
import assert from 'node:assert';
import test from 'node:test';
import { CUE, P, rack, step } from '../physics/engine.ts';
import { forAll } from '../forall.mjs';
import { GRID, legalSpot, maySit, newRec, nearSpot, record } from '../rules/rules.ts';
import { pickUp, place as put, remove as gone, drag } from './build.ts';
import { codeOf, FREE, freeTable, HOUSE, readCode, roundShot } from './format.ts';
import { copyLevel, lay, newRun, run as runs, runFor, runOn, where } from './level.ts';
import { breaking, build, canSolve, copyOf, CUE_ONLY, forward, handOver, hasNext, jump, leaveWatch, newReplay, note, open as openTable, play, proofFrame, proven, rested, rolls, saved, setUp, shotAtRest, shownBalls, showStroke, STARTER, startPlay, startWatch, stepOf, struck, takeBack, takeShot, verdict } from './sandbox.ts';

const open = T => openTable(freeTable(T)), place = (s, x, y) => build(s, b => put(b, x, y)), pickBall = (s, ball) => build(s, b => pickUp(b, { ball })), remove = s => build(s, gone);
const move = (s, ball, x, y) => build(s, b => drag(pickUp(b, { ball }), { ball }, x, y));
const eq = assert.deepStrictEqual, ids = s => s.t.balls.map(b => b[0]), again = T => readCode(codeOf(freeTable(T))).balls; // saved and read back
const layout = (...b) => [[0, 5588, 5588], ...b];
const set = (...b) => setUp(open(layout(...b)));
// The shot as the table screen plays it: the engine steps a working copy, the rules' record notes it, and the copy comes back.
function run(s) {
  const p = s.shots.at(-1), L = struck(p, s.t.goal.kind === 255 ? CUE : HOUSE), go = stepOf(p.x, L) ?? step, rec = newRec(), ev = []; let ms = 0, mv = true;
  while (mv) { ev.length = 0; mv = go(L.B, ev); ms++; record(rec, ev, L.B, ids(s)); }
  return { L, rec, ms, end: copyLevel(L) };
}
const shoot = (s, shot) => { s = takeShot(s, shot); const r = run(s); return shotAtRest(s, r.L, r.rec, r.ms); };
const stroke = d => { const r = d.real(0, CUE.tipLimit), t = d.real(0, 7), hop = d.int(0, 3); return { ang: d.real(-4, 4), speed: d.real(0.1, d.bool(0.2) ? 11 : 4), a: r * Math.cos(t), b: r * Math.sin(t), elev: hop === 3 ? d.real(0.4, 0.8) : hop === 2 ? d.real(1.1, 1.4) : 0 }; };
const tables = d => { const T = []; for (let n = d.int(2, 9); n--;) T.push([T.length, ...nearSpot(T, d.real(0, P.L), d.real(0, P.W))]); return T; };

test('it opens in play, and the starter shot is a straight pot', () => {
  const s = open(STARTER), [, one] = s.L.B, c = s.L.B[0];
  eq([s.state, s.failed, ids(s), note(s)], ['play', false, [0, 1], '']); eq(again(STARTER), STARTER);
  for (const speed of [1.2, 3, 4.4]) for (const off of [-0.005, 0, 0.005]) eq(note(shoot(s, { ang: Math.atan2(one.y - c.y, one.x - c.x) + off, speed, a: 0, b: 0 })), 'Shot 1: potted 1', `${speed} m/s, ${off} rad off`);
});

test('after any actions the layout is legal, and the cue ball is on the table when the balls rest', () => forAll(150, d => {
  let s = open(tables(d));
  for (let n = d.int(1, 25); n--;) {
    const was = s, x = d.real(-0.05, P.L + 0.05), y = d.real(-0.05, P.W + 0.05), i = d.int(0, s.t.balls.length - 1);
    const act = d.of([() => place(s, x, y), () => place(s, x, y), () => place(s, x, y), () => move(s, i, x, y), () => remove(s), () => setUp(s), () => startPlay(s), () => takeBack(s), () => startWatch(s), () => leaveWatch(s), () => (s.state === 'play' ? shoot(s, stroke(d)) : s)]);
    const frozen = JSON.stringify(was); s = act(); assert.strictEqual(JSON.stringify(was), frozen, 'the old value is not changed');
    eq(s.t.balls[0][0], 0); assert(new Set(ids(s)).size === s.t.balls.length && s.t.balls.length <= 16 && ids(s).every(id => id >= 0 && id <= 15), `numbers ${ids(s)}`);
    s.t.balls.forEach(([, a, b], k) => assert(Number.isInteger(a) && Number.isInteger(b) && maySit(s.t.balls, k, a, b), `ball ${k} is legal`));
    assert(s.L.B[0].on && s.L.B.length === s.t.balls.length, 'the cue ball is on the table');
    if (was.state !== 'set') eq(s.t.balls, was.t.balls, 'only set up changes the layout');
    if (s.state === 'set') eq(s.L.B.map(b => [b.x, b.y, b.on]), s.t.balls.map(([, a, b]) => [a * GRID, b * GRID, true]), 'set up shows the layout as set');
  }
}));

test('a place that is no number changes nothing, and any other one gives a legal table, in time', () => forAll(200, d => {
  const full = d.bool(0.3), T = []; for (let n = full ? 16 : d.int(1, 15); n--;) T.push([T.length, ...nearSpot(T, d.real(0, P.L), d.real(0, P.W))]);
  const s = setUp(open(T)), odd = () => d.of([NaN, Infinity, -Infinity, 1e9, -1e9, 1e300, Number.MAX_VALUE, d.real(-9, 9), d.real(0, 1)]), x = odd(), y = odd(), i = d.int(0, T.length - 1), t = performance.now();
  for (const to of [place(s, x, y), move(s, i, x, y)]) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) assert.strictEqual(to.t, s.t, `${x}, ${y}`);
    to.t.balls.forEach(([, a, b], k) => assert(maySit(to.t.balls, k, a, b), `ball ${k} is legal`));
  }
  if (full) eq(place(s, x, y).t.balls, s.t.balls, 'no 17th ball');
  assert(performance.now() - t < 1000, 'in time');
}));

test('break speed: before the first shot at a rack, wherever the cue ball is', () => {
  for (const c of [8, 9]) {
    const s = set(...rack(c).map(([id, x, y]) => [id, Math.round(x / GRID), Math.round(y / GRID)])); eq(again(s.t.balls), s.t.balls, 'a rack is legal and reads back');
    assert(breaking(startPlay(s)) && !breaking(startPlay({ ...s, t: { ...s.t, goal: { kind: 1, ball: 0, shots: 3 } } })) && breaking(open(again(s.t.balls))), 'and after the app is opened again, but not with a goal: the House Cue has one speed');
    const p = startPlay(move(s, 0, 0.3, 0.3)); assert(p.t.balls[0][1] === 3000 && breaking(p), 'the cue ball moved');
    const q = shoot(p, { ang: 0, speed: 3, a: 0, b: 0 }); assert(!breaking(q) && breaking(takeBack(q)) && breaking(startPlay(q)), 'not on the second shot; again once it is taken back');
    assert(!breaking(startPlay(move(s, 1, 0.3, 0.8))), 'a ball of the rack moved');
    assert(!breaking(startPlay(remove(move(s, 1, 0.3, 0.8)))), 'a ball of the rack gone');
  }
  assert(!breaking(open(STARTER)) && !breaking(open(layout())));
});

test('take back gives the balls and the stroke of before the shot, back to the start of the play', () => forAll(40, d => {
  let s = open(tables(d)); const hist = [];
  for (let n = d.int(1, 4); n--;) { const shot = stroke(d); hist.push([JSON.stringify(s.L.B), roundShot(shot)]); s = shoot(s, shot); }
  const n = hist.length;
  while (hist.length) { const [B, shot] = hist.pop(); s = takeBack(s); eq([JSON.stringify(s.L.B), s.back], [B, shot]); }
  eq(takeBack(s), s, 'no shot to take back');
  s = shoot(s, { ang: 1, speed: 0.1, a: 0, b: 0 }); assert(note(s).startsWith(`Shot ${n + 1}: `), 'the count goes on, so tries can be told apart'); eq(s.back, null);
  const T = s.t.balls; s = startPlay(s); eq([s.L.B.map(b => [b.x, b.y]), s.shots, s.n, note(s)], [T.map(([, x, y]) => [x * GRID, y * GRID]), [], 0, ''], 'reset');
}));

test('while balls move nothing takes back or watches; a shot dropped by reset or set up never lands', () => {
  const s = takeShot(open(STARTER), { ang: 1, speed: 1, a: 0, b: 0 }), r = run(s);
  eq([takeBack(s), startWatch(s), takeShot(s, { ang: 0, speed: 1, a: 0, b: 0 }), note(s)], [s, s, s, '']);
  for (const t of [startPlay(s), setUp(s)]) eq(shotAtRest(t, r.L, r.rec, r.ms), t);
});

test('a replay starts with the faces of the balls as they lay at the strike', () => {
  const s = open(STARTER), m = s.L.B.map((_, i) => [i, 1, 0, 0, 1, 0, 0, 0, 1]), p = takeShot(s, { ang: 1, speed: 1, a: 0, b: 0 }, m).shots[0], r = newReplay(p, CUE);
  eq([r.look.m, r.kept[0].m], [m, m]); forward(r, 200); eq(p.m, s.L.B.map((_, i) => [i, 1, 0, 0, 1, 0, 0, 0, 1]), 'the shot keeps its own copy');
});

test('a scratch puts the cue ball back where it was struck from, or beside a ball that lies there', () => {
  const s = open([[0, 3000, 3000], [1, 15000, 8000]]), shot = { ang: Math.atan2(-1, -1), speed: 1.5, a: 0, b: 0 }, a = shoot(s, shot);
  eq([note(a), a.L.B[0].on, a.L.B[0].x, a.L.B[0].y], ['Shot 1: scratch', true, 3000 * GRID, 3000 * GRID]);
  const m = takeShot(s, shot), r = run(m); Object.assign(r.L.B[1], { x: 0.31, y: 0.3 });
  const b = shotAtRest(m, r.L, r.rec, r.ms); assert(legalSpot(b.L.B, b.L.B[0].x, b.L.B[0].y, 'any') && Math.hypot(b.L.B[0].x - 0.3, b.L.B[0].y - 0.3) < 0.1);
});

test('the note says what the shot did', () => {
  const T = layout(...[1, 2, 3, 4, 5].map(id => [id, 8000 + 1000 * id, 3000])), say = (pots, off = []) => {
    const s = takeShot(open(T), { ang: 1, speed: 1, a: 0, b: 0 }), L = copyLevel(s.L); L.B.forEach((b, i) => { b.on = !pots.includes(i) && !off.includes(i); });
    return note(shotAtRest(s, L, { pots: pots.map(id => ({ id, pocket: 0 })), off }, 9)); };
  eq([say([3]), say([3, 1]), say([3, 1, 2, 5]), say([]), say([0]), say([2, 0]), say([], [0]), say([], [4]), say([2], [4])],
    ['Shot 1: potted 3', 'Shot 1: potted 3, 1', 'Shot 1: potted 4 balls', 'Shot 1: nothing potted', 'Shot 1: scratch', 'Shot 1: scratch', 'Shot 1: scratch', 'Shot 1: the 4 left the table', 'Shot 1: potted 2']);
  let s = startWatch(shoot(open(STARTER), { ang: 1, speed: 1, a: 0, b: 0 })); eq([s.state, note(s)], ['watch', 'Replay of shot 1']);
  const back = leaveWatch(s); eq([back.state, back.L.B, startWatch(open(STARTER)).state], ['play', s.L.B, 'play'], 'done: the table as the shot left it; no shot, no replay');
});

test('a failed save shows in set up until one lands', () => {
  let s = saved(set(), false); eq([s.failed, note(s)], [true, 'Not saved']);
  s = place(s, 1, 0.3); eq([note(s), note(pickBall(s, 0))], ['Not saved', 'Not saved'], 'also over the line of what is picked');
  eq(startPlay(s).failed, true, 'known in every state'); eq(note(saved(s, true)), 'The 1');
});

const bits = L => JSON.stringify([L.B.map(b => [b.x, b.y, b.z || 0, b.vx, b.vy, b.vz || 0, b.wx, b.wy, b.wz, b.on]), L.ride]);
test('a replay ends where the shot ended, bit for bit, and a jump lands where stepping does', () => {
  let hops = 0, curves = 0;
  forAll(60, d => {
    let s = open(tables(d)); if (d.bool(0.3)) s = shoot(s, stroke(d)); // from a leave too, not only from the layout
    const shot = stroke(d); if (shot.elev > 1) curves++; else if (shot.elev) hops++;
    const m = takeShot(s, shot), live = run(m), p = shotAtRest(m, live.L, live.rec, live.ms).shots.at(-1);
    const r = newReplay(p, CUE); let seen = 0; while (r.run) forward(r, d.int(1, 40), () => seen++);
    eq([bits(r.L), r.ms, seen, p.ms], [bits(live.end), live.ms, live.ms, live.ms]);
    for (let k = 0; k < 4; k++) {
      const at = d.int(0, p.ms), walk = struck(p, CUE); for (let i = 0; i < at; i++) step(walk.B);
      const j = d.bool() ? r : newReplay(p, CUE); jump(j, at); // back from the end, or forward to a moment not played yet
      eq([bits(j.L), j.ms, j.run], [bits(walk), at, at < p.ms], `at ${at} of ${p.ms} ms`);
      const f = newReplay(p, CUE); forward(f, at); eq(j.look.m, f.look.m, 'the faces are turned as far'); eq(j.look.fx, [], 'no pot effect after a jump');
    }
    jump(r, p.ms + 500); eq([bits(r.L), r.ms, r.run], [bits(live.end), p.ms, false], 'past the end is the end'); jump(r, -5); eq(r.ms, 0);
  });
  assert(hops > 5 && curves > 5, `${hops} jump shots, ${curves} massés`);
});

test('watched at any speed, with a pause and the bar pulled both ways, it still ends on the balls of the live shot, which it never touches', () => forAll(60, d => {
  const s = shoot(open(tables(d)), stroke(d)), p = s.shots.at(-1), live = run(takeShot(open(s.t.balls), p.shot)), was = JSON.stringify(s), r = newReplay(p, CUE);
  for (let k = 0; rolls(r) || !r.on; k++) {
    if (d.bool(0.1)) r.speed = [1, 0.5, 0.25][d.int(0, 2)];
    if (d.bool(0.1)) r.on = !r.on;
    if (k < 200 && d.bool(0.05)) jump(r, d.int(0, p.ms));
    const at = r.ms, on = r.on; play(r, [8, 16, 17][d.int(0, 2)]);
    if (!on) eq(r.ms, at, 'paused: it stands'); else assert(r.ms - at <= 17 * r.speed + 1, 'no faster than its speed');
  }
  eq([bits(r.L), r.ms, r.look.fx], [bits(live.end), p.ms, []]); eq(JSON.stringify(s), was, 'the leave and the shot are as they were');
}));

test('a replay that has run to its end shows the leave, with the cue ball back after a scratch; a jump back shows the shot again', () => {
  const s = shoot(open([[0, 3000, 3000], [1, 15000, 8000]]), { ang: Math.atan2(-1, -1), speed: 1.5, a: 0, b: 0 }), p = s.shots[0], r = newReplay(p, CUE), at = B => B.map(b => [b.x, b.y, b.on]);
  play(r, 100); const mid = bits(r.L); rested(r, s); eq(bits(r.L), mid, 'not before the end');
  while (r.run) play(r, 16); assert(r.look.fx.length); rested(r, s); assert(!r.L.B[0].on, 'not while the ball still drops');
  while (rolls(r)) play(r, 16); assert(!r.L.B[0].on); rested(r, s); eq([at(r.L.B), [...r.look.last]], [at(s.L.B), s.L.B.flatMap(b => [b.x, b.y])]);
  jump(r, 100); eq(bits(r.L), mid); jump(r, p.ms); rested(r, s); eq(at(r.L.B), at(s.L.B), 'the bar at its end too'); assert(s.L.B.every((b, i) => b !== r.L.B[i]), 'copies');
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

// --- Tables with pieces and with a goal
const toward = (s, i, speed) => { const [c, o] = [s.L.B[0], s.L.B[i]]; return { ang: Math.atan2(o.y - c.y, o.x - c.x), speed, a: 0, b: 0 }; };
const AIMED = { balls: STARTER.map(([id, x, y]) => [id && 5, x, y]), pieces: [], goal: { kind: 0, ball: 5, shots: 2 }, proof: [] }; // the starter's straight pot, with the 5

test('a goal is played with strokes the House Cue can make, has no Take back, and its note counts the shots', () => {
  let s = openTable(AIMED); eq(note(s), 'Pot the 5 · Shot 1 of 2');
  const edge = { ang: 1, speed: HOUSE.maxSpeed, a: HOUSE.tipLimit, b: 0 }, hit = takeShot(s, edge); eq(hit.shots[0].shot.speed, 3.877, 'full power, held to a whole mm/s the cue has'); eq(note(hit), 'Pot the 5 · Shot 1 of 2');
  s = shoot(s, { ang: Math.PI / 2, speed: 0.3, a: 0, b: 0 }); eq([s.end, note(s), takeBack(s)], ['on', 'Pot the 5 · Shot 2 of 2', s]);
  s = shoot(s, { ang: Math.PI / 2, speed: 0.3, a: 0, b: 0 }); eq([s.end, verdict(s), note(s), takeShot(s, edge)], ['fail', 'Not yet', '', s], 'the shots are used up: no third');
  const again = startPlay(s); eq([again.end, note(again), again.L], ['on', 'Pot the 5 · Shot 1 of 2', lay(AIMED)]);
  const all = { ...AIMED, goal: { kind: 1, ball: 0, shots: 1 } }; eq(note(openTable(all)), 'Pot every ball · Shot 1 of 1');
});

test('a clear on the player\'s own table is its proof, the one with the fewest shots; an opened code keeps its own', () => {
  const miss = { ang: Math.PI / 2, speed: 0.01, a: 0, b: 0 };
  let s = shoot(openTable(AIMED), miss); s = shoot(s, { ...toward(s, 1, 1.2) }); eq([s.end, verdict(s), s.t.proof.length], ['clear', 'Cleared in 2', 2]); eq(runs(s.t), { ok: true, used: 2 }, 'the proof plays');
  eq(note(startPlay(s)), 'Pot the 5 · Shot 1 of 2 · Par 2');
  const two = s.t; s = startPlay(s); s = shoot(s, toward(s, 1, 1.2)); eq([verdict(s), s.t.proof.length], ['Cleared in 1', 1], 'one shot better');
  const one = s.t; s = shoot(startPlay(s), miss); s = shoot(s, toward(s, 1, 1.2)); assert.strictEqual(s.t, one, 'a longer clear changes nothing');
  let o = openTable(two, false); eq(note(o), 'Pot the 5 · Shot 1 of 2', 'no par before the app has seen the proof clear'); o = shoot(o, toward(o, 1, 1.2)); assert.strictEqual(o.t, two); eq(verdict(o), 'Cleared in 1');
});

test('a scratch ends a try and leaves the cue ball down; on a free table it comes back, off a track too', () => {
  const into = { ang: Math.atan2(-1, -1), speed: 1.5, a: 0, b: 0 }, balls = [[0, 3000, 3000], [1, 15000, 8000]];
  const g = shoot(openTable({ ...AIMED, balls, goal: { kind: 1, ball: 0, shots: 9 } }), into); eq([g.end, verdict(g), g.L.B[0].on], ['scratch', 'Scratch', false]);
  const down = shoot(openTable({ ...freeTable(balls), pieces: [{ k: 'post', at: [[20000, 9000]] }] }), into); eq([note(down), where(down.L, 0)], ['Shot 1: scratch', 'cloth']);
  // a ball lies at the end of the track, so the cue ball waits on it
  const t = { ...freeTable([[0, 5000, 5000], [1, 12000, 5000]]), pieces: [{ k: 'track', at: [[7000, 5000], [12000, 5000]] }] }, m = takeShot(openTable(t), { ang: 0, speed: 1, a: 0, b: 0 }), r = run(m);
  eq(where(r.L, 0), 'track'); const s = shotAtRest(m, r.L, r.rec, r.ms); eq([note(s), where(s.L, 0), s.L.B[0].x, s.L.B[0].on], ['Shot 1: scratch', 'cloth', 0.5, true]);
  const f = newReplay(s.shots[0], CUE); while (rolls(f)) play(f, 16); eq(where(f.L, 0), 'track'); rested(f, s); eq(where(f.L, 0), 'cloth', 'and its replay ends there');
});

const KINDS = ['wall', 'gate', 'post', 'bumper', 'ramp', 'track'];
const rich = (d, goal) => { let b = openTable(freeTable(tables(d))); b = setUp(b); for (let n = d.int(1, 8); n--;) b = build({ ...b, tool: d.of(KINDS) }, q => put(q, d.real(0, P.L), d.real(0, P.W))); return { ...b.t, goal }; };

test('64 tables: the frames of live play, in any size, end on the bits of run(), and so does the replay', () => forAll(64, d => {
  let s = openTable(rich(d, { kind: 1, ball: 0, shots: 9 })); const strokes = [];
  for (let n = d.int(1, 3); n-- && s.end === 'on';) {
    s = takeShot(s, stroke(d)); const p = s.shots.at(-1), r = newReplay(p, HOUSE); strokes.push(p.shot);
    let ms = 0; const rec = newRec(); while (r.run) forward(r, d.of([8, 16, 17]), ev => { ms++; record(rec, ev, r.L.B, ids(s)); });
    const w = run(s); eq(bits(r.L), bits(w.L)); s = shotAtRest(s, w.L, w.rec, w.ms); eq(s.shots.at(-1).ms, ms);
  }
  const by = runOn(newRun(s.t, strokes), Infinity); eq([bits(by.T), by.T.gone, by.ok], [bits(s.L), s.L.gone, s.end === 'clear']);
}));

test('a seek into the middle of a ride lands on the ride, forwards and back', () => {
  const t = { ...freeTable([[0, 5000, 5000]]), pieces: [{ k: 'track', at: [[7000, 5000], [12000, 5000], [12000, 9000]] }] }, m = takeShot(openTable(t), { ang: 0, speed: 1, a: 0, b: 0 }), live = run(m), p = shotAtRest(m, live.L, live.rec, live.ms).shots[0];
  const walk = struck(p, CUE), go = stepOf(true, walk); for (let i = 0; i < 700; i++) go(walk.B, []); eq(where(walk, 0), 'track');
  const r = newReplay(p, CUE); jump(r, 700); eq(bits(r.L), bits(walk)); while (r.run) forward(r, 16); eq(bits(r.L), bits(live.end)); jump(r, 700); eq(bits(r.L), bits(walk)); eq(r.L.B[0].x, walk.B[0].x);
});

test('the solution shows once the proof has cleared, stroke by stroke from the start, and Done goes back to the start', () => {
  const miss = { ang: Math.PI / 2, speed: 0.01, a: 0, b: 0 }; let w = shoot(openTable(AIMED), miss); w = shoot(w, toward(w, 1, 1.2));
  let o = openTable(w.t, false); assert.strictEqual(showStroke(o, 0), o, 'not before'); assert.strictEqual(proven(o, newRun(o.t)), o, 'not while it still plays');
  const r = newRun(o.t); while (!r.over) runOn(r, 50); o = proven(o, r); eq(note(o), 'Pot the 5 · Shot 1 of 2 · Par 2');
  o = shoot(o, miss); let v = showStroke(o, 0); eq([v.state, note(v)], ['solve', 'Solution · Shot 1 of 2']); assert.strictEqual(showStroke({ ...o, shots: [{ ...o.shots[0], said: undefined }] }, 0).state, 'play', 'not while balls move'); assert.strictEqual(showStroke(v, 2), v); assert.strictEqual(showStroke(v, -1), v);
  v = showStroke(v, 1); eq(note(v), 'Solution · Shot 2 of 2'); const p = v.solution[1], f = newReplay(p, HOUSE); while (rolls(f)) play(f, 16); rested(f, v); eq([f.ms, f.L.gone, f.L.B[1].on], [p.ms, ['', 'pocket'], false], 'its last picture is the cleared table');
  const done = leaveWatch(v); eq([done.state, done.L, done.shots, note(done)], ['play', lay(o.t), [], 'Pot the 5 · Shot 1 of 2 · Par 2']);
  const bad = { ...w.t, proof: [miss] }, b = openTable(bad, false); eq(proven(b, runOn(newRun(bad), Infinity)).solution, [], 'a false par never shows');
});

test('a copy of an opened table is the player\'s own on the bench; its proof goes with it only when it has cleared', () => {
  let w = shoot(openTable(AIMED), { ang: Math.PI / 2, speed: 0.01, a: 0, b: 0 }); w = shoot(w, toward(w, 1, 1.2)); const o = openTable(w.t, false);
  assert.strictEqual(setUp(o), o, 'an opened table is not built on');
  eq([copyOf(o).own, copyOf(o).state, copyOf(o).t.proof], [true, 'set', []]); eq(copyOf(proven(o, runOn(newRun(o.t), Infinity))).t, w.t);
  const c = copyOf(proven(o, runOn(newRun(o.t), Infinity))); eq(move(c, 0, 1.5, 0.8).t.proof, [], 'and goes with the first change');
});

// The proof of s on to the end of stroke k, in frames of 40 steps at most.
const frames = (s, r, k) => { while (!r.over && s.solution.length <= k) { let c = 0; s = proofFrame(s, r, () => c++ / 10); } return s; };
test('a table of the Shelf shows its par at once, and its solution stroke by stroke as this phone plays it', () => {
  const miss = { ang: Math.PI / 2, speed: 0.01, a: 0, b: 0 }; let w = shoot(openTable(AIMED), miss); w = shoot(w, toward(w, 1, 1.2));
  let o = openTable(w.t, false, true); eq(note(o), 'Pot the 5 · Shot 1 of 2 · Par 2'); eq(note(startPlay(o)), note(o), 'and after Again');
  eq([o, openTable(w.t, false), frames(openTable(w.t, false), newRun(w.t), 1), openTable(w.t)].map(canSolve), [true, false, true, false], 'an opened code only once its proof has cleared, an own table never');
  const r = newRun(o.t); runOn(r, 1); eq(proven(o, r).solution, [], 'the first stroke still rolls');
  assert.strictEqual(showStroke(o, 0), o, 'and is not shown'); o = frames(o, r, 0); eq([o.solution.length, r.over], [1, false]); let v = showStroke(o, 0); eq([note(v), hasNext(v), canSolve(v)], ['Solution · Shot 1 of 2', false, false], 'the next one is not there yet');
  v = frames(v, r, 1); eq([v.state, v.k, hasNext(v)], ['solve', 0, true]); v = showStroke(v, 1); eq([note(v), hasNext(v), r.over], ['Solution · Shot 2 of 2', false, true]); eq(v.solution, r.log.map(q => ({ ...q, x: true })));
  const c = copyOf(openTable(w.t, false, true)); eq([c.t, c.own, c.kept, canSolve(startPlay(c))], [w.t, true, false, false], 'its copy is proven from the first moment, and an own table like any other');
  const bad = openTable({ ...w.t, proof: [miss, miss] }, false, true), b = showStroke(frames(bad, newRun(bad.t), 1), 1); eq([note(b), hasNext(b)], ['This solution needs the newest game.', false], 'its last stroke does not clear here');
  eq([note(showStroke(b, 0)), note(showStroke(leaveWatch(b), 1))], ['Solution · Shot 1 of 2', note(b)], 'and says so after Done too');
});

test('64 Shelf tables: no frame plays more of the proof than its time, each stroke shows once it is at rest, and all of it has the bits of run()', () => forAll(64, d => {
  const t = { ...rich(d, { kind: 1, ball: 0, shots: 9 }), proof: Array.from({ length: d.int(1, 3) }, () => stroke(d)) }, all = runOn(newRun(t), Infinity), r = newRun(t), steps = () => r.log.reduce((n, q) => n + q.ms, 0); let s = openTable(t, false, true);
  while (!r.over) { const n = steps(), had = s.solution.length; let c = 0; s = proofFrame(s, r, () => c++ / 10); assert(steps() - n <= 41, `${steps() - n} steps in a frame`); assert(s.solution.length - had <= 41 && s.solution.length === r.log.length - (r.rolls ? 1 : 0)); }
  eq([bits(r.T), r.T.gone, r.ok, r.used], [bits(all.T), all.T.gone, all.ok, all.used]); eq(s.solution, all.log.map(q => ({ ...q, x: true })));
}));

test('by the real clock a frame gives a heavy proof a few ms, not the whole of it', () => { // 16 balls, 24 bumpers, 9 hard strokes
  const spot = (n, x0, y0, dx, dy, k) => Array.from({ length: n }, (_, i) => [x0 + (i % k) * dx, y0 + Math.floor(i / k) * dy]), t = { balls: [[0, 5588, 5588], ...spot(15, 12000, 3000, 700, 1200, 3).map(([x, y], i) => [i + 1, x, y])], pieces: spot(24, 8000, 1500, 2600, 1700, 4).map(at => ({ k: 'bumper', at: [at] })), goal: { kind: 1, ball: 0, shots: 9 }, proof: Array(9).fill({ ang: 0.1, speed: 9, a: 0, b: 0, elev: 0 }) };
  const ms = f => { const from = performance.now(); f(); return performance.now() - from; }, all = ms(() => runOn(newRun(t), Infinity)), one = Math.min(...Array.from({ length: 5 }, () => { const s = openTable(t, false, true), r = newRun(t); return ms(() => proofFrame(s, r, () => performance.now())); }));
  assert(one < 12 && one < all / 4, `a frame of ${one} ms, the whole proof ${all} ms`);
});

test('a new table is the cue ball on the head spot', () => { eq(CUE_ONLY, [[0, 5588, 5588]]); eq(open(CUE_ONLY).t.goal, FREE); });

test('an opened proof is played in slices: no slice runs a step past its time, whatever a step costs, and par shows only once it has cleared', () => {
  const still = { ang: Math.PI / 2, speed: 0.01, a: 0, b: 0 }, t = { ...AIMED, goal: { ...AIMED.goal, shots: 9 }, proof: [...Array(8).fill(still), toward(openTable(AIMED), 1, 1.2)] };
  const nine = { ...t, proof: runOn(newRun(t), Infinity).log.map(q => q.shot) }; let o = openTable(nine, false), now = 0, slices = 0; const r = newRun(nine);
  while (!r.over) { const from = now; runFor(r, 4, () => (now += 0.05)); assert(now - from <= 4.1, `${now - from} ms`); slices++; o = proven(o, r); if (!r.over) eq(o.solution, []); }
  assert(slices > 20, `${slices}`); eq([o.solution.length, note(o)], [9, 'Pot the 5 · Shot 1 of 9 · Par 9']);
});

test('a ball on a track is drawn, a potted one is not', () => {
  const L = lay(freeTable([[0, 5000, 5000], [1, 12000, 5000], [2, 9000, 5000]])); L.B[0].on = L.B[1].on = false; L.ride[0] = { k: 0, s: 0, v: 1 };
  eq(shownBalls(L).map(b => b.on), [true, false, true]); assert(!L.B[0].on, 'the engine\'s ball is not changed');
});

test('a table asked for while balls move leaves the frame loop its level and its step; the shot ends as it would alone', () => {
  const goal = { ...freeTable(layout([1, 9000, 5588], [2, 14000, 6000])), pieces: [{ k: 'post', at: [[12000, 5700]] }], goal: { kind: 1, ball: 0, shots: 3 } };
  for (const t of [freeTable(goal.balls), goal]) {
    const s = takeShot(openTable(t), { ang: 0.01, speed: 2, a: 0, b: 0, elev: 0 }), p = s.shots[0], alone = run(s), L = struck(p, t === goal ? HOUSE : CUE); assert(alone.ms > 700);
    let loop = { level: L, go: stepOf(p.x, L) }, ms = 0, mv = true;
    while (mv) { if (ms % 250 === 100) loop = handOver(s, loop); mv = (loop.go ?? step)(loop.level.B, []); ms++; }
    assert.strictEqual(loop.level, L); eq([ms, copyLevel(loop.level)], [alone.ms, alone.end]);
    const done = shotAtRest(s, L, alone.rec, ms); // at rest, or on a table reset while they moved: the table's own level, and a copy
    for (const q of [done, setUp(s), startPlay(s)]) { const h = handOver(q, loop); eq([h.level, h.go], [q.L, undefined]); assert.notStrictEqual(h.level, q.L); }
  }
});
