// UK: he goes in-off in a corner; from baulk you pot one, miss one, and with the second visit pot that one. One chain of four. node rule-two-shots-carry.mjs [seed] [secs]
import { go, rng, r4, D, R, L, W, HOLES, pot, dress } from './kit_b.mjs';
const [seed = '1', secs = '50'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), C = [0, 0, 0, 0, 0, 0], late = () => Date.now() - t0 > secs * 1000;
const inn = (p, m = 0.08) => p[0] > m && p[0] < L - m && p[1] > m && p[1] < W - m, at = () => [r4(U(0.15, 2.08)), r4(U(0.12, 1))]; let n = 0;
while (!late()) {
  const c0 = at(), o = at(), d0 = dist(c0, o); if (d0 < 0.3 || d0 > 0.9) continue; const a0 = Math.atan2(o[1] - c0[1], o[0] - c0[0]) / D; let f = null;
  for (let i = 0; i < 10 && !f; i++) { const a = r4(a0 + U(-1, 1) * Math.asin(1.5 * R / d0) / D), p = [0.45, 0.55][i % 2], r = go({ 0: c0, 12: o }, a, p); if (r.first === 12 && r.scratch && r.pots.length === 1 && [0, 1, 2, 3].includes(r.pots[0].k) && r.rails.filter((q) => q[0] === 0 && q[3] < r.pots[0].t - 0.25).length === 0 && r.pots[0].t < 2.2 && inn(r.end[12], 0.1)) f = { aim: a, power: p, k: r.pots[0].k, potT: r.pots[0].t }; } if (!f) continue; C[0]++;
  const r0 = go({ 0: c0, 12: o }, f.aim, f.power, [0, 0], 10), e12 = r0.end[12], P0 = Object.values(r0.paths).flat();
  for (let j = 0; j < 12 && !late(); j++) {
    const A = at(), E = at(); if ([A, E, e12].some((p, i, q) => q.some((w, m) => m > i && dist(w, p) < 0.16)) || [A, E].some((p) => P0.some((q) => dist([q[1], q[2]], p) < 0.1))) continue; C[1]++;
    const c1 = [r4(U(0.12, 0.5)), r4(U(0.15, 0.97))], b1 = { 0: c1, 3: A, 5: E, 12: e12 }; if ([A, E, e12].some((p) => dist(p, c1) < 0.15)) continue; const y1 = pot(b1, 3, { off: 0.25, powers: [0.35, 0.45], ok: (x) => x.bbs.length === 1 && dist(x.end[0], E) < 1 && dist(x.end[0], E) > 0.25 && inn(x.end[0], 0.1) }); if (!y1) continue; C[2]++;
    const g = pot(y1.end, 5, { off: 0.1, powers: [0.35, 0.45] }); if (!g || g.cut > 45) continue; let m = null;
    for (const da of [-1.6, -1.3, -1, 1, 1.3, 1.6]) { const r = go(y1.end, g.aim + da, g.power, [0, 0], 10); if (r.first !== 5 || r.scratch || r.pots.length || r.bbs.length > 1 || !r.rails.some((q) => q[3] > r.hitT)) continue; const ms = Math.min(...r.paths[5].map((q) => dist([q[1], q[2]], HOLES[g.k]))); if (ms < 0.1 || ms > 0.22) continue; const y3 = pot(r.end, 5, { off: 0.3, powers: [0.3, 0.4, 0.5], ok: (x) => inn(x.end[0], 0.1) }); if (!y3) continue; m = { balls: y1.end, aim: r4(g.aim + da), power: g.power, k: g.k, miss: +ms.toFixed(3), next: r.end, t: r.t, y3: { balls: r.end, ...y3 } }; break; } if (!m) continue; C[3]++;
    const PP = [[{ 0: c0, 3: A, 5: E, 12: o }, f], [b1, y1], [y1.end, m], [m.next, m.y3]].flatMap(([b, s]) => Object.values(go(b, s.aim, s.power, [0, 0], 10).paths).flat()); const X = dress(U, { 0: c0, 3: A, 5: E, 12: o, _: c1, __: e12 }, PP, [8, 1, 7, 9, 10, 14], [], 0.075); if (!X) continue; C[4]++;
    const x = Object.fromEntries([8, 1, 7, 9, 10, 14].map((i) => [i, X[i]])), add = (b) => ({ ...b, ...x }); n++; const { y3, ...mm } = m;
    console.log(JSON.stringify({ foul: { balls: add({ 0: c0, 3: A, 5: E, 12: o }), ...f }, y1: { balls: add(b1), ...y1 }, miss: { ...mm, balls: add(mm.balls) }, y3: { ...y3, balls: add(y3.balls) } })); break; } }
console.error(n, C);
