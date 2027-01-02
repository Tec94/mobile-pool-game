// One cut, two aims from the same spot: A through the contact point (the point of the 7 farthest from the pocket), B through the ghost ball's center, half a ball behind it. No allowance in either. A misses wide, B drops, also 0.15 degrees and 10% of speed off. node skill-aim-at-the-spot.mjs [seed] [want] [secs]
import { D, HOLES, R, L, W, go, rng, r4, dress } from './kit_b.mjs';
const [seed = '1', want = '4', secs = '50'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(), C = [0, 0, 0, 0, 0]; let n = 0;
const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) / D, d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), px = (p) => [779.9 - 601 * p[1], 1595.6 - 601 * p[0]].map(Math.round);
const safe = (r) => !r.scratch && r.paths[0].every((p) => HOLES.every((h) => d([p[1], p[2]], h) > 0.17));
while (n < +want && Date.now() - t0 < secs * 1000) {
  const k = U(0, 1) < 0.5 ? 1 : 3, h = HOLES[k], o = [U(1.45, 1.85), U(0.2, 0.92)].map(r4), dp = d(o, h); if (dp < 0.5 || dp > 0.8) continue;
  const u = ang(o, h), cut = U(38, 48), s = U(0, 1) < 0.5 ? 1 : -1, q = U(0.5, 0.8), at = (m) => [o[0] - m * R * Math.cos(u * D), o[1] - m * R * Math.sin(u * D)], G = at(2), P = at(1), c = [G[0] - q * Math.cos((u + s * cut) * D), G[1] - q * Math.sin((u + s * cut) * D)].map(r4);
  if (c[0] < 0.45 || c[0] > 1.35 || c[1] < 0.15 || c[1] > W - 0.15) continue; C[0]++;
  const a = r4(ang(c, P)), b = r4(ang(c, G)), core = { 0: c, 7: o };
  for (const p of [0.45, 0.5, 0.55]) {
    const B = go(core, b, p, [0, 0], 10), in7 = (r) => r.pots.length === 1 && r.pots[0].ball === 7 && r.pots[0].k === k && r.rails.every((v) => v[0] !== 7); C[1]++; if (!in7(B) || !safe(B)) continue; C[2]++;
    if (![[0.15, 1], [-0.15, 1], [0, 0.9], [0, 1.1]].every(([x, f]) => in7(go(core, b + x, p * f)))) continue; C[3]++;
    const A = go(core, a, p, [0, 0], 10), rl = A.rails.find((v) => v[0] === 7); if (!rl || A.pots.length || !safe(A)) continue; const miss = d([rl[1], rl[2]], h); if (miss < 0.2) continue;
    const T = dress(U, core, [...A.paths[0], ...A.paths[7], ...B.paths[0], ...B.paths[7]], [1, 5, 8, 10, 11, 14], [k === 3 ? [330, 300, 840, 560] : [60, 300, 540, 560]], 0.1); if (!T) continue; const a2 = go(T, a, p), b2 = go(T, b, p); if (a2.pots.length || !in7(b2)) continue; C[4]++; n++;
    const dir = (r) => { const g = r.at; return ang(g, o); }; console.log(JSON.stringify({ k, s, p, a, b, cut: +cut.toFixed(1), cutA: +Math.abs(dir(A) - a).toFixed(1), offA: +(dir(A) - u).toFixed(1), miss_in: +(miss / 0.0254).toFixed(1), rail: [rl[1], rl[2]].map(r4), dp: r4(dp), q: r4(q), tA: [A.hitT, rl[3], A.t], tB: [B.hitT, B.pots[0].t, B.t], px: { c: px(c), o: px(o), rail: px([rl[1], rl[2]]), endA: px(A.end[0]), end7: px(A.end[7]), endB: px(B.end[0]) }, atA: A.at.map(r4), P: P.map(r4), G: G.map(r4), balls: T })); break;
  }
}
console.error(C);
