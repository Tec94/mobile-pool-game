// One last solid, three pockets, one speed, no spin. A (the smallest cut) makes the ball and costs the game; B makes it and leaves the 8; C is the third line.
// mode 5: A's cue ball pushes his ball between the 8 and its pocket.
// mode 4: A's cue ball knocks the 8 away from its pocket to the middle of a rail.
// mode 1: A's cue ball breaks open his tied pair; 2: it sinks his last ball too; 3: it freezes on a rail. After A no pocket is open for the 8, after B one is, at an easy cut.
// node quiz-call.mjs <mode> <seed> <seconds>
import { sim, HOUSE, D } from '../../../tools/lib.mjs';
import { go, pots, ghost, open, dist, rng, r4, HOLES, L, W, R } from './quizkit.mjs';
const [mode, seed, sec] = process.argv.slice(2).map(Number), u = rng(seed), end = Date.now() + sec * 1000, IN = (p, m) => p[0] > m && p[0] < L - m && p[1] > m && p[1] < W - m;
const MOUTH = [[-0.02, -0.02], [L + 0.02, -0.02], [-0.02, W + 0.02], [L + 0.02, W + 0.02], [L / 2, -0.04], [L / 2, W + 0.04]], pass = (r) => Math.min(...r.paths[0].filter((z) => z[0] > 0.3).map((z) => Math.min(...MOUTH.map((h) => dist(h, [z[1], z[2]])))));      // the cue ball's closest way past a pocket
const far = (p) => Math.min(...HOLES.map((h) => dist(h, p)));
// the easiest open pocket for the 8 from c: {k, cut} or null
const shot8 = (b, max) => { let m = null; for (let k = 0; k < 6; k++) { const g = ghost(b[0], b[8], k); if (g.cut > max || !IN(g.g, R) || (k > 3 && Math.abs(Math.atan2(HOLES[k][0] - b[8][0], Math.abs(HOLES[k][1] - b[8][1]))) > 1)) continue; if (open(b, b[0], g.g, [0, 8]) && open(b, b[8], HOLES[k], [0, 8]) && (!m || g.cut < m.cut)) m = { k, cut: Math.round(g.cut) }; } return m; };
// the middle of the aims that make the 3 in k, or null
const best = (b, k, p, n0 = 3) => { const g = ghost(b[0], b[3], k); let run = [], top = []; for (let d = -0.9; d <= 0.91; d += 0.15) { const ok = pots(b, g.a + d, p, 3, k); if (ok) run.push(g.a + d); else { if (run.length > top.length) top = run; run = []; } } if (run.length > top.length) top = run; return top.length >= n0 ? { k, cut: Math.round(g.cut), a: +((top[0] + top.at(-1)) / 2).toFixed(2), n: top.length } : null; };
const why = {}; let tried = 0, hit = 0, st = [0, 0, 0, 0, 0];
while (Date.now() < end) {
  const b = { 0: [u(0.25, 2.0), u(0.1, 1.02)], 3: [u(0.35, 1.9), u(0.15, 0.97)] }; if (dist(b[0], b[3]) < 0.3 || dist(b[0], b[3]) > 1.1) continue;
  const c = HOLES.map((_, k) => ghost(b[0], b[3], k)).filter((g) => g.cut < 66 && IN(g.g, R) && (g.k < 4 || Math.abs(HOLES[g.k][0] - b[3][0]) < 0.9 * Math.abs(HOLES[g.k][1] - b[3][1]))).sort((a, b) => a.cut - b.cut); if (c.length < 3 || c[0].cut < 5) continue; tried++;
  let p = +u(0.34, 0.55).toFixed(3); const v0 = best(b, c[0].k, p); if (!v0) continue;
  const nr = (q) => sim(b, { ang: v0.a * D, speed: q * HOUSE.maxSpeed, a: 0, b: 0 }, 0.02); let E0 = nr(p); if (E0.scratch || E0.pots.length !== 1) continue;
  if (mode === 3) { if (!E0.cueRails) continue; const n = E0.cueRails; let lo = 0.28, hi = p; if (nr(lo).cueRails >= n) continue; for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; nr(m).cueRails >= n ? hi = m : lo = m; } p = +lo.toFixed(3); E0 = nr(p); const e = E0.final[0]; if (!e || E0.pots.length !== 1 || Math.min(e[0], e[1], L - e[0], W - e[1]) > R + 0.0015) continue; }
  const V = [v0, best(b, c[1].k, p), best(b, c[2].k, p)]; if (!V[1] || !V[2]) continue; st[0]++;
  const E = V.map((v) => go(b, v.a, p)), path = E0.paths[0].filter((z) => z[0] > E0.bbs[0][2] + 0.15);
  const nrb = (i) => sim(b, { ang: V[i].a * D, speed: p * HOUSE.maxSpeed, a: 0, b: 0 }, 0.02);
  for (const [ib, ic] of [[1, 2], [2, 1]]) {
    const eb = E[ib].final[0]; let sims = 0; if (!eb || E[ib].scratch || far(eb) < 0.3 || pass(nrb(ib)) < 0.21) continue; st[1]++;
    for (let t = 0; t < (mode === 3 ? 1 : 1500) && sims < (mode === 5 ? 250 : 40) && Date.now() < end; t++) {
      const x = { ...b }; let H = [];
      if (mode !== 3) {
        const z = path[Math.floor(u(0, path.length * 0.7))]; if (!z) continue; const q = [z[1], z[2]];
        if (mode === 2) { const k = Math.floor(u(0, 6)), d = dist(q, HOLES[k]); if (d > 0.7 || d < 0.1) continue; x[12] = [q[0] + 2 * R * (HOLES[k][0] - q[0]) / d, q[1] + 2 * R * (HOLES[k][1] - q[1]) / d]; H = [12]; }
        else if (mode === 5) { const w = u(0, 6.283); x[12] = [q[0] + 2 * R * Math.cos(w), q[1] + 2 * R * Math.sin(w)]; H = [12]; }
        else if (mode === 4) { const w = u(0, 6.283); x[8] = [q[0] + 2 * R * Math.cos(w), q[1] + 2 * R * Math.sin(w)]; if (!IN(x[8], R + 0.005) || far(x[8]) > 0.7 || !shot8({ 0: eb, 8: x[8] }, 32) || dist(eb, x[8]) > 1 || (!E[ic].scratch && shot8({ 0: E[ic].final[0], 8: x[8] }, 62))) continue; H = [8]; }
        else { const w = u(0, 6.283), g = u(0, 6.283); x[11] = [q[0] + 2 * R * Math.cos(w), q[1] + 2 * R * Math.sin(w)]; x[14] = [x[11][0] + (2 * R + 0.0004) * Math.cos(g), x[11][1] + (2 * R + 0.0004) * Math.sin(g)]; H = [11, 14]; if (Math.min(x[11][0], x[11][1], L - x[11][0], W - x[11][1]) > 0.1) continue; }
      }
      if (H.some((i) => !IN(x[i], R) || [0, 3].some((j) => dist(x[i], x[j]) < 0.13) || V.some((v) => !open({ [i]: x[i] }, b[3], HOLES[v.k], [], 2.6 * R) || !open({ [i]: x[i] }, b[0], b[3], [], 2.6 * R)))) continue;
      sims++; const a0 = go(x, V[0].a, p); if (a0.scratch || a0.pots[0]?.ball !== 3 || !a0.final[0]) continue; const f0 = a0.final;
      if (mode === 4) {
        const e8 = f0[8]; if (!e8 || a0.pots.length !== 1 || dist(e8, x[8]) < 0.2 || shot8({ 0: f0[0], 8: e8 }, 66)) continue; st[2]++;
        const rb = go(x, V[ib].a, p); if (rb.scratch || rb.pots.length !== 1 || rb.pots[0].ball !== 3 || !rb.final[8] || dist(rb.final[8], x[8]) > 0.002) continue; st[3]++;
        const rc = go(x, V[ic].a, p), ok = [-0.15, 0.15].filter((d) => go(x, V[0].a + d, p).pots.length === 1).length; console.log(JSON.stringify({ mode, p, A: V[0], B: V[ib], C: V[ic], fate: rc.scratch ? 'scratch' : rc.pots.length > 1 ? 'two' : dist(rc.final[8], x[8]) > 0.002 ? 'moves 8' : 'no 8', rob: ok, q8: shot8({ 0: rb.final[0], 8: x[8] }, 32), t: [], A_end: f0, B_end: rb.final[0], x: r4(x) })); hit++; t = 999; continue;
      }
      if (mode === 1 && !(f0[11] && f0[14] && dist(f0[11], f0[14]) > 0.3 && a0.pots.length === 1)) continue;
      if (mode === 2 && !(a0.pots.length === 2 && a0.pots[1].ball === 12)) continue;
      if (mode === 5 && !(a0.pots.length === 1 && f0[12] && dist(f0[12], x[12]) > 0.25)) continue; st[2]++;
      const live = Object.fromEntries(Object.entries(f0).filter(([, v]) => v)); let q = null;
      for (let s = 0; mode === 5 && s < 3000 && !q; s++) { const k = Math.floor(u(0, 6)), h = HOLES[k], z = f0[12], l = dist(h, z); if (l > 0.7 || l < 0.06) continue; const g = u(0.1, 0.75), o = u(-1, 1) * R; x[8] = [z[0] + g * (z[0] - h[0]) / l + o * (z[1] - h[1]) / l, z[1] + g * (z[1] - h[1]) / l - o * (z[0] - h[0]) / l]; if (!IN(x[8], R + 0.01) || [0, 3, 12].some((j) => dist(x[8], x[j]) < 0.14)) continue; q = shot8({ 12: x[12], 0: eb, 8: x[8] }, 38); const t = { ...live, 8: x[8] }, N = (i) => { if (process.env.DBG) why[i] = (why[i] ?? 0) + 1; return true; }; if (q && ((q.k !== k || dist(eb, x[8]) > 1.2) && N('k') || open(t, x[8], h, [0, 8]) && N('open') || ghost(f0[0], x[8], k).cut > 60 && N('cut') || !open(t, f0[0], ghost(f0[0], x[8], k).g, [0, 8]) && N('see') || shot8(t, 64) && N('other') || !E[ic].scratch && shot8({ 0: E[ic].final[0], 12: x[12], 8: x[8] }, 62) && N('c'))) q = null; }
      for (let s = 0; mode !== 5 &&  s < 500 && !q; s++) { const k = Math.floor(u(0, 6)), d = u(0.08, 0.6), w = u(0, 6.283); x[8] = [HOLES[k][0] + d * Math.cos(w), HOLES[k][1] + d * Math.sin(w)]; if (!IN(x[8], R + 0.01) || [0, 3, ...H].some((j) => dist(x[8], x[j]) < 0.16)) continue; const m = Object.fromEntries(H.map((h) => [h, x[h]])); q = shot8({ ...m, 0: eb, 8: x[8] }, 30); if (q && (dist(eb, x[8]) > 0.9 || shot8({ ...live, 8: x[8] }, 72) || (!E[ic].scratch && shot8({ 0: E[ic].final[0], 8: x[8] }, 62)))) q = null; }
      if (!q) continue; st[3]++;
      const ok = (r) => r.final[8] && dist(r.final[8], x[8]) < 0.002, ra = go(x, V[0].a, p), fa = ra.final; if (!ok(ra) || !fa[0] || dist(fa[0], f0[0]) > 0.002) continue;
      const rb = go(x, V[ib].a, p), fb = rb.final; if (rb.scratch || rb.pots.length !== 1 || rb.pots[0].ball !== 3 || !ok(rb) || H.some((i) => !fb[i] || dist(fb[i], x[i]) > 0.002) || dist(fb[0], eb) > 0.002) continue;
      const rc = go(x, V[ic].a, p), cl = Object.fromEntries(Object.entries(rc.final).filter(([, v]) => v)), fate = rc.scratch ? 'scratch' : rc.pots.length > 1 ? 'two' : !cl[8] || dist(cl[8], x[8]) > 0.002 ? 'moves 8' : shot8(cl, 60) ? 'fine' : 'no 8';
      let rob = 0; for (const d of [-0.15, 0.15]) { const y = go(x, V[0].a + d, p); rob += mode === 2 ? y.pots.length === 2 && !y.scratch : y.pots.length === 1; }
      console.log(JSON.stringify({ mode, p, A: V[0], B: V[ib], C: V[ic], fate, rob, q8: q, t: [ra, rb, rc].map((r) => r.pots.map((z) => z.ball + '@' + z.pocket + ' ' + (z.t ?? '')).join()), A_end: fa, B_end: fb[0], x: r4(x) })); hit++; t = 99;
    }
  }
}
console.error(`mode ${mode} seed ${seed}: ${tried} layouts, ${st} stages, ${hit} hits${process.env.DBG ? JSON.stringify(why) : ''}`);
