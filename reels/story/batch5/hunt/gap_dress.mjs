// quiz-the-gap: his and your other balls where neither stroke nor the words go, then both strokes again. node gap_dress.mjs
import { go, dress, rng } from './kit_b.mjs';
const B = { 0: [1.0882, 0.6676], 6: [2.1874, 0.0699], 9: [1.6331, 0.4327], 12: [1.5771, 0.3404] }, thru = -28.537, kick = 56.5;
const P = [[thru, 0.45], [kick, 0.45]].flatMap(([a, p]) => Object.values(go(B, a, p, [0, 0], 10).paths).flat());
for (let s = 1; s < 200; s++) { const b = dress(rng(s), B, P, [8, 10, 14, 15], [[110, 1010, 760, 1280], [110, 1340, 760, 1470]], 0.085); if (!b) continue;
  const t = [-0.3, 0, 0.3].map((d) => go(b, thru + d, 0.45)), k = [-0.3, 0, 0.3].map((d) => go(b, kick + d, 0.45));
  if (t.every((r) => r.first > 8 && !r.pots.length) && k.every((r) => r.first === 6 && r.pots.length === 1 && r.pots[0].ball === 6)) { console.log(s, JSON.stringify(b), t.map((r) => r.first) + "", JSON.stringify(t[1].end), t[1].hitT, t[1].t, JSON.stringify(k[1].end[0]), k[1].pots[0].t, k[1].t); } }
