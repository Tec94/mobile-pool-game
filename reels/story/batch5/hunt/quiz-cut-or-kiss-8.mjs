// The 8 after the kiss, from where the kiss take leaves the balls: every pocket, soft to firm, held at 0.5 degrees and 8% power, cue ball far from every pocket. node quiz-cut-or-kiss-8.mjs
import { readFileSync } from 'node:fs';
import { D, HOLES, go, r4, ghostAng } from './kit_b.mjs';
const f = JSON.parse(readFileSync(new URL('../../../work/quiz-cut-or-kiss/takes/kiss.json', import.meta.url))).final, b = Object.fromEntries(Object.entries(f).filter(([, v]) => v).map(([k, v]) => [k, v.map(r4)])), out = [];
for (const k of [0, 1, 2, 3, 4, 5]) for (const p of [0.25, 0.3, 0.35, 0.4, 0.5]) for (const y of [-0.3, -0.15, 0, 0.15, 0.3]) { const a0 = ghostAng(b[0], b[8], k) / D, ok = (x, q) => { const r = go(b, x, q, [0, y]); return r.first === 8 && !r.scratch && r.pots.length === 1 && r.pots[0].ball === 8 && r.pots[0].k === k && r; };
  const good = []; for (let x = -3; x <= 3; x += 0.1) if (ok(a0 + x, p)) good.push(a0 + x); if (good.length < 4) continue; const a = (good[0] + good.at(-1)) / 2, r = ok(a, p); if (!r || !ok(a, p * 1.08) || !ok(a, p * 0.92)) continue;
  out.push({ k, p, y, win: r4(good.at(-1) - good[0]), aim: r4(a), end: r.end[0].map(r4), clear: r4(Math.min(...HOLES.map((h) => Math.hypot(h[0] - r.end[0][0], h[1] - r.end[0][1])))), t: r4(r.pots[0].t), T: r4(r.t) }); }
console.log(JSON.stringify(b)); out.sort((m, n) => n.clear - m.clear).forEach((v) => console.log(JSON.stringify(v)));
