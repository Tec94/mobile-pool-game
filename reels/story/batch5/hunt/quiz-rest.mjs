// Where the cue ball stops on the right answer: other speeds and spins for the same made ball. node quiz-rest.mjs touch8|banks
import { sim, HOUSE } from '../../../tools/lib.mjs';
const D = Math.PI / 180, run = (b, aim, p, s, u) => sim(b, { ang: aim * D, speed: p * HOUSE.maxSpeed, a: s, b: u }, 0.02);
const pot = (r) => r.pots.map((p) => `${p.ball}@${p.pocket}`).join();
const H = [[0, 0], [2.2352, 0], [0, 1.1176], [2.2352, 1.1176], [1.1176, 0], [1.1176, 1.1176]], far = ([x, y]) => Math.min(...H.map((h) => Math.hypot(h[0] - x, h[1] - y)));
const f = (p) => p.map((v) => v.toFixed(3)).join();
if (process.argv[2] === 'touch8') {
  const K = { 1: [0.6, 0.1], 3: [0.14, 0.25], 6: [0.13, 0.85] }, B = { 0: [0.543, 0.6979], 8: [1.1583, 1.1241], 10: [0.8039, 0.6417], ...K };
  for (let p = 0.3; p < 0.72; p += 0.03) for (const u of [0]) {
    const A = [-8.9, -8.7, -8.547, -8.4, -8.2].map((a) => pot(run(B, a, p, 0, u)) === '10@1,8@5' ? 1 : 0).join('');
    for (const a of [-20.1, -19.95, -19.8, -19.65]) { const r = run(B, a, p, 0, u); if (pot(r) === '10@3') console.log(p.toFixed(2), 'A', A, 'B', a, 'rest', r.t, f(r.final[0]), 'closest to 8', Math.min(...r.paths[0].map((z) => Math.hypot(z[1] - 1.1583, z[2] - 1.1241))).toFixed(2)); }
  }
} else {
  const B = { 0: [0.7134, 0.5282], 8: [0.861, 0.1372], 9: [0.5, 0.1], 13: [0.5, 1.0], 11: [1.5, 0.9] }, out = [];
  for (const p of [0.6, 0.65, 0.7, 0.75, 0.8]) for (const u of [-0.33, -0.3, -0.25, -0.2]) for (let a = -73.9; a < -73.2; a += 0.05) { const r = run(B, a, p, 0, u); if (pot(r) === '8@3') out.push([p, u, a, r.final[0], r.t, far(r.final[0]), r.bbs.map((x) => x.slice(0, 2).join(':')).join(' ')]); }
  for (const [p, u, a, e, t, d, h] of out.filter((o) => o[5] > 0.5)) { const n = [-0.15, -0.1, -0.05, 0.05, 0.1, 0.15].map((q) => pot(run(B, a + q, p, 0, u)) === '8@3' ? 1 : 0).join(''); if (n.slice(1, 5) === '1111') console.log(p.toFixed(2), 'tip', u, a.toFixed(2), 'noise', n, 'rest', t, f(e), d.toFixed(2), h); }
}
