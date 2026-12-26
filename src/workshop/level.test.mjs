// Run: npm test. A Workshop table in play, on the real engine: that no piece lets a ball through, tracks, ramps, the end of a
// stroke, the verdicts and the proof check. Places in metres here, as a player sees them; the table holds steps of 0.1 mm.
import assert from 'node:assert';
import test from 'node:test';
import { cos, CUE, P, predict, sin, strike } from '../physics/engine.ts';
import { forAll } from '../forall.mjs';
import { GRID } from '../rules/rules.ts';
import { HOUSE, RADIUS, roundShot } from './format.ts';
import { copyLevel, cut, houseStroke, judge, lay, run, stepX, stopGuide, where } from './level.ts';
import { aimGuide } from '../shot/aim.ts';

const eq = assert.deepStrictEqual, g = v => Math.round(v / GRID), R = P.R;
const p = (k, ...v) => ({ k, at: v.flatMap((x, i) => (i % 2 ? [] : [[g(x), g(v[i + 1])]])) });
const T = (balls, pieces = [], goal = { kind: 255, ball: 0, shots: 1 }, proof = []) => ({ balls: balls.map(([x, y], i) => [i, g(x), g(y)]), pieces, goal, proof });
const hit = (L, ang, speed, tip = {}) => strike(L.B[0], roundShot({ ang, speed, a: 0, b: 0, ...tip }), HOUSE);
// A stroke to its end: every event with its step, and see(L, n) after each step.
function roll(L, see = () => {}) { const all = [], ev = []; for (let n = 1, mv = true; mv; n++) { assert(n <= 32000, 'the stroke ends'); ev.length = 0; mv = stepX(L, ev); for (const e of ev) all.push({ ...e, n }); see(L, n); } return all; }
const play = (t, ang, speed, tip, see) => { const L = lay(t); hit(L, ang, speed, tip); return [L, roll(L, see)]; };
const kinds = evs => evs.map(e => e.t).filter(t => t !== 'rail' && t !== 'land');
const gapTo = ({ k, at: [[a, b], [c, d] = []] }, x, y) => { if (k === 'post' || k === 'bumper') return Math.hypot(x - a * GRID, y - b * GRID) - RADIUS[k] * GRID; const ax = a * GRID, ay = b * GRID, ex = c * GRID - ax, ey = d * GRID - ay, u = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey))); return Math.hypot(x - ax - ex * u, y - ay - ey * u); };

test('a box of walls holds a ball for 3,000 strokes up to 12 m/s with spin, with a post in every third', () => {
  let i = 0;
  forAll(3000, d => {
    const [cx, cy, s] = [1.1, 0.56, 0.2], [a, b, c, e] = [[-s, -s], [s, -s], [s, s], [-s, s]].map(([x, y]) => [cx + x, cy + y]), pin = p('post', cx + 0.05, cy - 0.03);
    const at = [cx + d.real(-0.15, 0.15), cy + d.real(-0.15, 0.15)], pieces = [p('wall', ...a, ...b), p('wall', ...b, ...c), p('wall', ...c, ...e), p('wall', ...e, ...a), ...(i++ % 3 ? [] : [pin])];
    if (gapTo(pin, ...at) < R) return;
    play(T([at], pieces), d.real(0, 6.3), d.real(0.2, 12), { a: d.real(-0.3, 0.3), b: d.real(-0.3, 0.3) }, ({ B: [o] }) => { if (!(o.on && Math.abs(o.x - cx) < s && Math.abs(o.y - cy) < s)) assert.fail(`out at ${o.x}, ${o.y}`); });
  });
});

