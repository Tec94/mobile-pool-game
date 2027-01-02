// UK: he is snookered by the black, his escape misses everything; you jaw the black and it hangs. One shot on the black: he pots his last ball and the black. Two: you pot it. node rule-one-on-black.mjs [seed] [secs]
import { go, rng, r4, D, R, L, W, HOLES, pot } from './kit_b.mjs';
const [seed = '1', secs = '50'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), C = [0, 0, 0, 0, 0, 0, 0], late = () => Date.now() - t0 > secs * 1000;
const inn = (p, m = 0.08) => p[0] > m && p[0] < L - m && p[1] > m && p[1] < W - m; let n = 0;
while (!late()) {
  const kh = (U(0, 4)) | 0, h = HOLES[kh], sx = h[0] > 1 ? -1 : 1, sy = h[1] > 0.5 ? -1 : 1, his = [r4(h[0] + sx * U(0.06, 0.12)), r4(h[1] + sy * U(0.06, 0.12))], o8 = [r4(U(0.5, 1.75)), r4(U(0.2, 0.92))], d = dist(his, o8); if (d < 0.5) continue;
  const e = U(0.16, 0.5), th = Math.atan2(o8[1] - his[1], o8[0] - his[0]) + U(-0.05, 0.05), c0 = [r4(o8[0] + Math.cos(th) * e), r4(o8[1] + Math.sin(th) * e)]; if (!inn(c0)) continue; C[0]++;
  const B = { 0: c0, 8: o8, 12: his };
  const fouls = []; for (const [ax, v] of [[0, R], [0, L - R], [1, R], [1, W - R]]) { const m = [...his]; m[ax] = 2 * v - m[ax]; const a = Math.atan2(m[1] - c0[1], m[0] - c0[0]) / D; for (const da of [-3.5, -2.5, 2.5, 3.5]) for (const p of [0.35, 0.45]) { const r = go(B, a + da, p, [0, 0], 10); if (r.first !== -1 || r.scratch || r.off || r.rails[0]?.[3] === undefined) continue; const g = Math.min(...r.paths[0].map((q) => dist([q[1], q[2]], his))) / 2 / R - 1; if (g > 0.4 && g < 1.8 && inn(r.end[0], 0.1)) fouls.push({ balls: B, aim: r4(a + da), power: p, gap: +g.toFixed(2), next: r.end, t: r.t }); } }
  if (!fouls.length) continue; C[1]++;
  for (const f of fouls.slice(0, 4)) { const c1 = f.next[0]; if (dist(c1, o8) < 0.25 || dist(c1, o8) > 1.1) continue;
    for (let k = 0; k < 6; k++) { if (k === kh) continue; const hk = HOLES[k], dl = dist(hk, o8); if (dl < 0.4 || dl > 1.15) continue; const g = [o8[0] - 2 * R * (hk[0] - o8[0]) / dl, o8[1] - 2 * R * (hk[1] - o8[1]) / dl], a = Math.atan2(g[1] - c1[1], g[0] - c1[0]) / D, cut = Math.abs(((a - Math.atan2(hk[1] - o8[1], hk[0] - o8[0]) / D + 540) % 360) - 180); if (cut > 38) continue; C[2]++;
      if (!pot(f.next, 8, { ks: [k], off: 0.1 })) continue;
      for (const p of [0.35, 0.45]) for (let da = -2; da <= 2; da += 0.1) { if (late()) break; const r = go(f.next, a + da, p); if (r.first !== 8 || r.scratch || r.pots.length || r.bbs.length > 1) continue; const jaw = r.rails.filter((q) => q[0] === 8); if (jaw.length < 2 || jaw.some((q) => dist([q[1], q[2]], hk) > 0.16)) continue; if (dist(r.end[8], hk) > 0.15 || dist(r.end[8], hk) < 0.08 || !inn(r.end[0], 0.06)) continue; C[3]++;
        const y = pot(r.end, 8, { ks: [k], powers: [0.25, 0.35, 0.45], off: 0.4 }); if (!y) continue; C[4]++;
        const p1 = pot(r.end, 12, { ks: [kh], powers: [0.2, 0.3, 0.4, 0.5], off: 0.3, ok: (x) => pot(x.end, 8, { ks: [k], powers: [0.25, 0.35, 0.45], off: 0.3 }) }); if (!p1) continue; C[5]++; const p2 = pot(p1.end, 8, { ks: [k], powers: [0.25, 0.35, 0.45], off: 0.3 });
        n++; console.log(JSON.stringify({ kh, k, foul: f, jaw: { balls: f.next, aim: r4(a + da), power: p, next: r.end, t: r.t, hang: +dist(r.end[8], hk).toFixed(3), jaws: jaw.length }, you: { balls: r.end, ...y }, p1: { balls: r.end, ...p1 }, p2: { balls: p1.end, ...p2 } })); da = 9; } } } }
console.error(n, C);
