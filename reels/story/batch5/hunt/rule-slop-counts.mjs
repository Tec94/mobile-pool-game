// The 5, called in one corner, misses it off the jaw or rail and runs two or more rails into another pocket; the white then has a plain pot. node rule-slop-counts.mjs [seed] [want] [secs]
import { D, HOLES, go, pot, rng, r4, ghostAng, dress } from './kit_b.mjs';
const [seed = '1', want = '4', secs = '50'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(); let n = 0; const C = [0, 0, 0, 0]; const BOX = [[180, 1040, 720, 1290], [150, 1330, 720, 1480]];
while (n < +want && Date.now() - t0 < secs * 1000) {
  const k = [1, 3][Math.floor(U(0, 2))], h = HOLES[k], o = [r4(U(1.0, 1.85)), r4(U(0.15, 0.97))], c = [r4(U(0.45, 1.5)), r4(U(0.12, 1.0))]; if (Math.hypot(o[0] - c[0], o[1] - c[1]) < 0.25) continue;
  const g = ghostAng(c, o, k) / D, cut = Math.abs(((g - Math.atan2(h[1] - o[1], h[0] - o[0]) / D + 540) % 360) - 180); if (cut > 45) continue;
  for (let da = -2; da <= 2; da += 0.25) for (const p of [0.75, 0.95]) {
    C[0]++; const b = { 0: c, 5: o }, is = (r) => r.first === 5 && r.pots.length === 1 && r.pots[0].ball === 5 && r.pots[0].k !== k && r.rails.filter((v) => v[0] === 5).length >= 2, r = go(b, g + da, p, [0, 0], 10); if (!is(r)) continue; const ra = r.rails.find((v) => v[0] === 5); if (Math.hypot(ra[1] - h[0], ra[2] - h[1]) > 0.17 || r.pots[0].t > 4.2) continue; C[1]++;
    if (![-0.08, 0.08].every((x) => is(go(b, g + da + x, p)))) continue; C[2]++;
    for (let j = 0; j < 20; j++) {
      const PP = [...r.paths[0], ...r.paths[5]], t = dress(U, b, PP, [2], BOX, 0.1); if (!t) break; const E = { 0: r.end[0], 2: t[2] }, y = pot(E, 2, { powers: [0.4, 0.5], off: 0.35 }); if (!y || y.cut > 25 || y.t > 4.5) continue;
      const zp = go(E, y.aim, y.power, [0, 0], 10), F = dress(U, t, [...PP, ...zp.paths[0], ...zp.paths[2]], [6, 8, 9, 11, 14, 15], BOX); if (!F) continue; const a = go(F, g + da, p), { 5: _, ...G } = { ...F, ...a.end }, w = go(G, y.aim, y.power); if (!is(a) || w.scratch || w.pots.length !== 1) continue;
      n++; console.log(JSON.stringify({ balls: F, aim: r4(g + da), p, k, in: r.pots[0].k, rails: r.rails.filter((v) => v[0] === 5).map((v) => v.slice(1).map((x) => +x.toFixed(2))), potT: r.pots[0].t, t: r.t, next: { balls: G, aim: y.aim, p: y.power, k: y.k, t: w.t, end: w.end[0] } })); da = 9; break;
    }
  }
}
console.error(C);
