// 9-ball breaks that make the 9: late, no scratch, and close to a pocket it does not drop in on the way. node show-golden-break.mjs [seed] [secs]
import { rack } from '../../../../src/physics/engine.ts';
import { run, table, shotOf } from '../../../tools/sweep.mjs';
import { L, W, D, HOLES } from '../../../tools/lib.mjs';
const SA = await import('../../../../src/ai/shot-ai.ts');
const [seed = '1', secs = '50'] = process.argv.slice(2), rnd = SA.rng(+seed), U = (a, b) => a + rnd() * (b - a), r4 = (v) => +v.toFixed(4), t0 = Date.now(); let n = 0, f = 0;
while (Date.now() - t0 < secs * 1000) {
  n++; const x = U(0.28, L / 4), y = U(0.84, W - 0.08), balls = { 0: [r4(x), r4(y)] };
  for (const [id, bx, by] of rack(9, undefined, undefined, Math.floor(rnd() * 1e6))) balls[id] = [+bx.toFixed(6), +by.toFixed(6)];
  const sp = { game: 9, balls, aim: r4(Math.atan2(balls[1][1] - y, balls[1][0] - x) / D + U(-0.6, 0.6)), speed: r4(U(9.3, 10.3)), tip: [0, 0] };
  const { B, ids } = table(sp), r = run(B, ids, shotOf(sp)), nine = r.pots.find((q) => q.ball === 9);
  if (!nine || r.scratch || r.first !== 1 || nine.t < 2.2) continue;
  const q = run(B, ids, shotOf(sp), undefined, 0.01), P = q.paths[ids.indexOf(9)], near = HOLES.map((h, k) => P.filter((v) => v[0] > 0.3 && v[0] < nine.t - 0.9).reduce((m, v) => { const d = Math.hypot(v[1] - h[0], v[2] - h[1]); return d < m[0] ? [r4(d), v[0], k] : m; }, [9, 0, k])).sort((a, b) => a[0] - b[0])[0];
  if (near[0] > 0.11) continue;
  f++; console.log(JSON.stringify({ t: nine.t, pk: nine.pocket, near, pots: r.pots.map((p) => `${p.ball}>${p.pocket}@${p.t}`).join(' '), rest: r.t, cue: r.cueEnd.map(r4), sp }));
}
console.error(f, 'of', n);
