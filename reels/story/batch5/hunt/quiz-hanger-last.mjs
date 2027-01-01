// A hanger (5) and an open ball (2). Hanger first leaves no shot on the 2 at (nearly) any speed; the 2 first keeps the hanger, then the 8 is placed where the white ends. node quiz-hanger-last.mjs [seed] [want] [secs]
import { go, left, ghost, window, clean, rng, dist, pots, open, r4, HOLES, R, L, W, D } from './quizkit.mjs';
const [seed = '1', want = '5', secs = '50'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(); let n = 0; const C = [0, 0, 0, 0, 0], ALL = [0, 1, 2, 3, 4, 5];
const steep = (o, k) => k > 3 && Math.abs(HOLES[k][0] - o[0]) > 1.3 * Math.abs(HOLES[k][1] - o[1]);
const shots = (c, o) => ALL.map((k) => ghost(c, o, k)).filter((x) => !steep(o, x.k)).sort((a, b) => a.cut - b.cut);
while (n < +want && Date.now() - t0 < secs * 1000) {
  const h = HOLES[3], th = U(20, 70) * D, j = h[2] + U(0.35, 0.8) * R, e = [h[0] - Math.cos(th) * j, h[1] - Math.sin(th) * j], c = [U(0.5, 1.8), U(0.12, 1.0)], o = [U(1.5, 2.0), U(0.07, 0.4)], b = { 0: c, 2: o, 5: e };
  if (dist(c, o) < 0.25 || dist(c, e) < 0.4 || !open(b, c, e, [0, 5]) || !open(b, c, o, [0, 2])) continue;
  const s2 = shots(c, o).filter((x) => x.cut < 42 && x.d < 1.3 && x.k !== 3); if (!s2.length) continue; C[0]++;
  const a5 = Math.atan2(e[1] - c[1], e[0] - c[0]) / D, A1 = go(b, a5, 0.35); if (!clean(A1, 5, 3) || dist(A1.final[2], o) > 0.001) continue;
  const E = A1.final[0], m = shots(E, o)[0]; if (m.cut < 60) continue; C[1]++;
  const bad = [0.2, 0.28, 0.45, 0.55].filter((p) => { const r = go(b, a5, p); return !clean(r, 5, 3) || shots(r.final[0], r.final[2])[0].cut > 55; }).length; if (bad < 3) continue; if (![-0.2, -0.1, 0.1, 0.2].every((d) => { const r = go(b, a5 + d, 0.35); return clean(r, 5, 3) && shots(r.final[0], r.final[2])[0].cut > 58; })) continue; C[2]++;
  for (const x of s2) { let B = null; for (const p of [0.3, 0.4, 0.5]) { const w = window(b, x.a, p, (r) => clean(r, 2, x.k), 1, 0.1); if (w && w.n >= 5 && (!B || w.n > B.n)) B = w; } if (!B) continue;
    const r1 = go(b, B.aim, B.power), F = left(r1); if (dist(F[0], e) < 0.35) continue; C[3]++;
    const aa = Math.atan2(F[5][1] - F[0][1], F[5][0] - F[0][0]) / D, K = window(F, aa, 0.35, (r) => clean(r, 5, 3), 2, 0.2); if (!K || K.n < 5) continue;
    const r2 = go(F, K.aim, 0.35); n++; console.log(JSON.stringify({ balls: r4(b), A1: { aim: +a5.toFixed(3), end: E, best2: [m.k, +m.cut.toFixed()], bad }, B1: { k: x.k, cut: +x.cut.toFixed(), ...B, end: F[0], t: r1.t }, B2: { ...K, end: r2.final[0] } })); break; }
}
console.error(C);
