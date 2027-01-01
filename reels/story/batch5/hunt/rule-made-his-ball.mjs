// Your 3 misses its corner off the rail beside it and knocks his 12 into another pocket; then he has a plain stripe. node rule-made-his-ball.mjs [seed] [want] [secs]
import { D, HOLES, R, go, pot, rng, r4, ghostAng, dress } from './kit_b.mjs';
const [seed = '1', want = '4', secs = '50'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(); let n = 0; const C = [0, 0, 0, 0]; const BOX = [[180, 1040, 720, 1290], [150, 1330, 720, 1480]];
while (n < +want && Date.now() - t0 < secs * 1000) {
  const k = [1, 3, 4, 5][Math.floor(U(0, 4))], h = HOLES[k], o = [r4(U(1.1, 1.95)), r4(U(0.15, 0.97))], c = [r4(U(0.75, 1.7)), r4(U(0.12, 1.0))]; if (Math.hypot(o[0] - c[0], o[1] - c[1]) < 0.25) continue;
  const g = ghostAng(c, o, k) / D, cut = Math.abs(((g - Math.atan2(h[1] - o[1], h[0] - o[0]) / D + 540) % 360) - 180); if (cut > 50) continue;
  for (let da = -2.4; da <= 2.4; da += 0.3) for (const p of [0.55, 0.75]) {
    C[0]++; const b = { 0: c, 3: o }, r = go(b, g + da, p, [0, 0], 10); if (r.pots.length || r.first !== 3) continue; const ra = r.rails.find((v) => v[0] === 3); if (!ra || Math.hypot(ra[1] - h[0], ra[2] - h[1]) > 0.17) continue; C[1]++;
    const P = r.paths[3].filter((v) => v[0] > ra[3] + 0.12 && v[0] < 2.2);
    for (let i = 3; i < P.length; i += 4) for (let q = 0; q < 6; q++) {
      if (q === k) continue; const H = HOLES[q], v = P[i], u = [v[1] - P[i - 2][1], v[2] - P[i - 2][2]], dh = [H[0] - v[1], H[1] - v[2]], l = Math.hypot(...dh), s = Math.hypot(...u); if (l > 0.55 || l < 0.12 || s < 0.008 || (u[0] * dh[0] + u[1] * dh[1]) / l / s < 0.75) continue;
      const T = [r4(v[1] + 2 * R * dh[0] / l), r4(v[2] + 2 * R * dh[1] / l)]; if (Math.hypot(T[0] - o[0], T[1] - o[1]) < 0.12 || T[0] < 0.035 || T[0] > 2.2 || T[1] < 0.035 || T[1] > 1.082) continue; const B = { ...b, 12: T }, is = (r) => r.first === 3 && r.pots.length === 1 && r.pots[0].ball === 12 && r.pots[0].k === q;
      const z = go(B, g + da, p, [0, 0], 10); if (!is(z)) continue; C[2]++; if (![-0.1, 0.1].every((x) => is(go(B, g + da + x, p)))) continue; C[3]++;
      for (let j = 0; j < 15; j++) {
        const PP = [...z.paths[0], ...z.paths[3], ...z.paths[12]], t = dress(U, B, PP, [10], BOX, 0.1); if (!t) break; const E = { 0: z.end[0], 3: z.end[3], 10: t[10] }, y = pot(E, 10, { powers: [0.4, 0.5], off: 0.35 }); if (!y || y.cut > 25 || y.t > 4.5) continue;
        const zp = go(E, y.aim, y.power, [0, 0], 10), F = dress(U, t, [...PP, ...zp.paths[0], ...zp.paths[10]], [6, 7, 8, 9, 14], BOX); if (!F) continue; const a = go(F, g + da, p), { 12: _, ...G } = { ...F, ...a.end }, w = go(G, y.aim, y.power); if (!is(a) || w.scratch || w.pots.length !== 1) continue;
        n++; console.log(JSON.stringify({ balls: F, aim: r4(g + da), p, k, q, rail: ra.slice(1).map(r4), potT: z.pots[0].t, t: z.t, next: { balls: G, aim: y.aim, p: y.power, k: y.k, t: w.t, end: w.end[0] } })); i = 1e9; q = 9; da = 9; break;
      }
    }
  }
}
console.error(C);
