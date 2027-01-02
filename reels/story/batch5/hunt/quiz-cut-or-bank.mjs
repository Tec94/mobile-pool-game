// On the 8: a thin (72 to 82 degree) cut to the near corner against the bank cross side. Both get the same 200 noisy strokes (the app's Regular: aim 0.42 deg, speed 12 %, tip). node quiz-cut-or-bank.mjs [seed] [secs]
import { go, pots, ghost, open, rng, dist, r4, HOLES, R, L, W, D, run, table } from './quizkit.mjs';
import { noisy } from '../../../tools/sweep.mjs'; import { HOUSE } from '../../../tools/lib.mjs'; import { TIERS } from '../../../../src/ai/shot-ai.ts';
const REG = TIERS.find((t) => t.name === 'Regular');
// of n noisy strokes, how many put ball b in hole k with no scratch
export const tries = (balls, aim, power, tip, b, k, n = 200, seed = 1, tier = REG) => { const U = rng(seed), f = () => U(0, 1), { B, ids } = table({ balls }); let m = 0; for (let i = 0; i < n; i++) { const r = run(B, ids, noisy({ ang: aim * D, speed: power * HOUSE.maxSpeed, a: tip[0], b: tip[1] }, tier, f)); m += r.first === b && !r.scratch && r.pots.some((p) => p.ball === b && p.pocket === k); } return m; };
export const noisyGo = (balls, aim, power, U, tier = REG) => { const { B, ids } = table({ balls }); const shot = noisy({ ang: aim * D, speed: power * HOUSE.maxSpeed, a: 0, b: 0 }, tier, () => U(0, 1)), r = run(B, ids, shot); r.shot = shot; r.final = Object.fromEntries(ids.map((id, k) => [id, r.balls[k].on ? [r.balls[k].x, r.balls[k].y] : null])); return r; };
export const gap = (p) => Math.min(...HOLES.map((h) => dist(h, p)));
if (process.argv[1].endsWith('quiz-cut-or-bank.mjs')) { const [seed = '1', secs = '55'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(), C = [0, 0, 0, 0, 0];
  while (Date.now() - t0 < secs * 1000) {   // the 8 by the left rail, the cue ball anywhere to its right
    const e = [U(0.4, 1.0), W - R - U(0.02, 0.16)], a0 = U(-Math.PI, 0), cd = U(0.17, 0.42), c = [e[0] + cd * Math.cos(a0), e[1] + cd * Math.sin(a0)]; if (c[0] < 0.1 || c[0] > L - 0.1 || c[1] < 0.1) continue;
    const g = [2, 3].map((k) => ghost(c, e, k)).filter((x) => x.cut > 71 && x.cut < 82.5 && x.g[1] < W - R && x.g[1] > R)[0]; if (!g) continue; C[0]++;
    const b = { 0: c, 8: e }, pa = 0.75; let w = null;
    for (let da = -0.6; da <= 0.6; da += 0.15) if (pots(b, g.a + da, pa, 8, g.k)) { w = g.a + da; break; } if (w === null) continue; C[1]++;
    // the bank: aims from full to half ball, the widest run that drops the 8 in the far side
    const l = Math.atan2(e[1] - c[1], e[0] - c[0]) / D, half = Math.asin(1.7 * R / cd) / D; let best = null, n = 0;
    for (const p of [0.4, 0.55]) { n = 0; for (let x = l - half; x <= l + half + 0.2; x += 0.2) { if (x <= l + half && pots(b, x, p, 8, 4)) n++; else { if (n && (!best || n > best.n)) best = { n, aim: x - 0.1 * (n + 1), p }; n = 0; } } } if (!best || best.n < 3) continue; C[2]++;
    const m = go(b, best.aim, best.p); if (m.scratch || !m.final[0] || gap(m.final[0]) < 0.17) continue;
    const kb = tries(b, best.aim, best.p, [0, 0], 8, 4, 60); if (kb < 22) continue; C[3]++;
    let cut = null; for (let da = -0.8; da <= 0.8; da += 0.1) { if (!pots(b, g.a + da, pa, 8, g.k)) continue; const k = tries(b, g.a + da, pa, [0, 0], 8, g.k, 60); if (!cut || k > cut.n) cut = { n: k, aim: g.a + da }; } if (!cut || cut.n > 9 || cut.n < 3) continue; C[4]++;
    console.log(JSON.stringify({ bank: tries(b, best.aim, best.p, [0, 0], 8, 4) , cut: tries(b, cut.aim, pa, [0, 0], 8, g.k), deg: +g.cut.toFixed(1), k: g.k, d8: +g.d.toFixed(2), cd: +cd.toFixed(2), ba: +best.aim.toFixed(2), bp: best.p, ca: +cut.aim.toFixed(2), end: m.final[0], t: m.t, balls: r4(b) }));
  } console.error(C); }
