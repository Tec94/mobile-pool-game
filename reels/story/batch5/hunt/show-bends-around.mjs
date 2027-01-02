// A masse that leaves up the table, turns left round his balls and makes a hanger. A curve is struck on open cloth, then turned and moved so its end meets the hanger. node show-bends-around.mjs [seed] [secs]
import { HOUSE, HOLES, L, W, R, D, sim } from '../../../tools/lib.mjs'; import { rng, r4 } from './kit_b.mjs';
const [seed = '1', secs = '50'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(); let n = 0, best = 0;
const shot = (s, da = 0, k = 1) => ({ ang: (s.aim + da) * D, speed: s.power * k * HOUSE.maxSpeed, a: s.tip[0], b: s.tip[1], elev: s.elev * D });
const seg = (p, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / (vx * vx + vy * vy))); return Math.hypot(p[0] - a[0] - t * vx, p[1] - a[1] - t * vy); };
while (Date.now() - t0 < secs * 1000) {
  const s = { aim: 0, power: r4(U(0.5, 1)), elev: Math.round(U(66, 82)), tip: [r4(-U(0.2, 0.38)), r4(-U(0, 0.3))] }; if (Math.hypot(...s.tip) > 0.4) continue;
  const P = sim({ 0: [0.25, 0.3] }, shot(s)).paths[0].filter((p) => p[0] < 2.6 && p[1] < 2.1 && p[2] < 1.05);
  for (let go = 0; go < 6; go++) {
    n++; const i = Math.floor(U(40, P.length - 3)); if (i < 40) continue; const v = Math.hypot(P[i][1] - P[i - 2][1], P[i][2] - P[i - 2][2]) / 0.02; if (v < 0.25) continue;
    const dir = Math.atan2(P[i][2] - P[i - 2][2], P[i][1] - P[i - 2][1]), k = U(0, 1) < 0.85 ? 5 : 3, h = HOLES[k], want = k === 5 ? Math.PI / 2 + U(-0.7, 0.7) : Math.PI / 4 + U(-0.5, 0.5), rot = want - dir, o = k === 5 ? [r4(h[0] + U(-0.02, 0.02)), r4(W - R - U(0, 0.14))] : [r4(h[0] - U(0.08, 0.13)), r4(h[1] - U(0.08, 0.13))];
    const g = [o[0] - 2 * R * Math.cos(want), o[1] - 2 * R * Math.sin(want)], T = (p) => { const x = p[1] - P[i][1], y = p[2] - P[i][2]; return [g[0] + x * Math.cos(rot) - y * Math.sin(rot), g[1] + x * Math.sin(rot) + y * Math.cos(rot)]; }, Q = P.slice(0, i).map(T);
    if (Q.some((p) => p[0] < 0.06 || p[0] > L - 0.06 || p[1] < 0.06 || p[1] > W - 0.06) || Q[0][0] > 1.5 || Math.abs(rot / D) > 22) continue;
    const c = Q[0].map(r4), sh = { ...s, aim: r4(rot / D) }, bow = Math.max(...Q.map((p) => seg(p, c, o))), deg = dir / D; if (bow < 0.15 || deg < 45) continue;
    const ok = (r) => r.first === 3 && r.pots.length === 1 && r.pots[0].ball === 3 && !r.scratch, b = { 0: c, 3: o }, r = sim(b, shot(sh)); if (!ok(r)) continue;
    let sure = 0; for (const da of [-0.5, -0.25, 0.25, 0.5]) for (const q of [0.98, 1.02]) sure += ok(sim(b, shot(sh, da, q))); if (sure < 6) continue;
    if (HOLES.some((h) => Math.hypot(h[0] - r.final[0][0], h[1] - r.final[0][1]) < 0.15)) continue;   // the cue ball does not stop on a lip
  const q = bow * (1 + deg / 90); if (q < best * 0.8) continue; best = Math.max(best, q);
    console.log(JSON.stringify({ bow: r4(bow), deg: +deg.toFixed(0), sure, t: r.pots[0].t, k, end: r.final[0].map(r4), rest: r.t, b, s: sh }));
  }
}
console.error(n);
