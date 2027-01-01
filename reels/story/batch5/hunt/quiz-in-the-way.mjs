// The 5 goes down the right rail to the bottom corner; his 10 hangs in the right side pocket, its edge a few mm into the path: the 5 knocks it in and misses. The other bottom corner is clear. node quiz-in-the-way.mjs [seed] [want] [secs]; flip with quizkit's flip
import { go, left, ghost, window, clean, rng, dist, r4, open, HOLES, R, L, W, D } from './quizkit.mjs';
const [seed = '1', want = '5', secs = '50'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(); let n = 0; const C = [0, 0, 0, 0, 0];
const kiss = (r) => r.first === 5 && !r.scratch && r.pots.length === 1 && r.pots[0].ball === 10 && r.pots[0].pocket === 4;
while (n < +want && Date.now() - t0 < secs * 1000) {
  const o = [U(1.4, 1.85), U(0.06, 0.28)], c = [o[0] + U(0.15, 0.6), U(0.05, 0.7)]; if (c[0] > L - 0.08 || dist(c, o) < 0.22) continue;
  const A = ghost(c, o, 0), B = ghost(c, o, 2); if (A.cut > 38 || B.cut > 42) continue; const h = [HOLES[4][0] + U(-0.03, 0.03), HOLES[4][1] + HOLES[4][2] + U(0.35, 0.9) * R], b = { 0: c, 5: o, 10: h };
  const tt = (h[0] - o[0]) / (0 - o[0]), py = o[1] * (1 - tt), gap = (py - h[1]) * Math.cos(Math.atan2(o[1], o[0])); if (gap < 0.046 || gap > 0.0565) continue; C[0]++;
  for (const p of [0.4, 0.48, 0.56]) {
    const S = { 0: c, 5: o }, w0 = window(S, A.a, p, (r) => clean(r, 5, 0), 1, 0.1); if (!w0 || w0.n < 4) continue; C[1]++;           // alone it drops: only the 10 stops it
    const K = [-0.2, -0.1, 0, 0.1, 0.2].map((d) => kiss(go(b, w0.aim + d, p))); if (K.filter(Boolean).length < 4 || !K[2]) continue; C[2]++;
    const w1 = window(b, B.a, p, (r) => clean(r, 5, 2), 1, 0.1); if (!w1 || w1.n < 4) continue;
    const ra = go(b, w0.aim, p), rb = go(b, w1.aim, p); n++; console.log(JSON.stringify({ balls: r4(b), gap: +(gap * 1000).toFixed(1), A: { cut: +A.cut.toFixed(), ...w0, K: K.map(Number).join(''), pot: ra.pots, end: ra.final }, B: { cut: +B.cut.toFixed(), ...w1, end: rb.final[0], t: rb.t } })); break;
  }
}
console.error(C);
