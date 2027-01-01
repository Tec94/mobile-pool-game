// Four stripes, three solids and the 8: a near straight, close first ball the app's Rookie misses at least half the time; the 8 sits on the left rail between two solids (a bank is the only way), and Master mostly clears all five.
// node show-level1-vs-max.mjs [seed] [secs]; the AI's own think() and strike noise, nothing aimed by hand
import { run } from '../../../tools/sweep.mjs'; import { L, W, R, HOLES } from '../../../tools/lib.mjs';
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
const banked = (v) => v.at(-1).r.paths[v[0].ids.indexOf(8)].some((p) => p[2] > W - R * 1.2);   // the 8 came off the left rail
if (process.argv[1].endsWith('show-level1-vs-max.mjs')) { const C = [0, 0, 0], G = {}, F = {}; while (Date.now() - t0 < secs * 1000) {
  const x8 = U(1.6, 1.76), y = () => r4(W - R - U(0.002, 0.03)), balls = { 8: [r4(x8), y()], 2: [r4(x8 - U(0.1, 0.17)), y()], 5: [r4(x8 + U(0.1, 0.17)), y()] };
  // the first ball: 0.4 to 0.65 m from the cue ball, 0.65 to 0.95 m from its pocket, cut under 8 degrees
  const k = [0, 2, 4, 1][rnd() * 4 | 0], h = HOLES[k], a = k === 4 ? Math.PI / 2 + U(-0.35, 0.35) : Math.atan2(W / 2 - h[1], L / 2 - h[0]) + U(-0.35, 0.35), dp = U(0.65, 0.95), dc = U(0.4, 0.65), b = a + U(-0.13, 0.13);
  const o = [r4(h[0] + dp * Math.cos(a)), r4(h[1] + dp * Math.sin(a))], c = [r4(o[0] + dc * Math.cos(b)), r4(o[1] + dc * Math.sin(b))], ok = (p) => p[0] > 0.12 && p[0] < L - 0.12 && p[1] > 0.1 && p[1] < W - 0.1; if (!ok(o) || !ok(c)) continue;
  balls[12] = o; balls[0] = c; if (Object.values(balls).some((p, i, A) => A.some((q, j) => i < j && d(p, q) < 0.09))) continue;
  for (const id of [9, 11, 14, 7]) { let q, n = 0; do q = [r4(U(0.2, L - 0.2)), r4(U(0.14, W - 0.2))]; while ((d(q, c) < 0.3 || (q[0] > 1.16 && q[0] < 1.55) || Object.values(balls).some((p) => d(p, q) < 0.2)) && n++ < 50); balls[id] = q; } C[0]++;
  let miss = 0; const N = []; for (let i = 0; i < 16; i++) { const v = visit(balls, 1, 1000 * i + 7, 1)[0], f = v.first; if (v.p.length || v.scratch || f < 9) continue; const o1 = balls[f], g = HOLES.map((h) => { const e = Math.atan2(h[1] - o1[1], h[0] - o1[0]) - Math.atan2(o1[1] - c[1], o1[0] - c[0]); return Math.abs(Math.atan2(Math.sin(e), Math.cos(e))) * 57.3; }), q = Math.min(...g), z = d(o1, HOLES[g.indexOf(q)]); if (q < 14 && z < 1) { miss++; N.push(`${f}: cut ${q.toFixed(0)}, ${d(c, o1).toFixed(2)} + ${z.toFixed(2)} m, by ${near(v)[0]}`); } if (i > 7 && miss < 2) break; }
  G[miss] = (G[miss] || 0) + 1; if (miss < 4) continue; C[1]++;
  let clear = 0, T = [], kinds = []; for (let i = 0; i < 8; i++) { const v = visit(balls, 7, 1000 * i + 13), e = v.at(-1); if (e.ok && e.p.includes(8) && banked(v)) { clear++; T.push(+v.reduce((a, x) => a + x.t, 0).toFixed(1)); } kinds.push(v.map((x) => x.kind[0] + x.p.join('+')).join(' ')); F[kinds.at(-1).replace(/\d+/g, '')] = (F[kinds.at(-1).replace(/\d+/g, '')] || 0) + 1; if (clear < i - 2) break; } if (clear < 5) continue; C[2]++;
  console.log(JSON.stringify({ miss: miss / 16, N, clear, k, T, kinds, balls }));
} console.error(C, G, F); }
