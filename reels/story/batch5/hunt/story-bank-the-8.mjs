// You make the 8 straight in; the house rule takes it back: the 8 goes on the foot spot, and from where the cue ball stopped you bank it one rail; it hangs in the jaws before it drops. node story-bank-the-8.mjs [seed] [secs]
import { start, go, only, pot, inside, dist, r4, HOLES, R, L, W } from './chained.mjs';
const { U, rnd, late } = start(), out = [], SPOT = [0.75 * L, W / 2].map(r4), clear = (p) => Math.min(...HOLES.map((h) => dist(h, p))); let n = 0;
while (!late()) {
  const k = [0, 2, 4, 5][rnd() * 4 | 0], e = [U(0.15, 1.5), U(0.15, W - 0.15)].map(r4), c = [U(0.3, 1.9), U(0.15, W - 0.15)].map(r4), p = pot(c, e, k), l = dist(c, e); if (p.cut > 25 || p.d < 0.3 || p.d > 0.8 || l < 0.3 || l > 0.8 || (k > 3 && Math.abs(HOLES[k][1] - e[1]) < 0.75 * p.d)) continue;
  for (const power of [0.35, 0.5]) for (const t of [-0.3, 0, 0.25]) {
    const s = { aim: p.aim, power, tip: [0, t] }, r = go({ 0: c, 8: e }, s); if (!only(r, 8, k) || r.t > 7 || !inside(r.next[0], 0.15) || clear(r.next[0]) < 0.25) continue; const w = r.next[0], b = { 0: w, 8: SPOT }, lw = dist(w, SPOT); if (lw < 0.3 || lw > 1.1) continue;
    for (const h of [0, 1, 2, 3, 4, 5]) for (const rail of [0, 1, 2, 3]) {
      if (h === k) continue; const H = HOLES[h], m = [[2 * R - H[0], H[1]], [2 * (L - R) - H[0], H[1]], [H[0], 2 * R - H[1]], [H[0], 2 * (W - R) - H[1]]][rail]; if ([H[0] < 0.1, H[0] > L - 0.1, H[1] < 0.1, H[1] > W - 0.1][rail]) continue; const q = pot(w, SPOT, h, m); if (q.cut > 45) continue; n++;
      for (const pw of [0.3, 0.38, 0.46, 0.55]) for (let da = -1.5; da <= 1.5; da += 0.1) {
        const s2 = { aim: r4(q.aim + da), power: pw, tip: [0, 0] }, r2 = go(b, s2); if (!only(r2, 8, h) || clear(r2.next[0]) < 0.2 || r2.pots[0].railsBefore > 5 || dist(r2.objRailAt[8], H) < 0.35) continue;
        const P = r2.paths[r2.ids.indexOf(8)], t0 = P.find((v) => Math.hypot(v[1] - H[0], v[2] - H[1]) < 0.12)?.[0], t8 = r2.pots[0].t, hang = t8 - t0; if (!(hang > 0.45)) continue;
        out.push({ v: hang * 3 - Math.max(0, t8 - 4.5) - r2.t / 10 - q.cut / 60, hang: r4(hang), k, h, rail, cut: [p.cut, q.cut].map(Math.round), t: [r.pots[0].t, r.t, t8, r2.t], rb: r2.pots[0].railsBefore, w, w2: r2.next[0], balls: { 0: c, 8: e }, s: [s, s2] }); } } } }
out.sort((a, b) => b.v - a.v); const seen = {}; let z = 0; for (const x of out) { const q = x.balls[8].join(); if (seen[q]) continue; seen[q] = 1; console.log(JSON.stringify(x)); if (++z > 24) break; } console.error(n, out.length);
