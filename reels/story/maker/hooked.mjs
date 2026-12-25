// Maker reel 3, "Hooked": one aim, three spins at the app's full tip (0.33), inside about half a table so the balls show big. No spin hits nothing, left comes off the one rail
// into the blocker, right pots the 1. node reels/story/maker/hooked.mjs [seconds] [seed] : prints the best layouts (of 21 nearby aims and speeds, how many keep all three)
import { run, table, shotOf } from '../../tools/sweep.mjs'; import { HOLES } from '../../tools/lib.mjs'; const SA = await import('../../../src/ai/shot-ai.ts');
const secs = +(process.argv[2] ?? 60), rnd = SA.rng(+(process.argv[3] ?? 1)), U = (a, b) => a + rnd() * (b - a), t0 = Date.now(), d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), r4 = (v) => +v.toFixed(4); let best = 0, n = 0;
const go = (balls, aim, speed, a, dt = 0) => { const sp = { balls, aim: r4(aim), speed, tip: [a, 0] }, t = table(sp); return run(t.B, t.ids, shotOf(sp), undefined, dt); };
const three = (balls, aim, speed) => { const p = go(balls, aim, speed, 0), l = go(balls, aim, speed, -0.33), r = go(balls, aim, speed, 0.33); return p.first === -1 && !p.scratch && l.first === 14 && !l.pots.length && r.first === 1 && r.pots.length === 1 && r.pots[0].ball === 1 && !r.scratch; };
const near = (path, q) => Math.min(...path.map((v) => d([v[1], v[2]], q))), wall = (v) => v[1] < 0.034 || v[1] > 2.201 || v[2] < 0.034 || v[2] > 1.083;
const rails = (p) => { const o = []; for (let i = 3; i < p.length - 1; i++) { const a = [p[i][1] - p[i - 1][1], p[i][2] - p[i - 1][2]], b = [p[i + 1][1] - p[i][1], p[i + 1][2] - p[i][2]]; if ((a[0] * b[0] < 0 || a[1] * b[1] < 0) && wall(p[i]) && (!o.length || i - o.at(-1) > 3)) o.push(i); } return o; };
while (Date.now() - t0 < secs * 1000) { n++;
  const c = [r4(U(0.3, 1.9)), r4(U(0.15, 0.97))], aim = U(0, 360), speed = r4(U(1.6, 3)), F = { 0: c, 9: c[0] < 1.1 ? [2.2, 0.03] : [0.03, 0.03] };
  const P = [0, -0.33, 0.33].map((a) => go(F, aim, speed, a, 0.01).paths[0]), K = P.map(rails); if (!K[1].length || !K[2].length || !K[0].length) continue;
  const left = P[1].slice(K[1][0] + 4, K[1][1] ?? P[1].length), right = P[2].slice(K[2][0], K[2][1] ?? P[2].length);
  for (const h of HOLES) for (let tries = 0; tries < 3; tries++) { const w = U(0, 2 * Math.PI), g = U(0.07, 0.14), o = [r4(h[0] + g * Math.cos(w)), r4(h[1] + g * Math.sin(w))]; if (o[0] < 0.035 || o[0] > 2.2 || o[1] < 0.035 || o[1] > 1.08 || near(right, o) > 0.05 || near(P[0], o) < 0.1) continue;
    const u = [o[0] - c[0], o[1] - c[1]], l = Math.hypot(...u);
    for (const v of left) { const b = [r4(v[1]), r4(v[2])], s = ((b[0] - c[0]) * u[0] + (b[1] - c[1]) * u[1]) / l, off = Math.abs((b[0] - c[0]) * u[1] - (b[1] - c[1]) * u[0]) / l; if (s < 0.12 || s > l - 0.15 || off > 0.02 || near(P[0], b) < 0.085 || near(P[2].slice(0, K[2][1]), b) < 0.085 || near(P[1].slice(0, K[1][0]), b) < 0.07) continue;
      const balls = { 0: c, 1: o, 14: b }; if (!three(balls, aim, speed)) continue; const X = [c, o, b, ...P.map((p, i) => [p[K[i][0]][1], p[K[i][0]][2]])].map((q) => q[0]), wide = Math.max(...X) - Math.min(...X); if (wide > 1.25) continue;
      let k = 0; for (const da of [-0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3]) for (const ds of [-0.1, 0, 0.1]) k += three(balls, aim + da, speed + ds); const score = k - 6 * wide; if (k >= 15 && score > best) { best = score; console.log(JSON.stringify({ of21: k, long: r4(wide), balls, aim: r4(aim), speed, t: go(balls, aim, speed, 0.33).pots[0].t })); } break; } }
}
console.error(n, 'strokes tried');
