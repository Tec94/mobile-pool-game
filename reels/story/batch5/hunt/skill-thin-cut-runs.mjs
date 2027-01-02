// A thin cut on the 5: at 50% it drops and the cue ball runs three rails or more, hooked on the last solid (the 6) by his 12; the same cut at half the speed drops it and the 6 is open. node skill-thin-cut-runs.mjs [seed] [want] [secs] [k]
import { D, HOLES, R, L, W, go, pot, rng, r4, ghostAng, near } from './kit_b.mjs';
const [seed = '1', want = '4', secs = '50', K = ''] = process.argv.slice(2), U = rng(seed), t0 = Date.now(), C = [0, 0, 0, 0]; let n = 0;
const one = (r) => r.pots.length === 1 && r.pots[0].ball === 5, cr = (r) => r.rails.filter((v) => !v[0]), len = (P) => P.reduce((s, p, i) => i ? s + Math.hypot(p[1] - P[i - 1][1], p[2] - P[i - 1][2]) : 0, 0);
const clear = (e) => HOLES.every((h) => Math.hypot(h[0] - e[0], h[1] - e[1]) > 0.2);
while (n < +want && Date.now() - t0 < secs * 1000) {
  const k = K ? +K : U(0, 4) | 0, h = HOLES[k], d = U(0.2, 0.4), th = U(25, 65) * D, sx = k % 2 ? -1 : 1, sy = k > 1 ? -1 : 1, o = [h[0] + sx * d * Math.cos(th), h[1] + sy * d * Math.sin(th)].map(r4), u = Math.atan2(h[1] - o[1], h[0] - o[0]);
  const cut = U(62, 72) * (U(0, 1) < 0.5 ? 1 : -1) * D, q = U(0.35, 0.8), g = [o[0] - 2 * R * Math.cos(u), o[1] - 2 * R * Math.sin(u)], c = [g[0] - q * Math.cos(u + cut), g[1] - q * Math.sin(u + cut)].map(r4); if (c[0] < 0.12 || c[0] > L - 0.12 || c[1] < 0.12 || c[1] > W - 0.12) continue;
  const b = { 0: c, 5: o }, a0 = ghostAng(c, o, k) / D; C[0]++;
  for (const p of [0.5, 0.6]) for (let x = -0.9; x <= 1.2; x += 0.3) {
    const s = go(b, a0 + x, p / 2, [0, 0], 10); if (!one(s) || !clear(s.end[0]) || cr(s).length > 2) continue; const r = go(b, a0 + x, p, [0, 0], 10); if (!one(r) || !clear(r.end[0]) || cr(r).length < 3 || cr(r).length > 5) continue; C[1]++;
    if (![-0.15, 0.15].every((e) => one(go(b, a0 + x + e, p / 2)) && one(go(b, a0 + x + e, p)))) continue; C[2]++;
    const P = [...r.paths[0], ...r.paths[5], ...s.paths[0], ...s.paths[5]], E1 = r.end[0], E2 = s.end[0]; if (Math.hypot(E1[0] - E2[0], E1[1] - E2[1]) < 0.7) continue;
    for (let i = 0; i < 60; i++) {
      const six = [U(0.1, L - 0.1), U(0.1, W - 0.1)].map(r4); if (near(P, six) < 0.12) continue; const dd = Math.hypot(six[0] - E1[0], six[1] - E1[1]); if (dd < 0.5) continue;
      const f = Math.min(0.5, 0.25 / dd + U(0, 0.2)), tw = [E1[0] + f * (six[0] - E1[0]), E1[1] + f * (six[1] - E1[1])].map(r4); if (near(P, tw) < 0.1) continue;
      const z = pot({ 0: E2, 6: six, 12: tw }, 6, { powers: [0.35, 0.45], off: 0.4 }); if (!z || z.cut > 30 || z.q > 32 || !clear(z.end[0])) continue;
      C[3]++; n++; console.log(JSON.stringify({ balls: { ...b, 6: six, 12: tw }, k, aim: r4(a0 + x), p, cut: Math.round(cut / D), rails: cr(r).length, m: +len(r.paths[0]).toFixed(2), ms: +len(s.paths[0]).toFixed(2), potT: [r.pots[0].t, s.pots[0].t], path: cr(r).map((v) => v.slice(1).map((v) => +v.toFixed(2))), E1, E2, sr: cr(s).length, t: [r.t, s.t], next: { aim: z.aim, p: z.power, k: z.k, cut: +z.cut.toFixed(0), end: z.end[0], t: z.t } })); x = 9; break;
    }
  }
}
console.error(C);
