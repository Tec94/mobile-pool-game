// On the 8: his 11 hangs in the 8's pocket; the 8 knocks it in and follows, in the called pocket. Wants a slow, close follow and a wide window. node rule-dirty-8.mjs [seed] [secs]
import { D, HOLES, L, W, R, go, rng, r4, near, dress, ghostAng } from './kit_b.mjs';
const [seed = '1', secs = '50', K = '1'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(), C = [0, 0, 0, 0], k = +K, h = HOLES[k]; let n = 0; const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), sx = h[0] > 1 ? -1 : 1, sy = h[1] > 0.5 ? -1 : 1;
while (Date.now() - t0 < secs * 1000) {
  const his = [r4(h[0] + sx * U(0.03, 0.075)), r4(h[1] + sy * U(0.03, 0.075))]; if (his[0] < 0.0287 || his[0] > L - 0.0287 || his[1] < 0.0287 || his[1] > W - 0.0287 || d(his, h) < 0.065) continue;
  const th = Math.atan2(his[1] - h[1], his[0] - h[0]) + U(-0.25, 0.25), m = U(0.28, 0.5), e = [r4(his[0] + m * Math.cos(th)), r4(his[1] + m * Math.sin(th))]; if (e[0] < 0.1 || e[0] > L - 0.1 || e[1] < 0.1 || e[1] > W - 0.1) continue;
  const ph = th + U(-0.5, 0.5), q = U(0.3, 0.55), c = [r4(e[0] + q * Math.cos(ph)), r4(e[1] + q * Math.sin(ph))]; if (c[0] < 0.15 || c[0] > L - 0.15 || c[1] < 0.15 || c[1] > W - 0.15) continue; C[0]++;
  const b = { 0: c, 8: e, 11: his }, a = ghostAng(c, e, k) / D, f = (x, p) => { const r = go(b, x, p); return r.first === 8 && !r.scratch && r.pots.length === 2 && r.pots[0].ball === 11 && r.pots[1].ball === 8 && r.pots.every((v) => v.k === k) && HOLES.every((v) => d(v, r.end[0]) > 0.3) && r; };
  for (const p of [0.35, 0.45, 0.55]) for (const x of [-0.4, 0, 0.4]) { const r = f(a + x, p); if (!r) continue; C[1]++; if (![-0.15, 0.15].every((y) => f(a + x + y, p)) || !f(a + x, p * 1.07) || !f(a + x, p * 0.93)) continue; C[2]++;
    const gap = r.pots[1].t - r.pots[0].t, s = go(b, a + x, p, [0, 0], 10), v = s.paths[8].at(-1), w = s.paths[8].at(-9), sp = d(v.slice(1), w.slice(1)) / 0.08;   // the 8's speed at the lip
    n++; console.log(JSON.stringify({ q: r4(gap - sp / 3), gap: r4(gap), sp: r4(sp), lip: r4(d(his, h)), cut: r4(Math.abs(th - ph) / D), balls: b, aim: r4(a + x), p, t: r.t, pots: r.pots, end: r.end[0], rails: s.rails.filter((v) => !v[0]).length })); break; }
}
console.error(n, C);
