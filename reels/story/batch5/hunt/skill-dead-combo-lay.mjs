// One table for skill-dead-combo: two pairs, mirror images, each in line with a far corner AND with the cue ball on the middle line: two straight combos. Left: 6 touches 4. Right: 2 is `gap` metres short of the 5. The same small miss (about 1 degree of aim, so the back ball goes 5 to 10 degrees off line): the 4 still drops, the 5 hits the rail. At half an inch the engine's throw cancels the error and the 5 still goes (so does a real one, near enough): the gap has to be inches. node skill-dead-combo-lay.mjs [seed] [secs] [gap]
import { go, rng, r4, D, HOLES, R, W, dress } from './kit_b.mjs';
const [seed = '1', secs = '50', gap = '0.0508'] = process.argv.slice(2), U = rng(seed), T0 = Date.now(), h = HOLES[3], C = [0, 0, 0, 0]; const V = (a) => [Math.cos(a * D), Math.sin(a * D)], add = (p, v, s) => [r4(p[0] + v[0] * s), r4(p[1] + v[1] * s)], mir = (p) => [p[0], r4(W - p[1])];
const one = (r) => r.first === 6 && !r.scratch && r.pots.length === 1 && r.pots[0].ball === 4 && r.pots[0].k === 3, none = (r) => r.first === 2 && !r.scratch && !r.pots.length && r.bbs.some((q) => q[0] === 5 || q[1] === 5);
const near = (r, id, k) => Math.min(...r.paths[id].map((q) => Math.hypot(q[1] - HOLES[k][0], q[2] - HOLES[k][1])));
while (Date.now() - T0 < secs * 1000) {
  const t0 = U(20, 40), d = U(0.5, 0.95), f = add(h, V(t0), -d), t = t0 + U(-4, 2), u = V(t), b = add(f, u, -2 * R - 0.0001), g6 = add(f, u, -2 * R - +gap), s = (b[1] - W / 2) / Math.sin(t * D), c = [r4(b[0] - s * Math.cos(t * D)), r4(W / 2)]; if (s < 0.3 || c[0] < 0.3) continue; C[0]++;
  const B = { 0: c, 4: f, 6: b, 5: mir(f), 2: mir(g6) }, e = U(5, 10) * (U(0, 1) < 0.5 ? 1 : -1), off = Math.asin(2 * R * Math.sin(e * D) / s) / D, a = r4(t + off), a2 = r4(-t - off);
  for (const p of [0.35, 0.45, 0.55]) {
    if (!one(go(B, a, p)) || !none(go(B, a2, p)) || !go(B, -t, p).pots.some((q) => q.ball === 5) || !one(go(B, t, p))) continue; C[1]++;
    let w = 0; for (const x of [-0.15, -0.1, -0.05, 0, 0.05, 0.1, 0.15]) for (const q of [0.9, 1, 1.1]) w += one(go(B, a + x, p * q)) && none(go(B, a2 - x, p * q)); if (w < 15) continue; C[2]++;
    const r1 = go(B, a, p, [0, 0], 10), r2 = go(B, a2, p, [0, 0], 10), n5 = near(r2, 5, 1);
    const all = dress(U, B, [r1, r2].flatMap((x) => Object.values(x.paths).flat()), [8, 9, 11, 14, 13], [[90, 760, 800, 1060]], 0.09); if (!all) continue; C[3]++;
    console.log(JSON.stringify({ w, t: +t.toFixed(1), d: +d.toFixed(2), s: +s.toFixed(2), e: +e.toFixed(1), off: +off.toFixed(2), p, a, a2, n5: +n5.toFixed(3), rail5: r2.rails.find((q) => q[0] === 5), B: all, T: [r1.t, r2.t], hit: [r1.hitT, r2.hitT], pot: r1.pots[0].t, near0: +Math.min(...[r1, r2].flatMap((r) => [...HOLES.keys()].map((k) => near(r, 0, k)))).toFixed(3) })); break;
  }
}
console.error(C);
