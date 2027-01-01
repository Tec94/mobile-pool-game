// Helpers for a story told in several strokes: each starts where the last one stopped; balls are placed as the chain grows, off every path before them.
import { sim, HOUSE, HOLES, R, L, W, D } from '../../../tools/lib.mjs';
const SA = await import('../../../../src/ai/shot-ai.ts');
export { HOLES, R, L, W, D };
export const r4 = (v) => +v.toFixed(4), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const start = () => { const [seed = '1', secs = '40'] = process.argv.slice(2), rnd = SA.rng(+seed), t0 = Date.now(); return { rnd, U: (a, b) => a + rnd() * (b - a), late: () => Date.now() - t0 > secs * 1000 }; };
export const go = (balls, s) => { const r = sim(balls, { ang: s.aim * D, speed: s.power * HOUSE.maxSpeed, a: s.tip?.[0] ?? 0, b: s.tip?.[1] ?? 0 }); r.next = Object.fromEntries(Object.entries(r.final).filter(([, p]) => p).map(([i, p]) => [i, p.map(r4)])); return r; };
export const only = (r, id, k) => r.pots.length === 1 && r.pots[0].ball === id && (k === undefined || r.pots[0].pocket === k) && !r.scratch && r.first === id;
// the shortest distance from a point to every path of a stroke (ball centres)
export const gap = (r, p, skip = []) => { let m = 9; r.paths.forEach((q, j) => { if (!skip.includes(r.ids[j])) for (const s of q) m = Math.min(m, Math.hypot(s[1] - p[0], s[2] - p[1])); }); return m; };
// of 9 strokes (aim +-da, power +-4%), how many still do it
export const sure = (balls, s, ok, da = 0.15) => { let n = 0; for (const a of [-da, 0, da]) for (const q of [0.96, 1, 1.04]) n += !!ok(go(balls, { ...s, aim: s.aim + a, power: s.power * q })); return n; };
// centre-ball aim (deg) that sends ball o to pocket k, its cut (deg)
export const pot = (c, o, k, h = HOLES[k]) => { const d = dist(h, o), g = [o[0] - 2 * R * (h[0] - o[0]) / d, o[1] - 2 * R * (h[1] - o[1]) / d], a = Math.atan2(g[1] - c[1], g[0] - c[0]) / D; let cut = Math.abs(a - Math.atan2(h[1] - o[1], h[0] - o[0]) / D) % 360; if (cut > 180) cut = 360 - cut; return { aim: r4(a), cut, d, g }; };
export const inside = (p, m = 0.09) => p[0] > m && p[0] < L - m && p[1] > m && p[1] < W - m;
// one-rail banks of ball id from this table: [{s, k, t, rest, n: aims in a row that do it (`step` deg apart)}], best first. not: a pocket to leave out
export const banks = (b, id, { not = [], powers = [0.42, 0.55, 0.7], most = 60, step = 0.06, tip = [0, 0] } = {}) => {
  const out = [], o = b[id];
  for (const k of [0, 1, 2, 3, 4, 5]) for (const rail of [0, 1, 2, 3]) {
    if (not.includes(k)) continue; const h = HOLES[k], m = [[2 * R - h[0], h[1]], [2 * (L - R) - h[0], h[1]], [h[0], 2 * R - h[1]], [h[0], 2 * (W - R) - h[1]]][rail];
    if ([h[0] < 0.1, h[0] > L - 0.1, h[1] < 0.1, h[1] > W - 0.1][rail]) continue; const p = pot(b[0], o, k, m); if (p.cut > most) continue;
    for (const power of powers) { let run = [], best = []; for (let da = -1.2; da <= 1.25; da += step) { const s = { aim: r4(p.aim + da), power, tip }, r = go(b, s); if (only(r, id, k) && r.pots[0].railsBefore <= 2 && dist(r.objRailAt[id], h) > 0.35 && r.moved.size === 2) run.push({ s, k, t: r.pots[0].t, rest: r.t, cut: p.cut, rail }); else run = []; if (run.length > best.length) best = [...run]; }
      if (best.length > 2) out.push({ ...best[best.length >> 1], n: best.length }); } }
  return out.sort((a, b) => b.n - a.n); };
