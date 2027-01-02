// 9-ball run-outs in order with as little rolling time as it takes: each ball drops fast and leaves the next one. Own search, every stroke still works a little off line. node show-speed-clock.mjs [seed] [secs]
import { L, W, D, HOLES, rng, r4, go, ghostAng } from './kit_b.mjs';
const [seed = '1', secs = '55'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(), late = () => Date.now() - t0 > secs * 1000; let best = 7.5;
const cutOf = (c, b, k) => { const h = HOLES[k]; return Math.abs(((ghostAng(c, b, k) - Math.atan2(h[1] - b[1], h[0] - b[0])) / D + 540) % 360 - 180); };
const view = (B, c, id) => Math.min(...[0, 1, 2, 3, 4, 5].map((k) => { const b = B[id], h = HOLES[k], clear = Object.entries(B).every(([i, p]) => { if (+i === id || !+i) return true; const s = (a, z) => { const vx = z[0] - a[0], vy = z[1] - a[1], t = ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / (vx * vx + vy * vy); return t < 0 || t > 1 ? 9 : Math.hypot(p[0] - a[0] - t * vx, p[1] - a[1] - t * vy); }; return s(c, b) > 0.062 && s(b, h) > 0.062; }), side = k > 3 ? Math.abs(Math.atan2(h[0] - b[0], Math.abs(h[1] - b[1])) / D) : 0; return clear && side < 45 ? cutOf(c, b, k) + 25 * Math.hypot(h[0] - b[0], h[1] - b[1]) + 12 * Math.hypot(c[0] - b[0], c[1] - b[1]) : 999; }));
function shots(B, id) {
  const out = [], c = B[0];
  for (let k = 0; k < 6; k++) { const cut = cutOf(c, B[id], k); if (cut > 55) continue; const g = ghostAng(c, B[id], k) / D;
    for (const p of [0.35, 0.5, 0.65, 0.8]) for (const v of [-0.25, 0, 0.25]) { const f = (da) => { const r = go(B, g + da, p, [0, v]); return r.first === id && !r.scratch && r.pots.length === 1 && r.pots[0].ball === id && r.pots[0].k === k ? r : null; };
      for (const da of [0, -0.5, 0.5]) { const r = f(da); if (!r) continue; if (!f(da - 0.1) || !f(da + 0.1)) break; const q = r.pots[0].t; if (q > (id < 9 ? 1 : 1.6) || (id > 8 && q < 0.85) || Math.hypot(HOLES[k][0] - B[id][0], HOLES[k][1] - B[id][1]) < 0.25) break;   // no tap-ins, and the 9 is a long one
        const nx = id < 9 ? view(r.end, r.end[0], id + 1) : 0; if (nx < 75) out.push({ aim: r4(g + da), power: p, tip: [0, v], k, t: q, rest: r.t, end: r.end, c: q + nx / 90 }); break; } } }
  return out.sort((a, b) => a.c - b.c).slice(0, 3);
}
function dfs(B, id, T, line) { if (late() || T > best) return; if (id > 9) { best = T; console.log(JSON.stringify({ T: r4(T), strokes: line })); return; } for (const s of shots(B, id)) dfs(s.end, id + 1, T + s.t, [...line, { id, balls: B, aim: s.aim, power: s.power, tip: s.tip, k: s.k, t: s.t, rest: s.rest, end: s.end }]); }
while (!late()) { const B = {}; for (let i = 0; i < 10; i++) { let p, n = 0; do p = [r4(U(0.18, L - 0.18)), r4(U(0.2, W - 0.2))]; while (Object.values(B).some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.17) && n++ < 200); B[i] = p; } const s0 = Date.now(); if (view(B, B[0], 1) < 60) dfs(B, 1, 0, []); }
