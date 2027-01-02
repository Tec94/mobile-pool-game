// Why the kick at the 3 misses and the kick at the 6 does not: the same 200 noisy tries again with the tip error or the aim error or the speed error taken out. node quiz-big-ball-why.mjs
import { go, rng, dist, R, L, D } from './quizkit.mjs'; import { noisyGo } from './quiz-cut-or-bank.mjs'; import { HOUSE } from '../../../tools/lib.mjs';
const b = { 0: [0.548, 0.6069], 3: [1.1804, 0.2278], 6: [2.1883, 0.7144], 8: [0.301, 0.1933], 10: [0.6795, 0.528], 13: [0.6978, 0.6167], 15: [0.2887, 0.3336] }, P = 0.45;
for (const [id, aim] of [[3, 67.17], [6, 30.73]]) { const V = rng(1), n = { all: 0, noTip: 0, noAim: 0, noSpeed: 0, railFirst: 0, tipOver: [0, 0] };
  for (let i = 0; i < 200; i++) { const q = noisyGo(b, aim, P, V).shot, a = q.ang / D, p = q.speed / HOUSE.maxSpeed, hit = (...x) => { const r = go(b, ...x, 0.01); return [r.first === id && !r.scratch, r]; }, [h, r] = hit(a, p, [q.a, q.b]);
    n.all += h; n.noTip += hit(a, p, [0, 0])[0]; n.noAim += hit(aim, p, [q.a, q.b])[0]; n.noSpeed += hit(a, P, [q.a, q.b])[0]; n.tipOver[q.a > 0 ? 1 : 0] += !h;
    if (id === 6) { const t = (r.paths[r.ids.indexOf(6)].find((z) => dist([z[1], z[2]], b[6]) > 0.0005) ?? [99])[0]; n.railFirst += Math.max(...r.paths[0].filter((z) => z[0] <= t + 0.011).map((z) => z[1])) > L - R - 0.004; } }
  console.log('ball', id, JSON.stringify(n)); }
