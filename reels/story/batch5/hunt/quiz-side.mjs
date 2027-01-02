// One last solid, three pockets, the two far corners within 11 degrees. Cut it left and the cue ball goes right: the answer is top left, top right and the right side both send the cue ball to the wrong side of his balls, whatever the stroke.
// node quiz-side.mjs <seed> <seconds>
import { sim, HOUSE, D } from '../../../tools/lib.mjs';
import { ghost, open, dist, rng, r4, HOLES, L, W, R } from './quizkit.mjs';
const [seed, sec] = process.argv.slice(2).map(Number), u = rng(seed), end = Date.now() + sec * 1000, IN = (p, m) => p[0] > m && p[0] < L - m && p[1] > m && p[1] < W - m;
const MOUTH = [[-0.02, -0.02], [L + 0.02, -0.02], [-0.02, W + 0.02], [L + 0.02, W + 0.02], [L / 2, -0.04], [L / 2, W + 0.04]], far = (p) => Math.min(...MOUTH.map((h) => dist(h, p)));
const STROKES = [0.3, 0.38, 0.46, 0.55, 0.65].flatMap((p) => [[0, 0], [0, 0.35], [0, -0.35], [0.3, 0], [-0.3, 0]].map(([a, b]) => [p, a, b]));      // the shown stroke, 0.46 with no spin, is index 10
const go = (b, a, [p, s, t]) => sim(b, { ang: a * D, speed: p * HOUSE.maxSpeed, a: s, b: t }, 0.02);
const pot = (b, k, st) => { const g = ghost(b[0], b[5], k); for (const d of [0, 0.2, -0.2, 0.4, -0.4, 0.7, -0.7, 1, -1]) { const r = go(b, g.a + d, st); if (r.pots[0]?.ball === 5 && r.pots[0].pocket === k) return { a: +(g.a + d).toFixed(2), r }; } return null; };
const shot8 = (b, max, side = 1.1) => { let m = null; for (let k = 0; k < 6; k++) { const g = ghost(b[0], b[8], k); if (g.cut > max || !IN(g.g, R) || (k > 3 && Math.abs(HOLES[k][0] - b[8][0]) > side * Math.abs(HOLES[k][1] - b[8][1]))) continue; if (open(b, b[0], g.g, [0, 8]) && open(b, b[8], HOLES[k], [0, 8]) && (!m || g.cut < m.cut)) m = { k, cut: Math.round(g.cut) }; } return m; };
const n = [0, 0, 0, 0];
while (Date.now() < end) {
  const b = { 0: [u(0.12, 0.75), u(0.15, 0.95)], 5: [u(0.5, 1.0), u(0.2, 0.9)] }; if (dist(b[0], b[5]) < 0.3 || dist(b[0], b[5]) > 0.95) continue;
  const c = [3, 1, 4].map((k) => ghost(b[0], b[5], k)).filter((g) => g.cut < 56 && IN(g.g, R) && (g.k < 4 || Math.abs(HOLES[g.k][0] - b[5][0]) < 1.3 * Math.abs(HOLES[g.k][1] - b[5][1]))); if (c.length < 3 || Math.abs(c[1].cut - c[0].cut) > 11 || Math.min(c[0].cut, c[1].cut) < 9 || c[1].cut > 40) continue; n[0]++;      // one ball never has three pockets within 20 degrees: the two easiest are close, the third is wrong too
  const q0 = pot(b, 3, STROKES[10]), path = (r) => Math.min(...r.paths[0].filter((z) => z[0] > 0.3).map((z) => far([z[1], z[2]]))); if (!q0 || q0.r.scratch || far(q0.r.final[0]) < 0.3 || path(q0.r) < 0.17) continue; const q1 = pot(b, 1, STROKES[10]); if (!q1 || q1.r.scratch || path(q1.r) < 0.12 || dist(q0.r.final[0], q1.r.final[0]) < 0.35) continue;
  const V = c.slice(0, 3).map((g) => ({ k: g.k, cut: Math.round(g.cut), e: STROKES.map((s) => pot(b, g.k, s)) })); if (V.some((v) => !v.e[10])) continue; n[1]++;
  const ends = V.map((v) => v.e.map((x) => x && !x.r.scratch ? x.r.final[0] : null));
  for (const i of [0]) {
    const g = V[i].e[10], e0 = ends[i][10]; if (!e0 || far(e0) < 0.3 || g.r.paths[0].some((z) => z[0] > 0.3 && far([z[1], z[2]]) < 0.17)) continue;
    if (V[1].e[10].r.paths[0].some((z) => z[0] > 0.3 && far([z[1], z[2]]) < 0.12)) continue; const w = [0, 1, 2].filter((j) => j !== i), bad = w.flatMap((j) => ends[j]).filter(Boolean); n[2]++; let best = null;
    for (let t = 0; t < 2500; t++) {
      const x = { ...b, 8: [u(0.1, L - 0.1), u(0.08, W - 0.08)] }; if (dist(x[8], b[0]) < 0.2 || dist(x[8], b[5]) < 0.2 || far(x[8]) < 0.12 || dist(x[8], e0) > 1 || dist(x[8], e0) < 0.15) continue;
      const q = bad[Math.floor(u(0, bad.length))]; for (const [id, near] of [[10, 0.3], [12, 0.45], [14, 0.6]]) { const z = id === 10 ? q : bad[Math.floor(u(0, bad.length))], h = dist(z, x[8]), d = Math.min(u(0.08, near), h * 0.7), o = u(-0.05, 0.05); x[id] = [x[8][0] + d * (z[0] - x[8][0]) / h + o, x[8][1] + d * (z[1] - x[8][1]) / h - o]; }
      if ([10, 12, 14].some((m) => !IN(x[m], R + 0.004) || [0, 5, 8, 10, 12, 14].some((o) => o !== m && dist(x[m], x[o]) < 0.075) || V.some((v) => !open({ 1: x[m] }, b[5], HOLES[v.k], [], 2.6 * R)) || !open({ 1: x[m] }, b[0], b[5], [], 2.8 * R))) continue;
      const H = { 8: x[8], 10: x[10], 12: x[12], 14: x[14] }, s0 = shot8({ 0: e0, ...H }, 35); if (!s0 || V.some((v) => !open({ 1: x[8] }, b[5], HOLES[v.k], [], 2.6 * R))) continue;
      const cnt = (j) => ends[j].filter((z) => z && shot8({ 0: z, ...H }, 60, 1.6)).length, lose = w.map(cnt); if (Math.max(...lose) > 3) continue; const win = cnt(i), sc = win - 3 * (lose[0] + lose[1]); if (!best || sc > best.sc) best = { x, sc, win, lose, s0 };
    }
    if (!best || best.sc < 8) continue; n[3]++;
    const x = best.x, full = V.map((v) => STROKES.map((s) => pot(x, v.k, s))), H = (r) => Object.fromEntries(Object.entries(r.final).filter(([, v]) => v)), ok = (z, j) => !!(z && !z.r.scratch && z.r.pots.length === 1 && z.r.final[8] && shot8(H(z.r), 60, j === i ? 1.1 : 1.6)), cn = full.map((f, j) => f.filter((z) => ok(z, j)).length), s1 = full.map((f) => f[10]); if (!ok(s1[i], i) || w.some((j) => cn[j] > 3)) continue;
    console.log(JSON.stringify({ win: cn[i], lose: w.map((j) => cn[j]), ans: V[i].k, p: 0.46, q8: shot8(H(s1[i].r), 60), still: s1.map((z) => z ? [...z.r.moved].join() : 'x'), V: V.map((v, j) => ({ k: v.k, cut: v.cut, a: s1[j]?.a, end: s1[j]?.r.final[0]?.map((z) => +z.toFixed(3)), t: s1[j]?.r.t })), x: r4(x) }));
  }
}
console.log('n', n.join());
