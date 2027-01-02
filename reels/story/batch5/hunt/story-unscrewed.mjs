// Pete's 8 for the match rattles in a bottom corner and hangs; your 2 by another pocket and then the 8 are both easy from where the cue ball stops. node story-unscrewed.mjs [seed] [secs]
import { start, go, only, sure, pot, inside, dist, r4, HOLES } from './chained.mjs';
const { U, rnd, late } = start(), out = [], N = [0, 0]; const clear = (p) => Math.min(...HOLES.map((q) => dist(q, p)));
while (!late()) {
  const k = [0, 2][rnd() * 2 | 0], h = HOLES[k], o = [U(0.75, 1.3), U(0.25, 0.87)].map(r4), c = [U(1.1, 1.9), U(0.15, 0.97)].map(r4), p = pot(c, o, k), l = dist(c, o); if (p.cut < 22 || p.cut > 42 || l < 0.35 || l > 0.9 || p.d < 0.8) continue;
  for (const power of [0.42, 0.5, 0.58]) for (let da = -0.6; da <= 0.6; da += 0.1) {
    const s = { aim: r4(p.aim + da), power, tip: [0, -0.1] }, r = go({ 0: c, 8: o }, s); if (r.pots.length || r.first !== 8 || !(r.objRails[8] >= 2 && r.objRails[8] <= 3) || dist(r.objRailAt[8], h) > 0.2) continue; const e = r.next[8], w = r.next[0];
    if (dist(e, h) > 0.1 || dist(e, h) < 0.064 || clear(w) < 0.3 || !inside(w, 0.14)) continue; N[0]++;
    for (let q = 0; q < 120 && !late(); q++) { const j = [1, 3, 5, 4][rnd() * 4 | 0], g = HOLES[j], t = [g[0] + (g[0] > 1.5 ? -1 : rnd() * 2 - 1) * U(0.08, 0.2), g[1] + (g[1] > 0.5 ? -1 : 1) * U(0.1, 0.22)].map(r4); if (!inside(t, 0.04)) continue;
      const p2 = pot(w, t, j), l2 = dist(w, t); if (p2.cut > 22 || l2 < 0.3 || l2 > 1 || r.paths.some((z) => z.some((v) => Math.hypot(v[1] - t[0], v[2] - t[1]) < 0.1))) continue;
      for (const b of [-0.25, 0, 0.2]) { const s2 = { aim: p2.aim, power: 0.35, tip: [0, b] }, b2 = { ...r.next, 2: t }, r2 = go(b2, s2); if (!only(r2, 2, j) || r2.moved.has(8) || clear(r2.next[0]) < 0.2) continue;
        const w2 = r2.next[0], p3 = pot(w2, e, k), s3 = { aim: p3.aim, power: 0.35, tip: [0, -0.2] }; if (p3.cut > 45) continue; const r3 = go(r2.next, s3); if (!only(r3, 8, k)) continue; N[1]++;
        out.push({ n: [sure(b2, s2, (x) => only(x, 2, j), 0.4), sure(r2.next, s3, (x) => only(x, 8, k), 0.4)], da: r4(da), cut: r4(p.cut), cut2: r4(p2.cut), l2: r4(l2), j, k, rails: r.objRails[8], lip: r4(dist(e, h)), e, w, t: r4(r.t), cueRails: r.cueRails, balls: { 0: c, 2: t, 8: o }, s }); } } } }
out.sort((a, b) => b.n[0] + b.n[1] - a.n[0] - a.n[1] || a.l2 - b.l2); const seen = new Set(); for (const x of out) { const q = x.balls[8].join(); if (seen.has(q)) continue; seen.add(q); console.log(JSON.stringify(x)); if (seen.size > 9) break; } console.error(N, out.length);
