// The 8 hangs in the top left jaws; a firm careless stroke makes it and the cue ball runs one or two rails into another pocket, over a band of aims. node story-thats-good.mjs [seed] [secs]
import { start, go, pot, dist, r4, HOLES, R } from './chained.mjs';
const { U, rnd, late } = start(), out = []; const N = [0, 0];
const ok = (r) => r.first === 8 && r.pots.length === 2 && r.pots[0].ball === 8 && r.pots[0].pocket === 3 && r.pots[1].ball === 0 && r.pots[1].pocket !== 3 && r.pots[1].railsBefore >= 1 && r.pots[1].railsBefore <= 3;
while (!late()) {
  const o = [U(2.13, 2.2), U(1.03, 1.1)].map(r4); if (dist(o, HOLES[3]) > 0.115 || o[0] > 2.2066 || o[1] > 1.089) continue;
  const c = [U(0.5, 1.2), U(0.15, 0.95)].map(r4), p = pot(c, o, 3); if (p.cut > 50) continue;
  for (const power of [0.6, 0.7, 0.8]) for (const b of [0, 0.15]) for (let da = -3; da <= 3; da += 0.75) {
    const s = { aim: r4(p.aim + da), power, tip: [0, b] }, r = go({ 0: c, 8: o }, s); N[0]++; if (!ok(r)) continue; N[1]++;
    const dt = r.pots[1].t - r.pots[0].t; if (dt < 1.5 || dt > 6) continue;
    let n = 0; for (const d of [-0.4, -0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3, 0.4]) for (const q of [0.97, 1, 1.03]) { const x = go({ 0: c, 8: o }, { ...s, aim: s.aim + d, power: power * q }); n += ok(x) && x.pots[1].pocket === r.pots[1].pocket; }
    if (n < 8) continue;
    out.push({ n, k: r.pots[1].pocket, rails: r.pots[1].railsBefore, t8: r.pots[0].t, dt: r4(dt), cut: r4(p.cut), at: r.cueRailAt.map((v) => v.map((z) => +z.toFixed(2))), balls: { 0: c, 8: o }, s }); } }
out.sort((a, b) => b.n - a.n); for (const x of out.slice(0, 12)) console.log(JSON.stringify(x)); console.error(N, out.length);
