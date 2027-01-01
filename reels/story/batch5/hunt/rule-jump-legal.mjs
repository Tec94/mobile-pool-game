// A jump over his stripe that makes your 3 in a corner, white left on a plain next solid. node rule-jump-legal.mjs [seed] [want] [secs] [pocket]
import { HOUSE, sim } from '../../../tools/lib.mjs';
import { D, HOLES, R, go, pot, rng, r4, ghostAng, dress } from './kit_b.mjs';
const [seed = '1', want = '4', secs = '50', K = '2'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(), k = +K, h = HOLES[k]; let n = 0; const C = [0, 0, 0, 0, 0]; const BOX = [[170, 420, 720, 640], [220, 1330, 760, 1470]];
const J = (b, a, p, e) => sim(b, { ang: a * D, speed: p * HOUSE.maxSpeed, a: 0, b: 0, elev: e * D });
const sgn = h[0] > 1 ? -1 : 1, sy = h[1] > 0.6 ? -1 : 1;
while (n < +want && Date.now() - t0 < secs * 1000) {
  const q = U(0.1, 1.45), d = U(0.12, 0.3), o = [r4(h[0] + sgn * d * Math.cos(q)), r4(h[1] + sy * d * Math.sin(q))]; if (o[0] < 0.05 || o[1] < 0.05 || o[1] > 1.067 || o[0] > 2.18) continue;
  const q2 = q + U(-0.5, 0.5), l = U(0.75, 1.15), c = [r4(o[0] + sgn * l * Math.cos(q2)), r4(o[1] + sy * l * Math.sin(q2))]; if (c[0] < 0.2 || c[0] > 2.05 || c[1] < 0.15 || c[1] > 0.97) continue;
  const a0 = ghostAng(c, o, k) / D, f = U(0.24, 0.42), s = [r4(c[0] + f * Math.cos(a0 * D)), r4(c[1] + f * Math.sin(a0 * D))], b = { 0: c, 3: o, 10: s }, px = (v) => [779.9 - 601 * v[1], 1595.6 - 601 * v[0]]; if ([s, o].some((v) => { const [x, y] = px(v); return x > 200 && x < 780 && y > 1300 && y < 1490; })) continue;   // the closing line's place stays empty
 
  const is = (r) => r.first === 3 && !r.scratch && r.pots.length === 1 && r.pots[0].ball === 3 && r.pots[0].pocket === k && !r.moved.has(10) && r.railsBeforeFirst === 0;
  for (const e of [36, 40]) for (const p of [0.8, 0.9, 1]) for (let da = -0.6; da <= 0.6; da += 0.2) {
    C[0]++; const r = J(b, a0 + da, p, e); if (!is(r)) continue; C[1]++; if (![-0.3, 0.3, -0.15, 0.15].every((x) => is(J(b, a0 + da + x, p, e)))) continue; C[2]++;
    const P = r.paths.map((v) => v.map((w) => [w[0], w[1], w[2]])), over = Math.max(...r.paths[0].filter((w) => Math.hypot(w[1] - s[0], w[2] - s[1]) < 0.03).map((w) => w[3])); if (r.t > 8 || over < 0.07) continue;
    for (let j = 0; j < 20; j++) {
      const PP = [...P[0], ...P[1]], t = dress(U, b, PP, [6], BOX, 0.1); if (!t) break; const E = { 0: r.final[0].map(r4), 6: t[6], 10: s }, y = pot(E, 6, { powers: [0.35, 0.45], off: 0.4 }); if (!y || y.cut > 25 || y.t > 4.5) continue;
      const zp = go(E, y.aim, y.power, [0, 0], 10), F = dress(U, t, [...PP, ...zp.paths[0], ...zp.paths[6]], [1, 8, 9, 13, 15], BOX); if (!F) continue; const a = J(F, a0 + da, p, e), G = { ...F, 0: a.final[0].map(r4) }; delete G[3]; const w = go(G, y.aim, y.power); if (!is(a) || w.scratch || w.pots.length !== 1) continue;
      n++; console.log(JSON.stringify({ balls: F, aim: r4(a0 + da), p, e, k, over: r4(over), hit: a.bbs[0][2], potT: a.pots[0].t, t: a.t, next: { balls: G, aim: y.aim, p: y.power, k: y.k, cut: +y.cut.toFixed(0), t: w.t, end: w.end[0] } })); da = 9; break;
    }
  }
}
console.error(C);
