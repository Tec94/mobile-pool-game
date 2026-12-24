// House-rules strokes on the app engine. Breaks use the app's House break speed (9.3 to 10.3 m/s), not power 1 (3.9 m/s). node break.mjs <eight|solid|scratch8> [secs]
import { rack } from '../../../src/physics/engine.ts';
import { run, table, shotOf } from '../../tools/sweep.mjs';
import { L, W, R, D, HOLES, HOUSE } from '../../tools/lib.mjs';
const SA = await import('../../../src/ai/shot-ai.ts');
const [kind, secs = '40', seed = '7'] = process.argv.slice(2), rnd = SA.rng(+seed), U = (a, b) => a + rnd() * (b - a), r4 = (v) => +v.toFixed(4), t0 = Date.now(); let f = 0, n = 0;
while (f < 3 && Date.now() - t0 < +secs * 1000) {
  n++; let sp;
  if (kind === 'scratch8') { sp = { balls: { 0: [U(0.3, 1.9), U(0.15, 0.95)], 8: [U(0.3, 1.9), U(0.12, 1.0)] }, power: U(0.4, 0.7), tip: [0, 0] }; const b = sp.balls; sp.aim = Math.atan2(b[8][1] - b[0][1], b[8][0] - b[0][0]) / D + U(-4, 4);
    const r = run(table(sp).B, table(sp).ids, shotOf(sp)); if (!r.scratch || r.first !== 8 || r.pots.some((p) => p.ball === 8) || r.t > 8) continue;
    f++; console.log(JSON.stringify({ kind, sp, pots: r.pots, scratch: r.scratch, rest: r4(r.t) })); continue; }
  const x = U(0.3, L / 4), y = kind === 'eight' ? U(0.06, 0.2) : U(0.25, W - 0.25), balls = { 0: [r4(x), r4(y)] };
  for (const [id, bx, by] of rack(8, undefined, undefined, Math.floor(rnd() * 1e6))) balls[id] = [+bx.toFixed(6), +by.toFixed(6)];
  const at = kind === 'eight' ? balls[2] : balls[1], to = at[1] > W / 2 && kind === 'eight' ? balls[9] : at;   // eight: the second-ball break from the side rail, the classic way to make the 8
  sp = { balls, aim: r4(Math.atan2(to[1] - y, to[0] - x) / D + U(-1.5, 1.5)), speed: r4(U(9.3, 10.3)), tip: [0, kind === 'eight' ? r4(U(-0.4, 0)) : 0] };
  const r = run(table(sp).B, table(sp).ids, shotOf(sp)); if (r.scratch) continue; const p = r.pots.map((q) => q.ball);
  if (kind === 'eight' ? !p.includes(8) : !(p.length === 1 && p[0] < 8)) continue;
  f++; console.log(JSON.stringify({ kind, sp, pots: r.pots, rest: r4(r.t) }));
}
console.error(kind, f, 'of', n, Date.now() - t0);
