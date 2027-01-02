// 5 and 7 stuck together on a rail. One open solid (3) sends the cue ball into them and both end up with a pocket; the other (1) is the easier pot and leaves them stuck. node quiz-open-the-pair.mjs [seed] [secs]
import { go, left, ghost, window, clean, rng, dist, r4, open, HOLES, R, L, W, D } from './quizkit.mjs';
const [seed = '1', secs = '50'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(), ALL = [0, 1, 2, 3, 4, 5], C = [0, 0, 0, 0, 0, 0]; let n = 0;
const ins = (p) => p[0] > R && p[0] < L - R && p[1] > R && p[1] < W - R, steep = (o, k) => k > 3 && Math.abs(HOLES[k][0] - o[0]) > 1.1 * Math.abs(HOLES[k][1] - o[1]);
// pockets ball id can go to from ANY cue ball place (ghost on the table, not in another ball, road clear)
const ways = (b, id) => ALL.filter((k) => { const g = ghost(b[0], b[id], k).g; return !steep(b[id], k) && ins(g) && Object.entries(b).every(([i, p]) => +i === id || +i === 0 || dist(p, g) > 2 * R) && open(b, b[id], HOLES[k], [0, id], 2 * R); });
const view = (b, id) => ALL.map((k) => ghost(b[0], b[id], k)).filter((x) => !steep(b[id], x.k) && ins(x.g) && open(b, b[0], x.g, [0, id]) && open(b, b[id], HOLES[x.k], [0, id])).sort((a, b) => a.cut + 12 * a.d - b.cut - 12 * b.d);
while (Date.now() - t0 < secs * 1000) {
  C[0]++; const c = [U(0.3, 1.9), U(0.15, W - 0.15)], o = [U(0.15, L - 0.15), U(0.12, W - 0.12)], dd = dist(c, o); if (dd < 0.25 || dd > 0.9) continue;
  const v = view({ 0: c, 3: o }, 3)[0]; if (!v || v.cut > 42 || v.cut < 8 || v.d > 1.0) continue;
  const pw = [0.45, 0.55, 0.65][U(0, 3) | 0], r = go({ 0: c, 3: o }, v.a, pw, [0, 0], 0.01); if (!clean(r, 3, v.k)) continue; C[1]++;
  // where the cue ball first comes near a rail after the 3: the pair goes there
  const P = r.paths[0], i0 = P.findIndex((p) => dist([p[1], p[2]], v.g) < 0.03), q = P.findIndex((p, i) => i > i0 + 4 && Math.min(p[1], L - p[1], p[2], W - p[2]) < 0.13); if (i0 < 0 || q < 0 || q + 1 >= P.length) continue;
  const a = P[q], s = dist([P[q + 1][1], P[q + 1][2]], [a[1], a[2]]) / 0.01; if (s < 0.8 || dist([a[1], a[2]], v.g) < 0.45) continue;
  const vert = Math.min(a[1], L - a[1]) < 0.13; if (vert) continue; const near = vert ? (a[1] < 1 ? 1 : -1) : (a[2] < 0.5 ? 1 : -1), e = U(0.032, 0.05), sh = U(-0.05, 0.05), tl = U(-0.25, 0.25), h = R + 0.0008, m = vert ? [a[1] < 1 ? e : L - e, a[2] + sh] : [a[1] + sh, a[2] < 0.5 ? e : W - e];
  const dir = vert ? [near * Math.abs(Math.sin(tl)), Math.cos(tl)] : [Math.cos(tl), near * Math.abs(Math.sin(tl))], p5 = [m[0] - dir[0] * h, m[1] - dir[1] * h], p7 = [m[0] + dir[0] * h, m[1] + dir[1] * h];
  if (!ins(p5) || !ins(p7) || HOLES.some((x) => dist(x, m) < 0.3)) continue; C[2]++;
  const b = { 0: c, 3: o, 5: p5, 7: p7 }; if (dist(c, m) < 0.3 || dist(o, m) < 0.3 || ways(b, 5).length || ways(b, 7).length) continue;
  const good = (x) => { if (!clean(x, 3, v.k)) return false; const f = left(x); return f[5] && f[7] && dist(f[5], f[7]) > 0.15 && view(f, 5).some((y) => y.cut < 50) && view(f, 7).some((y) => y.cut < 50); };
  const w = window(b, v.a, pw, good, 0.8, 0.1); if (!w || w.n < 4) continue; C[3]++;
  const g = go(b, w.aim, pw), f = left(g); if (!good(g) || dist(f[5], b[5]) < 0.04 || dist(f[7], b[7]) < 0.04) continue;
  // next: the 5 or the 7 drops from there
  let nx = null; for (const id of [5, 7]) for (const y of view(f, id).filter((y) => y.cut < 42).slice(0, 2)) for (const p of [0.3, 0.4]) { const z = window(f, y.a, p, (x) => clean(x, id, y.k), 1, 0.125); if (z && z.n >= 7 && (!nx || z.n > nx.n)) nx = { id, k: y.k, cut: y.cut | 0, ...z }; } if (!nx) continue; C[4]++;
  // the easier ball that leaves them stuck
  let one = null; for (let j = 0; j < 60 && !one; j++) { const x = [U(0.1, L - 0.1), U(0.07, W - 0.07)], t = { ...b, 1: x }; if (Object.entries(b).some(([, p]) => dist(p, x) < 0.25) || P.some((p) => dist([p[1], p[2]], x) < 0.09)) continue; const y = view(t, 1)[0]; if (!y || y.cut > 22 || y.d > 0.55 || y.k === v.k) continue;
    if (!good(go(t, w.aim, pw))) continue; const z = window(t, y.a, 0.4, (r) => clean(r, 1, y.k) && dist(r.final[5], b[5]) < 1e-4 && dist(r.final[7], b[7]) < 1e-4 && dist(r.final[0], m) > 0.35, 1, 0.125); if (z && z.n >= 6) one = { k: y.k, cut: y.cut | 0, ...z, x, end: go(t, z.aim, 0.4).final[0] }; } if (!one) continue;
  n++; const T = r4({ ...b, 1: one.x }), F = go(T, w.aim, pw); console.log(JSON.stringify({ balls: T, three: { k: v.k, cut: v.cut | 0, ...w }, one, next: nx, end: F.final, apart: +dist(F.final[5], F.final[7]).toFixed(2), t: F.t, vert }));
}
console.error(n, C);
