// An 8 hangs in some pocket. The easy pocket for the 10 (the wider window: T against B) sends the white on to it (loss); a harder pocket, played at the same speed, leaves the white with an easy 8. node quiz-dont-touch-8.mjs [seed] [want] [secs]; flip with quizkit's flip
import { go, left, ghost, window, clean, rng, dist, r4, HOLES, R, L, W, D } from './quizkit.mjs';
const [seed = '1', want = '5', secs = '50'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(); let n = 0; const C = [0, 0, 0, 0, 0];
const lose = (r) => r.first === 10 && !r.scratch && r.pots.length === 2 && r.pots[0].ball === 10 && r.pots[1].ball === 8, ok = (x, o) => x.cut < 58 && x.d < 1.7 && (x.k < 4 || Math.abs(HOLES[x.k][0] - o[0]) < 1.1 * Math.abs(HOLES[x.k][1] - o[1]));
const IN = [[1, 1], [-1, 1], [1, -1], [-1, -1], [0, 1], [0, -1]];
while (n < +want && Date.now() - t0 < secs * 1000) {
  const o = [U(0.15, L - 0.15), U(0.12, W - 0.12)], c = [U(0.15, L - 0.15), U(0.12, W - 0.12)], s = { 0: c, 10: o }; if (dist(c, o) < 0.25 || dist(c, o) > 0.8) continue;
  const g = [0, 1, 2, 3, 4, 5].map((k) => ghost(c, o, k)).filter((x) => ok(x, o)); if (g.length < 2) continue; C[0]++;
  for (const t of g.filter((t) => t.cut < 36 && g.some((x) => x.k !== t.k && (x.cut > t.cut + 6 || x.d > 2 * t.d)))) { let done = false; for (const p of [0.38, 0.46, 0.55]) {
    const r = go(s, t.a + 0.1, p, [0, 0], 0.03); if (r.pots[0]?.ball !== 10 || r.pots[0].pocket !== t.k) continue; C[1]++;
    const tp = r.pots[0].t, P = r.paths[0].filter((q) => q[0] > tp), hs = [0, 1, 2, 3, 4, 5].filter((h) => h !== t.k && P.some((q) => dist([q[1], q[2]], HOLES[h]) < 0.16)); if (!hs.length) continue; C[2]++;
    for (const h of hs) for (let i = 0; i < 2 && !done; i++) {
      const th = (h > 3 ? U(55, 90) : U(25, 65)) * D, sg = h > 3 && U(0, 1) < 0.5 ? -1 : 1, j = HOLES[h][2] + U(0.35, 0.8) * R, e = [HOLES[h][0] + (IN[h][0] || sg) * Math.cos(th) * j, HOLES[h][1] + IN[h][1] * Math.sin(th) * j], b = { 0: c, 8: e, 10: o };
      const A = window(b, t.a + 0.1, p, lose, 0.5, 0.1); if (!A || A.n < 4) continue; C[3]++;
      for (const x of g) if (x.k !== t.k && x.k !== h && (x.cut > t.cut + 6 || x.d > 2 * t.d) && !done) for (const q of [p, p * 0.85]) { const B = window(b, x.a, q, (r) => clean(r, 10, x.k), 1, 0.1); if (!B || B.n < 4) continue; const T = window(b, t.a + 0.1, p, (r) => r.first === 10 && r.pots[0]?.ball === 10 && r.pots[0].pocket === t.k, 1.5, 0.1); if (!T || T.n < 1.2 * B.n) continue;
        const rb = go(b, B.aim, q), f = left(rb), w = ghost(f[0], f[8], h); if (w.cut > 48 || dist(f[0], f[8]) < 0.22 || dist(f[0], f[8]) > 1.7) continue; C[4]++;
        const K = window(f, w.a, 0.25, (r) => clean(r, 8, h), 1.5, 0.15); if (!K || K.n < 5) continue;
        const ra = go(b, A.aim, p); n++; done = true; console.log(JSON.stringify({ h, balls: r4(b), easy: T.n, A: { k: t.k, cut: +t.cut.toFixed(), ...A, rails: ra.cueRails, pots: ra.pots, end: ra.final[0] }, B: { k: x.k, cut: +x.cut.toFixed(), ...B, end: rb.final[0], t: rb.t }, K: { cut: +w.cut.toFixed(), ...K } })); break; }
    } if (done) break;
  } }
}
console.error(C);
