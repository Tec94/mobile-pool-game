// Walt's soft safety: his 2 goes to a rail and then drops by accident, the cue ball stops behind the 8 with his 7 and your 13 both hidden. He kicks at the 7 off one rail and misses everything; ball in hand: your 13, then the 8. node safe_went_in.mjs [seed] [secs]
import { D, HOLES, L, W, R, go, pot, rng, r4, near } from './kit_b.mjs'; import { easy } from './easy.mjs';
const [seed = '1', secs = '50'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(), C = [0, 0, 0, 0, 0, 0, 0], late = () => Date.now() - t0 > secs * 1000; let n = 0;
const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), inn = (v, m = 0.06) => v[0] > m && v[0] < L - m && v[1] > m && v[1] < W - m, hole = (v) => Math.min(...HOLES.map((h) => d(h, v)));
const seg = (b, p, q, skip, w) => Object.entries(b).every(([id, o]) => { if (skip.includes(+id)) return true; const u = [q[0] - p[0], q[1] - p[1]], t = Math.max(0, Math.min(1, ((o[0] - p[0]) * u[0] + (o[1] - p[1]) * u[1]) / (u[0] ** 2 + u[1] ** 2))); return d(o, [p[0] + t * u[0], p[1] + t * u[1]]) > w; });
// can the cue ball touch ball s on a straight line? g: how much narrower the blockers are taken (the margin of the hide)
export const sees = (b, s, g = 0) => { const c = b[0], o = b[s], e = d(c, o), u = [(o[0] - c[0]) / e, (o[1] - c[1]) / e]; for (let q = -0.99; q <= 0.991; q += 0.06) { const x = 2 * R * q, f = 2 * R * Math.sqrt(1 - q * q), p = [o[0] - u[0] * f - u[1] * x, o[1] - u[1] * f + u[0] * x]; if (seg(b, c, p, [0, s], 2 * R - g)) return true; } return false; };
while (!late()) {
  // the 2 aimed at a pocket's mirror image in one rail, so that a soft bank can fall in
  const o = [U(0.1, 2.13), U(0.08, 1.04)].map(r4), h = HOLES[U(0, 6) | 0], rail = U(0, 4) | 0, x = rail < 2 ? [h[0], 2 * (rail ? W - R : R) - h[1]] : [2 * (rail > 2 ? L - R : R) - h[0], h[1]], th = Math.atan2(x[1] - o[1], x[0] - o[0]) + U(-0.06, 0.06), ct = U(-1, 1), l = U(0.25, 0.8), gh = [o[0] - 2 * R * Math.cos(th), o[1] - 2 * R * Math.sin(th)];
  if (d(x, h) < 0.3 || hole(o) < 0.15) continue; const a0 = th + ct, c = [gh[0] - l * Math.cos(a0), gh[1] - l * Math.sin(a0)].map(r4); if (!inn(c, 0.1)) continue;
  const aim = r4(a0 / D), p = [0.16, 0.19, 0.22, 0.26, 0.3, 0.35][U(0, 6) | 0], b = { 0: c, 2: o }, r = go(b, aim, p, [0, 0], 10); C[0]++;
  if (r.scratch || r.first !== 2 || r.pots.length !== 1 || r.rails.filter((v) => v[0] === 2).length < 1 || r.rails.filter((v) => v[0] === 2).length > 2 || r.bbs.length > 1) continue;
  const P = r.paths[2], rl = r.rails.find((v) => v[0] === 2), run = d([rl[1], rl[2]], HOLES[r.pots[0].k]), e = P.at(-1), m = P.findLast((x) => x[0] < e[0] - 0.1) ?? P[0], v = d(m.slice(1), e.slice(1)) / (e[0] - m[0]), w = r.end[0]; if (run < 0.25 || v > 0.55 || hole(w) < 0.25 || !inn(w, 0.13) || d(w, r.at) < 0.1) continue; C[1]++; if (easy(b, [2], { min: 0.7, max: 45 }).length) continue; C[6]++;
  for (let i = 0; i < 400 && !late(); i++) {
    const ph = U(0, 2 * Math.PI), g = 2 * R + U(0.012, 0.045), e8 = [w[0] + g * Math.cos(ph), w[1] + g * Math.sin(ph)].map(r4); if (!inn(e8, 0.1) || hole(e8) < 0.2 || near(r.paths[0], e8) < 2 * R + 0.006 || near(P, e8) < 2 * R + 0.02) continue;
    const hid = () => { for (let j = 0; j < 20; j++) { const x = ph + U(-0.45, 0.45), q = U(0.3, 1.3), s = [w[0] + q * Math.cos(x), w[1] + q * Math.sin(x)].map(r4); if (inn(s, 0.05) && hole(s) > 0.13 && near(r.paths[0], s) > 0.09 && near(P, s) > 0.09 && !sees({ 0: w, 8: e8, 7: s }, 7, 0.008)) return s; } return null; };
    const s7 = hid(), s13 = hid(); if (!s7 || !s13 || d(s7, s13) < 0.2 || d(s7, e8) < 0.2 || d(s13, e8) < 0.2) continue; const B = { ...b, 7: s7, 8: e8, 13: s13 }; C[2]++;
    const r1 = go(B, aim, p, [0, 0], 10); if (r1.pots.length !== 1 || d(r1.end[0], w) > 0.002 || sees(r1.end, 7, 0.006) || sees(r1.end, 13, 0.006)) continue; if (easy(B, [7], { min: 0.7, max: 45 }).length) continue; C[3]++;
    const M = r1.end; let K = null;
    for (const q of [0.3, 0.4, 0.5]) { const T = []; for (let x = -180; x < 180; x += 0.5) { const k = go(M, x, q, [0, 0], 10); T.push([x, k]); }
      const hits = T.filter(([, k]) => k.first === 7 && !k.scratch && k.rails.filter((v) => !v[0] && v[3] < k.hitT).length === 1).map(([x]) => x);
      for (const [x, k] of T) { if (k.scratch || k.first > 0 || k.bbs.length || !k.rails.length || k.rails[0][0]) continue; const t1 = k.rails[0][3], t2 = k.rails[1]?.[3] ?? 99, y = near(k.paths[0].filter((v) => v[0] > t1 && v[0] < t2), s7) - 2 * R; if (y < 0.022 || y > 0.08 || !hits.some((h) => Math.abs(h - x) < 4) || hole(k.end[0]) < 0.2) continue; if (!K || y < K.y) K = { aim: r4(x), p: q, y: r4(y), rail: k.rails[0].slice(1, 3).map(r4), t: k.t, end: k.end[0] }; } }
    if (!K) continue; C[4]++;
    const M2 = { ...M, 0: K.end }; let H = null;
    for (let j = 0; j < 60 && !H; j++) { const k = [U(0.15, 2.08), U(0.13, 0.98)].map(r4); if (d(k, s13) < 0.3 || d(k, s13) > 0.65 || [e8, s7].some((v) => d(v, k) < 0.12)) continue; const v = pot({ ...M, 0: k }, 13, { powers: [0.3, 0.4], off: 0.4 }); if (!v || v.cut > 30 || hole(v.end[0]) < 0.2) continue;
      const z = pot(v.end, 8, { powers: [0.35, 0.45], off: 0.35 }); if (!z || z.cut > 35 || hole(z.end[0]) < 0.25 || d(v.end[0], v.end[8]) < 0.2) continue; H = { white: k, one: v, two: z }; }
    if (!H) continue; C[5]++; n++;
    console.log(JSON.stringify({ balls: B, aim, p, tPot: r1.pots[0].t, k: r1.pots[0].k, rails: r.rails.filter((v) => v[0] === 2).map((v) => v.slice(1).map(r4)), v: r4(v), t: r1.t, end: M, gap8: r4(g - 2 * R), K, H })); break;
  }
}
console.error(n, C);
