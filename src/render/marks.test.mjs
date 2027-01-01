// Run: npm test   (where the arc of a ball and the pay of a shot go: marks.ts sides, payBox)
import assert from 'node:assert';
import { test } from 'node:test';
import { HOLES, P } from '../physics/engine.ts';
import { payBox, sides, stickOn } from './marks.ts';
import { toScreen, toTable } from './table.ts';

const W = 90, H = 13, VIEWS = [{ s: 250, ox: 30, oy: 120, land: false }, { s: 250, ox: 130, oy: 60, land: true }];
const over = (v, b, [x, y]) => { const c = toScreen(v, x, y), r = P.R * v.s; return c.x > b.x - r && c.x < b.x + W + r && c.y > b.y - r && c.y < b.y + H + r; };

test('by every pocket, in portrait and landscape: all of it on the cloth, clear of the hole', () => {
  for (const v of VIEWS) HOLES.forEach(([x, y, rad], k) => {
    const b = payBox(v, k, W, H, []), p = toScreen(v, 0, 0), q = toScreen(v, P.L, P.W), c = toScreen(v, x, y), at = `${v.land} ${k} ${JSON.stringify(b)}`;
    assert(b.x >= Math.min(p.x, q.x) && b.x + W <= Math.max(p.x, q.x) && b.y >= Math.min(p.y, q.y) && b.y + H <= Math.max(p.y, q.y), at);
    const dx = Math.max(b.x - c.x, 0, c.x - b.x - W), dy = Math.max(b.y - c.y, 0, c.y - b.y - H);
    assert(Math.hypot(dx, dy) >= rad * v.s && Math.hypot(dx, dy) < 3 * rad * v.s, `${at}: ${Math.hypot(dx, dy)}`);
  });
});
test('balls where it would go: it moves until no ball is under it, and stays on the cloth', () => {
  for (const v of VIEWS) HOLES.forEach((_, k) => {
    const B = [], p = toScreen(v, 0, 0), q = toScreen(v, P.L, P.W);
    for (let n = 0; n < 4; n++) {
      const b = payBox(v, k, W, H, B);
      assert(!B.some(o => over(v, b, [o.x, o.y])), `${v.land} ${k}: under ball ${n}`);
      assert(b.y >= Math.min(p.y, q.y) && b.y + H <= Math.max(p.y, q.y) && b.x >= Math.min(p.x, q.x) && b.x + W <= Math.max(p.x, q.x), `${v.land} ${k}: off the cloth`);
      B.push({ ...toTable(v, b.x + W / 3, b.y + H / 2), on: true });
    }
    assert.deepStrictEqual(payBox(v, k, W, H, B.map(b => ({ ...b, on: false }))), payBox(v, k, W, H, []), 'a ball that is down is in no way');
  });
});

test('the stick as the turn begins: the words go beside it, by every pocket and at every aim', () => {
  for (const v of VIEWS) HOLES.forEach(([x, y], k) => { for (let a = 0; a < 24; a++) {
    const c = [Math.min(P.L - 0.1, Math.max(0.1, x)), Math.min(P.W - 0.1, Math.max(0.1, y))], aim = a * Math.PI / 12, b = payBox(v, k, W, H, stickOn(...c, aim));
    for (let d = P.R; d < 1.3; d += 0.005) { const s = toScreen(v, c[0] - d * Math.cos(aim), c[1] - d * Math.sin(aim)); assert(!(s.x > b.x && s.x < b.x + W && s.y > b.y && s.y < b.y + H), `${v.land} ${k} ${a}`); }
  } });
});

test('the arc of a marked ball goes where no ball covers it', () => {
  const c = { x: 50, y: 50 }, at = (...on) => sides(c, [c, ...on.map(([x, y]) => ({ x: 50 + 10 * x, y: 50 + 10 * y }))], 10); // places in ball radii from the ball
  assert.deepEqual(at(), [50], 'below');
  assert.deepEqual([at([0, 2]), at([1.4, 1.43])], [[230], [230]], 'a ball that touches it from below, straight or aslant: above');
  assert.deepEqual([at([2, 0]), at([0, -2])], [[50], [50]], 'one at its side or above it: below');
  assert.deepEqual([at([0, 2], [0, -2]), at([0, 2], [0, -2], [-2, 0])], [[140], [320]], 'between two: left, then right');
  assert.deepEqual(at([0, 2], [0, -2], [-2, 0], [2, 0]), [50, 230], 'no free side: below and above');
});
