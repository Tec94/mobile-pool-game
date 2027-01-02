// Runs the last balls of a quiz table out in a given order, one true stroke after the other; prints the best chain as takes. node quiz-runout-tail.mjs pair|draw [seed] [secs] [5's pocket]
import { go, left, ghost, window, clean, rng, dist, open, HOLES, R } from './quizkit.mjs';
const [what = 'pair', seed = '1', secs = '50', want] = process.argv.slice(2), U = rng(seed), t0 = Date.now(), late = () => Date.now() - t0 > secs * 1000;
const Q = { pair: { order: [7, 5, 1, 8], balls: { 0: [1.968, 0.8994], 1: [0.9912, 0.7686], 5: [1.833, 0.7409], 7: [2.1129, 1.0092], 8: [1.3831, 0.0528], 10: [2.1033, 0.3367], 12: [1.3531, 0.7852], 14: [1.0921, 0.1187] } },
  draw: { order: [4, 8], balls: { 0: [1.0013, 0.1767], 4: [1.0932, 0.5789], 8: [1.6033, 0.0638], 9: [0.1118, 0.1072], 11: [0.1245, 0.6275], 13: [1.8208, 0.1908], 14: [1.5692, 0.5394] } } }[what];
const steep = (o, k) => k > 3 && Math.abs(HOLES[k][0] - o[0]) > 0.9 * Math.abs(HOLES[k][1] - o[1]);
const view = (b, id) => [0, 1, 2, 3, 4, 5].map((k) => ghost(b[0], b[id], k)).filter((x) => !steep(b[id], x.k) && x.cut < 50 && (id !== 5 || want === undefined || x.k === +want) && open(b, b[0], x.g, [0, id], 2 * R) && open(b, b[id], HOLES[x.k], [0, id], 2 * R)).sort((a, b) => a.cut + 30 * a.d - b.cut - 30 * b.d);
// the ball runs straight into the hole: no bounce off a rail or jaw on the way (the 8 may roll along its rail, never off it)
const straight = (b, aim, power, tip, id, k) => { const r = go(b, aim, power, tip, 0.01), P = r.paths[r.ids.indexOf(id)], a = b[id], h = HOLES[k], l = dist(a, h); if (id === 8) return P.every((p, i) => p[2] < a[1] + 0.003 && (!i || Math.abs(h[0] - p[1]) < Math.abs(h[0] - P[i - 1][1]) + 1e-4)); return P.every((p) => dist([p[1], p[2]], h) < 0.09 || Math.abs((p[1] - a[0]) * (h[1] - a[1]) - (p[2] - a[1]) * (h[0] - a[0])) / l < 0.022); };
let best = null; const D = {};
const step = (b, order, chain, cost) => { D[chain.length] = (D[chain.length] ?? 0) + 1; if (best && cost >= best.cost) return; if (!order.length) { best = { cost, chain }; console.log(cost.toFixed(2), JSON.stringify(chain)); return; } if (late()) return;
  const id = order[0], rest = order.slice(1), c = [];
  for (const y of view(b, id).slice(0, 2)) for (let j = 0; j < 45 && !late(); j++) { const power = [0.3, 0.4, 0.5, 0.6, 0.7][U(0, 5) | 0], tip = [[0, 0, -0.2, 0.2][U(0, 4) | 0], [-0.3, -0.15, 0, 0.15, 0.3][U(0, 5) | 0]], aim = +(y.a + U(-1.2, 1.2)).toFixed(3), r = go(b, aim, power, tip); if (!clean(r, id, y.k) || !straight(b, aim, power, tip, id, y.k)) continue;
    const f = left(r), moved = Object.keys(f).some((i) => +i && dist(f[i], b[i]) > 0.001); if (moved || HOLES.some((h) => dist(h, f[0]) < 0.2) || (rest.length && (Math.min(f[0][1], 1.1176 - f[0][1]) < 0.07 || Math.min(f[0][0], 2.2352 - f[0][0]) < 0.07))) continue;
    const n = [-0.15, 0.15].filter((d) => clean(go(b, aim + d, power, tip), id, y.k)).length; if (n < 2) continue;
    const nx = rest.length ? view(f, rest[0])[0] : { cut: 0, d: 0 }; if (!nx) continue; c.push({ f, s: { id, k: y.k, cut: y.cut | 0, aim, power, tip, tpot: r.pots[0].t, t: r.t, from: b[0], end: f[0] }, v: nx.cut / 50 + nx.d + r.pots[0].t * 0.6 + (rest.length ? 0 : Math.max(0, 0.3 - Math.min(...HOLES.map((h) => dist(h, f[0])))) * 3) + r.t * 0.35 }); }
  c.sort((a, b) => a.v - b.v); for (const x of c.slice(0, 5)) step(x.f, rest, [...chain, x.s], cost + x.v); };
while (!late()) step(Q.balls, Q.order, [], 0); console.error(D);
