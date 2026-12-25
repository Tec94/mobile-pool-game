// Maker reel 3's bank: one aim and speed. No spin drops in a top corner; full left and full right both miss, and all three leave the long cushion itself,
// clear of the side pocket and the corners, 4 cm or more apart; one comes back short of the pocket, the other long. flip: right is the short one, so mirror y to say left. node reels/story/maker/bank3.mjs [seed]
import { run, table, shotOf } from '../../tools/sweep.mjs'; const SA = await import('../../../src/ai/shot-ai.ts');
const rnd = SA.rng(+(process.argv[2] ?? 1)), U = (a, b) => a + rnd() * (b - a), r4 = (v) => +v.toFixed(4), D = 180 / Math.PI, t0 = Date.now(); let best = null, n = 0;
const play = (sp, dt = 0) => { const t = table(sp); return run(t.B, t.ids, shotOf(sp), undefined, dt); };
while (Date.now() - t0 < 55e3) { n++;
  const o = [r4(U(0.4, 1.8)), r4(U(0.4, 0.75))], g = U(30, 85), gap = U(0.22, 0.35), c = [r4(o[0] - gap * Math.cos(g / D)), r4(o[1] - gap * Math.sin(g / D))]; if (c[0] < 0.3 || c[1] < 0.12) continue;
  const sp = (a, off = 0) => ({ balls: { 0: c, 1: o }, aim: r4(aim + off), speed, tip: [a, 0] }), aim = r4(g + U(-10, 10)), speed = r4(U(2, 2.8)), p = play(sp(0));
  if (p.scratch || p.pots.length !== 1 || p.pots[0].ball !== 1 || ![1].includes(p.pots[0].pocket) || p.pots[0].t > 3.2 || !play(sp(0, 0.12)).pots.length || !play(sp(0, -0.12)).pots.length) continue;
  const see = (a) => { const q = play(sp(a), 0.01), w = q.paths[1], j = w.findIndex((v, i) => i && v[2] > 1.05 && w[i + 1] && w[i + 1][2] < v[2]), k = w.findIndex((v, i) => i > j && (v[1] > 2.19 || v[2] < 0.045)); return { pot: q.pots.length > 0, x: j < 0 ? null : w[j][1], end: k < 0 ? w.at(-1) : w[k] }; }, z = see(0), l = see(-0.33), r = see(0.33);
  if ([z, l, r].some((v) => v.x === null || Math.abs(v.x - 1.1176) < 0.13 || v.x < 0.2 || v.x > 2.0) || l.pot || r.pot) continue; const short = (v) => v.end[2] < 0.05 && v.end[1] < 2.12, long = (v) => v.end[1] > 2.18 && v.end[2] > 0.09, flip = short(r) && long(l); if (!flip && !(short(l) && long(r))) continue; const d = Math.min(Math.abs(z.x - l.x), Math.abs(z.x - r.x)); if ((l.x - z.x) * (r.x - z.x) > 0 || d < 0.04) continue;
  const k = d + 0.3 * Math.min(Math.hypot(l.end[1] - 2.2352, l.end[2]), Math.hypot(r.end[1] - 2.2352, r.end[2])); if (!best || k > best.k) best = { k: r4(k), flip, ...sp(0), rail: [l.x, z.x, r.x].map(r4), ends: [l.end, r.end].map((e) => e.slice(1).map(r4)) }; }
console.log(n, JSON.stringify(best));
