// Run: npm test. The look-ahead's quiet steps (quiet, coast) against step(), bit for bit: the AI and the aim guide run on
// them, the table on step(). Random tables, spins and speeds, close balls, balls on a cushion and shots into the jaws among them.
import assert from 'node:assert';
import { coast, HOLES, P, quiet, rack, simulate, step, strike } from './engine.ts';
let seed = 7; const rnd = () => ((seed = Math.imul(seed, 1664525) + 1013904223 | 0) >>> 0) / 4294967296, R = P.R;
const ball = (x, y) => ({ x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true }), bits = B => B.map(b => [b.x, b.y, b.vx + 0, b.vy + 0, b.wx + 0, b.wy + 0, b.wz + 0, b.on]);
const table = n => { const B = []; while (B.length <= n) { const b = ball(R + rnd() * (P.L - 2 * R), R + rnd() * (P.W - 2 * R)); if (B.every(o => Math.hypot(o.x - b.x, o.y - b.y) > 2 * R + 1e-6)) B.push(b); } return B; };
const cueOf = i => [undefined, { maxSpeed: 4.5, squirt: 0.087, tipLimit: 0.5, glide: 0.2 }][i % 7 === 0 ? 1 : 0];
let steps = 0, jumped = 0;
for (let i = 0; i < 400; i++) {
  const A = i % 50 === 0 ? [ball(P.L / 4, P.W / 2), ...rack(8).map(([, x, y]) => ball(x, y))] : table(1 + i % 9), at = [rnd() * P.L, rnd() * P.W];
  const H = HOLES[i % 6], ang = i % 4 ? rnd() * 6.283 : Math.atan2(H[1] - A[0].y, H[0] - A[0].x) + (rnd() - 0.5) * 0.12; // one in four at a pocket: through the jaws or off their points
  strike(A[0], { ang, speed: i % 50 === 0 ? 7 : 0.2 + rnd() * 4.3, a: rnd() - 0.5, b: rnd() - 0.5 }, cueOf(i));
  const C = A.map(b => ({ ...b })), w = { on: true, x: at[0], y: at[1], d2: 0, miss: 0, went: 0 }, both = i % 3 === 0, t = i % 2;
  for (let mv = true, wait = 0; mv;) {
    const free = --wait < 0 ? Math.min(quiet(C), 1 + Math.floor(rnd() * 900)) : 0;
    if (!free) { if (wait < 0) wait = i % 5; const ev = []; mv = step(C, ev); assert.equal(step(A), mv); steps++; }
    else {
      const m = coast(C, free, 0, t, w, both), n = Math.abs(m), ev = []; let d2 = Infinity, miss = 0, went = 0, still = 0;
      for (let k = 1; k <= n; k++) {
        mv = step(A, ev); went += A.filter(b => b.vx || b.vy).length;
        const b = A[0], v = Math.sqrt(b.vx * b.vx + b.vy * b.vy), dx = at[0] - b.x, dy = at[1] - b.y, d = dx * dx + dy * dy;
        if (v && d < d2) { d2 = d; miss = (b.vx * dy - b.vy * dx) / v; }
        still = !mv || (both && !(A[0].vx || A[0].vy || A[t].vx || A[t].vy)); assert(k === n || !still, `table ${i}: ran on past the rest`);
      }
      assert.deepStrictEqual(ev, [], `table ${i}: something happened in a quiet step`);
      assert.equal(m < 0, still, `table ${i}: the rest`); assert.equal(went, w.went); assert.deepStrictEqual([w.d2, d2 < Infinity ? w.miss : 0], [d2, miss], `table ${i}: closest approach`);
      steps += n; jumped += n; if (m < 0) mv = false;
    }
    assert.deepStrictEqual(bits(C), bits(A), `table ${i}, step ${steps}`);
  }
}
assert(jumped > 0.9 * steps, `only ${jumped} of ${steps} steps were quiet`);
console.log(`ok 1 the look-ahead's quiet steps give step()'s bits: ${jumped} of ${steps} steps`);
for (const cap of [1, 2, 137, 1000]) { const B = table(6), r = simulate(B, { ang: 1, speed: 3, a: 0.2, b: 0.1 }, undefined, cap), S = B.map(b => ({ ...b })); strike(S[0], { ang: 1, speed: 3, a: 0.2, b: 0.1 }); for (let k = 0; k < cap; k++) step(S); assert.deepStrictEqual(bits(r.balls), bits(S)); assert.equal(r.settled, false); assert.equal(r.steps, cap + 1); }
console.log('ok 2 simulate stops at its cap');
