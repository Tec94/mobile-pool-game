// He scratches in a side pocket; the 8 is behind the head string. From behind the line a wide one-rail kick slides past the 8 by 3 to 15 mm; with ball in hand it is a plain pot. No stick lies over a ball. node rule-kitchen-kick.mjs [seed] [want] [secs]
import { D, HOLES, L, go, pot, rng, r4, ghostAng, dress, near } from './kit_b.mjs';
const [seed = '1', want = '3', secs = '45'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(); let n = 0; const C = [0, 0, 0, 0, 0, 0]; const BOX = [[150, 490, 720, 710]];
const stick = (c, aim) => Array.from({ length: 28 }, (_, i) => [0, c[0] - (i * 0.05 + 0.05) * Math.cos(aim * D), c[1] - (i * 0.05 + 0.05) * Math.sin(aim * D)]);
const path = (r, ...ids) => ids.flatMap((i) => r.paths[i] ?? []);
while (n < +want && Date.now() - t0 < secs * 1000) {
  const s = [4, 5][Math.floor(U(0, 2))], c = [r4(U(0.6, 1.7)), r4(s === 4 ? U(0.45, 0.85) : U(0.27, 0.67))], t = [r4(U(0.9, 1.5)), r4(U(0.2, 0.92))]; if (Math.hypot(c[0] - t[0], c[1] - t[1]) < 0.25) continue;
  const k = Math.floor(U(0, 6)), g = ghostAng(c, t, k) / D, h = HOLES[k]; if (k === s || Math.abs(((g - Math.atan2(h[1] - t[1], h[0] - t[0]) / D + 540) % 360) - 180) > 55) continue; const b = { 0: c, 10: t };
  const isS = (r) => r.first === 10 && r.pots.some((v) => !v.ball && v.k === s && v.t < 1.3) && r.rails.every((v) => v[0]) && r.t < 2.9 && !r.pots.some((v) => v.ball);
  let S = null; for (const p of [0.35, 0.45, 0.55]) for (const da of [-0.4, 0, 0.4]) { C[0]++; if (!S && [-0.1, 0, 0.1].every((x) => isS(go(b, g + da + x, p)))) S = { aim: r4(g + da), p, r: go(b, g + da, p, [0, 0], 10) }; } if (!S) continue; C[1]++;
  const ten = S.r.end[10], sS = stick(c, S.aim);
  for (let i = 0; i < 60; i++) {
    const m = U(0, 1) < 0.5 ? 1 : -1, yc = (v) => r4(m > 0 ? v : 1.1176 - v), e = [r4(U(0.15, 0.45)), yc(U(0.72, 0.98))], w = [r4(U(0.38, 0.53)), yc(U(0.12, 0.35))]; if (near([...path(S.r, 0, 10), ...sS], e) < 0.13) continue;
    const a0 = Math.atan2(e[1] - w[1], 2 * L - w[0] - e[0]) / D, P = [0.6, 0.7, 0.8][Math.floor(U(0, 3))]; C[2]++;
    for (let da = -5; da <= 5; da += 0.15) { const z = go({ 0: w, 8: e, 10: ten }, a0 + da, P, [0, 0], 10), q = near(z.paths[0], e); if (z.first > 0 || z.scratch || q < 0.0605 || q > 0.073) continue;
      const at = z.paths[0].find((v) => Math.hypot(v[1] - e[0], v[2] - e[1]) < q + 0.0005)[0], rb = z.rails.filter((v) => v[3] < at); if (rb.length !== 1 || rb[0][1] < 2.1) continue; C[3]++;
      const y = (() => { for (let j = 0; j < 14; j++) { const c2 = [r4(U(0.3, 0.8)), r4(U(0.2, 0.9))]; if (Math.hypot(c2[0] - e[0], c2[1] - e[1]) < 0.25) continue; const v = pot({ 0: c2, 8: e }, 8, { powers: [0.35], off: 0.8, ks: [0, 2] }); if (v && v.cut < 20 && near(stick(c2, v.aim), ten) > 0.07) return { c2, ...v }; } })(); if (!y) break; C[4]++;
      const zy = go({ 0: y.c2, 8: e }, y.aim, y.power, [0, 0], 10), F = dress(U, { ...b, 8: e }, [...path(S.r, 0, 10), ...sS, ...path(z, 0), ...stick(w, a0 + da), ...path(zy, 0, 8), ...stick(y.c2, y.aim), [0, ...w], [0, ...y.c2]], [9, 11, 14], BOX, 0.09); if (!F) break; C[5]++;
      const a = go(F, S.aim, S.p), M = { ...F, ...a.end, 0: w }, k2 = go(M, a0 + da, P, [0, 0], 10), W = { ...M, 0: y.c2 }, v = go(W, y.aim, y.power); if (!isS(a) || k2.first > 0 || k2.scratch || v.scratch || !v.pots.some((v) => v.ball === 8)) break;
      n++; console.log(JSON.stringify({ balls: F, aim: S.aim, p: S.p, s, scratchT: a.pots[0].t, t: a.t, kick: { balls: M, aim: r4(a0 + da), p: P, gapmm: r4((near(k2.paths[0], e) - 0.05715) * 1000), at, t: k2.t, end: k2.end[0] }, win: { balls: W, aim: y.aim, p: y.power, k: y.k, t: v.t, end: v.end[0] } })); i = 99; break; }
  }
}
console.error(C);
