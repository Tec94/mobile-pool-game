// The 4 is dead straight near a corner. Into the middle of the pocket the cue ball stops on the line, hooked on the 6 by his 12; into one side of the same pocket, same speed and tip, it slides off the line and the 6 is open. node skill-cheat-the-pocket.mjs [seed] [want] [secs] [k]
import { D, HOLES, R, L, W, go, pot, rng, r4, ghostAng, near } from './kit_b.mjs';
const [seed = '1', want = '4', secs = '50', K = ''] = process.argv.slice(2), U = rng(seed), t0 = Date.now(), C = [0, 0, 0, 0]; let n = 0;
const one = (r) => r.pots.length === 1 && r.pots[0].ball === 4, clear = (e) => HOLES.every((h) => Math.hypot(h[0] - e[0], h[1] - e[1]) > 0.17);
while (n < +want && Date.now() - t0 < secs * 1000) {
  const k = K ? +K : U(0, 4) | 0, h = HOLES[k], d = U(0.2, 0.34), th = U(38, 52) * D, sx = k % 2 ? -1 : 1, sy = k > 1 ? -1 : 1, e = [sx * Math.cos(th), sy * Math.sin(th)], o = [h[0] + d * e[0], h[1] + d * e[1]].map(r4), q = U(0.35, 0.6), c = [o[0] + q * e[0], o[1] + q * e[1]].map(r4); if (c[0] < 0.12 || c[0] > L - 0.12 || c[1] < 0.1 || c[1] > W - 0.1) continue;
  const b = { 0: c, 4: o }, a0 = ghostAng(c, o, k) / D; C[0]++;
  for (const p of [0.7, 0.85, 1]) for (const tp of [0, -0.06, -0.12]) {
    const m = go(b, a0, p, [0, tp], 10); if (!one(m)) continue; const M = m.end[0], st = Math.hypot(M[0] - m.at[0], M[1] - m.at[1]); if (st > 0.06) continue; C[1]++;
    for (const sg of [-1, 1]) { let x = 0; for (let v = 0.1; v < 2; v += 0.05) { if (one(go(b, a0 + sg * v, p, [0, tp]))) x = v; else break; } if (x < 0.3) continue; x -= 0.1;
      const r = go(b, a0 + sg * x, p, [0, tp], 10); if (!one(r)) continue; const E = r.end[0], off = Math.hypot(E[0] - M[0], E[1] - M[1]); C[2]++; if (off < 0.25 || !clear(E)) continue;
      const P = [...m.paths[0], ...m.paths[4], ...r.paths[0], ...r.paths[4]]; let got = 0;
      for (let i = 0; i < 80; i++) { const six = [U(0.1, L - 0.1), U(0.1, W - 0.1)].map(r4); if (near(P, six) < 0.12) continue; const dd = Math.hypot(six[0] - M[0], six[1] - M[1]); if (dd < 0.45) continue; const f = Math.min(0.55, 0.16 / dd + U(0, 0.25)), tw = [M[0] + f * (six[0] - M[0]), M[1] + f * (six[1] - M[1])].map(r4); if (near(P, tw) < 0.075) continue;
        const z = pot({ 0: E, 6: six, 12: tw }, 6, { powers: [0.35, 0.45], off: 0.4 }); if (!z || z.cut > 32 || !clear(z.end[0])) continue; got = 1;
        C[3]++; n++; console.log(JSON.stringify({ balls: { ...b, 6: six, 12: tw }, k, d: +d.toFixed(2), mid: r4(a0), aim: r4(a0 + sg * x), p, tp, x: +(sg * x).toFixed(2), M, E, off: +off.toFixed(2), potT: [m.pots[0].t, r.pots[0].t], in: [m.paths[4].at(-1), r.paths[4].at(-1)].map((v) => v.slice(1).map((z) => +z.toFixed(3))), t: [m.t, r.t], next: { aim: z.aim, p: z.power, k: z.k, cut: +z.cut.toFixed(0), end: z.end[0], t: z.t } })); break; }
      if (got) break; }
    if (n >= +want) break; }
}
console.error(C);
