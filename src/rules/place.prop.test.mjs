// Run: npm test. The free table's placement rule on random tables, drags and taps: a ball that was moved or added lies on
// the grid, on the playing surface and clear of every other ball.
import assert from 'node:assert';
import test from 'node:test';
import { P } from '../physics/engine.ts';
import { forAll } from '../forall.mjs';
import { cueBack, GRID, legalSpot, maySit, nearSpot, slideBall } from './rules.ts';

const mk = (x, y) => ({ x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true });
const lay = T => T.map(([, x, y]) => mk(x * GRID, y * GRID));
// A finger anywhere on the table or a little off it; near = beside a ball, where places are refused.
const finger = (d, T) => { const n = T.length && d.bool() && d.of(T); return n ? [n[1] * GRID + d.real(-0.08, 0.08), n[2] * GRID + d.real(-0.08, 0.08)] : [d.real(-0.1, P.L + 0.1), d.real(-0.1, P.W + 0.1)]; };
const table = d => { const T = []; for (let i = d.int(1, 16); i--;) T.push([T.length, ...nearSpot(T, ...finger(d, T))]); return T; };
const legal = (T, what) => { const B = lay(T);
  T.forEach(([, x, y], i) => {
    assert(Number.isInteger(x) && Number.isInteger(y), `${what}: ball ${i} is on the grid`);
    assert(maySit(T, i, x, y), `${what}: ball ${i} may sit where it is`);
    assert(legalSpot([B[i], ...B.filter((_, k) => k !== i)], B[i].x, B[i].y, 'any'), `${what}: ball ${i} is on the cloth and clear of the others in the engine's metres`);
  }); };

test('balls added by a tap are legal, and no roomy place is nearer', () => forAll(300, d => {
  const T = table(d); legal(T, 'tap');
  const [x, y] = finger(d, T), hx = Math.max(P.R, Math.min(P.L - P.R, x)), hy = Math.max(P.R, Math.min(P.W - P.R, y)), at = nearSpot(T, x, y);
  const far = Math.hypot(at[0] * GRID - hx, at[1] * GRID - hy), i = T.length;
  if (maySit(T, i, Math.round(hx / GRID), Math.round(hy / GRID))) return assert.deepStrictEqual(at, [Math.round(hx / GRID), Math.round(hy / GRID)], 'a legal place is taken as it is');
  // Every place is within 0.29 R of a point the rings try, so a free place with that much room round it is never passed over.
  const g = 0.3 * P.R, roomy = (px, py) => px > P.R + g && px < P.L - P.R - g && py > P.R + g && py < P.W - P.R - g && T.every(([, bx, by]) => Math.hypot(bx * GRID - px, by * GRID - py) > 2 * P.R + g);
  for (let a = 0; a < 360; a++) for (let r = 0; r < far - g; r += P.R / 8)
    assert(!roomy(hx + r * Math.cos(a), hy + r * Math.sin(a)), `a free place ${r} m away, not ${far}`);
}));

test('a dragged ball slides round a ball, or stays where it was', () => {
  let slid = 0, stayed = 0;
  forAll(400, d => {
    const T = table(d), i = d.int(0, T.length - 1), was = JSON.stringify(T), [x, y] = finger(d, T), N = slideBall(T, i, x, y);
    assert.strictEqual(JSON.stringify(T), was, 'the old layout is not changed'); legal(N, 'drag');
    N.forEach((b, k) => k !== i && assert.deepStrictEqual(b, T[k], 'no other ball moves'));
    if (N === T) stayed++;
    else if (Math.hypot(N[i][1] * GRID - x, N[i][2] * GRID - y) > 1e-3) slid++;
  });
  assert(slid > 20 && stayed > 5, `both were tried: ${slid} slid, ${stayed} stayed`);
});

test('off the cloth or on a ball is refused', () => {
  const T = [[0, 5588, 5588], [1, 10000, 5588]];
  assert(maySit(T, 1, 5588 + 572, 5588) && !maySit(T, 1, 5588 + 571, 5588), 'two radii are 571.5 steps');
  assert(maySit(T, 2, 275, 275) && !maySit(T, 2, 274, 275) && !maySit(T, 2, 275, 11176 - 274) && !maySit(T, 2, 22352 - 274, 5000), 'the edge margin of legalSpot');
  assert.deepStrictEqual(slideBall(T, 1, 5588 * GRID + 0.01, 5588 * GRID)[1], [1, 5588 + 573, 5588], 'slid out of the cue ball, a hair off it');
  assert.deepStrictEqual(slideBall(T, 0, -1, 9)[0], [0, 286, 10890], 'held on the table');
});

test('the cue ball goes back to where it was struck from, or beside the ball that lies there', () => forAll(200, d => {
  const B = lay(table(d)), { x, y } = B[0], sit = d.bool() && B[1]; B[0].on = false; Object.assign(B[0], { vx: 1, z: 0.1 });
  if (sit) Object.assign(sit, { x: x + d.real(-0.02, 0.02), y: y + d.real(-0.02, 0.02) });
  const free = B.every((b, i) => !i || Math.hypot(b.x - x, b.y - y) >= 2 * P.R);
  cueBack(B, x, y); const c = B[0];
  assert(c.on && !c.vx && !c.z, 'at rest on the table');
  if (free) assert.deepStrictEqual([c.x, c.y], [x, y]);
  else assert(legalSpot(B, c.x, c.y, 'any') && Math.hypot(c.x - x, c.y - y) < 0.3, 'the nearest free place');
}));

test('the search for a free place always ends: with no number to start from, or no place left, it gives none', () => {
  const gap = Math.floor(2.5 * P.R / GRID), full = []; // closer than two radii from anywhere to a ball
  for (let x = 0; x <= P.L / GRID + gap; x += gap) for (let y = 0; y <= P.W / GRID + gap; y += gap) full.push([full.length, x, y]);
  const t = performance.now();
  assert.deepStrictEqual([nearSpot([], NaN, 0.5), nearSpot([], 1, NaN), nearSpot(full, 1, 0.5), nearSpot(full, 0, 0)], [undefined, undefined, undefined, undefined]);
  assert(performance.now() - t < 5000, 'in time');
  const B = [mk(1, 0.5), ...lay(full)]; cueBack(B, 1, 0.5); assert.deepStrictEqual([B[0].x, B[0].y, B[0].on], [1, 0.5, true], 'the cue ball still comes back');
});
