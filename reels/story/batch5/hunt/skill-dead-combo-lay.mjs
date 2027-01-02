// One table for skill-dead-combo: two pairs, mirror images, each in line with a far corner, the cue ball on the middle line. Left: 6 touches 4. Right: 2 is half an inch short of the 5. The same hit, way off line, drops the 4 and never moves the 5. node skill-dead-combo-lay.mjs [seed] [secs]
import { go, rng, r4, D, HOLES, R, W, dress } from './kit_b.mjs';
const [seed = '1', secs = '50'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(), h = HOLES[3], C = [0, 0, 0, 0]; const V = (a) => [Math.cos(a * D), Math.sin(a * D)], add = (p, v, s) => [r4(p[0] + v[0] * s), r4(p[1] + v[1] * s)], mir = (p) => [p[0], r4(W - p[1])];
const one = (r) => r.first === 6 && !r.scratch && r.pots.length === 1 && r.pots[0].ball === 4 && r.pots[0].k === 3, none = (r) => r.first === 2 && !r.scratch && !r.pots.length && !r.bbs.some((q) => q[0] === 5 || q[1] === 5);
while (Date.now() - t0 < secs * 1000) {
  const t = U(36, 54), u = V(t), d = U(0.28, 0.42), f = add(h, u, -d), b = add(f, u, -2 * R - 0.0001), g6 = add(f, u, -2 * R - 0.0127), c = [r4(U(0.9, 1.6)), r4(W / 2)], B = { 0: c, 4: f, 6: b, 5: mir(f), 2: mir(g6) }; C[0]++;
  const w = U(56, 66) * (U(0, 1) < 0.5 ? 1 : -1), aim = (o, s) => { const q = add(o, s > 0 ? V(t + w) : V(-t - w), -2 * R); return r4(Math.atan2(q[1] - c[1], q[0] - c[0]) / D); }, a = aim(b, 1), a2 = aim(mir(g6), -1);
  for (const p of [0.35, 0.45]) {
    if (!one(go(B, a, p)) || !none(go(B, a2, p))) continue; C[1]++;
    if (![-0.1, 0, 0.1].every((x) => [0.92, 1, 1.08].every((q) => one(go(B, a + x, p * q)) && none(go(B, a2 + x, p * q))))) continue; C[2]++;
    const r1 = go(B, a, p, [0, 0], 10), r2 = go(B, a2, p, [0, 0], 10); if (!r2.rails.some((q) => q[3] > r2.hitT)) continue;
    const all = dress(U, B, [r1, r2].flatMap((x) => Object.values(x.paths).flat()), [8, 9, 11, 14, 13], [[90, 760, 800, 1060]], 0.09); if (!all) continue; C[3]++;
    console.log(JSON.stringify({ t: +t.toFixed(1), d: +d.toFixed(2), w: +w.toFixed(0), p, a, a2, B: all, ends: [go(all, a, p).end, go(all, a2, p).end], T: [r1.t, r2.t], hit: [r1.hitT, r2.hitT], pot: r1.pots[0].t, near0: Math.min(...[r1, r2].flatMap((r) => HOLES.map((k) => Math.min(...r.paths[0].map((q) => Math.hypot(q[1] - k[0], q[2] - k[1])))))) })); break;
  }
}
console.error(C);
