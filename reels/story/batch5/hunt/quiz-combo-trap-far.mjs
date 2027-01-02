// quiz-combo-trap after review 39: the same cue ball and combo, but the plain cut 2 to 3 ft from its pocket. Does it still win clearly (200 noisy tries, Regular) and drop with the same half degree of error? node quiz-combo-trap-far.mjs [seed] [secs]
import { go, ghost, open, rng, dist, r4, HOLES, R, L, W } from './quizkit.mjs'; import { noisyGo, gap } from './quiz-cut-or-bank.mjs';
const [seed = '1', secs = '55'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(), P = 0.5, C = [0, 0, 0, 0], B = { 0: [0.7664, 0.4006], 4: [1.2733, 0.66], 6: [1.5722, 0.7982] }, best = [];
while (Date.now() - t0 < secs * 1000) {
  const two = [U(0.1, L - 0.1), U(0.09, W - 0.09)], k = U(0, 6) | 0, dc = dist(two, B[0]), run = dist(two, HOLES[k]); if (run < 0.68 || run > 0.92 || dc < 0.25 || dc > 0.75 || dist(two, B[4]) < 0.15 || dist(two, B[6]) < 0.15) continue;
  const b = { ...B, 2: two }, g = ghost(B[0], two, k); if (g.cut < 24 || g.cut > 48 || !open(b, B[0], g.g, [0, 2]) || !open(b, two, HOLES[k], [0, 2])) continue; C[0]++;
  const ok = (r) => r.first === 2 && !r.scratch && r.pots.length === 1 && r.pots[0].ball === 2 && r.pots[0].pocket === k; let lo = null, hi = null;
  for (let a = g.a - 2.5; a <= g.a + 2.5; a += 0.1) if (ok(go(b, a, P))) { lo ??= a; hi = a; } if (lo === null || hi - lo < 1) continue; const mid = +((lo + hi) / 2).toFixed(3); C[1]++;
  const off = [0.5, -0.5].map((e) => [e, go(b, mid + e, P)]).filter(([, r]) => ok(r) && gap(r.final[0]) > 0.2); if (!off.length) continue; C[2]++;
  const V = rng(1); let n = 0; for (let i = 0; i < 60; i++) { const r = noisyGo(b, mid, P, V); n += r.first === 2 && !r.scratch && r.pots.some((p) => p.ball === 2 && p.pocket === k); } if (n < 39) continue; C[3]++;
  const X = rng(1); let m = 0; for (let i = 0; i < 200; i++) { const r = noisyGo(b, mid, P, X); m += r.first === 2 && !r.scratch && r.pots.some((p) => p.ball === 2 && p.pocket === k); }
  best.push({ two: r4({ 2: two })[2], k, ft: +(run / 0.3048).toFixed(2), cueFt: +(dc / 0.3048).toFixed(2), cut: +g.cut.toFixed(0), mid, win: +(hi - lo).toFixed(1), n200: m, err: off.map(([e]) => e), cue: off.map(([, r]) => r.final[0].map((x) => +x.toFixed(2)).join()) });
}
console.error(C); best.sort((a, b) => b.ft * b.cut - a.ft * a.cut); for (const x of best.filter((x) => x.n200 >= 130).slice(0, 25)) console.log(JSON.stringify(x));
