// The 2 hangs bottom right (corner 0), his 13 hides it. The plain mirror kick off the left rail passes it and touches nothing; a glance off your own 6 sends the white into it. node quiz-kick-or-carom.mjs [seed] [want] [secs]
import { go, ghost, window, rng, dist, r4, open, HOLES, R, L, W, D } from './quizkit.mjs';
import { sim, HOUSE } from '../../../tools/lib.mjs';
const [seed = '1', want = '5', secs = '50'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(); let n = 0; const C = [0, 0, 0, 0, 0], ALL = [0, 1, 2, 3, 4, 5], ang = (p, q) => Math.atan2(q[1] - p[1], q[0] - p[0]) / D;
const steep = (o, k) => k > 3 && Math.abs(HOLES[k][0] - o[0]) > 1.3 * Math.abs(HOLES[k][1] - o[1]);
const good = (r) => r.first === 6 && !r.scratch && r.pots.length === 1 && r.pots[0].ball === 2;
while (n < +want && Date.now() - t0 < secs * 1000) {
  const th = U(25, 65) * D, j = HOLES[0][2] + U(0.35, 0.8) * R, t = [HOLES[0][0] + Math.cos(th) * j, HOLES[0][1] + Math.sin(th) * j], c = [U(1.0, 2.0), U(0.15, 0.95)], d = dist(c, t), q = U(0.3, 0.6), s = [c[0] + q * (t[0] - c[0]), c[1] + q * (t[1] - c[1])];
  const m = 2 * (W - R) - t[1], ak = ang(c, [t[0], m]), x = c[0] + (t[0] - c[0]) * (W - R - c[1]) / (m - c[1]), rl = [x, W - R]; if (x < 0.25 || Math.abs(x - HOLES[5][0]) < 0.14) continue;
  const b0 = { 0: c, 2: t, 13: s }; if (!open(b0, c, rl, [0]) || !open(b0, rl, t, [0, 2])) continue; C[0]++;
  let kp = 0; for (const p of [0.35, 0.42, 0.5]) if ([-0.15, 0, 0.15].every((e) => { const r = sim(b0, { ang: (ak + e) * D, speed: p * HOUSE.maxSpeed, a: 0, b: 0 }, 0.05); return !r.bbs.length && !r.scratch; })) { kp = p; break; }
  if (!kp) continue; C[1]++;
  for (let i = 0; i < 40; i++) {
    const o = [U(0.12, 1.8), U(0.04, 0.35)], b = { ...b0, 6: o }; if (Math.min(dist(o, c), dist(o, t), dist(o, s)) < 0.18 || !open(b, c, o, [0, 6]) || !open(b, o, t, [6, 2]) || !open(b, rl, t, [0, 2], 0.09) || !open(b, c, rl, [0], 0.09)) continue;
    if (ALL.some((k) => { const g = ghost(c, o, k); return g.cut < 62 && !steep(o, k) && open(b, o, HOLES[k], [6], 1.9 * R); })) continue; C[2]++;      // the 6 itself has no pocket
    const a = ang(c, o), span = Math.asin(2 * R / dist(c, o)) / D; let best = null;
    for (const p of [0.35, 0.45, 0.55]) { let g = null; for (let e = -span; e <= span; e += span / 14) if (good(go(b, a + e, p))) { g = a + e; break; } if (g === null) continue; const w = window(b, g, p, good, 1.2, 0.1); if (w && w.n >= 9 && (!best || w.n > best.n)) best = w; }
    if (!best) continue; C[3]++;
    const K = sim(b, { ang: ak * D, speed: kp * HOUSE.maxSpeed, a: 0, b: 0 }, 0.005); if (K.bbs.length || K.scratch) continue; const miss = Math.min(...K.paths[0].map((v) => dist([v[1], v[2]], t))); if (miss > 0.11) continue;
    const kw = window(b, ak, kp, (r) => r.first === 2, 4, 0.1), r = go(b, best.aim, best.power); n++; console.log(JSON.stringify({ balls: r4(b), kick: { aim: +ak.toFixed(3), power: kp, rail: +x.toFixed(3), past_mm: +((miss - 2 * R) * 1000).toFixed(), end: K.final[0].map((v) => +v.toFixed(4)), t: K.t, win: kw }, carom: { ...best, pot: r.pots, end: r.final, t: r.t } })); break;
  }
}
console.error(C);
