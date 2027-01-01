// The 3 drops in the top right and a sliding white leaves square to it, into the left side; the same aim with top bends clear and leaves a pot on the 5. node skill-scratch-map.mjs [seed] [want] [secs]
import { D, HOLES, R, go, pot, rng, r4, ghostAng, dress } from './kit_b.mjs';
const [seed = '1', want = '4', secs = '50'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(), h = HOLES[1], s = HOLES[5]; let n = 0; const C = [0, 0, 0, 0];
const seg = (P, q) => Math.min(...P.map((p) => Math.hypot(p[1] - q[0], p[2] - q[1])));
while (n < +want && Date.now() - t0 < secs * 1000) {
  const o = [U(0.8, 1.05), U(0.12, 0.45)], u = Math.atan2(h[1] - o[1], h[0] - o[0]), cut = U(25, 42) * D, d = U(0.28, 0.55), g = [o[0] - 2 * R * Math.cos(u), o[1] - 2 * R * Math.sin(u)], sq = Math.atan2(s[1] - g[1], s[0] - g[0]) - u;
  if (Math.abs(sq / D - 90) > 3) continue; const c = [g[0] - d * Math.cos(u + cut), g[1] - d * Math.sin(u + cut)]; if (c[0] < 0.15 || c[1] < 0.06) continue;
  const b = { 0: c.map(r4), 3: o.map(r4) }, a0 = ghostAng(c, o, 1) / D;
  for (const p of [0.75, 0.6]) for (let da = -0.6; da <= 0.8; da += 0.15) for (const tp of [0, -0.05, -0.1]) {
    const f = (x, tip, q = p) => go(b, a0 + da + x, q, [0, tip], 10), is = (r) => r.pots.length === 2 && r.pots.some((v) => v.ball === 3 && v.k === 1) && r.pots.some((v) => !v.ball && v.k === 5) && r.rails.filter((v) => !v[0]).length === 0;
    C[0]++; const r = f(0, tp); if (!is(r) || Math.abs(r.slip[1]) > 0.09 || Math.abs(r.at[0] - (o[1] - r.at[1]) * (s[1] - r.at[1]) / (o[0] - r.at[0]) - s[0]) > 0.045) continue; C[1]++; if (!is(f(0.12, tp)) || !is(f(-0.12, tp))) continue; C[2]++;
    for (const top of [0.2, 0.26, 0.3]) {
      const q = f(0, top), good = (q) => q.pots.length === 1 && q.pots[0].ball === 3; if (!good(q) || !good(f(0.15, top)) || !good(f(-0.15, top))) continue; const gap = seg(q.paths[0], s); if (gap < 0.2) continue; C[3]++;
      const P = [r, q].flatMap((v) => [...v.paths[0], ...v.paths[3]]), BOX = [[110, 330, 540, 640], [150, 1320, 700, 1480]];
      for (let i = 0; i < 20; i++) {
        const five = dress(U, b, P, [5], BOX, 0.1); if (!five) continue; const z = pot({ 0: q.end[0], 5: five[5] }, 5, { powers: [0.4, 0.5], off: 0.4 }); if (!z || z.cut > 28 || z.t > 4.5) continue;
        const zp = go({ 0: q.end[0], 5: five[5] }, z.aim, z.power, [0, 0], 10), B = dress(U, five, [...P, ...zp.paths[0], ...zp.paths[5]], [7, 8, 9, 12, 15], BOX); if (!B) continue;
        const r2 = go(B, a0 + da, p, [0, tp]), q2 = go(B, a0 + da, p, [0, top]), { 3: _, ...E } = { ...B, 0: q2.end[0] ?? [0, 0] }, z2 = go(E, z.aim, z.power); if (!is(r2) || !good(q2) || z2.scratch || z2.pots.length !== 1) continue;
        n++; console.log(JSON.stringify({ balls: B, aim: +(a0 + da).toFixed(3), p, tp, top, slip: +r.slip[1].toFixed(2), cut: +(cut / D).toFixed(0), gap: +gap.toFixed(2), hit: r.at.map(r4), scrT: r.pots.map((v) => [v.ball, v.t]), end: q2.end[0], t: q.t, next: { aim: z.aim, p: z.power, k: z.k, cut: z.cut, t: z2.t, end: z2.end[0] } })); da = 9; break;
      }
      break;
    }
  }
}
console.error(C);
