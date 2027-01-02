// White, 3, 8, 5: the 5 hangs by a bottom corner and drops, the 8 stays up near the hole; then a plain next solid. node rule-8-in-combo.mjs [seed] [want] [secs]
import { D, HOLES, R, go, pot, rng, r4, dress } from './kit_b.mjs'; import { easy } from './easy.mjs';
const [seed = '1', want = '4', secs = '50'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(); let n = 0; const C = [0, 0, 0, 0, 0]; const BOX = [[170, 420, 720, 640], [220, 1330, 760, 1470]];
const on = (v) => v[0] > 0.05 && v[0] < 2.18 && v[1] > 0.05 && v[1] < 1.06, un = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / d, (b[1] - a[1]) / d, d]; }, rot = ([x, y], g) => [x * Math.cos(g) - y * Math.sin(g), x * Math.sin(g) + y * Math.cos(g)];
while (n < +want && Date.now() - t0 < secs * 1000) {
  const k = +(process.argv[5] ?? 0), h = HOLES[k], five = [r4(Math.abs(U(0.05, 0.17) - (h[0] > 1 ? 2.2352 : 0))), r4(Math.abs(U(0.05, 0.17) - (h[1] > 0.6 ? 1.1176 : 0)))];
  const in5 = un(five, h), d8 = rot(in5, U(-0.25, 0.25)), g8 = [five[0] - 2 * R * d8[0], five[1] - 2 * R * d8[1]], t8 = rot(d8, U(-0.25, 0.25)), l8 = U(0.12, 0.26), e = [r4(g8[0] - l8 * t8[0]), r4(g8[1] - l8 * t8[1])]; if (!on(e)) continue;   // the 8 and the line it takes to the 5
  const l3 = U(0.1, 0.2), t3 = rot(t8, U(-0.45, 0.45)), g3 = [e[0] - 2 * R * t8[0], e[1] - 2 * R * t8[1]], th = [r4(g3[0] - l3 * t3[0]), r4(g3[1] - l3 * t3[1])]; if (!on(th)) continue;
  const tc = rot(t3, U(-0.5, 0.5)), g0 = [th[0] - 2 * R * t3[0], th[1] - 2 * R * t3[1]], l0 = U(0.3, 0.6), c = [r4(g0[0] - l0 * tc[0]), r4(g0[1] - l0 * tc[1])]; if (!on(c)) continue;
  const b = { 0: c, 3: th, 5: five, 8: e }, a0 = Math.atan2(tc[1], tc[0]) / D, is = (r) => r.first === 3 && !r.scratch && r.pots.length === 1 && r.pots[0].ball === 5 && r.pots[0].k === k && r.bbs.some((v) => v[0] + v[1] === 11 && v[2] < r.pots[0].t) && r.bbs.some((v) => v[0] + v[1] === 13 && v[2] < r.pots[0].t) && !r.bbs.some((v) => v[0] + v[1] === 8 && v[2] < r.pots[0].t);
  for (const p of [0.3, 0.4, 0.5]) for (let da = -1.5; da <= 1.5; da += 0.3) {
    C[0]++; const r = go(b, a0 + da, p, [0, 0], 10); if (!is(r)) continue; C[1]++; if (![-0.2, 0.2, -0.1, 0.1].every((x) => is(go(b, a0 + da + x, p)))) continue; C[2]++;
    const e8 = Math.hypot(r.end[8][0] - h[0], r.end[8][1] - h[1]); if (e8 > 0.45 || e8 < 0.16) continue;   // it stops a clear ball short of the hole (review 16) C[3]++;
    for (let j = 0; j < 20; j++) {
      const PP = [0, 3, 8, 5].flatMap((i) => r.paths[i]), t = dress(U, b, PP, [1], BOX, 0.1); if (!t) break; const E = { ...r.end, 1: t[1] }, y = pot(E, 1, { powers: [0.35, 0.45], off: 0.4 }); if (!y || y.cut > 25 || y.t > 4.5) continue;
      const zp = go(E, y.aim, y.power, [0, 0], 10), F = dress(U, t, [...PP, ...zp.paths[0], ...zp.paths[1]], [9, 11, 13, 14], BOX); if (!F) continue; const a = go(F, a0 + da, p), G = { ...F, ...a.end }; delete G[5]; const w = go(G, y.aim, y.power); if (!is(a) || w.scratch || w.pots.length !== 1 || easy(F, [1, 3, 5], { min: 0.2 }).length) continue;
      n++; console.log(JSON.stringify({ balls: F, aim: r4(a0 + da), p, k, e8: r4(e8), hit8: a.bbs.find((v) => v[0] + v[1] === 11)[2], potT: a.pots[0].t, t: a.t, next: { balls: G, aim: y.aim, p: y.power, k: y.k, cut: +y.cut.toFixed(0), t: w.t, end: w.end[0] } })); da = 9; break;
    }
  }
}
console.error(C);
