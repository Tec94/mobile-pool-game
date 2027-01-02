// A rolling white leaves a thick, a half and a thin hit on the 2 on nearly one line: each time it sinks the 5 in the jaws. The half-ball hit pots the 2 too. node skill-three-cuts.mjs [seed] [want] [secs]
import { D, HOLES, R, L, W, go, rng, r4, dress } from './kit_b.mjs';
const [seed = '1', want = '3', secs = '50'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(), C = [0, 0, 0, 0, 0]; let n = 0;
const norm = (a) => ((a + 540) % 360) - 180, JAW = [[0.06, 0.06], [L - 0.06, 0.06], [0.06, W - 0.06], [L - 0.06, W - 0.06], [1.1176, 0.035], [1.1176, W - 0.035]];
// way the white travels after the curve: deg from the aim
const dev = (r, aim) => { const P = r.paths[0].filter((p) => p[0] > r.hitT + 0.35), a = P[0], b = P.find((p) => Math.hypot(p[1] - a[1], p[2] - a[2]) > 0.2); return b ? Math.abs(norm(Math.atan2(b[2] - a[2], b[1] - a[1]) / D - aim)) : 0; };
while (n < +want && Date.now() - t0 < secs * 1000) {
  const o = [U(0.5, 1.75), U(0.25, 0.87)].map(r4), ka = (U(0, 6)) | 0, kb = (U(0, 6)) | 0; if (ka === kb) continue; const u = Math.atan2(HOLES[ka][1] - o[1], HOLES[ka][0] - o[0]) / D, j = [JAW[kb][0] + U(-0.015, 0.015), JAW[kb][1] + U(-0.005, 0.01) * (JAW[kb][1] > 0.5 ? -1 : 1)].map(r4), v = Math.atan2(j[1] - o[1], j[0] - o[0]) / D, turn = norm(v - u), s = Math.sign(turn);
  if (Math.abs(turn) < 54 || Math.abs(turn) > 68) continue; const dj = Math.hypot(j[0] - o[0], j[1] - o[1]); if (dj < 0.35 || dj > 1.0) continue; C[0]++;
  const th = u + s * 30, d = U(0.6, 0.85), g = [o[0] - 2 * R * Math.cos(u * D), o[1] - 2 * R * Math.sin(u * D)], c = [g[0] - d * Math.cos(th * D), g[1] - d * Math.sin(th * D)].map(r4); if (c[0] < 0.1 || c[0] > L - 0.1 || c[1] < 0.1 || c[1] > W - 0.1) continue;
  const b = { 0: c, 2: o, 5: j }, line = Math.atan2(o[1] - c[1], o[0] - c[0]) / D, D0 = Math.hypot(o[0] - c[0], o[1] - c[1]);
  const aimOf = (f) => line + s * Math.asin((2 * R * (1 - f)) / D0) / D;   // f = share of the ball covered
  for (const p of [0.4, 0.48, 0.56]) {
    const five = (r) => !r.scratch && r.first === 2 && r.pots.some((q) => q.ball === 5) && r.pots.every((q) => q.ball === 5 || (q.ball === 2 && q.k === ka)), both = (r) => five(r) && r.pots.length === 2;
    const h = go(b, aimOf(0.5), p, [0, 0], 10); C[1]++; if (!five(h) || h.slip[1] < 0.95) continue; C[2]++;
    let half; for (const x of [0, -0.2, 0.2, -0.4, 0.4, 0.6, -0.6]) if (both(go(b, aimOf(0.5) + x, p))) { half = aimOf(0.5) + x; break; } if (half === undefined) continue; C[3]++;
    const A = [aimOf(0.72), half, aimOf(0.28)], rs = A.map((a) => go(b, a, p, [0, 0], 10)); if (!rs.every(five) || ![-0.12, 0.12].every((x) => both(go(b, half + x, p)))) continue; C[4]++;
    const P = rs.flatMap((r) => [...r.paths[0], ...(r.paths[2] || []), ...r.paths[5]]); let B; for (let i = 0; i < 20 && !B; i++) B = dress(U, b, P, [3, 7, 8, 9, 12, 13, 15], [[110, 330, 600, 560]], 0.1); if (!B) continue;
    const q = A.map((a) => go(B, a, p, [0, 0], 10)); if (!q.every(five) || !both(q[1])) continue;
    n++; console.log(JSON.stringify({ balls: B, aims: A.map((a) => +a.toFixed(3)), p, ka, kb, dev: q.map((r, i) => +dev(r, A[i]).toFixed(1)), dj: r4(dj), pots: q.map((r) => r.pots.map((v) => [v.ball, v.k, v.t])), slip: +q[1].slip[1].toFixed(2), t: q.map((r) => r.t), end: q.map((r) => r.end[0]) })); break;
  }
}
console.error(C);
