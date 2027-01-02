// Gary's 10 drifts off the right rail, hits the end rail beside corner 1 and stays out; your 4 runs down that rail to corner 0; then the 8 up it, from farther back than his 10, into his corner. One power. node story-table-roll.mjs [seed] [secs]
import { start, go, only, gap, sure, pot, inside, dist, r4, HOLES, L } from './chained.mjs';
// free: the ball reaches the pocket's own jaws before it touches any rail
const free = (r, id, k) => !r.objRailAt?.[id] || dist(r.objRailAt[id], HOLES[k]) < 0.06;
const { U, rnd, late } = start(), N = [0, 0, 0, 0, 0], out = [], h = HOLES[1];
while (!late()) {
  const o = [U(1.45, 1.7), U(0.055, 0.1)].map(r4), cut = U(-30, 0) * Math.PI / 180, m = U(0.3, 0.6), c = [o[0] - m * Math.cos(cut), o[1] - m * Math.sin(cut)].map(r4); if (!inside(c, 0.1)) continue;
  const p = pot(c, o, 1), power = r4(U(0.33, 0.5)), tip = [0, [0, -0.2, 0.2][rnd() * 3 | 0]];
  for (let da = -4; da <= 4; da += 0.3) { const s1 = { aim: r4(p.aim + da), power, tip }, r1 = go({ 0: c, 10: o }, s1), at = r1.objRailAt?.[10]; if (r1.pots.length || !r1.next[0] || r1.first !== 10 || !at || L - at[0] > 0.06 || at[1] < 0.09 || at[1] > 0.18) continue; N[0]++;
    const e = r1.next[10], lip = dist(e, h); if (lip < 0.18 || lip > 0.7 || e[1] < 0.17 || r1.t > 6.5) continue; N[1]++; const w = r1.next[0];
    for (let q = 0; q < 8 && !late(); q++) { const o4 = [U(0.6, 1.0), U(0.05, 0.11)].map(r4), p4 = pot(w, o4, 0); if (p4.cut > 30 || gap(r1, o4) < 0.07) continue; N[2]++;
      for (const v of [-0.25, 0, 0.25]) for (const db of [-0.45, -0.3, -0.15, 0, 0.15, 0.3, 0.45]) { const b2 = { ...r1.next, 4: o4 }, s2 = { aim: r4(p4.aim + db), power, tip: [0, v] }, r2 = go(b2, s2); if (!only(r2, 4, 0) || !free(r2, 4, 0) || r2.moved.has(10) || !r2.next[0] || r2.t > 6.5 || !inside(r2.next[0], 0.1) || r2.next[0][0] > 1.05 || gap(r2, HOLES[0], [4, 10]) < 0.13) continue; const n = sure(b2, s2, (r) => only(r, 4, 0), 0.1); if (n < 5) continue; N[3]++; const w3 = r2.next[0];
        for (let y = 0; y < 10; y++) { if (out.at(-1)?.balls[0] === c && out.length > 30 && out.at(-30)?.balls[0] === c) break; const o8 = [U(1.24, o[0] - 0.13), U(0.05, 0.11)].map(r4), p8 = pot(w3, o8, 1); if (p8.cut > 30 || dist(w3, o8) < 0.25 || gap(r1, o8) < 0.065 || gap(r2, o8) < 0.065) continue;
          for (const dc of [-0.45, -0.3, -0.15, 0, 0.15, 0.3, 0.45]) { const b3 = { ...r2.next, 8: o8 }, s3 = { aim: r4(p8.aim + dc), power, tip: [0, 0] }, r3 = go(b3, s3); if (!only(r3, 8, 1) || !free(r3, 8, 1) || r3.moved.has(10) || HOLES.some((x) => gap(r3, x, [8, 10]) < 0.11)) continue; const n3 = sure(b3, s3, (r) => only(r, 8, 1), 0.1); if (n3 < 5) continue; N[4]++;
            out.push({ n: n + n3, power, wide: r4(at[1]), lip: r4(lip), cut: [p.cut, p4.cut, p8.cut].map(Math.round), d: [dist(o, h), p4.d, p8.d].map(r4), balls: { 0: c, 4: o4, 8: o8, 10: o }, s: [s1, s2, s3], t: [r1.bbs[0][2], r1.t, r2.pots[0].t, r2.t, r3.pots[0].t, r3.t] }); break; } } } } } }
out.sort((a, b) => b.n - a.n); const seen = new Set(); for (const x of out) { const q = JSON.stringify(x.balls[0]); if (!seen.has(q)) { seen.add(q); console.log(JSON.stringify(x)); } } console.error(N, out.length);
