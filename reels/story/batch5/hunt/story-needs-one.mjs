// League 9-ball: his 8 rattles and hangs by corner 0; you roll it in and get on the 9, then cut the 9 to the far corner. node story-needs-one.mjs [seed] [secs]
import { start, go, only, gap, sure, pot, inside, dist, r4, HOLES } from './chained.mjs';
const { U, late } = start(), N = [0, 0, 0, 0], out = [], k = 0, h = HOLES[k];
const near = (r, id) => r.paths[r.ids.indexOf(id)].map((x) => dist(x.slice(1), h));
while (!late()) {
  const o = [U(0.8, 1.3), U(0.35, 0.8)].map(r4), a = Math.atan2(o[1] - h[1], o[0] - h[0]) + U(-0.5, 0.5), m = U(0.35, 0.7), c = [o[0] + m * Math.cos(a), o[1] + m * Math.sin(a)].map(r4); if (!inside(c)) continue; const p = pot(c, o, k); let s1, r1;
  for (let da = -1.4; da <= 1.4 && !s1; da += 0.14) for (const power of [0.45, 0.6, 0.75]) { const s = { aim: r4(p.aim + da), power }, r = go({ 0: c, 8: o }, s); if (r.pots.length || !r.next[0] || r.objRails[8] < 2 || r.t > 6) continue;
    const q = near(r, 8), i = q.findIndex((d) => d < 0.14); if (i < 0 || Math.max(...q.slice(i)) > 0.2 || q.at(-1) > 0.125 || q.at(-1) < 0.07) continue; s1 = s; r1 = r; break; } if (!s1) continue; N[0]++;
  const e = r1.next[8], w = r1.next[0], p2 = pot(w, e, k); if (p2.cut > 50 || dist(w, e) < 0.3 || dist(w, e) > 1.3) continue; N[1]++;
  for (const power of [0.3, 0.4, 0.5, 0.6]) for (const v of [-0.2, 0, 0.25]) for (const da of [-1, 0, 1]) { if (late()) break; const s2 = { aim: r4(p2.aim + da), power, tip: [0, v] }, r2 = go(r1.next, s2); if (!only(r2, 8, k) || !r2.next[0] || r2.cueRails < 1 || r2.t > 5.5 || !inside(r2.next[0], 0.15)) continue; N[2]++; const c3 = r2.next[0];
    for (let y = 0; y < 12; y++) { const o9 = [U(0.6, 1.5), U(0.2, 0.95)].map(r4), k3 = [1, 3][y % 2], p3 = pot(c3, o9, k3); if (p3.cut < 15 || p3.cut > 42 || p3.d < 0.85 || dist(c3, o9) < 0.35 || dist(c3, o9) > 1 || gap(r1, o9) < 0.08 || gap(r2, o9) < 0.08) continue;
      for (const q of [0.4, 0.5]) for (const db of [-0.3, 0, 0.3]) { const b3 = { 0: c3, 9: o9 }, s3 = { aim: r4(p3.aim + db), power: q }, r3 = go(b3, s3); if (!only(r3, 9, k3) || HOLES.some((x) => gap(r3, x, [9]) < 0.13)) continue; const n = sure(b3, s3, (r) => only(r, 9, k3), 0.2); if (n < 9) continue; N[3]++;
        out.push({ n, lip: r4(dist(e, h)), d9: r4(p3.d), cut: Math.round(p3.cut), k3, rails: r2.cueRails, balls: { 0: c, 8: o, 9: o9 }, s: [s1, s2, s3], t: [r1.bbs[0][2], r1.t, r2.pots[0].t, r2.t, r3.pots[0].t, r3.t], n2: sure(r1.next, s2, (r) => only(r, 8, k)) }); } } } }
out.sort((a, b) => b.n2 - a.n2 || b.d9 - a.d9); const seen = new Set(); for (const x of out) { const q = JSON.stringify(x.balls[0]); if (!seen.has(q)) { seen.add(q); console.log(JSON.stringify(x)); } } console.error(N, out.length);
