// M1's spin shots, each with a pot: node reels/story/maker/find2.mjs draw|follow|side|masse|rattle [seed]
// draw: straight in, the white comes back. follow: nearly straight in, it runs on through. side: a kick, the spin opens the angle off the rail
// into a ball at a pocket, and the same stroke without side misses it. masse: round a ball that blocks the straight line, and the pot.
// rattle: one aim near the edge of a corner, the soft stroke drops there and the hard one bounces out of the same jaws.
import { run, table, shotOf } from '../../tools/sweep.mjs'; import { HOLES } from '../../tools/lib.mjs'; const SA = await import('../../../src/ai/shot-ai.ts');
const [what, seed = '1'] = process.argv.slice(2), rnd = SA.rng(+seed), U = (a, b) => a + rnd() * (b - a), t0 = Date.now(), T = 55e3, D = 180 / Math.PI, r4 = (v) => +v.toFixed(4), pt = (x, y) => [r4(x), r4(y)];
const play = (sp, dt = 0) => { const t = table(sp); return run(t.B, t.ids, shotOf(sp), undefined, dt); }, pot = (q, n = 1) => !q.scratch && q.pots.length === 1 && q.pots[0].ball === n; let best = null, n = 0;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), keep = (k, o) => { if (!best || k > best.k) best = { k: r4(k), ...o }; };
while (Date.now() - t0 < T) { n++;
  if (what === 'draw' || what === 'follow') {
    const g = U(20, 55), d = U(0.45, 0.75), gap = U(0.35, 0.55), h = HOLES[3], u = [Math.cos(g / D), Math.sin(g / D)], o = pt(h[0] - d * u[0], h[1] - d * u[1]), c = pt(o[0] - gap * u[0], o[1] - gap * u[1]); if (c[0] < 0.4 || c[1] < 0.15) continue;
    const sp = { balls: { 0: c, 1: o }, aim: r4(g + (what === 'draw' ? 0 : U(-1.6, 1.6))), power: r4(U(0.3, 0.7)), tip: [0, what === 'draw' ? -0.33 : 0.33] }, q = play(sp); if (!pot(q)) continue;
    const e = q.cueEnd, along = (e[0] - o[0]) * u[0] + (e[1] - o[1]) * u[1], side = Math.abs((e[0] - o[0]) * u[1] - (e[1] - o[1]) * u[0]);
    if (what === 'draw') { if (q.cueRails === 0) keep(-along - side, { ...sp, end: pt(...e) }); } else if (q.cueRails === 0 && dist(e, h) > 0.16) keep(along - side, { ...sp, end: pt(...e) });
  } else if (what === 'side') {
    const c = pt(U(1.2, 1.7), U(0.3, 0.6)), k = [1, 3, 4, 5][Math.floor(rnd() * 4)], h = HOLES[k], w = U(0, 2 * Math.PI), o = pt(h[0] + 0.14 * Math.cos(w), h[1] + 0.14 * Math.sin(w)); if (o[0] < 0.05 || o[0] > 2.18 || o[1] < 0.05 || o[1] > 1.06 || dist(c, o) < 0.4) continue;
    for (const a of [-0.33, 0.33]) for (const power of [0.35, 0.5]) for (let i = 0; i < 6; i++) { const sp = { balls: { 0: c, 1: o }, aim: r4(U(60, 120)), power, tip: [a, 0] }, q = play(sp); if (!pot(q) || q.cueRails < 1) continue;
      const p = play(sp, 0.01).paths[0], z = play({ ...sp, tip: [0, 0] }, 0.01); if (z.pots.length) continue; const top = p.findIndex((v, j) => j && p[j + 1] && p[j + 1][2] < v[2]); if (top < 2) continue;
      const ang = (p, j) => Math.atan2(p[Math.min(j + 14, p.length - 1)][2] - p[j][2], p[Math.min(j + 14, p.length - 1)][1] - p[j][1]) * D, z0 = z.paths[0], tz = z0.findIndex((v, j) => j && z0[j + 1] && z0[j + 1][2] < v[2]); if (tz < 2) continue; const w2 = Math.abs(ang(p, top) - ang(z0, tz)); keep(Math.min(w2, 360 - w2), { ...sp, pocket: k }); }
  } else if (what === 'rattle') {
    const h = HOLES[3], g = U(5, 85), d = U(0.5, 0.95), o = pt(h[0] - d * Math.cos(g / D), h[1] - d * Math.sin(g / D)), w = g + U(-25, 25), gap = U(0.3, 0.5), c = pt(o[0] - gap * Math.cos(w / D), o[1] - gap * Math.sin(w / D)); if (o[1] < 0.1 || o[1] > 1.05 || c[0] < 0.4 || c[1] < 0.1 || c[1] > 1.0) continue;
    const a0 = Math.atan2(o[1] - c[1], o[0] - c[0]) * D;
    for (let i = 0; i < 25; i++) { const sp = (power) => ({ balls: { 0: c, 8: o }, aim: aim, power, tip: [0, 0] }), aim = r4(a0 + U(-6, 6)), s = sp(0.3), q = play(s); if (!pot(q, 8) || q.pots[0].pocket !== 3 || q.pots[0].t > 2.2) continue;
      for (const power of [0.65, 0.8]) { const z = play(sp(power), 0.01); if (z.pots.length) continue; const p = z.paths[1], near = Math.min(...p.map((v) => dist([v[1], v[2]], h))), e = p.at(-1); if (near < 0.085) keep(0.2 - near + 0.05 * Math.min(1, dist([e[1], e[2]], h)), { ...sp(power), soft: 0.3, near: r4(near) }); } }
  } else {
    const c = pt(U(0.7, 1.1), U(0.3, 0.8)), k = [1, 3][Math.floor(rnd() * 2)], h = HOLES[k], w = Math.atan2(h[1] - c[1], h[0] - c[0]), o = pt(h[0] - U(0.12, 0.45) * Math.cos(w + U(-0.4, 0.4)), h[1] - U(0.12, 0.35) * Math.sin(w + U(-0.4, 0.4))); if (o[0] > 2.15 || o[1] < 0.06 || o[1] > 1.05) continue;
    const f = U(0.35, 0.55), two = pt(c[0] + (o[0] - c[0]) * f, c[1] + (o[1] - c[1]) * f), a0 = Math.atan2(o[1] - c[1], o[0] - c[0]) * D;
    for (const a of [0.33, -0.33]) for (let i = 0; i < 25; i++) { const sp = { balls: { 0: c, 1: o, 2: two }, aim: r4(a0 + (a > 0 ? 1 : -1) * U(8, 60)), power: r4(U(0.35, 0.9)), tip: [a, 0], elev: Math.round(U(50, 75)) }, q = play(sp); if (q.first !== 1 || !pot(q)) continue;
      const p = play(sp, 0.02).paths[0], j = p.findIndex((v) => dist([v[1], v[2]], o) < 0.07); if (j < 3) continue; const q1 = p[j], L = Math.hypot(q1[1] - c[0], q1[2] - c[1]); keep(Math.max(...p.slice(0, j).map((v) => Math.abs((q1[1] - c[0]) * (v[2] - c[1]) - (q1[2] - c[1]) * (v[1] - c[0])) / L)), { ...sp, t: q1[0] }); }
  } }
console.log(what, seed, n, JSON.stringify(best));
