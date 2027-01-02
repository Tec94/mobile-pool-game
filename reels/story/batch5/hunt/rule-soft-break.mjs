// soft 8-ball breaks: exactly three balls to a rail and a fourth that stops short of one by a hair; no pot, no scratch. node rule-soft-break.mjs <soft|hard> [seed] [secs]
import { rack } from '../../../../src/physics/engine.ts'; import { L, W, R, D, rng, r4, go } from './kit_b.mjs'; import { HOUSE } from '../../../tools/lib.mjs';
const [kind = 'soft', seed = '1', secs = '50'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(); let n = 0;
while (Date.now() - t0 < secs * 1000) {
  n++; const b = { 0: [r4(U(0.4, L / 4)), r4(U(0.1, 0.3))] }, rs = Math.floor(U(0, 1e6)); for (const [id, x, y] of rack(8, undefined, undefined, rs)) b[id] = [+x.toFixed(6), +y.toFixed(6)];
  const a = r4(Math.atan2(b[1][1] - b[0][1], b[1][0] - b[0][0]) / D + U(-1, 1)), v = r4(kind === 'soft' ? U(1.6, 4.5) : U(9.3, 10.2)), r = go(b, a, v / HOUSE.maxSpeed, [0, 0], 20); if (r.scratch || r.first !== 1) continue;
  const S = [...new Set(r.rails.filter((x) => x[0]).map((x) => x[0]))], T = S.map((id) => r.rails.find((x) => x[0] === id)[3]);
  if (kind === 'hard') { if (r.pots.length >= 1 && !r.pots.some((p) => p.ball === 8) && S.length >= 6) console.log(JSON.stringify({ rails: S.length, T4: T[3], pots: r.pots, t: r.t, b, aim: a, speed: v })); continue; }
  if (S.length !== 3 || r.pots.length) continue;
  const gap = ([x, y]) => Math.min(x, L - x, y, W - y) - R, left = Object.entries(r.end).filter(([i]) => +i && !S.includes(+i)).map(([i, p]) => { const P = r.paths[i], g0 = gap(P[0].slice(1)); return [+i, r4(gap(p)), r4(g0 - gap(p)), P.at(-1)[0], P.findLast((q, k) => k && Math.hypot(q[1] - P[k - 1][1], q[2] - P[k - 1][2]) > 2e-4)?.[0]]; }).sort((p, q) => p[1] - q[1])[0];
  if (left[1] > 0.03 || left[2] < 0.15) continue;
  console.log(JSON.stringify({ gap: left[1], ball: left[0], stop: left[4], S, T, t: r.t, b, aim: a, speed: v }));
}
console.error(n);