// Two rows of pins, or walls, across the whole table: a ball that starts at the head must stay there.
test('no ball passes a gap narrower than a ball: 600 shots each at posts and bumpers 10 to 50 mm apart', () => {
  for (const k of ['post', 'bumper']) forAll(600, d => {
    const gap = d.real(0.01, 0.05), row = []; for (let y = d.real(0, 0.03); y < P.W && row.length < 24; y += 2 * RADIUS[k] * GRID + gap) row.push(p(k, 1.2, y));
    play(T([[d.real(0.4, 1), d.real(0.2, 0.9)]], row), d.real(-0.9, 0.9), d.real(0.3, 12), { a: d.real(-0.3, 0.3) }, ({ B: [o] }) => { if (o.on && o.x > 1.2) assert.fail(`through ${gap}`); });
  });
});
test('no ball gets out of a 30 degree wedge, or past a wall that meets a cushion at 20 degrees', () => {
  forAll(600, d => { const h = 0.8 * Math.tan(Math.PI / 12), w = [p('wall', 1.8, 0.56, 1, 0.56 - h), p('wall', 1.8, 0.56, 1, 0.56 + h)];
    let side; play(T([[0.7, 0.56 + d.real(-0.15, 0.15)]], w), d.real(-0.2, 0.2), d.real(0.3, 12), {}, ({ B: [o] }) => { const now = o.x > 1 && o.x < 1.8 ? Math.abs(o.y - 0.56) < (1.8 - o.x) * h / 0.8 : undefined; if (now !== undefined && side !== undefined && now !== side) assert.fail('through a wall'); side = now; }); });
  forAll(600, d => { const l = 0.6, w = p('wall', 0.8, 0, 0.8 + l * Math.cos(Math.PI / 9), l * Math.sin(Math.PI / 9));
    let side; play(T([[1.6, d.real(0.05, 0.15)]], [w]), Math.PI + d.real(-0.15, 0.15), d.real(0.3, 12), {}, ({ B: [o] }) => { const u = (o.x - 0.8) / (l * Math.cos(Math.PI / 9)), now = u > 0 && u < 1 && o.on ? o.y > u * l * Math.sin(Math.PI / 9) : undefined; if (now !== undefined && side !== undefined && now !== side) assert.fail('through the wall'); side = now; }); });
});

test('a gate lets a ball through from its left side and stops it from its right', () => {
  const past = (from, ang) => play(T([[from, 0.56]], [p('gate', 1.1, 0.2, 1.1, 0.9)]), ang, 1)[0].B[0].x > 1.1; // it points to the far rail: its left is the head side
  eq([past(0.6, 0), past(1.6, Math.PI)], [true, true]);
});

test('a ramp throws a ball that crosses it with the arrows, and does nothing against them', () => {
  const ramp = p('ramp', 0.9, 0.46, 0.9, 0.66), wall = p('wall', 1.3, 0.3, 1.3, 0.8); let top = 0;
  const [L, evs] = play(T([[0.5, 0.56], [1.12, 0.56]], [ramp, wall]), 0, 3.2, {}, ({ B: [o] }) => { top = Math.max(top, o.z || 0); });
  eq(kinds(evs), ['ramp']); assert(top > 0.05 && L.B[0].x > 1.3 && where(L, 0) === 'cloth', `over the ball and the wall: ${top} m, ends at ${L.B[0].x}`);
  assert(play(T([[0.5, 0.56]], [ramp, wall]), 0, 1.2)[0].B[0].x < 1.3, 'a slow ball does not clear the wall');
  eq([kinds(play(T([[0.7, 0.56]], [p('ramp', 0.9, 0.66, 0.9, 0.46)]), 0, 0.5)[1]), ...[0.3, 0.8].map(y => kinds(play(T([[0.5, y]], [ramp]), 0, 0.6)[1]))], [[], [], []], 'against the arrows, and past each end');
  const M = lay(T([[0.895, 0.56]], [ramp])); Object.assign(M.B[0], { vx: 2, wy: 2 / R }); const ev = []; while (!ev.length) stepX(M, ev);
  assert(Math.abs(M.B[0].vz / M.B[0].vx - 0.42 / 0.9075) < 1e-12 && Math.abs(M.B[0].vx - 2 * 0.9075) < 1e-3, 'at 25 degrees, and it keeps its speed');
});

