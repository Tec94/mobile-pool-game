// He rattles a hanger; you miss; he makes a long thin cut, the hanger, and banks the 8 cross side. node missed_then_bet.mjs [seed] [secs]
import { start, go, only, gap, sure, pot, banks, inside, dist, r4, HOLES, R, D, L, W } from './chained.mjs';
const { U, rnd, late } = start(), N = [0, 0, 0, 0, 0, 0], out = [], k = 3, h = HOLES[k];
while (!late()) {
  const a = U(-85, -5) * D - Math.PI / 2, o = [h[0] + 0.3 * Math.cos(a - 0), h[1] + 0.3 * Math.sin(a)].map(r4); if (!inside(o, 0.06)) continue;     // his easy stripe, a foot from the corner
  const c = [o[0] - U(0.3, 0.7) * Math.cos(Math.atan2(h[1] - o[1], h[0] - o[0]) + U(-0.3, 0.3)), o[1] - U(0.3, 0.7) * Math.sin(Math.atan2(h[1] - o[1], h[0] - o[0]) + U(-0.3, 0.3))].map(r4); if (!inside(c)) continue; const p = pot(c, o, k); let s1, r1;
  for (let da = -3; da <= 3 && !s1; da += 0.25) { const s = { aim: r4(p.aim + da), power: 0.85 }, r = go({ 0: c, 9: o }, s); if (!r.pots.length && r.next[9] && dist(r.next[9], h) < 0.14 && r.objRails[9] > 1 && r.next[0] && r.t < 6.5) { s1 = s; r1 = r; } } if (!s1) continue; N[0]++; const e = r1.next[9];
  for (let q = 0; q < 150 && !late(); q++) {          // your shot: a solid that stays up by a little
    const w = r1.next[0], t = U(0, 2 * Math.PI), d = U(0.3, 0.7), o2 = [w[0] + d * Math.cos(t), w[1] + d * Math.sin(t)].map(r4), k2 = [0, 1, 2, 4, 5][rnd() * 5 | 0], p2 = pot(w, o2, k2); if (!inside(o2) || p2.cut > 40 || p2.d > 0.9 || p2.d < 0.3 || gap(r1, o2) < 0.07) continue;
    const s2 = { aim: r4(p2.aim + (rnd() < 0.5 ? -1 : 1) * U(0.8, 1.6)), power: 0.45 }, b2 = { ...r1.next, 2: o2 }, r2 = go(b2, s2), near = r2.paths[r2.ids.indexOf(2)].reduce((m, x) => Math.min(m, dist(x.slice(1), HOLES[k2])), 9); if (r2.pots.length || r2.first !== 2 || r2.moved.has(9) || near > 0.22 || r2.t > 5.5) continue; N[1]++;
    for (let z = 0; z < 120 && !late(); z++) {       // his long cut
      const w3 = r2.next[0], o3 = [U(0.3, 1.9), U(0.1, 1.02)].map(r4), k3 = [0, 1, 2][rnd() * 3 | 0], p3 = pot(w3, o3, k3); if (dist(w3, o3) < 0.3 || p3.cut < 25 || p3.cut > 62 || p3.d < 0.9 || gap(r1, o3) < 0.07 || gap(r2, o3) < 0.07) continue;
      const b3 = { ...r2.next, 10: o3 }, s3 = { aim: p3.aim, power: 0.55, tip: [0, [0, 0.2][rnd() * 2 | 0]] }, r3 = [-0.1, 0, 0.1].map((x) => [x, go(b3, { ...s3, aim: r4(s3.aim + x) })]).find(([, r]) => only(r, 10, k3) && !r.moved.has(9) && !r.moved.has(2) && r.t < 6.5); if (!r3) continue; s3.aim = r4(s3.aim + r3[0]); N[2]++;
      const w4 = r3[1].next[0], p4 = pot(w4, e, k); if (p4.cut > 60) continue;
      for (const power of [0.25, 0.4, 0.55]) for (const v of [-0.25, 0, 0.25]) { const s4 = { aim: p4.aim, power, tip: [0, v] }, r4_ = go(r3[1].next, s4); if (!only(r4_, 9, k) || r4_.moved.has(2) || r4_.t > 5) continue; N[3]++;
        for (let y = 0; y < 8 && !late(); y++) { const o8 = [U(0.75, 1.5), U(0.25, 0.87)].map(r4), rs = [r1, r2, r3[1], r4_]; if (rs.some((r) => gap(r, o8) < 0.07)) continue; const l = dist(o8, r4_.next[0]); if (l < 0.25 || l > 0.9) continue; N[4]++;
          const b5 = { ...r4_.next, 8: o8 }, m = banks(b5, 8, { not: [0, 1, 2, 3], powers: [0.5], most: 50, step: 0.07 })[0]; if (!m) continue;
          out.push({ n: m.n, sure: sure(b5, m.s, (r) => only(r, 8, m.k)), cut: p3.cut, long: p3.d, balls: { 0: c, 9: o, 2: o2, 10: o3, 8: o8 }, s: [s1, s2, s3, s4, m.s], k: [k, k2, k3, k, m.k], rest: rs.map((r) => r.t), near }); } } } } }
out.sort((a, b) => b.sure - a.sure || b.n - a.n); for (const x of out.slice(0, 5)) console.log(JSON.stringify(x)); console.error(N, out.length);
