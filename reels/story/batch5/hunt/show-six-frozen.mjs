// The six-one-stroke table with the 1-3 and 2-4 truly frozen (0.01 mm apart): spots, power and follow moved a little until all six drop in six pockets, and how sure. node show-six-frozen.mjs [seed] [secs]
import { HOUSE, D, R, sim } from '../../../tools/lib.mjs'; import { rng } from './kit_b.mjs';
const [seed = '1', secs = '50'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(), r6 = (v) => +v.toFixed(6), Y = 0.5588, d = 2 * R + 1e-5; let best = 0, n = 0;
const go = (B, s, da = 0, k = 1) => sim(B, { ang: da * D, speed: s.p * k * HOUSE.maxSpeed, a: 0, b: s.b, elev: 0 }), ok = (r) => !r.scratch && new Set(r.pots.map((q) => q.pocket)).size === 6;
while (Date.now() - t0 < secs * 1000) {
  n++; const x = 0.99865, h = 0.0494 + U(-0.006, 0.006), a = Math.atan2(0.02042, 0.05501) + U(-0.15, 0.15), x5 = 1.01231 + U(-0.012, 0.012), h5 = 0.13403 + U(-0.01, 0.01), s = { p: r6(U(0.72, 0.95)), b: r6(U(0, 0.25)) };
  const B = { 0: [0.39484, Y], 1: [x, r6(Y + h)], 2: [x, r6(Y - h)], 3: [r6(x + d * Math.cos(a)), r6(Y + h + d * Math.sin(a))], 4: [r6(x + d * Math.cos(a)), r6(Y - h - d * Math.sin(a))], 5: [r6(x5), r6(Y + h5)], 6: [r6(x5), r6(Y - h5)] };
  const r = go(B, s); if (!ok(r)) continue; let sure = 0; for (const da of [-0.1, -0.05, 0, 0.05, 0.1]) for (const k of [0.99, 0.995, 1, 1.005, 1.01]) sure += ok(go(B, s, da, k));
  if (sure <= best) continue; best = sure; console.log(JSON.stringify({ sure: sure + '/25', s, t: r.pots.map((q) => `${q.ball}>${q.pocket}@${q.t.toFixed(2)}`).join(' '), cue: r.final[0].map((v) => +v.toFixed(2)), rest: r.t, B }));
}
console.error(n);
