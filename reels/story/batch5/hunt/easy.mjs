// The plain shots a league player would see first: every legal ball and pocket with a clean window of 0.3 degrees or more at a normal speed. Nothing listed = the fancy shot is the only shot.
import { D, HOLES, go, r4, ghostAng } from './kit_b.mjs';
export function easy(balls, ids, { ps = [0.35, 0.5], min = 0.3, max = 55 } = {}) {
  const out = []; for (const id of ids) for (let k = 0; k < 6; k++) { const o = balls[id], h = HOLES[k], g = ghostAng(balls[0], o, k) / D, cut = Math.abs(((g - Math.atan2(h[1] - o[1], h[0] - o[0]) / D + 540) % 360) - 180); if (cut > max) continue;
    for (const p of ps) { let run = 0, best = 0, aim = 0; for (let da = -1.5; da <= 1.51; da += 0.1) { const r = go(balls, g + da, p), ok = r.first === id && !r.scratch && r.pots.length === 1 && r.pots[0].ball === id && r.rails.every((v) => v[0] || v[3] > r.hitT); run = ok ? run + 1 : 0; if (run > best) { best = run; aim = g + da - 0.05 * (run - 1); } } if (best * 0.1 >= min - 1e-6) out.push({ id, k, p, cut: +cut.toFixed(0), win: +(best * 0.1).toFixed(1), aim: r4(aim) }); } }
  return out;
}
