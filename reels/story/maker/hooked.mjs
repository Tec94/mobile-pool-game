// Maker reel 3, "Hooked": one aim, three spins at the app's full tip (0.33). No spin hits nothing, left hits the blocker, right pots the 1.
// node reels/story/maker/hooked.mjs [seconds] [seed] : prints the best layout (most aims and speeds that keep all three)
import { run, table, shotOf } from '../../tools/sweep.mjs'; import { HOLES } from '../../tools/lib.mjs'; const SA = await import('../../../src/ai/shot-ai.ts');
const secs = +(process.argv[2] ?? 60), rnd = SA.rng(+(process.argv[3] ?? 1)), U = (a, b) => a + rnd() * (b - a), t0 = Date.now(), d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), r4 = (v) => +v.toFixed(4); let best = null, n = 0;
const go = (balls, aim, speed, a, dt = 0) => { const sp = { balls, aim: r4(aim), speed, tip: [a, 0] }, t = table(sp); return run(t.B, t.ids, shotOf(sp), undefined, dt); };
const three = (balls, aim, speed) => { const p = go(balls, aim, speed, 0), l = go(balls, aim, speed, -0.33), r = go(balls, aim, speed, 0.33); return p.first === -1 && !p.scratch && l.first === 2 && !l.pots.length && r.first === 1 && r.pots.length === 1 && r.pots[0].ball === 1 && !r.scratch; };
const near = (path, q) => Math.min(...path.map((v) => d([v[1], v[2]], q)));
while (Date.now() - t0 < secs * 1000) { n++;
  const c = [r4(U(0.8, 1.5)), r4(U(0.2, 0.9))], aim = 180 + U(-25, 25), speed = r4(U(2, 3)), F = { 0: c, 9: [2.2, 0.03] };
  const P = [0, -0.33, 0.33].map((a) => go(F, aim, speed, a, 0.01).paths[0]);
  for (const k of [1, 3]) { const h = HOLES[k], w = U(0, 2 * Math.PI), o = [r4(h[0] - Math.abs(0.12 * Math.cos(w))), r4(h[1] + (k === 3 ? -1 : 1) * Math.abs(0.12 * Math.sin(w)))]; if (o[0] > 2.17 || o[1] < 0.04 || o[1] > 1.08) continue;
    if (near(P[2], o) > 0.06 || near(P[0], o) < 0.12 || near(P[1], o) < 0.12) continue;
    // the blocker: on the left-spin path after the rail, on the straight line from the white to the 1, clear of the other two paths
    const i = P[1].findIndex((v, j) => j > 2 && P[1][j + 1] && P[1][j + 1][1] > v[1]);
    for (const v of P[1].slice(i + 5)) { const b = [r4(v[1]), r4(v[2])], u = [o[0] - c[0], o[1] - c[1]], l = Math.hypot(...u), s = ((b[0] - c[0]) * u[0] + (b[1] - c[1]) * u[1]) / l, off = Math.abs((b[0] - c[0]) * u[1] - (b[1] - c[1]) * u[0]) / l;
      if (s < 0.12 || s > l - 0.2 || off > 0.03 || near(P[0], b) < 0.09 || near(P[2], b) < 0.09) continue;
      const balls = { 0: c, 1: o, 2: b }; if (!three(balls, aim, speed)) continue; let k2 = 0; for (const da of [-0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3]) for (const ds of [-0.1, 0, 0.1]) k2 += three(balls, aim + da, speed + ds);
      if (!best || k2 > best.of21) { best = { of21: k2, balls, aim: r4(aim), speed, pocket: k }; console.log(JSON.stringify(best)); } break; } }
}
console.log(n, JSON.stringify(best));
