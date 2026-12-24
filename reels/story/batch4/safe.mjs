// S3: an easy straight 8, then safeties played one after the other: each only touches the 8, nothing drops. node safe.mjs [seed] [n] [secs]
import { run, table, shotOf } from '../../tools/sweep.mjs'; import { R, D, HOLES, W } from '../../tools/lib.mjs';
const SA = await import('../../../src/ai/shot-ai.ts'), [seed = '1', n = '4', secs = '40'] = process.argv.slice(2), rnd = SA.rng(+seed), U = (a, b) => a + rnd() * (b - a), t0 = Date.now(), r4 = (v) => +v.toFixed(4);
const h = HOLES[1], o = [1.75, 0.42], u = [h[0] - o[0], h[1] - o[1]], d = Math.hypot(...u), start = { 0: [r4(o[0] - (u[0] / d) * 0.5), r4(o[1] - (u[1] / d) * 0.5)], 8: o };
const step = (balls, k) => { if (!k) return []; while (Date.now() - t0 < +secs * 1000) { const c = balls[0], e = balls[8], sp = { balls, aim: r4(Math.atan2(e[1] - c[1], e[0] - c[0]) / D + U(-4, 4)), power: r4(U(0.18, 0.34)), tip: [0, 0] }, t = table(sp), r = run(t.B, t.ids, shotOf(sp));
  if (r.pots.length || r.scratch || r.first !== 8 || r.t > 4.6) continue; const q = r.balls[t.ids.indexOf(8)], w = r.cueEnd, moved = Math.hypot(q.x - e[0], q.y - e[1]); if (moved < 0.25 || q.y < 0.12 || q.y > W - 0.12 || q.x < 1.1 || q.x > 2.1 || Math.hypot(q.x - w[0], q.y - w[1]) < 0.3) continue;
  const rest = step({ 0: w.map(r4), 8: [r4(q.x), r4(q.y)] }, k - 1); if (rest) return [{ ...sp, rest: r4(r.t) }, ...rest]; } return null; };
console.log(JSON.stringify(step(start, +n)));
