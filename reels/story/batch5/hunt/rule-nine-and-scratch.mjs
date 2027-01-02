// The 9 is cut into a corner, the cue ball goes one rail and drops in a side pocket. node rule-nine-and-scratch.mjs [seed] [secs]
import { start, go, only, sure, pot, dist, r4, HOLES, R } from './chained.mjs';
const { U, rnd, late } = start(), out = [];
const ok = (r, k) => r.first === 9 && r.pots.length === 2 && r.pots[0].ball === 9 && r.pots[0].pocket === k && r.pots[0].railsBefore === 0 && r.pots[1].ball === 0 && r.pots[1].pocket !== k && r.pots[1].railsBefore >= 1 && r.pots[1].railsBefore < 3;
while (!late()) {
  const k = [1, 3][rnd() * 2 | 0], o = [U(1.1, 1.95), U(0.15, 0.97)].map(r4), c = [U(0.3, 1.5), U(0.15, 0.95)].map(r4), p = pot(c, o, k), l = dist(c, o); if (p.cut < 15 || p.cut > 50 || p.d < 0.3 || p.d > 0.9 || l < 0.35 || l > 0.95) continue;
  for (const power of [0.45, 0.55, 0.65]) for (const b of [0, 0.2]) {
    const s = { aim: p.aim, power, tip: [0, b] }, bb = { 0: c, 9: o }, r = go(bb, s); if (!ok(r, k)) continue; const dt = r.pots[1].t - r.pots[0].t; if (dt < 0.6 || dt > 3.5) continue;
    out.push({ n: sure(bb, s, (x) => ok(x, k), 0.3), k: [k, r.pots[1].pocket], rails: r.pots[1].railsBefore, t9: r.pots[0].t, dt: r4(dt), cut: r4(p.cut), at: r.cueRailAt.map((v) => v.map((z) => +z.toFixed(2))), balls: bb, s }); } }
out.sort((a, b) => b.n - a.n); for (const x of out.slice(0, 12)) console.log(JSON.stringify(x)); console.error(out.length);
