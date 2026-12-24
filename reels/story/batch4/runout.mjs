// Runs a layout out on the engine, one real stroke after the other, for the table stories. node runout.mjs <file.json> [seed] [secs]
// file: {"balls": {id: [x, y]}, "order": [ids, the 8 last], "hand": true when the cue ball may start anywhere}
// or "groups": [[ids], ...] in place of order: each group is cleared before the next; "last": {"pocket": k, "cut": deg} asks for that shot on the last ball
import { readFileSync } from 'node:fs'; import { run, noisy, table, shotOf } from '../../tools/sweep.mjs'; import { L, W, R, D, HOLES } from '../../tools/lib.mjs';
const SA = await import('../../../src/ai/shot-ai.ts'), PRO = SA.TIERS.find((t) => t.name === 'Pro'), [file, seed = '1', secs = '55'] = process.argv.slice(2), q = JSON.parse(readFileSync(file)), rnd = SA.rng(+seed), U = (a, b) => a + rnd() * (b - a), t0 = Date.now(), late = () => Date.now() - t0 > +secs * 1000;
const go = (sp, f = (x) => x) => { const { B, ids } = table(sp), r = run(B, ids, f(shotOf(sp))); r.ids = ids; return r; }, r4 = (v) => +v.toFixed(4), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const lines = (balls, id) => HOLES.map((h, k) => { const c = balls[0], o = balls[id], d = dist(h, o), g = [o[0] - 2 * R * (h[0] - o[0]) / d, o[1] - 2 * R * (h[1] - o[1]) / d], s = Math.atan2(g[1] - c[1], g[0] - c[0]); let cut = Math.abs(s - Math.atan2(h[1] - o[1], h[0] - o[0])) / D % 360; if (cut > 180) cut = 360 - cut;
  const clear = (a, b) => Object.entries(balls).every(([i, p]) => { if (+i === 0 || +i === id) return true; const l = dist(a, b), t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l / l)); return dist(p, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]) > 2 * R; });
  return { k, a: s / D, cut, d, ok: cut < 55 && clear(c, g) && clear(o, h) }; }).filter((x) => x.ok).sort((a, b) => a.cut + a.d * 15 - b.cut - b.d * 15).slice(0, 2);
let best = [];
const groups = q.groups || [q.order.filter((x) => x !== 8), [8]], order = groups.flat(), next1 = (left) => groups.find((g) => g.some((x) => left.includes(x)))?.filter((x) => left.includes(x)) || [];
const shots = (balls, id) => lines(balls, id).filter((l) => !q.last || id !== order.at(-1) || (l.k === q.last.pocket && l.cut >= q.last.cut));
const step = (balls, left, chain) => {
  if (chain.length > best.length) best = chain; if (!left.length || late()) return !left.length;
  const cand = []; for (const id of next1(left)) for (const l of shots(balls, id)) for (const power of [0.3, 0.42, 0.55]) for (const b of [-0.25, 0, 0.25]) for (const da of [-0.35, 0, 0.35]) {
    const sp = { balls, aim: r4(l.a + da), power, tip: [0, b] }, r = go(sp); if (r.scratch || r.first !== id || r.pots.length !== 1 || r.pots[0].ball !== id || r.t > 6) continue;
    const next = Object.fromEntries(r.ids.map((i, k) => [i, r.balls[k].on ? [r.balls[k].x, r.balls[k].y] : null]).filter(([, p]) => p)), rest = left.filter((x) => x !== id), moved = Object.keys(next).filter((i) => +i && dist(next[i], balls[i]) > 0.002).length;
    const ahead = rest.length ? next1(rest).reduce((m, i) => m + shots(next, i).length, 0) : 1; if (!ahead) continue; cand.push({ sp, id, pocket: r.pots[0].pocket, t: r.pots[0].t, rest: r.t, next, left: rest, score: ahead - moved * 0.5 - r.t * 0.2 + rnd() }); if (late()) break; }
  cand.sort((a, b) => b.score - a.score); for (const c of cand.slice(0, 3)) { const s = SA.rng(3); let n = 0; for (let i = 0; i < 40; i++) { const r = go(c.sp, (x) => noisy(x, PRO, s)); n += r.pots.length === 1 && r.pots[0].ball === c.id && !r.scratch; } if (n < 28) continue; if (step(c.next, c.left, [...chain, { ...c.sp, ball: c.id, pocket: c.pocket, t: c.t, rest: c.rest, pro40: n }])) return true; if (late()) return false; } return false; };
do { const balls = structuredClone(q.balls); if (q.hand) do balls[0] = [r4(U(0.3, 1.9)), r4(U(0.15, 0.97))]; while (Object.entries(balls).some(([i, p]) => +i && dist(p, balls[0]) < 3 * R)); if (step(balls, order, [])) break; } while (!late());
console.log(JSON.stringify({ seed, done: best.length === order.length, n: best.length, chain: best }));
