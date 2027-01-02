// quiz-cut-or-kiss again. You are stripes, last one the 10. His 3 stands half in its road to the top left corner, so no clean cut drops it at any speed; glanced off his 6 it goes round the 3 and in, with room. No other pocket for the 10. node quiz-kiss-blocked.mjs [seed] [secs]
import { go, rng, dist, r4, ghost, open, HOLES, R, L, W, D } from './quizkit.mjs';
const [seed = '1', secs = '50'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(), C = [0, 0, 0, 0, 0], k = HOLES.findIndex((h) => h[0] > L - 0.1 && h[1] > W - 0.1), h = HOLES[k], df = (x) => ((x + 540) % 360 + 360) % 360 - 180;
const rot = (v, a) => [v[0] * Math.cos(a * D) - v[1] * Math.sin(a * D), v[0] * Math.sin(a * D) + v[1] * Math.cos(a * D)], inn = (p, m = 0.06) => p[0] > m && p[0] < L - m && p[1] > m && p[1] < W - m;
while (Date.now() - t0 < secs * 1000) {
  const th = U(195, 255), q0 = U(0.35, 0.8), o = [h[0] + q0 * Math.cos(th * D), h[1] + q0 * Math.sin(th * D)], e = [(h[0] - o[0]) / q0, (h[1] - o[1]) / q0]; if (!inn(o, 0.1)) continue;
  const sg = U(0, 1) < 0.5 ? 1 : -1, be = sg * U(9, 28), r = q0 * U(0.25, 0.65), v = rot(e, be), q = [o[0] + v[0] * r, o[1] + v[1] * r], dq = dist(q, h), w = [(h[0] - q[0]) / dq, (h[1] - q[1]) / dq]; let n = [-w[1], w[0]]; if (n[0] * v[0] + n[1] * v[1] < 0) n = [-n[0], -n[1]];
  const six = [q[0] + 2 * R * n[0], q[1] + 2 * R * n[1]], f = U(0.35, 0.85), side = [-e[1] * sg, e[0] * sg], m = U(0.004, 0.035), three = [o[0] + e[0] * q0 * f - side[0] * m, o[1] + e[1] * q0 * f - side[1] * m]; if (!inn(six, 0.03) || !inn(three, 0.03) || dist(six, three) < 2.3 * R || dist(three, h) < 0.12 || dist(three, o) < 0.1 || dist(six, o) < 0.1) continue;
  // the cue ball: an ordinary cut for the kiss line, and for the straight one
  const cl = U(-50, 50), cd = U(0.3, 0.8), bk = rot(v, 180 + cl), c = [o[0] + bk[0] * cd, o[1] + bk[1] * cd]; if (!inn(c, 0.08)) continue; C[0]++;
  const b = r4({ 0: c, 3: three, 6: six, 10: o }), g = ghost(b[0], b[10], k); if (g.cut > 62 || !open(b, b[0], g.g, [0, 10]) || !open(b, b[0], b[10], [0, 10], 2.3 * R)) continue;
  if (HOLES.some((_, j) => { if (j === k) return false; const x = ghost(b[0], b[10], j); return x.cut < 72 && open(b, b[10], HOLES[j], [0, 10], 1.9 * R) && open(b, b[0], x.g, [0, 10], 1.9 * R); })) continue; C[1]++;
  const sixM = (z) => dist(z.final[6] ?? [9, 9], b[6]) > 0.004, in_ = (z) => z.first === 10 && !z.scratch && z.pots.length === 1 && z.pots[0].ball === 10 && z.pots[0].pocket === k, G = ghost(b[0], b[10], k, [b[10][0] + v[0], b[10][1] + v[1]]).a;
  let best = null; for (const p of [0.35]) { let run = 0; for (let a = G - 2.4; a <= G + 2.4; a += 0.15) { const z = go(b, a, p); run = in_(z) && sixM(z) ? run + 1 : 0; if (run && (!best || run > best.run)) best = { a: +(a - 0.075 * (run - 1)).toFixed(3), p, run }; } } if (!best || best.run < 7) continue; C[2]++;
  const z = go(b, best.a, best.p, [0, 0], 0.02), dM = Math.min(...z.paths[0].map((s) => Math.min(...HOLES.map((x) => dist(x, [s[1], s[2]]))))); if (!in_(z) || dM < 0.17) continue;
  let clean = 0, any = 0; for (const p of [0.25, 0.35, 0.5, 0.7]) for (let a = g.a - 2; a <= g.a + 2; a += 0.1) { const y = go(b, a, p); if (in_(y)) { any++; if (!sixM(y)) clean++; } } if (clean > 1) continue; C[3]++;
  const y = go(b, g.a, 0.35, [0, 0], 0.02); if (y.scratch || y.pots.length) continue; C[4]++;
  console.log(JSON.stringify({ run: best.run, m: +m.toFixed(3), be: +be.toFixed(0), q0: +q0.toFixed(2), d6: +dist(b[6], b[10]).toFixed(2), cut: g.cut | 0, diff: +df(best.a - g.a).toFixed(1), clean, any, dM: +dM.toFixed(2), b, cutA: +g.a.toFixed(3), kiss: best, end: z.final[0], t: +z.t.toFixed(1), rails: z.cueRails, missEnd: y.final }));
}
console.error(C);
