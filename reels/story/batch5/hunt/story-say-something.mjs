// Vince: the 12 (a duck), then the cue ball stops straight on the 8 and he makes it with the 14 still up. node story-say-something.mjs [seed] [secs]
import { start, go, only, sure, pot, inside, dist, r4, HOLES, R, L, W } from './chained.mjs';
const { U, rnd, late } = start(), out = []; const clear = (p) => Math.min(...HOLES.map((h) => dist(h, p)));
while (!late()) {
  const k = [0, 1, 2, 3, 4, 5][rnd() * 6 | 0], o = [U(0.15, 2.05), U(0.12, 1.0)].map(r4), c = [U(0.3, 1.9), U(0.15, 0.95)].map(r4), p = pot(c, o, k), l = dist(c, o); if (p.cut > 35 || p.d < 0.2 || p.d > 0.6 || l < 0.25 || l > 0.7) continue;
  for (const power of [0.35, 0.45, 0.55]) for (const b of [-0.25, 0, 0.2]) {
    const s = { aim: p.aim, power, tip: [0, b] }, b0 = { 0: c, 12: o }, r = go(b0, s); if (!only(r, 12, k) || clear(r.next[0]) < 0.2 || !inside(r.next[0], 0.15)) continue; const w = r.next[0];
    for (let q = 0; q < 40; q++) { const k8 = [1, 3][rnd() * 2 | 0], h = HOLES[k8], e = [U(1.35, 1.75), U(0.2, 0.92)].map(r4), p8 = pot(w, e, k8), l8 = dist(w, e); if (p8.cut > 8 || p8.d < 0.45 || p8.d > 0.95 || l8 < 0.35 || l8 > 0.85) continue;
      if (r.paths.some((pp) => pp.some((v) => Math.hypot(v[1] - e[0], v[2] - e[1]) < 0.09))) continue;
      const s2 = { aim: p8.aim, power: 0.42, tip: [0, -0.15] }, b2 = { ...r.next, 8: e }, r2 = go(b2, s2); if (!only(r2, 8, k8) || clear(r2.next[0]) < 0.3) continue;
      out.push({ n: sure(b2, s2, (x) => only(x, 8, k8), 0.3) + sure({ ...b0, 8: e }, s, (x) => only(x, 12, k), 0.3), k, k8, cut: [r4(p.cut), r4(p8.cut)], t: [r.pots[0].t, r.t, r2.pots[0].t, r2.t], w, w2: r2.next[0], balls: { 0: c, 12: o, 8: e }, s: [s, s2] }); } } }
out.sort((a, b) => b.n - a.n || a.t[1] - b.t[1]); const seen = new Set(); for (const x of out) { const q = x.balls[12].join(); if (seen.has(q)) continue; seen.add(q); console.log(JSON.stringify(x)); if (seen.size > 11) break; } console.error(out.length);
