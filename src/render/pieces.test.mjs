// Run: npm test. The chevrons on a gate and a ramp point the way the level layer lets a ball through (workshop/level.ts).
import assert from 'node:assert';
import test from 'node:test';
import { forAll } from '../forall.mjs';
import { GRID } from '../rules/rules.ts';
import { freeTable } from '../workshop/format.ts';
import { lay, stepX } from '../workshop/level.ts';
import { chevrons } from './pieces.ts';

test('a ball goes through a gate, and jumps off a ramp, the way the chevrons point, and not the other way', () => forAll(100, d => {
  const a = d.real(0, 2 * Math.PI), at = [-1, 1].map(s => [Math.round(11000 + s * 1500 * Math.cos(a)), Math.round(5500 + s * 1500 * Math.sin(a))]), all = chevrons({ at });
  assert.strictEqual(all.length, 3); // 300 mm
  for (const [p, tip, q] of all) { const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; assert(Math.abs(Math.hypot(p[0] - tip[0], p[1] - tip[1]) - Math.hypot(q[0] - tip[0], q[1] - tip[1])) < 1e-9, 'even arms');
    assert(Math.hypot(mx - 11000 * GRID, my - 5500 * GRID) < 0.15, 'on the line'); }
  const [p, tip, q] = all[1], dx = tip[0] - (p[0] + q[0]) / 2, dy = tip[1] - (p[1] + q[1]) / 2, l = Math.hypot(dx, dy);
  const run = (k, way) => { // from 10 cm before the middle of the line
    const T = lay({ ...freeTable([[0, Math.round(11000 - way * 1000 * dx / l), Math.round(5500 - way * 1000 * dy / l)]]), pieces: [{ k, at }] }), b = T.B[0], ev = [];
    b.vx = way * 2 * dx / l; b.vy = way * 2 * dy / l; for (let i = 0; i < 150; i++) stepX(T, ev);
    return { through: way * ((b.x - 11000 * GRID) * dx + (b.y - 5500 * GRID) * dy) > 0, ramp: ev.some(e => e.t === 'ramp') };
  };
  assert(run('gate', 1).through); assert(!run('gate', -1).through); assert(run('ramp', 1).ramp); assert(!run('ramp', -1).ramp);
}));
