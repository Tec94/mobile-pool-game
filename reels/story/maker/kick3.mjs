// Maker reel 3's shot: a kick off the left rail. No side pots the 1 in the top right corner; the same aim with left or right side misses it.
// All three whites meet the rail within a few mm, so the split starts at the rail. node reels/story/maker/kick3.mjs [seed]
import { run, table, shotOf } from '../../tools/sweep.mjs'; const SA = await import('../../../src/ai/shot-ai.ts');
const rnd = SA.rng(+(process.argv[2] ?? 1)), U = (a, b) => a + rnd() * (b - a), t0 = Date.now(), r4 = (v) => +v.toFixed(4), H = [2.2352, 0]; let best = null, n = 0;
const play = (sp) => { const t = table(sp); return run(t.B, t.ids, shotOf(sp), undefined, 0.01); };
const rail = (p) => p.findIndex((v, i) => i && p[i + 1] && v[2] > 1.0 && p[i + 1][2] < v[2]), at = (p, x) => { const i = p.findIndex((v, k) => k > rail(p) && v[1] >= x); return i < 0 ? null : p[i][2]; };
while (Date.now() - t0 < 50e3) { n++;
  const c = [r4(U(0.45, 1.0)), r4(U(0.2, 0.6))], w = U(100, 170) / 57.2958, d = U(0.1, 0.3), o = [r4(H[0] + d * Math.cos(w)), r4(H[1] + d * Math.sin(w))]; if (o[1] < 0.06 || o[0] > 2.17) continue;
  const X = U(1.1, 1.6), aim = r4(Math.atan2(1.089 - c[1], X - c[0]) * 57.2958), power = r4(U(0.35, 0.6)), S = (s) => ({ balls: { 0: c, 1: o }, aim, power, tip: [s, 0] }), q = play(S(0));
  if (q.scratch || q.pots.length !== 1 || q.pots[0].ball !== 1 || q.pots[0].pocket !== 1 || q.cueRails < 1) continue;
  const a = play(S(-0.33)), b = play(S(0.33)); if (a.pots.length || b.pots.length || a.scratch || b.scratch) continue;
  const P = [a, q, b].map((r) => r.paths[0]), k = P.map(rail); if (k.some((v) => v < 2)) continue; const xs = P.map((p, i) => p[k[i]][1]), into = Math.max(...xs) - Math.min(...xs), ys = P.map((p) => at(p, Math.max(...xs) + 0.35)); if (ys.some((v) => v == null)) continue;
  const l = ys[0] - ys[1], r = ys[1] - ys[2], split = Math.min(Math.abs(l), Math.abs(r)); if (l * r <= 0 || into > 0.06) continue; const k2 = split - into;
  if (!best || k2 > best.k2) best = { k2: r4(k2), into: r4(into), left: r4(l), right: r4(r), xs: xs.map(r4), pot: r4(q.pots[0].t), railT: r4(P[1][k[1]][0]), spec: S(0) }; }
console.log(n, JSON.stringify(best));
