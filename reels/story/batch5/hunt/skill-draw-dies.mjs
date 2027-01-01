// Low tip, long straight pot down the table. Soft (35 to 42%): the cue ball arrives rolling and follows the 2 into the pocket. 100%: it comes back. node skill-draw-dies.mjs [seed] [want] [secs]
import { D, HOLES, go, pot, rng, r4, ghostAng, dress, near } from './kit_b.mjs';
const [seed = '1', want = '4', secs = '50'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(); let n = 0; const C = [0, 0, 0, 0, 0];
const BOX = [[110, 740, 780, 1040], [150, 1320, 780, 1480]];
while (n < +want && Date.now() - t0 < secs * 1000) {
  const k = 1, h = HOLES[k], o = [U(2.06, 2.19), U(0.05, 0.17)], dh = Math.hypot(h[0] - o[0], h[1] - o[1]), a = Math.atan2(h[1] - o[1], h[0] - o[0]) + U(-0.05, 0.05), d = U(0.6, 0.95), c = [o[0] - d * Math.cos(a), o[1] - d * Math.sin(a)]; if (c[1] < 0.1 || c[1] > 1.02) continue;
  const b = { 0: c.map(r4), 2: o.map(r4) }, a0 = ghostAng(b[0], b[2], k) / D;
  for (const tip of [-0.33, -0.3, -0.27, -0.24]) for (const ps of [0.35, 0.38, 0.4, 0.42]) for (const pf of [1]) {
    const f = (x, p, B = b) => go(B, a0 + x, p, [0, tip], 10), two = (r) => r.pots.length === 1 && r.pots[0].ball === 2 && r.pots[0].k === k, sc = (r) => r.pots.length === 2 && r.pots[0].ball === 2 && r.pots[1].ball === 0 && r.pots[1].k === k; C[0]++;
    const s = f(0, ps); if (!sc(s) || s.slip[1] < 0.95) continue; C[1]++; const q = f(0, pf); if (!two(q)) continue; const back = (q.at[0] - q.end[0][0]); if (back < 0.35) continue; C[2]++;
    if (![-0.1, 0.1].every((x) => sc(f(x, ps)) && two(f(x, pf)))) continue; C[3]++;
    const P = [...s.paths[0], ...s.paths[2], ...q.paths[0], ...q.paths[2]];
    for (let i = 0; i < 25; i++) {
      const six = dress(U, b, P, [6], BOX, 0.1); if (!six) continue; const z = pot({ 0: q.end[0], 6: six[6] }, 6, { powers: [0.4, 0.5], off: 0.4 }); if (!z || z.cut > 25 || z.t > 4.2) continue; C[4]++;
      const zp = go({ 0: q.end[0], 6: six[6] }, z.aim, z.power, [0, 0], 10), B = dress(U, six, [...P, ...zp.paths[0], ...zp.paths[6]], [7, 8, 10, 11, 13], BOX); if (!B) continue;
      const s2 = f(0, ps, B), q2 = f(0, pf, B), { 2: _, ...E } = { ...B, 0: q2.end[0] }, z2 = go(E, z.aim, z.power); if (!sc(s2) || !two(q2) || z2.scratch || z2.pots.length !== 1 || z2.pots[0].ball !== 6) continue;
      n++; console.log(JSON.stringify({ balls: B, aim: +a0.toFixed(3), ps, pf, tip, back: r4(back), slipS: s.slip.map(r4), slipF: q.slip.map(r4), hitS: s.hitT, whiteIn: s.pots[1].t, tF: q.t, endF: q2.end[0], d: r4(d), next: { aim: z.aim, p: z.power, k: z.k, end: z2.end[0], t: z2.t } })); break;
    } break;
  }
}
console.error(C);
