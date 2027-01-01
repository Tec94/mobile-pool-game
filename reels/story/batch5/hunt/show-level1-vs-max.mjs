// Four stripes, three solids and the 8: a layout where the app's Rookie mostly misses its first ball and its Master mostly clears all five.
// node show-level1-vs-max.mjs [seed] [secs]; the AI's own think() and strike noise, nothing aimed by hand
import { run } from '../../../tools/sweep.mjs'; import { L, W, HOLES } from '../../../tools/lib.mjs';
import { think } from '../../../../src/ai/turn.ts'; import { newGame } from '../../../../src/rules/rules.ts';
const SA = await import('../../../../src/ai/shot-ai.ts'), [seed = '1', secs = '50'] = process.argv.slice(2), rnd = SA.rng(+seed), U = (a, b) => a + rnd() * (b - a), t0 = Date.now(), ID = [9, 11, 12, 14, 8, 2, 5, 7], r4 = (v) => +v.toFixed(4);
const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// how near a ball came to a pocket it did not drop in (m), and when
export const near = (v) => v.r.paths[v.ids.indexOf(v.first)].reduce((m, p) => { for (const h of HOLES) { const e = Math.hypot(h[0] - p[1], h[1] - p[2]); if (e < m[0]) m = [+e.toFixed(3), p[0]]; } return m; }, [9, 0]);
export function visit(balls, level, sd, max = 6) {
  const ids = [0, ...Object.keys(balls).map(Number).filter((x) => x)]; let B = ids.map((i) => ({ x: balls[i][0], y: balls[i][1], vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true })); const log = [];
  for (let k = 0; k < max; k++) {
    const left = ids.filter((i, j) => i && B[j].on), mine = left.filter((i) => i > 8); if (!left.includes(8)) break;
    const s = { ...newGame(8, 0, false), phase: 'play', turn: 1, solids: 0, hand: false, balls: left }, m = think(B.map((b) => ({ ...b })), [...ids], s, level, sd + k, 0), on8 = !mine.length, r = run(B, ids, m.shot, undefined, 0.02), p = r.pots.map((q) => q.ball);
    const ok = !r.scratch && p.some((i) => i >= 8) && !p.some((i) => i < 8) && !(p.includes(8) && !on8) && (!on8 || r.pots[0].pocket === m.call) && (on8 ? r.first === 8 : r.first > 8);
    log.push({ kind: m.kind, first: r.first, p, t: r.t, ok, scratch: r.scratch, rails: r.rails, r, shot: m.shot, ids }); if (!ok) break; B = r.balls.map((b) => ({ ...b, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0 }));
  }
  return log;
}
if (process.argv[1].endsWith('show-level1-vs-max.mjs')) while (Date.now() - t0 < secs * 1000) {
  const balls = {}; for (const id of [0, ...ID]) { let q, n = 0; do q = [r4(U(0.2, L - 0.2)), r4(U(0.14, W - 0.14))]; while ((q[0] > 1.16 && q[0] < 1.6) || Object.values(balls).some((p) => d(p, q) < 0.2) && n++ < 50); balls[id] = q; }
  let miss = 0; const N = []; for (let i = 0; i < 20; i++) { const v = visit(balls, 1, 1000 * i + 7, 1)[0]; const m = !v.ok && !v.scratch && v.first > 8 && !v.p.length; miss += m; if (m) N.push([v.first, near(v)[0]]); } if (miss < 13) continue;
  let clear = 0, T = []; for (let i = 0; i < 6; i++) { const v = visit(balls, 7, 1000 * i + 13); if (v.at(-1).ok && v.at(-1).p.includes(8)) { clear++; T.push(v.reduce((a, x) => a + x.t, 0)); } if (clear < i) break; } if (clear < 5 || T.reduce((a, b) => a + b) / T.length > 24) continue;
  console.log(JSON.stringify({ miss: miss / 20, N: N.slice(0, 9).join(' '), clear, T: T.map((x) => +x.toFixed(1)), balls }));
}
