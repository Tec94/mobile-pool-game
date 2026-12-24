// T3: one stroke that leaves the 8 on the lip, and the same stroke a hair harder that drops it. node lip.mjs [seed] [secs]
import { run, table, shotOf } from '../../tools/sweep.mjs'; import { R, D, HOLES, W } from '../../tools/lib.mjs';
const SA = await import('../../../src/ai/shot-ai.ts'), [seed = '1', secs = '50'] = process.argv.slice(2), rnd = SA.rng(+seed), U = (a, b) => a + rnd() * (b - a), t0 = Date.now(), r4 = (v) => +v.toFixed(4);
const go = (balls, aim, power) => { const sp = { balls, aim, power, tip: [0, 0] }, t = table(sp), r = run(t.B, t.ids, shotOf(sp)); return { r, e: r.balls[t.ids.indexOf(8)] }; };
let best = null;
while (Date.now() - t0 < +secs * 1000) {
  const k = [1, 3][Math.floor(rnd() * 2)], h = HOLES[k], o = [U(0.42, 0.6), U(0.3, W - 0.3)], u = [h[0] - o[0], h[1] - o[1]], d = Math.hypot(...u), c = [o[0] - u[0] / d * 0.3, o[1] - u[1] / d * 0.3 + U(-0.03, 0.03)];
  if (c[0] < 0.1 || c[1] < 0.08 || c[1] > W - 0.08) continue; const balls = { 0: c.map(r4), 8: o.map(r4) };
  const g = [o[0] - 2 * R * u[0] / d, o[1] - 2 * R * u[1] / d], aim = r4(Math.atan2(g[1] - c[1], g[0] - c[0]) / D); let lo = 0.2, hi = 0.7; const drops = (p) => { const x = go(balls, aim, p); return x.r.pots.length === 1 && x.r.pots[0].ball === 8 && x.r.pots[0].pocket === k && !x.r.scratch; };
  if (!drops(hi) && !drops((hi = 0.5))) continue; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (drops(m)) hi = m; else lo = m; }
  const a = go(balls, aim, lo), b = go(balls, aim, hi), lip = Math.hypot(a.e.x - h[0], a.e.y - h[1]); if (!a.e.on || lip > 0.12 || !drops(hi)) continue;
  const out = { balls, aim, stop: lo, drop: hi, pocket: k, lip: r4(lip), at: [r4(a.e.x), r4(a.e.y)], rest: a.r.t, falls: b.r.pots[0].t }; if (!best || lip < best.lip) best = out;
}
console.log(JSON.stringify(best));
