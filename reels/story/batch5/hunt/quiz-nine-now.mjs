// 9-ball, the 9 near a corner: the long combo (1 into the 9) at the plain ghost aim leaves the 9 hanging, the carom (cue ball off the 1 into the 9) drops it with far more room. node quiz-nine-now.mjs [seed] [secs]
import { go, window, rng, dist, r4, open, HOLES, R, L, W, D } from './quizkit.mjs';
const [seed = '1', secs = '55'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(), C = [0, 0, 0, 0, 0]; let n = 0;
const nine = (r) => r.first === 1 && !r.scratch && r.pots.length === 1 && r.pots[0].ball === 9;
const back = (o, to, h = 2 * R) => { const d = dist(o, to); return [o[0] - h * (to[0] - o[0]) / d, o[1] - h * (to[1] - o[1]) / d]; }, ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) / D;
while (Date.now() - t0 < secs * 1000) {
  const k = [0, 1, 2, 3][U(0, 4) | 0], h = HOLES[k], sx = h[0] > 1 ? -1 : 1, sy = h[1] > 0.5 ? -1 : 1, o9 = [h[0] + sx * U(0.07, 0.24), h[1] + sy * U(0.07, 0.24)], o1 = [U(0.3, L - 0.3), U(0.15, W - 0.15)], q = dist(o1, o9); if (q < 0.75 || q > 1.25) continue;
  // 30 degree rule: a rolling cue ball leaves a half-ball hit about 34 degrees off its line, whatever the exact hit. So come in 34 degrees off the 1-to-9 line
  const th = ang(o1, o9) + (U(0, 1) < 0.5 ? 1 : -1) * U(26, 38), e = U(0.35, 0.8), c = [o1[0] - e * Math.cos(th * D), o1[1] - e * Math.sin(th * D)]; if (c[0] < 0.1 || c[0] > L - 0.1 || c[1] < 0.08 || c[1] > W - 0.08) continue;
  const g9 = back(o9, h), g1 = back(o1, g9), a = ang(c, g1); const cut = Math.abs(((a - ang(o1, g9) + 540) % 360) - 180), cut9 = Math.abs(((ang(o1, g9) - ang(o9, h) + 540) % 360) - 180); if (cut > 50 || cut9 > 45) continue; C[0]++;
  const b = { 0: c, 1: o1, 9: o9 }, P = 0.5, m = go(b, a, P); if (m.first !== 1 || m.scratch || m.pots.length || !m.final[9] || dist(m.final[9], h) > 0.085 || dist(m.final[9], o9) < 0.02) continue; C[1]++;
  if ([-0.1, 0.1].some((x) => go(b, a + x, P).pots.some((p) => p.ball === 9))) continue;
  // the carom: every aim that touches the 1
  const w0 = Math.asin(2 * R / dist(c, o1)) / D, l = ang(c, o1); let best = null; for (const p of [0.35, 0.45, 0.55]) for (let x = -w0; x <= w0; x += 0.25) if (nine(go(b, l + x, p)) ) { const r = go(b, l + x, p, [0, 0], 0.01), i9 = r.paths[2].findIndex((q) => dist([q[1], q[2]], o9) > 0.001), pt = r.paths[0].filter((q) => q[0] <= (r.paths[2][Math.max(0, i9)]?.[0] ?? 9)).pop(); if (!pt || dist([pt[1], pt[2]], o9) > 2.6 * R) continue; const w = window(b, l + x, p, nine, 1.2, 0.1); if (w && (!best || w.n > best.n)) best = w; }
  if (!best || best.n < 6) continue; C[2]++;
  const cw = window(b, a, P, nine, 2, 0.05); if (cw && cw.n * 0.05 > best.n * 0.1 / 1.9) continue;
  n++; const B = r4(b), f = go(B, best.aim, best.power); console.log(JSON.stringify({ k, balls: B, combo: { aim: +a.toFixed(3), cut: cut | 0, cut9: cut9 | 0, room: cw ? +(cw.n * 0.05).toFixed(2) : 0, end: m.final, d9: +dist(m.final[9], h).toFixed(3), t: m.t }, carom: best, cend: f.final, t: f.t, rails: f.cueRails, potT: f.pots[0]?.t }));
}
console.error(n, C);
