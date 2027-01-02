// A 38 to 60 degree cut on the 8 from deep that touches the corner twice, hangs there 0.3 s or more and drops. node story-split-it.mjs [seed] [secs]
import { start, go, only, pot, dist, r4, HOLES } from './chained.mjs';
const { U, rnd, late } = start(), out = []; const clear = (p) => Math.min(...HOLES.map((h) => dist(h, p)));
while (!late()) {
  const h = HOLES[1], o = [U(0.75, 1.25), U(0.4, 0.95)].map(r4), c = [U(0.25, 1.1), U(0.12, 1.0)].map(r4), p = pot(c, o, 1), l = dist(c, o); if (p.cut < 38 || p.cut > 60 || p.d < 1.05 || l < 0.35 || l > 1.0) continue;
  for (const power of [0.42, 0.5]) for (let da = -1; da <= 1; da += 0.1) {
    const s = { aim: r4(p.aim + da), power, tip: [0, 0] }, b = { 0: c, 8: o }, r = go(b, s); if (!only(r, 8, 1) || r.objRails[8] !== 2) continue; if (dist(r.objRailAt[8], h) > 0.13 || clear(r.next[0]) < 0.25) continue;
    const q = r.paths[r.ids.indexOf(8)], near = q.filter((v) => dist(v.slice(1), h) < 0.13).length * 0.01;
    const n = [[-0.05, 1], [0.05, 1], [0, 0.98], [0, 1.02]].filter(([d, f]) => only(go(b, { ...s, aim: s.aim + d, power: power * f }), 8, 1)).length;
    const out1 = [-0.3, -0.2, -0.1, 0.1, 0.2, 0.3].map((d) => only(go(b, { ...s, aim: s.aim + d }), 8, 1) ? 1 : 0).join('');
    if (near < 0.3) continue; out.push({ n, near: r4(near), out1, at: r.objRailAt[8].map(r4), t: [r.bbs[0][2], r.pots[0].t, r.t], cut: r4(p.cut), d: r4(p.d), rc: r.cueRails, end: r.next[0], balls: b, s }); } }
out.sort((a, b) => b.n - a.n || b.near - a.near); const seen = new Set(); for (const x of out) { const q = x.balls[8].join(); if (seen.has(q)) continue; seen.add(q); console.log(JSON.stringify(x)); if (seen.size > 11) break; } console.error(out.length);
