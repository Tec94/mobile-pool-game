// He scratches in a side pocket; the 8 is behind the head string. From behind the line a one-rail kick slides past the 8; with ball in hand it is a plain pot. node rule-kitchen-kick.mjs [seed] [want] [secs]
import { D, HOLES, L, R, go, pot, rng, r4, ghostAng, dress, near } from './kit_b.mjs';
const [seed = '1', want = '3', secs = '50'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(); let n = 0; const C = [0, 0, 0, 0]; const BOX = [[150, 470, 720, 720], [150, 1010, 720, 1180]];
const HS = L / 4; // the head string
while (n < +want && Date.now() - t0 < secs * 1000) {
  // his shot: stripe 10 thin or full, misses nothing we claim; the white goes straight into a side pocket
  const s = [4, 5][Math.floor(U(0, 2))], c = [r4(U(0.6, 1.7)), r4(s === 4 ? U(0.55, 1.0) : U(0.12, 0.55))], t = [r4(U(0.9, 1.5)), r4(U(0.2, 0.92))]; if (Math.hypot(c[0] - t[0], c[1] - t[1]) < 0.25) continue;
  const k = Math.floor(U(0, 6)), g = ghostAng(c, t, k) / D, h = HOLES[k]; if (k === s || Math.abs(((g - Math.atan2(h[1] - t[1], h[0] - t[0]) / D + 540) % 360) - 180) > 55) continue; const b = { 0: c, 10: t }, isS = (r) => r.first === 10 && r.pots.some((v) => !v.ball && v.k === s && v.t < 1.9) && r.rails.filter((v) => !v[0]).length === 0;
  let S = null; for (const p of [0.45, 0.6]) for (const da of [-0.3, 0, 0.3]) { C[0]++; if (!S && [-0.12, 0, 0.12].every((x) => isS(go(b, g + da + x, p)))) { const r = go(b, g + da, p, [0, 0], 10); if (!r.pots.some((v) => v.ball === 10) || r.pots.every((v) => v.ball === 10 || !v.ball)) S = { aim: r4(g + da), p, r }; } } if (!S) continue; C[1]++;
  for (let i = 0; i < 40; i++) {
    const e = [r4(U(0.18, 0.42)), r4(U(0.3, 0.85))], w = [r4(U(0.4, 0.54)), r4(U(0.15, 0.97))]; if (near([...S.r.paths[0], ...S.r.paths[10]], e) < 0.12 || Math.abs(w[1] - e[1]) < 0.15) continue;
    const a0 = Math.atan2((e[1] - w[1]), (L - w[0]) + (L - e[0])) / D;
    for (const da of [-3, -2.5, -2, 2, 2.5, 3]) { const z = go({ 0: w, 8: e }, a0 + da, 0.85, [0, 0], 10), q = near(z.paths[0], e); if (z.first > 0 || z.scratch || q < 0.075 || q > 0.11 || z.rails[0][1] < 2) continue; C[2]++;
      const y = (() => { for (let j = 0; j < 12; j++) { const c2 = [r4(U(0.3, 0.75)), r4(U(0.2, 0.9))]; if (Math.hypot(c2[0] - e[0], c2[1] - e[1]) < 0.25) continue; const v = pot({ 0: c2, 8: e }, 8, { powers: [0.35], off: 0.8, ks: [0, 2] }); if (v && v.cut < 20) return { c2, ...v }; } })(); if (!y) continue; C[3]++;
      const zy = go({ 0: y.c2, 8: e }, y.aim, y.power, [0, 0], 10), F = dress(U, { ...b, 8: e }, [...S.r.paths[0], ...S.r.paths[10], ...z.paths[0], ...zy.paths[0], ...zy.paths[8], [0, ...w], [0, ...y.c2]], [9, 11, 14], BOX, 0.1); if (!F) continue;
      const a = go(F, S.aim, S.p), M = { ...F, ...a.end, 0: w }; if (!isS(a)) continue; if (a.pots.some((v) => v.ball === 10)) delete M[10]; const k2 = go(M, a0 + da, 0.85, [0, 0], 10), W = { ...M, 0: y.c2 }, v = go(W, y.aim, y.power); if (k2.first > 0 || k2.scratch || v.scratch || !v.pots.some((v) => v.ball === 8)) continue;
      n++; console.log(JSON.stringify({ balls: F, aim: S.aim, p: S.p, s, pots: a.pots, t: a.t, kick: { balls: M, aim: r4(a0 + da), p: 0.85, miss: r4(near(k2.paths[0], e)), at: k2.paths[0].find((v) => Math.hypot(v[1] - e[0], v[2] - e[1]) < 0.12)?.[0], t: k2.t, rails: k2.rails.length, end: k2.end[0] }, win: { balls: W, aim: y.aim, p: y.power, k: y.k, t: v.t, end: v.end[0] } })); i = 99; break; }
  }
}
console.error(C);
