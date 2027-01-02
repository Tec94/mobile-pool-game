// story-nine-hanging: you send the 2 at the 9 a little off; where do the 2 and the cue ball stop, and can Ray drop the 9 from there? node story-nine-hanging-miss.mjs
import { go, L, W, R, D, HOLES } from './kit_b.mjs';
const B = { 0: [1.9775, 0.6842], 2: [1.4887, 0.6433], 3: [1.6562, 0.5162], 4: [0.0984, 0.4079], 5: [0.3404, 0.0946], 6: [0.8912, 0.1774], 7: [0.606, 0.0666], 8: [0.2063, 0.9379], 9: [0.0545, 1.065] }, A = -172.1921;
for (let d = -3; d <= 3.01; d += 0.25) { const r = go(B, A + d, 0.5), e = r.end, pot = r.pots.map((p) => p.ball + '@' + p.k).join(); let n = 0, best = 0, run = 0, at = null;
  if (!r.pots.length && !r.scratch && e[9]) for (const p of [0.25, 0.4]) { run = 0; const g = Math.atan2(e[2][1] - e[0][1], e[2][0] - e[0][0]) / D; for (let x = -25; x <= 25; x += 0.25) { const q = go(e, g + x, p); if (q.first === 2 && !q.scratch && q.pots.some((z) => z.ball === 9)) { n++; if (++run > best) { best = run; at = [+(g + x).toFixed(2), p]; } } else run = 0; } }
  console.log(d, 'pots', pot, 'bbs', r.bbs.map((q) => q[0] + '-' + q[1]).join(' '), 'rail', r.rails.some((q) => q[3] > r.hitT), '2', e[2], '9', e[9], '0', e[0], 'ray wins over', best * 0.25, 'deg', at); }
