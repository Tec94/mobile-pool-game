// quiz-open-the-pair: after the easy 1, can the 3 still send the cue ball into the 5 and 7? Every pocket, power and tip: how many strokes that make the 3 touch them, and where the cue ball goes. node quiz-pair-after.mjs
import { go, ghost, dist, HOLES, clean } from './quizkit.mjs';
const B = { 0: [0.911, 0.992], 3: [1.4516, 0.2678], 5: [1.8999, 1.0716], 7: [1.9584, 1.0672], 8: [1.3831, 0.0528], 10: [2.1033, 0.3367], 12: [1.3531, 0.7852], 14: [1.0921, 0.1187] };
for (let k = 0; k < 6; k++) { const g = ghost(B[0], B[3], k); if (g.cut > 80) { console.log(k, 'cut', g.cut | 0); continue; }
  let made = 0, hit = [], ex = {};
  for (const p of [0.3, 0.4, 0.5, 0.65, 0.8, 1]) for (const a of [-0.3, 0, 0.3]) for (const b of [-0.3, 0, 0.3]) for (let da = -3; da <= 3; da += 0.15) { const r = go(B, g.a + da, p, [a, b]); if (!clean(r, 3, k)) continue; made++; const m = dist(r.final[5] ?? [9, 9], B[5]) + dist(r.final[7] ?? [9, 9], B[7]); if (m > 0.002) hit.push([p, a, b, +da.toFixed(2)]); if (!a && !b) (ex[p] ??= [+(g.a + da).toFixed(2), r.final[0], +m.toFixed(3)]); }
  console.log(k, 'cut', g.cut | 0, 'aim', g.a.toFixed(2), 'made', made, 'touch', hit.length, JSON.stringify(hit.slice(0, 12)), JSON.stringify(ex)); }
