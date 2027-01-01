// quiz-get-on-the-8: his other balls where no stroke and no words go, then all three strokes again. node get8_dress.mjs
import { go, dress, rng } from './kit_b.mjs';
const B = { 0: [1.568, 0.2261], 6: [1.5964, 0.5108], 8: [2.0348, 0.2998], 13: [1.8455, 0.2944] }, A = [93.4, 0.35], S = [74.85, 0.35], E = [-45.8, 0.35], white = [1.8953, 0.4582];
const P = [A, S].flatMap(([a, p]) => Object.values(go(B, a, p, [0, 0], 10).paths).flat()), P8 = Object.values(go({ 0: white, 8: B[8], 13: B[13] }, ...E, [0, 0], 10).paths).flat();
console.log('white A', go(B, ...A, [0, 0], 250).paths[0].map((p) => [Math.round(780 - 601 * p[2]), Math.round(1595.6 - 601 * p[1])]).join(' '), '\nwhite 8', go({ 0: white, 8: B[8], 13: B[13] }, ...E).end);
for (let s = 1, n = 0; s < 400 && n < 8; s++) { const b = dress(rng(s), B, [...P, ...P8], [9, 11, 14], [[150, 1020, 720, 1240], [150, 1290, 720, 1470]], 0.07); if (!b) continue;
  const ok = (r, k, i = 6) => r.first === i && !r.scratch && r.pots.length === 1 && r.pots[0].ball === i && r.pots[0].k === k, a = [-0.15, 0, 0.15].map((d) => go(b, A[0] + d, A[1])), c = [-0.15, 0, 0.15].map((d) => go(b, S[0] + d, S[1]));
  if (!a.every((r) => ok(r, 3)) || !c.every((r) => ok(r, 5))) continue; const w = c[1].end[0], b8 = { ...b, 0: w }; delete b8[6]; const e = [-0.3, 0, 0.3].map((d) => go(b8, E[0] + d, E[1])); if (!e.every((r) => ok(r, 1, 8))) continue;
  n++; console.log(s, JSON.stringify(b), 'A', JSON.stringify(a.map((r) => r.end[0])), a[1].pots[0].t, a[1].t, 'S', JSON.stringify(c.map((r) => r.end[0])), c[1].pots[0].t, c[1].t, '8', e[1].pots[0].t, e[1].t, JSON.stringify(e[1].end[0])); }
