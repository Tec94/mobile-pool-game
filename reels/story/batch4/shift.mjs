// Moves some balls of a proven quiz and finds its two strokes again. node shift.mjs <stem> <dx> <dy> <ball,ball,...>
import { readFileSync } from 'node:fs'; import { run, noisy, table, shotOf } from '../../tools/sweep.mjs';
const SA = await import('../../../src/ai/shot-ai.ts'), S = JSON.parse(readFileSync(new URL('./shots.json', import.meta.url))), [stem, dx, dy, ids] = process.argv.slice(2), s = S[stem], b = structuredClone(s.balls);
for (const id of ids.split(',')) b[id] = [+(b[id][0] + +dx).toFixed(4), +(b[id][1] + +dy).toFixed(4)];
const go = (aim, power, f = (x) => x) => { const sp = { balls: b, aim, power, tip: [0, 0] }, t = table(sp); return run(t.B, t.ids, f(shotOf(sp))); }, one = (r, id, k) => r.pots.length === 1 && r.pots[0].ball === id && r.pots[0].pocket === k;
const good = { answer: (r) => one(r, 3, s.answer.pocket) && !r.scratch && r.first === 3, trap: (r) => stem.includes('eleven') ? r.first === 11 : one(r, 11, s.trap.pocket) && r.first === 3 }, out = {};
for (const n of ['answer', 'trap']) { const p = s[n].power ?? s.answer.power; let best = [], cur = []; for (let a = s[n].aim - 6; a <= s[n].aim + 6; a += 0.05) if (good[n](go(a, p))) { cur.push(a); if (cur.length > best.length) best = cur; } else cur = [];
  if (!best.length) { out[n] = 'none'; continue; } const aim = +best[best.length >> 1].toFixed(4), rate = (t) => { const q = SA.rng(7), T = SA.TIERS.find((x) => x.name === t); let c = 0; for (let i = 0; i < 200; i++) c += good[n](go(aim, p, (x) => noisy(x, T, q))); return c / 2; };
  out[n] = { aim, power: p, window: +(best.length * 0.05).toFixed(2), pro: rate('Pro'), regular: rate('Regular') }; }
console.log(JSON.stringify({ balls: b, ...out }));
