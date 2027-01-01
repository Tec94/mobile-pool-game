// The end of quiz-hanger-last: how hard to tap the hanger in, and where the 8 must sit so that the white lands on it (off every path). node quiz-hanger-8.mjs
import { go, left, ghost, clean, dist, HOLES, L, W, D } from './quizkit.mjs';
const b = { 0: [1.1379, 0.9842], 2: [1.9369, 0.0775], 5: [2.2063, 1.1026] }, A = go(b, 6.324, 0.35, [0, 0], 0.03), B = go(b, -50.392, 0.3, [0, 0], 0.03), F = left(B), a = Math.atan2(F[5][1] - F[0][1], F[5][0] - F[0][0]) / D, out = [];
for (const p of [0.35, 0.5, 0.65, 0.8]) for (let d = -3; d <= 3; d += 0.5) {
  const ok = [-0.3, 0, 0.3].map((q) => go(F, a + d + q, p)); if (!ok.every((r) => clean(r, 5, 3))) continue; const r = go(F, a + d, p, [0, 0], 0.03), G = r.final[0], sp = Math.max(dist(ok[0].final[0], G), dist(ok[2].final[0], G)), P = [A, B, r].flatMap((x) => x.paths.flat()).map((q) => [q[1], q[2]]);
  let best = null; for (let x = 0.35; x < 1.9; x += 0.05) for (let y = 0.1; y < 1.05; y += 0.05) { const e = [x, y], m = Math.min(...P.map((q) => dist(q, e))), g = dist(G, e); if (m < 0.1 || g < 0.3 || g > 0.8) continue; for (let k = 0; k < 6; k++) { const s = ghost(G, e, k); if (s.cut > 15 || s.d > 0.75 || (k > 3 && Math.abs(HOLES[k][0] - x) > 0.7 * Math.abs(HOLES[k][1] - y))) continue; const v = s.cut / 10 + sp * 10 + s.d; if (!best || v < best.v) best = { v: +v.toFixed(2), e: e.map((z) => +z.toFixed(2)), k, cut: +s.cut.toFixed(), m: +m.toFixed(2) }; } }
  if (best) out.push({ p, aim: +(a + d).toFixed(3), G, sp: +sp.toFixed(2), t: r.t, ...best });
}
out.sort((a, b) => a.v - b.v).slice(0, 12).forEach((o) => console.log(JSON.stringify(o)));
