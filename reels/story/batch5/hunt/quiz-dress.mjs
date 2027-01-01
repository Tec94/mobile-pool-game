// Checks a quiz's whole chain of strokes with every ball on the table, and maps the felt no stroke uses (for parked balls). node quiz_dress.mjs <name>; a stroke with `from` starts on that stroke's end.
import { go, left, D, L, W, HOLES, flip, flipAim, dist } from './quizkit.mjs';
import { sim, HOUSE } from '../../../tools/lib.mjs';
const Q = {
  touch8: { balls: { 0: [0.543, 0.6979], 8: [1.1583, 1.1241], 10: [0.8039, 0.6417] }, s: { A: { aim: -8.547, power: 0.55 }, B: { aim: -19.954, power: 0.55 }, K: { from: 'B', aim: 171.94, power: 0.25 } } },
  banks: { balls: flip({ 0: [1.5218, 0.5282], 8: [1.3742, 0.1372], 9: [1.7352, 0.1], 13: [1.7352, 1.0], 11: [0.7352, 0.9] }, true, false), s: { A: { aim: flipAim(-112.246, true, false), power: 0.45 }, B: { aim: flipAim(-106.277, true, false), power: 0.65 } } },
  hanger: { balls: { 0: [1.1379, 0.9842], 2: [1.9369, 0.0775], 5: [2.2063, 1.1026], 8: [1.25, 0.2], 12: [0.75, 0.12], 15: [0.55, 0.85] }, s: { A: { aim: 6.324, power: 0.35 }, B: { aim: -50.392, power: 0.3 }, B2: { from: 'B', aim: 66.05, power: 0.35 }, B3: { from: 'B2', aim: -116.4, power: 0.3 }, A2: { from: 'A', aim: -94, power: 0.35 } } },
  corner: { balls: { 0: [1.7788, 0.8584], 4: [1.4505, 1.003], 2: [1.16, 0.33], 6: [0.6, 0.35], 8: [0.8, 0.52], 11: [2.05, 1.0], 14: [0.95, 0.16] }, s: { A: { aim: 154.75, power: 0.42 }, B: { aim: 152.56, power: 0.42 }, C: { from: 'B', aim: -91, power: 0.35 } } },
};
Object.assign(Q, JSON.parse(process.env.Q ?? '{}'));
const q = Q[process.argv[2]], ends = {}, pts = [];
for (const [n, s] of Object.entries(q.s)) {
  const b = s.from ? ends[s.from] : q.balls, r = sim(b, { ang: s.aim * D, speed: s.power * HOUSE.maxSpeed, a: 0, b: 0 }, 0.02); ends[n] = Object.fromEntries(Object.entries(r.final).filter(([, p]) => p).map(([k, p]) => [k, p.map((v) => +v.toFixed(4))]));
  r.paths.forEach((p, k) => p.forEach((z) => pts.push([z[1], z[2]])));
  const key = (r) => r.pots.map((p) => `${p.ball}@${p.pocket}`).join(), same = [-0.3, -0.2, -0.1, -0.05, 0.05, 0.1, 0.2, 0.3].map((d) => key(go(b, s.aim + d, s.power)) === key(r) ? 1 : 0).join('');
  console.log(n, s.aim, s.power, 'pots', r.pots.map((p) => `${p.ball}@${p.pocket} ${p.t}`).join(' '), '| rest', r.t, '| noise', same, '\n  touches', r.bbs.map((x) => x.join(':')).join(' '), '| white rails', r.cueRailAt.map((v) => v.map((x) => +x.toFixed(2)).join(',')).join(' '), '\n  ends', JSON.stringify(ends[n]));
}
for (let x = L - 0.06; x > 0; x -= 0.085) { let t = x.toFixed(2) + ' '; for (let y = W - 0.06; y > 0; y -= 0.05) { const m = Math.min(...pts.map((p) => dist(p, [x, y]))); t += Object.values(q.balls).some((b) => dist(b, [x, y]) < 0.045) ? 'O' : m > 0.14 ? '.' : m > 0.075 ? '-' : '#'; } console.log(t); }
