// Your last solid rolls in at pocket speed, and the cue ball is left with a long cut on the 8. node hit_it_soft.mjs [seed] [secs]
import { start, go, only, sure, gap, pot, inside, dist, r4, HOLES } from './chained.mjs';
const { U, rnd, late } = start(), out = [], N = [0, 0]; const clear = (p) => Math.min(...HOLES.map((h) => dist(h, p)));
while (!late()) {
  const k = [0, 1, 2, 3][rnd() * 4 | 0], o = [U(0.15, 2.1), U(0.15, 0.97)].map(r4), c = [U(0.2, 2.03), U(0.2, 0.92)].map(r4), p = pot(c, o, k), l = dist(c, o); if (p.cut > 35 || p.d < 0.5 || p.d > 0.8 || l < 0.3 || l > 0.7) continue;
  for (const power of [0.16, 0.19, 0.22, 0.25]) { const s = { aim: p.aim, power }, b = { 0: c, 6: o }, r = go(b, s); if (!only(r, 6, k) || r.pots[0].t > 2.8 || clear(r.next[0]) < 0.15) continue; N[0]++; const q = r.paths[r.ids.indexOf(6)], e = q.at(-1), m = q.findLast((x) => x[0] < e[0] - 0.1) ?? q[0], v = dist(m.slice(1), e.slice(1)) / (e[0] - m[0]); if (v > 0.6) continue; const w = r.next[0];
    for (let z = 0; z < 20; z++) { const o8 = [U(0.7, 1.6), U(0.2, 0.92)].map(r4), k8 = [0, 1, 2, 3][rnd() * 4 | 0], p8 = pot(w, o8, k8), l8 = dist(w, o8); if (k8 === k || p8.d < 1.25 || p8.cut < 18 || p8.cut > 40 || l8 < 0.3 || l8 > 0.85 || gap(r, o8) < 0.08) continue;
      for (const pw of [0.45, 0.55, 0.65]) for (const tv of [0, -0.3]) { const s2 = { aim: p8.aim, power: pw, tip: [0, tv] }, b2 = { ...r.next, 8: o8 }, r2 = go(b2, s2); if (!only(r2, 8, k8) || clear(r2.next[0]) < 0.18) continue; N[1]++;
        out.push({ sure: sure(b2, s2, (x) => only(x, 8, k8), 0.15), v: r4(v), tDrop: r.pots[0].t, k: [k, k8], t: [r.t, r2.t], d8: r4(p8.d), cut: [p.cut, p8.cut].map(r4), balls: { ...b, 8: o8 }, s: [s, s2] }); } } } }
out.sort((a, b) => b.sure - a.sure || a.v - b.v); const seen = new Set(); for (const x of out) { const q = x.balls[6].join(); if (seen.has(q)) continue; seen.add(q); console.log(JSON.stringify(x)); if (seen.size > 7) break; } console.error(N, out.length);
