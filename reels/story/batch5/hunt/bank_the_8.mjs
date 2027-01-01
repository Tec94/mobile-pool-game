// Your last ball drops and leaves the 8 dead straight in a corner; from there the 8 goes one rail into another pocket. node bank_the_8.mjs [seed] [secs]
import { banks, start, go, only, gap, sure, pot, inside, dist, r4, HOLES, R, D } from './chained.mjs';
const { U, rnd, late } = start(), out = []; let N = 0;
while (!late()) {
  const c = [U(0.3, 1.9), U(0.2, 0.95)].map(r4), o = [U(0.3, 1.9), U(0.15, 0.97)].map(r4), k = (rnd() * 6) | 0; if (dist(c, o) < 0.35 || dist(c, o) > 1) continue; const p = pot(c, o, k); if (p.cut > 40 || p.d < 0.25 || p.d > 0.9) continue;
  const s1 = { aim: p.aim, power: r4(U(0.28, 0.5)), tip: [0, [0, 0.2, -0.2][rnd() * 3 | 0]] }, r1 = go({ 0: c, 3: o }, s1); if (!only(r1, 3, k) || r1.t > 4.5) continue; const w = r1.next[0];
  for (const h of [0, 1, 2, 3]) for (const dd of [0.3, 0.42, 0.55]) {
    const H = HOLES[h], l = dist(w, H); if (l < 0.6 || l > 1.25) continue; const e = [H[0] + (w[0] - H[0]) * dd / l, H[1] + (w[1] - H[1]) * dd / l].map(r4); if (!inside(e, 0.12) || gap(r1, e) < 0.09) continue; N++;
    const b = { 0: w, 8: e }, m = banks(b, 8, { not: [h] })[0]; if (!m) continue;
    out.push({ n: m.n, sure: sure(b, m.s, (r) => only(r, 8, m.k)), balls: { 0: c, 3: o, 8: e }, s1, k1: k, t1: r1.pots[0].t, rest1: r1.t, w, easy: h, s2: m.s, k2: m.k, t2: m.t, rest2: m.rest, cut: m.cut });
  }
}
out.sort((a, b) => b.sure - a.sure || b.n - a.n); for (const x of out.slice(0, 7)) console.log(JSON.stringify(x)); console.error(N, out.length);
