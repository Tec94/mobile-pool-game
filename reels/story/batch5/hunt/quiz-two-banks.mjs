// The 8 by the right rail: cross side comes straight back into the white, cross corner (left end up or down) gets by it and drops. node quiz-two-banks.mjs [seed] [want] [secs]
import { go, ghost, pots, window, clean, rng, dist, r4, HOLES, R, L, W, D } from './quizkit.mjs';
import { sim, play, HOUSE } from '../../../tools/lib.mjs';
const [seed = '1', want = '5', secs = '50'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(); let n = 0; const C = [0, 0, 0, 0, 0];
// the same stroke with the white lifted off at its first touch: does the 8 make pocket k?
const lifted = (b, a, p, k) => { const S = [0, 8].map((i) => ({ x: b[i][0], y: b[i][1], vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true })); let hit = false; play(S, { ang: a * D, speed: p * HOUSE.maxSpeed, a: 0, b: 0 }, (ev, S) => { for (const e of ev) { if (e.t === 'bb') S[0].on = false; if (e.t === 'pocket' && e.a === 1 && dist([e.x, e.y], HOLES[k]) < 0.12) hit = true; } }); return hit; };
const kiss = (r) => r.bbs.length > 1 && !r.pots.length;
while (n < +want && Date.now() - t0 < secs * 1000) {
  const o = [U(0.6, 1.65), U(0.05, 0.2)], c = [o[0] + U(-0.5, 0.5), U(0.45, 0.95)], b = { 0: c, 8: o };
  const m = (k) => ghost(c, o, k, [HOLES[k][0], -HOLES[k][1] + 2 * R]), s = m(5); if (s.cut > 12 || dist(c, o) > 0.9) continue; C[0]++;
  for (const p of [0.45, 0.55, 0.65]) {
    const H = []; for (let d = -2.5; d <= 2.5; d += 0.125) if (lifted(b, s.a + d, p, 5)) H.push(s.a + d); if (H.length < 3) continue; C[1]++;
    const a = H[H.length >> 1], q = (d) => sim(b, { ang: (a + d) * D, speed: p * HOUSE.maxSpeed, a: 0, b: 0 }, 0.05);
    if (![-0.3, -0.15, 0, 0.15, 0.3].every((d) => kiss(q(d)))) continue;
    if (H.some((a) => go(b, a, p).pots.length)) continue; C[2]++;
    for (const k of [2, 3]) { const x = m(k); if (x.cut > 52) continue;
      for (const pw of [0.45, 0.55, 0.65, 0.75]) { let g = null; for (let d = -5; d <= 5 && g === null; d += 0.2) if (pots(b, x.a + d, pw, 8, k)) g = x.a + d; if (g === null) continue; C[3]++; const B = window(b, g, pw, (r) => clean(r, 8, k), 0.4, 0.05); if (!B || B.n < 4) continue;
        const rb = sim(b, { ang: B.aim * D, speed: pw * HOUSE.maxSpeed, a: 0, b: 0 }); if (rb.bbs.length > 1 || (rb.objRails[8] || 0) > 1) continue;
        const ra = q(0); n++; console.log(JSON.stringify({ balls: r4(b), A: { aim: +a.toFixed(3), power: p, cut: +s.cut.toFixed(1), win: H.length, bbs: ra.bbs, end: ra.final }, B: { k, cut: +x.cut.toFixed(), ...B, t: rb.pots[0].t, end: rb.final[0] } })); break; }
    } break;
  }
}
console.error(C);
