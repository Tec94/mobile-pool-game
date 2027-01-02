// Al's 3 hangs in the top left corner, your 10 sits in front of it: he drives the 10 into the 3, the 3 drops, the 10 stops in the jaws. Wrong ball first. Then ball in hand: the 10. node rule-his-ball-first.mjs [seed] [secs]
import { D, HOLES, L, W, R, go, pot, rng, r4, dress } from './kit_b.mjs'; import { easy } from './easy.mjs';
const [seed = '1', secs = '45'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(), late = () => Date.now() - t0 > secs * 1000, H = HOLES[3], d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), C = [0, 0, 0, 0, 0];
const at = (o, r, th) => [o[0] - r * Math.cos(th), o[1] - r * Math.sin(th)].map(r4), inn = (v, m) => v[0] > m && v[0] < L - m && v[1] > m && v[1] < W - m;
const good = (b, a, p) => { const r = go(b, a, p, [0, 0], 10); return r.first === 10 && !r.scratch && !r.off && r.pots.length === 1 && r.pots[0].ball === 3 && r.pots[0].k === 3 && d(r.end[10], H) < 0.26 && r; };
while (!late()) {
  C[0]++; const th = U(25, 65) * D, three = at(H, U(0.075, 0.13), th + U(-0.25, 0.25)), ten = at(three, U(0.11, 0.2), th), cue = at(ten, U(0.5, 0.85), th + U(-0.12, 0.12)); if (!inn(three, R + 0.004) || !inn(ten, 0.05) || !inn(cue, 0.15)) continue;
  const b = { 0: cue, 3: three, 10: ten }, mid = Math.atan2(ten[1] - cue[1], ten[0] - cue[0]) / D + U(-1.2, 1.2), aim = r4(mid), p = [0.25, 0.3, 0.35, 0.4, 0.45][U(0, 5) | 0], r = good(b, aim, p); if (!r) continue; C[1]++;
  if (![-0.4, -0.2, 0.2, 0.4].every((x) => good(b, aim + x, p)) || ![0.94, 1.06].every((x) => good(b, aim, p * x)) || easy(b, [3], { min: 0.2 }).length) continue; C[2]++;
  const w = r.end, near10 = d(w[10], H); if (d(w[0], w[10]) < 0.1 || r.t > 6) continue; let K = null;
  for (let j = 0; j < 40 && !K; j++) { const c = [U(1.2, 2.0), U(0.3, 0.95)].map(r4); if (d(c, w[10]) < 0.3 || d(c, w[10]) > 0.7) continue; const v = pot({ 10: w[10], 0: c }, 10, { powers: [0.25, 0.35], off: 0.4, ks: [3] }); if (v && v.cut < 20 && d(v.end[0], H) > 0.35) K = { c, v }; }
  if (!K) continue; C[3]++; const q = go({ 0: K.c, 10: w[10] }, K.v.aim, K.v.power, [0, 0], 10), P = [...Object.values(r.paths).flat(), ...Object.values(q.paths).flat(), [0, ...K.c]];
  for (let j = 0; j < 20; j++) { const B = dress(U, b, P, [1, 6, 8, 12, 15], [[110, 1010, 790, 1300]]); if (!B || easy(B, [1, 3, 6], { min: 0.5, max: 50 }).length) continue; const z = go(B, aim, p); if (z.pots.length !== 1 || z.pots[0].ball !== 3 || d(z.end[10], w[10]) > 0.002) continue; C[4]++;
    console.log(JSON.stringify({ s: +(near10).toFixed(3), balls: B, aim, p, hit: r.hitT, tPot: r.pots[0].t, t: r.t, end: z.end, K })); break; }
}
console.error(C);