const TRACK = p('track', 0.8, 0.3, 1.2, 0.3, 1.5, 0.6, 1.5, 0.95, 1.7, 0.95), END = [1.7, 0.95];
test('a track carries a ball from its first point to its last and lets it roll on', () => {
  let low = 9, off = 0; const line = [[0.8, 0.3], [1.2, 0.3], [1.5, 0.6], [1.5, 0.95], END];
  const [L, evs] = play(T([[0.4, 0.3], [1.9, 0.95], [1.35, 0.45]], [TRACK]), 0, 1, {}, L => { if (!L.ride[0]?.s) return; low = Math.min(low, L.ride[0].v); const { x, y } = L.B[0]; off = Math.max(off, Math.min(...line.slice(1).map((q, i) => gapTo(p('wall', ...line[i], ...q), x, y)))); });
  eq(kinds(evs).slice(0, 3), ['in', 'out', 'bb'], 'past the ball that lies on its line, it hits the one after its end');
  const [i, o] = ['in', 'out'].map(t => evs.find(e => e.t === t)); eq([o.x, o.y], END.map(v => g(v) * GRID));
  assert(low >= 0.7 && off < 2e-4, `${low} m/s, ${off} m off the line`);
  const len = 0.4 + Math.hypot(0.3, 0.3) + 0.35 + 0.2, sec = (o.n - i.n) / 1000; assert(len / sec > 0.699 && len / sec < 0.95, `${len} m in ${sec} s`); assert.equal(where(L, 1), 'cloth');
});
test('a mouth takes a ball only along the first stretch, on the cloth, and not one that rests there', () => {
  const into = (x, y, ang, speed, tip) => kinds(play(T([[x, y]], [p('track', 1, 0.5, 1.4, 0.5)]), ang, speed, tip)[1]).includes('in');
  eq([into(0.6, 0.5, 0, 1), into(1.3, 0.5, Math.PI, 1), into(0.6, 0.56, 0, 1), into(0.6, 0.545, 0, 1)], [true, false, false, true], 'along it; against it; 60 mm and 45 mm beside it');
  const A = lay(T([[0.9, 0.5]], [p('track', 1, 0.5, 1.4, 0.5)])), ev = []; Object.assign(A.B[0], { vx: 2, vz: 0.4, z: 0.03 }); for (let i = 0; i < 80; i++) stepX(A, ev); eq(kinds(ev), [], 'a ball in the air flies over it'); assert(A.B[0].x > 1.05);
  const L = lay(T([[0.3, 0.9], [1.01, 0.5]], [p('track', 1, 0.5, 1.4, 0.5)])); hit(L, 1, 0.3); roll(L); eq(where(L, 1), 'cloth');
});
// A rider by hand: two balls at rest and one at speed v into the mouth.
const send = (L, i, v) => { L.B[i].vx = v; L.B[i].wy = v / R; };
test('a track takes one ball at a time', () => {
  const L = lay(T([[0.2, 0.9], [0.92, 0.5], [0.82, 0.5]], [p('track', 1, 0.5, 2, 0.5)])); send(L, 1, 0.9); send(L, 2, 0.9); const evs = roll(L);
  eq(evs.filter(e => e.t === 'in').map(e => e.a), [1], 'the second rolls over the mouth'); assert(evs.some(e => e.t === 'out'));
});
test('a rider waits at the end while a ball lies there, at rest or in the way, and leaves at the speed it rode at', () => {
  const L = lay(T([[0.2, 0.9], [0.9, 0.5], [1.44, 0.52]], [p('track', 1, 0.5, 1.4, 0.5)])); send(L, 1, 1.5); let v, v0, k = 0, n = 0;
  roll(L, L => { n++; if (L.ride[1]) { v = L.ride[1].v; v0 ??= v; if (L.ride[1].s < 0.4) k++; } }); assert(n < 9000, 'a rider that waits does not hold the stroke'); assert(Math.abs((v0 - v) / k - P.mur * P.g * P.h) < 1e-6, 'it slows as a ball that rolls'); eq([where(L, 1), L.B[1].x, L.ride[1].v], ['track', g(1.4) * GRID, v], 'the stroke ends with it held'); assert(v > 1.3);
  const C = copyLevel(L); Object.assign(L.B[2], { x: 1.9 }); hit(L, 1.6, 0.3); const ev = []; stepX(L, ev);
  eq(kinds(ev), ['out']); eq([L.B[1].vx, L.B[1].wy, where(L, 1)], [v, v / R, 'cloth']); eq(where(C, 1), 'track', 'a copy goes its own way');
  const near = by => { const N = copyLevel(C); Object.assign(N.B[2], { x: 1.4 + 2 * R + by, y: 0.5 }); stepX(N, []); return where(N, 1); }; eq([near(-1e-6), near(1e-6)], ['track', 'cloth'], 'one ball width is clear');
  const D = copyLevel(L); D.ride[1] = { k: 0, s: 0.4, v: 1 }; D.B[1].on = false; Object.assign(D.B[2], { x: 1.42, y: 0.5, z: 0.3, vz: 1 }); stepX(D, []); eq(where(D, 1), 'track', 'a ball in the air over it counts');
});

