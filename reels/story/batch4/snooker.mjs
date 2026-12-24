// T1: your last solid drops and the white stops behind the wall of stripes; then the kick that touches nothing. node snooker.mjs <file.json> [seed]
import { readFileSync } from 'node:fs'; import { run, table, shotOf } from '../../tools/sweep.mjs'; import { L, W, R, D, HOLES } from '../../tools/lib.mjs';
const SA = await import('../../../src/ai/shot-ai.ts'), [file, seed = '1'] = process.argv.slice(2), q = JSON.parse(readFileSync(file)), rnd = SA.rng(+seed), U = (a, b) => a + rnd() * (b - a), t0 = Date.now(), r4 = (v) => +v.toFixed(4), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const go = (sp) => { const { B, ids } = table(sp), r = run(B, ids, shotOf(sp), undefined, 0.02); r.ids = ids; return r; };
const seg = (p, a, b) => { const l = dist(a, b), t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l / l)); return dist(p, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); };
const hidden = (c) => { const e = q.balls[8], a = Math.atan2(e[1] - c[1], e[0] - c[0]), w = Math.asin(2 * R / dist(c, e)) * 0.96; for (let i = -6; i <= 6; i++) { const t = a + w * i / 6, end = [c[0] + Math.cos(t) * dist(c, e), c[1] + Math.sin(t) * dist(c, e)]; if (!Object.entries(q.balls).some(([k, p]) => +k !== 8 && seg(p, c, end) < 2 * R)) return false; } return true; };
while (Date.now() - t0 < 60000) {
  const c = [U(0.3, 0.95), U(0.15, 0.97)], k = [0, 2, 4, 5][Math.floor(rnd() * 4)], h = HOLES[k], o = [h[0] + (L / 2 - h[0]) * U(0.05, 0.4), h[1] + (W / 2 - h[1]) * U(0.15, 0.6)];
  if (dist(c, o) < 0.15 || Object.values(q.balls).some((p) => dist(p, c) < 3 * R || dist(p, o) < 3 * R)) continue;
  const d = dist(h, o), g = [o[0] - 2 * R * (h[0] - o[0]) / d, o[1] - 2 * R * (h[1] - o[1]) / d], sp = { balls: { 0: c.map(r4), 7: o.map(r4), ...q.balls }, aim: r4(Math.atan2(g[1] - c[1], g[0] - c[0]) / D), power: r4(U(0.25, 0.6)), tip: [0, r4(U(-0.3, 0.3))] };
  const r = go(sp); if (r.scratch || r.pots.length !== 1 || r.pots[0].ball !== 7 || r.t > 5.5) continue; if (r.ids.some((i, n) => i && i !== 7 && dist([r.balls[n].x, r.balls[n].y], sp.balls[i]) > 0.001)) continue;
  const e = r.cueEnd.map(r4); if (e[0] > 0.85 || e[0] < 0.3 || Math.abs(e[1] - W / 2) > 0.2 || !hidden(e)) continue;
  let kick = null; for (let a = 0; a < 360 && !kick; a += 0.5) for (const power of [0.45, 0.55]) { const s = { balls: { 0: e, ...q.balls }, aim: a, power, tip: [0, 0] }, x = go(s); if (x.first !== -1 || x.scratch || x.cueRails < 1) continue; const near = Math.min(...x.paths[0].map((p) => dist([p[1], p[2]], q.balls[8]))); if (near < 3.2 * R && (!kick || near < kick.near)) kick = { ...s, near: r4(near), rest: x.t, rails: x.cueRails }; }
  if (!kick) continue; console.log(JSON.stringify({ last: { ...sp, pocket: r.pots[0].pocket, t: r.pots[0].t, rest: r.t }, kick })); break;
}
