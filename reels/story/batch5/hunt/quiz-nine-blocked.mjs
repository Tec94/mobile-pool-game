// quiz-nine-now again, with the 5 half in the 1's road to the 9: the 1 cannot reach the 9 (what is left is a three-ball fluke about 0.1 degree wide), the cue ball's own road off the 1 is open; then what the next player has. node quiz-nine-blocked.mjs [secs]
import { go, rng, dist, r4, HOLES, R, D } from './quizkit.mjs';
const secs = +(process.argv[2] || 50), U = rng(3), t0 = Date.now(), B0 = { 0: [0.8364, 0.6061], 1: [1.2772, 0.6269], 2: [1.1771, 0.2682], 4: [1.359, 1.0004], 6: [0.0696, 0.7112], 7: [0.8512, 1.0476], 8: [1.4719, 0.1831], 9: [2.128, 0.0424] };
const G = [2.1, 0.08], u = [G[0] - 1.2772, G[1] - 0.6269], l = Math.hypot(...u), n = [u[1] / l, -u[0] / l].map((x) => -x), C = [0, 0, 0, 0];   // n points to the left of the road, away from the carom line
const nine = (r) => r.first === 1 && !r.scratch && r.pots.length === 1 && r.pots[0].ball === 9;
if (n[0] * -0.0464 + n[1] * -0.0334 > 0) n.forEach((x, i) => n[i] = -x);
while (Date.now() - t0 < secs * 1000) {
  const s = U(0.3, 0.8), d = U(0.015, 0.045), b = r4({ ...B0, 5: [1.2772 + u[0] * s + n[0] * d, 0.6269 + u[1] * s + n[1] * d] }); C[0]++;
  const m = go(b, 7.739, 0.45); if (m.first !== 1 || m.scratch || m.pots.length) continue;
  let w = 0; for (let a = -4; a <= 0.5; a += 0.2) if (nine(go(b, a, 0.45))) w++; if (w < 8) continue; C[1]++;
  // no combo at any stroke: aims right of a full hit send the 1 to the right, where the 9 is
  let k = 0; for (const p of [0.3, 0.45, 0.6]) for (let a = 6.5; a <= 9; a += 0.1) if (go(b, a, p).pots.some((q) => q.ball === 9)) k++; if (k > 3) continue; C[2]++;
  const f = r4(Object.fromEntries(Object.entries(m.final).filter(([, q]) => q))), a1 = Math.atan2(f[1][1] - f[0][1], f[1][0] - f[0][0]) / D, h = Math.asin(Math.min(1, 2 * R / dist(f[0], f[1]))) / D; let best = null, run = 0;
  for (const p of [0.35, 0.5]) { run = 0; for (let a = a1 - h; a <= a1 + h; a += 0.15) { const g = nine(go(f, a, p)); run = g ? run + 1 : 0; if (run && (!best || run > best.run)) best = { a: +(a - 0.075 * (run - 1)).toFixed(3), p, run }; } }
  if (!best) continue; C[3]++; const z = go(f, best.a, best.p, [0, 0], 0.02); console.log(JSON.stringify({ s: +s.toFixed(2), d: +d.toFixed(3), five: b[5], w, k, his: best, end: z.final[0], dEnd: +Math.min(...HOLES.map((q) => dist(q, z.final[0]))).toFixed(2), left: f, t: +m.t.toFixed(1) }));
}
console.error(C);