test('where a ball is: cloth, air, track, pocket, off', () => {
  const L = lay(T([[0.5, 0.5], [0.06, 0.06], [2, 0.5], [1, 0.5], [1, 1]], [p('track', 1.05, 0.5, 1.5, 0.5)])), at = i => where(L, i);
  Object.assign(L.B[1], { vx: -1.5, vy: -1.5 }); Object.assign(L.B[2], { vx: 3, vz: 3, z: 0.05 }); send(L, 3, 1); for (let i = 0; i < 60; i++) stepX(L, []);
  eq([at(0), at(1), at(2), at(3)], ['cloth', 'pocket', 'air', 'track']); roll(L); eq([at(1), at(2)], ['pocket', 'off']);
});

test('a stroke that will not end is stopped at 30 seconds, and the next one plays', () => {
  const L = lay(T([[0.95, 0.56], [0.3, 0.9]], [p('bumper', 0.7, 0.56), p('bumper', 1.2, 0.56)])); hit(L, 0, 1); let n = 0; roll(L, (_, k) => { n = k; });
  eq(n, 30000); assert(L.B.every(b => !b.vx && !b.vy && !b.wx && !b.wy && !b.wz)); hit(L, Math.PI / 2, 1); roll(L, (_, k) => { n = k; }); assert(n > 100 && n < 30000);
});
test('at 30 seconds a ball in the air lands first; at 32 it is off the table; a rider rides on in the next stroke', () => {
  const at = (n, z, extra = {}) => { const L = lay(T([[1, 0.5], [0.3, 0.9]], [p('track', 1.1, 0.8, 2, 0.8)])); L.n = n; Object.assign(L.B[0], { vx: 0.2, z, vz: 0, ...extra }); return L; };
  let L = at(29900, 0.2), n = 29900; roll(L, () => n++); assert(n > 30050 && n < 30400, `${n}`); eq([where(L, 0), L.B[0].vx], ['cloth', 0]);
  L = at(31990, 9); L.ride[1] = { k: 0, s: 0.1, v: 0.9 }; L.B[1].on = false; n = 31990; const evs = roll(L, () => n++);
  eq([n, where(L, 0), kinds(evs)], [32000, 'off', ['off']]); const { s, v } = L.ride[1]; assert(s > 0.1 && s < 0.2 && v > 0.89); stepX(L, []); assert(L.ride[1].s > s, 'it rides on');
});

const goal = (kind, ball, shots) => ({ kind, ball, shots });
test('the verdict: a scratch first, then the clear, then a needed ball off the table, then the shots', () => {
  const say = (gone, go, used, ride) => { const L = lay(T([[0.5, 0.5], [1, 0.5], [1.5, 0.5]])); gone.forEach((w, i) => { L.gone[i] = w; }); if (ride !== undefined) L.ride[ride] = { k: 0, s: 0, v: 1 }; return judge(go, L, used); };
  const one = goal(0, 1, 2), all = goal(1, 0, 2);
  eq([say(['pocket', 'pocket'], one, 1), say(['off'], one, 1), say([], one, 1, 0)], ['scratch', 'scratch', 'scratch'], 'the cue ball in a pocket, off, or held on a track');
  eq([say(['', 'pocket'], one, 2), say(['', 'off'], one, 1), say(['', '', 'off'], one, 1), say(['', '', 'pocket'], one, 1), say([], one, 2)], ['clear', 'fail', 'on', 'on', 'fail']);
  eq([say(['', 'pocket', 'pocket'], all, 2), say(['', 'pocket'], all, 1), say(['', 'pocket', 'off'], all, 1), say(['', 'pocket'], all, 2), say(['', 'pocket'], all, 1, 2)], ['clear', 'on', 'fail', 'fail', 'on']);
});

