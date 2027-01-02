// One-rail kick at the mirror image of a hanging 4: at 45% the cue ball rolls into the rail and runs long, at 90% it still slides and comes off true. Same aim. node skill-mirror-kick.mjs [seed] [want] [secs] [k]
import { D, HOLES, R, L, W, go, rng, r4, near } from './kit_b.mjs';
const [seed = '1', want = '4', secs = '50', K = ''] = process.argv.slice(2), U = rng(seed), t0 = Date.now(), C = [0, 0, 0, 0]; let n = 0;
while (n < +want && Date.now() - t0 < secs * 1000) {
  const k = K ? +K : U(0, 4) | 0, h = HOLES[k], sx = k % 2 ? -1 : 1, sy = k > 1 ? -1 : 1, j = h[2] + U(0.3, 1.2) * R, th = U(20, 70) * D, o = [h[0] + sx * j * Math.cos(th), h[1] + sy * j * Math.sin(th)].map(r4);
  const side = U(0, 1) < 0.75, c = [U(0.2, L - 0.2), U(0.15, W - 0.15)].map(r4), m = side ? [o[0], k > 1 ? 2 * R - o[1] : 2 * (W - R) - o[1]] : [k % 2 ? 2 * R - o[0] : 2 * (L - R) - o[0], o[1]], a = Math.atan2(m[1] - c[1], m[0] - c[0]);   // the rail across the table from the ball
  const dist = Math.hypot(m[0] - c[0], m[1] - c[1]); if (dist > 2.1) continue; const b = { 0: c, 4: o }; C[0]++;
  const ok = (r) => r.pots.length === 1 && r.pots[0].ball === 4 && r.pots[0].k === k && r.rails.length && r.rails[0][0] === 0 && r.rails.filter((v) => !v[0] && v[3] < r.hitT).length === 1, A = a / D;
  for (const p of [0.9, 0.8, 1]) { if (!ok(go(b, A, p))) continue; C[1]++; const win = [-0.45, -0.3, -0.15, 0.15, 0.3, 0.45].filter((e) => ok(go(b, A + e, p))).length; if (win < 3) continue; C[2]++;
    const q = go(b, A, 0.45, [0, 0], 5); if (q.first > 0 || q.scratch) continue; C[3]++; const P = q.paths[0], f = q.rails[0];
    const gap = near(P, o); n++; console.log(JSON.stringify({ balls: b, k, side, aim: r4(A), p, win, rail: f.slice(1).map((v) => +v.toFixed(3)), mirror: m.map(r4), gap: +gap.toFixed(3), rails: q.rails.slice(0, 3).map((v) => v.slice(1).map((z) => +z.toFixed(2))), slowEnd: q.end[0], t: q.t, fast: go(b, A, p).end[0], potT: go(b, A, p).pots[0].t })); break; }
}
console.error(C);
