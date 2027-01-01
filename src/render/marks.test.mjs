import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sides } from './marks.ts';

test('the arc of a marked ball goes where no ball covers it', () => {
  const c = { x: 50, y: 50 }, at = (...on) => sides(c, [c, ...on.map(([x, y]) => ({ x: 50 + 10 * x, y: 50 + 10 * y }))], 10); // places in ball radii from the ball
  assert.deepEqual(at(), [50], 'below');
  assert.deepEqual([at([0, 2]), at([1.4, 1.43])], [[230], [230]], 'a ball that touches it from below, straight or aslant: above');
  assert.deepEqual([at([2, 0]), at([0, -2])], [[50], [50]], 'one at its side or above it: below');
  assert.deepEqual([at([0, 2], [0, -2]), at([0, 2], [0, -2], [-2, 0])], [[140], [320]], 'between two: left, then right');
  assert.deepEqual(at([0, 2], [0, -2], [-2, 0], [2, 0]), [50, 230], 'no free side: below and above');
});