const STRAIGHT = Math.atan2(-1, -1), POT = houseStroke({ ang: STRAIGHT, speed: 2, a: 0, b: -0.2 }), SOFT = houseStroke({ ang: 1, speed: 0.05, a: 0, b: 0 });
const POTTABLE = T([[0.5588, 0.5588], [0.25, 0.25]], [], goal(0, 1, 3));
test('a proof counts only when its last stroke clears and no stroke before it ended the try', () => {
  eq(run(POTTABLE, [POT]), { ok: true, used: 1 }); eq(run(POTTABLE, [SOFT]), { ok: false, used: 1 }); eq(run(POTTABLE, []), { ok: false, used: 0 }); eq(run({ ...POTTABLE, proof: [POT] }), { ok: true, used: 1 });
  eq(run(POTTABLE, [POT, SOFT]), { ok: false, used: 1 }, 'a stroke after the clear'); eq(run({ ...POTTABLE, goal: goal(0, 1, 1) }, [SOFT, POT]), { ok: false, used: 1 }, 'more strokes than the goal gives');
  eq(run({ ...POTTABLE, goal: goal(0, 1, 9) }, Array(9).fill(SOFT)), { ok: false, used: 9 });
});

test('a stroke on a goal table is one the House Cue can play, at full power and with the tip on the edge of the ring', () => {
  const plays = s => s.speed <= HOUSE.maxSpeed && s.a * s.a + s.b * s.b <= HOUSE.tipLimit ** 2 && s.speed > 0;
  for (let i = 0; i < 3600; i++) { const t = i * Math.PI / 1800, s = houseStroke({ ang: 1, speed: HOUSE.maxSpeed, a: HOUSE.tipLimit * Math.cos(t), b: HOUSE.tipLimit * Math.sin(t) }); assert(plays(s) && s.speed === 3.877, `${i}`); eq(roundShot(s), { ...s, elev: 0 }); assert(Math.hypot(s.a, s.b) > HOUSE.tipLimit - 0.0015, 'and no less spin than it must be'); }
  const mild = { ang: 1, speed: 2.0004, a: 0.1234, b: -0.2, elev: 0.5 }; eq(houseStroke(mild), roundShot(mild), 'any other stroke is only rounded');
  assert(plays(houseStroke({ ang: 1, speed: 1, a: 5, b: 0 }))); assert(!Object.is(houseStroke({ ang: 1, speed: 1, a: -0.0001, b: 0.9 }).a, -0));
});

