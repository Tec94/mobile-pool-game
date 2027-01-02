// A safety: clip your 2 and the cue ball stops behind the 8 with every stripe blocked; the other way it goes far away and still sees his hanger. node quiz-hide-the-white.mjs [seed] [secs]
import { go, left, ghost, window, clean, rng, dist, r4, open, HOLES, R, L, W, D } from './quizkit.mjs';
const [seed = '1', secs = '55'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(), C = [0, 0, 0, 0, 0, 0], ALL = [0, 1, 2, 3, 4, 5]; let n = 0;
// can the cue ball touch ball s on a straight line?
const sees = (b, s) => { const c = b[0], o = b[s], d = dist(c, o), u = [(o[0] - c[0]) / d, (o[1] - c[1]) / d]; for (let q = -0.96; q <= 0.97; q += 0.12) { const e = 2 * R * q, f = 2 * R * Math.sqrt(1 - q * q), g = [o[0] - u[0] * f - u[1] * e, o[1] - u[1] * f + u[0] * e]; if (open(b, c, g, [0, s], 2 * R)) return true; } return false; };
const hid = (b) => [9, 11, 14].every((s) => !sees(b, s));
const view = (b, id) => ALL.map((k) => ghost(b[0], b[id], k)).filter((x) => (x.k < 4 || Math.abs(HOLES[x.k][0] - b[id][0]) < 1.5 * Math.abs(HOLES[x.k][1] - b[id][1])) && x.g[0] > R && x.g[0] < L - R && x.g[1] > R && x.g[1] < W - R && open(b, b[0], x.g, [0, id], 2 * R) && open(b, b[id], HOLES[x.k], [0, id], 2 * R));
const inn = (p, m = 0.07) => p[0] > m && p[0] < L - m && p[1] > m && p[1] < W - m;
const legal = (r) => r.first === 2 && !r.scratch && !r.pots.length, railed = (r) => r.rails2;
import { table, run, shotOf } from './quizkit.mjs'; import { play, HOUSE } from '../../../tools/lib.mjs';
const rail = (balls, aim, power) => { const { B } = table({ balls }); let hit = false, ok = false; play(B, { ang: aim * D, speed: power * HOUSE.maxSpeed, a: 0, b: 0 }, (ev) => { for (const e of ev) { if (e.t === 'bb') hit = true; if (e.t === 'rail' && hit) ok = true; } }, HOUSE, 9000); return ok; };
while (Date.now() - t0 < secs * 1000) {
  const c = [U(0.3, L - 0.3), U(0.15, W - 0.15)], o = [U(0.2, L - 0.2), U(0.12, W - 0.12)], d = dist(c, o); if (d < 0.25 || d > 0.8) continue;
  const l = Math.atan2(o[1] - c[1], o[0] - c[0]) / D, w0 = Math.asin(2 * R / d) / D, x = U(-0.85, 0.85) * w0, p = [0.2, 0.25, 0.3, 0.35][U(0, 4) | 0], b0 = { 0: c, 2: o }, r = go(b0, l + x, p, [0, 0], 0.02); if (!legal(r) || !rail(b0, l + x, p)) continue; C[0]++;
  const e = r.final[0], k = [0, 1, 2, 3][U(0, 4) | 0], h = HOLES[k]; if (!inn(e) || dist(e, h) < 0.8 || ALL.some((q) => dist(HOLES[q], e) < 0.2)) continue;
  const sx = h[0] > 1 ? -1 : 1, sy = h[1] > 0.5 ? -1 : 1, s14 = [h[0] + sx * U(0.03, 0.055), h[1] + sy * U(0.03, 0.055)]; if (dist(s14, h) < 0.06) continue;
  const a = Math.atan2(s14[1] - e[1], s14[0] - e[0]), q8 = U(0.062, 0.095), e8 = [e[0] + q8 * Math.cos(a + U(-0.25, 0.25)), e[1] + q8 * Math.sin(a + U(-0.25, 0.25))]; if (!inn(e8, 0.045)) continue;
  const P = r.paths.flat(), nearP = (v, g) => P.some((z) => dist([z[1], z[2]], v) < g); if (r.paths[0].slice(0, -2).some((z) => dist([z[1], z[2]], e8) < 2.02 * R) || r.paths[1].some((z) => dist([z[1], z[2]], e8) < 2.1 * R)) continue; C[1]++;
  const b = { 0: c, 2: o, 8: e8, 14: s14 }; let bad = 0; for (const id of [9, 11]) { let v, i = 0; for (; i < 40; i++) { const t = a + U(-0.5, 0.5), m = U(0.35, 1.4); v = [e[0] + m * Math.cos(t), e[1] + m * Math.sin(t)]; if (inn(v) && !nearP(v, 0.09) && Object.values(b).every((z) => dist(z, v) > 0.16) && dist(v, h) > 0.25) break; } if (i === 40) { bad = 1; break; } b[id] = v; } if (bad) continue;
  const A = go(b, l + x, p); if (!legal(A) || !hid(left(A))) continue; C[2]++;
  if (view(b, 2).some((y) => y.cut < 62)) continue; C[3]++;
  const ok = (da, k) => { const q = go(b, l + x + da, p * k); return legal(q) && hid(left(q)) && dist(q.final[0], q.final[8]) < 0.14; }; const nz = [[0.25, 1], [-0.25, 1], [0, 1.05], [0, 0.95], [0.12, 1.03], [-0.12, 0.97]].filter((v) => ok(...v)).length; if (nz < 4) continue; C[4]++;
  // the far option: same ball, another hit or speed, ends a long way off and looks straight at the 14
  let B = null; for (let i = 0; i < 80 && !B; i++) { const y = U(-0.95, 0.95) * w0, pw = [0.25, 0.35, 0.45, 0.55][U(0, 4) | 0], q = go(b, l + y, pw); if (!legal(q) || !rail(b, l + y, pw) || !inn(q.final[0], 0.03)) continue; const f = left(q); if (dist(f[0], f[14]) < 1.3 || Math.min(f[0][0], L - f[0][0], f[0][1], W - f[0][1]) > 0.14 || dist(f[8], e8) > 0.001) continue; const g = ghost(f[0], f[14], k); if (g.cut > 30 || !open(f, f[0], g.g, [0, 14])) continue; const z = window(f, g.a, 0.35, (r) => clean(r, 14, k), 1, 0.125); if (!z || z.n < 7) continue; B = { aim: +(l + y).toFixed(3), power: pw, end: q.final, t: q.t, his: { ...z, end: go(f, z.aim, 0.35).final } }; } if (!B) continue; C[5]++;
  n++; console.log(JSON.stringify({ k, balls: r4(b), A: { aim: +(l + x).toFixed(3), power: p, nz, end: A.final, t: A.t, rails: A.cueRails, gap: +dist(A.final[0], A.final[8]).toFixed(3) }, B }));
}
console.error(n, C);
