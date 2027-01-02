// Open table: Dale's combo, 3 into the 12 and the 12 drops (top right corner); the 3 stays and is an easy make from where the cue ball stops (wrong ball first: he is stripes); then you, ball in hand, a plain solid. One of each went on the break (the 2 and the 14), so the table is open with 13 up; the lower table stays free for words. node rule-stripe-dropped.mjs [seed] [secs]
import { D, HOLES, L, W, go, rng, r4, dress, pot, ghostAng } from './kit_b.mjs';
const [seed = '1', secs = '50', K = '1'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(), k = +K, h = HOLES[k], C = [0, 0, 0, 0, 0, 0]; const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), sx = h[0] > 1 ? -1 : 1, sy = h[1] > 0.5 ? -1 : 1;
const flat = (r) => Object.values(r.paths).flat(), clear = (p, m = 0.3) => HOLES.every((v) => d(v, p) > m);
while (Date.now() - t0 < secs * 1000) {
  const tw = [r4(h[0] + sx * U(0.05, 0.13)), r4(h[1] + sy * U(0.05, 0.13))], th = Math.atan2(tw[1] - h[1], tw[0] - h[0]) + U(-0.25, 0.25), m = U(0.17, 0.4), a3 = [r4(tw[0] + m * Math.cos(th)), r4(tw[1] + m * Math.sin(th))];
  const ph = th + U(-0.5, 0.5), q = U(0.35, 0.6), c = [r4(a3[0] + q * Math.cos(ph)), r4(a3[1] + q * Math.sin(ph))]; if ([a3, c].some((p) => p[0] < 0.12 || p[0] > L - 0.12 || p[1] < 0.12 || p[1] > W - 0.12)) continue; C[0]++;
  const b = { 0: c, 3: a3, 12: tw }, a = Math.atan2(tw[1] - a3[1], tw[0] - a3[0]), g = Math.atan2(a3[1] - 0.05715 * Math.sin(a) - c[1], a3[0] - 0.05715 * Math.cos(a) - c[0]) / D, ok = (x, p) => { const r = go(b, x, p); return r.first === 3 && !r.scratch && r.pots.length === 1 && r.pots[0].ball === 12 && r.pots[0].k === k && r; };
  for (const p of [0.35, 0.45]) { const r = ok(g, p); if (!r || ![-1, 1].every((y) => ok(g + y, p)) || !ok(g, p * 1.08) || !ok(g, p * 0.92)) continue; C[1]++;
    const e = { 0: r.end[0], 3: r.end[3] }; if (!clear(e[0], 0.2) || d(e[3], h) < 0.11 || d(e[0], e[3]) < 0.2 || d(e[3], a3) < 0.06) continue; C[2]++;
    const s = pot(e, 3, { powers: [0.3, 0.4, 0.5], off: 0.3, ok: (r) => clear(r.end[0], 0.25) }); if (!s || s.cut > 35 || d(HOLES[s.k], e[3]) > 0.8) continue; C[3]++;
    const P = [...flat(go(b, g, p, [0, 0], 10)), ...flat(go(e, s.aim, s.power, [0, 0], 10))], full = dress(U, b, P, [1, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15], [[110, 1230, 770, 1570]], 0.085); C[5]++; if (!full) continue;
    const R1 = go(full, g, p), t2 = { ...R1.end }, R2 = go(t2, s.aim, s.power); if (R1.pots.length !== 1 || R1.pots[0].ball !== 12 || R2.first !== 3 || R2.pots.length !== 1 || R2.scratch) continue;
    const t3 = { ...R2.end }, best = []; for (const id of [1, 4, 5, 6, 7]) for (const kk of [1, 3, 4, 5]) { const o = t3[id], H = HOLES[kk], m = d(o, H); if (m > 0.75 || m < 0.2) continue; const v = Math.atan2(o[1] - H[1], o[0] - H[0]) + 0.12, cc = [r4(o[0] + 0.35 * Math.cos(v)), r4(o[1] + 0.35 * Math.sin(v))]; if (cc[0] < 0.1 || cc[0] > L - 0.1 || cc[1] < 0.1 || cc[1] > W - 0.1 || Object.entries(t3).some(([i, w]) => i !== '0' && d(w, cc) < 0.09)) continue;
      const B = { ...t3, 0: cc }, G = ghostAng(cc, o, kk) / D, f = (x) => { const r = go(B, x, 0.35); return r.first === id && !r.scratch && r.pots.length === 1 && r.pots[0].ball === id && clear(r.end[0], 0.3) && r; }; const r = f(G); if (r && f(G + 0.5) && f(G - 0.5)) best.push({ id, kk, cue: cc, aim: r4(G), t: r.pots[0].t, end: r.end[0] }); }
    if (!best.length) continue; C[4]++;
    console.log(JSON.stringify({ balls: full, aim: r4(g), p, t: R1.pots[0].t, T: R1.t, e, s: { aim: s.aim, p: s.power, k: s.k, cut: r4(s.cut), t: R2.pots[0].t, T: R2.t, end: R2.end[0] }, t2, t3, best })); break; }
}
console.error(C);
