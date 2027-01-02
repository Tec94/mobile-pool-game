// Frank's 11 drops in pocket k2, so his rule sends the 8 there; an easier pocket k1 is right by it. He hits k2's jaws and the 8 comes back into another pocket (best: k1). One chain of two strokes. node story-last-pocket.mjs [seed] [secs]
import { start, go, only, sure, pot, inside, dist, r4, HOLES, L, W } from './chained.mjs';
const { U, rnd, late } = start(), out = []; const clear = (p) => Math.min(...HOLES.map((h) => dist(h, p)));
let n = 0, nb = 0;
while (!late()) {
  const k2 = [0, 2][rnd() * 2 | 0], h2 = HOLES[k2], o = [Math.abs(h2[0] - U(0.25, 0.8)), Math.abs(h2[1] - U(0.1, 0.6))].map(r4), c = [Math.abs(h2[0] - U(0.5, 1.3)), U(0.12, 1.0)].map(r4), p = pot(c, o, k2), l = dist(c, o);
  if (p.cut > 40 || p.d > 0.8 || l < 0.3 || l > 0.95 || !inside(o, 0.07)) continue;
  for (const power of [0.35, 0.5, 0.65]) for (const tip of [[0, -0.4], [0, 0], [0, 0.3]]) {
    const s = { aim: p.aim, power, tip }, b0 = { 0: c, 11: o }, r = go(b0, s); if (!only(r, 11, k2) || !inside(r.next[0], 0.13) || clear(r.next[0]) < 0.25) continue; const w = r.next[0];
    for (let q = 0; q < 12; q++) {
      const e = [L / 2 + U(0.06, 0.22), Math.abs((k2 === 2 ? W : 0) - U(0.16, 0.36))].map(r4), l8 = dist(w, e); if (l8 < 0.3 || l8 > 1.0) continue; const p2 = pot(w, e, k2); if (p2.cut > 58 || p2.d < 1.2) continue;
      const k1 = [0, 1, 2, 3, 4, 5].filter((k) => k !== k2).find((k) => { const x = pot(w, e, k); return x.cut < 42 && x.d < 0.42 && x.d > 0.15 && (k < 4 || Math.abs(HOLES[k][1] - e[1]) > 0.6 * x.d); }); if (k1 === undefined) continue; const easy = sure({ ...r.next, 8: e }, { aim: pot(w, e, k1).aim, power: 0.35 }, (x) => only(x, 8, k1), 0.3); if (easy < 8) continue;
      if (r.paths.some((pp) => pp.some((v) => Math.hypot(v[1] - e[0], v[2] - e[1]) < 0.09))) continue; n++;
      for (const pw of [0.55, 0.7, 0.8, 0.9]) for (const t2 of [[0, 0], [0, -0.3]]) for (let da = -1.5; da <= 1.5; da += 0.075) {
        const s2 = { aim: r4(p2.aim + da), power: pw, tip: t2 }, r2 = go({ ...r.next, 8: e }, s2); nb++; if (r2.pots.length !== 1 || r2.scratch || r2.first !== 8 || r2.pots[0].ball !== 8 || r2.pots[0].pocket === k2) continue;
        const j = r2.ids.indexOf(8), P = r2.paths[j]; let m = 9, mt = 0; for (const v of P) { const d = Math.hypot(v[1] - h2[0], v[2] - h2[1]); if (d < m) { m = d; mt = v[0]; } } if (m > 0.125 || clear(r2.next[0]) < 0.15) continue;
        const k = r2.pots[0].pocket, t8 = r2.pots[0].t; out.push({ easy, v: (k === k1 ? 10 : 0) + (k === (k2 ^ 2) ? 3 : 0) - m * 20 - Math.max(0, t8 - 4) * 2 - r2.t / 5, back: k === k1, k2, k1, k, m: r4(m), mt: r4(mt), t8, T: [r.pots[0].t, r.t, r2.t], cut: [p.cut, p2.cut, pot(w, e, k1).cut].map(Math.round), w, w2: r2.next[0], balls: { 0: c, 11: o, 8: e }, s: [s, s2] }); } } } }
out.sort((a, b) => b.v - a.v); const seen = {}; let z = 0; for (const x of out) { const q = x.balls[11].join(); if (seen[q]) continue; seen[q] = 1; console.log(JSON.stringify(x)); if (++z > 24) break; } console.error(n, nb, out.length, out.filter((x) => x.back).length);
