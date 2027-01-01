// 9-ball breaks where exactly two object balls drop, 0.5 to 2.2 s apart, the 9 and the white stay up. node show-first-to-drop.mjs [seed] [secs]
import { rack } from '../../../../src/physics/engine.ts';
import { run, table, shotOf } from '../../../tools/sweep.mjs';
import { L, W, D, HOLES } from '../../../tools/lib.mjs';
const SA = await import('../../../../src/ai/shot-ai.ts');
const [seed = '1', secs = '50'] = process.argv.slice(2), rnd = SA.rng(+seed), U = (a, b) => a + rnd() * (b - a), r4 = (v) => +v.toFixed(4), t0 = Date.now(); let n = 0, f = 0;
while (Date.now() - t0 < secs * 1000) {
  n++; const x = U(0.3, L / 4), y = U(0.12, W - 0.12), balls = { 0: [r4(x), r4(y)] };
  for (const [id, bx, by] of rack(9, undefined, undefined, Math.floor(rnd() * 1e6))) balls[id] = [+bx.toFixed(6), +by.toFixed(6)];
  const sp = { balls, aim: r4(Math.atan2(balls[1][1] - y, balls[1][0] - x) / D + U(-0.6, 0.6)), speed: r4(U(9.3, 10.3)), tip: [0, 0] };
  const { B, ids } = table(sp), r = run(B, ids, shotOf(sp)), p = r.pots;
  if (r.scratch || p.length !== 2 || p.some((q) => q.ball === 9) || r.first !== 1) continue;
  const gap = p[1].t - p[0].t; if (gap < 0.5 || gap > 2.4) continue;
  // the loser's nearest pass by a pocket before the winner drops: a near miss makes it a race
  const q = run(B, ids, shotOf(sp), undefined, 0.01), lose = q.paths[ids.indexOf(p[1].ball)], win = q.paths[ids.indexOf(p[0].ball)], miss = (P, t) => Math.min(...P.filter((v) => v[0] > 0.25 && v[0] < t).map((v) => Math.min(...HOLES.map((h) => Math.hypot(v[1] - h[0], v[2] - h[1]) - h[2])))), near = miss(lose, p[0].t), nearW = miss(win, p[0].t - 0.5);
  f++; console.log(JSON.stringify({ a: p[0].ball, b: p[1].ball, ta: p[0].t, tb: p[1].t, gap: r4(gap), near: r4(near), nearW: r4(nearW), pk: [p[0].pocket, p[1].pocket], cue: r.cueEnd.map(r4), t: r.t, sp }));
}
console.error(f, 'of', n);
