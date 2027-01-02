// After the spot: Lou, ball in hand, rattles the 9 off the jaws; you make it clean from where the balls stop. node rule-nine-and-scratch-miss.mjs [seed] [secs]
import { start, go, only, sure, pot, inside, dist, r4, HOLES } from './chained.mjs';
const { U, rnd, late } = start(), out = [], N = [0, 0], o = [1.6764, 0.5588]; const clear = (p) => Math.min(...HOLES.map((q) => dist(q, p)));
while (!late()) {
  const k = [1, 3][rnd() * 2 | 0], h = HOLES[k], c = [U(1.1, 1.55), U(0.2, 0.92)].map(r4), p = pot(c, o, k), l = dist(c, o); if (p.cut > 32 || l < 0.25 || l > 0.6) continue;
  for (const power of [0.4, 0.5, 0.6, 0.7]) for (const b of [-0.15, 0.1]) for (const da of [-2, -1.6, -1.3, -1, -0.7, 0.7, 1, 1.3, 1.6, 2]) {
    const s = { aim: r4(p.aim + da), power, tip: [0, b] }, r = go({ 0: c, 9: o }, s); if (r.pots.length || r.first !== 9 || !(r.objRails[9] >= 2 && r.objRails[9] <= 3) || dist(r.objRailAt[9], h) > 0.17 || r.bbs.length > 1) continue; const e = r.next[9], w = r.next[0];
    if (dist(e, h) < 0.3 || clear(w) < 0.25 || clear(e) < 0.15 || !inside(w, 0.14) || !inside(e, 0.1)) continue; N[0]++;
    for (const j of [0, 1, 2, 3, 4, 5]) { const q = pot(w, e, j), l2 = dist(w, e); if (q.cut > 35 || l2 < 0.3 || l2 > 1 || q.d > 1.1 || j > 3 && q.cut > 15) continue;
      for (const b2 of [-0.2, 0.1]) { const s2 = { aim: q.aim, power: 0.45, tip: [0, b2] }, r2 = go(r.next, s2); if (!only(r2, 9, j) || clear(r2.next[0]) < 0.3 || r2.paths[0].some((v) => clear([v[1], v[2]]) < 0.15)) continue; N[1]++;
        out.push({ n: sure(r.next, s2, (x) => only(x, 9, j), 0.4), da, cut: r4(p.cut), cut2: r4(q.cut), k, j, t: [r.t, r2.pots[0].t, r2.t].map(r4), rails: r.objRails[9], e, w, end: r2.next[0], c, s, s2 }); } } } }
out.sort((a, b) => b.n - a.n || Math.abs(a.da) - Math.abs(b.da)); const seen = new Set(); for (const x of out) { const q = x.c.join(); if (seen.has(q)) continue; seen.add(q); console.log(JSON.stringify(x)); if (seen.size > 11) break; } console.error(N, out.length);
