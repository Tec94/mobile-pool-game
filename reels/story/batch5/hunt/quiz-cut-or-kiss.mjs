// The 4 is a thin cut to a corner; your own 6 sits beside that corner. The thin cut has next to no room and comes off the point, a glance off the 6 has plenty. node quiz-cut-or-kiss.mjs [seed] [secs]
import { go, pots, window, rng, dist, r4, ghost, HOLES, R, L, W, D } from './quizkit.mjs';
const [seed = '1', secs = '55'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(), C = [0, 0, 0, 0, 0]; let n = 0;
while (Date.now() - t0 < secs * 1000) {
  const k = [0, 1, 2, 3][U(0, 4) | 0], h = HOLES[k], sx = h[0] > 1 ? -1 : 1, sy = h[1] > 0.5 ? -1 : 1, in_ = (x, y) => [h[0] + sx * x, h[1] + sy * y];
  const o6 = in_(U(0.03, 0.4), U(0.03, 0.4)), o4 = in_(U(0.15, 0.55), U(0.12, 0.5)), ca = U(0, 6.283), cd = U(0.17, 0.42), c = [o4[0] + cd * Math.cos(ca), o4[1] + cd * Math.sin(ca)];
  if (c[0] < 0.08 || c[0] > L - 0.08 || c[1] < 0.07 || c[1] > W - 0.07 || dist(c, o6) < 0.15 || dist(c, o4) < 0.17 || dist(c, o4) > 0.42 || dist(o4, o6) < 0.14 || dist(o4, h) < dist(o6, h)) continue;
  const g = ghost(c, o4, k); if (dist(o6, h) < 0.1 || g.cut < 70 || g.cut > 87) continue; 
  // the 6 is a backstop: on the side of the pocket the cue ball's own line points to
  const cr = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]), al = (q) => Math.atan2(q[1] - o4[1], q[0] - o4[0]), df = (x) => (x + 3 * Math.PI) % (2 * Math.PI) - Math.PI, dv = df(g.a * D - al(h)), d6 = df(al(o6) - al(h)); if (d6 * dv < 0 || Math.abs(d6) < 10 * D || Math.abs(d6) > 50 * D) continue; C[0]++;
  const b = { 0: c, 4: o4, 6: o6 }, P = 0.5, m = go(b, g.a, P); if (m.scratch || m.pots.length) continue;
  const mk = (r) => r.first === 4 && !r.scratch && r.pots.length === 1 && r.pots[0].ball === 4 && r.pots[0].pocket === k, moved = (r) => dist(r.final[6], o6) > 0.004;
  const cw = window(b, g.a, P, (r) => mk(r) && !moved(r), 1, 0.05), cn = cw ? cw.n : 0; if (cn > 3) continue; C[1]++;
  // the kiss: a thicker hit, the 4 touches the 6 and drops
  const l = Math.atan2(o4[1] - c[1], o4[0] - c[0]) / D, e = g.a + (((l - g.a + 540) % 360) - 180) * 0.85; let best = null; for (const p of [0.45]) for (let q = 0.03; q <= 1; q += 0.15 / Math.abs(e - g.a)) { const a = g.a + (((e - g.a + 540) % 360) - 180) * q; if (!pots(b, a, p, 4, k)) continue; const r = go(b, a, p); if (!mk(r) || !moved(r)) continue; const w = window(b, a, p, (r) => mk(r) && moved(r), 1, 0.05); if (w && (!best || w.n > best.n)) best = w; }
  if (!best || best.n < 5 || best.n < 1.8 * cn) continue; C[2]++; const s = go(b, best.aim, best.power, [0, 0], 0.01), q = s.paths[1].findIndex((p, i) => dist([s.paths[2][Math.min(i, s.paths[2].length - 1)][1], s.paths[2][Math.min(i, s.paths[2].length - 1)][2]], o6) > 0.001);
  n++; console.log(JSON.stringify({ k, balls: r4(b), cut: { aim: +g.a.toFixed(3), deg: g.cut | 0, room: cn / 20, near: +Math.min(...go(b, g.a, P, [0, 0], 0.005).paths[1].map((p) => dist([p[1], p[2]], h))).toFixed(3), end: m.final, t: m.t }, kiss: { ...best, end: s.final, t: s.t, potT: s.pots[0].t, rails: s.cueRails } }));
}
console.error(n, C);
