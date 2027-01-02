// The quiz-solids-or-stripes layout with the 5, 11 and 12 down on the break: a cue ball spot with a straight, clear line to the hanging 2, from which the five stripes and the 8 also run. The five balls that close the 4's roads stay. node quiz-solids-or-stripes-direct.mjs [seed] [secs]
import { readFileSync } from 'fs';
import { go, left, ghost, open, clean, rng, dist, HOLES, R, L, W } from './quizkit.mjs';
const [seed = '1', secs = '90'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(), late = () => Date.now() - t0 > secs * 1000, r4 = (v) => +v.toFixed(4);
const { 5: a, 11: c, 12: d, 0: cue, ...pos } = JSON.parse(readFileSync(new URL('./quiz-solids-or-stripes.json', import.meta.url))).run.p1.balls, GOOD = [9, 10, 13, 14, 15];
const steep = (o, k) => k > 3 && Math.abs(HOLES[k][0] - o[0]) > Math.abs(HOLES[k][1] - o[1]), K = [0, 1, 2, 3, 4, 5];
const view = (b, id, max = 50, w = 2) => K.map((k) => ghost(b[0], b[id], k)).filter((x) => !steep(b[id], x.k) && x.cut < max && open(b, b[0], x.g, [0, id], w * R) && open(b, b[id], HOLES[x.k], [0, id], w * R)).sort((p, q) => p.cut + 30 * p.d - q.cut - 30 * q.d);
console.error('roads of the 4:', K.filter((k) => open({ 0: cue, ...pos }, pos[4], HOLES[k], [0, 2, 4], 2 * R)));
const chain = (b, ids, ms) => { const end = Date.now() + ms; let best = null; const step = (b, rest, ch, cost) => { if (Date.now() > end || (best && cost >= best.cost)) return; if (!rest.length) { best = { cost, ch }; return; } const c = [];
  for (const id of rest) { if (id === 8 && rest.length > 1) continue; for (const y of view(b, id).slice(0, 2)) for (let j = 0; j < 7; j++) { const power = [0.3, 0.4, 0.5, 0.6][U(0, 4) | 0], tip = [0, [-0.3, -0.15, 0, 0.15, 0.3][U(0, 5) | 0]], aim = r4(y.a + U(-0.8, 0.8)), r = go(b, aim, power, tip); if (!clean(r, id, y.k)) continue; const f = left(r), next = rest.filter((q) => q !== id); if (next.length && (HOLES.some((h) => dist(h, f[0]) < 0.15) || !next.some((q) => (q !== 8 || next.length === 1) && view(f, q).length))) continue;
    c.push({ f, s: { id, k: y.k, cut: y.cut | 0, aim, power, tip, t: r4(r.t) }, v: y.cut / 60 + r.t * 0.25 + Object.keys(f).filter((i) => +i && dist(f[i], b[i]) > 0.002).length * 0.5 }); } }
  c.sort((p, q) => p.v - q.v); for (const x of c.slice(0, 4)) step(x.f, rest.filter((q) => q !== x.s.id), [...ch, { ...x.s, balls: b }], cost + x.v); }; step(b, ids, [], 0); return best; };
let n = 0; while (!late()) { const b = { ...pos, 0: [r4(U(0.08, L - 0.08)), r4(U(0.08, W - 0.08))] }; if (Object.keys(pos).some((i) => dist(pos[i], b[0]) < 0.12)) continue; const v = view(b, 2, 12, 2.2).find((v) => v.k === 2), D = dist(b[0], pos[2]); if (!v || D < 0.35 || D > 1.3) continue; n++;
  const s = go(b, r4(v.a), 0.3, [0, 0]); if (!clean(s, 2, 2)) continue; const c = chain(b, [...GOOD, 8], 3000); if (!c || c.ch[0].cut < 15) continue;
  console.log(JSON.stringify({ cost: r4(c.cost), d: r4(D), cut: v.cut, tap: { balls: b, aim: r4(v.a), power: 0.3, t: r4(s.t), end: left(s)[0] }, run: c.ch })); }
console.error('spots', n);
