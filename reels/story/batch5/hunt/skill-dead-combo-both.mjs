// skill-dead-combo, fair on both sides: the touching pair drops with the aim half a degree off EITHER way, the pair with a 2 inch gap misses either way, and dead straight both drop. Cue ball on the line of each pair. node skill-dead-combo-both.mjs [seed] [secs]
import { go, rng, r4, D, R } from './kit_b.mjs';
const [seed = '1', secs = '50'] = process.argv.slice(2), U = rng(seed), T0 = Date.now(), G = 0.0508, W2 = 0.5588, C = [0, 0, 0, 0];
const REST = { 8: [0.7636, 0.1309], 9: [0.1617, 0.7272], 13: [0.5242, 0.2414], 14: [0.3922, 0.0902] };
const back = (c, f, g) => { const a = Math.atan2(f[1] - c[1], f[0] - c[0]); return [f[0] - (2 * R + g) * Math.cos(a), f[1] - (2 * R + g) * Math.sin(a)].map(r4); }, ang = (c, b) => Math.atan2(b[1] - c[1], b[0] - c[0]) / D;
while (Date.now() - T0 < secs * 1000) {
  const c = [r4(U(0.62, 0.95)), W2], x = U(1.42, 1.72), y = U(0.25, 0.36), p = [0.35, 0.4, 0.45, 0.5][U(0, 4) | 0]; let L = null, Q = null; C[0]++;
  const drop = (B, a, id) => { const r = go(B, a, p); return !r.scratch && r.pots.length === 1 && r.pots[0].ball === id && r; }, miss = (B, a, id) => { const r = go(B, a, p); return !r.scratch && !r.pots.length && r.bbs.some((q) => q.includes(id)); };
  for (let j = -6; j <= 6 && !L; j++) { const f = [r4(x), r4(2 * W2 - y + j * 0.003)], b = back(c, f, 0.0001), B = { ...REST, 0: c, 4: f, 6: b }, a = ang(c, b); if ([0, 0.5, -0.5, 0.25, -0.25, 0.6, -0.6].every((e) => drop(B, a + e, 4))) L = { f, b, a }; }
  if (!L) continue; C[1]++;
  for (let j = -6; j <= 6 && !Q; j++) { const f = [r4(x), r4(y + j * 0.003)], b = back(c, f, G), B = { ...REST, 0: c, 5: f, 2: b }, a = ang(c, b); if (drop(B, a, 5) && [0.5, -0.5, 0.42, -0.42, 0.6, -0.6].every((e) => miss(B, a + e, 5))) Q = { f, b, a }; }
  if (!Q) continue; C[2]++;
  const B = { ...REST, 0: c, 2: Q.b, 4: L.f, 5: Q.f, 6: L.b }, lo = [-0.5, 0.5].map((e) => go(B, L.a + e, p)), hi = [-0.5, 0.5].map((e) => go(B, Q.a + e, p)); if (!lo.every((r) => !r.scratch && r.pots.length === 1 && r.pots[0].ball === 4) || !hi.every((r) => !r.scratch && !r.pots.length) || !go(B, Q.a, p).pots.some((q) => q.ball === 5)) continue; C[3]++;
  const both = [0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4].filter((e) => [e, -e].every((z) => go(B, Q.a + z, p).pots.length)).at(-1) ?? 0;
  console.log(JSON.stringify({ balls: B, p, aL: r4(L.a), aR: r4(Q.a), ok2: both, rail5: hi.map((r) => r.rails.find((q) => q[0] === 5)), pot4: lo.map((r) => r.pots[0].t), hit: hi[0].hitT, end: lo.map((r) => r.end[0]) }));
}
console.error(C);
