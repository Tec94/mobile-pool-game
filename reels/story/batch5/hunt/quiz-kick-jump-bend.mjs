// Your 5 hangs in a corner with the 8 close in front: no jump and no curve of the whole grid makes it, a one-rail kick does. node quiz-kick-jump-bend.mjs [seed] [want] [secs] [pocket]
import { HOUSE, sim } from '../../../tools/lib.mjs';
import { D, HOLES, R, L, W, go, rng, r4, dress, near } from './kit_b.mjs';
const [seed = '1', want = '2', secs = '55', K = '1'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(), k = +K, h = HOLES[k]; let n = 0; const C = [0, 0, 0, 0, 0]; const BOX = [[170, 700, 720, 930]];
const J = (b, a, p, e, s = 0, v = 0) => sim(b, { ang: a * D, speed: p * HOUSE.maxSpeed, a: s, b: v, elev: e * D }), T = HOUSE.tipLimit, sx = h[0] > 1 ? -1 : 1, sy = h[1] > 0.6 ? -1 : 1;
const made = (r) => r.first === 5 && r.pots.some((p) => p.ball === 5) && !r.scratch && !r.pots.some((p) => p.ball === 8);
while (n < +want && Date.now() - t0 < secs * 1000) {
  const o = [r4(h[0] + sx * U(0.07, 0.11)), r4(h[1] + sy * U(0.07, 0.11))], q = U(0.3, 1.3), v = [sx * Math.cos(q), sy * Math.sin(q)], g = U(0.1, 0.2), e = [r4(o[0] + g * v[0]), r4(o[1] + g * v[1])], f = U(0.35, 0.7), q2 = q + U(-0.06, 0.06), c = [r4(e[0] + f * sx * Math.cos(q2)), r4(e[1] + f * sy * Math.sin(q2))]; if (c[1] < 0.12 || c[1] > 1.0) continue;
  const b = { 0: c, 5: o, 8: e }, a8 = Math.atan2(e[1] - c[1], e[0] - c[0]) / D;
  // the kick: mirror the 5 in each long or short rail
  let K1 = null; for (const m of [[o[0], 2 * R - o[1]], [o[0], 2 * (W - R) - o[1]], [2 * R - o[0], o[1]], [2 * (L - R) - o[0], o[1]]]) { const a = Math.atan2(m[1] - c[1], m[0] - c[0]) / D; for (const p of [0.35, 0.45, 0.6]) for (let da = -4; da <= 4; da += 0.5) { C[0]++; if (K1) continue; const ok = (r) => made({ ...r, pots: r.pots }) && r.pots.length === 1 && r.rails.filter((x) => !x[0] && x[3] < r.hitT).length === 1; if (ok(go(b, a + da, p)) && [-0.3, 0.3, -0.15, 0.15].every((x) => ok(go(b, a + da + x, p)))) K1 = { aim: r4(a + da), p }; } }
  if (!K1) continue; C[1]++;
  let bad = false, best = null; for (const ev of [32, 36, 40, 44, 48]) for (const p of [0.6, 0.7, 0.8, 0.9, 1]) for (let da = -3; da <= 3 && !bad; da += 0.5) { const r = J(b, a8 + da, p, ev); if (made(r)) bad = true; else if (Math.abs(da) < 1.1 && !r.moved.has(8) && r.cueZ > 0.057) { const P = r.paths[0].filter((w) => w[0] < 1).map((w) => [Math.hypot(w[1] - o[0], w[2] - o[1]), w[3], w[0]]).sort((x, y) => x[0] - y[0])[0]; if (!best || P[0] < best.d) best = { aim: r4(a8 + da), p, e: ev, d: P[0], z: P[1], first: r.first }; } }
  if (bad || !best) continue; C[2]++;
  // his 12 beside the 8 closes the curve's lane: try places for it until the whole grid of curves fails
  const u = [Math.cos(a8 * D), Math.sin(a8 * D)]; let w = null, bend = null; const ok2 = (r) => made(r) && r.pots.length === 1;
  for (let i = 0; i < 7 && !w; i++) { const la = U(0.075, 0.2) * (i % 2 ? 1 : -1), lo = U(-0.12, 0.1), q = [r4(e[0] + lo * u[0] - la * u[1]), r4(e[1] + lo * u[1] + la * u[0])], Bq = { ...b, 12: q }; if (q[0] < 0.04 || q[0] > L - 0.04 || q[1] < 0.04 || q[1] > W - 0.04 || Math.hypot(q[0] - o[0], q[1] - o[1]) < 0.075 || Math.hypot(q[0] - e[0], q[1] - e[1]) < 0.065) continue;
    if (![-0.3, 0, 0.3].every((x) => ok2(go(Bq, K1.aim + x, K1.p)))) continue; let bd = false; bend = null;
    for (const ev of [55, 62, 70]) for (const s of [-T * 0.95, T * 0.95]) for (const p of [0.35, 0.5, 0.65, 0.8, 1]) for (let da = 0; da <= 24 && !bd; da += 1.5) { const a = a8 + Math.sign(s) * da, r = J(Bq, a, p, ev, s, 0); if (made(r)) { bd = true; break; } if (r.first !== 8 && !r.scratch) { const P = r.bbs.length ? r.paths[0].filter((v) => v[0] < r.bbs[0][2]) : r.paths[0], d = near(P, o); if (!bend || d < bend.d) bend = { aim: r4(a), p, e: ev, tip: [r4(s), 0], d, first: r.first }; } }
    if (!bd && bend && bend.d < 0.25) w = q; }
  if (!w) { C[3]++; continue; } b[12] = w;
  const kr = go(b, K1.aim, K1.p, [0, 0], 10), jr = J(b, best.aim, best.p, best.e), br = J(b, bend.aim, bend.p, bend.e, bend.tip[0]), F = dress(U, b, [...kr.paths[0], ...jr.paths.flat(), ...br.paths.flat(), ...kr.paths[8] ?? []], [2, 3, 7, 11, 14], BOX, 0.09); if (!F) continue;
  n++; console.log(JSON.stringify({ balls: F, kick: { ...K1, end: kr.end[0], t: kr.t, potT: kr.pots[0].t }, jump: { ...best, t: jr.t, pots: jr.pots, end: jr.final[0] }, bend: { ...bend, t: br.t, end: br.final[0] } }));
}
console.error(C);
