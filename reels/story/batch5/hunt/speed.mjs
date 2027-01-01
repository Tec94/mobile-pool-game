// Same layout, same aim: a soft stroke drops, a hard one rattles and stays out. node speed.mjs [seed] [want] [secs]
import { run, table, shotOf } from '../../../tools/sweep.mjs';
import { L, W, R, D, HOLES } from '../../../tools/lib.mjs';
const SA = await import('../../../../src/ai/shot-ai.ts');
const [seed = '1', want = '6', secs = '40'] = process.argv.slice(2), rnd = SA.rng(+seed), U = (a, b) => a + rnd() * (b - a), t0 = Date.now(); let n = 0; const C = [0, 0];
const go = (sp, dt) => { const { B, ids } = table(sp); return run(B, ids, shotOf(sp), undefined, dt); };
while (n < +want && Date.now() - t0 < secs * 1000) {
  const k = [1, 3][rnd() * 2 | 0], h = HOLES[k], o = [U(1.2, 1.75), k === 1 ? U(0.12, 0.5) : U(0.62, 1.0)], c = [U(0.4, 1.0), U(0.25, 0.87)], d = Math.hypot(h[0] - o[0], h[1] - o[1]), g = [o[0] - 2 * R * (h[0] - o[0]) / d, o[1] - 2 * R * (h[1] - o[1]) / d], a0 = Math.atan2(g[1] - c[1], g[0] - c[0]) / D;
  for (let da = -0.9; da <= 0.9; da += 0.1) {
    const b = { 0: c, 8: o }, s = go({ balls: b, aim: a0 + da, power: 0.28 }), f = go({ balls: b, aim: a0 + da, power: 0.95 });
    C[0]++; if (!(s.pots.length === 1 && s.pots[0].ball === 8 && !f.pots.length)) continue;
    const near = go({ balls: b, aim: a0 + da, power: 0.95 }, 0.004).paths[1].filter((p) => Math.hypot(p[1] - h[0], p[2] - h[1]) < 0.11).length, m = [0.2, 0.28, 0.36].filter((p) => go({ balls: b, aim: a0 + da, power: p }).pots.some((q) => q.ball === 8)).length, q = [0.8, 0.9, 1].filter((p) => !go({ balls: b, aim: a0 + da, power: p }).pots.length).length;
    C[1]++; if (near < 6 || m < 2 || q < 2) continue;
    n++; console.log(JSON.stringify({ balls: { 0: c.map((v) => +v.toFixed(4)), 8: o.map((v) => +v.toFixed(4)) }, aim: +(a0 + da).toFixed(3), pocket: k, near, softT: s.pots[0].t, hardEnd: [f.balls[1].x, f.balls[1].y].map((v) => +v.toFixed(2)) })); break;
  }
}
console.error(C);
