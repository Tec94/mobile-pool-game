// The 7 frozen on the left rail: rail first (no spin) kicks it off the rail and it misses; ball and rail together (the plain cut aim) runs it down the rail and in. node skill-rail-ball.mjs [seed] [want] [secs]
import { D, HOLES, R, L, W, go, pot, rng, r4, dress } from './kit_b.mjs';
const [seed = '1', want = '3', secs = '50'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(), C = [0, 0, 0, 0, 0]; let n = 0;
while (n < +want && Date.now() - t0 < secs * 1000) {
  const o = [U(0.72, 0.95), W - R].map(r4), cut = U(20, 35), d = U(0.5, 0.75), g = [o[0] + 2 * R, W - R], c = [g[0] + d * Math.cos(cut * D), g[1] - d * Math.sin(cut * D)].map(r4); C[0]++;
  const b = { 0: c, 7: o }, a0 = Math.atan2(g[1] - c[1], g[0] - c[0]) / D; const p = [0.4, 0.5][U(0, 2) | 0], ok = (r) => r.pots.length === 1 && r.pots[0].ball === 7 && r.pots[0].k === 2 && !r.scratch, rf = (r) => { const q = r.rails.find((v) => !v[0]); return q && q[3] < r.hitT && Math.abs(q[1] - g[0]) * 100; };
  const good = []; for (let x = -0.5; x <= 0.5; x += 0.05) if (ok(go(b, a0 + x, p))) good.push(a0 + x); if (good.length < 5) continue; C[1]++; const A = good[good.length >> 1];
  // the other way: it leans towards the cue ball's side, touches the rail 1 to 3 cm early
  let bad; for (let x = -3; x <= 3; x += 0.1) { const r = go(b, a0 + x, p, [0, 0], 10), e = rf(r); if (r.first === 7 && !r.pots.length && e > 1.2 && e < 4.5) { const off = Math.max(...r.paths[7].map((q) => W - R - q[2])); if (off > 0.15 && (!bad || Math.abs(e - 2.5) < Math.abs(bad.e - 2.5))) bad = { aim: a0 + x, e, off, r }; } } if (!bad) continue; C[2]++;
  const r = go(b, A, p, [0, 0], 10), P = [...r.paths[0], ...r.paths[7], ...bad.r.paths[0], ...bad.r.paths[7]];
  for (let i = 0; i < 20; i++) { const two = dress(U, b, P, [3], [[110, 330, 600, 560]], 0.1); if (!two) continue; const z = pot({ 0: r.end[0], 3: two[3] }, 3, { powers: [0.4], off: 0.3 }); if (!z || z.cut > 25) continue; C[3]++; const zp = go({ 0: r.end[0], 3: two[3] }, z.aim, z.power, [0, 0], 10);
    const B = dress(U, two, [...P, ...zp.paths[0], ...zp.paths[3]], [1, 8, 10, 13, 15], [[110, 330, 600, 560]], 0.09); if (!B) continue; const q = go(B, A, p), v = go(B, bad.aim, p); if (!ok(q) || v.pots.length) continue;
    n++; console.log(JSON.stringify({ balls: B, good: +A.toFixed(3), bad: +bad.aim.toFixed(3), p, early_cm: +bad.e.toFixed(1), off: r4(bad.off), win: good.length, hit: [q.hitT, v.hitT], potT: q.pots[0].t, t: [q.t, v.t], end: [q.end[0], v.end[0]], bad7: v.end[7], cut: +cut.toFixed(0), next: { aim: z.aim, p: z.power, k: z.k, cut: +z.cut.toFixed(0) } })); break; }
}
console.error(C);
