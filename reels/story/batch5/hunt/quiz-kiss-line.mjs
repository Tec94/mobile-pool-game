// The 8 is frozen to his 13. Aimed (ghost ball) at a corner it cannot go there: it leaves square to the pair, and that line is the side pocket. Same stroke, the call decides. node quiz-kiss-line.mjs [seed] [secs]
import { D, HOLES, L, W, R, go, rng, r4, near, ghostAng } from './kit_b.mjs'; import { easy } from './easy.mjs';
const [seed = '1', secs = '50'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(), C = [0, 0, 0, 0, 0]; let n = 0; const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), turn = (x) => Math.atan2(Math.sin(x), Math.cos(x));
const S = HOLES[4], K = HOLES[1];   // right side, top right; flip the table for the others
while (Date.now() - t0 < secs * 1000) {
  const o = [r4(U(0.45, 1.0)), r4(U(0.3, 0.95))], ts = Math.atan2(S[1] + U(-0.01, 0.03) - o[1], S[0] + U(-0.02, 0.02) - o[0]), tc = Math.atan2(K[1] - o[1], K[0] - o[0]); if (Math.abs(ts) / D < 35) continue;
  const u = ts + Math.PI / 2, g = 2 * R + 0.0001, h = [r4(o[0] + g * Math.cos(u)), r4(o[1] + g * Math.sin(u))]; if (d(o, h) < 2 * R) continue;
  const v = tc + U(5, 50) * D, q = U(0.35, 0.8), gh = [o[0] - 2 * R * Math.cos(tc), o[1] - 2 * R * Math.sin(tc)], c = [r4(gh[0] - q * Math.cos(v)), r4(gh[1] - q * Math.sin(v))]; if (c[0] < 0.1 || c[1] < 0.1 || c[0] > L - 0.1 || c[1] > W - 0.1) continue; C[0]++;
  const b = { 0: c, 8: o, 13: h }, a = ghostAng(c, o, 1) / D, f = (x, p) => { const r = go(b, a + x, p); return r.first === 8 && !r.scratch && r.pots.length === 1 && r.pots[0].ball === 8 && r.pots[0].k === 4 && r; };
  for (const p of [0.3, 0.4, 0.5]) { const r = f(0, p); if (!r) continue; C[1]++; let w = 0; for (const x of [-0.5, -0.3, 0.3, 0.5]) for (const y of [0.9, 1.1]) w += !!f(x, p * y); if (w < 7) continue; C[2]++;
    const z = go(b, a, p, [0, 0], 10), e = r.end[0]; if (HOLES.some((y) => d(y, e) < 0.3) || HOLES.some((y) => near(z.paths[0], y) < 0.15)) continue; C[3]++;
    const P = z.paths[8], i = P.find((y) => d(y.slice(1), o) > 0.2), out = Math.atan2(i[2] - o[1], i[1] - o[0]);
    const other = easy(b, [8]).filter((y) => y.k !== 4 && y.k !== 1).length; if (other) continue; C[4]++;
    n++; console.log(JSON.stringify({ w, apart: r4(turn(tc - ts) / D), cut: r4(turn(tc - v) / D), off90: r4(turn(out - ts) / D), balls: b, aim: r4(a), aimSide: r4(ghostAng(c, o, 4) / D), p, pot: r.pots[0].t, t: r.t, end: e, h13: r.end[13], run: r4(d(o, S)) })); break; }
}
console.error(n, C);
