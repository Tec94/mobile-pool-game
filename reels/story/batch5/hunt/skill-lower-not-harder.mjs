// The 1 is straight in a side pocket. 90% a little low: the cue ball comes back a few inches and his 9 hides the 7; 60 to 70% as low as it goes: it comes back two feet or so and the 7 is open. node skill-lower-not-harder.mjs [seed] [want] [secs] [k]
import { D, HOLES, R, L, W, go, pot, rng, r4, ghostAng, near } from './kit_b.mjs';
const [seed = '1', want = '4', secs = '50', K = ''] = process.argv.slice(2), U = rng(seed), t0 = Date.now(), C = [0, 0, 0, 0]; let n = 0;
const one = (r) => r.pots.length === 1 && r.pots[0].ball === 1, clear = (e) => HOLES.every((h) => Math.hypot(h[0] - e[0], h[1] - e[1]) > 0.17);
while (n < +want && Date.now() - t0 < secs * 1000) {
  const k = K ? +K : 4 + (U(0, 2) | 0), h = HOLES[k], d = U(0.2, 0.45), th = k > 3 ? U(25, 42) * D * (U(0, 1) < 0.5 ? 1 : -1) : U(25, 65) * D, e = k > 3 ? [Math.sin(th), (k > 4 ? -1 : 1) * Math.cos(th)] : [(k % 2 ? -1 : 1) * Math.cos(th), (k > 1 ? -1 : 1) * Math.sin(th)], o = [h[0] + d * e[0], h[1] + d * e[1]].map(r4), q = U(0.2, 0.36), c = [o[0] + q * e[0], o[1] + q * e[1]].map(r4);
  const b = { 0: c, 1: o }; C[0]++; if (c[0] < 0.1 || c[0] > L - 0.1 || c[1] < 0.1 || c[1] > W - 0.1) continue; let a = ghostAng(c, o, k) / D;
  const back = (r) => { const E = r.end[0], v = [E[0] - r.at[0], E[1] - r.at[1]]; return [v[0] * e[0] + v[1] * e[1], Math.abs(v[0] * e[1] - v[1] * e[0])]; };
  const mp = [0.6, 0.65, 0.7].find((p) => { const r = go(b, a, p, [0, -0.33]); if (!one(r) || r.rails.some((v) => !v[0])) return false; const [x, y] = back(r); return x > 0.5 && x < 1.05 && y < 0.08; }); if (!mp) continue; C[1]++;
  let ht; for (const t of [-0.18, -0.16, -0.14, -0.12, -0.1]) { const r = go(b, a, 0.9, [0, t]); if (!one(r)) continue; const [x, y] = back(r); if (x > 0.05 && x < 0.17 && y < 0.05) { ht = t; break; } } if (!ht) continue; C[2]++;
  const H = go(b, a, 0.9, [0, ht], 10), M = go(b, a, mp, [0, -0.33], 10); if (![-0.15, 0.15].every((x) => one(go(b, a + x, 0.9, [0, ht])) && one(go(b, a + x, mp, [0, -0.33])))) continue;
  const P = [H, M].flatMap((r) => [...r.paths[0], ...r.paths[1]]), E1 = H.end[0], E2 = M.end[0]; if (!clear(E2)) continue;
  for (let i = 0; i < 80; i++) { const s = [U(0.1, L - 0.1), U(0.1, W - 0.1)].map(r4); if (near(P, s) < 0.12) continue; const dd = Math.hypot(s[0] - E1[0], s[1] - E1[1]); if (dd < 0.45) continue; const f = Math.min(0.6, 0.18 / dd + U(0, 0.3)), tw = [E1[0] + f * (s[0] - E1[0]), E1[1] + f * (s[1] - E1[1])].map(r4); if (near(P, tw) < 0.08) continue;
    const z = pot({ 0: E2, 7: s, 9: tw }, 7, { powers: [0.35, 0.45], off: 0.4 }); if (!z || z.cut > 30 || !clear(z.end[0])) continue; C[3]++; n++;
    console.log(JSON.stringify({ balls: { ...b, 7: s, 9: tw }, k, a: r4(a), mp, ht, hard: back(H).map((v) => +(v / 0.0254).toFixed(1)), med: back(M).map((v) => +(v / 0.0254).toFixed(1)), E1, E2, at: H.at.map(r4), at2: M.at.map(r4), potT: [H.pots[0].t, M.pots[0].t], t: [H.t, M.t], next: { aim: z.aim, p: z.power, k: z.k, cut: +z.cut.toFixed(0), end: z.end[0], t: z.t } })); break; }
}
console.error(C);
