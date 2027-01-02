// Breaks that pot nothing and leave one solid with no straight road to any pocket while every stripe has one. node quiz-solids-or-stripes.mjs [seed] [secs] [speedLo]
import { readFileSync } from 'node:fs'; import { rack } from '../../../../src/physics/engine.ts';
import { run, table, shotOf } from '../../../tools/sweep.mjs';
import { L, W, R, D, HOLES } from '../../../tools/lib.mjs';
const SA = await import('../../../../src/ai/shot-ai.ts');
// node quiz-solids-or-stripes.mjs rolls file.json: every ball of {balls} and the pockets the engine can roll it into
const [seed = '1', secs = '50'] = process.argv.slice(2), rnd = SA.rng(+seed), U = (a, b) => a + rnd() * (b - a), r4 = (v) => +v.toFixed(4), t0 = Date.now(); let n = 0, f = 0, dry = 0;
// geometry: pockets with a clear straight road (a ball's width, w = how much of 2R must be clear), side pockets only within 50 deg of square
const roads = (pos, id, w) => { const o = pos[id], out = []; for (let k = 0; k < 6; k++) { const h = HOLES[k], dx0 = h[0] - o[0], dy0 = h[1] - o[1], d = Math.hypot(dx0, dy0), c = dx0 / d, s = dy0 / d; if (k > 3 && Math.abs(c) > Math.sin(50 * D)) continue;
  let m = 9; for (const j in pos) { if (+j === id || +j === 0) continue; const dx = pos[j][0] - o[0], dy = pos[j][1] - o[1], al = dx * c + dy * s; if (al > 0 && al < d + R) m = Math.min(m, Math.abs(dy * c - dx * s)); }
  if (m > w * R) out.push([k, r4(d), r4(m / R)]); } return out; };
// the engine's word: does ball id, rolled in any direction at all, reach a pocket before a rail or another ball?
export const rolls = (pos, id) => { const rest = Object.fromEntries(Object.entries(pos).filter(([j]) => +j !== id && +j !== 0)), got = {}; for (let a = 0; a < 360; a += 0.5) { const sp = { balls: { 0: pos[id], ...rest }, aim: a, power: 0.5, tip: [0, 0] }, t = table(sp), r = run(t.B, t.ids, shotOf(sp)); if (r.scratch && r.first < 0 && !r.cueRails) { const e = r.pots.find((p) => p.ball === 0); got[e.pocket] = (got[e.pocket] || 0) + 1; } } return got; };
if (seed === 'rolls') { const b = JSON.parse(readFileSync(secs)).balls; for (const i in b) if (+i) console.log(i, JSON.stringify(rolls(b, +i))); process.exit(); }
// what stops ball id on its straight road to pocket k: the first ball in the way, 'side' = too shallow for the side pocket, null = open
const stop = (pos, id, k) => { const o = pos[id], h = HOLES[k], dx0 = h[0] - o[0], dy0 = h[1] - o[1], d = Math.hypot(dx0, dy0), c = dx0 / d, s = dy0 / d; let b = null, m = 9;
  for (const j in pos) { if (+j === id || +j === 0) continue; const dx = pos[j][0] - o[0], dy = pos[j][1] - o[1], al = dx * c + dy * s, pe = Math.abs(dy * c - dx * s); if (al > 0 && al < d && pe < 1.75 * R && al < m) { m = al; b = +j; } }
  return b ?? (k > 3 && Math.abs(c) > Math.sin(50 * D) ? 'side' : null); };
while (Date.now() - t0 < secs * 1000) {
  n++; const x = U(0.3, L / 4), y = U(0.12, W - 0.12), balls = { 0: [r4(x), r4(y)] };
  for (const [id, bx, by] of rack(8, undefined, undefined, Math.floor(rnd() * 1e6))) balls[id] = [+bx.toFixed(6), +by.toFixed(6)];
  const sp = { balls, aim: r4(Math.atan2(balls[1][1] - y, balls[1][0] - x) / D + U(-0.6, 0.6)), speed: r4(U(8.2, 10.3)), tip: [0, 0] };
  const { B, ids } = table(sp), r = run(B, ids, shotOf(sp)); if (r.scratch || r.pots.length) continue; dry++;
  const pos = Object.fromEntries(ids.map((id, k) => [id, [r.balls[k].x, r.balls[k].y]])), G = { solids: [1, 2, 3, 4, 5, 6, 7], stripes: [9, 10, 11, 12, 13, 14, 15] };
  for (const [take, other] of [['stripes', 'solids'], ['solids', 'stripes']]) {
    const good = G[take].map((i) => [i, roads(pos, i, 2.06)]), bad = G[other].map((i) => [i, roads(pos, i, 1.75)]); if (good.some((q) => !q[1].length)) continue;
    // tied up by THEIR balls or the 8: never by its own group, at most one pocket lost to the angle
    const own = new Set(G[other]), tied = bad.map((q) => [q[0], [0, 1, 2, 3, 4, 5].map((k) => stop(pos, q[0], k))]).filter((q) => q[1].every((b) => b !== null && !own.has(b)) && q[1].filter((b) => b === 'side').length < 2); if (!tied.length) continue;
    const dead = tied.map((q) => q[0]), easy = bad.filter((q) => q[1].some((p) => p[1] < 0.45 && p[2] > 2.05)).map((q) => q[0]), easyT = good.filter((q) => q[1].some((p) => p[1] < 0.33)).map((q) => q[0]); if (easy.length < 2) continue;
    f++; console.log(JSON.stringify({ take, dead, tied, easy, easyT, good: Object.fromEntries(good), pos: Object.fromEntries(Object.entries(pos).map(([k, v]) => [k, v.map(r4)])), t: r.t, sp }));
  }
}
console.error(f, 'of', dry, 'dry of', n);
