// Otis is on the 8, you have no shot: A rolls up behind your 5 (hidden, but no ball reaches a rail: foul), B clips your 3 to the rail and hides too. His ball in hand on the 8 after A, his kick that misses after B. node quiz-legal-safe.mjs [seed] [secs]
import { D, HOLES, L, W, R, go, pot, rng, r4, near } from './kit_b.mjs'; import { easy } from './easy.mjs';
const [seed = '1', secs = '50'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(), C = [0, 0, 0, 0, 0, 0, 0]; let n = 0;
const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), inn = (v, m = 0.06) => v[0] > m && v[0] < L - m && v[1] > m && v[1] < W - m;
// can the cue ball touch ball s on a straight line? g: how much wider the blockers are taken
const seg = (b, p, q, skip, w) => Object.entries(b).every(([id, o]) => { if (skip.includes(+id)) return true; const u = [q[0] - p[0], q[1] - p[1]], t = Math.max(0, Math.min(1, ((o[0] - p[0]) * u[0] + (o[1] - p[1]) * u[1]) / (u[0] ** 2 + u[1] ** 2))); return d(o, [p[0] + t * u[0], p[1] + t * u[1]]) > w; });
export const sees = (b, s, g = 0) => { const c = b[0], o = b[s], e = d(c, o), u = [(o[0] - c[0]) / e, (o[1] - c[1]) / e]; for (let q = -0.98; q <= 0.985; q += 0.07) { const x = 2 * R * q, f = 2 * R * Math.sqrt(1 - q * q), p = [o[0] - u[0] * f - u[1] * x, o[1] - u[1] * f + u[0] * x]; if (seg(b, c, p, [0, s], 2 * R - g)) return true; } return false; };
const A = (b, a, p) => { const r = go(b, a, p); return r.first === 5 && !r.pots.length && !r.rails.length && !sees(r.end, 8) && r; };
const Bb = (b, a, p) => { const r = go(b, a, p); return r.first === 3 && !r.pots.length && r.rails.some((v) => v[0] === 3) && !sees(r.end, 8) && r; };
while (Date.now() - t0 < secs * 1000) {
  const c = [U(0.3, 1.9), U(0.15, 0.97)], o = [U(0.5, 1.75), U(0.38, 0.74)], q = d(c, o); if (q < 0.45 || q > 0.95) continue;
  const a = Math.atan2(o[1] - c[1], o[0] - c[0]), th = a + U(-0.16, 0.16), m = U(0.4, 1.1), e = [o[0] + m * Math.cos(th), o[1] + m * Math.sin(th)]; if (!inn(e, 0.09) || HOLES.some((h) => d(h, e) < 0.22)) continue; C[0]++;
  const b = { 0: c.map(r4), 5: o.map(r4), 8: e.map(r4) }; let F = null; for (const p of [0.11, 0.13, 0.15, 0.17]) for (const x of [-1, 0, 1]) { const r = !F && A(b, a / D + x, p); if (r && [[0.6, 1], [-0.6, 1], [0, 1.08], [0, 0.92]].every(([y, k]) => A(b, a / D + x + y, p * k))) F = { aim: r4(a / D + x), p, r }; } if (!F) continue; C[1]++;
  for (let i = 0; i < 60; i++) {
    const side = U(0, 4) | 0, g = U(0.045, 0.11), t = side < 2 ? [U(0.25, 1.95), side ? W - g : g] : [side > 2 ? L - g : g, U(0.2, 0.9)]; if (HOLES.some((h) => d(h, t) < 0.24) || d(t, c) < 0.3 || d(t, c) > 1.1 || d(t, o) < 0.25 || d(t, e) < 0.2 || d(F.r.end[0], t) < 0.2) continue;
    const at = Math.atan2(t[1] - c[1], t[0] - c[0]), w = Math.asin(2 * R / d(t, c)); if (Math.abs(Math.atan2(Math.sin(at - a), Math.cos(at - a))) < 0.35) continue;
    const f = U(0.45, 0.9) * (U(0, 1) < 0.5 ? -1 : 1), p = [0.16, 0.2, 0.25, 0.3][U(0, 4) | 0], ba = (at + f * w) / D, b2 = { ...b, 3: t.map(r4) }, r = go(b2, ba, p, [0, 0], 10); C[2]++;
    if (r.first !== 3 || r.pots.length || !r.rails.some((v) => v[0] === 3) || r.bbs.length > 1) continue; const z = r.end[0]; if (!inn(z, 0.05) || HOLES.some((h) => d(h, z) < 0.25) || d(z, e) < 0.45 || d(z, F.r.end[0]) < 0.3) continue;
    let G = null; if (!sees(r.end, 8)) G = b2; else for (let j = 0; j < 12 && !G; j++) { const k = Math.atan2(e[1] - z[1], e[0] - z[0]) + U(-0.25, 0.25), v = U(0.062, 0.12), y = [r4(z[0] + v * Math.cos(k)), r4(z[1] + v * Math.sin(k))]; if (!inn(y, 0.045) || near([...r.paths[0], ...r.paths[3]], y) < 0.061 && near(r.paths[0].slice(0, -25), y) < 0.061 || HOLES.some((h) => d(h, y) < 0.15) || [c, t, o, e].some((h) => d(h, y) < 0.1)) continue; if (Bb({ ...b2, 1: y }, ba, p)) G = { ...b2, 1: y }; } if (!G) continue; C[3]++;
    const ok = [[0.25, 1], [-0.25, 1], [0, 1.05], [0, 0.95]].filter(([y, k]) => Bb(G, ba + y, p * k)).length; if (ok < 3) continue;
    if (!G[1]) { for (let j = 0; j < 200; j++) { const y = [r4(U(0.1, 2.1)), r4(U(0.08, 1.04))]; if (near([...r.paths[0], ...r.paths[3]], y) > 0.1 && [c, o, e, t, F.r.end[0], F.r.end[5]].every((h) => d(h, y) > 0.17) && seg({ 1: y }, c, o, [], 0.1) && HOLES.every((h) => d(h, y) > 0.17)) { G = { ...G, 1: y }; break; } } if (!G[1]) continue; }
    const r1 = A(G, F.aim, F.p), r2 = Bb(G, ba, p); if (!r1 || !r2) continue; C[4]++; if (easy(G, [1, 3, 5], { min: 0.4 }).length) continue; C[5]++;
    // after A: ball in hand, the 8; after B: a kick that goes by the 8
    let H = null; for (let j = 0; j < 40 && !H; j++) { const k = [U(0.2, 2.0), U(0.15, 0.95)].map(r4); if (d(k, e) < 0.3 || d(k, e) > 0.65 || Object.values(r1.end).some((v) => d(v, k) < 0.1)) continue; const v = pot({ ...r1.end, 0: k }, 8, { powers: [0.4], off: 0.4 }); if (v && v.cut < 25) H = { white: k, ...v }; } if (!H) continue;
    let K = null; for (let x = -180; x < 180; x += 0.7) for (const s of [0.35, 0.5]) { const k = go(r2.end, x, s, [0, 0], 10); if (k.scratch || k.first > 0 || !k.rails.length) continue; const y = near(k.paths[0], e) - 2 * R; if (y > 0.008 && y < 0.05 && (!K || y < K.y)) K = { aim: r4(x), p: s, y: r4(y), rails: k.rails.length, t: k.t, end: k.end[0] }; } if (!K) continue; C[6]++;
    n++; console.log(JSON.stringify({ balls: G, A: { aim: F.aim, p: F.p, end: r1.end, t: r1.t, gap: r4(Math.min(r1.end[5][1], W - r1.end[5][1], r1.end[5][0], L - r1.end[5][0]) - R) }, B: { aim: r4(ba), p, end: r2.end, t: r2.t, ok, rail: r2.rails.find((v) => v[0] === 3) }, H, K })); break;
  }
}
console.error(n, C);