test('the guide’s line ends at a ramp’s lip from either side, and where a track takes the ball', () => {
  const L = lay(T([[0.5, 0.5]], [p('ramp', 1, 0.4, 1, 0.6), p('track', 1, 0.8, 1.3, 0.8)])), go = (...q) => cut(q, L.ramps, L.tracks), close = (a, b) => assert(a.length === b.length && a.every((q, i) => q.every((v, j) => Math.abs(v - (b[i][j] ?? 0)) < 1e-12)), JSON.stringify(a));
  close(go([0.8, 0.5, 0], [0.9, 0.5, 0], [1.1, 0.52, 0], [1.3, 0.5, 0]), [[0.8, 0.5], [0.9, 0.5], [1, 0.51]]); close(go([1.2, 0.5, 0], [0.9, 0.5, 0]), [[1.2, 0.5], [1, 0.5]]);
  const past = [[0.8, 0.7, 0], [1.2, 0.7, 0]]; assert.strictEqual(cut(past, L.ramps, L.tracks), past, 'past both ends: whole');
  close(go([0.8, 0.8, 0], [1.2, 0.8, 0]), [[0.8, 0.8], [0.95, 0.8]]); close(go([1, 1, 0], [1, 0.7, 0]), [[1, 1], [1, 0.85]]);
  close(go([1.01, 0.8, 0], [1.2, 0.8, 0]), [[1.01, 0.8], [1.01, 0.8]]); eq(go([0.99, 0.8, 0], [0.8, 0.8, 0]).at(-1), [0.8, 0.8, 0], 'from the mouth and away: whole'); eq(go([1, 0.5, 0], [1.2, 0.5, 0]).at(-1), [1.2, 0.5, 0], 'from the lip: whole');
  for (const q of [[[0.8, 0.3, 0], [1.2, 0.3, 0]], [[1.2, 0.8, 0], [1.4, 0.8, 0]]]) assert.strictEqual(cut(q, L.ramps, L.tracks), q, 'under the ramp, and away from the mouth');
  close(go([0.9, 0.5, 0], [1.1, 0.5, 0.2]), [[0.9, 0.5], [1, 0.5, 0.1]]);
});
test('the whole guide on a table with pieces: a cue ball stopped on its way shows no ball met, one that gets there shows it, and that ball\'s line is cut too', () => {
  const guide = (ps, speed = 2, elev = 0, len = 10) => { const L = lay(T([[0.4, 0.55], [1.2, 0.55]], ps)), g = aimGuide(L.B, { ang: 0.01, speed, a: 0, b: 0, elev }, len, undefined, HOUSE, false, 1, '', L.pc); return [stopGuide(g, L), g]; }, x = q => +q.at(-1)[0].toFixed(3);
  const [free, same] = guide([]); assert.deepStrictEqual(free, same); eq([free.first, x(free.path) > 1.13, free.stub.length], [1, true, 2]); assert(free.ob.at(-1)[0] > 1.7);
  let [g] = guide([p('ramp', 0.8, 0.3, 0.8, 0.8)]); eq([x(g.path), g.first, g.ghost, g.ob, g.stub], [0.8, -1, null, [], []], 'a ramp first');
  [g] = guide([p('track', 0.8, 0.55, 1, 0.9)]); eq([+x(g.path).toFixed(2), g.first, g.ob], [0.75, -1, []], 'a mouth first');
  [g] = guide([p('ramp', 1.4, 0.3, 1.4, 0.8)]); eq([g.first, x(g.ob), !!g.ghost, x(g.path)], [1, 1.4, true, x(free.path)], 'the ball meets the ramp');
  [g] = guide([p('wall', 0.8, 0.3, 0.8, 0.8)], 2, 0, 5); eq([g.first, g.ob, Math.abs(x(g.path) - 0.8 + P.R) < 2e-3], [-1, [], true], 'a wall is a cushion: the line stops there');
  [g] = guide([p('wall', 1.5, 0.3, 1.5, 0.8)]); assert(Math.max(...g.ob.map(q => q[0])) < 1.5 - P.R + 2e-3, 'the ball comes off it');
  for (const trick of ['', 'daybreak', 'banker', 'vernier']) { const L = lay(T([[0.4, 0.55], [1.2, 0.55]], [p('wall', 1.5, 0.3, 1.5, 0.8)])), g = aimGuide(L.B, { ang: 0, speed: 2, a: 0, b: 0 }, 10, undefined, CUE, false, 1, trick, L.pc); assert(g.ob.length > 1 && g.ob.every(q => q[0] < 1.5), `every guide sees the wall: ${trick}`); }
  const [air, whole] = guide([p('ramp', 0.78, 0.3, 0.78, 0.8)], 2.5, 0.6); eq([whole.lands.length, air.lands], [2, whole.lands.slice(0, 1)], 'the touchdowns before it');
  const L = lay(T([[0.4, 0.55]], [p('ramp', 0.3, 0.2, 0.3, 0.8)])), off = aimGuide(L.B, { ang: Math.PI, speed: 4, a: 0, b: 0, elev: 0.75 }, 10, undefined, CUE); eq([off.lost, stopGuide(off, L).lost], [true, false], 'past the lip nothing is known');
  eq(stopGuide(off, lay(T([[0.4, 0.55]]))).lost, true);
  const at = free.stub[1], tip = guide([p('ramp', 0.9, (0.55 + at[1]) / 2, 1.4, (0.55 + at[1]) / 2)])[0]; assert(tip.first === 1 && Math.abs(tip.stub[1][1] - (0.55 + at[1]) / 2) < 1e-4, 'the stub too');
});
test('and that is where the ball leaves the cloth', () => { let same = 0;
  forAll(80, d => {
    const x = d.real(0.7, 1.4), y = d.real(0.3, 0.8), an = d.real(0, 6.28), t = T([[0.4, 0.55]], [d.bool() ? p('ramp', x - 0.15 * cos(an), y - 0.15 * sin(an), x + 0.15 * cos(an), y + 0.15 * sin(an)) : p('track', x, y, Math.min(2, x + 0.3), y)]);
    const shot = roundShot({ ang: Math.atan2(y - 0.55, x - 0.4) + d.real(-0.05, 0.05), speed: 1.5, a: 0, b: 0 }), L = lay(t), whole = predict(L.B, shot, Infinity, HOUSE).cue, line = cut(whole, L.ramps, L.tracks), end = line.at(-1);
    strike(L.B[0], shot, HOUSE); const e = roll(L).find(e => e.t === 'in' || e.t === 'ramp'); if (!e) return;
    assert(line !== whole, 'the line is cut'); if (Math.hypot(e.x - end[0], e.y - end[1]) < 5e-3) same++; else assert(4 * line.length < e.n, 'only ever too early: a ramp crossed against its arrows');
  });
  assert(same > 30, `${same}`);
});

