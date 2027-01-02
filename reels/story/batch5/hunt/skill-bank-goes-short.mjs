// One-rail bank of the 6: medium speed drops, the same aim at full speed lands short of the pocket, full speed aimed wider drops. node skill-bank-goes-short.mjs [seed] [want] [secs]
import { D, HOLES, R, L, W, go, rng, r4, dress } from './kit_b.mjs';
const [seed = '1', want = '3', secs = '50'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(), C = [0, 0, 0, 0, 0]; let n = 0;
while (n < +want && Date.now() - t0 < secs * 1000) {
  const o = [U(0.5, 1.9), U(0.25, 0.9)].map(r4), k = U(0, 6) | 0, h = HOLES[k], rail = h[1] > 0.5 ? 0 : 1, m = [h[0], rail ? 2 * (W - R) - h[1] : 2 * R - h[1]], dir = Math.atan2(m[1] - o[1], m[0] - o[0]) / D, run = Math.abs(h[0] - o[0]); if (run < 0.3 || run > 1.3) continue;
  const cut = U(-35, 35), d = U(0.3, 0.7), g = [o[0] - 2 * R * Math.cos(dir * D), o[1] - 2 * R * Math.sin(dir * D)], c = [g[0] - d * Math.cos((dir + cut) * D), g[1] - d * Math.sin((dir + cut) * D)].map(r4); if (c[0] < 0.1 || c[0] > L - 0.1 || c[1] < 0.1 || c[1] > W - 0.1) continue;
  const b = { 0: c, 6: o }, a0 = Math.atan2(g[1] - c[1], g[0] - c[0]) / D, in_ = (r) => r.pots.length === 1 && r.pots[0].ball === 6 && r.pots[0].k === k && !r.scratch && r.bbs.length === 1 && r.rails.filter((q) => q[0] === 6 && q[3] < r.pots[0].t).length <= 2; C[0]++;
  for (const ps of [0.38, 0.46, 0.55]) { let as = []; for (let x = -3; x <= 3; x += 0.15) if (in_(go(b, a0 + x, ps))) as.push(a0 + x); if (as.length < 3) continue; C[1]++;
    const a = as[as.length >> 1]; for (const ph of [1, 0.9]) {
      const f = go(b, a, ph, [0, 0], 10); if (f.pots.length || f.bbs.length > 1 || f.off) continue; const rs = f.rails.filter((q) => q[0] === 6), hit = rs[1]; if (!hit || (rs[0][2] > 0.5) !== (rail === 1) || (hit[2] > 0.5) === (rail === 1)) continue;
      const short = (h[0] - hit[1]) * Math.sign(h[0] - o[0]); if (short < 0.07 || short > 0.4) continue; C[2]++;
      let w = []; for (let x = -6; x <= 6; x += 0.12) if (in_(go(b, a + x, ph))) w.push(a + x); if (w.length < 3) continue; const wide = w[w.length >> 1]; C[3]++;
      if (![-0.1, 0.1].every((x) => in_(go(b, a + x, ps)) && !go(b, a + x, ph).pots.length && in_(go(b, wide + x, ph)))) continue; C[4]++;
      const P = [go(b, a, ps, [0, 0], 10), f, go(b, wide, ph, [0, 0], 10)].flatMap((r) => [...r.paths[0], ...r.paths[6]]); let B; for (let i = 0; i < 20 && !B; i++) B = dress(U, b, P, [1, 4, 8, 9, 11, 14], [[110, 330, 600, 560]], 0.1); if (!B) continue;
      const q = [go(B, a, ps), go(B, a, ph), go(B, wide, ph)]; if (!in_(q[0]) || q[1].pots.length || !in_(q[2])) continue;
      n++; console.log(JSON.stringify({ balls: B, a: +a.toFixed(3), wide: +wide.toFixed(3), ps, ph, k, cut: +cut.toFixed(0), short: r4(short), rail1: q.map((r) => r.rails.filter((v) => v[0] === 6).slice(0, 2).map((v) => [r4(v[1]), r4(v[2]), v[3]])), potT: [q[0].pots[0].t, q[2].pots[0].t], n: [as.length, w.length], hit: q[0].hitT, t: q.map((r) => r.t), end6: q[1].end[6], ends: q.map((r) => r.end[0]) })); break;
    } if (n >= +want) break; }
}
console.error(C);
