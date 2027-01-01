// Strokes that leave a ball hanging in a corner's jaws (corner 3), and how many degrees another ball still has to roll in past it untouched. node hangs.mjs [seed] [secs]
import { start, go, pot, dist, r4, HOLES, R, D } from './chained.mjs';
const { U, rnd, late } = start(), k = 3, h = HOLES[k]; let n = 0;
while (!late()) {
  const o = [U(1.2, 1.95), U(0.3, 1.0)].map(r4), p0 = [U(0.5, o[0] - 0.25), U(0.2, 0.95)].map(r4), p = pot(p0, o, k), power = r4(U(0.4, 0.95)); if (p.cut > 30) continue;
  for (let da = -1.2; da <= 1.2; da += 0.1) { const s = { aim: r4(p.aim + da), power }, r = go({ 0: p0, 8: o }, s); n++; if (r.pots.length || dist(r.final[8], h) > 0.13 || !r.next[0] || r.objRails[8] < 2) continue; const e = r.next[8], room = [];
    for (const t of [200, 215, 225, 235, 250]) { const q = [h[0] + 0.45 * Math.cos(t * D), h[1] + 0.45 * Math.sin(t * D)], a0 = Math.atan2(h[1] - q[1], h[0] - q[0]) / D; let m = 0; for (let a = -6; a <= 6; a += 0.25) { const x = go({ 0: q, 8: e }, { aim: a0 + a, power: 0.3 }); m += x.scratch && !x.moved.has(8); } room.push(m * 0.25); }
    console.log(JSON.stringify({ lip: r4(dist(e, h)), jaws: r.objRails[8], e, room, balls: { 0: p0, 8: o }, s, rest: r.t, w: r.next[0] })); }
} console.error(n);
