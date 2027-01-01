// Ball in hand on ball 1, then the 7. Dead straight (A) stops the white where his 11 hides the 7; a small angle (B), same speed and tip, rolls it to an open 7. node quiz-ball-in-hand.mjs [seed] [want] [secs]
import { go as go0, left, ghost, clean, rng, dist, r4, open, HOLES, R, L, W, D } from './quizkit.mjs';
let T = [0, 0]; const go = (b, a, p, t = T) => go0(b, a, p, t), window = (b, a0, p, f, span, step) => { let best = null, n = 0; for (let i = 0, N = Math.round(2 * span / step); i <= N + 1; i++) { const a = a0 - span + i * step; if (i <= N && f(go(b, a, p))) n++; else { if (n && (!best || n > best.n)) best = { n, aim: +(a - step * (n + 1) / 2).toFixed(3), power: p }; n = 0; } } return best; };
const [seed = '1', want = '5', secs = '50'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(); let n = 0; const C = [0, 0, 0, 0, 0], ALL = [0, 1, 2, 3, 4, 5];
const steep = (o, k) => k > 3 && Math.abs(HOLES[k][0] - o[0]) > 0.9 * Math.abs(HOLES[k][1] - o[1]), inn = (p, m = 0.08) => p[0] > m && p[0] < L - m && p[1] > m && p[1] < W - m;
const view = (b, c, id) => ALL.map((k) => ghost(c, b[id], k)).filter((x) => !steep(b[id], x.k) && open({ ...b, 0: c }, c, x.g, [0, id]) && open({ ...b, 0: c }, b[id], HOLES[x.k], [0, id])).sort((a, b) => a.cut + 12 * a.d - b.cut - 12 * b.d);
const at = (o, k, cut, d) => { const h = HOLES[k], l = Math.atan2(h[1] - o[1], h[0] - o[0]), g = [o[0] - 2 * R * Math.cos(l), o[1] - 2 * R * Math.sin(l)], a = l + cut * D; return [g[0] - d * Math.cos(a), g[1] - d * Math.sin(a)]; };
while (n < +want && Date.now() - t0 < secs * 1000) {
  const o = [U(0.2, L - 0.2), U(0.15, W - 0.15)], k = ALL[Math.floor(U(0, 6))], d = dist(o, HOLES[k]), p = [0.45, 0.5, 0.55][Math.floor(U(0, 3))]; if (steep(o, k) || d < 0.3 || d > 0.9) continue;
  const c = at(o, k, 0, U(0.32, 0.45)); if (!inn(c)) continue;
  const G = ghost(c, o, k), a = G.a; let e = null; for (const b of [-0.08, -0.12, -0.16, -0.2, -0.24]) { const r = go({ 0: c, 1: o }, a, p, [0, b]); if (clean(r, 1, k) && dist(r.final[0], G.g) < 0.035) { e = r.final[0]; T = [0, b]; break; } } if (!e) continue; C[0]++;      // a stop shot: a touch low
  for (let i = 0; i < 6; i++) {
    const s = [U(0.15, L - 0.15), U(0.1, W - 0.1)], de = dist(s, e); if (de < 0.55 || de > 1.3) continue;
    const q = U(0.3, 0.6) * de, u = [(s[0] - e[0]) / de, (s[1] - e[1]) / de], h = [e[0] + q * u[0], e[1] + q * u[1]], P = { 1: o, 7: s, 11: h };
    if (!open({ 0: c, ...P }, o, HOLES[k], [0, 1], 0.1) || dist(h, o) < 0.15 || dist(h, c) < 0.15 || dist(s, c) < 0.2) continue; C[1]++;
    for (let j = 0; j < 10; j++) {
      const cut = (U(0, 1) < 0.5 ? -1 : 1) * U(18, 36), c2 = at(o, k, cut, U(0.25, 0.45)); if (!inn(c2) || dist(c2, c) < 0.17 || !open({ ...P, 0: c2 }, c2, o, [0, 1])) continue;
      const g = ghost(c2, o, k), rr = go({ 0: c2, ...P }, g.a, p), f = rr.final; if (rr.scratch || !f[0]) continue; const v = view({ 7: s, 11: h }, f[0], 7)[0]; if (!v || v.cut > 32 || v.d > 1 || dist(f[0], s) > 0.9 || dist(f[0], s) < 0.25 || dist(f[0], e) < 0.35) continue; C[2]++;
      const good = (r) => clean(r, 1, k) && dist(r.final[7], s) < 0.001 && dist(r.final[11], h) < 0.001, B = window({ 0: c2, ...P }, g.a, p, good, 1.5, 0.1); if (!B || B.n < 6) continue;
      const A = window({ 0: c, ...P }, a, p, (r) => good(r), 1, 0.1); if (!A || A.n < 6) continue;
      const E = go({ 0: c, ...P }, a, p), e1 = E.final[0], t = Math.atan2(s[1] - e1[1], s[0] - e1[0]) / D, hid = [-1, -0.6, -0.3, 0, 0.3, 0.6, 1].every((x) => go({ 0: e1, 7: s, 11: h }, t + x * 0.95 * Math.asin(2 * R / dist(e1, s)) / D, 0.35, [0, 0]).first === 11); if (!hid) continue; C[3]++;
      const rb = go({ 0: c2, ...P }, B.aim, p), w = view({ 7: s, 11: h }, rb.final[0], 7)[0], K = w && window({ 0: rb.final[0], 7: s, 11: h }, w.a, 0.38, (r) => clean(r, 7, w.k), 1.5, 0.15); if (!K || K.n < 5) continue;
      const rk = go({ 0: rb.final[0], 7: s, 11: h }, K.aim, 0.38); n++;
      console.log(JSON.stringify({ k, p, tip: T, balls: r4({ 0: c, ...P }), B0: r4({ 0: c2 })[0], A: { aim: +a.toFixed(3), n: A.n, end: e1 }, B: { cut: +cut.toFixed(), ...B, end: rb.final[0], t: rb.t, rails: rb.cueRails }, K: { k: w.k, cut: +w.cut.toFixed(), ...K, end: rk.final[0] } })); i = 9; break;
    }
  }
}
console.error(C);
