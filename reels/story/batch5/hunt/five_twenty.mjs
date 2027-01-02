// The $20 bank of r/story_five_says.py: the 2 from where the $10 shot left the table, off a rail and into a corner's jaws, where it hangs. node five_twenty.mjs
import { go, dist, pot, r4, HOLES, D } from './chained.mjs';
const B = { 0: [1.7148, 0.5234], 2: [1.97, 0.64], 8: [1.55, 0.85], 10: [1.12, 0.93], 12: [1.8, 0.2], 13: [0.95, 0.17] }, out = [], a0 = Math.atan2(B[2][1] - B[0][1], B[2][0] - B[0][0]) / D; let n = 0;
for (let da = -11.5; da <= 11.5; da += 0.12) for (let power = 0.35; power <= 0.95; power += 0.05) for (const v of [-0.3, 0, 0.3]) { const s = { aim: r4(a0 + da), power: r4(power), tip: [0, v] }, r = go(B, s); n++;
  if (r.scratch || r.pots.length || !r.next[2] || [8, 10, 12, 13].some((i) => r.moved.has(i))) continue; const e = r.next[2], k = [0, 1, 2, 3].find((k) => dist(HOLES[k], e) < 0.13); if (k === undefined) continue;
  const p = r.paths[r.ids.indexOf(2)].map((x) => dist(x.slice(1), HOLES[k])), i = p.findIndex((d) => d < 0.13); if (Math.max(...p.slice(i)) > 0.2) continue;
  out.push({ s, k, lip: r4(dist(HOLES[k], e)), rails: r.objRails[2], e, t: r.t, w: r.next[0] }); }
out.sort((a, b) => a.lip - b.lip); for (const x of out.slice(0, 12)) console.log(JSON.stringify(x)); console.error(n, out.length);