// A table with every kind of piece on it, and two strokes.
const wild = d => {
  const place = () => [d.real(0.15, P.L - 0.15), d.real(0.15, P.W - 0.15)], pieces = [], balls = [];
  for (let n = d.int(2, 9); n--;) { const [x, y] = place(), an = d.real(0, 6.28), l = d.real(0.1, 0.6), end = [Math.max(0.05, Math.min(P.L - 0.05, x + l * cos(an))), Math.max(0.05, Math.min(P.W - 0.05, y + l * sin(an)))]; const k = d.of(['wall', 'wall', 'wall', 'gate', 'post', 'bumper', 'ramp', 'track']); pieces.push(k === 'post' || k === 'bumper' ? p(k, x, y) : p(k, x, y, ...end, ...(k === 'track' ? place() : []))); }
  while (balls.length < 6) { const [x, y] = place(); if (pieces.every(q => q.k === 'ramp' || q.k === 'track' || gapTo(q, x, y) > R + 1e-3) && balls.every(b => Math.hypot(b[0] - x, b[1] - y) > 2 * R + 1e-3)) balls.push([x, y]); }
  const shot = () => houseStroke({ ang: d.real(0, 6.28), speed: d.real(0.5, 3.8), a: d.real(-0.2, 0.2), b: d.real(-0.2, 0.2), elev: d.bool(0.15) ? d.real(0.3, 0.9) : 0 });
  return T(balls, pieces, goal(1, 0, 9), [shot(), shot()]);
};
test('200 random tables with every piece play to the same bits twice', () => {
  const seen = {};
  forAll(200, d => {
    const t = wild(d), end = () => { const L = lay(t); for (const s of t.proof) if (where(L, 0) === 'cloth') { strike(L.B[0], s, HOUSE); for (const e of roll(L)) seen[e.t] = (seen[e.t] ?? 0) + 1; } return JSON.stringify([L.B, L.ride, L.gone]); };
    assert.equal(end(), end());
  });
  for (const k of ['in', 'out', 'ramp', 'bb', 'rail', 'pocket']) assert(seen[k] > 20, `${k} ${seen[k]}`);
});
