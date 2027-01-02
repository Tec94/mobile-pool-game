// Hill-hill: your marked 8 rattles and stops in the jaws, then his tap-in. node no_coaster.mjs [seed] [secs]
import { start, go, only, sure, pot, inside, dist, r4, HOLES } from './chained.mjs';
const { U, late } = start(), k = 1, h = HOLES[k], out = []; let N = 0;
while (!late()) {
  const o = [U(0.9, 1.3), U(0.35, 0.85)].map(r4), c = [o[0] - U(0.3, 0.7), o[1] + U(-0.5, 0.5)].map(r4); if (!inside(c, 0.15)) continue; const p = pot(c, o, k); if (p.cut < 15 || p.cut > 38 || p.d < 1.05) continue;
  for (const power of [0.6, 0.7, 0.8]) for (let da = -1.4; da <= 1.4; da += 0.1) for (const v of [0, -0.3]) {
    const s = { aim: r4(p.aim + da), power, tip: [0, v] }, b = { 0: c, 8: o }, r = go(b, s); if (r.pots.length || r.scratch || r.first !== 8) continue;
    const q = r.paths[r.ids.indexOf(8)].map((x) => dist(x.slice(1), h)), i = q.findIndex((d) => d < 0.15), e = r.next[8], w = r.next[0]; if (i < 0 || Math.max(...q.slice(i)) > 0.2 || q.at(-1) > 0.16 || q.at(-1) < 0.095 || r.objRails[8] < 2) continue; N++;
    const t = pot(w, e, k); if (t.cut > 35 || dist(w, e) < 0.35 || dist(w, e) > 1.1) continue;
    for (const pw of [0.2, 0.28]) for (const v2 of [0, -0.3]) { const s2 = { aim: t.aim, power: pw, tip: [0, v2] }, r2 = go(r.next, s2); if (!only(r2, 8, k)) continue; const safe = Math.min(...HOLES.map((x) => dist(x, r2.next[0]))); if (safe < 0.2) continue; out.push({ sure2: sure(r.next, s2, (x) => only(x, 8, k), 0.4), lip: r4(q.at(-1)), safe: r4(safe), cut: r4(t.cut), cut1: r4(p.cut), t: [r.t, r2.t], balls: b, s: [s, s2] }); }
  } }
out.sort((a, b) => b.sure2 - a.sure2 || b.lip - a.lip); const seen = new Set(); for (const x of out) { const q = x.balls[8].join(); if (seen.has(q)) continue; seen.add(q); console.log(JSON.stringify(x)); if (seen.size > 7) break; } console.error(N, out.length);
