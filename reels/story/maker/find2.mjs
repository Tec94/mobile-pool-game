// M1's spin shots, each with a pot: node reels/story/maker/find2.mjs draw|follow|side|masse|rattle|throw [seed]
// draw: straight in, the white comes back. follow: nearly straight in, it runs on through. side: a kick, the spin opens the angle off the rail
// into a ball at a pocket, and the same stroke without side misses it. masse: round a ball that blocks the straight line, with no rail, into the 1.
// throw: a bank that goes only with side: the same aim without it misses.
// rattle: one aim near the edge of a corner, the soft stroke drops there and the hard one bounces out of the same jaws.
import { run, table, shotOf } from '../../tools/sweep.mjs'; import { HOLES } from '../../tools/lib.mjs'; const SA = await import('../../../src/ai/shot-ai.ts');
const [what, seed = '1'] = process.argv.slice(2), rnd = SA.rng(+seed), U = (a, b) => a + rnd() * (b - a), t0 = Date.now(), T = 55e3, D = 180 / Math.PI, r4 = (v) => +v.toFixed(4), pt = (x, y) => [r4(x), r4(y)];
const play = (sp, dt = 0) => { const t = table(sp); return run(t.B, t.ids, shotOf(sp), undefined, dt); }, pot = (q, n = 1) => !q.scratch && q.pots.length === 1 && q.pots[0].ball === n; let best = null, n = 0;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), keep = (k, o) => { if (!best || k > best.k) best = { k: r4(k), ...o }; };
while (Date.now() - t0 < T) { n++;
  if (what === 'draw' || what === 'follow') {
    const g = U(20, 55), d = U(0.45, 0.75), gap = U(0.35, 0.55), h = HOLES[3], u = [Math.cos(g / D), Math.sin(g / D)], o = pt(h[0] - d * u[0], h[1] - d * u[1]), c = pt(o[0] - gap * u[0], o[1] - gap * u[1]); if (c[0] < 0.4 || c[1] < 0.15) continue;
    const sp = { balls: { 0: c, 1: o }, aim: r4(g + (what === 'draw' ? 0 : U(-1.6, 1.6))), power: r4(what === 'draw' ? U(0.6, 1) : U(0.3, 0.7)), tip: [0, what === 'draw' ? -0.33 : 0.33] }, q = play(sp); if (!pot(q)) continue;
    const e = q.cueEnd, along = (e[0] - o[0]) * u[0] + (e[1] - o[1]) * u[1], side = Math.abs((e[0] - o[0]) * u[1] - (e[1] - o[1]) * u[0]);
    if (what === 'draw') { if (q.cueRails === 0) keep(-along - side, { ...sp, end: pt(...e) }); } else if (q.cueRails === 0 && dist(e, h) > 0.16) keep(along - side, { ...sp, end: pt(...e) });
  } else if (what === 'side') {
    const c = pt(U(0.9, 1.7), U(0.55, 0.85)), k = [0, 1, 4][Math.floor(rnd() * 3)], h = HOLES[k], w = U(0, 2 * Math.PI), o = pt(h[0] + 0.12 * Math.cos(w), h[1] + 0.12 * Math.sin(w)); if (o[0] < 0.05 || o[0] > 2.18 || o[1] < 0.05 || o[1] > 0.5) continue;
    for (const a of [-0.33, 0.33]) for (const power of [0.5, 0.7]) for (let i = 0; i < 6; i++) { const sp = { balls: { 0: c, 1: o }, aim: r4(U(70, 110)), power, tip: [a, 0] }, q = play(sp); if (!pot(q) || q.cueRails < 1) continue;
      const turn = (p) => p.findIndex((v, j) => j && p[j + 1] && p[j + 1][2] < v[2]), ang = (p, j) => Math.atan2(p[Math.min(j + 20, p.length - 1)][2] - p[j][2], p[Math.min(j + 20, p.length - 1)][1] - p[j][1]) * D;
      const p = play(sp, 0.01).paths[0], z = play({ ...sp, tip: [0, 0] }, 0.01); if (z.pots.length) continue; const t = turn(p), z0 = z.paths[0], tz = turn(z0), hit = p.findIndex((v) => dist([v[1], v[2]], o) < 0.062); if (t < 2 || tz < 2 || hit < t || [p[t], z0[tz]].some((v) => Math.abs(v[1] - 1.1176) < 0.2 || v[1] < 0.25 || v[1] > 1.98 || v[2] < 1.08)) continue;   // off the cushion itself, not a jaw
      const w2 = Math.abs(ang(p, t) - ang(z0, tz)); keep(Math.min(w2, 360 - w2), { ...sp, pocket: k, rail: p[t][0], hit: p[hit][0] }); }
  } else if (what === 'throw') {
    const o = pt(U(0.6, 1.6), U(0.35, 0.8)), g = U(50, 130), gap = U(0.2, 0.35), c = pt(o[0] - gap * Math.cos(g / D), o[1] - gap * Math.sin(g / D)); if (c[0] < 0.2 || c[1] < 0.12) continue;
    for (const a of [-0.33, 0.33]) for (let i = 0; i < 10; i++) { const sp = { balls: { 0: c, 1: o }, aim: r4(g + U(-14, 14)), speed: 2.4, tip: [a, 0] }, q = play(sp); if (!pot(q) || q.pots[0].t > 2.6) continue; const z = play({ ...sp, tip: [0, 0] }, 0.01); if (z.pots.length || !pot(play({ ...sp, aim: sp.aim + 0.1 })) || !pot(play({ ...sp, aim: sp.aim - 0.1 }))) continue;
      const top = (p) => p.reduce((m, v) => (v[2] > m[2] ? v : m)), p = play(sp, 0.01).paths[1], x = top(p), x0 = top(z.paths[1]), e = p.at(-1); if (x[2] < 1.05 || x0[2] < 1.05 || e[2] > 0.2) continue; const dx = Math.abs(x[1] - x0[1]); if (dx > 0.05 && dx < 0.25) keep(dx, { ...sp, pocket: q.pots[0].pocket, t: q.pots[0].t }); }
  } else if (what === 'rattle') {
    const h = HOLES[3], g = U(5, 85), d = U(0.5, 0.95), o = pt(h[0] - d * Math.cos(g / D), h[1] - d * Math.sin(g / D)), w = g + U(-25, 25), gap = U(0.3, 0.5), c = pt(o[0] - gap * Math.cos(w / D), o[1] - gap * Math.sin(w / D)); if (o[1] < 0.1 || o[1] > 1.05 || c[0] < 0.4 || c[1] < 0.1 || c[1] > 1.0) continue;
    const a0 = Math.atan2(o[1] - c[1], o[0] - c[0]) * D;
    for (let i = 0; i < 25; i++) { const sp = (power) => ({ balls: { 0: c, 8: o }, aim: aim, power, tip: [0, 0] }), aim = r4(a0 + U(-6, 6)), s = sp(0.3), q = play(s); if (!pot(q, 8) || q.pots[0].pocket !== 3 || q.pots[0].t > 2.2) continue;
      for (const power of [0.65, 0.8]) { const z = play(sp(power), 0.01); if (z.pots.length) continue; const p = z.paths[1], near = Math.min(...p.map((v) => dist([v[1], v[2]], h))), e = p.at(-1); if (near < 0.085) keep(0.2 - near + 0.05 * Math.min(1, dist([e[1], e[2]], h)), { ...sp(power), soft: 0.3, near: r4(near) }); } }
  } else {
    const c = pt(U(0.9, 1.5), U(0.3, 0.8)), g = U(-70, 70);                                        // strike first, then put the 1 where the curved path goes and the 2 on the straight line
    for (const a of [0.33, -0.33]) { const sp = { balls: { 0: c }, aim: r4(g), power: r4(U(0.4, 1)), tip: [a, 0], elev: Math.round(U(50, 75)) }, p = play({ ...sp, balls: { 0: c, 1: [0.1, 0.1] } }, 0.01).paths[0]; if (p.length < 40) continue;
      for (const j of [40, 55, 70, 85, 100]) { const e = p[j], f = p[j - 3]; if (!e || !p.slice(0, j).every((v) => v[1] > 0.06 && v[1] < 2.17 && v[2] > 0.06 && v[2] < 1.05)) continue; const l = Math.hypot(e[1] - c[0], e[2] - c[1]), u = Math.hypot(e[1] - f[1], e[2] - f[2]) || 1; if (l < 0.4) continue;
        const o = pt(e[1] + 0.057 * (e[1] - f[1]) / u, e[2] + 0.057 * (e[2] - f[2]) / u), nx = -(e[2] - c[1]) / l, ny = (e[1] - c[0]) / l, off = (v) => (v[1] - c[0]) * nx + (v[2] - c[1]) * ny, m = p.slice(0, j).reduce((x, v) => (Math.abs(off(v)) > Math.abs(off(x)) ? v : x)), k = off(m), side = Math.sign(k) * 0.03;
        const two = pt(m[1] - (k + side) * nx, m[2] - (k + side) * ny), full = { ...sp, balls: { 0: c, 1: o, 2: two } }, q = play(full); if (Math.abs(k) < 0.035 || q.first !== 1 || q.scratch) continue;   // the 2 overlaps the straight line by half a ball
        keep(Math.abs(k) + (pot(q) ? 0.05 : 0), { ...full, t: e[0], bow: r4(k), pots: q.pots }); } }
  } }
console.log(what, seed, n, JSON.stringify(best));
