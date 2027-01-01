// The 4 near the left rail past the side pocket: no aim makes the side at any plain speed (it hits the far point), the long corner down the rail goes. node quiz-side-or-corner.mjs [seed] [want] [secs]
import { go, left, ghost, window, clean, rng, dist, pots, quick, r4, HOLES, R, L, W, D } from './quizkit.mjs';
const [seed = '1', want = '5', secs = '50'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(); let n = 0; const C = [0, 0, 0, 0, 0];
const H = HOLES[5];
while (n < +want && Date.now() - t0 < secs * 1000) {
  const o = [H[0] + U(0.2, 0.42), W - U(0.1, 0.24)], c = [o[0] + U(0.15, 0.6), U(0.45, 1.05)], b = { 0: c, 4: o }; if (c[0] > L - 0.12) continue;
  const s = ghost(c, o, 5), k = ghost(c, o, 2); if (s.cut > 45 || k.cut > 40 || dist(c, o) < 0.2) continue; C[0]++;
  let side = false; for (const p of [0.5, 0.3, 0.2, 0.7]) for (let d = -2.4; d <= 2.4 && !side; d += 0.15) side = pots(b, s.a + d, p, 4, 5); if (side) continue; C[1]++;
  let best = null; for (const p of [0.45, 0.55, 0.35]) { const B = window(b, k.a, p, (r) => clean(r, 4, 2), 1.2, 0.1); if (B && (!best || B.n > best.n)) best = B; } if (!best || best.n < 4) continue; C[2]++;
  const r = go(b, s.a, 0.5), rb = go(b, best.aim, best.power), q = r.final[4]; if (!q || r.scratch) continue;
  n++; console.log(JSON.stringify({ balls: r4(b), A: { slope: +(Math.atan2(H[1] - o[1], o[0] - H[0]) / D).toFixed(), aim: +s.a.toFixed(3), cut: +s.cut.toFixed(), end: r.final }, B: { cut: +k.cut.toFixed(), ...best, t: rb.pots[0].t, end: rb.final[0] } }));
}
console.error(C);
