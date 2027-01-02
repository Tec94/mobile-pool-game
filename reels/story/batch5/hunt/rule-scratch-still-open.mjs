// Open table, nothing down after the break: his 2 drops bottom right and the cue ball rolls on into the left side pocket. Three stripes are frozen on the top rail and two on the left one; the solids lie in the open, and you have a plain 5 with ball in hand.
// node rule-scratch-still-open.mjs [seed] [want] [secs]
import { D, HOLES, L, R, go, rng, r4, ghostAng, dress } from './kit_b.mjs'; import { easy } from './easy.mjs';
const [seed = '1', want = '3', secs = '50'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(), late = () => Date.now() - t0 > secs * 1000; let n = 0; const C = [0, 0, 0, 0, 0], BOX = [[120, 375, 810, 595]], d2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const e = 2 * R + 0.0002, top = L - R - 0.0005, side = HOLES[3][1] - 0.03 - R - 0.0005;
const is = (r) => r.first === 2 && r.pots.length === 2 && r.pots[0].ball === 2 && r.pots[0].k === 0 && r.pots[1].ball === 0 && r.pots[1].k === 5 && r.pots[1].t - r.pots[0].t >= 1;
// a ball that is on with ball in hand: some pocket, some spot 14 inches behind it, 0.3 degrees of aim or more
const on = (b, id) => { for (let k = 0; k < 6; k++) for (const a of [0, -20, 20, -35, 35]) { const o = b[id], h = HOLES[k], l = d2(h, o), t = Math.atan2(h[1] - o[1], h[0] - o[0]) + a * D, g = [o[0] - 2 * R * (h[0] - o[0]) / l, o[1] - 2 * R * (h[1] - o[1]) / l], c = [r4(g[0] - 0.35 * Math.cos(t)), r4(g[1] - 0.35 * Math.sin(t))];
  if (c[0] < 0.04 || c[0] > L - 0.04 || c[1] < 0.04 || c[1] > 1.077 || Object.entries(b).some(([i, v]) => +i && d2(v, c) < 2 * R + 0.01)) continue; const f = easy({ ...b, 0: c }, [id], { ps: [0.35] }).filter((v) => v.k === k); if (f.length) return { c, ...f[0] }; } return null; };
while (n < +want && !late()) {
  const o = [r4(U(0.2, 0.8)), r4(U(0.12, 0.6))], c = [r4(U(0.3, 1.0)), r4(U(0.15, 0.95))]; if (d2(o, c) < 0.25 || d2(o, c) > 0.8) continue; const g = ghostAng(c, o, 0) / D;
  for (const p of [0.45, 0.5, 0.55, 0.6]) for (const v of [0, 0.12]) { C[0]++; const r = go({ 0: c, 2: o }, g, p, [0, v]); if (!is(r) || r.pots[1].t > 4.5) continue; C[1]++;
    const near = [[-0.1, 1], [0.1, 1], [0, 0.97], [0, 1.03]].filter(([a, q]) => is(go({ 0: c, 2: o }, g + a, p * q, [0, v]))).length; if (near < 2) continue; C[2]++;
    const y9 = r4(U(0.42, 0.56)), x10 = r4(U(1.5, 1.75)), b0 = { 0: c, 2: o, 9: [r4(top), y9], 11: [r4(top), r4(y9 + e)], 13: [r4(top), r4(y9 + 2 * e)], 10: [x10, r4(side)], 14: [r4(x10 + e), r4(side)] }, z = go(b0, g, p, [0, v], 8);
    for (let j = 0; j < 6 && !late(); j++) { const B = dress(U, b0, [...z.paths[0], ...z.paths[2]], [1, 3, 4, 5, 6, 7, 8, 12, 15], BOX, 0.09); if (!B) break; C[3]++; const a = go(B, g, p, [0, v], 8); if (!is(a) || Object.keys(B).some((i) => +i && +i !== 2 && d2(B[i], a.end[i] ?? [9, 9]) > 0.0005)) continue;
      const { 0: _, 2: __, ...N } = B, five = on({ 0: [0, 0], ...N }, 5); if (!five || ![1, 2, 4, 5].includes(five.k)) continue; const S = [1, 3, 4, 6, 7].filter((i) => on(N, i)).length, T = [9, 10, 11, 12, 13, 14, 15].filter((i) => on(N, i)).length; if (S < 3 || T > 2) continue; C[4]++;
      const w = go({ ...N, 0: five.c }, five.aim, five.p); n++; console.log(JSON.stringify({ balls: B, aim: r4(g), p, v, near, pots: a.pots, rails: a.rails.filter((q) => !q[0]).map((q) => q.map(r4)), t: a.t, solids: S + 1, stripes: T, five, pot5: w.pots, t5: w.t, end: w.end[0] })); j = 9; } }
}
console.error(C);
