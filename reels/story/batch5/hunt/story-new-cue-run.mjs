// The run after the scratch on the break: cue ball in hand behind the head string, first ball past it (legal under APA, BCA and world rules), then the 7 solids in any order and the 8. Every stroke starts where the last one stopped.
// node story-new-cue-run.mjs <takes/new.json> [seed] [secs] [least made of 30 by the Pro tier]
import { readFileSync } from 'node:fs'; import { run, noisy, table, shotOf } from '../../../tools/sweep.mjs'; import { R, D, HOLES } from '../../../tools/lib.mjs';
const SA = await import('../../../../src/ai/shot-ai.ts'), PRO = SA.TIERS.find((t) => t.name === 'Pro'), [file, seed = '1', secs = '55', least = '20'] = process.argv.slice(2);
const start = JSON.parse(readFileSync(file)).final, rnd = SA.rng(+seed), U = (a, b) => a + rnd() * (b - a), t0 = Date.now(), late = () => Date.now() - t0 > +secs * 1000, r4 = (v) => +v.toFixed(4), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), LINE = 2.2352 / 4;
const go = (sp, f = (x) => x) => { const { B, ids } = table(sp), r = run(B, ids, f(shotOf(sp))); r.ids = ids; return r; };
const lines = (balls, id) => HOLES.map((h, k) => { const c = balls[0], o = balls[id], d = dist(h, o), g = [o[0] - 2 * R * (h[0] - o[0]) / d, o[1] - 2 * R * (h[1] - o[1]) / d], s = Math.atan2(g[1] - c[1], g[0] - c[0]); let cut = Math.abs(s - Math.atan2(h[1] - o[1], h[0] - o[0])) / D % 360; if (cut > 180) cut = 360 - cut;
  const clear = (a, b) => Object.entries(balls).every(([i, p]) => { if (+i === 0 || +i === id) return true; const l = dist(a, b), t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l / l)); return dist(p, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]) > 2 * R; });
  return { id, k, a: s / D, cut, d, ok: cut < 58 && clear(c, g) && clear(o, h) }; }).filter((x) => x.ok).sort((a, b) => a.cut + a.d * 15 - b.cut - b.d * 15).slice(0, 2);
const legal = (left) => (left.length > 1 ? left.filter((x) => x !== 8) : left);
let best = [], deep = 0;
const step = (balls, left, chain) => {
  if (chain.length > best.length) { best = chain; console.error(chain.length, chain.map((c) => c.ball).join(' ')); } if (!left.length || late()) return !left.length;
  const cand = []; for (const id of legal(left)) { if (!chain.length && balls[id][0] <= LINE + R) continue; for (const l of lines(balls, id)) for (const power of [0.28, 0.4, 0.55]) for (const b of [-0.25, 0, 0.25]) for (const da of [-0.35, 0, 0.35]) {
    const sp = { balls, aim: r4(l.a + da), power, tip: [0, b] }, r = go(sp); if (r.scratch || r.first !== id || r.pots.length !== 1 || r.pots[0].ball !== id || r.t > 7) continue;
    const next = Object.fromEntries(r.ids.map((i, k) => [i, r.balls[k].on ? [r4(r.balls[k].x), r4(r.balls[k].y)] : null]).filter(([, p]) => p)), rest = left.filter((x) => x !== id);
    const open = rest.length ? legal(rest).flatMap((i) => lines(next, i).slice(0, 1)) : [1]; if (!open.length) continue;
    const alive = rest.filter((i) => HOLES.some((h) => Object.entries(next).every(([j, p]) => { if (+j === 0 || +j === i) return true; const a = next[i], n = dist(a, h), t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (h[0] - a[0]) + (p[1] - a[1]) * (h[1] - a[1])) / n / n)); return dist(p, [a[0] + (h[0] - a[0]) * t, a[1] + (h[1] - a[1]) * t]) > 2 * R; }))).length;      // balls with any open road at all
    cand.push({ sp, id, pocket: r.pots[0].pocket, t: r.pots[0].t, rest: r.t, next, left: rest, score: open.length * 0.7 + (alive - rest.length) * 1.5 - (rest.length ? Math.min(...open.map((o) => o.cut)) / 30 : 0) - r.t * 0.15 + rnd() * 1.2 }); } if (late()) break; }
  cand.sort((a, b) => b.score - a.score); let tried = 0;
  for (const c of cand) { if (tried >= 3 || late()) break; const s = SA.rng(3); let n = 0; for (let i = 0; i < 30; i++) { const r = go(c.sp, (x) => noisy(x, PRO, s)); n += r.pots.some((p) => p.ball === c.id) && !r.scratch; } if (n < +least) continue; tried++; if (step(c.next, c.left, [...chain, { ...c.sp, ball: c.id, pocket: c.pocket, t: c.t, rest: c.rest, pro30: n }])) return true; if (++deep % 30 === 0) return false; } return false; };
let done = false; while (!late() && !done) { const balls = Object.fromEntries(Object.entries(structuredClone(start)).filter(([, p]) => p)); do balls[0] = [r4(U(0.12, LINE - 0.02)), r4(U(0.12, 1.0))]; while (Object.entries(balls).some(([i, p]) => +i && dist(p, balls[0]) < 3 * R)); done = step(balls, [1, 2, 3, 4, 5, 6, 7, 8], []); }
console.log(JSON.stringify({ seed, done, n: best.length, chain: best }));
