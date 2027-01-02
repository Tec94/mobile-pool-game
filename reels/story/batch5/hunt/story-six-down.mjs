// Six down: the 1 drops and the white runs too far; stripes shut every pocket for the 4 but a one-rail bank; the white then has the 8. node story-six-down.mjs [seed] [secs]
import { pots } from './quizkit.mjs';
import { start, go, only, gap, sure, pot, banks, inside, dist, r4, HOLES, R, D, L, W } from './chained.mjs';
const { U, rnd, late } = start(), N = [0, 0, 0, 0, 0, 0], out = [], seg = (p, a, b) => { const u = [b[0] - a[0], b[1] - a[1]], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1]) / (u[0] ** 2 + u[1] ** 2))); return dist(p, [a[0] + t * u[0], a[1] + t * u[1]]); };
const ST = [9, 10, 12, 13, 15];
while (!late() && out.length < 8) {
  const o1 = [U(0.25, 2), U(0.15, 0.97)].map(r4), c = [U(0.25, 2), U(0.15, 0.97)].map(r4), d = dist(c, o1); if (d < 0.3 || d > 0.8) continue;
  const k = rnd() * 6 | 0, p = pot(c, o1, k); if (p.cut > 40 || p.cut < 12 || p.d > 0.75) continue; N[0]++;
  const s1 = { aim: p.aim, power: r4(U(0.45, 0.75)), tip: [0, [0.2, 0, 0.3][rnd() * 3 | 0]] }, b1 = { 0: c, 1: o1 }, r1 = go(b1, s1); if (!only(r1, 1, k) || r1.t > 6.5 || sure(b1, s1, (r) => only(r, 1, k)) < 9) continue; const w = r1.next[0]; if (!inside(w, 0.06)) continue; N[1]++;
  let bk, o4, r2; for (let i = 0; i < 60 && !bk && !late(); i++) { o4 = [U(0.3, 1.95), U(0.12, 1)].map(r4); if (dist(w, o4) < 0.3 || dist(w, o4) > 0.9 || gap(r1, o4) < 0.07) continue;
    for (const h of [0, 1, 2, 3, 4, 5]) { const H = HOLES[h], m = [H[0], H[1] < 0.5 ? 2 * (W - R) - H[1] : 2 * R - H[1]], q = pot(w, o4, h, m); if (q.cut > 35 || q.cut < 4 || Math.abs(H[0] - o4[0]) < 0.25 || Math.abs(H[0] - o4[0]) > 1.1) continue;
      for (const power of [0.5, 0.62]) { let run = [], best = []; for (let da = -1.2; da <= 1.25; da += 0.12) { if (pots({ 0: w, 4: o4 }, q.aim + da, power, 4, h)) run.push(q.aim + da); else run = []; if (run.length > best.length) best = [...run]; } if (best.length < 4) continue;
        const s = { aim: r4(best[best.length >> 1]), power, tip: [0, 0] }, r = go({ 0: w, 4: o4 }, s); if (only(r, 4, h) && r.pots[0].railsBefore === 1 && r.t < 7) { bk = { s, k: h, n: best.length, cut: q.cut }; r2 = r; } } } }
  if (!bk) continue; N[2]++; const b0 = { ...b1, 4: o4 }, t1 = { 0: w, 4: o4 }, w2 = r2.next[0];
  // the 8: near straight from there, off both paths
  let e; for (let i = 0; i < 60 && !e; i++) { const o8 = [U(0.2, 2.03), U(0.12, 1)].map(r4); if (gap(r1, o8) < 0.1 || gap(r2, o8) < 0.1 || dist(o8, w2) < 0.25 || dist(o8, w2) > 0.75) continue; const k8 = rnd() * 6 | 0, q = pot(w2, o8, k8); if (q.cut > 18 || q.d > 0.8) continue; const s3 = { aim: q.aim, power: 0.42, tip: [0, -0.1] }, r3 = go({ 0: w2, 8: o8 }, s3); if (only(r3, 8, k8) && sure({ 0: w2, 8: o8 }, s3, (r) => only(r, 8, k8), 0.25) === 9) e = { o8, k8, s3, r3, cut: q.cut }; } if (!e) continue; N[3]++;
  // stripes: one in the way of every pocket the 4 can still go to, off every path that is played
  const P = [r1, r2, e.r3], fine = (q, x) => inside(q, 0.045) && P.every((r) => gap(r, q) > 2.3 * R) && [...Object.values(x), e.o8, o4].every((z) => dist(z, q) > 2.6 * R), x = {}; let bad = false, used = 0;
  const open = () => [0, 1, 2, 3, 4, 5].filter((h) => { const q = pot(w, o4, h); if (q.cut > 72) return false; return ![...Object.values(x), e.o8].some((z) => seg(z, w, q.g) < 2 * R || seg(z, o4, HOLES[h]) < 2 * R); });
  for (let op; (op = open()).length && !bad;) { const h = op[0], q = pot(w, o4, h); let v; for (let i = 0; i < 80 && !v; i++) { const t = U(0.25, 0.85), m = rnd() < 0.5 ? [o4, HOLES[h]] : [w, q.g], z = [m[0][0] + t * (m[1][0] - m[0][0]) + U(-0.02, 0.02), m[0][1] + t * (m[1][1] - m[0][1]) + U(-0.02, 0.02)].map(r4); if (fine(z, x) && dist(z, w) > 0.12) v = z; } if (!v || used >= 5) bad = true; else x[ST[used++]] = v; }
  if (bad) continue; N[4]++; for (let i = 0; used < 5 && i < 400; i++) { const z = [U(0.08, 2.15), U(0.08, 1.04)].map(r4); if (fine(z, x) && Object.values(x).every((y) => dist(y, z) > 0.14)) x[ST[used++]] = z; } if (used < 5) continue;
  const B = { ...b0, 8: e.o8, ...x }, q1 = go(B, s1), q2 = go(q1.next, bk.s), q3 = only(q2, 4, bk.k) && go(q2.next, e.s3); if (!only(q1, 1, k) || !q3 || !only(q3, 8, e.k8) || q1.moved.size > 2 || q2.moved.size > 2) continue; N[5]++;
  out.push({ balls: B, s: [s1, bk.s, e.s3], k: [k, bk.k, e.k8], cut: [+p.cut.toFixed(0), +bk.cut.toFixed(0), +e.cut.toFixed(0)], n: bk.n, t: [q1.pots[0].t, q1.t, q2.pots[0].t, q2.t, q3.pots[0].t, q3.t], w1: w, w2, roll: +dist(c, w).toFixed(2) });
}
for (const o of out) console.log(JSON.stringify(o)); console.error(N);
