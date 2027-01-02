// One table for skill-dead-combo: 6 and 4 touch, in line with the top left corner. Cue ball on the left edge of the 6 and on its right edge both drop the 4; with a finger's gap the same stroke misses. node skill-dead-combo-lay.mjs [seed] [secs]
import { go, rng, r4, D, HOLES, R, L, W, near, dress } from './kit_b.mjs';
const [seed = '1', secs = '50'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(), k = 3, h = HOLES[k], C = [0, 0, 0, 0]; const V = (a) => [Math.cos(a * D), Math.sin(a * D)], add = (p, v, s) => [r4(p[0] + v[0] * s), r4(p[1] + v[1] * s)], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const one = (r) => r.first === 6 && !r.scratch && r.pots.length === 1 && r.pots[0].ball === 4 && r.pots[0].k === k;
while (Date.now() - t0 < secs * 1000) {
  const t = U(36, 54), u = V(t), d = U(0.3, 0.42), f = add(h, u, -d), b = add(f, u, -2 * R - 0.0001), c = add(b, V(t + U(-28, 28)), -U(0.55, 0.95)); if (c[1] < 0.12 || c[1] > W - 0.12 || c[0] < 0.5) continue; C[0]++;
  const B = { 0: c, 4: f, 6: b }, aim = (w) => { const g = add(b, V(t + w), -2 * R); return r4(Math.atan2(g[1] - c[1], g[0] - c[0]) / D); }, sure = (a, p) => [-0.25, 0, 0.25].every((x) => [0.92, 1, 1.08].every((q) => one(go(B, a + x, p * q))));
  for (const p of [0.4, 0.5]) {
    const w1 = U(36, 56), w2 = -U(36, 56), a1 = aim(w1), a2 = aim(w2); if (!one(go(B, a1, p)) || !one(go(B, a2, p))) continue; C[1]++; if (!sure(a1, p) || !sure(a2, p)) continue; C[2]++;
    const gapd = 0.014, G = { ...B, 6: add(b, u, -gapd) };
    for (const [nm, a, a0] of [['L', a1, a2], ['R', a2, a1]]) { const r = go(G, a, p, [0, 0], 10); if (r.first !== 6 || r.scratch || r.pots.length) continue; const miss = Math.min(...(r.paths[4] || [[0, 0, 0]]).map((q) => dist([q[1], q[2]], h))); if (miss < 0.13) continue; C[3]++;
      const P = [go(B, a1, p, [0, 0], 10), go(B, a2, p, [0, 0], 10), r].flatMap((x) => Object.values(x.paths).flat());
      const all = dress(U, B, P, [8, 2, 9, 11, 14, 13], [[150, 1040, 740, 1330]], 0.09); if (!all) continue;
      console.log(JSON.stringify({ t: +t.toFixed(1), d: +d.toFixed(2), p, w1: w1 | 0, w2: w2 | 0, a1, a2, gap: nm, miss: +miss.toFixed(3), B: all, six: G[6], ends: [go(all, a1, p).end[0], go(all, a2, p).end[0]], T: [go(all, a1, p).t, go(all, a2, p).t] })); break; }
  }
}
console.error(C);
