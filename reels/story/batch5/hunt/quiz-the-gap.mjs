// Two stripes with a gap a hair under a ball, your solid hanging behind it; through = their ball first at every aim, one rail = the solid drops. node quiz-the-gap.mjs [seed] [secs]
import { run, table, shotOf } from '../../../tools/sweep.mjs';
import { L, W, R, D, HOLES } from '../../../tools/lib.mjs';
const SA = await import('../../../../src/ai/shot-ai.ts');
// 0.0508 m = 2 inches; a ball is 2 1/4
const [seed = '1', secs = '40'] = process.argv.slice(2), rnd = SA.rng(+seed), U = (a, b) => a + rnd() * (b - a), r4 = (v) => +v.toFixed(4), t0 = Date.now(), H = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); let f = 0; const C = [0, 0, 0, 0];
const go = (sp, dt) => { const { B, ids } = table(sp); return run(B, ids, shotOf(sp), undefined, dt); };
while (Date.now() - t0 < secs * 1000) {
  C[0]++; const k = [1, 3][rnd() * 2 | 0], h = HOLES[k], sx = h[0] > 1 ? -1 : 1, sy = h[1] > 0.5 ? -1 : 1;   // the solid hangs at a corner
  const o = [h[0] + sx * U(0.075, 0.13), h[1] + sy * U(0.075, 0.13)], c = [U(0.5, 1.25), U(0.15, 0.97)], d = H(o, c); if (d < 0.8 || d > 1.5) continue;
  const u = [(o[0] - c[0]) / d, (o[1] - c[1]) / d], s = U(0.35, 0.6) * d, tilt = U(-0.25, 0.25), gap = 0.0508, half = R + gap / 2, n = [-u[1] * Math.cos(tilt) - u[0] * Math.sin(tilt), u[0] * Math.cos(tilt) - u[1] * Math.sin(tilt)], m = [c[0] + u[0] * s, c[1] + u[1] * s];
  const b = { 0: c, 6: o, 9: [m[0] + n[0] * half, m[1] + n[1] * half], 12: [m[0] - n[0] * half, m[1] - n[1] * half] }; if (Object.entries(b).some(([i, p]) => +i !== 6 && (p[0] < 0.1 || p[0] > L - 0.1 || p[1] < 0.1 || p[1] > W - 0.1))) continue;
  const balls = Object.fromEntries(Object.entries(b).map(([i, p]) => [i, p.map(r4)])), aim = Math.atan2(u[1], u[0]) / D; C[1]++;
  const thr = [-0.3, -0.15, 0, 0.15, 0.3].map((x) => go({ balls, aim: aim + x, power: 0.45, tip: [0, 0] })); if (thr.some((r) => r.first !== 9 && r.first !== 12 || r.scratch || r.pots.length)) continue; C[2]++;
  // the kick: one rail, the long or the short one, then the 6
  let best = null; for (let a = 0; a < 360; a += 0.5) { if (Math.abs(((a - aim + 540) % 360) - 180) < 4) continue; const q = go({ balls, aim: a, power: 0.45, tip: [0, 0] }); if (q.first !== 6 || q.scratch || q.pots.length !== 1 || q.pots[0].ball !== 6) continue;
    const ok = (x, p = 0.45) => { const r = go({ balls, aim: a + x, power: p, tip: [0, 0] }); return r.first === 6 && !r.scratch && r.pots.length === 1 && r.pots[0].ball === 6; };
    let w = 0; for (let x = -0.8; x <= 0.8; x += 0.1) w += ok(x); if (!best || w > best.w) best = { a, w, p: [0.35, 0.55, 0.65].filter((p) => ok(0, p)) }; }
  if (!best || best.w < 12 || best.p.length < 2) continue; C[3]++;
  const P = go({ balls, aim: best.a, power: 0.45, tip: [0, 0] }, 0.01), pr = P.paths[0].filter((p) => p[0] < P.pots[0].t), mn = Math.min(...[9, 12].map((i) => Math.min(...pr.map((p) => H([p[1], p[2]], balls[i]))))), rails = P.cueRails;
  f++; console.log(JSON.stringify({ k, balls, aim: r4(aim), thru: thr.map((r) => r.first), thruEnd: thr[2].balls.map((q) => [r4(q.x), r4(q.y)]), gap: r4(H(balls[9], balls[12]) - 2 * R), kick: best, clear: r4(mn), rails, t: P.pots[0].t, end: P.cueEnd.map(r4) }));
}
console.error(f, C);
